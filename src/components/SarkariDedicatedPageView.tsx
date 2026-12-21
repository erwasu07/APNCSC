import { noticePortal } from '../data/noticePortals';
import React, { useEffect, useMemo, useState } from 'react';
import {
  Bookmark,
  Check,
  Flag,
  Printer,
  Share2,
} from 'lucide-react';
import {
  SARKARI_CATEGORIES,
  isIgnouItem,
  type PostStructuredType,
  type SarkariItem,
} from '../data/sarkariMeta';
import { resolvePostOrg } from '../data/sarkariMigration';
import { computeSarkariStatus } from '../utils/sarkariStatus';
import { useLanguage } from '../contexts/LanguageContext';
import { AdSlot } from './ui';
import { hasValidAdSlot } from './ui/AdSlot';
import { LakeArticle, type LakeAction } from './post/LakeArticle';
import {
  buildPostFaqs,
  getCategoryBreadcrumb,
  getChecklistTitleForType,
  getDocumentsForPost,
  getProcessSectionConfig,
  hasExplicitFee,
  hasRealDataValue,
  isGenericNoticePlaceholder,
  isNonApplicationTemplateType,
  resolveApplicationMode,
  resolveEffectiveTemplateType,
  resolvePostPdfUrl,
  resolvePostPortalUrl,
  splitSummaryParagraphs,
  stripLeadingStepNumber,
  toIsoDate,
} from './post/postHelpers';
import {
  buildBulletinKeyFacts,
  buildFeeNoticeBox,
  buildImportantDateRows,
  extractVacancyTotalLabel,
  formatLongDate,
  getShortOrgName,
  parseAgeLimitRows,
  parseEligibilityBlocks,
} from './post/postBulletinHelpers';
import {
  buildPostEnrichmentData,
  EDITORIAL_AUTHOR_TEXT,
  getRelatedNoticesForPost,
} from './post/postEnrichmentHelpers';
import {
  getDaysSinceClosing,
  isStaleOver90Days,
} from '../utils/postLifecycle';
import { formatPostSeoTitle, SITE_ORIGIN } from '../utils/seoConfig';
import FormArticleView from './post/FormArticleView';

interface SarkariDedicatedPageViewProps {
  item: SarkariItem;
  allPosts?: SarkariItem[];
  onBack: () => void;
  onApplyService: (serviceName: string) => void;
  onShare: (item: SarkariItem) => void;
  onNavigateRoute?: (path: string) => void;
}

const SAVED_POSTS_KEY = 'csc_saved_posts';

const SSC_TIMETABLE_ROWS = [
  {
    exam: 'Coast Guard Enrolled Persons Test (CGEPT) 01/2027 & 02/2027',
    dates: '17 – 18 November 2026',
    mode: 'Computer Based Exam',
  },
  {
    exam: 'Annual Departmental Typing & Stenographer Skill Test 2025',
    dates: '20 – 21 November 2026',
    mode: 'Skill / Typing Test',
  },
  {
    exam: 'Sub-Inspector in Delhi Police & CAPFs Examination (Paper-II)',
    dates: '28 November 2026',
    mode: 'Computer Based Exam',
  },
];

const TITLE_ACCENT_PATTERN =
  /^(.{4,})\s+(e-Admit Card\s*&\s*Exam Time Table|Admit Card\s*(?:20\d{2})?|Final Selection List\s*(?:20\d{2})?|Provisional Selection List\s*(?:20\d{2})?|Selection List\s*(?:20\d{2})?|Provisional Answer Key(?:\s*&\s*Objections)?|Answer Key\s*(?:20\d{2})?|Document Verification(?:\s*Schedule)?|Examination Schedule\s*(?:20\d{2})?|Date Sheet\s*(?:20\d{2})?|Notification\s*(?:20\d{2})?|Recruitment\s*(?:20\d{2})?|Admissions?\s*(?:20\d{2})?|Result\s*(?:20\d{2})?|20\d{2})$/i;

function splitLakeTitle(rawTitle: string): { title: string; accent?: string } {
  const clean = String(rawTitle || '').trim();
  const match = clean.match(TITLE_ACCENT_PATTERN);
  if (match && match[1] && match[2] && match[1].trim().length >= 4) {
    return {
      title: match[1].trim(),
      accent: match[2].trim(),
    };
  }
  return { title: clean };
}

function getLakeCategoryLabel(
  item: SarkariItem,
  effectiveType: PostStructuredType,
  isIgnou: boolean
): string {
  if (isIgnou) return 'IGNOU Update';
  if (item.category === 'scholarships') return 'Scholarships';
  if (item.category === 'govt_schemes' || item.noticeType === 'scheme') {
    return 'Government Schemes';
  }
  switch (effectiveType) {
    case 'admit_card':
      return 'Admit Cards';
    case 'result':
      return 'Results';
    case 'answer_key':
      return 'Answer Keys';
    case 'exam':
      return 'Exam Schedule';
    case 'dv':
      return 'Document Verification';
    case 'admission':
      return 'Admissions';
    case 'upcoming':
      return 'Upcoming Notification';
    default:
      return SARKARI_CATEGORIES[item.category]?.label || 'Jobs & Recruitment';
  }
}

