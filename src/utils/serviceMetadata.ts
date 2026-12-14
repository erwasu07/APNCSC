import type { ServiceItem, ServiceFaqItem } from '../data/servicesMeta';
import { computeServicePricingBreakdown, type ServicePricingBreakdown } from './servicePricing';

export interface DerivedServiceFacts {
  issuingAuthority: string;
  authorityFromStoredData: boolean;
  officialFee: string;
  officialFeeFromStoredData: boolean;
  cscCharge: string;
  cscChargeFromStoredData: boolean;
  finalCustomerPrice: string;
  finalCustomerPriceFromStoredData: boolean;
  pricingBreakdown: ServicePricingBreakdown;
  eligibility: string;
  eligibilityFromStoredData: boolean;
  requirements: string[];
  requirementsFromStoredData: boolean;
  feesText: string;
  feeLines: string[];
  feesFromStoredData: boolean;
  estimatedTime: string;
  timeFromStoredData: boolean;
  stepFlow: string[];
  stepFlowFromStoredData: boolean;
  staffChecks: string[];
  staffChecksFromStoredData: boolean;
  rejectionReasons: string[];
  rejectionReasonsFromStoredData: boolean;
  importantInstructions: string[];
  importantInstructionsFromStoredData: boolean;
  faqs: ServiceFaqItem[];
  faqsFromStoredData: boolean;
  relatedServiceIds: string[];
  howCscDostAssists: string;
  isFreeOfficialPortal: boolean;
  isPrivateLocalService: boolean;
  complianceReviewRequired: boolean;
  complianceNote: string;
  officialVerificationPending: boolean;
  officialVerificationNote: string;
  checkoutBlocked: boolean;
  checkoutBlockReason: string;
  priceConflictNote: string;
  evidenceSource: string;
  officialPortalUrl: string;
  officialPortalLabel: string;
  officialUrlFromStoredData: boolean;
  lastVerifiedDate: string;
  lastVerifiedFromStoredData: boolean;
  missingVerifyFields: string[];
  hasVerifyPlaceholders: boolean;
}

export interface ServiceClusterSuggestion {
  clusterId: string;
  title: string;
  hubPath: string;
  summary: string;
  issuingAuthority: string;
  memberIds: string[];
}

export interface ServiceClusterHubOverride {
  clusterId: string;
  whatDocumentIsFor?: string;
  howServicesDiffer?: string;
  commonMistakes?: string[];
  officialSources?: Array<{ label: string; url: string }>;
  perServiceDifferences?: Record<string, string>;
  lastVerifiedDate?: string;
  indexingApproved?: boolean;
  updatedAt?: string;
  updatedBy?: string;
}

export interface ClusterHubReadinessResult {
  isIndexable: boolean;
  qualityReady: boolean;
  missingData: string[];
  sectionStatus: {
    whatDocumentIsFor: boolean;
    howServicesDiffer: boolean;
    comparisonTableComplete: boolean;
    perServiceDifferences: boolean;
    commonMistakes: boolean;
    officialSources: boolean;
    minWordCount800: boolean;
  };
}

