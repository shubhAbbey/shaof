'use client';

import React, { useState } from 'react';
import { useAnalytics } from '../../context/analytics-context';

export function FooterNewsletterForm() {
  const { trackEvent } = useAnalytics();
  const [email, setEmail] = useState('');
  const [marketingOptIn, setMarketingOptIn] = useState(false);
  const [status, setStatus] = useState<'idle' | 'submitting' | 'success' | 'error'>('idle');
  const [feedback, setFeedback] = useState<string | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (status === 'submitting') return;

    const clean = email.trim();
    if (!clean || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(clean)) {
      setStatus('error');
      setFeedback('Please enter a valid email address.');
      return;
    }
    if (!marketingOptIn) {
      setStatus('error');
      setFeedback('Please tick the newsletter consent checkbox to subscribe.');
      return;
    }

    setStatus('submitting');
    setFeedback(null);
    try {
      const res = await fetch('/api/leads', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          leadType: 'newsletter_subscription',
          email: clean,
          marketingOptIn: true,
          landingUrl: typeof window !== 'undefined' ? window.location.pathname : '/',
        }),
      });
      const data = await res.json().catch(() => ({}));
      if (res.ok && data.success) {
        setStatus('success');
        setFeedback(data.message || 'Subscribed to ATEEVRA updates.');
        setEmail('');
        setMarketingOptIn(false);
        trackEvent('generate_lead', {
          gaParams: { lead_type: 'newsletter_subscription', currency: 'INR', value: 0 },
        });
      } else {
        setStatus('error');
        setFeedback(data.message || 'Subscription failed. Please try again.');
      }
    } catch {
      setStatus('error');
      setFeedback('Network error. Please try again.');
    }
  };

  return (
    <form onSubmit={handleSubmit} className="pt-2 space-y-2" noValidate>
      <p className="text-xs font-semibold text-gray-900">Stay updated with exclusive offers:</p>
      <div className="flex max-w-sm">
        <input
          type="email"
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          placeholder="Enter your email"
          aria-label="Email for newsletter"
          required
          className="h-9 w-full rounded-l-md border border-gray-300 px-3 text-xs focus:border-brand-500 focus:outline-none"
        />
        <button
          type="submit"
          disabled={status === 'submitting'}
          className="h-9 rounded-r-md bg-brand-600 px-4 text-xs font-bold text-white hover:bg-brand-700 disabled:opacity-50"
        >
          {status === 'submitting' ? '...' : 'Subscribe'}
        </button>
      </div>
      <label className="flex items-start gap-2 text-[11px] text-gray-600 max-w-sm cursor-pointer">
        <input
          type="checkbox"
          checked={marketingOptIn}
          onChange={(e) => setMarketingOptIn(e.target.checked)}
          className="mt-0.5 h-3.5 w-3.5 accent-[#881337] rounded"
        />
        <span>I agree to receive promotional newsletter emails from ATEEVRA.</span>
      </label>
      {feedback && (
        <p
          role="status"
          className={`text-[11px] font-medium ${status === 'success' ? 'text-emerald-700' : 'text-red-600'}`}
        >
          {feedback}
        </p>
      )}
    </form>
  );
}

export function CookiePreferencesTrigger() {
  const { setBannerOpen, consent, withdrawConsent } = useAnalytics();

  return (
    <div className="flex items-center gap-3">
      <button
        type="button"
        onClick={() => setBannerOpen(true)}
        className="text-xs text-gray-500 underline hover:text-gray-800"
      >
        Cookie Preferences
      </button>
      {consent.decisionMade && (consent.analytics || consent.marketing) && (
        <button
          type="button"
          onClick={() => void withdrawConsent()}
          className="text-xs text-gray-500 underline hover:text-red-700"
        >
          Withdraw Consent
        </button>
      )}
    </div>
  );
}
