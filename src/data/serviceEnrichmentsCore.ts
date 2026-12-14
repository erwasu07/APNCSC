import type { ServiceItem } from './servicesMeta';

export type ServiceEnrichmentPatch = Partial<Omit<ServiceItem, 'id' | 'category'>>;

/**
 * Verified, plain-English enrichments for CSC (11), Digital (3), Education (3),
 * Business (3), and Cards & Smart Card (14) services.
 * Variable / local counter charges that require operator confirmation remain flagged
 * with `requiresManualFeeVerification: true` instead of inventing unverified tariffs.
 */
export const CORE_SERVICE_ENRICHMENTS: Record<string, ServiceEnrichmentPatch> = {
  // ======================== CSC GOVERNMENT SERVICES (11) ========================
  'csc-pan': {
    description:
      'Apply for a new Permanent Account Number (PAN) card or request correction in name, father’s name, date of birth, or photograph through Protean (NSDL) and UTIITSL portals. PAN is mandatory for bank accounts, income tax filing, demat accounts, scholarships, and high-value financial transactions.',
    issuingAuthority: 'Income Tax Department, Govt. of India (via Protean NSDL / UTIITSL)',
    officialFee: '₹107 (Physical + e-PAN, India dispatch)',
    cscCharge: '₹70 (CSC Facilitation Charge)',
    eligibility:
      'Any Indian citizen (adult or minor represented by parent/guardian), Non-Resident Indian (NRI), HUF, firm, or company who does not already hold an allotted PAN.',
    requirements: [
      'Aadhaar Card (Proof of Identity, Address, and Date of Birth)',
      'Two recent color passport-size photographs (white background, for non-eKYC filing)',
      'Active mobile number and email address for e-PAN PDF delivery and OTP',
      'Parent/Guardian Aadhaar & signature (mandatory only for Minor PAN applications)',
      'Supporting Gazette/Marriage/Birth certificate (only for name or DOB correction requests)',
    ],
    estimatedTime: 'e-PAN in 2–4 working days; Physical card dispatched in 7–15 days',
    officialUrl: 'https://www.onlineservices.nsdl.com/paam/endUserRegisterContact.html',
    stepFlow: [
      'Verify whether you need Form 49A (Indian citizen new PAN) or CSF (PAN correction/reprint).',
      'Match your exact name, father’s name, and Date of Birth against Aadhaar and Matriculation records.',
      'Submit the application via Protean NSDL or UTIITSL using Aadhaar e-KYC or scanned document upload.',
      'Pay the ₹107 statutory government fee and save the 15-digit Acknowledgement Number.',
      'Receive the digitally signed e-PAN by email first, followed by physical delivery via India Post.',
    ],
    staffChecks: [
      'Verify that applicant name and DOB match Aadhaar exactly to prevent NSDL/UIDAI demographic mismatch rejection.',
      'Confirm no existing PAN is already linked to the applicant’s Aadhaar before filing a fresh Form 49A.',
      'Check photo clarity, dark signature contrast on white paper, and valid PIN code for India Post dispatch.',
    ],
    rejectionReasons: [
      'Holding a duplicate PAN already allotted earlier (violates Section 139A of Income Tax Act).',
      'Date of birth or spelling mismatch between Aadhaar card and Form 49A entries.',
      'Blurry scanned photographs, dark-background signatures, or unsigned application pages.',
    ],
    importantInstructions: [
      'Holding more than one PAN is illegal under Income Tax rules; use Lost PAN Find or Reprint instead of applying afresh if you already had a PAN.',
      'Aadhaar-PAN linking is mandatory for active PAN usage and banking KYC.',
    ],
    faqs: [
      {
        question: 'How soon do I receive my PAN number after applying?',
        answer: 'Once Income Tax Department verification completes, the official e-PAN PDF is emailed in 2–4 working days, while the printed card arrives by post in 7–15 days.',
      },
      {
        question: 'Can a minor under 18 apply for a PAN card?',
        answer: 'Yes. A parent or legal guardian signs Form 49A as Representative Assessee; the card is issued without the minor’s photograph until updated at age 18.',
      },
    ],
    relatedServiceIds: ['ca-nsdl-instant-pan', 'ca-epan-download', 'ca-lost-pan-find', 'csc-aadhaar'],
    lastVerifiedDate: '2026-12-14',
  },

  'csc-aadhaar': {
    description:
      'Guidance and assisted online filing for Aadhaar demographic address update via UIDAI myAadhaar, PVC card ordering, and booking Aadhaar Seva Kendra (ASK) slots for biometric, mobile number, name, or date-of-birth updates.',
    issuingAuthority: 'Unique Identification Authority of India (UIDAI)',
    officialFee: '₹50 (Demographic Update / PVC) · ₹100 (Biometric Update) as per UIDAI schedule',
    cscCharge: '₹70 (Online Guidance / Slot Assistance)',
    eligibility:
      'All Indian residents holding a valid 12-digit Aadhaar number. Online self-service address update requires an active Aadhaar-registered mobile number; biometric and mobile-linking updates require in-person visit to an authorized Aadhaar Seva Kendra.',
    requirements: [
      '12-digit Aadhaar Number or Enrolment ID (EID)',
      'Active Aadhaar-linked mobile number (mandatory for online myAadhaar OTP login)',
      'Valid Proof of Address (PoA) from UIDAI accepted list (Domicile, Electricity/Water Bill, Bank Passbook, Ration Card, or Head-of-Family consent)',
      'Original Gazette/Matriculation/Passport proof when booking ASK slot for name or DOB correction',
    ],
    estimatedTime: 'Typically 5–15 days after submission (subject to UIDAI backend verification)',
    officialUrl: 'https://myaadhaar.uidai.gov.in/',
    stepFlow: [
      'Check whether your requested change (address update or document upload) is supported online on myAadhaar or requires an in-person ASK biometric slot.',
      'For address updates, scan an original valid Proof of Address clearly in color without cropped borders.',
      'Log into myAadhaar via registered mobile OTP, verify address spellings (House No, Village/Mohalla, Tehsil, District, PIN), and upload the PoA.',
      'Pay the official UIDAI portal fee and download the Update Request Number (URN) receipt to track approval.',
      'For mobile linking, photo, fingerprint, or DOB updates, book an official ASK appointment slot and carry original documents.',
    ],
    staffChecks: [
      'Confirm the uploaded PoA document is on UIDAI’s latest accepted list and dated within validity limits (e.g., utility bill under 3 months old).',
      'Cross-check English and transliterated Urdu/Hindi address lines before final submission.',
      'Verify applicant mobile receives UIDAI OTP cleanly before starting online update.',
    ],
    rejectionReasons: [
      'Uploading black-and-white photocopies or cropped PoA documents instead of clear color scans of originals.',
      'Address entered in the form does not match the address printed on the uploaded Proof of Address.',
      'Attempting biometric or mobile-number updates online when UIDAI mandates physical verification at an ASK center.',
    ],
    importantInstructions: [
      'UIDAI strictly prohibits private portals from altering biometrics or linking mobile numbers remotely; always visit an authorized Aadhaar Seva Kendra or Bank/Post Office Aadhaar counter for mobile/biometric updates.',
      'Keep your 14-digit URN slip safely to track status at myaadhaar.uidai.gov.in.',
    ],
    faqs: [
      {
        question: 'Can I link or change my mobile number in Aadhaar online from home?',
        answer: 'No. For citizen security, UIDAI requires biometric authentication in person at an authorized Aadhaar Seva Kendra, Post Office, or designated Bank branch to add or change a mobile number.',
      },
      {
        question: 'What if I do not have an address proof in my own name?',
        answer: 'UIDAI permits Head of Family (HoF) based address update using a valid relationship proof (such as Ration Card, Marksheet, or Marriage Certificate) and HoF OTP consent.',
      },
    ],
    relatedServiceIds: ['ca-aadhaar-pvc', 'csc-pan', 'jk-domicile-cert', 'csc-voter'],
    lastVerifiedDate: '2026-12-14',
  },

  'csc-voter': {
    description:
      'Assisted online submission of Election Commission of India (ECI) Voter ID services including new elector registration (Form 6), address shifting or personal details correction (Form 8), constituency deletion (Form 7), and e-EPIC digital card download.',
    issuingAuthority: 'Election Commission of India (ECI) / Chief Electoral Officer, J&K',
    officialFee: '₹0 (Free Government Service)',
    cscCharge: '₹70 (CSC Facilitation Charge)',
    eligibility:
      'Any Indian citizen aged 18 years or above on the qualifying date (1 Jan, 1 Apr, 1 Jul, or 1 Oct) who is ordinarily resident in the constituency.',
    requirements: [
      'Recent color passport-size photograph with plain light background',
      'Proof of Age / Date of Birth (Birth Certificate, Class 10th Marksheet, Aadhaar, or Passport)',
      'Proof of Ordinary Residence (Aadhaar, Electricity/Water Bill, Bank Passbook, or Ration Card)',
      'Existing EPIC Number (mandatory for Form 8 correction, shifting, or replacement card)',
      'Active mobile number for ECI Voters Service Portal OTP verification',
    ],
    estimatedTime: '15–30 days (subject to Booth Level Officer field verification & ERO approval)',
    officialUrl: 'https://voters.eci.gov.in/',
    stepFlow: [
      'Select the exact ECI form: Form 6 for first-time voter registration, Form 8 for correction/shifting/replacement, or Form 6B for voluntary Aadhaar linking.',
      'Enter Assembly Constituency, Polling Station/Part details, personal particulars, and relative details carefully.',
      'Upload crisp scans of age proof, residence proof, and candidate photograph within ECI portal size limits.',
      'Submit on voters.eci.gov.in and note the Reference ID for tracking BLO field verification.',
      'Once approved by the Electoral Registration Officer (ERO), download the digital e-EPIC PDF or receive the printed card by post.',
    ],
    staffChecks: [
      'Search the existing electoral roll first to ensure the applicant is not already enrolled under a different polling booth.',
      'Verify exact Polling Station name, Tehsil, and Pin Code so BLO assignment reaches the right local officer.',
      'Check spelling accuracy in both English and regional script before submitting Form 6 or Form 8.',
    ],
    rejectionReasons: [
      'Duplicate voter registration in two constituencies (prohibited under the Representation of the People Act).',
      'Applicant not available or residence unconfirmed during Booth Level Officer (BLO) house verification.',
      'Uploading illegible documents or mismatched proof of age/address.',
    ],
    importantInstructions: [
      'Registration on the ECI portal is completely free; citizens pay only an optional facilitation charge if choosing assisted desk filing.',
      'After ERO approval, keep your mobile number linked via Form 8 so you can download e-EPIC anytime.',
    ],
    faqs: [
      {
        question: 'Which form should I file to fix a spelling mistake or change my photo on Voter ID?',
        answer: 'File Form 8 (Correction of Entries in Existing Electoral Roll) on voters.eci.gov.in along with valid identity proof and a clear recent photograph.',
      },
      {
        question: 'How do I check whether my Voter ID application is approved?',
        answer: 'Enter your Reference ID under Track Application Status on voters.eci.gov.in to view Submitted, BLO Appointed, Field Verified, and ERO Accepted stages.',
      },
    ],
    relatedServiceIds: ['ca-voter-mobile-link', 'ca-voter-pvc', 'csc-aadhaar', 'jk-domicile-cert'],
    lastVerifiedDate: '2026-12-14',
  },

  'csc-ayushman': {
    description:
      'Beneficiary verification, e-KYC completion, family member addition guidance, and official download for Ayushman Bharat PM-JAY and AB PM-JAY SEHAT (J&K Universal Health Coverage) Golden Health Cards offering cashless secondary and tertiary hospitalization up to ₹5 lakh per family per year.',
    issuingAuthority: 'National Health Authority (NHA) & State Health Agency (SHA) Jammu & Kashmir',
    officialFee: '₹0 (Free Government Health Scheme)',
    cscCharge: '₹70 (CSC Facilitation & e-KYC Assistance)',
    eligibility:
      'All eligible SECC/NFSA beneficiaries nationwide, all residents of Jammu & Kashmir covered under AB PM-JAY SEHAT, and all Indian senior citizens aged 70 years and above under the Ayushman Vaya Vandana scheme regardless of income.',
    requirements: [
      'Aadhaar Card of the beneficiary (with mobile OTP or biometric fingerprint verification)',
      'J&K Ration Card / NFSA Family ID or PM-JAY Family ID',
      'Active mobile number for Beneficiary Portal authentication',
      'Recent live photograph captured during e-KYC verification',
    ],
    estimatedTime: 'Same day to 3 working days (subject to State Health Agency auto-approval or manual review)',
    officialUrl: 'https://beneficiary.nha.gov.in/',
    stepFlow: [
      'Search beneficiary eligibility on beneficiary.nha.gov.in using Ration Card number, Family ID, Aadhaar, or Name.',
      'Complete Aadhaar OTP or biometric fingerprint e-KYC and capture a live beneficiary photograph.',
      'Verify demographic details (Name, Year of Birth, Relation to Head of Family, Village/Ward) before submitting.',
      'Wait for SHA verification approval (instant for high match score; 1–3 days when manual review is triggered).',
      'Download the verified official Ayushman Golden Card PDF with QR code and PM-JAY ID.',
    ],
    staffChecks: [
      'Confirm exact Ration Card / SEHAT family linkage so every household member is mapped under the correct family ID.',
      'Check name similarity score between Aadhaar and Ration Card before e-KYC submission to minimize pending holds.',
      'Ensure live photo is well-lit and clearly matches the applicant’s Aadhaar photograph.',
    ],
    rejectionReasons: [
      'Major spelling or year-of-birth mismatch between Ration Card data and Aadhaar card.',
      'Blurry live photograph or mismatched person appearing during biometric e-KYC.',
      'Beneficiary family record not updated in the NFSA / State Health Agency database.',
    ],
    importantInstructions: [
      'Hospital treatment under PM-JAY / SEHAT is cashless only at empanelled public and private hospitals—check the official hospital list at hospitals.pmjay.gov.in before admission.',
      'Citizens aged 70+ can enrol directly via Aadhaar under Ayushman Vaya Vandana.',
    ],
    faqs: [
      {
        question: 'Are all Jammu & Kashmir residents eligible for Ayushman Bharat SEHAT?',
        answer: 'Yes. Under AB PM-JAY SEHAT, resident families of Jammu & Kashmir verified through the J&K Ration Card / SHA database are eligible for ₹5 lakh annual family floater cover.',
      },
      {
        question: 'Why does my Ayushman card status show Pending after e-KYC?',
        answer: 'When Aadhaar and Ration Card details differ slightly, the request routes to the State Health Agency (ISA/SHA) for manual review, which typically takes 1–3 working days.',
      },
    ],
    relatedServiceIds: ['ca-ayushman-pvc', 'csc-ration', 'csc-aadhaar', 'jk-senior-citizen'],
    lastVerifiedDate: '2026-12-14',
  },

  'csc-pmkisan': {
    description:
      'Complete PM-KISAN Samman Nidhi farmer services including new farmer registration, mandatory e-KYC (OTP/biometric), Land Seeding and Bank DBT status checks, beneficiary status tracking, and zero-fee Aadhaar Enabled Payment System (AePS) cash withdrawal at our desk.',
    issuingAuthority: 'Department of Agriculture & Farmers Welfare, Ministry of Agriculture, Govt. of India',
    officialFee: '₹0 (Portal Registration / AePS Withdrawal) · ₹15 (CSC Biometric e-KYC Govt Fee)',
    cscCharge: '₹70 (Assisted Registration / Troubleshooting; ₹0 for AePS withdrawal)',
    eligibility:
      'Small, marginal, and eligible landholding farmer families owning cultivable agricultural land recorded in state/UT revenue records, excluding institutional landholders, income-tax payers, and constitutional/regular government post holders as per PM-KISAN guidelines.',
    requirements: [
      'Aadhaar Card linked with an active mobile number',
      'Land Ownership Proof (Latest Jamabandi / Khasra / Khatauni extract in farmer’s name)',
      'Aadhaar-seeded Bank Account (NPCI DBT enabled) passbook copy',
      'Active mobile number for PM-KISAN OTP and status SMS alerts',
    ],
    estimatedTime: 'Same day for e-KYC & status check; 15–45 days for new registration State/District approval',
    officialUrl: 'https://pmkisan.gov.in/',
    stepFlow: [
      'Check existing PM-KISAN beneficiary status on pmkisan.gov.in using Registration Number or mobile number.',
      'Verify three mandatory green ticks: Land Seeding (Yes), e-KYC Status (Yes), and Aadhaar Bank Account Seeding (Yes).',
      'For new farmers, submit registration with exact Khewat/Khata/Khasra land area and upload clear Jamabandi PDF.',
      'Complete OTP or biometric e-KYC immediately so instalment payments are not held back.',
      'Track District/State approval status and receive ₹6,000/year in three ₹2,000 instalments directly into your NPCI-seeded bank account.',
    ],
    staffChecks: [
      'Verify NPCI Aadhaar-Bank DBT mapper status so instalments do not fail due to inactive or unseeded bank accounts.',
      'Confirm land ownership date and exact Khasra/Khata entries match the uploaded J&K Jamabandi record.',
      'Check whether any other family member (spouse or minor child) is already receiving PM-KISAN to avoid duplicate rejection.',
    ],
    rejectionReasons: [
      'Incomplete e-KYC or Aadhaar not seeded with bank account on the NPCI DBT mapper.',
      'Land Seeding marked "No" due to missing revenue mutation or unverified Jamabandi upload.',
      'Applicant or spouse falling under PM-KISAN exclusion categories (e.g., income tax payer in last assessment year).',
    ],
    importantInstructions: [
      'PM-KISAN payments are transferred strictly via Aadhaar-Based Payment Bridge (ABPS/DBT), not by account number alone—keep your primary bank account linked in NPCI.',
      'Only one member per landholding family (husband, wife, and minor children) can receive PM-KISAN benefits.',
    ],
    faqs: [
      {
        question: 'Why did my PM-KISAN instalment stop even though I received earlier payments?',
        answer: 'The most common causes are pending e-KYC, Land Seeding showing "No" at the Tehsil/Patwari level, or bank account Aadhaar-DBT seeding turning inactive.',
      },
      {
        question: 'How do I fix "Land Seeding: No" in Jammu & Kashmir?',
        answer: 'Submit your updated Jamabandi / land extract along with your PM-KISAN Registration ID through your local Agriculture/Revenue Nodal Officer for portal verification.',
      },
    ],
    relatedServiceIds: ['rev-jamabandi', 'rev-land-passbook', 'ca-agri-stack', 'jk-horticulture-passbook'],
    lastVerifiedDate: '2026-12-14',
  },

  'csc-eshram': {
    description:
      'Registration, Universal Account Number (UAN) generation, profile update, and card download for India’s National Database of Unorganised Workers (e-Shram). Unorganised workers gain a portable 12-digit UAN linked to central welfare schemes and accidental insurance coverage under PMSBY norms.',
    issuingAuthority: 'Ministry of Labour & Employment, Govt. of India',
    officialFee: '₹0 (Free Government Registration)',
    cscCharge: '₹70 (CSC Assisted Registration & Card Print)',
    eligibility:
      'Unorganised sector workers (daily-wage labourers, construction workers, street vendors, domestic helpers, drivers, artisans, agricultural labourers, gig/platform workers) aged 16 to 59 years who are NOT members of EPFO or ESIC and not income tax payers.',
    requirements: [
      'Aadhaar Card (with linked mobile number or biometric verification at CSC)',
      'Active Savings Bank Account with IFSC code (preferably Aadhaar-seeded)',
      'Occupation & Skill category details (NCO code selected during filing)',
      'Nominee full name, relationship, and date of birth',
    ],
    estimatedTime: 'Instant UAN generation & e-Shram card download (Same Day)',
    officialUrl: 'https://eshram.gov.in/',
    stepFlow: [
      'Verify applicant eligibility (age 16–59, not covered under active EPFO/ESIC contribution).',
      'Authenticate on eshram.gov.in using Aadhaar OTP or CSC biometric capture.',
      'Enter personal, residential, educational, occupation (NCO code), and bank account details carefully.',
      'Add nominee details and review the final summary preview for spelling and IFSC accuracy.',
      'Generate the 12-digit UAN and download the printable e-Shram card immediately.',
    ],
    staffChecks: [
      'Confirm bank account number and IFSC code directly from the passbook so welfare DBT transfers do not bounce.',
      'Select the exact NCO occupation code matching the worker’s actual trade.',
      'Check nominee name and relationship spelling before finalizing the UAN card.',
    ],
    rejectionReasons: [
      'Applicant is already an active EPFO/ESIC subscriber or outside the 16–59 age bracket.',
      'Aadhaar authentication failure due to unlinked mobile number or outdated biometrics.',
      'Incorrect bank IFSC or closed bank account preventing welfare scheme linkage.',
    ],
    importantInstructions: [
      'Update your e-Shram profile whenever your address, occupation, or bank account changes—keeping your UAN active ensures eligibility for linked central and state welfare schemes.',
    ],
    faqs: [
      {
        question: 'Does the e-Shram card expire or require yearly renewal?',
        answer: 'No. Your 12-digit e-Shram UAN is valid for life and does not need renewal, though you should update your bank or occupation details if they change.',
      },
      {
        question: 'Can a student or housewife register on e-Shram?',
        answer: 'Only persons aged 16–59 actively engaged in unorganised work (including home-based artisans, tailoring, or agricultural work) are eligible to register.',
      },
    ],
    relatedServiceIds: ['jk-mgnrega-jobcard', 'csc-ayushman', 'csc-pmkisan', 'csc-aadhaar'],
    lastVerifiedDate: '2026-12-14',
  },

  'csc-certificates': {
    description:
      'Guided online filing for essential Jammu & Kashmir and Central citizen certificates—including Domicile, Income, Caste/Category (SC, ST, OBC, RBA, EWS, Pahari, ALC/IB), and Residence certificates—through J&K e-UNNAT (ServicePlus) with document verification and status tracking.',
    issuingAuthority: 'Competent Revenue Authority (Tehsildar / SDM) via J&K e-UNNAT',
    officialFee: '₹20 – ₹100 (Statutory Govt Fee depending on certificate type)',
    cscCharge: '₹70 (CSC Facilitation Charge)',
    eligibility:
      'Bonafide residents of Jammu & Kashmir meeting the specific statutory residency, income, or social category norms prescribed by the J&K Government for the chosen certificate.',
    requirements: [
      'Aadhaar Card and recent passport-size photograph of applicant',
      'J&K Domicile Certificate or old PRC / family residence proof',
      'Ration Card / Voter List / Revenue extract (Jamabandi) depending on certificate type',
      'Self-declaration / Tehsil affidavit where mandated (e.g., Income, RBA, EWS, OBC)',
      'Active mobile number for ServicePlus OTP and SMS status updates',
    ],
    estimatedTime: '7–30 working days (varies by certificate category and Tehsil verification)',
    officialUrl: 'https://serviceonline.gov.in/jammu/',
    stepFlow: [
      'Identify the exact certificate format required by your exam board, university, or welfare department (UT vs Central format).',
      'Verify all mandatory supporting documents and affidavit wording before opening the e-UNNAT form.',
      'Submit the online application on serviceonline.gov.in/jammu with crisp merged PDF attachments.',
      'Pay the statutory treasury fee online and save the ServicePlus Reference Number.',
      'Track Patwari/Naib Tehsildar/Tehsildar workflow stages and download the digitally signed certificate PDF upon approval.',
    ],
    staffChecks: [
      'Confirm whether the applicant needs a J&K UT reservation format or Central Government format (e.g., Central OBC/EWS for SSC/RRB/UPSC).',
      'Check exact spelling consistency across Aadhaar, Ration Card, and Matriculation certificate.',
      'Verify PDF scan legibility and file size limits so Tehsil clerks do not return the file for re-upload.',
    ],
    rejectionReasons: [
      'Applying in the wrong Tehsil/Halqa jurisdiction or selecting an incorrect village name.',
      'Missing mandatory Patwari report, income declaration, or blurred scans of ancestral records.',
      'Applying for Central format reservations using an expired or state-only document.',
    ],
    importantInstructions: [
      'Always keep your ServicePlus Application Reference Number—if the Tehsildar raises a clarification query, you must respond within the portal window to avoid auto-rejection.',
    ],
    faqs: [
      {
        question: 'Can I verify a digitally signed J&K e-UNNAT certificate online?',
        answer: 'Yes. Every approved e-UNNAT certificate carries a QR code and unique verification ID that can be validated directly on serviceonline.gov.in.',
      },
      {
        question: 'Which certificate should I apply for first if I need RBA, EWS, or Income?',
        answer: 'Ensure your J&K Domicile Certificate and updated Ration Card/Aadhaar are ready first, as most category and income filings ask for Domicile proof.',
      },
    ],
    relatedServiceIds: ['jk-domicile-cert', 'rev-income-cert', 'jk-rba-cert', 'jk-ews-cert'],
    lastVerifiedDate: '2026-12-14',
  },

  'csc-ration': {
    description:
      'Assisted online submission for Jammu & Kashmir Food, Civil Supplies & Consumer Affairs (FCS&CA) Ration Card services including new household ration card application, family member addition/deletion, address or Fair Price Shop (FPS) transfer, e-KYC seeding, and digital Ration Card download.',
    issuingAuthority: 'Department of Food, Civil Supplies & Consumer Affairs (FCS&CA), J&K',
    officialFee: '₹0 – ₹30 (As per FCS&CA / e-UNNAT service type)',
    cscCharge: '₹70 (CSC Facilitation & Portal Charge)',
    eligibility:
      'Resident households of Jammu & Kashmir not already enrolled in an active Ration Card elsewhere. Priority Household (PHH/AAY) categories follow NFSA income and inclusion criteria, while NPHH cards cover general resident households.',
    requirements: [
      'Aadhaar Cards of Head of Family and all household members',
      'Recent passport-size photograph of the Head of Family (eldest adult female under NFSA norms)',
      'Domicile Certificate / Residence Proof / Electricity Bill',
      'Birth Certificates (for adding newborn children) or Marriage/Surrender Certificate (for adding a bride)',
      'Existing 12-digit Ration Card Number (for member update, correction, or FPS transfer)',
    ],
    estimatedTime: '15–30 days (subject to Tehsil Supply Officer verification)',
    officialUrl: 'https://jk.gov.in/',
    stepFlow: [
      'Check existing family Ration Card status and member Aadhaar seeding on the J&K FCS&CA / NFSA portal.',
      'Collect surrender/deletion certificate first if adding a member who was previously listed on another family’s ration card.',
      'Submit the fresh application or modification request via J&K e-UNNAT / FCS&CA portal with merged member Aadhaar proofs.',
      'Track Tehsil Supply Officer (TSO) inspection and approval using your application reference ID.',
      'Download the updated digital e-Ration Card once approved and verify all member Aadhaar numbers are seeded.',
    ],
    staffChecks: [
      'Confirm no member’s Aadhaar is still active in another ration card (which causes automatic NFSA de-duplication rejection).',
      'Verify exact member ages, relationships, and Fair Price Shop (FPS) dealer code before submitting.',
      'Check e-KYC seeding status so monthly ration and Ayushman SEHAT linkage remain uninterrupted.',
    ],
    rejectionReasons: [
      'Duplicate Aadhaar entry already linked to another family’s ration card without prior deletion.',
      'Missing Birth Certificate for child addition or missing deletion slip for a newly married spouse.',
      'Incorrect Tehsil / Fair Price Shop (FPS) selection.',
    ],
    importantInstructions: [
      'Complete Aadhaar e-KYC for every listed family member at your Fair Price Shop (e-POS) or authorized center to avoid suspension of NFSA ration benefits.',
    ],
    faqs: [
      {
        question: 'How do I add a newly married wife to my family Ration Card in J&K?',
        answer: 'First obtain a member deletion/surrender proof from her parents’ Ration Card, then apply for member addition with Aadhaar and Marriage Certificate.',
      },
      {
        question: 'Is the digital Ration Card valid for Ayushman Bharat SEHAT and Domicile filings?',
        answer: 'Yes. The officially downloaded NFSA/FCS&CA digital Ration Card with valid 12-digit card number is accepted for SEHAT and e-UNNAT verification.',
      },
    ],
    relatedServiceIds: ['csc-ayushman', 'jk-birth-cert', 'jk-marriage-cert', 'jk-domicile-cert'],
    lastVerifiedDate: '2026-12-14',
  },

  'csc-passport': {
    description:
      'End-to-end online Passport Seva application filing for Fresh Indian Passport, Re-issue/Renewal, Minor Passport, Tatkal Passport, and Police Clearance Certificate (PCC), including PSK/POPSK Srinagar or Jammu appointment slot scheduling and document pre-check.',
    issuingAuthority: 'Ministry of External Affairs (Passport Seva — RPO Srinagar / RPO Jammu)',
    officialFee: '₹1,500 (36-page Adult Normal) · ₹2,000 (60-page) · ₹1,000 (Minor) · ₹3,500 (Tatkal Normal 36-page)',
    cscCharge: '₹70 (CSC Online Filing & Slot Booking Charge)',
    eligibility:
      'All Indian citizens applying for fresh international travel passport, renewal of expired/damaged/full booklet, personal particulars change, or Police Clearance Certificate (PCC).',
    requirements: [
      'Proof of Date of Birth (Birth Certificate / Class 10th Certificate / PAN / Aadhaar as applicable)',
      'Proof of Present Address (Aadhaar, Electricity/Water Bill, Bank Passbook with photo, Voter ID, or Parent’s Passport for minors)',
      'Class 10th or higher educational certificate (for Non-ECR / ECNR category eligibility)',
      'Existing Passport copy (front, back, and observation pages) for Re-issue/Renewal',
      'Annexure D / Parents’ Passports & Aadhaar (mandatory for Minor applications)',
    ],
    estimatedTime: 'Appointment booked within 24 hours; Police Verification & Dispatch typically 15–30 days (3–7 days under Tatkal)',
    officialUrl: 'https://www.passportindia.gov.in/',
    stepFlow: [
      'Register or log in on passportindia.gov.in and select Fresh, Re-issue, Tatkal, or PCC application.',
      'Fill personal details, family names, present/permanent J&K address, and two local neighbourhood references accurately.',
      'Verify ECR vs Non-ECR status (attach Class 10th certificate if eligible for Non-ECR).',
      'Pay the official MEA Passport Seva fee online and book an available PSK/POPSK appointment slot.',
      'Print the Application Receipt and visit the Passport Seva Kendra on time with all original documents for biometrics and photo capture.',
    ],
    staffChecks: [
      'Verify present residential address matches your local Police Station jurisdiction to prevent adverse police verification.',
      'Confirm exact spelling of applicant, father, mother, and spouse names across Aadhaar and Matriculation certificates.',
      'Check whether applicant stayed at multiple addresses in the last 1 year (must be declared truthfully).',
    ],
    rejectionReasons: [
      'Suppressing an earlier passport application, pending police case, or previous residential address from the last 12 months.',
      'Selecting wrong Police Station jurisdiction or mismatching spellings between Aadhaar and 10th certificate.',
      'Attending the PSK appointment without original supporting documents or missing Annexure D for minors.',
    ],
    importantInstructions: [
      'Never book international flights until your physical passport is delivered in hand.',
      'Only carry original documents to PSK/POPSK—photographs are captured live at the Passport Seva Kendra counter.',
    ],
    faqs: [
      {
        question: 'What is the difference between Normal and Tatkal Passport?',
        answer: 'Normal processing costs ₹1,500 (36 pages) with pre-police verification, whereas Tatkal costs ₹3,500 (36 pages) for faster post-police-verification dispatch subject to MEA verification norms.',
      },
      {
        question: 'Do I need a 10th pass certificate to apply for an Indian passport?',
        answer: 'No. Non-matriculate citizens can apply for a passport under the ECR category using valid DOB and address proof.',
      },
    ],
    relatedServiceIds: ['jk-birth-cert', 'jk-marriage-cert', 'csc-aadhaar', 'jk-character-cert'],
    lastVerifiedDate: '2026-12-14',
  },

  'csc-dl': {
    description:
      'Assisted Parivahan Sarathi online filing for Learner’s Licence (LL), Permanent Driving Licence (DL), Licence Renewal, Address/Name Change, Duplicate DL, and RTO test slot booking across Jammu & Kashmir and all-India RTOs.',
    issuingAuthority: 'Ministry of Road Transport & Highways (MoRTH) / State Transport Dept. (RTO/ARTO)',
    officialFee: '₹200 – ₹1,000+ (As per official MoRTH/State RTO fee schedule by vehicle class)',
    cscCharge: '₹70 (CSC Online Filing & Slot Booking Charge)',
    eligibility:
      'Indian residents aged 18+ for Motorcycle with Gear (MCWG) and Light Motor Vehicle (LMV), aged 16+ (with parental consent) for gearless motorcycles up to 50cc, and aged 20+ for Commercial/Transport licences.',
    requirements: [
      'Aadhaar Card (for contactless Aadhaar e-KYC Learner’s Licence where enabled)',
      'Age & Address Proof (Aadhaar, Voter ID, Passport, or Class 10th certificate)',
      'Recent passport-size photograph and scanned signature',
      'Form 1 Self-Declaration of Physical Fitness (Form 1A Medical Certificate signed by registered doctor if aged 40+ or applying for Transport DL)',
      'Valid Learner’s Licence number (mandatory after 30 days for Permanent DL driving test booking)',
    ],
    estimatedTime: 'Same-day online application & slot booking; LL issued upon online test pass; DL card 15–30 days after RTO driving test',
    officialUrl: 'https://sarathi.parivahan.gov.in/',
    stepFlow: [
      'Select your State/UT (Jammu & Kashmir) and jurisdiction RTO/ARTO on sarathi.parivahan.gov.in.',
      'Authenticate via Aadhaar e-KYC or mobile OTP and select vehicle classes (MCWG, LMV, etc.).',
      'Upload photograph, signature, age/address proofs, and Form 1/1A fitness declaration.',
      'Pay the official Parivahan RTO fee online and complete the online Learner’s Licence traffic-sign test (or book RTO slot).',
      'After holding a valid LL for 30 days (within 180 days validity), book the Permanent DL driving skill test at your RTO/ARTO.',
    ],
    staffChecks: [
      'Verify exact ARTO/RTO district jurisdiction matching the applicant’s Aadhaar address.',
      'Check blood group, emergency mobile number, and vehicle class selection (MCWG + LMV together saves separate fees).',
      'Confirm Form 1A medical certificate is uploaded whenever applicant age is 40 years or above.',
    ],
    rejectionReasons: [
      'Applying for Permanent DL before completing the mandatory 30-day Learner’s Licence period or after LL expiry (6 months).',
      'Missing Form 1A medical fitness certificate for applicants aged 40+ or commercial category renewals.',
      'Failing to bring original documents and a roadworthy vehicle with valid insurance/PUC to the RTO driving test.',
    ],
    importantInstructions: [
      'You can store your official digital DL inside DigiLocker or mParivahan—both are legally recognized by traffic police across India under the Motor Vehicles Act.',
    ],
    faqs: [
      {
        question: 'Can I apply for both Motorcycle (MCWG) and Car (LMV) in one Learner’s Licence application?',
        answer: 'Yes. Selecting both MCWG and LMV together in a single Sarathi application lets you take one combined LL test and later schedule both driving tests together.',
      },
      {
        question: 'When should I renew my Driving Licence to avoid late penalties?',
        answer: 'Apply for DL renewal on Parivahan within 1 year before expiry or within the grace period after expiry; delays beyond the grace period attract extra fees or re-testing.',
      },
    ],
    relatedServiceIds: ['ca-dl-pvc', 'ca-vehicle-rc-pvc', 'csc-aadhaar', 'csc-pan'],
    lastVerifiedDate: '2026-12-14',
  },

  'csc-utility': {
    description:
      'Instant BBPS-backed utility bill payments and recharges including J&K KPDCL/JPDCL electricity bills, water bills, LPG cylinder booking, DTH/mobile recharges, broadband bills, and FASTag top-ups with official printed payment receipts.',
    issuingAuthority: 'Bharat Bill Payment System (NPCI BBPS) & Respective Utility Billers (KPDCL / JPDCL / Telecom / Gas)',
    officialFee: 'Exact bill amount as fetched live from BBPS / Utility Biller',
    // Keep cscCharge unset for manual verification because biller convenience fee varies
    requiresManualFeeVerification: true,
    eligibility:
      'Any consumer with a valid Electricity Consumer ID / Installation Number, LPG Consumer ID, FASTag Vehicle Number, or Mobile/DTH Subscriber ID.',
    requirements: [
      'Official Utility Consumer ID / CA Number / Installation Number (e.g., KPDCL/JPDCL bill slip)',
      'Registered mobile number for SMS receipt confirmation',
      'Vehicle Registration Number (for FASTag recharge) or LPG Consumer Number (for gas booking)',
    ],
    estimatedTime: 'Instant BBPS receipt generation (biller ledger reflection typically instant to 24 hours)',
    officialUrl: 'https://www.bharatbillpay.com/',
    stepFlow: [
      'Provide your exact Consumer Number / Installation ID and verify the live fetched consumer name and bill amount.',
      'Confirm bill due date and exact payable amount before authorizing payment.',
      'Complete payment via CSC BBPS counter and receive an official BBPS Transaction Reference ID.',
      'Collect your printed or WhatsApp receipt for household records and dispute protection.',
    ],
    staffChecks: [
      'Always read back the live consumer name fetched from KPDCL/JPDCL or BBPS before pressing pay.',
      'Confirm whether the consumer wants full outstanding bill payment or approved partial/prepaid recharge.',
      'Verify BBPS transaction reference ID prints clearly on the acknowledgement slip.',
    ],
    rejectionReasons: [
      'Entering a wrong digit in Consumer ID or choosing the wrong regional utility board (KPDCL vs JPDCL).',
      'Paying past a disconnection cutoff without checking late surcharge updates on the live bill.',
    ],
    importantInstructions: [
      'Always keep your BBPS Transaction Reference ID until the paid amount reflects on your next monthly utility statement.',
      'Biller convenience charges vary by utility category—please confirm total payable amount at the desk before payment.',
    ],
    faqs: [
      {
        question: 'How long does it take for a KPDCL or JPDCL electricity bill payment to update?',
        answer: 'BBPS issues an instant payment confirmation receipt, and utility ledgers typically update within a few minutes to 24 hours.',
      },
      {
        question: 'What if I paid the wrong consumer number by mistake?',
        answer: 'Completed BBPS utility bill payments cannot be automatically reversed; always verify the fetched consumer name on screen before confirming payment.',
      },
    ],
    relatedServiceIds: ['csc-pmkisan', 'dig-print', 'csc-aadhaar'],
    lastVerifiedDate: '2026-12-14',
  },

  // ======================== DIGITAL & CYBER SERVICES (3) ========================
  'dig-print': {
    description:
      'High-resolution black-and-white and color laser printing, flatbed certificate scanning (PDF/JPG within portal KB limits), photocopy sets, and thermal document lamination at our Sangran Qazigund CSC DOST desk.',
    issuingAuthority: 'CSC DOST Digital Facilitation Counter (Authorized CSC VLE 212515670018)',
    officialFee: '₹0 (No Statutory Government Fee)',
    cscCharge: '₹2/page (B&W) · ₹10/page (Color) · ₹20 (Lamination)',
    eligibility:
      'Open to all students, job aspirants, citizens, and small businesses needing clear document prints, exam admit card printouts, portal-compliant scans, or laminated certificate protection.',
    requirements: [
      'Original certificate or soft copy (WhatsApp / Email / USB / DigiLocker PDF)',
      'Target portal upload instructions (if scanning for JKSSB, SSC, RRB, KU, or e-UNNAT forms)',
    ],
    estimatedTime: 'Instant counter turnaround (2–10 minutes)',
    officialUrl: 'https://www.cscdost.com/tools',
    stepFlow: [
      'Share your PDF/image file or present original certificates for clean flatbed scanning.',
      'Specify black-and-white or color output, paper size (A4/Legal), or exact KB/DPI target for online portal scans.',
      'Preview page margins and legibility of QR codes, stamps, and roll numbers before final printing or lamination.',
      'Collect neatly collated prints or receive portal-ready compressed files immediately.',
    ],
    staffChecks: [
      'Confirm admit card barcodes, QR codes, and candidate photos print clearly without ink streaks.',
      'Ensure original certificates with raised embossings or seals are NOT laminated if the issuing authority prohibits lamination (e.g., original Board/University degrees).',
      'Delete temporary customer files from desk computers after delivery to protect privacy.',
    ],
    rejectionReasons: [
      'Sending low-resolution blurred WhatsApp forwards that lose barcode legibility when printed.',
      'Laminating original academic degrees or passport pages (always laminate photocopies instead of original tamper-sensitive certificates).',
    ],
    importantInstructions: [
      'Do not laminate original JKBOSE/University marksheets, degree certificates, or passport pages—laminate a color copy instead so original security features remain inspectable during document verification.',
    ],
    faqs: [
      {
        question: 'Can you scan my marksheets and compress them into a single PDF under 500 KB?',
        answer: 'Yes. We scan certificates at crisp readability and optimize them to exact JKSSB, SSC, KU, or e-UNNAT kilobyte limits—or you can also use our free browser tools at cscdost.com/tools.',
      },
      {
        question: 'Are my personal documents saved on your shop computer after printing?',
        answer: 'No. Customer PDFs and ID scans are cleared after printing/delivery in line with our privacy policy.',
      },
    ],
    relatedServiceIds: ['dig-photo', 'dig-form', 'edu-exams'],
    lastVerifiedDate: '2026-12-14',
  },

  'dig-photo': {
    description:
      'Studio-quality instant passport-size, stamp-size, and visa-format photographs printed on glossy photo paper, plus exact pixel/KB digital cropping (35×45 mm, 200×230 px, 20–50 KB) with plain white background for JKSSB, SSC, RRB, NTA, and Passport applications.',
    issuingAuthority: 'CSC DOST Digital Studio & Facilitation Desk (CSC VLE 212515670018)',
    officialFee: '₹0 (No Statutory Government Fee)',
    cscCharge: '₹50 (8 Glossy Copies) / ₹80 (16 Glossy Copies)',
    eligibility:
      'Open to all candidates, students, travellers, and citizens requiring physical glossy passport prints or strict portal-compliant digital photo/signature files.',
    requirements: [
      'In-person visit for studio capture OR a bright, front-facing portrait without heavy shadows',
      'Specific notification guidelines (e.g., plain white background, ears visible, no spectacles glare, optional Date of Photo if required)',
    ],
    estimatedTime: '5 minutes instant glossy print & digital copy',
    officialUrl: 'https://www.cscdost.com/tools/passport-photo-maker',
    stepFlow: [
      'Capture a crisp front-facing studio portrait against uniform light (or inspect your existing digital photo).',
      'Crop proportionally to exact 35×45 mm or 2×2 inch frame without stretching facial features.',
      'Print 8 or 16 border-aligned copies on glossy photo sheet and optionally export a 20–50 KB JPG copy for online forms.',
      'Inspect eye clarity, background uniformity, and colour balance before delivery.',
    ],
    staffChecks: [
      'Check that spectacles glare, head tilt, or dark background shadows are avoided (major cause of SSC/NEET photo rejection).',
      'Confirm whether the exam notice asks for a plain photo or a photo with Date of Photo printed.',
      'Ensure digital JPEG exports stay safely below portal KB caps (typically 20–50 KB).',
    ],
    rejectionReasons: [
      'Uploading selfies, sunglasses, caps, or heavily filtered smartphone photos on exam portals.',
      'Distorted aspect ratios caused by stretching rectangular photos into square frames.',
    ],
    importantInstructions: [
      'SSC, NTA, and RRB strictly reject photos with blurred faces, dark backgrounds, or eyeglasses glare—always wear dark/contrast clothing against a white studio backdrop.',
    ],
    faqs: [
      {
        question: 'Can I also get the soft copy resized for JKSSB/SSC along with printed copies?',
        answer: 'Yes. We can export the exact pixel and KB JPEG file required for your recruitment portal—and you can also resize photos anytime using our free Passport Photo Maker tool.',
      },
      {
        question: 'Should I print the Date of Photo on every exam photograph?',
        answer: 'Only when the specific official recruitment notification explicitly asks for Date of Photo; otherwise keep a clean plain white backdrop.',
      },
    ],
    relatedServiceIds: ['dig-print', 'edu-exams', 'csc-passport'],
    lastVerifiedDate: '2026-12-14',
  },

  'dig-form': {
    description:
      'Clean, ATS-friendly Resume and CV preparation, official job/university cover letters, affidavit drafts, Hindi/English/Urdu document typing, and structured application formatting tailored for freshers, graduates, and working professionals.',
    issuingAuthority: 'CSC DOST Documentation & Typing Desk (CSC VLE 212515670018)',
    officialFee: '₹0 (No Statutory Government Fee)',
    cscCharge: '₹50 – ₹100 (Depending on page count & layout complexity)',
    eligibility:
      'Students, job seekers, private-sector applicants, and citizens needing accurate typed applications, bio-data sheets, CVs, or official correspondence.',
    requirements: [
      'Academic qualifications list (10th, 12th, Graduation/PG years, board/university, percentage/CGPA)',
      'Work experience, internship, or skill certifications (if applicable)',
      'Active contact phone number, professional email ID, and residential address',
      'Draft handwritten notes (for official letters, applications, or affidavit typing)',
    ],
    estimatedTime: '15–30 minutes (delivered as clean PDF, DOCX, and printout)',
    officialUrl: 'https://www.cscdost.com/contact-us',
    stepFlow: [
      'Share your education timeline, skills, work history, or handwritten letter draft.',
      'Structure the document using clean ATS-readable headings, consistent dates, and clear typography.',
      'Proofread every spelling, phone number, email address, and percentage figure together on screen.',
      'Deliver final PDF/Word soft copy plus crisp A4 printout immediately.',
    ],
    staffChecks: [
      'Verify zero spelling errors in name, email address, phone number, and institution names.',
      'Keep resumes concise (1–2 pages) with clean single-column ATS readability rather than cluttered graphics.',
      'Double-check exact dates and statutory addressee titles on formal applications.',
    ],
    rejectionReasons: [
      'Submitting outdated phone numbers, unprofessional email IDs, or inconsistent qualification dates on CVs.',
      'Using heavy decorative tables/images that automated employer ATS scanners fail to parse.',
    ],
    importantInstructions: [
      'Always keep both a PDF copy (for sending to employers so layout never shifts) and an editable Word file for future updates.',
    ],
    faqs: [
      {
        question: 'Will I receive both a printed copy and a PDF file for emailing employers?',
        answer: 'Yes. We provide a clean PDF suitable for job portals and WhatsApp/email sharing alongside A4 laser printouts.',
      },
      {
        question: 'Can you type formal applications for Tehsildar, Bank, or University offices?',
        answer: 'Yes. We format formal English applications, affidavits, and official requests cleanly ready for signature and submission.',
      },
    ],
    relatedServiceIds: ['dig-print', 'dig-photo', 'edu-admissions'],
    lastVerifiedDate: '2026-12-14',
  },

  // ======================== EDUCATION & ADMISSIONS (3) ========================
  'edu-admissions': {
    description:
      'Assisted online admission form submission, choice filling, document upload optimization, and fee reconciliation for University of Kashmir (KU), Cluster University Srinagar (CUS), IGNOU ODL/Online programmes, JKBOPEE (NEET/Engineering/Nursing), CUET, and J&K College Samarth portals.',
    issuingAuthority: 'Respective University / Admission Board (KU / CUS / IGNOU / JKBOPEE / J&K Higher Education Samarth)',
    officialFee: 'Exact statutory admission / counselling fee as notified on official university portal',
    cscCharge: '₹50 – ₹100 (CSC Form Filing Assistance)',
    eligibility:
      'Students fulfilling the minimum qualifying examination marks, subject combination, domicile, and entrance test score (CUET/NEET/Entrance) prescribed in the respective university admission prospectus.',
    requirements: [
      'Class 10th and Class 12th Marks Cards & Provisional/Migration Certificates',
      'Graduation Marks Cards & Character Certificate (for PG / B.Ed / LL.B admissions)',
      'CUET / NEET / Entrance Score Card (where entrance-based counselling applies)',
      'J&K Domicile Certificate and valid Reservation Category Certificate (RBA/SC/ST/OBC/EWS/Pahari if claiming quota)',
      'Passport-size photograph, scanned signature, active email ID, and mobile number',
    ],
    estimatedTime: 'Same day form submission (20–45 minutes per application)',
    officialUrl: 'https://jkadmission.samarth.ac.in/',
    stepFlow: [
      'Verify course eligibility, subject prerequisites, and seat quota rules from the official admission brochure.',
      'Resize photograph, signature, and marksheets cleanly to match exact university portal pixel and KB limits.',
      'Create/login to the official Samarth / KU / CUS / IGNOU / BOPEE student account using your personal email and mobile.',
      'Fill personal, academic, and college/subject preferences carefully and double-check preview before locking.',
      'Pay the official university fee online and print both the final submitted Application Form and Fee Receipt.',
    ],
    staffChecks: [
      'Verify ABC ID (Academic Bank of Credits) and DEB ID (for IGNOU ODL/Online) where mandated by UGC.',
      'Confirm category certificate validity date before ticking any reservation quota.',
      'Save student login credentials, application number, and payment transaction ID safely for counselling rounds.',
    ],
    rejectionReasons: [
      'Uploading wrong subject combinations or entering incorrect total/obtained marks compared to original marksheets.',
      'Claiming a reservation category without holding a valid certificate on or before the admission cutoff date.',
      'Failing to lock college preferences or failing to complete fee confirmation before the deadline.',
    ],
    importantInstructions: [
      'Always use the student’s own active mobile number and email address—never a stranger’s contact—because counselling alerts and seat allotment OTPs go there.',
    ],
    faqs: [
      {
        question: 'Is an ABC ID (Academic Bank of Credits) required for college and IGNOU admissions?',
        answer: 'Yes. Most UGC-affiliated universities including KU, CUS, Samarth colleges, and IGNOU require students to generate a free ABC ID via DigiLocker (and DEB ID for IGNOU ODL).',
      },
      {
        question: 'Can I edit my college preference order after submitting the form?',
        answer: 'Only during the official correction/preference-editing window notified by the university; verify preferences thoroughly before final lock.',
      },
    ],
    relatedServiceIds: ['edu-scholarship', 'edu-exams', 'jk-domicile-cert', 'csc-certificates'],
    lastVerifiedDate: '2026-12-14',
  },

  'edu-scholarship': {
    description:
      'Complete online registration, OTR (One-Time Registration) with Aadhaar Face Authentication guidance, renewal filing, and bonafide upload for National Scholarship Portal (NSP) Pre-Matric, Post-Matric, Merit-cum-Means, AICTE Pragati/Saksham, NMMS, and J&K State Welfare scholarships.',
    issuingAuthority: 'National Scholarship Portal (NSP — Govt. of India) & J&K Social Welfare / Tribal Affairs Dept.',
    officialFee: '₹0 (Free Government Scholarship Application)',
    cscCharge: '₹50 – ₹80 (CSC Form Filing & Document Optimization)',
    eligibility:
      'Regular students enrolled in recognized schools, colleges, or universities meeting the specific scheme’s annual family income ceiling, minimum previous-exam percentage (typically 50%+ for merit/post-matric schemes), and community/category criteria.',
    requirements: [
      'Student Aadhaar Card (with active mobile number for NSP OTR generation)',
      'Valid Tehsildar Income Certificate (within scheme ceiling and current financial year validity)',
      'J&K Domicile Certificate and Category/Caste Certificate (SC/ST/OBC/Minority/Disability as applicable)',
      'Previous class marksheet, current admission fee receipt, and Institute-signed Bonafide Student Certificate',
      'Aadhaar-seeded (NPCI DBT enabled) student Bank Account passbook',
    ],
    estimatedTime: '1–2 hours for complete filing; disbursement follows Institute, District & Ministry verification calendar',
    officialUrl: 'https://scholarships.gov.in/',
    stepFlow: [
      'Generate the mandatory 14-digit NSP One-Time Registration (OTR) ID using Aadhaar and face authentication.',
      'Check eligible Central, UGC/AICTE, and J&K UT schemes matching your course level and family income.',
      'Enter exact roll number, institution AISHE/UDISE code, previous percentage, and fee details carefully.',
      'Download the NSP Bonafide template, get it stamped and signed by your School/College Principal, and upload clear PDF scans.',
      'Final-submit before the closing date and deliver a printed copy with attachments to your Institution Nodal Officer (INO) for verification.',
    ],
    staffChecks: [
      'Verify student bank account is NPCI Aadhaar-seeded (NSP pays strictly through Aadhaar Payment Bridge).',
      'Check Income Certificate expiry date and confirm annual income falls below the exact scheme threshold.',
      'Ensure Institute Nodal Officer (INO) verification step is clearly explained—online submission alone is incomplete without school/college verification.',
    ],
    rejectionReasons: [
      'Failing to submit the hard copy to the school/college Institution Nodal Officer (INO) before the institute verification deadline.',
      'Submitting an expired Income Certificate or mismatching student name between Aadhaar, marksheet, and bank account.',
      'Applying for two central scholarships simultaneously for the same academic year (violates NSP one-scheme rule).',
    ],
    importantInstructions: [
      'After online final submission on scholarships.gov.in, you MUST get your application verified by your Institution Nodal Officer (INO) before the INO verification cutoff date.',
    ],
    faqs: [
      {
        question: 'Why does my NSP scholarship show "Pending at Institute Level"?',
        answer: 'Your school or college Nodal Officer must log in to NSP and verify your bonafide admission and uploaded documents before the file moves to District/State verification.',
      },
      {
        question: 'Can I receive NSP scholarship money in my father’s bank account?',
        answer: 'For Post-Matric and higher education scholarships, NSP requires the student’s own Aadhaar-seeded bank account so DBT transfers succeed without failure.',
      },
    ],
    relatedServiceIds: ['rev-income-cert', 'edu-admissions', 'jk-domicile-cert', 'csc-certificates'],
    lastVerifiedDate: '2026-12-14',
  },

  'edu-exams': {
    description:
      'Error-free online application filing, OTR profile registration, live photo/signature formatting, fee payment verification, and admit card/result PDF printing for JKSSB, SSC, RRB Railways, Indian Army Agniveer, UPSC, NTA (NEET/JEE/CUET/UGC-NET), IBPS, and University examinations.',
    issuingAuthority: 'Respective Examination Authority (JKSSB / SSC / RRB / NTA / UPSC / IBPS / Indian Army / KU / CUS)',
    officialFee: 'Exact statutory examination fee as notified in official recruitment advertisement',
    cscCharge: '₹50 – ₹100 (Form Filing) · ₹10 (Admit Card / Result Print)',
    eligibility:
      'Candidates meeting the exact minimum educational qualification, age cutoff date, physical standards (for Defence/Police), and domicile requirements published in the official examination notification.',
    requirements: [
      'Class 10th Matriculation Certificate (primary reference for Candidate Name, Parentage, and Date of Birth)',
      'Relevant Highest Qualification Marks Cards / Degree / Diploma Certificates',
      'Valid Photo ID Proof (Aadhaar / Voter ID / Driving Licence / PAN)',
      'Recent plain-background passport photograph and running-hand signature on white paper',
      'J&K Domicile & valid Category/EWS/Ex-Serviceman certificate (if claiming age relaxation or reservation)',
    ],
    estimatedTime: '20–30 minutes for complete form filing; instant admit card/result printout',
    officialUrl: 'https://jkssb.nic.in/',
    stepFlow: [
      'Verify post eligibility, age limit on the exact crucial cutoff date, and qualification equivalence from the official notification PDF.',
      'Create or update your One-Time Registration (OTR) profile accurately (SSC/JKSSB/RRB/UPSC).',
      'Resize photo, signature, and required certificates to exact board pixel and kilobyte rules.',
      'Verify every form field (name spelling, DOB, category, exam city preference) in preview before final lock.',
      'Complete official examination fee payment and print the confirmed Application Form + Payment Receipt immediately.',
    ],
    staffChecks: [
      'Match candidate Name, Father’s Name, and DOB letter-for-letter against the Class 10th Matriculation certificate.',
      'Verify exact payment status shows "Success / Confirmed" on the board dashboard rather than leaving a pending receipt.',
      'Provide the candidate with their OTR ID, Registration Number, and printed confirmation copy.',
    ],
    rejectionReasons: [
      'Blurry photographs, dark backgrounds, selfies, or signatures written in ALL CAPITAL letters.',
      'Misreading the crucial age cutoff date or submitting a provisional degree dated after the closing date.',
      'Incomplete fee reconciliation where money debited but application status remained "Payment Pending".',
    ],
    importantInstructions: [
      'Never wait until the final 24 hours before a recruitment closing date—JKSSB, SSC, and RRB servers routinely experience heavy slowdowns on closing day.',
    ],
    faqs: [
      {
        question: 'What should I bring to the exam centre along with my printed Admit Card?',
        answer: 'Carry a clear printout of your Admit Card, an original valid photo ID matching the admit card name/DOB (Aadhaar/Voter ID/DL/Passport), and 2 recent passport photographs matching your application.',
      },
      {
        question: 'Can I correct mistakes after final submission?',
        answer: 'Only if the recruiting board opens an official Edit/Correction Window (often with a statutory correction fee); verify every entry thoroughly before final submission.',
      },
    ],
    relatedServiceIds: ['edu-admissions', 'dig-photo', 'dig-print', 'jk-domicile-cert'],
    lastVerifiedDate: '2026-12-14',
  },

  // ======================== BUSINESS & REGISTRATIONS (3) ========================
  'biz-gst': {
    description:
      'Assisted online Goods & Services Tax (GST) new registration (REG-01), business amendment, GSTR-1 / GSTR-3B nil and regular monthly/quarterly return preparation, and GSTIN certificate download for J&K shopkeepers, contractors, traders, and service providers.',
    issuingAuthority: 'Goods and Services Tax Network (GSTN) / Central & State Tax Department',
    officialFee: '₹0 (Official GST Registration on gst.gov.in is Free)',
    cscCharge: '₹500 (New Registration Assistance) / ₹300 (Return Filing Assistance)',
    eligibility:
      'Proprietorships, partnerships, companies, e-commerce sellers, government contractors, and inter-state suppliers crossing notified GST turnover thresholds or seeking voluntary GSTIN registration.',
    requirements: [
      'PAN Card and Aadhaar Card of the Proprietor / Partners / Authorized Signatory',
      'Recent passport-size photograph of applicant',
      'Principal Place of Business Proof (Electricity Bill / Property Tax Receipt + Rent Agreement or Owner NOC)',
      'Bank Account Proof (Cancelled Cheque or Front Page of Bank Passbook/Statement)',
      'Active mobile number and email address for TRN and ARN OTP verification',
    ],
    estimatedTime: '3–7 working days (subject to Aadhaar authentication & GST Officer verification)',
    officialUrl: 'https://www.gst.gov.in/',
    stepFlow: [
      'Generate a Temporary Reference Number (TRN) on gst.gov.in using PAN, mobile, and email OTP.',
      'Complete Form GST REG-01 with business trade name, HSN/SAC codes, place of business address, and bank details.',
      'Upload clear PDF/JPG proofs (address proof, NOC/rent agreement, bank proof, photo) within strict GST portal KB limits.',
      'Submit via EVC (OTP) or DSC and complete the Aadhaar authentication link sent by email/SMS to generate the ARN.',
      'Track ARN approval and download your official GST Registration Certificate (Form GST REG-06).',
    ],
    staffChecks: [
      'Confirm the Electricity Bill address and Rent Agreement/NOC owner name match exactly to avoid REG-03 clarification notices.',
      'Verify exact HSN/SAC service codes for contractors, retail shops, or transport operators.',
      'Complete Aadhaar authentication immediately after filing so processing stays on the fast-track 7-working-day timeline.',
    ],
    rejectionReasons: [
      'Uploading an outdated utility bill or missing landlord NOC / rent agreement for rented shop premises.',
      'Ignoring a GST Officer REG-03 clarification notice beyond the 7-working-day reply window.',
      'Mismatch between PAN legal name and bank account holder name.',
    ],
    importantInstructions: [
      'Once GSTIN is allotted, filing monthly/quarterly GSTR-1 and GSTR-3B returns is mandatory even when sales are zero (Nil Return) to avoid statutory late fees.',
    ],
    faqs: [
      {
        question: 'Is there any government fee to apply for a new GST number?',
        answer: 'No. Applying for GST registration on gst.gov.in carries zero government fee; charges apply only for professional/CSC filing assistance.',
      },
      {
        question: 'Do I have to file GST returns if I had zero business sales in a month?',
        answer: 'Yes. Active GSTIN holders must file Nil GSTR-1 and GSTR-3B returns on time to avoid automatic late fees or suo-moto GST cancellation.',
      },
    ],
    relatedServiceIds: ['biz-udyam', 'biz-dsc', 'ca-gst-registration', 'csc-pan'],
    lastVerifiedDate: '2026-12-14',
  },

  'biz-udyam': {
    description:
      'Instant online MSME Udyam Registration and Udyam Assist Platform filing for micro, small, and medium enterprises, local artisans, shopkeepers, contractors, and startups—delivering the official permanent Udyam Registration Number (URN) and QR-verified e-Certificate.',
    issuingAuthority: 'Ministry of Micro, Small & Medium Enterprises (MoMSME), Govt. of India',
    officialFee: '₹0 (100% Free Government Registration on udyamregistration.gov.in)',
    cscCharge: '₹70 (CSC Assistance & Print Charge)',
    eligibility:
      'Any Indian manufacturing or service enterprise (proprietorship, partnership, LLP, company, cooperative, or artisan unit) meeting MSME investment and annual turnover classification criteria.',
    requirements: [
      'Aadhaar Card of Proprietor / Managing Partner / Authorized Signatory (linked with mobile for OTP)',
      'PAN Card of Applicant / Enterprise',
      'Business Bank Account Number & IFSC Code',
      'Enterprise Name, Commencement Date, Business Address, and Primary Activity (NIC Code)',
    ],
    estimatedTime: 'Same day (Udyam Registration Number generated immediately; certificate verifiable in 1–24 hours)',
    officialUrl: 'https://udyamregistration.gov.in/',
    stepFlow: [
      'Verify proprietor Aadhaar via OTP on the official Ministry of MSME portal (udyamregistration.gov.in).',
      'Validate PAN details automatically against Income Tax records.',
      'Enter enterprise trade name, plant/shop address, bank details, employee headcount, and accurate 5-digit NIC business activity codes.',
      'Submit final OTP verification to receive the permanent UDYAM-JK-XX-XXXXXXX Registration Number.',
      'Download and print the official QR-coded Udyam Registration Certificate for bank MUDRA/PMEGP loans and government tenders.',
    ],
    staffChecks: [
      'Confirm the registration is filed strictly on the official udyamregistration.gov.in portal (avoiding paid lookalike private websites).',
      'Select accurate NIC activity codes so the certificate qualifies smoothly for bank loans, GeM registration, and PMEGP subsidies.',
      'Verify spelling of trade name and bank IFSC before final OTP submission.',
    ],
    rejectionReasons: [
      'Aadhaar not linked to an active mobile number preventing live UIDAI OTP verification.',
      'Selecting incorrect NIC industry activity codes that do not match the enterprise’s actual trade.',
    ],
    importantInstructions: [
      'Udyam Registration has lifetime validity and never needs paid renewal; updates to address or activity can be made free on the official portal using your URN and mobile OTP.',
    ],
    faqs: [
      {
        question: 'Is Udyam Registration useful for PMEGP, MUDRA loans, and J&K tenders?',
        answer: 'Yes. Banks and government procurement portals (including GeM) widely require an official MSME Udyam Certificate for priority lending, collateral-free schemes, and EMD exemptions.',
      },
      {
        question: 'Can a small local shop or freelancer register under MSME Udyam?',
        answer: 'Yes. Retail/wholesale traders and independent service providers can register under MSME Udyam for priority sector lending benefits.',
      },
    ],
    relatedServiceIds: ['biz-gst', 'biz-dsc', 'jk-trade-license', 'csc-pan'],
    lastVerifiedDate: '2026-12-14',
  },

  'biz-dsc': {
    description:
      'Issuance and renewal of Class 3 Digital Signature Certificate (DSC — Signing & Encryption) loaded on FIPS-certified USB crypto token for J&K e-Tendering (jktenders.gov.in), GeM procurement, GST/MCA/Income Tax filings, and EPFO employer authentication.',
    issuingAuthority: 'Licensed Certifying Authorities (CCA India — eMudhra / Capricorn / VSign / Pantasign)',
    officialFee: '₹1,200 – ₹1,500 (2-Year Class 3 Signing/Combo + FIPS USB Token, inclusive of CA issuance)',
    cscCharge: 'Included in total package (confirm Signing vs Combo Signing+Encryption before order)',
    eligibility:
      'Indian individuals, government contractors, company directors, chartered professionals, and authorized organization signatories needing legally valid digital signatures under the IT Act, 2000.',
    requirements: [
      'PAN Card and Aadhaar Card of the applicant',
      'Active mobile number and email address for CCA e-KYC & video verification',
      'Recent passport-size photograph (captured live during e-KYC)',
      'GST Certificate / Organization Authorization Letter (required only for Organization-type DSC)',
    ],
    estimatedTime: '2–24 hours (instant e-KYC approval + token download & configuration)',
    officialUrl: 'https://cca.gov.in/',
    stepFlow: [
      'Choose the required DSC profile: Class 3 Individual Signing (GST/ITR/MCA) or Class 3 Combo Signing + Encryption (mandatory for jktenders.gov.in & e-Procurement).',
      'Complete paperless Aadhaar/PAN e-KYC through an authorized CCA Certifying Authority.',
      'Complete the brief 30-second mobile/webcam video verification reading your verification code.',
      'Once approved by the CA, download the DSC certificate onto a FIPS-certified USB crypto token (ProxKey/ePass2003).',
      'Test digital signing & token driver installation for e-Tendering, GST, or Income Tax portal login.',
    ],
    staffChecks: [
      'Confirm whether the contractor needs Combo (Signing + Encryption) for J&K e-Tenders—Signing-only DSCs cannot bid on jktenders.gov.in.',
      'Check exact PAN spelling and mobile/email accessibility prior to starting CA video verification.',
      'Verify USB token drivers work cleanly on the user’s computer before handover.',
    ],
    rejectionReasons: [
      'Incomplete or unclear video verification (poor lighting, missing original PAN card during video recording).',
      'Ordering a Signing-only DSC instead of Combo (Signing + Encryption) for e-Tendering portals.',
    ],
    importantInstructions: [
      'Never share your USB DSC token PIN with unauthorized persons; your Class 3 digital signature carries the same legal validity as a handwritten signature under the Information Technology Act, 2000.',
    ],
    faqs: [
      {
        question: 'Which DSC is mandatory for Jammu & Kashmir e-Tendering (jktenders.gov.in)?',
        answer: 'Government contractors bidding on jktenders.gov.in must use a Class 3 Combo DSC (both Signing and Encryption certificates) on a FIPS USB token.',
      },
      {
        question: 'Can I reuse my existing USB crypto token when renewing an expired DSC?',
        answer: 'Yes. If you already own a working FIPS-compliant token (e.g., ProxKey or ePass2003), we can load the renewed 2-year DSC onto your existing token at lower cost.',
      },
    ],
    relatedServiceIds: ['ca-dsc-class3', 'biz-gst', 'biz-udyam', 'csc-pan'],
    lastVerifiedDate: '2026-12-14',
  },

  // ======================== CARDS & SMART CARD SERVICES (14) ========================
  'ca-ayushman-pvc': {
    description:
      'Official Ayushman Bharat PM-JAY / SEHAT Golden Card e-KYC verification, beneficiary PDF retrieval from the NHA Beneficiary Portal, and durable pocket-size PVC card printing assistance for empanelled hospital use.',
    issuingAuthority: 'National Health Authority (NHA) / State Health Agency J&K + CSC Print Desk',
    officialFee: '₹0 (Official PM-JAY PDF download on beneficiary.nha.gov.in is Free)',
    requiresManualFeeVerification: true,
    eligibility:
      'Approved Ayushman Bharat PM-JAY, J&K SEHAT, and Ayushman Vaya Vandana (70+) beneficiaries whose e-KYC has been approved by the State Health Agency.',
    requirements: [
      'Aadhaar Number linked with mobile OTP or biometric verification',
      'PM-JAY Beneficiary ID or J&K Ration Card Number',
    ],
    estimatedTime: 'Instant / Same Day (once NHA card status is Approved)',
    officialUrl: 'https://beneficiary.nha.gov.in/',
    stepFlow: [
      'Log in to beneficiary.nha.gov.in using Aadhaar OTP or CSC Operator verification.',
      'Verify beneficiary card status displays "Approved" and download the official QR-coded PM-JAY PDF.',
      'Verify name, age, PM-JAY ID, and QR code clarity before printing.',
      'Print a durable pocket-sized laminated/PVC copy for safe hospital carrying.',
    ],
    staffChecks: [
      'Scan the printed QR code to confirm instant readability at hospital Ayushman Mitra desks.',
      'Verify card status is officially Approved—never print unverified draft screenshots.',
    ],
    rejectionReasons: [
      'Attempting to download a card while e-KYC is still "Pending" at SHA level.',
      'Mobile OTP failure when Aadhaar is not linked to an active phone number (use biometric authentication at CSC instead).',
    ],
    importantInstructions: [
      'Confirm desk PVC print charges before placing your print order. Official Ayushman e-cards are free to download directly at beneficiary.nha.gov.in.',
    ],
    faqs: [
      {
        question: 'Is a printed PVC Ayushman card accepted at empanelled hospitals?',
        answer: 'Yes, provided it is printed cleanly from your officially approved NHA PDF with a scannable QR code and valid PM-JAY ID.',
      },
    ],
    relatedServiceIds: ['csc-ayushman', 'ca-aadhaar-pvc', 'csc-ration'],
    lastVerifiedDate: '2026-12-14',
  },

  'ca-dl-pvc': {
    description:
      'Official Driving Licence verification and digital extract download via Parivahan Sarathi / DigiLocker, paired with durable pocket-size card print assistance for drivers across all Indian states and J&K RTOs.',
    issuingAuthority: 'Ministry of Road Transport & Highways (Parivahan) + CSC Print Desk',
    officialFee: '₹0 (Digital DL verification via DigiLocker / mParivahan is Free)',
    requiresManualFeeVerification: true,
    eligibility:
      'Holders of an active, digitized Indian Driving Licence recorded on the national Parivahan Sarathi database.',
    requirements: [
      '15/16-character Driving Licence Number',
      'Date of Birth as recorded on the Driving Licence',
      'Registered mobile number (for DigiLocker / Parivahan OTP verification)',
    ],
    estimatedTime: 'Instant / Same Day',
    officialUrl: 'https://parivahan.gov.in/',
    stepFlow: [
      'Verify Driving Licence status, validity dates, and vehicle classes live on Parivahan / DigiLocker.',
      'Download the officially verified digital Driving Licence document with QR code.',
      'Check validity expiry dates and photograph clarity before printing.',
      'Deliver the digital copy and optional durable pocket print.',
    ],
    staffChecks: [
      'Confirm DL is active (not expired or suspended) on Parivahan before printing.',
      'Guide applicants with old hand-written/un-digitized booklets to apply for Backlog Entry on Parivahan first.',
    ],
    rejectionReasons: [
      'Old pre-computerized paper licences that have not yet undergone RTO backlog digitization.',
      'Date of Birth mismatch against Parivahan database records.',
    ],
    importantInstructions: [
      'For official Transport Department chip/hologram replacement cards, apply for Duplicate DL directly on sarathi.parivahan.gov.in. Confirm local print charges at our desk beforehand.',
    ],
    faqs: [
      {
        question: 'Is DigiLocker / mParivahan Driving Licence valid during traffic checks?',
        answer: 'Yes. Under MoRTH guidelines, electronic DLs retrieved via DigiLocker or mParivahan are legally valid across India.',
      },
    ],
    relatedServiceIds: ['csc-dl', 'ca-vehicle-rc-pvc', 'ca-aadhaar-pvc'],
    lastVerifiedDate: '2026-12-14',
  },

  'ca-epan-download': {
    description:
      'Instant official e-PAN Card PDF retrieval and printing for PAN holders allotted via Protean (NSDL), UTIITSL, or Income Tax Instant e-PAN portal—ideal when your physical card is misplaced or urgently needed for banking KYC.',
    issuingAuthority: 'Income Tax Department (via Protean NSDL / UTIITSL / e-Filing Portal)',
    officialFee: '₹8.26 (Official NSDL/UTIITSL e-PAN Download Fee; ₹0 within 30 days of allotment)',
    cscCharge: '₹70 (Portal Assistance & Color Print)',
    eligibility:
      'Any existing PAN card holder whose mobile number or email ID is updated in Income Tax / NSDL / UTIITSL records.',
    requirements: [
      '10-character PAN Number or 15-digit Acknowledgement Number',
      'Aadhaar Number and Month/Year of Birth',
      'Registered mobile number or email address for OTP authentication',
    ],
    estimatedTime: 'Instant (5–10 minutes)',
    officialUrl: 'https://www.onlineservices.nsdl.com/paam/requestAndDownloadEPAN.html',
    stepFlow: [
      'Identify the issuing portal (Protean NSDL, UTIITSL, or Income Tax e-Filing) linked to your PAN.',
      'Enter PAN, Aadhaar number, and birth month/year and verify OTP on your registered mobile or email.',
      'Pay the ₹8.26 statutory portal download fee (if over 30 days since allotment) and download the password-protected e-PAN PDF.',
      'Unlock the PDF (DDMMYYYY birth date) and deliver a crisp color print plus digital copy.',
    ],
    staffChecks: [
      'Verify whether the PAN was allotted via NSDL, UTIITSL, or Instant Aadhaar e-PAN so the right official download portal is used.',
      'Confirm the QR code on the downloaded e-PAN scans cleanly.',
    ],
    rejectionReasons: [
      'No mobile number or email registered in old pre-2015 PAN records (requires CSF update first).',
      'Mismatch between Aadhaar number and PAN database records.',
    ],
    importantInstructions: [
      'An official e-PAN carries the exact same legal validity as a physical PAN card under CBDT guidelines. Password to open the downloaded PDF is your Date of Birth in DDMMYYYY format.',
    ],
    faqs: [
      {
        question: 'What is the password to open my downloaded e-PAN PDF?',
        answer: 'Your Date of Birth in DDMMYYYY format (for example, 15081998 for 15 August 1998) with no spaces or slashes.',
      },
    ],
    relatedServiceIds: ['ca-lost-pan-find', 'ca-nsdl-instant-pan', 'csc-pan'],
    lastVerifiedDate: '2026-12-14',
  },

  'ca-lost-pan-find': {
    description:
      'Assisted lookup and recovery guidance for citizens who have forgotten or lost their PAN number—helping retrieve your existing PAN details safely via Income Tax portal verification, Aaykar Sampark Kendra guidance, and subsequent e-PAN reprint ordering.',
    issuingAuthority: 'Income Tax Department, Govt. of India',
    officialFee: '₹0 (Official Know Your PAN / Helpline Verification)',
    cscCharge: '₹50 (Search & Recovery Assistance)',
    eligibility:
      'Existing Indian PAN card holders who misplaced their physical card and forgot their 10-character PAN number.',
    requirements: [
      'Aadhaar Card (full name, father’s name, and exact Date of Birth)',
      'Active mobile number registered with Income Tax / Aadhaar',
    ],
    estimatedTime: 'Same Day',
    officialUrl: 'https://www.incometax.gov.in/',
    stepFlow: [
      'Check Income Tax e-Filing portal / Aadhaar-PAN link status to confirm whether a PAN is already mapped to your Aadhaar.',
      'Verify full name, father’s name, and Date of Birth via official Income Tax verification channels (or Aaykar Sampark Kendra 1800-180-1961).',
      'Once your 10-character PAN is confirmed, proceed to official e-PAN download or ₹50 NSDL/UTIITSL physical PAN reprint.',
    ],
    staffChecks: [
      'Never submit a duplicate new Form 49A when a PAN already exists—recover the original PAN to avoid ₹10,000 Section 272B penalty.',
      'Ensure applicant identity is verified before assisting with PAN recovery.',
    ],
    rejectionReasons: [
      'PAN was never actually allotted earlier (in which case a fresh Form 49A application is required).',
      'Name or Date of Birth in old PAN record differs significantly from current Aadhaar details.',
    ],
    importantInstructions: [
      'Once recovered, immediately order an official physical reprint (₹50) or download e-PAN and save the number securely in DigiLocker.',
    ],
    faqs: [
      {
        question: 'If I lost my PAN card and forgot the number, should I apply for a new PAN?',
        answer: 'No. Applying for a second PAN is illegal under Section 139A. Always recover your existing PAN number and order a reprint instead.',
      },
    ],
    relatedServiceIds: ['ca-epan-download', 'csc-pan', 'ca-nsdl-instant-pan'],
    lastVerifiedDate: '2026-12-14',
  },

  'ca-vehicle-rc-pvc': {
    description:
      'Official Vehicle Registration Certificate (RC) particulars verification and digital extract retrieval via MoRTH Vahan / DigiLocker, paired with optional durable pocket-size card printing assistance for vehicle owners.',
    issuingAuthority: 'Ministry of Road Transport & Highways (Vahan / Parivahan) + CSC Print Desk',
    officialFee: '₹0 (Digital RC retrieval via DigiLocker / mParivahan is Free)',
    requiresManualFeeVerification: true,
    eligibility:
      'Registered owners of two-wheelers, cars, and commercial vehicles whose registration records exist on the national Vahan 4.0 portal.',
    requirements: [
      'Vehicle Registration Number (e.g., JK03...)',
      'Last 5 digits of Chassis Number and Engine Number',
      'Registered mobile number for Parivahan/DigiLocker OTP verification',
    ],
    estimatedTime: 'Instant / Same Day',
    officialUrl: 'https://vahan.parivahan.gov.in/',
    stepFlow: [
      'Verify vehicle RC status, insurance, PUC, and fitness validity on Vahan / DigiLocker.',
      'Authenticate using Registration Number plus Chassis and Engine numbers to fetch the official virtual RC.',
      'Verify owner name, address, and hypothecation details accurately.',
      'Save official DigiLocker PDF and optionally prepare a clean pocket card print.',
    ],
    staffChecks: [
      'Verify owner consent and matching Chassis/Engine digits before retrieving RC particulars.',
      'Highlight expired insurance, PUC, or RC fitness dates so the owner can renew on time.',
    ],
    rejectionReasons: [
      'Incorrect Chassis or Engine number digits entered during verification.',
      'Older state-register vehicles pending backlog migration to Vahan 4.0.',
    ],
    importantInstructions: [
      'For an official RTO-issued replacement smart card chip RC, file for Duplicate RC on parivahan.gov.in. Confirm local print charges at our counter before printing.',
    ],
    faqs: [
      {
        question: 'Is a virtual RC in DigiLocker or mParivahan accepted by traffic police?',
        answer: 'Yes. Virtual RCs fetched directly via DigiLocker or mParivahan are legally valid across India under MoRTH rules.',
      },
    ],
    relatedServiceIds: ['ca-dl-pvc', 'csc-dl', 'ca-aadhaar-pvc'],
    lastVerifiedDate: '2026-12-14',
  },

  'ca-aadhaar-pvc': {
    description:
      'Official UIDAI Aadhaar PVC Card online ordering through myAadhaar—featuring UIDAI’s tamper-resistant secure QR code, hologram, guilloche pattern, micro-text, and Speed Post delivery directly from UIDAI—plus verified e-Aadhaar PDF download assistance.',
    issuingAuthority: 'Unique Identification Authority of India (UIDAI)',
    officialFee: '₹50 (Official UIDAI PVC Card fee inclusive of GST & Speed Post)',
    requiresManualFeeVerification: true,
    eligibility:
      'Any Aadhaar holder—even if your mobile number is NOT registered with Aadhaar, UIDAI allows ordering an official Aadhaar PVC Card using an alternate non-registered mobile OTP.',
    requirements: [
      '12-digit Aadhaar Number or 28-digit Enrolment ID (EID)',
      'Any active mobile number for OTP confirmation on myAadhaar',
    ],
    estimatedTime: 'Order placed Same Day; Official UIDAI PVC Card delivered via India Post in 7–15 days',
    officialUrl: 'https://myaadhaar.uidai.gov.in/genricPVC',
    stepFlow: [
      'Open the official UIDAI Order Aadhaar PVC Card portal (myaadhaar.uidai.gov.in/genricPVC).',
      'Enter your 12-digit Aadhaar number and verify via registered (or alternate) mobile OTP.',
      'Preview your Aadhaar details (when using registered mobile) and confirm delivery address.',
      'Pay the ₹50 official UIDAI fee online and download the Service Request Number (SRN) receipt.',
      'Track Speed Post dispatch from UIDAI directly on myAadhaar until doorstep delivery.',
    ],
    staffChecks: [
      'Always recommend the official ₹50 UIDAI security-featured PVC card over plain unverified plastic prints.',
      'Verify that the address currently on Aadhaar is accurate for India Post delivery before ordering.',
    ],
    rejectionReasons: [
      'Outdated address on Aadhaar causing India Post undelivered return.',
      'Entering an invalid Enrolment ID timestamp.',
    ],
    importantInstructions: [
      'UIDAI explicitly advises citizens to use only the official UIDAI-issued PVC card (₹50 on myaadhaar.uidai.gov.in) rather than unofficial open-market PVC prints that lack UIDAI’s hologram and security features.',
    ],
    faqs: [
      {
        question: 'Can I order an official UIDAI Aadhaar PVC Card if my mobile number is not linked to Aadhaar?',
        answer: 'Yes. On myaadhaar.uidai.gov.in, tick "My mobile number is not registered", enter any active mobile for OTP, and order the official ₹50 card delivered to your Aadhaar address.',
      },
    ],
    relatedServiceIds: ['csc-aadhaar', 'ca-voter-pvc', 'ca-ayushman-pvc'],
    lastVerifiedDate: '2026-12-14',
  },

  'ca-voter-pvc': {
    description:
      'Electoral roll search, official e-EPIC digital Voter ID download from Election Commission of India (voters.eci.gov.in), Form 8 replacement card filing, and clean pocket-size card print assistance.',
    issuingAuthority: 'Election Commission of India (ECI) + CSC Print Desk',
    officialFee: '₹0 (Official e-EPIC Download & Form 8 Replacement on voters.eci.gov.in is Free)',
    requiresManualFeeVerification: true,
    eligibility:
      'Registered electors listed on the official ECI Electoral Roll. Direct e-EPIC PDF download requires a unique mobile number linked to the EPIC record.',
    requirements: [
      '10-character Voter EPIC Number (or full name, relative name, age & assembly constituency for roll search)',
      'Registered mobile number linked to EPIC (for official e-EPIC PDF download)',
    ],
    estimatedTime: 'Instant e-EPIC download / Same Day',
    officialUrl: 'https://voters.eci.gov.in/',
    stepFlow: [
      'Search elector details on electoralsearch.eci.gov.in to confirm active enrollment and EPIC number.',
      'If mobile is already linked, download the official QR-coded e-EPIC PDF from voters.eci.gov.in.',
      'If mobile is not linked yet, submit quick Form 8 mobile update first (takes 1–3 days) or apply for official free PVC replacement by post.',
      'Deliver official e-EPIC PDF and optional clean printed copy.',
    ],
    staffChecks: [
      'Verify elector name is active (not deleted) on the latest electoral roll before downloading or ordering replacement.',
      'Check mobile uniqueness (ECI requires one unique mobile per EPIC for instant e-EPIC download).',
    ],
    rejectionReasons: [
      'Same mobile number linked to multiple family Voter IDs blocking instant e-EPIC OTP download.',
      'Elector name deleted during Special Summary Revision (requires fresh Form 6).',
    ],
    importantInstructions: [
      'Official ECI replacement PVC Voter Cards are dispatched free of cost via Form 8. Confirm any local print charges at our desk before printing.',
    ],
    faqs: [
      {
        question: 'Can I download e-EPIC if my mobile number is not linked to my Voter ID?',
        answer: 'Official e-EPIC download on voters.eci.gov.in requires OTP verification on a unique linked mobile number. You can link your mobile free via Form 8 first.',
      },
    ],
    relatedServiceIds: ['ca-voter-mobile-link', 'csc-voter', 'ca-aadhaar-pvc'],
    lastVerifiedDate: '2026-12-14',
  },

  'ca-voter-mobile-link': {
    description:
      'Assisted Form 8 online filing on the Election Commission of India Voters Service Portal to link or update your personal mobile number with your Voter EPIC card—unlocking instant official e-EPIC PDF downloads.',
    issuingAuthority: 'Election Commission of India (ECI)',
    officialFee: '₹0 (Free Government Service)',
    cscCharge: '₹70 (CSC Facilitation Charge)',
    eligibility:
      'Any registered Indian voter holding a valid EPIC number whose mobile number is either missing or shared across multiple family Voter IDs.',
    requirements: [
      'Valid Voter EPIC Number',
      'Unique active personal mobile number (not linked to another EPIC if seeking e-EPIC download)',
      'Aadhaar Card or Identity Proof for Form 8 confirmation',
    ],
    estimatedTime: '1–7 days (auto-updated quickly on voters.eci.gov.in after ERO processing)',
    officialUrl: 'https://voters.eci.gov.in/',
    stepFlow: [
      'Log in to voters.eci.gov.in and select Form 8 (Correction of Entries in Existing Electoral Roll).',
      'Choose "Mobile Number" update option and verify your personal mobile via live ECI OTP.',
      'Submit the Form 8 request and save the Reference ID.',
      'Once updated, log back in to download your official digital e-EPIC PDF anytime.',
    ],
    staffChecks: [
      'Confirm the mobile number entered is active and unique to the applicant for instant e-EPIC eligibility.',
      'Verify the EPIC number resolves to the correct elector and assembly constituency before submitting.',
    ],
    rejectionReasons: [
      'Submitting an EPIC number that is marked deleted in the electoral roll.',
      'OTP timeout or incorrect constituency mapping.',
    ],
    importantInstructions: [
      'Once your mobile number is linked to your EPIC, you can download your official e-EPIC PDF free anytime from voters.eci.gov.in or the Voter Helpline App.',
    ],
    faqs: [
      {
        question: 'How soon can I download e-EPIC after updating my mobile number via Form 8?',
        answer: 'Mobile-only Form 8 updates usually sync within 1–7 days depending on ERO processing, after which e-EPIC download unlocks automatically.',
      },
    ],
    relatedServiceIds: ['csc-voter', 'ca-voter-pvc', 'csc-aadhaar'],
    lastVerifiedDate: '2026-12-14',
  },

  'ca-dsc-class3': {
    description:
      'Fast paperless Class 3 Digital Signature Certificate (Signing / Encryption Combo) with FIPS USB Token setup for individual e-Filing, GST, ROC/MCA, EPFO, and Jammu & Kashmir e-Tendering (jktenders.gov.in).',
    issuingAuthority: 'Licensed CCA India Certifying Authorities (eMudhra / Capricorn / VSign)',
    officialFee: '₹500 – ₹1,200 (CA Issuance + Optional FIPS USB Token based on 1/2-year validity & type)',
    cscCharge: 'Included in quoted package (confirm Signing vs Combo + Token need beforehand)',
    eligibility:
      'Individuals, civil contractors, GST taxpayers, accountants, and company directors requiring Class 3 legally valid digital signatures.',
    requirements: [
      'PAN Card and Aadhaar Card',
      'Active mobile number and email address for CCA e-KYC OTP',
      'Short mobile/webcam video verification showing original PAN card',
    ],
    estimatedTime: '2–24 hours (Same Day for paperless Aadhaar/PAN e-KYC)',
    officialUrl: 'https://cca.gov.in/',
    stepFlow: [
      'Confirm exact certificate class needed (Individual Signing vs Combo Signing + Encryption for tenders).',
      'Complete online CCA paperless e-KYC and OTP approval.',
      'Record the mandatory 30-second CA verification video clearly.',
      'Download the approved Class 3 certificate onto your new or existing FIPS USB token and verify signing functionality.',
    ],
    staffChecks: [
      'Check if applicant already owns a reusable FIPS USB token (saves hardware token cost).',
      'Verify exact e-Tender portal compatibility (Combo required for jktenders.gov.in and GeM).',
    ],
    rejectionReasons: [
      'Blurry PAN display or noisy/dark recording during CA video verification.',
      'Email or mobile OTP not completed within the CA session window.',
    ],
    importantInstructions: [
      'Keep your USB token PIN written safely; 3 consecutive wrong PIN attempts can lock the crypto token.',
    ],
    faqs: [
      {
        question: 'What is the price difference between Signing-only and Combo DSC?',
        answer: 'Signing-only DSCs (used for GST/ITR/MCA) cost less, whereas Combo DSCs include an additional Encryption certificate mandatory for government e-Tendering.',
      },
    ],
    relatedServiceIds: ['biz-dsc', 'biz-gst', 'biz-udyam'],
    lastVerifiedDate: '2026-12-14',
  },

  'ca-nsdl-instant-pan': {
    description:
      'Paperless Aadhaar e-KYC NSDL (Protean) PAN Card application for both New PAN allotment and quick PAN Corrections—delivering an official digitally signed e-PAN to your email in as little as 2–24 hours plus physical card dispatch by India Post.',
    issuingAuthority: 'Income Tax Department via Protean eGov Technologies (NSDL)',
    officialFee: '₹107 (Official Protean NSDL Fee for Physical + e-PAN)',
    cscCharge: '₹70 (CSC Facilitation Charge)',
    eligibility:
      'Adult Indian citizens (18+) whose Aadhaar card has an active linked mobile number and accurate demographic details (Name, DOB, Address).',
    requirements: [
      'Aadhaar Card with active linked mobile number for instant OTP/biometric e-KYC',
      'Personal email ID for fast e-PAN PDF delivery',
      'Existing PAN number (only for correction/reprint applications)',
    ],
    estimatedTime: '2–24 hours for e-PAN PDF; 7–12 days for physical card dispatch',
    officialUrl: 'https://www.onlineservices.nsdl.com/paam/endUserRegisterContact.html',
    stepFlow: [
      'Verify applicant’s Aadhaar name, DOB, and address are accurate (paperless e-KYC pulls photo and address directly from UIDAI).',
      'Initiate Protean NSDL e-KYC / e-Sign Form 49A or CSF request.',
      'Authenticate via Aadhaar OTP or biometric scanner and pay the ₹107 official fee.',
      'Receive the 15-digit NSDL Acknowledgement slip immediately and download the official e-PAN from your email within hours.',
    ],
    staffChecks: [
      'Explain clearly that instant Aadhaar e-KYC PAN prints the Aadhaar photograph and leaves a blank signature strip (use Scan-based Form 49A if you want a custom photo & printed signature).',
      'Verify applicant does not already possess an active PAN.',
    ],
    rejectionReasons: [
      'Duplicate PAN already exists in Income Tax records.',
      'Aadhaar contains only Birth Year instead of full DD/MM/YYYY Date of Birth.',
    ],
    importantInstructions: [
      'If you require your handwritten signature printed directly on the physical PAN card (needed by some banks/passports), opt for standard scan-based NSDL Form 49A instead of paperless e-KYC.',
    ],
    faqs: [
      {
        question: 'Does the Instant NSDL e-KYC PAN card come with my printed signature?',
        answer: 'Paperless Aadhaar e-KYC PAN uses your Aadhaar photo and provides a white signature box on the physical card for you to sign with a permanent marker. Choose standard scanned Form 49A if you want a digitally printed signature.',
      },
    ],
    relatedServiceIds: ['csc-pan', 'ca-epan-download', 'ca-lost-pan-find'],
    lastVerifiedDate: '2026-12-14',
  },

  'ca-agri-stack': {
    description:
      'Farmer Registry registration assistance, Aadhaar-land record linkage verification, and official Farmer ID (Kisan Pehchaan Patra) retrieval under the Government of India AgriStack Digital Agriculture Mission.',
    issuingAuthority: 'Ministry of Agriculture & Farmers Welfare (AgriStack) & State Agriculture Dept.',
    officialFee: '₹0 (Official AgriStack Farmer Registry enrolment is Free)',
    requiresManualFeeVerification: true,
    eligibility:
      'Cultivating and landholding farmers in states/UTs where the AgriStack Farmer Registry is live, holding Aadhaar and verified revenue land records.',
    requirements: [
      'Farmer Aadhaar Card (with active mobile number for OTP/e-KYC)',
      'Updated Land Record extract (Jamabandi / Khata / Khasra details)',
      'Active mobile number linked to PM-KISAN / Aadhaar',
    ],
    estimatedTime: 'Instant Farmer ID generation once State land verification completes (Same Day – 3 Days)',
    officialUrl: 'https://agristack.gov.in/',
    stepFlow: [
      'Check State/UT Farmer Registry availability on the official AgriStack portal (agristack.gov.in).',
      'Verify farmer identity via Aadhaar e-KYC and fetch linked revenue Khasra/Khata land parcels.',
      'Complete farmer consent declaration and submit for Revenue/Agriculture validation.',
      'Download the unique 11-digit Farmer ID card once approved for seamless PM-KISAN, KCC, and crop insurance access.',
    ],
    staffChecks: [
      'Confirm farmer name in Aadhaar matches the village land record (Jamabandi) so land mapping succeeds cleanly.',
      'Verify mobile number receives AgriStack OTP smoothly.',
    ],
    rejectionReasons: [
      'Land records still standing in deceased ancestor’s name (mutation not attested yet).',
      'Major spelling discrepancy between Aadhaar and Revenue Jamabandi records.',
    ],
    importantInstructions: [
      'AgriStack Farmer ID links your land parcels digitally for faster PM-KISAN, Kisan Credit Card (KCC), and PMFBY crop insurance benefits. Confirm any optional card print charge at our desk beforehand.',
    ],
    faqs: [
      {
        question: 'Why do I need an AgriStack Farmer ID if I already have PM-KISAN?',
        answer: 'The national AgriStack Farmer Registry creates a unified digital Farmer ID linked to verified land records, simplifying future PM-KISAN verification, KCC loans, and MSP procurement.',
      },
    ],
    relatedServiceIds: ['csc-pmkisan', 'rev-jamabandi', 'rev-land-passbook', 'jk-horticulture-passbook'],
    lastVerifiedDate: '2026-12-14',
  },

  'ca-ration-rice-pvc': {
    description:
      'Official Food & Civil Supplies digital Ration Card / Rice Card lookup, NFSA e-Ration status verification (including Andhra Pradesh Rice Card, Telangana Food Security Card, and J&K FCS&CA Ration Card), and durable pocket card print assistance.',
    issuingAuthority: 'State Food & Civil Supplies Departments (NFSA / EPDS) + CSC Print Desk',
    officialFee: '₹0 (Official NFSA / State EPDS digital status & e-Ration download is Free)',
    requiresManualFeeVerification: true,
    eligibility:
      'Active NFSA / State Food Security / Rice Card beneficiaries whose family details are digitized on their respective State EPDS portal.',
    requirements: [
      'Valid 10/12-digit Ration Card / Rice Card / FSC Number',
      'Head of Family Aadhaar Number (for NFSA verification)',
    ],
    estimatedTime: 'Instant / Same Day',
    officialUrl: 'https://nfsa.gov.in/',
    stepFlow: [
      'Verify active Ration/Rice Card status and family member e-KYC on the official NFSA / State EPDS portal.',
      'Download the official digital e-Ration Card or beneficiary details sheet.',
      'Cross-check all active family members and Fair Price Shop (FPS) mapping.',
      'Deliver clean digital PDF and optional pocket card print.',
    ],
    staffChecks: [
      'Verify card status is Active (not cancelled/suspended) before preparing a pocket printout.',
      'Highlight any member whose Aadhaar e-KYC is still pending so monthly ration quota is not interrupted.',
    ],
    rejectionReasons: [
      'Inactive/surrendered Ration Card number or un-seeded Aadhaar blocking lookup.',
      'State EPDS server temporary maintenance.',
    ],
    importantInstructions: [
      'Under One Nation One Ration Card (ONORC), active NFSA beneficiaries can also access their digital card anytime via the official Mera Ration 2.0 mobile app. Confirm counter print charges before printing.',
    ],
    faqs: [
      {
        question: 'Can I check my Ration Card details from another state if I am working away from home?',
        answer: 'Yes. Under the One Nation One Ration Card (ONORC) scheme, verified NFSA beneficiaries can view status via nfsa.gov.in or the Mera Ration 2.0 app nationwide.',
      },
    ],
    relatedServiceIds: ['csc-ration', 'csc-ayushman', 'ca-ayushman-pvc'],
    lastVerifiedDate: '2026-12-14',
  },

  'ca-gst-registration': {
    description:
      'Dedicated GST portal onboarding, new GSTIN filing (REG-01), Aadhaar authentication tracking, REG-03 clarification response support, and GST certificate download for small businesses, e-commerce sellers, and contractors.',
    issuingAuthority: 'Goods and Services Tax Network (GSTN — Govt. of India)',
    officialFee: '₹0 (Official GST Portal Registration is Free)',
    cscCharge: '₹300 – ₹500 (Assisted Portal Filing & Compliance Support)',
    eligibility:
      'Sole proprietors, partnerships, LLPs, companies, and service contractors requiring a valid 15-digit GSTIN for business billing, e-commerce, or government tenders.',
    requirements: [
      'PAN Card & Aadhaar Card of proprietor/authorized signatory',
      'Passport-size photograph (clear light background)',
      'Business Premises Proof (Electricity Bill + Rent Agreement / Consent NOC)',
      'Cancelled cheque or Bank Passbook front page showing IFSC and account number',
    ],
    estimatedTime: '3–7 working days after Aadhaar authentication',
    officialUrl: 'https://www.gst.gov.in/',
    stepFlow: [
      'Generate TRN on gst.gov.in and enter complete trade, promoter, and HSN/SAC details.',
      'Optimize and upload premises proof, owner NOC/lease, bank proof, and photograph in GSTN-accepted formats.',
      'Verify via EVC OTP and complete mandatory Aadhaar authentication link immediately.',
      'Monitor ARN status for any officer query and download Form GST REG-06 once approved.',
    ],
    staffChecks: [
      'Verify electricity bill consumer name matches the landlord name on Rent Agreement/NOC.',
      'Check exact business trade name and constitution before ARN submission.',
    ],
    rejectionReasons: [
      'Missing landlord NOC or mismatched premises address across uploaded proofs.',
      'Delayed Aadhaar authentication or unanswered REG-03 officer query.',
    ],
    importantInstructions: [
      'Remember to update bank account details on the GST portal within 30 days of GSTIN approval (Rule 10A) if skipped during initial registration, otherwise GSTIN faces auto-suspension.',
    ],
    faqs: [
      {
        question: 'What is Rule 10A bank account verification after GST registration?',
        answer: 'Newly registered taxpayers must furnish valid business bank account details on gst.gov.in within 30 days of registration grant (or before GSTR-1 filing, whichever is earlier).',
      },
    ],
    relatedServiceIds: ['biz-gst', 'biz-udyam', 'biz-dsc'],
    lastVerifiedDate: '2026-12-14',
  },

  'ca-tn-birth-cert': {
    description:
      'Official online verification and certificate PDF download assistance for digitized Tamil Nadu Birth Certificates registered under the Directorate of Municipal Administration / Greater Chennai Corporation / CRS Tamil Nadu portals.',
    issuingAuthority: 'Department of Public Health & Preventive Medicine / Municipal Administration, Govt. of Tamil Nadu',
    officialFee: '₹0 (Official Digitized Birth Certificate PDF Download on crstn.org is Free)',
    cscCharge: '₹70 (Search, Download & Print Facilitation)',
    eligibility:
      'Parents or citizens whose birth event was officially registered in Tamil Nadu (Municipalities, Corporations, Town Panchayats, or Rural PHCs) and digitized on the CRS Tamil Nadu portal.',
    requirements: [
      'Date of Birth and Gender of child/applicant',
      'District, Registration Unit (Municipality / Corporation / Village), and Hospital/Place of Birth',
      'Child Name or Registration Number (if known) and active mobile number for portal OTP',
    ],
    estimatedTime: 'Instant download (for digitized CRS TN records)',
    officialUrl: 'https://www.crstn.org/',
    stepFlow: [
      'Open the official Tamil Nadu Civil Registration portal (crstn.org or respective Corporation portal).',
      'Search using Date of Birth, Gender, District, Registration Unit, and mobile OTP verification.',
      'Verify child name, parents’ names, and QR verification seal on the preview record.',
      'Download the officially signed Birth Certificate PDF and deliver a crisp print.',
    ],
    staffChecks: [
      'Confirm exact District and Registration Unit (Municipality vs Rural PHC) before searching so records are located accurately.',
      'Check whether child name has already been endorsed on the record before printing.',
    ],
    rejectionReasons: [
      'Older pre-digitization records not yet uploaded online (must be requested at the local Registrar office).',
      'Searching under the wrong Municipality/Panchayat jurisdiction.',
    ],
    importantInstructions: [
      'Digitally signed QR-coded Birth Certificates downloaded from official Tamil Nadu CRS portals are legally valid without physical ink signatures.',
    ],
    faqs: [
      {
        question: 'What if the child’s name is blank on an older Tamil Nadu Birth Certificate?',
        answer: 'Parents must apply for Child Name Inclusion at the concerned local Registrar / Municipal office before downloading an updated certificate bearing the child’s name.',
      },
    ],
    relatedServiceIds: ['jk-birth-cert', 'csc-passport', 'csc-aadhaar'],
    lastVerifiedDate: '2026-12-14',
  },
};
