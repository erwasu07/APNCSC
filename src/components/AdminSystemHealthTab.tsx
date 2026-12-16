import React, { useEffect, useState } from 'react';
import {
  Activity,
  AlertTriangle,
  CheckCircle2,
  Clock,
  Database,
  HardDrive,
  RefreshCw,
  Server,
  ShieldCheck,
  Trash2,
  XCircle,
} from 'lucide-react';

interface FolderUsage {
  key: string;
  label: string;
  displayPath: string;
  exists: boolean;
  files: number;
  bytes: number;
}

interface SystemHealthPayload {
  success: boolean;
  runtime: {
    nodeVersion: string;
    platform: string;
    uptimeSeconds: number;
    memoryRssBytes: number;
    storage: {
      storageHealth: string;
      isEphemeralPath: boolean;
      displayDataDir: string;
      displayDbPath: string;
      backupCount: number;
      warning?: string;
    };
  };
  cron: {
    scheduleIst: number[];
    publishMode: string;
    isRunning: boolean;
    activeJobId: string | null;
    lastRunAt: string | null;
    nextRunSlot?: { label?: string; iso?: string } | null;
  };
  envChecklist: {
    adminUserConfigured: boolean;
    adminPassConfigured: boolean;
    adminTokenValid: boolean;
    payuMerchantKeyConfigured: boolean;
    payuMerchantSaltConfigured: boolean;
    payuMode: 'live' | 'test';
    supabaseServerConfigured: boolean;
    cscDataDirConfigured: boolean;
  };
  dbJsonBytes: number;
  folders: FolderUsage[];
  cleanupPreview: {
    trimmableSyncRuns: number;
    trimmableNotifications: number;
    expiredHttpCacheEntries: number;
    tempFiles: number;
  };
}

interface AdminSystemHealthTabProps {
  adminToken?: string;
}

function formatBytes(bytes: number): string {
  if (!bytes || bytes <= 0) return '0 B';
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  if (bytes < 1024 * 1024 * 1024) return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
  return `${(bytes / (1024 * 1024 * 1024)).toFixed(2)} GB`;
}

function formatUptime(seconds: number): string {
  const s = Math.max(0, Math.floor(seconds));
  const d = Math.floor(s / 86400);
  const h = Math.floor((s % 86400) / 3600);
  const m = Math.floor((s % 3600) / 60);
  if (d > 0) return `${d}d ${h}h ${m}m`;
  if (h > 0) return `${h}h ${m}m`;
  return `${m}m ${s % 60}s`;
}

