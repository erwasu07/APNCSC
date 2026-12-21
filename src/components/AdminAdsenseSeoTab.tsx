import React, { useEffect, useMemo, useState } from 'react';
import {
  AlertTriangle,
  Ban,
  CheckCircle2,
  Edit3,
  ExternalLink,
  FileSearch,
  RefreshCw,
  Save,
  Search,
  ShieldAlert,
  X,
} from 'lucide-react';

interface AdsenseSeoItem {
  id: string;
  title: string;
  category: string;
  publicationStatus: string;
  wordCount: number;
  holds?: string[];
  directoryOnly?: boolean;
  sourceUrl?: string;
  copiedWarning: boolean;
  seoTitlePreview: string;
  seoDescriptionPreview: string;
  seoTitleOverride?: string;
  seoDescriptionOverride?: string;
  excludeAds?: boolean;
  reviewed?: boolean;
  reviewedAt?: string;
  reviewRequired?: boolean;
  readinessBucket: 'ready' | 'needs_improvement' | 'high_risk' | 'excluded' | 'review_required';
  hasOfficialSource?: boolean;
  isDuplicateTitle?: boolean;
  robotsDirective?: string;
  canonicalUrl?: string;
  hasJsonLd?: boolean;
  updatedAt?: string;
  warnings: string[];
}

interface ReadinessFactor {
  id: string;
  label: string;
  severity: 'ok' | 'medium' | 'high';
  deduction: number;
  maxDeduction: number;
  affectedCount: number;
  sampleIds: string[];
  recommendation: string;
}

interface ReadinessReport {
  score: number;
  label: string;
  disclaimer: string;
  factors: ReadinessFactor[];
}

interface TechnicalSeoSummary {
  totalPosts: number;
  publishedCount: number;
  indexableCount: number;
  noindexCount: number;
  duplicateTitleCount: number;
  missingOrShortDescriptionCount: number;
  overlongTitleCount: number;
  missingOfficialLinkCount: number;
  structuredDataCoverageCount: number;
  excludedFromAdsCount: number;
  reviewedCount: number;
  robotsTxtPresent: boolean;
  sitemapConfigured: boolean;
}

interface SourceWarningItem {
  sourceId: string;
  sourceName: string;
  status: string;
  consecutiveFailures: number;
  lastError: string;
  lastAttemptAt?: string;
}

interface AdminAdsenseSeoTabProps {
  onEditPost?: (id:string) => void;
  adminToken?: string;
}

type FilterBucket =
  | 'all'
  | 'thin'
  | 'sources'
  | 'unpublished'
  | 'ready'
  | 'needs_improvement'
  | 'high_risk'
  | 'excluded'
  | 'review_required';

function formatBytes(bytes: number): string {
  if (!bytes || bytes <= 0) return '0 B';
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
}

