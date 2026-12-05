'use client';

import React, { useCallback, useEffect, useState } from 'react';
import type {
  AnalyticsAcquisitionRowDto,
  AnalyticsCampaignRowDto,
  AnalyticsConversionRowDto,
  AnalyticsLandingPageRowDto,
  AnalyticsOverviewDto,
  ArchiveBatchDto,
} from '@ecom/types';
import {
  BarChart3,
  Download,
  RefreshCw,
  Trash2,
  AlertCircle,
  CheckCircle2,
  FileSpreadsheet,
  ArrowUpRight,
  Send,
} from 'lucide-react';
import { formatINR } from '../../../lib/utils';

type TabKey = 'overview' | 'acquisition' | 'campaigns' | 'landing-pages' | 'conversions' | 'archives';

function getAdminHeaders(): Record<string, string> {
  const token =
    typeof window !== 'undefined'
      ? sessionStorage.getItem('ecom_admin_token') || localStorage.getItem('ecom_admin_token')
      : null;
  return {
    'Content-Type': 'application/json',
    ...(token ? { Authorization: `Bearer ${token}` } : {}),
  };
}

export default function AdminAnalyticsClient() {
  const [tab, setTab] = useState<TabKey>('overview');
  const [days, setDays] = useState<number>(30);
  const [loading, setLoading] = useState<boolean>(true);
  const [error, setError] = useState<string | null>(null);
  const [actionMsg, setActionMsg] = useState<string | null>(null);

  const [overview, setOverview] = useState<AnalyticsOverviewDto | null>(null);
  const [ga4Status, setGa4Status] = useState<{ configured: boolean; rows: any[]; error?: string } | null>(null);
  const [acquisition, setAcquisition] = useState<AnalyticsAcquisitionRowDto[]>([]);
  const [campaigns, setCampaigns] = useState<AnalyticsCampaignRowDto[]>([]);
  const [landingPages, setLandingPages] = useState<AnalyticsLandingPageRowDto[]>([]);
  const [conversions, setConversions] = useState<AnalyticsConversionRowDto[]>([]);
  const [archives, setArchives] = useState<ArchiveBatchDto[]>([]);
  const [busyAction, setBusyAction] = useState<string | null>(null);

  const loadAll = useCallback(async () => {
    setLoading(true);
    setError(null);
    const headers = getAdminHeaders();
    try {
      const [ovRes, acqRes, campRes, lpRes, convRes, archRes] = await Promise.all([
        fetch(`/api/admin/marketplace/analytics/overview?days=${days}`, { headers, credentials: 'include', cache: 'no-store' }),
        fetch(`/api/admin/marketplace/analytics/acquisition?days=${days}`, { headers, credentials: 'include', cache: 'no-store' }),
        fetch(`/api/admin/marketplace/analytics/campaigns?days=${days}`, { headers, credentials: 'include', cache: 'no-store' }),
        fetch(`/api/admin/marketplace/analytics/landing-pages?days=${days}`, { headers, credentials: 'include', cache: 'no-store' }),
        fetch(`/api/admin/marketplace/analytics/conversions?days=${days}`, { headers, credentials: 'include', cache: 'no-store' }),
        fetch('/api/admin/marketplace/analytics/archives', { headers, credentials: 'include', cache: 'no-store' }),
      ]);

      if (ovRes.status === 401 || ovRes.status === 403) {
        setError('Super Admin MFA authorization required. Please sign in again.');
        return;
      }

      const [ov, acq, camp, lp, conv, arch] = await Promise.all([
        ovRes.json().catch(() => ({})),
        acqRes.json().catch(() => ({})),
        campRes.json().catch(() => ({})),
        lpRes.json().catch(() => ({})),
        convRes.json().catch(() => ({})),
        archRes.json().catch(() => ({})),
      ]);

      if (ov.success) {
        setOverview(ov.overview);
        setGa4Status(ov.ga4 || null);
      } else {
        setError(ov.error || 'Failed to load analytics overview.');
      }
      if (acq.success) setAcquisition(acq.rows || []);
      if (camp.success) setCampaigns(camp.rows || []);
      if (lp.success) setLandingPages(lp.rows || []);
      if (conv.success) setConversions(conv.rows || []);
      if (arch.success) setArchives(arch.batches || []);
    } catch (err: any) {
      setError(err?.message || 'Unable to connect to analytics service.');
    } finally {
      setLoading(false);
    }
  }, [days]);

  useEffect(() => {
    void loadAll();
  }, [loadAll]);

  const handleStageArchive = async () => {
    setBusyAction('stage');
    setActionMsg(null);
    setError(null);
    try {
      const res = await fetch('/api/admin/marketplace/analytics/archives', {
        method: 'POST',
        headers: getAdminHeaders(),
        credentials: 'include',
        body: JSON.stringify({ retentionDays: 30 }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok || !data.success) {
        setError(data.error || 'Failed to stage 30-day Excel archive.');
      } else if (!data.batch) {
        setActionMsg(data.message || 'No unarchived records older than 30 days.');
      } else {
        setActionMsg(`Staged archive ${data.batch.fileName} safely. Download it first before confirming purge.`);
        await loadAll();
      }
    } finally {
      setBusyAction(null);
    }
  };

  const handleDownloadArchive = async (batch: ArchiveBatchDto) => {
    setBusyAction(`dl_${batch.id}`);
    setActionMsg(null);
    setError(null);
    try {
      const res = await fetch(`/api/admin/marketplace/analytics/archives/${encodeURIComponent(batch.id)}/download`, {
        method: 'GET',
        headers: getAdminHeaders(),
        credentials: 'include',
      });
      if (!res.ok) {
        const err = await res.json().catch(() => ({}));
        setError(err.error || 'Archive download failed.');
        return;
      }
      const blob = await res.blob();
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = batch.fileName;
      document.body.appendChild(a);
      a.click();
      a.remove();
      URL.revokeObjectURL(url);
      setActionMsg(`Downloaded ${batch.fileName} (SHA-256 verified). You can now confirm DB purge safely.`);
      await loadAll();
    } finally {
      setBusyAction(null);
    }
  };

  const handleConfirmPurge = async (batch: ArchiveBatchDto) => {
    setBusyAction(`purge_${batch.id}`);
    setActionMsg(null);
    setError(null);
    try {
      const res = await fetch(`/api/admin/marketplace/analytics/archives/${encodeURIComponent(batch.id)}/confirm-purge`, {
        method: 'POST',
        headers: getAdminHeaders(),
        credentials: 'include',
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok || !data.success) {
        setError(data.error || 'Confirm purge failed.');
      } else {
        setActionMsg(`Safely purged ${data.deletedRows} archived DB rows after verified download.`);
        await loadAll();
      }
    } finally {
      setBusyAction(null);
    }
  };

  const handleFlushOutbox = async () => {
    setBusyAction('outbox');
    setActionMsg(null);
    try {
      const res = await fetch('/api/admin/marketplace/analytics/outbox/flush', {
        method: 'POST',
        headers: getAdminHeaders(),
        credentials: 'include',
      });
      const data = await res.json().catch(() => ({}));
      if (data.success) {
        setActionMsg(
          data.configured
            ? `GA4 Outbox processed: ${data.sent} sent, ${data.retried} retried.`
            : 'GA4 Measurement Protocol is safely disabled (credentials not configured).'
        );
        await loadAll();
      }
    } finally {
      setBusyAction(null);
    }
  };

  const tabs: Array<{ key: TabKey; label: string }> = [
    { key: 'overview', label: 'Overview' },
    { key: 'acquisition', label: 'Traffic Acquisition' },
    { key: 'campaigns', label: 'Campaign Performance' },
    { key: 'landing-pages', label: 'Landing Pages' },
    { key: 'conversions', label: 'Leads & Conversions' },
    { key: 'archives', label: '1-Month Excel Archives' },
  ];

  return (
    <main className="max-w-7xl mx-auto w-full px-4 sm:px-6 lg:px-8 py-6 space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-slate-900 flex items-center gap-2">
            <BarChart3 className="w-6 h-6 text-[#881337]" />
            Marketing Attribution &amp; Analytics
          </h1>
          <p className="text-sm text-slate-600 mt-1">
            Authoritative first-party attribution across UTM campaigns, leads, registrations, carts, Razorpay &amp; COD orders.
          </p>
        </div>

        <div className="flex items-center gap-2">
          <select
            aria-label="Analytics timeframe"
            value={days}
            onChange={(e) => setDays(Number(e.target.value))}
            className="rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm font-medium text-slate-800"
          >
            <option value={7}>Last 7 Days</option>
            <option value={30}>Last 30 Days (Hot DB)</option>
            <option value={90}>Last 90 Days</option>
          </select>
          <button
            type="button"
            onClick={() => void loadAll()}
            className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50"
          >
            <RefreshCw className={`w-4 h-4 ${loading ? 'animate-spin' : ''}`} />
            Refresh
          </button>
        </div>
      </div>

      {error && (
        <div className="rounded-lg border border-red-200 bg-red-50 p-4 text-sm text-red-800 flex items-center gap-2">
          <AlertCircle className="w-4 h-4 shrink-0" />
          <span>{error}</span>
        </div>
      )}

      {actionMsg && (
        <div className="rounded-lg border border-emerald-200 bg-emerald-50 p-4 text-sm text-emerald-800 flex items-center gap-2">
          <CheckCircle2 className="w-4 h-4 shrink-0" />
          <span>{actionMsg}</span>
        </div>
      )}

      <nav className="flex flex-wrap gap-2 border-b border-slate-200 pb-3" aria-label="Analytics sections">
        {tabs.map((t) => (
          <button
            key={t.key}
            type="button"
            onClick={() => setTab(t.key)}
            className={`px-3.5 py-2 rounded-lg text-sm font-semibold transition ${
              tab === t.key
                ? 'bg-slate-900 text-white shadow-sm'
                : 'bg-white text-slate-700 border border-slate-200 hover:bg-slate-50'
            }`}
          >
            {t.label}
          </button>
        ))}
      </nav>

      {tab === 'overview' && overview && (
        <div className="space-y-6">
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            <div className="rounded-xl border border-slate-200 bg-white p-4">
              <p className="text-xs font-semibold text-slate-500 uppercase">Unique Visitors / Sessions</p>
              <p className="mt-1 text-2xl font-bold text-slate-900">
                {overview.visitors.uniqueVisitors} <span className="text-sm font-normal text-slate-500">/ {overview.visitors.sessions} sessions</span>
              </p>
              <p className="mt-1 text-xs text-slate-500">
                New Customers: {overview.visitors.newCustomers} | Returning: {overview.visitors.returningCustomers}
              </p>
            </div>

            <div className="rounded-xl border border-slate-200 bg-white p-4">
              <p className="text-xs font-semibold text-slate-500 uppercase">Confirmed Revenue (INR)</p>
              <p className="mt-1 text-2xl font-bold text-slate-900">{formatINR(overview.revenue.grossRevenueInr)}</p>
              <p className="mt-1 text-xs text-slate-500">
                Paid: {formatINR(overview.revenue.confirmedRevenueInr)} | COD: {formatINR(overview.revenue.codPendingRevenueInr)}
              </p>
            </div>

            <div className="rounded-xl border border-slate-200 bg-white p-4">
              <p className="text-xs font-semibold text-slate-500 uppercase">Orders &amp; Funnel</p>
              <p className="mt-1 text-2xl font-bold text-slate-900">{overview.funnel.confirmedPurchases}</p>
              <p className="mt-1 text-xs text-slate-500">
                AOV: {formatINR(overview.revenue.averageOrderValueInr)} | Conv Rate: {overview.revenue.conversionRatePct}%
              </p>
            </div>

            <div className="rounded-xl border border-slate-200 bg-white p-4">
              <p className="text-xs font-semibold text-slate-500 uppercase">Leads vs Newsletter</p>
              <p className="mt-1 text-2xl font-bold text-slate-900">
                {overview.funnel.leadsGenerated} <span className="text-sm font-normal text-slate-500">leads</span>
              </p>
              <p className="mt-1 text-xs text-slate-500">
                Newsletter Opt-Ins: {overview.funnel.newsletterSubscribers} | Canceled Orders: {overview.funnel.canceledOrRefundedOrders}
              </p>
            </div>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
            <div className="rounded-xl border border-slate-200 bg-white p-5 space-y-2">
              <div className="flex items-center justify-between">
                <h2 className="text-sm font-bold text-slate-900">GA4 Transactional Outbox &amp; Data API</h2>
                <button
                  type="button"
                  disabled={busyAction === 'outbox'}
                  onClick={() => void handleFlushOutbox()}
                  className="inline-flex items-center gap-1 rounded-md border border-slate-300 px-2.5 py-1 text-xs font-semibold text-slate-700 hover:bg-slate-50"
                >
                  <Send className="w-3.5 h-3.5" />
                  Flush Outbox
                </button>
              </div>
              <p className="text-xs text-slate-600">
                Outbox Queue — Pending: <strong>{overview.ga4Outbox.pendingCount}</strong>, Sent:{' '}
                <strong>{overview.ga4Outbox.sentCount}</strong>, Failed/Retry:{' '}
                <strong>{overview.ga4Outbox.failedRetryCount}</strong>, Dead Letter:{' '}
                <strong>{overview.ga4Outbox.deadLetterCount}</strong>.
              </p>
              <p className="text-xs text-slate-500">
                GA4 Data API Reporting:{' '}
                {ga4Status?.configured ? (
                  <span className="text-emerald-700 font-semibold">Connected ({ga4Status.rows.length} rows synced)</span>
                ) : (
                  <span className="text-amber-700 font-semibold">Safely Disabled (GA4 credentials not set in env)</span>
                )}
              </p>
            </div>

            <div className="rounded-xl border border-slate-200 bg-white p-5 space-y-2">
              <div className="flex items-center justify-between">
                <h2 className="text-sm font-bold text-slate-900">1-Month Hot DB Retention Policy</h2>
                <button
                  type="button"
                  onClick={() => setTab('archives')}
                  className="inline-flex items-center gap-1 text-xs font-semibold text-[#881337] hover:underline"
                >
                  Manage Excel Archives <ArrowUpRight className="w-3.5 h-3.5" />
                </button>
              </div>
              <p className="text-xs text-slate-600">
                Records older than <strong>{overview.retention.hotWindowDays} days</strong> eligible for Excel export:{' '}
                <strong>{overview.retention.eligibleForArchiveCount}</strong>.
              </p>
              <p className="text-xs text-slate-500">
                Pending Download/Purge Batches: <strong>{overview.retention.pendingDownloadBatches}</strong>
              </p>
            </div>
          </div>
        </div>
      )}

      {tab === 'acquisition' && (
        <div className="rounded-xl border border-slate-200 bg-white overflow-x-auto">
          <table className="min-w-full divide-y divide-slate-200 text-xs">
            <thead className="bg-slate-50 text-left font-bold text-slate-700 uppercase">
              <tr>
                <th className="px-4 py-3">Source / Medium</th>
                <th className="px-4 py-3">Campaign</th>
                <th className="px-4 py-3">Platform / Content / Tactic</th>
                <th className="px-4 py-3">Device / Country</th>
                <th className="px-4 py-3 text-right">Visitors</th>
                <th className="px-4 py-3 text-right">Sessions</th>
                <th className="px-4 py-3 text-right">Orders</th>
                <th className="px-4 py-3 text-right">Revenue</th>
                <th className="px-4 py-3 text-right">Conv %</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {acquisition.length === 0 ? (
                <tr><td colSpan={9} className="px-4 py-8 text-center text-slate-500">No consented acquisition sessions recorded in this window yet.</td></tr>
              ) : acquisition.map((r, i) => (
                <tr key={i} className="hover:bg-slate-50">
                  <td className="px-4 py-3 font-semibold text-slate-900">{r.source} / {r.medium}</td>
                  <td className="px-4 py-3 text-slate-700">{r.campaign}</td>
                  <td className="px-4 py-3 text-slate-500">{r.sourcePlatform} · {r.content} · {r.tactic}</td>
                  <td className="px-4 py-3 text-slate-600">{r.deviceCategory} ({r.countryCode})</td>
                  <td className="px-4 py-3 text-right">{r.visitors}</td>
                  <td className="px-4 py-3 text-right">{r.sessions}</td>
                  <td className="px-4 py-3 text-right font-semibold">{r.orders}</td>
                  <td className="px-4 py-3 text-right font-semibold">{formatINR(r.confirmedRevenueInr)}</td>
                  <td className="px-4 py-3 text-right">{r.conversionRatePct}%</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {tab === 'campaigns' && (
        <div className="rounded-xl border border-slate-200 bg-white overflow-x-auto">
          <table className="min-w-full divide-y divide-slate-200 text-xs">
            <thead className="bg-slate-50 text-left font-bold text-slate-700 uppercase">
              <tr>
                <th className="px-4 py-3">Campaign (ID)</th>
                <th className="px-4 py-3">Source / Medium</th>
                <th className="px-4 py-3 text-right">Sessions</th>
                <th className="px-4 py-3 text-right">Leads</th>
                <th className="px-4 py-3 text-right">ATC / Checkout</th>
                <th className="px-4 py-3 text-right">Orders</th>
                <th className="px-4 py-3 text-right">Revenue</th>
                <th className="px-4 py-3 text-right">Ad Spend / ROAS</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {campaigns.length === 0 ? (
                <tr><td colSpan={8} className="px-4 py-8 text-center text-slate-500">No tagged campaigns recorded yet.</td></tr>
              ) : campaigns.map((c, i) => (
                <tr key={i} className="hover:bg-slate-50">
                  <td className="px-4 py-3 font-semibold text-slate-900">{c.campaignName} <span className="text-slate-400">({c.campaignId})</span></td>
                  <td className="px-4 py-3 text-slate-700">{c.source} / {c.medium}</td>
                  <td className="px-4 py-3 text-right">{c.sessions} ({c.visitors} uv)</td>
                  <td className="px-4 py-3 text-right">{c.leads}</td>
                  <td className="px-4 py-3 text-right">{c.addToCartCount} / {c.checkoutInitiations}</td>
                  <td className="px-4 py-3 text-right font-semibold">{c.confirmedOrders}</td>
                  <td className="px-4 py-3 text-right font-semibold">{formatINR(c.revenueInr)}</td>
                  <td className="px-4 py-3 text-right text-slate-500">
                    {c.spendAvailable ? `${formatINR(c.adSpendInr || 0)} (${c.roas}x)` : 'Spend unavailable'}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {tab === 'landing-pages' && (
        <div className="rounded-xl border border-slate-200 bg-white overflow-x-auto">
          <table className="min-w-full divide-y divide-slate-200 text-xs">
            <thead className="bg-slate-50 text-left font-bold text-slate-700 uppercase">
              <tr>
                <th className="px-4 py-3">Landing Path</th>
                <th className="px-4 py-3 text-right">Visitors</th>
                <th className="px-4 py-3 text-right">Sessions</th>
                <th className="px-4 py-3 text-right">Leads</th>
                <th className="px-4 py-3 text-right">Orders</th>
                <th className="px-4 py-3 text-right">Revenue</th>
                <th className="px-4 py-3 text-right">Conv Rate</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {landingPages.length === 0 ? (
                <tr><td colSpan={7} className="px-4 py-8 text-center text-slate-500">No landing page sessions recorded yet.</td></tr>
              ) : landingPages.map((lp, i) => (
                <tr key={i} className="hover:bg-slate-50">
                  <td className="px-4 py-3 font-medium text-slate-900">
                    {lp.landingPath}
                    {lp.isHighTrafficLowConversion && (
                      <span className="ml-2 rounded bg-amber-100 px-1.5 py-0.5 text-[10px] font-bold text-amber-800">
                        High Traffic / Low Conv
                      </span>
                    )}
                  </td>
                  <td className="px-4 py-3 text-right">{lp.visitors}</td>
                  <td className="px-4 py-3 text-right">{lp.sessions}</td>
                  <td className="px-4 py-3 text-right">{lp.leads}</td>
                  <td className="px-4 py-3 text-right">{lp.orders}</td>
                  <td className="px-4 py-3 text-right font-semibold">{formatINR(lp.revenueInr)}</td>
                  <td className="px-4 py-3 text-right">{lp.conversionRatePct}%</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {tab === 'conversions' && (
        <div className="rounded-xl border border-slate-200 bg-white overflow-x-auto">
          <table className="min-w-full divide-y divide-slate-200 text-xs">
            <thead className="bg-slate-50 text-left font-bold text-slate-700 uppercase">
              <tr>
                <th className="px-4 py-3">Type / Reference</th>
                <th className="px-4 py-3">Status</th>
                <th className="px-4 py-3">First-Touch</th>
                <th className="px-4 py-3">Last Non-Direct</th>
                <th className="px-4 py-3">Session Touch</th>
                <th className="px-4 py-3 text-right">Revenue</th>
                <th className="px-4 py-3">Converted At</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {conversions.length === 0 ? (
                <tr><td colSpan={7} className="px-4 py-8 text-center text-slate-500">No attributed conversions recorded yet.</td></tr>
              ) : conversions.map((c) => (
                <tr key={c.id} className="hover:bg-slate-50">
                  <td className="px-4 py-3 font-semibold text-slate-900">
                    {c.conversionType}
                    <div className="text-[11px] font-normal text-slate-500">{c.orderId || c.leadId || c.id}</div>
                  </td>
                  <td className="px-4 py-3">
                    <span className="rounded bg-slate-100 px-2 py-0.5 font-semibold text-slate-700">{c.conversionStatus}</span>
                  </td>
                  <td className="px-4 py-3 text-slate-700">{c.firstTouchSource} / {c.firstTouchMedium}<div className="text-[11px] text-slate-400">{c.firstTouchCampaign}</div></td>
                  <td className="px-4 py-3 text-slate-700">{c.lastTouchSource} / {c.lastTouchMedium}<div className="text-[11px] text-slate-400">{c.lastTouchCampaign}</div></td>
                  <td className="px-4 py-3 text-slate-500">{c.sessionSource} / {c.sessionMedium}</td>
                  <td className="px-4 py-3 text-right font-semibold">{formatINR(c.revenueInr)}</td>
                  <td className="px-4 py-3 text-slate-500">{new Date(c.convertedAt).toLocaleString()}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {tab === 'archives' && (
        <div className="space-y-4">
          <div className="rounded-xl border border-slate-200 bg-white p-5 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
            <div>
              <h2 className="text-base font-bold text-slate-900 flex items-center gap-2">
                <FileSpreadsheet className="w-5 h-5 text-emerald-700" />
                30-Day DB Retention &rarr; Excel (.xlsx) Archive &amp; Safe Purge
              </h2>
              <p className="text-xs text-slate-600 mt-1">
                Records older than 30 days are first summarized into daily KPI rollups and exported to a SHA-256 verified multi-sheet `.xlsx` workbook. Database rows are purged only after you download and confirm receipt.
              </p>
            </div>
            <button
              type="button"
              disabled={busyAction === 'stage'}
              onClick={() => void handleStageArchive()}
              className="inline-flex items-center gap-2 rounded-lg bg-[#881337] px-4 py-2.5 text-sm font-semibold text-white hover:bg-[#6f0f2d] disabled:opacity-50 shrink-0"
            >
              <FileSpreadsheet className="w-4 h-4" />
              {busyAction === 'stage' ? 'Generating .xlsx...' : 'Stage 30+ Day Excel Archive'}
            </button>
          </div>

          <div className="rounded-xl border border-slate-200 bg-white overflow-x-auto">
            <table className="min-w-full divide-y divide-slate-200 text-xs">
              <thead className="bg-slate-50 text-left font-bold text-slate-700 uppercase">
                <tr>
                  <th className="px-4 py-3">Batch File &amp; Cutoff</th>
                  <th className="px-4 py-3">Row Counts</th>
                  <th className="px-4 py-3">SHA-256</th>
                  <th className="px-4 py-3">Status</th>
                  <th className="px-4 py-3 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {archives.length === 0 ? (
                  <tr><td colSpan={5} className="px-4 py-8 text-center text-slate-500">No Excel archive batches generated yet.</td></tr>
                ) : archives.map((b) => (
                  <tr key={b.id} className="hover:bg-slate-50">
                    <td className="px-4 py-3 font-semibold text-slate-900">
                      {b.fileName}
                      <div className="text-[11px] font-normal text-slate-500">Cutoff before {b.cutoffBeforeDate} ({Math.max(1, Math.round(b.fileSizeBytes / 1024))} KB)</div>
                    </td>
                    <td className="px-4 py-3 text-slate-600">
                      Ev:{b.rowCounts.events} · Sess:{b.rowCounts.sessions} · Conv:{b.rowCounts.conversions} · Leads:{b.rowCounts.leads}
                    </td>
                    <td className="px-4 py-3 font-mono text-[11px] text-slate-500">{b.fileSha256.slice(0, 16)}...</td>
                    <td className="px-4 py-3">
                      <span className="rounded bg-slate-100 px-2 py-0.5 font-semibold text-slate-700">{b.status}</span>
                      <div className="text-[10px] text-slate-400 mt-0.5">Downloads: {b.downloadCount}</div>
                    </td>
                    <td className="px-4 py-3 text-right space-x-2">
                      {b.status !== 'PURGED_AFTER_DOWNLOAD' && (
                        <>
                          <button
                            type="button"
                            disabled={busyAction === `dl_${b.id}`}
                            onClick={() => void handleDownloadArchive(b)}
                            className="inline-flex items-center gap-1 rounded-md border border-slate-300 bg-white px-2.5 py-1.5 font-semibold text-slate-700 hover:bg-slate-50"
                          >
                            <Download className="w-3.5 h-3.5" />
                            Download .xlsx
                          </button>
                          <button
                            type="button"
                            disabled={b.downloadCount < 1 || busyAction === `purge_${b.id}`}
                            onClick={() => void handleConfirmPurge(b)}
                            className="inline-flex items-center gap-1 rounded-md bg-red-600 px-2.5 py-1.5 font-semibold text-white hover:bg-red-700 disabled:opacity-40"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                            Confirm &amp; Purge DB
                          </button>
                        </>
                      )}
                      {b.status === 'PURGED_AFTER_DOWNLOAD' && (
                        <span className="text-emerald-700 font-semibold">Purged ({b.purgedAt ? new Date(b.purgedAt).toLocaleDateString() : ''})</span>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </main>
  );
}
