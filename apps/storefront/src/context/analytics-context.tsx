'use client';

import React, { Suspense, createContext, useCallback, useContext, useEffect, useRef, useState } from 'react';
import Script from 'next/script';
import { usePathname, useSearchParams } from 'next/navigation';
import {
  ATEEVRA_CONSENT_COOKIE,
  DEFAULT_CONSENT_PREFERENCES,
  parseAttributionFromUrl,
  sanitizeUrlForAnalytics,
  toGoogleConsentModeState,
  type AnalyticsEventName,
  type ConsentPreferencesDto,
} from '@ecom/types';
import { env } from '../config/env';

declare global {
  interface Window {
    dataLayer?: unknown[];
    gtag?: (...args: any[]) => void;
  }
}

const PENDING_ENTRY_KEY = 'ateevra_pending_entry_touch';

function readConsentCookieClient(): ConsentPreferencesDto {
  if (typeof document === 'undefined') return { ...DEFAULT_CONSENT_PREFERENCES };
  const match = document.cookie
    .split('; ')
    .find((row) => row.startsWith(`${ATEEVRA_CONSENT_COOKIE}=`));
  if (!match) return { ...DEFAULT_CONSENT_PREFERENCES };
  try {
    const raw = decodeURIComponent(match.split('=').slice(1).join('='));
    const parsed = JSON.parse(raw);
    return {
      analytics: Boolean(parsed.analytics),
      marketing: Boolean(parsed.marketing),
      decisionMade: Boolean(parsed.decisionMade),
      decisionTimestamp: typeof parsed.decisionTimestamp === 'string' ? parsed.decisionTimestamp : null,
      version: typeof parsed.version === 'string' ? parsed.version : DEFAULT_CONSENT_PREFERENCES.version,
    };
  } catch {
    return { ...DEFAULT_CONSENT_PREFERENCES };
  }
}

function expireGaCookiesClient() {
  if (typeof document === 'undefined') return;
  const cookieNames = document.cookie.split('; ').map((c) => c.split('=')[0]);
  for (const name of cookieNames) {
    if (name === '_ga' || name.startsWith('_ga_')) {
      document.cookie = `${name}=; expires=Thu, 01 Jan 1970 00:00:00 GMT; path=/;`;
    }
  }
}

function stripPiiFromParams(params: Record<string, any> | undefined): Record<string, any> {
  if (!params) return {};
  const blocked = new Set(['email', 'phone', 'mobile', 'otp', 'password', 'address', 'signature', 'token']);
  const out: Record<string, any> = {};
  for (const [k, v] of Object.entries(params)) {
    if (blocked.has(k.toLowerCase())) continue;
    out[k] = v;
  }
  return out;
}

export interface AnalyticsContextValue {
  consent: ConsentPreferencesDto;
  isBannerOpen: boolean;
  setBannerOpen: (open: boolean) => void;
  updateConsent: (prefs: { analytics: boolean; marketing: boolean }) => Promise<void>;
  withdrawConsent: () => Promise<void>;
  trackEvent: (
    eventName: AnalyticsEventName,
    payload?: {
      gaParams?: Record<string, any>;
      cartId?: string | null;
      orderId?: string | null;
      productId?: string | null;
      categoryHandle?: string | null;
      eventIdempotencyKey?: string;
    }
  ) => void;
}

const AnalyticsContext = createContext<AnalyticsContextValue>({
  consent: DEFAULT_CONSENT_PREFERENCES,
  isBannerOpen: false,
  setBannerOpen: () => {},
  updateConsent: async () => {},
  withdrawConsent: async () => {},
  trackEvent: () => {},
});

export function useAnalytics() {
  return useContext(AnalyticsContext);
}

