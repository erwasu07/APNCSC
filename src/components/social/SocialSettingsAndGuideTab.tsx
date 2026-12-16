import React, { useEffect, useState } from 'react';
import {
  CheckCircle2,
  Copy,
  FileCode2,
  Loader2,
  Play,
  Save,
  ShieldCheck,
} from 'lucide-react';
import {
  formatIstDateTime,
  LANGUAGE_LABELS,
  STYLE_LABELS,
  SocialCaptionLanguage,
  SocialCaptionStyle,
  SocialPublishFormat,
  SocialSettingsDto,
  SocialTemplateDto,
  socialApiRequest,
} from './socialTypes';

interface Props {
  adminToken: string;
  settings: SocialSettingsDto;
  templates: SocialTemplateDto[];
  onRefresh: () => Promise<void>;
}

interface DiagnosticsDto {
  graphVersion: string;
  metaAppConfigured: boolean;
  metaMissing: string[];
  oauthCallbackUrl: string;
  encryptionKeyConfigured: boolean;
  encryptionKeySource: string;
  cronSecretConfigured: boolean;
  cronEndpointUrl: string;
  recommendedCronFrequency: string;
  persistence: {
    mode: string;
    supabaseConfigured: boolean;
    supabaseAvailable: boolean;
    lastSyncError?: string;
  };
  activeAccountsCount: number;
}

