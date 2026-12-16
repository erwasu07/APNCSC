import React, { useEffect, useMemo, useState } from 'react';
import {
  isIgnouItem,
  isRecruitmentSarkariItem,
  type SarkariItem,
} from '../data/sarkariMeta';
import { resolvePostOrg } from '../data/sarkariMigration';
import { computeSarkariStatus } from '../utils/sarkariStatus';
import { useLanguage } from '../contexts/LanguageContext';
import { buildWhatsAppNotification } from '../utils/whatsappFormatter';
import { AdSlot } from './ui';
import {
  buildPostFaqs,
  getCategoryBreadcrumb,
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
  computeBulletinSeal,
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
import './post/post-bulletin.css';

interface SarkariDedicatedPageViewProps {
  item: SarkariItem;
  allPosts?: SarkariItem[];
  onBack: () => void;
  onApplyService: (serviceName: string) => void;
  onShare: (item: SarkariItem) => void;
  onNavigateRoute?: (path: string) => void;
}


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

export default function SarkariDedicatedPageView(props: SarkariDedicatedPageViewProps) {
  if (props.item.formArticle) {
    return <FormArticleView item={props.item} onNavigateRoute={props.onNavigateRoute} />;
  }
  return <SarkariBulletinPageView {...props} />;
}

function SarkariBulletinPageView({
  item,
  allPosts,
  onApplyService,
  onShare,
  onNavigateRoute,
}: SarkariDedicatedPageViewProps) {
  const { t } = useLanguage();
  const [summaryExpanded, setSummaryExpanded] = useState(true);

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

  const whatsappShareUrl = useMemo(
    () => buildWhatsAppNotification(item).whatsappShareUrl,
    [item]
  );

  const seal = useMemo(
    () => computeBulletinSeal(item, effectiveType, statusInfo),
    [item, effectiveType, statusInfo]
  );

  const keyFacts = useMemo(
    () => buildBulletinKeyFacts(item, effectiveType, statusInfo, orgName),
    [item, effectiveType, statusInfo, orgName]
  );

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

  const processConfig = useMemo(
    () => getProcessSectionConfig(item, effectiveType, statusInfo, portalUrl),
    [item, effectiveType, statusInfo, portalUrl]
  );

  const faqItems = useMemo(
    () => buildPostFaqs(item, effectiveType, orgName, portalUrl, statusInfo),
    [item, effectiveType, orgName, portalUrl, statusInfo]
  );

  const breadcrumbSegments = useMemo(() => {
    const { sectionLabel, sectionPath, categoryLabel } = getCategoryBreadcrumb(item);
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
        item.updatedAt || item.verification?.lastVerified || item.postDate || item.documentDate
      ),
    [item.updatedAt, item.verification?.lastVerified, item.postDate, item.documentDate]
  );

  const staleOver90Days = useMemo(() => isStaleOver90Days(item), [item]);
  const daysSinceClosing = useMemo(() => getDaysSinceClosing(item), [item]);
  const enrichment = useMemo(
    () => buildPostEnrichmentData(item, effectiveType, statusInfo, orgName, portalUrl),
    [item, effectiveType, statusInfo, orgName, portalUrl]
  );
  const relatedNotices = useMemo(
    () => getRelatedNoticesForPost(item, allPosts || [], 4),
    [item, allPosts]
  );

  // Document title & Schema.org JSON-LD (Always Article + BreadcrumbList; JobPosting conditionally + FAQPage)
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

    const articlePayload = {
      '@context': 'https://schema.org',
      '@type': 'Article',
      headline: item.title,
      description: item.summary || item.shortInfo || item.title,
      articleSection: orgName,
      datePublished: toIsoDate(item.postDate) || undefined,
      dateModified:
        toIsoDate(item.updatedAt || item.verification?.lastVerified || item.postDate) || undefined,
      author: [
        {
          '@type': 'Organization',
          name: 'CSC DOST',
          url: SITE_ORIGIN,
        },
        {
          '@type': 'Person',
          name: 'Wasim Ahmad Khanday',
        },
      ],
      publisher: {
        '@type': 'Organization',
        name: 'CSC DOST',
        url: SITE_ORIGIN,
      },
      mainEntityOfPage: {
        '@type': 'WebPage',
        '@id': `${SITE_ORIGIN}/post/${item.id}`,
      },
    };
    upsertSchema(articleScriptId, articlePayload);

    const breadcrumbListItems = [
      { '@type': 'ListItem', position: 1, name: 'Home', item: `${SITE_ORIGIN}/` },
      ...breadcrumbSegments.map((seg, idx) => ({
        '@type': 'ListItem',
        position: idx + 2,
        name: seg.label,
        item: seg.href ? `${SITE_ORIGIN}${seg.href}` : `${SITE_ORIGIN}/post/${item.id}`,
      })),
    ];
    upsertSchema(breadcrumbScriptId, {
      '@context': 'https://schema.org',
      '@type': 'BreadcrumbList',
      itemListElement: breadcrumbListItems,
    });

    // Only emit Article, BreadcrumbList, FAQPage, Organization and WebSite schemas;
    // remove any leftover JobPosting script from previous views to stay compliant.
    const existingJobEl = document.getElementById(jobScriptId);
    if (existingJobEl) {
      existingJobEl.remove();
    }

    if (item.excludeAds && document.querySelector('script[src*="adsbygoogle.js"]')) {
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
          acceptedAnswer: {
            '@type': 'Answer',
            text: fq.answer,
          },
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
  }, [
    item,
    effectiveType,
    orgName,
    portalUrl,
    statusInfo.isClosed,
    statusInfo.isCancelled,
    statusInfo.isOpen,
    statusInfo.isUpcoming,
    faqItems,
    breadcrumbSegments,
  ]);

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

  // Sequential section numbering (1, 2, 3...) without skipping gaps if optional sections omit
  let sectionCounter = 0;
  const nextSectionNumber = () => ++sectionCounter;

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

  const tocItems: { id: string; label: string }[] = [
    ...(enrichment.quickSummary.length > 0 ? [{ id: 'pb-sec-quick-summary', label: 'Quick summary' }] : []),
    ...(showDatesSection ? [{ id: 'pb-sec-dates', label: 'Important dates & fee' }] : []),
    ...(showVacancySection
      ? [
          {
            id: 'pb-sec-vacancy',
            label: isSscTimetablePost
              ? 'Examination timetable'
              : isEducation
              ? 'Programme & seat details'
              : 'Vacancy details',
          },
        ]
      : []),
    ...(showEligibilitySection ? [{ id: 'pb-sec-eligibility', label: 'Eligibility criteria' }] : []),
    ...(checklistItems.length > 0 ? [{ id: 'pb-sec-docs', label: 'Documents required' }] : []),
    ...(processConfig && processConfig.steps.length > 0
      ? [
          {
            id: 'pb-sec-process',
            label:
              effectiveType === 'application' || effectiveType === 'admission'
                ? 'How to apply'
                : processConfig.title,
          },
        ]
      : []),
    { id: 'pb-sec-applicability', label: 'Applicant suitability' },
    { id: 'pb-sec-mistakes', label: 'Common mistakes' },
    { id: 'pb-sec-next', label: 'What to do next' },
    ...(faqItems.length > 0 ? [{ id: 'pb-sec-faq', label: 'Frequently asked questions' }] : []),
    { id: 'pb-sec-source', label: 'Source & verification' },
    ...(relatedNotices.length > 0 ? [{ id: 'pb-sec-related', label: 'Related notices' }] : []),
  ];

  const reportCorrectionMailto = `mailto:urnxtfd@gmail.com?subject=${encodeURIComponent(
    `Correction Request: ${item.title} (${item.id})`
  )}`;

  return (
    <article
      aria-labelledby="post-page-h1"
      className="post-bulletin"
    >
      <div className="pb-layout-grid">
      <div className="pb-sheet">
        {/* 1. LETTERHEAD STRIP */}
        <div className="pb-letterhead">
          <div className="pb-lh-left">
            <div className="pb-crest" aria-hidden="true">
              CD
            </div>
            <div className="pb-lh-brand-wrap">
              <div className="pb-lh-brand">CSC DOST</div>
              <div className="pb-lh-sub">
                Independent citizen information portal · cscdost.com
              </div>
            </div>
          </div>

          <div className="pb-lh-right">
            <div className="pb-lh-doc-type">{orgName}</div>
            {lastUpdatedText && (
              <div className="pb-lh-updated">Updated {lastUpdatedText}</div>
            )}
          </div>
        </div>

        {/* Compact Article Header Utility & Source Navigation Strip (Hidden in Print) */}
        <div className="pb-header-actions pb-print-hide" aria-label="Bulletin quick actions">
          <div className="pb-header-nav-group">
            {breadcrumbSegments[0]?.href && (
              <a
                href={breadcrumbSegments[0].href}
                onClick={(e) => {
                  if (!e.metaKey && !e.ctrlKey && e.button === 0) {
                    e.preventDefault();
                    navigateInternal(breadcrumbSegments[0].href!);
                  }
                }}
                className="pb-header-link"
              >
                ← All {breadcrumbSegments[0].label}
              </a>
            )}
            <a
              href={portalUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="pb-header-link"
            >
              Official Source ({enrichment.sourceDomain}) ↗
            </a>
          </div>
          <div className="pb-header-nav-group">
            <button
              type="button"
              onClick={() => window.print()}
              className="pb-header-action-btn"
            >
              Print Bulletin
            </button>
          </div>
        </div>

        <div className="pb-body">
          {/* Contextual Callouts (Stale Closed / Duplicate continuity / Cancellation / Verification / Agniveer guide notice) */}
          {(staleOver90Days ||
            item.duplicateOfId ||
            statusInfo.isCancelled ||
            statusInfo.verificationStatus === 'needs_verification' ||
            item.id === 'army-agniveer-rally-guide-2026' ||
            item.isTentative) && (
            <div className="pb-status-stack">
              {staleOver90Days && (
                <div className="pb-notice pb-notice--closed" role="status">
                  <strong>Closed</strong> — The submission deadline passed{' '}
                  {daysSinceClosing ? `${daysSinceClosing} days ago` : 'over 90 days ago'} (
                  {formatLongDate(item.applyEnd || item.lastDate) || item.applyEnd || item.lastDate}).
                  This bulletin stays live for historical reference only.
                </div>
              )}

              {item.duplicateOfId && (
                <div className="pb-notice pb-notice--info" role="note">
                  <strong>Updated notice available.</strong>{' '}
                  {item.duplicateNote ||
                    'This archive entry refers to the same notification as the primary notice.'}{' '}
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
                <div className="pb-notice pb-notice--warn" role="alert">
                  <strong>Notification Cancelled / Withdrawn.</strong> This notice has
                  been cancelled or superseded by the issuing authority.
                </div>
              )}

              {statusInfo.verificationStatus === 'needs_verification' && (
                <div className="pb-notice pb-notice--warn" role="note">
                  <strong>Pending Official Portal Verification.</strong>{' '}
                  {statusInfo.closingTimeNote ||
                    'Please verify live dates and eligibility directly on the official authority website.'}
                </div>
              )}

              {item.id === 'army-agniveer-rally-guide-2026' && (
                <div className="pb-notice pb-notice--warn" role="note">
                  Last updated 13 Aug 2026. Confirm the latest details on the official site (
                  <a
                    href="https://joinindianarmy.nic.in"
                    target="_blank"
                    rel="noopener noreferrer"
                  >
                    joinindianarmy.nic.in
                  </a>
                  ).
                </div>
              )}

              {item.isTentative && (
                <div className="pb-notice pb-notice--warn" role="note">
                  <strong>Tentative Schedule.</strong> This schedule is tentative for
                  advance planning. Confirm final dates on your official hall ticket.
                </div>
              )}
            </div>
          )}

          {/* 2. TITLE BLOCK (Breadcrumb + H1 + CSS 150px Circular Seal) */}
          <nav aria-label="Breadcrumb" className="pb-breadcrumb">
            {breadcrumbSegments.map((seg, idx) => (
              <React.Fragment key={`${seg.label}-${idx}`}>
                {idx > 0 && (
                  <span className="pb-breadcrumb-sep" aria-hidden="true">
                    ›
                  </span>
                )}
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
          </nav>

          <div className="pb-title-grid">
            <div className="pb-title-text">
              <h1 id="post-page-h1" className="pb-h1">
                {item.title}
              </h1>

              <div className="pb-title-meta">
                {publishedDateText && <span>Published {publishedDateText}</span>}
                {lastUpdatedText && (
                  <span>Last updated {lastUpdatedText}</span>
                )}
                {hasRealDataValue(item.advertisementNo) && (
                  <span className="pb-advt-tag">{item.advertisementNo}</span>
                )}
              </div>
            </div>

            <div className="pb-seal-wrap">
              <div
                className={`pb-seal ${seal.isClosed ? 'pb-seal--closed' : ''}`}
                aria-label={`${seal.kicker} ${seal.main} ${seal.sub}`}
              >
                <span className="pb-seal-kicker">{seal.kicker}</span>
                <span
                  className={`pb-seal-main ${
                    seal.compactMain ? 'pb-seal-main--compact' : ''
                  }`}
                >
                  {seal.main}
                </span>
                <span className="pb-seal-sub">{seal.sub}</span>
              </div>
            </div>
          </div>

          {/* 3. SUBJECT BOX */}
          {intro && (
            <div className="pb-subject">
              <span className="pb-subject-label">Subject:</span> {intro}
              {remainder && <p>{remainder}</p>}
            </div>
          )}

          {/* 4. KEY-FACTS GRID (4 cells: 2x2 mobile, 4-col desktop) */}
          <section aria-label="Key notification facts" className="pb-facts">
            {keyFacts.map((fact) => (
              <div key={fact.label} className="pb-fact-cell">
                <div className="pb-fact-label">{fact.label}</div>
                <div className="pb-fact-value">{fact.value}</div>
              </div>
            ))}
          </section>

          {/* COLLAPSIBLE QUICK SUMMARY SECTION */}
          {enrichment.quickSummary.length > 0 && (
            <section className="pb-section" aria-labelledby="pb-sec-quick-summary">
              <div className="pb-h2 pb-h2--toggle-row">
                <div className="pb-h2-title-group">
                  <span className="pb-sec-num">{nextSectionNumber()}.</span>
                  <h2 id="pb-sec-quick-summary" className="pb-h2-heading">
                    Quick summary
                  </h2>
                </div>
                <button
                  type="button"
                  aria-expanded={summaryExpanded}
                  aria-controls="pb-quick-summary-list"
                  onClick={() => setSummaryExpanded((prev) => !prev)}
                  className="pb-summary-toggle pb-print-hide"
                >
                  {summaryExpanded ? 'Collapse' : `Expand (${enrichment.quickSummary.length})`}
                </button>
              </div>
              <ul
                id="pb-quick-summary-list"
                className={`pb-prose-list ${summaryExpanded ? '' : 'pb-summary-body--collapsed'}`}
              >
                {enrichment.quickSummary.map((line, idx) => (
                  <li key={`qs-${idx}`}>{line}</li>
                ))}
              </ul>
            </section>
          )}

          {/* 5+. NUMBERED SECTION 1: IMPORTANT DATES & FEE NOTICE */}
          {showDatesSection && (
            <section className="pb-section" aria-labelledby="pb-sec-dates">
              <h2 id="pb-sec-dates" className="pb-h2">
                <span className="pb-sec-num">{nextSectionNumber()}.</span>
                <span>Important dates</span>
              </h2>

              {dateRows.length > 0 && (
                <div className="pb-table-wrap">
                  <table className="pb-table">
                    <thead>
                      <tr>
                        <th scope="col" style={{ width: '48%' }}>
                          Event
                        </th>
                        <th scope="col" style={{ width: '52%' }}>
                          Date
                        </th>
                      </tr>
                    </thead>
                    <tbody>
                      {dateRows.map((row) => (
                        <tr
                          key={`${row.event}-${row.date}`}
                          className={row.highlight ? 'pb-row-highlight' : undefined}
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
                <div className="pb-notice pb-notice--info">
                  <strong>Offline submission details.</strong>{' '}
                  {item.postalAddress && (
                    <span>
                      Send completed application to: <strong>{item.postalAddress}</strong>.{' '}
                    </span>
                  )}
                  {item.envelopeSuperscription && (
                    <span>
                      Superscribe envelope in capital letters:{' '}
                      <strong>&ldquo;{item.envelopeSuperscription}&rdquo;</strong>.
                    </span>
                  )}
                </div>
              )}

              {feeNotice && feeNotice.rows && feeNotice.rows.length > 0 ? (
                <>
                  <h3 className="pb-subh3">Application fee</h3>
                  <div className="pb-table-wrap">
                    <table className="pb-table">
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
                    <div className={`pb-notice pb-notice--${feeNotice.variant}`}>
                      <strong>{feeNotice.strongPrefix}</strong> {feeNotice.body}
                    </div>
                  )}
                </>
              ) : feeNotice ? (
                <div className={`pb-notice pb-notice--${feeNotice.variant}`}>
                  <strong>{feeNotice.strongPrefix}</strong> {feeNotice.body}
                </div>
              ) : null}

              {!nonAppTemplate && statusInfo.isClosed && !statusInfo.isCancelled && (
                <div className="pb-notice pb-notice--warn">
                  <strong>Window closed.</strong>{' '}
                  {statusInfo.closingTimeNote ||
                    `The ${isOfflineMode ? 'offline ' : ''}submission deadline (${
                      item.applyEnd || item.lastDate || statusInfo.dateValue
                    }) has passed.`}
                </div>
              )}

              {effectiveType === 'upcoming' && (
                <div className="pb-notice pb-notice--info">
                  <strong>Upcoming window.</strong>{' '}
                  {statusInfo.closingTimeNote ||
                    `${isOfflineMode ? 'Applications open' : 'Online registration opens'} on ${formatLongDate(
                      item.applyStart || item.startDate || statusInfo.dateValue
                    )}.`}
                </div>
              )}
            </section>
          )}

          {/* Overflow-safe AdSense Slot between Important Dates & Vacancy/Details */}
          {!item.excludeAds && (
            <div className="pb-ad-wrap">
              <AdSlot />
            </div>
          )}

          {/* NUMBERED SECTION: VACANCY DETAILS / SSC TIMETABLE */}
          {showVacancySection && (
            <section className="pb-section" aria-labelledby="pb-sec-vacancy">
              <h2 id="pb-sec-vacancy" className="pb-h2">
                <span className="pb-sec-num">{nextSectionNumber()}.</span>
                <span>
                  {isSscTimetablePost
                    ? 'Examination timetable'
                    : isEducation
                    ? 'Programme & seat details'
                    : 'Vacancy details'}
                </span>
              </h2>

              {isSscTimetablePost ? (
                <div className="pb-table-wrap">
                  <table className="pb-table pb-table--multi">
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
                <div className="pb-table-wrap">
                  <table className="pb-table pb-table--multi">
                    <thead>
                      <tr>
                        <th scope="col" style={{ width: '28%' }}>
                          {isEducation ? 'Department' : 'Department / Cadre'}
                        </th>
                        <th scope="col" style={{ width: hasFeeCol ? '28%' : '34%' }}>
                          {isEducation ? 'Programme' : 'Post Name'}
                        </th>
                        <th
                          scope="col"
                          className="pb-col-num"
                          style={{ width: '14%' }}
                        >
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
                            data-label={isEducation ? 'Department' : 'Department / Cadre'}
                          >
                            {row.department}
                          </td>
                          <td data-label={isEducation ? 'Programme' : 'Post Name'}>
                            {row.postName}
                          </td>
                          <td
                            data-label={isEducation ? 'Seats' : 'Posts'}
                            className="pb-col-num"
                          >
                            <strong>{row.posts}</strong>
                          </td>
                          <td data-label="Qualification">{row.qualification}</td>
                          {hasFeeCol && (
                            <td data-label="Pay / Fee">{row.fee || '—'}</td>
                          )}
                        </tr>
                      ))}
                      {vacancyTotalLabel && (
                        <tr className="pb-row-total">
                          <td data-label="Summary">Total</td>
                          <td data-label="Scope">All notified cadres</td>
                          <td
                            data-label={isEducation ? 'Total Seats' : 'Total Posts'}
                            className="pb-col-num"
                          >
                            {vacancyTotalLabel}
                          </td>
                          <td data-label="Note">As per official notification</td>
                          {hasFeeCol && <td data-label="Pay Level">—</td>}
                        </tr>
                      )}
                    </tbody>
                  </table>
                </div>
              )}
            </section>
          )}

          {/* NUMBERED SECTION: ELIGIBILITY (QUALIFICATION CARDS + AGE TABLE) */}
          {showEligibilitySection && (
            <section className="pb-section" aria-labelledby="pb-sec-eligibility">
              <h2 id="pb-sec-eligibility" className="pb-h2">
                <span className="pb-sec-num">{nextSectionNumber()}.</span>
                <span>Eligibility</span>
              </h2>

              {parsedEligibility && (
                <>
                  <h3 className="pb-subh3">Educational qualification</h3>
                  <div className="pb-qual-list">
                    {parsedEligibility.cards.map((card, idx) => (
                      <div key={`${card.title || 'qual'}-${idx}`} className="pb-qual-card">
                        {card.title && (
                          <h4 className="pb-qual-title">{card.title}</h4>
                        )}
                        <div className="pb-qual-lines">
                          {card.lines.map((line, lIdx) => (
                            <span key={`${line}-${lIdx}`}>{line}</span>
                          ))}
                        </div>
                        {card.ref && <div className="pb-qual-ref">{card.ref}</div>}
                      </div>
                    ))}
                    {parsedEligibility.note && (
                      <div className="pb-qual-note">{parsedEligibility.note}</div>
                    )}
                  </div>
                </>
              )}

              {ageRows.length > 0 && (
                <>
                  <h3 className="pb-subh3">Age limit</h3>
                  <div className="pb-table-wrap">
                    <table className="pb-table">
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
                  <h3 className="pb-subh3">Selection stages</h3>
                  <ol className="pb-ol">
                    {item.selectionProcess.map((stage, idx) => (
                      <li key={`${stage}-${idx}`}>{stripLeadingStepNumber(stage)}</li>
                    ))}
                  </ol>
                </>
              )}
            </section>
          )}

          {/* NUMBERED SECTION: DOCUMENTS REQUIRED (BULLETED LIST) */}
          {checklistItems.length > 0 && (
            <section className="pb-section" aria-labelledby="pb-sec-docs">
              <h2 id="pb-sec-docs" className="pb-h2">
                <span className="pb-sec-num">{nextSectionNumber()}.</span>
                <span>Documents required</span>
              </h2>
              <ul className="pb-ul">
                {checklistItems.map((doc, idx) => (
                  <li key={`${doc}-${idx}`}>{doc}</li>
                ))}
              </ul>
            </section>
          )}

          {/* NUMBERED SECTION: HOW TO APPLY / PROCESS STEPS (NUMBERED LIST) */}
          {processConfig && processConfig.steps.length > 0 && (
            <section className="pb-section" aria-labelledby="pb-sec-process">
              <h2 id="pb-sec-process" className="pb-h2">
                <span className="pb-sec-num">{nextSectionNumber()}.</span>
                <span>
                  {effectiveType === 'application' || effectiveType === 'admission'
                    ? 'How to apply'
                    : processConfig.title}
                </span>
              </h2>
              {processConfig.subtitle && (
                <p className="pb-prose">{processConfig.subtitle}</p>
              )}
              <ol className="pb-ol">
                {processConfig.steps.map((step, idx) => (
                  <li key={`${step.title}-${idx}`}>
                    <span className="pb-step-title">{step.title}</span>
                    <span className="pb-step-desc">{step.description}</span>
                  </li>
                ))}
              </ol>
            </section>
          )}

          {/* NUMBERED SECTION: WHO SHOULD APPLY / WHO SHOULD NOT APPLY */}
          <section className="pb-section" aria-labelledby="pb-sec-applicability">
            <h2 id="pb-sec-applicability" className="pb-h2">
              <span className="pb-sec-num">{nextSectionNumber()}.</span>
              <span>Applicant suitability</span>
            </h2>
            <div className="pb-two-col-lists">
              <div className="pb-guidance-card pb-guidance-card--apply">
                <h3 className="pb-subh3">Who should apply</h3>
                <ul className="pb-prose-list">
                  {enrichment.whoShouldApply.map((line, idx) => (
                    <li key={`wsa-${idx}`}>{line}</li>
                  ))}
                </ul>
              </div>
              <div className="pb-guidance-card pb-guidance-card--skip">
                <h3 className="pb-subh3">Who should not apply</h3>
                <ul className="pb-prose-list">
                  {enrichment.whoShouldNotApply.map((line, idx) => (
                    <li key={`wsna-${idx}`}>{line}</li>
                  ))}
                </ul>
              </div>
            </div>
          </section>

          {/* NUMBERED SECTION: COMMON MISTAKES TO AVOID */}
          <section className="pb-section" aria-labelledby="pb-sec-mistakes">
            <h2 id="pb-sec-mistakes" className="pb-h2">
              <span className="pb-sec-num">{nextSectionNumber()}.</span>
              <span>Common mistakes to avoid</span>
            </h2>
            <ul className="pb-prose-list">
              {enrichment.commonMistakes.map((line, idx) => (
                <li key={`cm-${idx}`}>{line}</li>
              ))}
            </ul>
          </section>

          {/* NUMBERED SECTION: WHAT TO DO NEXT */}
          <section className="pb-section" aria-labelledby="pb-sec-next">
            <h2 id="pb-sec-next" className="pb-h2">
              <span className="pb-sec-num">{nextSectionNumber()}.</span>
              <span>What to do next</span>
            </h2>
            <ol className="pb-ol">
              {enrichment.whatToDoNext.map((step, idx) => (
                <li key={`wtdn-${idx}`}>{stripLeadingStepNumber(step)}</li>
              ))}
            </ol>
          </section>

          {/* Overflow-safe AdSense Slot above FAQ */}
          {!item.excludeAds && (
            <div className="pb-ad-wrap">
              <AdSlot />
            </div>
          )}

          {/* NUMBERED SECTION: FREQUENTLY ASKED QUESTIONS (<details>/<summary>) */}
          {faqItems.length > 0 && (
            <section className="pb-section" aria-labelledby="pb-sec-faq">
              <h2 id="pb-sec-faq" className="pb-h2">
                <span className="pb-sec-num">{nextSectionNumber()}.</span>
                <span>Frequently asked questions</span>
              </h2>
              <div className="pb-faq-list">
                {faqItems.map((faq, idx) => (
                  <details key={`${faq.question}-${idx}`} className="pb-faq-item">
                    <summary className="pb-faq-summary">
                      <span className="pb-faq-arrow" aria-hidden="true">
                        ▶
                      </span>
                      <span>{faq.question}</span>
                    </summary>
                    <div className="pb-faq-answer">{faq.answer}</div>
                  </details>
                ))}
              </div>
            </section>
          )}

          {/* NUMBERED SECTION: SOURCE AND LAST VERIFIED */}
          <section className="pb-section" aria-labelledby="pb-sec-source">
            <h2 id="pb-sec-source" className="pb-h2">
              <span className="pb-sec-num">{nextSectionNumber()}.</span>
              <span>Source and last verified</span>
            </h2>
            <div className="pb-source-box">
              <div>
                <strong>Official authority:</strong> {orgName} (
                <a href={enrichment.portalUrl} target="_blank" rel="noopener noreferrer">
                  {enrichment.sourceDomain}
                </a>
                )
              </div>
              <div>
                <strong>Last verified:</strong> {enrichment.verifiedDateText}
              </div>
              <div>
                Always cross-check live dates, eligibility criteria, and official PDF corrigenda directly on the official source before{' '}
                {explicitFee && !isOfflineMode ? 'payment or submission' : 'submission'}.
              </div>
              <div className="pb-source-nav pb-print-hide">
                <a href={enrichment.portalUrl} target="_blank" rel="noopener noreferrer">
                  Official Portal ({enrichment.sourceDomain}) ↗
                </a>
                {pdfUrl && pdfUrl !== enrichment.portalUrl && (
                  <a href={pdfUrl} target="_blank" rel="noopener noreferrer">
                    Direct Notification PDF ↗
                  </a>
                )}
                <a href={reportCorrectionMailto}>
                  Report a Correction ✉
                </a>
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
          </section>

          {/* NUMBERED SECTION: RELATED NOTICES */}
          {relatedNotices.length > 0 && (
            <section className="pb-section" aria-labelledby="pb-sec-related">
              <h2 id="pb-sec-related" className="pb-h2">
                <span className="pb-sec-num">{nextSectionNumber()}.</span>
                <span>Related notices</span>
              </h2>
              <div className="pb-related-list">
                {relatedNotices.map((rel) => (
                  <a
                    key={rel.id}
                    href={`/post/${rel.id}`}
                    onClick={(e) => {
                      if (!e.metaKey && !e.ctrlKey && e.button === 0) {
                        e.preventDefault();
                        navigateInternal(`/post/${rel.id}`);
                      }
                    }}
                    className="pb-related-card"
                  >
                    <div className="pb-related-top">
                      <span className="pb-related-tag">{rel.relationLabel}</span>
                      {rel.dateText && <span>Date / Closing: {rel.dateText}</span>}
                    </div>
                    <div className="pb-related-title">{rel.title} →</div>
                  </a>
                ))}
              </div>
            </section>
          )}

          {/* 10. VERIFICATION PANEL */}
          <section
            aria-label="Official portal verification"
            className="pb-verify-panel pb-print-hide"
          >
            <h2 className="pb-verify-title">
              {nonAppTemplate
                ? 'Verify on the official portal'
                : isOfflineMode
                ? 'Download official notice & application format'
                : 'Verify and apply on the official portal'}
            </h2>
            <p className="pb-verify-sub">
              {isOfflineMode
                ? 'Download the official PDF directly from the issuing authority and submit the completed offline form to the notified address before the closing date.'
                : 'Confirm every detail on the issuing authority’s website before submitting.'}
            </p>
            <div className="pb-btn-row">
              <a
                href={portalUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="pb-btn pb-btn--primary"
              >
                {isOfflineMode ? `Official ${shortOrg} PDF / Form` : `Official ${shortOrg} portal`}
              </a>
              <a
                href="https://www.cscdost.com/apply"
                onClick={handleAssistedApply}
                className="pb-btn pb-btn--outline"
              >
                {isOfflineMode ? 'CSC Form Assistance (Paid Desk)' : 'CSC DOST Assisted Desk (Optional)'}
              </a>
            </div>
            <div className="pb-verify-extra">
              {pdfUrl && (
                <a
                  href={pdfUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="pb-verify-link"
                >
                  Official notification PDF
                </a>
              )}
              <a
                href={whatsappShareUrl}
                target="_blank"
                rel="noopener noreferrer"
                onClick={(e) => {
                  if (onShare) {
                    e.preventDefault();
                    onShare(item);
                  }
                }}
                className="pb-verify-link"
              >
                Share on WhatsApp
              </a>
              <button
                type="button"
                onClick={() => window.print()}
                className="pb-verify-link"
              >
                Print bulletin
              </button>
              <a
                href="/contact-us"
                onClick={(e) => {
                  if (!e.metaKey && !e.ctrlKey && e.button === 0) {
                    e.preventDefault();
                    navigateInternal('/contact-us');
                  }
                }}
                className="pb-verify-link"
              >
                Report correction
              </a>
            </div>
          </section>

          {/* EDITORIAL AUTHOR BOX */}
          <div className="pb-author-box">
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
              Read about our editorial process &amp; VLE verification →
            </a>
          </div>

          {/* 11. PUBLISHER BLOCK */}
          <footer aria-label="Bulletin publisher details" className="pb-publisher">
            <div>
              <strong>Published by CSC DOST.</strong> Operator: Wasim Ahmad Khanday,
              Authorised CSC VLE (ID 212515670018), Sangran Qazigund, Anantnag, J&amp;K
              192221. Phone{' '}
              <a href="tel:+917006833767" dir="ltr">
                +91 70068 33767
              </a>
              .
            </div>
            <p className="pb-publisher-disclaimer">
              CSC DOST is not a government website. This bulletin is for information only.
            </p>
          </footer>
        </div>
      </div>

      {/* DESKTOP STICKY SIDEBAR (30% on >=1024px) */}
      <aside aria-label="Quick overview and bulletin navigation" className="pb-sidebar pb-print-hide">
        <section className="pb-side-card" aria-labelledby="pb-side-overview-h">
          <h2 id="pb-side-overview-h" className="pb-side-title">
            Quick Overview
          </h2>
          <dl className="pb-side-dl">
            <div className="pb-side-dl-row">
              <dt>Authority</dt>
              <dd>{shortOrg}</dd>
            </div>
            <div className="pb-side-dl-row">
              <dt>{seal.kicker || 'Status'}</dt>
              <dd>{seal.main}{seal.sub ? ` (${seal.sub})` : ''}</dd>
            </div>
            {hasRealDataValue(item.totalPosts) && (
              <div className="pb-side-dl-row">
                <dt>Total Posts</dt>
                <dd>{item.totalPosts}</dd>
              </div>
            )}
            <div className="pb-side-dl-row">
              <dt>Verified</dt>
              <dd>{enrichment.verifiedDateText}</dd>
            </div>
          </dl>
          <div className="pb-side-actions">
            <a
              href={portalUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="pb-btn pb-btn--primary"
            >
              Official {shortOrg} Portal ↗
            </a>
            {!statusInfo.isClosed && !statusInfo.isCancelled && (
              <a
                href="https://www.cscdost.com/apply"
                onClick={handleAssistedApply}
                className="pb-btn pb-btn--outline"
              >
                CSC Assisted Filing
              </a>
            )}
          </div>
          <p className="pb-side-note">
            Official links open the external issuing authority portal. CSC Assisted Filing is an optional paid desk service.
          </p>
        </section>

        {tocItems.length > 0 && (
          <nav className="pb-side-card" aria-label="On this page">
            <h2 className="pb-side-title">Table of Contents</h2>
            <ul className="pb-side-toc">
              {tocItems.map((entry) => (
                <li key={entry.id}>
                  <a
                    href={`#${entry.id}`}
                    onClick={(e) => {
                      e.preventDefault();
                      const el = document.getElementById(entry.id);
                      if (el) {
                        el.scrollIntoView({ behavior: 'smooth', block: 'start' });
                      }
                    }}
                  >
                    {entry.label}
                  </a>
                </li>
              ))}
            </ul>
          </nav>
        )}

        {!item.excludeAds && (
          <div className="pb-side-ad">
            <AdSlot />
          </div>
        )}

        {relatedNotices.length > 0 && (
          <section className="pb-side-card" aria-labelledby="pb-side-rel-h">
            <h2 id="pb-side-rel-h" className="pb-side-title">
              Related Notices
            </h2>
            <div className="pb-side-related">
              {relatedNotices.slice(0, 3).map((rel) => (
                <a
                  key={rel.id}
                  href={`/post/${rel.id}`}
                  onClick={(e) => {
                    if (!e.metaKey && !e.ctrlKey && e.button === 0) {
                      e.preventDefault();
                      navigateInternal(`/post/${rel.id}`);
                    }
                  }}
                  className="pb-side-rel-item"
                >
                  <span className="pb-side-rel-tag">{rel.relationLabel}</span>
                  <span className="pb-side-rel-title">{rel.title}</span>
                </a>
              ))}
            </div>
          </section>
        )}
      </aside>
      </div>

      {/* 12. FIXED MOBILE BOTTOM BAR (Hidden >= 860px and in print) */}
      <div
        className={`pb-bottom-bar pb-print-hide ${
          !seal.hasDeadline ? 'pb-bottom-bar--no-date' : ''
        }`}
        role="region"
        aria-label="Quick application action"
      >
        {seal.hasDeadline && (
          <div className="pb-bb-left">
            <span className="pb-bb-days">{seal.bottomDaysText}</span>
            <span className="pb-bb-date">{seal.bottomDateText}</span>
          </div>
        )}
        {isOfflineMode ? (
          <a
            href={portalUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="pb-btn pb-btn--primary pb-bb-apply"
          >
            Download Form PDF
          </a>
        ) : (
          <a
            href="https://www.cscdost.com/apply"
            onClick={handleAssistedApply}
            className="pb-btn pb-btn--primary pb-bb-apply"
          >
            Apply Now
          </a>
        )}
      </div>
    </article>
  );
}
