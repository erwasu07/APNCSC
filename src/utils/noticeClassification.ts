/**
 * Single Shared Official Notice Classification System for CSCDost.com
 *
 * Used identically across:
 * - Frontend (Homepage tabs, CategoryPage, SarkariListPage, Search, Navigation)
 * - Server-Side Rendering (serverContentRenderer.ts)
 * - Backend APIs & DB Migration (server.ts, dbServer.ts)
 * - Automated Daily Content Updater & Smart Auto-Publish (pdfExtractor.ts, dailyAutoUpdater.ts)
 *
 * Design rules:
 * 1. Prioritize verified notification type & examination stage over naive keyword matching,
 *    while still overriding historically corrupted metadata (e.g., date_sheet or exam_city
 *    mistakenly saved under category: 'admit_cards').
 * 2. Admit Cards tab accepts ONLY genuine Admit Card / Hall Ticket / Call Letter releases.
 *    Strictly excludes exam dates, date sheets, exam city intimation slips, examination centre
 *    notices, recruitment notifications, correction windows, answer keys, results, DV schedules,
 *    syllabi, and general notifications.
 * 3. Results tab accepts ONLY genuine examination results, recruitment results, merit lists,
 *    provisional/final selection lists, waiting/reserve lists, scorecards, entrance exam results,
 *    grade cards, and shortlisting results. Strictly excludes admit cards, answer keys,
 *    recruitment advertisements, admission applications, and examination schedules.
 * 4. Ambiguous or mixed-stage notices are flagged `isAmbiguous: true` for manual editorial review
 *    and blocked from Smart Auto-Publish.
 */

import type { NoticeStage, NoticeType, PostStructuredType, SarkariItem } from '../data/sarkariMeta';

export type CanonicalNoticeType =
  | 'admit_card'
  | 'result'
  | 'answer_key'
  | 'exam_schedule'
  | 'exam_instructions'
  | 'typing_skill_test'
  | 'exam_city'
  | 'exam_centre'
  | 'correction'
  | 'document_verification'
  | 'exam_form'
  | 'admission'
  | 'recruitment'
  | 'syllabus'
  | 'scheme'
  | 'general_notice';

export type SharedNoticeCategoryLabel =
  | 'Jobs'
  | 'Examination Schedule'
  | 'Exam City Information'
  | 'Examination Centre Notice'
  | 'Admit Cards'
  | 'Answer Keys'
  | 'Results'
  | 'Admissions'
  | 'Scholarships'
  | 'Correction Window'
  | 'Examination Forms'
  | 'Document Verification'
  | 'Syllabus'
  | 'Government Scheme'
  | 'Existing Article Update'
  | 'Important Notice';

export type OfficialNoticeCategoryLabel = SharedNoticeCategoryLabel;

export interface NoticeClassificationInput {
  id?: string;
  title?: string;
  shortInfo?: string;
  summary?: string;
  sourceExcerpt?: string;
  category?: SarkariItem['category'] | string;
  defaultCategory?: SarkariItem['category'];
  stage?: NoticeStage | string;
  noticeType?: NoticeType | string;
  postType?: string;
  org?: string;
  department?: string;
  institution?: string;
  officialNotificationUrl?: string;
  officialLink?: string;
}

export interface NoticeClassificationResult {
  canonicalType: CanonicalNoticeType;
  stage: NoticeStage;
  noticeType: NoticeType;
  structuredType: PostStructuredType;
  recommendedCategory: SarkariItem['category'];
  noticeCategoryLabel: SharedNoticeCategoryLabel;
  postType: SarkariItem['postType'];
  isGenuineAdmitCard: boolean;
  isGenuineResult: boolean;
  isGenuineAnswerKey: boolean;
  isAmbiguous: boolean;
  ambiguityReason?: string;
  isProcurementOrVendor?: boolean;
  procurementReason?: string;
  classificationReason: string;
  isAmendmentOrExtension: boolean;
}

export interface ProcurementDetectionResult {
  isProcurement: boolean;
  reason?: string;
  matchedTerms: string[];
  overriddenByRecruitment: boolean;
}

export interface PostCategoryAuditResult {
  id: string;
  title: string;
  currentCategory: string;
  currentStage?: string;
  currentNoticeType?: string;
  currentPostType?: string;
  classification: NoticeClassificationResult;
  needsCorrection: boolean;
  correctionReasons: string[];
  patchedFields: Partial<SarkariItem>;
}

// ============================================================================
// REGEX PATTERNS (Precisely bounded to avoid false positives like "Selection Posts")
// ============================================================================

const EXPLICIT_CORRIGENDUM_RE =
  /\b(corrigendum|addendum|errata|modification\s+notice|amendment\s+notice)\b/i;

const DATE_EXTENSION_RE =
  /\b(extension\s+of\s+(?:last\s+)?date|date\s+extended|extended\s+(?:up\s*to|till|until)|revised\s+last\s+date|re-?opening\s+of\s+(?:application|registration|portal)\s*(?:window|date)?)\b/i;

const CORRECTION_WINDOW_RE =
  /\b(correction\s*window|application\s*correction|category\s*correction|edit\s*window|edit\s*option|correction\s+in\s+(?:the\s+)?(?:particulars\s+of\s+)?(?:online\s+)?application|re-?opening\s+of\s+correction|re-?evaluation\s*forms?|reevaluation\s*forms?|rechecking\s*forms?|online\s+re-?evaluation\s+form|xerox\s+of\s+answer\s+scripts?)\b/i;

const EXAM_CITY_TITLE_RE =
  /\b(city\s*intimation|advance\s*(?:intimation|city)|exam(?:ination)?\s*city\s*(?:slip|intimation|allotment|info(?:rmation)?|status)|intimation\s+of\s+(?:examination\s+)?city|pre-?admit\s*card\s*city|city\s*slip)\b/i;

const EXAM_CITY_ONLY_BODY_RE =
  /\b(pre-?admit\s*card\s*city\s*intimation|city\s*status\s*is\s*live|city\s*intimation\s*slip\s*(?:is\s*)?(?:live|released|available)|advance\s+intimation\s+of\s+(?:allotment\s+of\s+)?(?:examination\s+)?city)\b/i;

const EXAM_CENTRE_NOTICE_RE =
  /\b(exam(?:ination)?\s*cent(?:re|er)\s*(?:notice|shift|change|allotment|list)|cent(?:re|er)\s*shift\s*notice|cent(?:re|er)\s*notice\s*:|cent(?:re|er)\s*notice\b|change\s+of\s+(?:exam(?:ination)?\s+)?cent(?:re|er)|venue\s+(?:change|shift)\s+notice)/i;

const ADMIT_CARD_RELEASE_RE =
  /\b(e-?admit\s*cards?|admit\s*cards?|hall\s*tickets?|interview\s+call\s*letters?|exam(?:ination)?\s+call\s*letters?|call\s*letters?)\b/i;

const ADMIT_CARD_LIVE_DOWNLOAD_RE =
  /\b(e-?admit\s*cards?\s*(?:download|released|live|out|become\s+downloadable|link\s+active)|admit\s*cards?\s*(?:download|released|live|out|link\s+active)|hall\s*tickets?\s*(?:download|released|live|out)|call\s*letters?\s*(?:download|released|live|out)|released\s+(?:the\s+)?(?:e-?)?admit\s*cards?|released\s+.*call\s*letters?)\b/i;

const ANSWER_KEY_RE =
  /\b(answer\s*keys?|provisional\s*keys?|final\s*keys?|objection\s*(?:window|tracker|link|notice)|response\s*sheets?|provisional\s+api\s+scores?\s*&\s*deficiency)\b/i;

const EXPLICIT_RESULT_PRIMARY_RE =
  /\b(results?|result\s*gazette|re-?evaluation\s*results?|reevaluation\s*results?|merit\s*lists?|draft\s*merit\s*lists?|rank\s*lists?|air\s*rank\s*list|score\s*cards?|scorecards?|score\s*sheets?|marks\s*statements?|grade\s*cards?|normalised\s*percentile|normalized\s*percentile|waiting\s*lists?|reserve\s*lists?|provisional\s*allotment|provisional\s*panel|final\s*panel|shortlist(?:ed)?\s+(?:candidates|list|result)|pet\/?pst\s+results?|final\s*selection\s*lists?|provisional\s*selection\s*lists?|selection\s*lists?|select\s*lists?|selection\s*notification)\b/i;

// Notice: "SSC Selection Posts" is a recruitment exam name, NOT a Selection List!
const SELECTION_POST_EXAM_NAME_RE = /\bselection\s+posts?\b/i;

