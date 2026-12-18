import { resolvePostSection } from './sarkariMigration';

export interface DepartmentBreakdown {
  department: string;
  postName: string;
  posts: number | string;
  qualification: string;
  fee?: string;
}

export type VerificationStatus = 'verified' | 'needs_verification';

export type ApplicationStatus = 'upcoming' | 'open' | 'closed' | 'cancelled' | 'unknown';

export type PostSection = 'jobs' | 'education';

export type PostStructuredType =
  | 'application'
  | 'dv'
  | 'admit_card'
  | 'exam'
  | 'result'
  | 'answer_key'
  | 'upcoming'
  | 'admission';

export type PostComputedStatus =
  | 'open'
  | 'closing_soon'
  | 'exam'
  | 'result'
  | 'upcoming'
  | 'closed';

export interface TimelineStep {
  label: string;
  date?: string;
  status?: 'done' | 'active' | 'upcoming';
}

export interface PostFaqItem {
  question: string;
  answer: string;
}

export interface PostFeeCategory {
  label: string;
  amount: string;
}

export interface PostFeeInfo {
  genObc?: string;
  scSt?: string;
  categories?: PostFeeCategory[];
  note?: string;
}

export type NoticeType =
  | 'recruitment'
  | 'admission'
  | 're_registration'
  | 'assignment'
  | 'exam_form'
  | 'date_sheet'
  | 'result'
  | 'grade_card'
  | 'answer_key'
  | 'objection_window'
  | 'document_verification'
  | 'admit_card'
  | 'project_practical'
  | 'rc_update'
  | 'correction'
  | 'scheme';

export type NoticeStage =
  | 'recruitment'
  | 'admission'
  | 're_registration'
  | 'assignment'
  | 'exam_form'
  | 'date_sheet'
  | 'correction'
  | 'admit_card'
  | 'examination'
  | 'answer_key'
  | 'objection_window'
  | 'document_verification'
  | 'project_practical'
  | 'rc_update'
  | 'result'
  | 'grade_card'
  | 'scheme';

export interface VerificationEvidence {
  status?: VerificationStatus;
  verificationStatus?: VerificationStatus;
  verifiedAt?: string;
  lastVerified?: string;
  officialNotificationUrl?: string;
  amendmentUrls?: string[];
  amendmentPdfHashes?: string[];
  officialApplicationUrl?: string;
  advertisementNo?: string;
  recruitmentYear?: string;
  verifiedOpeningDate?: string;
  verifiedClosingDate?: string;
  closingTime?: string;
  feePaymentDeadline?: string;
  correctionWindow?: string;
  verificationReason?: string;
  sourceHistory?: string[];
  correctionHistory?: string[];
}

export interface FormArticleDocumentMeta {
  documentName: string;
  stateUt: string;
  beneficiaryCategory: string;
  fileFormat: string;
  fileSize: string;
  totalPages: string;
  paperSize: string;
  downloadFee: string;
}

export interface FormArticleRequiredDetailRow {
  field: string;
  details: string;
}

export interface FormArticleLinkItem {
  id: string;
  label: string;
  buttonText: string;
  url: string;
  kind?: 'download_pdf' | 'preview_pdf' | 'external';
  highlight?: boolean;
}

export interface FormArticleGuideBlock {
  heading: string;
  intro: string;
  steps: string[];
  buttonText: string;
  url: string;
}

export interface FormArticleConfig {
  featuredImageUrl: string;
  featuredImageAlt: string;
  pdfUrl: string;
  pdfFileName: string;
  documentMeta: FormArticleDocumentMeta;
  youtubeVideoUrl?: string;
  youtubeSectionHeading?: string;
  introParagraphs: string[];
  whatIsCbdcHeading?: string;
  whatIsCbdcParagraphs: string[];
  whoShouldFillHeading?: string;
  whoShouldFill: string[];
  requiredDetailsHeading?: string;
  requiredDetailsTable: FormArticleRequiredDetailRow[];
  howToFillHeading?: string;
  howToFillSteps: string[];
  digitalRationCardGuide: FormArticleGuideBlock;
  aadhaarMobileCheckGuide: FormArticleGuideBlock;
  importantLinks: FormArticleLinkItem[];
  importantNoticeLines: string[];
  keywords?: string[];
  whatsappShareHeader?: string;
}

