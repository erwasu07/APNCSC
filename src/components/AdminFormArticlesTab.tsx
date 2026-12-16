import React, { useEffect, useState } from 'react';
import {
  AlertCircle,
  CheckCircle2,
  Download,
  ExternalLink,
  Eye,
  FileText,
  Globe,
  Image as ImageIcon,
  Link as LinkIcon,
  Plus,
  RefreshCw,
  Save,
  Trash2,
  Upload,
  Youtube,
} from 'lucide-react';
import type { FormArticleLinkItem, SarkariItem } from '../data/sarkariData';
import { notifySarkariPostsUpdated } from '../utils/postDataSync';
import { extractYouTubeVideoId } from './post/FormArticleView';

interface AdminFormArticlesTabProps {
  adminToken: string;
}

interface AdminFormArticleRecord {
  slug: string;
  item: SarkariItem;
  pdfExists: boolean;
  fileSizeFormatted: string;
  downloadClicks: number;
  lastDownloadedAt?: string;
}

function fileToBase64(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => {
      const result = String(reader.result || '');
      const base64 = result.includes(',') ? result.split(',')[1] : result;
      resolve(base64);
    };
    reader.onerror = () => reject(new Error('Failed to read file'));
    reader.readAsDataURL(file);
  });
}

export default function AdminFormArticlesTab({ adminToken }: AdminFormArticlesTabProps) {
  const [articles, setArticles] = useState<AdminFormArticleRecord[]>([]);
  const [selectedSlug, setSelectedSlug] = useState<string>('jk-ration-card-cbdc-form-2026-pdf-download');
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [uploadingPdf, setUploadingPdf] = useState(false);
  const [uploadingImage, setUploadingImage] = useState(false);
  const [feedback, setFeedback] = useState<{ type: 'success' | 'error'; text: string } | null>(null);

  // Editable form state
  const [title, setTitle] = useState('');
  const [seoTitle, setSeoTitle] = useState('');
  const [seoDescription, setSeoDescription] = useState('');
  const [publicationStatus, setPublicationStatus] = useState<'published' | 'draft'>('published');
  const [featuredImageUrl, setFeaturedImageUrl] = useState('');
  const [pdfUrl, setPdfUrl] = useState('');
  const [pdfFileName, setPdfFileName] = useState('');
  const [youtubeVideoUrl, setYoutubeVideoUrl] = useState('');
  const [introText, setIntroText] = useState('');
  const [whatIsCbdcText, setWhatIsCbdcText] = useState('');
  const [whoShouldFillText, setWhoShouldFillText] = useState('');
  const [howToFillText, setHowToFillText] = useState('');
  const [noticeLinesText, setNoticeLinesText] = useState('');
  const [importantLinks, setImportantLinks] = useState<FormArticleLinkItem[]>([]);

  const authHeaders = (extra: Record<string, string> = {}) => {
    const token =
      adminToken ||
      (typeof window !== 'undefined' ? window.sessionStorage.getItem('csc_admin_token') || '' : '');
    if (!token) {
      return { ...extra };
    }
    return {
      ...extra,
      Authorization: `Bearer ${token}`,
      'x-admin-token': token,
    };
  };

  const hydrateEditor = (record: AdminFormArticleRecord) => {
    const { item } = record;
    const cfg = item.formArticle!;
    setTitle(item.title || '');
    setSeoTitle(item.seoTitle || '');
    setSeoDescription(item.seoDescription || item.shortInfo || '');
    setPublicationStatus(item.publicationStatus === 'draft' ? 'draft' : 'published');
    setFeaturedImageUrl(cfg.featuredImageUrl || '');
    setPdfUrl(cfg.pdfUrl || '');
    setPdfFileName(cfg.pdfFileName || 'JK-AAY-PHH-CBDC-Form-2026.pdf');
    setYoutubeVideoUrl(cfg.youtubeVideoUrl || '');
    setIntroText((cfg.introParagraphs || []).join('\n\n'));
    setWhatIsCbdcText((cfg.whatIsCbdcParagraphs || []).join('\n\n'));
    setWhoShouldFillText((cfg.whoShouldFill || []).join('\n'));
    setHowToFillText((cfg.howToFillSteps || []).join('\n'));
    setNoticeLinesText((cfg.importantNoticeLines || []).join('\n'));
    setImportantLinks(Array.isArray(cfg.importantLinks) ? cfg.importantLinks : []);
  };

  const loadArticles = async () => {
    setLoading(true);
    setFeedback(null);
    try {
      const res = await fetch('/api/admin/form-articles', { headers: authHeaders() });
      const data = await res.json();
      if (!res.ok || !data?.success) {
        throw new Error(data?.message || 'Failed to load form articles');
      }
      const list: AdminFormArticleRecord[] = Array.isArray(data.articles) ? data.articles : [];
      setArticles(list);
      const current = list.find((a) => a.slug === selectedSlug) || list[0];
      if (current) {
        setSelectedSlug(current.slug);
        hydrateEditor(current);
      }
    } catch (err: any) {
      setFeedback({ type: 'error', text: err?.message || 'Could not load form articles.' });
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadArticles();
  }, []);

  const currentRecord = articles.find((a) => a.slug === selectedSlug) || articles[0];
  const previewYoutubeId = extractYouTubeVideoId(youtubeVideoUrl);

  const handleSave = async (nextPubStatus?: 'published' | 'draft') => {
    if (!currentRecord) return;
    setSaving(true);
    setFeedback(null);
    const targetStatus = nextPubStatus || publicationStatus;
    try {
      const payload = {
        title: title.trim(),
        seoTitle: seoTitle.trim(),
        seoDescription: seoDescription.trim(),
        publicationStatus: targetStatus,
        formArticle: {
          featuredImageUrl: featuredImageUrl.trim(),
          pdfUrl: pdfUrl.trim(),
          pdfFileName: pdfFileName.trim(),
          youtubeVideoUrl: youtubeVideoUrl.trim(),
          introParagraphs: introText
            .split(/\n{2,}/)
            .map((s) => s.trim())
            .filter(Boolean),
          whatIsCbdcParagraphs: whatIsCbdcText
            .split(/\n{2,}/)
            .map((s) => s.trim())
            .filter(Boolean),
          whoShouldFill: whoShouldFillText
            .split('\n')
            .map((s) => s.trim())
            .filter(Boolean),
          howToFillSteps: howToFillText
            .split('\n')
            .map((s) => s.trim())
            .filter(Boolean),
          importantNoticeLines: noticeLinesText
            .split('\n')
            .map((s) => s.trim())
            .filter(Boolean),
          importantLinks: importantLinks.filter((l) => l.label.trim() && l.url.trim()),
        },
      };

      const res = await fetch(`/api/admin/form-articles/${encodeURIComponent(currentRecord.slug)}`, {
        method: 'PUT',
        headers: authHeaders({ 'Content-Type': 'application/json' }),
        body: JSON.stringify(payload),
      });
      const data = await res.json();
      if (!res.ok || !data?.success) {
        throw new Error(data?.message || 'Failed to save changes');
      }

      setPublicationStatus(targetStatus);
      notifySarkariPostsUpdated();
      await loadArticles();
      setFeedback({
        type: 'success',
        text:
          nextPubStatus === 'draft'
            ? 'Article unpublished (set to draft and removed from sitemap).'
            : nextPubStatus === 'published'
            ? 'Article published live and included in sitemap.'
            : 'Article changes saved live.',
      });
    } catch (err: any) {
      setFeedback({ type: 'error', text: err?.message || 'Could not save changes.' });
    } finally {
      setSaving(false);
    }
  };

  const handleUploadPdf = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file || !currentRecord) return;
    if (!file.name.toLowerCase().endsWith('.pdf')) {
      setFeedback({ type: 'error', text: 'Please select a valid .pdf file.' });
      return;
    }
    setUploadingPdf(true);
    setFeedback(null);
    try {
      const base64 = await fileToBase64(file);
      const res = await fetch(
        `/api/admin/form-articles/${encodeURIComponent(currentRecord.slug)}/upload-pdf`,
        {
          method: 'POST',
          headers: authHeaders({ 'Content-Type': 'application/json' }),
          body: JSON.stringify({
            fileName: pdfFileName || file.name,
            contentBase64: base64,
          }),
        }
      );
      const data = await res.json();
      if (!res.ok || !data?.success) {
        throw new Error(data?.message || 'PDF upload failed');
      }
      setPdfUrl(data.pdfUrl);
      setPdfFileName(data.pdfFileName);
      notifySarkariPostsUpdated();
      await loadArticles();
      setFeedback({
        type: 'success',
        text: `PDF uploaded and replaced successfully (${data.fileSizeFormatted}).`,
      });
    } catch (err: any) {
      setFeedback({ type: 'error', text: err?.message || 'PDF upload failed.' });
    } finally {
      setUploadingPdf(false);
      e.target.value = '';
    }
  };

  const handleUploadImage = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file || !currentRecord) return;
    setUploadingImage(true);
    setFeedback(null);
    try {
      const base64 = await fileToBase64(file);
      const res = await fetch(
        `/api/admin/form-articles/${encodeURIComponent(currentRecord.slug)}/upload-image`,
        {
          method: 'POST',
          headers: authHeaders({ 'Content-Type': 'application/json' }),
          body: JSON.stringify({
            fileName: file.name,
            contentBase64: base64,
          }),
        }
      );
      const data = await res.json();
      if (!res.ok || !data?.success) {
        throw new Error(data?.message || 'Image upload failed');
      }
      setFeaturedImageUrl(data.featuredImageUrl);
      notifySarkariPostsUpdated();
      await loadArticles();
      setFeedback({ type: 'success', text: 'Featured banner image updated live.' });
    } catch (err: any) {
      setFeedback({ type: 'error', text: err?.message || 'Image upload failed.' });
    } finally {
      setUploadingImage(false);
      e.target.value = '';
    }
  };

  const updateLinkRow = (idx: number, patch: Partial<FormArticleLinkItem>) => {
    setImportantLinks((prev) => prev.map((row, i) => (i === idx ? { ...row, ...patch } : row)));
  };

  const removeLinkRow = (idx: number) => {
    setImportantLinks((prev) => prev.filter((_, i) => i !== idx));
  };

  const addLinkRow = () => {
    setImportantLinks((prev) => [
      ...prev,
      {
        id: `link_${Date.now()}`,
        label: '',
        buttonText: 'Visit Portal',
        url: 'https://',
        kind: 'external',
      },
    ]);
  };

  if (loading) {
    return (
      <div className="bg-white border border-[#E2E8F0] rounded-2xl p-8 text-center text-sm text-[#64748B]">
        Loading form articles and PDF status...
      </div>
    );
  }

  if (!currentRecord) {
    return (
      <div className="bg-white border border-[#E2E8F0] rounded-2xl p-8 text-center text-sm text-[#64748B]">
        No downloadable form articles found.
      </div>
    );
  }

  return (
    <div className="space-y-5">
      {/* Top Status & KPI Bar */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-3.5">
        <div className="bg-white border border-[#E2E8F0] rounded-2xl p-4">
          <div className="text-[11px] font-bold uppercase tracking-wider text-[#64748B]">
            Article Status
          </div>
          <div className="mt-1.5 flex items-center justify-between gap-2">
            <span
              className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg text-xs font-extrabold ${
                publicationStatus === 'published'
                  ? 'bg-emerald-50 text-emerald-700 border border-emerald-200'
                  : 'bg-amber-50 text-amber-800 border border-amber-200'
              }`}
            >
              <Globe className="w-3.5 h-3.5" />
              {publicationStatus === 'published' ? 'Published Live' : 'Unpublished Draft'}
            </span>
            <button
              type="button"
              disabled={saving}
              onClick={() =>
                handleSave(publicationStatus === 'published' ? 'draft' : 'published')
              }
              className={`px-3 py-1.5 rounded-lg text-xs font-bold cursor-pointer transition-colors ${
                publicationStatus === 'published'
                  ? 'bg-amber-100 hover:bg-amber-200 text-amber-900'
                  : 'bg-emerald-600 hover:bg-emerald-700 text-white'
              }`}
            >
              {publicationStatus === 'published' ? 'Unpublish' : 'Publish Live'}
            </button>
          </div>
        </div>

        <div className="bg-white border border-[#E2E8F0] rounded-2xl p-4">
          <div className="text-[11px] font-bold uppercase tracking-wider text-[#64748B]">
            Actual PDF Download Clicks
          </div>
          <div className="mt-1.5 flex items-baseline justify-between">
            <span className="text-2xl font-extrabold text-[#111827]">
              {currentRecord.downloadClicks.toLocaleString()}
            </span>
            <button
              type="button"
              onClick={loadArticles}
              className="text-xs font-semibold text-[#2563EB] hover:underline flex items-center gap-1 cursor-pointer bg-transparent border-0"
            >
              <RefreshCw className="w-3.5 h-3.5" />
              Refresh
            </button>
          </div>
          {currentRecord.lastDownloadedAt && (
            <div className="text-[11px] text-[#64748B] mt-1">
              Last click: {new Date(currentRecord.lastDownloadedAt).toLocaleString()}
            </div>
          )}
        </div>

        <div className="bg-white border border-[#E2E8F0] rounded-2xl p-4">
          <div className="text-[11px] font-bold uppercase tracking-wider text-[#64748B]">
            Stored PDF Verification
          </div>
          <div className="mt-1.5 flex items-center gap-2">
            {currentRecord.pdfExists ? (
              <span className="inline-flex items-center gap-1 text-xs font-bold text-emerald-700">
                <CheckCircle2 className="w-4 h-4 shrink-0" />
                Verified ({currentRecord.fileSizeFormatted})
              </span>
            ) : (
              <span className="inline-flex items-center gap-1 text-xs font-bold text-red-600">
                <AlertCircle className="w-4 h-4 shrink-0" />
                Missing — Upload PDF below
              </span>
            )}
          </div>
          <div className="text-[11px] text-[#64748B] mt-1 truncate">{pdfUrl}</div>
        </div>

        <div className="bg-white border border-[#E2E8F0] rounded-2xl p-4 flex flex-col justify-between">
          <div className="text-[11px] font-bold uppercase tracking-wider text-[#64748B]">
            Live Public URL
          </div>
          <div className="mt-2 flex items-center gap-2">
            <a
              href={`/post/${currentRecord.slug}`}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[#2563EB] hover:bg-blue-700 text-white text-xs font-bold no-underline"
            >
              <ExternalLink className="w-3.5 h-3.5" />
              Open Article
            </a>
            <a
              href={pdfUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-slate-100 hover:bg-slate-200 text-[#111827] text-xs font-bold no-underline"
            >
              <Eye className="w-3.5 h-3.5" />
              PDF
            </a>
          </div>
        </div>
      </div>

      {feedback && (
        <div
          className={`p-3.5 rounded-xl text-xs font-semibold flex items-center gap-2 ${
            feedback.type === 'success'
              ? 'bg-emerald-50 border border-emerald-200 text-emerald-800'
              : 'bg-red-50 border border-red-200 text-red-800'
          }`}
        >
          {feedback.type === 'success' ? (
            <CheckCircle2 className="w-4 h-4 shrink-0" />
          ) : (
            <AlertCircle className="w-4 h-4 shrink-0" />
          )}
          <span>{feedback.text}</span>
        </div>
      )}

      {/* Main Editor Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
        {/* Left 2 Columns: Title, Content, Links */}
        <div className="lg:col-span-2 space-y-5">
          {/* Title & SEO Card */}
          <div className="bg-white border border-[#E2E8F0] rounded-2xl p-5 space-y-4">
            <h3 className="text-sm font-extrabold text-[#111827] flex items-center gap-2 m-0">
              <FileText className="w-4 h-4 text-[#2563EB]" />
              Title &amp; SEO Metadata
            </h3>

            <div>
              <label className="block text-xs font-bold text-[#334155] mb-1">
                Article Title (H1)
              </label>
              <input
                type="text"
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                className="w-full px-3 py-2 rounded-xl border border-[#CBD5E1] text-sm font-medium text-[#111827]"
              />
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5">
              <div>
                <label className="block text-xs font-bold text-[#334155] mb-1">
                  SEO Title ({seoTitle.length} chars)
                </label>
                <input
                  type="text"
                  value={seoTitle}
                  onChange={(e) => setSeoTitle(e.target.value)}
                  className="w-full px-3 py-2 rounded-xl border border-[#CBD5E1] text-xs font-medium text-[#111827]"
                />
              </div>
              <div>
                <label className="block text-xs font-bold text-[#334155] mb-1">
                  Meta Description ({seoDescription.length} chars)
                </label>
                <input
                  type="text"
                  value={seoDescription}
                  onChange={(e) => setSeoDescription(e.target.value)}
                  className="w-full px-3 py-2 rounded-xl border border-[#CBD5E1] text-xs font-medium text-[#111827]"
                />
              </div>
            </div>
          </div>

          {/* Article Content Card */}
          <div className="bg-white border border-[#E2E8F0] rounded-2xl p-5 space-y-4">
            <h3 className="text-sm font-extrabold text-[#111827] m-0">Article Content Sections</h3>

            <div>
              <label className="block text-xs font-bold text-[#334155] mb-1">
                Introduction (separate paragraphs with a blank line)
              </label>
              <textarea
                rows={4}
                value={introText}
                onChange={(e) => setIntroText(e.target.value)}
                className="w-full px-3 py-2 rounded-xl border border-[#CBD5E1] text-xs text-[#111827] leading-relaxed"
              />
            </div>

            <div>
              <label className="block text-xs font-bold text-[#334155] mb-1">
                What is CBDC? (separate paragraphs with a blank line)
              </label>
              <textarea
                rows={4}
                value={whatIsCbdcText}
                onChange={(e) => setWhatIsCbdcText(e.target.value)}
                className="w-full px-3 py-2 rounded-xl border border-[#CBD5E1] text-xs text-[#111827] leading-relaxed"
              />
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5">
              <div>
                <label className="block text-xs font-bold text-[#334155] mb-1">
                  Who Should Fill Out This Form? (one point per line)
                </label>
                <textarea
                  rows={5}
                  value={whoShouldFillText}
                  onChange={(e) => setWhoShouldFillText(e.target.value)}
                  className="w-full px-3 py-2 rounded-xl border border-[#CBD5E1] text-xs text-[#111827] leading-relaxed"
                />
              </div>
              <div>
                <label className="block text-xs font-bold text-[#334155] mb-1">
                  Important Notice Box (one advisory per line)
                </label>
                <textarea
                  rows={5}
                  value={noticeLinesText}
                  onChange={(e) => setNoticeLinesText(e.target.value)}
                  className="w-full px-3 py-2 rounded-xl border border-[#CBD5E1] text-xs text-[#111827] leading-relaxed"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-bold text-[#334155] mb-1">
                How to Fill Steps (one step per line)
              </label>
              <textarea
                rows={6}
                value={howToFillText}
                onChange={(e) => setHowToFillText(e.target.value)}
                className="w-full px-3 py-2 rounded-xl border border-[#CBD5E1] text-xs text-[#111827] leading-relaxed"
              />
            </div>
          </div>

          {/* Important Links Editor */}
          <div className="bg-white border border-[#E2E8F0] rounded-2xl p-5 space-y-3.5">
            <div className="flex items-center justify-between">
              <h3 className="text-sm font-extrabold text-[#111827] flex items-center gap-2 m-0">
                <LinkIcon className="w-4 h-4 text-[#2563EB]" />
                Important Links Table
              </h3>
              <button
                type="button"
                onClick={addLinkRow}
                className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-[#EEF2FF] hover:bg-blue-100 text-[#2563EB] text-xs font-bold cursor-pointer border-0"
              >
                <Plus className="w-3.5 h-3.5" />
                Add Link
              </button>
            </div>

            <div className="space-y-2.5">
              {importantLinks.map((row, idx) => (
                <div
                  key={row.id || idx}
                  className="grid grid-cols-1 sm:grid-cols-12 gap-2 items-center p-2.5 rounded-xl bg-[#F8FAFC] border border-[#E2E8F0]"
                >
                  <input
                    type="text"
                    placeholder="Label"
                    value={row.label}
                    onChange={(e) => updateLinkRow(idx, { label: e.target.value })}
                    className="sm:col-span-3 px-2.5 py-1.5 rounded-lg border border-[#CBD5E1] bg-white text-xs font-semibold"
                  />
                  <input
                    type="text"
                    placeholder="Button text"
                    value={row.buttonText}
                    onChange={(e) => updateLinkRow(idx, { buttonText: e.target.value })}
                    className="sm:col-span-3 px-2.5 py-1.5 rounded-lg border border-[#CBD5E1] bg-white text-xs"
                  />
                  <input
                    type="text"
                    placeholder="https://... or /downloads/..."
                    value={row.url}
                    onChange={(e) => updateLinkRow(idx, { url: e.target.value })}
                    className="sm:col-span-5 px-2.5 py-1.5 rounded-lg border border-[#CBD5E1] bg-white text-xs"
                  />
                  <button
                    type="button"
                    onClick={() => removeLinkRow(idx)}
                    aria-label="Remove link"
                    className="sm:col-span-1 p-1.5 rounded-lg text-red-600 hover:bg-red-50 cursor-pointer border-0 bg-transparent flex items-center justify-center"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              ))}
            </div>
          </div>
        </div>

        {/* Right Column: PDF Upload, Featured Image, YouTube Video, Save Button */}
        <div className="space-y-5">
          {/* PDF Upload & Replacement Card */}
          <div className="bg-white border border-[#E2E8F0] rounded-2xl p-5 space-y-3.5">
            <h3 className="text-sm font-extrabold text-[#111827] flex items-center gap-2 m-0">
              <Download className="w-4 h-4 text-[#0F9D6B]" />
              Upload &amp; Replace PDF File
            </h3>
            <p className="text-xs text-[#64748B] m-0">
              Upload a replacement PDF (max 15 MB). Stored permanently in public downloads storage and immediately served to visitors.
            </p>
            <div>
              <label className="block text-xs font-bold text-[#334155] mb-1">
                Download Filename
              </label>
              <input
                type="text"
                value={pdfFileName}
                onChange={(e) => setPdfFileName(e.target.value)}
                className="w-full px-3 py-2 rounded-xl border border-[#CBD5E1] text-xs font-mono"
              />
            </div>
            <label className="w-full py-2.5 px-4 rounded-xl bg-[#0F9D6B] hover:bg-[#0B7D55] text-white text-xs font-bold flex items-center justify-center gap-2 cursor-pointer transition-colors">
              <Upload className="w-4 h-4" />
              <span>{uploadingPdf ? 'Uploading PDF...' : 'Upload Replacement PDF'}</span>
              <input
                type="file"
                accept="application/pdf,.pdf"
                onChange={handleUploadPdf}
                disabled={uploadingPdf}
                className="hidden"
              />
            </label>
          </div>

          {/* Featured Image Upload Card */}
          <div className="bg-white border border-[#E2E8F0] rounded-2xl p-5 space-y-3.5">
            <h3 className="text-sm font-extrabold text-[#111827] flex items-center gap-2 m-0">
              <ImageIcon className="w-4 h-4 text-[#2563EB]" />
              Featured Banner Image
            </h3>
            {featuredImageUrl && (
              <div className="rounded-xl overflow-hidden border border-[#E2E8F0] bg-slate-900">
                <img
                  src={featuredImageUrl}
                  alt="Featured banner preview"
                  referrerPolicy="no-referrer"
                  className="w-full aspect-video object-cover block"
                />
              </div>
            )}
            <label className="w-full py-2.5 px-4 rounded-xl bg-[#EEF2FF] hover:bg-blue-100 text-[#2563EB] text-xs font-bold flex items-center justify-center gap-2 cursor-pointer transition-colors">
              <Upload className="w-4 h-4" />
              <span>{uploadingImage ? 'Uploading Image...' : 'Upload New Banner Image'}</span>
              <input
                type="file"
                accept="image/jpeg,image/png,image/webp"
                onChange={handleUploadImage}
                disabled={uploadingImage}
                className="hidden"
              />
            </label>
          </div>

          {/* YouTube Video Tutorial Card */}
          <div className="bg-white border border-[#E2E8F0] rounded-2xl p-5 space-y-3">
            <h3 className="text-sm font-extrabold text-[#111827] flex items-center gap-2 m-0">
              <Youtube className="w-4 h-4 text-red-600" />
              YouTube Video Tutorial
            </h3>
            <p className="text-xs text-[#64748B] m-0">
              Paste a valid YouTube video URL to automatically show the “Watch Complete CBDC Form Filling Process” section on the article page. Leave blank to keep the video section hidden.
            </p>
            <input
              type="url"
              placeholder="https://www.youtube.com/watch?v=..."
              value={youtubeVideoUrl}
              onChange={(e) => setYoutubeVideoUrl(e.target.value)}
              className="w-full px-3 py-2 rounded-xl border border-[#CBD5E1] text-xs"
            />
            {previewYoutubeId ? (
              <div className="rounded-xl overflow-hidden aspect-video border border-[#E2E8F0]">
                <iframe
                  src={`https://www.youtube-nocookie.com/embed/${previewYoutubeId}`}
                  title="YouTube video preview"
                  className="w-full h-full border-0"
                />
              </div>
            ) : (
              <div className="text-[11px] font-medium text-[#64748B] bg-[#F8FAFC] border border-dashed border-[#CBD5E1] rounded-xl p-3 text-center">
                {youtubeVideoUrl.trim()
                  ? 'Enter a valid YouTube watch, youtu.be, or shorts URL.'
                  : 'Section is currently hidden on the live article.'}
              </div>
            )}
          </div>

          {/* Sticky Save CTA */}
          <button
            type="button"
            onClick={() => handleSave()}
            disabled={saving}
            className="w-full py-3.5 px-5 rounded-2xl bg-[#2563EB] hover:bg-blue-700 text-white font-extrabold text-sm shadow-md flex items-center justify-center gap-2 cursor-pointer transition-colors disabled:opacity-60"
          >
            <Save className="w-4 h-4" />
            <span>{saving ? 'Saving Changes...' : 'Save All Article Changes'}</span>
          </button>
        </div>
      </div>
    </div>
  );
}
