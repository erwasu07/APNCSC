import React, { useState, useEffect, useCallback, useRef } from 'react';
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
  StopCircle,
  Layers,
  CalendarClock,
  Lock,
  PauseCircle,
  ClipboardCheck,
  Wrench,
  Eye,
  X,
} from 'lucide-react';

function getStaffAuthHeaders(includeJson = false): Record<string, string> {
  let token = '';
  try {
    token = sessionStorage.getItem('csc_admin_token') || '';
  } catch {}
  const headers: Record<string, string> = {
    Accept: 'application/json',
    Authorization: `Bearer ${token}`,
    'x-admin-token': token,
  };
  if (includeJson) {
    headers['Content-Type'] = 'application/json';
  }
  return headers;
}

interface SafeApiResult<T = any> {
  ok: boolean;
  status: number;
  data: T | null;
  error?: string;
  isGatewayError?: boolean;
}

/**
 * Safely fetches an API endpoint, verifying HTTP status and Content-Type before
 * parsing JSON so gateway HTML responses (502/503/504) never crash with
 * "Unexpected token '<' ... is not valid JSON".
 */
async function safeFetchApiJson<T = any>(
  url: string,
  init?: RequestInit
): Promise<SafeApiResult<T>> {
  try {
    const res = await fetch(url, init);
    const status = res.status;
    const contentType = (res.headers.get('content-type') || '').toLowerCase();
    const rawText = await res.text();
    const looksJson =
      contentType.includes('application/json') ||
      (rawText.trimStart().startsWith('{') && rawText.trimEnd().endsWith('}'));

    let parsed: any = null;
    if (looksJson && rawText.trim()) {
      try {
        parsed = JSON.parse(rawText);
      } catch {
        parsed = null;
      }
    }

    if (res.ok && parsed !== null) {
      return { ok: true, status, data: parsed as T };
    }

    const serverMsg =
      parsed && typeof parsed.error === 'string' && parsed.error.trim()
        ? parsed.error.trim()
        : '';

    if (status === 401) {
      return {
        ok: false,
        status,
        data: parsed,
        error: serverMsg || 'HTTP 401 Unauthorized — Your staff session expired. Please sign in again.',
      };
    }
    if (status === 403) {
      return {
        ok: false,
        status,
        data: parsed,
        error: serverMsg || 'HTTP 403 Forbidden — Administrative credentials were rejected.',
      };
    }
    if (status === 404) {
      return {
        ok: false,
        status,
        data: parsed,
        error:
          serverMsg ||
          'HTTP 404 Not Found — Auto-Sync API route was not found. Ensure the latest server.js build is running.',
      };
    }
    if (status === 502 || status === 503 || status === 504) {
      return {
        ok: false,
        status,
        data: parsed,
        isGatewayError: true,
        error: `HTTP ${status} Gateway/Server Timeout — Hostinger proxy interrupted the HTTP connection, but background scans continue safely on the server. Retrying automatically…`,
      };
    }
    if (status >= 500) {
      return {
        ok: false,
        status,
        data: parsed,
        error: serverMsg || `HTTP ${status} Internal Server Error — Please check server diagnostic logs.`,
      };
    }
    if (!looksJson) {
      return {
        ok: false,
        status,
        data: null,
        error: `Unexpected non-JSON response from server (HTTP ${status}, content-type: ${contentType || 'unknown'}). Check Hostinger Node.js routing and restart the app.`,
      };
    }
    return {
      ok: false,
      status,
      data: parsed,
      error: serverMsg || `Request failed with HTTP ${status}.`,
    };
  } catch (err: any) {
    return {
      ok: false,
      status: 0,
      data: null,
      isGatewayError: true,
      error: err?.message ? `Network error: ${err.message}` : 'Network connection error while contacting server.',
    };
  }
}