export interface SarkariItem {
  id: string;
  title: string;
  category:
    | 'jkssb'
    | 'jobs'
    | 'admit_cards'
    | 'results'
    | 'answer_keys'
    | 'syllabus'
    | 'admissions'
    | 'exam_forms'
    | 'university_notices'
    | 'academic_calendar'
    | 'cluster_univ'
    | 'ignou'
    | 'nta'
    | 'ssc_jobs'
    | 'rrb_jobs'
    | 'army_jobs'
    | 'banking_jobs'
    | 'govt_schemes'
    | 'scholarships';
  institution?: string;
  learnerGroup?: string;
  noticeType?: NoticeType;
  postDate: string;
  documentDate?: string;
  startDate?: string;
  lastDate?: string;
  closingTime?: string;
  feeDeadline?: string;
  correctionWindow?: string;
  isTentative?: boolean;
  publicationStatus?: 'published' | 'draft' | 'archived';
  shortInfo: string;
  ageLimit?: string;
  ageRelaxationDetails?: string;
  eligibility?: string;
  totalPosts?: string | number;
  feePerSubject?: string;
  departmentBreakdown?: DepartmentBreakdown[];
  officialLink?: string;
  officialNotificationUrl?: string;
  officialApplicationUrl?: string;
  fees?: {
    genObc: string;
    scSt: string;
  };
  paymentInstructions?: string;
  selectionProcess?: string[];
  documentsRequired?: string[];
  editorialReviewRequired?: boolean;
  editorialNotes?: string;
  advertisementNo?: string;
  recruitmentYear?: string;
  session?: string;
  isNew?: boolean;
  department?: string;
  postType?: 'Job' | 'Admission' | 'Result' | 'Scheme' | 'Service' | 'Guide' | string;
  status?: 'Open' | 'Closed' | 'Result' | 'Informational' | string;
  stage?: NoticeStage;
  isCancelled?: boolean;
  cancellationNoticeUrl?: string;
  verificationStatus?: VerificationStatus;
  verification?: VerificationEvidence;
  thumbnailUrl?: string;
  thumbnailSpec?: any;
  slug?: string;
  section?: PostSection;
  org?: string;
  type?: PostStructuredType;
  summary?: string;
  posts?: string;
  qualification?: string;
  jkDomicile?: boolean;
  applyStart?: string;
  applyEnd?: string;
  eventDate?: string;
  eventLabel?: string;
  venue?: string;
  reportingTime?: string;
  fee?: PostFeeInfo;
  vacancyTable?: DepartmentBreakdown[];
  officialUrl?: string;
  notificationPdfUrl?: string;
  documents?: string[];
  faq?: PostFaqItem[];
  timelineSteps?: TimelineStep[];
  postedAt?: string;
  updatedAt?: string;
  duplicateOfId?: string;
  duplicateNote?: string;
  migrationReviewReasons?: string[];
  robotsNoindex?: boolean;
  feeCategories?: PostFeeCategory[];
  whoShouldApplyLead?: string;
  howToApply?: string[];
  sourceExcerpt?: string;
  applicationMode?: 'online' | 'offline' | 'hybrid';
  postalAddress?: string;
  envelopeSuperscription?: string;
  seoTitle?: string;
  seoDescription?: string;
  seoKeywords?: string[];
  excludeAds?: boolean;
  formArticle?: FormArticleConfig;
}

