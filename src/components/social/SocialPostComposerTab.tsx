import React, { useEffect, useMemo, useState } from 'react';
import {
  AlertTriangle,
  CalendarClock,
  CheckCircle2,
  Copy,
  Globe,
  Image as ImageIcon,
  Loader2,
  RefreshCw,
  Save,
  Send,
  Sparkles,
} from 'lucide-react';
import {
  EligibleArticleDto,
  LANGUAGE_LABELS,
  PublicSocialAccount,
  STYLE_LABELS,
  SocialCaptionLanguage,
  SocialCaptionStyle,
  SocialPublishFormat,
  SocialSettingsDto,
  socialApiRequest,
} from './socialTypes';

interface Props {
  adminToken: string;
  accounts: PublicSocialAccount[];
  settings: SocialSettingsDto;
  onRefresh: () => Promise<void>;
  onPostQueued: () => void;
}

export default function SocialPostComposerTab({
  adminToken,
  accounts,
  settings,
  onRefresh,
  onPostQueued,
}: Props) {
  const activeAccounts = useMemo(() => accounts.filter((a) => a.status === 'active'), [accounts]);

  const [articles, setArticles] = useState<EligibleArticleDto[]>([]);
  const [loadingArticles, setLoadingArticles] = useState(true);
  const [articleSearch, setArticleSearch] = useState('');
  const [selectedArticleId, setSelectedArticleId] = useState('');
  const [selectedAccountId, setSelectedAccountId] = useState(activeAccounts[0]?.id || '');

  const [language, setLanguage] = useState<SocialCaptionLanguage>(settings.defaultLanguage || 'en');
  const [style, setStyle] = useState<SocialCaptionStyle>(settings.defaultStyle || 'professional');
  const [format, setFormat] = useState<SocialPublishFormat>(settings.defaultPublishFormat || 'link');

  const [captionText, setCaptionText] = useState('');
  const [generating, setGenerating] = useState(false);
  const [factsConflict, setFactsConflict] = useState(false);
  const [conflictReason, setConflictReason] = useState<string | undefined>();
  const [captionSource, setCaptionSource] = useState<'ai' | 'template' | 'manual'>('manual');
  const [copied, setCopied] = useState(false);

  const [schedulePreset, setSchedulePreset] = useState<'now' | '5m' | '15m' | '30m' | 'custom'>('now');
  const [customIstDateTime, setCustomIstDateTime] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [feedback, setFeedback] = useState<{ type: 'success' | 'error'; text: string } | null>(null);

  useEffect(() => {
    if (!selectedAccountId && activeAccounts[0]) {
      setSelectedAccountId(activeAccounts[0].id);
    }
  }, [activeAccounts, selectedAccountId]);

  useEffect(() => {
    let mounted = true;
    (async () => {
      setLoadingArticles(true);
      try {
        const res = await socialApiRequest<{ articles: EligibleArticleDto[] }>(adminToken, '/articles/eligible');
        if (!mounted) return;
        setArticles(res.articles || []);
        if (res.articles?.[0] && !selectedArticleId) {
          setSelectedArticleId(res.articles[0].id);
        }
      } catch (err: any) {
        if (mounted) {
          setFeedback({ type: 'error', text: err?.message || 'Failed to load published articles.' });
        }
      } finally {
        if (mounted) setLoadingArticles(false);
      }
    })();
    return () => {
      mounted = false;
    };
  }, [adminToken]);

  const filteredArticles = useMemo(() => {
    const q = articleSearch.trim().toLowerCase();
    if (!q) return articles;
    return articles.filter(
      (a) =>
        a.title.toLowerCase().includes(q) ||
        a.id.toLowerCase().includes(q) ||
        a.category.toLowerCase().includes(q)
    );
  }, [articles, articleSearch]);

  const selectedArticle = useMemo(
    () => articles.find((a) => a.id === selectedArticleId) || null,
    [articles, selectedArticleId]
  );
  const selectedAccount = useMemo(
    () => activeAccounts.find((a) => a.id === selectedAccountId) || activeAccounts[0] || null,
    [activeAccounts, selectedAccountId]
  );

  const handleGenerateCaption = async (useAi: boolean) => {
    if (!selectedArticle) return;
    setGenerating(true);
    setFeedback(null);
    try {
      const res = await socialApiRequest<{
        captionText: string;
        captionSource: 'ai' | 'template';
        factsConflict?: boolean;
        conflictReason?: string;
      }>(adminToken, '/captions/generate', {
        method: 'POST',
        body: {
          articleId: selectedArticle.id,
          language,
          style,
          useAi,
        },
      });
      setCaptionText(res.captionText || '');
      setCaptionSource(res.captionSource);
      setFactsConflict(Boolean(res.factsConflict));
      setConflictReason(res.conflictReason);
    } catch (err: any) {
      setFeedback({ type: 'error', text: err?.message || 'Caption generation failed.' });
    } finally {
      setGenerating(false);
    }
  };

  const resolveScheduleIso = (): string | undefined => {
    if (schedulePreset === 'now') return undefined;
    if (schedulePreset === '5m') return new Date(Date.now() + 5 * 60_000).toISOString();
    if (schedulePreset === '15m') return new Date(Date.now() + 15 * 60_000).toISOString();
    if (schedulePreset === '30m') return new Date(Date.now() + 30 * 60_000).toISOString();
    if (schedulePreset === 'custom' && customIstDateTime) {
      // Interpret datetime-local input explicitly as IST (+05:30)
      const parsed = Date.parse(`${customIstDateTime}:00+05:30`);
      if (!Number.isNaN(parsed)) return new Date(parsed).toISOString();
    }
    return undefined;
  };

  const handleComposeSubmit = async (mode: 'draft' | 'schedule' | 'publish_now') => {
    if (!selectedArticle) {
      setFeedback({ type: 'error', text: 'Select a verified published article first.' });
      return;
    }
    if (!selectedAccount) {
      setFeedback({ type: 'error', text: 'Connect an active Facebook Page first.' });
      return;
    }
    if (!captionText.trim()) {
      setFeedback({ type: 'error', text: 'Enter or generate a Facebook post caption before continuing.' });
      return;
    }

    if (mode === 'schedule' && schedulePreset === 'custom' && !customIstDateTime) {
      setFeedback({ type: 'error', text: 'Choose a valid custom IST date and time.' });
      return;
    }

    setSubmitting(true);
    setFeedback(null);
    try {
      const res = await socialApiRequest<{
        job: any;
        publishResult?: { published?: boolean; externalPostId?: string; dryRun?: boolean; error?: string };
      }>(adminToken, '/compose', {
        method: 'POST',
        body: {
          articleId: selectedArticle.id,
          accountId: selectedAccount.id,
          format,
          captionText: captionText.trim(),
          captionLanguage: language,
          captionStyle: style,
          mode,
          scheduledForIso: mode === 'schedule' ? resolveScheduleIso() : undefined,
        },
      });

      await onRefresh();
      if (mode === 'publish_now') {
        const pr = res.publishResult;
        if (pr?.published) {
          setFeedback({
            type: 'success',
            text: pr.dryRun
              ? `Dry-Run simulated Facebook publish (${pr.externalPostId}). Live Facebook Page untouched.`
              : `Published directly to ${selectedAccount.accountName} (Post ID: ${pr.externalPostId}).`,
          });
        } else {
          setFeedback({
            type: 'error',
            text: pr?.error || 'Immediate publish queued or failed — check Scheduled / Failed Posts tab.',
          });
        }
      } else if (mode === 'schedule') {
        setFeedback({ type: 'success', text: 'Post scheduled in Queue. View it under Scheduled Posts.' });
        onPostQueued();
      } else {
        setFeedback({ type: 'success', text: 'Saved as Pending Approval draft in Queue.' });
      }
    } catch (err: any) {
      setFeedback({ type: 'error', text: err?.message || 'Failed to compose social post.' });
    } finally {
      setSubmitting(false);
    }
  };

  const handleCopyCaption = async () => {
    try {
      await navigator.clipboard.writeText(captionText);
      setCopied(true);
      setTimeout(() => setCopied(false), 1800);
    } catch {}
  };

  return (
    <div className="grid grid-cols-1 xl:grid-cols-12 gap-6">
      {/* Left Editor Column */}
      <div className="xl:col-span-7 space-y-5">
        {feedback && (
          <div
            className={`p-3.5 rounded-2xl border text-xs font-medium flex items-center justify-between gap-2 ${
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

        <div className="bg-white border border-[#E2E8F0] rounded-2xl p-5 space-y-4">
          <div className="flex items-center justify-between">
            <h3 className="text-sm font-bold text-[#111827]">1. Select Article & Target Page</h3>
            <span className="text-[11px] text-[#64748B]">{articles.length} verified live articles</span>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-semibold text-[#111827] mb-1">Filter Articles</label>
              <input
                type="text"
                value={articleSearch}
                onChange={(e) => setArticleSearch(e.target.value)}
                placeholder="Search title, category, or slug..."
                className="w-full px-3 py-2 bg-[#F6F8FC] border border-[#E2E8F0] rounded-xl text-xs focus:outline-none focus:border-[#2563EB]"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-[#111827] mb-1">Target Facebook Page</label>
              <select
                value={selectedAccountId}
                onChange={(e) => setSelectedAccountId(e.target.value)}
                className="w-full px-3 py-2 bg-[#F6F8FC] border border-[#E2E8F0] rounded-xl text-xs focus:outline-none focus:border-[#2563EB]"
              >
                {activeAccounts.length === 0 ? (
                  <option value="">No active Facebook Page connected</option>
                ) : (
                  activeAccounts.map((a) => (
                    <option key={a.id} value={a.id}>
                      {a.accountName} (ID: {a.accountId})
                    </option>
                  ))
                )}
              </select>
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold text-[#111827] mb-1">Published Website Article</label>
            {loadingArticles ? (
              <div className="h-9 bg-slate-100 animate-pulse rounded-xl" />
            ) : (
              <select
                value={selectedArticleId}
                onChange={(e) => setSelectedArticleId(e.target.value)}
                className="w-full px-3 py-2.5 bg-[#F6F8FC] border border-[#E2E8F0] rounded-xl text-xs font-medium text-[#111827] focus:outline-none focus:border-[#2563EB]"
              >
                {filteredArticles.map((a) => (
                  <option key={a.id} value={a.id}>
                    [{a.category.toUpperCase()}] {a.title}
                  </option>
                ))}
              </select>
            )}
          </div>
        </div>

        {/* AI Caption Generator Controls */}
        <div className="bg-white border border-[#E2E8F0] rounded-2xl p-5 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h3 className="text-sm font-bold text-[#111827]">2. Post Format & AI Caption Studio</h3>
            <div className="flex items-center gap-2">
              <button
                type="button"
                disabled={generating || !selectedArticle}
                onClick={() => handleGenerateCaption(false)}
                className="px-3 py-1.5 bg-slate-100 hover:bg-slate-200 text-[#111827] text-xs font-semibold rounded-xl cursor-pointer disabled:opacity-50"
              >
                Use Template
              </button>
              <button
                type="button"
                disabled={generating || !selectedArticle}
                onClick={() => handleGenerateCaption(true)}
                className="px-3.5 py-1.5 bg-[#2563EB] hover:bg-blue-700 text-white text-xs font-semibold rounded-xl flex items-center gap-1.5 cursor-pointer disabled:opacity-50"
              >
                {generating ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Sparkles className="w-3.5 h-3.5" />}
                <span>{captionText ? 'Regenerate AI Caption' : 'Generate AI Caption'}</span>
              </button>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div>
              <label className="block text-xs font-semibold text-[#111827] mb-1">Language</label>
              <select
                value={language}
                onChange={(e) => setLanguage(e.target.value as SocialCaptionLanguage)}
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
              <label className="block text-xs font-semibold text-[#111827] mb-1">Caption Style</label>
              <select
                value={style}
                onChange={(e) => setStyle(e.target.value as SocialCaptionStyle)}
                className="w-full px-3 py-2 bg-[#F6F8FC] border border-[#E2E8F0] rounded-xl text-xs"
              >
                {Object.entries(STYLE_LABELS).map(([k, v]) => (
                  <option key={k} value={k}>
                    {v}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-xs font-semibold text-[#111827] mb-1">Post Format</label>
              <select
                value={format}
                onChange={(e) => setFormat(e.target.value as SocialPublishFormat)}
                className="w-full px-3 py-2 bg-[#F6F8FC] border border-[#E2E8F0] rounded-xl text-xs"
              >
                <option value="link">Website Link Post (1200×630 OG Preview)</option>
                <option value="image">Image Post with Caption</option>
              </select>
            </div>
          </div>

          {factsConflict && (
            <div className="p-3 bg-amber-50 border border-amber-200 rounded-xl text-xs text-amber-900 flex items-start gap-2">
              <AlertTriangle className="w-4 h-4 text-amber-600 shrink-0 mt-0.5" />
              <div>
                <p className="font-bold">Factual Verification Flagged</p>
                <p>{conflictReason || 'Please verify numbers, dates, and URLs in the generated caption before publishing.'}</p>
              </div>
            </div>
          )}

          <div>
            <div className="flex items-center justify-between mb-1">
              <label className="text-xs font-semibold text-[#111827]">
                Facebook Caption ({captionSource.toUpperCase()})
              </label>
              <div className="flex items-center gap-3">
                <span className="text-[11px] text-[#64748B] tabular-nums">{captionText.length} chars</span>
                <button
                  type="button"
                  disabled={!captionText}
                  onClick={handleCopyCaption}
                  className="text-[11px] font-semibold text-[#2563EB] hover:underline flex items-center gap-1 cursor-pointer disabled:opacity-40"
                >
                  <Copy className="w-3 h-3" />
                  <span>{copied ? 'Copied' : 'Copy Caption'}</span>
                </button>
              </div>
            </div>
            <textarea
              rows={7}
              value={captionText}
              onChange={(e) => {
                setCaptionText(e.target.value);
                setFactsConflict(false);
              }}
              placeholder="Click 'Generate AI Caption' or write your Facebook announcement here..."
              className="w-full p-3.5 bg-[#F6F8FC] border border-[#E2E8F0] rounded-xl text-xs leading-relaxed text-[#111827] focus:outline-none focus:border-[#2563EB]"
            />
          </div>

          {/* Schedule & Publish Actions */}
          <div className="pt-2 border-t border-[#E2E8F0] space-y-3">
            <div className="flex flex-wrap items-center gap-2">
              <span className="text-xs font-semibold text-[#111827] flex items-center gap-1.5 mr-1">
                <CalendarClock className="w-3.5 h-3.5 text-[#2563EB]" /> Schedule Timing:
              </span>
              {[
                { id: 'now', label: 'Immediate' },
                { id: '5m', label: '+5 min' },
                { id: '15m', label: '+15 min' },
                { id: '30m', label: '+30 min' },
                { id: 'custom', label: 'Custom IST' },
              ].map((opt) => (
                <button
                  key={opt.id}
                  type="button"
                  onClick={() => setSchedulePreset(opt.id as any)}
                  className={`px-2.5 py-1 rounded-lg text-[11px] font-semibold border cursor-pointer transition-colors ${
                    schedulePreset === opt.id
                      ? 'bg-[#2563EB] text-white border-[#2563EB]'
                      : 'bg-white text-[#475569] border-[#E2E8F0] hover:bg-slate-50'
                  }`}
                >
                  {opt.label}
                </button>
              ))}
            </div>

            {schedulePreset === 'custom' && (
              <div className="max-w-xs">
                <label className="block text-[11px] font-semibold text-[#64748B] mb-1">
                  Custom IST Date & Time
                </label>
                <input
                  type="datetime-local"
                  value={customIstDateTime}
                  onChange={(e) => setCustomIstDateTime(e.target.value)}
                  className="w-full px-3 py-2 bg-[#F6F8FC] border border-[#E2E8F0] rounded-xl text-xs"
                />
              </div>
            )}

            <div className="flex flex-wrap items-center justify-end gap-2.5 pt-2">
              <button
                type="button"
                disabled={submitting}
                onClick={() => handleComposeSubmit('draft')}
                className="px-4 py-2 bg-slate-100 hover:bg-slate-200 text-[#111827] text-xs font-semibold rounded-xl flex items-center gap-1.5 cursor-pointer disabled:opacity-50"
              >
                <Save className="w-3.5 h-3.5" />
                <span>Save Draft</span>
              </button>

              <button
                type="button"
                disabled={submitting}
                onClick={() => handleComposeSubmit('schedule')}
                className="px-4 py-2 bg-[#0B1F3A] hover:bg-slate-900 text-white text-xs font-semibold rounded-xl flex items-center gap-1.5 cursor-pointer disabled:opacity-50"
              >
                <RefreshCw className="w-3.5 h-3.5" />
                <span>Schedule Post</span>
              </button>

              <button
                type="button"
                disabled={submitting}
                onClick={() => handleComposeSubmit('publish_now')}
                className="px-4 py-2 bg-[#2563EB] hover:bg-blue-700 text-white text-xs font-semibold rounded-xl flex items-center gap-1.5 cursor-pointer disabled:opacity-50"
              >
                {submitting ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Send className="w-3.5 h-3.5" />}
                <span>{settings.dryRunMode ? 'Approve & Simulate Publish' : 'Approve & Publish Now'}</span>
              </button>
            </div>
          </div>
        </div>
      </div>

      {/* Right Column: Live Facebook Post Preview Card */}
      <div className="xl:col-span-5 space-y-4">
        <div className="bg-white border border-[#E2E8F0] rounded-2xl p-5 space-y-4 sticky top-4">
          <div className="flex items-center justify-between">
            <h3 className="text-sm font-bold text-[#111827]">Live Facebook Post Preview</h3>
            <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-[#64748B]">
              {format === 'image' ? <ImageIcon className="w-3.5 h-3.5" /> : <Globe className="w-3.5 h-3.5" />}
              {format === 'image' ? 'Photo Post' : '1200×630 Link Preview'}
            </span>
          </div>

          <div className="border border-[#E2E8F0] rounded-2xl overflow-hidden bg-white shadow-2xs">
            {/* Simulated Facebook Page Header */}
            <div className="p-3.5 flex items-center gap-2.5">
              {selectedAccount?.avatarUrl ? (
                <img src={selectedAccount.avatarUrl} alt="" className="w-9 h-9 rounded-full object-cover" />
              ) : (
                <div className="w-9 h-9 rounded-full bg-[#2563EB] text-white flex items-center justify-center font-bold text-xs">
                  CD
                </div>
              )}
              <div>
                <p className="text-xs font-bold text-[#111827]">
                  {selectedAccount?.accountName || 'CSC DOST Official Page'}
                </p>
                <p className="text-[11px] text-[#64748B]">Just now · Public</p>
              </div>
            </div>

            {/* Caption Body */}
            <div className="px-3.5 pb-3 text-xs text-[#111827] whitespace-pre-wrap leading-relaxed break-words">
              {captionText.trim() || 'Your formatted Facebook caption preview will appear here...'}
            </div>

            {/* Image / Link OG Card */}
            {selectedArticle && (
              <div className="border-t border-[#E2E8F0] bg-[#F8FAFC]">
                <div className="aspect-[1200/630] w-full bg-slate-100 overflow-hidden">
                  <img
                    src={selectedArticle.featuredImageUrl}
                    alt={selectedArticle.title}
                    className="w-full h-full object-cover"
                    loading="lazy"
                  />
                </div>
                {format === 'link' && (
                  <div className="p-3 space-y-0.5 border-t border-[#E2E8F0]">
                    <p className="text-[10px] font-semibold uppercase tracking-wider text-[#64748B]">
                      CSCDOST.COM
                    </p>
                    <p className="text-xs font-bold text-[#111827] line-clamp-2">{selectedArticle.title}</p>
                    {selectedArticle.shortInfo && (
                      <p className="text-[11px] text-[#64748B] line-clamp-1">{selectedArticle.shortInfo}</p>
                    )}
                  </div>
                )}
              </div>
            )}
          </div>

          {selectedArticle && (
            <div className="p-3 bg-[#F6F8FC] border border-[#E2E8F0] rounded-xl space-y-1 text-[11px] text-[#64748B]">
              <p className="truncate">
                <strong className="text-[#111827]">Share URL:</strong> {selectedArticle.shareUrl}
              </p>
              <p className="truncate">
                <strong className="text-[#111827]">Image Asset:</strong> {selectedArticle.featuredImageUrl}
              </p>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