function AnalyticsRouteTracker({
  hydrated,
  consentAnalytics,
  ga4Id,
  isRestrictedWorkspace,
  sendCollectBeacon,
}: {
  hydrated: boolean;
  consentAnalytics: boolean;
  ga4Id: string;
  isRestrictedWorkspace: boolean;
  sendCollectBeacon: (payload: { landingUrl?: string; referrerUrl?: string | null; events?: any[]; forceNewSessionTouch?: boolean }) => Promise<void>;
}) {
  const pathname = usePathname() || '/';
  const searchParams = useSearchParams();
  const lastTrackedPathRef = useRef<string | null>(null);

  useEffect(() => {
    if (!hydrated || isRestrictedWorkspace || !consentAnalytics) return;

    const searchStr = searchParams ? searchParams.toString() : '';
    const rawUrl = `${pathname}${searchStr ? `?${searchStr}` : ''}`;
    const safeUrl = sanitizeUrlForAnalytics(rawUrl);

    if (lastTrackedPathRef.current === safeUrl.fullUrl) return;
    lastTrackedPathRef.current = safeUrl.fullUrl;

    let landingUrlToSend = window.location.href;
    let referrerToSend: string | null = document.referrer || null;
    let forceTouch = false;

    try {
      const pendingRaw = sessionStorage.getItem(PENDING_ENTRY_KEY);
      if (pendingRaw) {
        const pending = JSON.parse(pendingRaw);
        if (pending?.landingUrl) {
          landingUrlToSend = pending.landingUrl;
          referrerToSend = pending.referrerUrl || referrerToSend;
          forceTouch = true;
        }
        sessionStorage.removeItem(PENDING_ENTRY_KEY);
      }
    } catch {
      // ignore
    }

    void sendCollectBeacon({
      landingUrl: landingUrlToSend,
      referrerUrl: referrerToSend,
      forceNewSessionTouch: forceTouch,
      events: [
        {
          eventName: 'page_view',
          pagePath: safeUrl.pathOnly,
          eventIdempotencyKey: `pv:${safeUrl.pathOnly}:${Math.floor(Date.now() / 2000)}`,
        },
      ],
    });

    if (ga4Id && window.gtag) {
      window.gtag('event', 'page_view', {
        page_path: safeUrl.pathOnly,
        page_location: `${window.location.origin}${safeUrl.fullUrl}`,
        page_title: document.title,
      });
    }
  }, [hydrated, consentAnalytics, pathname, searchParams, ga4Id, isRestrictedWorkspace, sendCollectBeacon]);

  return null;
}