export const SERVICE_MERGE_CLUSTERS: ServiceClusterSuggestion[] = [
  {
    clusterId: 'jk-category-certificates',
    title: 'J&K Caste, Category & Reservation Certificates',
    hubPath: '/services/cluster/jk-category-certificates',
    summary:
      'Consolidated comparison of SC, ST, OBC/OSC, RBA, ALC/IB, Pahari, EWS, and state reservation certificates.',
    issuingAuthority: 'Competent Revenue Authority (Tehsildar) via J&K e-UNNAT',
    memberIds: [
      'jk-rba-cert',
      'jk-obc-cert',
      'jk-st-cert',
      'jk-sc-cert',
      'jk-alc-ib-cert',
      'jk-pahari-cert',
      'jk-ews-cert',
      'csc-certificates',
    ],
  },
  {
    clusterId: 'jk-civil-certificates',
    title: 'J&K Domicile, Civil & Identity Certificates',
    hubPath: '/services/cluster/jk-civil-certificates',
    summary:
      'Consolidated overview of Domicile, Birth, Death, Marriage, Character, Dependent, Unemployment, and Senior Citizen certificates.',
    issuingAuthority: 'Competent Tehsildar / Civil Registrar via J&K e-UNNAT',
    memberIds: [
      'jk-domicile-cert',
      'jk-birth-cert',
      'jk-death-cert',
      'jk-marriage-cert',
      'jk-character-cert',
      'jk-dependent-cert',
      'jk-unemployment-cert',
      'jk-senior-citizen',
    ],
  },
  {
    clusterId: 'jk-revenue-land-records',
    title: 'J&K Revenue & Land Records (rev-*)',
    hubPath: '/services/cluster/jk-revenue-land-records',
    summary:
      'Unified reference for J&K Revenue land extracts, mutations, Jamabandi, Girdawari, Fard, Legal Heir, and Income certificates.',
    issuingAuthority: 'Revenue Department, Govt. of Jammu & Kashmir',
    memberIds: [
      'rev-attestation-mutation',
      'rev-clu',
      'rev-copy-mutation',
      'rev-encumbrance-cert',
      'rev-aks-masavi',
      'rev-chulah-chowkidara',
      'rev-girdawari',
      'rev-jamabandi',
      'rev-fard',
      'rev-field-book',
      'rev-court-files',
      'rev-income-cert',
      'rev-income-dependency',
      'rev-land-passbook',
      'rev-legal-heir',
      'rev-demarcation',
      'rev-prc-files',
      'rev-property-cert',
      'rev-shajra-nasab',
    ],
  },
  {
    clusterId: 'instant-pvc-smart-cards',
    title: 'Instant PVC & Smart Card Printing (ca-*-pvc)',
    hubPath: '/services/cluster/instant-pvc-smart-cards',
    summary:
      'Comparison hub for Ayushman, Driving Licence, Vehicle RC, Aadhaar, Voter EPIC, and Ration PVC smart card print requests.',
    issuingAuthority: 'Respective Official Portals & CSC DOST Print Desk',
    memberIds: [
      'ca-ayushman-pvc',
      'ca-dl-pvc',
      'ca-vehicle-rc-pvc',
      'ca-aadhaar-pvc',
      'ca-voter-pvc',
      'ca-ration-rice-pvc',
    ],
  },
];

export function getServiceClusterById(clusterId: string): ServiceClusterSuggestion | undefined {
  return SERVICE_MERGE_CLUSTERS.find((c) => c.clusterId === clusterId);
}

export function getClusterForServiceId(serviceId: string): ServiceClusterSuggestion | undefined {
  return SERVICE_MERGE_CLUSTERS.find((c) => c.memberIds.includes(serviceId));
}

export function isValidHttpUrl(val?: string | null): boolean {
  const s = String(val || '').trim();
  if (!s || /\[VERIFY\]/i.test(s)) return false;
  try {
    const parsed = new URL(s);
    return parsed.protocol === 'http:' || parsed.protocol === 'https:';
  } catch {
    return false;
  }
}

export function hasExplicitContent(val?: string | null): boolean {
  const s = String(val || '').trim();
  if (!s) return false;
  if (/\[VERIFY\]/i.test(s)) return false;
  if (/^ask us\b/i.test(s) || /\bask us\b/i.test(s)) return false;
  if (/^refer official/i.test(s) || /^as per official/i.test(s)) return false;
  return true;
}

export function isNonPlaceholderFeeNote(val?: string | null): boolean {
  const s = String(val || '').trim();
  if (!s) return false;
  if (/\[VERIFY\]/i.test(s)) return false;
  if (/\bask us\b/i.test(s)) return false;
  if (/depends on/i.test(s)) return false;
  return true;
}

export function hasExplicitList(arr?: string[] | null): boolean {
  if (!Array.isArray(arr) || arr.length === 0) return false;
  const clean = arr.map((item) => String(item || '').trim()).filter(Boolean);
  return clean.length > 0 && !clean.some((item) => /\[VERIFY\]/i.test(item) || /\bask us\b/i.test(item));
}

export function resolveServiceOfficialPortal(service: ServiceItem): { label: string; url: string } {
  if (isValidHttpUrl(service.officialUrl)) {
    try {
      const host = new URL(service.officialUrl!.trim()).hostname.replace(/^www\./i, '');
      return { label: `Official Portal (${host})`, url: service.officialUrl!.trim() };
    } catch {
      return { label: 'Official Portal', url: service.officialUrl!.trim() };
    }
  }
  return { label: '', url: '' };
}

