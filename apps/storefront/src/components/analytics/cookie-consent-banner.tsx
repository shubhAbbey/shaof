'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import { ShieldCheck, SlidersHorizontal, X } from 'lucide-react';
import { useAnalytics } from '../../context/analytics-context';

export function CookieConsentBanner() {
  const { consent, isBannerOpen, setBannerOpen, updateConsent } = useAnalytics();
  const [showCustomize, setShowCustomize] = useState(false);
  const [analyticsChecked, setAnalyticsChecked] = useState(consent.analytics);
  const [marketingChecked, setMarketingChecked] = useState(consent.marketing);
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    setAnalyticsChecked(consent.analytics);
    setMarketingChecked(consent.marketing);
  }, [consent.analytics, consent.marketing, isBannerOpen]);

  if (!isBannerOpen) return null;

  const handleDecision = async (prefs: { analytics: boolean; marketing: boolean }) => {
    setSubmitting(true);
    try {
      await updateConsent(prefs);
      setShowCustomize(false);
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <aside
      role="dialog"
      aria-label="Privacy and cookie preferences"
      data-testid="cookie-consent-banner"
      className="fixed inset-x-3 bottom-16 lg:bottom-4 lg:left-6 lg:right-auto lg:max-w-lg z-50 rounded-xl border border-gray-200 bg-white/95 backdrop-blur-md shadow-2xl p-4 sm:p-5 text-gray-900"
    >
      <div className="flex items-start justify-between gap-3">
        <div className="flex items-center gap-2">
          <span className="inline-flex h-8 w-8 items-center justify-center rounded-lg bg-[#881337]/10 text-[#881337]">
            <ShieldCheck className="h-4 w-4" />
          </span>
          <div>
            <h2 className="text-sm font-bold text-gray-900">Your Privacy &amp; Cookie Choices</h2>
            <p className="text-[11px] text-gray-500">Opt-in required for analytics &amp; campaign attribution</p>
          </div>
        </div>
        {consent.decisionMade && (
          <button
            type="button"
            onClick={() => setBannerOpen(false)}
            aria-label="Close privacy preferences"
            className="rounded-md p-1 text-gray-400 hover:bg-gray-100 hover:text-gray-700"
          >
            <X className="h-4 w-4" />
          </button>
        )}
      </div>

      <p className="mt-2.5 text-xs text-gray-600 leading-relaxed">
        ATEEVRA uses strictly necessary cookies for your shopping bag and sign-in. Optional{' '}
        <strong>Analytics</strong> and <strong>Marketing</strong> cookies stay disabled unless you opt in. Read our{' '}
        <Link href="/policies/privacy-policy" className="underline text-[#881337] hover:text-[#6f0f2d]">
          Privacy Policy
        </Link>
        .
      </p>

      {showCustomize && (
        <div className="mt-3 space-y-2.5 rounded-lg border border-gray-200 bg-gray-50 p-3 text-xs">
          <div className="flex items-center justify-between gap-2">
            <div>
              <p className="font-semibold text-gray-900">Strictly Necessary</p>
              <p className="text-[11px] text-gray-500">Session security, shopping bag, checkout</p>
            </div>
            <span className="rounded bg-gray-200 px-2 py-0.5 text-[10px] font-bold text-gray-700">Always Active</span>
          </div>

          <label className="flex items-start justify-between gap-3 cursor-pointer">
            <div>
              <span className="font-semibold text-gray-900 block">Analytics &amp; Attribution</span>
              <span className="text-[11px] text-gray-500">Helps understand campaign &amp; store performance (no PII shared)</span>
            </div>
            <input
              type="checkbox"
              checked={analyticsChecked}
              onChange={(e) => setAnalyticsChecked(e.target.checked)}
              className="mt-0.5 h-4 w-4 accent-[#881337] rounded"
            />
          </label>

          <label className="flex items-start justify-between gap-3 cursor-pointer">
            <div>
              <span className="font-semibold text-gray-900 block">Marketing &amp; Ad Measurement</span>
              <span className="text-[11px] text-gray-500">Enables Google Consent Mode ad measurement parameters</span>
            </div>
            <input
              type="checkbox"
              checked={marketingChecked}
              onChange={(e) => setMarketingChecked(e.target.checked)}
              className="mt-0.5 h-4 w-4 accent-[#881337] rounded"
            />
          </label>
        </div>
      )}

      <div className="mt-3.5 flex flex-wrap items-center justify-end gap-2">
        <button
          type="button"
          disabled={submitting}
          onClick={() => handleDecision({ analytics: false, marketing: false })}
          className="rounded-md border border-gray-300 bg-white px-3 py-1.5 text-xs font-semibold text-gray-700 hover:bg-gray-50 disabled:opacity-50"
        >
          Reject All
        </button>

        {!showCustomize ? (
          <button
            type="button"
            disabled={submitting}
            onClick={() => setShowCustomize(true)}
            className="inline-flex items-center gap-1.5 rounded-md border border-gray-300 bg-white px-3 py-1.5 text-xs font-semibold text-gray-700 hover:bg-gray-50"
          >
            <SlidersHorizontal className="h-3.5 w-3.5" />
            Customize
          </button>
        ) : (
          <button
            type="button"
            disabled={submitting}
            onClick={() => handleDecision({ analytics: analyticsChecked, marketing: marketingChecked })}
            className="rounded-md border border-[#881337] bg-white px-3 py-1.5 text-xs font-semibold text-[#881337] hover:bg-rose-50 disabled:opacity-50"
          >
            Save Preferences
          </button>
        )}

        <button
          type="button"
          disabled={submitting}
          onClick={() => handleDecision({ analytics: true, marketing: true })}
          className="rounded-md bg-[#881337] px-3.5 py-1.5 text-xs font-semibold text-white hover:bg-[#6f0f2d] disabled:opacity-50"
        >
          Accept All
        </button>
      </div>
    </aside>
  );
}
