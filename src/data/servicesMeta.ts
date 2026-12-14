export interface ServiceFaqItem {
  question: string;
  answer: string;
}

export interface ServiceItem {
  id: string;
  name: string;
  category: 'csc' | 'revenue' | 'jk_state' | 'cards_adda' | 'digital' | 'education' | 'business';
  description: string;
  requirements: string[];
  estimatedTime: string;
  price: string;
  totalCustomerPrice?: string;
  feeLines?: string[];
  officialUrl?: string;
  popular?: boolean;
  issuingAuthority?: string;
  officialFee?: string;
  cscCharge?: string;
  eligibility?: string;
  rejectionReasons?: string[];
  stepFlow?: string[];
  staffChecks?: string[];
  importantInstructions?: string[];
  faqs?: ServiceFaqItem[];
  relatedServiceIds?: string[];
  isFreeOfficialPortal?: boolean;
  complianceReviewRequired?: boolean;
  complianceNote?: string;
  officialVerificationPending?: boolean;
  officialVerificationNote?: string;
  checkoutBlocked?: boolean;
  checkoutBlockReason?: string;
  priceConflictNote?: string;
  evidenceSource?: string;
  howCscDostAssists?: string;
  publicationStatus?: 'published' | 'draft' | 'archived';
  robotsNoindex?: boolean;
  indexingApproved?: boolean;
  requiresManualFeeVerification?: boolean;
  duplicateOfId?: string;
  lastVerifiedDate?: string;
  updatedAt?: string;
  verifiedBy?: string;
}

export const CATEGORY_LABELS = {
  csc: 'CSC Government Services',
  revenue: 'JK Revenue Services',
  jk_state: 'J&K State e-Services',
  cards_adda: 'Digital Card & Portal Assistance',
  digital: 'Digital & Cyber Services',
  education: 'Education & Admissions',
  business: 'Business & Registrations',
};
