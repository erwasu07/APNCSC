import type { ServiceFaqItem } from './servicesMeta';

export interface ServiceCsvCompliancePatch {
  /** Optional corrected, compliant public title (never changes service ID or URL slug). */
  name?: string;
  /** Optional corrected, compliant short description removing unsupported claims. */
  description?: string;
  /** Authoritative Final Customer Price from CSV (all-inclusive; govt fees NEVER added twice). */
  price: string;
  totalCustomerPrice: string;
  /** Optional verified official fee override from CSV / official portal schedule. */
  officialFee?: string;
  /** Optional verified CSC assistance share (for private local services or explicit split). */
  cscCharge?: string;
  /** Optional verified PSGA / official timeline from CSV. */
  estimatedTime?: string;
  /** Optional verified deep official URL from CSV (e.g., JanSugam serviceId, Digitized Land Records). */
  officialUrl?: string;
  /** Verified evidence source (official portal, statutory Act/Rule, or schedule cited during audit). */
  evidenceSource?: string;
  /** Optional verified date override (kept blank for unresolved held services). */
  lastVerifiedDate?: string;
  /** True when the official government portal offers ₹0 self-service registration/download. */
  isFreeOfficialPortal?: boolean;
  /** True when paid assistance restrictions or sensitive claims require manual compliance review (held noindex). */
  complianceReviewRequired?: boolean;
  complianceNote?: string;
  /** True when official fee, timeline, or portal scope varies by authority/biller and needs manual verification (held noindex). */
  officialVerificationPending?: boolean;
  officialVerificationNote?: string;
  /** True when online PayU checkout must be blocked pending compliance or variable-fee resolution. */
  checkoutBlocked?: boolean;
  checkoutBlockReason?: string;
  /** Explicitly flags any conflict between listed CSV customer price and official statutory fees or legal ceilings. */
  priceConflictNote?: string;
  /** Original, J&K-focused explanation of how CSC Dost assists as an independent facilitation provider. */
  howCscDostAssists: string;
  /** Optional extra J&K-specific FAQ appended to deepen helpfulness into the 400–600 word range. */
  extraFaqs?: ServiceFaqItem[];
  /** Optional extra J&K-specific practical instruction appended to importantInstructions. */
  extraInstruction?: string;
}

/**
 * Authoritative 76-service pricing & compliance mapping sourced from the updated
 * CSC Dost Service Facts CSV (`CSC_Dost_Service_Facts_With_Totals`).
 *
 * All prices are FINAL CUSTOMER PRICES inclusive of applicable government fees.
 * Government fees are NEVER added a second time on pages or PayU checkout.
 */
