import React, { useState, useEffect, useCallback } from 'react';
import {
  Activity,
  CheckCircle2,
  AlertTriangle,
  RefreshCw,
  Play,
  ExternalLink,
  XCircle,
  Loader2,
  Clock,
  ShieldCheck,
  FileText,
  GitBranch,
  Ban,
  Globe,
  SlidersHorizontal,
  Sparkles,
  Upload,
  Bell,
  Link2Off,
  Download,
  Database,
  ShieldAlert,
  EyeOff,
} from 'lucide-react';

function getStaffAuthHeaders(includeJson = false): Record<string, string> {
  let token = '';
  try {
    token = sessionStorage.getItem('csc_admin_token') || '';
  } catch {}
  const headers: Record<string, string> = {
    Authorization: `Bearer ${token}`,
    'x-admin-token': token,
  };
  if (includeJson) {
    headers['Content-Type'] = 'application/json';
  }
  return headers;
}

function isSafeHttpUrl(url?: string): boolean {
  if (!url) return false;
  return /^https?:\/\//i.test(url.trim());
}

function formatIst(iso?: string): string {
  if (!iso) return 'Not yet extracted';
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return iso;
  return (
    d.toLocaleString('en-IN', {
      timeZone: 'Asia/Kolkata',
      day: '2-digit',
      month: 'short',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
      hour12: true,
    }) + ' IST'
  );
}

function formatErrorCategoryLabel(cat?: string): string {
  switch (cat) {
    case 'dns':
      return 'DNS';
    case 'tls':
      return 'TLS / SSL';
    case 'timeout':
      return 'TIMEOUT';
    case 'network':
      return 'SOCKET / NET';
    case 'http_restricted':
      return 'HTTP 403 / WAF';
    case 'http_error':
      return 'HTTP ERROR';
    case 'robots':
      return 'ROBOTS.TXT';
    case 'empty_js_shell':
      return 'JS SPA SHELL';
    case 'parse_empty':
      return '0 NOTICES';
    case 'allowlist':
      return 'ALLOWLIST';
    default:
      return cat ? cat.toUpperCase() : 'ERROR';
  }
}

type DetailTab =
  | 'published'
  | 'updated'
  | 'drafts'
  | 'duplicates'
  | 'failed'
  | 'reachable_empty'
  | 'broken'
  | 'sources'
  | 'history';

type SourceFilter =
  | 'all'
  | 'extracted'
  | 'reachable_no_notices'
  | 'restricted'
  | 'failing'
  | 'core'
  | 'rrb_regional'
  | 'existing_portal';

