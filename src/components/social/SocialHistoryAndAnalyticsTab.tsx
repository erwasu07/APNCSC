import React, { useEffect, useState } from 'react';
import {
  BarChart3,
  Download,
  ExternalLink,
  History,
  Loader2,
  RefreshCw,
  Search,
  ShieldAlert,
} from 'lucide-react';
import {
  formatIstDateTime,
  SocialPublicationDto,
  socialApiRequest,
} from './socialTypes';

interface HistoryProps {
  adminToken: string;
}

export function SocialHistoryTab({ adminToken }: HistoryProps) {
  const [range, setRange] = useState<'all' | 'today' | 'yesterday' | '7d' | '30d' | 'custom'>('all');
  const [fromDate, setFromDate] = useState('');
  const [toDate, setToDate] = useState('');
  const [category, setCategory] = useState('');
  const [search, setSearch] = useState('');
  const [items, setItems] = useState<SocialPublicationDto[]>([]);
  const [total, setTotal] = useState(0);
  const [loading, setLoading] = useState(true);
  const [exporting, setExporting] = useState(false);

  const loadHistory = async () => {
    setLoading(true);
    try {
      const qs = new URLSearchParams();
      qs.set('range', range);
      if (category) qs.set('category', category);
      if (search.trim()) qs.set('q', search.trim());
      if (range === 'custom') {
        if (fromDate) qs.set('from', fromDate);
        if (toDate) qs.set('to', toDate);
      }
      qs.set('limit', '50');
      const res = await socialApiRequest<{ items: SocialPublicationDto[]; total: number }>(
        adminToken,
        `/history?${qs.toString()}`
      );
      setItems(res.items || []);
      setTotal(res.total || 0);
    } catch {
      setItems([]);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadHistory();
  }, [range, category]);

  const handleExportCsv = async () => {
    setExporting(true);
    try {
      const qs = new URLSearchParams();
      qs.set('range', range);
      if (category) qs.set('category', category);
      if (search.trim()) qs.set('q', search.trim());
      if (range === 'custom') {
        if (fromDate) qs.set('from', fromDate);
        if (toDate) qs.set('to', toDate);
      }
      const resp = await fetch(`/api/social/history/export.csv?${qs.toString()}`, {
        headers: { Authorization: `Bearer ${adminToken}` },
      });
      if (!resp.ok) throw new Error('CSV export failed');
      const blob = await resp.blob();
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = 'cscdost-social-publishing-history.csv';
      document.body.appendChild(a);
      a.click();
      a.remove();
      URL.revokeObjectURL(url);
    } catch {}
    finally {
      setExporting(false);
    }
  };

  return (
    <div className="space-y-4">
      <div className="bg-white border border-[#E2E8F0] rounded-2xl p-4 space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-1.5">
            {[
              { id: 'all', label: 'All Time' },
              { id: 'today', label: 'Today' },
              { id: 'yesterday', label: 'Yesterday' },
              { id: '7d', label: 'Last 7 Days' },
              { id: '30d', label: 'Last 30 Days' },
              { id: 'custom', label: 'Custom IST' },
            ].map((r) => (
              <button
                key={r.id}
                type="button"
                onClick={() => setRange(r.id as any)}
                className={`px-3 py-1.5 rounded-xl text-xs font-semibold cursor-pointer transition-colors ${
                  range === r.id
                    ? 'bg-[#2563EB] text-white'
                    : 'bg-[#F6F8FC] text-[#475569] hover:bg-slate-100'
                }`}
              >
                {r.label}
              </button>
            ))}
          </div>

          <button
            type="button"
            disabled={exporting}
            onClick={handleExportCsv}
            className="px-3.5 py-2 bg-[#0B1F3A] hover:bg-slate-900 text-white text-xs font-semibold rounded-xl flex items-center gap-1.5 cursor-pointer"
          >
            {exporting ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Download className="w-3.5 h-3.5" />}
            <span>Export CSV ({total})</span>
          </button>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-4 gap-3">
          <div className="md:col-span-2 relative">
            <Search className="w-3.5 h-3.5 text-[#64748B] absolute left-3 top-2.5" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              onKeyDown={(e) => e.key === 'Enter' && loadHistory()}
              placeholder="Search title, article slug, or Facebook Post ID..."
              className="w-full pl-9 pr-3 py-2 bg-[#F6F8FC] border border-[#E2E8F0] rounded-xl text-xs"
            />
          </div>

          <select
            value={category}
            onChange={(e) => setCategory(e.target.value)}
            className="px-3 py-2 bg-[#F6F8FC] border border-[#E2E8F0] rounded-xl text-xs"
          >
            <option value="">All Categories</option>
            <option value="jkssb">JKSSB</option>
            <option value="ssc_jobs">SSC Jobs</option>
            <option value="rrb_jobs">RRB Railway</option>
            <option value="army_jobs">Indian Army</option>
            <option value="admit_cards">Admit Cards</option>
            <option value="results">Results</option>
            <option value="admissions">Admissions</option>
            <option value="exam_forms">Exam Forms</option>
            <option value="schemes">Schemes</option>
          </select>

          <button
            type="button"
            onClick={loadHistory}
            className="px-3.5 py-2 bg-slate-100 hover:bg-slate-200 text-[#111827] text-xs font-semibold rounded-xl flex items-center justify-center gap-1.5 cursor-pointer"
          >
            <RefreshCw className="w-3.5 h-3.5" />
            <span>Apply Filter</span>
          </button>
        </div>

        {range === 'custom' && (
          <div className="flex flex-wrap items-center gap-3 pt-1">
            <div>
              <label className="block text-[10px] font-semibold text-[#64748B]">From (YYYY-MM-DD)</label>
              <input
                type="date"
                value={fromDate}
                onChange={(e) => setFromDate(e.target.value)}
                className="px-3 py-1.5 bg-[#F6F8FC] border border-[#E2E8F0] rounded-xl text-xs"
              />
            </div>
            <div>
              <label className="block text-[10px] font-semibold text-[#64748B]">To (YYYY-MM-DD)</label>
              <input
                type="date"
                value={toDate}
                onChange={(e) => setToDate(e.target.value)}
                className="px-3 py-1.5 bg-[#F6F8FC] border border-[#E2E8F0] rounded-xl text-xs"
              />
            </div>
          </div>
        )}
      </div>

      {loading ? (
        <div className="bg-white border border-[#E2E8F0] rounded-2xl p-8 text-center text-xs text-[#64748B]">
          Loading publishing history...
        </div>
      ) : items.length === 0 ? (
        <div className="bg-white border border-dashed border-[#CBD5E1] rounded-2xl p-10 text-center space-y-1.5">
          <History className="w-7 h-7 text-[#64748B] mx-auto" />
          <p className="text-sm font-bold text-[#111827]">No Social Publications Recorded</p>
          <p className="text-xs text-[#64748B]">
            Published Facebook Page posts (and simulated Dry-Run logs) will appear here with permalinks and metrics.
          </p>
        </div>
      ) : (
        <div className="space-y-3">
          {items.map((pub) => {
            const isDryRun = String(pub.externalPostId || '').startsWith('dryrun_');
            return (
              <div
                key={pub.id}
                className="bg-white border border-[#E2E8F0] rounded-2xl p-4 flex flex-col md:flex-row gap-4 justify-between"
              >
                <div className="flex items-start gap-3.5 min-w-0">
                  {pub.featuredImageUrl && (
                    <img
                      src={pub.featuredImageUrl}
                      alt=""
                      className="w-24 aspect-[1200/630] rounded-xl object-cover border border-[#E2E8F0] shrink-0 bg-slate-100"
                      loading="lazy"
                    />
                  )}
                  <div className="space-y-1 min-w-0">
                    <div className="flex flex-wrap items-center gap-1.5">
                      <span className="px-2 py-0.5 bg-blue-50 text-[#2563EB] text-[10px] font-bold uppercase rounded">
                        {pub.platform} · {pub.postFormat}
                      </span>
                      <span className="px-2 py-0.5 bg-slate-100 text-slate-700 text-[10px] font-semibold uppercase rounded">
                        {pub.publishMode}
                      </span>
                      {isDryRun && (
                        <span className="px-2 py-0.5 bg-amber-50 text-amber-800 border border-amber-200 text-[10px] font-bold rounded">
                          DRY RUN
                        </span>
                      )}
                      {pub.isTestPost && (
                        <span className="px-2 py-0.5 bg-purple-50 text-purple-700 text-[10px] font-bold rounded">
                          TEST POST
                        </span>
                      )}
                      {pub.reconciledFromTimeout && (
                        <span className="px-2 py-0.5 bg-emerald-50 text-emerald-700 text-[10px] font-bold rounded">
                          RECONCILED
                        </span>
                      )}
                    </div>

                    <h4 className="text-sm font-bold text-[#111827] truncate">{pub.articleTitle}</h4>
                    <p className="text-xs text-[#64748B] line-clamp-2">{pub.captionSnapshot}</p>

                    <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-[11px] text-[#64748B]">
                      <span>Page: {pub.accountName}</span>
                      <span>Published: {formatIstDateTime(pub.publishedAt)}</span>
                      <span>
                        FB ID: <code className="font-mono text-[#111827]">{pub.externalPostId || 'Unavailable'}</code>
                      </span>
                    </div>
                  </div>
                </div>

                <div className="flex flex-col justify-between items-start md:items-end gap-3 shrink-0">
                  {pub.externalPermalink ? (
                    <a
                      href={pub.externalPermalink}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="px-3 py-1.5 bg-[#2563EB]/10 hover:bg-[#2563EB]/20 text-[#2563EB] text-xs font-semibold rounded-xl inline-flex items-center gap-1.5"
                    >
                      <span>View Facebook Post</span>
                      <ExternalLink className="w-3.5 h-3.5" />
                    </a>
                  ) : (
                    <span className="text-[11px] text-[#64748B]">Permalink Unavailable</span>
                  )}

                  <div className="flex items-center gap-3 text-[11px] text-[#475569] tabular-nums">
                    <span>Reach: {pub.analytics?.reach ?? 'Unavailable'}</span>
                    <span>Engagement: {pub.analytics?.engagement ?? 'Unavailable'}</span>
                    <span>Clicks: {pub.analytics?.linkClicks ?? 'Unavailable'}</span>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}

interface AnalyticsProps {
  adminToken: string;
  onRefreshOverview: () => Promise<void>;
}

interface AnalyticsResponse {
  insightsScopeEnabled: boolean;
  successRate: number | null;
  totalPublished: number;
  totalFailed: number;
  dailySeries: Array<{ date: string; published: number; failed: number; engagement: number }>;
  topCategories: Array<{ category: string; count: number; engagement: number }>;
  topArticles: Array<{
    id: string;
    title: string;
    category: string;
    publishedAt: string;
    externalPermalink?: string | null;
    reach: number | null;
    engagement: number | null;
    linkClicks: number | null;
  }>;
}

export function SocialAnalyticsTab({ adminToken, onRefreshOverview }: AnalyticsProps) {
  const [data, setData] = useState<AnalyticsResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [syncing, setSyncing] = useState(false);
  const [syncMsg, setSyncMsg] = useState<string | null>(null);

  const loadAnalytics = async () => {
    setLoading(true);
    try {
      const res = await socialApiRequest<AnalyticsResponse & { success: boolean }>(adminToken, '/analytics');
      setData(res);
    } catch {
      setData(null);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadAnalytics();
  }, [adminToken]);

  const handleSyncInsights = async () => {
    setSyncing(true);
    setSyncMsg(null);
    try {
      const res = await socialApiRequest<{ synced: number }>(adminToken, '/analytics/sync', {
        method: 'POST',
        body: {},
      });
      await Promise.all([loadAnalytics(), onRefreshOverview()]);
      setSyncMsg(`Synced Meta post metrics for ${res.synced} publication(s). Unavailable metrics remain marked honestly.`);
    } catch (err: any) {
      setSyncMsg(err?.message || 'Insights sync failed.');
    } finally {
      setSyncing(false);
    }
  };

  const maxDailyCount = Math.max(
    1,
    ...(data?.dailySeries || []).map((d) => Math.max(d.published, d.failed))
  );

  return (
    <div className="space-y-5">
      <div className="bg-white border border-[#E2E8F0] rounded-2xl p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="space-y-0.5">
          <h3 className="text-sm font-bold text-[#111827]">Real Meta Graph Insights & Publishing Success Metrics</h3>
          <p className="text-xs text-[#64748B]">
            Metrics are fetched directly from Meta Graph API. Unsupported metrics are shown honestly as Unavailable.
          </p>
        </div>

        <button
          type="button"
          disabled={syncing}
          onClick={handleSyncInsights}
          className="px-4 py-2 bg-[#2563EB] hover:bg-blue-700 text-white text-xs font-semibold rounded-xl flex items-center gap-1.5 cursor-pointer shrink-0 disabled:opacity-50"
        >
          {syncing ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <RefreshCw className="w-3.5 h-3.5" />}
          <span>Sync Meta Insights</span>
        </button>
      </div>

      {data && !data.insightsScopeEnabled && (
        <div className="p-3.5 bg-amber-50 border border-amber-200 rounded-2xl text-xs text-amber-900 flex items-start gap-2.5">
          <ShieldAlert className="w-4 h-4 text-amber-600 shrink-0 mt-0.5" />
          <span>
            <strong>Standard Publishing Scopes Active:</strong> <code className="text-[11px]">read_insights</code> was not enabled during OAuth, so post Reach / Impressions / Link Clicks will show as <strong>Unavailable</strong> while public post Reactions, Comments, and Shares are synced normally.
          </span>
        </div>
      )}

      {syncMsg && (
        <div className="p-3 bg-blue-50 border border-blue-200 rounded-2xl text-xs text-[#1E3A8A] font-medium">
          {syncMsg}
        </div>
      )}

      {loading || !data ? (
        <div className="bg-white border border-[#E2E8F0] rounded-2xl p-8 text-center text-xs text-[#64748B]">
          Loading social analytics...
        </div>
      ) : (
        <>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div className="bg-white border border-[#E2E8F0] rounded-2xl p-4">
              <p className="text-[11px] font-semibold text-[#64748B] uppercase">Success Rate</p>
              <p className="text-2xl font-bold text-[#111827] tabular-nums mt-1">
                {data.successRate !== null ? `${data.successRate}%` : 'Unavailable'}
              </p>
            </div>
            <div className="bg-white border border-[#E2E8F0] rounded-2xl p-4">
              <p className="text-[11px] font-semibold text-[#64748B] uppercase">Total Live Published</p>
              <p className="text-2xl font-bold text-[#111827] tabular-nums mt-1">{data.totalPublished}</p>
            </div>
            <div className="bg-white border border-[#E2E8F0] rounded-2xl p-4">
              <p className="text-[11px] font-semibold text-[#64748B] uppercase">Unresolved Failures</p>
              <p className="text-2xl font-bold text-[#111827] tabular-nums mt-1">{data.totalFailed}</p>
            </div>
          </div>

          <div className="bg-white border border-[#E2E8F0] rounded-2xl p-5 space-y-4">
            <div className="flex items-center justify-between">
              <h4 className="text-sm font-bold text-[#111827] flex items-center gap-2">
                <BarChart3 className="w-4 h-4 text-[#2563EB]" />
                14-Day Publishing Activity (IST)
              </h4>
              <div className="flex items-center gap-4 text-[11px] text-[#64748B]">
                <span className="flex items-center gap-1.5">
                  <span className="w-2.5 h-2.5 rounded-xs bg-[#2563EB] inline-block" /> Published
                </span>
                <span className="flex items-center gap-1.5">
                  <span className="w-2.5 h-2.5 rounded-xs bg-red-500 inline-block" /> Failed
                </span>
              </div>
            </div>

            <div className="w-full overflow-x-auto">
              <svg viewBox="0 0 700 180" className="w-full min-w-[520px] h-44">
                {data.dailySeries.map((day, idx) => {
                  const x = 16 + idx * 48;
                  const pubH = Math.round((day.published / maxDailyCount) * 120);
                  const failH = Math.round((day.failed / maxDailyCount) * 120);
                  return (
                    <g key={day.date}>
                      <rect
                        x={x}
                        y={140 - pubH}
                        width={16}
                        height={Math.max(pubH, day.published > 0 ? 4 : 1)}
                        rx={3}
                        fill="#2563EB"
                        opacity={day.published > 0 ? 1 : 0.15}
                      />
                      <rect
                        x={x + 19}
                        y={140 - failH}
                        width={14}
                        height={Math.max(failH, day.failed > 0 ? 4 : 1)}
                        rx={3}
                        fill="#EF4444"
                        opacity={day.failed > 0 ? 1 : 0.12}
                      />
                      <text x={x + 16} y={162} textAnchor="middle" fontSize="9" fill="#64748B">
                        {day.date.slice(5)}
                      </text>
                    </g>
                  );
                })}
              </svg>
            </div>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
            <div className="bg-white border border-[#E2E8F0] rounded-2xl p-5 space-y-3">
              <h4 className="text-sm font-bold text-[#111827]">Top Performing Categories</h4>
              {data.topCategories.length === 0 ? (
                <p className="text-xs text-[#64748B]">No category publications recorded yet.</p>
              ) : (
                <div className="space-y-2.5">
                  {data.topCategories.slice(0, 7).map((cat) => (
                    <div key={cat.category} className="flex items-center justify-between text-xs border-b border-[#F1F5F9] pb-2">
                      <span className="font-semibold text-[#111827] uppercase">{cat.category}</span>
                      <span className="text-[#64748B] tabular-nums">
                        {cat.count} posts · {cat.engagement} engagement
                      </span>
                    </div>
                  ))}
                </div>
              )}
            </div>

            <div className="bg-white border border-[#E2E8F0] rounded-2xl p-5 space-y-3">
              <h4 className="text-sm font-bold text-[#111827]">Top Published Articles</h4>
              {data.topArticles.length === 0 ? (
                <p className="text-xs text-[#64748B]">No published social posts recorded yet.</p>
              ) : (
                <div className="space-y-2.5">
                  {data.topArticles.slice(0, 6).map((art) => (
                    <div key={art.id} className="flex items-center justify-between gap-3 text-xs border-b border-[#F1F5F9] pb-2">
                      <div className="min-w-0">
                        <p className="font-semibold text-[#111827] truncate">{art.title}</p>
                        <p className="text-[11px] text-[#64748B]">
                          Reach: {art.reach ?? 'Unavailable'} · Eng: {art.engagement ?? 'Unavailable'} · Clicks:{' '}
                          {art.linkClicks ?? 'Unavailable'}
                        </p>
                      </div>
                      {art.externalPermalink && (
                        <a
                          href={art.externalPermalink}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="text-[#2563EB] shrink-0"
                        >
                          <ExternalLink className="w-3.5 h-3.5" />
                        </a>
                      )}
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        </>
      )}
    </div>
  );
}