const ADMISSION_APPLICATION_ONLY_RE =
  /\b(walk-?in\s*(&|and)?\s*merit-?based\s+ug\s+admission\s+notice|admission\s+(?:application|registration|form|notification|open)|online\s+(?:application|registration)\s+for\s+admission|information\s+bulletin|apply\s+online\s+for\s+admission|self-?reg(?:istration)?)\b/i;

const DATE_SHEET_SCHEDULE_RE =
  /\b(date\s*sheets?|datesheets?|(?:re[\s-]?)?schedul(?:e|ing)\s+of\s+(?:ugc[\s-]*net|csir[\s-]*net|cuet|jee|neet)(?:\s+[\w-]+){0,4}\s+exam(?:ination)?s?|(?:re[\s-]?schedul(?:ing|ed)|change|revision)\s+(?:of|in)\s+(?:the\s+)?exam(?:ination)?\s+timings?|exam(?:ination)?\s*schedules?|schedule\s+of\s+(?:cbt|written|skill|type|typing|shorthand|physical|practical|computer\s+based|pst|pet|interview|viva[\s-]?voce|recruitment|test|exam(?:ination)?s?)|written\s+(?:test|exam(?:ination)?)\s*(?:schedule|dates?)|skill\s+test\s*(?:schedule|dates?)|typing\s+test\s*(?:schedule|dates?)|(?:pst|pet|physical\s+(?:standard|efficiency)\s+test)\s*(?:schedule|dates?)|interview\s+schedule|viva[\s-]?voce\s+schedule|time\s*tables?|timetables?|exam(?:ination)?\s*calendar|recruitment\s*calendar|tentative\s+(?:exam(?:ination)?\s*)?calendar|cbt\s*schedule|test\s+schedule|exam(?:ination)?\s+dates?|conduct\s+of\s+(?:main\s+|written\s+|cbt\s+|omr\s+|skill\s+|typing\s+|physical\s+|recruitment\s+)?(?:test|exam(?:ination)?))\b/i;

const DV_SCRUTINY_RE =
  /\b(document\s*verification|dv\s*schedule|dv\s*notice|supplementary\s+dv|scrutiny\s+of\s+documents|scrutiny\s*&\s*objection|identity\s+verification|submission\s+of\s+documents|interview\s+notice\s*:)\b/i;

const EXAM_FORM_RE =
  /\b(exam(?:ination)?\s*forms?|submission\s+of\s+(?:online\s+)?exam(?:ination)?\s*forms?|backlog\s*forms?|supplementary\s*(?:exam(?:ination)?\s*)?forms?|r\/r\s*portal|re-?registration|online\s+r\/r\s+portal)\b/i;

const SYLLABUS_RE =
  /\b(syllabus|exam\s*pattern|question\s*paper\s*pattern|scheme\s*of\s*examination|curriculum)\b/i;

const SCHOLARSHIP_RE =
  /\b(scholarships?|fellowships?|stipends?|\bnsp\b|post[\s-]?matric|pre[\s-]?matric|pragati\s*scholarship|saksham\s*scholarship|merit[\s-]?cum[\s-]?means)\b/i;

const ADMISSION_RE =
  /\b(admissions?|entrance\s*tests?|counselling|counseling|seat\s*allotment|pg\s*admission|ug\s*admission|phd\s*admission|b\.?ed\s*admission|information\s*bulletin|registration\s+schedule)\b/i;

const SCHEME_RE = /\b(schemes?|ration\s*card|pension|yojana|cbdc)\b/i;

// Vacancy totals for an existing examination are informational, not a call for applications.
export function isVacancyStatement(title: string): boolean {
  return /\b(?:(?:updated|revised|final|tentative)\s+(?:final\s+)?vacanc(?:y|ies)|vacancy\s+(?:position|statement|breakdown|break[\s-]?up))\b/i.test(title) &&
    !/\b(?:apply|applications?|registration|last\s+date|closing\s+date|deadline|recruitment\s+(?:notice|advertisement)|invites?|invited|corrigendum|extension|admit\s*card|answer\s*key|results?|selection\s+list|merit\s+list|re-?advertisement)\b/i.test(title);
}

const RECRUITMENT_RE =
  /\b(recruitment|vacanc(?:y|ies)|employment\s*notice|post\s+of|walk-?in\s*interview|advt\.?\s*no|advertisement\s+no|hiring|apprentice|cen\s*\d|rally|agniveer)\b/i;

const GENERIC_UNCLEAR_NOTIFICATION_RE =
  /^(?:notification|notice|circular)\s*(?:no\.?|number)?\s*[\d,.\s\/-]+(?:for\s+.*examination.*)?$/i;

// ============================================================================
// PROCUREMENT / TENDER / VENDOR / SOFTWARE LICENCE EXCLUSION DETECTOR
// Permanently excludes tenders, quotations, EOI, RFP, vendor registration,
// software licence renewals (e.g. IBPS Red Hat Enterprise Linux Server Licence
// Renewal), equipment purchases, and administrative procurement notices unless
// clear recruitment or examination terms appear with zero hard vendor-bid signals.
// ============================================================================

const HARD_VENDOR_BID_OR_LICENCE_PATTERNS: Array<{ label: string; re: RegExp }> = [
  { label: 'Red Hat / Linux server licence renewal', re: /\b(red\s*hat\s+enterprise\s+linux|rhel\s+licen[cs]e|red\s*hat\s+licen[cs]e)\b/i },
  { label: 'Software / server licence renewal', re: /\b((?:software|server|it|antivirus|firewall|cloud|ssl|microsoft|oracle|sap|vmware|cisco|endpoint|database|adobe|zoom|saas)\s+licen[cs]e(?:\s+renewal)?|licen[cs]e\s+renewal|renewal\s+of\s+(?:software|server|cloud|it|oracle|microsoft|red\s*hat|antivirus|.*\s+)?licen[cs]e(?:s)?|subscription\s+renewal\s+for\s+(?:software|server|cloud|it|portal))\b/i },
  { label: 'RFP (Request for Proposal)', re: /\b(rfp|request\s+for\s+proposal(?:s)?)\b/i },
  { label: 'RFQ (Request for Quotation)', re: /\b(rfq|request\s+for\s+quotation(?:s)?)\b/i },
  { label: 'EOI (Expression of Interest)', re: /\b(eoi|expression\s+of\s+interest)\b/i },
  { label: 'NIT / NIQ / Tender notice', re: /\b(e-?tenders?|notice\s+inviting\s+(?:e-?)?(?:tender|quotation|bid|proposal)|limited\s+tender|open\s+tender|global\s+tender|single\s+tender|tender\s+(?:notice|document|enquiry|inquiry|invitation|corrigendum|extension|cancellation|for\s+)|e-?nit\b|\bniq\b|sealed\s+(?:bids?|tenders?|quotations?)|e-?procurement|\bgem\s*(?:bid|tender|custom\s+bid)\b|quotations?\s+(?:are\s+)?invited|inviting\s+(?:sealed\s+)?(?:tenders?|quotations?|bids?|proposals?))\b/i },
  { label: 'Vendor registration / empanelment', re: /\b(vendor\s+(?:registration|empanelment|selection|onboarding|enlistment)|empanelment\s+of\s+(?:vendors?|agencies|firms?|suppliers?|printers?|service\s+providers?|contractors?|consultants?|chartered\s+accountants?))\b/i },
  { label: 'Equipment / hardware / IT procurement', re: /\b((?:procurement|purchase|supply(?:\s+and|\s*&)?\s*(?:installation|commissioning|delivery|maintenance)|hiring)\s+of\s+(?:hardware|software|equipment|servers?|computers?|desktops?|laptops?|printers?|scanners?|ups|furniture|stationery|vehicles?|goods|it\s+infrastructure|networking|cctv|air\s+conditioners?|consumables|catering|housekeeping|security\s+services?|manpower\s+agency|security\s+agency))\b/i },
  { label: 'Annual Maintenance Contract / Rate Contract', re: /\b(annual\s+maintenance\s+contract|\bamc\s+(?:for|of)\b|comprehensive\s+maintenance\s+contract|\bcmc\s+(?:for|of)\b|annual\s+rate\s+contract|rate\s+contract\s+(?:for|of))\b/i },
  { label: 'Administrative outsourcing / auction / disposal', re: /\b(outsourcing\s+of\s+(?:housekeeping|security|catering|printing|transport|cleaning|facility\s+management|manpower)|disposal\s+of\s+(?:scrap|unserviceable|obsolete)|e-?auction\s+notice|auction\s+of\s+(?:scrap|vehicles?|condemned))\b/i },
];