export const SERVICE_CSV_PRICES_AND_COMPLIANCE: Record<string, ServiceCsvCompliancePatch> = {
  // 1. CSC GOVERNMENT SERVICES (11)
  'csc-ration': {
    price: '₹70',
    totalCustomerPrice: '₹70',
    officialUrl: 'https://eposservice.jk.gov.in/',
    evidenceSource: 'J&K FCS&CA ePOS Portal (eposservice.jk.gov.in) & JanSugam Schedule',
    howCscDostAssists:
      'As an independent digital facilitation centre in Jammu & Kashmir, CSC Dost checks family Aadhaar seeding, scans member documents cleanly, prepares your J&K FCS&CA ration card addition or correction filing, and provides your official tracking slip for ₹70 total customer price. Applicants may also apply directly via official FCS&CA portals.',
    extraFaqs: [
      {
        question: 'Can a family member be added to a J&K ration card if their Aadhaar is linked elsewhere?',
        answer: 'No. In Jammu & Kashmir ePOS/FCS&CA records, the member must first obtain a deletion or surrender entry from the previous household ration card before being added to a new family record.',
      },
    ],
  },
  'csc-aadhaar': {
    name: 'Aadhaar Online Guidance & ASK Appointment Assistance',
    description:
      'Independent guidance for checking accepted UIDAI Proof of Address documents, navigating myAadhaar self-service, and booking authorized Aadhaar Seva Kendra slots in Jammu & Kashmir.',
    price: '₹99',
    totalCustomerPrice: '₹99',
    officialFee: '₹75 for a separate demographic update at an authorized Aadhaar Seva Kendra (UIDAI ceiling)',
    officialUrl: 'https://myaadhaar.uidai.gov.in/',
    evidenceSource: 'UIDAI Official Fee Circular & Portal (uidai.gov.in / myaadhaar.uidai.gov.in)',
    complianceReviewRequired: true,
    complianceNote:
      'UIDAI strictly regulates paid Aadhaar demographic/biometric updates outside authorized Aadhaar Seva Kendras (₹75 centre ceiling). CSC Dost is NOT a UIDAI enrolment agency and cannot perform paid demographic updates — held noindex pending compliance review.',
    checkoutBlocked: true,
    checkoutBlockReason:
      'Online payment is paused for Aadhaar services because UIDAI restricts paid updates to authorized Aadhaar Seva Kendras (₹75 ceiling). Use myaadhaar.uidai.gov.in directly or contact our desk for general guidance.',
    priceConflictNote:
      'Price Conflict: Listed customer price (₹99) exceeds UIDAI’s ₹75 authorized Aadhaar Seva Kendra ceiling for demographic updates; private operators cannot collect fees for UIDAI enrolment/update execution.',
    howCscDostAssists:
      'CSC Dost operates strictly as an independent guidance and appointment-booking desk, not a UIDAI enrolment agency. We explain accepted UIDAI Proof of Address rules and how to book an authorized Aadhaar Seva Kendra slot while you enter your own OTP personally on myaadhaar.uidai.gov.in.',
  },
  'csc-voter': {
    price: '₹9',
    totalCustomerPrice: '₹9',
    officialFee: '₹0 (Official ECI Voters Service Portal is free)',
    officialUrl: 'https://voters.eci.gov.in/',
    evidenceSource: 'Election Commission of India Voters Service Portal (voters.eci.gov.in)',
    isFreeOfficialPortal: true,
    howCscDostAssists:
      'Official Voter ID registration (Form 6) and correction (Form 8) on voters.eci.gov.in are completely free (₹0). As an independent facilitation desk, CSC Dost assists J&K citizens with constituency lookup, photograph cropping, and accurate Form 6/8 submission for a ₹9 all-inclusive convenience fee.',
  },
  'csc-ayushman': {
    price: '₹99',
    totalCustomerPrice: '₹99',
    officialFee: '₹0 (Official PM-JAY & J&K SEHAT registration is free)',
    officialUrl: 'https://beneficiary.nha.gov.in/',
    evidenceSource: 'National Health Authority PM-JAY / J&K SEHAT Portal (beneficiary.nha.gov.in)',
    isFreeOfficialPortal: true,
    howCscDostAssists:
      'Registration under Ayushman Bharat PM-JAY and Jammu & Kashmir SEHAT is officially free (₹0) at government hospitals and beneficiary.nha.gov.in. CSC Dost acts as an independent facilitation desk charging ₹99 total for household verification checks, Aadhaar e-KYC guidance, and downloading your approved Golden Card.',
  },
  'csc-pmkisan': {
    name: 'PM-KISAN Registration, e-KYC & Status Assistance',
    description:
      'Independent assistance for J&K farmers covering PM-KISAN new registration, Aadhaar OTP e-KYC guidance, land seeding status checks, and DBT bank verification on pmkisan.gov.in.',
    price: '₹99',
    totalCustomerPrice: '₹99',
    officialFee: '₹0 on official PM-KISAN self-service portal',
    officialUrl: 'https://pmkisan.gov.in/',
    evidenceSource: 'Ministry of Agriculture PM-KISAN Portal (pmkisan.gov.in)',
    isFreeOfficialPortal: true,
    howCscDostAssists:
      'Farmers can self-register and complete OTP e-KYC for free (₹0) on pmkisan.gov.in. As an independent centre serving J&K growers, CSC Dost assists with Khewat/Khatauni land seeding checks, DBT bank status review, and portal troubleshooting for ₹99 total customer price, while official instalment approval rests solely with the Agriculture Department.',
  },
  'csc-eshram': {
    price: '₹50',
    totalCustomerPrice: '₹50',
    officialFee: '₹0 for e-Shram registration',
    estimatedTime: 'Same-day UAN generation on eshram.gov.in (subject to Aadhaar OTP verification)',
    officialUrl: 'https://eshram.gov.in/',
    evidenceSource: 'Ministry of Labour & Employment e-Shram Portal (eshram.gov.in)',
    isFreeOfficialPortal: true,
    howCscDostAssists:
      'Self-registration on eshram.gov.in is free (₹0) for eligible unorganised workers. CSC Dost operates as an independent facilitation centre helping J&K workers verify existing UAN records, match NCO occupation codes, link DBT bank details, and print their UAN card for ₹50 total customer price.',
    extraFaqs: [
      {
        question: 'Is e-Shram the same as the J&K Building & Other Construction Workers (JKBOCWWB) Labour Card?',
        answer: 'No. e-Shram is a central Ministry of Labour UAN registry (free online), whereas J&K BOCWWB registration is a separate UT construction worker welfare board scheme with distinct cess benefits.',
      },
    ],
  },
  'csc-certificates': {
    price: '₹150',
    totalCustomerPrice: '₹150',
    officialUrl: 'https://jansugam.jk.gov.in/',
    evidenceSource: 'J&K JanSugam / e-UNNAT Citizen Portal (jansugam.jk.gov.in)',
    howCscDostAssists:
      'As an independent facilitation desk in Jammu & Kashmir, CSC Dost helps applicants choose the exact JanSugam/e-UNNAT category (Caste, Income, or Domicile), verifies Patwari/Ration Card attachments, compiles self-declarations cleanly, and tracks Tehsildar approval for ₹150 all-inclusive customer price.',
    extraFaqs: [
      {
        question: 'Can I apply for J&K Domicile, Income, or Caste certificates directly without an agent?',
        answer: 'Yes. Citizens with a smartphone or computer can register directly on jansugam.jk.gov.in using MeriPehchaan. CSC Dost only provides optional paid document preparation and assisted filing.',
      },
    ],
  },
  'csc-pan': {
    price: '₹199',
    totalCustomerPrice: '₹199',
    officialFee: '₹107 (Physical + e-PAN, India dispatch via Protean NSDL/UTIITSL)',
    officialUrl: 'https://www.incometax.gov.in/iec/foportal/',
    evidenceSource: 'Income Tax India Portal (incometax.gov.in) & Protean/UTIITSL PAN Fee Schedule (₹107)',
    howCscDostAssists:
      'CSC Dost is an independent private facilitation desk helping J&K applicants file fresh Form 49A or PAN correction requests cleanly. Our ₹199 final customer price already includes the ₹107 government PAN dispatch fee—you never pay government charges twice—along with Aadhaar demographic matching and receipt tracking.',
  },
  'csc-passport': {
    price: '₹2,699',
    totalCustomerPrice: '₹2,699',
    officialFee: '₹1,500 (Standard 36-page Adult Fresh/Reissue; Tatkaal/60-page higher per MEA schedule)',
    officialUrl: 'https://www.passportindia.gov.in/',
    evidenceSource: 'Ministry of External Affairs Passport Seva Fee Calculator (passportindia.gov.in)',
    howCscDostAssists:
      'CSC Dost operates independently from the Ministry of External Affairs. For ₹2,699 final customer price (inclusive of the ₹1,500 standard 36-page MEA fee—never double-charged), our J&K desk verifies ECNR/matriculation records, fills your Passport Seva application accurately, and schedules your Srinagar or Jammu PSK/POPSK slot.',
  },
  'csc-dl': {
    price: '₹950',
    totalCustomerPrice: '₹950',
    officialFee:
      'CMVR Rule 32 central base fees: LL ₹150 + Test ₹50 (₹200); DL Practical Test ₹300 + DL Issue ₹200 + Smart Card ₹200 (~₹900 single class fresh); Duplicate DL ₹400; Late renewal ₹300 + ₹1,000/yr delay (+ state charges)',
    officialUrl: 'https://parivahan.gov.in/',
    evidenceSource: 'MoRTH Central Motor Vehicles Rules (CMVR) Rule 32 & Parivahan Sarathi (parivahan.gov.in)',
    officialVerificationPending: true,
    officialVerificationNote:
      'Under CMVR Rule 32, statutory RTO fees vary widely by service (LL ₹200, Fresh LL+DL single class ~₹900 before state levies, Duplicate ₹400, Multi-class/Transport/Late renewal ₹1,000–₹2,000+). Held noindex until split into verified service tiers.',
    checkoutBlocked: true,
    checkoutBlockReason:
      'Online fixed-price checkout (₹950) is paused because statutory J&K RTO fees under CMVR Rule 32 vary significantly by licence type, vehicle class, and late-renewal penalties. Apply directly on parivahan.gov.in or confirm exact RTO charges at our desk first.',
    priceConflictNote:
      'Price Conflict: A single fixed all-inclusive ₹950 price conflicts with CMVR Rule 32 statutory RTO charges (~₹900 central base for single-class fresh LL+DL before state charges, and ₹1,000–₹2,000+ for multi-class, transport, or late-renewal applications).',
    howCscDostAssists:
      'CSC Dost is an independent facilitation desk assisting Jammu & Kashmir applicants on Parivahan Sarathi with Learner’s Licence, permanent DL slot booking, Form 1/1A preparation, and renewal filing. Exact statutory RTO vehicle-class or late-renewal charges are verified live on Parivahan before any fee is collected.',
  },
  'csc-utility': {
    description:
      'Walk-in counter facilitation for JPDCL/KPDCL electricity bills, PHE water dues, LPG cylinder bookings, mobile/DTH recharges, and FASTag top-ups via official Bharat Connect (BBPS) channels.',
    price: '₹9',
    totalCustomerPrice: '₹9',
    estimatedTime: 'Same-visit BBPS receipt generation (biller ledger reflection typically within minutes to 24 hours)',
    officialUrl: 'https://www.bharat-connect.com/',
    evidenceSource: 'NPCI Bharat Connect / formerly BBPS Official Portal (bharat-connect.com)',
    officialVerificationPending: true,
    officialVerificationNote:
      'Utility billers (JPDCL/KPDCL electricity, PHE water, LPG, telecom, FASTag) use live biller invoice totals paid separately from the ₹9 desk facilitation fee. Held noindex pending admin review.',
    checkoutBlocked: true,
    checkoutBlockReason:
      'Online fixed ₹9 PayU checkout is paused because actual JPDCL/KPDCL/PHE/LPG bill invoice amounts must be fetched live per consumer number at the Bharat Connect (BBPS) desk or paid directly on official utility portals.',
    priceConflictNote:
      'Variable Biller Amount: ₹9 is counter facilitation only and does NOT include your actual utility invoice amount (which varies per consumer account).',
    howCscDostAssists:
      'As an independent counter in Jammu & Kashmir, CSC Dost helps residents pay JPDCL/KPDCL electricity bills, water dues, LPG bookings, and mobile/DTH recharges via Bharat Connect (BBPS) with printed receipts. The ₹9 customer fee covers our facilitation desk service only; your actual biller invoice amount is separate and verified before payment.',
    extraFaqs: [
      {
        question: 'Does the ₹9 price include my JPDCL/KPDCL electricity bill amount?',
        answer: 'No. ₹9 is CSC Dost’s counter facilitation charge per bill payment or recharge; the actual utility bill amount printed on your consumer invoice is paid directly toward your biller account.',
      },
    ],
  },

  // 2. DIGITAL SERVICES (3 — Private CSC Dost Local Services)
  'dig-print': {
    price: 'Black and white ₹5 | Colour ₹10',
    totalCustomerPrice: 'Black and white ₹5 | Colour ₹10',
    officialFee: 'Not applicable to a private service',
    cscCharge: 'Black and white ₹5 | Colour ₹10',
    estimatedTime: 'Same visit (typically 5–10 minutes at counter)',
    evidenceSource: 'Private CSC Dost Counter Tariff (Sangran Qazigund, Anantnag, J&K)',
    howCscDostAssists:
      'CSC Dost provides direct walk-in and WhatsApp-ready document printing, photocopying, PDF compilation, and high-DPI scanning at our Sangran Qazigund (Anantnag, J&K) desk. Transparent per-page rates are fixed at Black and white ₹5 and Colour ₹10 with zero government fees involved.',
    extraFaqs: [
      {
        question: 'Can I send exam admit cards or JanSugam PDFs on WhatsApp for quick printing?',
        answer: 'Yes. You can share clear PDF or image files with our desk and preview the exact page count and B&W (₹5/page) or Colour (₹10/page) total before we print.',
      },
      {
        question: 'Do you resize and merge PDF scans for JKSSB, Kashmir University, and e-UNNAT uploads?',
        answer: 'Yes. Our desk scans certificates to exact portal KB limits and clean PDF formats so your online form uploads without distortion or rejection.',
      },
    ],
  },
  'dig-photo': {
    description:
      'Studio-quality passport, visa, and portal-compliant digital photos cropped to exact JKSSB, SSC, Passport, and university pixel/KB specifications at our Anantnag desk.',
    price: '₹50',
    totalCustomerPrice: '₹50',
    officialFee: 'Not applicable to a private service',
    cscCharge: '₹50',
    estimatedTime: '5–10 Minutes at counter',
    evidenceSource: 'Private CSC Dost Counter Tariff (Sangran Qazigund, Anantnag, J&K)',
    howCscDostAssists:
      'At our private digital counter in Anantnag, J&K, CSC Dost captures, crops, and prints crisp passport-size photographs and portal-ready digital JPEG files for JKSSB, SSC, Passport, and university forms within 5–10 minutes at a flat ₹50 final customer price.',
    extraFaqs: [
      {
        question: 'Can you format photos with name/date strip or specific pixel dimensions for exams?',
        answer: 'Yes. Bring the official exam notification specs (such as SSC, RRB, NTA, or JKSSB pixel and KB limits) and we prepare both printed copies and a properly sized digital photo.',
      },
    ],
  },
  'dig-form': {
    price: '₹49',
    totalCustomerPrice: '₹49',
    officialFee: 'Not applicable to a private service',
    cscCharge: '₹49',
    estimatedTime: '15 - 30 Minutes',
    evidenceSource: 'Private CSC Dost Counter Tariff (Sangran Qazigund, Anantnag, J&K)',
    howCscDostAssists:
      'CSC Dost offers private resume writing, biodata formatting, official cover letters, and clean English document typing for J&K job seekers and students. Our ₹49 final customer price includes proof review with you before exporting print-ready PDF and editable copies.',
    extraFaqs: [
      {
        question: 'Can you convert my handwritten biodata or old CV into a modern ATS-friendly PDF?',
        answer: 'Yes. Share your education marksheets, experience dates, and contact details; we draft a clean, structured resume and review every date and spelling with you before delivery.',
      },
    ],
  },

  // 3. EDUCATION SERVICES (3)
  'edu-scholarship': {
    price: '₹150',
    totalCustomerPrice: '₹150',
    officialFee: '₹0 (Official NSP & J&K scholarship portals are free)',
    officialUrl: 'https://scholarships.gov.in/Students',
    evidenceSource: 'National Scholarship Portal (scholarships.gov.in/Students)',
    isFreeOfficialPortal: true,
    howCscDostAssists:
      'Applying on the National Scholarship Portal (scholarships.gov.in) is free (₹0) for students. CSC Dost serves as an independent assistance centre in J&K helping students complete NSP One-Time Registration (OTR), verify institution AISHE/UDISE codes, match Aadhaar-seeded NPCI bank accounts, and upload bonafide/income proofs cleanly for ₹150 total.',
  },
  'edu-admissions': {
    price: '₹99',
    totalCustomerPrice: '₹99',
    officialUrl: 'https://jkadmission.samarth.ac.in/',
    evidenceSource: 'J&K Higher Education Samarth Portal (jkadmission.samarth.ac.in)',
    officialVerificationPending: true,
    officialVerificationNote:
      'Official university/board admission portal URLs and registration fees vary across JKBOSE, Kashmir University, Cluster University Srinagar, Jammu University, IGNOU, and CUET (typically ₹200–₹2,000+). Held noindex pending scope verification.',
    checkoutBlocked: true,
    checkoutBlockReason:
      'Online fixed ₹99 PayU checkout is paused because official university/board admission fees vary widely by institution and course and are NOT included in ₹99. Confirm exact prospectus fees at our desk or apply directly on the official university portal.',
    priceConflictNote:
      'Price Conflict: ₹99 covers form-filing assistance only and cannot include variable statutory university/board admission fees (₹200–₹2,000+).',
    howCscDostAssists:
      'CSC Dost acts as an independent form-filing desk for Jammu & Kashmir students applying to schools, colleges, JKBOSE, Kashmir University, Cluster University Srinagar, and CUET programmes. Our ₹99 assistance fee covers form preparation and document scanning; official college or university application fees are confirmed separately from the official prospectus.',
    extraFaqs: [
      {
        question: 'Does the ₹99 fee include university or board admission prospectus charges?',
        answer: 'No. University, college, or board admission fees vary widely by institution and course; we verify the exact portal fee on the official admission website before you authorize payment.',
      },
    ],
  },
  'edu-exams': {
    price: '₹10',
    totalCustomerPrice: '₹10',
    estimatedTime: 'Same-visit admit card/result printout (5–10 minutes); full exam form filing 20–30 minutes',
    officialUrl: 'https://jkssb.nic.in/',
    evidenceSource: 'J&K Services Selection Board Portal (jkssb.nic.in) & Central Exam Portals',
    officialVerificationPending: true,
    officialVerificationNote:
      'Official portal URLs and statutory examination fees vary across JKSSB, JKPSC, SSC, RRB, NTA, and universities (₹100–₹1,000+); ₹10 applies only to admit card/result download assistance. Held noindex pending scope verification.',
    checkoutBlocked: true,
    checkoutBlockReason:
      'Online fixed ₹10 PayU checkout is paused because statutory recruitment/exam fees vary per official notification (₹100–₹1,000+) and are not included in ₹10 admit-card assistance. Visit the official exam board website or our desk.',
    priceConflictNote:
      'Scope / Fee Conflict: ₹10 covers admit card or result download printing only and does NOT include statutory JKSSB/JKPSC/SSC/RRB/NTA examination fees.',
    howCscDostAssists:
      'For J&K candidates appearing in JKSSB, SSC, RRB, NTA, or university exams, CSC Dost locates official admit card links, verifies candidate roll number and centre details, and prepares clean printouts for ₹10 per download assistance. Official exam application fees are separate and paid strictly per the official notice.',
    extraFaqs: [
      {
        question: 'What is covered under the ₹10 Admit Card Download price?',
        answer: '₹10 covers locating and downloading your official admit card or exam city slip. Full recruitment form filling and statutory exam fees are confirmed separately per notice.',
      },
    ],
  },

  // 4. BUSINESS SERVICES (3)
  'biz-udyam': {
    description:
      'Independent assistance for J&K small businesses, shopkeepers, and artisans registering on the free official Ministry of MSME Udyam portal (udyamregistration.gov.in) with accurate NIC activity codes.',
    price: '₹150',
    totalCustomerPrice: '₹150',
    officialFee: '₹0 for official Udyam registration',
    officialUrl: 'https://udyamregistration.gov.in/',
    evidenceSource: 'Ministry of MSME Official Udyam Portal (udyamregistration.gov.in)',
    isFreeOfficialPortal: true,
    howCscDostAssists:
      'Official MSME Udyam registration on udyamregistration.gov.in is completely free (₹0) with no government fee. As an independent private assistance provider, CSC Dost helps J&K shopkeepers, artisans, and small businesses verify PAN/Aadhaar alignment, pick accurate NIC activity codes, and download the Udyam certificate for ₹150 total customer price.',
  },
  'biz-gst': {
    price: '₹799',
    totalCustomerPrice: '₹799',
    officialFee: '₹0 (Official GST portal registration & standard return filing have no govt fee; late fees/tax liability separate)',
    officialUrl: 'https://www.gst.gov.in/',
    evidenceSource: 'Goods and Services Tax Network Official Portal (gst.gov.in)',
    isFreeOfficialPortal: true,
    howCscDostAssists:
      'The official GST portal (gst.gov.in) charges ₹0 government fee for registration and timely nil/standard returns. CSC Dost operates as an independent private facilitation desk helping Jammu & Kashmir traders prepare address proofs, HSN/SAC details, and return summaries with your figure sign-off for ₹799 total customer price (statutory tax dues or late fees, if any, remain separate).',
  },
  'biz-dsc': {
    price: '₹2,500',
    totalCustomerPrice: '₹2,500',
    estimatedTime: '2–24 hours after CCA-licensed CA e-KYC & video verification approval',
    officialUrl: 'https://www.cca.gov.in/CAServicesPublic.html',
    evidenceSource: 'Controller of Certifying Authorities Licensed CA Directory (cca.gov.in)',
    officialVerificationPending: true,
    officialVerificationNote:
      'Class 3 Digital Signature Certificate tariffs vary by CCA-licensed Certifying Authority, validity period (2 or 3 years), signing vs. signing+encryption combo profile, and FIPS USB token cost. Also overlaps ca-dsc-class3 (₹2,500) — held noindex pending tariff and consolidation review.',
    checkoutBlocked: true,
    checkoutBlockReason:
      'Online fixed ₹2,500 checkout is paused pending confirmation of the exact CCA-licensed Certifying Authority tariff (2-yr vs 3-yr, Signing vs Combo, USB token) and consolidation with duplicate listing ca-dsc-class3.',
    priceConflictNote:
      'Tariff & Duplicate Overlap: Licensed CA tariffs vary by validity and combo/USB token options, and this listing duplicates ca-dsc-class3 at the same ₹2,500 price.',
    howCscDostAssists:
      'CSC Dost coordinates independently with CCA-licensed Certifying Authorities to assist J&K contractors, e-Tendering bidders (jktenders.gov.in), and companies with KYC, video verification, and USB token setup. Subscriber private keys and token PINs always remain under your personal control.',
  },

  // 5. DIGITAL CARD & PORTAL ASSISTANCE SERVICES (14)
  'ca-aadhaar-pvc': {
    name: 'Aadhaar PVC Card Official UIDAI Order Assistance',
    description:
      'Independent assistance for placing an official UIDAI Aadhaar PVC card order on myaadhaar.uidai.gov.in using the resident’s own OTP for India Post delivery. CSC Dost never prints unauthorized local PVC Aadhaar cards.',
    price: '₹99',
    totalCustomerPrice: '₹99',
    officialFee: '₹75 per UIDAI PVC order including taxes & India Post Speed Post (effective 01 Jan 2026)',
    cscCharge: '₹24',
    estimatedTime: 'Up to 5 working days for UIDAI handover to India Post, plus Speed Post delivery time',
    officialUrl: 'https://myaadhaar.uidai.gov.in/',
    evidenceSource: 'UIDAI Official PVC Card Circular (₹75 w.e.f. 01 Jan 2026) & PIB Warning Against Local PVC Prints',
    complianceReviewRequired: true,
    complianceNote:
      'UIDAI explicitly warns that locally printed plastic/PVC Aadhaar cards from cyber cafés are invalid (broken QR codes & privacy risk). Official Aadhaar PVC cards (₹75) must be ordered exclusively on myaadhaar.uidai.gov.in using the resident’s own OTP — held noindex pending admin confirmation of strict UIDAI-portal-only workflow.',
    checkoutBlocked: true,
    checkoutBlockReason:
      'Online payment is paused pending compliance confirmation that Aadhaar PVC orders are placed strictly via myaadhaar.uidai.gov.in with the resident’s own OTP (never locally printed). Residents may order directly on myaadhaar.uidai.gov.in for ₹75.',
    priceConflictNote:
      'Compliance Review: Official UIDAI PVC card order is ₹75 directly on myaadhaar.uidai.gov.in (₹99 = ₹75 UIDAI fee + ₹24 optional assistance). Admin must confirm strict UIDAI-portal-only resident-OTP policy and zero local PVC printing.',
    howCscDostAssists:
      'Citizens can order an official UIDAI Aadhaar PVC card directly at myaadhaar.uidai.gov.in for ₹75. CSC Dost never prints unauthorized local PVC Aadhaar cards—UIDAI warns such copies are invalid. As an independent desk, we strictly guide residents in placing an official UIDAI portal order using their own OTP and tracking their India Post SRN.',
    extraFaqs: [
      {
        question: 'Are local shop PVC Aadhaar cards valid under UIDAI rules?',
        answer: 'No. UIDAI explicitly warns citizens against local plastic/PVC Aadhaar cards because QR codes frequently fail verification and third-party handling risks privacy. Only official UIDAI PVC cards (₹75 via myaadhaar.uidai.gov.in) or e-Aadhaar/mAadhaar are valid.',
      },
    ],
  },
  'ca-ayushman-pvc': {
    name: 'Ayushman Bharat / SEHAT Beneficiary Card Download Assistance',
    description:
      'Independent guidance for verifying PM-JAY / J&K SEHAT eligibility and downloading free official Ayushman Bharat PDF cards from beneficiary.nha.gov.in. Not official NHA PVC card issuance.',
    price: '₹99',
    totalCustomerPrice: '₹99',
    officialFee: '₹0 (Official NHA PM-JAY / J&K SEHAT digital card & e-KYC are free)',
    estimatedTime: 'Same day to 3 working days (subject to State Health Agency verification on beneficiary.nha.gov.in)',
    officialUrl: 'https://beneficiary.nha.gov.in/',
    evidenceSource: 'National Health Authority PM-JAY / J&K SEHAT Beneficiary Portal (beneficiary.nha.gov.in)',
    isFreeOfficialPortal: true,
    complianceReviewRequired: true,
    complianceNote:
      'Official Ayushman Bharat / SEHAT registration and PDF download are free (₹0) on beneficiary.nha.gov.in and the official Ayushman App. Private PVC smart card sales cannot be presented as official NHA issuance, and this overlaps csc-ayushman (₹99) — held noindex pending admin review.',
    checkoutBlocked: true,
    checkoutBlockReason:
      'Online payment is paused pending compliance review of PVC card claims and overlap with csc-ayushman. Eligible citizens can download their official Ayushman / J&K SEHAT card free (₹0) at beneficiary.nha.gov.in.',
    priceConflictNote:
      'Free Portal & Overlap Review: Official NHA PM-JAY / SEHAT PDF download is ₹0, unauthorized PVC card claims must remain removed, and this duplicates csc-ayushman (₹99).',
    howCscDostAssists:
      'Official Ayushman Bharat PM-JAY and J&K SEHAT cards are free (₹0) to register and download on beneficiary.nha.gov.in. As an independent facilitation desk, CSC Dost helps verify approved beneficiary status and download your official PDF copy without misrepresenting local prints as official NHA smart cards.',
    extraFaqs: [
      {
        question: 'Is a locally printed Ayushman plastic card required for hospital treatment in J&K?',
        answer: 'No. Empanelled hospitals verify your approved Ayushman/SEHAT record digitally using your official PM-JAY ID and Aadhaar. The free PDF downloaded from beneficiary.nha.gov.in is fully sufficient.',
      },
    ],
  },
  'ca-dl-pvc': {
    name: 'Driving Licence DigiLocker Retrieval & Duplicate DL Guidance',
    description:
      'Independent guidance for retrieving legally valid digital Driving Licences via DigiLocker / mParivahan (₹0) or applying for an official RTO Duplicate Driving Licence on Parivahan Sarathi.',
    price: '₹99',
    totalCustomerPrice: '₹99',
    officialFee:
      '₹0 for legally valid live digital DL in DigiLocker/mParivahan; ₹400+ official RTO Duplicate DL (₹200 base + ₹200 Form 7 Smart Card under CMVR Rule 32)',
    estimatedTime: 'Same-day DigiLocker/mParivahan setup; 15–30 days for official RTO duplicate DL dispatch',
    officialUrl: 'https://parivahan.gov.in/',
    evidenceSource: 'MoRTH CMVR Rule 32 & Rule 139 / Parivahan Sarathi (parivahan.gov.in)',
    isFreeOfficialPortal: true,
    complianceReviewRequired: true,
    complianceNote:
      'Under CMVR Rule 139, live digital Driving Licences inside DigiLocker/mParivahan are legally valid (₹0), whereas unofficial local PVC prints or screenshots are NOT legally valid. Official RTO Duplicate DL costs ₹400+ under CMVR Rule 32 — held noindex pending compliance review.',
    checkoutBlocked: true,
    checkoutBlockReason:
      'Online payment is paused because unauthorized local PVC Driving Licence prints are NOT legally valid under the Motor Vehicles Act, and official RTO Duplicate DL fees (₹400+ under CMVR Rule 32) exceed ₹99. Access your legal digital DL free on DigiLocker/mParivahan or apply on parivahan.gov.in.',
    priceConflictNote:
      'Price & Legal Conflict: Listed price (₹99) conflicts with official CMVR Rule 32 Duplicate DL fee (₹200 base + ₹200 Form 7 Smart Card = ₹400+), and local PVC copies cannot be sold as official All India DL Smart Cards.',
    howCscDostAssists:
      'CSC Dost acts as an independent digital assistance desk, not an RTO. We never sell unauthorized PVC Driving Licence cards as official replacements; instead, we guide J&K drivers in linking their official live Driving Licence in DigiLocker/mParivahan (₹0) or filing a statutory RTO Duplicate DL request on parivahan.gov.in.',
    extraFaqs: [
      {
        question: 'Can a local shop PVC print replace an official RTO-issued Driving Licence?',
        answer: 'No. Under CMVR Rule 139, only an official RTO-issued Driving Licence or a live electronic DL fetched inside DigiLocker or mParivahan is legally valid during traffic enforcement.',
      },
    ],
  },
  'ca-vehicle-rc-pvc': {
    name: 'Vehicle RC DigiLocker Retrieval & Duplicate RC Guidance',
    description:
      'Independent guidance for accessing legally valid live Vehicle Registration Certificates in DigiLocker / mParivahan (₹0) or applying for an official RTO Duplicate RC (Form 26) via Parivahan Vahan.',
    price: '₹99',
    totalCustomerPrice: '₹99',
    officialFee:
      '₹0 for live DigiLocker/mParivahan RC; ₹350–₹500+ official RTO Duplicate RC (CMVR Rule 81 half registration fee + ₹200 Form 23A Smart Card)',
    estimatedTime: 'Same-day DigiLocker/mParivahan setup; 15–30 days for official Vahan RTO duplicate RC dispatch',
    officialUrl: 'https://parivahan.gov.in/',
    evidenceSource: 'MoRTH CMVR Rule 53, Rule 81 & Rule 139 / Parivahan Vahan (parivahan.gov.in)',
    isFreeOfficialPortal: true,
    complianceReviewRequired: true,
    complianceNote:
      'Under CMVR Rule 139, live electronic RCs fetched inside DigiLocker/mParivahan are legally valid (₹0), whereas unofficial local PVC prints or screenshots are NOT legally valid. Official RTO Duplicate RC (Form 26) costs ₹350–₹500+ under CMVR Rule 81 and requires Police e-FIR / Financier NOC — held noindex pending compliance review.',
    checkoutBlocked: true,
    checkoutBlockReason:
      'Online payment is paused because unauthorized local PVC Vehicle RC prints are NOT legally valid under the Motor Vehicles Act, and official Vahan Duplicate RC fees (₹350–₹500+ under CMVR Rule 81) exceed ₹99. Use DigiLocker/mParivahan free or apply on parivahan.gov.in.',
    priceConflictNote:
      'Price & Legal Conflict: Listed price (₹99) conflicts with official CMVR Rule 81 Duplicate RC fees (₹150–₹300+ half registration fee + ₹200 Form 23A Smart Card = ₹350–₹500+), and local PVC copies cannot be offered as official Vehicle RC smart cards.',
    howCscDostAssists:
      'As an independent facilitation desk, CSC Dost never issues unauthorized PVC Vehicle RC cards as official replacements. We help Jammu & Kashmir vehicle owners set up their legally valid live RC in DigiLocker/mParivahan (₹0) or prepare Police e-FIR, insurance, PUC, and Form 26 documents for official Parivahan Vahan Duplicate RC filing.',
    extraFaqs: [
      {
        question: 'Is a DigiLocker or mParivahan Vehicle RC legally valid during traffic checks in J&K?',
        answer: 'Yes. Under CMVR Rule 139 and Section 4 of the IT Act 2000, live electronic RC records displayed inside DigiLocker or mParivahan are legally valid across India, whereas plain screenshots or local PVC prints are not officially valid.',
      },
    ],
  },
  'ca-voter-pvc': {
    name: 'Voter ID e-EPIC Download & Form 8 Replacement Assistance',
    description:
      'Independent assistance for OTP-verified e-EPIC PDF downloads (₹0 official) and Form 8 replacement Voter ID applications strictly via the official Election Commission of India portal (voters.eci.gov.in).',
    price: '₹99',
    totalCustomerPrice: '₹99',
    officialFee: '₹0 (Official ECI e-EPIC download & Form 8 replacement request on voters.eci.gov.in)',
    estimatedTime: 'Same-day e-EPIC PDF download (with registered mobile OTP); 15–30 days for official ECI Form 8 replacement card',
    officialUrl: 'https://voters.eci.gov.in/',
    evidenceSource: 'Election Commission of India Voters Service Portal (voters.eci.gov.in)',
    isFreeOfficialPortal: true,
    complianceReviewRequired: true,
    complianceNote:
      'Original title claimed "Without OTP" and PVC smart card issuance, whereas official ECI e-EPIC download strictly requires registered mobile OTP (or Form 8 mobile linking + e-KYC) and official PVC EPIC cards are issued exclusively by ECI — held noindex pending compliance review.',
    checkoutBlocked: true,
    checkoutBlockReason:
      'Online payment is paused pending compliance confirmation of lawful OTP-verified e-EPIC / Form 8 guidance only (no OTP bypass, no unauthorized PVC card issuance). Voters can download e-EPIC free (₹0) directly on voters.eci.gov.in.',
    priceConflictNote:
      'Compliance & Free Portal Review: Official ECI e-EPIC download is ₹0 and OTP is legally mandatory. Confirm scope and ₹99 assistance fee (compare with csc-voter at ₹9) before enabling.',
    howCscDostAssists:
      'CSC Dost is an independent assistance desk and strictly follows Election Commission of India verification rules—we never bypass OTPs or claim to issue official ECI PVC cards. We help J&K voters search electoral rolls, complete authorised OTP-verified e-EPIC retrieval, or file Form 8 for official ECI replacement delivery.',
  },
  'ca-ration-rice-pvc': {
    name: 'AP Rice Card & Telangana Food Security Card Digital Download Help',
    description:
      'Independent portal guidance for checking Andhra Pradesh Rice Card and Telangana Food Security Card (FSC) digital status on official State Civil Supplies / NFSA portals (₹0 official).',
    price: '₹99',
    totalCustomerPrice: '₹99',
    officialFee: '₹0 (Official NFSA & Telangana ePDS / AP Civil Supplies digital status lookup is free)',
    estimatedTime: 'Same-day digital status lookup (subject to state portal availability & Aadhaar/OTP verification)',
    officialUrl: 'https://nfsa.gov.in/',
    evidenceSource: 'NFSA Portal (nfsa.gov.in) & Telangana Civil Supplies ePDS Portal (epds.telangana.gov.in)',
    isFreeOfficialPortal: true,
    complianceReviewRequired: true,
    complianceNote:
      'Official AP Rice Card and Telangana Food Security Card digital lookup is free (₹0) on state Civil Supplies / NFSA portals. Private local PVC printing is not official state smart-card issuance — held noindex pending compliance review.',
    checkoutBlocked: true,
    checkoutBlockReason:
      'Online payment is paused pending compliance review of unauthorized smart-card printing claims and out-of-state Civil Supplies scope. Check official status free (₹0) via nfsa.gov.in or state ePDS portals.',
    priceConflictNote:
      'Free Portal & Compliance Review: Official NFSA / State ePDS lookup is ₹0; unauthorized smart-card printing claims have been removed and scope requires admin confirmation.',
    howCscDostAssists:
      'As an independent portal assistance desk, CSC Dost does not issue official AP Rice Cards or Telangana Food Security smart cards. We guide residents in checking official digital records on NFSA and respective State Civil Supplies portals (such as epds.telangana.gov.in) for reference.',
    extraFaqs: [
      {
        question: 'Does CSC Dost issue new AP Rice Cards or Telangana Ration Cards?',
        answer: 'No. New card issuance and smart cards are managed exclusively by the respective State Civil Supplies Department; CSC Dost only provides general portal lookup guidance.',
      },
    ],
  },
  'ca-agri-stack': {
    name: 'J&K AgriStack Farmer ID Registration & Download Assistance',
    description:
      'Independent assistance for Jammu & Kashmir farmers checking phased AgriStack Farmer Registry eligibility and Aadhaar-land record linkage via the official J&K Farmer Registry portal (jkfr.agristack.gov.in).',
    price: '₹70',
    totalCustomerPrice: '₹70',
    officialFee: '₹0 (Official J&K AgriStack Farmer Registry is free)',
    estimatedTime: 'Same day to 3 working days (subject to J&K tehsil land-record integration & revenue verification)',
    officialUrl: 'https://jkfr.agristack.gov.in/',
    evidenceSource: 'Digital Agriculture Mission AgriStack & J&K Farmer Registry (agristack.gov.in / jkfr.agristack.gov.in)',
    isFreeOfficialPortal: true,
    officialVerificationPending: true,
    officialVerificationNote:
      'J&K AgriStack Farmer Registry (jkfr.agristack.gov.in) is officially free (₹0) with phased district/tehsil land-record rollout. Removed misleading "Smart Card" claim — held noindex pending admin confirmation of local J&K operational availability and paid-assistance rules.',
    checkoutBlocked: true,
    checkoutBlockReason:
      'Online payment is paused while J&K AgriStack district rollout and free-portal assistance policies are confirmed. Farmers can check eligibility directly for ₹0 at jkfr.agristack.gov.in.',
    priceConflictNote:
      'Free Official Portal & Scope Hold: Official J&K Farmer Registry registration is ₹0 on jkfr.agristack.gov.in; verify local tehsil availability and confirm ₹70 optional assistance fee before enabling.',
    howCscDostAssists:
      'Official AgriStack Farmer ID registration is free (₹0) via jkfr.agristack.gov.in / agristack.gov.in. CSC Dost acts as an independent assistance desk helping J&K farmers verify tehsil land-record coverage, match Khasra/Jamabandi details, and download their digital Farmer ID once approved.',
    extraFaqs: [
      {
        question: 'Is AgriStack Farmer ID active across all districts of Jammu & Kashmir?',
        answer: 'Coverage expands in phases as J&K digitized land records integrate with jkfr.agristack.gov.in. Our desk verifies your tehsil availability on the official portal before initiating any assistance.',
      },
    ],
  },
  'ca-epan-download': {
    name: 'e-PAN Allotment & Digital Download Assistance',
    description:
      'Independent assistance for first-time Income Tax e-PAN allotment (₹0 official) or authorised Protean/UTIITSL e-PAN PDF download using the applicant’s own Aadhaar OTP.',
    price: '₹199',
    totalCustomerPrice: '₹199',
    officialFee:
      '₹0 for Income Tax first-time Instant e-PAN allotment (and recent e-PAN within 30 days); ₹8.26 for older Protean/NSDL e-PAN PDF download',
    estimatedTime: 'Typically 10 minutes to 24 hours after applicant’s own Aadhaar OTP verification on official portal',
    officialUrl: 'https://www.incometax.gov.in/iec/foportal/help/all-topics/e-filing-services/instant-e-pan',
    evidenceSource: 'Income Tax India Instant e-PAN Portal (incometax.gov.in, ₹0) & Protean e-PAN Download Schedule (₹8.26)',
    isFreeOfficialPortal: true,
    complianceReviewRequired: true,
    complianceNote:
      'Original title promised "Instant Download & Search". Income Tax Instant e-PAN is free (₹0) strictly for first-time individual applicants without an existing PAN, and Protean e-PAN PDF download costs ₹8.26. Charging ₹199 for a ₹0/₹8.26 digital download requires explicit admin compliance and pricing review — held noindex.',
    checkoutBlocked: true,
    checkoutBlockReason:
      'Online payment (₹199) is paused pending admin compliance review because official Income Tax e-PAN is free (₹0) and Protean e-PAN download costs ₹8.26. Eligible applicants can use incometax.gov.in directly at ₹0.',
    priceConflictNote:
      'High Fee Gap / Compliance Review: Official Income Tax Instant e-PAN is ₹0 and Protean e-PAN download is ₹8.26, whereas listed customer price is ₹199 (same as physical PAN application csc-pan). Admin must confirm pricing and scope.',
    howCscDostAssists:
      'Downloading or applying for an Aadhaar-based e-PAN on incometax.gov.in is free (₹0) for eligible self-service users, and Protean e-PAN PDF retrieval costs ₹8.26. As an independent desk, CSC Dost strictly assists applicants using their own Aadhaar OTP without offering unauthorized third-party PAN searches.',
    extraFaqs: [
      {
        question: 'Can I download an NSDL or UTIITSL PAN card through the free Instant e-PAN link?',
        answer: 'No. The free Income Tax Instant e-PAN download works only for PANs originally issued through the Income Tax e-PAN facility; Protean/NSDL or UTIITSL PAN holders must use their original issuer’s e-PAN download portal (₹8.26 after 30 days).',
      },
    ],
  },
  'ca-nsdl-instant-pan': {
    name: 'Protean (NSDL) PAN Application & Correction Assistance',
    description:
      'Independent assistance for submitting new PAN (Form 49A) or PAN correction requests through authorised Protean (formerly NSDL) / UTIITSL channels with document matching and receipt tracking.',
    price: '₹250',
    totalCustomerPrice: '₹250',
    officialFee: '₹107 (Physical + e-PAN, India dispatch via Protean/UTIITSL; ₹72 e-PAN only)',
    estimatedTime: '2–72 hours for eligible e-KYC e-PAN; 7–15 working days for PAN corrections and physical card dispatch',
    officialUrl: 'https://www.proteantech.in/',
    evidenceSource: 'Protean eGov (formerly NSDL) Official PAN Portal & Fee Schedule (proteantech.in, ₹107/₹72)',
    howCscDostAssists:
      'CSC Dost operates as an independent facilitation centre helping J&K applicants submit new PAN or correction requests through authorised Protean (formerly NSDL) / UTIITSL channels. Your ₹250 final customer price already includes applicable government PAN filing fees (₹107 physical + e-PAN)—never added twice—plus status tracking and PDF delivery.',
  },
  'ca-lost-pan-find': {
    name: 'Lost PAN Recovery Guidance & Official Reprint Filing',
    description:
      'Independent guidance for recovering your own forgotten PAN via authorised Income Tax Department channels (₹0) and filing an official Protean/UTIITSL PAN Reprint (₹50 India dispatch).',
    price: '₹199',
    totalCustomerPrice: '₹199',
    officialFee: '₹50 (Official Protean/UTIITSL PAN Reprint India dispatch fee; ₹0 for own-record lookup on Income Tax portal)',
    officialUrl: 'https://www.incometax.gov.in/iec/foportal/',
    evidenceSource: 'Income Tax e-Filing Portal (incometax.gov.in) & Protean/UTIITSL Reprint Fee Schedule (₹50)',
    complianceReviewRequired: true,
    complianceNote:
      'Original title promised "Missing / Lost PAN Card Finder (Aadhaar Based)". No lawful private third-party Aadhaar-to-PAN finder exists; recovery requires authorised applicant verification via Income Tax e-Filing / helpline (₹0) and official reprint via Protean/UTIITSL (₹50) with applicant OTP — held noindex pending compliance review.',
    checkoutBlocked: true,
    checkoutBlockReason:
      'Online payment is paused because private third-party Aadhaar-to-PAN lookup is not permitted. Recover your own PAN free via incometax.gov.in or order an official ₹50 reprint directly via Protean/UTIITSL using your own OTP.',
    priceConflictNote:
      'Compliance Review: No third-party Aadhaar-to-PAN lookup may be offered. Official Protean/UTIITSL PAN reprint is ₹50 (₹199 = ₹50 official fee + ₹149 assistance); confirm reprint-only scope before enabling.',
    howCscDostAssists:
      'CSC Dost is an independent facilitation desk that strictly follows authorised Income Tax Department recovery channels—we never offer unauthorized Aadhaar-only third-party PAN searches. We guide applicants through verifying their own PAN record on incometax.gov.in and ordering an official ₹50 Protean/UTIITSL physical reprint using their own OTP.',
    extraFaqs: [
      {
        question: 'Should I apply for a new PAN card if I forgot my old PAN number?',
        answer: 'Never apply for a second PAN. Under Section 139A of the Income Tax Act, holding two PANs attracts a ₹10,000 penalty; always recover your original PAN number through Income Tax channels and request an official ₹50 reprint.',
      },
    ],
  },
  'ca-voter-mobile-link': {
    description:
      'Independent assistance for submitting official ECI Form 8 on voters.eci.gov.in (₹0 government fee) to link or update your active mobile number with your EPIC record for OTP-verified e-EPIC access.',
    price: '₹99',
    totalCustomerPrice: '₹99',
    officialFee: '₹0 (Official ECI Form 8 mobile update is free)',
    officialUrl: 'https://voters.eci.gov.in/',
    evidenceSource: 'Election Commission of India Voters Service Portal Form 8 (voters.eci.gov.in)',
    isFreeOfficialPortal: true,
    howCscDostAssists:
      'Updating your mobile number in the electoral roll via Form 8 on voters.eci.gov.in is free (₹0). CSC Dost serves as an independent facilitation desk helping J&K voters avoid the common mistake of only editing portal login details—ensuring Form 8 properly links your active mobile to your EPIC record for ₹99 total customer price.',
    extraFaqs: [
      {
        question: 'How long does it take before I can download e-EPIC after linking my mobile via Form 8?',
        answer: 'Once Form 8 mobile linking is accepted by the ERO on voters.eci.gov.in (typically within 7–15 days, or sooner in auto-verified cases), your EPIC becomes eligible for OTP-verified e-EPIC download.',
      },
    ],
  },
  'ca-gst-registration': {
    price: '₹599',
    totalCustomerPrice: '₹599',
    officialFee: '₹0 (Official GST portal registration is free)',
    officialUrl: 'https://www.gst.gov.in/',
    evidenceSource: 'Goods and Services Tax Network Official Portal (gst.gov.in)',
    isFreeOfficialPortal: true,
    howCscDostAssists:
      'Official GST registration on gst.gov.in carries ₹0 government fee. As an independent private assistance provider, CSC Dost helps Jammu & Kashmir proprietors, shopkeepers, and startups match PAN legal names, format rent/electricity address proofs, complete Aadhaar authentication, and track ARN approval for ₹599 total customer price.',
    extraFaqs: [
      {
        question: 'Is Aadhaar authentication mandatory for faster J&K GST registration approval?',
        answer: 'Yes. Completing Aadhaar e-KYC authentication via the official GST portal link typically speeds up ARN verification and reduces the chance of pre-registration physical premises inspection.',
      },
    ],
  },
  'ca-dsc-class3': {
    price: '₹2,500',
    totalCustomerPrice: '₹2,500',
    officialUrl: 'https://www.cca.gov.in/CAServicesPublic.html',
    evidenceSource: 'Controller of Certifying Authorities Licensed CA Directory (cca.gov.in)',
    officialVerificationPending: true,
    officialVerificationNote:
      'Class 3 DSC charges depend on the CCA-licensed Certifying Authority, validity (2-year vs. 3-year), signing/encryption combo, and cryptographic USB token. Also duplicates biz-dsc (₹2,500) — held noindex pending tariff and consolidation review.',
    checkoutBlocked: true,
    checkoutBlockReason:
      'Online fixed ₹2,500 checkout is paused pending confirmation of the exact CCA-licensed Certifying Authority tariff and consolidation with duplicate listing biz-dsc.',
    priceConflictNote:
      'Tariff & Duplicate Overlap: Licensed CA tariffs vary by validity, combo profile, and FIPS USB token, and this listing duplicates biz-dsc at ₹2,500.',
    howCscDostAssists:
      'CSC Dost assists J&K e-Procurement bidders (jktenders.gov.in), GST signatories, and MCA directors as an independent facilitation desk. We coordinate KYC and video verification with a CCA-licensed Certifying Authority while ensuring the subscriber retains sole control of the private key and token PIN.',
    extraFaqs: [
      {
        question: 'Do J&K e-Tendering contractors need Signing Only or Signing + Encryption Class 3 DSC?',
        answer: 'Most tenders on jktenders.gov.in and GeM require a Class 3 Combo (Signing + Encryption) DSC stored on a FIPS-compliant USB token. Confirm the tender requirement before ordering.',
      },
    ],
  },
  'ca-tn-birth-cert': {
    name: 'Tamil Nadu Birth Certificate Online Download Assistance',
    description:
      'Independent assistance for locating and downloading digitized Tamil Nadu Civil Registration System (CRS) birth certificates from the free official portal crstn.org/birth_death_tn/.',
    price: '₹49',
    totalCustomerPrice: '₹49',
    officialFee: '₹0 (Official Tamil Nadu CRS portal digital download is free)',
    estimatedTime: 'Same-day download for digitized CRS Tamil Nadu records (non-digitized entries require local body update)',
    officialUrl: 'https://crstn.org/birth_death_tn/',
    evidenceSource: 'Tamil Nadu Civil Registration System Official Portal (crstn.org/birth_death_tn/)',
    isFreeOfficialPortal: true,
    howCscDostAssists:
      'Digital Tamil Nadu birth certificates registered under CRS can be downloaded free (₹0) directly from crstn.org/birth_death_tn/. As an independent desk, CSC Dost assists applicants living in J&K or outside Tamil Nadu with district/municipality lookup, QR verification, and clean PDF download for ₹49 total customer price.',
    extraFaqs: [
      {
        question: 'What if the birth occurred in Chennai Corporation or before online CRS digitisation?',
        answer: 'Greater Chennai Corporation maintains its own municipal birth portal, and older pre-digitisation records may require applying to the concerned Tamil Nadu local registrar before online download becomes available.',
      },
    ],
  },

  // 6. J&K STATE E-SERVICES (23)
  'jk-domicile-cert': {
    price: '₹150',
    totalCustomerPrice: '₹150',
    officialUrl: 'https://jansugam.jk.gov.in/',
    evidenceSource: 'J&K JanSugam / e-UNNAT Portal & J&K Domicile Rules (jansugam.jk.gov.in)',
    howCscDostAssists:
      'CSC Dost operates as an independent facilitation centre in Jammu & Kashmir assisting citizens with online J&K Domicile Certificate applications on JanSugam / e-UNNAT. Our ₹150 all-inclusive customer price covers PRC/Ration Card/school proof verification, clean PDF compilation, and Tehsildar status tracking—never charging government fees twice.',
  },
  'jk-rba-cert': {
    price: '₹150',
    totalCustomerPrice: '₹150',
    estimatedTime: '15 days excluding government holidays for the listed JanSugam route',
    officialUrl: 'https://jansugam.jk.gov.in/getServiceDesc.html?serviceId=19120001',
    evidenceSource: 'J&K JanSugam Service #19120001 (jansugam.jk.gov.in) & J&K Reservation Rules',
    howCscDostAssists:
      'As an independent J&K facilitation desk, CSC Dost verifies your notified Backward Area village status, checks 15-year residence and annual family income proofs, prepares your JanSugam RBA application cleanly, and tracks Patwari/Tehsildar verification for ₹150 final customer price (inclusive of applicable portal fees).',
  },
  'jk-obc-cert': {
    price: '₹150',
    totalCustomerPrice: '₹150',
    officialUrl: 'https://jansugam.jk.gov.in/',
    evidenceSource: 'J&K JanSugam Portal (jansugam.jk.gov.in) & J&K Reservation Rules',
    howCscDostAssists:
      'CSC Dost independently assists Jammu & Kashmir candidates in distinguishing J&K UT OBC/OSC formats from Central OBC Non-Creamy Layer formats, compiling income and community proofs, and filing accurately on JanSugam for ₹150 all-inclusive customer price (no duplicate government fees).',
  },
  'jk-st-cert': {
    price: '₹150',
    totalCustomerPrice: '₹150',
    officialUrl: 'https://jansugam.jk.gov.in/getServiceDesc.html?serviceId=23000002',
    evidenceSource: 'J&K JanSugam Service #23000002 (jansugam.jk.gov.in) & J&K Reservation Rules',
    howCscDostAssists:
      'As an independent J&K facilitation centre, CSC Dost helps members of notified Scheduled Tribes prepare Domicile, ancestral revenue/PRC lineage proofs, and accurate JanSugam submissions for ₹150 final customer price (inclusive of portal fee), reducing Tehsil verification returns.',
    extraFaqs: [
      {
        question: 'Are newly notified J&K Scheduled Tribe categories handled under a separate JanSugam option?',
        answer: 'Yes. Always select the exact ST category matching the latest J&K UT notification and your recruitment/admission requirement so the Tehsildar issues the legally valid format.',
      },
    ],
  },
  'jk-sc-cert': {
    price: '₹150',
    totalCustomerPrice: '₹150',
    estimatedTime: '15 days excluding government holidays for the listed JanSugam route',
    officialUrl: 'https://jansugam.jk.gov.in/getServiceDesc.html?serviceId=18190019',
    evidenceSource: 'J&K JanSugam Service #18190019 (jansugam.jk.gov.in) & J&K PSGA Schedule',
    howCscDostAssists:
      'CSC Dost operates independently to help eligible Scheduled Caste citizens in Jammu & Kashmir compile Domicile and ancestral caste evidence, verify exact spelling against the J&K statutory SC schedule, and file cleanly on JanSugam for ₹150 all-inclusive customer price.',
    extraInstruction:
      'For JKSSB, JKPSC, and J&K BOPEE admissions, ensure your Scheduled Caste certificate carries the QR-verifiable digital signature of the jurisdictional Tehsildar on JanSugam.',
    extraFaqs: [
      {
        question: 'What is the official J&K PSGA processing timeline for an SC Certificate on JanSugam?',
        answer: 'Under the listed JanSugam route, the statutory processing timeline is 15 days excluding government holidays, subject to timely Patwari and Tehsildar field verification.',
      },
    ],
  },
  'jk-alc-ib-cert': {
    price: '₹149',
    totalCustomerPrice: '₹149',
    estimatedTime: '15 days excluding government holidays for the listed JanSugam route (ALC only)',
    officialUrl: 'https://jansugam.jk.gov.in/',
    evidenceSource: 'J&K JanSugam Portal (jansugam.jk.gov.in) & J&K Reservation Rules (ALC/IB)',
    howCscDostAssists:
      'As an independent J&K facilitation desk, CSC Dost helps residents of notified Actual Line of Control (ALC) and International Border (IB) villages select the right border category, organise residence and Patwari proofs, and submit on JanSugam for ₹149 all-inclusive customer price.',
  },
  'jk-pahari-cert': {
    price: '₹150',
    totalCustomerPrice: '₹150',
    officialUrl: 'https://jansugam.jk.gov.in/getServiceDesc.html?serviceId=18510009',
    evidenceSource: 'J&K JanSugam Service #18510009 (jansugam.jk.gov.in) & J&K Reservation Notifications',
    howCscDostAssists:
      'CSC Dost independently assists eligible Jammu & Kashmir applicants covered by the Pahari Ethnic People notification in verifying Domicile, family revenue records, and current certificate wording before submitting on JanSugam for ₹150 final customer price (inclusive of applicable portal fee).',
    extraFaqs: [
      {
        question: 'Should I check the latest J&K Reservation Rules wording before applying for a Pahari certificate?',
        answer: 'Yes. Because reservation notifications and sub-category classifications have been updated in J&K, confirm whether your recruiting agency asks for the updated ST-2 / Pahari Ethnic format before filing.',
      },
    ],
  },
  'jk-ews-cert': {
    price: '₹150',
    totalCustomerPrice: '₹150',
    officialUrl: 'https://jansugam.jk.gov.in/getServiceDesc.html?serviceId=18420005',
    evidenceSource: 'J&K JanSugam Service #18420005 (jansugam.jk.gov.in) & EWS Eligibility Rules',
    howCscDostAssists:
      'As an independent J&K facilitation desk, CSC Dost helps General-category families review the latest financial year income and property limits, compile Income Certificate, Ration Card, and land holding proofs, and submit J&K UT or Central EWS applications on JanSugam for ₹150 all-inclusive customer price.',
  },
  'jk-birth-cert': {
    price: '₹150',
    totalCustomerPrice: '₹150',
    officialUrl: 'https://jansugam.jk.gov.in/',
    evidenceSource: 'J&K JanSugam Portal (jansugam.jk.gov.in) & Registration of Births and Deaths Act',
    howCscDostAssists:
      'CSC Dost acts as an independent digital assistance centre in Jammu & Kashmir helping parents prepare hospital discharge slips, parent Aadhaar matching, delayed-registration affidavits (if beyond 1 year), and child name inclusion applications via JanSugam/CRS for ₹150 final customer price.',
  },
  'jk-death-cert': {
    price: '₹170',
    totalCustomerPrice: '₹170',
    officialUrl: 'https://jansugam.jk.gov.in/',
    evidenceSource: 'J&K JanSugam Portal (jansugam.jk.gov.in) & Registration of Births and Deaths Act',
    howCscDostAssists:
      'During sensitive family paperwork, CSC Dost provides calm, independent filing assistance across Jammu & Kashmir—checking hospital death summaries or Chowkidar reports, verifying the correct Registrar jurisdiction, and applying for a Death Certificate or Non-Availability Certificate via JanSugam/CRS for ₹170 all-inclusive customer price.',
    extraInstruction:
      'Always register the death with the Municipal Committee/Corporation or Rural Block Medical Officer covering the exact place of occurrence, not the deceased’s residential address if they differ.',
  },
  'jk-marriage-cert': {
    price: '₹150',
    totalCustomerPrice: '₹150',
    officialUrl: 'https://jansugam.jk.gov.in/',
    evidenceSource: 'J&K JanSugam Portal (jansugam.jk.gov.in) & Registrar of Marriages Schedule',
    howCscDostAssists:
      'As an independent J&K facilitation desk, CSC Dost helps couples verify Registrar of Marriages jurisdiction, align marriage dates across Nikahnama/wedding proof and Aadhaar cards, prepare witness documents, and submit online registration on JanSugam for ₹150 final customer price.',
    extraFaqs: [
      {
        question: 'Do both spouses and witnesses need to appear before the J&K Registrar of Marriages?',
        answer: 'Yes. Even after online submission on JanSugam, the Registrar schedules an in-person verification date where bride, groom, and witnesses present original IDs and sign the statutory register.',
      },
    ],
  },
  'jk-character-cert': {
    price: '₹150',
    totalCustomerPrice: '₹150',
    officialUrl: 'https://jansugam.jk.gov.in/getServiceDesc.html?serviceId=18360008',
    evidenceSource: 'J&K JanSugam Service #18360008 (jansugam.jk.gov.in)',
    howCscDostAssists:
      'CSC Dost independently assists Jammu & Kashmir students and job applicants in confirming whether their institution needs a Tehsildar Character Certificate (JanSugam) or a separate J&K Police Clearance Certificate (PCC), scanning proofs cleanly, and filing online for ₹150 final customer price.',
    extraInstruction:
      'Check the exact validity period required by your college, bank, or recruiting board—most J&K institutions accept Tehsildar Character Certificates issued within the past 6 months.',
    extraFaqs: [
      {
        question: 'Is a Tehsildar Character Certificate valid when an employer asks for Police Verification?',
        answer: 'No. A Tehsildar Character Certificate attests local conduct through Revenue channels, whereas Police Verification/PCC is issued separately by J&K Police (CID/District Police) via JK Police portals.',
      },
      {
        question: 'Do I need a Gazetted Officer or Chowkidar/Numberdar report before applying on JanSugam?',
        answer: 'Many J&K tehsils ask for local Numberdar/Chowkidar or school/college conduct verification during Patwari/Tehsildar scrutiny; attaching a recent conduct proof speeds up online approval.',
      },
    ],
  },
  'jk-dependent-cert': {
    price: '₹150',
    totalCustomerPrice: '₹150',
    estimatedTime: '30 days excluding government holidays for the listed JanSugam route',
    officialUrl: 'https://jansugam.jk.gov.in/getServiceDesc.html?serviceId=18250013',
    evidenceSource: 'J&K JanSugam Service #18250013 (jansugam.jk.gov.in) & J&K PSGA Schedule',
    howCscDostAssists:
      'As an independent facilitation centre in J&K, CSC Dost helps families document legal dependency on a government employee or pensioner, cross-check Ration Card and affidavit entries, and submit on JanSugam for ₹150 all-inclusive customer price.',
    extraInstruction:
      'Ensure the applicant’s name and relationship match the official Ration Card and employee/pensioner service book so Tehsildar field enquiry is not returned for clarification.',
    extraFaqs: [
      {
        question: 'How long does JanSugam take to process a J&K Dependent Certificate?',
        answer: 'The listed JanSugam PSGA timeline is 30 days excluding government holidays, during which the Tehsildar verifies household dependency through Patwari/field enquiry.',
      },
    ],
  },
  'jk-unemployment-cert': {
    price: '₹150',
    totalCustomerPrice: '₹150',
    officialUrl: 'https://jansugam.jk.gov.in/getServiceDesc.html?serviceId=18550010',
    evidenceSource: 'J&K JanSugam Service #18550010 (jansugam.jk.gov.in)',
    howCscDostAssists:
      'CSC Dost independently assists Jammu & Kashmir youth applying for self-employment subsidies or scheme benefits by preparing qualification marksheets, self-declaration affidavits, and accurate JanSugam Unemployment Certificate filings for ₹150 final customer price.',
    extraInstruction:
      'Attach your latest Matriculation/Graduation marksheet along with an attested self-declaration stating you are not drawing a regular government or semi-government salary, and confirm your current J&K Tehsil jurisdiction before submitting on JanSugam.',
    extraFaqs: [
      {
        question: 'Is a Tehsildar Unemployment Certificate the same as J&K Employment Exchange registration?',
        answer: 'No. Employment Exchange registration is done on jakemp.nic.in for job-seeker cards, whereas an Unemployment Certificate from the Tehsildar on JanSugam certifies non-government-employment status for loans and welfare schemes.',
      },
      {
        question: 'Can married applicants in J&K apply for an Unemployment Certificate under their own Aadhaar?',
        answer: 'Yes. Provide your updated Ration Card or Domicile Certificate reflecting your current Tehsil jurisdiction so the Patwari can complete local verification cleanly.',
      },
    ],
  },
  'jk-senior-citizen': {
    price: '₹150',
    totalCustomerPrice: '₹150',
    officialUrl: 'https://jansugam.jk.gov.in/',
    evidenceSource: 'J&K JanSugam Portal (jansugam.jk.gov.in) & Social Welfare Eligibility Rules',
    howCscDostAssists:
      'As an independent facilitation desk, CSC Dost helps elderly Jammu & Kashmir residents verify exact age eligibility (60+ Senior Citizen or 80+ Super Senior Citizen), scan DOB and address records clearly, and file online via JanSugam for ₹150 all-inclusive customer price.',
    extraFaqs: [
      {
        question: 'Where is a J&K Senior Citizen Certificate most commonly accepted?',
        answer: 'It is used for state social welfare pension eligibility, hospital priority queues, municipal concessions, and institutional senior-citizen verification alongside Aadhaar.',
      },
    ],
  },
  'jk-pension-isss': {
    price: '₹150',
    totalCustomerPrice: '₹150',
    officialFee: '₹0 (Official J&K Social Welfare JK-ISSS & NSAP application is free)',
    officialUrl: 'https://jansugam.jk.gov.in/',
    evidenceSource: 'J&K Social Welfare Department & JanSugam Portal (jansugam.jk.gov.in)',
    isFreeOfficialPortal: true,
    howCscDostAssists:
      'Applying for J&K Integrated Social Security Scheme (JK-ISSS) and NSAP Old Age, Widow, or Disability pensions on JanSugam is officially free (₹0). CSC Dost provides independent doorstep/counter assistance verifying DBT Aadhaar-seeded bank accounts, age/UDID proofs, and submitting complete files for ₹150 total customer price.',
  },
  'jk-ladli-beti': {
    price: '₹150',
    totalCustomerPrice: '₹150',
    officialFee: '₹0 (Official J&K Social Welfare Ladli Beti & Marriage Assistance schemes are free)',
    officialUrl: 'https://jansugam.jk.gov.in/',
    evidenceSource: 'J&K Social Welfare Department & JanSugam Portal (jansugam.jk.gov.in)',
    isFreeOfficialPortal: true,
    howCscDostAssists:
      'Official J&K Social Welfare applications for Ladli Beti and State Marriage Assistance Scheme (SMAS) carry ₹0 government fee. As an independent facilitation desk, CSC Dost helps families verify income ceilings, birth/marriage dates, and bank account seeding on JanSugam for ₹150 total customer price.',
  },
  'jk-assistive-aids': {
    price: '₹150',
    totalCustomerPrice: '₹150',
    officialFee: '₹0 (Official J&K Social Welfare assistive device application is free)',
    officialUrl: 'https://jansugam.jk.gov.in/',
    evidenceSource: 'J&K Social Welfare Department & JanSugam Portal (jansugam.jk.gov.in)',
    isFreeOfficialPortal: true,
    howCscDostAssists:
      'Applying for motorized tricycles, wheelchairs, or hearing aids through J&K Social Welfare is officially free (₹0). CSC Dost assists specially-abled applicants and families independently by checking UDID disability percentage rules, scanning medical assessments clearly, and submitting on JanSugam for ₹150 total customer price.',
  },
  'jk-horticulture-passbook': {
    price: '₹150',
    totalCustomerPrice: '₹150',
    officialFee: '₹0 (Official HADP / J&K Horticulture Dept. registration is free)',
    officialUrl: 'https://jansugam.jk.gov.in/',
    evidenceSource: 'J&K Horticulture Department HADP & JanSugam Portal (jansugam.jk.gov.in)',
    isFreeOfficialPortal: true,
    howCscDostAssists:
      'Official J&K Horticulture Department / HADP registration on JanSugam carries ₹0 government fee. For Jammu & Kashmir apple, walnut, and high-density orchard growers, CSC Dost independently assists with separating Horticulture Passbook requests from High-Density Plantation booking, matching Khasra/Fard land areas, and filing cleanly on JanSugam for ₹150 final customer price.',
    extraFaqs: [
      {
        question: 'Can tenant farmers apply for a J&K High-Density Orchard subsidy without land Fard?',
        answer: 'Official J&K Horticulture Department guidelines require valid land title/Jamabandi or authorised revenue proof matching the Khasra plot where the orchard is planted.',
      },
    ],
  },
  'jk-trade-license': {
    price: '₹99',
    totalCustomerPrice: '₹99',
    officialFee:
      'Varies by shop carpet area, trade risk category, sanitation cess, and SMC/JMC/ULB annual tariff schedule (typically ₹500–₹5,000+/yr)',
    officialUrl: 'https://jansugam.jk.gov.in/',
    evidenceSource: 'SMC / JMC & J&K Urban Local Bodies Municipal Trade Licence Schedules (jansugam.jk.gov.in)',
    officialVerificationPending: true,
    officialVerificationNote:
      'Municipal Trade Licence statutory fees (SMC, JMC, and J&K Municipal Councils/Committees) vary significantly by carpet area, trade risk class, and sanitation cesses (often ₹500–₹5,000+/yr). Held noindex pending municipal fee confirmation.',
    checkoutBlocked: true,
    checkoutBlockReason:
      'Online fixed ₹99 checkout is paused because SMC/JMC/Municipal Committee statutory trade licence fees vary by shop area and trade category and cannot be included inside ₹99. Confirm your municipal fee schedule first or apply on jansugam.jk.gov.in.',
    priceConflictNote:
      'Price Conflict: ₹99 covers application preparation only and cannot include statutory SMC/JMC/ULB trade licence tariffs (typically ₹500–₹5,000+/yr).',
    howCscDostAssists:
      'CSC Dost acts as an independent assistance desk for Jammu & Kashmir shopkeepers and traders applying for Fresh Trade Licences or Renewals via JanSugam / Urban Local Bodies. Statutory municipal licence fees depend on your specific trade category, carpet area, and municipality and are paid separately on the official portal.',
  },
  'jk-building-licenses': {
    price: '₹170',
    totalCustomerPrice: '₹170',
    officialFee:
      'Varies by municipal corporation (SMC vs. JMC) and professional empanelment class (Architect / Structural Engineer / Draftsman)',
    officialUrl: 'https://jansugam.jk.gov.in/',
    evidenceSource: 'Srinagar Municipal Corporation (SMC) & Jammu Municipal Corporation (JMC) / JanSugam Portal',
    officialVerificationPending: true,
    officialVerificationNote:
      'SMC and JMC Architect, Engineer, and Draftsman registration/renewal statutory fees vary by municipal corporation and professional class. Held noindex pending municipal schedule confirmation.',
    checkoutBlocked: true,
    checkoutBlockReason:
      'Online fixed ₹170 checkout is paused because SMC/JMC Architect, Engineer, and Draftsman statutory empanelment fees vary by corporation and class and cannot be included inside ₹170. Verify exact corporation fees on jansugam.jk.gov.in.',
    priceConflictNote:
      'Price Conflict: ₹170 covers assisted portal filing only and cannot include statutory SMC/JMC professional licensing/renewal fees.',
    howCscDostAssists:
      'CSC Dost independently assists qualified Architects, Structural Engineers, and Draftsmen in Jammu & Kashmir with organizing COA/degree credentials, experience proofs, and JanSugam submissions to SMC or JMC. Corporation-specific statutory licence fees are confirmed and paid separately on the official portal.',
    extraInstruction:
      'Ensure your Council of Architecture (COA) registration or AICTE-recognised engineering degree and practical experience certificate are active and uploaded in legible PDF format for SMC/JMC scrutiny.',
    extraFaqs: [
      {
        question: 'Can an Architect registered with JMC automatically sign plans inside SMC limits?',
        answer: 'No. Srinagar Municipal Corporation (SMC) and Jammu Municipal Corporation (JMC) maintain separate municipal empanelment licences, so professionals must apply to the corporation covering their project site.',
      },
    ],
  },
  'jk-drone-permission': {
    price: '₹150',
    totalCustomerPrice: '₹150',
    officialFee:
      '₹100 one-time DGCA DigitalSky UIN fee per drone (>245g under Drone Rules 2021); J&K District Magistrate & Police NOC fees/conditions vary by district and security zone',
    officialUrl: 'https://jansugam.jk.gov.in/',
    evidenceSource: 'DGCA Drone Rules 2021 (DigitalSky ₹100 UIN) & J&K District Administration / JanSugam Orders',
    officialVerificationPending: true,
    officialVerificationNote:
      'Under Drone Rules 2021, DGCA DigitalSky UIN costs ₹100, while J&K District Magistrate & Police clearances are mandatory across extensive Red/Yellow security zones and vary by district/event. Held noindex pending scope confirmation.',
    checkoutBlocked: true,
    checkoutBlockReason:
      'Online checkout is paused because drone operations in J&K require strict DGCA DigitalSky UIN compliance plus discretionary District Magistrate and local Police clearance in security-sensitive zones. Verify zone restrictions before paying any fee.',
    priceConflictNote:
      'Scope & Security Hold: DGCA DigitalSky UIN is ₹100 (Drone Rules 2021), while commercial Remote Pilot Certificates, venue permits, and J&K District Magistrate / Police security NOCs vary by district and cannot be guaranteed online.',
    howCscDostAssists:
      'CSC Dost independently helps event organisers and licensed drone operators in Jammu & Kashmir assemble venue maps, schedules, DGCA UIN details, and Police NOC paperwork for District Administration submission via JanSugam, while final airspace and security clearance rests solely with DGCA and District/Police authorities.',
  },
  'jk-mgnrega-jobcard': {
    price: '₹150',
    totalCustomerPrice: '₹150',
    officialFee: '₹0 (Official Gram Panchayat MGNREGA Job Card issuance is free)',
    officialUrl: 'https://www.rural.gov.in/',
    evidenceSource: 'Ministry of Rural Development MGNREGA Portal (rural.gov.in)',
    isFreeOfficialPortal: true,
    howCscDostAssists:
      'Official MGNREGA Job Card registration through your Gram Panchayat is free (₹0). As an independent facilitation desk, CSC Dost helps rural J&K households check existing NREGA job card records, verify Aadhaar-bank DBT seeding, and prepare complete household documentation for ₹150 total customer price.',
    extraFaqs: [
      {
        question: 'Can CSC Dost issue a new MGNREGA Job Card directly online without Gram Panchayat approval?',
        answer: 'No. Verification and approval of rural household Job Cards are legally performed by the local Gram Panchayat / Block Development Office; CSC Dost only helps prepare documents and check online status.',
      },
    ],
  },

  // 7. J&K REVENUE & LAND RECORDS SERVICES (19)
  'rev-jamabandi': {
    price: '₹170',
    totalCustomerPrice: '₹170',
    estimatedTime: '3–7 working days for certified extract (online view available for digitized villages on digitizedlandrecord.jk.gov.in)',
    officialUrl: 'https://digitizedlandrecord.jk.gov.in/',
    evidenceSource: 'J&K Digitized Land Records Portal (digitizedlandrecord.jk.gov.in)',
    howCscDostAssists:
      'As an independent J&K facilitation desk, CSC Dost helps landowners locate their Mauza (Village), Tehsil, Khewat, and Khatauni references on the J&K Digitized Land Records portal and file certified Jamabandi extract requests for ₹170 all-inclusive customer price (never charging government fees twice).',
    extraFaqs: [
      {
        question: 'Is an online print from Aapki Zameen Aapki Nigrani valid for Sub-Registrar property sale?',
        answer: 'Unattested portal prints are useful for reference only. For property registration, bank mortgages, or court submissions in J&K, always obtain a digitally signed or Tehsil-attested certified Jamabandi / Fard.',
      },
    ],
  },
  'rev-fard': {
    price: '₹200',
    totalCustomerPrice: '₹200',
    officialUrl: 'https://digitizedlandrecord.jk.gov.in/',
    evidenceSource: 'J&K Digitized Land Records Portal (digitizedlandrecord.jk.gov.in)',
    howCscDostAssists:
      'CSC Dost independently assists Jammu & Kashmir property sellers and buyers with verifying latest Khewat/Khasra entries, checking pending mutations, and filing certified Fard Intikhab requests via official J&K Revenue channels for ₹200 all-inclusive customer price.',
    extraInstruction:
      'Confirm whether the Sub-Registrar requires a freshly attested Fard Intikhab within its prescribed validity window before scheduling your sale or gift deed registration slot.',
  },
  'rev-girdawari': {
    price: '₹170',
    totalCustomerPrice: '₹170',
    officialUrl: 'https://digitizedlandrecord.jk.gov.in/',
    evidenceSource: 'J&K Digitized Land Records Portal (digitizedlandrecord.jk.gov.in)',
    howCscDostAssists:
      'As an independent facilitation centre in J&K, CSC Dost helps farmers and landowners identify the exact Kharif or Rabi harvest season, Khasra plot number, and Patwari halqa before filing an online Extract of Girdawari request for ₹170 final customer price.',
    extraInstruction:
      'Specify both the exact crop year (e.g., Kharif/Rabi) and the village Mauza so the Patwari extracts the correct seasonal cultivation entry without delay.',
    extraFaqs: [
      {
        question: 'What is the difference between Jamabandi and Girdawari in Jammu & Kashmir?',
        answer: 'Jamabandi is the permanent Record of Rights showing ownership shares, whereas Girdawari is the seasonal crop inspection register recording actual cultivation and physical possession.',
      },
      {
        question: 'Why do J&K farmers frequently need an Extract of Girdawari?',
        answer: 'Certified Girdawari copies are routinely requested for Kisan Credit Card (KCC) crop loans, PMFBY crop-loss compensation claims, horticulture orchard subsidies, and tenancy disputes.',
      },
    ],
  },
  'rev-attestation-mutation': {
    price: '₹170',
    totalCustomerPrice: '₹170',
    estimatedTime: '30 days excluding government holidays for the listed JanSugam route (sale or gift only)',
    officialUrl: 'https://jansugam.jk.gov.in/',
    evidenceSource: 'J&K JanSugam Portal (jansugam.jk.gov.in) & J&K PSGA Revenue Schedule',
    howCscDostAssists:
      'CSC Dost independently helps J&K land buyers and legal heirs match Registered Sale/Gift Deeds or Death Certificates against village Jamabandi shares and submit Attestation of Mutation (Intiqal) requests on JanSugam for ₹170 final customer price, while official attestation is conducted by the Revenue Officer.',
  },
  'rev-copy-mutation': {
    price: '₹170',
    totalCustomerPrice: '₹170',
    officialUrl: 'https://jansugam.jk.gov.in/',
    evidenceSource: 'J&K JanSugam Portal (jansugam.jk.gov.in) & Revenue Archive Schedule',
    howCscDostAssists:
      'As an independent J&K facilitation desk, CSC Dost helps applicants trace exact Mutation (Intiqal) numbers, settlement years, and Tehsil archive details to request certified Copies of Mutation cleanly via JanSugam for ₹170 all-inclusive customer price.',
    extraInstruction:
      'Keep your village Mauza name, Khewat number, and mutation attestation year ready so the Tehsil Record Room can retrieve the exact Urdu/English Intiqal sheet smoothly.',
    extraFaqs: [
      {
        question: 'Can I request a Copy of Mutation if I do not remember the exact Intiqal number?',
        answer: 'Providing the village name, Khewat/Khasra number, approximate year of attestation, and landowner name helps the Patwari/Record Room locate the exact Mutation register entry.',
      },
    ],
  },
  'rev-income-cert': {
    price: '₹150',
    totalCustomerPrice: '₹150',
    estimatedTime: '30 days excluding government holidays for the listed JanSugam route',
    officialUrl: 'https://jansugam.jk.gov.in/getServiceDesc.html?serviceId=18340006',
    evidenceSource: 'J&K JanSugam Service #18340006 (jansugam.jk.gov.in) & J&K PSGA Schedule',
    howCscDostAssists:
      'CSC Dost independently assists Jammu & Kashmir students and families in compiling Ration Card, salary/Chowkidar verification reports, and self-declaration affidavits for Tehsildar Income Certificates on JanSugam at ₹150 all-inclusive customer price (inclusive of applicable portal fees).',
    extraInstruction:
      'For NSP scholarships, EWS, and J&K BOPEE fee waivers, check the current financial year validity period printed on your digitally signed Tehsildar Income Certificate before uploading.',
  },
  'rev-income-dependency': {
    price: '₹150',
    totalCustomerPrice: '₹150',
    estimatedTime: '30 days excluding government holidays for the listed JanSugam route',
    officialUrl: 'https://jansugam.jk.gov.in/getServiceDesc.html?serviceId=19430006',
    evidenceSource: 'J&K JanSugam Service #19430006 (jansugam.jk.gov.in) & J&K PSGA Schedule',
    howCscDostAssists:
      'As an independent J&K facilitation desk, CSC Dost helps applicants pair the family head’s income records with relationship and Ration Card proofs to submit accurate Income Dependency Certificate requests on JanSugam for ₹150 final customer price.',
    extraInstruction:
      'Attach both the dependent’s Aadhaar card, current J&K Ration Card copy, and the family head’s valid income or pension proof from the same financial year so Patwari and Tehsildar verification completes cleanly.',
    extraFaqs: [
      {
        question: 'How does an Income Dependency Certificate differ from a regular Income Certificate in J&K?',
        answer: 'A regular Income Certificate states annual household earnings, while an Income Dependency Certificate specifically certifies that an individual is financially dependent on a named family head for pension, compassionate appointment, or welfare purposes.',
      },
    ],
  },
  'rev-legal-heir': {
    price: '₹150',
    totalCustomerPrice: '₹150',
    officialUrl: 'https://jansugam.jk.gov.in/getServiceDesc.html?serviceId=18240016',
    evidenceSource: 'J&K JanSugam Service #18240016 (jansugam.jk.gov.in)',
    howCscDostAssists:
      'CSC Dost independently helps Jammu & Kashmir families assemble the certified Death Certificate, Aadhaar IDs of all surviving heirs, Shajra Nasab pedigree chart, and notarized affidavit for Tehsildar Legal Heir filing on JanSugam at ₹150 all-inclusive customer price.',
    extraInstruction:
      'List every surviving lawful heir (spouse, sons, daughters, and dependent parents) without omission, as leaving out any heir can invalidate succession claims and cause Patwari rejection.',
  },
  'rev-shajra-nasab': {
    price: '₹150',
    totalCustomerPrice: '₹150',
    officialUrl: 'https://digitizedlandrecord.jk.gov.in/',
    evidenceSource: 'J&K Digitized Land Records Portal (digitizedlandrecord.jk.gov.in)',
    howCscDostAssists:
      'As an independent J&K facilitation centre, CSC Dost helps families verify ancestral parentage spellings across generations and village Khewat entries before filing certified Shajra Nasab (Kursi Nama / Family Tree) requests via J&K Revenue portals for ₹150 final customer price.',
    extraInstruction:
      'Bring an older Jamabandi copy, attested Death Certificate if applicable, or ancestor Khewat number from your village halqa so the Patwari can trace each generation accurately in the revenue pedigree chart.',
    extraFaqs: [
      {
        question: 'Why is Shajra Nasab often required before Legal Heir or Inheritance Mutation in J&K?',
        answer: 'Shajra Nasab officially traces recorded ancestral lineage in village revenue records, helping the Patwari and Tehsildar confirm that no rightful legal heir is omitted during succession.',
      },
    ],
  },
  'rev-aks-masavi': {
    price: '₹170',
    totalCustomerPrice: '₹170',
    officialUrl: 'https://digitizedlandrecord.jk.gov.in/',
    evidenceSource: 'J&K Digitized Land Records Portal (digitizedlandrecord.jk.gov.in)',
    howCscDostAssists:
      'CSC Dost independently assists J&K landowners with identifying village Mauza, settlement year, and Khasra survey boundaries to request certified Aks Masavi / Latha parcel map extracts through J&K Revenue land record services for ₹170 all-inclusive customer price.',
    extraInstruction:
      'Keep your latest Jamabandi or Fard copy handy so the exact Khasra number and neighbouring plot references match the digitised village settlement map.',
    extraFaqs: [
      {
        question: 'When do Jammu & Kashmir landowners need an Aks Masavi / Latha extract?',
        answer: 'Certified village map extracts are commonly required for land demarcation (Nishandehi), building plan approvals, Change of Land Use (CLU), and civil boundary dispute cases.',
      },
    ],
  },
  'rev-field-book': {
    price: '₹170',
    totalCustomerPrice: '₹170',
    officialUrl: 'https://digitizedlandrecord.jk.gov.in/',
    evidenceSource: 'J&K Digitized Land Records Portal (digitizedlandrecord.jk.gov.in)',
    howCscDostAssists:
      'As an independent facilitation desk in Jammu & Kashmir, CSC Dost helps property owners verify their Khasra subdivision and Jamabandi details before filing certified Field Book Extract requests for exact Karam/Gatha plot dimensions at ₹170 final customer price.',
    extraInstruction:
      'Cross-check whether your Khasra number was later subdivided (e.g., min/tatima entries) in recent mutations so the Revenue office extracts the latest parcel dimension sheet.',
    extraFaqs: [
      {
        question: 'What measurement units appear in a traditional J&K Revenue Field Book Extract?',
        answer: 'J&K revenue field books record linear boundaries in Karams (typically 5.5 feet in standard settlements) and area in Kanals, Marlas, and Sirsais matching the village settlement record.',
      },
      {
        question: 'When is a Field Book Extract needed alongside Aks Masavi in J&K?',
        answer: 'Aks Masavi shows the visual shape of the plot on the village map, while the Field Book Extract gives the exact side-by-side linear measurements required during boundary demarcation or court verification.',
      },
    ],
  },
  'rev-chulah-chowkidara': {
    price: '₹170',
    totalCustomerPrice: '₹170',
    officialUrl: 'https://jansugam.jk.gov.in/',
    evidenceSource: 'J&K JanSugam Portal (jansugam.jk.gov.in) & Tehsil Revenue Archive',
    howCscDostAssists:
      'CSC Dost independently helps J&K families locate historical village names, ancestral head-of-household spellings, and Panchayat references to file certified Extract of Chulah / Chowkidara register requests via JanSugam for ₹170 all-inclusive customer price.',
    extraInstruction:
      'Include older family surname or village spelling variants (especially Urdu-to-English transliterations) in your application notes so archive staff locate the household entry cleanly.',
    extraFaqs: [
      {
        question: 'Why is an Extract of Chulah / Chowkidara helpful for older J&K family records?',
        answer: 'Historical Chulah (hearth/household) and Chowkidara registers serve as supplementary village residency evidence when older civil birth or PRC documents are missing.',
      },
    ],
  },
  'rev-land-passbook': {
    price: '₹150',
    totalCustomerPrice: '₹150',
    officialUrl: 'https://digitizedlandrecord.jk.gov.in/',
    evidenceSource: 'J&K Digitized Land Records Portal (digitizedlandrecord.jk.gov.in)',
    howCscDostAssists:
      'As an independent J&K facilitation desk, CSC Dost helps recorded landholders review all Khewat/Khatauni plots linked to their village estate and request an official J&K Land Passbook (Kisan Passbook) for KCC loans and agriculture schemes at ₹150 final customer price.',
    extraInstruction:
      'Verify that your Aadhaar-linked mobile number is active and all joint co-sharer Khewat holdings are listed accurately before submitting your Land Passbook request.',
    extraFaqs: [
      {
        question: 'Can a J&K Land Passbook be generated if my recent land purchase mutation is still pending?',
        answer: 'No. The Land Passbook reflects only attested entries in the updated Jamabandi; ensure your Sale or Inheritance Mutation is attested first so all holdings appear accurately.',
      },
    ],
  },
  'rev-demarcation': {
    price: '₹150',
    totalCustomerPrice: '₹150',
    officialUrl: 'https://digitizedlandrecord.jk.gov.in/',
    evidenceSource: 'J&K Digitized Land Records Portal (digitizedlandrecord.jk.gov.in) & J&K Land Revenue Act',
    howCscDostAssists:
      'CSC Dost independently assists J&K landowners in preparing Jamabandi/Aks Masavi copies, listing adjacent Khasra owners cleanly, and filing official Land Measurement / Demarcation (Nishandehi) applications for ₹150 final customer price, while on-spot measurement is conducted by Revenue field staff.',
  },
  'rev-clu': {
    price: '₹150',
    totalCustomerPrice: '₹150',
    officialFee:
      'Initial application fee plus statutory CLU conversion levy assessed by DC / Development Authority (under J&K Agricultural Land Conversion Regulations & SO 439 formula based on land value, area, FSI & proposed use)',
    officialUrl: 'https://jansugam.jk.gov.in/',
    evidenceSource: 'J&K Development Act 1970 (SO 439) & J&K Agricultural Land Conversion Regulations / JanSugam',
    officialVerificationPending: true,
    officialVerificationNote:
      'J&K Change of Land Use (CLU) statutory conversion fees are calculated by District Collector / Development Authority using land value, plot area, FSI, and proposed residential/commercial use under J&K Land Revenue & SO 439 rules. Held noindex pending fee clarification.',
    checkoutBlocked: true,
    checkoutBlockReason:
      'Online fixed ₹150 checkout is paused because statutory J&K CLU conversion charges (assessed by the Deputy Commissioner / Development Authority) can be substantial and cannot be included inside ₹150. Confirm official assessment rules on jansugam.jk.gov.in first.',
    priceConflictNote:
      'Price Conflict: ₹150 covers initial online filing preparation only and cannot include statutory J&K CLU conversion charges assessed under SO 439 / District Collector order.',
    howCscDostAssists:
      'CSC Dost acts as an independent J&K facilitation desk helping landholders assemble Fard, Aks Masavi site layouts, and departmental NOCs for Change of Land Use (CLU) filing on JanSugam. Statutory conversion charges assessed by the Deputy Commissioner or Development Authority are always paid separately as ordered.',
  },
  'rev-encumbrance-cert': {
    price: '₹150',
    totalCustomerPrice: '₹150',
    officialUrl: 'https://jansugam.jk.gov.in/',
    evidenceSource: 'J&K JanSugam Portal (jansugam.jk.gov.in) & Sub-Registrar Fee Schedule',
    howCscDostAssists:
      'As an independent J&K facilitation desk, CSC Dost helps property buyers and bank loan applicants define the exact Sub-Registrar office, full search period, and Khasra/deed references to apply for an Encumbrance Certificate via JanSugam for ₹150 all-inclusive customer price.',
    extraInstruction:
      'Include any earlier Khasra or Khewat references if the property underwent settlement re-numbering, ensuring no gap appears across the full search period.',
    extraFaqs: [
      {
        question: 'How many years of search history do banks usually ask for in a J&K Encumbrance Certificate?',
        answer: 'Most housing and commercial banks request a 12-year to 15-year continuous Encumbrance Certificate confirming no undisclosed mortgage or registered charge exists on the property.',
      },
      {
        question: 'Does an Encumbrance Certificate guarantee full legal ownership of land in J&K?',
        answer: 'No. An Encumbrance Certificate confirms registered charges or mortgages at the Sub-Registrar office; buyers should always pair it with a current Jamabandi and attested Fard.',
      },
    ],
  },
  'rev-property-cert': {
    price: '₹150',
    totalCustomerPrice: '₹150',
    officialUrl: 'https://jansugam.jk.gov.in/getServiceDesc.html?serviceId=18530001',
    evidenceSource: 'J&K JanSugam Service #18530001 (jansugam.jk.gov.in)',
    howCscDostAssists:
      'CSC Dost independently assists Jammu & Kashmir property owners in distinguishing ownership certification from valuation/solvency requirements, organizing Jamabandi/Fard and valuation papers, and filing online via JanSugam for ₹150 final customer price.',
    extraInstruction:
      'Check whether the receiving bank or court needs circle-rate land valuation from a registered valuer attached to your JanSugam application so the Tehsildar can certify exact asset value.',
    extraFaqs: [
      {
        question: 'Where is a J&K Tehsildar Property Certificate typically required?',
        answer: 'Applicants commonly submit Property Certificates for bank education loans, contractor solvency guarantees, court bail sureties, and visa financial sponsorship proofs.',
      },
      {
        question: 'Can jointly owned ancestral land be included in a Property Certificate application?',
        answer: 'Yes, provided your exact undivided share is reflected in the Jamabandi and co-sharer details are disclosed accurately for Tehsil verification.',
      },
    ],
  },
  'rev-prc-files': {
    price: '₹150',
    totalCustomerPrice: '₹150',
    officialUrl: 'https://jansugam.jk.gov.in/',
    evidenceSource: 'J&K JanSugam Portal (jansugam.jk.gov.in) & District Record Room Archive Rules',
    howCscDostAssists:
      'As an independent J&K facilitation centre, CSC Dost helps applicants trace the original issuing district/tehsil archive and submit certified PRC File retrieval requests via JanSugam for ₹150 final customer price, clearly distinguishing archive retrieval from new J&K Domicile Certificate applications.',
    extraInstruction:
      'Mention the original issuing Deputy Commissioner or Additional Deputy Commissioner office name (prior to district reorganisation if applicable) to help Record Room staff trace old PRC files faster.',
    extraFaqs: [
      {
        question: 'Are fresh Permanent Resident Certificates (PRC) still issued in Jammu & Kashmir?',
        answer: 'No. Fresh PRCs have been replaced by J&K Domicile Certificates; this service strictly retrieves certified archival copies of historically issued PRC files for family or legal reference.',
      },
    ],
  },
  'rev-court-files': {
    price: '₹170',
    totalCustomerPrice: '₹170',
    officialUrl: 'https://enyayasarathi.jk.gov.in/',
    evidenceSource: 'J&K Revenue Court Management Portal e-Nyaya Sarathi (enyayasarathi.jk.gov.in)',
    howCscDostAssists:
      'CSC Dost independently assists authorised litigants and representatives in Jammu & Kashmir with verifying the exact Revenue Court level (Tehsildar, ACR, DC, or Divisional Commissioner), case number, and order date before submitting certified court-file copy requests via e-Nyaya Sarathi / JanSugam for ₹170 final customer price.',
    extraFaqs: [
      {
        question: 'Can any third party request certified copies of a J&K Revenue Court file?',
        answer: 'No. Copying sections restrict access to parties in the suit, their authorised advocates, or applicants who establish lawful interest in the specific case record.',
      },
    ],
  },
};