export default function AdminAutoSyncPanel() {
  const [statusData, setStatusData] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [scanningMode, setScanningMode] = useState<'none' | 'live' | 'dry_run' | 'retry'>('none');
  const [retryingSourceId, setRetryingSourceId] = useState<string | null>(null);
  const [exportingFormat, setExportingFormat] = useState<'none' | 'json' | 'csv'>('none');
  const [savingToggle, setSavingToggle] = useState(false);
  const [publishingDraftId, setPublishingDraftId] = useState<string | null>(null);
  const [activeTab, setActiveTab] = useState<DetailTab>('sources');
  const [sourceGroupFilter, setSourceGroupFilter] = useState<SourceFilter>('all');
  const [banner, setBanner] = useState<{ type: 'success' | 'warning' | 'error'; text: string } | null>(null);

  const loadStatus = useCallback(async () => {
    setLoading(true);
    try {
      const res = await fetch('/api/staff/auto-sync/status', {
        headers: getStaffAuthHeaders(),
      });
      const data = await res.json();
      if (res.ok && data.success) {
        setStatusData(data);
      }
    } catch (err: any) {
      setBanner({ type: 'error', text: err?.message || 'Unable to load Auto-Sync status.' });
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadStatus();
  }, [loadStatus]);

  const triggerScan = async (dryRun: boolean, sourceIds?: string[]) => {
    const isSingleRetry = Array.isArray(sourceIds) && sourceIds.length === 1;
    setScanningMode(sourceIds?.length ? 'retry' : dryRun ? 'dry_run' : 'live');
    if (isSingleRetry) setRetryingSourceId(sourceIds![0]);
    setBanner(null);
    try {
      const res = await fetch('/api/staff/auto-sync/scan', {
        method: 'POST',
        headers: getStaffAuthHeaders(true),
        body: JSON.stringify({ dryRun, sourceIds }),
      });
      const data = await res.json();
      if (res.ok && data.success && data.run) {
        const r = data.run;
        const extracted = r.sourcesExtracted ?? r.sourcesSucceeded ?? 0;
        const empty = r.sourcesReachableNoNotices ?? 0;
        const restricted = r.sourcesRestricted ?? 0;
        setBanner({
          type: r.sourcesFailed > 0 || restricted > 0 ? 'warning' : 'success',
          text: `${dryRun ? 'Dry Run' : 'Scan'} completed (${extracted} extracted, ${empty} reachable/empty, ${restricted} restricted, ${r.sourcesFailed} failed of ${r.sourcesChecked} checked): ${r.publishedCount} published, ${r.updatedCount} updated, ${r.draftsCount} drafts, ${r.duplicatesSkippedCount} duplicates skipped.`,
        });
        if (!isSingleRetry) {
          if (r.publishedCount > 0) setActiveTab('published');
          else if (r.updatedCount > 0) setActiveTab('updated');
          else if (r.draftsCount > 0) setActiveTab('drafts');
          else if (r.sourcesFailed > 0 || restricted > 0) setActiveTab('failed');
          else setActiveTab('sources');
        }
        await loadStatus();
      } else {
        setBanner({ type: 'error', text: data.error || 'Scan failed to complete.' });
      }
    } catch (err: any) {
      setBanner({ type: 'error', text: err?.message || 'Network error while running scan.' });
    } finally {
      setScanningMode('none');
      setRetryingSourceId(null);
    }
  };

  const exportDiagnosticReport = async (format: 'json' | 'csv') => {
    setExportingFormat(format);
    setBanner(null);
    try {
      const res = await fetch(`/api/staff/auto-sync/diagnostics/export?format=${format}`, {
        headers: getStaffAuthHeaders(),
      });
      if (!res.ok) {
        throw new Error(`Export failed (HTTP ${res.status})`);
      }
      const blob = await res.blob();
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      const dateStamp = new Date().toISOString().slice(0, 10);
      a.download = `cscdost-autosync-diagnostics-${dateStamp}.${format}`;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      setTimeout(() => URL.revokeObjectURL(url), 1000);
      setBanner({
        type: 'success',
        text: `Diagnostic report exported cleanly as ${format.toUpperCase()} (all ${statusData?.sourcesSummary?.total || 49} sources included, zero secrets exposed).`,
      });
    } catch (err: any) {
      setBanner({ type: 'error', text: err?.message || 'Failed to export diagnostic report.' });
    } finally {
      setExportingFormat('none');
    }
  };

  const toggleAutoPublish = async () => {
    if (!statusData?.settings) return;
    setSavingToggle(true);
    setBanner(null);
    try {
      const nextVal = !statusData.settings.autoPublishEnabled;
      const res = await fetch('/api/staff/auto-sync/settings', {
        method: 'POST',
        headers: getStaffAuthHeaders(true),
        body: JSON.stringify({ autoPublishEnabled: nextVal }),
      });
      const data = await res.json();
      if (res.ok && data.success) {
        setStatusData((prev: any) => (prev ? { ...prev, settings: data.settings } : prev));
        setBanner({
          type: 'success',
          text: nextVal
            ? 'Automatic publishing ENABLED for verified high-confidence official notices (uncertain notices still save as Drafts).'
            : 'Automatic publishing PAUSED — all newly detected notices will save strictly as Drafts for manual review.',
        });
      } else {
        setBanner({ type: 'error', text: data.error || 'Could not update setting.' });
      }
    } catch (err: any) {
      setBanner({ type: 'error', text: err?.message || 'Network error updating settings.' });
    } finally {
      setSavingToggle(false);
    }
  };

  const publishDraft = async (postId: string) => {
    setPublishingDraftId(postId);
    setBanner(null);
    try {
      const res = await fetch(`/api/staff/auto-sync/publish-draft/${encodeURIComponent(postId)}`, {
        method: 'POST',
        headers: getStaffAuthHeaders(true),
      });
      const data = await res.json();
      if (res.ok && data.success) {
        setBanner({
          type: 'success',
          text: `Draft "${postId}" published live! Homepage, category feeds, and /sitemap.xml refreshed automatically.`,
        });
        await loadStatus();
      } else {
        setBanner({ type: 'error', text: data.error || 'Failed to publish draft.' });
      }
    } catch (err: any) {
      setBanner({ type: 'error', text: err?.message || 'Network error publishing draft.' });
    } finally {
      setPublishingDraftId(null);
    }
  };

  const markAlertsRead = async () => {
    try {
      const res = await fetch('/api/staff/auto-sync/notifications/read', {
        method: 'POST',
        headers: getStaffAuthHeaders(true),
        body: JSON.stringify({}),
      });
      if (res.ok) {
        await loadStatus();
      }
    } catch {}
  };

  const latestRun = statusData?.runs?.[0] || null;
  const settings = statusData?.settings;
  const state = statusData?.state;
  const sources: any[] = statusData?.sources || [];
  const notifications: any[] = statusData?.notifications || [];
  const unreadNotifications = notifications.filter((n) => !n.read);
  const brokenLinks: any[] = latestRun?.brokenLinks || [];
  const reachableEmptyList: any[] = latestRun?.reachableEmptySources || [];
  const dbInfo = statusData?.databaseConsistency;
  const summary = statusData?.sourcesSummary || {
    total: 0,
    core: 0,
    rrbRegional: 0,
    existingPortals: 0,
    workingExtracted: 0,
    reachableNoNotices: 0,
    restricted: 0,
    failing: 0,
    pending: 0,
    totalRawLinksLastRun: 0,
    totalValidNoticesLastRun: 0,
  };

  const failedSourceIds = sources
    .filter((s) => s.lastStatus === 'failing')
    .map((s) => s.sourceId);

  const filteredSources = sources.filter((s) => {
    if (sourceGroupFilter === 'all') return true;
    if (sourceGroupFilter === 'extracted') return s.lastStatus === 'extracted';
    if (sourceGroupFilter === 'reachable_no_notices') return s.lastStatus === 'reachable_no_notices';
    if (sourceGroupFilter === 'restricted') return s.lastStatus === 'restricted';
    if (sourceGroupFilter === 'failing') return s.lastStatus === 'failing';
    return s.group === sourceGroupFilter;
  });

  return (
    <div className="space-y-5">
      {banner && (
        <div
          className={`p-3.5 rounded-2xl border text-xs flex items-center justify-between gap-3 ${
            banner.type === 'success'
              ? 'bg-emerald-50 border-emerald-200 text-emerald-900'
              : banner.type === 'warning'
              ? 'bg-amber-50 border-amber-300 text-amber-950'
              : 'bg-red-50 border-red-200 text-red-900'
          }`}
        >
          <span className="font-medium">{banner.text}</span>
          <button
            type="button"
            onClick={() => setBanner(null)}
            className="text-xs font-bold underline shrink-0 cursor-pointer"
          >
            Dismiss
          </button>
        </div>
      )}

      {unreadNotifications.length > 0 && (
        <div className="bg-amber-50/80 border border-amber-200 rounded-2xl p-4 space-y-2.5">
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-2 text-xs font-bold text-amber-950">
              <Bell className="w-4 h-4 text-amber-700" />
              <span>Admin Auto-Sync Alerts ({unreadNotifications.length} unread)</span>
            </div>
            <button
              type="button"
              onClick={markAlertsRead}
              className="text-[11px] font-bold text-amber-900 underline cursor-pointer"
            >
              Mark All Read
            </button>
          </div>
          <div className="space-y-1.5 max-h-40 overflow-y-auto">
            {unreadNotifications.slice(0, 6).map((n: any) => (
              <div
                key={n.id}
                className={`p-2.5 rounded-xl border text-xs ${
                  n.severity === 'error'
                    ? 'bg-rose-50 border-rose-200 text-rose-950'
                    : n.severity === 'warning'
                    ? 'bg-white border-amber-200 text-amber-950'
                    : 'bg-emerald-50/70 border-emerald-200 text-emerald-950'
                }`}
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="font-bold">{n.title}</span>
                  <span className="text-[10px] font-mono opacity-75 shrink-0">{formatIst(n.createdAt)}</span>
                </div>
                <p className="text-[11px] opacity-90 mt-0.5">{n.message}</p>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Database Architecture Consistency Bar */}
      {dbInfo && (
        <div className="bg-slate-50 border border-slate-200 rounded-2xl px-4 py-3 flex flex-col lg:flex-row lg:items-center justify-between gap-2 text-xs">
          <div className="flex items-start gap-2.5">
            <Database className="w-4 h-4 text-blue-700 shrink-0 mt-0.5" />
            <div>
              <div className="font-bold text-[#102A43] flex flex-wrap items-center gap-2">
                <span>Storage Verified: Articles in db.json</span>
                <span className="px-2 py-0.5 rounded bg-emerald-50 border border-emerald-200 text-emerald-800 text-[10px] font-bold">
                  Zero Split-Brain
                </span>
                <span className="text-[11px] font-mono text-slate-600">
                  {dbInfo.staticCatalogCount} static + {dbInfo.customPostsCount} dynamic ({dbInfo.draftPostsCount} drafts)
                </span>
              </div>
              <p className="text-[11px] text-slate-600 mt-0.5">
                Auto-Updater writes directly to <span className="font-mono">{dbInfo.postsDbPath}</span> (same store serving the website &amp; sitemap).{' '}
                <strong>{dbInfo.customerApplicationsEngine}</strong> handles customer applications, uploads, push alerts &amp; PayU payments.
              </p>
            </div>
          </div>
          {statusData?.runtimeConfig && (
            <div className="text-[10.5px] font-mono text-slate-500 shrink-0">
              Timeout: {Math.round(statusData.runtimeConfig.timeoutMs / 1000)}s &bull; Concurrency:{' '}
              {statusData.runtimeConfig.concurrency} &bull; Retries: {statusData.runtimeConfig.maxRetries}
            </div>
          )}
        </div>
      )}

      {/* Main Control Header */}
      <div className="bg-white border border-[#E2E8F0] rounded-2xl p-5 shadow-2xs space-y-4">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
          <div className="flex items-start gap-3">
            <div className="w-10 h-10 rounded-xl bg-[#102A43] text-white flex items-center justify-center shrink-0">
              <Sparkles className="w-5 h-5 text-sky-300" />
            </div>
            <div>
              <div className="flex flex-wrap items-center gap-2">
                <h2 className="text-base font-bold text-[#102A43]">
                  Automated Daily Content Update &amp; Diagnostic Engine
                </h2>
                <span
                  className={`px-2 py-0.5 rounded-full text-[10px] font-bold uppercase ${
                    settings?.autoPublishEnabled
                      ? 'bg-emerald-50 text-emerald-700 border border-emerald-200'
                      : 'bg-amber-50 text-amber-800 border border-amber-200'
                  }`}
                >
                  {settings?.autoPublishEnabled ? 'Auto-Publish Active' : 'Draft-Only Mode'}
                </span>
                <span className="px-2 py-0.5 rounded-full text-[10px] font-semibold bg-slate-100 text-slate-700">
                  {summary.total} Verified Portals
                </span>
              </div>
              <p className="text-xs text-[#64748B] mt-1">
                Scheduled daily at <strong>8:00 AM, 2:00 PM &amp; 8:00 PM IST</strong> &bull; Cutoff:{' '}
                <strong>{settings?.initialCutoffDateIst || '2026-12-11'}</strong> onwards with{' '}
                <strong>{settings?.overlapHours || 48}h overlap</strong> &bull; Next slot:{' '}
                <strong>{statusData?.schedule?.nextSlotIstLabel || 'Loading…'}</strong>
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={loadStatus}
              disabled={loading}
              className="px-3 py-2 rounded-xl bg-[#F6F8FC] hover:bg-slate-100 text-[#102A43] text-xs font-semibold border border-[#E2E8F0] flex items-center gap-1.5 cursor-pointer"
            >
              <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} />
              <span>Refresh</span>
            </button>

            <button
              type="button"
              onClick={() => exportDiagnosticReport('json')}
              disabled={exportingFormat !== 'none'}
              className="px-3 py-2 rounded-xl bg-white hover:bg-slate-50 text-[#102A43] text-xs font-semibold border border-[#E2E8F0] flex items-center gap-1.5 cursor-pointer disabled:opacity-50"
            >
              {exportingFormat === 'json' ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Download className="w-3.5 h-3.5" />}
              <span>Export JSON</span>
            </button>

            <button
              type="button"
              onClick={() => exportDiagnosticReport('csv')}
              disabled={exportingFormat !== 'none'}
              className="px-3 py-2 rounded-xl bg-white hover:bg-slate-50 text-[#102A43] text-xs font-semibold border border-[#E2E8F0] flex items-center gap-1.5 cursor-pointer disabled:opacity-50"
            >
              {exportingFormat === 'csv' ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Download className="w-3.5 h-3.5" />}
              <span>Export CSV</span>
            </button>

            <button
              type="button"
              onClick={toggleAutoPublish}
              disabled={savingToggle || !settings}
              className={`px-3 py-2 rounded-xl text-xs font-bold border flex items-center gap-1.5 cursor-pointer disabled:opacity-50 ${
                settings?.autoPublishEnabled
                  ? 'bg-emerald-50 hover:bg-emerald-100 text-emerald-800 border-emerald-300'
                  : 'bg-amber-50 hover:bg-amber-100 text-amber-900 border-amber-300'
              }`}
            >
              <SlidersHorizontal className="w-3.5 h-3.5" />
              <span>{settings?.autoPublishEnabled ? 'Pause Auto-Publish' : 'Enable Auto-Publish'}</span>
            </button>

            <button
              type="button"
              onClick={() => triggerScan(true)}
              disabled={scanningMode !== 'none'}
              className="px-3.5 py-2 rounded-xl bg-slate-800 hover:bg-slate-900 text-white text-xs font-bold flex items-center gap-1.5 cursor-pointer disabled:opacity-50"
            >
              {scanningMode === 'dry_run' ? (
                <Loader2 className="w-3.5 h-3.5 animate-spin" />
              ) : (
                <ShieldCheck className="w-3.5 h-3.5" />
              )}
              <span>Dry Run Test</span>
            </button>

            <button
              type="button"
              onClick={() => triggerScan(false)}
              disabled={scanningMode !== 'none'}
              className="px-4 py-2 rounded-xl bg-[#175CEE] hover:bg-blue-700 text-white text-xs font-bold flex items-center gap-1.5 cursor-pointer disabled:opacity-50"
            >
              {scanningMode === 'live' ? (
                <Loader2 className="w-3.5 h-3.5 animate-spin" />
              ) : (
                <Play className="w-3.5 h-3.5" />
              )}
              <span>Scan Now</span>
            </button>
          </div>
        </div>

        {/* Diagnostic Source Health Strip (Reachable vs Extracted vs Restricted vs Failed) */}
        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-3 pt-2 border-t border-slate-100">
          <div className="p-3 rounded-xl bg-emerald-50/80 border border-emerald-200">
            <div className="text-[10.5px] font-bold uppercase tracking-wide text-emerald-800 flex items-center gap-1">
              <CheckCircle2 className="w-3.5 h-3.5" /> Working (Extracted)
            </div>
            <div className="text-xl font-extrabold text-emerald-950 mt-0.5">
              {summary.workingExtracted}
              <span className="text-xs font-semibold text-emerald-700"> / {summary.total}</span>
            </div>
            <div className="text-[10px] text-emerald-800">
              {summary.totalRawLinksLastRun} notice links discovered
            </div>
          </div>

          <div className="p-3 rounded-xl bg-sky-50/80 border border-sky-200">
            <div className="text-[10.5px] font-bold uppercase tracking-wide text-sky-800 flex items-center gap-1">
              <EyeOff className="w-3.5 h-3.5" /> Reachable (0 Notices)
            </div>
            <div className="text-xl font-extrabold text-sky-950 mt-0.5">
              {summary.reachableNoNotices}
            </div>
            <div className="text-[10px] text-sky-800">
              HTTP 200 OK but JS shell / empty
            </div>
          </div>

          <div className="p-3 rounded-xl bg-amber-50/80 border border-amber-200">
            <div className="text-[10.5px] font-bold uppercase tracking-wide text-amber-900 flex items-center gap-1">
              <ShieldAlert className="w-3.5 h-3.5" /> Restricted (403/Robots)
            </div>
            <div className="text-xl font-extrabold text-amber-950 mt-0.5">
              {summary.restricted}
            </div>
            <div className="text-[10px] text-amber-800">
              Access rules respected (never bypassed)
            </div>
          </div>

          <div className="p-3 rounded-xl bg-rose-50/80 border border-rose-200">
            <div className="text-[10.5px] font-bold uppercase tracking-wide text-rose-800 flex items-center gap-1">
              <AlertTriangle className="w-3.5 h-3.5" /> Failed Sources
            </div>
            <div className="text-xl font-extrabold text-rose-950 mt-0.5">
              {summary.failing}
            </div>
            <div className="text-[10px] text-rose-800">
              {failedSourceIds.length > 0 ? (
                <button
                  type="button"
                  onClick={() => triggerScan(false, failedSourceIds)}
                  disabled={scanningMode !== 'none'}
                  className="underline font-bold cursor-pointer"
                >
                  Retry {failedSourceIds.length} failed now
                </button>
              ) : (
                'DNS / TLS / Timeout diagnostics'
              )}
            </div>
          </div>

          <div className="p-3 rounded-xl bg-slate-50 border border-slate-200">
            <div className="text-[10.5px] font-bold uppercase tracking-wide text-slate-600 flex items-center gap-1">
              <Clock className="w-3.5 h-3.5" /> Notices In Window
            </div>
            <div className="text-xl font-extrabold text-[#102A43] mt-0.5">
              {latestRun?.candidatesExtracted ?? summary.totalValidNoticesLastRun}
            </div>
            <div className="text-[10px] text-slate-500">
              Last scan: {formatIst(state?.lastScanAt)}
            </div>
          </div>
        </div>

        {/* Content Outcome KPIs */}
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
          <div className="p-2.5 rounded-xl bg-emerald-50/50 border border-emerald-100 flex items-center justify-between">
            <div>
              <div className="text-[10px] font-semibold uppercase text-emerald-700">Published</div>
              <div className="text-base font-extrabold text-emerald-900">{latestRun?.publishedCount ?? 0}</div>
            </div>
            <div className="text-[10px] text-emerald-700">Total: {state?.totalAutoPublished ?? 0}</div>
          </div>
          <div className="p-2.5 rounded-xl bg-blue-50/50 border border-blue-100 flex items-center justify-between">
            <div>
              <div className="text-[10px] font-semibold uppercase text-blue-700 flex items-center gap-1">
                <GitBranch className="w-3 h-3" /> Updated
              </div>
              <div className="text-base font-extrabold text-blue-900">{latestRun?.updatedCount ?? 0}</div>
            </div>
            <div className="text-[10px] text-blue-700">Total: {state?.totalAutoUpdated ?? 0}</div>
          </div>
          <div className="p-2.5 rounded-xl bg-amber-50/50 border border-amber-100 flex items-center justify-between">
            <div>
              <div className="text-[10px] font-semibold uppercase text-amber-800 flex items-center gap-1">
                <FileText className="w-3 h-3" /> Drafts Saved
              </div>
              <div className="text-base font-extrabold text-amber-950">{latestRun?.draftsCount ?? 0}</div>
            </div>
            <div className="text-[10px] text-amber-800">Total: {state?.totalDraftsQueued ?? 0}</div>
          </div>
          <div className="p-2.5 rounded-xl bg-slate-50 border border-slate-200 flex items-center justify-between">
            <div>
              <div className="text-[10px] font-semibold uppercase text-slate-600 flex items-center gap-1">
                <Ban className="w-3 h-3" /> Duplicates Skipped
              </div>
              <div className="text-base font-extrabold text-slate-900">{latestRun?.duplicatesSkippedCount ?? 0}</div>
            </div>
            <div className="text-[10px] text-slate-500">Total: {state?.totalDuplicatesSkipped ?? 0}</div>
          </div>
        </div>

        {/* Detail Tabs */}
        <div className="flex flex-wrap items-center gap-1.5 pt-1">
          {[
            { id: 'sources', label: `All Portals Diagnostics (${summary.total})` },
            { id: 'failed', label: `Failed / Restricted (${latestRun?.failedSources?.length ?? 0})` },
            { id: 'reachable_empty', label: `Reachable Empty (${reachableEmptyList.length})` },
            { id: 'published', label: `Published (${latestRun?.publishedCount ?? 0})` },
            { id: 'updated', label: `Updated (${latestRun?.updatedCount ?? 0})` },
            { id: 'drafts', label: `Drafts (${latestRun?.draftsCount ?? 0})` },
            { id: 'duplicates', label: `Duplicates (${latestRun?.duplicatesSkippedCount ?? 0})` },
            { id: 'broken', label: `Broken Links (${brokenLinks.length})` },
            { id: 'history', label: `Run History (${statusData?.runs?.length ?? 0})` },
          ].map((tab) => (
            <button
              key={tab.id}
              type="button"
              onClick={() => setActiveTab(tab.id as DetailTab)}
              className={`px-3 py-1.5 rounded-lg text-xs font-semibold cursor-pointer transition ${
                activeTab === tab.id
                  ? 'bg-[#102A43] text-white'
                  : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>

        {/* Tab Contents */}
        <div className="pt-2">
          {activeTab === 'published' && (
            <ItemLogList
              items={latestRun?.publishedItems || []}
              emptyText="No newly published items in the latest scan."
              badgeClass="bg-emerald-50 text-emerald-700 border-emerald-200"
            />
          )}

          {activeTab === 'updated' && (
            <ItemLogList
              items={latestRun?.updatedItems || []}
              emptyText="No existing articles updated for corrections or deadline extensions in the latest scan."
              badgeClass="bg-blue-50 text-blue-700 border-blue-200"
            />
          )}

          {activeTab === 'drafts' && (
            <ItemLogList
              items={latestRun?.draftItems || []}
              emptyText="No uncertain notices saved as drafts in the latest scan."
              badgeClass="bg-amber-50 text-amber-800 border-amber-200"
              onPublishDraft={!latestRun?.dryRun ? publishDraft : undefined}
              publishingDraftId={publishingDraftId}
            />
          )}

          {activeTab === 'duplicates' && (
            <ItemLogList
              items={latestRun?.duplicateItems || []}
              emptyText="No duplicate notices were encountered in the latest scan."
              badgeClass="bg-slate-100 text-slate-700 border-slate-200"
            />
          )}

          {activeTab === 'failed' && (
            <div className="space-y-2 max-h-96 overflow-y-auto">
              {!latestRun?.failedSources?.length ? (
                <p className="text-xs text-slate-400 py-4 text-center">
                  No failed or restricted sources recorded in the latest scan.
                </p>
              ) : (
                latestRun.failedSources.map((f: any, idx: number) => (
                  <div
                    key={`${f.sourceId}-${idx}`}
                    className={`p-3 rounded-xl border flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-xs ${
                      f.restricted
                        ? 'border-amber-200 bg-amber-50/40'
                        : 'border-rose-200 bg-rose-50/40'
                    }`}
                  >
                    <div className="min-w-0 space-y-0.5">
                      <div className="flex flex-wrap items-center gap-1.5">
                        <span className={`font-bold ${f.restricted ? 'text-amber-950' : 'text-rose-950'}`}>
                          {f.sourceName}
                        </span>
                        <span
                          className={`px-1.5 py-0.5 rounded text-[10px] font-bold uppercase ${
                            f.restricted
                              ? 'bg-amber-100 text-amber-900'
                              : 'bg-rose-100 text-rose-800'
                          }`}
                        >
                          {formatErrorCategoryLabel(f.errorCategory)}
                        </span>
                        {f.statusCode && (
                          <span className="text-[10px] font-mono px-1.5 py-0.5 rounded bg-white border border-slate-200 text-slate-700">
                            HTTP {f.statusCode}
                          </span>
                        )}
                      </div>
                      <div className="text-[11px] font-mono text-slate-600 truncate">{f.url}</div>
                      <div className={`text-[11px] font-medium ${f.restricted ? 'text-amber-900' : 'text-rose-800'}`}>
                        {f.error} ({f.attempts} attempt{f.attempts === 1 ? '' : 's'})
                      </div>
                      {f.underlyingCause && f.underlyingCause !== f.error && (
                        <div className="text-[10px] font-mono text-slate-500 break-all">
                          Cause: {f.underlyingCause}
                        </div>
                      )}
                    </div>
                    <button
                      type="button"
                      onClick={() => triggerScan(false, [f.sourceId])}
                      disabled={scanningMode !== 'none'}
                      className="px-3 py-1.5 rounded-lg bg-white border border-slate-300 text-slate-800 hover:bg-slate-50 font-bold text-xs shrink-0 cursor-pointer flex items-center gap-1.5 disabled:opacity-50"
                    >
                      {retryingSourceId === f.sourceId ? (
                        <Loader2 className="w-3.5 h-3.5 animate-spin" />
                      ) : (
                        <RefreshCw className="w-3.5 h-3.5" />
                      )}
                      <span>Retry</span>
                    </button>
                  </div>
                ))
              )}
            </div>
          )}

          {activeTab === 'reachable_empty' && (
            <div className="space-y-2 max-h-96 overflow-y-auto">
              {reachableEmptyList.length === 0 ? (
                <p className="text-xs text-slate-400 py-4 text-center">
                  No reachable-but-empty portals recorded in the latest scan.
                </p>
              ) : (
                reachableEmptyList.map((item: any, idx: number) => (
                  <div
                    key={`${item.sourceId}-${idx}`}
                    className="p-3 rounded-xl border border-sky-200 bg-sky-50/40 flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-xs"
                  >
                    <div className="min-w-0 space-y-0.5">
                      <div className="flex flex-wrap items-center gap-1.5">
                        <span className="font-bold text-sky-950">{item.sourceName}</span>
                        <span className="px-1.5 py-0.5 rounded text-[10px] font-bold bg-sky-100 text-sky-900">
                          {formatErrorCategoryLabel(item.errorCategory)}
                        </span>
                      </div>
                      <div className="text-[11px] font-mono text-slate-600 truncate">{item.url}</div>
                      <div className="text-[11px] text-sky-900">{item.error}</div>
                    </div>
                    <button
                      type="button"
                      onClick={() => triggerScan(false, [item.sourceId])}
                      disabled={scanningMode !== 'none'}
                      className="px-3 py-1.5 rounded-lg bg-white border border-sky-300 text-sky-900 hover:bg-sky-50 font-bold text-xs shrink-0 cursor-pointer"
                    >
                      Retry Source
                    </button>
                  </div>
                ))
              )}
            </div>
          )}

          {activeTab === 'broken' && (
            <div className="space-y-2">
              {brokenLinks.length === 0 ? (
                <p className="text-xs text-slate-400 py-4 text-center">
                  No broken official notice or PDF links detected in the latest scan.
                </p>
              ) : (
                brokenLinks.map((b: any, idx: number) => (
                  <div
                    key={`${b.sourceId}-${idx}`}
                    className="p-3 rounded-xl border border-amber-200 bg-amber-50/40 flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-xs"
                  >
                    <div className="min-w-0">
                      <div className="font-bold text-amber-950 flex items-center gap-1.5">
                        <Link2Off className="w-3.5 h-3.5 text-amber-700 shrink-0" />
                        <span className="truncate">{b.title}</span>
                      </div>
                      <div className="text-[11px] font-mono text-slate-600 truncate">{b.url}</div>
                      <div className="text-[11px] text-amber-800 mt-0.5">
                        {b.sourceName} &bull; {b.error}
                      </div>
                    </div>
                  </div>
                ))
              )}
            </div>
          )}

          {activeTab === 'sources' && (
            <div className="space-y-3">
              <div className="flex flex-wrap items-center gap-1.5 text-xs">
                {[
                  { id: 'all', label: `All (${summary.total})` },
                  { id: 'extracted', label: `Working / Extracted (${summary.workingExtracted})` },
                  { id: 'reachable_no_notices', label: `Reachable Empty (${summary.reachableNoNotices})` },
                  { id: 'restricted', label: `Restricted (${summary.restricted})` },
                  { id: 'failing', label: `Failed (${summary.failing})` },
                  { id: 'core', label: `Core (${summary.core})` },
                  { id: 'rrb_regional', label: `21 Regional RRBs (${summary.rrbRegional})` },
                  { id: 'existing_portal', label: `Existing Portals (${summary.existingPortals})` },
                ].map((f) => (
                  <button
                    key={f.id}
                    type="button"
                    onClick={() => setSourceGroupFilter(f.id as SourceFilter)}
                    className={`px-2.5 py-1 rounded-md text-[11px] font-semibold cursor-pointer ${
                      sourceGroupFilter === f.id
                        ? 'bg-blue-600 text-white'
                        : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
                    }`}
                  >
                    {f.label}
                  </button>
                ))}
              </div>

              <div className="max-h-[420px] overflow-y-auto divide-y divide-slate-100 border border-slate-200 rounded-xl px-3">
                {filteredSources.length === 0 ? (
                  <p className="text-xs text-slate-400 py-6 text-center">No portals match this diagnostic filter.</p>
                ) : (
                  filteredSources.map((src) => (
                    <div key={src.sourceId} className="py-2.5 flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-xs">
                      <div className="min-w-0 space-y-0.5">
                        <div className="font-semibold text-[#102A43] flex flex-wrap items-center gap-1.5">
                          <Globe className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                          <span>{src.name}</span>
                          <span className="text-[10px] font-mono px-1.5 py-0.5 rounded bg-slate-100 text-slate-600">
                            {src.category}
                          </span>
                          {src.lastErrorCategory && (
                            <span className="text-[10px] font-bold px-1.5 py-0.5 rounded bg-slate-200 text-slate-800">
                              {formatErrorCategoryLabel(src.lastErrorCategory)}
                            </span>
                          )}
                          {src.usedIpv4Fallback && (
                            <span className="text-[10px] font-bold px-1.5 py-0.5 rounded bg-indigo-50 text-indigo-700 border border-indigo-200">
                              IPv4 Fallback
                            </span>
                          )}
                        </div>
                        <div className="text-[11px] font-mono text-slate-500 truncate">{src.url}</div>
                        <div className="text-[10px] text-slate-500 flex flex-wrap gap-x-3 gap-y-0.5">
                          <span>
                            Last extracted: <strong className="font-mono text-slate-700">{formatIst(src.lastSuccessfulExtractionAt)}</strong>
                          </span>
                          {src.lastReachableAt && (
                            <span>
                              Last reachable: <span className="font-mono">{formatIst(src.lastReachableAt)}</span>
                            </span>
                          )}
                          <span>
                            Links found: <strong>{src.rawLinksDiscoveredLastRun ?? 0}</strong> ({src.itemsFoundLastRun ?? 0} in window)
                          </span>
                        </div>
                        {(src.lastError || src.lastDiagnosticDetail) && (
                          <div
                            className={`text-[10.5px] break-words ${
                              src.lastStatus === 'extracted'
                                ? 'text-emerald-700'
                                : src.lastStatus === 'reachable_no_notices'
                                ? 'text-sky-800'
                                : src.lastStatus === 'restricted'
                                ? 'text-amber-800'
                                : 'text-rose-700'
                            }`}
                          >
                            {src.lastError || src.lastDiagnosticDetail}
                          </div>
                        )}
                      </div>

                      <div className="shrink-0 flex items-center gap-2">
                        {src.lastStatus === 'extracted' ? (
                          <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-emerald-50 text-emerald-700 border border-emerald-200">
                            Extracted ({src.rawLinksDiscoveredLastRun || 0})
                          </span>
                        ) : src.lastStatus === 'reachable_no_notices' ? (
                          <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-sky-50 text-sky-800 border border-sky-200">
                            Reachable (0)
                          </span>
                        ) : src.lastStatus === 'restricted' ? (
                          <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-amber-50 text-amber-900 border border-amber-200">
                            Restricted
                          </span>
                        ) : src.lastStatus === 'failing' ? (
                          <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-rose-50 text-rose-700 border border-rose-200 flex items-center gap-1">
                            <XCircle className="w-3 h-3" /> Failed ({src.consecutiveFailures})
                          </span>
                        ) : (
                          <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-slate-100 text-slate-600">
                            Pending
                          </span>
                        )}

                        <button
                          type="button"
                          onClick={() => triggerScan(false, [src.sourceId])}
                          disabled={scanningMode !== 'none'}
                          title={`Retry ${src.name}`}
                          className="px-2.5 py-1 rounded-lg bg-white hover:bg-slate-50 border border-slate-200 text-slate-700 text-[11px] font-semibold flex items-center gap-1 cursor-pointer disabled:opacity-50"
                        >
                          {retryingSourceId === src.sourceId ? (
                            <Loader2 className="w-3 h-3 animate-spin" />
                          ) : (
                            <RefreshCw className="w-3 h-3" />
                          )}
                          <span>Retry</span>
                        </button>
                      </div>
                    </div>
                  ))
                )}
              </div>
            </div>
          )}

          {activeTab === 'history' && (
            <div className="divide-y divide-slate-100 border border-slate-200 rounded-xl px-3 max-h-72 overflow-y-auto">
              {!statusData?.runs?.length ? (
                <p className="text-xs text-slate-400 py-4 text-center">No automated sync runs logged yet.</p>
              ) : (
                statusData.runs.map((run: any) => (
                  <div key={run.id} className="py-2.5 flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-xs">
                    <div>
                      <div className="font-bold text-[#102A43] flex items-center gap-1.5">
                        <Activity className="w-3.5 h-3.5 text-blue-600" />
                        <span>{run.dryRun ? 'Dry Run' : run.trigger}</span>
                        <span
                          className={`px-1.5 py-0.5 rounded text-[10px] uppercase font-bold ${
                            run.status === 'ok'
                              ? 'bg-emerald-50 text-emerald-700'
                              : run.status === 'partial'
                              ? 'bg-amber-50 text-amber-800'
                              : 'bg-rose-50 text-rose-700'
                          }`}
                        >
                          {run.status}
                        </span>
                      </div>
                      <div className="text-[11px] text-slate-600 mt-0.5">
                        Extracted: {run.sourcesExtracted ?? run.sourcesSucceeded}/{run.sourcesChecked} &bull; Empty:{' '}
                        {run.sourcesReachableNoNotices ?? 0} &bull; Restricted: {run.sourcesRestricted ?? 0} &bull; Failed:{' '}
                        {run.sourcesFailed} &bull; Pub: {run.publishedCount} &bull; Drafts: {run.draftsCount} &bull; Dup:{' '}
                        {run.duplicatesSkippedCount}
                      </div>
                    </div>
                    <span className="font-mono text-[10.5px] text-slate-500 shrink-0">
                      {formatIst(run.completedAt)}
                    </span>
                  </div>
                ))
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

function ItemLogList({
  items,
  emptyText,
  badgeClass,
  onPublishDraft,
  publishingDraftId,
}: {
  items: any[];
  emptyText: string;
  badgeClass: string;
  onPublishDraft?: (postId: string) => void;
  publishingDraftId?: string | null;
}) {
  if (!items || items.length === 0) {
    return <p className="text-xs text-slate-400 py-4 text-center">{emptyText}</p>;
  }
  return (
    <div className="space-y-2 max-h-80 overflow-y-auto">
      {items.map((item, idx) => (
        <div
          key={`${item.postId || item.title}-${idx}`}
          className="p-3 rounded-xl border border-slate-200 bg-slate-50/60 flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-xs"
        >
          <div className="min-w-0 space-y-0.5">
            <div className="flex flex-wrap items-center gap-1.5">
              <span className={`px-2 py-0.5 rounded border text-[10px] font-bold uppercase ${badgeClass}`}>
                {item.stage}
              </span>
              <span className="text-[10.5px] font-mono text-slate-500">{item.category}</span>
              <span className="text-[10.5px] font-semibold text-slate-600">
                Confidence: {item.confidence}%
              </span>
              {item.pdfSha256 && (
                <span className="text-[10px] font-mono text-slate-400">
                  PDF: {item.pdfSha256.slice(0, 10)}…
                </span>
              )}
            </div>
            <div className="font-bold text-[#102A43]">{item.title}</div>
            {item.reason && <div className="text-[11px] text-slate-600">{item.reason}</div>}
            {Array.isArray(item.changes) && item.changes.length > 0 && (
              <div className="text-[11px] text-blue-700 font-medium">{item.changes.join(' • ')}</div>
            )}
          </div>
          <div className="flex items-center gap-2 shrink-0">
            {item.postId && item.action !== 'duplicate_skipped' && (
              <a
                href={`/post/${encodeURIComponent(item.postId)}`}
                target="_blank"
                rel="noopener noreferrer"
                className="px-2.5 py-1.5 rounded-lg border border-slate-200 bg-white text-[11px] font-semibold text-slate-700 hover:bg-slate-50 flex items-center gap-1"
              >
                <span>Open Post</span>
                <ExternalLink className="w-3 h-3" />
              </a>
            )}
            {isSafeHttpUrl(item.officialUrl) && (
              <a
                href={item.officialUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="px-2.5 py-1.5 rounded-lg border border-slate-200 bg-white text-[11px] font-semibold text-blue-700 hover:bg-blue-50 flex items-center gap-1"
              >
                <span>Official Source</span>
                <ExternalLink className="w-3 h-3" />
              </a>
            )}
            {onPublishDraft && item.action === 'draft' && item.postId && (
              <button
                type="button"
                disabled={publishingDraftId === item.postId}
                onClick={() => onPublishDraft(item.postId)}
                className="px-2.5 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white text-[11px] font-bold flex items-center gap-1 cursor-pointer disabled:opacity-50"
              >
                {publishingDraftId === item.postId ? (
                  <Loader2 className="w-3 h-3 animate-spin" />
                ) : (
                  <Upload className="w-3 h-3" />
                )}
                <span>Publish Live</span>
              </button>
            )}
          </div>
        </div>
      ))}
    </div>
  );
}