const SOFT_PROCUREMENT_RE =
  /\b(tenders?|quotations?|procurement|vendors?|suppliers?|empanelment|bidders?|earnest\s+money\s+deposit|\bemd\b|\bboq\b|bill\s+of\s+quantities|pre[\s-]?bid\s+meeting|technical\s+bid|financial\s+bid|commercial\s+bid|rate\s+contract|work\s+order|bid\s+document|gem\s+portal)\b/i;

const PROCUREMENT_URL_PATH_RE =
  /(?:^|\/)(?:tenders?|e-?tenders?|rfp|rfq|eoi|nit|niq|procurement|quotations?|vendors?|empanelment|bid-?documents?)(?:\/|[-_.]|$)/i;

const CLEAR_RECRUITMENT_OR_EXAM_SIGNAL_RE =
  /\b(recruitment\s+(?:of|for|notification|exam|drive|advertisement|process)|vacanc(?:y|ies)|walk[\s-]?in[\s-]?interview|admit\s*card|hall\s*ticket|call\s*letter|answer\s*key|merit\s*list|selection\s*list|exam(?:ination)?\s+(?:result|schedule|form|date\s*sheet)|date\s*sheet|admission\s+(?:notice|notification|form|counselling)|scholarship|fellowship|apprenticeship|engagement\s+of\s+(?:candidates|apprentices|contractual\s+staff|faculty|lecturers?|assistant\s+professors?)|post(?:s)?\s+of\s+(?:procurement\s+officer|tender\s+assistant|purchase\s+officer|manager|clerk|officer|assistant|engineer|specialist|probationary\s+officer))\b/i;

export function detectProcurementOrVendorNotice(
  input: Pick<
    NoticeClassificationInput,
    'title' | 'shortInfo' | 'summary' | 'sourceExcerpt' | 'officialNotificationUrl' | 'officialLink'
  >
): ProcurementDetectionResult {
  const title = String(input.title || '').trim();
  const body = `${input.shortInfo || ''} ${input.summary || ''} ${input.sourceExcerpt || ''}`.slice(0, 2400);
  const urlStr = String(input.officialNotificationUrl || input.officialLink || '').trim();

  let urlPath = '';
  try {
    if (urlStr) {
      urlPath = new URL(urlStr).pathname.toLowerCase();
    }
  } catch {
    urlPath = urlStr.toLowerCase();
  }

  const titleHasClearRecruitmentOrExam = CLEAR_RECRUITMENT_OR_EXAM_SIGNAL_RE.test(title);
  const matchedTerms: string[] = [];

  for (const p of HARD_VENDOR_BID_OR_LICENCE_PATTERNS) {
    if (p.re.test(title) || p.re.test(urlPath)) {
      matchedTerms.push(p.label);
    }
  }

  // Also inspect body excerpt (e.g., extracted PDF text) when link anchor text is generic or short
  const bodyHardMatches: string[] = [];
  if (body) {
    for (const p of HARD_VENDOR_BID_OR_LICENCE_PATTERNS) {
      if (p.re.test(body)) {
        bodyHardMatches.push(p.label);
      }
    }
  }

  // Hard vendor-bidding / licence-renewal match in title or URL is ALWAYS procurement (even on IBPS/SSC/University portals)
  if (matchedTerms.length > 0) {
    return {
      isProcurement: true,
      reason: `Excluded non-recruitment procurement/vendor notice (${matchedTerms.slice(0, 2).join(', ')})`,
      matchedTerms,
      overriddenByRecruitment: false,
    };
  }

  // Hard vendor-bidding match in extracted PDF/body when title does NOT clearly advertise a recruitment/exam
  if (bodyHardMatches.length > 0 && !titleHasClearRecruitmentOrExam) {
    return {
      isProcurement: true,
      reason: `Excluded administrative procurement/vendor document detected in notice body (${bodyHardMatches.slice(0, 2).join(', ')})`,
      matchedTerms: bodyHardMatches,
      overriddenByRecruitment: false,
    };
  }

  // Procurement URL path (e.g. /tenders/..., /rfp/..., /procurement/...) without clear recruitment/exam title
  if (urlPath && PROCUREMENT_URL_PATH_RE.test(urlPath) && !titleHasClearRecruitmentOrExam) {
    return {
      isProcurement: true,
      reason: 'Excluded procurement/tender URL path without recruitment or examination notice markers',
      matchedTerms: ['Procurement URL path'],
      overriddenByRecruitment: false,
    };
  }

  // Soft procurement keywords in title: exclude UNLESS clear recruitment/exam terms appear
  const softTitleMatch = title.match(SOFT_PROCUREMENT_RE);
  if (softTitleMatch) {
    if (titleHasClearRecruitmentOrExam) {
      return {
        isProcurement: false,
        matchedTerms: [softTitleMatch[0]],
        overriddenByRecruitment: true,
      };
    }
    return {
      isProcurement: true,
      reason: `Excluded administrative procurement/vendor notice ("${softTitleMatch[0]}") without recruitment or examination terms`,
      matchedTerms: [softTitleMatch[0]],
      overriddenByRecruitment: false,
    };
  }

  return {
    isProcurement: false,
    matchedTerms: [],
    overriddenByRecruitment: false,
  };
}

const VALID_CATEGORIES = new Set<SarkariItem['category']>([
  'jkssb',
  'jobs',
  'admit_cards',
  'results',
  'answer_keys',
  'syllabus',
  'admissions',
  'exam_forms',
  'university_notices',
  'academic_calendar',
  'cluster_univ',
  'ignou',
  'nta',
  'ssc_jobs',
  'rrb_jobs',
  'army_jobs',
  'banking_jobs',
  'govt_schemes',
  'scholarships',
]);

/**
 * Resolves the proper authority/portal category for notices that MUST NOT sit in
 * `admit_cards`, `results`, or `answer_keys` (for example: date sheets, exam schedules,
 * exam city slips, examination centre notices, correction windows, DV schedules).
 */
export function resolveAuthorityCategory(
  input: NoticeClassificationInput,
  fallbackEduCategory: 'exam_forms' | 'admissions' | 'nta' = 'exam_forms'
): SarkariItem['category'] {
  const candidateCat = (input.defaultCategory || input.category || '') as SarkariItem['category'];
  const crossCutting = new Set(['admit_cards', 'results', 'answer_keys', 'syllabus']);
  if (candidateCat && VALID_CATEGORIES.has(candidateCat) && !crossCutting.has(candidateCat)) {
    return candidateCat;
  }

  const hay = `${input.org || ''} ${input.institution || ''} ${input.department || ''} ${input.title || ''} ${input.officialNotificationUrl || ''} ${input.officialLink || ''}`.toLowerCase();
  if (/cluster\s*univ|cusrinagar|\bcus\b/.test(hay)) return 'cluster_univ';
  if (/ignou/.test(hay)) return 'ignou';
  if (/\bjkssb\b/.test(hay)) return 'jkssb';
  if (/\bssc\b|staff\s+selection\s+commission/.test(hay)) return 'ssc_jobs';
  if (/\brrb\b|railway|rpf/.test(hay)) return 'rrb_jobs';
  if (/indian\s+army|agniveer|joinindianarmy/.test(hay)) return 'army_jobs';
  if (/\bibps\b|\bsbi\b|\brbi\b|j&k\s*bank|banking/.test(hay)) return 'banking_jobs';
  if (/\bnta\b|csir|ugc\s*net|neet|jee\s*main|cuet|ctet|cbse/.test(hay)) return 'nta';
  if (/kashmir\s*univ|jammu\s*univ|coeju|kashmiruniversity/.test(hay)) return fallbackEduCategory;
  if (/upsc|jkpsc|police|constable|psc/.test(hay)) return 'jobs';

  return fallbackEduCategory;
}

function hasCleanSelectionListTitle(titleLower: string): boolean {
  if (SELECTION_POST_EXAM_NAME_RE.test(titleLower)) {
    // Strip "selection post(s)" before checking whether the notice is actually a selection list
    const stripped = titleLower.replace(SELECTION_POST_EXAM_NAME_RE, '');
    return /\b(selection\s*lists?|select\s*lists?|provisional\s*selection|final\s*selection|selection\s*notification)\b/i.test(
      stripped
    );
  }
  return /\b(selection\s*lists?|select\s*lists?|provisional\s*selection|final\s*selection|selection\s*notification)\b/i.test(
    titleLower
  );
}

/**
 * Single authoritative classification function for every static post, dynamic post,
 * saved draft, and freshly discovered portal notice on CSCDost.com.
 */