export function deriveStoredServiceFacts(service: ServiceItem): DerivedServiceFacts {
  const pricingBreakdown = computeServicePricingBreakdown(service);

  const authorityFromStoredData = hasExplicitContent(service.issuingAuthority);
  const issuingAuthority = authorityFromStoredData ? service.issuingAuthority!.trim() : '';

  const officialFeeFromStoredData =
    pricingBreakdown.isPrivateLocalService || hasExplicitContent(service.officialFee);
  const officialFee = pricingBreakdown.isPrivateLocalService
    ? service.officialFee?.trim() || 'Not applicable to a private service'
    : hasExplicitContent(service.officialFee)
      ? service.officialFee!.trim()
      : '';

  const finalCustomerPriceFromStoredData = pricingBreakdown.hasFinalPrice;
  const finalCustomerPrice = finalCustomerPriceFromStoredData ? pricingBreakdown.finalCustomerPriceDisplay : '';

  const cscChargeFromStoredData =
    hasExplicitContent(service.cscCharge) ||
    finalCustomerPriceFromStoredData;
  const cscCharge = hasExplicitContent(service.cscCharge)
    ? service.cscCharge!.trim()
    : pricingBreakdown.derivedAssistanceDisplay;

  const portal = resolveServiceOfficialPortal(service);
  const officialUrlFromStoredData =
    pricingBreakdown.isPrivateLocalService || isValidHttpUrl(service.officialUrl);

  const eligibilityFromStoredData = hasExplicitContent(service.eligibility);
  const eligibility = eligibilityFromStoredData ? service.eligibility!.trim() : '';

  const reqList = Array.isArray(service.requirements)
    ? service.requirements.map((r) => String(r || '').trim()).filter((r) => r && !/\[VERIFY\]/i.test(r) && !/\bask us\b/i.test(r))
    : [];
  const requirementsFromStoredData = hasExplicitList(service.requirements);

  const computedFeeLines = pricingBreakdown.feeLines;
  const hasDisplayFeeNote = computedFeeLines.length > 0 || finalCustomerPriceFromStoredData;
  const feesText = pricingBreakdown.summaryText;

  const rawTime = String(service.estimatedTime || '').trim();
  const timeFromStoredData = hasExplicitContent(rawTime);
  const estimatedTime = timeFromStoredData ? rawTime : '';

  const stepFlowFromStoredData = hasExplicitList(service.stepFlow);
  const stepFlow = stepFlowFromStoredData ? service.stepFlow!.map((s) => s.trim()).filter(Boolean) : [];

  const staffChecksFromStoredData = hasExplicitList(service.staffChecks);
  const staffChecks = staffChecksFromStoredData ? service.staffChecks!.map((s) => s.trim()).filter(Boolean) : [];

  const rejectionReasonsFromStoredData = hasExplicitList(service.rejectionReasons);
  const rejectionReasons = rejectionReasonsFromStoredData
    ? service.rejectionReasons!.map((s) => s.trim()).filter(Boolean)
    : [];

  const importantInstructionsFromStoredData = hasExplicitList(service.importantInstructions);
  const importantInstructions = importantInstructionsFromStoredData
    ? service.importantInstructions!.map((s) => s.trim()).filter(Boolean)
    : [];

  const faqs: ServiceFaqItem[] = Array.isArray(service.faqs)
    ? service.faqs
        .map((f) => ({
          question: String(f?.question || '').trim(),
          answer: String(f?.answer || '').trim(),
        }))
        .filter((f) => hasExplicitContent(f.question) && hasExplicitContent(f.answer))
    : [];
  const faqsFromStoredData = faqs.length > 0;

  const relatedServiceIds = Array.isArray(service.relatedServiceIds)
    ? service.relatedServiceIds.map((id) => String(id || '').trim()).filter(Boolean)
    : [];

  const howCscDostAssists = hasExplicitContent(service.howCscDostAssists)
    ? service.howCscDostAssists!.trim()
    : '';

  const complianceReviewRequired = Boolean(service.complianceReviewRequired);
  const complianceNote = String(service.complianceNote || '').trim();
  const officialVerificationPending = Boolean(service.officialVerificationPending);
  const officialVerificationNote = String(service.officialVerificationNote || '').trim();
  const checkoutBlocked = Boolean(service.checkoutBlocked);
  const checkoutBlockReason = String(
    service.checkoutBlockReason || complianceNote || officialVerificationNote || ''
  ).trim();
  const priceConflictNote = String(service.priceConflictNote || '').trim();
  const evidenceSource = String(service.evidenceSource || '').trim();

  const rawLastVerified =
    complianceReviewRequired || officialVerificationPending
      ? ''
      : String(service.lastVerifiedDate || service.updatedAt || '').trim();
  const lastVerifiedFromStoredData = hasExplicitContent(rawLastVerified);
  const lastVerifiedDate = lastVerifiedFromStoredData ? rawLastVerified : '';

  const missingVerifyFields: string[] = [];
  if (!authorityFromStoredData) missingVerifyFields.push('issuingAuthority');
  if (!officialFeeFromStoredData) missingVerifyFields.push('officialFee');
  if (!finalCustomerPriceFromStoredData) missingVerifyFields.push('price');
  if (!timeFromStoredData) missingVerifyFields.push('estimatedTime');
  if (!eligibilityFromStoredData) missingVerifyFields.push('eligibility');
  if (!requirementsFromStoredData) missingVerifyFields.push('requirements');
  if (!stepFlowFromStoredData) missingVerifyFields.push('stepFlow');
  if (!rejectionReasonsFromStoredData) missingVerifyFields.push('rejectionReasons');
  if (!staffChecksFromStoredData) missingVerifyFields.push('staffChecks');
  if (!officialUrlFromStoredData) missingVerifyFields.push('officialUrl');
  if (!lastVerifiedFromStoredData) missingVerifyFields.push('lastVerifiedDate');
  if (complianceReviewRequired) missingVerifyFields.push('complianceReview');
  if (officialVerificationPending) missingVerifyFields.push('officialVerification');

  return {
    issuingAuthority,
    authorityFromStoredData,
    officialFee,
    officialFeeFromStoredData,
    cscCharge,
    cscChargeFromStoredData,
    finalCustomerPrice,
    finalCustomerPriceFromStoredData,
    pricingBreakdown,
    eligibility,
    eligibilityFromStoredData,
    requirements: reqList,
    requirementsFromStoredData,
    feesText,
    feeLines: computedFeeLines,
    feesFromStoredData: hasDisplayFeeNote,
    estimatedTime,
    timeFromStoredData,
    stepFlow,
    stepFlowFromStoredData,
    staffChecks,
    staffChecksFromStoredData,
    rejectionReasons,
    rejectionReasonsFromStoredData,
    importantInstructions,
    importantInstructionsFromStoredData,
    faqs,
    faqsFromStoredData,
    relatedServiceIds,
    howCscDostAssists,
    isFreeOfficialPortal: pricingBreakdown.isFreeOfficialPortal,
    isPrivateLocalService: pricingBreakdown.isPrivateLocalService,
    complianceReviewRequired,
    complianceNote,
    officialVerificationPending,
    officialVerificationNote,
    checkoutBlocked,
    checkoutBlockReason,
    priceConflictNote,
    evidenceSource,
    officialPortalUrl: portal.url,
    officialPortalLabel: portal.label,
    officialUrlFromStoredData,
    lastVerifiedDate,
    lastVerifiedFromStoredData,
    missingVerifyFields,
    hasVerifyPlaceholders: missingVerifyFields.length > 0,
  };
}