export default function AdminSystemHealthTab({ adminToken }: AdminSystemHealthTabProps) {
  const [data, setData] = useState<SystemHealthPayload | null>(null);
  const [loading, setLoading] = useState<boolean>(true);
  const [error, setError] = useState<string | null>(null);
  const [confirmInput, setConfirmInput] = useState<string>('');
  const [cleaning, setCleaning] = useState<boolean>(false);
  const [cleanupNotice, setCleanupNotice] = useState<string | null>(null);

  const getAuthHeaders = (extra: Record<string, string> = {}): Record<string, string> => {
    const token =
      adminToken ||
      (typeof window !== 'undefined' ? window.sessionStorage.getItem('csc_admin_token') || '' : '');
    if (!token) return extra;
    return {
      ...extra,
      Authorization: `Bearer ${token}`,
      'x-admin-token': token,
    };
  };

  const fetchHealth = async () => {
    setLoading(true);
    try {
      const res = await fetch('/api/staff/system-health', {
        cache: 'no-store',
        headers: getAuthHeaders(),
      });
      const json = await res.json();
      if (!res.ok || !json?.success) {
        throw new Error(json?.error || `HTTP ${res.status}`);
      }
      setData(json);
      setError(null);
    } catch (err: any) {
      setError(err?.message || 'Could not load system health metrics.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchHealth();
  }, [adminToken]);

  const handleSafeCleanup = async (e: React.FormEvent) => {
    e.preventDefault();
    if (confirmInput.trim() !== 'CONFIRM CLEANUP') return;
    setCleaning(true);
    setCleanupNotice(null);
    try {
      const res = await fetch('/api/staff/system-health/cleanup', {
        method: 'POST',
        headers: getAuthHeaders({ 'Content-Type': 'application/json' }),
        body: JSON.stringify({ confirmText: confirmInput.trim() }),
      });
      const json = await res.json();
      if (!res.ok || !json?.success) {
        throw new Error(json?.error || `HTTP ${res.status}`);
      }
      const c = json.removedCounts || {};
      setCleanupNotice(
        `Maintenance complete: trimmed ${c.trimmedRuns || 0} old sync logs, ${c.trimmedNotifications || 0} notifications, ${c.expiredHttpCacheEntries || 0} stale HTTP cache entries, and ${c.removedTmpFiles || 0} temp files.`
      );
      setConfirmInput('');
      await fetchHealth();
    } catch (err: any) {
      setError(err?.message || 'Safe maintenance cleanup failed.');
    } finally {
      setCleaning(false);
    }
  };

  const totalDiskBytes = (data?.folders || []).reduce((sum, f) => sum + (Number(f.bytes) || 0), 0);

  return (
    <div className="space-y-5">
      {/* Header & Runtime Overview */}
      <div className="bg-white border border-[#E2E8F0] rounded-2xl p-4 sm:p-5 space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <h2 className="text-base font-bold text-[#111827] flex items-center gap-2">
              <Server className="w-4 h-4 text-[#2563EB]" />
              <span>System Health, Disk Footprint &amp; Runtime Audit</span>
            </h2>
            <p className="text-xs text-[#64748B] mt-0.5">
              Live server directory sizes, Hostinger persistent storage verification, cron schedule state, and environment configuration status (boolean checks only — no secrets exposed).
            </p>
          </div>
          <button
            type="button"
            onClick={fetchHealth}
            disabled={loading}
            className="inline-flex items-center gap-1.5 px-3 py-2 bg-[#F8FAFC] hover:bg-[#EFF6FF] text-[#111827] border border-[#CBD5E1] text-xs font-semibold rounded-xl transition-colors cursor-pointer shrink-0 whitespace-nowrap"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} />
            <span>Refresh Telemetry</span>
          </button>
        </div>

        {error && (
          <div className="p-3 rounded-xl border border-red-200 bg-red-50 text-xs text-[#DC2626] font-medium">
            {error}
          </div>
        )}

        {cleanupNotice && (
          <div className="p-3 rounded-xl border border-emerald-200 bg-emerald-50 text-xs text-[#15803D] font-medium flex items-center gap-2">
            <CheckCircle2 className="w-4 h-4 shrink-0" />
            <span>{cleanupNotice}</span>
          </div>
        )}

        {data?.runtime?.storage?.isEphemeralPath && (
          <div className="p-3.5 rounded-xl border border-amber-300 bg-amber-50 text-xs text-[#92400E] flex items-start gap-2.5">
            <AlertTriangle className="w-4 h-4 text-[#D97706] shrink-0 mt-0.5" />
            <div>
              <p className="font-bold">Ephemeral Deployment Directory Detected</p>
              <p className="mt-0.5">{data.runtime.storage.warning}</p>
            </div>
          </div>
        )}

        {/* Top Metric Cards */}
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
          <div className="p-3.5 rounded-xl border border-[#E2E8F0] bg-[#F8FAFC]">
            <span className="text-[11px] font-medium text-[#64748B] flex items-center gap-1">
              <Activity className="w-3.5 h-3.5 text-[#2563EB]" />
              Runtime &amp; Uptime
            </span>
            <span className="text-base font-bold font-mono tabular-nums text-[#111827] mt-1 block">
              {data ? `${data.runtime.nodeVersion} · ${formatUptime(data.runtime.uptimeSeconds)}` : '—'}
            </span>
            <span className="text-[11px] text-[#64748B] mt-0.5 block">
              RSS RAM: {data ? formatBytes(data.runtime.memoryRssBytes) : '—'}
            </span>
          </div>

          <div className="p-3.5 rounded-xl border border-[#E2E8F0] bg-[#F8FAFC]">
            <span className="text-[11px] font-medium text-[#64748B] flex items-center gap-1">
              <Database className="w-3.5 h-3.5 text-[#16A34A]" />
              Local DB (`db.json`)
            </span>
            <span className="text-base font-bold font-mono tabular-nums text-[#111827] mt-1 block">
              {data ? formatBytes(data.dbJsonBytes) : '—'}
            </span>
            <span className="text-[11px] text-[#64748B] mt-0.5 block truncate">
              Backups: {data ? data.runtime.storage.backupCount : '—'} snapshots
            </span>
          </div>

          <div className="p-3.5 rounded-xl border border-[#E2E8F0] bg-[#F8FAFC]">
            <span className="text-[11px] font-medium text-[#64748B] flex items-center gap-1">
              <HardDrive className="w-3.5 h-3.5 text-[#0F172A]" />
              Total Audited Storage
            </span>
            <span className="text-base font-bold font-mono tabular-nums text-[#111827] mt-1 block">
              {data ? formatBytes(totalDiskBytes) : '—'}
            </span>
            <span className="text-[11px] text-[#64748B] mt-0.5 block truncate">
              {data?.runtime?.storage?.storageHealth === 'persistent' ? 'Persistent storage verified' : 'Check storage path'}
            </span>
          </div>

          <div className="p-3.5 rounded-xl border border-[#E2E8F0] bg-[#F8FAFC]">
            <span className="text-[11px] font-medium text-[#64748B] flex items-center gap-1">
              <Clock className="w-3.5 h-3.5 text-[#D97706]" />
              Hostinger IST Cron
            </span>
            <span className="text-base font-bold font-mono tabular-nums text-[#111827] mt-1 block">
              {data ? (data.cron.scheduleIst || [8, 14, 20]).map((h) => `${String(h).padStart(2, '0')}:00`).join(', ') : '—'}
            </span>
            <span className="text-[11px] text-[#64748B] mt-0.5 block truncate">
              Mode: {data?.cron?.publishMode || 'draft_only'} {data?.cron?.isRunning ? '· Running' : ''}
            </span>
          </div>
        </div>
      </div>

      {/* Directory Disk Breakdown + Environment Checklist */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
        <div className="lg:col-span-2 bg-white border border-[#E2E8F0] rounded-2xl overflow-hidden">
          <div className="px-4 py-3.5 border-b border-[#E2E8F0] bg-[#F8FAFC] flex items-center justify-between">
            <h3 className="text-xs font-bold uppercase tracking-wider text-[#475569]">
              Directory Storage Footprint
            </h3>
            <span className="text-[11px] font-mono text-[#64748B]">
              {data?.runtime?.storage?.displayDataDir || 'data/'}
            </span>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse text-xs">
              <thead>
                <tr className="border-b border-[#E2E8F0] text-[11px] uppercase text-[#64748B] bg-white">
                  <th className="py-2.5 px-4 font-semibold">Directory</th>
                  <th className="py-2.5 px-4 font-semibold">Path (Masked)</th>
                  <th className="py-2.5 px-4 font-semibold text-right">Files</th>
                  <th className="py-2.5 px-4 font-semibold text-right">Size</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#E2E8F0]">
                {(data?.folders || []).map((folder) => (
                  <tr key={folder.key} className="hover:bg-[#F8FAFC]">
                    <td className="py-2.5 px-4 font-semibold text-[#111827]">{folder.label}</td>
                    <td className="py-2.5 px-4 font-mono text-[11px] text-[#64748B] truncate max-w-[220px]">
                      {folder.displayPath}
                    </td>
                    <td className="py-2.5 px-4 font-mono tabular-nums text-right text-[#475569]">
                      {folder.exists ? folder.files.toLocaleString('en-IN') : '—'}
                    </td>
                    <td className="py-2.5 px-4 font-mono tabular-nums text-right font-semibold text-[#111827]">
                      {folder.exists ? formatBytes(folder.bytes) : 'Not created'}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>

        {/* Security & Env Config Checklist (Booleans Only) */}
        <div className="bg-white border border-[#E2E8F0] rounded-2xl p-4 space-y-3">
          <div className="flex items-center gap-2 border-b border-[#E2E8F0] pb-2.5">
            <ShieldCheck className="w-4 h-4 text-[#2563EB]" />
            <h3 className="text-xs font-bold uppercase tracking-wider text-[#475569]">
              Environment Security Checklist
            </h3>
          </div>
          {data && (
            <ul className="space-y-2 text-xs">
              {[
                { label: 'ADMIN_USER configured', ok: data.envChecklist.adminUserConfigured },
                { label: 'ADMIN_PASS configured', ok: data.envChecklist.adminPassConfigured },
                { label: 'ADMIN_TOKEN (>= 32 chars)', ok: data.envChecklist.adminTokenValid },
                { label: 'PAYU_MERCHANT_KEY set', ok: data.envChecklist.payuMerchantKeyConfigured },
                { label: 'PAYU_MERCHANT_SALT set', ok: data.envChecklist.payuMerchantSaltConfigured },
                { label: `PayU Gateway Mode (${data.envChecklist.payuMode.toUpperCase()})`, ok: data.envChecklist.payuMode === 'live' },
                { label: 'Supabase Service Role configured', ok: data.envChecklist.supabaseServerConfigured },
                { label: 'CSC_DATA_DIR explicit override', ok: data.envChecklist.cscDataDirConfigured },
              ].map((row) => (
                <li key={row.label} className="flex items-center justify-between gap-2 py-1 border-b border-slate-100 last:border-0">
                  <span className="text-[#334155] font-medium">{row.label}</span>
                  {row.ok ? (
                    <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-[#15803D] whitespace-nowrap">
                      <CheckCircle2 className="w-3.5 h-3.5" />
                      <span>Configured</span>
                    </span>
                  ) : (
                    <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-[#B45309] whitespace-nowrap">
                      <XCircle className="w-3.5 h-3.5" />
                      <span>Unset / Test</span>
                    </span>
                  )}
                </li>
              ))}
            </ul>
          )}
        </div>
      </div>

      {/* Safe Non-Destructive Maintenance Cleanup */}
      <div className="bg-white border border-[#E2E8F0] rounded-2xl p-4 sm:p-5 space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-3">
          <div>
            <h3 className="text-sm font-bold text-[#111827] flex items-center gap-2">
              <Trash2 className="w-4 h-4 text-[#DC2626]" />
              <span>Safe Maintenance Cleanup (Non-Destructive)</span>
            </h3>
            <p className="text-xs text-[#64748B] mt-1">
              Trims rotated sync history beyond 60 runs, old notifications beyond 100 items, expired 7-day HTTP cache entries, in-memory response caches, and orphaned <code>.tmp</code> probe files. Articles, all 76 services, <code>db.json</code>, citizen uploads, and backups are strictly preserved.
            </p>
          </div>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 text-xs">
          <div className="p-3 rounded-xl bg-[#F8FAFC] border border-[#E2E8F0]">
            <span className="text-[#64748B] block text-[11px]">Old Sync Runs (&gt;60)</span>
            <span className="font-mono font-bold text-[#111827] text-sm mt-0.5 block">
              {data ? data.cleanupPreview.trimmableSyncRuns : '—'}
            </span>
          </div>
          <div className="p-3 rounded-xl bg-[#F8FAFC] border border-[#E2E8F0]">
            <span className="text-[#64748B] block text-[11px]">Old Notifications (&gt;100)</span>
            <span className="font-mono font-bold text-[#111827] text-sm mt-0.5 block">
              {data ? data.cleanupPreview.trimmableNotifications : '—'}
            </span>
          </div>
          <div className="p-3 rounded-xl bg-[#F8FAFC] border border-[#E2E8F0]">
            <span className="text-[#64748B] block text-[11px]">Expired HTTP Cache</span>
            <span className="font-mono font-bold text-[#111827] text-sm mt-0.5 block">
              {data ? data.cleanupPreview.expiredHttpCacheEntries : '—'}
            </span>
          </div>
          <div className="p-3 rounded-xl bg-[#F8FAFC] border border-[#E2E8F0]">
            <span className="text-[#64748B] block text-[11px]">Orphan Temp Files</span>
            <span className="font-mono font-bold text-[#111827] text-sm mt-0.5 block">
              {data ? data.cleanupPreview.tempFiles : '—'}
            </span>
          </div>
        </div>

        <form onSubmit={handleSafeCleanup} className="flex flex-col sm:flex-row sm:items-center gap-3 pt-1">
          <input
            type="text"
            value={confirmInput}
            onChange={(e) => setConfirmInput(e.target.value)}
            placeholder="Type CONFIRM CLEANUP to unlock"
            aria-label="Confirmation phrase for safe cleanup"
            className="flex-1 max-w-sm px-3.5 py-2 bg-[#F8FAFC] border border-[#CBD5E1] rounded-xl text-xs font-mono text-[#111827] focus:outline-none focus:border-[#2563EB]"
          />
          <button
            type="submit"
            disabled={cleaning || confirmInput.trim() !== 'CONFIRM CLEANUP'}
            className="inline-flex items-center justify-center gap-1.5 px-4 py-2 bg-[#DC2626] hover:bg-red-700 disabled:opacity-45 text-white rounded-xl text-xs font-semibold transition-colors cursor-pointer disabled:cursor-not-allowed whitespace-nowrap"
          >
            <Trash2 className="w-3.5 h-3.5" />
            <span>{cleaning ? 'Running Cleanup...' : 'Run Safe Cleanup'}</span>
          </button>
        </form>
      </div>
    </div>
  );
}
