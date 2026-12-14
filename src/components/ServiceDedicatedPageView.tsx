import React, { useEffect, useMemo } from 'react';
import {
  AlertTriangle,
  ArrowLeft,
  ArrowRight,
  Banknote,
  Building2,
  CheckSquare,
  Clock,
  ExternalLink,
  GitMerge,
  HelpCircle,
  Info,
  MessageCircle,
  PhoneCall,
  Printer,
  Share2,
  UserCheck,
} from 'lucide-react';
import { ServiceItem, CATEGORY_LABELS } from '../data/servicesMeta';
import { buildServiceWhatsAppNotification } from '../utils/whatsappFormatter';
import { useLanguage } from '../contexts/LanguageContext';
import { deriveStoredServiceFacts, getClusterForServiceId } from '../utils/serviceMetadata';
import {
  AdSlot,
  AlertsBox,
  Breadcrumbs,
  Card,
  ChecklistWithProgress,
  Chip,
  HelpApplyingCard,
  StickyMobileActionBar,
} from './ui';

interface ServiceDedicatedPageViewProps {
  service: ServiceItem;
  allServices?: ServiceItem[];
  onBack: () => void;
  onApplyService: (serviceName: string) => void;
  onShare: (service: ServiceItem) => void;
  onNavigateRoute?: (path: string) => void;
}