function formatRemainingTime(sec?: number | null): string {
  if (sec === null || sec === undefined || sec < 0) return 'Calculating…';
  if (sec === 0) return 'Finishing…';
  if (sec < 60) return `~${sec}s`;
  const mins = Math.floor(sec / 60);
  const rem = sec % 60;
  return rem > 0 ? `~${mins}m ${rem}s` : `~${mins}m`;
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
    case 'pdf_size_limit':
      return 'PDF > SIZE LIMIT';
    case 'ocr_failed':
      return 'OCR FAILED';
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

function formatDurationMs(ms?: number | null): string {
  if (!ms || ms < 0) return '—';
  const totalSec = Math.round(ms / 1000);
  if (totalSec < 60) return `${totalSec}s`;
  const mins = Math.floor(totalSec / 60);
  const rem = totalSec % 60;
  return rem > 0 ? `${mins}m ${rem}s` : `${mins}m`;
}

function getTriggerBadgeStyle(label?: string): string {
  const norm = (label || '').toLowerCase();
  if (norm.includes('hostinger cron')) return 'bg-emerald-50 text-emerald-800 border-emerald-200';
  if (norm.includes('internal scheduler')) return 'bg-blue-50 text-blue-800 border-blue-200';
  if (norm.includes('retry')) return 'bg-amber-50 text-amber-900 border-amber-200';
  if (norm.includes('dry run')) return 'bg-slate-800 text-white border-slate-800';
  return 'bg-slate-100 text-slate-800 border-slate-200';
}

function formatSkippedSlotReason(reason?: string): string {
  switch (reason) {
    case 'coalesced_recent_full_scan':
      return 'Coalesced with recent/active full live scan (no duplicate scan)';
    case 'queued_after_active':
      return 'Queued behind active non-full scan (auto-runs on completion)';
    case 'already_executed_slot':
      return 'Slot already completed';
    case 'recovered_missed_slot':
      return 'Recovered missed automatic slot';
    case 'active_scan_in_progress':
      return 'Skipped while active scan running';
    case 'paused_by_admin':
      return 'Paused by Admin (Pause Automation mode)';
    default:
      return reason || 'Scheduled slot event';
  }
}

type PublishMode = 'draft_only' | 'smart_auto_publish' | 'paused';

function formatDraftRecommendation(rec: string): { label: string; cls: string } {
  switch (rec) {
    case 'ready_to_publish':
      return { label: 'Ready to Publish', cls: 'bg-emerald-50 text-emerald-800 border-emerald-200' };
    case 'fix_metadata_then_publish':
      return { label: 'Fix Metadata First', cls: 'bg-amber-50 text-amber-900 border-amber-200' };
    case 'merge_into_existing':
      return { label: 'Merge Into Existing', cls: 'bg-blue-50 text-blue-800 border-blue-200' };
    case 'discard_false_positive':
      return { label: 'Discard False Positive', cls: 'bg-rose-50 text-rose-800 border-rose-200' };
    case 'discard_outdated_or_duplicate':
      return { label: 'Discard Outdated / Duplicate', cls: 'bg-slate-100 text-slate-700 border-slate-300' };
    default:
      return { label: rec, cls: 'bg-slate-100 text-slate-700 border-slate-200' };
  }
}

type DetailTab =
  | 'published'
  | 'updated'
  | 'drafts'
  | 'draft_audit'
  | 'reconciliation'
  | 'duplicates'
  | 'central_fallback'
  | 'failed'
  | 'reachable_empty'
  | 'broken'
  | 'sources'
  | 'history';

type SourceFilter =
  | 'all'
  | 'extracted'
  | 'central_fallback'
  | 'login_only'
  | 'reachable_no_notices'
  | 'restricted'
  | 'failing'
  | 'core'
  | 'rrb_regional'
  | 'existing_portal';

export default function AdminAutoSyncPanel() {
  const [statusData, setStatusData] = useState<any>(null);
  const [activeJob, setActiveJob] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [startingScan, setStartingScan] = useState<'none' | 'live' | 'dry_run' | 'retry'>('none');
  const [cancellingJob, setCancellingJob] = useState(false);
  const [retryingSourceId, setRetryingSourceId] = useState<string | null>(null);
  const [exportingFormat, setExportingFormat] = useState<
    'none' | 'json' | 'csv' | 'history_csv' | 'reconcile_json' | 'reconcile_csv'
  >('none');
  const [savingToggle, setSavingToggle] = useState(false);
  const [publishingDraftId, setPublishingDraftId] = useState<string | null>(null);
  const [activeTab, setActiveTab] = useState<DetailTab>('sources');
  const [sourceGroupFilter, setSourceGroupFilter] = useState<SourceFilter>('all');
  const [historyFilter, setHistoryFilter] = useState<'all' | 'auto'>('all');
  const [draftAuditReport, setDraftAuditReport] = useState<any>(null);
  const [auditProgress, setAuditProgress] = useState('');
  const [runningDraftAudit, setRunningDraftAudit] = useState(false);
  const [repairingCategories, setRepairingCategories] = useState(false);
  const [recovery,setRecovery] = useState<{token:string;actions:import('../server/recoveryV9').Action[]}|null>(null);
  const [selected,setSelected] = useState<string[]>([]);
  const [showHeld,setShowHeld] = useState(false);
  const [receipt,setReceipt] = useState('');
  const [draftAuditLiveCheck, setDraftAuditLiveCheck] = useState(false);
  const [repairPreviewingId, setRepairPreviewingId] = useState<string | null>(null);
  const [repairPreview, setRepairPreview] = useState<any>(null);
  const [applyingRepair, setApplyingRepair] = useState(false);
  const [reconciliationReport, setReconciliationReport] = useState<any>(null);
  const [loadingReconciliation, setLoadingReconciliation] = useState(false);
  const [reconciliationFilter, setReconciliationFilter] = useState<
    'all' | 'pending' | 'published' | 'deleted' | 'archived' | 'merged'
  >('all');
  const [banner, setBanner] = useState<{ type: 'success' | 'warning' | 'error'; text: string } | null>(null);
  const pollTickRef = useRef(0);

  const isJobRunning = Boolean(
    activeJob && (activeJob.status === 'queued' || activeJob.status === 'running')
  );
  const isBusy = startingScan !== 'none' || isJobRunning;

  const loadStatus = useCallback(async (silent = false) => {
    if (!silent) setLoading(true);
    const result = await safeFetchApiJson('/api/staff/auto-sync/status', {
      headers: getStaffAuthHeaders(),
    });
    if (result.ok && result.data?.success) {
      setStatusData(result.data);
      if (result.data.activeJob) {
        setActiveJob(result.data.activeJob);
      } else {
        setActiveJob((prev: any) =>
          prev && (prev.status === 'queued' || prev.status === 'running') ? null : prev
        );
      }
    } else if (!silent) {
      setBanner({ type: 'error', text: result.error || 'Unable to load Auto-Sync status.' });
    }
    if (!silent) setLoading(false);
  }, []);

  useEffect(() => {
    loadStatus();
  }, [loadStatus]);

  // Poll active background job every 5 seconds until completion / cancellation / failure
  useEffect(() => {
    if (!activeJob?.jobId || (activeJob.status !== 'queued' && activeJob.status !== 'running')) {
      return;
    }

    const jobId = activeJob.jobId;
    let disposed = false;

    const pollJob = async () => {
      if (disposed) return;
      pollTickRef.current += 1;
      const result = await safeFetchApiJson(`/api/staff/auto-sync/jobs/${encodeURIComponent(jobId)}`, {
        headers: getStaffAuthHeaders(),
      });
      if (disposed) return;

      if (!result.ok) {
        if (result.isGatewayError) {
          setBanner({
            type: 'warning',
            text: result.error || 'Temporary gateway response during polling. Background scan continues on server…',
          });
          return;
        }
        setBanner({ type: 'error', text: result.error || 'Failed to poll background scan progress.' });
        if (result.status === 401 || result.status === 403 || result.status === 404) {
          setActiveJob(null);
        }
        return;
      }

      const job = result.data?.job;
      const run = result.data?.run;
      if (!job) return;

      setActiveJob(job);

      if (job.status === 'completed') {
        setRetryingSourceId(null);
        const directExtracted = run?.sourcesDirectExtracted ?? job.directExtractedCount ?? run?.sourcesExtracted ?? job.extractedCount ?? 0;
        const centralFallback = run?.sourcesCentralFallback ?? job.centralFallbackCount ?? 0;
        const empty = run?.sourcesReachableNoNotices ?? job.reachableEmptyCount ?? 0;
        const restricted = run?.sourcesRestricted ?? job.restrictedCount ?? 0;
        const failed = run?.sourcesFailed ?? job.failedCount ?? 0;
        const checked = run?.sourcesChecked ?? job.totalPortals ?? 0;
        const draftSummaryLabel = job.dryRun
          ? `${run?.simulatedDraftCandidatesCount ?? run?.draftsCount ?? job.draftsCount ?? 0} simulated draft candidates (not saved)`
          : `${run?.actualDraftsSavedCount ?? run?.draftsCount ?? job.draftsCount ?? 0} drafts saved`;
        setBanner({
          type: failed > 0 || restricted > 0 ? 'warning' : 'success',
          text: `${job.triggerLabel || (job.dryRun ? 'Dry Run' : 'Scan')} completed (${directExtracted} direct, ${centralFallback} central fallback, ${run?.sourcesLoginOnly ?? 0} login-only, ${empty} reachable/empty, ${restricted} restricted, ${failed} failed of ${checked} checked): ${run?.publishedCount ?? job.publishedCount ?? 0} published, ${run?.updatedCount ?? job.updatedCount ?? 0} updated, ${draftSummaryLabel}, ${run?.duplicatesSkippedCount ?? job.duplicatesSkippedCount ?? 0} duplicates skipped.`,
        });
        await loadStatus(true);
        return;
      }

      if (job.status === 'failed' || job.status === 'cancelled') {
        setRetryingSourceId(null);
        setBanner({
          type: job.status === 'cancelled' ? 'warning' : 'error',
          text:
            job.status === 'cancelled'
              ? `Background scan cancelled at ${job.scannedPortals}/${job.totalPortals} portals.`
              : `Background scan stopped: ${job.lastError || 'Unexpected worker error'}`,
        });
        await loadStatus(true);
        return;
      }

      // Periodically refresh full portal table every 2nd poll (~10s) so counters climb live
      if (pollTickRef.current % 2 === 0) {
        await loadStatus(true);
      }
    };

    const timer = window.setInterval(pollJob, 5000);
    return () => {
      disposed = true;
      window.clearInterval(timer);
    };
  }, [activeJob?.jobId, activeJob?.status, loadStatus]);

  const triggerScan = async (dryRun: boolean, sourceIds?: string[]) => {
    const isSingleRetry = Array.isArray(sourceIds) && sourceIds.length === 1;
    setStartingScan(sourceIds?.length ? 'retry' : dryRun ? 'dry_run' : 'live');
    if (isSingleRetry) setRetryingSourceId(sourceIds![0]);
    setBanner(null);

    const result = await safeFetchApiJson('/api/staff/auto-sync/scan', {
      method: 'POST',
      headers: getStaffAuthHeaders(true),
      body: JSON.stringify({ dryRun, sourceIds }),
    });

    if (result.ok && result.data?.success && result.data?.job) {
      const job = result.data.job;
      pollTickRef.current = 0;
      setActiveJob(job);
      setBanner({
        type: 'success',
        text: result.data.alreadyRunning
          ? `Attached to existing active background scan (${job.jobId}: ${job.scannedPortals}/${job.totalPortals} portals scanned). Polling every 5 seconds.`
          : `${dryRun ? 'Dry Run' : 'Background Scan'} started (${job.jobId}) for ${job.totalPortals} portal${job.totalPortals === 1 ? '' : 's'}. Runs safely in small batches on the server — you can refresh or close this tab anytime.`,
      });
    } else {
      setBanner({ type: 'error', text: result.error || 'Unable to start background scan.' });
      setRetryingSourceId(null);
    }
    setStartingScan('none');
  };

  const cancelActiveScan = async () => {
    if (!activeJob?.jobId) return;
    setCancellingJob(true);
    const result = await safeFetchApiJson(
      `/api/staff/auto-sync/jobs/${encodeURIComponent(activeJob.jobId)}/cancel`,
      {
        method: 'POST',
        headers: getStaffAuthHeaders(true),
      }
    );
    if (result.ok && result.data?.job) {
      setActiveJob(result.data.job);
      setBanner({ type: 'warning', text: 'Cancellation requested — background scan stopped cleanly.' });
      await loadStatus(true);
    } else {
      setBanner({ type: 'error', text: result.error || 'Could not cancel active scan.' });
    }
    setCancellingJob(false);
  };

  const exportDiagnosticReport = async (format: 'json' | 'csv', section: 'portals' | 'history' = 'portals') => {
    setExportingFormat(section === 'history' ? 'history_csv' : format);
    setBanner(null);
    try {
      const qs = section === 'history' ? `format=csv&section=history` : `format=${format}`;
      const res = await fetch(`/api/staff/auto-sync/diagnostics/export?${qs}`, {
        headers: getStaffAuthHeaders(),
      });
      if (!res.ok) {
        const contentType = (res.headers.get('content-type') || '').toLowerCase();
        let detail = `Export failed (HTTP ${res.status})`;
        if (contentType.includes('application/json')) {
          const j = await res.json().catch(() => null);
          if (j?.error) detail = j.error;
        }
        throw new Error(detail);
      }
      const blob = await res.blob();
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      const dateStamp = new Date().toISOString().slice(0, 10);
      a.download =
        section === 'history'
          ? `cscdost-autosync-scheduler-history-${dateStamp}.csv`
          : `cscdost-autosync-diagnostics-${dateStamp}.${format}`;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      setTimeout(() => URL.revokeObjectURL(url), 1000);
      setBanner({
        type: 'success',
        text:
          section === 'history'
            ? `Scheduler & run execution history exported cleanly as CSV (zero secrets exposed).`
            : `Diagnostic report exported cleanly as ${format.toUpperCase()} (all ${statusData?.sourcesSummary?.total || 49} sources + latest run trigger & publishing outcomes included, zero secrets exposed).`,
      });
    } catch (err: any) {
      setBanner({ type: 'error', text: err?.message || 'Failed to export diagnostic report.' });
    } finally {
      setExportingFormat('none');
    }
  };

  const updatePublishMode = async (nextMode: PublishMode) => {
    if (!statusData?.settings) return;
    setSavingToggle(true);
    setBanner(null);
    const result = await safeFetchApiJson('/api/staff/auto-sync/settings', {
      method: 'POST',
      headers: getStaffAuthHeaders(true),
      body: JSON.stringify({ publishMode: nextMode }),
    });
    if (result.ok && result.data?.success) {
      setStatusData((prev: any) => (prev ? { ...prev, settings: result.data.settings } : prev));
      setBanner({
        type: nextMode === 'paused' ? 'warning' : 'success',
        text:
          nextMode === 'smart_auto_publish'
            ? 'Smart Auto-Publish ENABLED — only verified notices passing all 9 strict quality, date, PDF/URL, category, and confidence (>=95%) checks publish automatically; all others save safely as Drafts.'
            : nextMode === 'paused'
            ? 'Automation PAUSED — scheduled 8 AM / 2 PM / 8 PM IST and Hostinger cron runs will skip until you switch back to Draft Only or Smart Auto-Publish.'
            : 'Draft-Only Mode ACTIVE (Default) — all newly detected notices save strictly as Drafts for manual review.',
      });
    } else {
      setBanner({ type: 'error', text: result.error || 'Could not update publishing mode.' });
    }
    setSavingToggle(false);
  };

  const runDraftReAudit = async (liveCheck = draftAuditLiveCheck) => {
    setRecovery(null);
    setRunningDraftAudit(true);
    setBanner(null);
    setDraftAuditReport(null);
    setActiveTab('draft_audit');
    setAuditProgress('Checking saved metadata…');
    const endpoint = '/api/staff/auto-sync/draft-audit';
    const result = await safeFetchApiJson(endpoint, {headers:getStaffAuthHeaders()});
    if (result.ok && result.data?.success && result.data?.report) {
      const report = result.data.report;
      let unavailable = 0;
      if (liveCheck) {
        if (!report.snapshot) {
          setBanner({type:'error',text:'Live audit needs the updated server. Check the deployment.'});
          setRunningDraftAudit(false);
          return;
        }
        let cursor = 0, completed = 0;
        let stop = '';
        const checkNext = async () => {
          while (!stop && cursor < report.drafts.length) {
            const index = cursor++;
            const row = report.drafts[index];
            const controller = new AbortController();
            const timer = setTimeout(() => controller.abort(), 36000);
            const checked = await safeFetchApiJson(
              endpoint + '?live=1&index=' + index + '&snapshot=' + encodeURIComponent(report.snapshot),
              {headers:getStaffAuthHeaders(), signal:controller.signal}
            );
            clearTimeout(timer);
            if ([401,403,409].includes(checked.status)) {
              stop = checked.error || 'Audit interrupted. Refresh and try again.';
              return;
            }
            const item = checked.data?.finding;
            if (checked.ok && item && item.postId === row.postId && item.liveLinkStatus !== undefined) {
              report.drafts[index] = item;
            } else {
              unavailable++;
              row.liveLinkStatus = 'unverified';
              row.issues.push('Live verification interrupted. Retry before publishing.');
              if (row.recommendation === 'ready_to_publish') row.recommendation = 'fix_metadata_then_publish';
            }
            setAuditProgress('Checking official links ' + (++completed) + '/' + report.drafts.length);
          }
        };
        await Promise.all([checkNext(), checkNext()]);
        if (stop) {
          setBanner({type:'error',text:stop});
          setRunningDraftAudit(false);
          return;
        }
        const count = (value:string) => report.drafts.filter((d:any) => d.recommendation === value).length;
        Object.assign(report.summary, {
          readyToPublish:count('ready_to_publish'), fixMetadataThenPublish:count('fix_metadata_then_publish'),
          mergeIntoExisting:count('merge_into_existing'), discardFalsePositive:count('discard_false_positive'),
          discardOutdatedOrDuplicate:count('discard_outdated_or_duplicate'),
          brokenOrInvalidLinks:report.drafts.filter((d:any) => typeof d.liveLinkStatus !== 'number' ||
            d.liveLinkStatus < 200 || d.liveLinkStatus >= 300).length,
        });
      }
      report.liveVerificationRequested = liveCheck;
      report.interruptedLiveChecks = unavailable;
      setDraftAuditReport(report);
      setActiveTab('draft_audit');
      const s = result.data.report.summary;
      const procNote =
        (s.procurementNoticesCount ?? 0) > 0
          ? `, ${s.procurementNoticesCount} procurement/tender warning(s) flagged for manual dismissal`
          : '';
      setBanner({
        type: unavailable || (s.procurementNoticesCount ?? 0) > 0 ? 'warning' : 'success',
        text: (unavailable ? unavailable + ' interrupted live checks held for review. ' : '') + `Non-destructive Draft Re-Audit completed for ${result.data.report.totalDraftsAudited} draft(s): ${s.readyToPublish} ready to publish, ${s.fixMetadataThenPublish} need metadata fix, ${s.mergeIntoExisting} merge candidates, ${s.discardFalsePositive + s.discardOutdatedOrDuplicate} recommended discards${procNote}. Zero drafts were modified or deleted.`,
      });
    } else {
      setBanner({ type: 'error', text: result.error || 'Failed to run existing draft re-audit.' });
    }
    setRunningDraftAudit(false);
  };

  const loadDraftReconciliation = async (showBanner = true) => {
    setLoadingReconciliation(true);
    if (showBanner) setBanner(null);
    const result = await safeFetchApiJson('/api/staff/auto-sync/draft-reconciliation', {
      headers: getStaffAuthHeaders(),
    });
    if (result.ok && result.data?.success && result.data?.report) {
      setReconciliationReport(result.data.report);
      if (showBanner) {
        const s = result.data.report.summary;
        setBanner({
          type: 'success',
          text: `Read-only Draft Reconciliation loaded (${s.currentPendingDrafts} pending drafts, peak ${s.peakHistoricalDrafts}, ${s.currentPublishedDynamicPosts} published, ${s.deletedOrRemovedCount} deleted/dismissed, ${s.currentArchivedPosts} archived, ${s.currentMergedRecords} merged). Zero records were modified.`,
        });
      }
    } else if (showBanner) {
      setBanner({ type: 'error', text: result.error || 'Failed to load read-only Draft Reconciliation report.' });
    }
    setLoadingReconciliation(false);
  };

  const exportDraftReconciliation = async (format: 'json' | 'csv') => {
    setExportingFormat(format === 'csv' ? 'reconcile_csv' : 'reconcile_json');
    setBanner(null);
    try {
      const res = await fetch(`/api/staff/auto-sync/draft-reconciliation/export?format=${format}`, {
        headers: getStaffAuthHeaders(),
      });
      if (!res.ok) {
        const contentType = (res.headers.get('content-type') || '').toLowerCase();
        let detail = `Export failed (HTTP ${res.status})`;
        if (contentType.includes('application/json')) {
          const j = await res.json().catch(() => null);
          if (j?.error) detail = j.error;
        }
        throw new Error(detail);
      }
      const blob = await res.blob();
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      const dateStamp = new Date().toISOString().slice(0, 10);
      a.download = `cscdost-draft-reconciliation-${dateStamp}.${format}`;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      setTimeout(() => URL.revokeObjectURL(url), 1000);
      setBanner({
        type: 'success',
        text: `Read-only Draft Reconciliation report exported as ${format.toUpperCase()} (zero records modified).`,
      });
    } catch (err: any) {
      setBanner({ type: 'error', text: err?.message || 'Failed to export Draft Reconciliation report.' });
    } finally {
      setExportingFormat('none');
    }
  };

  const runRecovery = async (apply:boolean) => {
    if (apply && (!selected.length || !recovery || !window.confirm(
      'Back up the database and apply '+selected.length+' selected draft changes? No article will be published or deleted.'))) return;
    setRepairingCategories(true);
    setBanner(null);
    setReceipt('');
    setRepairPreview(null);
    try {
      const r=await safeFetchApiJson('/api/staff/auto-sync/recovery-v9',{
        method:'POST',headers:getStaffAuthHeaders(true),
        body:JSON.stringify(apply?{action:'apply',approve:true,token:recovery?.token,ids:selected}:{action:'preview'})
      });
      setSelected([]);
      if (!r.ok || !r.data?.success) {
        setRecovery(null);
        setBanner({type:'error',text:r.error||'Recovery unavailable. Refresh and preview again.'});
        return;
      }
      if (!apply) { setRecovery(r.data.result); return; }
      setRecovery(null);
      setReceipt('Saved '+r.data.result.count+' draft changes. Backup saved in recovery-backups/'+r.data.result.backup);
      await runDraftReAudit(draftAuditLiveCheck);
      await loadStatus(true);
    } finally { setRepairingCategories(false); }
  };

  const previewDraftRepair = async (postId: string) => {
    setRepairPreviewingId(postId);
    setBanner(null);
    const result = await safeFetchApiJson(
      `/api/staff/auto-sync/draft-audit/${encodeURIComponent(postId)}/repair-preview`,
      {
        method: 'POST',
        headers: getStaffAuthHeaders(true),
        body: JSON.stringify({ liveFetch: true }),
      }
    );
    if (result.ok && result.data?.success && result.data?.preview) {
      setRepairPreview(result.data.preview);
    } else {
      setBanner({ type: 'error', text: result.error || 'Failed to generate metadata repair preview.' });
    }
    setRepairPreviewingId(null);
  };

  const applyDraftRepair = async (routingOnly = false) => {
    if (!repairPreview?.postId || !repairPreview?.proposedMetadata) return;
    setApplyingRepair(true);
    setBanner(null);
    const result = await safeFetchApiJson(
      `/api/staff/auto-sync/draft-audit/${encodeURIComponent(repairPreview.postId)}/repair-apply`,
      {
        method: 'POST',
        headers: getStaffAuthHeaders(true),
        body: JSON.stringify({
          approve: true, routingOnly,
          proposedMetadata: repairPreview.proposedMetadata,
          proposalToken: repairPreview.proposalToken,
        }),
      }
    );
    if (result.ok && result.data?.success) {
      const changed = Array.isArray(result.data.updatedFields) ? result.data.updatedFields : [];
      setBanner({
        type: 'success',
        text: `Approved metadata repair applied to draft "${repairPreview.postId}" (automatic backup created; status preserved as Draft; ${changed.length} field(s) updated: ${changed.join(', ') || 'verified'}).`,
      });
      setRepairPreview(null);
      await runDraftReAudit(draftAuditLiveCheck);
      await loadStatus(true);
    } else {
      setBanner({ type: 'error', text: result.error || 'Failed to apply approved metadata repair.' });
    }
    setApplyingRepair(false);
  };

  const publishDraft = async (postId: string) => {
    setPublishingDraftId(postId);
    setBanner(null);
    const result = await safeFetchApiJson(
      `/api/staff/auto-sync/publish-draft/${encodeURIComponent(postId)}`,
      {
        method: 'POST',
        headers: getStaffAuthHeaders(true),
      }
    );
    if (result.ok && result.data?.success) {
      setBanner({
        type: 'success',
        text: `Draft "${postId}" published live! Homepage, category feeds, and /sitemap.xml refreshed automatically.`,
      });
      await loadStatus(true);
    } else {
      setBanner({ type: 'error', text: result.error || 'Failed to publish draft.' });
    }
    setPublishingDraftId(null);
  };

  const markAlertsRead = async () => {
    const result = await safeFetchApiJson('/api/staff/auto-sync/notifications/read', {
      method: 'POST',
      headers: getStaffAuthHeaders(true),
      body: JSON.stringify({}),
    });
    if (result.ok) {
      await loadStatus(true);
    }
  };

  const latestRun = statusData?.runs?.[0] || null;
  const latestRunSummary = statusData?.latestCompletedRunSummary || null;
  const historicalHealth = statusData?.historicalSourceHealthSummary || null;
  const reportConsistency = statusData?.reportConsistency || null;
  const schedule = statusData?.schedule || null;
  const settings = statusData?.settings;
  const state = statusData?.state;
  const sources: any[] = statusData?.sources || [];
  const notifications: any[] = statusData?.notifications || [];
  const unreadNotifications = notifications.filter((n) => !n.read);
  const diagnostics: any[] = latestRun?.brokenLinks || [];
  const brokenLinks = diagnostics.filter(b => b.errorCategory !== 'ocr_failed' && b.errorCategory !== 'pdf_size_limit');
  const sizeIssues: any[] = (latestRun as any)?.sizeIssues ?? diagnostics.filter(b => b.errorCategory === 'pdf_size_limit');
  const ocrIssues: any[] = (latestRun as any)?.ocrIssues ?? diagnostics.filter(b => b.errorCategory === 'ocr_failed');
  const reachableEmptyList: any[] = latestRun?.reachableEmptySources || [];
  const centralFallbackList: any[] = latestRun?.centralFallbackSources || [];
  const failedAndRestrictedList: any[] = (() => {
    const out: any[] = [];
    const seen = new Set<string>();
    for (const item of latestRun?.failedSources || []) {
      const k = `${item.sourceId}|${item.restricted ? 'r' : 'f'}`;
      if (!seen.has(k)) {
        seen.add(k);
        out.push(item);
      }
    }
    for (const item of latestRun?.restrictedSources || []) {
      const k = `${item.sourceId}|r`;
      if (!seen.has(k)) {
        seen.add(k);
        out.push({ ...item, restricted: true });
      }
    }
    return out;
  })();
  const dbInfo = statusData?.databaseConsistency;
  const summary = statusData?.sourcesSummary || {
    total: 0,
    core: 0,
    rrbRegional: 0,
    existingPortals: 0,
    directExtracted: 0,
    centralFallback: 0,
    workingIncludingFallbacks: 0,
    workingExtracted: 0,
    reachableNoNotices: 0,
    loginOnly: 0,
    restricted: 0,
    failing: 0,
    pending: 0,
    totalRawLinksLastRun: 0,
    totalValidNoticesLastRun: 0,
  };
  const directExtractedCount = summary.directExtracted ?? summary.workingExtracted ?? 0;
  const centralFallbackCount = summary.centralFallback ?? 0;
  const loginOnlyCount = summary.loginOnly ?? 0;
  const currentPublishMode: PublishMode =
    settings?.publishMode === 'smart_auto_publish' || settings?.publishMode === 'paused'
      ? settings.publishMode
      : settings?.autoPublishEnabled
      ? 'smart_auto_publish'
      : 'draft_only';

  const failedSourceIds = sources
    .filter((s) => s.lastStatus === 'failing')
    .map((s) => s.sourceId);

  const filteredSources = sources.filter((s) => {
    if (sourceGroupFilter === 'all') return true;
    if (sourceGroupFilter === 'extracted') return s.lastStatus === 'extracted';
    if (sourceGroupFilter === 'central_fallback') return s.lastStatus === 'central_fallback';
    if (sourceGroupFilter === 'login_only') return s.lastStatus === 'login_only';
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

      {/* Database Architecture & Persistent Storage Verification Bar */}
      {dbInfo && (
        <div
          className={`border rounded-2xl px-4 py-3 flex flex-col lg:flex-row lg:items-center justify-between gap-2 text-xs ${
            dbInfo.isEphemeralPath
              ? 'bg-amber-50/90 border-amber-300'
              : 'bg-slate-50 border-slate-200'
          }`}
        >
          <div className="flex items-start gap-2.5">
            <Database
              className={`w-4 h-4 shrink-0 mt-0.5 ${
                dbInfo.isEphemeralPath ? 'text-amber-700' : 'text-blue-700'
              }`}
            />
            <div>
              <div className="font-bold text-[#102A43] flex flex-wrap items-center gap-2">
                <span>Storage Verified: Articles in db.json</span>
                <span
                  className={`px-2 py-0.5 rounded border text-[10px] font-bold ${
                    dbInfo.isEphemeralPath
                      ? 'bg-amber-100 border-amber-300 text-amber-900'
                      : 'bg-emerald-50 border-emerald-200 text-emerald-800'
                  }`}
                >
                  {dbInfo.isEphemeralPath ? 'Ephemeral Build Path Warning' : 'Persistent Storage Active'}
                </span>
                {dbInfo.migrationStatus === 'migrated_safely' && (
                  <span className="px-2 py-0.5 rounded bg-blue-50 border border-blue-200 text-blue-800 text-[10px] font-bold">
                    Auto-Migrated Safely
                  </span>
                )}
                <span className="text-[11px] font-mono text-slate-600">
                  {dbInfo.staticCatalogCount} static + {dbInfo.customPostsCount} dynamic ({dbInfo.draftPostsCount} drafts)
                  {typeof dbInfo.backupCount === 'number' && dbInfo.backupCount > 0
                    ? ` • ${dbInfo.backupCount} backups`
                    : ''}
                </span>
              </div>
              <p className="text-[11px] text-slate-600 mt-0.5">
                Path: <span className="font-mono">{dbInfo.postsDbPath}</span> &bull;{' '}
                <strong>{dbInfo.customerApplicationsEngine}</strong> handles customer applications, uploads, push alerts &amp; PayU payments.
              </p>
              {dbInfo.warning && (
                <p className="text-[11px] text-amber-900 font-semibold mt-1">{dbInfo.warning}</p>
              )}
            </div>
          </div>
          {statusData?.runtimeConfig && (
            <div className="text-[10.5px] font-mono text-slate-500 shrink-0">
              Timeout: {Math.round(statusData.runtimeConfig.timeoutMs / 1000)}s &bull; Batch/Concurrency:{' '}
              {statusData.runtimeConfig.concurrency} &bull; Retries: {statusData.runtimeConfig.maxRetries}
              {statusData.runtimeConfig.maxPdfBytes
                ? ` • PDF Cap: ${Math.round(statusData.runtimeConfig.maxPdfBytes / (1024 * 1024))} MB`
                : ''}
              {statusData?.tlsDiagnostics?.verifiedTotalCaCount
                ? ` • TLS CAs: ${statusData.tlsDiagnostics.verifiedTotalCaCount} verified`
                : ''}
            </div>
          )}
        </div>
      )}

      {/* Live Resumable Background Job Progress Card */}
      {isJobRunning && activeJob && (
        <div className="bg-blue-50/90 border border-blue-200 rounded-2xl p-4 space-y-3 shadow-2xs">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
            <div className="flex items-center gap-2.5">
              <Loader2 className="w-4 h-4 text-blue-700 animate-spin shrink-0" />
              <div>
                <div className="text-xs font-bold text-[#102A43] flex flex-wrap items-center gap-2">
                  <span>
                    {activeJob.dryRun ? 'Dry Run Test' : 'Background Portal Scan'} In Progress
                  </span>
                  {activeJob.triggerLabel && (
                    <span
                      className={`px-2 py-0.5 rounded border text-[10px] font-bold ${getTriggerBadgeStyle(
                        activeJob.triggerLabel
                      )}`}
                    >
                      {activeJob.triggerLabel}
                    </span>
                  )}
                  <span className="px-2 py-0.5 rounded bg-blue-100 text-blue-800 font-mono text-[10px] font-bold">
                    {activeJob.scannedPortals} / {activeJob.totalPortals} portals ({activeJob.percentComplete ?? 0}%)
                  </span>
                  {activeJob.resumedCount > 0 && (
                    <span className="px-2 py-0.5 rounded bg-indigo-100 text-indigo-800 text-[10px] font-bold">
                      Auto-Resumed ({activeJob.resumedCount}x)
                    </span>
                  )}
                </div>
                <div className="text-[11px] text-slate-700 mt-0.5">
                  Currently scanning: <strong className="text-[#102A43]">{activeJob.currentPortalName || 'Preparing next batch…'}</strong>
                </div>
              </div>
            </div>

            <div className="flex items-center gap-2 shrink-0">
              <span className="text-[11px] font-mono text-blue-900 bg-white border border-blue-200 px-2.5 py-1 rounded-lg">
                ETA: <strong>{formatRemainingTime(activeJob.estimatedRemainingSec)}</strong>
              </span>
              <button
                type="button"
                onClick={cancelActiveScan}
                disabled={cancellingJob}
                className="px-2.5 py-1 rounded-lg bg-white hover:bg-rose-50 border border-rose-200 text-rose-700 text-xs font-bold flex items-center gap-1 cursor-pointer disabled:opacity-50"
              >
                <StopCircle className="w-3.5 h-3.5" />
                <span>{cancellingJob ? 'Stopping…' : 'Cancel'}</span>
              </button>
            </div>
          </div>

          {/* Progress Bar */}
          <div className="w-full h-2.5 bg-blue-100 rounded-full overflow-hidden">
            <div
              className="h-full bg-[#175CEE] transition-all duration-500 rounded-full"
              style={{ width: `${Math.max(4, activeJob.percentComplete ?? 0)}%` }}
            />
          </div>

          {/* Live Telemetry Counters */}
          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-2 text-[11px]">
            <div className="bg-white/90 border border-blue-100 rounded-xl px-2.5 py-1.5">
              <div className="text-[10px] text-slate-500 font-semibold">Scanned</div>
              <div className="font-extrabold text-[#102A43]">
                {activeJob.scannedPortals} / {activeJob.totalPortals}
              </div>
            </div>
            <div className="bg-white/90 border border-emerald-100 rounded-xl px-2.5 py-1.5">
              <div className="text-[10px] text-emerald-700 font-semibold">Direct Extracted</div>
              <div className="font-extrabold text-emerald-900">
                {activeJob.directExtractedCount ?? activeJob.extractedCount ?? 0}
              </div>
            </div>
            <div className="bg-white/90 border border-indigo-100 rounded-xl px-2.5 py-1.5">
              <div className="text-[10px] text-indigo-700 font-semibold">Central Fallback</div>
              <div className="font-extrabold text-indigo-900">{activeJob.centralFallbackCount ?? 0}</div>
            </div>
            <div className="bg-white/90 border border-rose-100 rounded-xl px-2.5 py-1.5">
              <div className="text-[10px] text-rose-700 font-semibold">Failed / Restricted</div>
              <div className="font-extrabold text-rose-900">
                {activeJob.failedCount ?? 0} / {activeJob.restrictedCount ?? 0}
              </div>
            </div>
            <div className="bg-white/90 border border-blue-100 rounded-xl px-2.5 py-1.5">
              <div className="text-[10px] text-blue-700 font-semibold">Notices Discovered</div>
              <div className="font-extrabold text-blue-950">{activeJob.noticesDiscovered ?? 0}</div>
            </div>
            <div className="bg-white/90 border border-slate-200 rounded-xl px-2.5 py-1.5">
              <div className="text-[10px] text-slate-500 font-semibold">Last HTTP Status</div>
              <div className="font-extrabold font-mono text-slate-800">
                {activeJob.lastHttpStatus ? `HTTP ${activeJob.lastHttpStatus}` : '—'}
              </div>
            </div>
          </div>

          {activeJob.lastError && (
            <div className="text-[11px] bg-white/80 border border-amber-200 rounded-xl px-3 py-1.5 text-amber-950 flex items-center justify-between gap-2">
              <span className="truncate">
                <strong>Last diagnostic:</strong> {activeJob.lastError}
              </span>
              <span className="font-mono text-[10px] text-slate-500 shrink-0">Polling every 5s</span>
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
                    currentPublishMode === 'smart_auto_publish'
                      ? 'bg-emerald-50 text-emerald-700 border border-emerald-200'
                      : currentPublishMode === 'paused'
                      ? 'bg-rose-50 text-rose-700 border border-rose-200'
                      : 'bg-amber-50 text-amber-800 border border-amber-200'
                  }`}
                >
                  {currentPublishMode === 'smart_auto_publish'
                    ? 'Smart Auto-Publish (>=95%)'
                    : currentPublishMode === 'paused'
                    ? 'Automation Paused'
                    : 'Draft-Only Mode (Default)'}
                </span>
                <span className="px-2 py-0.5 rounded-full text-[10px] font-semibold bg-slate-100 text-slate-700">
                  {summary.total} Verified Portals
                </span>
              </div>
              <p className="text-xs text-[#64748B] mt-1">
                Scheduled daily at <strong>8:00 AM, 2:00 PM &amp; 8:00 PM IST</strong> &bull; Cutoff:{' '}
                <strong>{settings?.initialCutoffDateIst || '2026-12-11'}</strong> onwards with{' '}
                <strong>{settings?.overlapHours || 48}h overlap</strong> &bull; Next slot:{' '}
                <strong>
                  {currentPublishMode === 'paused'
                    ? 'Paused by Admin'
                    : statusData?.schedule?.nextSlotIstLabel || 'Loading…'}
                </strong>
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => loadStatus(false)}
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
              onClick={() => runDraftReAudit(draftAuditLiveCheck)}
              disabled={runningDraftAudit}
              className="px-3 py-2 rounded-xl bg-indigo-50 hover:bg-indigo-100 text-indigo-900 text-xs font-bold border border-indigo-200 flex items-center gap-1.5 cursor-pointer disabled:opacity-50"
            >
              {runningDraftAudit ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <ClipboardCheck className="w-3.5 h-3.5" />}
              <span>Re-Audit Drafts</span>
            </button>

            <button
              type="button"
              onClick={() => triggerScan(true)}
              disabled={isBusy}
              className="px-3.5 py-2 rounded-xl bg-slate-800 hover:bg-slate-900 text-white text-xs font-bold flex items-center gap-1.5 cursor-pointer disabled:opacity-50"
            >
              {startingScan === 'dry_run' || (isJobRunning && activeJob?.dryRun) ? (
                <Loader2 className="w-3.5 h-3.5 animate-spin" />
              ) : (
                <ShieldCheck className="w-3.5 h-3.5" />
              )}
              <span>Dry Run + Smart Preview</span>
            </button>

            <button
              type="button"
              onClick={() => triggerScan(false)}
              disabled={isBusy}
              className="px-4 py-2 rounded-xl bg-[#175CEE] hover:bg-blue-700 text-white text-xs font-bold flex items-center gap-1.5 cursor-pointer disabled:opacity-50"
            >
              {startingScan === 'live' || (isJobRunning && !activeJob?.dryRun) ? (
                <Loader2 className="w-3.5 h-3.5 animate-spin" />
              ) : (
                <Play className="w-3.5 h-3.5" />
              )}
              <span>Scan Now</span>
            </button>
          </div>
        </div>

        {/* 3-State Publishing & Automation Safety Control */}
        <div className="rounded-xl border border-slate-200 bg-slate-50/70 px-3.5 py-2.5 flex flex-col lg:flex-row lg:items-center justify-between gap-2.5 text-xs">
          <div className="flex items-center gap-2 text-slate-700">
            <SlidersHorizontal className="w-4 h-4 text-[#102A43] shrink-0" />
            <span>
              <strong className="text-[#102A43]">Publishing Mode:</strong>{' '}
              {currentPublishMode === 'draft_only'
                ? 'All verified notices save safely as Drafts for manual Admin approval.'
                : currentPublishMode === 'smart_auto_publish'
                ? 'High-confidence notices (>=95%) passing all 9 verification gates publish live; all uncertain notices save as Drafts.'
                : 'Automatic scheduled scans and Hostinger cron runs are paused until resumed.'}
            </span>
          </div>
          <div className="inline-flex rounded-xl bg-white border border-slate-200 p-0.5 shrink-0">
            {(
              [
                { id: 'draft_only', label: 'Draft Only', activeCls: 'bg-amber-100 text-amber-950 border-amber-300' },
                { id: 'smart_auto_publish', label: 'Smart Auto-Publish', activeCls: 'bg-emerald-600 text-white border-emerald-600' },
                { id: 'paused', label: 'Pause Automation', activeCls: 'bg-rose-600 text-white border-rose-600' },
              ] as const
            ).map((opt) => {
              const active = currentPublishMode === opt.id;
              return (
                <button
                  key={opt.id}
                  type="button"
                  disabled={savingToggle || !settings || active}
                  onClick={() => updatePublishMode(opt.id)}
                  className={`px-2.5 py-1.5 rounded-lg text-[11px] font-bold transition cursor-pointer disabled:cursor-default flex items-center gap-1 ${
                    active ? opt.activeCls : 'text-slate-600 hover:bg-slate-100'
                  }`}
                >
                  {opt.id === 'paused' && <PauseCircle className="w-3 h-3" />}
                  <span>{opt.label}</span>
                </button>
              );
            })}
          </div>
        </div>

        {/* Automatic Schedule & Overlap Status Strip */}
        {schedule && (
          <div className="rounded-xl border border-slate-200 bg-slate-50/70 px-3.5 py-2.5 text-[11px] space-y-2">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-slate-700">
                <span className="font-bold text-[#102A43] flex items-center gap-1.5">
                  <CalendarClock className="w-3.5 h-3.5 text-blue-700" />
                  Next Scheduled Scan: <span className="text-blue-800">{schedule.nextSlotIstLabel || '—'}</span>
                </span>
                <span>
                  Last Successful Auto Scan:{' '}
                  <strong className="text-[#102A43]">
                    {schedule.lastSuccessfulAutoScanAt ? formatIst(schedule.lastSuccessfulAutoScanAt) : 'Awaiting first scheduled slot'}
                  </strong>
                  {schedule.lastSuccessfulAutoTriggerLabel && (
                    <span
                      className={`ml-1.5 px-1.5 py-0.5 rounded border text-[9.5px] font-bold ${getTriggerBadgeStyle(
                        schedule.lastSuccessfulAutoTriggerLabel
                      )}`}
                    >
                      {schedule.lastSuccessfulAutoTriggerLabel}
                    </span>
                  )}
                </span>
              </div>
              {schedule.queuedScheduledScan && (
                <span className="px-2 py-0.5 rounded bg-indigo-50 border border-indigo-200 text-indigo-800 font-bold text-[10px]">
                  Scheduled Scan Queued ({schedule.queuedScheduledScan.triggerLabel} &bull; {schedule.queuedScheduledScan.slotKey})
                </span>
              )}
            </div>
            {Array.isArray(schedule.recentSkippedSlots) && schedule.recentSkippedSlots.length > 0 && (
              <div className="flex flex-wrap items-center gap-1.5 pt-1 border-t border-slate-200/70 text-[10.5px] text-slate-600">
                <span className="font-semibold text-slate-700">Recent Slot Events:</span>
                {schedule.recentSkippedSlots.slice(0, 3).map((ev: any, i: number) => (
                  <span
                    key={`${ev.slotKey}-${ev.timestamp || i}`}
                    className="px-2 py-0.5 rounded bg-white border border-slate-200 text-slate-700"
                    title={ev.reason || ev.action}
                  >
                    <strong>{ev.slotKey}</strong> ({ev.triggerLabel || ev.trigger}): {formatSkippedSlotReason(ev.action || ev.reason)}
                  </span>
                ))}
              </div>
            )}
          </div>
        )}

        {/* Latest Completed Scan vs Historical Source Health Reconciliation Bar */}
        {(latestRunSummary || historicalHealth) && (
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-3 pt-1">
            <div className="p-3 rounded-xl bg-white border border-slate-200 space-y-1.5">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="text-[11px] font-bold uppercase tracking-wide text-[#102A43] flex items-center gap-1.5">
                  <Activity className="w-3.5 h-3.5 text-blue-600" />
                  Latest Completed Scan
                  {latestRunSummary?.triggerLabel && (
                    <span
                      className={`px-1.5 py-0.5 rounded border text-[9.5px] font-bold normal-case ${getTriggerBadgeStyle(
                        latestRunSummary.triggerLabel
                      )}`}
                    >
                      {latestRunSummary.triggerLabel}
                    </span>
                  )}
                  {latestRunSummary?.isPartialRetry && (
                    <span className="px-1.5 py-0.5 rounded bg-amber-50 border border-amber-200 text-amber-900 text-[9.5px] font-bold normal-case">
                      Partial Retry
                    </span>
                  )}
                </div>
                {latestRunSummary?.runId && (
                  <span className="text-[10px] font-mono text-slate-500">
                    {latestRunSummary.runId} &bull; {formatDurationMs(latestRunSummary.durationMs)}
                  </span>
                )}
              </div>
              {latestRunSummary ? (
                <>
                  <div className="flex flex-wrap items-center gap-2 text-[11px]">
                    <span className="px-2 py-0.5 rounded bg-emerald-50 text-emerald-800 border border-emerald-200 font-bold">
                      Direct: {latestRunSummary.directExtracted}
                    </span>
                    <span className="px-2 py-0.5 rounded bg-indigo-50 text-indigo-800 border border-indigo-200 font-bold">
                      Central Fallback: {latestRunSummary.centralFallback}
                    </span>
                    {(latestRunSummary.loginOnly ?? 0) > 0 && (
                      <span className="px-2 py-0.5 rounded bg-slate-100 text-slate-700 border border-slate-300 font-semibold">
                        Login-Only: {latestRunSummary.loginOnly}
                      </span>
                    )}
                    <span className="px-2 py-0.5 rounded bg-sky-50 text-sky-800 border border-sky-200 font-semibold">
                      Empty: {latestRunSummary.reachableNoNotices}
                    </span>
                    <span className="px-2 py-0.5 rounded bg-amber-50 text-amber-900 border border-amber-200 font-semibold">
                      Restricted: {latestRunSummary.restricted}
                    </span>
                    <span className="px-2 py-0.5 rounded bg-rose-50 text-rose-800 border border-rose-200 font-semibold">
                      Failed: {latestRunSummary.failed}
                    </span>
                    <span className="text-slate-500 font-mono text-[10.5px]">
                      / {latestRunSummary.sourcesChecked} checked
                    </span>
                  </div>
                  <div className="text-[10.5px] text-slate-600 flex flex-wrap items-center gap-x-3 gap-y-0.5">
                    <span>
                      Unique Verified Notices (in window):{' '}
                      <strong className="text-[#102A43]">{latestRunSummary.uniqueVerifiedNoticesCount ?? 0}</strong>{' '}
                      <span className="text-slate-500">
                        ({latestRunSummary.newlyDiscoveredCount ?? 0} new / {latestRunSummary.previouslyProcessedCount ?? 0} previously processed)
                        {Boolean((latestRun as any)?.repeatedInRunCount) &&
                          <span> · Same-scan repeats excluded: {(latestRun as any).repeatedInRunCount}</span>}
                      </span>
                    </span>
                    <span>
                      Deduplicated Raw Links:{' '}
                      <strong className="text-slate-800">{latestRunSummary.rawLinksDiscovered ?? 0}</strong>
                      {typeof latestRunSummary.rawLinksBeforeFallbackDedup === 'number' &&
                        latestRunSummary.rawLinksBeforeFallbackDedup > (latestRunSummary.rawLinksDiscovered ?? 0) && (
                          <span className="text-slate-500">
                            {' '}
                            ({latestRunSummary.rawLinksBeforeFallbackDedup} raw incl. shared fallbacks)
                          </span>
                        )}
                    </span>
                  </div>
                  {latestRunSummary.partialReason && (
                    <div className="text-[10.5px] bg-amber-50 border border-amber-200 text-amber-950 rounded-lg px-2 py-1">
                      <strong>Status ({latestRunSummary.status}):</strong> {latestRunSummary.partialReason}
                    </div>
                  )}
                  <div className="text-[10px] text-slate-500">
                    Completed: <strong className="font-mono text-slate-700">{formatIst(latestRunSummary.completedAt)}</strong>
                  </div>
                </>
              ) : (
                <div className="text-[11px] text-slate-500">No completed scan recorded yet.</div>
              )}
            </div>

            <div className="p-3 rounded-xl bg-slate-50/70 border border-slate-200 space-y-1.5">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="text-[11px] font-bold uppercase tracking-wide text-[#102A43] flex items-center gap-1.5">
                  <Layers className="w-3.5 h-3.5 text-indigo-600" />
                  Historical Source Health (All {summary.total} Portals)
                </div>
                {reportConsistency && (
                  <span className="text-[10px] font-mono text-slate-500">
                    {reportConsistency.sourcesStampedWithLatestRunId}/{summary.total} from latest run
                  </span>
                )}
              </div>
              <div className="flex flex-wrap items-center gap-2 text-[11px]">
                <span className="px-2 py-0.5 rounded bg-emerald-50 text-emerald-800 border border-emerald-200 font-bold">
                  Direct: {directExtractedCount}
                </span>
                <span className="px-2 py-0.5 rounded bg-indigo-50 text-indigo-800 border border-indigo-200 font-bold">
                  Central Fallback: {centralFallbackCount}
                </span>
                {loginOnlyCount > 0 && (
                  <span className="px-2 py-0.5 rounded bg-slate-100 text-slate-700 border border-slate-300 font-semibold">
                    Login-Only: {loginOnlyCount}
                  </span>
                )}
                <span className="px-2 py-0.5 rounded bg-sky-50 text-sky-800 border border-sky-200 font-semibold">
                  Empty: {summary.reachableNoNotices}
                </span>
                <span className="px-2 py-0.5 rounded bg-amber-50 text-amber-900 border border-amber-200 font-semibold">
                  Restricted: {summary.restricted}
                </span>
                <span className="px-2 py-0.5 rounded bg-rose-50 text-rose-800 border border-rose-200 font-semibold">
                  Failed: {summary.failing}
                </span>
              </div>
              {reportConsistency?.reconciliationNote && (
                <div className="text-[10px] text-slate-600 leading-snug">
                  {reportConsistency.reconciliationNote}
                </div>
              )}
            </div>
          </div>
        )}

        {/* Diagnostic Source Health Strip (Direct vs Central Fallback vs Empty vs Restricted vs Failed) */}
        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3 pt-2 border-t border-slate-100">
          <div className="p-3 rounded-xl bg-emerald-50/80 border border-emerald-200">
            <div className="text-[10px] font-bold uppercase tracking-wide text-emerald-800 flex items-center gap-1">
              <CheckCircle2 className="w-3.5 h-3.5" /> Direct Extracted
            </div>
            <div className="text-xl font-extrabold text-emerald-950 mt-0.5">
              {directExtractedCount}
              <span className="text-xs font-semibold text-emerald-700"> / {summary.total}</span>
            </div>
            <div className="text-[10px] text-emerald-800">
              {summary.totalRawLinksLastRun} deduplicated raw links
            </div>
          </div>

          <div className="p-3 rounded-xl bg-indigo-50/80 border border-indigo-200">
            <div className="text-[10px] font-bold uppercase tracking-wide text-indigo-900 flex items-center gap-1">
              <Layers className="w-3.5 h-3.5" /> Central Fallback
            </div>
            <div className="text-xl font-extrabold text-indigo-950 mt-0.5">
              {centralFallbackCount}
            </div>
            <div className="text-[10px] text-indigo-800">
              Official mirror only (not direct)
            </div>
          </div>

          <div className="p-3 rounded-xl bg-sky-50/80 border border-sky-200">
            <div className="text-[10px] font-bold uppercase tracking-wide text-sky-800 flex items-center gap-1">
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
            <div className="text-[10px] font-bold uppercase tracking-wide text-amber-900 flex items-center gap-1">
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
            <div className="text-[10px] font-bold uppercase tracking-wide text-rose-800 flex items-center gap-1">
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
                  disabled={isBusy}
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
            <div className="text-[10px] font-bold uppercase tracking-wide text-slate-600 flex items-center gap-1">
              <Clock className="w-3.5 h-3.5" /> Unique Verified Notices
            </div>
            <div className="text-xl font-extrabold text-[#102A43] mt-0.5">
              {latestRun?.uniqueVerifiedNoticesCount ?? summary.uniqueVerifiedNoticesLastRun ?? summary.totalValidNoticesLastRun}
            </div>
            <div className="text-[10px] text-slate-500">
              In active window &bull; {formatIst(state?.lastScanAt)}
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
          <div className="p-2.5 rounded-xl bg-amber-50/50 border border-amber-100 flex items-center justify-between gap-2">
            <div>
              <div className="text-[10px] font-semibold uppercase text-amber-800 flex items-center gap-1">
                <FileText className="w-3 h-3" />{' '}
                {latestRun?.dryRun ? 'Simulated Drafts (Not Saved)' : 'Actual Drafts Saved'}
              </div>
              <div className="text-base font-extrabold text-amber-950">
                {latestRun?.dryRun
                  ? (latestRun?.simulatedDraftCandidatesCount ?? latestRun?.draftsCount ?? 0)
                  : (latestRun?.actualDraftsSavedCount ?? latestRun?.draftsCount ?? 0)}
              </div>
            </div>
            <div className="text-[10px] text-amber-800 text-right">
              {latestRun?.dryRun ? (
                <>
                  <div className="font-bold">Dry Run Preview</div>
                  <div>Saved total: {state?.totalDraftsQueued ?? 0}</div>
                </>
              ) : (
                <>Saved total: {state?.totalDraftsQueued ?? 0}</>
              )}
            </div>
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
            { id: 'central_fallback', label: `Central Fallback (${centralFallbackList.length})` },
            { id: 'failed', label: `Failed / Restricted (${failedAndRestrictedList.length})` },
            { id: 'reachable_empty', label: `Reachable Empty (${reachableEmptyList.length})` },
            { id: 'published', label: `Published (${latestRun?.publishedCount ?? 0})` },
            { id: 'updated', label: `Updated (${latestRun?.updatedCount ?? 0})` },
            {
              id: 'drafts',
              label: latestRun?.dryRun
                ? `Simulated Drafts (${latestRun?.simulatedDraftCandidatesCount ?? latestRun?.draftsCount ?? 0})`
                : `Saved Drafts (${latestRun?.actualDraftsSavedCount ?? latestRun?.draftsCount ?? 0})`,
            },
            {
              id: 'draft_audit',
              label: `Draft Re-Audit (${draftAuditReport?.totalDraftsAudited ?? dbInfo?.draftPostsCount ?? 0})`,
            },
            {
              id: 'reconciliation',
              label: `Draft Reconciliation (${reconciliationReport?.records?.length ?? dbInfo?.draftPostsCount ?? 0})`,
            },
            { id: 'duplicates', label: `Duplicates (${latestRun?.duplicatesSkippedCount ?? 0})` },
            { id: 'broken', label: `Broken Links (${brokenLinks.length}) · OCR (${ocrIssues.length}) · Oversize (${sizeIssues.length})` },
            { id: 'history', label: `Run History (${statusData?.runs?.length ?? 0})` },
          ].map((tab) => (
            <button
              key={tab.id}
              type="button"
              onClick={() => {
                setActiveTab(tab.id as DetailTab);
                if (tab.id === 'reconciliation' && !reconciliationReport && !loadingReconciliation) {
                  void loadDraftReconciliation(false);
                }
              }}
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

          {activeTab === 'draft_audit' && (
            <div className="space-y-3">
              <div className="p-3 rounded-xl border border-indigo-200 bg-indigo-50/50 flex flex-col sm:flex-row sm:items-center justify-between gap-2.5 text-xs">
                <div className="space-y-0.5">
                  <div className="font-bold text-[#102A43] flex items-center gap-1.5">
                    <ClipboardCheck className="w-4 h-4 text-indigo-700" />
                    Non-Destructive Existing Draft Re-Audit Engine
                  </div>
                  <p className="text-[11px] text-slate-600">
                    Checks every saved draft against publication date accuracy, 11 Dec 2026 cutoff, false-positive filters, exact category mapping, and duplicate detection. Never auto-deletes or auto-publishes.
                  </p>
                </div>
                <div className="flex flex-wrap items-center gap-2.5 shrink-0">
                  <label className="flex items-center gap-1.5 text-[11px] font-semibold text-slate-700 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={draftAuditLiveCheck}
                      onChange={(e) => setDraftAuditLiveCheck(e.target.checked)}
                      className="rounded border-slate-300"
                    />
                    Verify Live Official URLs
                  </label>
                  <button
                    type="button"
                    onClick={()=>runRecovery(false)}
                    disabled={repairingCategories || runningDraftAudit}
                    className="px-3 py-1.5 rounded-lg bg-emerald-700 hover:bg-emerald-800 text-white text-xs font-bold flex items-center gap-1.5 cursor-pointer disabled:opacity-50"
                  >
                    {repairingCategories ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <ShieldCheck className="w-3.5 h-3.5" />}
                    <span>Preview V9 Recovery</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => runDraftReAudit(draftAuditLiveCheck)}
                    disabled={runningDraftAudit || repairingCategories}
                    className="px-3 py-1.5 rounded-lg bg-[#102A43] hover:bg-slate-800 text-white text-xs font-bold flex items-center gap-1.5 cursor-pointer disabled:opacity-50"
                  >
                    {runningDraftAudit ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <ClipboardCheck className="w-3.5 h-3.5" />}
                    <span>{draftAuditReport ? 'Re-Run Audit' : 'Run Draft Audit'}</span>
                  </button>
                </div>
              </div>

              {draftAuditReport && !runningDraftAudit && (
                <button type="button" className="rounded-lg border bg-white px-3 py-2 text-xs font-bold"
                  onClick={() => {
                    const {snapshot, ...report} = draftAuditReport;
                    const file = new Blob([JSON.stringify(report,null,2)], {type:'application/json'});
                    const link = document.createElement('a');
                    link.href = URL.createObjectURL(file);
                    link.download = 'cscdost-draft-audit-' + report.auditedAt.slice(0,10) + '.json';
                    document.body.appendChild(link);
                    link.click();
                    link.remove();
                    setTimeout(() => URL.revokeObjectURL(link.href),1000);
                  }}>Export Draft Audit JSON</button>
              )}
              {receipt && <p role="status" className="text-xs text-emerald-800 break-all">{receipt}</p>}
              {recovery && (
                <section className="rounded-xl border border-[#841437]/30 bg-white text-xs overflow-hidden">
                  <div className="flex items-center justify-between bg-[#841437] text-white px-4 py-3">
                    <strong>Draft recovery · {recovery.actions.length} available</strong>
                    <button type="button" disabled={repairingCategories} onClick={()=>setRecovery(null)}>Close</button>
                  </div>
                  <p className="p-3 text-slate-700">Select the changes you approve. Archive and quarantine hide drafts from the active audit list. Use Restore here to bring them back. Dates and article text require individual review.</p>
                  <div className="max-h-[50vh] overflow-y-auto divide-y divide-slate-200">
                    {recovery.actions.map(a=>(
                      <label key={a.id} className="flex gap-3 p-3 hover:bg-rose-50 cursor-pointer items-start">
                        <input type="checkbox" className="mt-1 w-4 h-4 shrink-0 accent-[#841437]" disabled={repairingCategories}
                          checked={selected.includes(a.id)} onChange={()=>setSelected(prev=>prev.includes(a.id)?prev.filter(x=>x!==a.id):[...prev,a.id])}/>
                        <span className="min-w-0 break-words">
                          <strong className="text-[#841437]">{a.kind} · </strong><b>{a.title}</b>
                          <span className="block text-slate-600 my-1">{a.reason}</span>
                          {a.changes.map(c=><span className="block font-mono text-[11px]" key={c.field}>{c.field} · {c.before??'—'} → {c.after??'—'}</span>)}
                        </span>
                      </label>
                    ))}
                  </div>
                  <div className="flex flex-wrap gap-3 items-center p-3 border-t">
                    <button type="button" disabled={!selected.length||repairingCategories} onClick={()=>runRecovery(true)}
                      className="rounded-lg bg-[#841437] px-4 py-3 text-white font-bold disabled:opacity-50">Back up &amp; apply selected ({selected.length})</button>
                    <button type="button" disabled={repairingCategories} onClick={()=>setSelected([])}>Clear selection</button>
                  </div>
                </section>
              )}
              {runningDraftAudit && <div role="status"  className="text-sm text-blue-800">{auditProgress}</div>}
              {draftAuditReport ? (
                <>
                  <div className="grid grid-cols-2 sm:grid-cols-5 gap-2 text-[11px]">
                    <div className="p-2.5 rounded-xl bg-emerald-50 border border-emerald-200">
                      <div className="text-[10px] font-semibold text-emerald-700 uppercase">Ready to Publish</div>
                      <div className="text-lg font-extrabold text-emerald-950">{draftAuditReport.summary?.readyToPublish ?? 0}</div>
                    </div>
                    <div className="p-2.5 rounded-xl bg-amber-50 border border-amber-200">
                      <div className="text-[10px] font-semibold text-amber-800 uppercase">Fix Metadata</div>
                      <div className="text-lg font-extrabold text-amber-950">{draftAuditReport.summary?.fixMetadataThenPublish ?? 0}</div>
                    </div>
                    <div className="p-2.5 rounded-xl bg-blue-50 border border-blue-200">
                      <div className="text-[10px] font-semibold text-blue-700 uppercase">Merge Candidate</div>
                      <div className="text-lg font-extrabold text-blue-950">{draftAuditReport.summary?.mergeIntoExisting ?? 0}</div>
                    </div>
                    <div className="p-2.5 rounded-xl bg-rose-50 border border-rose-200">
                      <div className="text-[10px] font-semibold text-rose-700 uppercase">False Positive</div>
                      <div className="text-lg font-extrabold text-rose-950">{draftAuditReport.summary?.discardFalsePositive ?? 0}</div>
                    </div>
                    <div className="p-2.5 rounded-xl bg-slate-100 border border-slate-300">
                      <div className="text-[10px] font-semibold text-slate-600 uppercase">Outdated / Dup</div>
                      <div className="text-lg font-extrabold text-slate-900">{draftAuditReport.summary?.discardOutdatedOrDuplicate ?? 0}</div>
                    </div>
                  </div>

                  {(draftAuditReport.summary?.procurementNoticesCount ?? 0) > 0 && (
                    <div className="p-2.5 rounded-xl bg-rose-50 border border-rose-200 text-xs text-rose-950 flex items-start gap-2">
                      <ShieldAlert className="w-4 h-4 text-rose-700 shrink-0 mt-0.5" />
                      <div>
                        <span className="font-bold">
                          {draftAuditReport.summary.procurementNoticesCount} Procurement / Tender Draft
                          {draftAuditReport.summary.procurementNoticesCount === 1 ? '' : 's'} Detected (Read-Only Warning):
                        </span>{' '}
                        Flagged for manual dismissal so vendor tenders, quotations, and software licence renewals do not publish as recruitment or education notices. Existing records are never deleted automatically.
                      </div>
                    </div>
                  )}

                  {repairPreview && (
                    <div className="p-4 rounded-2xl border-2 border-blue-300 bg-blue-50/40 space-y-3 text-xs">
                      <div className="flex flex-wrap items-start justify-between gap-2">
                        <div className="space-y-0.5">
                          <div className="flex flex-wrap items-center gap-1.5">
                            <span className="px-2 py-0.5 rounded bg-blue-700 text-white text-[10px] font-bold uppercase tracking-wide flex items-center gap-1">
                              <Wrench className="w-3 h-3" />
                              Preview Metadata Repair
                            </span>
                            <span className="px-2 py-0.5 rounded bg-white border border-blue-200 text-blue-900 text-[10px] font-bold">
                              Confidence: {repairPreview.confidence ?? 0}%
                            </span>
                            <span className="px-2 py-0.5 rounded bg-emerald-50 border border-emerald-200 text-emerald-800 text-[10px] font-semibold">
                              Auto-Backup Before Apply • Keeps Draft
                            </span>
                          </div>
                          <h4 className="text-sm font-extrabold text-[#102A43] pt-1">{repairPreview.draftTitle}</h4>
                        </div>
                        <button
                          type="button"
                          onClick={() => setRepairPreview(null)}
                          className="p-1.5 rounded-lg border border-slate-200 bg-white text-slate-500 hover:text-slate-800 cursor-pointer"
                          title="Close Repair Preview"
                        >
                          <X className="w-4 h-4" />
                        </button>
                      </div>

                      {(repairPreview.isProcurementWarning || repairPreview.isFalsePositiveWarning) && (
                        <div className="p-2.5 rounded-xl bg-rose-50 border border-rose-300 text-rose-950 flex items-start gap-2">
                          <ShieldAlert className="w-4 h-4 text-rose-700 shrink-0 mt-0.5" />
                          <div>
                            <div className="font-bold">
                              {repairPreview.isProcurementWarning
                                ? 'Procurement / Vendor Tender Notice Detected'
                                : 'False-Positive / Non-Recruitment Notice Detected'}
                            </div>
                            <div className="text-[11px] mt-0.5">
                              {repairPreview.procurementReason || repairPreview.falsePositiveReason}
                            </div>
                          </div>
                        </div>
                      )}

                      {Array.isArray(repairPreview.unresolvedIssues) && repairPreview.unresolvedIssues.length > 0 && (
                        <div className="p-2.5 rounded-xl bg-amber-50 border border-amber-200 text-amber-950 space-y-1">
                          <div className="font-bold text-[11px] uppercase tracking-wide text-amber-900">
                            Unresolved Issues ({repairPreview.unresolvedIssues.length})
                          </div>
                          <ul className="list-disc pl-4 text-[11px] space-y-0.5">
                            {repairPreview.unresolvedIssues.map((iss: string, idx: number) => (
                              <li key={idx}>{iss}</li>
                            ))}
                          </ul>
                        </div>
                      )}

                      <div className="overflow-x-auto rounded-xl border border-slate-200 bg-white">
                        <table className="w-full text-left border-collapse text-[11px]">
                          <thead>
                            <tr className="bg-slate-50 border-b border-slate-200 text-slate-600 uppercase text-[10px]">
                              <th className="py-2 px-3 font-bold">Field</th>
                              <th className="py-2 px-3 font-bold">Current Metadata</th>
                              <th className="py-2 px-3 font-bold">Proposed Metadata</th>
                            </tr>
                          </thead>
                          <tbody className="divide-y divide-slate-100">
                            {Array.isArray(repairPreview.changedFields) && repairPreview.changedFields.length > 0 ? (
                              repairPreview.changedFields.map((ch: any) => (
                                <tr key={ch.field} className="bg-amber-50/40">
                                  <td className="py-2 px-3 font-semibold text-[#102A43] whitespace-nowrap">{ch.label}</td>
                                  <td className="py-2 px-3 text-slate-600 break-words">{ch.before}</td>
                                  <td className="py-2 px-3 font-bold text-emerald-900 break-words">{ch.after}</td>
                                </tr>
                              ))
                            ) : (
                              <tr>
                                <td colSpan={3} className="py-3 px-3 text-center text-slate-500">
                                  No metadata field changes proposed from the latest evidence inspection.
                                </td>
                              </tr>
                            )}
                            <tr className="bg-slate-50/60">
                              <td className="py-1.5 px-3 font-semibold text-slate-600">Summary Check</td>
                              <td className="py-1.5 px-3 font-mono text-[10.5px] text-slate-600">
                                Post: {repairPreview.currentMetadata?.postDate || '—'} | Close: {repairPreview.currentMetadata?.lastDate || '—'} | Cat: {repairPreview.currentMetadata?.category || '—'}
                              </td>
                              <td className="py-1.5 px-3 font-mono text-[10.5px] text-[#102A43]">
                                Post: {repairPreview.proposedMetadata?.postDate || '—'} | Close: {repairPreview.proposedMetadata?.lastDate || '—'} | Cat: {repairPreview.proposedMetadata?.category || '—'}
                              </td>
                            </tr>
                          </tbody>
                        </table>
                      </div>

                      {repairPreview.officialSupportingEvidence && (
                        <div className="p-3 rounded-xl border border-slate-200 bg-white space-y-1.5 text-[11px]">
                          <div className="font-bold text-[#102A43] flex flex-wrap items-center justify-between gap-2">
                            <span>Official Supporting Evidence</span>
                            <span className="font-mono text-[10px] text-slate-500">
                              Method: {repairPreview.officialSupportingEvidence.extractionMethod || 'stored'}
                              {repairPreview.officialSupportingEvidence.ocrUsed
                                ? ` • OCR (${(repairPreview.officialSupportingEvidence.ocrLanguages || []).join('+') || 'eng+hin+urd'}, ${repairPreview.officialSupportingEvidence.ocrConfidence ?? '?'}%)`
                                : ''}
                              {repairPreview.officialSupportingEvidence.fetchStatus
                                ? ` • HTTP ${repairPreview.officialSupportingEvidence.fetchStatus}`
                                : ''}
                            </span>
                          </div>
                          {repairPreview.officialSupportingEvidence.fetchError && (
                            <div className="text-rose-700 font-semibold">
                              Fetch Diagnostic ({formatErrorCategoryLabel(repairPreview.officialSupportingEvidence.fetchErrorCategory)}):{' '}
                              {repairPreview.officialSupportingEvidence.fetchError}
                            </div>
                          )}
                          {repairPreview.officialSupportingEvidence.classificationReason && (
                            <div className="text-slate-700">
                              <strong>Classification Evidence:</strong> {repairPreview.officialSupportingEvidence.classificationReason}
                            </div>
                          )}
                          {Array.isArray(repairPreview.officialSupportingEvidence.publicationDateSnippets) &&
                            repairPreview.officialSupportingEvidence.publicationDateSnippets.length > 0 && (
                              <div className="text-slate-700">
                                <strong>Date Evidence:</strong>{' '}
                                <span className="font-mono text-[10.5px]">
                                  {repairPreview.officialSupportingEvidence.publicationDateSnippets.join(' | ')}
                                </span>
                              </div>
                            )}
                          {Array.isArray(repairPreview.officialSupportingEvidence.deadlineSnippets) &&
                            repairPreview.officialSupportingEvidence.deadlineSnippets.length > 0 && (
                              <div className="text-slate-700">
                                <strong>Deadline Evidence:</strong>{' '}
                                <span className="font-mono text-[10.5px]">
                                  {repairPreview.officialSupportingEvidence.deadlineSnippets.join(' | ')}
                                </span>
                              </div>
                            )}
                          {repairPreview.officialSupportingEvidence.pdfSha256 && (
                            <div className="text-[10px] font-mono text-slate-500">
                              PDF SHA-256: {repairPreview.officialSupportingEvidence.pdfSha256}
                            </div>
                          )}
                          {repairPreview.officialSupportingEvidence.sourceExcerpt && (
                            <pre className="p-2 rounded-lg bg-slate-50 border border-slate-200 text-[10px] text-slate-700 whitespace-pre-wrap max-h-28 overflow-y-auto font-mono">
                              {repairPreview.officialSupportingEvidence.sourceExcerpt}
                            </pre>
                          )}
                        </div>
                      )}

                      <div className="flex flex-wrap items-center justify-end gap-2 pt-1">
                        <button
                          type="button"
                          onClick={() => setRepairPreview(null)}
                          disabled={applyingRepair}
                          className="px-3 py-1.5 rounded-lg border border-slate-300 bg-white hover:bg-slate-50 text-slate-700 text-xs font-semibold cursor-pointer disabled:opacity-50"
                        >
                          Cancel
                        </button>
                        {repairPreview.categoryOnly && (
                          <button type="button" disabled={applyingRepair || !repairPreview.officialSupportingEvidence?.liveFetchOk}
                            className="rounded-lg border border-blue-500 px-3 py-2 text-xs font-bold text-blue-700 disabled:opacity-50"
                            onClick={() => { if (window.confirm('Save only category, stage and labels with a backup? Dates and verification remain unchanged. The post stays a draft.')) void applyDraftRepair(true); }}>
                            Correct category / stage → {repairPreview.categoryOnly.category.replace(/_/g, ' ')} (keep draft)
                          </button>
                        )}
                        <button
                          type="button"
                          onClick={() => applyDraftRepair()}
                          disabled={applyingRepair || !repairPreview.changedFields?.length || !!repairPreview.unresolvedIssues?.length}
                          className="px-3.5 py-1.5 rounded-lg bg-blue-700 hover:bg-blue-800 text-white text-xs font-bold flex items-center gap-1.5 cursor-pointer disabled:opacity-50"
                        >
                          {applyingRepair ? (
                            <Loader2 className="w-3.5 h-3.5 animate-spin" />
                          ) : (
                            <CheckCircle2 className="w-3.5 h-3.5" />
                          )}
                          <span>Approve & Apply Repair (Backup + Keep Draft)</span>
                        </button>
                      </div>
                    </div>
                  )}

                  <div className="space-y-2 max-h-96 overflow-y-auto">
                    {draftAuditReport.drafts?.some((d:any)=>d.v9Hold) && (
                      <button type="button" onClick={()=>setShowHeld(!showHeld)} className="text-xs font-bold p-2 text-[#841437]">
                        {showHeld?'Show active drafts':'Include archived and quarantined drafts'} · {draftAuditReport.drafts.filter((d:any)=>d.v9Hold).length} held
                      </button>
                    )}
                    {(!draftAuditReport.drafts || draftAuditReport.drafts.length === 0) ? (
                      <p className="text-xs text-slate-400 py-5 text-center">No drafts currently exist in persistent storage.</p>
                    ) : (
                      draftAuditReport.drafts.filter((d:any)=>!d.v9Hold||showHeld).map((d: any) => {
                        const rec = d.v9Hold ? {label:'Held · '+d.v9Hold,cls:'bg-slate-100 text-slate-800'} : formatDraftRecommendation(d.recommendation);
                        return (
                          <div
                            key={d.postId}
                            className={`p-3 rounded-xl border flex flex-col sm:flex-row sm:items-start justify-between gap-2.5 text-xs ${
                              d.isProcurementNotice
                                ? 'border-rose-300 bg-rose-50/40'
                                : 'border-slate-200 bg-white'
                            }`}
                          >
                            <div className="min-w-0 space-y-1">
                              <div className="flex flex-wrap items-center gap-1.5">
                                <span className={`px-2 py-0.5 rounded border text-[10px] font-bold ${rec.cls}`}>
                                  {rec.label}
                                </span>
                                {d.isProcurementNotice && (
                                  <span className="px-2 py-0.5 rounded border border-rose-300 bg-rose-100 text-rose-900 text-[10px] font-bold flex items-center gap-1">
                                    <ShieldAlert className="w-3 h-3" />
                                    Procurement / Tender — Manual Dismissal Recommended
                                  </span>
                                )}
                                <span className="text-[10px] font-mono px-1.5 py-0.5 rounded bg-slate-100 text-slate-700">
                                  {d.currentCategory}
                                  {d.categoryMismatch ? ` -> ${d.suggestedCategory} (${d.suggestedNoticeCategoryLabel})` : ''}
                                </span>
                                {d.postDate && (
                                  <span className="text-[10px] font-mono px-1.5 py-0.5 rounded bg-slate-50 border border-slate-200 text-slate-700">
                                    Date: {d.postDate}
                                  </span>
                                )}
                                {d.liveLinkStatus !== undefined && (
                                  <span className="text-[10px] font-mono px-1.5 py-0.5 rounded bg-sky-50 border border-sky-200 text-sky-900">
                                    Link: {d.liveLinkStatus}
                                  </span>
                                )}
                              </div>
                              <div className="font-bold text-[#102A43]">{d.title}</div>
                              {d.isProcurementNotice && d.procurementReason && (
                                <div className="text-[11px] text-rose-900 bg-rose-50 border border-rose-200 rounded-lg px-2 py-1">
                                  <strong>Read-Only Procurement Flag:</strong> {d.procurementReason}
                                </div>
                              )}
                              {d.officialUrl && (
                                <div className="text-[10.5px] font-mono text-slate-500 truncate">{d.officialUrl}</div>
                              )}
                              {Array.isArray(d.issues) && d.issues.length > 0 && (
                                <ul className="list-disc pl-4 text-[11px] text-amber-900 space-y-0.5">
                                  {d.issues.map((iss: string, idx: number) => (
                                    <li key={idx}>{iss}</li>
                                  ))}
                                </ul>
                              )}
                            </div>
                            <div className="flex flex-wrap items-center gap-1.5 shrink-0">
                              <button
                                type="button"
                                disabled={!!d.v9Hold || repairingCategories || repairPreviewingId === d.postId || applyingRepair}
                                onClick={() => previewDraftRepair(d.postId)}
                                className="px-2.5 py-1.5 rounded-lg border border-blue-200 bg-blue-50 hover:bg-blue-100 text-blue-900 text-[11px] font-bold flex items-center gap-1 cursor-pointer disabled:opacity-50"
                              >
                                {repairPreviewingId === d.postId ? (
                                  <Loader2 className="w-3 h-3 animate-spin" />
                                ) : (
                                  <Eye className="w-3 h-3" />
                                )}
                                <span>Preview Repair</span>
                              </button>
                              {isSafeHttpUrl(d.officialUrl) && (
                                <a
                                  href={d.officialUrl}
                                  target="_blank"
                                  rel="noopener noreferrer"
                                  className="px-2.5 py-1.5 rounded-lg border border-slate-200 bg-white text-[11px] font-semibold text-blue-700 hover:bg-blue-50 flex items-center gap-1"
                                >
                                  <span>Source</span>
                                  <ExternalLink className="w-3 h-3" />
                                </a>
                              )}
                              {d.recommendation === 'ready_to_publish' && !d.isProcurementNotice && (
                                <button
                                  type="button"
                                  disabled={publishingDraftId === d.postId}
                                  onClick={() => publishDraft(d.postId)}
                                  className="px-2.5 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white text-[11px] font-bold flex items-center gap-1 cursor-pointer disabled:opacity-50"
                                >
                                  {publishingDraftId === d.postId ? (
                                    <Loader2 className="w-3 h-3 animate-spin" />
                                  ) : (
                                    <Upload className="w-3 h-3" />
                                  )}
                                  <span>Publish</span>
                                </button>
                              )}
                            </div>
                          </div>
                        );
                      })
                    )}
                  </div>
                </>
              ) : (
                <p className="text-xs text-slate-500 py-6 text-center">
                  Click <strong>Run Draft Audit</strong> to inspect all saved drafts non-destructively.
                </p>
              )}
            </div>
          )}

          {activeTab === 'reconciliation' && (
            <div className="space-y-3">
              <div className="p-3 rounded-xl border border-slate-300 bg-slate-50 flex flex-col sm:flex-row sm:items-center justify-between gap-2.5 text-xs">
                <div className="space-y-0.5">
                  <div className="font-bold text-[#102A43] flex items-center gap-1.5">
                    <Database className="w-4 h-4 text-blue-700" />
                    Read-Only Draft Reconciliation Report (Zero Records Modified)
                  </div>
                  <p className="text-[11px] text-slate-600">
                    Forensic breakdown of pending drafts, published transitions, deleted/dismissed records, archived posts, and merged amendments reconstructed from current storage, backup snapshots, review queue, and lifecycle events. Never deletes, restores, or modifies any record.
                  </p>
                </div>
                <div className="flex flex-wrap items-center gap-2 shrink-0">
                  <button
                    type="button"
                    onClick={() => loadDraftReconciliation(true)}
                    disabled={loadingReconciliation}
                    className="px-3 py-1.5 rounded-lg bg-[#102A43] hover:bg-slate-800 text-white text-xs font-bold flex items-center gap-1.5 cursor-pointer disabled:opacity-50"
                  >
                    {loadingReconciliation ? (
                      <Loader2 className="w-3.5 h-3.5 animate-spin" />
                    ) : (
                      <RefreshCw className="w-3.5 h-3.5" />
                    )}
                    <span>{reconciliationReport ? 'Refresh Report' : 'Load Report'}</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => exportDraftReconciliation('json')}
                    disabled={exportingFormat !== 'none'}
                    className="px-2.5 py-1.5 rounded-lg border border-slate-300 bg-white hover:bg-slate-100 text-[#102A43] text-xs font-semibold flex items-center gap-1 cursor-pointer disabled:opacity-50"
                  >
                    {exportingFormat === 'reconcile_json' ? (
                      <Loader2 className="w-3.5 h-3.5 animate-spin" />
                    ) : (
                      <Download className="w-3.5 h-3.5" />
                    )}
                    <span>Export JSON</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => exportDraftReconciliation('csv')}
                    disabled={exportingFormat !== 'none'}
                    className="px-2.5 py-1.5 rounded-lg border border-slate-300 bg-white hover:bg-slate-100 text-[#102A43] text-xs font-semibold flex items-center gap-1 cursor-pointer disabled:opacity-50"
                  >
                    {exportingFormat === 'reconcile_csv' ? (
                      <Loader2 className="w-3.5 h-3.5 animate-spin" />
                    ) : (
                      <Download className="w-3.5 h-3.5" />
                    )}
                    <span>Export CSV</span>
                  </button>
                </div>
              </div>

              {loadingReconciliation && !reconciliationReport ? (
                <div className="py-8 flex items-center justify-center gap-2 text-xs text-slate-500">
                  <Loader2 className="w-4 h-4 animate-spin" />
                  <span>Loading read-only draft reconciliation report…</span>
                </div>
              ) : reconciliationReport ? (
                <>
                  {/* Summary Metric Tiles */}
                  <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-2 text-[11px]">
                    <div className="p-2.5 rounded-xl bg-amber-50 border border-amber-200">
                      <div className="text-[10px] font-semibold text-amber-800 uppercase">Pending Drafts</div>
                      <div className="text-lg font-extrabold text-amber-950">
                        {reconciliationReport.summary?.currentPendingDrafts ?? 0}
                      </div>
                      <div className="text-[10px] text-amber-800">
                        Peak: {reconciliationReport.summary?.peakHistoricalDrafts ?? 0} (
                        {reconciliationReport.summary?.deltaFromPeak > 0
                          ? `+${reconciliationReport.summary.deltaFromPeak}`
                          : reconciliationReport.summary?.deltaFromPeak ?? 0}
                        )
                      </div>
                    </div>

                    <div className="p-2.5 rounded-xl bg-emerald-50 border border-emerald-200">
                      <div className="text-[10px] font-semibold text-emerald-700 uppercase">Published</div>
                      <div className="text-lg font-extrabold text-emerald-950">
                        {reconciliationReport.summary?.currentPublishedDynamicPosts ?? 0}
                      </div>
                      <div className="text-[10px] text-emerald-800">
                        From drafts: {reconciliationReport.summary?.publishedFromDraftCount ?? 0}
                      </div>
                    </div>

                    <div className="p-2.5 rounded-xl bg-rose-50 border border-rose-200">
                      <div className="text-[10px] font-semibold text-rose-700 uppercase">Deleted / Dismissed</div>
                      <div className="text-lg font-extrabold text-rose-950">
                        {reconciliationReport.summary?.deletedOrRemovedCount ?? 0}
                      </div>
                      <div className="text-[10px] text-rose-800">
                        Queue dismissed: {reconciliationReport.summary?.dismissedReviewQueueItems ?? 0}
                      </div>
                    </div>

                    <div className="p-2.5 rounded-xl bg-slate-100 border border-slate-300">
                      <div className="text-[10px] font-semibold text-slate-600 uppercase">Archived</div>
                      <div className="text-lg font-extrabold text-slate-900">
                        {reconciliationReport.summary?.currentArchivedPosts ?? 0}
                      </div>
                      <div className="text-[10px] text-slate-600">Dynamic archived</div>
                    </div>

                    <div className="p-2.5 rounded-xl bg-blue-50 border border-blue-200">
                      <div className="text-[10px] font-semibold text-blue-700 uppercase">Merged / Amended</div>
                      <div className="text-lg font-extrabold text-blue-950">
                        {reconciliationReport.summary?.currentMergedRecords ?? 0}
                      </div>
                      <div className="text-[10px] text-blue-800">
                        Pending updates: {reconciliationReport.summary?.pendingReviewQueueUpdates ?? 0}
                      </div>
                    </div>

                    <div className="p-2.5 rounded-xl bg-indigo-50 border border-indigo-200">
                      <div className="text-[10px] font-semibold text-indigo-800 uppercase">Backups Scanned</div>
                      <div className="text-lg font-extrabold text-indigo-950">
                        {reconciliationReport.storageDiagnostics?.backupsScanned ?? 0}
                      </div>
                      <div className="text-[10px] text-indigo-800">
                        Lifecycle events: {reconciliationReport.summary?.lifecycleEventsRecorded ?? 0}
                      </div>
                    </div>
                  </div>

                  {/* Observed Forensic Causes */}
                  {Array.isArray(reconciliationReport.possibleCauses) && reconciliationReport.possibleCauses.length > 0 && (
                    <div className="p-3 rounded-xl bg-blue-50/60 border border-blue-200 space-y-1 text-xs">
                      <div className="font-bold text-[#102A43] text-[11px] uppercase tracking-wide">
                        Observed Draft Count Reconciliation Findings
                      </div>
                      <ul className="list-disc pl-4 text-[11px] text-slate-700 space-y-0.5">
                        {reconciliationReport.possibleCauses.map((cause: string, idx: number) => (
                          <li key={idx}>{cause}</li>
                        ))}
                      </ul>
                      <div className="text-[10px] text-slate-500 font-mono pt-1">
                        DB Path: {reconciliationReport.storageDiagnostics?.displayDbPath} &bull; Generated:{' '}
                        {formatIst(reconciliationReport.generatedAt)}
                      </div>
                    </div>
                  )}

                  {/* Historical Backup Snapshot Timeline */}
                  {Array.isArray(reconciliationReport.backupTimeline) && reconciliationReport.backupTimeline.length > 0 && (
                    <div className="rounded-xl border border-slate-200 overflow-hidden">
                      <div className="px-3 py-2 bg-slate-50 border-b border-slate-200 text-[11px] font-bold text-[#102A43]">
                        Backup Snapshot Timeline ({reconciliationReport.backupTimeline.length} snapshots, oldest &rarr; newest)
                      </div>
                      <div className="overflow-x-auto max-h-48 overflow-y-auto">
                        <table className="w-full text-left text-[11px]">
                          <thead className="bg-slate-50/70 text-slate-600 border-b border-slate-200">
                            <tr>
                              <th className="px-3 py-1.5 font-semibold">Snapshot File</th>
                              <th className="px-3 py-1.5 font-semibold">Timestamp (IST)</th>
                              <th className="px-3 py-1.5 font-semibold text-right">Drafts</th>
                              <th className="px-3 py-1.5 font-semibold text-right">Published</th>
                              <th className="px-3 py-1.5 font-semibold text-right">Archived</th>
                              <th className="px-3 py-1.5 font-semibold text-right">Queue Pending</th>
                            </tr>
                          </thead>
                          <tbody className="divide-y divide-slate-100 bg-white">
                            {reconciliationReport.backupTimeline.map((pt: any) => (
                              <tr key={pt.fileName} className="hover:bg-slate-50/60">
                                <td className="px-3 py-1.5 font-mono text-[10.5px] text-slate-800">{pt.fileName}</td>
                                <td className="px-3 py-1.5 font-mono text-[10.5px] text-slate-600">{formatIst(pt.snapshotAt)}</td>
                                <td className="px-3 py-1.5 text-right font-bold text-amber-900">{pt.draftCount}</td>
                                <td className="px-3 py-1.5 text-right font-semibold text-emerald-800">{pt.publishedCount}</td>
                                <td className="px-3 py-1.5 text-right text-slate-700">{pt.archivedCount}</td>
                                <td className="px-3 py-1.5 text-right text-blue-800">{pt.reviewQueuePendingCount}</td>
                              </tr>
                            ))}
                          </tbody>
                        </table>
                      </div>
                    </div>
                  )}

                  {/* Reconciled Records Filter & List */}
                  <div className="space-y-2">
                    <div className="flex flex-wrap items-center gap-1.5">
                      {(['all', 'pending', 'published', 'deleted', 'archived', 'merged'] as const).map((statusKey) => {
                        const allRecs: any[] = reconciliationReport.records || [];
                        const count =
                          statusKey === 'all'
                            ? allRecs.length
                            : allRecs.filter((r) => r.reconciliationStatus === statusKey).length;
                        return (
                          <button
                            key={statusKey}
                            type="button"
                            onClick={() => setReconciliationFilter(statusKey)}
                            className={`px-2.5 py-1 rounded-lg text-[11px] font-semibold capitalize cursor-pointer ${
                              reconciliationFilter === statusKey
                                ? 'bg-[#102A43] text-white'
                                : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
                            }`}
                          >
                            {statusKey} ({count})
                          </button>
                        );
                      })}
                    </div>

                    <div className="space-y-2 max-h-96 overflow-y-auto">
                      {(() => {
                        const filtered = (reconciliationReport.records || []).filter(
                          (r: any) =>
                            reconciliationFilter === 'all' || r.reconciliationStatus === reconciliationFilter
                        );
                        if (filtered.length === 0) {
                          return (
                            <p className="text-xs text-slate-400 py-5 text-center">
                              No reconciled records match this status filter.
                            </p>
                          );
                        }
                        return filtered.map((r: any) => {
                          const statusBadgeCls =
                            r.reconciliationStatus === 'pending'
                              ? 'bg-amber-50 text-amber-900 border-amber-200'
                              : r.reconciliationStatus === 'published'
                              ? 'bg-emerald-50 text-emerald-800 border-emerald-200'
                              : r.reconciliationStatus === 'deleted'
                              ? 'bg-rose-50 text-rose-800 border-rose-200'
                              : r.reconciliationStatus === 'merged'
                              ? 'bg-blue-50 text-blue-800 border-blue-200'
                              : 'bg-slate-100 text-slate-700 border-slate-300';
                          return (
                            <div
                              key={r.recordId}
                              className={`p-3 rounded-xl border text-xs space-y-1 ${
                                r.isProcurementWarning
                                  ? 'border-rose-300 bg-rose-50/40'
                                  : 'border-slate-200 bg-white'
                              }`}
                            >
                              <div className="flex flex-wrap items-center justify-between gap-2">
                                <div className="flex flex-wrap items-center gap-1.5">
                                  <span
                                    className={`px-2 py-0.5 rounded border text-[10px] font-bold uppercase ${statusBadgeCls}`}
                                  >
                                    {r.reconciliationStatus}
                                  </span>
                                  <span className="px-1.5 py-0.5 rounded bg-slate-100 text-slate-700 font-mono text-[10px]">
                                    {r.recordSource}
                                  </span>
                                  {r.category && (
                                    <span className="px-1.5 py-0.5 rounded bg-slate-50 border border-slate-200 text-slate-700 font-mono text-[10px]">
                                      {r.category}
                                    </span>
                                  )}
                                  {r.isProcurementWarning && (
                                    <span className="px-2 py-0.5 rounded border border-rose-300 bg-rose-100 text-rose-900 text-[10px] font-bold flex items-center gap-1">
                                      <ShieldAlert className="w-3 h-3" />
                                      Procurement / Tender — Manual Dismissal Recommended
                                    </span>
                                  )}
                                </div>
                                <span className="text-[10px] font-mono text-slate-500">{r.postId}</span>
                              </div>
                              <div className="font-bold text-[#102A43]">{r.title}</div>
                              <div className="text-[11px] text-slate-700">{r.sourceNote}</div>
                              {r.recordSource === 'review_queue' && r.reconciliationStatus === 'pending' && r.postId && r.officialUrl &&
                                (reconciliationReport.records || []).some((other: any) =>
                                  other.recordId !== r.recordId && other.recordSource === 'review_queue' &&
                                  other.reconciliationStatus === 'pending' && other.postId === r.postId &&
                                  other.officialUrl === r.officialUrl) &&
                                <div className="text-xs font-bold text-amber-700">Multiple pending proposals for this post and URL. Compare PDF versions before approving.</div>}
                              <div className="flex flex-wrap items-center gap-x-3 gap-y-0.5 text-[10px] font-mono text-slate-500">
                                {r.createdAt && <span>Created: {formatIst(r.createdAt)}</span>}
                                {r.publishedAt && <span>Published: {formatIst(r.publishedAt)}</span>}
                                {r.mergedAt && <span>Merged: {formatIst(r.mergedAt)}</span>}
                                {r.archivedAt && <span>Archived: {formatIst(r.archivedAt)}</span>}
                                {r.deletedDetectedAt && <span>Removed: {formatIst(r.deletedDetectedAt)}</span>}
                                {r.disappearedBetween && <span>Window: {r.disappearedBetween}</span>}
                                {r.lastSeenBackup && <span>Last Backup: {r.lastSeenBackup}</span>}
                                {r.actor && <span>Actor: {r.actor}</span>}
                              </div>
                            </div>
                          );
                        });
                      })()}
                    </div>
                  </div>
                </>
              ) : (
                <p className="text-xs text-slate-500 py-6 text-center">
                  Click <strong>Load Report</strong> to inspect all pending, published, deleted, archived, and merged drafts non-destructively.
                </p>
              )}
            </div>
          )}

          {activeTab === 'duplicates' && (
            <ItemLogList
              items={latestRun?.duplicateItems || []}
              emptyText="No duplicate notices were encountered in the latest scan."
              badgeClass="bg-slate-100 text-slate-700 border-slate-200"
            />
          )}

          {activeTab === 'central_fallback' && (
            <div className="space-y-2 max-h-96 overflow-y-auto">
              {centralFallbackList.length === 0 ? (
                <p className="text-xs text-slate-400 py-4 text-center">
                  No portals relied on central official fallback in the latest scan.
                </p>
              ) : (
                centralFallbackList.map((f: any, idx: number) => (
                  <div
                    key={`${f.sourceId}-${idx}`}
                    className="p-3 rounded-xl border border-indigo-200 bg-indigo-50/40 flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-xs"
                  >
                    <div className="min-w-0 space-y-0.5">
                      <div className="flex flex-wrap items-center gap-1.5">
                        <span className="font-bold text-indigo-950">{f.sourceName}</span>
                        <span className="px-1.5 py-0.5 rounded text-[10px] font-bold uppercase bg-indigo-100 text-indigo-900">
                          Central Official Fallback
                        </span>
                        <span className="text-[10px] font-semibold text-indigo-800">
                          Direct regional timestamp preserved
                        </span>
                      </div>
                      <div className="text-[11px] font-mono text-slate-600 truncate">
                        Regional URL: {f.url}
                      </div>
                      {f.fallbackUrl && (
                        <div className="text-[11px] font-mono text-indigo-800 truncate">
                          Fallback mirror: {f.fallbackUrl} ({f.rawLinksDiscovered ?? 0} central links)
                        </div>
                      )}
                      {f.directError && (
                        <div className="text-[11px] text-rose-700 font-medium">
                          Direct regional failure: {f.directError}
                        </div>
                      )}
                    </div>
                    <button
                      type="button"
                      onClick={() => triggerScan(false, [f.sourceId])}
                      disabled={isBusy}
                      className="px-3 py-1.5 rounded-lg bg-white border border-indigo-300 text-indigo-900 hover:bg-indigo-50 font-bold text-xs shrink-0 cursor-pointer flex items-center gap-1.5 disabled:opacity-50"
                    >
                      {retryingSourceId === f.sourceId ? (
                        <Loader2 className="w-3.5 h-3.5 animate-spin" />
                      ) : (
                        <RefreshCw className="w-3.5 h-3.5" />
                      )}
                      <span>Retry Direct</span>
                    </button>
                  </div>
                ))
              )}
            </div>
          )}

          {activeTab === 'failed' && (
            <div className="space-y-2 max-h-96 overflow-y-auto">
              {failedAndRestrictedList.length === 0 ? (
                <p className="text-xs text-slate-400 py-4 text-center">
                  No failed or restricted sources recorded in the latest scan.
                </p>
              ) : (
                failedAndRestrictedList.map((f: any, idx: number) => (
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
                          {f.restricted ? 'RESTRICTED' : formatErrorCategoryLabel(f.errorCategory)}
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
                      disabled={isBusy}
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
                      disabled={isBusy}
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
              {sizeIssues.map((b, i) => (
                <div key={'size-' + i} className="rounded-xl border border-amber-200 p-3 text-xs">
                  <strong>PDF exceeds processing limit · {b.sourceName} · HTTP {b.statusCode}</strong>
                  <p>{b.title}</p><p>{b.error}</p><p>Check the original manually before publication.</p>
                  <p className="break-all">{b.url}</p>
                </div>
              ))}
              {ocrIssues.map((b: any, i: number) => (
                <div key={'ocr-' + i} className="rounded-xl border border-amber-200 p-3 text-xs">
                  <strong>OCR review required · {b.sourceName} · HTTP {b.statusCode}</strong>
                  <p>{b.title}</p><p>{b.error}</p><p className="break-all">{b.url}</p>
                </div>
              ))}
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
                  { id: 'extracted', label: `Direct Extracted (${directExtractedCount})` },
                  { id: 'central_fallback', label: `Central Fallback (${centralFallbackCount})` },
                  { id: 'login_only', label: `Login-Only (${loginOnlyCount})` },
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
                          {src.usedVerifiedCaChain && (
                            <span className="text-[10px] font-bold px-1.5 py-0.5 rounded bg-emerald-50 text-emerald-800 border border-emerald-200">
                              Verified CA Chain
                            </span>
                          )}
                          {(src.lastStatus === 'central_fallback' || src.usedCentralFallback) && (
                            <span className="text-[10px] font-bold px-1.5 py-0.5 rounded bg-indigo-50 text-indigo-800 border border-indigo-200">
                              Central Official Fallback
                            </span>
                          )}
                          {src.usedIpv4Fallback && (
                            <span className="text-[10px] font-bold px-1.5 py-0.5 rounded bg-sky-50 text-sky-700 border border-sky-200">
                              IPv4 Fallback
                            </span>
                          )}
                        </div>
                        <div className="text-[11px] font-mono text-slate-500 truncate">{src.url}</div>
                        {(src.successfulEndpointUrl || src.lastFailedEndpointUrl) && (
                          <div className="text-[10px] font-mono flex flex-wrap gap-x-3 gap-y-0.5">
                            {src.successfulEndpointUrl && (
                              <span className="text-emerald-700 truncate max-w-full">
                                OK Endpoint: {src.successfulEndpointUrl} (HTTP {src.successfulHttpStatus ?? src.lastHttpStatus ?? 200})
                              </span>
                            )}
                            {src.lastFailedEndpointUrl && src.lastFailedEndpointUrl !== src.successfulEndpointUrl && (
                              <span className="text-amber-700 truncate max-w-full">
                                Secondary URL: {src.lastFailedEndpointUrl} (HTTP {src.lastFailedHttpStatus ?? 'err'})
                              </span>
                            )}
                          </div>
                        )}
                        <div className="text-[10px] text-slate-500 flex flex-wrap gap-x-3 gap-y-0.5">
                          <span>
                            Last direct success:{' '}
                            <strong className="font-mono text-slate-700">
                              {formatIst(src.lastDirectSuccessAt || src.lastSuccessfulExtractionAt)}
                            </strong>
                          </span>
                          {src.lastCentralFallbackAt && (
                            <span>
                              Last central fallback:{' '}
                              <span className="font-mono text-indigo-700">{formatIst(src.lastCentralFallbackAt)}</span>
                            </span>
                          )}
                          {src.lastReachableAt && (
                            <span>
                              Last reachable: <span className="font-mono">{formatIst(src.lastReachableAt)}</span>
                            </span>
                          )}
                          <span>
                            Links found: <strong>{src.rawLinksDiscoveredLastRun ?? 0}</strong> ({src.itemsFoundLastRun ?? 0} in window)
                          </span>
                          {typeof src.lastDurationMs === 'number' && src.lastDurationMs > 0 && (
                            <span>
                              Scan time: <strong className="font-mono text-slate-700">{formatDurationMs(src.lastDurationMs)}</strong>
                            </span>
                          )}
                          {src.extractionMethodUsed && (
                            <span>
                              Adapter: <strong className="text-slate-700">{src.extractionMethodUsed}</strong>
                            </span>
                          )}
                          {src.lastRunId && (
                            <span className="font-mono text-slate-400">Run: {src.lastRunId}</span>
                          )}
                        </div>
                        {src.lastDirectError && src.lastStatus === 'central_fallback' && (
                          <div className="text-[10.5px] text-rose-700 break-words">
                            Direct regional error: {src.lastDirectError}
                          </div>
                        )}
                        {(src.lastError || src.lastDiagnosticDetail) && (
                          <div
                            className={`text-[10.5px] break-words ${
                              src.lastStatus === 'extracted'
                                ? 'text-emerald-700'
                                : src.lastStatus === 'central_fallback'
                                ? 'text-indigo-800'
                                : src.lastStatus === 'login_only'
                                ? 'text-slate-700'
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
                            Direct ({src.rawLinksDiscoveredLastRun || 0})
                          </span>
                        ) : src.lastStatus === 'central_fallback' ? (
                          <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-indigo-50 text-indigo-800 border border-indigo-200">
                            Central Fallback ({src.rawLinksDiscoveredLastRun || 0})
                          </span>
                        ) : src.lastStatus === 'login_only' ? (
                          <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-slate-100 text-slate-700 border border-slate-300 flex items-center gap-1">
                            <Lock className="w-3 h-3" /> Login-Only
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
                          disabled={isBusy}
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

          {activeTab === 'history' && (() => {
            const historyRows: any[] =
              Array.isArray(statusData?.schedulerExecutionHistory) && statusData.schedulerExecutionHistory.length > 0
                ? statusData.schedulerExecutionHistory
                : (statusData?.runs || []).map((run: any) => ({
                    runId: run.id,
                    trigger: run.trigger,
                    triggerLabel: run.triggerLabel || (run.dryRun ? 'Dry Run' : run.trigger),
                    isAutomatic: run.trigger === 'scheduled_ist' || run.trigger === 'external_cron',
                    slotKey: run.slotKey || null,
                    dryRun: Boolean(run.dryRun),
                    isPartialRetry: Boolean(run.isPartialRetry),
                    status: run.status,
                    startedAt: run.startedAt,
                    completedAt: run.completedAt,
                    durationMs: run.durationMs,
                    sourcesChecked: run.sourcesChecked,
                    directExtracted: run.sourcesDirectExtracted ?? run.sourcesExtracted ?? run.sourcesSucceeded ?? 0,
                    centralFallback: run.sourcesCentralFallback ?? 0,
                    failed: run.sourcesFailed ?? 0,
                    rawLinksDiscovered: run.rawLinksDiscovered ?? 0,
                    uniqueVerifiedNoticesCount: run.uniqueVerifiedNoticesCount ?? run.candidatesExtracted ?? 0,
                    publishedCount: run.publishedCount ?? 0,
                    savedDraftsCount: run.actualDraftsSavedCount ?? (run.dryRun ? 0 : run.draftsCount ?? 0),
                    simulatedDraftsCount: run.simulatedDraftCandidatesCount ?? (run.dryRun ? run.draftsCount ?? 0 : 0),
                    duplicatesSkippedCount: run.duplicatesSkippedCount ?? 0,
                  }));
            const visibleHistory =
              historyFilter === 'auto' ? historyRows.filter((r) => r.isAutomatic) : historyRows;

            return (
              <div className="space-y-2.5">
                <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                  <div className="flex items-center gap-1.5">
                    <button
                      type="button"
                      onClick={() => setHistoryFilter('all')}
                      className={`px-2.5 py-1 rounded-md text-[11px] font-semibold cursor-pointer ${
                        historyFilter === 'all'
                          ? 'bg-[#102A43] text-white'
                          : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
                      }`}
                    >
                      All Executions ({historyRows.length})
                    </button>
                    <button
                      type="button"
                      onClick={() => setHistoryFilter('auto')}
                      className={`px-2.5 py-1 rounded-md text-[11px] font-semibold cursor-pointer ${
                        historyFilter === 'auto'
                          ? 'bg-emerald-700 text-white'
                          : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
                      }`}
                    >
                      Automatic Scheduler Only ({historyRows.filter((r) => r.isAutomatic).length})
                    </button>
                  </div>
                  <button
                    type="button"
                    onClick={() => exportDiagnosticReport('csv', 'history')}
                    disabled={exportingFormat !== 'none'}
                    className="px-2.5 py-1 rounded-lg bg-white hover:bg-slate-50 border border-slate-200 text-[#102A43] text-[11px] font-semibold flex items-center gap-1 cursor-pointer disabled:opacity-50"
                  >
                    {exportingFormat === 'history_csv' ? (
                      <Loader2 className="w-3 h-3 animate-spin" />
                    ) : (
                      <Download className="w-3 h-3" />
                    )}
                    <span>Export Execution History CSV</span>
                  </button>
                </div>

                <div className="border border-slate-200 rounded-xl overflow-x-auto max-h-80 overflow-y-auto">
                  {visibleHistory.length === 0 ? (
                    <p className="text-xs text-slate-400 py-5 text-center">
                      {historyFilter === 'auto'
                        ? 'No automatic scheduler executions (Hostinger Cron / Internal IST) recorded yet.'
                        : 'No automated sync runs logged yet.'}
                    </p>
                  ) : (
                    <table className="w-full text-left border-collapse text-[11px]">
                      <thead className="bg-slate-50 border-b border-slate-200 text-[10px] uppercase tracking-wide text-slate-600 sticky top-0">
                        <tr>
                          <th className="py-2 px-3 font-bold">Trigger Type</th>
                          <th className="py-2 px-2.5 font-bold">Start Time (IST)</th>
                          <th className="py-2 px-2.5 font-bold">Completion Time (IST)</th>
                          <th className="py-2 px-2 font-bold">Duration</th>
                          <th className="py-2 px-2 font-bold">Portals</th>
                          <th className="py-2 px-2 font-bold">Unique / Raw</th>
                          <th className="py-2 px-2 font-bold">Saved Drafts</th>
                          <th className="py-2 px-2 font-bold">Skipped Dups</th>
                          <th className="py-2 px-2.5 font-bold">Status</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-100">
                        {visibleHistory.map((row: any) => (
                          <tr key={row.runId} className="hover:bg-slate-50/70">
                            <td className="py-2 px-3 whitespace-nowrap">
                              <div className="flex items-center gap-1.5">
                                <span
                                  className={`px-1.5 py-0.5 rounded border text-[10px] font-bold ${getTriggerBadgeStyle(
                                    row.triggerLabel
                                  )}`}
                                >
                                  {row.triggerLabel}
                                </span>
                                {row.isPartialRetry && (
                                  <span className="px-1 py-0.5 rounded bg-amber-50 border border-amber-200 text-amber-900 text-[9.5px] font-bold">
                                    Retry
                                  </span>
                                )}
                              </div>
                              <div className="text-[9.5px] font-mono text-slate-400 mt-0.5">
                                {row.runId}
                                {row.slotKey ? ` • ${row.slotKey}` : ''}
                              </div>
                            </td>
                            <td className="py-2 px-2.5 font-mono text-[10px] text-slate-700 whitespace-nowrap">
                              {formatIst(row.startedAt)}
                            </td>
                            <td className="py-2 px-2.5 font-mono text-[10px] text-slate-700 whitespace-nowrap">
                              {formatIst(row.completedAt)}
                            </td>
                            <td className="py-2 px-2 font-mono text-[10.5px] text-slate-700 whitespace-nowrap">
                              {formatDurationMs(row.durationMs)}
                            </td>
                            <td className="py-2 px-2 whitespace-nowrap text-[10.5px]">
                              <span className="font-bold text-emerald-800">{row.directExtracted}D</span>
                              <span className="text-slate-400"> / </span>
                              <span className="font-semibold text-indigo-800">{row.centralFallback}F</span>
                              <span className="text-slate-400"> / </span>
                              <span className="text-rose-700">{row.failed}E</span>
                              <span className="text-slate-400"> ({row.sourcesChecked})</span>
                            </td>
                            <td className="py-2 px-2 whitespace-nowrap font-mono text-[10.5px]">
                              <strong className="text-[#102A43]">{row.uniqueVerifiedNoticesCount}</strong>
                              <span className="text-slate-400"> / {row.rawLinksDiscovered}</span>
                            </td>
                            <td className="py-2 px-2 whitespace-nowrap">
                              {row.dryRun ? (
                                <span className="text-slate-500">
                                  0 <span className="text-[10px]">({row.simulatedDraftsCount} sim)</span>
                                </span>
                              ) : (
                                <strong className="text-amber-900">{row.savedDraftsCount}</strong>
                              )}
                            </td>
                            <td className="py-2 px-2 whitespace-nowrap font-semibold text-slate-700">
                              {row.duplicatesSkippedCount}
                            </td>
                            <td className="py-2 px-2.5">
                              <span
                                title={row.partialReason || ''}
                                className={`px-1.5 py-0.5 rounded text-[10px] uppercase font-bold ${
                                  row.status === 'ok'
                                    ? 'bg-emerald-50 text-emerald-700'
                                    : row.status === 'partial'
                                    ? 'bg-amber-50 text-amber-800'
                                    : 'bg-rose-50 text-rose-700'
                                }`}
                              >
                                {row.status}
                              </span>
                              {row.partialReason && (
                                <div className="text-[9.5px] text-amber-900 mt-0.5 max-w-[200px] leading-tight">
                                  {row.partialReason}
                                </div>
                              )}
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  )}
                </div>
              </div>
            );
          })()}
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
                {item.noticeCategoryLabel || item.stage}
              </span>
              <span className="text-[10.5px] font-mono text-slate-500">{item.category}</span>
              {(item.officialPublicationDate || item.postDate) && (
                <span className="text-[10px] font-mono px-1.5 py-0.5 rounded bg-white border border-slate-200 text-slate-700">
                  Published: {item.officialPublicationDate || item.postDate}
                </span>
              )}
              {item.documentDate && item.documentDate !== (item.officialPublicationDate || item.postDate) && (
                <span className="text-[10px] font-mono px-1.5 py-0.5 rounded bg-slate-100 border border-slate-200 text-slate-700">
                  Doc Date: {item.documentDate}
                </span>
              )}
              {item.examinationDate && (
                <span className="text-[10px] font-mono px-1.5 py-0.5 rounded bg-blue-50 border border-blue-200 text-blue-800">
                  Exam: {item.examinationDate}
                </span>
              )}
              {item.deadlineDate && (
                <span className="text-[10px] font-mono px-1.5 py-0.5 rounded bg-rose-50 border border-rose-200 text-rose-800">
                  Last Date: {item.deadlineDate}
                </span>
              )}
              {item.dryRunSimulated && (
                <span className="text-[10px] font-bold px-1.5 py-0.5 rounded bg-amber-100 text-amber-900 border border-amber-200">
                  Dry Run Preview (Not Saved)
                </span>
              )}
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
            {item.postId && item.action !== 'duplicate_skipped' && !item.dryRunSimulated && (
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
