import React, { useEffect, useMemo, useState } from 'react';
import {
  AlertTriangle,
  CheckCircle2,
  ExternalLink,
  RefreshCw,
  Search
} from 'lucide-react';

interface AdsenseSeoItem {
  id: string;
  title: string;
  category: string;
  publicationStatus: string;
  wordCount: number;
  copiedWarning: boolean;
  seoTitlePreview: string;
  seoDescriptionPreview: string;
  updatedAt?: string;
  warnings: string[];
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
  adminToken?: string;
}

function formatBytes(bytes: number): string {
  if (!bytes || bytes <= 0) return '0 B';
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
}

export default function AdminAdsenseSeoTab({ adminToken }: AdminAdsenseSeoTabProps) {
  const [items, setItems] = useState<AdsenseSeoItem[]>([]);
  const [sourceWarnings, setSourceWarnings] = useState<SourceWarningItem[]>([]);
  const [dbJsonBytes, setDbJsonBytes] = useState<number>(0);
  const [loading, setLoading] = useState<boolean>(true);
  const [error, setError] = useState<string | null>(null);
  const [searchQuery, setSearchQuery] = useState<string>('');
  const [filterMode, setFilterMode] = useState<'all' | 'warnings' | 'thin' | 'copied'>('all');

  const getAuthHeaders = (): Record<string, string> => {
    const token =
      adminToken ||
      (typeof window !== 'undefined' ? window.sessionStorage.getItem('csc_admin_token') || '' : '');
    if (!token) return {};
    return {
      Authorization: `Bearer ${token}`,
      'x-admin-token': token
    };
  };

  const fetchReport = async () => {
    setLoading(true);
    try {
      const res = await fetch('/api/staff/adsense-seo', {
        cache: 'no-store',
        headers: getAuthHeaders()
      });
      const data = await res.json();
      if (!res.ok || !data?.success) {
        throw new Error(data?.error || `HTTP ${res.status}`);
      }
      setItems(Array.isArray(data.items) ? data.items : []);
      setSourceWarnings(Array.isArray(data.sourceWarnings) ? data.sourceWarnings : []);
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

  const flaggedCount = useMemo(
    () => items.filter((item) => item.warnings && item.warnings.length > 0).length,
    [items]
  );

  const filteredItems = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return items.filter((item) => {
      if (filterMode === 'warnings' && item.warnings.length === 0) return false;
      if (filterMode === 'thin' && item.wordCount >= 250) return false;
      if (filterMode === 'copied' && !item.copiedWarning) return false;
      if (!q) return true;
      return (
        item.title.toLowerCase().includes(q) ||
        item.id.toLowerCase().includes(q) ||
        item.category.toLowerCase().includes(q) ||
        item.seoTitlePreview.toLowerCase().includes(q)
      );
    });
  }, [items, searchQuery, filterMode]);

  return (
    <div className="space-y-4">
      <div className="bg-white border border-[#E2E8F0] rounded-2xl p-4 sm:p-5 space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <h2 className="text-base font-bold text-[#111827]">
              AdSense Content Originality &amp; SEO Screening
            </h2>
            <p className="text-xs text-[#64748B] mt-0.5">
              Screening flags help prioritize human editorial review for original commentary, effective title/meta previews, and source monitor health. AdSense loads only on eligible public homepage and post routes.
            </p>
          </div>
          <button
            type="button"
            onClick={fetchReport}
            disabled={loading}
            className="inline-flex items-center gap-1.5 px-3 py-2 bg-[#F8FAFC] hover:bg-[#EFF6FF] text-[#111827] border border-[#CBD5E1] text-xs font-semibold rounded-xl transition-colors cursor-pointer shrink-0 whitespace-nowrap"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} />
            <span>Rescan Screening</span>
          </button>
        </div>

        {/* Summary KPI Strip */}
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
          <div className="p-3 rounded-xl border border-[#E2E8F0] bg-[#F8FAFC]">
            <span className="text-[11px] font-medium text-[#64748B] block">Indexed / Catalog Posts</span>
            <span className="text-lg font-bold font-mono tabular-nums text-[#111827] mt-1 block">
              {items.length}
            </span>
          </div>
          <div className="p-3 rounded-xl border border-[#E2E8F0] bg-[#F8FAFC]">
            <span className="text-[11px] font-medium text-[#64748B] block">Items Flagged for Review</span>
            <span
              className={`text-lg font-bold font-mono tabular-nums mt-1 block ${
                flaggedCount > 0 ? 'text-[#D97706]' : 'text-[#16A34A]'
              }`}
            >
              {flaggedCount}
            </span>
          </div>
          <div className="p-3 rounded-xl border border-[#E2E8F0] bg-[#F8FAFC]">
            <span className="text-[11px] font-medium text-[#64748B] block">Recent Source Warnings</span>
            <span
              className={`text-lg font-bold font-mono tabular-nums mt-1 block ${
                sourceWarnings.length > 0 ? 'text-[#DC2626]' : 'text-[#111827]'
              }`}
            >
              {sourceWarnings.length}
            </span>
          </div>
          <div className="p-3 rounded-xl border border-[#E2E8F0] bg-[#F8FAFC]">
            <span className="text-[11px] font-medium text-[#64748B] block">Local DB JSON Footprint</span>
            <span className="text-lg font-bold font-mono tabular-nums text-[#111827] mt-1 block">
              {formatBytes(dbJsonBytes)}
            </span>
          </div>
        </div>

        {/* Source Health Warnings */}
        {sourceWarnings.length > 0 && (
          <div className="p-3.5 rounded-xl border border-amber-200 bg-amber-50/70 space-y-2">
            <div className="flex items-center gap-2 text-xs font-bold text-[#92400E]">
              <AlertTriangle className="w-4 h-4 text-[#D97706] shrink-0" />
              <span>Source &amp; Sync Warnings from Recent History ({sourceWarnings.length})</span>
            </div>
            <ul className="space-y-1 text-xs text-[#78350F] max-h-36 overflow-y-auto">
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
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pt-1">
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
          <div className="flex items-center gap-1.5 p-1 bg-[#F1F5F9] rounded-xl overflow-x-auto">
            {(
              [
                { id: 'all', label: `All (${items.length})` },
                { id: 'warnings', label: `Warnings (${flaggedCount})` },
                { id: 'thin', label: 'Thin (<250w)' },
                { id: 'copied', label: 'Copied Snippet' }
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

        {error && (
          <div className="p-3 rounded-xl border border-red-200 bg-red-50 text-xs text-[#DC2626] font-medium">
            {error}
          </div>
        )}
      </div>

      {/* Article Screening List */}
      <div className="bg-white border border-[#E2E8F0] rounded-2xl divide-y divide-[#E2E8F0]">
        {loading && items.length === 0 ? (
          <div className="p-8 text-center text-xs text-[#64748B]">Screening article metadata...</div>
        ) : filteredItems.length === 0 ? (
          <div className="p-8 text-center text-xs text-[#64748B]">
            No articles match the current search or warning filter.
          </div>
        ) : (
          filteredItems.map((item) => {
            const hasWarnings = item.warnings.length > 0;
            return (
              <article key={item.id} className="p-4 sm:p-5 space-y-2.5">
                <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-2">
                  <div className="space-y-1 min-w-0">
                    <div className="flex flex-wrap items-center gap-2 text-[11px] text-[#64748B]">
                      <span className="font-mono">{item.category}</span>
                      <span aria-hidden="true">·</span>
                      <span>{item.publicationStatus}</span>
                      <span aria-hidden="true">·</span>
                      <span className="font-mono tabular-nums font-semibold text-[#111827]">
                        {item.wordCount} words
                      </span>
                      {item.copiedWarning && (
                        <>
                          <span aria-hidden="true">·</span>
                          <span className="font-semibold text-[#DC2626]">Copied snippet check</span>
                        </>
                      )}
                    </div>
                    <h3 className="text-sm font-bold text-[#111827] break-words">{item.title}</h3>
                  </div>

                  <div className="flex items-center gap-2 shrink-0">
                    {hasWarnings ? (
                      <span className="text-[11px] font-semibold text-[#B45309] flex items-center gap-1 whitespace-nowrap">
                        <AlertTriangle className="w-3.5 h-3.5 text-[#D97706]" />
                        <span>{item.warnings.length} warning(s)</span>
                      </span>
                    ) : (
                      <span className="text-[11px] font-semibold text-[#15803D] flex items-center gap-1 whitespace-nowrap">
                        <CheckCircle2 className="w-3.5 h-3.5 text-[#16A34A]" />
                        <span>Clear</span>
                      </span>
                    )}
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