export default function ServiceDedicatedPageView({
  service,
  allServices = [],
  onBack,
  onApplyService,
  onShare,
  onNavigateRoute,
}: ServiceDedicatedPageViewProps) {
  const { t } = useLanguage();

  const categoryTitle = CATEGORY_LABELS[service.category] || 'CSC E-Services';
  const facts = useMemo(() => deriveStoredServiceFacts(service), [service]);
  const cluster = useMemo(() => getClusterForServiceId(service.id), [service.id]);

  const whatsappShareUrl = useMemo(
    () => buildServiceWhatsAppNotification(service).whatsappShareUrl,
    [service]
  );

  const whatsappEnquiryUrl = useMemo(() => {
    const msg = `Hello Wasim Ahmad Khanday (CSC DOST), I would like to enquire about ${service.name}: https://www.cscdost.com/service/${service.id}`;
    return `https://wa.me/917006833767?text=${encodeURIComponent(msg)}`;
  }, [service]);

  useEffect(() => {
    const scriptId = 'csc-service-schema';
    let scriptEl = document.getElementById(scriptId) as HTMLScriptElement | null;
    if (!scriptEl) {
      scriptEl = document.createElement('script');
      scriptEl.id = scriptId;
      scriptEl.type = 'application/ld+json';
      document.head.appendChild(scriptEl);
    }

    scriptEl.textContent = JSON.stringify({
      '@context': 'https://schema.org',
      '@type': 'Service',
      name: service.name,
      description: service.description,
      serviceType: categoryTitle,
      provider: {
        '@type': 'LocalBusiness',
        name: 'CSC DOST',
        telephone: '+91-70068-33767',
        address: {
          '@type': 'PostalAddress',
          streetAddress: 'Sangran Qazigund',
          addressLocality: 'Anantnag',
          addressRegion: 'Jammu and Kashmir',
          postalCode: '192221',
          addressCountry: 'IN',
        },
      },
      url: `https://www.cscdost.com/service/${encodeURIComponent(service.id)}`,
    });

    const faqScriptId = 'csc-service-faq-schema';
    let faqScriptEl = document.getElementById(faqScriptId) as HTMLScriptElement | null;
    if (facts.faqs.length > 0) {
      if (!faqScriptEl) {
        faqScriptEl = document.createElement('script');
        faqScriptEl.id = faqScriptId;
        faqScriptEl.type = 'application/ld+json';
        document.head.appendChild(faqScriptEl);
      }
      faqScriptEl.textContent = JSON.stringify({
        '@context': 'https://schema.org',
        '@type': 'FAQPage',
        mainEntity: facts.faqs.map((faq) => ({
          '@type': 'Question',
          name: faq.question,
          acceptedAnswer: {
            '@type': 'Answer',
            text: faq.answer,
          },
        })),
      });
    } else if (faqScriptEl) {
      faqScriptEl.remove();
    }

    return () => {
      try {
        document.getElementById(scriptId)?.remove();
        document.getElementById(faqScriptId)?.remove();
      } catch {}
    };
  }, [service, categoryTitle, facts.faqs]);

  const relatedServices = useMemo(() => {
    const byId = new Map(allServices.map((s) => [s.id, s]));
    const picked: ServiceItem[] = [];
    const seen = new Set<string>([service.id]);
    for (const relId of facts.relatedServiceIds) {
      const found = byId.get(relId);
      if (found && !seen.has(found.id) && !found.duplicateOfId) {
        picked.push(found);
        seen.add(found.id);
      }
    }
    if (picked.length < 4) {
      for (const s of allServices) {
        if (picked.length >= 4) break;
        if (!seen.has(s.id) && s.category === service.category && !s.duplicateOfId) {
          picked.push(s);
          seen.add(s.id);
        }
      }
    }
    return picked.slice(0, 4);
  }, [allServices, service, facts.relatedServiceIds]);

  const navigateRoute = (href: string) => {
    if (href === '/services') {
      onBack();
    } else if (onNavigateRoute) {
      onNavigateRoute(href);
    } else {
      window.history.pushState(null, '', href);
      window.dispatchEvent(new PopStateEvent('popstate'));
    }
  };

  const hasSummaryGrid =
    facts.authorityFromStoredData || facts.feesFromStoredData || facts.timeFromStoredData;

  return (
    <article
      aria-labelledby="service-page-h1"
      className="w-full bg-[var(--bg-page)] text-[var(--text-primary)] pb-24"
    >
      <div className="max-w-[1180px] mx-auto px-3 sm:px-4 lg:px-6 pt-4 lg:pt-6 space-y-4">
        <Breadcrumbs
          items={[
            { label: t.navHome, href: '/' },
            { label: t.navServices, href: '/services' },
            { label: service.name },
          ]}
          onNavigate={navigateRoute}
          rightSlot={
            <button
              type="button"
              onClick={onBack}
              className="min-h-[40px] inline-flex items-center gap-1.5 text-sm font-semibold text-[var(--text-primary)] hover:text-[#1F9D6B] cursor-pointer"
            >
              <ArrowLeft className="w-4 h-4 rtl:rotate-180 shrink-0" aria-hidden="true" />
              <span>{t.servicesBackToAll}</span>
            </button>
          }
        />

        {cluster && (
          <div className="rounded-2xl border border-sky-500/30 bg-sky-500/10 p-3.5 flex flex-wrap items-center justify-between gap-2 text-start">
            <div className="flex items-center gap-2 text-xs sm:text-sm font-semibold text-[var(--text-primary)]">
              <GitMerge className="w-4 h-4 text-sky-600 shrink-0" aria-hidden="true" />
              <span>
                Part of <strong>{cluster.title}</strong>
              </span>
            </div>
            <a
              href={cluster.hubPath}
              onClick={(e) => {
                if (!e.metaKey && !e.ctrlKey && e.button === 0) {
                  e.preventDefault();
                  navigateRoute(cluster.hubPath);
                }
              }}
              className="text-xs font-bold text-sky-700 dark:text-sky-300 underline"
            >
              Compare All in Hub →
            </a>
          </div>
        )}

        {/* Service Header Card */}
        <header className="bg-[var(--bg-card)] border border-[var(--border-default)] rounded-2xl p-4 sm:p-6 space-y-4 text-start shadow-2xs">
          <div className="flex flex-wrap items-center gap-2">
            <Chip variant="verified">{categoryTitle}</Chip>
            {!facts.hasVerifyPlaceholders && <Chip variant="verified">Verified Service Sheet</Chip>}
            {facts.lastVerifiedFromStoredData && (
              <span className="text-xs font-semibold text-[var(--text-secondary)]">
                Last verified: {facts.lastVerifiedDate}
              </span>
            )}
          </div>

          <div className="space-y-2">
            <h1
              id="service-page-h1"
              className="text-xl font-extrabold text-[var(--text-primary)] leading-snug tracking-tight m-0 break-words"
            >
              {service.name}
            </h1>
            <p className="text-sm text-[var(--text-secondary)] leading-relaxed m-0 break-words">
              {service.description}
            </p>
          </div>

          {hasSummaryGrid && (
            <div className="grid grid-cols-1 lg:grid-cols-3 gap-2.5 pt-1">
              {facts.authorityFromStoredData && (
                <div className="rounded-xl border border-[var(--border-default)] bg-[var(--bg-surface)] p-3.5">
                  <div className="flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wide text-[var(--text-secondary)]">
                    <Building2 className="w-4 h-4 text-[#101A36] dark:text-[#93C5FD] shrink-0" aria-hidden="true" />
                    <span>Issuing Authority</span>
                  </div>
                  <div className="text-sm sm:text-base font-bold text-[var(--text-primary)] mt-1 leading-snug">
                    {facts.issuingAuthority}
                  </div>
                </div>
              )}

              {facts.feesFromStoredData && (
                <div className="rounded-xl border border-[var(--border-default)] bg-[var(--bg-surface)] p-3.5">
                  <div className="flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wide text-[var(--text-secondary)]">
                    <Banknote className="w-4 h-4 text-[#1F9D6B] shrink-0" aria-hidden="true" />
                    <span>Government Fees &amp; Final Price</span>
                  </div>
                  {facts.feeLines.length > 0 ? (
                    <div className="text-sm sm:text-base font-bold text-[var(--text-primary)] mt-1 leading-snug space-y-1">
                      {facts.feeLines.map((line, idx) => (
                        <div
                          key={`${service.id}-summary-fee-${idx}`}
                          className={idx === 0 ? 'text-[#1F9D6B]' : 'text-xs sm:text-sm font-semibold text-[var(--text-secondary)]'}
                        >
                          {line}
                        </div>
                      ))}
                    </div>
                  ) : (
                    <div className="text-sm sm:text-base font-bold text-[#1F9D6B] mt-1 leading-snug">
                      {facts.feesText}
                    </div>
                  )}
                </div>
              )}

              {facts.timeFromStoredData && (
                <div className="rounded-xl border border-[var(--border-default)] bg-[var(--bg-surface)] p-3.5">
                  <div className="flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wide text-[var(--text-secondary)]">
                    <Clock className="w-4 h-4 text-[#2563EB] shrink-0" aria-hidden="true" />
                    <span>Processing Time</span>
                  </div>
                  <div className="text-sm sm:text-base font-bold text-[var(--text-primary)] mt-1 leading-snug">
                    {facts.estimatedTime}
                  </div>
                </div>
              )}
            </div>
          )}

          {/* Primary Actions */}
          <div className="pt-3 border-t border-[var(--border-default)] flex flex-wrap items-center justify-between gap-3">
            <div className="flex flex-wrap items-center gap-2.5">
              <a
                href={whatsappEnquiryUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="min-h-[44px] px-4 py-2.5 rounded-xl bg-[#1F9D6B] hover:bg-[#178257] text-white font-bold text-sm sm:text-base inline-flex items-center justify-center gap-2 no-underline transition-colors"
              >
                <MessageCircle className="w-4 h-4 shrink-0" aria-hidden="true" />
                <span>{t.servicesEnquireWhatsapp}</span>
              </a>

              <a
                href="tel:+917006833767"
                className="min-h-[44px] px-4 py-2.5 rounded-xl bg-[#101A36] hover:bg-[#1B2A52] text-white font-bold text-sm sm:text-base inline-flex items-center justify-center gap-2 no-underline transition-colors border border-white/10"
              >
                <PhoneCall className="w-4 h-4 text-[#F5A623] shrink-0" aria-hidden="true" />
                <span dir="ltr" className="tabular-nums">
                  +91 70068 33767
                </span>
              </a>

              {facts.checkoutBlocked || facts.complianceReviewRequired || facts.officialVerificationPending ? (
                <span
                  aria-disabled="true"
                  className="min-h-[44px] px-4 py-2.5 rounded-xl bg-amber-50 dark:bg-amber-950/30 text-amber-800 dark:text-amber-300 border border-amber-300 dark:border-amber-700 font-bold text-sm inline-flex items-center justify-center gap-2 cursor-not-allowed select-none"
                >
                  <AlertTriangle className="w-4 h-4 shrink-0" aria-hidden="true" />
                  <span>Online Checkout Paused</span>
                </span>
              ) : (
                <button
                  type="button"
                  onClick={() => onApplyService(service.name)}
                  className="min-h-[44px] px-4 py-2.5 rounded-xl bg-[var(--bg-subtle)] hover:bg-[var(--bg-surface)] text-[var(--text-primary)] border border-[var(--border-default)] font-bold text-sm inline-flex items-center justify-center gap-2 cursor-pointer transition-colors"
                >
                  <span>{t.servicesApplyOnline}</span>
                  <ArrowRight className="w-4 h-4 rtl:rotate-180 shrink-0" aria-hidden="true" />
                </button>
              )}
            </div>

            <div className="flex items-center gap-2">
              {facts.officialPortalUrl && (
                <a
                  href={facts.officialPortalUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="min-h-[44px] px-3.5 py-2 rounded-xl bg-[var(--bg-subtle)] hover:bg-[var(--bg-surface)] text-[var(--text-primary)] border border-[var(--border-default)] font-semibold text-sm inline-flex items-center gap-1.5 no-underline"
                >
                  <span>{facts.officialPortalLabel || t.officialPortalBtn}</span>
                  <ExternalLink className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                </a>
              )}

              <button
                type="button"
                onClick={() => onShare(service)}
                aria-label="Share service"
                className="min-h-[44px] min-w-[44px] px-3 py-2 rounded-xl bg-[var(--bg-subtle)] hover:bg-[var(--bg-surface)] text-[var(--text-primary)] border border-[var(--border-default)] font-semibold text-sm inline-flex items-center justify-center gap-1.5 cursor-pointer"
              >
                <Share2 className="w-4 h-4 shrink-0" aria-hidden="true" />
                <span className="hidden sm:inline">Share</span>
              </button>

              <button
                type="button"
                onClick={() => window.print()}
                aria-label="Print service checklist"
                className="min-h-[44px] min-w-[44px] px-3 py-2 rounded-xl bg-[var(--bg-subtle)] hover:bg-[var(--bg-surface)] text-[var(--text-primary)] border border-[var(--border-default)] font-semibold text-sm inline-flex items-center justify-center gap-1.5 cursor-pointer"
              >
                <Printer className="w-4 h-4 shrink-0" aria-hidden="true" />
                <span className="hidden sm:inline">Print</span>
              </button>
            </div>
          </div>
        </header>

        <AdSlot />

        <div className="grid grid-cols-1 lg:grid-cols-[minmax(0,1fr)_320px] gap-5 lg:gap-6 items-start">
          {/* LEFT MAIN COLUMN: STORED SERVICE-SPECIFIC SECTIONS */}
          <div className="min-w-0 space-y-5">
            {facts.eligibilityFromStoredData && (
              <Card className="p-4 sm:p-5 space-y-2 text-start">
                <div className="flex items-center gap-2">
                  <UserCheck className="w-4 h-4 text-[#1F9D6B] shrink-0" aria-hidden="true" />
                  <h2 className="text-lg font-bold text-[var(--text-primary)] m-0">
                    Who Is Eligible — {service.name}
                  </h2>
                </div>
                <p className="text-sm text-[var(--text-secondary)] leading-relaxed m-0 whitespace-pre-line">
                  {facts.eligibility}
                </p>
              </Card>
            )}

            {facts.requirements.length > 0 && (
              <div id="service-documents" className="scroll-mt-20">
                <ChecklistWithProgress
                  title={`Exact Documents List — ${service.name}`}
                  items={facts.requirements}
                  storageKey={`service_docs_${service.id}`}
                />
              </div>
            )}

            {facts.stepFlowFromStoredData && (
              <Card className="p-4 sm:p-5 space-y-3 text-start">
                <h2 className="text-lg font-bold text-[var(--text-primary)] m-0">
                  Step-by-Step Flow — {service.name}
                </h2>
                <ol className="space-y-2 list-decimal pl-5 m-0 text-sm text-[var(--text-secondary)]">
                  {facts.stepFlow.map((step, idx) => (
                    <li key={`${service.id}-step-${idx}`} className="leading-relaxed">
                      {step}
                    </li>
                  ))}
                </ol>
              </Card>
            )}

            {facts.rejectionReasonsFromStoredData && (
              <Card className="p-4 sm:p-5 space-y-3 text-start">
                <div className="flex items-center gap-2">
                  <AlertTriangle className="w-4 h-4 text-rose-500 shrink-0" aria-hidden="true" />
                  <h2 className="text-lg font-bold text-[var(--text-primary)] m-0">
                    Common Rejection Reasons — {service.name}
                  </h2>
                </div>
                <ul className="space-y-2 list-disc pl-5 m-0 text-sm text-[var(--text-secondary)]">
                  {facts.rejectionReasons.map((reason, idx) => (
                    <li key={`${service.id}-reject-${idx}`} className="leading-relaxed">
                      {reason}
                    </li>
                  ))}
                </ul>
              </Card>
            )}

            {facts.staffChecksFromStoredData && (
              <Card className="p-4 sm:p-5 space-y-3 text-start">
                <div className="flex items-center gap-2">
                  <CheckSquare className="w-4 h-4 text-[#1F9D6B] shrink-0" aria-hidden="true" />
                  <h2 className="text-lg font-bold text-[var(--text-primary)] m-0">
                    What CSC DOST Staff Check Before Submitting
                  </h2>
                </div>
                <ul className="space-y-2 list-disc pl-5 m-0 text-sm text-[var(--text-secondary)]">
                  {facts.staffChecks.map((chk, idx) => (
                    <li key={`${service.id}-check-${idx}`} className="leading-relaxed">
                      {chk}
                    </li>
                  ))}
                </ul>
              </Card>
            )}

            {facts.importantInstructionsFromStoredData && facts.importantInstructions.length > 0 && (
              <Card className="p-4 sm:p-5 space-y-3 text-start">
                <div className="flex items-center gap-2">
                  <Info className="w-4 h-4 text-[#2563EB] shrink-0" aria-hidden="true" />
                  <h2 className="text-lg font-bold text-[var(--text-primary)] m-0">
                    Important Instructions — {service.name}
                  </h2>
                </div>
                <ul className="space-y-2 list-disc pl-5 m-0 text-sm text-[var(--text-secondary)]">
                  {facts.importantInstructions.map((note, idx) => (
                    <li key={`${service.id}-instr-${idx}`} className="leading-relaxed">
                      {note}
                    </li>
                  ))}
                </ul>
              </Card>
            )}

            {(facts.isFreeOfficialPortal || facts.complianceReviewRequired || facts.officialVerificationPending || facts.checkoutBlocked) && (
              <div
                className={`rounded-2xl border p-4 text-start space-y-1.5 ${
                  facts.complianceReviewRequired || facts.checkoutBlocked
                    ? 'border-amber-500/40 bg-amber-500/10'
                    : 'border-sky-500/40 bg-sky-500/10'
                }`}
              >
                <div className="flex items-center gap-2 text-xs sm:text-sm font-extrabold text-[var(--text-primary)]">
                  <Info className="w-4 h-4 shrink-0" aria-hidden="true" />
                  <span>
                    {facts.complianceReviewRequired
                      ? 'Independent Assistance & Official Compliance Notice (Online Checkout Paused)'
                      : facts.officialVerificationPending || facts.checkoutBlocked
                      ? 'Official Fee / Scope Notice (Online Checkout Paused Pending Verification)'
                      : 'Official Free Self-Service Portal Notice (₹0 Government Fee)'}
                  </span>
                </div>
                <p className="text-xs sm:text-sm text-[var(--text-secondary)] leading-relaxed m-0">
                  {facts.checkoutBlocked && facts.checkoutBlockReason
                    ? facts.checkoutBlockReason
                    : facts.complianceReviewRequired
                    ? facts.complianceNote ||
                      'CSC Dost is an independent private assistance provider, not a government department. Official issuance, biometric updates, and OTP authentication follow strict government portal rules.'
                    : facts.officialVerificationPending
                    ? facts.officialVerificationNote ||
                      'Applicable government fees or portal rules vary by authority and must be confirmed directly on the official portal before payment.'
                    : `Official self-service registration or download is free (₹0) directly on the government portal. CSC Dost is an independent private facilitation provider charging ${facts.finalCustomerPrice || 'an optional facilitation charge'} only if you choose assisted filing, document preparation, or printing.`}
                </p>
                {facts.priceConflictNote && (
                  <p className="text-xs font-semibold text-amber-800 dark:text-amber-300 leading-relaxed m-0">
                    {facts.priceConflictNote}
                  </p>
                )}
              </div>
            )}

            {facts.howCscDostAssists && (
              <Card className="p-4 sm:p-5 space-y-2.5 text-start">
                <div className="flex items-center gap-2">
                  <Building2 className="w-4 h-4 text-[#1F9D6B] shrink-0" aria-hidden="true" />
                  <h2 className="text-lg font-bold text-[var(--text-primary)] m-0">
                    How CSC Dost Can Assist — {service.name}
                  </h2>
                </div>
                <p className="text-sm text-[var(--text-secondary)] leading-relaxed m-0">
                  {facts.howCscDostAssists}
                </p>
              </Card>
            )}

            {facts.faqsFromStoredData && facts.faqs.length > 0 && (
              <Card className="p-4 sm:p-5 space-y-3 text-start">
                <div className="flex items-center gap-2">
                  <HelpCircle className="w-4 h-4 text-[#1F9D6B] shrink-0" aria-hidden="true" />
                  <h2 className="text-lg font-bold text-[var(--text-primary)] m-0">
                    Frequently Asked Questions — {service.name}
                  </h2>
                </div>
                <div className="space-y-2.5">
                  {facts.faqs.map((faq, idx) => (
                    <details
                      key={`${service.id}-faq-${idx}`}
                      className="rounded-xl border border-[var(--border-default)] bg-[var(--bg-surface)] p-3.5"
                    >
                      <summary className="text-sm font-bold text-[var(--text-primary)] cursor-pointer select-none">
                        {faq.question}
                      </summary>
                      <p className="mt-2 mb-0 text-sm text-[var(--text-secondary)] leading-relaxed">
                        {faq.answer}
                      </p>
                    </details>
                  ))}
                </div>
              </Card>
            )}

            <HelpApplyingCard contextTitle={service.name} />

            {/* Compact Collapsed Boilerplate (Disclaimer & Generic FAQ) */}
            <details className="bg-[var(--bg-card)] border border-[var(--border-default)] rounded-2xl p-4 text-start">
              <summary className="text-sm font-bold text-[var(--text-primary)] cursor-pointer select-none">
                Independent Disclaimer &amp; General Desk FAQ
              </summary>
              <p className="mt-2 mb-0 text-xs sm:text-sm text-[var(--text-secondary)] leading-relaxed">
                CSC DOST is an independent private CSC facilitation desk (VLE 212515670018, Sangran Qazigund, Anantnag), not a government portal. Final statutory fees and processing timelines depend on the competent issuing authority. Confirm details on +91 70068 33767 before payment.
              </p>
            </details>

            <AdSlot />
          </div>

          {/* SUPPORT & RELATED SIDEBAR */}
          <aside className="space-y-4 lg:sticky lg:top-[80px]">
            <Card className="p-4 sm:p-5 space-y-3.5 text-start">
              <div className="space-y-1">
                <h2 className="text-base font-extrabold text-[var(--text-primary)] m-0">
                  Direct Desk Support
                </h2>
                <p className="text-xs sm:text-sm text-[var(--text-secondary)] leading-relaxed m-0">
                  Verify document eligibility and exact charges for {service.name} prior to filing.
                </p>
              </div>

              <div className="flex flex-col gap-2.5">
                <a
                  href={whatsappEnquiryUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="w-full min-h-[44px] px-4 py-2.5 rounded-xl bg-[#1F9D6B] hover:bg-[#178257] text-white font-bold text-sm inline-flex items-center justify-center gap-2 no-underline transition-colors"
                >
                  <MessageCircle className="w-4 h-4 shrink-0" aria-hidden="true" />
                  <span>{t.servicesEnquireWhatsapp}</span>
                </a>

                <a
                  href="tel:+917006833767"
                  className="w-full min-h-[44px] px-4 py-2.5 rounded-xl bg-[#101A36] hover:bg-[#1B2A52] text-white font-bold text-sm inline-flex items-center justify-center gap-2 no-underline transition-colors border border-white/10"
                >
                  <PhoneCall className="w-4 h-4 text-[#F5A623] shrink-0" aria-hidden="true" />
                  <span dir="ltr" className="tabular-nums">
                    +91 70068 33767
                  </span>
                </a>

                <button
                  type="button"
                  onClick={() => onApplyService(service.name)}
                  className="w-full min-h-[44px] px-4 py-2.5 rounded-xl bg-[var(--bg-subtle)] hover:bg-[var(--bg-surface)] text-[var(--text-primary)] border border-[var(--border-default)] font-bold text-sm inline-flex items-center justify-center gap-2 cursor-pointer transition-colors"
                >
                  <span>{t.servicesApplyOnline}</span>
                </button>
              </div>
            </Card>

            {relatedServices.length > 0 && (
              <section
                aria-label={t.servicesRelatedTitle}
                className="bg-[var(--bg-card)] border border-[var(--border-default)] rounded-2xl p-4 space-y-3 text-start"
              >
                <h2 className="text-sm font-extrabold uppercase tracking-wider text-[var(--text-primary)] m-0">
                  {t.servicesRelatedTitle}
                </h2>
                <ul className="space-y-2.5 list-none m-0 p-0">
                  {relatedServices.map((rel) => {
                    const relFacts = deriveStoredServiceFacts(rel);
                    return (
                      <li key={rel.id}>
                        <a
                          href={`/service/${rel.id}`}
                          onClick={(e) => {
                            if (!e.metaKey && !e.ctrlKey && e.button === 0) {
                              e.preventDefault();
                              navigateRoute(`/service/${rel.id}`);
                            }
                          }}
                          className="block rounded-xl border border-[var(--border-default)] bg-[var(--bg-surface)] hover:border-[var(--border-strong)] p-3 space-y-1 no-underline transition-colors"
                        >
                          <p className="text-sm font-bold text-[var(--text-primary)] line-clamp-2 leading-snug m-0">
                            {rel.name}
                          </p>
                          {relFacts.feesFromStoredData && relFacts.feesText && (
                            <div className="text-xs font-semibold text-[#1F9D6B]">
                              {relFacts.feesText}
                            </div>
                          )}
                        </a>
                      </li>
                    );
                  })}
                </ul>
              </section>
            )}

            <AlertsBox compact />
          </aside>
        </div>
      </div>

      <StickyMobileActionBar
        officialUrl={whatsappEnquiryUrl}
        officialLabel={t.servicesEnquireWhatsapp}
        shareWhatsAppUrl={whatsappShareUrl}
        aboveBottomNav={true}
      />
    </article>
  );
}