export const SARKARI_CATEGORIES = {
  govt_schemes: { label: 'Government Schemes', color: 'border-emerald-600 text-emerald-700 bg-emerald-50 dark:bg-emerald-950/40' },
  jkssb: { label: 'JKSSB Jobs', color: 'border-indigo-600 text-indigo-700 bg-indigo-50 dark:bg-indigo-950/40' },
  banking_jobs: { label: 'Banking Jobs', color: 'border-teal-600 text-teal-700 bg-teal-50 dark:bg-teal-950/40' },
  jobs: { label: 'Latest Jobs', color: 'border-blue-500 text-blue-600 bg-blue-50 dark:bg-blue-950/30' },
  admit_cards: { label: 'Admit Cards', color: 'border-orange-500 text-orange-600 bg-orange-50 dark:bg-orange-950/30' },
  results: { label: 'Results', color: 'border-emerald-500 text-emerald-600 bg-emerald-50 dark:bg-emerald-950/30' },
  answer_keys: { label: 'Answer Keys', color: 'border-purple-500 text-purple-600 bg-purple-50 dark:bg-purple-950/30' },
  syllabus: { label: 'Syllabus', color: 'border-pink-500 text-pink-600 bg-pink-50 dark:bg-pink-950/30' },
  admissions: { label: 'KU Admissions', color: 'border-teal-600 text-teal-700 bg-teal-50 dark:bg-teal-950/40' },
  university_notices: { label: 'University Notices', color: 'border-blue-600 text-blue-800 bg-blue-50 dark:bg-blue-950/40 dark:text-blue-200' },
  academic_calendar: { label: 'Academic Calendar', color: 'border-teal-600 text-teal-800 bg-teal-50 dark:bg-teal-950/40 dark:text-teal-200' },
  exam_forms: { label: 'KU Exam Forms', color: 'border-amber-600 text-amber-800 bg-amber-50 dark:bg-amber-950/40' },
  cluster_univ: { label: 'Cluster Univ', color: 'border-cyan-600 text-cyan-700 bg-cyan-50 dark:bg-cyan-950/40' },
  ignou: { label: 'IGNOU', color: 'border-sky-600 text-sky-700 bg-sky-50 dark:bg-sky-950/40' },
  nta: { label: 'NTA Exams', color: 'border-red-600 text-red-700 bg-red-50 dark:bg-red-950/40' },
  ssc_jobs: { label: 'SSC Jobs', color: 'border-orange-600 text-orange-700 bg-orange-50 dark:bg-orange-950/40' },
  rrb_jobs: { label: 'RRB Jobs', color: 'border-emerald-600 text-emerald-700 bg-emerald-50 dark:bg-emerald-950/40' },
  army_jobs: { label: 'Indian Army Jobs', color: 'border-red-700 text-red-800 bg-red-50 dark:bg-red-950/40' },
  scholarships: { label: 'Scholarships', color: 'border-violet-600 text-violet-700 bg-violet-50 dark:bg-violet-950/40' },
};

export function isPublishedSarkariItem(item: SarkariItem): boolean {
  return !item.publicationStatus || item.publicationStatus === 'published';
}

export function isIgnouItem(item: SarkariItem): boolean {
  if (item.section === 'jobs') return false;
  return item.category === 'ignou' || item.institution === 'IGNOU';
}

export function isEducationSarkariItem(item: SarkariItem): boolean {
  return resolvePostSection(item) === 'education';
}

export function isRecruitmentSarkariItem(item: SarkariItem): boolean {
  return resolvePostSection(item) === 'jobs';
}

export function parseSarkariDateSortValue(dateStr?: string): number {
  if (!dateStr) return 0;
  const m = String(dateStr).match(/(\d{1,2})[\/\-](\d{1,2})[\/\-](\d{4})/);
  if (!m) return 0;
  const d = parseInt(m[1], 10);
  const mo = parseInt(m[2], 10);
  const y = parseInt(m[3], 10);
  return y * 10000 + mo * 100 + d;
}
