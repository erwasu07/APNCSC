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
  if (!iso) return 'Not yet run';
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

type DetailTab = 'published' | 'updated' | 'drafts' | 'duplicates' | 'failed' | 'broken' | 'sources' | 'history';

export default function AdminAutoSyncPanel() {
  const [statusData, setStatusData] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [scanningMode, setScanningMode] = useState<'none' | 'live' | 'dry_run' | 'retry'>('none');
  const [savingToggle, setSavingToggle] = useState(false);
  const [publishingDraftId, setPublishingDraftId] = useState<string | null>(null);
  const [activeTab, setActiveTab] = useState<DetailTab>('published');
  const [sourceGroupFilter, setSourceGroupFilter] = useState<'all' | 'core' | 'rrb_regional' | 'existing_portal' | 'failing'>('all');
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
    setScanningMode(sourceIds?.length ? 'retry' : dryRun ? 'dry_run' : 'live');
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
        setBanner({
          type: r.sourcesFailed > 0 ? 'warning' : 'success',
          text: `${dryRun ? 'Dry Run' : 'Scan'} completed (${r.sourcesSucceeded}/${r.sourcesChecked} portals OK): ${r.publishedCount} published, ${r.updatedCount} updated, ${r.draftsCount} drafts, ${r.duplicatesSkippedCount} duplicates skipped, ${r.sourcesFailed} failed.`,
        });
        if (r.publishedCount > 0) setActiveTab('published');
        else if (r.updatedCount > 0) setActiveTab('updated');
        else if (r.draftsCount > 0) setActiveTab('drafts');
        else if (r.duplicatesSkippedCount > 0) setActiveTab('duplicates');
        else if (r.sourcesFailed > 0) setActiveTab('failed');
        await loadStatus();
      } else {
        setBanner({ type: 'error', text: data.error || 'Scan failed to complete.' });
      }
    } catch (err: any) {
      setBanner({ type: 'error', text: err?.message || 'Network error while running scan.' });
    } finally {
      setScanningMode('none');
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
  const summary = statusData?.sourcesSummary || { total: 0, core: 0, rrbRegional: 0, existingPortals: 0, failing: 0 };

  const failedSourceIds = sources
    .filter((s) => s.lastStatus === 'failing')
    .map((s) => s.sourceId);

  const filteredSources = sources.filter((s) => {
    if (sourceGroupFilter === 'all') return true;
    if (sourceGroupFilter === 'failing') return s.lastStatus === 'failing' || s.lastStatus === 'robots_restricted';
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
                  Automated Daily Content Update Engine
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

        {/* 6 Requested KPI Cards */}
        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3 pt-2 border-t border-slate-100">
          <div className="p-3 rounded-xl bg-slate-50 border border-slate-200/80">
            <div className="text-[10.5px] font-semibold uppercase tracking-wide text-slate-500 flex items-center gap-1">
              <Clock className="w-3 h-3" /> Last Scan
            </div>
            <div className="text-xs font-bold text-[#102A43] mt-1">
              {formatIst(state?.lastScanAt)}
            </div>
            <div className="text-[10px] text-slate-500 mt-0.5">
              {latestRun ? `${latestRun.dryRun ? 'Dry Run' : latestRun.trigger} • ${Math.round((latestRun.durationMs || 0) / 1000)}s` : 'Awaiting first run'}
            </div>
          </div>

          <div className="p-3 rounded-xl bg-emerald-50/70 border border-emerald-200/80">
            <div className="text-[10.5px] font-semibold uppercase tracking-wide text-emerald-700 flex items-center gap-1">
              <CheckCircle2 className="w-3 h-3" /> Newly Published
            </div>
            <div className="text-lg font-extrabold text-emerald-900 mt-0.5">
              {latestRun?.publishedCount ?? 0}
            </div>
            <div className="text-[10px] text-emerald-700">
              Total: {state?.totalAutoPublished ?? 0}
            </div>
          </div>

          <div className="p-3 rounded-xl bg-blue-50/70 border border-blue-200/80">
            <div className="text-[10.5px] font-semibold uppercase tracking-wide text-blue-700 flex items-center gap-1">
              <GitBranch className="w-3 h-3" /> Updated Posts
            </div>
            <div className="text-lg font-extrabold text-blue-900 mt-0.5">
              {latestRun?.updatedCount ?? 0}
            </div>
            <div className="text-[10px] text-blue-700">
              Total: {state?.totalAutoUpdated ?? 0}
            </div>
          </div>

          <div className="p-3 rounded-xl bg-amber-50/70 border border-amber-200/80">
            <div className="text-[10.5px] font-semibold uppercase tracking-wide text-amber-800 flex items-center gap-1">
              <FileText className="w-3 h-3" /> Drafts Saved
            </div>
            <div className="text-lg font-extrabold text-amber-950 mt-0.5">
              {latestRun?.draftsCount ?? 0}
            </div>
            <div className="text-[10px] text-amber-800">
              Total: {state?.totalDraftsQueued ?? 0}
            </div>
          </div>

          <div className="p-3 rounded-xl bg-slate-50 border border-slate-200/80">
            <div className="text-[10.5px] font-semibold uppercase tracking-wide text-slate-600 flex items-center gap-1">
              <Ban className="w-3 h-3" /> Duplicates Skipped
            </div>
            <div className="text-lg font-extrabold text-slate-900 mt-0.5">
              {latestRun?.duplicatesSkippedCount ?? 0}
            </div>
            <div className="text-[10px] text-slate-500">
              Total: {state?.totalDuplicatesSkipped ?? 0}
            </div>
          </div>

          <div className="p-3 rounded-xl bg-rose-50/70 border border-rose-200/80">
            <div className="text-[10.5px] font-semibold uppercase tracking-wide text-rose-700 flex items-center gap-1">
              <AlertTriangle className="w-3 h-3" /> Failed Sources
            </div>
            <div className="text-lg font-extrabold text-rose-900 mt-0.5">
              {latestRun?.sourcesFailed ?? summary.failing ?? 0}
            </div>
            <div className="text-[10px] text-rose-700">
              {failedSourceIds.length > 0 ? (
                <button
                  type="button"
                  onClick={() => triggerScan(false, failedSourceIds)}
                  disabled={scanningMode !== 'none'}
                  className="underline font-bold cursor-pointer"
                >
                  Retry {failedSourceIds.length} failed
                </button>
              ) : (
                'All reachable OK'
              )}
            </div>
          </div>
        </div>

        {/* Detail Tabs */}
        <div className="flex flex-wrap items-center gap-1.5 pt-1">
          {[
            { id: 'published', label: `Published (${latestRun?.publishedCount ?? 0})` },
            { id: 'updated', label: `Updated (${latestRun?.updatedCount ?? 0})` },
            { id: 'drafts', label: `Drafts (${latestRun?.draftsCount ?? 0})` },
            { id: 'duplicates', label: `Duplicates Skipped (${latestRun?.duplicatesSkippedCount ?? 0})` },
            { id: 'failed', label: `Failed Sources (${latestRun?.sourcesFailed ?? 0})` },
            { id: 'broken', label: `Broken Links (${brokenLinks.length})` },
            { id: 'sources', label: `All Portals (${summary.total})` },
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
            <div className="space-y-2">
              {!latestRun?.failedSources?.length ? (
                <p className="text-xs text-slate-400 py-4 text-center">
                  No failed sources recorded in the latest scan.
                </p>
              ) : (
                latestRun.failedSources.map((f: any, idx: number) => (
                  <div
                    key={`${f.sourceId}-${idx}`}
                    className="p-3 rounded-xl border border-rose-200 bg-rose-50/40 flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-xs"
                  >
                    <div className="min-w-0">
                      <div className="font-bold text-rose-950">{f.sourceName}</div>
                      <div className="text-[11px] font-mono text-slate-600 truncate">{f.url}</div>
                      <div className="text-[11px] text-rose-700 mt-0.5">
                        {f.error} ({f.attempts} attempt{f.attempts === 1 ? '' : 's'})
                      </div>
                    </div>
                    <button
                      type="button"
                      onClick={() => triggerScan(false, [f.sourceId])}
                      disabled={scanningMode !== 'none'}
                      className="px-3 py-1.5 rounded-lg bg-white border border-rose-300 text-rose-800 hover:bg-rose-50 font-bold text-xs shrink-0 cursor-pointer"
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
                  { id: 'core', label: `Core Portals (${summary.core})` },
                  { id: 'rrb_regional', label: `21 Regional RRBs (${summary.rrbRegional})` },
                  { id: 'existing_portal', label: `Existing Post Portals (${summary.existingPortals})` },
                  { id: 'failing', label: `Failing / Restricted (${summary.failing + (summary.robotsRestricted || 0)})` },
                ].map((f) => (
                  <button
                    key={f.id}
                    type="button"
                    onClick={() => setSourceGroupFilter(f.id as any)}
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
              <div className="max-h-72 overflow-y-auto divide-y divide-slate-100 border border-slate-200 rounded-xl px-3">
                {filteredSources.map((src) => (
                  <div key={src.sourceId} className="py-2 flex items-center justify-between gap-2 text-xs">
                    <div className="min-w-0">
                      <div className="font-semibold text-[#102A43] truncate flex items-center gap-1.5">
                        <Globe className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                        <span>{src.name}</span>
                        <span className="text-[10px] font-mono px-1.5 py-0.5 rounded bg-slate-100 text-slate-600">
                          {src.category}
                        </span>
                      </div>
                      <div className="text-[11px] font-mono text-slate-500 truncate">{src.url}</div>
                      <div className="text-[10px] text-slate-500">
                        Last OK scan: <span className="font-mono">{formatIst(src.lastSuccessAt)}</span>
                      </div>
                      {src.lastError && (
                        <div className="text-[10.5px] text-rose-600 truncate">{src.lastError}</div>
                      )}
                    </div>
                    <div className="shrink-0 flex items-center gap-2">
                      {src.lastStatus === 'ok' ? (
                        <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-emerald-50 text-emerald-700 border border-emerald-200">
                          OK ({src.itemsFoundLastRun || 0})
                        </span>
                      ) : src.lastStatus === 'robots_restricted' ? (
                        <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-amber-50 text-amber-800 border border-amber-200">
                          robots.txt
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
                    </div>
                  </div>
                ))}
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
                        Portals: {run.sourcesSucceeded}/{run.sourcesChecked} &bull; Published: {run.publishedCount} &bull; Updated: {run.updatedCount} &bull; Drafts: {run.draftsCount} &bull; Duplicates: {run.duplicatesSkippedCount} &bull; Failed: {run.sourcesFailed}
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