export default function AdminAdsenseSeoTab({ adminToken, onEditPost }: AdminAdsenseSeoTabProps) {
  const [protection, setProtection] = useState(false);
  const [items, setItems] = useState<AdsenseSeoItem[]>([]);
  const [sourceWarnings, setSourceWarnings] = useState<SourceWarningItem[]>([]);
  const [readiness, setReadiness] = useState<ReadinessReport | null>(null);
  const [technicalSeo, setTechnicalSeo] = useState<TechnicalSeoSummary | null>(null);
  const [dbJsonBytes, setDbJsonBytes] = useState<number>(0);
  const [loading, setLoading] = useState<boolean>(true);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [searchQuery, setSearchQuery] = useState<string>('');
  const [filterMode, setFilterMode] = useState<FilterBucket>('all');
  const [savingId, setSavingId] = useState<string | null>(null);

  // Inline / modal SERP SEO editor
  const [editingItem, setEditingItem] = useState<AdsenseSeoItem | null>(null);
  const [seoTitleDraft, setSeoTitleDraft] = useState<string>('');
  const [seoDescDraft, setSeoDescDraft] = useState<string>('');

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

  const fetchReport = async () => {
    setLoading(true);
    try {
      const res = await fetch('/api/staff/adsense-seo', {
        cache: 'no-store',
        headers: getAuthHeaders(),
      });
      const data = await res.json();
      if (!res.ok || !data?.success) {
        throw new Error(data?.error || `HTTP ${res.status}`);
      }
      setProtection(data.protectionEnabled === true);
      setItems(Array.isArray(data.items) ? data.items : []);
      setSourceWarnings(Array.isArray(data.sourceWarnings) ? data.sourceWarnings : []);
      setReadiness(data.readiness || null);
      setTechnicalSeo(data.technicalSeo || null);
      setDbJsonBytes(Number(data.dbJsonBytes || 0));
      setError(null);
    } catch (err: any) {
      setError(err?.message || 'Could not load AdSense & SEO screening report.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchReport();
  }, [adminToken]);

  const updatePageControl = async (
    id: string,
    patch: {
      excludeAds?: boolean;
      reviewed?: boolean;
      seoTitle?: string;
      seoDescription?: string;
    },
    successMsg: string
  ) => {
    setSavingId(id);
    setNotice(null);
    try {
      const res = await fetch('/api/staff/adsense-seo/page-control', {
        method: 'POST',
        headers: getAuthHeaders({ 'Content-Type': 'application/json' }),
        body: JSON.stringify({ id, ...patch }),
      });
      const json = await res.json();
      if (!res.ok || !json?.success) {
        throw new Error(json?.error || `HTTP ${res.status}`);
      }
      setNotice(successMsg);
      await fetchReport();
    } catch (err: any) {
      setError(err?.message || 'Failed to update page control.');
    } finally {
      setSavingId(null);
    }
  };

  const openSeoEditor = (item: AdsenseSeoItem) => {
    setEditingItem(item);
    setSeoTitleDraft(item.seoTitleOverride || item.seoTitlePreview || item.title);
    setSeoDescDraft(item.seoDescriptionOverride || item.seoDescriptionPreview || '');
  };

  const handleSaveSeoEdit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingItem) return;
    await updatePageControl(
      editingItem.id,
      {
        seoTitle: seoTitleDraft.trim(),
        seoDescription: seoDescDraft.trim(),
      },
      `Saved custom SEO metadata for "${editingItem.title}".`
    );
    setEditingItem(null);
  };

  const liveItems = items.filter(i => i.publicationStatus === 'published');
  const protectedCount = liveItems.filter(i => i.holds?.length).length;
  const additionalCount = liveItems.filter(i => i.holds?.length && !i.excludeAds).length;
  const changeProtection = async () => {
    const msg = protection ? 'Turn off automatic ad protection? Manual exclusions remain.'
      : 'Disable ads on ' + additionalCount + ' additional published pages and future notices with these risks?';
    if (!window.confirm(msg)) return;
    setSavingId('protection');
    try {
      const response = await fetch('/api/staff/adsense-seo/protection', {
        method:'POST',headers:getAuthHeaders({'Content-Type':'application/json'}),
        body:JSON.stringify({enabled:!protection}),
      });
      if (!response.ok) throw new Error('Could not update ad protection.');
      await fetchReport();
    } catch (e:any) { setError(e.message); } finally { setSavingId(null); }
  };

  const bucketCounts = useMemo(() => {
    const counts: Record<FilterBucket, number> = {
      all:0,ready:0,needs_improvement:0,high_risk:0,excluded:0,review_required:0,
      thin:0,sources:0,unpublished:0,
    };
    for (const item of items) {
      if (item.publicationStatus !== 'published') { counts.unpublished++; continue; }
      counts.all++;
      if (item.wordCount < 250) counts.thin++;
      if (item.directoryOnly || !item.hasOfficialSource) counts.sources++;
      if (item.reviewRequired) counts.review_required++;
      if (item.readinessBucket !== 'review_required') counts[item.readinessBucket]++;
    }
    return counts;
  }, [items]);

  const filteredItems = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return items.filter((item) => {
      if ((filterMode === 'unpublished') !== (item.publicationStatus !== 'published')) return false;
      if (filterMode === 'thin' && item.wordCount >= 250) return false;
      if (filterMode === 'sources' && item.hasOfficialSource && !item.directoryOnly) return false;
      if (filterMode === 'review_required' && !item.reviewRequired) return false;
      if (!['all','unpublished','thin','sources','review_required'].includes(filterMode) && item.readinessBucket !== filterMode) return false;
      if (!q) return true;
      return (
        item.title.toLowerCase().includes(q) ||
        item.id.toLowerCase().includes(q) ||
        item.category.toLowerCase().includes(q) ||
        item.seoTitlePreview.toLowerCase().includes(q)
      );
    });
  }, [items, searchQuery, filterMode]);

  const scoreValue = readiness?.score ?? null;
  const scoreColor =
    scoreValue === null
      ? 'text-[#111827]'
      : scoreValue >= 85
      ? 'text-[#15803D]'
      : scoreValue >= 65
      ? 'text-[#B45309]'
      : 'text-[#DC2626]';

  return (
    <div className="space-y-5">
      {/* Readiness Score + Technical SEO Header */}
      <div className="bg-white border border-[#E2E8F0] rounded-2xl p-4 sm:p-5 space-y-5">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <h2 className="text-base font-bold text-[#111827]">
              AdSense Readiness Audit &amp; Technical SEO Controls
            </h2>
            <p className="text-xs text-[#64748B] mt-0.5">
              Documented internal policy audit, structured SEO inspection, live Google SERP editor, and per-page ad exclusion controls.
            </p>
          </div>
          <button
            type="button"
            onClick={fetchReport}
            disabled={loading}
            className="inline-flex items-center gap-1.5 px-3 py-2 bg-[#F8FAFC] hover:bg-[#EFF6FF] text-[#111827] border border-[#CBD5E1] text-xs font-semibold rounded-xl transition-colors cursor-pointer shrink-0 whitespace-nowrap"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} />
            <span>Rescan Audit</span>
          </button>
        </div>

        {/* 0-100 Score + Disclaimer + Technical SEO Summary */}
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
          <div className="p-4 rounded-xl border border-[#E2E8F0] bg-[#F8FAFC] flex flex-col justify-between space-y-3">
            <div>
              <span className="text-[11px] font-bold uppercase tracking-wider text-[#64748B]">
                Internal Readiness Score
              </span>
              <div className="flex items-baseline gap-2 mt-1.5">
                <span className={`text-3xl font-extrabold font-mono tabular-nums ${scoreColor}`}>
                  {scoreValue !== null ? `${scoreValue}` : '—'}
                </span>
                <span className="text-xs font-semibold text-[#64748B]">/ 100</span>
                {readiness?.label && (
                  <span className={`text-xs font-bold ml-auto ${scoreColor}`}>{readiness.label}</span>
                )}
              </div>
            </div>
            <div className="p-2.5 rounded-lg bg-amber-50 border border-amber-200 text-[11px] font-medium text-[#92400E]">
              {readiness?.disclaimer || 'Internal Assessment — Does not guarantee Google AdSense approval'}
            </div>
          </div>

          <div className="lg:col-span-2 grid grid-cols-2 sm:grid-cols-4 gap-3">
            <div className="p-3 rounded-xl border border-[#E2E8F0] bg-[#F8FAFC]">
              <span className="text-[11px] font-medium text-[#64748B] block">Indexable / Noindex</span>
              <span className="text-base font-bold font-mono tabular-nums text-[#111827] mt-1 block">
                {technicalSeo ? `${technicalSeo.indexableCount} / ${technicalSeo.noindexCount}` : '—'}
              </span>
              <span className="text-[11px] text-[#64748B] block mt-0.5">Published routes</span>
            </div>
            <div className="p-3 rounded-xl border border-[#E2E8F0] bg-[#F8FAFC]">
              <span className="text-[11px] font-medium text-[#64748B] block">Duplicate SEO Titles</span>
              <span
                className={`text-base font-bold font-mono tabular-nums mt-1 block ${
                  (technicalSeo?.duplicateTitleCount || 0) > 0 ? 'text-[#B45309]' : 'text-[#15803D]'
                }`}
              >
                {technicalSeo ? technicalSeo.duplicateTitleCount : '—'}
              </span>
              <span className="text-[11px] text-[#64748B] block mt-0.5">Across live posts</span>
            </div>
            <div className="p-3 rounded-xl border border-[#E2E8F0] bg-[#F8FAFC]">
              <span className="text-[11px] font-medium text-[#64748B] block">JSON-LD Coverage</span>
              <span className="text-base font-bold font-mono tabular-nums text-[#111827] mt-1 block">
                {technicalSeo ? `${technicalSeo.structuredDataCoverageCount}/${technicalSeo.publishedCount}` : '—'}
              </span>
              <span className="text-[11px] text-[#64748B] block mt-0.5">
                Sitemap &amp; robots: {technicalSeo?.robotsTxtPresent ? 'OK' : 'Check'}
              </span>
            </div>
            <div className="p-3 rounded-xl border border-[#E2E8F0] bg-[#F8FAFC]">
              <span className="text-[11px] font-medium text-[#64748B] block">Excluded / Local DB</span>
              <span className="text-base font-bold font-mono tabular-nums text-[#111827] mt-1 block">
                {technicalSeo ? `${technicalSeo.excludedFromAdsCount} ads off` : '—'}
              </span>
              <span className="text-[11px] text-[#64748B] block mt-0.5">{formatBytes(dbJsonBytes)} JSON</span>
            </div>
          </div>
        </div>

        <div className="rounded-xl border border-slate-200 p-3 bg-slate-50 flex flex-wrap items-center justify-between gap-3">
          <div className="text-xs flex-1 min-w-[210px]">
            <strong>Notice ad protection {protection ? 'on' : 'off'} · {protectedCount} published pages flagged</strong>
            <p className="mt-1 text-slate-600">Hold ads on short articles, missing or portal-only sources, copied snippets and pending reviews. Manual exclusions stay in place. The 250-word check is an internal guideline.</p>
            <p className="mt-1 text-slate-600">Filters overlap. The score covers all published notices, including those with ads off.</p>
          </div>
          <button type="button" className="bg-slate-900 text-white px-3 py-2 text-xs rounded-lg"
            disabled={loading || !!savingId || !technicalSeo} onClick={changeProtection}>
            {protection ? 'Turn off protection' : 'Protect pages (' + additionalCount + ' more)'}
          </button>
        </div>
        {/* Documented Readiness Factors */}
        {readiness?.factors && readiness.factors.length > 0 && (
          <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-3">
            {readiness.factors.map((f) => (
              <div
                key={f.id}
                className={`p-3 rounded-xl border text-xs space-y-1.5 ${
                  f.severity === 'high'
                    ? 'border-red-200 bg-red-50/60'
                    : f.severity === 'medium'
                    ? 'border-amber-200 bg-amber-50/60'
                    : 'border-emerald-200 bg-emerald-50/50'
                }`}
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="font-bold text-[#111827]">{f.label}</span>
                  <span className="font-mono font-bold text-[11px] text-[#475569]">
                    -{f.deduction} / {f.maxDeduction} pts
                  </span>
                </div>
                <p className="text-[11px] text-[#475569] leading-relaxed">{f.recommendation}</p>
                <div className="text-[11px] font-semibold text-[#334155]">
                  Affected items: <span className="font-mono">{f.affectedCount}</span>
                </div>
              </div>
            ))}
          </div>
        )}

        {/* Source Health Warnings */}
        {sourceWarnings.length > 0 && (
          <div className="p-3.5 rounded-xl border border-amber-200 bg-amber-50/70 space-y-2">
            <div className="flex items-center gap-2 text-xs font-bold text-[#92400E]">
              <AlertTriangle className="w-4 h-4 text-[#D97706] shrink-0" />
              <span>Source &amp; Sync Warnings from Recent History ({sourceWarnings.length})</span>
            </div>
            <ul className="space-y-1 text-xs text-[#78350F] max-h-32 overflow-y-auto">
              {sourceWarnings.slice(0, 8).map((sw, idx) => (
                <li key={`${sw.sourceId}-${idx}`} className="flex flex-wrap items-baseline gap-1.5">
                  <span className="font-semibold">{sw.sourceName}:</span>
                  <span>{sw.lastError || sw.status}</span>
                  {sw.lastAttemptAt && (
                    <span className="text-[11px] text-[#92400E] font-mono tabular-nums">
                      · {new Date(sw.lastAttemptAt).toLocaleString('en-IN')}
                    </span>
                  )}
                </li>
              ))}
            </ul>
          </div>
        )}

        {/* Search & Filter Row */}
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3 pt-1">
          <div className="relative flex-1 max-w-md">
            <Search className="w-4 h-4 text-[#64748B] absolute left-3 top-2.5" />
            <input
              type="search"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search post title, slug, category, or SEO title..."
              className="w-full pl-9 pr-3 py-2 bg-[#F8FAFC] border border-[#CBD5E1] rounded-xl text-xs text-[#111827] focus:outline-none focus:border-[#2563EB]"
            />
          </div>
          <div className="flex items-center gap-1 p-1 bg-[#F1F5F9] rounded-xl flex-wrap">
            {(
              [
                { id: 'all', label: `Published (${bucketCounts.all})` },
                { id: 'thin', label: 'Short (' + bucketCounts.thin + ')' },
                { id: 'sources', label: 'Sources (' + bucketCounts.sources + ')' },
                { id: 'unpublished', label: 'Unpublished (' + bucketCounts.unpublished + ')' },
                { id: 'ready', label: `Ready (${bucketCounts.ready})` },
                { id: 'needs_improvement', label: `Needs Work (${bucketCounts.needs_improvement})` },
                { id: 'high_risk', label: `High Risk (${bucketCounts.high_risk})` },
                { id: 'excluded', label: `Ads Excluded (${bucketCounts.excluded})` },
                { id: 'review_required', label: `Review Req (${bucketCounts.review_required})` },
              ] as const
            ).map((tab) => (
              <button
                key={tab.id}
                type="button"
                onClick={() => setFilterMode(tab.id)}
                className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  filterMode === tab.id
                    ? 'bg-white text-[#111827] shadow-2xs'
                    : 'text-[#64748B] hover:text-[#111827]'
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>
        </div>

        {notice && (
          <div className="p-3 rounded-xl border border-emerald-200 bg-emerald-50 text-xs text-[#15803D] font-medium flex items-center justify-between gap-2">
            <span>{notice}</span>
            <button type="button" onClick={() => setNotice(null)} className="text-emerald-800 cursor-pointer">
              <X className="w-3.5 h-3.5" />
            </button>
          </div>
        )}

        {error && (
          <div className="p-3 rounded-xl border border-red-200 bg-red-50 text-xs text-[#DC2626] font-medium">
            {error}
          </div>
        )}
      </div>

      {/* SERP Metadata Editor Modal */}
      {editingItem && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="Edit SEO Metadata"
          className="fixed inset-0 z-50 bg-slate-950/60 backdrop-blur-xs flex items-center justify-center p-4"
        >
          <form
            onSubmit={handleSaveSeoEdit}
            className="bg-white border border-[#E2E8F0] rounded-2xl max-w-xl w-full p-5 space-y-4 shadow-xl"
          >
            <div className="flex items-start justify-between gap-3 border-b border-[#E2E8F0] pb-3">
              <div>
                <h3 className="text-sm font-bold text-[#111827] flex items-center gap-2">
                  <FileSearch className="w-4 h-4 text-[#2563EB]" />
                  <span>Edit SEO Snippet &amp; Preview</span>
                </h3>
                <p className="text-[11px] text-[#64748B] mt-0.5 truncate max-w-md">{editingItem.title}</p>
              </div>
              <button
                type="button"
                onClick={() => setEditingItem(null)}
                className="p-1 text-[#64748B] hover:text-[#111827] cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {/* Live Google SERP Preview */}
            <div className="p-3.5 rounded-xl border border-[#E2E8F0] bg-[#F8FAFC] space-y-1">
              <span className="text-[10px] font-semibold uppercase tracking-wider text-[#64748B] block">
                Google SERP Preview
              </span>
              <div className="text-[11px] text-[#15803D] font-mono truncate">
                {editingItem.canonicalUrl || `https://www.cscdost.com/post/${editingItem.id}`}
              </div>
              <div className="text-sm font-semibold text-[#1D4ED8] leading-snug">
                {seoTitleDraft || editingItem.seoTitlePreview}
              </div>
              <p className="text-xs text-[#475569] leading-relaxed line-clamp-2">
                {seoDescDraft || editingItem.seoDescriptionPreview}
              </p>
            </div>

            <div className="space-y-3">
              <div>
                <div className="flex items-center justify-between text-xs mb-1">
                  <label htmlFor="seo-title-input" className="font-semibold text-[#111827]">
                    Custom SEO &lt;title&gt;
                  </label>
                  <span
                    className={`font-mono text-[11px] ${
                      seoTitleDraft.length > 60 ? 'text-[#B45309] font-bold' : 'text-[#64748B]'
                    }`}
                  >
                    {seoTitleDraft.length} / 60 recommended
                  </span>
                </div>
                <input
                  id="seo-title-input"
                  type="text"
                  maxLength={140}
                  value={seoTitleDraft}
                  onChange={(e) => setSeoTitleDraft(e.target.value)}
                  className="w-full px-3 py-2 bg-[#F8FAFC] border border-[#CBD5E1] rounded-xl text-xs text-[#111827] focus:outline-none focus:border-[#2563EB]"
                />
              </div>

              <div>
                <div className="flex items-center justify-between text-xs mb-1">
                  <label htmlFor="seo-desc-input" className="font-semibold text-[#111827]">
                    Meta Description
                  </label>
                  <span
                    className={`font-mono text-[11px] ${
                      seoDescDraft.length < 70 || seoDescDraft.length > 160
                        ? 'text-[#B45309] font-bold'
                        : 'text-[#64748B]'
                    }`}
                  >
                    {seoDescDraft.length} / 155 recommended
                  </span>
                </div>
                <textarea
                  id="seo-desc-input"
                  rows={3}
                  maxLength={260}
                  value={seoDescDraft}
                  onChange={(e) => setSeoDescDraft(e.target.value)}
                  className="w-full px-3 py-2 bg-[#F8FAFC] border border-[#CBD5E1] rounded-xl text-xs text-[#111827] focus:outline-none focus:border-[#2563EB]"
                />
              </div>
            </div>

            <div className="flex items-center justify-end gap-2 pt-2 border-t border-[#E2E8F0]">
              <button
                type="button"
                onClick={() => setEditingItem(null)}
                className="px-3.5 py-2 text-xs font-semibold text-[#475569] hover:text-[#111827] cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={savingId === editingItem.id}
                className="inline-flex items-center gap-1.5 px-4 py-2 bg-[#2563EB] hover:bg-blue-700 text-white rounded-xl text-xs font-semibold cursor-pointer disabled:opacity-50"
              >
                <Save className="w-3.5 h-3.5" />
                <span>{savingId === editingItem.id ? 'Saving...' : 'Save SEO Override'}</span>
              </button>
            </div>
          </form>
        </div>
      )}

      {/* Article Screening List */}
      <div className="bg-white border border-[#E2E8F0] rounded-2xl divide-y divide-[#E2E8F0]">
        {loading && items.length === 0 ? (
          <div className="p-8 text-center text-xs text-[#64748B]">Screening article metadata...</div>
        ) : filteredItems.length === 0 ? (
          <div className="p-8 text-center text-xs text-[#64748B]">
            No articles match the current search or readiness filter.
          </div>
        ) : (
          filteredItems.map((item) => {
            const hasWarnings = item.warnings.length > 0;
            const isBusy = savingId === item.id;
            return (
              <article key={item.id} className="p-4 sm:p-5 space-y-2.5">
                <div className="flex flex-col lg:flex-row lg:items-start justify-between gap-3">
                  <div className="space-y-1 min-w-0">
                    <div className="flex flex-wrap items-center gap-2 text-[11px] text-[#64748B]">
                      <span className="font-mono">{item.category}</span>
                      <span aria-hidden="true">·</span>
                      <span>{item.publicationStatus}</span>
                      <span aria-hidden="true">·</span>
                      <span className="font-mono tabular-nums font-semibold text-[#111827]">
                        {item.wordCount} words
                      </span>
                      <span aria-hidden="true">·</span>
                      <span className="font-mono text-[11px]">{item.robotsDirective || 'index, follow'}</span>
                      {item.excludeAds && (
                        <>
                          <span aria-hidden="true">·</span>
                          <span className="font-semibold text-[#DC2626]">Ads Excluded</span>
                        </>
                      )}
                      {item.reviewed && (
                        <>
                          <span aria-hidden="true">·</span>
                          <span className="font-semibold text-[#15803D]">Human Reviewed</span>
                        </>
                      )}
                    </div>
                    <h3 className="text-sm font-bold text-[#111827] break-words">{item.title}</h3>
                    {item.sourceUrl && <a className="text-xs text-blue-700 underline" href={item.sourceUrl} target="_blank" rel="noopener noreferrer">
                      {item.directoryOnly ? 'Authority portal · verify the individual notice' : 'Open listed source'}
                    </a>}
                    {protection && !!item.holds?.length && <p className="text-xs text-amber-800">Ads held · {item.holds.join(' · ')}</p>}
                  </div>

                  <div className="flex flex-wrap items-center gap-2 shrink-0">
                    {item.readinessBucket === 'high_risk' ? (
                      <span className="text-[11px] font-semibold text-[#DC2626] flex items-center gap-1 whitespace-nowrap">
                        <ShieldAlert className="w-3.5 h-3.5" />
                        <span>High Risk</span>
                      </span>
                    ) : hasWarnings ? (
                      <span className="text-[11px] font-semibold text-[#B45309] flex items-center gap-1 whitespace-nowrap">
                        <AlertTriangle className="w-3.5 h-3.5 text-[#D97706]" />
                        <span>{item.warnings.length} flag(s)</span>
                      </span>
                    ) : (
                      <span className="text-[11px] font-semibold text-[#15803D] flex items-center gap-1 whitespace-nowrap">
                        <CheckCircle2 className="w-3.5 h-3.5 text-[#16A34A]" />
                        <span>Ready</span>
                      </span>
                    )}

                    {onEditPost && item.publicationStatus === 'published' && (
                      <button type="button" onClick={() => onEditPost(item.id)}
                        className="px-2.5 py-1 rounded-lg text-[11px] font-semibold bg-blue-50 border border-blue-200 text-blue-800">
                        Edit article &amp; source
                      </button>
                    )}
                    <button
                      type="button"
                      onClick={() => openSeoEditor(item)}
                      className="inline-flex items-center gap-1 px-2.5 py-1 bg-[#F8FAFC] hover:bg-[#EFF6FF] text-[#111827] border border-[#CBD5E1] rounded-lg text-[11px] font-semibold whitespace-nowrap cursor-pointer"
                    >
                      <Edit3 className="w-3 h-3" />
                      <span>Edit SEO</span>
                    </button>

                    <button
                      type="button"
                      disabled={isBusy || (protection && !!item.holds?.length)}
                      onClick={() =>
                        updatePageControl(
                          item.id,
                          { excludeAds: !item.excludeAds },
                          item.excludeAds
                            ? `Re-enabled AdSense eligibility on "${item.title}".`
                            : `Excluded "${item.title}" from AdSense ad loading.`
                        )
                      }
                      className={`inline-flex items-center gap-1 px-2.5 py-1 border rounded-lg text-[11px] font-semibold whitespace-nowrap cursor-pointer disabled:opacity-50 ${
                        item.excludeAds
                          ? 'bg-red-50 border-red-200 text-[#DC2626]'
                          : 'bg-[#F8FAFC] hover:bg-red-50 border-[#CBD5E1] text-[#334155]'
                      }`}
                    >
                      <Ban className="w-3 h-3" />
                      <span>{protection && item.holds?.length ? 'Ads held' : item.excludeAds ? 'Allow Ads' : 'Exclude Ads'}</span>
                    </button>

                    <button
                      type="button"
                      disabled={isBusy}
                      onClick={() =>
                        updatePageControl(
                          item.id,
                          { reviewed: !item.reviewed },
                          item.reviewed
                            ? `Removed manual review stamp on "${item.title}".`
                            : `Marked "${item.title}" as manually reviewed.`
                        )
                      }
                      className={`inline-flex items-center gap-1 px-2.5 py-1 border rounded-lg text-[11px] font-semibold whitespace-nowrap cursor-pointer disabled:opacity-50 ${
                        item.reviewed
                          ? 'bg-emerald-50 border-emerald-200 text-[#15803D]'
                          : 'bg-[#F8FAFC] hover:bg-emerald-50 border-[#CBD5E1] text-[#334155]'
                      }`}
                    >
                      <CheckCircle2 className="w-3 h-3" />
                      <span>{item.reviewed ? 'Reviewed' : 'Mark Reviewed'}</span>
                    </button>

                    <a
                      href={`/post/${encodeURIComponent(item.id)}`}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1 px-2.5 py-1 bg-[#F8FAFC] hover:bg-[#EFF6FF] text-[#2563EB] border border-[#CBD5E1] rounded-lg text-[11px] font-semibold whitespace-nowrap"
                    >
                      <ExternalLink className="w-3 h-3" />
                      <span>View</span>
                    </a>
                  </div>
                </div>

                {hasWarnings && (
                  <p className="text-xs text-[#B45309]">
                    Review notes: {item.warnings.join(' · ')}
                  </p>
                )}

                <div className="bg-[#F8FAFC] border border-[#E2E8F0] rounded-xl p-3 space-y-1.5 text-xs">
                  <div>
                    <span className="font-semibold text-[#475569]">
                      Effective &lt;title&gt; ({item.seoTitlePreview.length} chars):{' '}
                    </span>
                    <span className="text-[#1D4ED8] font-medium">{item.seoTitlePreview}</span>
                  </div>
                  <div>
                    <span className="font-semibold text-[#475569]">
                      Meta description ({item.seoDescriptionPreview.length} chars):{' '}
                    </span>
                    <span className="text-[#475569]">{item.seoDescriptionPreview}</span>
                  </div>
                </div>
              </article>
            );
          })
        )}
      </div>
    </div>
  );
}
