import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  AlertTriangle,
  Check,
  CheckCircle2,
  ChevronDown,
  ChevronRight,
  Copy,
  Download,
  ExternalLink,
  Eye,
  FileText,
  Printer,
  Share2,
  ShieldCheck,
  Youtube,
} from 'lucide-react';
import type { FormArticleLinkItem, SarkariItem } from '../../data/sarkariMeta';
import { formatPostSeoDescription, formatPostSeoTitle, SITE_ORIGIN } from '../../utils/seoConfig';
import { toIsoDate } from './postHelpers';

interface FormArticleViewProps {
  item: SarkariItem;
  onNavigateRoute?: (path: string) => void;
}

interface FormMetaStatus {
  checked: boolean;
  exists: boolean;
  fileSizeFormatted?: string;
  downloadCount?: number;
}

export function extractYouTubeVideoId(rawUrl?: string): string | null {
  if (!rawUrl || typeof rawUrl !== 'string') return null;
  const trimmed = rawUrl.trim();
  if (!trimmed) return null;
  try {
    const parsed = new URL(trimmed);
    const host = parsed.hostname.replace(/^www\./i, '').toLowerCase();
    let candidate = '';
    if (host === 'youtu.be') {
      candidate = parsed.pathname.replace(/^\/+/, '').split('/')[0] || '';
    } else if (host === 'youtube.com' || host === 'm.youtube.com' || host === 'youtube-nocookie.com') {
      if (parsed.pathname === '/watch') {
        candidate = parsed.searchParams.get('v') || '';
      } else if (parsed.pathname.startsWith('/embed/')) {
        candidate = parsed.pathname.split('/')[2] || '';
      } else if (parsed.pathname.startsWith('/shorts/')) {
        candidate = parsed.pathname.split('/')[2] || '';
      } else if (parsed.pathname.startsWith('/live/')) {
        candidate = parsed.pathname.split('/')[2] || '';
      }
    }
    return /^[a-zA-Z0-9_-]{11}$/.test(candidate) ? candidate : null;
  } catch {
    return null;
  }
}

export function isSafeArticleHref(url?: string): boolean {
  if (!url || typeof url !== 'string') return false;
  const clean = url.trim();
  if (!clean) return false;
  if (clean.startsWith('/downloads/') || clean.startsWith('/images/')) return true;
  try {
    const parsed = new URL(clean);
    return parsed.protocol === 'https:' || parsed.protocol === 'http:';
  } catch {
    return false;
  }
}