export function classifySarkariNotice(input: NoticeClassificationInput): NoticeClassificationResult {
  const title = String(input.title || '').trim();
  const titleLower = title.toLowerCase().replace(/\bshorlisted candidates\b/g, 'shortlisted candidates');
  const bodySnippet = `${input.shortInfo || ''} ${input.summary || ''} ${input.sourceExcerpt || ''}`
    .slice(0, 900)
    .toLowerCase();
  const combined = `${titleLower} ${bodySnippet}`;

  const rawStage = String(input.stage || '').trim().toLowerCase();
  const rawNoticeType = String(input.noticeType || '').trim().toLowerCase();
  const rawCat = String(input.category || input.defaultCategory || '').trim().toLowerCase();

  const isExplicitCorrigendumTitle = EXPLICIT_CORRIGENDUM_RE.test(titleLower);
  const isDateExtensionTitle = DATE_EXTENSION_RE.test(titleLower);
  const isAmendmentOrExtension =
    isExplicitCorrigendumTitle ||
    isDateExtensionTitle ||
    /\b(postponed|rescheduled|re-scheduled)\b/i.test(titleLower) ||
    /\b(corrigendum|addendum|last\s+date\s+(?:is\s+)?(?:hereby\s+)?extended)\b/i.test(combined);

  // -------------------------------------------------------------------------
  // 0. PROCUREMENT / TENDERS / QUOTATIONS / EOI / RFP / VENDOR / LICENCE RENEWAL
  //    Permanently excluded from recruitment, banking jobs, Admit Cards & Results!
  // -------------------------------------------------------------------------
  const procurementCheck = detectProcurementOrVendorNotice(input);
  if (procurementCheck.isProcurement) {
    return {
      canonicalType: 'general_notice',
      stage: 'examination',
      noticeType: 'date_sheet',
      structuredType: 'exam',
      recommendedCategory: 'exam_forms',
      noticeCategoryLabel: 'Important Notice',
      postType: 'Notice',
      isGenuineAdmitCard: false,
      isGenuineResult: false,
      isGenuineAnswerKey: false,
      isAmbiguous: true,
      ambiguityReason: procurementCheck.reason,
      isProcurementOrVendor: true,
      procurementReason: procurementCheck.reason,
      classificationReason:
        procurementCheck.reason || 'Excluded procurement / tender / vendor administrative notice.',
      isAmendmentOrExtension: false,
    };
  }

  // Explicit title evidence overrides stale feed categories. Never promote a selection list to a job.
  const university = /\b(university|universities|college|campus|univ)\b|kashmiruniversity\.net/i.test(
    [title,input.org,input.institution,input.officialNotificationUrl].join(' ')) ||
    ['cluster_univ','ignou','academic_calendar','university_notices'].includes(rawCat);
  const housing = /\bhostel\b/i.test(title) && /\b(accommodation|policy|allotment|allocation)\b/i.test(title);
  const calendar = university && /\b(?:winter|summer|autumn|spring|semester)\s+(?:breaks?|vacations?|holidays?)\b|\bacademic\s+calendar\b|\b(?:list of holidays|holiday notification|declaration of holiday)\b/i.test(title);
  const specificStage = /\b(?:selection|merit|shortlist(?:ed)?|results?|admit\s+cards?|hall\s+tickets?|answer\s+keys?|interviews?|document verification|date\s*sheet|exam(?:ination)?\s+(?:form|schedule|timetable)|objection|correction window|corrigendum|extension|cancell?ed|cancellation|postponed|eligible candidates)\b/i.test(title);
  if ((housing || calendar) && !specificStage) {
    const reason = housing ? 'Hostel policy requires student welfare review.' : 'Confirm campus scope and calendar dates manually.';
    return {
      canonicalType:'general_notice', stage:'rc_update', noticeType:'rc_update', structuredType:'upcoming',
      recommendedCategory: housing ? 'university_notices' : 'academic_calendar',
      noticeCategoryLabel:'Important Notice', postType:'Notice', isGenuineAdmitCard:false, isGenuineResult:false,
      isGenuineAnswerKey:false, isAmbiguous:true, ambiguityReason:reason, classificationReason:reason,
      isAmendmentOrExtension:false,
    };
  }
  if (/\bapprentices?(?:hips?)?\b/i.test(title) && /\b(?:engagement|recruitment|advertisement|applications? invited|apply online|vacancies)\b/i.test(title) && !specificStage) {
    return {
      canonicalType:'recruitment', stage:'recruitment', noticeType:'recruitment', structuredType:'application',
      recommendedCategory: /^(?:banking_jobs|rrb_jobs|army_jobs|ssc_jobs|jkssb)$/.test(rawCat) ? rawCat as SarkariItem['category'] : 'jobs',
      noticeCategoryLabel:'Jobs', postType:'Job', isGenuineAdmitCard:false, isGenuineResult:false,
      isGenuineAnswerKey:false, isAmbiguous:false, classificationReason:'Explicit apprenticeship recruitment title.',
      isAmendmentOrExtension:false,
    };
  }

  // An explicit extension for advertised posts takes precedence over stale correction tags.
  if (/\bextension\b/i.test(title) && /\badvertisement\b/i.test(title) &&
      !/\b(?:edit|correction)\s+window\b/i.test(title)) {
    return {
      canonicalType: 'correction',
      stage: 'correction',
      noticeType: 'correction',
      structuredType: 'application',
      recommendedCategory: resolveAuthorityCategory(input, 'exam_forms'),
      noticeCategoryLabel: 'Existing Article Update',
      postType: 'Notice',
      isGenuineAdmitCard: false,
      isGenuineResult: false,
      isGenuineAnswerKey: false,
      isAmbiguous: false,
      classificationReason: 'Corrigendum or deadline extension notice.',
      isAmendmentOrExtension: true,
    };
  }
  // Known static legacy ID overrides (zero URL changes)
  if (input.id === 'cus-ug-reevaluation-form-2026') {
    return {
      canonicalType: 'correction',
      stage: 'correction',
      noticeType: 'correction',
      structuredType: 'application',
      recommendedCategory: 'cluster_univ',
      noticeCategoryLabel: 'Correction Window',
      postType: 'Notice',
      isGenuineAdmitCard: false,
      isGenuineResult: false,
      isGenuineAnswerKey: false,
      isAmbiguous: false,
      classificationReason: 'Verified online re-evaluation application form (not a result release).',
      isAmendmentOrExtension: false,
    };
  }
  if (input.id === 'cus-ug-1st-sem-self-reg-2026') {
    return {
      canonicalType: 'admission',
      stage: 'admission',
      noticeType: 'admission',
      structuredType: 'admission',
      recommendedCategory: 'cluster_univ',
      noticeCategoryLabel: 'Admissions',
      postType: 'Admission',
      isGenuineAdmitCard: false,
      isGenuineResult: false,
      isGenuineAnswerKey: false,
      isAmbiguous: false,
      classificationReason: 'Verified UG 1st Semester self-registration admission notice.',
      isAmendmentOrExtension: false,
    };
  }

  // -------------------------------------------------------------------------
  // 1. CORRECTION / EDIT / RE-EVALUATION FORM WINDOWS
  //    (Must run BEFORE Results & Admit Cards so "Re-evaluation Form for Results"
  //     or "Correction Window for CSIR-NET" never leaks into Results/Admit Cards)
  // -------------------------------------------------------------------------
  const isReevalResult = /\bre-?evaluation\s+results?\b|\breevaluation\s+results?\b/i.test(titleLower);
  if (
    !isReevalResult &&
    (rawStage === 'correction' ||
      rawNoticeType === 'correction' ||
      CORRECTION_WINDOW_RE.test(titleLower))
  ) {
    return {
      canonicalType: 'correction',
      stage: 'correction',
      noticeType: 'correction',
      structuredType: 'application',
      recommendedCategory: resolveAuthorityCategory(input, 'exam_forms'),
      noticeCategoryLabel: 'Correction Window',
      postType: 'Notice',
      isGenuineAdmitCard: false,
      isGenuineResult: false,
      isGenuineAnswerKey: false,
      isAmbiguous: false,
      classificationReason: 'Application correction, edit, or re-evaluation form window.',
      isAmendmentOrExtension: true,
    };
  }

  // -------------------------------------------------------------------------
  // 2. EXAMINATION CENTRE / CENTRE SHIFT NOTICES (NEVER Admit Cards!)
  // -------------------------------------------------------------------------
  const titleHasAdmitCard = ADMIT_CARD_RELEASE_RE.test(titleLower);
  const applicationAction = /\b(?:apply\s+online|application\s+forms?|applications?\s+(?:are\s+)?invited|registration\s+(?:open|for)|last\s+date\s+to\s+apply|recruitment\s+(?:notification|advertisement))\b/i.test(titleLower);
  const assessment = /\b(?:answer\s*keys?|results?|selection\s+list|response\s+sheets?|shortlisted)\b/i.test(titleLower);
  const typing = /\b(?:typing|stenograph(?:er|y)|skill\s+test)\b/i.test(titleLower) &&
    /\b(?:held|conducted|scheduled|schedule|time\s*table|test\s+date|stenographer\s+(?:skill\s+test\s+)?examination|typing\s+(?:and|&)\s+stenographer|date\s+of\s+skill|reschedul\w+)\b/i.test(titleLower);
  const instructions = /\b(?:instructions?|guidelines?)\b/i.test(titleLower) &&
    /\b(?:appearing|omr|examination hall|exam day|reporting time)\b/i.test(titleLower);
  const centre = /\b(?:exam(?:ination)?|test)\s+(?:centre|center|venue)\b/i.test(titleLower);
  if (!titleHasAdmitCard && !assessment && !applicationAction && (typing || instructions || centre)) {
    return {
      canonicalType:centre?'exam_centre':typing?'typing_skill_test':'exam_instructions',
      stage:typing && !centre?'date_sheet':'examination', noticeType:'date_sheet', structuredType:'exam',
      recommendedCategory:resolveAuthorityCategory(input),
      noticeCategoryLabel:centre?'Examination Centre Notice':typing?'Examination Schedule':'Important Notice',
      postType:typing && !centre?'Exam Schedule':'Exam Notice',
      isGenuineAdmitCard:false,isGenuineResult:false,isGenuineAnswerKey:false,isAmbiguous:false,
      classificationReason:centre?'Examination venue notice':typing?'Typing or skill test schedule':'Exam-day instructions',
      isAmendmentOrExtension,
    };
  }
  if (EXAM_CENTRE_NOTICE_RE.test(titleLower) && !titleHasAdmitCard) {
    return {
      canonicalType: 'exam_centre',
      stage: 'examination',
      noticeType: 'date_sheet',
      structuredType: 'exam',
      recommendedCategory: resolveAuthorityCategory(input, 'exam_forms'),
      noticeCategoryLabel: 'Examination Centre Notice',
      postType: 'Exam Notice',
      isGenuineAdmitCard: false,
      isGenuineResult: false,
      isGenuineAnswerKey: false,
      isAmbiguous: false,
      classificationReason: 'Examination centre or centre shift notice (strictly excluded from Admit Cards).',
      isAmendmentOrExtension,
    };
  }

  // -------------------------------------------------------------------------
  // 3. EXAM CITY INTIMATION SLIPS (NEVER Admit Cards unless genuine admit card download is live!)
  // -------------------------------------------------------------------------
  const titleHasExamCity = EXAM_CITY_TITLE_RE.test(titleLower);
  const bodySaysCityOnlyOrPreAdmit = EXAM_CITY_ONLY_BODY_RE.test(bodySnippet);
  const bodyConfirmsAdmitDownload = ADMIT_CARD_LIVE_DOWNLOAD_RE.test(bodySnippet);

  if (
    (titleHasExamCity && !titleHasAdmitCard) ||
    (titleHasAdmitCard && bodySaysCityOnlyOrPreAdmit && !bodyConfirmsAdmitDownload)
  ) {
    const isMixedCityAndAdmitTitle = titleHasAdmitCard && (titleHasExamCity || /\bcity\b/i.test(titleLower));
    return {
      canonicalType: 'exam_city',
      stage: 'examination',
      noticeType: 'date_sheet',
      structuredType: 'exam',
      recommendedCategory: resolveAuthorityCategory(input, 'exam_forms'),
      noticeCategoryLabel: 'Exam City Information',
      postType: 'Exam Notice',
      isGenuineAdmitCard: false,
      isGenuineResult: false,
      isGenuineAnswerKey: false,
      isAmbiguous: isMixedCityAndAdmitTitle,
      ambiguityReason: isMixedCityAndAdmitTitle
        ? 'Title mentions Admit Card alongside City Intimation, but notice summary only confirms pre-admit city status.'
        : undefined,
      classificationReason: 'Exam City Intimation / pre-admit city slip (strictly excluded from Admit Cards).',
      isAmendmentOrExtension,
    };
  }

  // -------------------------------------------------------------------------
  // 4. ANSWER KEYS & OBJECTION WINDOWS (NEVER Results unless primary Result/Scorecard is declared!)
  // -------------------------------------------------------------------------
  const titleHasAnswerKey = ANSWER_KEY_RE.test(titleLower);
  const titleStrippedSelectionPost = titleLower.replace(SELECTION_POST_EXAM_NAME_RE, '');
  const titleHasExplicitResult =
    !ADMISSION_APPLICATION_ONLY_RE.test(titleLower) &&
    (EXPLICIT_RESULT_PRIMARY_RE.test(titleStrippedSelectionPost) ||
      hasCleanSelectionListTitle(titleLower));

  // Distinguish "Result & Final Answer Key Published" (genuine Result) vs
  // "Provisional/Final Answer Key & Marks/Question Papers" (Answer Key)
  const isResultWithFinalKey =
    titleHasAnswerKey &&
    /\b(result|score\s*sheet|score\s*card|scorecard|merit\s*list|selection\s*list)\b/i.test(
      titleStrippedSelectionPost
    ) &&
    (rawStage === 'result' || !/^(?:.*?\b(?:provisional|tentative|final)\s+answer\s*key)/i.test(titleLower));

  if (
    !isResultWithFinalKey &&
    (rawStage === 'answer_key' ||
      rawStage === 'objection_window' ||
      rawNoticeType === 'answer_key' ||
      rawNoticeType === 'objection_window' ||
      titleHasAnswerKey)
  ) {
    const isObjectionOnly =
      rawStage === 'objection_window' ||
      rawNoticeType === 'objection_window' ||
      (/\bobjection|deficiency\b/i.test(titleLower) && !/\banswer\s*key\b/i.test(titleLower));
    return {
      canonicalType: 'answer_key',
      stage: isObjectionOnly ? 'objection_window' : 'answer_key',
      noticeType: isObjectionOnly ? 'objection_window' : 'answer_key',
      structuredType: 'answer_key',
      recommendedCategory:
        rawCat && VALID_CATEGORIES.has(rawCat as any) && rawCat !== 'results' && rawCat !== 'admit_cards' && rawCat !== 'exam_forms'
          ? (rawCat as SarkariItem['category'])
          : 'answer_keys',
      noticeCategoryLabel: isDateExtensionTitle ? 'Existing Article Update' : 'Answer Keys',
      postType: 'Answer Key',
      isGenuineAdmitCard: false,
      isGenuineResult: false,
      isGenuineAnswerKey: true,
      isAmbiguous: false,
      classificationReason: 'Verified Answer Key / Response Sheet / Objection notice (strictly excluded from Results).',
      isAmendmentOrExtension,
    };
  }

  // -------------------------------------------------------------------------
  // 5. GENUINE ADMIT CARDS / HALL TICKETS / CALL LETTERS
  //    Strictly requires explicit admit card / hall ticket / call letter release
  //    AND must NOT be a DV schedule, Date Sheet, Exam City slip, or Recruitment ad.
  // -------------------------------------------------------------------------
  const isPureDvOrIdentityVerification =
    (rawStage === 'document_verification' ||
      rawNoticeType === 'document_verification' ||
      DV_SCRUTINY_RE.test(titleLower)) &&
    !ADMIT_CARD_RELEASE_RE.test(titleLower);

  const isGenericUnclearExamCircular =
    !DATE_SHEET_SCHEDULE_RE.test(titleLower) &&
    !EXAM_FORM_RE.test(titleLower) &&
    (GENERIC_UNCLEAR_NOTIFICATION_RE.test(titleLower) ||
      (!/\b(form|fee|portal|backlog|supplementary|regular\s+exam\s+form|apply)\b/i.test(titleLower) &&
        /\bnotification\s+no\.?\b/i.test(titleLower)));

  const isDateSheetWithoutAdmitCard =
    (rawStage === 'date_sheet' ||
      (rawNoticeType === 'date_sheet' && rawStage !== 'examination') ||
      DATE_SHEET_SCHEDULE_RE.test(titleLower)) &&
    !titleHasAdmitCard &&
    !isGenericUnclearExamCircular;

  if (
    titleHasAdmitCard &&
    !isPureDvOrIdentityVerification &&
    !isDateSheetWithoutAdmitCard &&
    !titleHasExplicitResult
  ) {
    const preservedOrgCat =
      rawCat &&
      VALID_CATEGORIES.has(rawCat as any) &&
      !['results', 'answer_keys', 'syllabus'].includes(rawCat)
        ? (rawCat as SarkariItem['category'])
        : 'admit_cards';
    const isPortalAdmitCat = !input.category && !input.stage ? 'admit_cards' : preservedOrgCat;

    return {
      canonicalType: 'admit_card',
      stage: 'admit_card',
      noticeType: 'admit_card',
      structuredType: 'admit_card',
      recommendedCategory: input.defaultCategory && !input.category ? 'admit_cards' : isPortalAdmitCat,
      noticeCategoryLabel: isDateExtensionTitle ? 'Existing Article Update' : 'Admit Cards',
      postType: 'Admit Card',
      isGenuineAdmitCard: true,
      isGenuineResult: false,
      isGenuineAnswerKey: false,
      isAmbiguous: false,
      classificationReason: 'Verified Admit Card / Hall Ticket / Call Letter release.',
      isAmendmentOrExtension,
    };
  }

  // -------------------------------------------------------------------------
  // 6. GENUINE RESULTS / MERIT LISTS / SELECTION LISTS / WAITING LISTS / SCORECARDS
  // -------------------------------------------------------------------------
  const isGradeCard =
    rawStage === 'grade_card' ||
    rawNoticeType === 'grade_card' ||
    /\bgrade\s*cards?\b/i.test(titleLower);

  const isVerifiedResultStage =
    (rawStage === 'result' || rawStage === 'grade_card' || rawNoticeType === 'result' || rawNoticeType === 'grade_card') &&
    !ADMISSION_APPLICATION_ONLY_RE.test(titleLower) &&
    !DATE_SHEET_SCHEDULE_RE.test(titleLower) &&
    !titleHasAdmitCard;

  if (titleHasExplicitResult || isGradeCard || isVerifiedResultStage) {
    // Check if this is a hybrid notice mixing Result + Exam Date or DV + Draft Merit List
    const alsoMentionsExamDate = DATE_SHEET_SCHEDULE_RE.test(titleLower);
    const alsoMentionsDv = DV_SCRUTINY_RE.test(titleLower);
    const isHybridResult =
      (alsoMentionsExamDate && !/\bresult\b/i.test(rawStage)) ||
      (alsoMentionsDv && /\bdraft\s+merit\s+list\b/i.test(titleLower));

    const preservedResultCat =
      rawCat &&
      VALID_CATEGORIES.has(rawCat as any) &&
      !['admit_cards', 'answer_keys', 'syllabus'].includes(rawCat)
        ? (rawCat as SarkariItem['category'])
        : 'results';

    return {
      canonicalType: 'result',
      stage: isGradeCard ? 'grade_card' : 'result',
      noticeType: isGradeCard ? 'grade_card' : 'result',
      structuredType: 'result',
      recommendedCategory: (input.defaultCategory && !input.category) || /\bshortlisted candidates\b/i.test(titleLower)
        ? 'results' : preservedResultCat,
      noticeCategoryLabel: isDateExtensionTitle ? 'Existing Article Update' : 'Results',
      postType: 'Result',
      isGenuineAdmitCard: false,
      isGenuineResult: true,
      isGenuineAnswerKey: false,
      isAmbiguous: isHybridResult && Boolean(input.defaultCategory && !input.category),
      ambiguityReason:
        isHybridResult && Boolean(input.defaultCategory && !input.category)
          ? 'Notice combines Result/Merit List with Exam Date or Document Verification schedule; confirm primary stage.'
          : undefined,
      classificationReason: isGradeCard
        ? 'Verified Grade Card / Marks release.'
        : 'Verified Examination/Recruitment Result, Merit List, Selection List, Waiting List, or Scorecard.',
      isAmendmentOrExtension,
    };
  }

  // -------------------------------------------------------------------------
  // 7. DOCUMENT VERIFICATION / SCRUTINY / IDENTITY VERIFICATION (NEVER Admit Cards or Results!)
  // -------------------------------------------------------------------------
  if (isPureDvOrIdentityVerification) {
    return {
      canonicalType: 'document_verification',
      stage: 'document_verification',
      noticeType: 'document_verification',
      structuredType: 'dv',
      recommendedCategory: resolveAuthorityCategory(input, 'exam_forms'),
      noticeCategoryLabel: isExplicitCorrigendumTitle ? 'Existing Article Update' : 'Document Verification',
      postType: 'DV Schedule',
      isGenuineAdmitCard: false,
      isGenuineResult: false,
      isGenuineAnswerKey: false,
      isAmbiguous: false,
      classificationReason: 'Document Verification / Scrutiny / Identity Verification schedule.',
      isAmendmentOrExtension,
    };
  }

  // -------------------------------------------------------------------------
  // 8. DATE SHEETS / EXAMINATION SCHEDULES / TIMETABLES / CALENDARS
  //    CRITICAL FIX: NEVER assign `category: 'admit_cards'` or `postType: 'Admit Card'`!
  // -------------------------------------------------------------------------
  const isExamFormTitle = EXAM_FORM_RE.test(titleLower);
  if (isDateSheetWithoutAdmitCard && !isExamFormTitle) {
    return {
      canonicalType: 'exam_schedule',
      stage: 'date_sheet',
      noticeType: 'date_sheet',
      structuredType: 'exam',
      recommendedCategory: resolveAuthorityCategory(input, 'exam_forms'),
      noticeCategoryLabel: isDateExtensionTitle ? 'Existing Article Update' : 'Examination Schedule',
      postType: 'Exam Schedule',
      isGenuineAdmitCard: false,
      isGenuineResult: false,
      isGenuineAnswerKey: false,
      isAmbiguous: false,
      classificationReason: 'Date Sheet / Examination Schedule / Timetable (strictly excluded from Admit Cards).',
      isAmendmentOrExtension,
    };
  }

  // -------------------------------------------------------------------------
  // 9. SYLLABUS / EXAM PATTERN / QUESTION PAPER PATTERN
  // -------------------------------------------------------------------------
  if (rawCat === 'syllabus' || SYLLABUS_RE.test(titleLower)) {
    return {
      canonicalType: 'syllabus',
      stage: 'examination',
      noticeType: 'date_sheet',
      structuredType: 'exam',
      recommendedCategory: rawCat === 'cluster_univ' ? 'cluster_univ' : 'syllabus',
      noticeCategoryLabel: isExplicitCorrigendumTitle ? 'Existing Article Update' : 'Syllabus',
      postType: 'Syllabus',
      isGenuineAdmitCard: false,
      isGenuineResult: false,
      isGenuineAnswerKey: false,
      isAmbiguous: false,
      classificationReason: 'Syllabus / Examination Pattern notice.',
      isAmendmentOrExtension,
    };
  }

  // -------------------------------------------------------------------------
  // 10. REGIONAL CENTRE UPDATE / ASSIGNMENT / RE-REGISTRATION / EXAM FORMS
  // -------------------------------------------------------------------------
  if (isVacancyStatement(titleLower) && resolveAuthorityCategory(input) === 'ssc_jobs') {
    return {
      canonicalType:'general_notice', stage:'rc_update', noticeType:'rc_update', structuredType:'exam',
      recommendedCategory:'ssc_jobs', noticeCategoryLabel:'Important Notice', postType:'Notice',
      isGenuineAdmitCard:false, isGenuineResult:false, isGenuineAnswerKey:false,
      isAmbiguous:true, ambiguityReason:'Verify the vacancy totals and the issue date against the official SSC document.',
      classificationReason:'SSC vacancy statement for an existing exam. No application deadline inferred.',
      isAmendmentOrExtension:false,
    };
  }
  if (rawStage === 'rc_update' || rawNoticeType === 'rc_update') {
    return {
      canonicalType: 'general_notice',
      stage: 'rc_update',
      noticeType: 'rc_update',
      structuredType: 'exam',
      recommendedCategory: resolveAuthorityCategory(input, 'exam_forms'),
      noticeCategoryLabel: 'Important Notice',
      postType: 'Notice',
      isGenuineAdmitCard: false,
      isGenuineResult: false,
      isGenuineAnswerKey: false,
      isAmbiguous: false,
      classificationReason: 'Regional Centre update notice.',
      isAmendmentOrExtension,
    };
  }

  if (
    rawStage === 're_registration' ||
    rawNoticeType === 're_registration' ||
    /\bre-?registration\b/i.test(titleLower)
  ) {
    return {
      canonicalType: 'exam_form',
      stage: 're_registration',
      noticeType: 're_registration',
      structuredType: 'admission',
      recommendedCategory: resolveAuthorityCategory(input, 'exam_forms'),
      noticeCategoryLabel: 'Examination Forms',
      postType: 'Admission',
      isGenuineAdmitCard: false,
      isGenuineResult: false,
      isGenuineAnswerKey: false,
      isAmbiguous: false,
      classificationReason: 'Re-registration / semester registration notice.',
      isAmendmentOrExtension,
    };
  }

  if (rawStage === 'assignment' || rawNoticeType === 'assignment' || /\bassignment\b/i.test(titleLower)) {
    return {
      canonicalType: 'exam_form',
      stage: 'assignment',
      noticeType: 'assignment',
      structuredType: 'application',
      recommendedCategory: resolveAuthorityCategory(input, 'exam_forms'),
      noticeCategoryLabel: 'Examination Forms',
      postType: 'Admission',
      isGenuineAdmitCard: false,
      isGenuineResult: false,
      isGenuineAnswerKey: false,
      isAmbiguous: false,
      classificationReason: 'Assignment submission notice.',
      isAmendmentOrExtension,
    };
  }

  if (
    isExamFormTitle ||
    rawStage === 'exam_form' ||
    rawNoticeType === 'exam_form' ||
    (rawStage === 'examination' && isGenericUnclearExamCircular)
  ) {
    // Check if an auto-synced generic "Notification No. 80, 230... for UG 6th Semester Examination..."
    // has no clear form/date-sheet/result action -> flag as ambiguous general notice!
    if (isGenericUnclearExamCircular) {
      return {
        canonicalType: 'general_notice',
        stage: 'examination',
        noticeType: 'date_sheet',
        structuredType: 'exam',
        recommendedCategory: resolveAuthorityCategory(input, 'exam_forms'),
        noticeCategoryLabel: 'Important Notice',
        postType: 'Exam Notice',
        isGenuineAdmitCard: false,
        isGenuineResult: false,
        isGenuineAnswerKey: false,
        isAmbiguous: true,
        ambiguityReason:
          'Generic examination notification number without explicit Admit Card, Result, Date Sheet, or Exam Form stage — requires manual editorial review.',
        classificationReason: 'Ambiguous generic examination circular routed to manual review.',
        isAmendmentOrExtension,
      };
    }

    return {
      canonicalType: 'exam_form',
      stage: 'exam_form',
      noticeType: 'exam_form',
      structuredType: 'application',
      recommendedCategory: resolveAuthorityCategory(input, 'exam_forms'),
      noticeCategoryLabel: isExplicitCorrigendumTitle ? 'Existing Article Update' : 'Examination Forms',
      postType: 'Exam Form',
      isGenuineAdmitCard: false,
      isGenuineResult: false,
      isGenuineAnswerKey: false,
      isAmbiguous: false,
      classificationReason: 'Examination form / portal registration notice.',
      isAmendmentOrExtension,
    };
  }

  // -------------------------------------------------------------------------
  // 11. SCHOLARSHIPS
  // -------------------------------------------------------------------------
  if (rawCat === 'scholarships' || SCHOLARSHIP_RE.test(titleLower)) {
    return {
      canonicalType: 'admission',
      stage: 'admission',
      noticeType: 'admission',
      structuredType: 'admission',
      recommendedCategory: 'scholarships',
      noticeCategoryLabel: isDateExtensionTitle ? 'Existing Article Update' : 'Scholarships',
      postType: 'Scholarship',
      isGenuineAdmitCard: false,
      isGenuineResult: false,
      isGenuineAnswerKey: false,
      isAmbiguous: false,
      classificationReason: 'Scholarship / Fellowship notice.',
      isAmendmentOrExtension,
    };
  }

  // -------------------------------------------------------------------------
  // 12. GOVERNMENT SCHEMES
  // -------------------------------------------------------------------------
  if (
    rawCat === 'govt_schemes' ||
    rawStage === 'scheme' ||
    rawNoticeType === 'scheme' ||
    SCHEME_RE.test(titleLower)
  ) {
    return {
      canonicalType: 'scheme',
      stage: 'scheme',
      noticeType: 'scheme',
      structuredType: 'application',
      recommendedCategory: 'govt_schemes',
      noticeCategoryLabel: isExplicitCorrigendumTitle ? 'Existing Article Update' : 'Government Scheme',
      postType: 'Scheme',
      isGenuineAdmitCard: false,
      isGenuineResult: false,
      isGenuineAnswerKey: false,
      isAmbiguous: false,
      classificationReason: 'Government citizen scheme notice.',
      isAmendmentOrExtension,
    };
  }

  // -------------------------------------------------------------------------
  // 13. DATE EXTENSIONS / CORRIGENDA (only when standalone, never overriding
  //     primary Recruitment or Admission notices that mention "(Extended till ...)")
  // -------------------------------------------------------------------------
  const hasPrimaryRecruitmentSignal =
    rawStage === 'recruitment' ||
    rawNoticeType === 'recruitment' ||
    RECRUITMENT_RE.test(titleLower);
  const hasPrimaryAdmissionSignal =
    rawStage === 'admission' ||
    rawNoticeType === 'admission' ||
    ADMISSION_RE.test(titleLower);

  if (
    (isDateExtensionTitle || isExplicitCorrigendumTitle) &&
    !hasPrimaryRecruitmentSignal &&
    !hasPrimaryAdmissionSignal
  ) {
    return {
      canonicalType: 'correction',
      stage: 'correction',
      noticeType: 'correction',
      structuredType: 'application',
      recommendedCategory: resolveAuthorityCategory(input, 'exam_forms'),
      noticeCategoryLabel: 'Existing Article Update',
      postType: 'Notice',
      isGenuineAdmitCard: false,
      isGenuineResult: false,
      isGenuineAnswerKey: false,
      isAmbiguous: false,
      classificationReason: 'Corrigendum or deadline extension notice.',
      isAmendmentOrExtension: true,
    };
  }

  // -------------------------------------------------------------------------
  // 14. ADMISSIONS (Application / Counseling Registration / Entrance Bulletin)
  // -------------------------------------------------------------------------
  if (
    ADMISSION_APPLICATION_ONLY_RE.test(titleLower) ||
    ADMISSION_RE.test(titleLower) ||
    rawStage === 'admission' ||
    rawNoticeType === 'admission'
  ) {
    return {
      canonicalType: 'admission',
      stage: 'admission',
      noticeType: 'admission',
      structuredType: 'admission',
      recommendedCategory: resolveAuthorityCategory(input, 'admissions'),
      noticeCategoryLabel: 'Admissions',
      postType: 'Admission',
      isGenuineAdmitCard: false,
      isGenuineResult: false,
      isGenuineAnswerKey: false,
      isAmbiguous: false,
      classificationReason: 'Admission application / counseling / entrance registration notice.',
      isAmendmentOrExtension,
    };
  }

  // -------------------------------------------------------------------------
  // 15. RECRUITMENT NOTIFICATIONS / JOB ADVERTISEMENTS
  // -------------------------------------------------------------------------
  if (
    RECRUITMENT_RE.test(titleLower) ||
    rawStage === 'recruitment' ||
    rawNoticeType === 'recruitment' ||
    ['jkssb', 'jobs', 'ssc_jobs', 'rrb_jobs', 'army_jobs', 'banking_jobs'].includes(rawCat)
  ) {
    return {
      canonicalType: 'recruitment',
      stage: 'recruitment',
      noticeType: 'recruitment',
      structuredType: 'application',
      recommendedCategory: resolveAuthorityCategory(input, 'exam_forms') === 'exam_forms'
        ? 'jobs'
        : resolveAuthorityCategory(input, 'exam_forms'),
      noticeCategoryLabel: 'Jobs',
      postType: 'Job',
      isGenuineAdmitCard: false,
      isGenuineResult: false,
      isGenuineAnswerKey: false,
      isAmbiguous: false,
      classificationReason: 'Recruitment / job advertisement notice.',
      isAmendmentOrExtension,
    };
  }

  // -------------------------------------------------------------------------
  // 16. FALLBACK — AMBIGUOUS / GENERAL NOTIFICATION (Routed to Manual Review!)
  // -------------------------------------------------------------------------
  const eduFallbackCats = new Set(['admissions', 'exam_forms', 'cluster_univ', 'ignou', 'nta']);
  if (university && ['exam_forms','academic_calendar','university_notices'].includes(rawCat) &&
      !/\b(?:exam(?:ination)?|registration|re-evaluation|assessment)\s+forms?\b/i.test(title)) {
    return {canonicalType:'general_notice',stage:'rc_update',noticeType:'rc_update',structuredType:'upcoming',
      recommendedCategory:'university_notices',noticeCategoryLabel:'Important Notice',postType:'Notice',
      isGenuineAdmitCard:false,isGenuineResult:false,isGenuineAnswerKey:false,isAmbiguous:true,
      ambiguityReason:'Unclassified university circular requires manual review.',
      classificationReason:'No explicit application or examination form evidence.',isAmendmentOrExtension};
  }
  if (eduFallbackCats.has(rawCat)) {
    const isUnclear =
      GENERIC_UNCLEAR_NOTIFICATION_RE.test(titleLower) ||
      isGenericUnclearExamCircular ||
      title.length < 18;
    return {
      canonicalType: isUnclear ? 'general_notice' : 'exam_form',
      stage: rawCat === 'exam_forms' ? 'exam_form' : 'admission',
      noticeType: rawCat === 'exam_forms' ? 'exam_form' : 'admission',
      structuredType: rawCat === 'exam_forms' ? 'application' : 'admission',
      recommendedCategory: rawCat as SarkariItem['category'],
      noticeCategoryLabel: isUnclear ? 'Important Notice' : rawCat === 'exam_forms' ? 'Examination Forms' : 'Admissions',
      postType: isUnclear ? 'Notice' : rawCat === 'exam_forms' ? 'Exam Form' : 'Admission',
      isGenuineAdmitCard: false,
      isGenuineResult: false,
      isGenuineAnswerKey: false,
      isAmbiguous: isUnclear,
      ambiguityReason: isUnclear
        ? 'Education circular lacks a clear notification stage — send to manual editorial review.'
        : undefined,
      classificationReason: isUnclear
        ? 'General education notice flagged for manual review.'
        : 'Education portal notice.',
      isAmendmentOrExtension,
    };
  }

  return {
    canonicalType: 'general_notice',
    stage: 'recruitment',
    noticeType: 'recruitment',
    structuredType: 'application',
    recommendedCategory: resolveAuthorityCategory(input, 'exam_forms'),
    noticeCategoryLabel: 'Important Notice',
    postType: 'Notice',
    isGenuineAdmitCard: false,
    isGenuineResult: false,
    isGenuineAnswerKey: false,
    isAmbiguous: true,
    ambiguityReason:
      'Notification type and examination stage could not be unambiguously determined — requires manual review.',
    classificationReason: 'Ambiguous or general notification (strictly excluded from Admit Cards and Results).',
    isAmendmentOrExtension,
  };
}