export function validateServiceReadyToPublish(
  service: ServiceItem,
  renderedWordCount?: number
): {
  canPublish: boolean;
  missingFields: string[];
  errors: string[];
} {
  const facts = deriveStoredServiceFacts(service);
  const errors: string[] = [];

  if (!facts.authorityFromStoredData) {
    errors.push('Issuing Authority is missing or marked [VERIFY].');
  }
  if (!facts.officialFeeFromStoredData) {
    errors.push('Official Government Fee is missing or marked [VERIFY] / Ask us.');
  }
  if (!facts.finalCustomerPriceFromStoredData) {
    errors.push('Final Customer Price is missing or marked [VERIFY].');
  }
  if (!facts.timeFromStoredData) {
    errors.push('Real Processing Time is missing or marked [VERIFY].');
  }
  if (!facts.eligibilityFromStoredData) {
    errors.push('Eligibility is missing or marked [VERIFY].');
  }
  if (!facts.requirementsFromStoredData) {
    errors.push('Exact Documents List is incomplete or contains [VERIFY].');
  }
  if (!facts.stepFlowFromStoredData) {
    errors.push('Step Flow is missing or contains [VERIFY].');
  }
  if (!facts.rejectionReasonsFromStoredData) {
    errors.push('Common Rejection Reasons are missing or contain [VERIFY].');
  }
  if (!facts.staffChecksFromStoredData) {
    errors.push('Staff Pre-Submission Checks are missing or contain [VERIFY].');
  }
  if (!facts.officialUrlFromStoredData) {
    errors.push('Official Portal URL is missing or invalid (must start with https:// or http://).');
  }
  if (!facts.lastVerifiedFromStoredData) {
    errors.push('Last Verified Date is missing.');
  }
  if (facts.complianceReviewRequired) {
    errors.push(
      facts.complianceNote ||
        'Flagged for compliance review (paid assistance restriction or sensitive identity claim) — remains noindex until cleared.'
    );
  }
  if (facts.officialVerificationPending) {
    errors.push(
      facts.officialVerificationNote ||
        'Official fee, timeline, or portal scope varies and requires manual admin verification before indexing.'
    );
  }
  if (typeof renderedWordCount === 'number' && renderedWordCount < 400) {
    errors.push(`Original main content is ${renderedWordCount} words (requires 400+ substantive words before indexing).`);
  }

  return {
    canPublish: errors.length === 0,
    missingFields: facts.missingVerifyFields,
    errors,
  };
}