export default function SocialSettingsAndGuideTab({
  adminToken,
  settings,
  templates,
  onRefresh,
}: Props) {
  const [form, setForm] = useState({
    defaultPublishFormat: settings.defaultPublishFormat,
    defaultLanguage: settings.defaultLanguage,
    defaultStyle: settings.defaultStyle,
    utmTrackingEnabled: settings.utmTrackingEnabled,
    utmCampaign: settings.utmCampaign,
    publishingWindowStartIst: settings.publishingWindowStartIst,
    publishingWindowEndIst: settings.publishingWindowEndIst,
    minIntervalMinutes: settings.minIntervalMinutes,
    maxAutomatedPostsPerDay: settings.maxAutomatedPostsPerDay,
    logRetentionDays: settings.logRetentionDays,
    dryRunMode: settings.dryRunMode,
  });

  const [saving, setSaving] = useState(false);
  const [feedback, setFeedback] = useState<{ type: 'success' | 'error'; text: string } | null>(null);

  const [diagnostics, setDiagnostics] = useState<DiagnosticsDto | null>(null);
  const [auditLogs, setAuditLogs] = useState<Array<{ id: string; action: string; actor: string; createdAt: string }>>([]);
  const [runningWorker, setRunningWorker] = useState(false);
  const [copiedText, setCopiedText] = useState<string | null>(null);

  const [tplCat, setTplCat] = useState('jobs');
  const [tplLang, setTplLang] = useState<SocialCaptionLanguage>('en');
  const [tplPrefix, setTplPrefix] = useState('📢');
  const [tplBody, setTplBody] = useState(
    '{title}\n\nCategory: {category}\nLast Date: {last_date}\nEligibility: {eligibility}'
  );
  const [tplCta, setTplCta] = useState('👇 Check complete details and official notification');
  const [tplHashtags, setTplHashtags] = useState('#CSCDost, #JammuKashmir, #SarkariAlert');

  useEffect(() => {
    setForm({
      defaultPublishFormat: settings.defaultPublishFormat,
      defaultLanguage: settings.defaultLanguage,
      defaultStyle: settings.defaultStyle,
      utmTrackingEnabled: settings.utmTrackingEnabled,
      utmCampaign: settings.utmCampaign,
      publishingWindowStartIst: settings.publishingWindowStartIst,
      publishingWindowEndIst: settings.publishingWindowEndIst,
      minIntervalMinutes: settings.minIntervalMinutes,
      maxAutomatedPostsPerDay: settings.maxAutomatedPostsPerDay,
      logRetentionDays: settings.logRetentionDays,
      dryRunMode: settings.dryRunMode,
    });
  }, [settings]);

  useEffect(() => {
    (async () => {
      try {
        const [diagRes, auditRes] = await Promise.all([
          socialApiRequest<{ diagnostics: DiagnosticsDto }>(adminToken, '/diagnostics'),
          socialApiRequest<{ logs: any[] }>(adminToken, '/audit-logs?limit=20'),
        ]);
        setDiagnostics(diagRes.diagnostics);
        setAuditLogs(auditRes.logs || []);
      } catch {}
    })();
  }, [adminToken]);

  useEffect(() => {
    const existing = templates.find((t) => t.categoryId === tplCat && t.language === tplLang);
    if (existing) {
      setTplPrefix(existing.headlinePrefix);
      setTplBody(existing.templateBody);
      setTplCta(existing.ctaText);
      setTplHashtags((existing.defaultHashtags || []).join(', '));
    }
  }, [tplCat, tplLang, templates]);

  const handleSaveSettings = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    setFeedback(null);
    try {
      await socialApiRequest(adminToken, '/settings', { method: 'PUT', body: form });
      await onRefresh();
      setFeedback({ type: 'success', text: 'Scheduling, format, UTM, and safety settings saved.' });
    } catch (err: any) {
      setFeedback({ type: 'error', text: err?.message || 'Could not save settings.' });
    } finally {
      setSaving(false);
    }
  };

  const handleSaveTemplate = async () => {
    setSaving(true);
    setFeedback(null);
    try {
      await socialApiRequest(adminToken, `/templates/tpl_${tplCat}_${tplLang}`, {
        method: 'PUT',
        body: {
          categoryId: tplCat,
          language: tplLang,
          style: form.defaultStyle,
          headlinePrefix: tplPrefix,
          templateBody: tplBody,
          ctaText: tplCta,
          defaultHashtags: tplHashtags
            .split(',')
            .map((s) => s.trim())
            .filter(Boolean),
          isActive: true,
        },
      });
      await onRefresh();
      setFeedback({ type: 'success', text: `Template saved for "${tplCat}" (${tplLang}).` });
    } catch (err: any) {
      setFeedback({ type: 'error', text: err?.message || 'Template save failed.' });
    } finally {
      setSaving(false);
    }
  };

  const handleRunWorker = async () => {
    setRunningWorker(true);
    setFeedback(null);
    try {
      const res = await socialApiRequest<{ claimedCount: number; publishedCount: number; failedCount: number }>(
        adminToken,
        '/worker/run-now',
        { method: 'POST', body: {} }
      );
      await onRefresh();
      setFeedback({
        type: 'success',
        text: `Queue worker executed: ${res.claimedCount} claimed, ${res.publishedCount} published, ${res.failedCount} failed.`,
      });
    } catch (err: any) {
      setFeedback({ type: 'error', text: err?.message || 'Queue worker failed.' });
    } finally {
      setRunningWorker(false);
    }
  };

  const copyValue = async (val: string, label: string) => {
    try {
      await navigator.clipboard.writeText(val);
      setCopiedText(label);
      setTimeout(() => setCopiedText(null), 1800);
    } catch {}
  };

  const cronCurlCommand = diagnostics
    ? `curl -s -X POST "${diagnostics.cronEndpointUrl}" -H "Authorization: Bearer <YOUR_CRON_BEARER_TOKEN>" -H "Content-Type: application/json" -d "{}"`
    : '';

  return (
    <div className="space-y-6">
      {feedback && (
        <div
          className={`p-3.5 rounded-2xl border text-xs font-medium flex items-center justify-between ${
            feedback.type === 'success'
              ? 'bg-emerald-50 border-emerald-200 text-emerald-900'
              : 'bg-red-50 border-red-200 text-red-800'
          }`}
        >
          <span className="flex items-center gap-2">
            <CheckCircle2 className="w-4 h-4 shrink-0" />
            {feedback.text}
          </span>
          <button type="button" onClick={() => setFeedback(null)} className="text-[11px] underline cursor-pointer">
            Dismiss
          </button>
        </div>
      )}

      {/* Main Formatting, Quota, & Dry-Run Settings */}
      <form onSubmit={handleSaveSettings} className="bg-white border border-[#E2E8F0] rounded-2xl p-5 space-y-5">
        <div className="flex items-center justify-between">
          <div>
            <h3 className="text-sm font-bold text-[#111827]">Publishing Defaults, Quotas & Dry-Run Controls</h3>
            <p className="text-xs text-[#64748B]">
              Controls default Facebook link format, IST posting window, rate limits, UTM parameters, and safe simulation mode.
            </p>
          </div>
          <button
            type="submit"
            disabled={saving}
            className="px-4 py-2 bg-[#2563EB] hover:bg-blue-700 text-white text-xs font-semibold rounded-xl flex items-center gap-1.5 cursor-pointer disabled:opacity-50"
          >
            {saving ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Save className="w-3.5 h-3.5" />}
            <span>Save Settings</span>
          </button>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          <div>
            <label className="block text-xs font-semibold text-[#111827] mb-1">Default Post Format</label>
            <select
              value={form.defaultPublishFormat}
              onChange={(e) => setForm({ ...form, defaultPublishFormat: e.target.value as SocialPublishFormat })}
              className="w-full px-3 py-2 bg-[#F6F8FC] border border-[#E2E8F0] rounded-xl text-xs"
            >
              <option value="link">Website Link Post (1200×630 OG Preview)</option>
              <option value="image">Image Post with Caption</option>
            </select>
          </div>

          <div>
            <label className="block text-xs font-semibold text-[#111827] mb-1">Default AI Language</label>
            <select
              value={form.defaultLanguage}
              onChange={(e) => setForm({ ...form, defaultLanguage: e.target.value as SocialCaptionLanguage })}
              className="w-full px-3 py-2 bg-[#F6F8FC] border border-[#E2E8F0] rounded-xl text-xs"
            >
              {Object.entries(LANGUAGE_LABELS).map(([k, v]) => (
                <option key={k} value={k}>
                  {v}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="block text-xs font-semibold text-[#111827] mb-1">Default Caption Style</label>
            <select
              value={form.defaultStyle}
              onChange={(e) => setForm({ ...form, defaultStyle: e.target.value as SocialCaptionStyle })}
              className="w-full px-3 py-2 bg-[#F6F8FC] border border-[#E2E8F0] rounded-xl text-xs"
            >
              {Object.entries(STYLE_LABELS).map(([k, v]) => (
                <option key={k} value={k}>
                  {v}
                </option>
              ))}
            </select>
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-4">
          <div>
            <label className="block text-xs font-semibold text-[#111827] mb-1">Window Start (IST)</label>
            <input
              type="time"
              value={form.publishingWindowStartIst}
              onChange={(e) => setForm({ ...form, publishingWindowStartIst: e.target.value })}
              className="w-full px-3 py-2 bg-[#F6F8FC] border border-[#E2E8F0] rounded-xl text-xs"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-[#111827] mb-1">Window End (IST)</label>
            <input
              type="time"
              value={form.publishingWindowEndIst}
              onChange={(e) => setForm({ ...form, publishingWindowEndIst: e.target.value })}
              className="w-full px-3 py-2 bg-[#F6F8FC] border border-[#E2E8F0] rounded-xl text-xs"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-[#111827] mb-1">Min Spacing (mins)</label>
            <input
              type="number"
              min={5}
              max={240}
              value={form.minIntervalMinutes}
              onChange={(e) => setForm({ ...form, minIntervalMinutes: Number(e.target.value) || 15 })}
              className="w-full px-3 py-2 bg-[#F6F8FC] border border-[#E2E8F0] rounded-xl text-xs tabular-nums"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-[#111827] mb-1">Daily Auto Cap</label>
            <input
              type="number"
              min={1}
              max={50}
              value={form.maxAutomatedPostsPerDay}
              onChange={(e) => setForm({ ...form, maxAutomatedPostsPerDay: Number(e.target.value) || 10 })}
              className="w-full px-3 py-2 bg-[#F6F8FC] border border-[#E2E8F0] rounded-xl text-xs tabular-nums"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-[#111827] mb-1">Log Retention (days)</label>
            <input
              type="number"
              min={14}
              max={365}
              value={form.logRetentionDays}
              onChange={(e) => setForm({ ...form, logRetentionDays: Number(e.target.value) || 90 })}
              className="w-full px-3 py-2 bg-[#F6F8FC] border border-[#E2E8F0] rounded-xl text-xs tabular-nums"
            />
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4 pt-2 border-t border-[#E2E8F0]">
          <div className="flex items-center justify-between gap-3 bg-[#F6F8FC] p-3.5 rounded-xl border border-[#E2E8F0]">
            <div>
              <p className="text-xs font-bold text-[#111827]">UTM Source Tracking</p>
              <p className="text-[11px] text-[#64748B]">Append utm_source=facebook&utm_medium=social</p>
            </div>
            <div className="flex items-center gap-2">
              <input
                type="text"
                value={form.utmCampaign}
                onChange={(e) => setForm({ ...form, utmCampaign: e.target.value })}
                className="w-28 px-2 py-1 bg-white border border-[#E2E8F0] rounded-lg text-xs"
                aria-label="UTM Campaign"
              />
              <input
                type="checkbox"
                checked={form.utmTrackingEnabled}
                onChange={(e) => setForm({ ...form, utmTrackingEnabled: e.target.checked })}
                className="rounded border-[#CBD5E1] text-[#2563EB]"
              />
            </div>
          </div>

          <div className="flex items-center justify-between gap-3 bg-amber-50/70 p-3.5 rounded-xl border border-amber-200">
            <div>
              <p className="text-xs font-bold text-amber-950">Dry-Run Simulation Mode</p>
              <p className="text-[11px] text-amber-800">
                Simulates Graph API publishing & saves audit logs without posting live to Facebook.
              </p>
            </div>
            <input
              type="checkbox"
              checked={form.dryRunMode}
              onChange={(e) => setForm({ ...form, dryRunMode: e.target.checked })}
              className="rounded border-amber-300 text-amber-600"
            />
          </div>
        </div>
      </form>

      {/* Category Caption Templates Editor */}
      <div className="bg-white border border-[#E2E8F0] rounded-2xl p-5 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h3 className="text-sm font-bold text-[#111827] flex items-center gap-2">
              <FileCode2 className="w-4 h-4 text-[#2563EB]" /> Category Caption Templates
            </h3>
            <p className="text-xs text-[#64748B]">
              Placeholders: <code className="text-[11px]">{'{title}'}</code>, <code className="text-[11px]">{'{category}'}</code>,{' '}
              <code className="text-[11px]">{'{last_date}'}</code>, <code className="text-[11px]">{'{eligibility}'}</code>,{' '}
              <code className="text-[11px]">{'{link}'}</code>
            </p>
          </div>
          <button
            type="button"
            disabled={saving}
            onClick={handleSaveTemplate}
            className="px-3.5 py-2 bg-[#0B1F3A] text-white text-xs font-semibold rounded-xl cursor-pointer"
          >
            Save Template
          </button>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
          <select
            value={tplCat}
            onChange={(e) => setTplCat(e.target.value)}
            className="px-3 py-2 bg-[#F6F8FC] border border-[#E2E8F0] rounded-xl text-xs"
          >
            <option value="jobs">Jobs</option>
            <option value="jkssb">JKSSB</option>
            <option value="admit_cards">Admit Cards</option>
            <option value="results">Results</option>
            <option value="admissions">Admissions</option>
            <option value="exam_forms">Exam Forms</option>
            <option value="schemes">Schemes</option>
          </select>
          <select
            value={tplLang}
            onChange={(e) => setTplLang(e.target.value as SocialCaptionLanguage)}
            className="px-3 py-2 bg-[#F6F8FC] border border-[#E2E8F0] rounded-xl text-xs"
          >
            {Object.entries(LANGUAGE_LABELS).map(([k, v]) => (
              <option key={k} value={k}>
                {v}
              </option>
            ))}
          </select>
          <input
            type="text"
            value={tplPrefix}
            onChange={(e) => setTplPrefix(e.target.value)}
            placeholder="Headline prefix emoji"
            className="px-3 py-2 bg-[#F6F8FC] border border-[#E2E8F0] rounded-xl text-xs"
          />
        </div>

        <textarea
          rows={4}
          value={tplBody}
          onChange={(e) => setTplBody(e.target.value)}
          className="w-full p-3 bg-[#F6F8FC] border border-[#E2E8F0] rounded-xl text-xs font-mono"
        />

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <input
            type="text"
            value={tplCta}
            onChange={(e) => setTplCta(e.target.value)}
            placeholder="Call to action text"
            className="px-3 py-2 bg-[#F6F8FC] border border-[#E2E8F0] rounded-xl text-xs"
          />
          <input
            type="text"
            value={tplHashtags}
            onChange={(e) => setTplHashtags(e.target.value)}
            placeholder="Comma-separated hashtags"
            className="px-3 py-2 bg-[#F6F8FC] border border-[#E2E8F0] rounded-xl text-xs"
          />
        </div>
      </div>

      {/* Infrastructure Diagnostics, OAuth Callback & Hostinger Cron */}
      {diagnostics && (
        <div className="bg-white border border-[#E2E8F0] rounded-2xl p-5 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <h3 className="text-sm font-bold text-[#111827] flex items-center gap-2">
              <ShieldCheck className="w-4 h-4 text-[#2563EB]" /> Infrastructure, Meta OAuth Callback & Hostinger Cron
            </h3>
            <button
              type="button"
              disabled={runningWorker}
              onClick={handleRunWorker}
              className="px-3.5 py-2 bg-slate-100 hover:bg-slate-200 text-[#111827] text-xs font-semibold rounded-xl flex items-center gap-1.5 cursor-pointer"
            >
              {runningWorker ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Play className="w-3.5 h-3.5" />}
              <span>Run Queue Worker Now</span>
            </button>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-3 text-xs">
            <div className="p-3 bg-[#F6F8FC] border border-[#E2E8F0] rounded-xl space-y-1">
              <p className="font-bold text-[#111827]">Persistence & Encryption</p>
              <p className="text-[#475569]">
                Mode: <code className="font-mono">{diagnostics.persistence.mode}</code>
              </p>
              <p className="text-[#475569]">
                Supabase Service Role:{' '}
                {diagnostics.persistence.supabaseAvailable ? 'Connected' : 'Not Configured / Using Encrypted Local Backup'}
              </p>
              <p className="text-[#475569]">
                AES-256-GCM Key Source: <code className="font-mono">{diagnostics.encryptionKeySource}</code>
              </p>
            </div>

            <div className="p-3 bg-[#F6F8FC] border border-[#E2E8F0] rounded-xl space-y-1">
              <p className="font-bold text-[#111827]">Meta App & Graph API</p>
              <p className="text-[#475569]">
                Status: {diagnostics.metaAppConfigured ? 'Credentials Configured' : `Missing: ${diagnostics.metaMissing.join(', ')}`}
              </p>
              <p className="text-[#475569]">Graph Version: {diagnostics.graphVersion}</p>
              <p className="text-[#475569]">
                Cron Auth: {diagnostics.cronSecretConfigured ? 'Configured' : 'Set Social Cron Bearer Secret in server env'}
              </p>
            </div>
          </div>

          <div className="space-y-2.5 text-xs">
            <div className="p-3 bg-[#F6F8FC] border border-[#E2E8F0] rounded-xl flex items-center justify-between gap-3">
              <div className="min-w-0">
                <p className="text-[11px] font-bold text-[#64748B]">Meta Valid OAuth Redirect URI</p>
                <p className="font-mono text-[#111827] truncate">{diagnostics.oauthCallbackUrl}</p>
              </div>
              <button
                type="button"
                onClick={() => copyValue(diagnostics.oauthCallbackUrl, 'oauth')}
                className="px-2.5 py-1.5 bg-white border border-[#E2E8F0] rounded-lg text-[11px] font-semibold flex items-center gap-1 cursor-pointer shrink-0"
              >
                <Copy className="w-3 h-3" /> {copiedText === 'oauth' ? 'Copied' : 'Copy'}
              </button>
            </div>

            <div className="p-3 bg-[#F6F8FC] border border-[#E2E8F0] rounded-xl flex items-center justify-between gap-3">
              <div className="min-w-0">
                <p className="text-[11px] font-bold text-[#64748B]">
                  Hostinger 5-Minute Cron Command ({diagnostics.recommendedCronFrequency})
                </p>
                <p className="font-mono text-[#111827] truncate">{cronCurlCommand}</p>
              </div>
              <button
                type="button"
                onClick={() => copyValue(cronCurlCommand, 'cron')}
                className="px-2.5 py-1.5 bg-white border border-[#E2E8F0] rounded-lg text-[11px] font-semibold flex items-center gap-1 cursor-pointer shrink-0"
              >
                <Copy className="w-3 h-3" /> {copiedText === 'cron' ? 'Copied' : 'Copy'}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Recent Audit Logs */}
      <div className="bg-white border border-[#E2E8F0] rounded-2xl p-5 space-y-3">
        <h3 className="text-sm font-bold text-[#111827]">Recent Security & Automation Audit Trail</h3>
        {auditLogs.length === 0 ? (
          <p className="text-xs text-[#64748B]">No social automation audit events recorded yet.</p>
        ) : (
          <div className="divide-y divide-[#F1F5F9] max-h-60 overflow-y-auto">
            {auditLogs.map((log) => (
              <div key={log.id} className="py-2 flex items-center justify-between gap-3 text-xs">
                <div>
                  <span className="font-semibold text-[#111827]">{log.action}</span>{' '}
                  <span className="text-[#64748B]">by {log.actor}</span>
                </div>
                <span className="text-[11px] text-[#64748B] shrink-0">{formatIstDateTime(log.createdAt)}</span>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