/**
 * STRICT predicate for the Admit Cards tab across the entire website.
 * Returns TRUE strictly for genuine Admit Card, Hall Ticket, and Examination/Interview Call Letter releases.
 */
export function isGenuineAdmitCardPost(item: SarkariItem | NoticeClassificationInput): boolean {
  if (!item) return false;
  const cls = classifySarkariNotice(item);
  return cls.isGenuineAdmitCard && !cls.isAmbiguous;
}

/**
 * STRICT predicate for the Results tab across the entire website.
 * Returns TRUE strictly for genuine Examination Results, Recruitment Results, Merit Lists,
 * Provisional/Final Selection Lists, Waiting/Reserve Lists, Scorecards, Entrance Results,
 * Grade Cards, and Shortlisting Results.
 */
export function isGenuineResultPost(item: SarkariItem | NoticeClassificationInput): boolean {
  if (!item) return false;
  const cls = classifySarkariNotice(item);
  return cls.isGenuineResult && !cls.isAmbiguous;
}

/**
 * STRICT predicate for Answer Keys (completely separated from Results).
 */
export function isGenuineAnswerKeyPost(item: SarkariItem | NoticeClassificationInput): boolean {
  if (!item) return false;
  const cls = classifySarkariNotice(item);
  return cls.isGenuineAnswerKey && !cls.isAmbiguous;
}

