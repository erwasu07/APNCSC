import type { ServiceEnrichmentPatch } from './serviceEnrichmentsCore';

/**
 * Verified, plain-English enrichments for all 19 J&K Revenue Services
 * and all 23 J&K State e-Services (e-UNNAT / ServicePlus / CRS / Municipal).
 * Variable municipal tariffs remain explicitly flagged (`requiresManualFeeVerification: true`)
 * rather than fabricating unverified fees.
 */
export const JK_REVENUE_SERVICE_ENRICHMENTS: Record<string, ServiceEnrichmentPatch> = {
  // ======================== JK REVENUE SERVICES (19) ========================
  'rev-attestation-mutation': {
    description:
      'Online filing and Patwari-to-Tehsildar workflow assistance for Attestation of Mutation (Intiqal) in Jammu & Kashmir to legally update land ownership in revenue records after sale, inheritance (Wirasat), gift, partition, or court decree.',
    issuingAuthority: 'Tehsildar / Revenue Department, Govt. of Jammu & Kashmir',
    officialFee: '₹100 (Statutory J&K Revenue Fee)',
    cscCharge: '₹70 (CSC Facilitation Charge)',
    eligibility:
      'Purchasers holding a registered Sale/Gift Deed, lawful heirs of a deceased landowner, or beneficiaries of a competent Civil/Revenue Court decree in J&K.',
    requirements: [
      'Registered Sale/Gift Deed OR Death Certificate + Shajra Nasab (for Inheritance Mutation)',
      'Latest Jamabandi / Khewat / Khata / Khasra details of the village (Moza)',
      'Aadhaar Cards of transferee/heirs and witnesses (Numberdar / Chowkidar attestation where required)',
      'Affidavit / Self-declaration confirming lawful transfer or succession',
    ],
    estimatedTime: '7–15 working days (subject to Patwari entry, public notice & Tehsildar attestation camp)',
    officialUrl: 'https://serviceonline.gov.in/jammu/',
    stepFlow: [
      'Verify exact Village (Moza), Tehsil, Khewat, Khata, and Khasra numbers from the latest Jamabandi.',
      'Submit the Mutation Attestation application online on J&K ServicePlus / Revenue portal with merged registered deed or succession proofs.',
      'Pay the ₹100 statutory revenue fee and track Patwari Halqa verification and Parat Sarkar entry.',
      'Appear with witnesses (Numberdar/Chowkidar) if called during Tehsildar/Naib Tehsildar attestation proceedings.',
      'Download the attested Mutation (Intiqal) order copy once finalized.',
    ],
    staffChecks: [
      'Verify all heirs’ names match the Death Certificate and Shajra Nasab in inheritance (Wirasat) cases.',
      'Confirm the registered sale deed’s Khasra area matches the seller’s available share in Jamabandi.',
      'Scan Urdu/English deeds clearly so Tehsil staff can verify signatures and stamp duty stamps.',
    ],
    rejectionReasons: [
      'Omitting any lawful legal heir (especially daughters or surviving spouse) in an inheritance mutation.',
      'Mismatch between Khasra numbers/area written in the Sale Deed and the actual Jamabandi balance.',
      'Pending civil stay order or land dispute recorded over the Khewat.',
    ],
    importantInstructions: [
      'Always apply for Mutation promptly after land registration or inheritance so your ownership is protected in the Record of Rights (Jamabandi) and eligible for Fard, KCC loans, and PM-KISAN.',
    ],
    faqs: [
      {
        question: 'Is Mutation (Intiqal) automatically completed once I register a Sale Deed?',
        answer: 'While e-Registration transmits intimation to Revenue authorities, citizens must track attestation and ensure all Khewat/Khasra entries and fees are completed before the Tehsildar attests the Intiqal.',
      },
    ],
    relatedServiceIds: ['rev-copy-mutation', 'rev-jamabandi', 'rev-fard', 'rev-legal-heir'],
    lastVerifiedDate: '2026-12-14',
  },

  'rev-clu': {
    description:
      'Application filing and NOC document coordination for Change of Land Use (CLU) in Jammu & Kashmir, legally required before converting agricultural land for non-agricultural residential, commercial, or industrial construction under J&K Land Revenue Act rules.',
    issuingAuthority: 'District Collector / Deputy Commissioner (Revenue Dept., Govt. of J&K)',
    officialFee: '₹100 (Initial Revenue Application Fee; statutory conversion fee assessed by DC office)',
    cscCharge: '₹70 (CSC Online Filing Charge)',
    eligibility:
      'Recorded landowners in Jammu & Kashmir seeking lawful permission to convert specified agricultural Khasra plots for permitted residential, commercial, or institutional purposes.',
    requirements: [
      'Latest certified Jamabandi, Girdawari, and Aks Shajra (Village Map) of the plot',
      'Applicant Aadhaar Card and Ownership Affidavit',
      'Proposed site plan / project purpose details and area measurement (in Kanals/Marlas)',
      'Departmental NOCs as sought by DC office (Agriculture, R&B/NHAI, Irrigation, PDD, Town Planning where applicable)',
    ],
    estimatedTime: '15–30 working days (subject to field inspection & inter-departmental NOCs)',
    officialUrl: 'https://serviceonline.gov.in/jammu/',
    stepFlow: [
      'Confirm land classification (Abi, Maidani, Banjar, etc.) from current Jamabandi and Girdawari.',
      'Prepare site details, proposed use, and clear scans of revenue extracts.',
      'File the CLU application online on the J&K Revenue / Single Window portal and remit the application fee.',
      'Cooperate with Tehsildar/Patwari spot inspection and departmental NOC clearances.',
      'Download the official DC CLU sanction order upon approval and fee compliance.',
    ],
    staffChecks: [
      'Check whether residential construction falls within exempted limits (e.g., personal dwelling limits notified by J&K Govt) before filing full commercial CLU.',
      'Verify exact Khasra numbers and applicant’s unencumbered ownership share.',
    ],
    rejectionReasons: [
      'Applying for CLU on state land, Kahcharai (grazing land), Shamilat restrictions, or flood-channel/wetland plots.',
      'Incomplete Aks Shajra map or missing co-sharer consent in joint Khewat land.',
    ],
    importantInstructions: [
      'Starting commercial construction on agricultural land without approved CLU can invite demolition or sealing notices under the J&K Land Revenue Act.',
    ],
    faqs: [
      {
        question: 'Can I apply for CLU on jointly owned ancestral land?',
        answer: 'Yes, provided all co-sharers furnish written consent/NOC or the plot has been formally partitioned in revenue records.',
      },
    ],
    relatedServiceIds: ['rev-jamabandi', 'rev-aks-masavi', 'rev-demarcation', 'jk-building-licenses'],
    lastVerifiedDate: '2026-12-14',
  },

  'rev-copy-mutation': {
    description:
      'Certified copy extraction of an already attested Mutation (Intiqal) from Jammu & Kashmir Tehsil/District revenue archives—essential for proving chain of title during property sales, bank loans, and civil or revenue court litigation.',
    issuingAuthority: 'Tehsildar / Record Room In-charge, Revenue Dept., Govt. of J&K',
    officialFee: '₹100 (Statutory Revenue Copy Fee)',
    cscCharge: '₹70 (CSC Facilitation Charge)',
    eligibility:
      'Landowners, legal heirs, purchasers, or authorized parties needing a certified archival copy of a past attested Mutation.',
    requirements: [
      'Applicant Aadhaar Card',
      'Village (Moza), Tehsil, District, and Mutation (Intiqal) Number',
      'Approximate year of attestation and Khewat/Khata reference (if Intiqal number is uncertain)',
    ],
    estimatedTime: '3–7 working days',
    officialUrl: 'https://landrecords.jk.gov.in/',
    stepFlow: [
      'Check if the digitized Mutation copy is already viewable on landrecords.jk.gov.in (Aapki Zameen Aapki Nigrani).',
      'Submit the certified Copy of Mutation request on J&K ServicePlus with exact Moza and Mutation Number.',
      'Pay the ₹100 statutory fee and save the tracking acknowledgement.',
      'Download the digitally signed certified Mutation extract once verified by the Record Room / Tehsildar.',
    ],
    staffChecks: [
      'Verify exact Mutation (Intiqal) number and village name from old Jamabandi remarks to avoid archive search delays.',
      'Confirm whether the recipient needs an English/Hindi translation alongside the original Urdu extract.',
    ],
    rejectionReasons: [
      'Incorrect Mutation Number or wrong Tehsil jurisdiction selected.',
      'Requesting a copy of a mutation that has not yet been attested by the Tehsildar.',
    ],
    importantInstructions: [
      'Always preserve certified copies of all historical mutations in your property folder—banks routinely verify a 12-to-30-year chain of title before approving housing loans.',
    ],
    faqs: [
      {
        question: 'What if I do not remember the old Mutation Number?',
        answer: 'Check the remarks column of your village Jamabandi on landrecords.jk.gov.in—every attested transfer lists its Intiqal number there.',
      },
    ],
    relatedServiceIds: ['rev-attestation-mutation', 'rev-jamabandi', 'rev-encumbrance-cert'],
    lastVerifiedDate: '2026-12-14',
  },

  'rev-encumbrance-cert': {
    description:
      'Application assistance for Encumbrance Certificate (Non-Encumbrance Certificate) in Jammu & Kashmir verifying whether a residential or agricultural property is free from registered mortgages, bank charges, court attachments, or prior sales.',
    issuingAuthority: 'Sub-Registrar / Revenue Authority, Govt. of Jammu & Kashmir',
    officialFee: '₹100 (Statutory Application / Search Fee)',
    cscCharge: '₹70 (CSC Facilitation Charge)',
    eligibility:
      'Property owners, home-loan applicants, buyers, or legal representatives verifying clean title status over a specified search period (typically 12–30 years).',
    requirements: [
      'Applicant Aadhaar Card',
      'Latest Jamabandi / Sale Deed copy with exact Moza, Khewat, Khata & Khasra numbers',
      'Exact search period requested by bank or buyer (e.g., last 13 years)',
      'Affidavit / declaration where required by the Sub-Registrar/Tehsildar',
    ],
    estimatedTime: '5–10 working days',
    officialUrl: 'https://serviceonline.gov.in/jammu/',
    stepFlow: [
      'Confirm exact property identifiers (District, Tehsil, Village, Khewat/Khasra, Registered Deed No) and required search duration.',
      'Submit the Encumbrance Certificate application online with clear land ownership proofs.',
      'Pay the statutory fee and track Sub-Registrar / Revenue ledger search progress.',
      'Collect the signed Encumbrance Certificate confirming Nil or recorded charges.',
    ],
    staffChecks: [
      'Check bank’s exact search duration requirement (usually 13 or 30 years) before applying.',
      'Verify exact Khewat/Khasra match against the borrower’s Sale Deed.',
    ],
    rejectionReasons: [
      'Incorrect Sub-Registrar jurisdiction or incomplete property description.',
      'Unregistered old transfers not reflected in revenue/registration indices.',
    ],
    importantInstructions: [
      'An Encumbrance Certificate checks registered transactions and charges; prospective buyers should also inspect the latest Jamabandi and physical possession on site.',
    ],
    faqs: [
      {
        question: 'Why do banks demand an Encumbrance Certificate for home or KCC loans?',
        answer: 'It provides official confirmation that the land or house being mortgaged is not already pledged to another lender or under a registered legal charge.',
      },
    ],
    relatedServiceIds: ['rev-jamabandi', 'rev-fard', 'rev-property-cert'],
    lastVerifiedDate: '2026-12-14',
  },

  'rev-aks-masavi': {
    description:
      'Certified extract of Aks Masavi / Aks Latha (official village cadastral map) from Jammu & Kashmir Revenue records showing exact Khasra plot boundaries, approach roads, water channels, and adjoining land parcels.',
    issuingAuthority: 'Patwari Halqa / Tehsildar, Revenue Dept., Govt. of Jammu & Kashmir',
    officialFee: '₹100 (Statutory Revenue Map Extract Fee)',
    cscCharge: '₹70 (CSC Facilitation Charge)',
    eligibility:
      'Recorded landowners, buyers, architects, and litigants needing an authenticated village map extract for specific Khasra numbers.',
    requirements: [
      'Applicant Aadhaar Card',
      'District, Tehsil, Village (Moza), Khewat, and exact Khasra Number(s)',
      'Latest Jamabandi copy (helpful for fast Patwari lookup)',
    ],
    estimatedTime: '3–7 working days',
    officialUrl: 'https://landrecords.jk.gov.in/',
    stepFlow: [
      'Identify all required Khasra numbers and village Moza from your Jamabandi.',
      'Check digitized village cadastral maps on landrecords.jk.gov.in and file the certified Aks Masavi request on J&K ServicePlus.',
      'Pay the ₹100 statutory fee and save your Reference ID.',
      'Obtain the certified Aks Masavi / Latha extract signed by Patwari/Tehsildar.',
    ],
    staffChecks: [
      'Confirm neighbouring Khasra numbers are included if the map is intended for CLU, building permission, or boundary demarcation.',
      'Verify exact Moza spelling to avoid pulling the wrong village sheet.',
    ],
    rejectionReasons: [
      'Entering a superseded old settlement Khasra number without referencing the current settlement Khasra.',
      'Selecting the wrong Tehsil or Patwar Halqa.',
    ],
    importantInstructions: [
      'Pair Aks Masavi with a Field Book extract when an architect, bank valuer, or Tehsil demarcation team needs exact plot dimensions in Karams/feet.',
    ],
    faqs: [
      {
        question: 'What is the difference between Aks Masavi and Field Book?',
        answer: 'Aks Masavi is the visual village map showing plot shapes and neighbours, whereas Field Book lists the exact numerical measurements of each side of a Khasra plot.',
      },
    ],
    relatedServiceIds: ['rev-field-book', 'rev-demarcation', 'rev-clu', 'rev-jamabandi'],
    lastVerifiedDate: '2026-12-14',
  },

  'rev-chulah-chowkidara': {
    description:
      'Certified extract of the historical Chulah (household) and Chowkidara register maintained in Jammu & Kashmir village revenue archives—commonly required to establish ancestral village residency, domicile lineage, or historical household continuity.',
    issuingAuthority: 'Tehsildar / Revenue Record Room, Govt. of Jammu & Kashmir',
    officialFee: '₹100 (Statutory Revenue Archive Copy Fee)',
    cscCharge: '₹70 (CSC Facilitation Charge)',
    eligibility:
      'Citizens and descendants requiring certified archival proof of ancestral household listing in village Chulah/Chowkidara registers.',
    requirements: [
      'Applicant Aadhaar Card',
      'Village (Moza), Patwar Halqa, Tehsil, and Ancestor’s Full Name & Father’s Name',
      'Approximate register year (e.g., 1951/1960s/1970s) and Ration Card / family link proof',
    ],
    estimatedTime: '5–10 working days',
    officialUrl: 'https://serviceonline.gov.in/jammu/',
    stepFlow: [
      'Gather accurate ancestral name spelling, village Moza, and approximate year of the Chulah/Chowkidara entry.',
      'File the certified extract request on J&K ServicePlus with identity and family linkage details.',
      'Pay the ₹100 statutory revenue fee and track Patwari/Record Room verification.',
      'Receive the certified Chulah/Chowkidara extract for Domicile, RBA, or legal submission.',
    ],
    staffChecks: [
      'Confirm ancestor’s exact father name and Mohalla/Village name to help Record Room clerks trace archival Urdu registers cleanly.',
    ],
    rejectionReasons: [
      'Incomplete ancestral parentage details making archive matching impossible.',
      'Applying in a newly carved Tehsil when older records remain housed in the parent Tehsil record room.',
    ],
    importantInstructions: [
      'If your village shifted to a newly created Tehsil, check whether pre-bifurcation archives are still kept at the original parent Tehsil office.',
    ],
    faqs: [
      {
        question: 'Why is the Chulah / Chowkidara extract requested in J&K?',
        answer: 'It serves as authentic historical proof of ancestral family residence in a specific J&K village for Domicile, backward area (RBA), or civil verification cases.',
      },
    ],
    relatedServiceIds: ['rev-shajra-nasab', 'rev-prc-files', 'jk-domicile-cert', 'jk-rba-cert'],
    lastVerifiedDate: '2026-12-14',
  },

  'rev-girdawari': {
    description:
      'Certified Extract of Khasra Girdawari (bi-annual harvest & cultivation inspection register — Kharif & Rabi) in Jammu & Kashmir, proving actual cultivating possession, crop type, orchard status, and irrigation classification of agricultural land.',
    issuingAuthority: 'Patwari Halqa / Tehsildar, Revenue Dept., Govt. of Jammu & Kashmir',
    officialFee: '₹100 (Statutory Revenue Extract Fee)',
    cscCharge: '₹70 (CSC Facilitation Charge)',
    eligibility:
      'Landowners, orchardists, farmers, and legal claimants needing official proof of seasonal crop cultivation or physical land possession for KCC loans, crop insurance, horticulture subsidies, or courts.',
    requirements: [
      'Applicant Aadhaar Card',
      'Village (Moza), Tehsil, Khewat, Khata, and exact Khasra Number(s)',
      'Required harvest season/year (e.g., Latest Kharif/Rabi or specific historical year)',
    ],
    estimatedTime: '3–5 working days',
    officialUrl: 'https://landrecords.jk.gov.in/',
    stepFlow: [
      'Identify the exact Khasra numbers and target season (latest or archival Girdawari).',
      'Check digitized entries on landrecords.jk.gov.in and file the certified Girdawari extract request via J&K ServicePlus.',
      'Pay the ₹100 statutory fee and save your Reference Number.',
      'Download the digitally signed Khasra Girdawari extract upon Tehsil approval.',
    ],
    staffChecks: [
      'Verify whether the applicant needs only the latest season Girdawari or a multi-year historical extract (commonly requested in land possession disputes).',
      'Confirm exact Khasra numbers match the Jamabandi.',
    ],
    rejectionReasons: [
      'Incorrect Khasra number or wrong village Moza selected.',
      'Not specifying the exact historical year when requesting older Girdawari records.',
    ],
    importantInstructions: [
      'Review your Khasra Girdawari entries periodically during Kharif and Rabi inspections so actual orchard/crop cultivation and possession are accurately recorded.',
    ],
    faqs: [
      {
        question: 'How is Girdawari different from Jamabandi?',
        answer: 'Jamabandi records legal ownership and shares (updated periodically), while Khasra Girdawari is updated every harvest season to record who is physically cultivating the land and which crop/orchard stands on it.',
      },
    ],
    relatedServiceIds: ['rev-jamabandi', 'jk-horticulture-passbook', 'rev-land-passbook', 'csc-pmkisan'],
    lastVerifiedDate: '2026-12-14',
  },

  'rev-jamabandi': {
    description:
      'Certified Extract of Jamabandi (Record of Rights / Misal Haqiyat) in Jammu & Kashmir displaying Khewat number, Khata number, recorded landowners, exact ownership shares, Khasra numbers, area in Kanals/Marlas, and land type—required for loans, PM-KISAN, mutations, and verification.',
    issuingAuthority: 'Tehsildar / Revenue Department, Govt. of Jammu & Kashmir',
    officialFee: '₹100 (Statutory Certified Extract Fee)',
    cscCharge: '₹70 (CSC Facilitation Charge)',
    eligibility:
      'Any landowner, co-sharer, farmer, or authorized citizen seeking a verified certified copy of the Record of Rights from J&K Land Records.',
    requirements: [
      'Applicant Aadhaar Card',
      'District, Tehsil, Village (Moza), and Khewat or Khata / Khasra Number (or recorded owner name)',
    ],
    estimatedTime: '3–7 working days (instant online view available for digitized villages on landrecords.jk.gov.in)',
    officialUrl: 'https://landrecords.jk.gov.in/',
    stepFlow: [
      'Search your village Jamabandi first on Aapki Zameen Aapki Nigrani (landrecords.jk.gov.in) to verify exact Khewat/Khata numbers.',
      'File the certified Extract of Jamabandi request on J&K ServicePlus (e-UNNAT) for legally valid signed output.',
      'Pay the ₹100 statutory fee and save your Application Reference ID.',
      'Download the digitally signed certified Jamabandi extract once verified by Patwari/Tehsildar.',
    ],
    staffChecks: [
      'Confirm exact Khewat number from landrecords.jk.gov.in so the certified request covers all intended land parcels.',
      'Clarify whether the citizen needs Jamabandi (for loan/PM-KISAN) or Fard Intikhab (mandatory for property sale registration).',
    ],
    rejectionReasons: [
      'Applying for Jamabandi under an un-mutated buyer name instead of the recorded Khewat holder.',
      'Entering wrong Village (Moza) or Khewat number.',
    ],
    importantInstructions: [
      'Online preview printouts from landrecords.jk.gov.in are for informational viewing; banks, courts, and government departments require the digitally signed certified Jamabandi issued through e-UNNAT/Tehsil.',
    ],
    faqs: [
      {
        question: 'Can I use a free screenshot from landrecords.jk.gov.in for a bank loan or court case?',
        answer: 'No. Informational portal views are uncertified; apply for a digitally signed certified Jamabandi extract (₹100 statutory fee) for legal and banking purposes.',
      },
    ],
    relatedServiceIds: ['rev-fard', 'rev-girdawari', 'rev-attestation-mutation', 'csc-pmkisan'],
    lastVerifiedDate: '2026-12-14',
  },

  'rev-fard': {
    description:
      'Online application for certified Fard Intikhab (Revenue Extract for Alienation) in Jammu & Kashmir—the mandatory legal revenue clearance document required by the Sub-Registrar before executing any Sale Deed, Gift Deed, Exchange, or Mortgage Deed.',
    issuingAuthority: 'Tehsildar / Patwari Halqa, Revenue Dept., Govt. of Jammu & Kashmir',
    officialFee: '₹100 (Statutory Revenue Fee)',
    cscCharge: '₹70 (CSC Facilitation Charge)',
    eligibility:
      'Recorded landowners in Jammu & Kashmir intending to sell, gift, mortgage, or legally transfer land within statutory land-transfer provisions.',
    requirements: [
      'Seller and Buyer Aadhaar Cards & PAN details',
      'Latest Jamabandi and exact Village (Moza), Khewat, Khata, and Khasra numbers',
      'Exact area proposed to be transferred (in Kanals/Marlas/Sarsai) and purpose (Sale / Gift / Mortgage)',
      'Seller self-declaration affidavit confirming lawful title and absence of court stay',
    ],
    estimatedTime: '2–5 working days (valid for specified statutory window for registration)',
    officialUrl: 'https://serviceonline.gov.in/jammu/',
    stepFlow: [
      'Verify seller’s exact recorded ownership share and land classification in the latest Jamabandi.',
      'Submit the Fard Intikhab application on J&K ServicePlus specifying exact Khasra number, area to transfer, and transfer mode.',
      'Pay the ₹100 statutory fee and track Patwari report, Girdawar check, and Tehsildar countersignature.',
      'Download the signed Fard Intikhab and present it along with stamp duty before the Sub-Registrar for deed registration.',
    ],
    staffChecks: [
      'Verify land is free from statutory transfer bans (e.g., restricted state/Kahcharai/agrarian restrictions without permission).',
      'Confirm seller’s balance share in the Khewat equals or exceeds the area entered for Fard.',
      'Double-check exact Khasra numbers and dimensions before submission.',
    ],
    rejectionReasons: [
      'Applying for Fard on land subject to Agrarian Reforms transfer restrictions, court stay, or bank lien.',
      'Seller’s name not yet mutated in Jamabandi (complete Inheritance/Sale Mutation first).',
      'Area requested exceeds the seller’s actual recorded share in the Khewat.',
    ],
    importantInstructions: [
      'Fard Intikhab carries a limited statutory validity period—schedule your Sub-Registrar deed execution promptly after Fard issuance.',
    ],
    faqs: [
      {
        question: 'Can a Sub-Registrar register a land Sale Deed in J&K without Fard Intikhab?',
        answer: 'No. Certified Fard Intikhab issued by the concerned Tehsildar is mandatory to verify legal ownership and transferability prior to registering land deeds in J&K.',
      },
    ],
    relatedServiceIds: ['rev-jamabandi', 'rev-attestation-mutation', 'rev-encumbrance-cert', 'rev-demarcation'],
    lastVerifiedDate: '2026-12-14',
  },

  'rev-field-book': {
    description:
      'Certified Field Book (Khasra Dimension Register) extract from Jammu & Kashmir Revenue archives providing exact recorded linear side measurements (Karams/Gathas) and geometric breakdown of individual Khasra land parcels.',
    issuingAuthority: 'Tehsildar / Revenue Record Room, Govt. of Jammu & Kashmir',
    officialFee: '₹100 (Statutory Revenue Extract Fee)',
    cscCharge: '₹70 (CSC Facilitation Charge)',
    eligibility:
      'Landowners, surveyors, advocates, and parties conducting plot demarcation, subdivision, or resolving boundary overlap disputes.',
    requirements: [
      'Applicant Aadhaar Card',
      'District, Tehsil, Village (Moza), Settlement Year, and exact Khasra Number(s)',
      'Latest Jamabandi or Aks Masavi reference',
    ],
    estimatedTime: '5–10 working days',
    officialUrl: 'https://serviceonline.gov.in/jammu/',
    stepFlow: [
      'Confirm exact Khasra number and village settlement reference from your Jamabandi.',
      'File the certified Field Book Extract application on J&K ServicePlus.',
      'Pay the ₹100 statutory fee and track Record Room / Patwari compilation.',
      'Collect the signed Field Book extract containing official linear boundary measurements.',
    ],
    staffChecks: [
      'Confirm whether adjacent Khasra plot measurements are also needed for an accurate boundary survey.',
      'Verify exact village Moza and settlement edition.',
    ],
    rejectionReasons: [
      'Entering wrong Khasra numbers or un-partitioned sub-numbers not reflected in the settlement Field Book.',
    ],
    importantInstructions: [
      'Always request Aks Masavi and Field Book together when preparing for official Tehsil Demarcation (Nishandehi).',
    ],
    faqs: [
      {
        question: 'Why do surveyors need the Field Book when I already have Aks Masavi?',
        answer: 'While Aks Masavi shows the scaled map drawing, the Field Book provides the exact mathematical lengths of each boundary side recorded during land settlement.',
      },
    ],
    relatedServiceIds: ['rev-aks-masavi', 'rev-demarcation', 'rev-jamabandi'],
    lastVerifiedDate: '2026-12-14',
  },

  'rev-court-files': {
    description:
      'Certified copy application for Revenue Court orders, interim stay orders, petitions, and final judgments from the courts of Tehsildar, Assistant Collector, Deputy Commissioner, Divisional Commissioner, or Financial Commissioner (Revenue) in Jammu & Kashmir.',
    issuingAuthority: 'Revenue Courts / Record Room, Revenue Dept., Govt. of Jammu & Kashmir',
    officialFee: '₹100 (Statutory Certified Copy Fee; additional per-page copying fee if applicable)',
    cscCharge: '₹70 (CSC Facilitation Charge)',
    eligibility:
      'Litigants, legal heirs, advocates, or affected parties seeking authenticated copies of Revenue Court files for appeals, mutation implementation, or record keeping.',
    requirements: [
      'Applicant Aadhaar Card',
      'Revenue Court Name (Tehsildar / ACR / DC / Div Com), Case Title (Petitioner vs Respondent), and Case/File Number',
      'Date of Order / Judgment (or approximate year of disposal)',
      'Specific documents requested (Final Order only vs Complete File)',
    ],
    estimatedTime: '7–15 working days',
    officialUrl: 'https://serviceonline.gov.in/jammu/',
    stepFlow: [
      'Collect exact Revenue Case Number, Court designation, parties’ names, and order date.',
      'Submit the certified copy request via J&K Revenue / ServicePlus portal specifying required pages.',
      'Pay the statutory application fee and track Record Room retrieval.',
      'Collect the attested certified copy bearing the Court seal and clerk certification.',
    ],
    staffChecks: [
      'Verify exact Court forum (e.g., ACR vs Collector vs Tehsildar) so the request reaches the correct archive.',
      'Specify clearly whether only the Final Order is required (faster) or the full proceeding file.',
    ],
    rejectionReasons: [
      'Missing Case Number or incorrect year of disposal preventing archive retrieval.',
      'Filing in the wrong court office when the original file has been summoned by an appellate court.',
    ],
    importantInstructions: [
      'For filing a time-bound appeal before a higher Revenue Court, apply for the certified order copy immediately after pronouncement.',
    ],
    faqs: [
      {
        question: 'Can a third party apply for a certified copy of a Revenue Court order?',
        answer: 'Parties to the case and their authorized advocates can apply directly; non-parties may need to state lawful interest as per Revenue Court rules.',
      },
    ],
    relatedServiceIds: ['rev-attestation-mutation', 'rev-demarcation', 'rev-copy-mutation'],
    lastVerifiedDate: '2026-12-14',
  },

  'rev-income-cert': {
    description:
      'Online application for an official Tehsildar Annual Family Income Certificate in Jammu & Kashmir via J&K e-UNNAT—required for NSP scholarships, EWS/RBA/OBC reservation validation, school/college fee waivers, Ayushman/welfare benefits, and social pensions.',
    issuingAuthority: 'Competent Revenue Authority (Tehsildar) via J&K e-UNNAT',
    officialFee: '₹100 (Statutory J&K Revenue Fee as per current e-UNNAT schedule)',
    cscCharge: '₹70 (CSC Facilitation Charge)',
    eligibility:
      'Bonafide residents of Jammu & Kashmir requiring official verification of gross annual family income from all sources (salary, agriculture, business, pension, or labour).',
    requirements: [
      'Aadhaar Card and recent passport-size photograph of applicant',
      'Ration Card showing all household family members',
      'Self-declaration / Income Affidavit attested as per Tehsil requirements',
      'Salary Slip / Form 16 (if any family member is employed) or Patwari/Numberdar income verification report',
      'J&K Domicile Certificate / Residence Proof',
    ],
    estimatedTime: '5–10 working days',
    officialUrl: 'https://serviceonline.gov.in/jammu/',
    stepFlow: [
      'Calculate accurate annual family income from all household sources (salary, land, trade, pension).',
      'Prepare the mandatory self-declaration affidavit and scan Ration Card + Aadhaar cleanly.',
      'Submit the Income Certificate application on J&K e-UNNAT (serviceonline.gov.in/jammu) under your exact Tehsil.',
      'Pay the statutory fee and track Patwari/Naib Tehsildar/Tehsildar verification online.',
      'Download the digitally signed QR-verified Income Certificate PDF upon issuance.',
    ],
    staffChecks: [
      'Check the exact purpose (NSP Scholarship vs EWS vs Ladli Beti) so total family income is reported honestly and accurately.',
      'Verify all adult earning family members listed on the Ration Card are accounted for.',
      'Confirm applicant name matches Matriculation/Aadhaar records for scholarship portals.',
    ],
    rejectionReasons: [
      'Under-reporting or omitting a salaried/pensioner family member listed in the household Ration Card.',
      'Missing signed self-declaration affidavit or unclear Ration Card scans.',
      'Applying under the wrong Tehsil or Patwar Halqa.',
    ],
    importantInstructions: [
      'J&K Income Certificates generally remain valid for 1 year (or the current financial year)—renew well ahead of NSP scholarship or BOPEE counselling deadlines.',
    ],
    faqs: [
      {
        question: 'How long is a J&K Tehsildar Income Certificate valid?',
        answer: 'Typically for 1 year from the date of issue (or the specified financial year); check the validity printed on the certificate before uploading to NSP or EWS forms.',
      },
    ],
    relatedServiceIds: ['edu-scholarship', 'jk-ews-cert', 'jk-rba-cert', 'rev-income-dependency'],
    lastVerifiedDate: '2026-12-14',
  },

  'rev-income-dependency': {
    description:
      'Combined Income and Family Dependency Certificate issued by the Tehsildar in Jammu & Kashmir verifying both annual household income and lawful financial dependency on a parent or guardian for specialized welfare, scholarship, and compassionate/rehabilitation schemes.',
    issuingAuthority: 'Competent Revenue Authority (Tehsildar) via J&K e-UNNAT',
    officialFee: '₹100 (Statutory J&K Revenue Fee)',
    cscCharge: '₹70 (CSC Facilitation Charge)',
    eligibility:
      'Unemployed or dependent family members residing in Jammu & Kashmir whose household livelihood depends on the stated breadwinner/deceased employee.',
    requirements: [
      'Applicant Aadhaar Card and passport-size photograph',
      'Family Ration Card listing dependent and earning members',
      'Income & Dependency Affidavit endorsed by witnesses/Numberdar',
      'Salary/Pension/Death Certificate of the head of family (as applicable)',
      'Domicile Certificate / Residence Proof',
    ],
    estimatedTime: '7–12 working days',
    officialUrl: 'https://serviceonline.gov.in/jammu/',
    stepFlow: [
      'Verify exact scheme requirement (whether pure Income Certificate, Dependent Certificate, or combined Income-Dependency Certificate is asked).',
      'Prepare family Ration Card, income proof, and dependency declaration clearly.',
      'Submit online on J&K ServicePlus under the applicant’s resident Tehsil.',
      'Track Patwari field inquiry and Tehsildar digital approval.',
      'Download the verified QR-coded certificate PDF.',
    ],
    staffChecks: [
      'Ensure applicant is not separately employed or drawing independent regular government salary.',
      'Verify exact spelling of family relationships against Ration Card and Aadhaar.',
    ],
    rejectionReasons: [
      'Applying for Income Dependency when the department specifically needs a standalone SRO-43/RAS Dependent Certificate.',
      'Incomplete household income disclosures.',
    ],
    importantInstructions: [
      'Always confirm the exact certificate title printed in your scholarship, admission, or compassionate appointment circular before filing.',
    ],
    faqs: [
      {
        question: 'How is Income Dependency Certificate different from a normal Income Certificate?',
        answer: 'In addition to stating annual household income, it formally certifies that the applicant is financially dependent on the specified parent, spouse, or guardian.',
      },
    ],
    relatedServiceIds: ['rev-income-cert', 'jk-dependent-cert', 'jk-unemployment-cert'],
    lastVerifiedDate: '2026-12-14',
  },

  'rev-land-passbook': {
    description:
      'Online application for an official Jammu & Kashmir Land Passbook (Kisan Passbook / Zameen Passbook)—a consolidated, authenticated booklet listing all agricultural land holdings across Khewat and Khasra numbers for Kisan Credit Card (KCC), crop loans, and government subsidies.',
    issuingAuthority: 'Tehsildar / Revenue Department, Govt. of Jammu & Kashmir',
    officialFee: '₹100 (Statutory Revenue Passbook Fee)',
    cscCharge: '₹70 (CSC Facilitation Charge)',
    eligibility:
      'Recorded agricultural landowners and farmers in Jammu & Kashmir whose ownership is mutated in the village Jamabandi.',
    requirements: [
      'Landowner Aadhaar Card and two passport-size photographs',
      'Latest Jamabandi / Khewat / Khata / Khasra particulars of all holdings in the village',
      'Active mobile number for OTP and delivery updates',
    ],
    estimatedTime: '7–15 working days',
    officialUrl: 'https://landrecords.jk.gov.in/',
    stepFlow: [
      'Retrieve accurate Khewat, Khata, and Khasra numbers from landrecords.jk.gov.in.',
      'Submit the Land Passbook application on J&K ServicePlus with landowner photo and identity proofs.',
      'Pay the ₹100 statutory fee and track Patwari verification and Tehsildar certification.',
      'Receive your authenticated Land Passbook (digital/printed) ready for KCC and bank credit applications.',
    ],
    staffChecks: [
      'Confirm all Khewat numbers owned by the farmer in the village are included so total holding area is reflected accurately.',
      'Ensure land mutation is already attested in the applicant’s own name.',
    ],
    rejectionReasons: [
      'Land still recorded in a deceased father’s/grandfather’s name without completed inheritance mutation.',
      'Mismatched Khewat or village particulars.',
    ],
    importantInstructions: [
      'Whenever you buy, sell, or inherit additional land, request an update to your Land Passbook so bank and subsidy records stay synchronized.',
    ],
    faqs: [
      {
        question: 'Can a J&K Land Passbook be used for Kisan Credit Card (KCC) bank loans?',
        answer: 'Yes. Banks accept the Tehsildar-verified Land Passbook alongside current Jamabandi/Girdawari extracts for KCC and agricultural credit processing.',
      },
    ],
    relatedServiceIds: ['rev-jamabandi', 'rev-girdawari', 'csc-pmkisan', 'jk-horticulture-passbook'],
    lastVerifiedDate: '2026-12-14',
  },

  'rev-legal-heir': {
    description:
      'Application assistance for Legal Heir / Surviving Family Members Certificate in Jammu & Kashmir—establishing the lawful surviving heirs of a deceased citizen for bank account settlement, pension/GPF/gratuity release, insurance claims, and property mutation.',
    issuingAuthority: 'Tehsildar / SDM (Revenue Dept., Govt. of Jammu & Kashmir)',
    officialFee: '₹100 (Statutory Revenue Application Fee)',
    cscCharge: '₹70 (CSC Facilitation Charge)',
    eligibility:
      'Surviving spouse, children, parents, or lawful next-of-kin of a deceased resident of Jammu & Kashmir.',
    requirements: [
      'Official Death Certificate of the deceased person',
      'Aadhaar Cards of the applicant and ALL surviving legal heirs (including married daughters and surviving parents)',
      'Family Ration Card / Shajra Nasab (Family Tree)',
      'Attested Affidavit listing all surviving legal heirs and declaring no heir has been concealed',
      'Witness / Numberdar / Chowkidar verification details',
    ],
    estimatedTime: '15–30 working days (includes local Patwari inquiry and objection notice period)',
    officialUrl: 'https://serviceonline.gov.in/jammu/',
    stepFlow: [
      'Verify the official Death Certificate and list every surviving Class-I/lawful heir accurately.',
      'Prepare the notarized/Executive Magistrate Legal Heir Affidavit along with copies of all heirs’ Aadhaar cards.',
      'Submit the application online on J&K ServicePlus under the deceased’s resident Tehsil.',
      'Facilitate Patwari/Naib Tehsildar field verification and local witness confirmation.',
      'Download the digitally signed Legal Heir Certificate once issued by the Tehsildar.',
    ],
    staffChecks: [
      'Verify EVERY surviving heir (spouse, sons, daughters, mother) is disclosed—omitting even one heir invalidates the certificate.',
      'Confirm whether the bank/court requires a Tehsildar Legal Heir Certificate or a Civil Court Succession Certificate (often required for high-value movable assets/securities).',
    ],
    rejectionReasons: [
      'Concealing or omitting any surviving heir (such as married daughters or parents).',
      'Missing certified Death Certificate or mismatched name spelling of the deceased across documents.',
    ],
    importantInstructions: [
      'A Tehsildar Legal Heir Certificate establishes family relationship for pensions, bank settlements, and mutations; if there is a dispute or high-value investment claim, banks/institutions may ask for a Civil Court Succession Certificate.',
    ],
    faqs: [
      {
        question: 'Must married daughters be included in a Legal Heir Certificate?',
        answer: 'Yes. Under law, married daughters are lawful heirs and must always be truthfully listed in the application and family tree.',
      },
    ],
    relatedServiceIds: ['jk-death-cert', 'rev-shajra-nasab', 'rev-attestation-mutation', 'jk-dependent-cert'],
    lastVerifiedDate: '2026-12-14',
  },

  'rev-demarcation': {
    description:
      'Formal online application for Measurement and Demarcation of Land (Nishandehi) in Jammu & Kashmir—requesting an authorized Revenue team (Naib Tehsildar / Girdawar / Patwari) to measure plot boundaries on the spot using Aks Masavi and Field Book records.',
    issuingAuthority: 'Tehsildar / Assistant Collector First Class, Revenue Dept., Govt. of J&K',
    officialFee: '₹100 (Statutory Demarcation Application Fee)',
    cscCharge: '₹70 (CSC Facilitation Charge)',
    eligibility:
      'Recorded landowners or co-sharers in Jammu & Kashmir needing official boundary identification before fencing, construction, sale, or resolving boundary overlap.',
    requirements: [
      'Applicant Aadhaar Card',
      'Latest certified Jamabandi, Aks Masavi (Village Map), and Field Book extract',
      'Exact District, Tehsil, Village (Moza), Khewat, and Khasra numbers to be demarcated',
      'Names and addresses of adjoining neighbouring Khasra owners (for official prior notice)',
    ],
    estimatedTime: '15–30 working days (depends on Tehsil demarcation schedule & notice to neighbours)',
    officialUrl: 'https://serviceonline.gov.in/jammu/',
    stepFlow: [
      'Obtain current Jamabandi, Aks Masavi, and Field Book measurements for your Khasra plot.',
      'Submit the Land Demarcation (Nishandehi) request on J&K ServicePlus listing adjoining landowners.',
      'Pay the ₹100 statutory fee and track team constitution by the Tehsildar.',
      'Attend the scheduled on-spot measurement with boundary stones/markers and sign the demarcation memo (Fard Nishandehi).',
      'Obtain the certified Demarcation Report signed by the Revenue Officer.',
    ],
    staffChecks: [
      'Check that adjoining neighbour details are provided so the Tehsil notice cannot be challenged later for lack of notice.',
      'Confirm no active Civil Court stay prohibits demarcation on the plot.',
    ],
    rejectionReasons: [
      'Applying for demarcation of an un-partitioned joint Khewat without specifying co-sharer consent (partition may be required first).',
      'Missing Aks Masavi or Field Book references.',
    ],
    importantInstructions: [
      'Always keep witnesses and boundary markers ready on the scheduled Nishandehi date so the revenue team can complete measurements in one visit.',
    ],
    faqs: [
      {
        question: 'Can Revenue officials demarcate a plot if there is a pending Civil Court stay?',
        answer: 'No. If a competent court has stayed proceedings on the Khasra number, demarcation can proceed only as directed by the court.',
      },
    ],
    relatedServiceIds: ['rev-aks-masavi', 'rev-field-book', 'rev-jamabandi', 'rev-clu'],
    lastVerifiedDate: '2026-12-14',
  },

  'rev-prc-files': {
    description:
      'Certified archival copy request for old Permanent Resident Certificate (PRC / State Subject) files from Jammu & Kashmir Tehsil/DC record rooms—widely used as primary documentary proof when applying for J&K Domicile Certificates or verifying ancestral lineage.',
    issuingAuthority: 'Deputy Commissioner / Tehsildar Record Room, Govt. of Jammu & Kashmir',
    officialFee: '₹100 (Statutory Revenue Archive Copy Fee)',
    cscCharge: '₹70 (CSC Facilitation Charge)',
    eligibility:
      'Former PRC holders or their children/descendants seeking a verified archival copy of a misplaced or damaged J&K PRC file.',
    requirements: [
      'Applicant Aadhaar Card',
      'PRC Holder’s Full Name, Father’s Name, Village/Mohalla, and Tehsil',
      'PRC File Number / Issuing Office / Approximate Year of Issuance (if available)',
      'Relationship proof (Ration Card / Birth / Matriculation certificate) if applying for parent’s PRC file',
    ],
    estimatedTime: '7–15 working days',
    officialUrl: 'https://serviceonline.gov.in/jammu/',
    stepFlow: [
      'Compile all available clues about the original PRC (holder name, parentage, issuing Tehsil/DC office, year, or old photocopy).',
      'File the PRC File Copy request on J&K ServicePlus with identity and linkage proofs.',
      'Pay the ₹100 statutory fee and track Record Room search.',
      'Collect the certified archival copy of the PRC file for Domicile or legal use.',
    ],
    staffChecks: [
      'Verify exact issuing office (DC Office vs Tehsil Office) from the issuance year so archive retrieval does not stall.',
    ],
    rejectionReasons: [
      'Searching under the wrong issuing Tehsil or providing mismatched ancestor names.',
    ],
    importantInstructions: [
      'Under current J&K rules, fresh PRCs are no longer issued—citizens apply for a J&K Domicile Certificate, for which an old PRC (or parent’s PRC file copy) serves as the fastest supporting document.',
    ],
    faqs: [
      {
        question: 'Can I use my father’s certified PRC file copy to apply for my J&K Domicile Certificate?',
        answer: 'Yes. Children of PRC holders can obtain their J&K Domicile Certificate directly using their parent’s verified PRC alongside Birth/Matriculation and Aadhaar proof.',
      },
    ],
    relatedServiceIds: ['jk-domicile-cert', 'rev-chulah-chowkidara', 'rev-shajra-nasab'],
    lastVerifiedDate: '2026-12-14',
  },

  'rev-property-cert': {
    description:
      'Official Immovable Property / Solvency Certificate issued by the Tehsildar/Deputy Commissioner in Jammu & Kashmir certifying recorded land and building ownership value—required for contractor registration, court sureties, bank guarantees, and student visa sponsorships.',
    issuingAuthority: 'Tehsildar / Deputy Commissioner, Revenue Dept., Govt. of Jammu & Kashmir',
    officialFee: '₹100 (Statutory Revenue Application Fee)',
    cscCharge: '₹70 (CSC Facilitation Charge)',
    eligibility:
      'Recorded property owners in Jammu & Kashmir seeking official valuation and ownership certification of immovable assets.',
    requirements: [
      'Applicant Aadhaar Card & passport-size photograph',
      'Latest certified Jamabandi / Sale Deed / House ownership documents',
      'Non-Encumbrance status / self-declaration confirming property is free from mortgage/liabilities',
      'Purpose statement (e.g., Contractor Registration, Court Surety, Visa Sponsorship)',
    ],
    estimatedTime: '7–14 working days',
    officialUrl: 'https://serviceonline.gov.in/jammu/',
    stepFlow: [
      'Gather latest Jamabandi extracts covering all Khewat/Khasra assets to be valued.',
      'Submit the Property Certificate request on J&K ServicePlus with non-encumbrance affidavit.',
      'Pay the ₹100 statutory fee and track Patwari valuation (based on prevailing J&K Stamp Duty circle rates) and Tehsildar/DC approval.',
      'Download the signed Property Certificate PDF.',
    ],
    staffChecks: [
      'Check the minimum valuation amount required by the requesting bank, court, or contracting department before selecting Khasra plots.',
      'Verify land is free from prior bank mortgage or court attachment.',
    ],
    rejectionReasons: [
      'Including mortgaged or disputed joint-family land without co-sharer partition/consent.',
      'Incomplete Jamabandi extracts.',
    ],
    importantInstructions: [
      'Revenue property valuation is computed strictly against notified government Stamp Duty circle rates rather than informal market estimates.',
    ],
    faqs: [
      {
        question: 'Who values the land for a J&K Property Certificate?',
        answer: 'The Patwari and Tehsildar calculate valuation based on the official notified circle rates for that village and land category.',
      },
    ],
    relatedServiceIds: ['rev-jamabandi', 'rev-encumbrance-cert', 'rev-income-cert'],
    lastVerifiedDate: '2026-12-14',
  },

  'rev-shajra-nasab': {
    description:
      'Certified Extract of Shajra Nasab (Genealogical Family Tree / Kursi Nama) from Jammu & Kashmir Revenue records tracing ancestral lineage across generations—essential for Inheritance Mutation (Wirasat), Legal Heir Certificates, ancestral property partitions, and reservation lineage proof.',
    issuingAuthority: 'Patwari Halqa / Tehsildar, Revenue Dept., Govt. of Jammu & Kashmir',
    officialFee: '₹100 (Statutory Revenue Extract Fee)',
    cscCharge: '₹70 (CSC Facilitation Charge)',
    eligibility:
      'Family members, legal heirs, and landowners requiring official pedigree verification recorded in village revenue books.',
    requirements: [
      'Applicant Aadhaar Card',
      'District, Tehsil, Village (Moza), and Khewat Number',
      'Names of ancestors (Father, Grandfather, Great-Grandfather) and surviving family branches',
      'Death Certificate(s) if updating current generation lineage',
    ],
    estimatedTime: '5–10 working days',
    officialUrl: 'https://serviceonline.gov.in/jammu/',
    stepFlow: [
      'Write down the exact generational names from your earliest recorded Khewat ancestor down to present heirs.',
      'Submit the Shajra Nasab extract request on J&K ServicePlus under the concerned village and Tehsil.',
      'Pay the ₹100 statutory fee and assist with Patwari/Numberdar pedigree verification.',
      'Collect the certified Shajra Nasab bearing official Patwari and Tehsildar signatures.',
    ],
    staffChecks: [
      'Ensure all branches (both male and female descendants) are truthfully listed to prevent future legal challenges during mutation.',
    ],
    rejectionReasons: [
      'Inconsistent spelling of ancestors compared with the settlement Jamabandi.',
      'Omitting deceased or female siblings from the pedigree chart.',
    ],
    importantInstructions: [
      'Keep a certified Shajra Nasab safely with your Jamabandi—it significantly speeds up Legal Heir and Inheritance Mutation proceedings.',
    ],
    faqs: [
      {
        question: 'Is Shajra Nasab required for Inheritance Mutation (Wirasat) in J&K?',
        answer: 'Yes. Revenue authorities rely on the attested Shajra Nasab (pedigree table) and Death Certificate to distribute inherited shares accurately among lawful heirs.',
      },
    ],
    relatedServiceIds: ['rev-legal-heir', 'rev-attestation-mutation', 'rev-jamabandi', 'rev-chulah-chowkidara'],
    lastVerifiedDate: '2026-12-14',
  },

  // ======================== J&K STATE E-SERVICES (23) ========================
  'jk-domicile-cert': {
    description:
      'Online application for Jammu & Kashmir Domicile Certificate through the official J&K e-UNNAT (ServicePlus) portal—mandatory for JKSSB/JKPSC recruitment, BOPEE/university state-quota admissions, and J&K government welfare schemes.',
    issuingAuthority: 'Tehsildar (Competent Authority) via J&K e-UNNAT / ServicePlus',
    officialFee: '₹20 (Statutory J&K Domicile Fee)',
    cscCharge: '₹70 (CSC Facilitation Charge)',
    eligibility:
      'PRC holders and their children, citizens who have resided in J&K for 15 years, students who studied in J&K for 7 years and appeared in Class 10th/12th examination from a J&K institution, registered migrants, and children of Central Govt/PSU/All-India Service employees who served in J&K for 10 years.',
    requirements: [
      'Applicant Aadhaar Card and recent color passport-size photograph',
      'Permanent Resident Certificate (PRC) of self or parent (fastest route)',
      'OR 15-Year Residence Proof (Ration Card / Voter List / Utility Bills / Revenue Record) OR 7-Year Study + 10th/12th J&K Board Marks Cards',
      'Birth Certificate / Class 10th Certificate proving parentage (when applying via Parent’s PRC)',
      'Active mobile number for e-UNNAT OTP and SMS alerts',
    ],
    estimatedTime: '7–15 working days (statutory ceiling up to 30 days under PSGA)',
    officialUrl: 'https://serviceonline.gov.in/jammu/',
    stepFlow: [
      'Identify the correct eligibility category (PRC Holder, Child of PRC Holder, 15-Year Resident, or 7-Year Study + 10th/12th).',
      'Scan original supporting documents cleanly as legible PDFs.',
      'Submit the Domicile application on J&K e-UNNAT (serviceonline.gov.in/jammu) under your resident Tehsil.',
      'Pay the ₹20 statutory fee and save your Reference Number to track Tehsildar verification.',
      'Download the digitally signed QR-coded J&K Domicile Certificate PDF upon approval.',
    ],
    staffChecks: [
      'Confirm candidate Name, Father’s Name, and DOB match Class 10th certificate and Aadhaar identically (critical for JKSSB/JKPSC verification).',
      'Verify the exact eligibility sub-clause and upload legible copies of both sides of parent’s PRC where applicable.',
    ],
    rejectionReasons: [
      'Uploading illegible or cropped PRC/Ration Card scans.',
      'Name spelling mismatch between parent’s PRC and applicant’s Matriculation/Aadhaar certificate.',
      'Selecting the wrong Tehsil jurisdiction.',
    ],
    importantInstructions: [
      'Under the J&K Public Services Guarantee Act (PSGA), Domicile Certificates have a fixed statutory timeline. Keep your digitally signed PDF backed up in DigiLocker.',
    ],
    faqs: [
      {
        question: 'Does a J&K Domicile Certificate expire or require renewal?',
        answer: 'No. Once issued by the competent Tehsildar, a J&K Domicile Certificate has permanent validity and does not require renewal.',
      },
      {
        question: 'Can a student born outside J&K apply using their father’s or mother’s old PRC?',
        answer: 'Yes. Children of PRC holders are eligible for J&K Domicile by submitting the parent’s PRC along with Birth/Matriculation certificate linking parentage.',
      },
    ],
    relatedServiceIds: ['jk-rba-cert', 'jk-ews-cert', 'rev-prc-files', 'rev-income-cert'],
    lastVerifiedDate: '2026-12-14',
  },

  'jk-rba-cert': {
    description:
      'Online filing and verification guidance for Resident of Backward Area (RBA) Category Certificate in Jammu & Kashmir under the J&K Reservation Act—required for claiming RBA reservation in JKSSB, JKPSC, BOPEE, and J&K admissions.',
    issuingAuthority: 'Competent Revenue Authority (Tehsildar) via J&K e-UNNAT',
    officialFee: '₹30 (Statutory J&K Reservation Certificate Fee)',
    cscCharge: '₹70 (CSC Facilitation Charge)',
    eligibility:
      'Bonafide residents of villages officially notified as Backward Areas in Jammu & Kashmir who have resided there for the prescribed continuous period (15 years) and whose family annual income falls below the notified statutory ceiling (excluding specified constitutional/service exclusions).',
    requirements: [
      'J&K Domicile Certificate and Aadhaar Card',
      'Notified RBA Village Residence Proof (Ration Card / Voter List / Patwari 15-year residence report)',
      'Valid Annual Family Income Certificate / Salary Slip / Income Affidavit within notified RBA ceiling',
      'Recent passport-size photograph and RBA declaration affidavit',
      'Previous RBA Certificate (for renewal applications)',
    ],
    estimatedTime: '15 working days (statutory PSGA timeline subject to Patwari & Tehsildar verification)',
    officialUrl: 'https://serviceonline.gov.in/jammu/',
    stepFlow: [
      'Confirm your village (Moza) appears in the official notified J&K RBA villages list.',
      'Verify gross annual family income falls below the notified RBA ceiling and obtain/prepare income declarations.',
      'Submit the RBA application online on J&K e-UNNAT with Domicile, Ration Card, Income proof, and affidavit.',
      'Pay the ₹30 statutory fee and follow up with Patwari/Naib Tehsildar field verification.',
      'Download the digitally signed RBA Certificate PDF and note its exact validity end date.',
    ],
    staffChecks: [
      'Check RBA validity period—unlike SC/ST, RBA certificates are time-bound and MUST be valid on the recruitment closing date.',
      'Verify whether any family member’s income exceeds the statutory RBA ceiling.',
    ],
    rejectionReasons: [
      'Village not included in the latest notified RBA schedule (or merged into an excluded municipal area).',
      'Annual family income exceeding the prescribed RBA limit or omitting a salaried parent’s salary slip.',
      'Applying for renewal after an exam’s closing date (expired RBA is rejected during JKSSB/BOPEE document verification).',
    ],
    importantInstructions: [
      'Always check the expiry date printed on your RBA Certificate and initiate renewal at least 30 days before expiry so you never miss a JKSSB or BOPEE cutoff.',
    ],
    faqs: [
      {
        question: 'Is an RBA certificate valid for Central Government exams like SSC or UPSC?',
        answer: 'No. RBA is a Jammu & Kashmir UT reservation category valid for J&K UT jobs (JKSSB/JKPSC) and J&K state-quota admissions (BOPEE/KU/CUS), not Central OBC/SC/ST quotas.',
      },
    ],
    relatedServiceIds: ['jk-domicile-cert', 'rev-income-cert', 'jk-ews-cert', 'jk-alc-ib-cert'],
    lastVerifiedDate: '2026-12-14',
  },

  'jk-obc-cert': {
    description:
      'Online application assistance for Other Backward Classes (OBC / OSC — Social Caste) Category Certificate in Jammu & Kashmir (both J&K UT OBC format and Central OBC Non-Creamy Layer format for SSC, RRB, UPSC, IBPS, and NTA admissions).',
    issuingAuthority: 'Competent Revenue Authority (Tehsildar) via J&K e-UNNAT',
    officialFee: '₹30 (Statutory J&K Category Certificate Fee)',
    cscCharge: '₹70 (CSC Facilitation Charge)',
    eligibility:
      'Members of socially and educationally backward classes notified in the J&K OBC list (for UT quota) or Central OBC List for J&K (for Central exams) who satisfy Non-Creamy Layer (NCL) income and service norms.',
    requirements: [
      'J&K Domicile Certificate and Aadhaar Card',
      'Ancestral / Revenue caste proof (Jamabandi / School Register / Father’s OBC/OSC certificate / Patwari caste verification)',
      'Valid Annual Family Income Certificate / Non-Creamy Layer declaration affidavit',
      'Ration Card and recent passport-size photograph',
    ],
    estimatedTime: '15–30 working days',
    officialUrl: 'https://serviceonline.gov.in/jammu/',
    stepFlow: [
      'Confirm whether you need J&K UT OBC format (JKSSB/JKPSC/BOPEE) or Central OBC-NCL format (SSC/RRB/NEET/UPSC) — verify your caste appears on the respective notified list.',
      'Gather caste lineage proof (Revenue record/school record/parent’s certificate) and current family income proof.',
      'Submit online on J&K e-UNNAT (serviceonline.gov.in/jammu) and pay the ₹30 statutory fee.',
      'Track Patwari/Naib Tehsildar verification and download the digitally signed OBC certificate PDF.',
    ],
    staffChecks: [
      'Double-check Central List vs UT List inclusion—some J&K OBC castes differ from the Central NCBC list.',
      'Verify Non-Creamy Layer (NCL) financial year validity matches recruitment notification requirements.',
    ],
    rejectionReasons: [
      'Submitting a J&K State OSC/OBC certificate for a Central exam (SSC/RRB/UPSC) that mandates the Central OBC-NCL Annexure format.',
      'Falling within Creamy Layer criteria (income/Group-A/B parent service rules).',
    ],
    importantInstructions: [
      'Central OBC-NCL certificates must typically be issued within the relevant financial year specified in the SSC, UPSC, or NTA notification.',
    ],
    faqs: [
      {
        question: 'What happened to the old OSC (Weak & Under-Privileged Classes) category in J&K?',
        answer: 'Following J&K reservation amendments, notified OSC communities were consolidated under the expanded J&K OBC list; holders should obtain the updated OBC certificate format via e-UNNAT.',
      },
    ],
    relatedServiceIds: ['jk-pahari-cert', 'jk-rba-cert', 'jk-domicile-cert', 'rev-income-cert'],
    lastVerifiedDate: '2026-12-14',
  },

  'jk-st-cert': {
    description:
      'Online application for Scheduled Tribe (ST) Category Certificate in Jammu & Kashmir (including notified ST-1 and ST-2 communities as per J&K Reservation Rules) via J&K e-UNNAT for UT and Central recruitment, admissions, and tribal welfare scholarships.',
    issuingAuthority: 'Competent Revenue Authority (Tehsildar) via J&K e-UNNAT',
    officialFee: '₹30 (Statutory Certificate Fee)',
    cscCharge: '₹70 (CSC Facilitation Charge)',
    eligibility:
      'Bonafide members of Scheduled Tribes notified for the Union Territory of Jammu & Kashmir (such as Gujjar, Bakerwal, Gaddi, Sippi, Balti, Beda, Bot, Brokpa, Changpa, Garra, Mon, Purigpa, and notified ST communities under Constitutional Orders).',
    requirements: [
      'J&K Domicile Certificate and Aadhaar Card',
      'Ancestral / Revenue Tribal Lineage Proof (Jamabandi, Father/Grandfather ST Certificate, or School Admission Register extract)',
      'Ration Card, Shajra Nasab / family lineage declaration, and passport-size photograph',
      'Self-declaration affidavit confirming tribal community status',
    ],
    estimatedTime: '15 working days',
    officialUrl: 'https://serviceonline.gov.in/jammu/',
    stepFlow: [
      'Verify your tribe name exactly as spelled in the Constitution (Jammu & Kashmir) Scheduled Tribes Order.',
      'Compile ancestral revenue/school lineage proof and Domicile Certificate.',
      'File online on J&K e-UNNAT under the applicant’s resident Tehsil and pay the ₹30 fee.',
      'Complete Patwari/Numberdar community verification and download the digitally signed ST Certificate PDF.',
    ],
    staffChecks: [
      'Verify exact spelling of the notified tribe name and parental lineage in Jamabandi/school records.',
      'Check if candidate needs Central format countersignature for All-India UPSC/SSC/NEET quotas.',
    ],
    rejectionReasons: [
      'Missing ancestral documentary proof establishing tribal lineage from the paternal side.',
      'Mismatched tribe spelling or incomplete Shajra Nasab.',
    ],
    importantInstructions: [
      'Scheduled Tribe status is permanent by birth (no income ceiling applies), so keep your digitally signed ST certificate safely archived in DigiLocker.',
    ],
    faqs: [
      {
        question: 'Is there any annual family income limit for a Scheduled Tribe (ST) certificate?',
        answer: 'No. Unlike EWS, RBA, or OBC-NCL, Scheduled Tribe (ST) certificates do not have a Creamy Layer or income ceiling.',
      },
    ],
    relatedServiceIds: ['jk-pahari-cert', 'jk-sc-cert', 'jk-domicile-cert', 'edu-scholarship'],
    lastVerifiedDate: '2026-12-14',
  },

  'jk-sc-cert': {
    description:
      'Online application assistance for Scheduled Caste (SC) Category Certificate in Jammu & Kashmir via J&K e-UNNAT for UT-level recruitment (JKSSB/JKPSC), Central exams (SSC/RRB/UPSC/NTA), higher education quotas, and Post-Matric SC scholarships.',
    issuingAuthority: 'Competent Revenue Authority (Tehsildar) via J&K e-UNNAT',
    officialFee: '₹30 (Statutory Certificate Fee)',
    cscCharge: '₹70 (CSC Facilitation Charge)',
    eligibility:
      'Citizens belonging to Scheduled Caste communities notified under the Constitution (Jammu & Kashmir) Scheduled Castes Order who are bonafide residents/domiciles of J&K.',
    requirements: [
      'J&K Domicile Certificate and Aadhaar Card',
      'Caste Lineage Proof (Jamabandi / School Admission Register / Father’s SC Certificate)',
      'Ration Card and recent passport-size photograph',
      'Self-declaration affidavit confirming Scheduled Caste community',
    ],
    estimatedTime: '15 working days',
    officialUrl: 'https://serviceonline.gov.in/jammu/',
    stepFlow: [
      'Confirm your community appears in the official notified J&K Scheduled Castes schedule.',
      'Collect ancestral caste records, Ration Card, Domicile, and declaration affidavit.',
      'Submit online via J&K e-UNNAT and remit the ₹30 statutory fee.',
      'Track Patwari and Tehsildar verification and download the digitally signed SC Certificate PDF.',
    ],
    staffChecks: [
      'Check exact spelling of applicant and father’s name across Aadhaar, 10th marksheet, and ancestral caste record.',
      'Ensure statutory Constitutional Order reference is present for Central exam eligibility.',
    ],
    rejectionReasons: [
      'Applying without verified paternal caste lineage records or revenue extract.',
      'Spelling discrepancies across identity documents.',
    ],
    importantInstructions: [
      'Scheduled Caste certificates do not expire and carry no income ceiling; store your verified e-UNNAT PDF permanently.',
    ],
    faqs: [
      {
        question: 'Can a J&K e-UNNAT SC Certificate be used for SSC, RRB, and NEET All-India quota?',
        answer: 'Yes, provided it is issued by the competent Revenue Authority (Tehsildar/SDM) in the prescribed Constitutional Scheduled Castes format.',
      },
    ],
    relatedServiceIds: ['jk-st-cert', 'jk-obc-cert', 'jk-domicile-cert', 'edu-scholarship'],
    lastVerifiedDate: '2026-12-14',
  },

  'jk-alc-ib-cert': {
    description:
      'Online filing for Actual Line of Control / International Border (ALC / IB) Area Category Certificate in Jammu & Kashmir via e-UNNAT for residents living within the notified border belt claiming reservation in JKSSB, JKPSC, and BOPEE admissions.',
    issuingAuthority: 'Competent Revenue Authority (Tehsildar) via J&K e-UNNAT',
    officialFee: '₹30 (Statutory Certificate Fee)',
    cscCharge: '₹70 (CSC Facilitation Charge)',
    eligibility:
      'Bonafide residents living continuously in villages officially notified within the Actual Line of Control (ALC) or International Border (IB) belt of J&K who satisfy statutory residency and income norms.',
    requirements: [
      'J&K Domicile Certificate and Aadhaar Card',
      'Continuous Residence Proof in notified ALC/IB village (Ration Card / Voter List / Patwari Report)',
      'Annual Family Income Certificate / Income Affidavit within notified ceiling',
      'Recent passport-size photograph and self-declaration affidavit',
    ],
    estimatedTime: '15 working days',
    officialUrl: 'https://serviceonline.gov.in/jammu/',
    stepFlow: [
      'Confirm your village falls within the officially notified ALC/IB village schedule of J&K.',
      'Prepare Domicile, Ration Card, Income proof, and residence affidavit.',
      'Submit online on J&K e-UNNAT under your border Tehsil and pay the ₹30 statutory fee.',
      'Track Patwari/Tehsildar field verification and download your digitally signed ALC/IB Certificate.',
    ],
    staffChecks: [
      'Verify village notification status and check family income ceiling before submission.',
      'Note expiry date carefully for timely renewal prior to recruitment deadlines.',
    ],
    rejectionReasons: [
      'Village lying outside the officially notified ALC/IB distance schedule.',
      'Incomplete income declaration or expired renewal.',
    ],
    importantInstructions: [
      'Renew your ALC/IB certificate ahead of expiry so it remains valid on the last date of any JKSSB or BOPEE application.',
    ],
    faqs: [
      {
        question: 'Can I hold both RBA and ALC/IB certificates simultaneously?',
        answer: 'No. Under J&K Reservation Rules, an applicant can claim only one notified area-based category corresponding to their village’s official schedule.',
      },
    ],
    relatedServiceIds: ['jk-rba-cert', 'jk-domicile-cert', 'rev-income-cert'],
    lastVerifiedDate: '2026-12-14',
  },

  'jk-pahari-cert': {
    description:
      'Online application for Pahari Ethnic Group Category Certificate (ST-2 / Pahari Ethnic status under notified J&K reservation amendments) via J&K e-UNNAT for recruitment, professional college admissions, and scholarship benefits.',
    issuingAuthority: 'Competent Revenue Authority (Tehsildar) via J&K e-UNNAT',
    officialFee: '₹30 (Statutory Certificate Fee)',
    cscCharge: '₹70 (CSC Facilitation Charge)',
    eligibility:
      'Bonafide J&K Domicile holders belonging to the notified Pahari Ethnic Group (including Paddari Tribe, Koli, and Gadda Brahmin where separately notified under J&K ST-2 orders) verified through Revenue/Community records.',
    requirements: [
      'J&K Domicile Certificate and Aadhaar Card',
      'Community / Ancestral Lineage Proof (Revenue Jamabandi, Ration Card, Numberdar/Patwari verification report)',
      'Self-declaration affidavit confirming Pahari Ethnic community membership',
      'Recent passport-size photograph',
    ],
    estimatedTime: '15–30 working days',
    officialUrl: 'https://serviceonline.gov.in/jammu/',
    stepFlow: [
      'Verify latest J&K Social Welfare / Revenue guidelines for Pahari Ethnic Group (ST-2) certificate format.',
      'Assemble Domicile, Ration Card, ancestral revenue records, and declaration affidavit.',
      'Submit online on J&K e-UNNAT (serviceonline.gov.in/jammu) and pay the ₹30 statutory fee.',
      'Complete Patwari and Tehsildar verification and download the digitally signed certificate PDF.',
    ],
    staffChecks: [
      'Confirm whether the applicant needs the updated ST-2 Pahari Ethnic certificate replacing older PSP (Pahari Speaking People) certificates.',
      'Verify spelling consistency across all supporting documents.',
    ],
    rejectionReasons: [
      'Relying on an outdated PSP certificate format where the updated ST-2 Pahari Ethnic certificate is required.',
      'Missing ancestral or Numberdar/Patwari local community verification.',
    ],
    importantInstructions: [
      'Candidates holding older Pahari Speaking People (PSP) certificates should verify current JKSSB/BOPEE notification instructions and upgrade to the latest notified ST-2 Pahari Ethnic certificate.',
    ],
    faqs: [
      {
        question: 'Is my old PSP certificate still valid, or should I apply for the updated Pahari Ethnic certificate?',
        answer: 'Following the 2024 inclusion of the Pahari Ethnic Group in the Scheduled Tribes list (ST-2 in J&K), recruitment boards require the updated ST-2 Pahari Ethnic certificate issued by the Tehsildar.',
      },
    ],
    relatedServiceIds: ['jk-st-cert', 'jk-obc-cert', 'jk-domicile-cert'],
    lastVerifiedDate: '2026-12-14',
  },

  'jk-ews-cert': {
    description:
      'Online application for Economically Weaker Section (EWS) Income & Asset Certificate in Jammu & Kashmir (both Central 10% EWS format for SSC/UPSC/NEET/RRB and J&K UT EWS format) via J&K e-UNNAT.',
    issuingAuthority: 'Competent Revenue Authority (Tehsildar) via J&K e-UNNAT',
    officialFee: '₹30 (Statutory Certificate Fee)',
    cscCharge: '₹70 (CSC Facilitation Charge)',
    eligibility:
      'General (Unreserved) category citizens NOT covered under SC, ST, or OBC/RBA reservations, whose gross annual family income is below ₹8 lakh and whose family agricultural land and residential property fall within notified EWS asset limits.',
    requirements: [
      'J&K Domicile Certificate and Aadhaar Card',
      'Annual Family Income proof (under ₹8 lakh from all sources in the preceding financial year)',
      'Revenue Jamabandi / Land Holding verification report (confirming agricultural land & residential flat/plot fall below statutory EWS asset caps)',
      'Ration Card, passport-size photograph, and EWS Income & Asset Affidavit',
    ],
    estimatedTime: '15–45 working days (involves Patwari asset & income verification)',
    officialUrl: 'https://serviceonline.gov.in/jammu/',
    stepFlow: [
      'Verify you belong to the Unreserved (General) category and that combined family income and assets fall strictly below notified EWS limits.',
      'Obtain Patwari land-holding verification and prepare the EWS Income & Asset declaration affidavit.',
      'Select the exact required format (Central EWS vs J&K UT EWS) on J&K e-UNNAT and pay the ₹30 fee.',
      'Track Patwari, Naib Tehsildar, and Tehsildar approvals and download the digitally signed EWS Certificate.',
    ],
    staffChecks: [
      'Verify exact Financial Year ("Valid for the year 2026-27 based on income of FY 2025-26")—wrong financial year is the #1 cause of SSC/UPSC EWS rejection.',
      'Confirm agricultural land and residential plot measurements meet both J&K and Central EWS norms.',
    ],
    rejectionReasons: [
      'Submitting an EWS certificate issued for the previous financial year after 31 March.',
      'Family holding agricultural land or residential property above the prescribed EWS ceiling.',
      'Applying for EWS while already belonging to an SC, ST, or OBC/RBA community.',
    ],
    importantInstructions: [
      'EWS Certificates are valid for ONE financial year only (1 April to 31 March). Apply for a fresh EWS certificate every April if appearing for upcoming exams.',
    ],
    faqs: [
      {
        question: 'Does my EWS certificate remain valid for next year’s exams?',
        answer: 'No. Every EWS certificate is valid only for the single financial year printed on it (1 April – 31 March) based on the preceding financial year’s income.',
      },
    ],
    relatedServiceIds: ['rev-income-cert', 'rev-jamabandi', 'jk-domicile-cert', 'jk-rba-cert'],
    lastVerifiedDate: '2026-12-14',
  },

  'jk-birth-cert': {
    description:
      'Assisted online filing for Birth Certificate registration, Child Name Inclusion on an existing unnamed birth record, and delayed Birth Certificate (beyond 1 year with Magistrate order) under the Civil Registration System (CRS) & J&K Municipal/Rural Registrars.',
    issuingAuthority: 'Registrar of Births & Deaths (Municipal Committee/Corporation / Rural Health Block / CRS India)',
    officialFee: '₹30 (Statutory Registration/Copy Fee; nominal late fee if delayed)',
    cscCharge: '₹70 (CSC Facilitation Charge)',
    eligibility:
      'Parents or legal guardians registering a birth occurring in Jammu & Kashmir (within 21 days free, 21 days–1 year with Registrar/Tehsildar permission, or beyond 1 year with SDM/Executive Magistrate order).',
    requirements: [
      'Hospital Discharge Slip / Birth Summary (or ASHA/Chowkidar report for home birth)',
      'Parents’ Aadhaar Cards and Marriage Certificate / Ration Card',
      'Existing Birth Registration Number (mandatory for Child Name Inclusion)',
      'Non-Availability Certificate (NAC) + Magistrate Order & Affidavit (mandatory if registering more than 1 year after birth)',
    ],
    estimatedTime: '7–30 working days (delayed registrations depend on Magistrate order processing)',
    officialUrl: 'https://dc.crsorgi.gov.in/',
    stepFlow: [
      'Check whether the birth occurred inside a Municipal area (SMC/JMC/MC) or Rural area (Health/CRS) and verify time elapsed since birth.',
      'For newborn or name inclusion, submit hospital slip and parents’ Aadhaar details on the J&K e-UNNAT / CRS portal.',
      'For delayed births (>1 year), apply first for Non-Availability Certificate and obtain Magistrate order before final entry.',
      'Download the QR-coded official Birth Certificate PDF once signed by the Registrar.',
    ],
    staffChecks: [
      'Verify exact spelling of Child’s Name, Father’s Name, Mother’s Name, and exact Date & Place of Birth—corrections later are strictly restricted under the RBD Act.',
      'Check whether the hospital already uploaded the preliminary CRS entry so you file Name Inclusion instead of a duplicate birth registration.',
    ],
    rejectionReasons: [
      'Filing a fresh registration when the hospital already generated a CRS birth record without the baby’s name.',
      'Applying for a delayed birth (>1 year) without a Non-Availability Certificate and Magistrate Order.',
    ],
    importantInstructions: [
      'Under the Registration of Births and Deaths (Amendment) Act, a digital Birth Certificate is now a primary single proof of Date of Birth for school admissions, passports, and Aadhaar—verify every letter before final entry.',
    ],
    faqs: [
      {
        question: 'My child’s hospital Birth Certificate has a blank name—how do I add the name?',
        answer: 'Do not file a new Birth Certificate. Submit a Child Name Inclusion request using the existing Registration Number and parents’ Aadhaar cards.',
      },
    ],
    relatedServiceIds: ['jk-death-cert', 'csc-passport', 'csc-ration', 'jk-domicile-cert'],
    lastVerifiedDate: '2026-12-14',
  },

  'jk-death-cert': {
    description:
      'Online registration and copy retrieval for official Death Certificates and Non-Availability Certificates (NAC) in Jammu & Kashmir via CRS / Municipal / e-UNNAT—essential for family pension transfer, bank/insurance claims, Legal Heir certificates, and Inheritance Mutation.',
    issuingAuthority: 'Registrar of Births & Deaths (Municipal / Rural Health Registrar / CRS India)',
    officialFee: '₹30 (Statutory Fee; nominal late fee for delayed registrations)',
    cscCharge: '₹70 (CSC Facilitation Charge)',
    eligibility:
      'Next-of-kin or family members registering a death that occurred within Jammu & Kashmir (normal within 21 days, or delayed with Registrar/Magistrate verification).',
    requirements: [
      'Hospital Death Summary / Medical Certificate of Cause of Death (or Chowkidar/Numberdar report for home death)',
      'Aadhaar Card of the deceased and of the applicant/informant',
      'Ration Card / Residence proof of the deceased',
      'Non-Availability Certificate + Magistrate Order & Affidavit (mandatory if registering more than 1 year after death)',
    ],
    estimatedTime: '7–30 working days',
    officialUrl: 'https://dc.crsorgi.gov.in/',
    stepFlow: [
      'Verify place of death (Hospital/Municipal vs Rural Village) to select the exact Registrar jurisdiction.',
      'Submit the informant details, exact Date of Death, and Aadhaar copies on CRS / J&K e-UNNAT.',
      'Complete local Registrar verification (or SDM order if delayed over 1 year).',
      'Download the digitally signed QR-verified Death Certificate PDF.',
    ],
    staffChecks: [
      'Ensure the deceased’s Name and Father/Husband Name match bank passbook, Jamabandi, and pension PPO identically so succession claims face zero hurdles.',
    ],
    rejectionReasons: [
      'Applying under the residence Registrar when the death occurred in a hospital in another municipality (Death is ALWAYS registered at the Place of Occurrence).',
      'Delayed registration filed without Magistrate Order.',
    ],
    importantInstructions: [
      'By law, a Death Certificate must always be registered at the exact Place of Death (e.g., SMC if death occurred in a Srinagar hospital), not necessarily the home village.',
    ],
    faqs: [
      {
        question: 'If a Qazigund resident passed away in a Srinagar hospital, where is the Death Certificate issued?',
        answer: 'It is issued by the Registrar of the place where the death occurred (Srinagar Municipal Corporation), using the hospital’s official death intimation.',
      },
    ],
    relatedServiceIds: ['rev-legal-heir', 'rev-attestation-mutation', 'jk-dependent-cert', 'jk-birth-cert'],
    lastVerifiedDate: '2026-12-14',
  },

  'jk-marriage-cert': {
    description:
      'Online application and appointment scheduling for official Marriage Registration Certificate before the Registrar of Marriages in Jammu & Kashmir—required for spouse passport endorsement, dependent visas, bank/insurance nominations, and family migration.',
    issuingAuthority: 'Registrar of Marriages (Tehsildar / Sub-Registrar / Municipal Registrar) via J&K e-UNNAT',
    officialFee: '₹50 (Statutory Registration Fee)',
    cscCharge: '₹70 (CSC Facilitation Charge)',
    eligibility:
      'Legally wedded couples residing or married within Jammu & Kashmir where the bridegroom is at least 21 years old and the bride is at least 18 years old.',
    requirements: [
      'Aadhaar Cards and Age Proof (Birth / Class 10th Certificate) of both Husband and Wife',
      'Nikahnama / Anand Karaj / Temple Marriage Certificate or Wedding Invitation Card + Couple Marriage Photographs',
      'Joint couple photograph and individual passport-size photos',
      'Aadhaar Cards of two witnesses (plus personal appearance of couple & witnesses before Registrar)',
      'Joint Marriage Affidavit',
    ],
    estimatedTime: '5–15 working days (after in-person Registrar appearance)',
    officialUrl: 'https://serviceonline.gov.in/jammu/',
    stepFlow: [
      'Gather identity proofs, age proofs, religious solemnization proof (Nikahnama/Wedding card), and two witnesses’ Aadhaar cards.',
      'Submit the online Marriage Registration form on J&K e-UNNAT and pay the ₹50 statutory fee.',
      'Appear together (Husband, Wife, and Witnesses) with originals on the allotted Registrar verification date.',
      'Download the digitally signed Marriage Registration Certificate PDF.',
    ],
    staffChecks: [
      'Verify exact bride and groom names, dates of birth, and wedding date match Nikahnama/religious proof and Aadhaar.',
      'Confirm both spouses meet statutory minimum marriage ages (21 male / 18 female).',
    ],
    rejectionReasons: [
      'Non-appearance of couple or witnesses on the scheduled Registrar date.',
      'Missing solemnization proof or age discrepancy.',
    ],
    importantInstructions: [
      'Carry all original identity proofs and marriage photographs on your Registrar appointment date for smooth same-day attestation.',
    ],
    faqs: [
      {
        question: 'Is a religious Nikahnama enough for foreign visas, or do I need a Government Marriage Certificate?',
        answer: 'Embassies, foreign universities, and Passport offices require a statutory Government Marriage Registration Certificate issued by the Registrar of Marriages.',
      },
    ],
    relatedServiceIds: ['csc-passport', 'csc-ration', 'jk-domicile-cert'],
    lastVerifiedDate: '2026-12-14',
  },

  'jk-character-cert': {
    description:
      'Online application for a Tehsildar-issued Character / Good Conduct Certificate in Jammu & Kashmir via e-UNNAT—required for college admissions, hostel allotments, local private/semi-government engagements, and administrative verifications.',
    issuingAuthority: 'Competent Revenue Authority (Tehsildar) via J&K e-UNNAT',
    officialFee: '₹30 (Statutory Certificate Fee)',
    cscCharge: '₹70 (CSC Facilitation Charge)',
    eligibility:
      'Bonafide residents of Jammu & Kashmir with clean local conduct verified by Numberdar/Chowkidar/Patwari and Police/Revenue checks where applicable.',
    requirements: [
      'Applicant Aadhaar Card and recent passport-size photograph',
      'J&K Domicile Certificate / Ration Card / Residence Proof',
      'Self-declaration confirming no adverse criminal conviction or pending misconduct',
      'Local Numberdar / Gazetted Officer endorsement (where sought by Tehsil)',
    ],
    estimatedTime: '7–20 working days',
    officialUrl: 'https://serviceonline.gov.in/jammu/',
    stepFlow: [
      'Confirm whether the requesting institution needs a Tehsildar Character Certificate or J&K Police CID Verification (PCC).',
      'Submit the application on J&K e-UNNAT with Aadhaar, Domicile, photo, and declaration.',
      'Pay the ₹30 statutory fee and track Patwari/Tehsildar verification.',
      'Download the digitally signed Character Certificate PDF.',
    ],
    staffChecks: [
      'Clarify upfront: passports, overseas jobs, and government appointment verifications require Police Verification (jkpolice.gov.in / Passport Seva PCC), NOT a Tehsildar Character Certificate.',
    ],
    rejectionReasons: [
      'Applying in the wrong Tehsil or leaving address verification details incomplete.',
    ],
    importantInstructions: [
      'Tehsildar Character Certificates are generally valid for 6 months from the date of issue.',
    ],
    faqs: [
      {
        question: 'Is Tehsildar Character Certificate accepted for Gulf/foreign employment visas?',
        answer: 'No. Overseas employment and immigration require a Police Clearance Certificate (PCC) via Passport Seva or J&K Police Citizen Portal.',
      },
    ],
    relatedServiceIds: ['jk-domicile-cert', 'csc-passport', 'edu-admissions'],
    lastVerifiedDate: '2026-12-14',
  },

  'jk-dependent-cert': {
    description:
      'Online filing for Official Family Dependent Certificate in Jammu & Kashmir via e-UNNAT—certifying legal financial dependency on a deceased or serving government employee for compassionate appointment (SRO-43 / RAS), family pension, or rehabilitation relief.',
    issuingAuthority: 'Deputy Commissioner / Assistant Commissioner Revenue (ACR) / Tehsildar via J&K e-UNNAT',
    officialFee: '₹30 (Statutory Certificate Fee)',
    cscCharge: '₹70 (CSC Facilitation Charge)',
    eligibility:
      'Lawful family members (spouse, son, unmarried daughter, or dependent sibling as per J&K rules) financially dependent on a deceased/incapacitated employee or breadwinner.',
    requirements: [
      'Death Certificate (in deceased cases) or Service/Retirement proof of breadwinner',
      'Aadhaar Cards of applicant and all family members + Ration Card',
      'No-Objection Certificates (NOC affidavits) from other eligible family members (for compassionate job claims)',
      'Income & Non-Employment Affidavit + Domicile Certificate',
    ],
    estimatedTime: '15–30 working days',
    officialUrl: 'https://serviceonline.gov.in/jammu/',
    stepFlow: [
      'Verify family composition, employment status of all members, and NOC affidavits from other heirs.',
      'Submit the Dependent Certificate application online on J&K e-UNNAT with complete merged proofs.',
      'Pay the ₹30 statutory fee and cooperate with Patwari/Tehsildar/ACR verification.',
      'Download the verified Dependent Certificate PDF once issued.',
    ],
    staffChecks: [
      'Ensure no other family member is already in regular government employment (disqualifies certain compassionate job claims).',
      'Check exact spelling match with the deceased employee’s Service Book.',
    ],
    rejectionReasons: [
      'Missing NOC affidavits from surviving spouse or siblings.',
      'Concealing an earning government-employed family member.',
    ],
    importantInstructions: [
      'For SRO-43 / J&K Rehabilitation Assistance Scheme (RAS) compassionate appointments, apply within the statutory timeframe prescribed after the employee’s demise.',
    ],
    faqs: [
      {
        question: 'Who issues the Dependent Certificate for compassionate appointment in J&K?',
        answer: 'It is processed through Tehsil field verification and issued by the competent Revenue Authority (Tehsildar / ACR / DC) on J&K e-UNNAT.',
      },
    ],
    relatedServiceIds: ['rev-legal-heir', 'jk-death-cert', 'rev-income-dependency', 'jk-unemployment-cert'],
    lastVerifiedDate: '2026-12-14',
  },

  'jk-unemployment-cert': {
    description:
      'Online application for official Unemployment Certificate in Jammu & Kashmir via e-UNNAT—required for Mission Youth / Mumkin / Tejaswini / PMEGP self-employment subsidy schemes, employment exchange verification, and welfare concessions.',
    issuingAuthority: 'Competent Revenue Authority (Tehsildar) via J&K e-UNNAT',
    officialFee: '₹30 (Statutory Certificate Fee)',
    cscCharge: '₹70 (CSC Facilitation Charge)',
    eligibility:
      'Educated or unskilled bonafide J&K residents who are not engaged in any regular Government, PSU, or formal salaried employment.',
    requirements: [
      'Applicant Aadhaar Card and passport-size photograph',
      'J&K Domicile Certificate and Ration Card',
      'Highest Educational Qualification Certificate / Employment Exchange Registration Card (if registered on jakemp.nic.in)',
      'Notarized / Self-Declaration Unemployment Affidavit',
    ],
    estimatedTime: '7–15 working days',
    officialUrl: 'https://serviceonline.gov.in/jammu/',
    stepFlow: [
      'Register optionally on the J&K Employment Portal (jakemp.nic.in) if applying for Mission Youth schemes.',
      'Prepare your unemployment self-declaration affidavit and scan Domicile + Aadhaar + Qualification proofs.',
      'File online on J&K e-UNNAT and remit the ₹30 statutory fee.',
      'Track Patwari/Tehsildar approval and download the digitally signed Unemployment Certificate.',
    ],
    staffChecks: [
      'Verify applicant is not drawing regular government salary or pension before filing declaration.',
    ],
    rejectionReasons: [
      'Missing affidavit or unclear Domicile/Ration Card attachments.',
    ],
    importantInstructions: [
      'Pair your Unemployment Certificate with free registration on the J&K Employment Portal (jakemp.nic.in) to access Mission Youth and skill-development schemes.',
    ],
    faqs: [
      {
        question: 'Is an Unemployment Certificate mandatory for Mission Youth / Mumkin schemes?',
        answer: 'Yes. Many J&K youth self-employment and subsidy schemes ask for verified unemployment status alongside Domicile and bank details.',
      },
    ],
    relatedServiceIds: ['jk-domicile-cert', 'rev-income-cert', 'biz-udyam'],
    lastVerifiedDate: '2026-12-14',
  },

  'jk-pension-isss': {
    description:
      'Assisted online application on J&K Jan Sugam / e-UNNAT for Monthly Financial Assistance Pensions under Integrated Social Security Scheme (JK-ISSS) and Central NSAP (IGNOAPS Old Age, IGNWPS Widow, IGNDPS Specially Abled / Transgender Pension).',
    issuingAuthority: 'Social Welfare Department, Govt. of Jammu & Kashmir (TSWO / DSWO)',
    officialFee: '₹0 (100% Free Government Welfare Scheme)',
    cscCharge: '₹70 (CSC Online Filing Assistance)',
    eligibility:
      'Domicile residents of J&K belonging to PHH/AAY/BPL or eligible low-income households who are Senior Citizens (60+ years), Widows/Divorcees/Destitute Women, Persons with Benchmark Disability (40%+ UDID), or Transgender persons not receiving any other government pension.',
    requirements: [
      'Applicant Aadhaar Card & J&K Domicile Certificate',
      'PHH / AAY Ration Card (or BPL proof as notified under JK-ISSS/NSAP norms)',
      'Age Proof (for Old Age 60+), Husband’s Death Certificate (for Widow), OR UDID / Medical Board Disability Certificate 40%+ (for Specially Abled)',
      'Aadhaar-seeded Bank Account Passbook (J&K Bank / SBI / Post Office DBT enabled)',
      'Recent passport-size photograph & non-remarriage/income self-declaration',
    ],
    estimatedTime: '15–30 working days (subject to TSWO/DSWO scrutiny & sanction)',
    officialUrl: 'https://jansugam.jk.gov.in/',
    stepFlow: [
      'Verify exact scheme eligibility (Old Age 60+, Widow, Disability 40%+ UDID, or Transgender) and confirm PHH/AAY Ration Card status.',
      'Verify applicant’s personal bank account is Aadhaar-seeded for DBT credit.',
      'Submit the pension application online on J&K Jan Sugam / ServicePlus with crisp merged supporting proofs.',
      'Track Tehsil Social Welfare Officer (TSWO) verification and District sanction status using the reference ID.',
      'Receive monthly pension directly into the beneficiary’s bank account via DBT.',
    ],
    staffChecks: [
      'Confirm Ration Card category is PHH/AAY/BPL (NPHH general cards are typically excluded under current ISSS rules).',
      'Verify the beneficiary’s bank account is single-holder (or compliant with DBT) and active so monthly instalments do not bounce.',
      'Check that UDID card is uploaded for disability pension applicants.',
    ],
    rejectionReasons: [
      'Applicant holding an NPHH (non-priority) Ration Card or already receiving an EPFO/Govt family pension.',
      'Missing UDID card for disability pension or missing Husband’s Death Certificate for widow pension.',
      'Inactive or non-Aadhaar-seeded bank account.',
    ],
    importantInstructions: [
      'Existing JK-ISSS / NSAP pensioners must complete periodic Aadhaar life/e-KYC verification when notified by Social Welfare Dept. so monthly DBT payments continue uninterrupted.',
    ],
    faqs: [
      {
        question: 'What is the monthly pension amount under JK-ISSS in Jammu & Kashmir?',
        answer: 'Notified monthly assistance starts from ₹1,000+ (with higher slabs for senior age brackets as per latest J&K Social Welfare orders), credited directly via DBT.',
      },
    ],
    relatedServiceIds: ['jk-senior-citizen', 'jk-assistive-aids', 'jk-death-cert', 'csc-ration'],
    lastVerifiedDate: '2026-12-14',
  },

  'jk-ladli-beti': {
    description:
      'Online application assistance for Jammu & Kashmir’s flagship Ladli Beti Scheme (monthly deposit for eligible girl children maturing at age 21) and State Marriage Assistance Scheme (SMAS) for economically weaker brides via J&K Jan Sugam / Social Welfare.',
    issuingAuthority: 'Social Welfare Department, Govt. of Jammu & Kashmir',
    officialFee: '₹0 (100% Free Government Welfare Scheme)',
    cscCharge: '₹70 (CSC Online Filing Assistance)',
    eligibility:
      'Ladli Beti: Girl children born in J&K to parents with annual family income below ₹75,000 (as per notified guidelines). SMAS: Unmarried poor girls aged 18+ from PHH/AAY households in J&K applying at least 1 month before marriage.',
    requirements: [
      'Ladli Beti: Child’s Birth Certificate, Parents’ Aadhaar & Domicile, Income Certificate (<₹75,000), Mother/Child Bank Passbook, Ration Card',
      'SMAS: Bride’s Aadhaar, Age Proof (18+), Domicile, PHH/AAY Ration Card, Marriage Invitation/Affidavit, Bride’s Aadhaar-seeded Bank Passbook',
      'Active mobile number for Jan Sugam OTP and status tracking',
    ],
    estimatedTime: '15–30 working days (subject to TSWO/CDPO & District verification)',
    officialUrl: 'https://jansugam.jk.gov.in/',
    stepFlow: [
      'Confirm income threshold (Ladli Beti) or PHH/AAY Ration Card + 18+ age (SMAS) before filing.',
      'Scan Birth Certificate, Income Certificate, Domicile, Ration Card, and Bank Passbook cleanly.',
      'Submit the application on J&K Jan Sugam (jansugam.jk.gov.in) under the correct District/CDPO/TSWO block.',
      'Track verification status and submit physical bank/RD formalities if requested by J&K Bank/Social Welfare.',
    ],
    staffChecks: [
      'For SMAS, verify the application is filed well BEFORE the wedding date (post-marriage applications are routinely rejected under scheme rules).',
      'For Ladli Beti, confirm the Birth Certificate is officially issued and family income certificate is current and within the notified limit.',
    ],
    rejectionReasons: [
      'Applying for State Marriage Assistance (SMAS) AFTER the marriage date has already passed.',
      'Annual family income exceeding the Ladli Beti threshold or missing official Birth Certificate.',
    ],
    importantInstructions: [
      'Always apply for SMAS at least 30 days prior to the scheduled wedding date so TSWO field verification finishes on time.',
    ],
    faqs: [
      {
        question: 'Can I apply for the State Marriage Assistance Scheme (SMAS) after the wedding?',
        answer: 'No. Under J&K Social Welfare guidelines, SMAS applications must be submitted online prior to the marriage date so TSWO verification can be completed beforehand.',
      },
    ],
    relatedServiceIds: ['jk-birth-cert', 'rev-income-cert', 'jk-pension-isss', 'csc-ration'],
    lastVerifiedDate: '2026-12-14',
  },

  'jk-mgnrega-jobcard': {
    description:
      'Assisted online filing for Mahatma Gandhi NREGA (MGNREGA) Rural Household Job Card registration, member addition, Aadhaar-DBT seeding, and muster-roll payment status checks for rural households in Jammu & Kashmir.',
    issuingAuthority: 'Department of Rural Development & Panchayati Raj (RDD), J&K (BDO / Gram Panchayat)',
    officialFee: '₹0 (100% Free Government Service)',
    cscCharge: '₹70 (CSC Online Filing Assistance)',
    eligibility:
      'Adult members (18+ years) of any rural household in Jammu & Kashmir willing to perform unskilled manual work under the 100-day rural employment guarantee.',
    requirements: [
      'Aadhaar Cards of all adult household members seeking enrollment',
      'Passport-size photographs of adult applicants',
      'Rural Ration Card / Domicile / Panchayat residence details',
      'Aadhaar-seeded Bank or Post Office Account Passbook (for ABPS wage DBT)',
    ],
    estimatedTime: '15 working days (statutory issuance period through Gram Panchayat / BDO)',
    officialUrl: 'https://nrega.nic.in/',
    stepFlow: [
      'Verify Gram Panchayat, Block, and Village details and confirm no existing active Job Card exists for the household.',
      'Submit the Job Card request via J&K Jan Sugam / Gram Panchayat registration workflow with Aadhaar and bank details.',
      'Ensure Aadhaar-Based Payment System (ABPS) seeding is completed for every enrolled worker.',
      'Receive the official Household Job Card Number and track work demand/wages on nrega.nic.in.',
    ],
    staffChecks: [
      'Verify bank account is NPCI Aadhaar-seeded because MGNREGA wages are paid strictly via ABPS.',
      'Confirm applicant lives in a Rural Panchayat area (Municipal/Urban residents are not eligible for MGNREGA).',
    ],
    rejectionReasons: [
      'Household residing inside an Urban Local Body / Municipal Committee jurisdiction.',
      'Duplicate Job Card already active under the same family Ration Card.',
    ],
    importantInstructions: [
      'Keep your MGNREGA Job Card physically in your own custody—never leave it permanently with contractors or middlemen.',
    ],
    faqs: [
      {
        question: 'Why are my MGNREGA wages delayed even after completing work?',
        answer: 'The most frequent reason is missing Aadhaar-Bank (ABPS) seeding or name mismatch between the Job Card and Aadhaar; check ABPS status on nrega.nic.in.',
      },
    ],
    relatedServiceIds: ['csc-eshram', 'csc-pmkisan', 'csc-ration'],
    lastVerifiedDate: '2026-12-14',
  },

  'jk-trade-license': {
    description:
      'Online application and renewal filing for Municipal Trade License (Fresh & Renewal) across Jammu & Kashmir Urban Local Bodies (SMC, JMC, Municipal Councils & Committees) via J&K e-UNNAT / Urban Local Bodies portal.',
    issuingAuthority: 'Municipal Corporation / Municipal Council / Municipal Committee (HUDD, J&K)',
    officialFee: 'Varies by shop category, floor area, and Municipal Committee tariff schedule',
    requiresManualFeeVerification: true,
    eligibility:
      'Shopkeepers, restaurants, clinics, workshops, traders, and commercial establishments operating within notified Municipal limits in Jammu & Kashmir.',
    requirements: [
      'Applicant Aadhaar Card, PAN Card, and passport-size photograph',
      'Shop Premises Proof (Ownership Deed / Municipal Property Tax receipt OR Registered Rent Agreement + Landlord NOC)',
      'Business Trade Name, exact Ward/Mohalla address, and Shop Photograph',
      'Previous Trade License copy (for annual renewal) and Fire/FSSAI NOC where applicable to food/hazardous trades',
    ],
    estimatedTime: '15–30 working days (subject to Municipal Sanitary/Ward Inspector inspection)',
    officialUrl: 'https://serviceonline.gov.in/jammu/',
    stepFlow: [
      'Identify the correct Municipal Committee/Council/Corporation and Ward number.',
      'Select exact trade category (Retail, Food, Medical, Workshop, etc.) and upload premises proof + shop photo.',
      'Submit on J&K e-UNNAT / ULB portal and pay the system-calculated Municipal Trade License fee.',
      'Facilitate Ward Inspector site verification and download the digitally signed Trade License Certificate.',
    ],
    staffChecks: [
      'Verify exact Ward number and trade classification to prevent incorrect Municipal tariff billing.',
      'Ensure food/eatery businesses also check FSSAI registration requirements alongside Municipal Trade License.',
    ],
    rejectionReasons: [
      'Operating from unauthorized premises without rent agreement/NOC or pending municipal dues.',
      'Selecting wrong trade category or missing shop frontage photograph.',
    ],
    importantInstructions: [
      'Display your valid Municipal Trade License prominently inside your shop and renew before 31 March each financial year to avoid late penalties. Confirm exact municipal tariff before payment.',
    ],
    faqs: [
      {
        question: 'Does a small shop inside a Municipal Committee town in J&K need a Trade License?',
        answer: 'Yes. Commercial establishments within Urban Local Body limits require a valid Municipal Trade License, which is also requested by banks for business loans and current accounts.',
      },
    ],
    relatedServiceIds: ['biz-udyam', 'biz-gst', 'jk-building-licenses'],
    lastVerifiedDate: '2026-12-14',
  },

  'jk-building-licenses': {
    description:
      'Online registration and renewal filing for Licensed Architects, Structural/Civil Engineers, and Draftsmen under Srinagar Municipal Corporation (SMC), Jammu Municipal Corporation (JMC), and J&K Urban Local Bodies (OBPS / e-UNNAT).',
    issuingAuthority: 'Housing & Urban Development Department (SMC / JMC / ULB, Govt. of J&K)',
    officialFee: 'Varies by professional license category (Architect / Engineer / Draftsman) as per Municipal schedule',
    requiresManualFeeVerification: true,
    eligibility:
      'Qualified Architects (valid CoA registration), Degree/Diploma Civil/Structural Engineers, and certified Draftsmen authorized to prepare and certify building plans in J&K.',
    requirements: [
      'Aadhaar Card, PAN Card, and passport-size photograph',
      'B.Arch + Council of Architecture (CoA) Registration OR B.Tech/Diploma Civil Engineering / Draftsman Certificate',
      'Experience certificate (where mandated by municipal bylaws) and J&K Domicile/Address proof',
      'Previous Municipal Technical License copy (for renewal)',
    ],
    estimatedTime: '15–30 working days',
    officialUrl: 'https://jkobps.jk.gov.in/',
    stepFlow: [
      'Verify qualification tier (Architect, Structural Engineer, Engineer, Supervisor, or Draftsman) under J&K Unified Building Bylaws.',
      'Upload degree/CoA certificate, identity proof, and signature specimen on J&K OBPS / e-UNNAT.',
      'Pay the prescribed Municipal licensing fee upon scrutiny approval.',
      'Download your active technical license credentials for online building plan submissions.',
    ],
    staffChecks: [
      'Verify CoA (Council of Architecture) registration is active (not expired) before submitting Architect license applications.',
    ],
    rejectionReasons: [
      'Expired Council of Architecture registration or unattested technical qualification scans.',
    ],
    importantInstructions: [
      'Confirm the latest SMC/JMC/ULB municipal registration fee schedule at filing time before paying.',
    ],
    faqs: [
      {
        question: 'Where are online building permissions submitted once my technical license is approved?',
        answer: 'Licensed architects and engineers submit digital building plan drawings directly through the J&K Online Building Permission System (jkobps.jk.gov.in).',
      },
    ],
    relatedServiceIds: ['jk-trade-license', 'rev-clu', 'biz-dsc'],
    lastVerifiedDate: '2026-12-14',
  },

  'jk-drone-permission': {
    description:
      'Assisted District Administration online permission filing for regulated public exhibitions, cultural/sports gatherings, loudspeaker permits, and Drone / RPAS flying clearances in Jammu & Kashmir (paired with DGCA DigitalSky UIN guidance).',
    issuingAuthority: 'District Magistrate / Deputy Commissioner & J&K Police (plus DGCA DigitalSky for Drones)',
    officialFee: '₹0 (District Administration Permission Filing; DGCA UIN fees separate if applicable)',
    cscCharge: '₹70 (CSC Online Filing Assistance)',
    eligibility:
      'Event organizers, licensed drone operators (with valid DGCA UIN / Remote Pilot Certificate), institutions, and citizens seeking lawful District Magistrate permission.',
    requirements: [
      'Organizer / Operator Aadhaar Card & contact details',
      'Detailed Event / Flight Schedule (Date, Exact Time, Venue/GPS Coordinates, Expected Gathering)',
      'DGCA DigitalSky UIN, Drone Serial Number & Remote Pilot Certificate (mandatory for Drone requests)',
      'Venue Owner NOC and undertaking for public safety compliance',
    ],
    estimatedTime: '7–15 working days (apply well ahead of event/flight date)',
    officialUrl: 'https://digitalsky.dgca.gov.in/',
    stepFlow: [
      'For drones, verify airspace zone (Green/Yellow/Red) on DGCA DigitalSky first—flying in Red Zones without Central/Police clearance is strictly prohibited.',
      'Prepare venue NOC, exact schedule, operator IDs, and safety undertaking.',
      'File the permission application on J&K Jan Sugam / DC Office portal at least 10–15 days prior to the event.',
      'Track Police/Traffic/Fire NOC clearances and download the official District Magistrate permission letter.',
    ],
    staffChecks: [
      'Check airspace zone restrictions—sensitive security installations and airports in J&K fall under strict Red Zones.',
      'Ensure applications are filed at least 10 days before the proposed date to leave time for Police verification.',
    ],
    rejectionReasons: [
      'Last-minute applications filed 1–2 days before the event leaving insufficient time for Police/Security clearance.',
      'Unregistered drone lacking a DGCA DigitalSky UIN.',
    ],
    importantInstructions: [
      'Operating an unregistered drone or flying in restricted Red Zones without prior DC/Police and DGCA clearance is a punishable offence under the Drone Rules, 2021.',
    ],
    faqs: [
      {
        question: 'Do I need both DGCA DigitalSky registration and local District Administration permission in J&K?',
        answer: 'Yes. Commercial or public-event drone operations require a DGCA-registered UIN drone plus local District Magistrate/Police clearance in J&K.',
      },
    ],
    relatedServiceIds: ['jk-character-cert', 'jk-trade-license'],
    lastVerifiedDate: '2026-12-14',
  },

  'jk-assistive-aids': {
    description:
      'Assisted online application on J&K Jan Sugam / Social Welfare and ADIP portals for free Motorized Tricycles, Wheelchairs, Hearing Aids, Prosthetic Limbs, and Assistive Devices for Persons with Benchmark Disabilities (PwD) in Jammu & Kashmir.',
    issuingAuthority: 'Social Welfare Department, Govt. of J&K & Ministry of Social Justice (ADIP Scheme)',
    officialFee: '₹0 (100% Free Government Welfare Service)',
    cscCharge: '₹70 (CSC Online Filing Assistance)',
    eligibility:
      'Bonafide J&K residents holding a valid UDID / Medical Board Disability Certificate (typically 40%+ benchmark disability; 60%–80%+ severe locomotor disability for motorized tricycles as per scheme norms) meeting income thresholds.',
    requirements: [
      'Valid UDID Card / Official Medical Board Disability Certificate (specifying disability % and type)',
      'Applicant Aadhaar Card, J&K Domicile Certificate, and passport-size photograph',
      'Annual Family Income Certificate / PHH/AAY Ration Card',
      'Doctor/Specialist recommendation for specific assistive device (where required)',
    ],
    estimatedTime: '15–30 working days (subject to TSWO/DSWO assessment camp & stock allocation)',
    officialUrl: 'https://www.swavlambancard.gov.in/',
    stepFlow: [
      'Verify active UDID card status on swavlambancard.gov.in (if missing, help initiate UDID registration first).',
      'Upload UDID/Disability Certificate, Income proof, Domicile, and Aadhaar on J&K Jan Sugam / Social Welfare portal.',
      'Track TSWO/DSWO verification and attend the District Medical Assessment Camp when notified.',
      'Receive the sanctioned assistive aid/motorized tricycle free of cost at the official distribution camp.',
    ],
    staffChecks: [
      'Confirm disability percentage meets the specific aid’s minimum cutoff (motorized tricycles usually require higher locomotor disability %).',
      'Verify applicant has not received the same assistive device from a government scheme within the last 3–5 years.',
    ],
    rejectionReasons: [
      'Missing UDID Card or uploading an outdated/unverified disability certificate.',
      'Not attending the District Medical Board assessment verification camp.',
    ],
    importantInstructions: [
      'If you have a paper Disability Certificate without a smart UDID card, apply for UDID digitization at swavlambancard.gov.in first—it unlocks pensions, rail concessions, and assistive aids nationwide.',
    ],
    faqs: [
      {
        question: 'Is a UDID Card mandatory to apply for a Motorized Tricycle or Assistive Aid?',
        answer: 'Yes. Both J&K Social Welfare and Central ADIP schemes prioritize verified UDID Card holders for transparent verification and delivery.',
      },
    ],
    relatedServiceIds: ['jk-pension-isss', 'rev-income-cert', 'jk-domicile-cert'],
    lastVerifiedDate: '2026-12-14',
  },

  'jk-senior-citizen': {
    description:
      'Online application for official Jammu & Kashmir Senior Citizen (60+ years) and Super Senior Citizen (80+ years) Identity Certificate via J&K e-UNNAT—providing verified age status for healthcare priority queues, transport concessions, banking benefits, and welfare support.',
    issuingAuthority: 'Competent Revenue Authority (Tehsildar) / Social Welfare Dept. via J&K e-UNNAT',
    officialFee: '₹20 (Statutory Certificate Fee)',
    cscCharge: '₹70 (CSC Facilitation Charge)',
    eligibility:
      'Bonafide residents of Jammu & Kashmir aged 60 years or above (Senior Citizen) and 80 years or above (Super Senior Citizen).',
    requirements: [
      'Applicant Aadhaar Card and recent passport-size photograph',
      'Age Proof confirming 60+ / 80+ years (Birth Certificate / Matriculation / Voter ID / Pension PPO / Medical Age Board Certificate)',
      'J&K Domicile Certificate / Ration Card',
      'Blood Group note (optional for card display)',
    ],
    estimatedTime: '7–30 working days',
    officialUrl: 'https://serviceonline.gov.in/jammu/',
    stepFlow: [
      'Verify exact Date of Birth across Aadhaar and secondary age proof confirms 60+ (or 80+) years completed.',
      'Submit the Senior Citizen Certificate form online on J&K e-UNNAT with photo and proofs.',
      'Pay the ₹20 statutory fee and track Tehsildar verification.',
      'Download and print the digitally signed Senior Citizen Certificate PDF.',
    ],
    staffChecks: [
      'Check if senior citizen is also eligible for Ayushman Vaya Vandana (70+ universal free ₹5L health cover) and JK-ISSS Old Age Pension.',
    ],
    rejectionReasons: [
      'Age shown on Aadhaar is below 60 years or conflicts sharply with Voter ID / Ration Card records.',
    ],
    importantInstructions: [
      'All Indian citizens aged 70 years and above are also eligible for the free Ayushman Vaya Vandana health card regardless of family income—ask our desk to check eligibility together.',
    ],
    faqs: [
      {
        question: 'Does a Senior Citizen Certificate automatically start Old Age Pension?',
        answer: 'No. Old Age Pension (JK-ISSS/NSAP) requires a separate Social Welfare application on jansugam.jk.gov.in subject to PHH/AAY income eligibility.',
      },
    ],
    relatedServiceIds: ['jk-pension-isss', 'csc-ayushman', 'jk-domicile-cert'],
    lastVerifiedDate: '2026-12-14',
  },

  'jk-horticulture-passbook': {
    description:
      'Online registration for J&K Horticulture Passbook, High-Density Apple/Walnut/Cherry Orchard Plantation subsidy booking, and HADP (Holistic Agriculture Development Programme) Kisan Sathi portal onboarding for orchardists in Jammu & Kashmir.',
    issuingAuthority: 'Directorate of Horticulture, Govt. of Jammu & Kashmir (HADP / Kisan Sathi)',
    officialFee: '₹0 (Official HADP / Horticulture Dept. Registration is Free)',
    cscCharge: '₹70 (CSC Online Filing & Document Assistance)',
    eligibility:
      'Orchardists and landholding farmers in Jammu & Kashmir owning verified agricultural/orchard land seeking High-Density Plantation subsidies, cold-storage/pack-house support, or official Horticulture Passbooks.',
    requirements: [
      'Farmer Aadhaar Card and passport-size photograph',
      'Latest Revenue Jamabandi and Khasra Girdawari proving land ownership and area',
      'Aadhaar-seeded Bank Account Passbook (for subsidy DBT)',
      'Active mobile number for Kisan Sathi / HADP OTP alerts',
    ],
    estimatedTime: '7–15 working days (subject to Horticulture Development Officer field inspection)',
    officialUrl: 'https://kisan.jk.gov.in/',
    stepFlow: [
      'Register the farmer profile on J&K Kisan Sathi / HADP portal (kisan.jk.gov.in) using Aadhaar OTP.',
      'Select Horticulture Passbook or High-Density Orchard Plantation component and enter exact Kanal/Marla land area.',
      'Upload crisp scans of Jamabandi, Girdawari, and bank passbook.',
      'Facilitate local Horticulture Development Officer (HDO) orchard inspection and track approval SMS.',
    ],
    staffChecks: [
      'Confirm land ownership is mutated in the farmer’s name (or attach verified co-sharer consent where permitted).',
      'Verify bank account is active and Aadhaar-seeded so HADP subsidy releases smoothly.',
    ],
    rejectionReasons: [
      'Uploading unverified or outdated Jamabandi extracts.',
      'Applying for High-Density subsidy on land lacking irrigation feasibility during HDO site inspection.',
    ],
    importantInstructions: [
      'Apply early before the winter/spring plantation window closes so HDO soil testing and nursery plant allocation complete on schedule.',
    ],
    faqs: [
      {
        question: 'Where do J&K orchardists apply for High-Density Apple Plantation subsidies?',
        answer: 'Eligible orchardists register online on the official J&K Kisan Sathi / HADP portal (kisan.jk.gov.in) with verified Jamabandi, Girdawari, and Aadhaar-linked bank details.',
      },
    ],
    relatedServiceIds: ['rev-jamabandi', 'rev-girdawari', 'rev-land-passbook', 'csc-pmkisan'],
    lastVerifiedDate: '2026-12-14',
  },
};