function getFactsSectionTitle(
  item: SarkariItem,
  effectiveType: PostStructuredType
): string {
  if (item.category === 'scholarships') return 'Scholarship at a glance';
  if (item.category === 'govt_schemes' || item.noticeType === 'scheme') {
    return 'Scheme at a glance';
  }
  switch (effectiveType) {
    case 'admit_card':
    case 'exam':
      return 'Exam at a glance';
    case 'result':
      return 'Result at a glance';
    case 'answer_key':
      return 'Answer key at a glance';
    case 'dv':
      return 'Verification at a glance';
    case 'admission':
      return 'Admission at a glance';
    default:
      return 'Recruitment at a glance';
  }
}

export default function SarkariDedicatedPageView(
  props: SarkariDedicatedPageViewProps
) {
  if (props.item.formArticle) {
    return (
      <FormArticleView
        item={props.item}
        onNavigateRoute={props.onNavigateRoute}
      />
    );
  }
  return <SarkariLakePostView key={props.item.id} {...props} />;
}

function SarkariLakePostView({
  item,
  allPosts,
  onApplyService,
  onShare,
  onNavigateRoute,
}: SarkariDedicatedPageViewProps) {
  const { t } = useLanguage();

  const [savedIds, setSavedIds] = useState<string[]>(() => {
    try {
      const raw = localStorage.getItem(SAVED_POSTS_KEY);
      const parsed = raw ? JSON.parse(raw) : [];
      return Array.isArray(parsed) ? parsed : [];
    } catch {
      return [];
    }
  });
  const [sharedFeedback, setSharedFeedback] = useState(false);

  const isSaved = savedIds.includes(item.id);

  const toggleSavePost = () => {
    const next = isSaved
      ? savedIds.filter((id) => id !== item.id)
      : [...savedIds, item.id];
    setSavedIds(next);
    try {
      localStorage.setItem(SAVED_POSTS_KEY, JSON.stringify(next));
    } catch {}
  };

  const statusInfo = useMemo(() => computeSarkariStatus(item), [item]);
  const effectiveType = useMemo(
    () => resolveEffectiveTemplateType(item, statusInfo),
    [item, statusInfo]
  );
  const nonAppTemplate = isNonApplicationTemplateType(effectiveType);
  const appMode = useMemo(() => resolveApplicationMode(item), [item]);
  const isOfflineMode = appMode === 'offline';
  const explicitFee = useMemo(() => hasExplicitFee(item), [item]);

  const orgName = useMemo(() => item.org || resolvePostOrg(item), [item]);
  const shortOrg = useMemo(() => getShortOrgName(orgName), [orgName]);
  const isIgnou = isIgnouItem(item);
  const isEducation = item.section === 'education' || isIgnou;
  const isSscTimetablePost =
    item.id === 'ssc-examination-schedule-cgept-dept-steno-cpo-nov-2026';

  const portalUrl = useMemo(() => resolvePostPortalUrl(item), [item]);
  const pdfUrl = useMemo(
    () => resolvePostPdfUrl(item, portalUrl),
    [item, portalUrl]
  );

  const { intro, remainder } = useMemo(
    () => splitSummaryParagraphs(item.summary || item.shortInfo),
    [item.summary, item.shortInfo]
  );

  const keyFacts = useMemo(() => {
    const baseFacts = buildBulletinKeyFacts(
      item,
      effectiveType,
      statusInfo,
      orgName
    );
    if (
      nonAppTemplate &&
      hasRealDataValue(item.totalPosts) &&
      !isGenericNoticePlaceholder(item.totalPosts) &&
      baseFacts[2]?.label === 'Category'
    ) {
      const compactTotal = String(item.totalPosts).replace(/\s*\([^)]*\)/, '').trim();
      if (compactTotal) {
        baseFacts[2] = {
          label: isEducation ? 'Seats' : 'Vacancies',
          value: compactTotal,
        };
      }
    }
    return baseFacts.map(
      (f) => [f.label, f.value] as [string, string]
    );
  }, [item, effectiveType, statusInfo, orgName, nonAppTemplate, isEducation]);

  const dateRows = useMemo(
    () => buildImportantDateRows(item, effectiveType, statusInfo),
    [item, effectiveType, statusInfo]
  );

  const feeNotice = useMemo(
    () => buildFeeNoticeBox(item, effectiveType),
    [item, effectiveType]
  );

  const vacancyRows = item.vacancyTable || item.departmentBreakdown || [];
  const hasFeeCol = useMemo(
    () => vacancyRows.some((r) => hasRealDataValue(r.fee)),
    [vacancyRows]
  );
  const vacancyTotalLabel = useMemo(
    () => extractVacancyTotalLabel(item, vacancyRows),
    [item, vacancyRows]
  );

  const parsedEligibility = useMemo(
    () => parseEligibilityBlocks(item.eligibility, item.qualification),
    [item.eligibility, item.qualification]
  );

  const ageRows = useMemo(
    () =>
      !nonAppTemplate
        ? parseAgeLimitRows(item.ageLimit, item.ageRelaxationDetails)
        : [],
    [nonAppTemplate, item.ageLimit, item.ageRelaxationDetails]
  );

  const checklistItems = useMemo(
    () => getDocumentsForPost(item, effectiveType),
    [item, effectiveType]
  );
  const checklistTitle = useMemo(
    () => getChecklistTitleForType(effectiveType),
    [effectiveType]
  );

  const processConfig = useMemo(
    () => getProcessSectionConfig(item, effectiveType, statusInfo, portalUrl),
    [item, effectiveType, statusInfo, portalUrl]
  );

  const faqItems = useMemo(
    () => buildPostFaqs(item, effectiveType, orgName, portalUrl, statusInfo),
    [item, effectiveType, orgName, portalUrl, statusInfo]
  );

  const breadcrumbSegments = useMemo(() => {
    const { sectionLabel, sectionPath, categoryLabel } =
      getCategoryBreadcrumb(item);
    if (isIgnou) {
      return [
        { label: t.educationPageTitle || 'Education', href: '/education' },
        { label: 'IGNOU', href: '/education/ignou' },
        { label: item.learnerGroup || orgName },
      ];
    }
    return [
      { label: sectionLabel, href: sectionPath },
      { label: categoryLabel },
    ];
  }, [item, isIgnou, orgName, t.educationPageTitle]);

  const publishedDateText = useMemo(
    () => formatLongDate(item.postDate),
    [item.postDate]
  );
  const lastUpdatedText = useMemo(
    () =>
      formatLongDate(
        item.updatedAt ||
          item.verification?.lastVerified ||
          item.postDate ||
          item.documentDate
      ),
    [item.updatedAt, item.verification?.lastVerified, item.postDate, item.documentDate]
  );
  const verifiedEvidenceDateText = useMemo(() => {
    const raw = item.verification?.lastVerified || item.verification?.verifiedAt;
    return raw ? formatLongDate(raw) : undefined;
  }, [item.verification?.lastVerified, item.verification?.verifiedAt]);

  const staleOver90Days = useMemo(() => isStaleOver90Days(item), [item]);
  const daysSinceClosing = useMemo(() => getDaysSinceClosing(item), [item]);
  const enrichment = useMemo(
    () =>
      buildPostEnrichmentData(
        item,
        effectiveType,
        statusInfo,
        orgName,
        portalUrl
      ),
    [item, effectiveType, statusInfo, orgName, portalUrl]
  );
  const relatedNotices = useMemo(
    () => getRelatedNoticesForPost(item, allPosts || [], 4),
    [item, allPosts]
  );

  // Document title & Schema.org JSON-LD (Article + BreadcrumbList + FAQPage)
  useEffect(() => {
    const prevTitle = document.title;
    document.title = formatPostSeoTitle(item);

    const articleScriptId = 'csc-post-article-schema';
    const breadcrumbScriptId = 'csc-post-breadcrumb-schema';
    const jobScriptId = 'csc-post-structured-schema';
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

    upsertSchema(articleScriptId, {
      '@context': 'https://schema.org',
      '@type': 'Article',
      headline: item.title,
      description: item.summary || item.shortInfo || item.title,
      articleSection: orgName,
      datePublished: toIsoDate(item.postDate) || undefined,
      dateModified:
        toIsoDate(
          item.updatedAt || item.verification?.lastVerified || item.postDate
        ) || undefined,
      author: [
        { '@type': 'Organization', name: 'CSC DOST', url: SITE_ORIGIN },
        { '@type': 'Person', name: 'Wasim Ahmad Khanday' },
      ],
      publisher: { '@type': 'Organization', name: 'CSC DOST', url: SITE_ORIGIN },
      mainEntityOfPage: {
        '@type': 'WebPage',
        '@id': `${SITE_ORIGIN}/post/${item.id}`,
      },
    });

    upsertSchema(breadcrumbScriptId, {
      '@context': 'https://schema.org',
      '@type': 'BreadcrumbList',
      itemListElement: [
        { '@type': 'ListItem', position: 1, name: 'Home', item: `${SITE_ORIGIN}/` },
        ...breadcrumbSegments.map((seg, idx) => ({
          '@type': 'ListItem',
          position: idx + 2,
          name: seg.label,
          item: seg.href
            ? `${SITE_ORIGIN}${seg.href}`
            : `${SITE_ORIGIN}/post/${item.id}`,
        })),
      ],
    });

    const existingJobEl = document.getElementById(jobScriptId);
    if (existingJobEl) {
      existingJobEl.remove();
    }

    if (
      item.excludeAds &&
      document.querySelector('script[src*="adsbygoogle.js"]')
    ) {
      window.location.replace(window.location.href);
    }

    const existingFaqEl = document.getElementById(faqScriptId);
    if (faqItems.length > 0) {
      upsertSchema(faqScriptId, {
        '@context': 'https://schema.org',
        '@type': 'FAQPage',
        mainEntity: faqItems.map((fq) => ({
          '@type': 'Question',
          name: fq.question,
          acceptedAnswer: { '@type': 'Answer', text: fq.answer },
        })),
      });
    } else if (existingFaqEl) {
      existingFaqEl.remove();
    }

    return () => {
      document.title = prevTitle;
      try {
        document.getElementById(articleScriptId)?.remove();
        document.getElementById(breadcrumbScriptId)?.remove();
        document.getElementById(jobScriptId)?.remove();
        document.getElementById(faqScriptId)?.remove();
      } catch {}
    };
  }, [item, orgName, faqItems, breadcrumbSegments]);

  const navigateInternal = (path: string) => {
    if (onNavigateRoute) {
      onNavigateRoute(path);
    } else {
      window.history.pushState(null, '', path);
      window.dispatchEvent(new PopStateEvent('popstate'));
      window.scrollTo({ top: 0, behavior: 'smooth' });
    }
  };

  const handleAssistedApply = (e?: React.MouseEvent) => {
    if (e && !e.metaKey && !e.ctrlKey && e.button === 0) {
      e.preventDefault();
    } else if (e) {
      return;
    }
    onApplyService(
      isEducation
        ? `Admission / Exam Form Assistance: ${item.title}`
        : `Filing Application: ${item.title}`
    );
  };

  const handleShareClick = () => {
    onShare(item);
    setSharedFeedback(true);
    window.setTimeout(() => setSharedFeedback(false), 2000);
  };

  const { title: heroTitle, accent: heroAccent } = useMemo(
    () => splitLakeTitle(item.title),
    [item.title]
  );

  const lakeCategory = useMemo(
    () => getLakeCategoryLabel(item, effectiveType, isIgnou),
    [item, effectiveType, isIgnou]
  );

  const actions = useMemo<LakeAction[]>(() => {
    const list: LakeAction[] = [];
    const seen = new Set<string>();
    const addAction = (text: string, href?: string) => {
      if (!href || !/^https:\/\//i.test(href) || seen.has(href)) return;
      seen.add(href);
      list.push({ text, href });
    };

    const primaryLabel =
      statusInfo.isCancelled || statusInfo.isClosed
        ? `Official ${shortOrg} Notice`
        : effectiveType === 'admit_card'
        ? `Download ${shortOrg} Admit Card`
        : effectiveType === 'result'
        ? `View ${shortOrg} Result`
        : effectiveType === 'answer_key'
        ? `Check ${shortOrg} Answer Key`
        : effectiveType === 'exam'
        ? `Official ${shortOrg} Schedule`
        : effectiveType === 'dv'
        ? `Official ${shortOrg} DV Notice`
        : statusInfo.isUpcoming
        ? `Official ${shortOrg} Portal`
        : isOfflineMode
        ? `Official ${shortOrg} Notification`
        : `Apply on ${shortOrg} Portal`;

    addAction(noticePortal(item.id) === portalUrl ? 'Visit official portal' : primaryLabel, portalUrl);
    if (pdfUrl) {
      addAction(
        effectiveType === 'admit_card'
          ? 'Admit Card Notice PDF'
          : effectiveType === 'result'
          ? 'Official Result PDF'
          : effectiveType === 'answer_key'
          ? 'Official Answer Key PDF'
          : 'Notification PDF',
        pdfUrl
      );
    }
    if (Array.isArray(item.verification?.amendmentUrls)) {
      item.verification.amendmentUrls.forEach((url, idx) => {
        const label =
          effectiveType === 'admit_card' || /tt|time|schedule/i.test(url)
            ? idx === 0
              ? 'Exam Time Table PDF'
              : `Schedule / Amendment PDF #${idx + 1}`
            : `Amendment / Corrigendum PDF${
                item.verification!.amendmentUrls!.length > 1
                  ? ` #${idx + 1}`
                  : ''
              }`;
        addAction(label, url);
      });
    }
    return list;
  }, [
    portalUrl,
    pdfUrl,
    item.verification,
    shortOrg,
    effectiveType,
    statusInfo.isCancelled,
    statusInfo.isClosed,
    statusInfo.isUpcoming,
    isOfflineMode,
  ]);

  const stages = useMemo<
    [string, string, 'done' | 'current' | 'other'][] | undefined
  >(() => {
    if (Array.isArray(item.timelineSteps) && item.timelineSteps.length > 0) {
      return item.timelineSteps.map((step) => [
        step.label,
        step.date || '',
        step.status === 'active'
          ? 'current'
          : step.status === 'done'
          ? 'done'
          : 'other',
      ]);
    }
    return undefined;
  }, [item.timelineSteps]);

  const stepsTitle = useMemo(() => {
    if (!processConfig) return '';
    if (effectiveType === 'application' || effectiveType === 'admission') {
      return 'How to apply';
    }
    return processConfig.title;
  }, [processConfig, effectiveType]);

  const steps = useMemo<[string, string][]>(() => {
    if (!processConfig || !processConfig.steps.length) return [];
    return processConfig.steps.map((s) => [s.title, s.description]);
  }, [processConfig]);

  const reportCorrectionMailto = `mailto:urnxtfd@gmail.com?subject=${encodeURIComponent(
    `Correction Request: ${item.title} (${item.id})`
  )}`;

  const showEligibilitySection =
    !nonAppTemplate &&
    (Boolean(parsedEligibility) ||
      ageRows.length > 0 ||
      Boolean(item.selectionProcess && item.selectionProcess.length > 0));
  const showVacancySection = vacancyRows.length > 0 || isSscTimetablePost;
  const showDatesSection =
    dateRows.length > 0 ||
    Boolean(feeNotice) ||
    (!nonAppTemplate && statusInfo.isClosed && !statusInfo.isCancelled) ||
    statusInfo.isUpcoming;

  const hasWarningAlerts =
    staleOver90Days ||
    Boolean(item.duplicateOfId) ||
    statusInfo.isCancelled ||
    (statusInfo.isClosed && !staleOver90Days && !nonAppTemplate) ||
    statusInfo.verificationStatus === 'needs_verification' ||
    item.id === 'army-agniveer-rally-guide-2026' ||
    Boolean(item.isTentative);

  const canRenderSingleAd =
    hasValidAdSlot() &&
    !item.excludeAds &&
    !item.editorialReviewRequired &&
    steps.length > 0;

  return (
    <LakeArticle
      id={item.id}
      category={lakeCategory}
      title={heroTitle}
      accent={heroAccent}
      subtitle={intro || item.shortInfo || orgName}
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
          {breadcrumbSegments.map((seg, idx) => (
            <React.Fragment key={`${seg.label}-${idx}`}>
              <span aria-hidden="true">/</span>
              {seg.href ? (
                <a
                  href={seg.href}
                  onClick={(e) => {
                    if (!e.metaKey && !e.ctrlKey && e.button === 0) {
                      e.preventDefault();
                      navigateInternal(seg.href!);
                    }
                  }}
                >
                  {seg.label}
                </a>
              ) : (
                <span>{seg.label}</span>
              )}
            </React.Fragment>
          ))}
        </>
      }
      author="Wasim Ahmad Khanday · CSC DOST Editorial Desk"
      published={publishedDateText || item.postDate || 'Recent'}
      updated={
        lastUpdatedText && lastUpdatedText !== publishedDateText
          ? lastUpdatedText
          : undefined
      }
      controls={
        <div className="la-ctrl-row la-no-print">
          <button
            type="button"
            onClick={toggleSavePost}
            aria-pressed={isSaved}
            className={`la-ctrl-btn ${isSaved ? 'is-saved' : ''}`}
          >
            {isSaved ? (
              <Check size={14} aria-hidden="true" />
            ) : (
              <Bookmark size={14} aria-hidden="true" />
            )}
            <span>{isSaved ? 'Saved' : 'Save'}</span>
          </button>
          <button
            type="button"
            onClick={handleShareClick}
            className="la-ctrl-btn"
          >
            <Share2 size={14} aria-hidden="true" />
            <span>{sharedFeedback ? 'Copied' : 'Share'}</span>
          </button>
          <button
            type="button"
            onClick={() => window.print()}
            className="la-ctrl-btn"
          >
            <Printer size={14} aria-hidden="true" />
            <span>Print</span>
          </button>
          <a href={reportCorrectionMailto} className="la-ctrl-btn">
            <Flag size={14} aria-hidden="true" />
            <span>Report correction</span>
          </a>
        </div>
      }
      warning={
        hasWarningAlerts ? (
          <div className="la-alert-stack">
            {staleOver90Days && (
              <div className="la-alert la-alert--closed" role="status">
                <strong>Closed notice</strong> — The submission deadline passed{' '}
                {daysSinceClosing
                  ? `${daysSinceClosing} days ago`
                  : 'over 90 days ago'}{' '}
                (
                {formatLongDate(item.applyEnd || item.lastDate) ||
                  item.applyEnd ||
                  item.lastDate}
                ). Retained for historical reference only.
              </div>
            )}
            {item.duplicateOfId && (
              <div className="la-alert la-alert--info" role="note">
                <strong>Updated notice available.</strong>{' '}
                {item.duplicateNote ||
                  'This archive entry refers to the primary updated notification.'}{' '}
                <a
                  href={`/post/${item.duplicateOfId}`}
                  onClick={(e) => {
                    if (!e.metaKey && !e.ctrlKey && e.button === 0) {
                      e.preventDefault();
                      navigateInternal(`/post/${item.duplicateOfId}`);
                    }
                  }}
                >
                  {t.viewCanonicalNotice || 'View updated notice'}
                </a>
              </div>
            )}
            {statusInfo.isCancelled && (
              <div className="la-alert la-alert--closed" role="alert">
                <strong>Notification Cancelled / Withdrawn.</strong> This notice
                has been cancelled or superseded by {orgName}.
              </div>
            )}
            {!statusInfo.isCancelled &&
              !staleOver90Days &&
              !nonAppTemplate &&
              statusInfo.isClosed && (
                <div className="la-alert la-alert--warn" role="status">
                  <strong>Submission Window Closed.</strong>{' '}
                  {statusInfo.closingTimeNote ||
                    `The deadline (${
                      formatLongDate(item.applyEnd || item.lastDate) ||
                      statusInfo.dateValue
                    }) has passed.`}
                </div>
              )}
            {statusInfo.verificationStatus === 'needs_verification' && (
              <div className="la-alert la-alert--warn" role="note">
                <strong>Pending Official Portal Verification.</strong>{' '}
                {statusInfo.closingTimeNote ||
                  `Confirm live dates directly on ${enrichment.sourceDomain}.`}
              </div>
            )}
            {item.id === 'army-agniveer-rally-guide-2026' && (
              <div className="la-alert la-alert--warn" role="note">
                Last updated 13 Aug 2026. Confirm latest schedule on{' '}
                <a
                  href="https://joinindianarmy.nic.in"
                  target="_blank"
                  rel="noopener noreferrer"
                >
                  joinindianarmy.nic.in
                </a>
                .
              </div>
            )}
            {item.isTentative && (
              <div className="la-alert la-alert--warn" role="note">
                <strong>Tentative Schedule.</strong> Confirm final exam dates on
                your official hall ticket or final authority circular.
              </div>
            )}
          </div>
        ) : undefined
      }
      actions={actions}
      source={
        /^https:\/\//i.test(portalUrl)
          ? {
              text: `${orgName} (${enrichment.sourceDomain})`,
              href: portalUrl,
            }
          : undefined
      }
      verifiedDate={verifiedEvidenceDateText}
      factsTitle={getFactsSectionTitle(item, effectiveType)}
      facts={keyFacts}
      stepsTitle={stepsTitle}
      steps={steps}
      ad={canRenderSingleAd ? <AdSlot hideLabel /> : undefined}
      body={
        <>
          {(remainder || hasRealDataValue(item.advertisementNo)) && (
            <div className="la-body-section">
              <h2>Notification overview</h2>
              {hasRealDataValue(item.advertisementNo) && (
                <p>
                  <strong>Reference / Advt. No:</strong> {item.advertisementNo}
                </p>
              )}
              {remainder && <p>{remainder}</p>}
            </div>
          )}

          {enrichment.quickSummary.length > 0 && (
            <div className="la-body-section">
              <h2>Quick summary</h2>
              <ul>
                {enrichment.quickSummary.map((line, idx) => (
                  <li key={`qs-${idx}`}>{line}</li>
                ))}
              </ul>
            </div>
          )}

          {showDatesSection && (
            <div className="la-body-section">
              <h2>Important dates{feeNotice ? ' & fee' : ''}</h2>
              {dateRows.length > 0 && (
                <div className="la-table-wrap">
                  <table className="la-table">
                    <thead>
                      <tr>
                        <th scope="col" style={{ width: '48%' }}>
                          Event
                        </th>
                        <th scope="col" style={{ width: '52%' }}>
                          Date / Schedule
                        </th>
                      </tr>
                    </thead>
                    <tbody>
                      {dateRows.map((row) => (
                        <tr
                          key={`${row.event}-${row.date}`}
                          className={
                            row.highlight ? 'la-row-highlight' : undefined
                          }
                        >
                          <td>{row.event}</td>
                          <td>{row.date}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}

              {(item.postalAddress || item.envelopeSuperscription) && (
                <div className="la-alert la-alert--info" style={{ marginTop: 12 }}>
                  <strong>Offline submission details.</strong>{' '}
                  {item.postalAddress && (
                    <span>
                      Send completed application to:{' '}
                      <strong>{item.postalAddress}</strong>.{' '}
                    </span>
                  )}
                  {item.envelopeSuperscription && (
                    <span>
                      Superscribe envelope:{' '}
                      <strong>&ldquo;{item.envelopeSuperscription}&rdquo;</strong>.
                    </span>
                  )}
                </div>
              )}

              {feeNotice && feeNotice.rows && feeNotice.rows.length > 0 ? (
                <>
                  <h3>Application fee</h3>
                  <div className="la-table-wrap">
                    <table className="la-table">
                      <thead>
                        <tr>
                          <th scope="col" style={{ width: '58%' }}>
                            Category
                          </th>
                          <th scope="col" style={{ width: '42%' }}>
                            Application fee
                          </th>
                        </tr>
                      </thead>
                      <tbody>
                        {feeNotice.rows.map((row) => (
                          <tr key={row.label}>
                            <td>{row.label}</td>
                            <td>{row.amount}</td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                  {feeNotice.body && (
                    <p style={{ marginTop: 10 }}>
                      <strong>{feeNotice.strongPrefix}</strong> {feeNotice.body}
                    </p>
                  )}
                </>
              ) : feeNotice ? (
                <p style={{ marginTop: 12 }}>
                  <strong>{feeNotice.strongPrefix}</strong> {feeNotice.body}
                </p>
              ) : null}

              {effectiveType === 'upcoming' && (
                <div className="la-alert la-alert--info" style={{ marginTop: 12 }}>
                  <strong>Upcoming window.</strong>{' '}
                  {statusInfo.closingTimeNote ||
                    `${
                      isOfflineMode
                        ? 'Applications open'
                        : 'Online registration opens'
                    } on ${formatLongDate(
                      item.applyStart || item.startDate || statusInfo.dateValue
                    )}.`}
                </div>
              )}
            </div>
          )}

          {showVacancySection && (
            <div className="la-body-section">
              <h2>
                {isSscTimetablePost
                  ? 'Examination timetable'
                  : isEducation
                  ? 'Programme & seat details'
                  : 'Vacancy details'}
              </h2>
              {isSscTimetablePost ? (
                <div className="la-table-wrap">
                  <table className="la-table la-table--multi">
                    <thead>
                      <tr>
                        <th scope="col" style={{ width: '48%' }}>
                          Examination
                        </th>
                        <th scope="col" style={{ width: '28%' }}>
                          Scheduled Dates
                        </th>
                        <th scope="col" style={{ width: '24%' }}>
                          Stage / Mode
                        </th>
                      </tr>
                    </thead>
                    <tbody>
                      {SSC_TIMETABLE_ROWS.map((r) => (
                        <tr key={r.exam}>
                          <td data-label="Examination">{r.exam}</td>
                          <td data-label="Scheduled Dates">{r.dates}</td>
                          <td data-label="Stage / Mode">{r.mode}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              ) : (
                <div className="la-table-wrap">
                  <table className="la-table la-table--multi">
                    <thead>
                      <tr>
                        <th scope="col" style={{ width: '28%' }}>
                          {isEducation ? 'Department' : 'Department / Cadre'}
                        </th>
                        <th scope="col" style={{ width: hasFeeCol ? '28%' : '34%' }}>
                          {isEducation ? 'Programme' : 'Post Name'}
                        </th>
                        <th scope="col" style={{ width: '14%' }}>
                          {isEducation ? 'Seats' : 'Posts'}
                        </th>
                        <th scope="col" style={{ width: hasFeeCol ? '16%' : '24%' }}>
                          Qualification
                        </th>
                        {hasFeeCol && (
                          <th scope="col" style={{ width: '14%' }}>
                            Pay / Fee
                          </th>
                        )}
                      </tr>
                    </thead>
                    <tbody>
                      {vacancyRows.map((row, idx) => (
                        <tr key={`${row.department}-${row.postName}-${idx}`}>
                          <td
                            data-label={
                              isEducation ? 'Department' : 'Department / Cadre'
                            }
                          >
                            {row.department}
                          </td>
                          <td
                            data-label={isEducation ? 'Programme' : 'Post Name'}
                          >
                            {row.postName}
                          </td>
                          <td data-label={isEducation ? 'Seats' : 'Posts'}>
                            <strong>{row.posts}</strong>
                          </td>
                          <td data-label="Qualification">
                            {row.qualification}
                          </td>
                          {hasFeeCol && (
                            <td data-label="Pay / Fee">{row.fee || '—'}</td>
                          )}
                        </tr>
                      ))}
                      {vacancyTotalLabel && (
                        <tr className="la-row-total">
                          <td data-label="Summary">Total</td>
                          <td data-label="Scope">All notified cadres</td>
                          <td
                            data-label={
                              isEducation ? 'Total Seats' : 'Total Posts'
                            }
                          >
                            {vacancyTotalLabel}
                          </td>
                          <td data-label="Note">As per official notice</td>
                          {hasFeeCol && <td data-label="Pay Level">—</td>}
                        </tr>
                      )}
                    </tbody>
                  </table>
                </div>
              )}
            </div>
          )}

          {showEligibilitySection && (
            <div className="la-body-section">
              <h2>Eligibility &amp; selection criteria</h2>
              {parsedEligibility && (
                <>
                  <h3>Educational qualification</h3>
                  <div className="la-qual-grid">
                    {parsedEligibility.cards.map((card, idx) => (
                      <div
                        key={`${card.title || 'qual'}-${idx}`}
                        className="la-qual-card"
                      >
                        {card.title && <h4>{card.title}</h4>}
                        <p>{card.lines.join(' · ')}</p>
                        {card.ref && <small>{card.ref}</small>}
                      </div>
                    ))}
                    {parsedEligibility.note && <p>{parsedEligibility.note}</p>}
                  </div>
                </>
              )}

              {ageRows.length > 0 && (
                <>
                  <h3>Age limit</h3>
                  <div className="la-table-wrap">
                    <table className="la-table">
                      <thead>
                        <tr>
                          <th scope="col" style={{ width: '50%' }}>
                            Category
                          </th>
                          <th scope="col" style={{ width: '50%' }}>
                            Upper age limit
                          </th>
                        </tr>
                      </thead>
                      <tbody>
                        {ageRows.map((row, idx) => (
                          <tr key={`${row.category}-${idx}`}>
                            <td>{row.category}</td>
                            <td>{row.limit}</td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </>
              )}

              {item.selectionProcess && item.selectionProcess.length > 0 && (
                <>
                  <h3>Selection stages</h3>
                  <ol>
                    {item.selectionProcess.map((stage, idx) => (
                      <li key={`${stage}-${idx}`}>
                        {stripLeadingStepNumber(stage)}
                      </li>
                    ))}
                  </ol>
                </>
              )}
            </div>
          )}

          {checklistItems.length > 0 && (
            <div className="la-body-section">
              <h2>{checklistTitle}</h2>
              <ul>
                {checklistItems.map((doc, idx) => (
                  <li key={`${doc}-${idx}`}>{doc}</li>
                ))}
              </ul>
            </div>
          )}

          <div className="la-body-section">
            <h2>Applicant suitability</h2>
            <div className="la-two-col">
              <div className="la-subcard la-subcard--good">
                <h3>Who should apply / proceed</h3>
                <ul>
                  {enrichment.whoShouldApply.map((line, idx) => (
                    <li key={`wsa-${idx}`}>{line}</li>
                  ))}
                </ul>
              </div>
              <div className="la-subcard la-subcard--skip">
                <h3>Who should not apply</h3>
                <ul>
                  {enrichment.whoShouldNotApply.map((line, idx) => (
                    <li key={`wsna-${idx}`}>{line}</li>
                  ))}
                </ul>
              </div>
            </div>
          </div>

          <div className="la-body-section">
            <h2>Common mistakes &amp; next steps</h2>
            <h3>Common mistakes to avoid</h3>
            <ul>
              {enrichment.commonMistakes.map((line, idx) => (
                <li key={`cm-${idx}`}>{line}</li>
              ))}
            </ul>
            <h3>What to do next</h3>
            <ol>
              {enrichment.whatToDoNext.map((step, idx) => (
                <li key={`wtdn-${idx}`}>{stripLeadingStepNumber(step)}</li>
              ))}
            </ol>
          </div>

          <div className="la-body-section">
            <h2>Source &amp; editorial verification</h2>
            <p>
              <strong>Official authority:</strong> {orgName} (
              <a
                href={enrichment.portalUrl}
                target="_blank"
                rel="noopener noreferrer"
              >
                {enrichment.sourceDomain}
              </a>
              )
            </p>
            <p>
              <strong>Last verified:</strong> {enrichment.verifiedDateText}.
              Always cross-check live dates, eligibility criteria, and official
              corrigenda directly on the official portal before{' '}
              {explicitFee && !isOfflineMode
                ? 'payment or submission'
                : 'submission'}
              .
            </p>
            <p>
              <strong>Editorial review:</strong> {EDITORIAL_AUTHOR_TEXT}.{' '}
              <a
                href="/about-us"
                onClick={(e) => {
                  if (!e.metaKey && !e.ctrlKey && e.button === 0) {
                    e.preventDefault();
                    navigateInternal('/about-us');
                  }
                }}
              >
                Editorial policy &amp; VLE verification →
              </a>
            </p>
            <div className="la-source-actions la-no-print">
              <a
                href={enrichment.portalUrl}
                target="_blank"
                rel="noopener noreferrer"
              >
                Official Portal ({enrichment.sourceDomain}) ↗
              </a>
              {pdfUrl && pdfUrl !== enrichment.portalUrl && (
                <a href={pdfUrl} target="_blank" rel="noopener noreferrer">
                  Direct Notification PDF ↗
                </a>
              )}
              <a href={reportCorrectionMailto}>Report a correction ✉</a>
              {breadcrumbSegments[0]?.href && (
                <a
                  href={breadcrumbSegments[0].href}
                  onClick={(e) => {
                    if (!e.metaKey && !e.ctrlKey && e.button === 0) {
                      e.preventDefault();
                      navigateInternal(breadcrumbSegments[0].href!);
                    }
                  }}
                >
                  Browse All {breadcrumbSegments[0].label}
                </a>
              )}
            </div>
          </div>
        </>
      }
      extra={
        !statusInfo.isClosed && !statusInfo.isCancelled ? (
          <section
            className="la-csc-desk la-no-print"
            aria-label="Optional CSC Assisted Filing Desk"
          >
            <div>
              <strong>Optional CSC Assisted Desk</strong>
              <small>
                Need help formatting photos, PDFs, or submitting via an
                authorised CSC VLE desk? This is an optional paid citizen
                service, separate from the free official portal above.
              </small>
            </div>
            <button
              type="button"
              onClick={() => handleAssistedApply()}
              className="la-csc-btn"
            >
              {isOfflineMode
                ? 'Request Form Assistance (Optional)'
                : 'CSC Assisted Filing (Optional)'}
            </button>
          </section>
        ) : undefined
      }
      faq={faqItems.map((fq) => [fq.question, fq.answer] as [string, string])}
      related={relatedNotices.map((rel) => ({
        text: rel.title,
        subtext: `${rel.relationLabel}${
          rel.dateText ? ` · ${rel.dateText}` : ''
        }`,
        href: `/post/${rel.id}`,
      }))}
      stages={stages}
      checks={
        checklistItems.length > 0 &&
        (effectiveType === 'admit_card' ||
          effectiveType === 'exam' ||
          effectiveType === 'dv' ||
          effectiveType === 'application' ||
          effectiveType === 'admission')
          ? checklistItems
          : undefined
      }
    />
  );
}