/**
 * Audits an existing SarkariItem (static, dynamic, or draft) and computes safe,
 * non-destructive metadata corrections without ever modifying id, slug, URLs, SEO, or PDFs.
 */
export function auditAndNormalizePostCategory(item: SarkariItem): PostCategoryAuditResult {
  const cls = classifySarkariNotice(item);
  const reasons: string[] = [];
  const patchedFields: Partial<SarkariItem> = {};

  // 1. Catch any non-admit-card sitting in category: 'admit_cards'
  if (item.category === 'admit_cards' && !cls.isGenuineAdmitCard) {
    reasons.push(
      `Category was "admit_cards" but verified type is "${cls.canonicalType}" (${cls.noticeCategoryLabel}) -> moved to "${cls.recommendedCategory}".`
    );
    patchedFields.category = cls.recommendedCategory;
  }

  // 2. Catch any non-result sitting in category: 'results'
  if (item.category === 'results' && !cls.isGenuineResult) {
    reasons.push(
      `Category was "results" but verified type is "${cls.canonicalType}" (${cls.noticeCategoryLabel}) -> moved to "${cls.recommendedCategory}".`
    );
    patchedFields.category = cls.recommendedCategory;
  }

  // 3. Catch any non-answer-key sitting in category: 'answer_keys'
  if (item.category === 'answer_keys' && !cls.isGenuineAnswerKey) {
    reasons.push(
      `Category was "answer_keys" but verified type is "${cls.canonicalType}" -> moved to "${cls.recommendedCategory}".`
    );
    patchedFields.category = cls.recommendedCategory;
  }

  // 4. Catch stage mismatches affecting Admit Cards / Results / Correction / Exam Schedule
  if (item.stage && item.stage !== cls.stage) {
    const stageConflictMatters =
      item.stage === 'admit_card' ||
      cls.stage === 'admit_card' ||
      item.stage === 'result' ||
      cls.stage === 'result' ||
      item.stage === 'answer_key' ||
      cls.stage === 'answer_key' ||
      cls.stage === 'correction' ||
      cls.stage === 'date_sheet' ||
      cls.stage === 'examination';
    if (stageConflictMatters) {
      reasons.push(`Stage corrected from "${item.stage}" to "${cls.stage}".`);
      patchedFields.stage = cls.stage;
    }
  } else if (!item.stage && (cls.isGenuineAdmitCard || cls.isGenuineResult || cls.isGenuineAnswerKey || cls.canonicalType === 'exam_city' || cls.canonicalType === 'exam_centre' || cls.canonicalType === 'exam_schedule')) {
    reasons.push(`Explicit stage "${cls.stage}" backfilled from verified classification.`);
    patchedFields.stage = cls.stage;
  }

  // 5. Catch noticeType mismatches
  if (item.noticeType && item.noticeType !== cls.noticeType) {
    if (
      item.noticeType === 'admit_card' ||
      cls.noticeType === 'admit_card' ||
      item.noticeType === 'result' ||
      cls.noticeType === 'result' ||
      item.noticeType === 'answer_key' ||
      cls.noticeType === 'answer_key' ||
      cls.noticeType === 'correction' ||
      cls.noticeType === 'date_sheet'
    ) {
      reasons.push(`noticeType corrected from "${item.noticeType}" to "${cls.noticeType}".`);
      patchedFields.noticeType = cls.noticeType;
    }
  } else if (!item.noticeType && (patchedFields.stage || cls.isGenuineAdmitCard || cls.isGenuineResult)) {
    patchedFields.noticeType = cls.noticeType;
  }

  // 6. Catch misleading postType (e.g., postType: 'Admit Card' on a Date Sheet or Exam City notice)
  if (
    (item.postType === 'Admit Card' && !cls.isGenuineAdmitCard) ||
    (item.postType === 'Result' && !cls.isGenuineResult) ||
    (item.postType === 'Admission' && cls.canonicalType === 'correction') ||
    (item.postType === 'Job' &&
      (cls.canonicalType === 'exam_centre' ||
        cls.canonicalType === 'exam_schedule' ||
        cls.canonicalType === 'general_notice'))
  ) {
    reasons.push(`postType corrected from "${item.postType}" to "${cls.postType}".`);
    patchedFields.postType = cls.postType;
  }

  // 7. Catch misleading structured type (item.type)
  if (item.type && item.type !== cls.structuredType) {
    if (
      item.type === 'admit_card' ||
      cls.structuredType === 'admit_card' ||
      item.type === 'result' ||
      cls.structuredType === 'result' ||
      item.type === 'answer_key' ||
      cls.structuredType === 'answer_key'
    ) {
      reasons.push(`Structured type corrected from "${item.type}" to "${cls.structuredType}".`);
      patchedFields.type = cls.structuredType;
    }
  }

  // 8. Flag ambiguous notices for manual review without deleting them
  if (cls.isAmbiguous) {
    if (!item.editorialReviewRequired) {
      reasons.push(`Flagged for manual editorial review: ${cls.ambiguityReason || 'Ambiguous stage'}`);
      patchedFields.editorialReviewRequired = true;
    }
  }

  return {
    id: item.id,
    title: item.title,
    currentCategory: item.category,
    currentStage: item.stage,
    currentNoticeType: item.noticeType,
    currentPostType: item.postType,
    classification: cls,
    needsCorrection: Object.keys(patchedFields).length > 0,
    correctionReasons: reasons,
    patchedFields,
  };
}
