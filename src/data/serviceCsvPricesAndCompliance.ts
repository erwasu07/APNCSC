import type { ServiceFaqItem } from './servicesMeta';

export interface ServiceCsvCompliancePatch {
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
  /** True when the official government portal offers ₹0 self-service registration/download. */
  isFreeOfficialPortal?: boolean;
  /** True when paid assistance restrictions or sensitive claims require manual compliance review (held noindex). */
  complianceReviewRequired?: boolean;
  complianceNote?: string;
  /** True when official fee, timeline, or portal scope varies by authority/biller and needs manual verification (held noindex). */
  officialVerificationPending?: boolean;
  officialVerificationNote?: string;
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
    price: '₹99',
    totalCustomerPrice: '₹99',
    officialFee: '₹75 for a separate demographic update at an Aadhaar centre',
    officialUrl: 'https://myaadhaar.uidai.gov.in/',
    complianceReviewRequired: true,
    complianceNote:
      'UIDAI strictly regulates paid Aadhaar demographic/biometric updates outside authorized Aadhaar Seva Kendras (₹75 centre ceiling). CSC Dost provides online myAadhaar guidance and ASK slot booking only — held noindex pending compliance review.',
    howCscDostAssists:
      'CSC Dost operates strictly as an independent guidance and appointment-booking desk, not a UIDAI enrolment agency. For ₹99 total customer price, our staff help J&K residents check accepted UIDAI address proof rules, prepare clear colour scans, or book an authorized Aadhaar Seva Kendra slot while you enter your own OTP personally.',
  },
  'csc-voter': {
    price: '₹9',
    totalCustomerPrice: '₹9',
    officialFee: '₹0 (Official ECI Voters Service Portal is free)',
    officialUrl: 'https://voters.eci.gov.in/',
    isFreeOfficialPortal: true,
    howCscDostAssists:
      'Official Voter ID registration (Form 6) and correction (Form 8) on voters.eci.gov.in are completely free (₹0). As an independent facilitation desk, CSC Dost assists J&K citizens with constituency lookup, photograph cropping, and accurate Form 6/8 submission for a ₹9 all-inclusive convenience fee.',
  },
  'csc-ayushman': {
    price: '₹99',
    totalCustomerPrice: '₹99',
    officialFee: '₹0 (Official PM-JAY & J&K SEHAT registration is free)',
    officialUrl: 'https://beneficiary.nha.gov.in/',
    isFreeOfficialPortal: true,
    howCscDostAssists:
      'Registration under Ayushman Bharat PM-JAY and Jammu & Kashmir SEHAT is officially free (₹0) at government hospitals and beneficiary.nha.gov.in. CSC Dost acts as an independent facilitation desk charging ₹99 total for household verification checks, Aadhaar e-KYC guidance, and downloading your approved Golden Card.',
  },
  'csc-pmkisan': {
    price: '₹99',
    totalCustomerPrice: '₹99',
    officialFee: '₹0 on official PM-KISAN self-service portal',
    officialUrl: 'https://pmkisan.gov.in/',
    isFreeOfficialPortal: true,
    howCscDostAssists:
      'Farmers can self-register and complete OTP e-KYC for free (₹0) on pmkisan.gov.in. As an independent centre serving J&K growers, CSC Dost assists with Khewat/Khatauni land seeding checks, DBT bank status review, and portal troubleshooting for ₹99 total customer price, while official instalment approval rests solely with the Agriculture Department.',
  },
  'csc-eshram': {
    price: '₹50',
    totalCustomerPrice: '₹50',
    officialFee: '₹0 for e-Shram registration',
    officialUrl: 'https://eshram.gov.in/',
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
    officialFee: '₹107 (Physical + e-PAN, India dispatch via NSDL/UTIITSL)',
    officialUrl: 'https://www.incometax.gov.in/iec/foportal/',
    howCscDostAssists:
      'CSC Dost is an independent private facilitation desk helping J&K applicants file fresh Form 49A or PAN correction requests cleanly. Our ₹199 final customer price already includes the ₹107 government PAN dispatch fee—you never pay government charges twice—along with Aadhaar demographic matching and receipt tracking.',
  },
  'csc-passport': {
    price: '₹2,699',
    totalCustomerPrice: '₹2,699',
    officialFee: '₹1,500 (Standard 36-page Adult Fresh/Reissue; Tatkaal/60-page higher per MEA schedule)',
    officialUrl: 'https://www.passportindia.gov.in/',
    howCscDostAssists:
      'CSC Dost operates independently from the Ministry of External Affairs. For ₹2,699 final customer price (inclusive of the ₹1,500 standard 36-page MEA fee—never double-charged), our J&K desk verifies ECNR/matriculation records, fills your Passport Seva application accurately, and schedules your Srinagar or Jammu PSK/POPSK slot.',
  },
  'csc-dl': {
    price: '₹950',
    totalCustomerPrice: '₹950',
    officialUrl: 'https://parivahan.gov.in/',
    officialVerificationPending: true,
    officialVerificationNote:
      'RTO / J&K Transport Department statutory fees vary by licence type (LL, DL, MCWG/LMV, renewal, or transport class). Verify applicable J&K RTO fee schedule before indexing.',
    howCscDostAssists:
      'CSC Dost is an independent facilitation desk assisting Jammu & Kashmir applicants on Parivahan Sarathi with Learner’s Licence, permanent DL slot booking, Form 1/1A preparation, and renewal filing. The ₹950 stated customer price covers standard assisted filing; any extra RTO vehicle-class or late-renewal penalties are confirmed transparently before payment.',
  },
  'csc-utility': {
    price: '₹9',
    totalCustomerPrice: '₹9',
    officialVerificationPending: true,
    officialVerificationNote:
      'Utility billers (JPDCL/KPDCL electricity, PHE water, LPG, telecom, FASTag) use distinct official portals and actual bill amounts are paid separately from the ₹9 facilitation fee. Held noindex pending admin review.',
    howCscDostAssists:
      'As an independent counter in Jammu & Kashmir, CSC Dost helps residents pay JPDCL/KPDCL electricity bills, water dues, LPG bookings, and mobile/DTH recharges via BBPS with printed receipts. The ₹9 customer fee covers our facilitation desk service only; your actual biller invoice amount is separate and verified before payment.',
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
    estimatedTime: 'Instant',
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
    price: '₹50',
    totalCustomerPrice: '₹50',
    officialFee: 'Not applicable to a private service',
    cscCharge: '₹50',
    estimatedTime: '5 Minutes',
    howCscDostAssists:
      'At our private digital counter in Anantnag, J&K, CSC Dost captures, crops, and prints crisp passport-size photographs and portal-ready digital JPEG files for JKSSB, SSC, Passport, and university forms within 5 minutes at a flat ₹50 final customer price.',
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
    isFreeOfficialPortal: true,
    howCscDostAssists:
      'Applying on the National Scholarship Portal (scholarships.gov.in) is free (₹0) for students. CSC Dost serves as an independent assistance centre in J&K helping students complete NSP One-Time Registration (OTR), verify institution AISHE/UDISE codes, match Aadhaar-seeded NPCI bank accounts, and upload bonafide/income proofs cleanly for ₹150 total.',
  },
  'edu-admissions': {
    price: '₹99',
    totalCustomerPrice: '₹99',
    officialVerificationPending: true,
    officialVerificationNote:
      'Official university/board admission portal URLs and registration fees vary across JKBOSE, Kashmir University, Cluster University Srinagar, Jammu University, IGNOU, and CUET. Held noindex pending scope verification.',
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
    officialVerificationPending: true,
    officialVerificationNote:
      'Official portal URLs and examination fees vary across JKSSB, JKPSC, SSC, RRB, NTA, and universities. Held noindex pending scope verification.',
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
    price: '₹150',
    totalCustomerPrice: '₹150',
    officialFee: '₹0 for official Udyam registration',
    officialUrl: 'https://udyamregistration.gov.in/',
    isFreeOfficialPortal: true,
    howCscDostAssists:
      'Official MSME Udyam registration on udyamregistration.gov.in is completely free (₹0) with no government fee. As an independent private assistance provider, CSC Dost helps J&K shopkeepers, artisans, and small businesses verify PAN/Aadhaar alignment, pick accurate NIC activity codes, and download the Udyam certificate for ₹150 total customer price.',
  },
  'biz-gst': {
    price: '₹799',
    totalCustomerPrice: '₹799',
    officialFee: '₹0 (Official GST portal registration & standard return filing have no govt fee; late fees/tax liability separate)',
    officialUrl: 'https://www.gst.gov.in/',
    isFreeOfficialPortal: true,
    howCscDostAssists:
      'The official GST portal (gst.gov.in) charges ₹0 government fee for registration and timely nil/standard returns. CSC Dost operates as an independent private facilitation desk helping Jammu & Kashmir traders prepare address proofs, HSN/SAC details, and return summaries with your figure sign-off for ₹799 total customer price (statutory tax dues or late fees, if any, remain separate).',
  },
  'biz-dsc': {
    price: '₹2,500',
    totalCustomerPrice: '₹2,500',
    officialUrl: 'https://www.cca.gov.in/CAServicesPublic.html',
    officialVerificationPending: true,
    officialVerificationNote:
      'Class 3 Digital Signature Certificate charges vary by licensed Certifying Authority (CCA-approved CAs), validity period (2 or 3 years), signing vs. combo profile, and FIPS USB token inclusion. Held noindex pending tariff confirmation.',
    howCscDostAssists:
      'CSC Dost coordinates independently with CCA-licensed Certifying Authorities to assist J&K contractors, e-Tendering bidders (jktenders.gov.in), and companies with KYC, video verification, and USB token setup. The ₹2,500 final customer price covers standard Class 3 DSC assistance; subscriber private keys always remain under your personal control.',
  },

  // 5. CARDS & SMART CARD SERVICES (14)
  'ca-aadhaar-pvc': {
    price: '₹99',
    totalCustomerPrice: '₹99',
    officialFee: '₹75 per UIDAI PVC order including taxes',
    cscCharge: '₹24',
    estimatedTime: 'Up to 5 working days for handover to India Post, plus delivery time',
    officialUrl: 'https://myaadhaar.uidai.gov.in/',
    howCscDostAssists:
      'Citizens can order an official UIDAI Aadhaar PVC card directly at myaadhaar.uidai.gov.in for ₹75. CSC Dost provides independent assisted ordering for ₹99 final customer price—which already includes the ₹75 UIDAI government fee plus ₹24 assistance charge (never charged twice)—confirming your registered J&K postal address and saving your SRN receipt.',
    extraFaqs: [
      {
        question: 'Does the ₹99 price already include UIDAI’s ₹75 official PVC card fee?',
        answer: 'Yes. ₹99 is your final all-inclusive customer price (₹75 official UIDAI PVC order fee + ₹24 CSC Dost independent assistance charge). You never pay the ₹75 UIDAI fee a second time.',
      },
    ],
  },
  'ca-ayushman-pvc': {
    price: '₹99',
    totalCustomerPrice: '₹99',
    officialFee: '₹0 (Official NHA PM-JAY / J&K SEHAT digital card is free)',
    officialUrl: 'https://beneficiary.nha.gov.in/',
    isFreeOfficialPortal: true,
    complianceReviewRequired: true,
    complianceNote:
      'Official Ayushman Bharat / SEHAT card issuance and PDF download are free (₹0) on beneficiary.nha.gov.in. Local PVC printing is optional private convenience printing only, not official NHA issuance — held noindex pending compliance review.',
    howCscDostAssists:
      'Official Ayushman Bharat PM-JAY and J&K SEHAT cards are free (₹0) to register and download on beneficiary.nha.gov.in. As an independent print and assistance counter, CSC Dost helps verify approved beneficiary status and prints a clear, QR-readable durable pocket copy for ₹99 total customer price, clearly distinguished from official government issuance.',
    extraFaqs: [
      {
        question: 'Is a locally printed Ayushman PVC card required for hospital treatment in J&K?',
        answer: 'No. Hospitals verify your approved Ayushman/SEHAT record digitally using your official PM-JAY ID and Aadhaar. A printed pocket card is only for convenient personal reference.',
      },
    ],
  },
  'ca-dl-pvc': {
    price: '₹99',
    totalCustomerPrice: '₹99',
    officialUrl: 'https://parivahan.gov.in/',
    complianceReviewRequired: true,
    complianceNote:
      'Local smart-card printing must be strictly distinguished from official RTO/Parivahan duplicate Driving Licence issuance (which carries statutory RTO fees). Held noindex pending compliance review.',
    howCscDostAssists:
      'CSC Dost acts as an independent digital assistance and print desk, not an RTO. For ₹99 total customer price, we help J&K drivers retrieve their official digital Driving Licence via Parivahan/DigiLocker and print a handy reference copy, while advising you to apply for an official RTO duplicate if a statutory replacement smart card is legally required.',
    extraFaqs: [
      {
        question: 'Can a local PVC print replace an official RTO-issued smart Driving Licence?',
        answer: 'No. Only the registering RTO via parivahan.gov.in issues an official statutory duplicate Driving Licence; digital copies stored inside DigiLocker or mParivahan are legally valid across India.',
      },
    ],
  },
  'ca-vehicle-rc-pvc': {
    price: '₹99',
    totalCustomerPrice: '₹99',
    officialUrl: 'https://parivahan.gov.in/',
    complianceReviewRequired: true,
    complianceNote:
      'Local PVC printing is a convenience reference print only and must be strictly distinguished from an official Vahan/RTO duplicate Registration Certificate. Held noindex pending compliance review.',
    howCscDostAssists:
      'As an independent facilitation desk, CSC Dost helps Jammu & Kashmir vehicle owners check Vahan records, retrieve official DigiLocker/mParivahan RC copies, and print a durable pocket reference card for ₹99 total customer price. Where an official certified duplicate RC is required by law, we guide you through the official Parivahan RTO duplicate service.',
    extraFaqs: [
      {
        question: 'Is a DigiLocker or mParivahan Vehicle RC legally valid during traffic checks in J&K?',
        answer: 'Yes. Under Motor Vehicles Act IT rules, official electronic RC records displayed in DigiLocker or mParivahan are legally valid, whereas a local PVC print serves only as personal backup.',
      },
    ],
  },
  'ca-voter-pvc': {
    price: '₹99',
    totalCustomerPrice: '₹99',
    officialFee: '₹0 (Official ECI e-EPIC download & EPIC replacement portal)',
    officialUrl: 'https://voters.eci.gov.in/',
    isFreeOfficialPortal: true,
    complianceReviewRequired: true,
    complianceNote:
      'Service title mentions "Without OTP", whereas official ECI e-EPIC download requires mobile verification/OTP and official PVC EPIC cards are issued solely by ECI. Never promise OTP bypass or official PVC issuance — held noindex pending compliance review.',
    howCscDostAssists:
      'CSC Dost is an independent assistance desk and strictly follows Election Commission of India verification rules—we never bypass OTPs or claim to issue official ECI PVC cards. For ₹99 total customer price, we help J&K voters search electoral rolls, complete authorised e-EPIC retrieval, or file Form 8 for official ECI replacement delivery.',
  },
  'ca-ration-rice-pvc': {
    price: '₹99',
    totalCustomerPrice: '₹99',
    officialUrl: 'https://nfsa.gov.in/',
    complianceReviewRequired: true,
    complianceNote:
      'AP Rice Card and Telangana Food Security smart-card printing is a local convenience print only; official issuance and database lookup belong to respective State Civil Supplies portals — held noindex pending compliance review.',
    howCscDostAssists:
      'As an independent print and portal assistance desk, CSC Dost helps migrant workers, students, and families residing in J&K locate their Andhra Pradesh Rice Card or Telangana Ration Card digital record on official Civil Supplies / NFSA portals and print a clear reference card for ₹99 total customer price.',
    extraFaqs: [
      {
        question: 'Does CSC Dost issue new AP Rice Cards or Telangana Ration Cards?',
        answer: 'No. New card issuance is performed exclusively by the respective State Civil Supplies Department; CSC Dost only assists with authorised digital retrieval and local pocket printing.',
      },
    ],
  },
  'ca-agri-stack': {
    price: '₹70',
    totalCustomerPrice: '₹70',
    officialFee: '₹0 (Official State Agri Stack Farmer Registry is free)',
    officialUrl: 'https://agristack.gov.in/',
    isFreeOfficialPortal: true,
    officialVerificationPending: true,
    officialVerificationNote:
      'Agri Stack Farmer ID rollout varies state-by-state and land parcel linkage depends on participating state agriculture registries (including J&K phased adoption). Held noindex pending state-scope confirmation.',
    howCscDostAssists:
      'Official Agri Stack Farmer ID registration and download are free (₹0) in participating states via agristack.gov.in. CSC Dost acts as an independent assistance desk charging ₹70 total customer price to verify state coverage, match Khasra/land registry details, and help farmers retrieve and print their Farmer ID once enabled.',
    extraFaqs: [
      {
        question: 'Is Agri Stack Farmer ID active across all districts of Jammu & Kashmir?',
        answer: 'Coverage expands in phases as state land records integrate with the central Farmer Registry. Our desk verifies your state and tehsil availability on agristack.gov.in before charging any facilitation fee.',
      },
    ],
  },
  'ca-epan-download': {
    price: '₹199',
    totalCustomerPrice: '₹199',
    officialFee: '₹0 for the Income Tax Instant e-PAN service',
    officialUrl: 'https://www.incometax.gov.in/iec/foportal/help/all-topics/e-filing-services/instant-e-pan',
    isFreeOfficialPortal: true,
    howCscDostAssists:
      'Downloading an Aadhaar-based Instant e-PAN on incometax.gov.in is free (₹0) for eligible self-service users. As an independent facilitation desk, CSC Dost assists J&K citizens with portal status lookup, OTP authentication guidance, password-protected PDF unlocking, and clean printout delivery for ₹199 total customer price.',
    extraFaqs: [
      {
        question: 'Can I download an NSDL or UTIITSL PAN card through the free Instant e-PAN link?',
        answer: 'No. The free Income Tax Instant e-PAN download works only for PANs originally issued through the Instant e-PAN facility; NSDL/UTIITSL PAN holders must use their original issuer’s e-PAN download portal.',
      },
    ],
  },
  'ca-nsdl-instant-pan': {
    price: '₹250',
    totalCustomerPrice: '₹250',
    officialFee: '₹107 (Physical + e-PAN via NSDL/UTIITSL; ₹72 e-PAN only)',
    officialUrl: 'https://www.incometax.gov.in/iec/foportal/',
    howCscDostAssists:
      'CSC Dost operates as an independent facilitation centre helping J&K applicants submit paperless e-KYC new PAN or correction requests through authorised Protean NSDL / UTIITSL channels. Your ₹250 final customer price already includes applicable government PAN filing fees—never added twice—plus status tracking and PDF delivery.',
  },
  'ca-lost-pan-find': {
    price: '₹199',
    totalCustomerPrice: '₹199',
    officialFee: '₹50 (Official NSDL/UTIITSL PAN Reprint dispatch fee; ₹0 for own-record lookup on Income Tax portal)',
    officialUrl: 'https://www.incometax.gov.in/iec/foportal/',
    complianceReviewRequired: true,
    complianceNote:
      'Must never promise unauthorized PAN recovery using Aadhaar alone; recovery requires authorised applicant verification via Income Tax e-Filing / NSDL / UTIITSL — held noindex pending compliance review.',
    howCscDostAssists:
      'CSC Dost is an independent facilitation desk that strictly follows authorised Income Tax Department recovery channels—we do not promise Aadhaar-only retrieval without proper applicant verification. For ₹199 final customer price (inclusive of official reprint fee where applicable), we guide you through locating your existing PAN record and ordering an official reprint.',
    extraFaqs: [
      {
        question: 'Should I apply for a new PAN card if I forgot my old PAN number?',
        answer: 'Never apply for a second PAN. Under Section 139A of the Income Tax Act, holding two PANs attracts a ₹10,000 penalty; always recover your original PAN number and request an official reprint.',
      },
    ],
  },
  'ca-voter-mobile-link': {
    price: '₹99',
    totalCustomerPrice: '₹99',
    officialFee: '₹0 (Official ECI Form 8 mobile update is free)',
    officialUrl: 'https://voters.eci.gov.in/',
    isFreeOfficialPortal: true,
    howCscDostAssists:
      'Updating your mobile number in the electoral roll via Form 8 on voters.eci.gov.in is free (₹0). CSC Dost serves as an independent facilitation desk helping J&K voters avoid the common mistake of only editing portal login details—ensuring Form 8 properly links your active mobile to your EPIC record for ₹99 total customer price.',
    extraFaqs: [
      {
        question: 'How long does it take before I can download e-EPIC after linking my mobile via Form 8?',
        answer: 'Once Form 8 mobile linking is accepted by the ERO on voters.eci.gov.in (typically within 7–15 days, or immediately in auto-verified cases), your EPIC becomes eligible for OTP-verified e-EPIC download.',
      },
    ],
  },
  'ca-gst-registration': {
    price: '₹599',
    totalCustomerPrice: '₹599',
    officialFee: '₹0 (Official GST portal registration is free)',
    officialUrl: 'https://www.gst.gov.in/',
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
    officialVerificationPending: true,
    officialVerificationNote:
      'Class 3 DSC charges depend on the licensed Certifying Authority, validity (2-year vs. 3-year), signing/encryption combo, and cryptographic USB token. Held noindex pending tariff verification.',
    howCscDostAssists:
      'CSC Dost assists J&K e-Procurement bidders (jktenders.gov.in), GST signatories, and MCA directors as an independent facilitation desk. For ₹2,500 final customer price, we coordinate KYC and video verification with a CCA-licensed Certifying Authority while ensuring the subscriber retains sole control of the private key and token PIN.',
    extraFaqs: [
      {
        question: 'Do J&K e-Tendering contractors need Signing Only or Signing + Encryption Class 3 DSC?',
        answer: 'Most tenders on jktenders.gov.in and GeM require a Class 3 Combo (Signing + Encryption) DSC stored on a FIPS-compliant USB token. Confirm the tender requirement before ordering.',
      },
    ],
  },
  'ca-tn-birth-cert': {
    price: '₹49',
    totalCustomerPrice: '₹49',
    officialFee: '₹0 (Official Tamil Nadu CRS portal digital download is free)',
    officialUrl: 'https://crstn.org/birth_death_tn/',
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

  // 6. J&K STATE E-SERVICES (22)
  'jk-domicile-cert': {
    price: '₹150',
    totalCustomerPrice: '₹150',
    officialUrl: 'https://jansugam.jk.gov.in/',
    howCscDostAssists:
      'CSC Dost operates as an independent facilitation centre in Jammu & Kashmir assisting citizens with online J&K Domicile Certificate applications on JanSugam / e-UNNAT. Our ₹150 all-inclusive customer price covers PRC/Ration Card/school proof verification, clean PDF compilation, and Tehsildar status tracking—never charging government fees twice.',
  },
  'jk-rba-cert': {
    price: '₹150',
    totalCustomerPrice: '₹150',
    estimatedTime: '15 days excluding government holidays for the listed JanSugam route',
    officialUrl: 'https://jansugam.jk.gov.in/getServiceDesc.html?serviceId=19120001',
    howCscDostAssists:
      'As an independent J&K facilitation desk, CSC Dost verifies your notified Backward Area village status, checks 15-year residence and annual family income proofs, prepares your JanSugam RBA application cleanly, and tracks Patwari/Tehsildar verification for ₹150 final customer price (inclusive of applicable portal fees).',
  },
  'jk-obc-cert': {
    price: '₹150',
    totalCustomerPrice: '₹150',
    officialUrl: 'https://jansugam.jk.gov.in/',
    howCscDostAssists:
      'CSC Dost independently assists Jammu & Kashmir candidates in distinguishing J&K UT OBC/OSC formats from Central OBC Non-Creamy Layer formats, compiling income and community proofs, and filing accurately on JanSugam for ₹150 all-inclusive customer price (no duplicate government fees).',
  },
  'jk-st-cert': {
    price: '₹150',
    totalCustomerPrice: '₹150',
    officialUrl: 'https://jansugam.jk.gov.in/getServiceDesc.html?serviceId=23000002',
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
    howCscDostAssists:
      'As an independent J&K facilitation desk, CSC Dost helps residents of notified Actual Line of Control (ALC) and International Border (IB) villages select the right border category, organise residence and Patwari proofs, and submit on JanSugam for ₹149 all-inclusive customer price.',
  },
  'jk-pahari-cert': {
    price: '₹150',
    totalCustomerPrice: '₹150',
    officialUrl: 'https://jansugam.jk.gov.in/getServiceDesc.html?serviceId=18510009',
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
    howCscDostAssists:
      'As an independent J&K facilitation desk, CSC Dost helps General-category families review the latest financial year income and property limits, compile Income Certificate, Ration Card, and land holding proofs, and submit J&K UT or Central EWS applications on JanSugam for ₹150 all-inclusive customer price.',
  },
  'jk-birth-cert': {
    price: '₹150',
    totalCustomerPrice: '₹150',
    officialUrl: 'https://jansugam.jk.gov.in/',
    howCscDostAssists:
      'CSC Dost acts as an independent digital assistance centre in Jammu & Kashmir helping parents prepare hospital discharge slips, parent Aadhaar matching, delayed-registration affidavits (if beyond 1 year), and child name inclusion applications via JanSugam/CRS for ₹150 final customer price.',
  },
  'jk-death-cert': {
    price: '₹170',
    totalCustomerPrice: '₹170',
    officialUrl: 'https://jansugam.jk.gov.in/',
    howCscDostAssists:
      'During sensitive family paperwork, CSC Dost provides calm, independent filing assistance across Jammu & Kashmir—checking hospital death summaries or Chowkidar reports, verifying the correct Registrar jurisdiction, and applying for a Death Certificate or Non-Availability Certificate via JanSugam/CRS for ₹170 all-inclusive customer price.',
    extraInstruction:
      'Always register the death with the Municipal Committee/Corporation or Rural Block Medical Officer covering the exact place of occurrence, not the deceased’s residential address if they differ.',
  },
  'jk-marriage-cert': {
    price: '₹150',
    totalCustomerPrice: '₹150',
    officialUrl: 'https://jansugam.jk.gov.in/',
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
    isFreeOfficialPortal: true,
    howCscDostAssists:
      'Applying for J&K Integrated Social Security Scheme (JK-ISSS) and NSAP Old Age, Widow, or Disability pensions on JanSugam is officially free (₹0). CSC Dost provides independent doorstep/counter assistance verifying DBT Aadhaar-seeded bank accounts, age/UDID proofs, and submitting complete files for ₹150 total customer price.',
  },
  'jk-ladli-beti': {
    price: '₹150',
    totalCustomerPrice: '₹150',
    officialFee: '₹0 (Official J&K Social Welfare Ladli Beti & Marriage Assistance schemes are free)',
    officialUrl: 'https://jansugam.jk.gov.in/',
    isFreeOfficialPortal: true,
    howCscDostAssists:
      'Official J&K Social Welfare applications for Ladli Beti and State Marriage Assistance Scheme (SMAS) carry ₹0 government fee. As an independent facilitation desk, CSC Dost helps families verify income ceilings, birth/marriage dates, and bank account seeding on JanSugam for ₹150 total customer price.',
  },
  'jk-assistive-aids': {
    price: '₹150',
    totalCustomerPrice: '₹150',
    officialFee: '₹0 (Official J&K Social Welfare assistive device application is free)',
    officialUrl: 'https://jansugam.jk.gov.in/',
    isFreeOfficialPortal: true,
    howCscDostAssists:
      'Applying for motorized tricycles, wheelchairs, or hearing aids through J&K Social Welfare is officially free (₹0). CSC Dost assists specially-abled applicants and families independently by checking UDID disability percentage rules, scanning medical assessments clearly, and submitting on JanSugam for ₹150 total customer price.',
  },
  'jk-horticulture-passbook': {
    price: '₹150',
    totalCustomerPrice: '₹150',
    officialUrl: 'https://jansugam.jk.gov.in/',
    howCscDostAssists:
      'For Jammu & Kashmir apple, walnut, and high-density orchard growers, CSC Dost independently assists with separating Horticulture Passbook requests from High-Density Plantation booking, matching Khasra/Fard land areas, and filing cleanly on JanSugam for ₹150 final customer price.',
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
    officialUrl: 'https://jansugam.jk.gov.in/',
    officialVerificationPending: true,
    officialVerificationNote:
      'Municipal Trade Licence statutory fees (SMC, JMC, and J&K Municipal Councils/Committees) vary significantly by business category and shop size. Verify applicable municipal fee before payment — held noindex.',
    howCscDostAssists:
      'CSC Dost acts as an independent assistance desk for Jammu & Kashmir shopkeepers and traders applying for Fresh Trade Licences or Renewals via JanSugam / Urban Local Bodies. The ₹99 fee covers assisted portal preparation; statutory municipal licence fees depend on your specific trade category and municipality and are confirmed before submission.',
  },
  'jk-building-licenses': {
    price: '₹170',
    totalCustomerPrice: '₹170',
    officialUrl: 'https://jansugam.jk.gov.in/',
    officialVerificationPending: true,
    officialVerificationNote:
      'SMC and JMC Architect, Engineer, and Draftsman registration/renewal statutory fees vary by municipal corporation and professional class. Held noindex pending municipal schedule confirmation.',
    howCscDostAssists:
      'CSC Dost independently assists qualified Architects, Structural Engineers, and Draftsmen in Jammu & Kashmir with organizing COA/degree credentials, experience proofs, and JanSugam submissions to SMC or JMC. The ₹170 listed price covers standard assisted filing; corporation-specific licence fees are confirmed on the official portal.',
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
    officialUrl: 'https://jansugam.jk.gov.in/',
    officialVerificationPending: true,
    officialVerificationNote:
      'District Magistrate permissions for drones, exhibitions, or gatherings involve separate DGCA DigitalSky UIN / Police NOC / venue requirements that vary by district and security zone in J&K. Held noindex pending verification.',
    howCscDostAssists:
      'CSC Dost independently helps event organisers and licensed drone operators in Jammu & Kashmir assemble venue maps, schedules, DGCA UIN details, and Police NOC paperwork for District Administration submission via JanSugam at ₹150 assistance price, while final clearance rests solely with District/Security authorities.',
  },
  'jk-mgnrega-jobcard': {
    price: '₹150',
    totalCustomerPrice: '₹150',
    officialFee: '₹0 (Official Gram Panchayat MGNREGA Job Card issuance is free)',
    officialUrl: 'https://rural.gov.in/',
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
    officialUrl: 'https://digitizedlandrecord.jk.gov.in/',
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
    howCscDostAssists:
      'CSC Dost independently assists Jammu & Kashmir property sellers and buyers with verifying latest Khewat/Khasra entries, checking pending mutations, and filing certified Fard Intikhab requests via official J&K Revenue channels for ₹200 all-inclusive customer price.',
    extraInstruction:
      'Confirm whether the Sub-Registrar requires a freshly attested Fard Intikhab within its prescribed validity window before scheduling your sale or gift deed registration slot.',
  },
  'rev-girdawari': {
    price: '₹170',
    totalCustomerPrice: '₹170',
    officialUrl: 'https://digitizedlandrecord.jk.gov.in/',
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
    howCscDostAssists:
      'CSC Dost independently helps J&K land buyers and legal heirs match Registered Sale/Gift Deeds or Death Certificates against village Jamabandi shares and submit Attestation of Mutation (Intiqal) requests on JanSugam for ₹170 final customer price, while official attestation is conducted by the Revenue Officer.',
  },
  'rev-copy-mutation': {
    price: '₹170',
    totalCustomerPrice: '₹170',
    officialUrl: 'https://jansugam.jk.gov.in/',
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
    howCscDostAssists:
      'CSC Dost independently helps Jammu & Kashmir families assemble the certified Death Certificate, Aadhaar IDs of all surviving heirs, Shajra Nasab pedigree chart, and notarized affidavit for Tehsildar Legal Heir filing on JanSugam at ₹150 all-inclusive customer price.',
    extraInstruction:
      'List every surviving lawful heir (spouse, sons, daughters, and dependent parents) without omission, as leaving out any heir can invalidate succession claims and cause Patwari rejection.',
  },
  'rev-shajra-nasab': {
    price: '₹150',
    totalCustomerPrice: '₹150',
    officialUrl: 'https://digitizedlandrecord.jk.gov.in/',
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
    howCscDostAssists:
      'CSC Dost independently assists J&K landowners in preparing Jamabandi/Aks Masavi copies, listing adjacent Khasra owners cleanly, and filing official Land Measurement / Demarcation (Nishandehi) applications for ₹150 final customer price, while on-spot measurement is conducted by Revenue field staff.',
  },
  'rev-clu': {
    price: '₹150',
    totalCustomerPrice: '₹150',
    officialUrl: 'https://jansugam.jk.gov.in/',
    officialVerificationPending: true,
    officialVerificationNote:
      'J&K Change of Land Use (CLU) statutory conversion fees vary by district, land classification, proposed residential/commercial use, and area under J&K Land Revenue regulations. Held noindex pending fee confirmation.',
    howCscDostAssists:
      'CSC Dost acts as an independent J&K facilitation desk helping landholders assemble Fard, Aks Masavi site layouts, and departmental NOCs for Change of Land Use (CLU) filing on JanSugam. Our ₹150 listed price covers online application assistance; statutory conversion charges assessed by the Deputy Commissioner are paid separately as ordered.',
  },
  'rev-encumbrance-cert': {
    price: '₹150',
    totalCustomerPrice: '₹150',
    officialUrl: 'https://jansugam.jk.gov.in/',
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