export default function FormArticleView({
  item,
  onNavigateRoute,
}: FormArticleViewProps) {
  const cfg = item.formArticle!;
  const [metaStatus, setMetaStatus] = useState<FormMetaStatus>({
    checked: false,
    exists: true,
    fileSizeFormatted: cfg.documentMeta.fileSize,
  });
  const [actionMessage, setActionMessage] = useState<{ type: 'success' | 'error'; text: string } | null>(null);
  const [isDownloading, setIsDownloading] = useState(false);
  const [isPrinting, setIsPrinting] = useState(false);
  const [openFaqIndex, setOpenFaqIndex] = useState<number | null>(0);
  const [copiedLink, setCopiedLink] = useState(false);
  const printFrameRef = useRef<HTMLIFrameElement | null>(null);

  const canonicalUrl = `${SITE_ORIGIN}/post/${item.id}`;
  const shareUrl = useMemo(() => {
    if (typeof window !== 'undefined' && window.location.hostname.includes('cscdost.com')) {
      return canonicalUrl;
    }
    if (typeof window !== 'undefined' && window.location.origin) {
      return `${window.location.origin}/post/${item.id}`;
    }
    return canonicalUrl;
  }, [canonicalUrl, item.id]);

  const pdfUrl = isSafeArticleHref(cfg.pdfUrl)
    ? cfg.pdfUrl
    : '/downloads/JK-AAY-PHH-CBDC-Form-2026.pdf';
  const pdfFileName = cfg.pdfFileName || 'JK-AAY-PHH-CBDC-Form-2026.pdf';
  const featuredImageUrl = isSafeArticleHref(cfg.featuredImageUrl)
    ? cfg.featuredImageUrl
    : '/images/jk-cbdc-ration-banner-2026.jpg';

  const youtubeId = useMemo(
    () => extractYouTubeVideoId(cfg.youtubeVideoUrl),
    [cfg.youtubeVideoUrl]
  );

  const faqs = useMemo(() => (Array.isArray(item.faq) ? item.faq : []), [item.faq]);

  // Verify real PDF availability & real download counter from server (never fake)
  useEffect(() => {
    let cancelled = false;
    fetch(`/api/form-articles/${encodeURIComponent(item.id)}/meta`)
      .then((res) => (res.ok ? res.json() : null))
      .then((data) => {
        if (!cancelled && data && data.success) {
          setMetaStatus({
            checked: true,
            exists: Boolean(data.exists),
            fileSizeFormatted: data.fileSizeFormatted || cfg.documentMeta.fileSize,
            downloadCount: typeof data.downloadCount === 'number' ? data.downloadCount : undefined,
          });
        }
      })
      .catch(() => {
        if (!cancelled) {
          setMetaStatus((prev) => ({ ...prev, checked: true }));
        }
      });
    return () => {
      cancelled = true;
    };
  }, [item.id, cfg.documentMeta.fileSize, cfg.pdfUrl]);

  // Sync Article, BreadcrumbList, and FAQPage JSON-LD structured data in <head>
  useEffect(() => {
    const prevTitle = document.title;
    const seoTitle = formatPostSeoTitle(item);
    const seoDesc = formatPostSeoDescription(item);
    document.title = seoTitle;

    const articleScriptId = 'csc-post-article-schema';
    const breadcrumbScriptId = 'csc-post-breadcrumb-schema';
    const faqScriptId = 'csc-post-faq-schema';

    const upsertSchema = (id: string, payload: unknown) => {
      let el = document.getElementById(id) as HTMLScriptElement | null;
      if (!el) {
        el = document.createElement('script');
        el.id = id;
        el.type = 'application/ld+json';
        document.head.appendChild(el);
      }
      el.textContent = JSON.stringify(payload);
    };

    const fullImageUrl = /^https?:\/\//i.test(featuredImageUrl)
      ? featuredImageUrl
      : `${SITE_ORIGIN}${featuredImageUrl.startsWith('/') ? featuredImageUrl : `/${featuredImageUrl}`}`;

    upsertSchema(articleScriptId, {
      '@context': 'https://schema.org',
      '@type': 'Article',
      headline: item.title,
      description: seoDesc,
      image: [fullImageUrl],
      articleSection: 'Government Schemes',
      keywords: (cfg.keywords || item.seoKeywords || []).join(', ') || undefined,
      datePublished: toIsoDate(item.postDate) || '2026-12-12',
      dateModified: toIsoDate(item.updatedAt || item.postDate) || '2026-12-12',
      author: [
        { '@type': 'Organization', name: 'CSC DOST', url: SITE_ORIGIN },
        { '@type': 'Person', name: 'Wasim Ahmad Khanday' },
      ],
      publisher: {
        '@type': 'Organization',
        name: 'CSC DOST',
        url: SITE_ORIGIN,
        logo: { '@type': 'ImageObject', url: `${SITE_ORIGIN}/favicon.png` },
      },
      mainEntityOfPage: {
        '@type': 'WebPage',
        '@id': canonicalUrl,
      },
    });

    upsertSchema(breadcrumbScriptId, {
      '@context': 'https://schema.org',
      '@type': 'BreadcrumbList',
      itemListElement: [
        { '@type': 'ListItem', position: 1, name: 'Home', item: `${SITE_ORIGIN}/` },
        { '@type': 'ListItem', position: 2, name: 'Government Schemes', item: `${SITE_ORIGIN}/schemes` },
        { '@type': 'ListItem', position: 3, name: item.title, item: canonicalUrl },
      ],
    });

    if (faqs.length > 0) {
      upsertSchema(faqScriptId, {
        '@context': 'https://schema.org',
        '@type': 'FAQPage',
        mainEntity: faqs.map((fq) => ({
          '@type': 'Question',
          name: fq.question,
          acceptedAnswer: {
            '@type': 'Answer',
            text: fq.answer,
          },
        })),
      });
    }

    return () => {
      document.title = prevTitle;
      try {
        document.getElementById(articleScriptId)?.remove();
        document.getElementById(breadcrumbScriptId)?.remove();
        document.getElementById(faqScriptId)?.remove();
      } catch {}
    };
  }, [item, cfg.keywords, faqs, featuredImageUrl, canonicalUrl]);

  const navigateInternal = (path: string) => {
    if (onNavigateRoute) {
      onNavigateRoute(path);
    } else {
      window.history.pushState(null, '', path);
      window.dispatchEvent(new PopStateEvent('popstate'));
      window.scrollTo({ top: 0, behavior: 'smooth' });
    }
  };

  // Real PDF download handler: verifies file exists & returns 200 before triggering download and counting click
  const handleDownloadPdf = async (e: React.MouseEvent<HTMLAnchorElement>) => {
    e.preventDefault();
    setActionMessage(null);
    setIsDownloading(true);
    try {
      const headRes = await fetch(pdfUrl, { method: 'HEAD' });
      if (!headRes.ok) {
        setMetaStatus((prev) => ({ ...prev, checked: true, exists: false }));
        setActionMessage({
          type: 'error',
          text: 'The PDF file is currently unavailable on the server. Please upload it via the Admin Dashboard or try again shortly.',
        });
        return;
      }

      // Record real click on server (never fake)
      fetch(`/api/form-articles/${encodeURIComponent(item.id)}/download-click`, {
        method: 'POST',
      })
        .then((r) => (r.ok ? r.json() : null))
        .then((d) => {
          if (d?.success && typeof d.clicks === 'number') {
            setMetaStatus((prev) => ({ ...prev, downloadCount: d.clicks }));
          }
        })
        .catch(() => {});

      // Trigger real native download using the permanent public PDF path + HTML download attribute
      const link = document.createElement('a');
      link.href = pdfUrl;
      link.setAttribute('download', pdfFileName);
      link.rel = 'noopener noreferrer';
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);

      setActionMessage({
        type: 'success',
        text: `Download started: ${pdfFileName}`,
      });
    } catch {
      setActionMessage({
        type: 'error',
        text: 'Unable to verify the PDF file right now. Please check your connection and try again.',
      });
    } finally {
      setIsDownloading(false);
    }
  };

  // Real Print handler for the original PDF document
  const handlePrintPdf = async () => {
    setActionMessage(null);
    setIsPrinting(true);
    try {
      const headRes = await fetch(pdfUrl, { method: 'HEAD' });
      if (!headRes.ok) {
        setMetaStatus((prev) => ({ ...prev, checked: true, exists: false }));
        setActionMessage({
          type: 'error',
          text: 'The PDF file could not be loaded for printing. Please verify the file is uploaded.',
        });
        return;
      }

      // Load the original same-origin PDF in a hidden iframe to invoke browser print dialog cleanly
      if (printFrameRef.current) {
        printFrameRef.current.remove();
      }
      const iframe = document.createElement('iframe');
      iframe.style.position = 'fixed';
      iframe.style.right = '0';
      iframe.style.bottom = '0';
      iframe.style.width = '1px';
      iframe.style.height = '1px';
      iframe.style.border = '0';
      iframe.style.opacity = '0';
      iframe.setAttribute('aria-hidden', 'true');
      iframe.src = pdfUrl;
      printFrameRef.current = iframe;

      iframe.onload = () => {
        try {
          iframe.contentWindow?.focus();
          iframe.contentWindow?.print();
        } catch {
          // If embedded PDF viewer disallows scripted print, open the original PDF directly in a new tab
          const link = document.createElement('a');
          link.href = pdfUrl;
          link.target = '_blank';
          link.rel = 'noopener noreferrer';
          document.body.appendChild(link);
          link.click();
          document.body.removeChild(link);
        } finally {
          setIsPrinting(false);
        }
      };

      iframe.onerror = () => {
        setIsPrinting(false);
        setActionMessage({
          type: 'error',
          text: 'Could not open print preview automatically. Please use "Preview PDF" and press Ctrl+P / Print.',
        });
      };

      document.body.appendChild(iframe);
      // Safety reset if browser PDF plugin suppresses onload
      window.setTimeout(() => setIsPrinting(false), 3500);
    } catch {
      setIsPrinting(false);
      setActionMessage({
        type: 'error',
        text: 'Unable to open print preview. Please preview the PDF and print from your browser.',
      });
    }
  };

  useEffect(() => {
    return () => {
      if (printFrameRef.current) {
        printFrameRef.current.remove();
      }
    };
  }, []);

  // Social Sharing URLs
  const whatsappShareText = useMemo(
    () =>
      `📢 J&K Ration Card Important Update\n\nAAY & PHH CBDC Collection Form PDF is available for free download.\n\nDownload the form and check the complete filling process here:\n${shareUrl}\n\nShare with your family and friends.`,
    [shareUrl]
  );

  const whatsappShareHref = `https://wa.me/?text=${encodeURIComponent(whatsappShareText)}`;
  const facebookShareHref = `https://www.facebook.com/sharer/sharer.php?u=${encodeURIComponent(shareUrl)}`;
  const telegramShareHref = `https://t.me/share/url?url=${encodeURIComponent(shareUrl)}&text=${encodeURIComponent(
    `J&K Ration Card CBDC Form 2026 (AAY & PHH) – Free PDF Download`
  )}`;

  const handleCopyLink = async () => {
    try {
      await navigator.clipboard.writeText(shareUrl);
      setCopiedLink(true);
      window.setTimeout(() => setCopiedLink(false), 2500);
    } catch {
      const textarea = document.createElement('textarea');
      textarea.value = shareUrl;
      document.body.appendChild(textarea);
      textarea.select();
      document.execCommand('copy');
      document.body.removeChild(textarea);
      setCopiedLink(true);
      window.setTimeout(() => setCopiedLink(false), 2500);
    }
  };

  const docRows: Array<{ label: string; value: string }> = [
    { label: 'Document Name', value: cfg.documentMeta.documentName },
    { label: 'State / UT', value: cfg.documentMeta.stateUt },
    { label: 'Beneficiary Category', value: cfg.documentMeta.beneficiaryCategory },
    { label: 'File Format', value: cfg.documentMeta.fileFormat },
    { label: 'File Size', value: metaStatus.fileSizeFormatted || cfg.documentMeta.fileSize },
    { label: 'Total Pages', value: cfg.documentMeta.totalPages },
    { label: 'Paper Size', value: cfg.documentMeta.paperSize },
    { label: 'Download Fee', value: cfg.documentMeta.downloadFee },
  ];

  const renderImportantLinkButton = (link: FormArticleLinkItem) => {
    const safeUrl = isSafeArticleHref(link.url) ? link.url : '#';
    if (link.kind === 'download_pdf') {
      return (
        <a
          href={pdfUrl}
          download={pdfFileName}
          onClick={handleDownloadPdf}
          className="inline-flex items-center justify-center gap-1.5 min-h-[44px] px-4 py-2 rounded-lg text-xs sm:text-sm font-bold bg-[#047857] hover:bg-[#065F46] text-white shadow-xs transition-colors no-underline whitespace-nowrap focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#2455E6]"
        >
          <Download className="w-4 h-4 shrink-0" aria-hidden="true" />
          <span>{link.buttonText || 'Download Now'}</span>
        </a>
      );
    }
    if (link.kind === 'preview_pdf') {
      return (
        <a
          href={pdfUrl}
          target="_blank"
          rel="noopener noreferrer"
          className="inline-flex items-center justify-center gap-1.5 min-h-[38px] px-4 py-2 rounded-lg text-xs sm:text-sm font-bold bg-[#2455E6] hover:bg-[#1B42B8] text-white shadow-xs transition-colors no-underline whitespace-nowrap"
        >
          <Eye className="w-4 h-4 shrink-0" aria-hidden="true" />
          <span>{link.buttonText || 'View PDF'}</span>
        </a>
      );
    }
    return (
      <a
        href={safeUrl}
        target="_blank"
        rel="noopener noreferrer"
        className="inline-flex items-center justify-center gap-1.5 min-h-[38px] px-4 py-2 rounded-lg text-xs sm:text-sm font-semibold bg-[#F4F6FB] dark:bg-[#1E2C4A] hover:bg-[#E3E8F2] dark:hover:bg-[#283757] text-[#101A36] dark:text-white border border-[#E3E8F2] dark:border-[#33466B] transition-colors no-underline whitespace-nowrap"
      >
        <span>{link.buttonText || 'Open Link'}</span>
        <ExternalLink className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
      </a>
    );
  };

  return (
    <article
      aria-labelledby="form-article-h1"
      className="max-w-[960px] mx-auto px-3 sm:px-4 lg:px-6 py-4 sm:py-6 text-start"
    >
      {/* Breadcrumb Navigation */}
      <nav
        aria-label="Breadcrumb"
        className="flex flex-wrap items-center gap-1.5 text-xs sm:text-[13px] text-[#5B6478] dark:text-[#94A3B8] mb-3 sm:mb-4"
      >
        <a
          href="/"
          onClick={(e) => {
            if (!e.metaKey && !e.ctrlKey && e.button === 0) {
              e.preventDefault();
              navigateInternal('/');
            }
          }}
          className="font-semibold text-[#101A36] dark:text-white hover:text-[#2455E6] no-underline"
        >
          Home
        </a>
        <ChevronRight className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
        <a
          href="/schemes"
          onClick={(e) => {
            if (!e.metaKey && !e.ctrlKey && e.button === 0) {
              e.preventDefault();
              navigateInternal('/schemes');
            }
          }}
          className="font-semibold text-[#101A36] dark:text-white hover:text-[#2455E6] no-underline"
        >
          Government Schemes
        </a>
        <ChevronRight className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
        <span className="font-medium text-[#5B6478] dark:text-[#CBD5E1] line-clamp-1">
          J&amp;K Ration Card CBDC Form 2026
        </span>
      </nav>

      {/* Main White Card Sheet */}
      <div className="bg-white dark:bg-[#16213A] border border-[#E3E8F2] dark:border-[#283757] rounded-[16px] shadow-[0_4px_20px_rgba(16,26,54,0.06)] overflow-hidden">
        {/* Article Header */}
        <header className="px-4 sm:px-6 lg:px-8 pt-5 sm:pt-7 pb-4 sm:pb-5 border-b border-[#E3E8F2] dark:border-[#283757] bg-[linear-gradient(180deg,#F8FAFF_0%,#FFFFFF_100%)] dark:bg-none">
          <div className="flex flex-wrap items-center gap-2 mb-3">
            <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md text-[11px] font-extrabold uppercase tracking-wider bg-emerald-50 dark:bg-emerald-950/50 text-[#0A6B49] dark:text-emerald-300 border border-emerald-200 dark:border-emerald-800">
              <ShieldCheck className="w-3.5 h-3.5" aria-hidden="true" />
              Government Schemes
            </span>
            <span className="inline-flex items-center px-2.5 py-1 rounded-md text-[11px] font-bold bg-[#EEF2FF] dark:bg-[#1E2C4A] text-[#2455E6] dark:text-[#93C5FD]">
              Jammu &amp; Kashmir
            </span>
            <span className="text-xs font-medium text-[#5B6478] dark:text-[#94A3B8]">
              Updated: {item.updatedAt || item.postDate}
            </span>
          </div>

          <h1
            id="form-article-h1"
            className="text-[22px] sm:text-[28px] lg:text-[32px] font-extrabold text-[#101A36] dark:text-white leading-[1.25] tracking-tight m-0"
          >
            {item.title}
          </h1>
        </header>

        <div className="px-4 sm:px-6 lg:px-8 py-5 sm:py-7 space-y-8">
          {/* ================================================================ */}
          {/* 1. IMPORTANT DOWNLOAD SECTION (IMMEDIATELY BELOW ARTICLE TITLE) */}
          {/* ================================================================ */}
          <section
            id="download-cbdc-form"
            aria-labelledby="download-card-heading"
            className="rounded-[14px] border-2 border-[#0F9D6B]/30 bg-[linear-gradient(135deg,#F0FDF7_0%,#F4F8FF_100%)] dark:bg-[#111B30] dark:border-emerald-700/50 p-4 sm:p-6 shadow-xs"
          >
            <div className="flex flex-wrap items-start justify-between gap-3 mb-4">
              <div className="flex items-center gap-3">
                <div className="w-11 h-11 rounded-xl bg-[#047857] text-white flex items-center justify-center shrink-0 shadow-xs">
                  <FileText className="w-6 h-6" aria-hidden="true" />
                </div>
                <div>
                  <h2
                    id="download-card-heading"
                    className="text-base sm:text-lg font-extrabold text-[#101A36] dark:text-white m-0"
                  >
                    Free PDF Download — {cfg.documentMeta.documentName}
                  </h2>
                  <p className="text-xs sm:text-sm text-[#475569] dark:text-[#CBD5E1] m-0 mt-0.5">
                    Original blank 1-page A4 form ready to download, preview, and print.
                  </p>
                </div>
              </div>
              {typeof metaStatus.downloadCount === 'number' && metaStatus.downloadCount > 0 && (
                <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg text-xs font-bold bg-white dark:bg-[#1E2C4A] border border-[#E3E8F2] dark:border-[#283757] text-[#101A36] dark:text-white">
                  <Download className="w-3.5 h-3.5 text-[#047857] dark:text-[#6EE7B7]" aria-hidden="true" />
                  {metaStatus.downloadCount.toLocaleString()} downloads
                </span>
              )}
            </div>

            {/* Document Metadata Grid */}
            <dl className="grid grid-cols-2 sm:grid-cols-4 gap-2.5 sm:gap-3 mb-5">
              {docRows.map((row) => (
                <div
                  key={row.label}
                  className="bg-white dark:bg-[#16213A] border border-[#E3E8F2] dark:border-[#283757] rounded-xl px-3 py-2.5"
                >
                  <dt className="text-[11px] font-bold uppercase tracking-wider text-[#5B6478] dark:text-[#94A3B8]">
                    {row.label}
                  </dt>
                  <dd className="text-xs sm:text-sm font-extrabold text-[#101A36] dark:text-white mt-0.5 m-0">
                    {row.value}
                  </dd>
                </div>
              ))}
            </dl>

            {/* Missing File Guard Notice */}
            {metaStatus.checked && !metaStatus.exists && (
              <div
                role="alert"
                className="mb-4 p-3 rounded-xl bg-red-50 dark:bg-red-950/40 border border-red-200 dark:border-red-800 text-xs sm:text-sm text-red-800 dark:text-red-200 font-medium flex items-start gap-2"
              >
                <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5" aria-hidden="true" />
                <span>
                  The PDF file is currently missing from storage. Site administrators can upload or restore it from the Admin Dashboard → Form Articles tab.
                </span>
              </div>
            )}

            {/* Action Feedback Toast */}
            {actionMessage && (
              <div
                role="status"
                className={`mb-4 p-3 rounded-xl text-xs sm:text-sm font-semibold flex items-center gap-2 ${
                  actionMessage.type === 'success'
                    ? 'bg-emerald-50 dark:bg-emerald-950/50 border border-emerald-200 dark:border-emerald-800 text-emerald-800 dark:text-emerald-200'
                    : 'bg-red-50 dark:bg-red-950/50 border border-red-200 dark:border-red-800 text-red-800 dark:text-red-200'
                }`}
              >
                {actionMessage.type === 'success' ? (
                  <CheckCircle2 className="w-4 h-4 shrink-0" aria-hidden="true" />
                ) : (
                  <AlertTriangle className="w-4 h-4 shrink-0" aria-hidden="true" />
                )}
                <span>{actionMessage.text}</span>
              </div>
            )}

            {/* Three Functional Action Buttons */}
            <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-3">
              {/* Large Primary Green Download Button */}
              <a
                href={pdfUrl}
                download={pdfFileName}
                onClick={handleDownloadPdf}
                aria-disabled={isDownloading || (metaStatus.checked && !metaStatus.exists)}
                className="flex-1 min-h-[54px] px-5 py-3.5 rounded-xl bg-[#047857] hover:bg-[#065F46] active:bg-[#064E3B] text-white font-extrabold text-base sm:text-[17px] shadow-[0_6px_18px_rgba(4,120,87,0.28)] transition-all flex items-center justify-center gap-2.5 no-underline cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#2455E6]"
              >
                <Download className="w-5 h-5 shrink-0" aria-hidden="true" />
                <span>{isDownloading ? 'Preparing PDF...' : 'Download CBDC Form PDF'}</span>
              </a>

              {/* Secondary Blue Preview Button */}
              <a
                href={pdfUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="min-h-[50px] px-5 py-3 rounded-xl bg-[#2455E6] hover:bg-[#1B42B8] text-white font-bold text-sm sm:text-base shadow-xs transition-colors flex items-center justify-center gap-2 no-underline cursor-pointer"
              >
                <Eye className="w-4 h-4 shrink-0" aria-hidden="true" />
                <span>Preview PDF</span>
              </a>

              {/* Tertiary Print Button */}
              <button
                type="button"
                onClick={handlePrintPdf}
                disabled={isPrinting}
                className="min-h-[50px] px-5 py-3 rounded-xl bg-white dark:bg-[#16213A] hover:bg-[#F4F6FB] dark:hover:bg-[#1E2C4A] text-[#101A36] dark:text-white border border-[#CBD5E1] dark:border-[#33466B] font-bold text-sm sm:text-base shadow-xs transition-colors flex items-center justify-center gap-2 cursor-pointer disabled:opacity-60"
              >
                <Printer className="w-4 h-4 shrink-0" aria-hidden="true" />
                <span>{isPrinting ? 'Opening Print...' : 'Print Application Form'}</span>
              </button>
            </div>
          </section>

          {/* Featured Banner Image (True LCP Element: AVIF + Responsive WebP + Compressed JPG Fallback) */}
          <figure className="m-0 rounded-[14px] overflow-hidden border border-[#E3E8F2] dark:border-[#283757] bg-[#101A36] shadow-xs">
            {featuredImageUrl === '/images/jk-cbdc-ration-banner-2026.jpg' ? (
              <picture>
                <source
                  type="image/avif"
                  srcSet="/images/jk-cbdc-ration-banner-2026.avif 1200w"
                  sizes="(max-width: 640px) 100vw, (max-width: 1024px) 92vw, 912px"
                />
                <source
                  type="image/webp"
                  srcSet="/images/jk-cbdc-ration-banner-2026-480.webp 480w, /images/jk-cbdc-ration-banner-2026-800.webp 800w, /images/jk-cbdc-ration-banner-2026.webp 1200w"
                  sizes="(max-width: 640px) 100vw, (max-width: 1024px) 92vw, 912px"
                />
                <img
                  src="/images/jk-cbdc-ration-banner-2026.jpg"
                  alt={cfg.featuredImageAlt || item.title}
                  width={1200}
                  height={670}
                  fetchPriority="high"
                  loading="eager"
                  decoding="async"
                  className="w-full h-auto aspect-[1200/670] object-cover block"
                />
              </picture>
            ) : (
              <img
                src={featuredImageUrl}
                alt={cfg.featuredImageAlt || item.title}
                width={1200}
                height={675}
                referrerPolicy="no-referrer"
                fetchPriority="high"
                loading="eager"
                decoding="async"
                className="w-full h-auto aspect-[16/9] object-cover block"
              />
            )}
          </figure>

          {/* ================================================================ */}
          {/* 2. ARTICLE CONTENT                                               */}
          {/* ================================================================ */}
          <section aria-labelledby="section-intro-heading" className="space-y-3">
            <h2
              id="section-intro-heading"
              className="text-xl sm:text-2xl font-extrabold text-[#101A36] dark:text-white m-0"
            >
              Introduction
            </h2>
            <div className="space-y-3 text-[15px] sm:text-base text-[#334155] dark:text-[#CBD5E1] leading-relaxed">
              {cfg.introParagraphs.map((para, idx) => (
                <p key={idx} className="m-0">
                  {para}
                </p>
              ))}
            </div>
          </section>

          {/* What is CBDC? */}
          <section aria-labelledby="section-cbdc-heading" className="space-y-3">
            <h2
              id="section-cbdc-heading"
              className="text-xl sm:text-2xl font-extrabold text-[#101A36] dark:text-white m-0"
            >
              {cfg.whatIsCbdcHeading || 'What is CBDC?'}
            </h2>
            <div className="space-y-3 text-[15px] sm:text-base text-[#334155] dark:text-[#CBD5E1] leading-relaxed">
              {cfg.whatIsCbdcParagraphs.map((para, idx) => (
                <p key={idx} className="m-0">
                  {para}
                </p>
              ))}
            </div>
          </section>

          {/* Who Should Fill Out This Form? */}
          <section aria-labelledby="section-who-heading" className="space-y-3">
            <h2
              id="section-who-heading"
              className="text-xl sm:text-2xl font-extrabold text-[#101A36] dark:text-white m-0"
            >
              {cfg.whoShouldFillHeading || 'Who Should Fill Out This Form?'}
            </h2>
            <ul className="space-y-2.5 pl-0 list-none m-0">
              {cfg.whoShouldFill.map((point, idx) => (
                <li
                  key={idx}
                  className="flex items-start gap-2.5 text-[15px] sm:text-base text-[#334155] dark:text-[#CBD5E1] bg-[#F8FAFC] dark:bg-[#111B30] border border-[#E3E8F2] dark:border-[#283757] rounded-xl px-4 py-3"
                >
                  <CheckCircle2
                    className="w-5 h-5 text-[#0F9D6B] shrink-0 mt-0.5"
                    aria-hidden="true"
                  />
                  <span>{point}</span>
                </li>
              ))}
            </ul>
          </section>

          {/* Required Details Table */}
          <section aria-labelledby="section-required-heading" className="space-y-3">
            <h2
              id="section-required-heading"
              className="text-xl sm:text-2xl font-extrabold text-[#101A36] dark:text-white m-0"
            >
              {cfg.requiredDetailsHeading || 'Required Details'}
            </h2>
            <p className="text-sm sm:text-[15px] text-[#475569] dark:text-[#94A3B8] m-0">
              Keep the following household and Aadhaar information ready before filling out the 1-page AAY/PHH CBDC Collection Form:
            </p>
            <div className="overflow-x-auto rounded-xl border border-[#E3E8F2] dark:border-[#283757]">
              <table className="w-full border-collapse text-left text-sm">
                <thead>
                  <tr className="bg-[#101A36] text-white">
                    <th scope="col" className="px-4 py-3 font-bold w-2/5">
                      Form Field
                    </th>
                    <th scope="col" className="px-4 py-3 font-bold">
                      Information to Enter
                    </th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#E3E8F2] dark:divide-[#283757]">
                  {cfg.requiredDetailsTable.map((row, idx) => (
                    <tr
                      key={idx}
                      className={
                        idx % 2 === 0
                          ? 'bg-white dark:bg-[#16213A]'
                          : 'bg-[#F8FAFC] dark:bg-[#111B30]'
                      }
                    >
                      <td className="px-4 py-3 font-bold text-[#101A36] dark:text-white align-top">
                        {row.field}
                      </td>
                      <td className="px-4 py-3 text-[#334155] dark:text-[#CBD5E1] align-top">
                        {row.details}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </section>

          {/* How to Fill the CBDC Form? */}
          <section aria-labelledby="section-howto-heading" className="space-y-3">
            <h2
              id="section-howto-heading"
              className="text-xl sm:text-2xl font-extrabold text-[#101A36] dark:text-white m-0"
            >
              {cfg.howToFillHeading || 'How to Fill the CBDC Form?'}
            </h2>
            <ol className="space-y-2.5 pl-0 list-none m-0">
              {cfg.howToFillSteps.map((step, idx) => {
                const cleanStep = step.replace(/^Step\s*\d+\s*:\s*/i, '');
                return (
                  <li
                    key={idx}
                    className="flex items-start gap-3 bg-[#F8FAFC] dark:bg-[#111B30] border border-[#E3E8F2] dark:border-[#283757] rounded-xl px-4 py-3 text-[15px] text-[#334155] dark:text-[#CBD5E1]"
                  >
                    <span className="w-7 h-7 rounded-full bg-[#2455E6] text-white text-xs font-extrabold flex items-center justify-center shrink-0 mt-0.5">
                      {idx + 1}
                    </span>
                    <span className="pt-0.5">
                      <strong className="text-[#101A36] dark:text-white">Step {idx + 1}:</strong>{' '}
                      {cleanStep}
                    </span>
                  </li>
                );
              })}
            </ol>
          </section>

          {/* How to Download Digital Ration Card? */}
          <section
            aria-labelledby="section-digital-rc-heading"
            className="rounded-[14px] border border-[#E3E8F2] dark:border-[#283757] bg-[#F8FAFF] dark:bg-[#111B30] p-4 sm:p-6 space-y-3.5"
          >
            <h2
              id="section-digital-rc-heading"
              className="text-xl sm:text-2xl font-extrabold text-[#101A36] dark:text-white m-0"
            >
              {cfg.digitalRationCardGuide.heading}
            </h2>
            <p className="text-[15px] text-[#334155] dark:text-[#CBD5E1] leading-relaxed m-0">
              {cfg.digitalRationCardGuide.intro}
            </p>
            <ol className="space-y-2 pl-5 text-sm sm:text-[15px] text-[#334155] dark:text-[#CBD5E1] m-0">
              {cfg.digitalRationCardGuide.steps.map((s, idx) => (
                <li key={idx}>{s}</li>
              ))}
            </ol>
            <div className="pt-1">
              <a
                href={
                  isSafeArticleHref(cfg.digitalRationCardGuide.url)
                    ? cfg.digitalRationCardGuide.url
                    : 'https://jk.smartpds.nic.in/'
                }
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center justify-center gap-2 min-h-[46px] px-5 py-2.5 rounded-xl bg-[#2455E6] hover:bg-[#1B42B8] text-white font-bold text-sm sm:text-base shadow-xs transition-colors no-underline"
              >
                <span>{cfg.digitalRationCardGuide.buttonText || 'Download Digital Ration Card'}</span>
                <ExternalLink className="w-4 h-4 shrink-0" aria-hidden="true" />
              </a>
            </div>
          </section>

          {/* How to Check Aadhaar Linked Mobile Number? */}
          <section
            aria-labelledby="section-aadhaar-mobile-heading"
            className="rounded-[14px] border border-[#E3E8F2] dark:border-[#283757] bg-[#F8FAFF] dark:bg-[#111B30] p-4 sm:p-6 space-y-3.5"
          >
            <h2
              id="section-aadhaar-mobile-heading"
              className="text-xl sm:text-2xl font-extrabold text-[#101A36] dark:text-white m-0"
            >
              {cfg.aadhaarMobileCheckGuide.heading}
            </h2>
            <p className="text-[15px] text-[#334155] dark:text-[#CBD5E1] leading-relaxed m-0">
              {cfg.aadhaarMobileCheckGuide.intro}
            </p>
            <ol className="space-y-2 pl-5 text-sm sm:text-[15px] text-[#334155] dark:text-[#CBD5E1] m-0">
              {cfg.aadhaarMobileCheckGuide.steps.map((s, idx) => (
                <li key={idx}>{s}</li>
              ))}
            </ol>
            <div className="pt-1">
              <a
                href={
                  isSafeArticleHref(cfg.aadhaarMobileCheckGuide.url)
                    ? cfg.aadhaarMobileCheckGuide.url
                    : 'https://uidai.gov.in/en'
                }
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center justify-center gap-2 min-h-[46px] px-5 py-2.5 rounded-xl bg-[#101A36] hover:bg-[#1C2C66] text-white font-bold text-sm sm:text-base shadow-xs transition-colors no-underline"
              >
                <span>
                  {cfg.aadhaarMobileCheckGuide.buttonText || 'Check Aadhaar Linked Mobile Number'}
                </span>
                <ExternalLink className="w-4 h-4 shrink-0" aria-hidden="true" />
              </a>
            </div>
          </section>

          {/* ================================================================ */}
          {/* 3. IMPORTANT LINKS TABLE                                         */}
          {/* ================================================================ */}
          <section aria-labelledby="section-links-heading" className="space-y-3">
            <h2
              id="section-links-heading"
              className="text-xl sm:text-2xl font-extrabold text-[#101A36] dark:text-white m-0"
            >
              Important Links
            </h2>
            <div className="overflow-x-auto rounded-xl border border-[#E3E8F2] dark:border-[#283757]">
              <table className="w-full border-collapse text-left text-sm">
                <thead>
                  <tr className="bg-[#101A36] text-white">
                    <th scope="col" className="px-4 py-3 font-bold">
                      Resource / Portal
                    </th>
                    <th scope="col" className="px-4 py-3 font-bold text-right">
                      Action
                    </th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#E3E8F2] dark:divide-[#283757]">
                  {cfg.importantLinks.map((link, idx) => (
                    <tr
                      key={link.id || idx}
                      className={
                        link.highlight
                          ? 'bg-emerald-50/70 dark:bg-emerald-950/25'
                          : idx % 2 === 0
                          ? 'bg-white dark:bg-[#16213A]'
                          : 'bg-[#F8FAFC] dark:bg-[#111B30]'
                      }
                    >
                      <td className="px-4 py-3.5 font-bold text-[#101A36] dark:text-white">
                        <div>{link.label}</div>
                        {link.kind === 'external' && (
                          <div className="text-[11px] font-normal text-[#5B6478] dark:text-[#94A3B8] break-all mt-0.5">
                            {link.url}
                          </div>
                        )}
                      </td>
                      <td className="px-4 py-3.5 text-right">{renderImportantLinkButton(link)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </section>

          {/* ================================================================ */}
          {/* 4. VIDEO TUTORIAL SECTION (HIDDEN UNTIL VALID YOUTUBE URL ADDED) */}
          {/* ================================================================ */}
          {youtubeId && (
            <section aria-labelledby="section-video-heading" className="space-y-3">
              <div className="flex items-center gap-2.5">
                <Youtube className="w-6 h-6 text-[#DC2626] shrink-0" aria-hidden="true" />
                <h2
                  id="section-video-heading"
                  className="text-xl sm:text-2xl font-extrabold text-[#101A36] dark:text-white m-0"
                >
                  {cfg.youtubeSectionHeading || 'Watch Complete CBDC Form Filling Process'}
                </h2>
              </div>
              <div className="relative w-full aspect-video rounded-[14px] overflow-hidden border border-[#E3E8F2] dark:border-[#283757] bg-black shadow-sm">
                <iframe
                  src={`https://www.youtube-nocookie.com/embed/${youtubeId}`}
                  title={cfg.youtubeSectionHeading || 'Watch Complete CBDC Form Filling Process'}
                  loading="lazy"
                  allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share"
                  allowFullScreen
                  className="w-full h-full border-0"
                />
              </div>
            </section>
          )}

          {/* ================================================================ */}
          {/* 5. FREQUENTLY ASKED QUESTIONS (INTERACTIVE ACCORDION)            */}
          {/* ================================================================ */}
          {faqs.length > 0 && (
            <section aria-labelledby="section-faq-heading" className="space-y-3">
              <h2
                id="section-faq-heading"
                className="text-xl sm:text-2xl font-extrabold text-[#101A36] dark:text-white m-0"
              >
                Frequently Asked Questions
              </h2>
              <div className="divide-y divide-[#E3E8F2] dark:divide-[#283757] rounded-[14px] border border-[#E3E8F2] dark:border-[#283757] overflow-hidden bg-white dark:bg-[#16213A]">
                {faqs.map((fq, idx) => {
                  const isOpen = openFaqIndex === idx;
                  return (
                    <div key={idx}>
                      <h3 className="m-0">
                        <button
                          type="button"
                          aria-expanded={isOpen}
                          aria-controls={`cbdc-faq-panel-${idx}`}
                          onClick={() => setOpenFaqIndex(isOpen ? null : idx)}
                          className="w-full px-4 sm:px-5 py-4 text-left flex items-center justify-between gap-3 hover:bg-[#F8FAFF] dark:hover:bg-[#1E2C4A]/60 transition-colors cursor-pointer bg-transparent border-0"
                        >
                          <span className="text-sm sm:text-[15px] font-bold text-[#101A36] dark:text-white leading-snug">
                            Q{idx + 1}. {fq.question}
                          </span>
                          <ChevronDown
                            className={`w-5 h-5 text-[#5B6478] dark:text-[#94A3B8] shrink-0 transition-transform duration-200 ${
                              isOpen ? 'rotate-180 text-[#2455E6]' : ''
                            }`}
                            aria-hidden="true"
                          />
                        </button>
                      </h3>
                      {isOpen && (
                        <div
                          id={`cbdc-faq-panel-${idx}`}
                          className="px-4 sm:px-5 pb-4 pt-0.5 text-sm sm:text-[15px] text-[#334155] dark:text-[#CBD5E1] leading-relaxed bg-[#FAFBFD] dark:bg-[#111B30]"
                        >
                          {fq.answer}
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            </section>
          )}

          {/* ================================================================ */}
          {/* 6. IMPORTANT NOTICE (YELLOW ADVISORY BOX)                        */}
          {/* ================================================================ */}
          <section
            aria-labelledby="section-notice-heading"
            role="note"
            className="rounded-[14px] border-2 border-amber-300 dark:border-amber-600/60 bg-amber-50 dark:bg-amber-950/35 p-4 sm:p-5 space-y-2.5"
          >
            <div className="flex items-center gap-2 text-amber-900 dark:text-amber-200">
              <AlertTriangle className="w-5 h-5 shrink-0" aria-hidden="true" />
              <h2
                id="section-notice-heading"
                className="text-base sm:text-lg font-extrabold m-0"
              >
                Important Notice
              </h2>
            </div>
            <ul className="space-y-2 pl-5 text-sm sm:text-[15px] text-amber-950 dark:text-amber-100 leading-relaxed m-0">
              {cfg.importantNoticeLines.map((line, idx) => (
                <li key={idx}>{line}</li>
              ))}
            </ul>
          </section>

          {/* ================================================================ */}
          {/* 8. SOCIAL SHARING                                                */}
          {/* ================================================================ */}
          <section
            aria-labelledby="section-share-heading"
            className="rounded-[14px] border border-[#E3E8F2] dark:border-[#283757] bg-[#F8FAFC] dark:bg-[#111B30] p-4 sm:p-5 space-y-3"
          >
            <div className="flex items-center gap-2 text-[#101A36] dark:text-white">
              <Share2 className="w-5 h-5 text-[#2455E6]" aria-hidden="true" />
              <h2 id="section-share-heading" className="text-base sm:text-lg font-extrabold m-0">
                Share This Update With Family &amp; Friends
              </h2>
            </div>
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
              <a
                href={whatsappShareHref}
                target="_blank"
                rel="noopener noreferrer"
                aria-label="Share this update on WhatsApp"
                className="min-h-[44px] px-3 py-2.5 rounded-xl bg-[#15803D] hover:bg-[#166534] text-white font-bold text-xs sm:text-sm flex items-center justify-center gap-2 no-underline transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#2455E6]"
              >
                <span>WhatsApp</span>
              </a>
              <a
                href={facebookShareHref}
                target="_blank"
                rel="noopener noreferrer"
                aria-label="Share this update on Facebook"
                className="min-h-[44px] px-3 py-2.5 rounded-xl bg-[#1558B0] hover:bg-[#11468D] text-white font-bold text-xs sm:text-sm flex items-center justify-center gap-2 no-underline transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#2455E6]"
              >
                <span>Facebook</span>
              </a>
              <a
                href={telegramShareHref}
                target="_blank"
                rel="noopener noreferrer"
                aria-label="Share this update on Telegram"
                className="min-h-[44px] px-3 py-2.5 rounded-xl bg-[#006699] hover:bg-[#00527A] text-white font-bold text-xs sm:text-sm flex items-center justify-center gap-2 no-underline transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#2455E6]"
              >
                <span>Telegram</span>
              </a>
              <button
                type="button"
                onClick={handleCopyLink}
                aria-label="Copy article link"
                className="min-h-[44px] px-3 py-2.5 rounded-xl bg-white dark:bg-[#16213A] hover:bg-[#EEF2FF] dark:hover:bg-[#1E2C4A] text-[#101A36] dark:text-white border border-[#CBD5E1] dark:border-[#33466B] font-bold text-xs sm:text-sm flex items-center justify-center gap-2 cursor-pointer transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#2455E6]"
              >
                {copiedLink ? (
                  <>
                    <Check className="w-4 h-4 text-[#047857] dark:text-[#6EE7B7]" aria-hidden="true" />
                    <span>Link Copied</span>
                  </>
                ) : (
                  <>
                    <Copy className="w-4 h-4" aria-hidden="true" />
                    <span>Copy Link</span>
                  </>
                )}
              </button>
            </div>
          </section>
        </div>
      </div>
    </article>
  );
}