export function AnalyticsProvider({ children }: { children: React.ReactNode }) {
  const pathname = usePathname() || '/';
  const [consent, setConsent] = useState<ConsentPreferencesDto>(DEFAULT_CONSENT_PREFERENCES);
  const [isBannerOpen, setBannerOpen] = useState(false);
  const [hydrated, setHydrated] = useState(false);

  const gtagInitializedRef = useRef(false);

  const isRestrictedWorkspace = pathname.startsWith('/admin') || pathname.startsWith('/merchant');
  const ga4Id = env.ga4MeasurementId;
  const shouldLoadGa4Script = Boolean(
    ga4Id && !isRestrictedWorkspace && (consent.analytics || consent.marketing)
  );

  useEffect(() => {
    if (typeof window === 'undefined') return;
    window.dataLayer = window.dataLayer || [];
    if (!window.gtag) {
      window.gtag = function gtag() {
        // eslint-disable-next-line prefer-rest-params
        window.dataLayer?.push(arguments);
      };
    }

    const stored = readConsentCookieClient();
    setConsent(stored);
    setBannerOpen(!stored.decisionMade && !isRestrictedWorkspace);

    if (!gtagInitializedRef.current) {
      gtagInitializedRef.current = true;
      window.gtag('consent', 'default', {
        ...toGoogleConsentModeState(stored),
        wait_for_update: 500,
      });
    }

    if (!stored.decisionMade && !isRestrictedWorkspace) {
      try {
        const currentUrl = window.location.href;
        const parsed = parseAttributionFromUrl(currentUrl, document.referrer || null);
        if (!parsed.isDirect || !sessionStorage.getItem(PENDING_ENTRY_KEY)) {
          sessionStorage.setItem(
            PENDING_ENTRY_KEY,
            JSON.stringify({
              landingUrl: parsed.landingUrl,
              referrerUrl: parsed.referrerUrl,
            })
          );
        }
      } catch {
        // Ignore sessionStorage restrictions
      }
    }

    setHydrated(true);
  }, [isRestrictedWorkspace]);

  const sendCollectBeacon = useCallback(
    async (payload: { landingUrl?: string; referrerUrl?: string | null; events?: any[]; forceNewSessionTouch?: boolean }) => {
      if (!env.analyticsEnabled || isRestrictedWorkspace) return;
      try {
        await fetch('/api/analytics/collect', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(payload),
          keepalive: true,
        });
      } catch {
        // Strictly non-blocking
      }
    },
    [isRestrictedWorkspace]
  );

  const updateConsent = useCallback(
    async (prefs: { analytics: boolean; marketing: boolean }) => {
      try {
        const res = await fetch('/api/analytics/consent', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(prefs),
        });
        const data = await res.json().catch(() => ({}));
        const next: ConsentPreferencesDto = data.consent || {
          analytics: Boolean(prefs.analytics),
          marketing: Boolean(prefs.marketing),
          decisionMade: true,
          decisionTimestamp: new Date().toISOString(),
          version: DEFAULT_CONSENT_PREFERENCES.version,
        };
        setConsent(next);
        setBannerOpen(false);

        if (window.gtag) {
          window.gtag('consent', 'update', toGoogleConsentModeState(next));
        }

        if (!next.analytics) {
          expireGaCookiesClient();
          try {
            sessionStorage.removeItem(PENDING_ENTRY_KEY);
          } catch {}
        }
      } catch {
        setBannerOpen(false);
      }
    },
    []
  );

  const withdrawConsent = useCallback(async () => {
    try {
      const res = await fetch('/api/analytics/consent', { method: 'DELETE' });
      const data = await res.json().catch(() => ({}));
      const next: ConsentPreferencesDto = data.consent || { ...DEFAULT_CONSENT_PREFERENCES };
      setConsent(next);
      setBannerOpen(true);
      expireGaCookiesClient();
      if (window.gtag) {
        window.gtag('consent', 'update', toGoogleConsentModeState(next));
      }
      try {
        sessionStorage.removeItem(PENDING_ENTRY_KEY);
      } catch {}
    } catch {
      setBannerOpen(true);
    }
  }, []);

  const trackEvent = useCallback<AnalyticsContextValue['trackEvent']>(
    (eventName, payload) => {
      if (!consent.analytics || isRestrictedWorkspace) return;
      const safeParams = stripPiiFromParams(payload?.gaParams);

      if (ga4Id && window.gtag) {
        window.gtag('event', eventName, safeParams);
      }

      void sendCollectBeacon({
        events: [
          {
            eventName,
            eventIdempotencyKey: payload?.eventIdempotencyKey,
            cartId: payload?.cartId || null,
            orderId: payload?.orderId || null,
            productId: payload?.productId || null,
            categoryHandle: payload?.categoryHandle || null,
            pagePath: typeof window !== 'undefined' ? window.location.pathname : '/',
            metadata: safeParams,
          },
        ],
      });
    },
    [consent.analytics, ga4Id, isRestrictedWorkspace, sendCollectBeacon]
  );

  return (
    <AnalyticsContext.Provider
      value={{
        consent,
        isBannerOpen,
        setBannerOpen,
        updateConsent,
        withdrawConsent,
        trackEvent,
      }}
    >
      {shouldLoadGa4Script && (
        <>
          <Script
            src={`https://www.googletagmanager.com/gtag/js?id=${encodeURIComponent(ga4Id)}`}
            strategy="afterInteractive"
          />
          <Script id="ateevra-ga4-init" strategy="afterInteractive">
            {`
              window.dataLayer = window.dataLayer || [];
              function gtag(){dataLayer.push(arguments);}
              gtag('js', new Date());
              gtag('config', '${ga4Id}', { send_page_view: false, anonymize_ip: true });
            `}
          </Script>
        </>
      )}
      <Suspense fallback={null}>
        <AnalyticsRouteTracker
          hydrated={hydrated}
          consentAnalytics={consent.analytics}
          ga4Id={ga4Id}
          isRestrictedWorkspace={isRestrictedWorkspace}
          sendCollectBeacon={sendCollectBeacon}
        />
      </Suspense>
      {children}
    </AnalyticsContext.Provider>
  );
}