export function evaluateClusterHubReadiness(
  cluster: ServiceClusterSuggestion,
  members: ServiceItem[],
  override?: ServiceClusterHubOverride,
  renderedWordCount?: number
): ClusterHubReadinessResult {
  const missingData: string[] = [];

  const hasWhatFor = hasExplicitContent(override?.whatDocumentIsFor);
  if (!hasWhatFor) {
    missingData.push('Hub section: "What the document/service is for" is missing.');
  }

  const hasHowDiff = hasExplicitContent(override?.howServicesDiffer);
  if (!hasHowDiff) {
    missingData.push('Hub section: "How the services differ from each other" is missing.');
  }

  const hasCommonMistakes = hasExplicitList(override?.commonMistakes);
  if (!hasCommonMistakes) {
    missingData.push('Hub section: "Common mistakes" list is missing.');
  }

  const validSources = Array.isArray(override?.officialSources)
    ? override!.officialSources.filter((s) => hasExplicitContent(s?.label) && isValidHttpUrl(s?.url))
    : [];
  const hasOfficialSources = validSources.length > 0;
  if (!hasOfficialSources) {
    missingData.push('Hub section: "Official sources list" is missing or has no valid URL.');
  }

  let tableComplete = true;
  let perServiceDiffsComplete = true;
  for (const m of members) {
    const f = deriveStoredServiceFacts(m);
    if (!f.authorityFromStoredData) {
      tableComplete = false;
      missingData.push(`${m.name} (${m.id}): missing Issuing Authority`);
    }
    if (!f.eligibilityFromStoredData) {
      tableComplete = false;
      missingData.push(`${m.name} (${m.id}): missing Who It Is For (Eligibility)`);
    }
    if (!f.timeFromStoredData) {
      tableComplete = false;
      missingData.push(`${m.name} (${m.id}): missing Typical Processing Time`);
    }
    if (!f.feesFromStoredData) {
      tableComplete = false;
      missingData.push(`${m.name} (${m.id}): missing Official Fee / CSC Charge note`);
    }
    const diffNote = override?.perServiceDifferences?.[m.id];
    if (!hasExplicitContent(diffNote)) {
      perServiceDiffsComplete = false;
      missingData.push(`${m.name} (${m.id}): missing specific per-service difference note`);
    }
  }

  const minWordCount800 =
    typeof renderedWordCount === 'number' ? renderedWordCount >= 800 : false;
  if (typeof renderedWordCount === 'number' && renderedWordCount < 800) {
    missingData.push(
      `Word count threshold: currently ${renderedWordCount} words (requires 800+ original words).`
    );
  } else if (renderedWordCount === undefined) {
    missingData.push('Word count threshold: requires 800+ original words.');
  }

  const qualityReady = missingData.length === 0;
  return {
    // Live indexing requires BOTH full quality readiness AND explicit admin approval
    isIndexable: qualityReady && override?.indexingApproved === true,
    qualityReady,
    missingData,
    sectionStatus: {
      whatDocumentIsFor: hasWhatFor,
      howServicesDiffer: hasHowDiff,
      comparisonTableComplete: tableComplete,
      perServiceDifferences: perServiceDiffsComplete,
      commonMistakes: hasCommonMistakes,
      officialSources: hasOfficialSources,
      minWordCount800,
    },
  };
}

