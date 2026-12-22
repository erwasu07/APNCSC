import {assistedArticle} from '../../utils/assistedArticle';
import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  AlertTriangle,
  Bookmark,
  Check,
  CheckCircle2,
  Copy,
  Download,
  ExternalLink,
  Eye,
  Printer,
  Share2,
  Youtube,
} from 'lucide-react';
import type { FormArticleLinkItem, SarkariItem } from '../../data/sarkariMeta';
import { formatPostSeoDescription, formatPostSeoTitle, SITE_ORIGIN } from '../../utils/seoConfig';
import { LakeArticle, type LakeAction } from './LakeArticle';
import { formatLongDate } from './postBulletinHelpers';
import { stripLeadingStepNumber, toIsoDate } from './postHelpers';
import { AdSlot } from '../ui';
import { hasValidAdSlot } from '../ui/AdSlot';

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

const SAVED_POSTS_KEY = 'csc_saved_posts';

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
  const [copiedLink, setCopiedLink] = useState(false);
  const [savedIds, setSavedIds] = useState<string[]>(() => {
    try {
      const raw = localStorage.getItem(SAVED_POSTS_KEY);
      const parsed = raw ? JSON.parse(raw) : [];
      return Array.isArray(parsed) ? parsed : [];
    } catch {
      return [];
    }
  });
  const printFrameRef = useRef<HTMLIFrameElement | null>(null);

  const isSaved = savedIds.includes(item.id);
  const toggleSavePost = () => {
    const next = isSaved ? savedIds.filter((id) => id !== item.id) : [...savedIds, item.id];
    setSavedIds(next);
    try {
      localStorage.setItem(SAVED_POSTS_KEY, JSON.stringify(next));
    } catch {}
  };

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
        { '@type': 'Person', name: 'Er. Wasu' },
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

    if (item.excludeAds && document.querySelector('script[src*="adsbygoogle.js"]')) {
      window.location.replace(window.location.href);
    }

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
          className="la-ctrl-btn"
          style={{ background: '#145de4', color: '#fff', borderColor: '#145de4' }}
        >
          <Download size={15} aria-hidden="true" />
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
          className="la-ctrl-btn"
        >
          <Eye size={15} aria-hidden="true" />
          <span>{link.buttonText || 'View PDF'}</span>
        </a>
      );
    }
    return (
      <a
        href={safeUrl}
        target="_blank"
        rel="noopener noreferrer"
        className="la-ctrl-btn"
      >
        <span>{link.buttonText || 'Open Link'}</span>
        <ExternalLink size={14} aria-hidden="true" />
      </a>
    );
  };

  const actions: LakeAction[] = [
    {
      text: isDownloading ? 'Preparing PDF...' : 'Download CBDC Form PDF',
      href: pdfUrl,
      download: pdfFileName,
      onClick: handleDownloadPdf,
    },
    ...(isSafeArticleHref(cfg.digitalRationCardGuide.url)
      ? [
          {
            text: cfg.digitalRationCardGuide.buttonText || 'Digital Ration Card Portal',
            href: cfg.digitalRationCardGuide.url,
          },
        ]
      : []),
  ];

  const publishedDateText = formatLongDate(item.postDate) || item.postDate || 'Recent';
  const updatedDateText = item.updatedAt ? formatLongDate(item.updatedAt) || item.updatedAt : undefined;
  const verifiedEvidence = item.verification?.lastVerified || item.verification?.verifiedAt;
  const verifiedDateText = verifiedEvidence ? formatLongDate(verifiedEvidence) || verifiedEvidence : undefined;

  const steps: [string, string][] = cfg.howToFillSteps.map((raw, idx) => {
    const cleaned = stripLeadingStepNumber(raw.replace(/^Step\s*\d+\s*:\s*/i, ''));
    return [`Step ${idx + 1}`, cleaned];
  });

  const canRenderSingleAd =
    hasValidAdSlot() && !item.excludeAds && !item.editorialReviewRequired && steps.length > 0;

  return (
    <LakeArticle
      assisted={assistedArticle(item)}
      id={item.id}
      category="Government Schemes · Jammu & Kashmir"
      title={item.title}
      subtitle={`Original ${cfg.documentMeta.totalPages}-page ${cfg.documentMeta.paperSize} blank ${cfg.documentMeta.documentName} ready to download, preview, and print (${cfg.documentMeta.downloadFee}).`}
      onNavigate={navigateInternal}
      trail={
        <>
          <a
            href="/"
            onClick={(e) => {
              if (!e.metaKey && !e.ctrlKey && e.button === 0) {
                e.preventDefault();
                navigateInternal('/');
              }
            }}
          >
            Home
          </a>
          <span aria-hidden="true">/</span>
          <a
            href="/schemes"
            onClick={(e) => {
              if (!e.metaKey && !e.ctrlKey && e.button === 0) {
                e.preventDefault();
                navigateInternal('/schemes');
              }
            }}
          >
            Government Schemes
          </a>
          <span aria-hidden="true">/</span>
          <span>{cfg.documentMeta.documentName}</span>
        </>
      }
      author="Er. Wasu · CSC DOST Editorial Desk"
      published={publishedDateText}
      updated={updatedDateText}
      controls={
        <div className="la-ctrl-row la-no-print">
          <button
            type="button"
            onClick={toggleSavePost}
            aria-pressed={isSaved}
            className={`la-ctrl-btn ${isSaved ? 'is-saved' : ''}`}
          >
            {isSaved ? <Check size={14} aria-hidden="true" /> : <Bookmark size={14} aria-hidden="true" />}
            <span>{isSaved ? 'Saved' : 'Save'}</span>
          </button>
          <a
            href={pdfUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="la-ctrl-btn"
          >
            <Eye size={14} aria-hidden="true" />
            <span>Preview PDF</span>
          </a>
          <button
            type="button"
            onClick={handlePrintPdf}
            disabled={isPrinting}
            className="la-ctrl-btn"
          >
            <Printer size={14} aria-hidden="true" />
            <span>{isPrinting ? 'Opening Print...' : 'Print Form'}</span>
          </button>
        </div>
      }
      warning={
        metaStatus.checked && !metaStatus.exists ? (
          <div className="la-alert-stack">
            <div className="la-alert la-alert--closed" role="alert">
              <AlertTriangle size={16} style={{ display: 'inline', verticalAlign: 'text-bottom', marginRight: 6 }} aria-hidden="true" />
              <strong>PDF temporarily unavailable.</strong> The PDF file is currently missing from storage.
            </div>
          </div>
        ) : actionMessage ? (
          <div className="la-alert-stack">
            <div
              className={`la-alert ${actionMessage.type === 'success' ? 'la-alert--info' : 'la-alert--closed'}`}
              role="status"
            >
              {actionMessage.type === 'success' && (
                <CheckCircle2 size={16} style={{ display: 'inline', verticalAlign: 'text-bottom', marginRight: 6 }} aria-hidden="true" />
              )}
              {actionMessage.text}
            </div>
          </div>
        ) : undefined
      }
      actions={actions}
      source={
        isSafeArticleHref(cfg.digitalRationCardGuide.url)
          ? { text: 'J&K FCS&CA SmartPDS Portal', href: cfg.digitalRationCardGuide.url }
          : undefined
      }
      verifiedDate={verifiedDateText}
      factsTitle="Document at a glance"
      facts={[
        ['Category', cfg.documentMeta.beneficiaryCategory],
        ['Format & Size', `${cfg.documentMeta.fileFormat} · ${metaStatus.fileSizeFormatted || cfg.documentMeta.fileSize}`],
        ['Pages & Paper', `${cfg.documentMeta.totalPages} · ${cfg.documentMeta.paperSize}`],
        [
          'Fee',
          typeof metaStatus.downloadCount === 'number' && metaStatus.downloadCount > 0
            ? `${cfg.documentMeta.downloadFee} (${metaStatus.downloadCount.toLocaleString()} downloads)`
            : cfg.documentMeta.downloadFee,
        ],
      ]}
      stepsTitle={cfg.howToFillHeading || 'How to Fill the CBDC Form'}
      steps={steps}
      ad={canRenderSingleAd ? <AdSlot hideLabel /> : undefined}
      body={
        <>
          <figure style={{ margin: '0 0 22px 0', borderRadius: 12, overflow: 'hidden', border: '1px solid var(--line)' }}>
            {featuredImageUrl === '/images/jk-cbdc-ration-banner-2026.jpg' ? (
              <picture>
                <source
                  type="image/avif"
                  srcSet="/images/jk-cbdc-ration-banner-2026.avif 1200w"
                  sizes="(max-width: 640px) 100vw, (max-width: 1024px) 92vw, 720px"
                />
                <source
                  type="image/webp"
                  srcSet="/images/jk-cbdc-ration-banner-2026-480.webp 480w, /images/jk-cbdc-ration-banner-2026-800.webp 800w, /images/jk-cbdc-ration-banner-2026.webp 1200w"
                  sizes="(max-width: 640px) 100vw, (max-width: 1024px) 92vw, 720px"
                />
                <img
                  src="/images/jk-cbdc-ration-banner-2026.jpg"
                  alt={cfg.featuredImageAlt || item.title}
                  width={1200}
                  height={670}
                  fetchPriority="high"
                  loading="eager"
                  decoding="async"
                  style={{ width: '100%', height: 'auto', display: 'block', objectFit: 'cover' }}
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
                style={{ width: '100%', height: 'auto', display: 'block', objectFit: 'cover' }}
              />
            )}
          </figure>

          <div className="la-body-section">
            <h2>Introduction</h2>
            {cfg.introParagraphs.map((para, idx) => (
              <p key={idx}>{para}</p>
            ))}
          </div>

          <div className="la-body-section">
            <h2>{cfg.whatIsCbdcHeading || 'What is CBDC?'}</h2>
            {cfg.whatIsCbdcParagraphs.map((para, idx) => (
              <p key={idx}>{para}</p>
            ))}
          </div>

          <div className="la-body-section">
            <h2>{cfg.whoShouldFillHeading || 'Who Should Fill Out This Form?'}</h2>
            <ul>
              {cfg.whoShouldFill.map((point, idx) => (
                <li key={idx}>{point}</li>
              ))}
            </ul>
          </div>

          <div className="la-body-section">
            <h2>{cfg.requiredDetailsHeading || 'Required Details'}</h2>
            <p>Keep the following household and Aadhaar information ready before filling out the 1-page form:</p>
            <div className="la-table-wrap">
              <table className="la-table">
                <thead>
                  <tr>
                    <th scope="col" style={{ width: '40%' }}>Form Field</th>
                    <th scope="col">Information to Enter</th>
                  </tr>
                </thead>
                <tbody>
                  {cfg.requiredDetailsTable.map((row, idx) => (
                    <tr key={idx}>
                      <td><strong>{row.field}</strong></td>
                      <td>{row.details}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>

          <div className="la-body-section">
            <h2>Document specifications</h2>
            <div className="la-table-wrap">
              <table className="la-table">
                <tbody>
                  {docRows.map((row) => (
                    <tr key={row.label}>
                      <td style={{ width: '42%' }}><strong>{row.label}</strong></td>
                      <td>{row.value}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>

          <div className="la-body-section">
            <h2>{cfg.digitalRationCardGuide.heading}</h2>
            <p>{cfg.digitalRationCardGuide.intro}</p>
            <ol>
              {cfg.digitalRationCardGuide.steps.map((s, idx) => (
                <li key={idx}>{s}</li>
              ))}
            </ol>
            <div className="la-source-actions">
              <a
                href={
                  isSafeArticleHref(cfg.digitalRationCardGuide.url)
                    ? cfg.digitalRationCardGuide.url
                    : 'https://jk.smartpds.nic.in/'
                }
                target="_blank"
                rel="noopener noreferrer"
                className="la-ctrl-btn"
              >
                <span>{cfg.digitalRationCardGuide.buttonText || 'Download Digital Ration Card'}</span>
                <ExternalLink size={14} aria-hidden="true" />
              </a>
            </div>
          </div>

          <div className="la-body-section">
            <h2>{cfg.aadhaarMobileCheckGuide.heading}</h2>
            <p>{cfg.aadhaarMobileCheckGuide.intro}</p>
            <ol>
              {cfg.aadhaarMobileCheckGuide.steps.map((s, idx) => (
                <li key={idx}>{s}</li>
              ))}
            </ol>
            <div className="la-source-actions">
              <a
                href={
                  isSafeArticleHref(cfg.aadhaarMobileCheckGuide.url)
                    ? cfg.aadhaarMobileCheckGuide.url
                    : 'https://uidai.gov.in/en'
                }
                target="_blank"
                rel="noopener noreferrer"
                className="la-ctrl-btn"
              >
                <span>{cfg.aadhaarMobileCheckGuide.buttonText || 'Check Aadhaar Linked Mobile Number'}</span>
                <ExternalLink size={14} aria-hidden="true" />
              </a>
            </div>
          </div>

          <div className="la-body-section">
            <h2>Official resources &amp; form links</h2>
            <div className="la-table-wrap">
              <table className="la-table">
                <thead>
                  <tr>
                    <th scope="col">Resource / Portal</th>
                    <th scope="col" style={{ textAlign: 'right' }}>Action</th>
                  </tr>
                </thead>
                <tbody>
                  {cfg.importantLinks.map((link, idx) => (
                    <tr key={link.id || idx} className={link.highlight ? 'la-row-highlight' : undefined}>
                      <td>
                        <strong>{link.label}</strong>
                        {link.kind === 'external' && <small>{link.url}</small>}
                      </td>
                      <td style={{ textAlign: 'right' }}>{renderImportantLinkButton(link)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>

          {youtubeId && (
            <div className="la-body-section">
              <h2>
                <Youtube size={20} style={{ color: '#dc2626' }} aria-hidden="true" />
                {cfg.youtubeSectionHeading || 'Watch Complete CBDC Form Filling Process'}
              </h2>
              <div style={{ position: 'relative', width: '100%', aspectRatio: '16 / 9', borderRadius: 12, overflow: 'hidden', border: '1px solid var(--line)', background: '#000' }}>
                <iframe
                  src={`https://www.youtube-nocookie.com/embed/${youtubeId}`}
                  title={cfg.youtubeSectionHeading || 'Watch Complete CBDC Form Filling Process'}
                  loading="lazy"
                  allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share"
                  allowFullScreen
                  style={{ width: '100%', height: '100%', border: 0 }}
                />
              </div>
            </div>
          )}

          <div className="la-body-section">
            <div className="la-alert la-alert--warn" role="note">
              <strong>Important Notice</strong>
              <ul>
                {cfg.importantNoticeLines.map((line, idx) => (
                  <li key={idx}>{line}</li>
                ))}
              </ul>
            </div>
          </div>
        </>
      }
      extra={
        <section className="la-no-print" aria-label="Share this form guide">
          <h2>
            <Share2 size={18} style={{ color: 'var(--link)' }} aria-hidden="true" />
            Share this update
          </h2>
          <div className="la-ctrl-row">
            <a href={whatsappShareHref} target="_blank" rel="noopener noreferrer" className="la-ctrl-btn">
              WhatsApp
            </a>
            <a href={facebookShareHref} target="_blank" rel="noopener noreferrer" className="la-ctrl-btn">
              Facebook
            </a>
            <a href={telegramShareHref} target="_blank" rel="noopener noreferrer" className="la-ctrl-btn">
              Telegram
            </a>
            <button type="button" onClick={handleCopyLink} className="la-ctrl-btn">
              {copiedLink ? <Check size={14} aria-hidden="true" /> : <Copy size={14} aria-hidden="true" />}
              <span>{copiedLink ? 'Link Copied' : 'Copy Link'}</span>
            </button>
          </div>
        </section>
      }
      faq={faqs.map((f) => [f.question, f.answer] as [string, string])}
      related={[
        { text: 'Browse all Government Schemes', href: '/schemes' },
        { text: 'J&K Ration Card Assistance Service', href: '/service/csc-ration' },
      ]}
      checks={[
        'Printed 1-page A4 CBDC collection form',
        '12-digit Ration Card Number (AAY / PHH)',
        'Aadhaar Card copies of Head & family members',
        'Aadhaar-linked active mobile number for OTP',
      ]}
    />
  );
}