export const DEFAULT_CLUSTER_HUB_OVERRIDES: Record<string, ServiceClusterHubOverride> = {
  'jk-category-certificates': {
    clusterId: 'jk-category-certificates',
    whatDocumentIsFor:
      'Reservation and social category certificates in Jammu & Kashmir are legally required to claim reserved seats in JKSSB, JKPSC, SSC, RRB, Kashmir University, Cluster University Srinagar, BOPEE professional admissions (NEET/Engineering/Nursing), and state welfare or scholarship programmes. Each certificate is issued online through the J&K e-UNNAT / ServicePlus portal after Tehsil-level Patwari and Naib Tehsildar verification.',
    howServicesDiffer:
      'Although these certificates share the e-UNNAT filing workflow, each category is governed by distinct statutory rules under the Jammu & Kashmir Reservation Act and Rules. RBA and ALC/IB depend on notified village residence plus annual family income thresholds, SC and ST depend on notified caste/tribal lineage recorded in revenue or ancestral documents, OBC/OSC and Pahari Ethnic depend on notified social/ethnic lists and non-creamy-layer criteria, while EWS applies strictly to General-category households below the notified income and asset ceiling.',
    commonMistakes: [
      'Applying for RBA or ALC/IB without verifying whether the village is currently notified in the latest J&K Reservation Rules schedule.',
      'Uploading an expired income certificate or omitting income affidavits for EWS, RBA, or OBC non-creamy-layer categories.',
      'Submitting mismatched applicant or father spellings across Aadhaar, Domicile Certificate, and Matriculation records.',
      'Forgetting to renew time-bound category certificates (such as EWS or RBA/OBC financial validity) before recruitment cut-off dates.',
    ],
    officialSources: [
      { label: 'J&K e-UNNAT Citizen Services Portal (ServicePlus)', url: 'https://serviceonline.gov.in/jammu/' },
      { label: 'Official Jammu & Kashmir Government Portal', url: 'https://jk.gov.in/' },
      { label: 'Social Welfare Department, J&K', url: 'https://jksocialwelfare.nic.in/' },
    ],
    perServiceDifferences: {
      'jk-rba-cert': 'Issued specifically to residents of notified Backward Area villages in J&K who meet continuous residence and notified annual family income norms.',
      'jk-obc-cert': 'Covers notified Other Backward Classes / Weak and Under-Privileged Classes (OSC) subject to non-creamy-layer verification.',
      'jk-st-cert': 'Issued to members of Scheduled Tribes notified for Jammu & Kashmir (including Gujjar, Bakerwal, Gaddi, Sippi, and notified ST communities) based on ancestral/revenue lineage.',
      'jk-sc-cert': 'Issued strictly to citizens belonging to notified Scheduled Caste communities recorded in J&K statutory schedules.',
      'jk-alc-ib-cert': 'Restricted to bonafide residents living within notified distance limits of the Actual Line of Control (ALC) or International Border (IB).',
      'jk-pahari-cert': 'Issued to eligible members of the Pahari Ethnic Group notified under J&K reservation amendments with verified community/revenue proof.',
      'jk-ews-cert': 'Meant exclusively for General/Unreserved citizens whose family gross annual income and land/property holdings fall below notified EWS limits.',
      'csc-certificates': 'General assisted filing guide for selecting and submitting the correct state Caste, Income, or Domicile certificate online.',
    },
    lastVerifiedDate: '2026-12-14',
    indexingApproved: false,
  },
  'jk-civil-certificates': {
    clusterId: 'jk-civil-certificates',
    whatDocumentIsFor:
      'Civil identity, domicile, and vital-event certificates establish legal residency, age, family dependency, marital status, and good conduct for citizens of Jammu & Kashmir. They are essential for JKSSB/JKPSC jobs, school and university admissions, passport applications, compassionate appointments, bank KYC, and senior citizen welfare concessions.',
    howServicesDiffer:
      'Each civil certificate is issued by a specific statutory authority and serves a separate legal purpose. Domicile, Character, Dependent, Unemployment, and Senior Citizen certificates are verified through Revenue/Tehsil channels on J&K e-UNNAT, whereas Birth and Death certificates are maintained by Municipal Committees/Corporations or Rural Health Registrars under CRS (Civil Registration System), and Marriage Registration is attested by the designated Registrar of Marriages.',
    commonMistakes: [
      'Applying for a delayed Birth or Death certificate (more than 1 year after the event) without obtaining a Non-Availability Certificate and Magistrate order.',
      'Submitting an old PRC copy for Domicile without attaching linked Aadhaar or valid residence proof for all family members.',
      'Entering different dates of birth between Matriculation certificate, Birth Certificate, and Aadhaar card.',
      'Applying for a Tehsildar Character Certificate when the employer specifically requires a Police Clearance Certificate (PCC).',
    ],
    officialSources: [
      { label: 'J&K e-UNNAT / ServicePlus Portal', url: 'https://serviceonline.gov.in/jammu/' },
      { label: 'Civil Registration System (CRS India — Birth & Death)', url: 'https://dc.crsorgi.gov.in/' },
      { label: 'Official Jammu & Kashmir Portal', url: 'https://jk.gov.in/' },
    ],
    perServiceDifferences: {
      'jk-domicile-cert': 'Establishes J&K Domicile status required for UT-cadre recruitment, state-quota admissions, and government welfare benefits.',
      'jk-birth-cert': 'Official legal proof of birth date and parentage (and child name addition) issued under the Registration of Births & Deaths Act.',
      'jk-death-cert': 'Official vital record required for insurance claims, pension transfer, bank settlement, and revenue mutation of ancestral land.',
      'jk-marriage-cert': 'Statutory proof of solemnized marriage needed for spouse passport endorsement, visa applications, and joint financial nominations.',
      'jk-character-cert': 'General conduct attestation by the Tehsildar for admissions or civilian employment (distinct from Police Verification/PCC).',
      'jk-dependent-cert': 'Certifies legal family dependency on a deceased or serving government employee for compassionate appointment (SRO-43/RAS) or pension.',
      'jk-unemployment-cert': 'Verifies that an applicant is not in regular government employment, often requested for self-employment subsidy schemes.',
      'jk-senior-citizen': 'Confirms age 60+ (Senior) or 80+ (Super Senior) for travel concessions, healthcare priority, and social welfare pensions.',
    },
    lastVerifiedDate: '2026-12-14',
    indexingApproved: false,
  },
  'jk-revenue-land-records': {
    clusterId: 'jk-revenue-land-records',
    whatDocumentIsFor:
      'Jammu & Kashmir Revenue and Land Record services provide certified extracts of land ownership, possession, inheritance, cultivation, and village maps maintained by the Patwari, Girdawar, Naib Tehsildar, and Tehsildar. Citizens need these certified documents for property registration (sale/gift deeds), bank agricultural or housing loans, court cases, mutation of inherited land, land demarcation, and financial verification.',
    howServicesDiffer:
      'Every J&K Revenue record answers a different legal question about land or family lineage. Jamabandi (Record of Rights) establishes permanent ownership and Khewat/Khata details, Girdawari records seasonal crop cultivation and possession, Fard Intikhab is required before registering a sale deed, Mutation (Intiqal) updates ownership after sale or death, Aks Masavi/Latha and Field Book show exact parcel boundaries and measurements, while Legal Heir, Shajra Nasab, and Income certificates establish succession and household financial status.',
    commonMistakes: [
      'Requesting a Jamabandi extract when a Sub-Registrar specifically requires a fresh Fard Intikhab for property sale registration.',
      'Entering an incorrect Village (Moza), Tehsil, Khewat, or Khasra number, causing Patwari verification returns.',
      'Applying for Inheritance Mutation without first obtaining a certified Death Certificate and Shajra Nasab (family pedigree table).',
      'Uploading illegible scans of old Urdu revenue documents without specifying the exact Mauza and Khewat reference.',
    ],
    officialSources: [
      { label: 'J&K Land Records Portal (Aapki Zameen Aapki Nigrani)', url: 'https://landrecords.jk.gov.in/' },
      { label: 'J&K Revenue Services on ServicePlus (e-UNNAT)', url: 'https://serviceonline.gov.in/jammu/' },
      { label: 'Department of Revenue, Govt. of J&K', url: 'https://jkrevenue.nic.in/' },
    ],
    perServiceDifferences: {
      'rev-attestation-mutation': 'Officially records transfer of land title in revenue registers following sale, inheritance, gift, or court decree.',
      'rev-clu': 'Grants statutory permission to convert agricultural land for permitted non-agricultural residential or commercial use.',
      'rev-copy-mutation': 'Provides a certified copy of an already attested Intiqal (Mutation) order from Tehsil archives.',
      'rev-encumbrance-cert': 'Confirms whether a property is free from registered mortgages, charges, or legal liabilities for bank loans.',
      'rev-aks-masavi': 'Certified village map extract (Latha/Masavi) displaying exact plot geometry and neighbouring Khasra numbers.',
      'rev-chulah-chowkidara': 'Historical village household (Chulah) and Chowkidara register extract used for old residency and family verification.',
      'rev-girdawari': 'Seasonal harvest inspection register extract proving actual cultivating possession over agricultural Khasra plots.',
      'rev-jamabandi': 'Primary Record of Rights (Misal Haqiyat / Jamabandi) showing Khewat, Khata, owners, shares, and land classification.',
      'rev-fard': 'Certified Fard Intikhab extract specifically issued for executing sale, gift, or mortgage deeds before the Sub-Registrar.',
      'rev-field-book': 'Technical dimension register giving linear side measurements (Karams/Gathas) of individual Khasra plots.',
      'rev-court-files': 'Certified copies of orders, plaints, or proceedings from Revenue Courts (Tehsildar/ACR/DC/Divisional Commissioner).',
      'rev-income-cert': 'Annual household income certification by Tehsildar for scholarships, EWS, fee waivers, and welfare schemes.',
      'rev-income-dependency': 'Combines household income assessment with family dependency verification for specialized recruitment or welfare claims.',
      'rev-land-passbook': 'Consolidated official Land Passbook (Kisan Passbook) summarizing a landowner’s total holdings for KCC/bank credit.',
      'rev-legal-heir': 'Identifies surviving lawful heirs of a deceased person for property succession, bank balances, and service benefits.',
      'rev-demarcation': 'Formal on-spot field boundary measurement (Nishandehi) conducted by Revenue officials to resolve plot borders.',
      'rev-prc-files': 'Certified archival copies of old Permanent Resident Certificate (PRC) files for historical family lineage or domicile reference.',
      'rev-property-cert': 'Certifies immovable property valuation and ownership status required for solvency, sureties, or institutional guarantees.',
      'rev-shajra-nasab': 'Official ancestral family pedigree chart (Kursi Nama) linking generations recorded in village revenue records.',
    },
    lastVerifiedDate: '2026-12-14',
    indexingApproved: false,
  },
  'instant-pvc-smart-cards': {
    clusterId: 'instant-pvc-smart-cards',
    whatDocumentIsFor:
      'Durable PVC smart card formats help citizens carry verified government identity, health, transport, and ration records safely in daily use without tearing or water damage. Wherever an issuing authority offers an official PVC order service (such as UIDAI Aadhaar PVC or Parivahan/State Transport smart cards), CSC DOST guides applicants through the official portal first and also offers verified digital download and counter print assistance for officially issued PDFs.',
    howServicesDiffer:
      'Each card belongs to a completely different government portal and verification workflow. Aadhaar PVC cards are officially ordered via UIDAI myAadhaar with holographic security features, Ayushman PM-JAY cards are downloaded from NHA Beneficiary Portal after e-KYC, Driving Licence and Vehicle RC copies come from Parivahan/mParivahan, Voter EPIC e-cards come from ECI Voters Service Portal, and Ration/Rice cards come from the respective State Food & Civil Supplies portal.',
    commonMistakes: [
      'Treating a local laminated print as a replacement for an official UIDAI security-featured Aadhaar PVC card when high-security verification is needed.',
      'Attempting to download e-EPIC or e-Aadhaar without having an active mobile number linked to the official portal record.',
      'Sharing sensitive OTPs with unofficial websites instead of verifying via official .gov.in / .nic.in portals.',
      'Requesting a card print before correcting misspelled names, dates of birth, or vehicle details in the primary government database.',
    ],
    officialSources: [
      { label: 'UIDAI myAadhaar Official Portal', url: 'https://myaadhaar.uidai.gov.in/' },
      { label: 'National Health Authority (Ayushman PM-JAY)', url: 'https://beneficiary.nha.gov.in/' },
      { label: 'Parivahan Sewa (MoRTH — DL & RC)', url: 'https://parivahan.gov.in/' },
      { label: 'Election Commission of India (Voters Service Portal)', url: 'https://voters.eci.gov.in/' },
    ],
    perServiceDifferences: {
      'ca-ayushman-pvc': 'Download and durable card print assistance for verified Ayushman Bharat PM-JAY Golden Cards after NHA e-KYC.',
      'ca-dl-pvc': 'Official Driving Licence digital retrieval via Parivahan/DigiLocker and durable card printing assistance.',
      'ca-vehicle-rc-pvc': 'Vehicle Registration Certificate (RC) official extract retrieval via Vahan/Parivahan and durable pocket print.',
      'ca-aadhaar-pvc': 'Official UIDAI Aadhaar PVC Card online order assistance (₹50 UIDAI fee) or verified e-Aadhaar print guidance.',
      'ca-voter-pvc': 'Official e-EPIC download assistance via voters.eci.gov.in and EPIC card printing support.',
      'ca-ration-rice-pvc': 'State Food & Civil Supplies Ration / Rice Card digital verification and pocket card printing assistance.',
    },
    lastVerifiedDate: '2026-12-14',
    indexingApproved: false,
  },
};

