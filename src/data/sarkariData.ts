import { normalizeSarkariItem } from './sarkariMigration';
import type { SarkariItem } from './sarkariMeta';

export * from './sarkariMeta';

const RAW_SARKARI_DATA: SarkariItem[] = [
  // ✅ VERIFIED OFFICIAL PORTAL UPDATES — 21 DECEMBER 2026 IST (CUS, JKSSB, SSC NWR)
  {
    id: 'cus-fyug-3rd-7th-sem-exam-forms-dec-2026',
    title: 'CUS FYUG 3rd & 7th Sem (NEP) Online Exam Forms 2026',
    category: 'cluster_univ',
    org: 'Cluster University Srinagar',
    institution: 'Cluster University Srinagar',
    department: 'Office of the Controller of Examinations, Cluster University Srinagar',
    postType: 'Admission',
    noticeType: 'exam_form',
    stage: 'exam_form',
    status: 'Open',
    publicationStatus: 'published',
    isNew: true,
    jkDomicile: true,
    postDate: '30/11/2026',
    documentDate: '30/11/2026',
    startDate: '21/12/2026',
    lastDate: '28/12/2026',
    advertisementNo: 'No. CUS/Exam/26/1960-70 (Dated: 30-11-2026)',
    recruitmentYear: '2026',
    shortInfo: 'Online examination forms for CUS FYUG 3rd Semester (NEP Batch 2022-25) and FYUG 7th Semester (NEP Batch 2022-23) are open from 21/12/2026 to 28/12/2026 via student login at cusrinagar.edu.in. Earlier cohorts (5th Sem NEP, Integrated 9th Sem, and 1st Sem NEP) closed on 07/12/2026 and 10/12/2026.',
    ageLimit: 'Not stated in the notice',
    eligibility: 'Enrolled students of FYUG 3rd Semester (NEP Batch 2022-25) and FYUG 7th Semester (NEP Batch 2022-23) who have successfully cleared their internal assessments.',
    totalPosts: 'Not stated in the notice',
    officialLink: 'https://www.cusrinagar.edu.in/',
    officialNotificationUrl: 'https://www.cusrinagar.edu.in/foldermanager/notification/e93f6d0c2fcf44a099f897097ba3c6e4.pdf',
    officialApplicationUrl: 'https://www.cusrinagar.edu.in/',
    fees: {
      genObc: 'Prescribed fee via student login (amount not stated in notice)',
      scSt: 'Prescribed fee via student login (amount not stated in notice)',
    },
    howToApply: [
      'Log in via Student Login at https://www.cusrinagar.edu.in between 21/12/2026 and 28/12/2026.',
      'Select FYUG 3rd Semester (NEP 2022-25) or FYUG 7th Semester (NEP 2022-23) examination form and pay the prescribed fee online.',
      'Save the submitted form receipt. No form will be accepted after 28/12/2026.',
    ],
    timelineSteps: [
      { label: 'Notice Issued', date: '30/11/2026', status: 'done' },
      { label: '5th Sem NEP & IG 9th Sem Closed', date: '02/12/2026 – 07/12/2026', status: 'done' },
      { label: '1st Sem NEP Closed', date: '07/12/2026 – 10/12/2026', status: 'done' },
      { label: '3rd & 7th Sem NEP Window Open', date: '21/12/2026 – 28/12/2026', status: 'active' },
    ],
    updatedAt: '21/12/2026',
    verificationStatus: 'verified',
    verification: {
      status: 'verified',
      verificationStatus: 'verified',
      verifiedAt: '21/12/2026',
      lastVerified: '21/12/2026',
      officialNotificationUrl: 'https://www.cusrinagar.edu.in/foldermanager/notification/e93f6d0c2fcf44a099f897097ba3c6e4.pdf',
      officialApplicationUrl: 'https://www.cusrinagar.edu.in/',
      advertisementNo: 'No. CUS/Exam/26/1960-70',
      recruitmentYear: '2026',
      verifiedOpeningDate: '21/12/2026',
      verifiedClosingDate: '28/12/2026',
      sourceHistory: [
        'Verified verbatim from official PDF e93f6d0c2fcf44a099f897097ba3c6e4.pdf (No. CUS/Exam/26/1960-70 dated 30-11-2026) on 21/12/2026: FYUG 3rd Sem (2022-25) & 7th Sem (2022-23) open 21-12-2026 to 28-12-2026.',
      ],
    },
  },
  {
    id: 'cus-ug-2nd-sem-xerox-reeval-dec-2026',
    title: 'CUS UG 2nd Sem (Batch 2025) Xerox & Re-evaluation Notice',
    category: 'cluster_univ',
    org: 'Cluster University Srinagar',
    institution: 'Cluster University Srinagar',
    department: 'Office of the Controller of Examinations, Cluster University Srinagar',
    postType: 'Admission',
    noticeType: 'exam_form',
    stage: 'exam_form',
    status: 'Upcoming',
    publicationStatus: 'published',
    isNew: true,
    jkDomicile: true,
    postDate: '21/12/2026',
    documentDate: '21/12/2026',
    startDate: '22/12/2026',
    lastDate: '25/12/2026',
    advertisementNo: 'No. CUS/Exam/RS/425-34/26 (Dated: 21-12-2026)',
    recruitmentYear: '2026',
    shortInfo: 'Online registration for Xerox copies of answer scripts for CUS UG 2nd Semester (NEP Regular Batch 2025, result declared 11/11/2026) opens 22/12/2026 to 25/12/2026. Collection runs 04–07 Jan 2027 (after 2 PM) and Re-evaluation registration runs 11–14 Jan 2027.',
    ageLimit: 'Not stated in the notice',
    eligibility: 'UG 2nd Semester under FYUP of NEP-2020 Regular Batch 2025 candidates whose result was declared on 11/11/2026.',
    totalPosts: 'Not stated in the notice',
    officialLink: 'https://www.cusrinagar.edu.in/',
    officialNotificationUrl: 'https://www.cusrinagar.edu.in/foldermanager/notification/d1b4855a547d49d7a3d9ca8c63f4aa45.pdf',
    officialApplicationUrl: 'https://www.cusrinagar.edu.in/',
    fees: {
      genObc: 'Not stated in the notice',
      scSt: 'Not stated in the notice',
    },
    timelineSteps: [
      { label: 'Notice Issued', date: '21/12/2026', status: 'done' },
      { label: 'Online Registration for Xerox Copy', date: '22/12/2026 – 25/12/2026', status: 'upcoming' },
      { label: 'Collection of Xerox (Humanities Block, after 2 PM)', date: '04/01/2027 – 07/01/2027', status: 'upcoming' },
      { label: 'Online Registration for Re-evaluation', date: '11/01/2027 – 14/01/2027', status: 'upcoming' },
    ],
    updatedAt: '21/12/2026',
    verificationStatus: 'verified',
    verification: {
      status: 'verified',
      verificationStatus: 'verified',
      verifiedAt: '21/12/2026',
      lastVerified: '21/12/2026',
      officialNotificationUrl: 'https://www.cusrinagar.edu.in/foldermanager/notification/d1b4855a547d49d7a3d9ca8c63f4aa45.pdf',
      officialApplicationUrl: 'https://www.cusrinagar.edu.in/',
      advertisementNo: 'No. CUS/Exam/RS/425-34/26',
      recruitmentYear: '2026',
      verifiedOpeningDate: '22/12/2026',
      verifiedClosingDate: '25/12/2026',
      sourceHistory: [
        'Verified verbatim from official PDF d1b4855a547d49d7a3d9ca8c63f4aa45.pdf (dated 21-12-2026) on 21/12/2026.',
      ],
    },
  },
  {
    id: 'cus-bed-3rd-sem-xerox-reeval-dec-2026',
    title: 'CUS B.Ed 3rd Sem Xerox & Re-evaluation Notice 2026',
    category: 'cluster_univ',
    org: 'Cluster University Srinagar',
    institution: 'Cluster University Srinagar',
    department: 'Office of the Controller of Examinations, Cluster University Srinagar',
    postType: 'Admission',
    noticeType: 'exam_form',
    stage: 'exam_form',
    status: 'Upcoming',
    publicationStatus: 'published',
    isNew: true,
    jkDomicile: true,
    postDate: '21/12/2026',
    documentDate: '21/12/2026',
    startDate: '22/12/2026',
    lastDate: '25/12/2026',
    advertisementNo: 'No. CUS/Exam/RS/421-24/26 (Dated: 21-12-2026)',
    recruitmentYear: '2026',
    shortInfo: 'Online registration for Xerox copies of answer scripts for B.Ed. 3rd Semester Regular Batch 2025 & Backlog Previous Batches (result declared 19/11/2026) runs 22/12/2026 to 25/12/2026. Re-evaluation registration runs 11–14 Jan 2027.',
    ageLimit: 'Not stated in the notice',
    eligibility: 'B.Ed. 3rd Semester Regular Batch 2025 & Backlog Previous Batches students whose results were declared on 19/11/2026.',
    totalPosts: 'Not stated in the notice',
    officialLink: 'https://www.cusrinagar.edu.in/',
    officialNotificationUrl: 'https://www.cusrinagar.edu.in/foldermanager/notification/5a207e1f401c415d988d391fd113a2b3.pdf',
    officialApplicationUrl: 'https://www.cusrinagar.edu.in/',
    fees: {
      genObc: 'Not stated in the notice',
      scSt: 'Not stated in the notice',
    },
    timelineSteps: [
      { label: 'Notice Issued', date: '21/12/2026', status: 'done' },
      { label: 'Online Registration for Xerox Copy', date: '22/12/2026 – 25/12/2026', status: 'upcoming' },
      { label: 'Collection of Xerox (Humanities Block, after 2 PM)', date: '04/01/2027 – 07/01/2027', status: 'upcoming' },
      { label: 'Online Registration for Re-evaluation', date: '11/01/2027 – 14/01/2027', status: 'upcoming' },
    ],
    updatedAt: '21/12/2026',
    verificationStatus: 'verified',
    verification: {
      status: 'verified',
      verificationStatus: 'verified',
      verifiedAt: '21/12/2026',
      lastVerified: '21/12/2026',
      officialNotificationUrl: 'https://www.cusrinagar.edu.in/foldermanager/notification/5a207e1f401c415d988d391fd113a2b3.pdf',
      officialApplicationUrl: 'https://www.cusrinagar.edu.in/',
      advertisementNo: 'No. CUS/Exam/RS/421-24/26',
      recruitmentYear: '2026',
      verifiedOpeningDate: '22/12/2026',
      verifiedClosingDate: '25/12/2026',
      sourceHistory: [
        'Verified verbatim from official PDF 5a207e1f401c415d988d391fd113a2b3.pdf (dated 21-12-2026) on 21/12/2026.',
      ],
    },
  },
  {
    id: 'cus-reeval-result-494-ug-3rd-sem-2026',
    title: 'CUS Re-evaluation Result 494: UG 3rd Sem Batch 2024',
    category: 'cluster_univ',
    org: 'Cluster University Srinagar',
    institution: 'Cluster University Srinagar',
    department: 'Office of the Controller of Examinations, Cluster University Srinagar',
    postType: 'Result',
    noticeType: 'result',
    stage: 'result',
    status: 'Result',
    publicationStatus: 'published',
    isNew: true,
    jkDomicile: true,
    postDate: '17/12/2026',
    documentDate: '17/12/2026',
    startDate: '17/12/2026',
    lastDate: 'Informational',
    advertisementNo: 'No. CUS/Result/Re/1/III/26/494 (Dated: 17-12-2026)',
    recruitmentYear: '2026',
    shortInfo: 'Cluster University Srinagar declared Re-evaluation Result Notification No. 494 for U.G. 3rd Semester Regular Batch 2024 under FYUP of NEP-2020 on 17/12/2026.',
    ageLimit: 'Not stated in the notice',
    eligibility: 'U.G. 3rd Semester Regular Batch 2024 candidates who applied for re-evaluation.',
    totalPosts: 'Not stated in the notice',
    officialLink: 'https://www.cusrinagar.edu.in/',
    officialNotificationUrl: 'https://www.cusrinagar.edu.in/foldermanager/notification/54820e42f62e4b099d7cf9acf81ba602.pdf',
    fees: {
      genObc: 'Not stated in the notice',
      scSt: 'Not stated in the notice',
    },
    updatedAt: '21/12/2026',
    verificationStatus: 'verified',
    verification: {
      status: 'verified',
      verificationStatus: 'verified',
      verifiedAt: '21/12/2026',
      lastVerified: '21/12/2026',
      officialNotificationUrl: 'https://www.cusrinagar.edu.in/foldermanager/notification/54820e42f62e4b099d7cf9acf81ba602.pdf',
      advertisementNo: 'No. CUS/Result/Re/1/III/26/494',
      recruitmentYear: '2026',
      sourceHistory: [
        'Verified verbatim from official PDF 54820e42f62e4b099d7cf9acf81ba602.pdf (dated 17-12-2026) on 21/12/2026.',
      ],
    },
  },
  {
    id: 'cus-btech-1st-sem-revised-datesheet-dec-2026',
    title: 'CUS B.Tech 1st Sem Revised Date Sheet Dec 2026',
    category: 'cluster_univ',
    org: 'Cluster University Srinagar',
    institution: 'Cluster University Srinagar',
    department: 'Office of the Controller of Examinations, Cluster University Srinagar',
    postType: 'Admission',
    noticeType: 'date_sheet',
    stage: 'date_sheet',
    status: 'Open',
    publicationStatus: 'published',
    isNew: true,
    jkDomicile: true,
    postDate: '15/12/2026',
    documentDate: '15/12/2026',
    startDate: '16/12/2026',
    lastDate: '28/12/2026',
    eventDate: '16/12/2026 – 28/12/2026 (10:30 AM)',
    eventLabel: 'B.Tech 1st Semester Revised Examinations (10:30 AM)',
    advertisementNo: 'No. CUS/Exam/RDS/B.Tech/1st/26/3017-22 (Dated: 15-12-2026)',
    recruitmentYear: '2026',
    shortInfo: 'Revised Date Sheet for B.Tech 1st Semester (Regular Batch 2026 & Previous Backlog Batches) issued on 15/12/2026. Exams run 16, 19, 22, 24 & 28 Dec 2026 at 10:30 AM; download Admit Cards via student login.',
    ageLimit: 'Not stated in the notice',
    eligibility: 'B.Tech. 1st Semester Regular Batch 2026 & Previous Backlog Batches students (GCET Safapora, Ganderbal / CUS).',
    totalPosts: 'Not stated in the notice',
    officialLink: 'https://www.cusrinagar.edu.in/',
    officialNotificationUrl: 'https://www.cusrinagar.edu.in/foldermanager/notification/0c5b4c6bfff848b1bcb0301db77e5efa.pdf',
    fees: {
      genObc: 'Not stated in the notice',
      scSt: 'Not stated in the notice',
    },
    updatedAt: '21/12/2026',
    verificationStatus: 'verified',
    verification: {
      status: 'verified',
      verificationStatus: 'verified',
      verifiedAt: '21/12/2026',
      lastVerified: '21/12/2026',
      officialNotificationUrl: 'https://www.cusrinagar.edu.in/foldermanager/notification/0c5b4c6bfff848b1bcb0301db77e5efa.pdf',
      advertisementNo: 'No. CUS/Exam/RDS/B.Tech/1st/26/3017-22',
      recruitmentYear: '2026',
      sourceHistory: [
        'Verified verbatim from official PDF 0c5b4c6bfff848b1bcb0301db77e5efa.pdf (dated 15-12-2026) on 21/12/2026.',
      ],
    },
  },
  {
    id: 'cus-btech-6th-sem-datesheet-dec-2026',
    title: 'CUS B.Tech 6th Sem Date Sheet Dec 2026',
    category: 'cluster_univ',
    org: 'Cluster University Srinagar',
    institution: 'Cluster University Srinagar',
    department: 'Office of the Controller of Examinations, Cluster University Srinagar',
    postType: 'Admission',
    noticeType: 'date_sheet',
    stage: 'date_sheet',
    status: 'Open',
    publicationStatus: 'published',
    isNew: true,
    jkDomicile: true,
    postDate: '14/12/2026',
    documentDate: '14/12/2026',
    startDate: '17/12/2026',
    lastDate: '31/12/2026',
    eventDate: '17/12/2026 – 31/12/2026 (11:00 AM)',
    eventLabel: 'B.Tech 6th Semester Examinations (11:00 AM)',
    advertisementNo: 'CUS B.Tech 6th Sem Date Sheet (Session 2026)',
    recruitmentYear: '2026',
    shortInfo: 'Date Sheet for B.Tech 6th Semester Regular Batch 2023 & Backlog Batches (2018–2022) covering Biomedical, Civil, CSE, Electrical & Mechanical Engineering. Exams run 17/12/2026 to 31/12/2026 at 11:00 AM.',
    ageLimit: 'Not stated in the notice',
    eligibility: 'B.Tech. 6th Semester Regular Batch 2023 & Backlog Batches 2018–2022 students.',
    totalPosts: 'Not stated in the notice',
    officialLink: 'https://www.cusrinagar.edu.in/',
    officialNotificationUrl: 'https://www.cusrinagar.edu.in/foldermanager/notification/0aee49be51ce4d4ca806c8e909aa959a.pdf',
    fees: {
      genObc: 'Not stated in the notice',
      scSt: 'Not stated in the notice',
    },
    updatedAt: '21/12/2026',
    verificationStatus: 'verified',
    verification: {
      status: 'verified',
      verificationStatus: 'verified',
      verifiedAt: '21/12/2026',
      lastVerified: '21/12/2026',
      officialNotificationUrl: 'https://www.cusrinagar.edu.in/foldermanager/notification/0aee49be51ce4d4ca806c8e909aa959a.pdf',
      recruitmentYear: '2026',
      sourceHistory: [
        'Verified verbatim from official PDF 0aee49be51ce4d4ca806c8e909aa959a.pdf (posted 14-12-2026) on 21/12/2026.',
      ],
    },
  },
  {
    id: 'cus-aiml-data-science-24credit-fee-2026',
    title: 'CUS 24-Credit AIML & Data Science Fee Structure 2026-27',
    category: 'cluster_univ',
    org: 'Cluster University Srinagar',
    institution: 'Cluster University Srinagar',
    department: 'Office of the Admissions, Cluster University Srinagar',
    postType: 'Admission',
    noticeType: 'admission',
    stage: 'admission',
    status: 'Informational',
    publicationStatus: 'published',
    isNew: true,
    jkDomicile: true,
    postDate: '15/12/2026',
    documentDate: '14/12/2026',
    startDate: '14/12/2026',
    lastDate: 'Informational',
    advertisementNo: 'Notification No. 16-CUS & 17-CUS of 2026 (Dated: 14-12-2026)',
    recruitmentYear: '2026',
    shortInfo: 'CUS notified the official fee structure for admission to the 24-Credit Additional Academic Programme in AI/ML & Data Science (2026-27): University component ₹1,500/- plus College component ₹2,000/- (Total ₹3,500/- per academic year).',
    ageLimit: 'Not stated in the notice',
    eligibility: 'UG students of Cluster University Srinagar enrolling in the 24-Credit Additional Academic Programme in AI & ML and Data Science (2026-27).',
    totalPosts: 'Not stated in the notice',
    officialLink: 'https://www.cusrinagar.edu.in/',
    officialNotificationUrl: 'https://www.cusrinagar.edu.in/foldermanager/notification/685dd6af9c3a46cbbee20ffb27d97261.pdf',
    fees: {
      genObc: '₹3,500/- per academic year (University ₹1,500/- + College ₹2,000/-)',
      scSt: '₹3,500/- per academic year (University ₹1,500/- + College ₹2,000/-)',
    },
    updatedAt: '21/12/2026',
    verificationStatus: 'verified',
    verification: {
      status: 'verified',
      verificationStatus: 'verified',
      verifiedAt: '21/12/2026',
      lastVerified: '21/12/2026',
      officialNotificationUrl: 'https://www.cusrinagar.edu.in/foldermanager/notification/685dd6af9c3a46cbbee20ffb27d97261.pdf',
      amendmentUrls: [
        'https://www.cusrinagar.edu.in/foldermanager/notification/24dca1f91c194a60a68cfb0692182e67.pdf',
      ],
      advertisementNo: 'Notification No. 16-CUS & 17-CUS of 2026',
      recruitmentYear: '2026',
      sourceHistory: [
        'Verified verbatim from official PDFs 685dd6af9c3a46cbbee20ffb27d97261.pdf (University component ₹1,500/-) and 24dca1f91c194a60a68cfb0692182e67.pdf (College component ₹2,000/-) on 21/12/2026.',
      ],
    },
  },
  {
    id: 'cus-ncc-special-exam-datesheet-dec-2026',
    title: 'CUS Special Exam Date Sheet for NCC Candidates Dec 2026',
    category: 'cluster_univ',
    org: 'Cluster University Srinagar',
    institution: 'Cluster University Srinagar',
    department: 'Office of the Controller of Examinations, Cluster University Srinagar',
    postType: 'Admission',
    noticeType: 'date_sheet',
    stage: 'date_sheet',
    status: 'Open',
    publicationStatus: 'published',
    isNew: true,
    jkDomicile: true,
    postDate: '14/12/2026',
    documentDate: '14/12/2026',
    startDate: '17/12/2026',
    lastDate: '23/12/2026',
    eventDate: '17/12/2026 – 23/12/2026 (11:00 AM)',
    eventLabel: 'UG 6th Sem (NEP) NCC Special Exam (11:00 AM)',
    advertisementNo: 'No. CUS/Exam/DS/SPL-Exm/26/2080-83 (Dated: 14-12-2026)',
    recruitmentYear: '2026',
    shortInfo: 'Special Examination Date Sheet for UG 6th Semester (NEP) Batch 2023 candidates who participated in NCC Events during scheduled exams. Papers run 17, 19, 21 & 23 Dec 2026 at 11:00 AM.',
    ageLimit: 'Not stated in the notice',
    eligibility: 'UG 6th Semester (NEP) Batch 2023 students who participated in NCC Events and submitted reports to the Controller of Examinations.',
    totalPosts: 'Not stated in the notice',
    officialLink: 'https://www.cusrinagar.edu.in/',
    officialNotificationUrl: 'https://www.cusrinagar.edu.in/foldermanager/notification/12608ebff5a946efb63bf62d5c1edc74.pdf',
    fees: {
      genObc: 'Not stated in the notice',
      scSt: 'Not stated in the notice',
    },
    updatedAt: '21/12/2026',
    verificationStatus: 'verified',
    verification: {
      status: 'verified',
      verificationStatus: 'verified',
      verifiedAt: '21/12/2026',
      lastVerified: '21/12/2026',
      officialNotificationUrl: 'https://www.cusrinagar.edu.in/foldermanager/notification/12608ebff5a946efb63bf62d5c1edc74.pdf',
      advertisementNo: 'No. CUS/Exam/DS/SPL-Exm/26/2080-83',
      recruitmentYear: '2026',
      sourceHistory: [
        'Verified verbatim from official PDF 12608ebff5a946efb63bf62d5c1edc74.pdf (dated 14-12-2026) on 21/12/2026.',
      ],
    },
  },
  {
    id: 'jkssb-si-constable-telecom-photographer-admit-card-dec-2026',
    title: 'JKSSB SI (Telecom), Constable (Telecom & Photographer) Admit Card 2026',
    category: 'jkssb',
    org: 'JKSSB',
    institution: 'Jammu & Kashmir Services Selection Board (JKSSB)',
    department: 'Home Department (J&K Police)',
    postType: 'Admit Card',
    noticeType: 'admit_card',
    stage: 'admit_card',
    status: 'Open',
    publicationStatus: 'published',
    isNew: true,
    jkDomicile: true,
    postDate: '18/12/2026',
    documentDate: '18/12/2026',
    startDate: '20/12/2026',
    lastDate: '30/12/2026',
    eventDate: '23/12/2026, 27/12/2026 & 30/12/2026',
    eventLabel: 'OMR Written Exams (SI Telecom / Constable Telecom / Photographer)',
    advertisementNo: 'Advt 11 of 2025 (Item 272) & Advt 15 of 2025 (Items 325, 326)',
    recruitmentYear: '2026',
    shortInfo: 'JKSSB issued E-Admit Card schedule for Home Dept OMR Written Exams: Sub-Inspector (Telecom) exam 23/12/2026 (Admit Card w.e.f. 20/12), Constable (Telecom) exam 27/12/2026 (w.e.f. 24/12), and Constable (Photographer) exam 30/12/2026 (w.e.f. 27/12).',
    ageLimit: 'Not stated in the notice',
    eligibility: 'Registered applicants of Advt 11 of 2025 (Item 272) and Advt 15 of 2025 (Items 325–326).',
    totalPosts: 'Not stated in the notice',
    officialLink: 'https://jkssb.nic.in/',
    officialNotificationUrl: 'https://jkssb.nic.in/Pdf/ADMIT_CARD_NOTICE_18122026.pdf',
    officialApplicationUrl: 'https://jkssb.nic.in/',
    fees: {
      genObc: '₹0/- (Admit Card Download)',
      scSt: '₹0/- (Admit Card Download)',
    },
    howToApply: [
      'Visit https://jkssb.nic.in and click the E-Admit Card download link.',
      'Sign in with your Username, Password, and OTP sent to registered Email ID and Mobile No.',
      'Print a clear copy of the E-Admit Card. For mismatches/errors, email ssbjk-grievance@jk.gov.in.',
    ],
    timelineSteps: [
      { label: 'SI (Telecom) Exam — Item 272 (Advt 11/2025)', date: '23/12/2026 (Card w.e.f. 20/12)', status: 'active' },
      { label: 'Constable (Telecom) Exam — Item 325 (Advt 15/2025)', date: '27/12/2026 (Card w.e.f. 24/12)', status: 'upcoming' },
      { label: 'Constable (Photographer) Exam — Item 326 (Advt 15/2025)', date: '30/12/2026 (Card w.e.f. 27/12)', status: 'upcoming' },
    ],
    updatedAt: '21/12/2026',
    verificationStatus: 'verified',
    verification: {
      status: 'verified',
      verificationStatus: 'verified',
      verifiedAt: '21/12/2026',
      lastVerified: '21/12/2026',
      officialNotificationUrl: 'https://jkssb.nic.in/Pdf/ADMIT_CARD_NOTICE_18122026.pdf',
      officialApplicationUrl: 'https://jkssb.nic.in/',
      advertisementNo: 'Advt 11/2025 (Item 272) & Advt 15/2025 (Items 325–326)',
      recruitmentYear: '2026',
      sourceHistory: [
        'Verified verbatim from official PDF ADMIT_CARD_NOTICE_18122026.pdf on 21/12/2026.',
      ],
    },
  },
  {
    id: 'jkssb-constable-armed-irp-sdrf-admit-card-dec-2026',
    title: 'JKSSB Constable (Armed/IRP/SDRF) Admit Card & Exam Notice 2026',
    category: 'jkssb',
    org: 'JKSSB',
    institution: 'Jammu & Kashmir Services Selection Board (JKSSB)',
    department: 'Home Department (J&K Police)',
    postType: 'Admit Card',
    noticeType: 'admit_card',
    stage: 'admit_card',
    status: 'Closed',
    publicationStatus: 'published',
    isNew: true,
    jkDomicile: true,
    postDate: '15/12/2026',
    documentDate: '15/12/2026',
    startDate: '17/12/2026',
    lastDate: '20/12/2026',
    eventDate: '20/12/2026',
    eventLabel: 'OMR Written Exam Concluded (20/12/2026)',
    advertisementNo: 'Advt No. 14 of 2025 (Items 323–324)',
    recruitmentYear: '2026',
    shortInfo: 'JKSSB issued E-Admit Cards from 17/12/2026 for the Constable (Armed/IRP/SDRF) OMR Written Exam held on 20/12/2026 (Advt 14 of 2025, Items 323–324). A scanned Provisional Answer Key PDF (PROV_ANSKEY_20122026.pdf) has also been posted on jkssb.nic.in.',
    ageLimit: 'Not stated in the notice',
    eligibility: 'Registered applicants of Advt No. 14 of 2025 (Items 323–324).',
    totalPosts: 'Not stated in the notice',
    officialLink: 'https://jkssb.nic.in/',
    officialNotificationUrl: 'https://jkssb.nic.in/Pdf/ADMIT_CARD_NOTICE_15122026.pdf',
    fees: {
      genObc: '₹0/- (Admit Card Download)',
      scSt: '₹0/- (Admit Card Download)',
    },
    updatedAt: '21/12/2026',
    verificationStatus: 'verified',
    verification: {
      status: 'verified',
      verificationStatus: 'verified',
      verifiedAt: '21/12/2026',
      lastVerified: '21/12/2026',
      officialNotificationUrl: 'https://jkssb.nic.in/Pdf/ADMIT_CARD_NOTICE_15122026.pdf',
      amendmentUrls: ['https://jkssb.nic.in/Pdf/PROV_ANSKEY_20122026.pdf'],
      advertisementNo: 'Advt No. 14 of 2025 (Items 323–324)',
      recruitmentYear: '2026',
      sourceHistory: [
        'Verified verbatim from official PDF ADMIT_CARD_NOTICE_15122026.pdf on 21/12/2026. Scanned Provisional Answer Key PROV_ANSKEY_20122026.pdf confirmed listed on Whatsnew.html (OCR needed for objection deadline).',
      ],
    },
  },
  {
    id: 'jkssb-health-posts-dv-corrigendum-dec-2026',
    title: 'JKSSB Health & Medical Posts DV Schedule (21–22 Dec 2026)',
    category: 'jkssb',
    org: 'JKSSB',
    institution: 'Jammu & Kashmir Services Selection Board (JKSSB)',
    department: 'Health & Medical Education Department (J&K)',
    postType: 'Job',
    noticeType: 'document_verification',
    stage: 'document_verification',
    status: 'Open',
    publicationStatus: 'published',
    isNew: true,
    jkDomicile: true,
    postDate: '17/12/2026',
    documentDate: '17/12/2026',
    startDate: '21/12/2026',
    lastDate: '22/12/2026',
    eventDate: '21/12/2026 – 22/12/2026',
    eventLabel: 'Kashmir-Based Candidates Document Verification',
    advertisementNo: 'No. JKSSB-COEOEXAM(UT)/3/2026-03 (7909564)',
    recruitmentYear: '2026',
    shortInfo: 'Corrigendum confirming Document Verification on 21/12/2026 and 22/12/2026 (for Kashmir-based candidates only) across 7 Health posts including Junior Health Inspector, Technician G-II/G-III, Jr. Lab Technician, AGC G-II/Barber G-III, Jr. Theatre Technician, Health Educator, and CSSD Attendant.',
    ageLimit: 'Not stated in the notice',
    eligibility: 'Shortlisted Kashmir-based candidates falling under the consideration zone listed in Annexures A–G of the corrigendum.',
    totalPosts: 'Not stated in the notice',
    officialLink: 'https://jkssb.nic.in/',
    officialNotificationUrl: 'https://jkssb.nic.in/Pdf/corrigendum_DV_Notice_17122026.pdf',
    fees: {
      genObc: 'Not stated in the notice',
      scSt: 'Not stated in the notice',
    },
    updatedAt: '21/12/2026',
    verificationStatus: 'verified',
    verification: {
      status: 'verified',
      verificationStatus: 'verified',
      verifiedAt: '21/12/2026',
      lastVerified: '21/12/2026',
      officialNotificationUrl: 'https://jkssb.nic.in/Pdf/corrigendum_DV_Notice_17122026.pdf',
      amendmentUrls: ['https://jkssb.nic.in/Pdf/DV_Health_07OF2025_16122026.pdf'],
      advertisementNo: 'JKSSB-COEOEXAM(UT)/3/2026-03 (7909564)',
      recruitmentYear: '2026',
      sourceHistory: [
        'Verified directly from official PDF corrigendum_DV_Notice_17122026.pdf on 21/12/2026.',
      ],
    },
  },
  {
    id: 'ssc-nwr-jta-nw10125-dv-schedule-dec-2026',
    title: 'SSC NWR Junior Technical Assistant (NW10125) DV Schedule',
    category: 'ssc_jobs',
    org: 'SSC NWR',
    institution: 'Staff Selection Commission (North West Region, Chandigarh)',
    department: 'Forest Survey of India, Regional Office (Northern), Shimla',
    postType: 'Job',
    noticeType: 'document_verification',
    stage: 'document_verification',
    status: 'Upcoming',
    publicationStatus: 'published',
    isNew: true,
    jkDomicile: true,
    postDate: '17/12/2026',
    documentDate: '17/12/2026',
    startDate: '05/01/2027',
    lastDate: '07/01/2027',
    eventDate: '05/01/2027 – 07/01/2027',
    eventLabel: 'Document Verification at FSI Shimla',
    advertisementNo: 'File No. S.30020/2/2024-SELECTION POST_NWR (E-10823) | Phase-XIII/2025 (NW10125)',
    recruitmentYear: '2025',
    shortInfo: 'SSC (NWR) called provisionally eligible candidates for Document Verification for Junior Technical Assistant (Post Code NW10125, Phase-XIII/2025 Selection Posts) from 05/01/2027 to 07/01/2027 at Forest Survey of India, Longwood, Shimla-171001.',
    ageLimit: 'Not stated in the notice',
    eligibility: 'Provisionally eligible candidates shortlisted for Post Code NW10125 (as listed in Annexure-I of the PDF).',
    totalPosts: 'Not stated in the notice',
    officialLink: 'https://www.sscnwr.org/',
    officialNotificationUrl: 'https://www.sscnwr.org/notice_down_file/DV%20schedule%20NW10125_17122026.pdf',
    fees: {
      genObc: 'Not stated in the notice',
      scSt: 'Not stated in the notice',
    },
    updatedAt: '21/12/2026',
    verificationStatus: 'verified',
    verification: {
      status: 'verified',
      verificationStatus: 'verified',
      verifiedAt: '21/12/2026',
      lastVerified: '21/12/2026',
      officialNotificationUrl: 'https://www.sscnwr.org/notice_down_file/DV%20schedule%20NW10125_17122026.pdf',
      advertisementNo: 'File No. S.30020/2/2024-SELECTION POST_NWR (E-10823)',
      recruitmentYear: '2025',
      sourceHistory: [
        'Verified verbatim from official SSC NWR PDF DV schedule NW10125_17122026.pdf (dated 17.12.2026) on 21/12/2026.',
      ],
    },
  },
  // 🏛️ GOVERNMENT SCHEMES — J&K RATION CARD CBDC FORM 2026 (AAY & PHH BENEFICIARY COLLECTION FORM PDF)
  {
    id: 'jk-ration-card-cbdc-form-2026-pdf-download',
    title: 'J&K Ration Card CBDC Form 2026 – AAY & PHH Beneficiary Collection Form PDF Download',
    category: 'govt_schemes',
    org: 'J&K Food, Civil Supplies & Consumer Affairs (FCS&CA)',
    institution: 'Department of Food, Civil Supplies & Consumer Affairs, Jammu & Kashmir',
    department: 'Public Distribution System (PDS) — Jammu & Kashmir',
    postType: 'Scheme',
    noticeType: 'scheme',
    stage: 'scheme',
    status: 'Open',
    publicationStatus: 'published',
    isNew: true,
    jkDomicile: true,
    postDate: '12/12/2026',
    updatedAt: '12/12/2026',
    advertisementNo: 'AAY/PHH CBDC Collection Form (1 Page, A4)',
    recruitmentYear: '2026',
    seoTitle: 'J&K CBDC Ration Card Form 2026 PDF Download | AAY & PHH',
    seoDescription:
      'Download the J&K AAY and PHH CBDC Ration Card Collection Form 2026 PDF for free. Check required details, form filling process and digital ration card download.',
    seoKeywords: [
      'JK CBDC Form PDF Download',
      'J&K Ration Card Form 2026',
      'AAY PHH CBDC Collection Form',
      'BPL Ration Card Form Jammu Kashmir',
      'CBDC Beneficiary Details Form',
      'Kashmir Ration Card New Update',
      'Digital Ration Card Download JK',
      'CBDC Form Download Kashmir',
      'Jammu Kashmir Smart PDS',
      'Aadhaar Mobile Number Check',
    ],
    thumbnailUrl: '/images/jk-cbdc-ration-banner-2026.jpg',
    shortInfo:
      'Download the J&K AAY and PHH CBDC Ration Card Collection Form 2026 PDF for free. Check required details, form filling process and digital ration card download.',
    summary:
      'Ration card beneficiaries belonging to AAY (Antyodaya Anna Yojana) and PHH (Priority Household) categories in Jammu and Kashmir may be asked by their local ration dealers to submit a CBDC Beneficiary Details Collection Form. Download the original 1-page A4 PDF free of cost, check required details, digital ration card steps, and Aadhaar mobile verification links.',
    eligibility: 'AAY (Antyodaya Anna Yojana) and PHH (Priority Household) ration card holders in Jammu & Kashmir who have been instructed by their concerned ration dealer or Food Department.',
    totalPosts: 'AAY & PHH Ration Card Beneficiaries (J&K)',
    officialLink: 'https://fcsca.jk.gov.in/',
    officialNotificationUrl: '/downloads/JK-AAY-PHH-CBDC-Form-2026.pdf',
    officialApplicationUrl: 'https://jk.smartpds.nic.in/',
    fees: {
      genObc: 'Free (₹0 PDF Download)',
      scSt: 'Free (₹0 PDF Download)',
    },
    applicationMode: 'offline',
    howToApply: [
      'Download the PDF using the download button.',
      'Print the document on A4 paper.',
      'Enter the Head of Family details.',
      'Enter your ration card number.',
      'Select the correct beneficiary category.',
      'Enter family member details as per Aadhaar.',
      'Enter the Aadhaar-linked mobile numbers.',
      'Select the appropriate phone type.',
      'Verify all entered information.',
      'Sign or provide a thumb impression and enter the date.',
      'Submit it to the authorized ration dealer if instructed.',
    ],
    documentsRequired: [
      'J&K Ration Card Number / Digital Ration Card copy (AAY or PHH)',
      'Aadhaar Card details of Head of Family and all listed family members',
      'Aadhaar-linked active mobile numbers for family members',
      'Phone type information (Smartphone or Normal Phone) for each member',
    ],
    faq: [
      {
        question: 'What is the CBDC Ration Card Form?',
        answer:
          'The AAY/PHH CBDC Collection Form (Household & Mobile Connectivity Details Form) is a 1-page form used to collect Head of Family details, ration card category (AAY or PHH), family member names as per Aadhaar, Aadhaar numbers, Aadhaar-linked mobile numbers, and phone type (Smartphone or Normal Phone).',
      },
      {
        question: 'Who needs to fill out the CBDC Form?',
        answer:
          'AAY (Antyodaya Anna Yojana) and PHH (Priority Household) ration card holders in Jammu & Kashmir who have been asked by their authorized local ration dealer (Fair Price Shop storekeeper) or the Food, Civil Supplies & Consumer Affairs Department should confirm and fill out the form.',
      },
      {
        question: 'How can I download the CBDC Form PDF?',
        answer:
          'Click the green "Download CBDC Form PDF" button at the top of this page to download the original 1-page A4 PDF (JK-AAY-PHH-CBDC-Form-2026.pdf) directly to your phone or computer. You can also preview or print it right from this page.',
      },
      {
        question: 'Is the CBDC Form available free of cost?',
        answer:
          'Yes, downloading the blank AAY/PHH CBDC Collection Form PDF from CSC DOST is 100% free of cost with no login or fee required.',
      },
      {
        question: 'Where should I submit the completed form?',
        answer:
          'After printing and filling out the form on A4 paper, submit it only to your authorized ration dealer (Fair Price Shop / Ration Storekeeper) or the concerned FCS&CA office if instructed. Always confirm submission instructions locally before handing over personal details.',
      },
      {
        question: 'How can I download my digital ration card?',
        answer:
          'Visit the official Jammu & Kashmir Smart PDS portal at https://jk.smartpds.nic.in/, navigate to the Ration Card / Beneficiary details option, enter your Ration Card Number or required credentials, and download or print your digital ration card.',
      },
      {
        question: 'How can I check my Aadhaar-linked mobile number?',
        answer:
          'Visit the official UIDAI portal at https://uidai.gov.in/en, open "Verify Email/Mobile Number" under Aadhaar Services, enter your 12-digit Aadhaar number and mobile number along with the captcha, and check whether your mobile number is linked.',
      },
      {
        question: 'What if I do not have a smartphone?',
        answer:
          'The CBDC Collection Form specifically includes two checkboxes under Phone Type: "Smartphone" and "Normal". If a family member uses a basic feature phone or does not own a smartphone, simply tick "Normal" and confirm any further guidance with your local ration dealer.',
      },
      {
        question: 'Will my ration card be cancelled if I do not submit the form?',
        answer:
          'No official cancellation rule is assumed or stated on this portal. Beneficiaries should confirm directly with their authorized ration storekeeper or the Food, Civil Supplies & Consumer Affairs Department whether submission is required for their ration depot or household.',
      },
      {
        question: 'What is the last date for submission?',
        answer:
          'No uniform statewide last date is printed on the blank CBDC collection form. Submission timelines may vary by district, tehsil, or ration store, so please check directly with your concerned ration dealer or FCS&CA office.',
      },
    ],
    verificationStatus: 'verified',
    verification: {
      status: 'verified',
      verificationStatus: 'verified',
      verifiedAt: '12/12/2026',
      lastVerified: '12/12/2026',
      officialNotificationUrl: '/downloads/JK-AAY-PHH-CBDC-Form-2026.pdf',
      officialApplicationUrl: 'https://jk.smartpds.nic.in/',
      sourceHistory: [
        'Original 1-page AAY/PHH CBDC Collection Form PDF (149 KB, A4) uploaded and verified on 12/12/2026; official portals jk.smartpds.nic.in, uidai.gov.in/en, and fcsca.jk.gov.in linked.',
      ],
    },
    formArticle: {
      featuredImageUrl: '/images/jk-cbdc-ration-banner-2026.jpg',
      featuredImageAlt: 'J&K Ration Card Update 2026 – AAY & PHH CBDC Form Free PDF Download Banner',
      pdfUrl: '/downloads/JK-AAY-PHH-CBDC-Form-2026.pdf',
      pdfFileName: 'JK-AAY-PHH-CBDC-Form-2026.pdf',
      documentMeta: {
        documentName: 'AAY/PHH CBDC Collection Form',
        stateUt: 'Jammu & Kashmir',
        beneficiaryCategory: 'AAY & PHH',
        fileFormat: 'PDF',
        fileSize: 'Approximately 149 KB',
        totalPages: '01',
        paperSize: 'A4',
        downloadFee: 'Free',
      },
      youtubeVideoUrl: '',
      youtubeSectionHeading: 'Watch Complete CBDC Form Filling Process',
      introParagraphs: [
        'Ration card beneficiaries belonging to AAY (Antyodaya Anna Yojana) and PHH (Priority Household) categories in Jammu and Kashmir may be asked by their local ration dealers to submit a CBDC Beneficiary Details Collection Form.',
        'This form collects household information, family member details and mobile connectivity information.',
        'Beneficiaries who have been instructed to submit this form can download a blank copy from this page, print it and complete the required details.',
      ],
      whatIsCbdcHeading: 'What is CBDC?',
      whatIsCbdcParagraphs: [
        'CBDC stands for Central Bank Digital Currency, also known in India as the Digital Rupee (e₹). It is the digital form of India’s official legal tender issued by the Reserve Bank of India (RBI), holding the same sovereign value as physical currency notes.',
        'In the Public Distribution System (PDS), CBDC (Digital Rupee) is being explored as a transparent, purpose-specific digital voucher or subsidy mechanism. By linking beneficiary households with verified mobile and Aadhaar details, departments can assess mobile phone readiness (smartphone vs. basic/normal phone) before piloting or rolling out digital ration distribution or direct benefit workflows.',
      ],
      whoShouldFillHeading: 'Who Should Fill Out This Form?',
      whoShouldFill: [
        'AAY (Antyodaya Anna Yojana) Ration Card Holders in Jammu & Kashmir',
        'PHH (Priority Household) Ration Card Holders in Jammu & Kashmir',
        'Eligible beneficiaries specifically instructed by their concerned ration dealer or Food, Civil Supplies & Consumer Affairs Department',
      ],
      requiredDetailsHeading: 'Required Details in the CBDC Collection Form',
      requiredDetailsTable: [
        { field: '1. Name of Head of Family', details: 'Full name of the Head of Family (HOF) exactly as printed on the Ration Card and Aadhaar.' },
        { field: '2. Ration Card Number', details: 'Valid 12-digit / J&K Smart PDS Ration Card (RC) Number.' },
        { field: '3. Beneficiary Category (AAY/PHH)', details: 'Tick either AAY (Antyodaya Anna Yojana) or PHH (Priority Household) checkbox.' },
        { field: '4. Family Member Names as per Aadhaar', details: 'Full name of the Head of Family (Row 1) and up to 9 additional family members exactly as per Aadhaar.' },
        { field: '5. Relationship with Head of Family', details: 'Row 1 is pre-marked Self (HOF); mention relationship (Spouse, Son, Daughter, Father, Mother, etc.) for other members.' },
        { field: '6. Mobile Number Linked with Aadhaar', details: 'Active 10-digit mobile number registered/linked with each family member’s Aadhaar.' },
        { field: '7. Aadhaar Number', details: '12-digit Aadhaar Number of each listed beneficiary member.' },
        { field: '8. Phone Type (Smartphone or Normal Phone)', details: 'Tick either Smartphone or Normal checkbox for each member’s mobile handset.' },
        { field: '9. Signature or Thumb Impression', details: 'Signature or clear thumb impression of the Head of Family (HOF) at the bottom left.' },
        { field: '10. Date', details: 'Date of filling and signing the collection form at the bottom right.' },
      ],
      howToFillHeading: 'How to Fill the CBDC Form?',
      howToFillSteps: [
        'Step 1: Download the PDF using the download button.',
        'Step 2: Print the document on A4 paper.',
        'Step 3: Enter the Head of Family details.',
        'Step 4: Enter your ration card number.',
        'Step 5: Select the correct beneficiary category.',
        'Step 6: Enter family member details as per Aadhaar.',
        'Step 7: Enter the Aadhaar-linked mobile numbers.',
        'Step 8: Select the appropriate phone type.',
        'Step 9: Verify all entered information.',
        'Step 10: Sign or provide a thumb impression and enter the date.',
        'Step 11: Submit it to the authorized ration dealer if instructed.',
      ],
      digitalRationCardGuide: {
        heading: 'How to Download Digital Ration Card?',
        intro:
          'If you do not have your Ration Card Number handy or want to verify your AAY/PHH category and family members listed on your card, you can check or download your J&K Digital Ration Card online via the official Smart PDS portal:',
        steps: [
          'Open the official Jammu & Kashmir Smart PDS portal using the button below (https://jk.smartpds.nic.in/).',
          'Go to the Ration Card Details / Citizen Services section on the homepage.',
          'Select your District, Tehsil/Area, or enter your existing Ration Card Number and captcha code.',
          'View your complete household beneficiary details, confirm your AAY or PHH category, and save or print the digital copy.',
        ],
        buttonText: 'Download Digital Ration Card',
        url: 'https://jk.smartpds.nic.in/',
      },
      aadhaarMobileCheckGuide: {
        heading: 'How to Check Aadhaar Linked Mobile Number?',
        intro:
          'The CBDC Collection Form asks for each member’s Aadhaar-linked mobile number. You can verify whether your mobile number is registered with Aadhaar in seconds on the official UIDAI website:',
        steps: [
          'Visit the official UIDAI website (https://uidai.gov.in/en) using the button below.',
          'Navigate to My Aadhaar → Aadhaar Services → Verify Email/Mobile Number.',
          'Enter the 12-digit Aadhaar Number, the 10-digit mobile number you want to verify, and the security captcha.',
          'Submit to instantly confirm whether that mobile number is already verified and linked with your Aadhaar.',
        ],
        buttonText: 'Check Aadhaar Linked Mobile Number',
        url: 'https://uidai.gov.in/en',
      },
      importantLinks: [
        {
          id: 'link-cbdc-pdf',
          label: 'CBDC Collection Form PDF',
          buttonText: 'Download Now',
          url: '/downloads/JK-AAY-PHH-CBDC-Form-2026.pdf',
          kind: 'download_pdf',
          highlight: true,
        },
        {
          id: 'link-cbdc-preview',
          label: 'CBDC Form Preview',
          buttonText: 'View PDF',
          url: '/downloads/JK-AAY-PHH-CBDC-Form-2026.pdf',
          kind: 'preview_pdf',
        },
        {
          id: 'link-smartpds',
          label: 'Digital Ration Card',
          buttonText: 'Visit Smart PDS',
          url: 'https://jk.smartpds.nic.in/',
          kind: 'external',
        },
        {
          id: 'link-uidai',
          label: 'Aadhaar Mobile Verification',
          buttonText: 'Check on UIDAI',
          url: 'https://uidai.gov.in/en',
          kind: 'external',
        },
        {
          id: 'link-fcsca',
          label: 'J&K Food Department',
          buttonText: 'Visit FCS&CA J&K',
          url: 'https://fcsca.jk.gov.in/',
          kind: 'external',
        },
        {
          id: 'link-youtube',
          label: 'YouTube Channel',
          buttonText: 'Watch on YouTube',
          url: 'https://www.youtube.com/@cscdostt',
          kind: 'external',
        },
        {
          id: 'link-whatsapp',
          label: 'WhatsApp Group',
          buttonText: 'Join WhatsApp Group',
          url: 'https://chat.whatsapp.com/GqeYfcw1sdN0EQtGvVR1fI',
          kind: 'external',
        },
      ],
      importantNoticeLines: [
        'Beneficiaries are advised to confirm the latest instructions with their concerned ration storekeeper or Food, Civil Supplies and Consumer Affairs Department before submitting personal information.',
        'Never share OTPs, banking passwords or confidential information with unauthorized persons.',
        'CSC DOST (cscdost.com) is an independent information portal and does not collect or store beneficiaries’ Aadhaar numbers, ration card numbers, or completed application forms.',
      ],
      keywords: [
        'JK CBDC Form PDF Download',
        'J&K Ration Card Form 2026',
        'AAY PHH CBDC Collection Form',
        'BPL Ration Card Form Jammu Kashmir',
        'CBDC Beneficiary Details Form',
        'Kashmir Ration Card New Update',
        'Digital Ration Card Download JK',
        'CBDC Form Download Kashmir',
        'Jammu Kashmir Smart PDS',
        'Aadhaar Mobile Number Check',
      ],
    },
  },
  // 📰 DAILY OFFICIAL UPDATE VERIFIED 11/12/2026 IST (Approved & Published — 12 Official Notices)
  {
    "id": "upsc-epfo-apfc-admit-card-2026",
    "title": "UPSC EPFO APFC 2026 e-Admit Card & Exam Time Table",
    "category": "admit_cards",
    "org": "UPSC",
    "institution": "Union Public Service Commission (UPSC)",
    "department": "Employees’ Provident Fund Organisation (EPFO), Ministry of Labour and Employment",
    "postType": "Job",
    "noticeType": "admit_card",
    "stage": "admit_card",
    "status": "Open",
    "publicationStatus": "published",
    "isNew": true,
    "postDate": "11/12/2026",
    "documentDate": "11/12/2026",
    "startDate": "11/12/2026",
    "lastDate": "20/12/2026",
    "closingTime": "11:00 IST (Venue entry closes 30 mins prior)",
    "eventDate": "20/12/2026",
    "eventLabel": "UPSC EPFO APFC Pen & Paper OMR Recruitment Test (11:30 AM – 01:30 PM)",
    "advertisementNo": "Advt. No. 52/2026 | Vacancy No. 26085201722 | F.1/117(18)/2026-R.IV/SPC-II",
    "recruitmentYear": "2026",
    "shortInfo": "UPSC released e-Admit Cards & Time Table for 80 EPFO APFC posts (Advt 52/2026). OMR test on 20 Dec 2026 (11:30 AM–1:30 PM); download at upsconline.nic.in.",
    "summary": "The Union Public Service Commission (UPSC) has uploaded e-Admit Cards and the official Time Table for the Pen and Paper OMR-based Recruitment Test for 80 vacancies of Assistant Provident Fund Commissioner (APFC) in EPFO (Advt. No. 52/2026, Vacancy No. 26085201722).\n\nThe 2-hour General Ability Test (Code 01, 300 marks, 1/3rd negative marking) will be conducted on Sunday, 20 December 2026 from 11:30 AM to 01:30 PM across 84 centres nationwide. Reporting time is 90 minutes prior, and venue entry closes at 11:00 AM.\n\nNo paper admit card will be mailed; admitted candidates must download and print their e-Admit Card from https://upsconline.nic.in and carry valid original photo ID. Final selection carries 75:25 weightage for Recruitment Test and Interview.\n\nSource and last verified: https://www.upsc.gov.in/uploads/2026/12/e-ACNotice-80-AFPC-EPFO-Engl-111226.pdf and https://www.upsc.gov.in/uploads/2026/12/RT-TT-80-APFC-EPFO-Engl-10122026R.pdf — verified on 11 Dec 2026.\nIndependent-portal notice: cscdost.com is an independent information and CSC assistance portal and is not affiliated with any government department, recruitment board, or university. Always verify final dates, fees, and instructions from the linked official notice.",
    "totalPosts": "80 Vacancies (UR-29, EWS-08, OBC-18, SC-15, ST-10; PwBD-03*)",
    "ageLimit": "Not stated in the notice",
    "eligibility": "Admitted candidates who applied under Advt. No. 52/2026 (Vacancy No. 26085201722); admission to the Recruitment Test is purely provisional subject to document scrutiny against original advertisement eligibility.",
    "qualification": "Not stated in the notice (as prescribed in Advt. No. 52/2026)",
    "officialLink": "https://www.upsc.gov.in/recruitment-tests/notice/",
    "officialNotificationUrl": "https://www.upsc.gov.in/uploads/2026/12/e-ACNotice-80-AFPC-EPFO-Engl-111226.pdf",
    "officialApplicationUrl": "https://upsconline.nic.in",
    "fees": {
      "genObc": "Not stated in the notice",
      "scSt": "Not stated in the notice"
    },
    "fee": {
      "genObc": "Not stated in the notice",
      "scSt": "Not stated in the notice",
      "note": "e-Admit Card & Time Table notice; no fee required to download."
    },
    "selectionProcess": [
      "Stage 1: Pen and Paper OMR-based Recruitment Test (General Ability Test, Code 01, 2 hours, 300 marks, English & Hindi medium, 1/3rd negative marking per wrong answer) on 20/12/2026.",
      "Stage 2: Document scrutiny of uploaded Online Application records for RT-shortlisted candidates.",
      "Stage 3: Interview for eligible shortlisted candidates; final merit weightage is 75% Recruitment Test and 25% Interview."
    ],
    "documentsRequired": [
      "Printed hard copy of the e-Admit Card downloaded from https://upsconline.nic.in",
      "Original Photo Identity Proof (Aadhaar Card, Driving License, Passport, Voter ID, etc.)",
      "Two passport-size photographs with an undertaking (mandatory if the photograph on the e-Admit Card is unclear)",
      "Pen and only items expressly permitted in the e-Admit Card instructions"
    ],
    "howToApply": [
      "Open the official UPSC portal at https://upsconline.nic.in and log in to access the e-Admit Card link for EPFO APFC (Advt. No. 52/2026).",
      "Download the e-Admit Card and verify all personal details, photograph clarity, and allotted test venue immediately.",
      "Print a clear hard copy of the e-Admit Card and carry it with original Photo ID to the allotted centre 90 minutes before 11:30 AM (entry closes at 11:00 AM sharp).",
      "For any discrepancy or assistance, contact UPSC Helpdesk at 011-24041001 / 011-40303444 (09:00 AM to 08:00 PM)."
    ],
    "timelineSteps": [
      {
        "label": "Time Table & Instructions Issued",
        "date": "10/12/2026",
        "status": "done"
      },
      {
        "label": "e-Admit Card Notice Released",
        "date": "11/12/2026",
        "status": "active"
      },
      {
        "label": "OMR Recruitment Test (11:30 AM – 01:30 PM)",
        "date": "20/12/2026",
        "status": "upcoming"
      }
    ],
    "faq": [
      {
        "question": "When is the UPSC EPFO APFC 2026 Recruitment Test scheduled?",
        "answer": "The Pen and Paper OMR-based Recruitment Test is scheduled on Sunday, 20 December 2026 from 11:30 AM to 01:30 PM across 84 centres nationwide."
      },
      {
        "question": "What is the reporting and gate closing time for UPSC EPFO APFC?",
        "answer": "Candidates must report 90 minutes before the test (10:00 AM). Entry into the test venue closes strictly 30 minutes prior, at 11:00 AM."
      },
      {
        "question": "Is there negative marking in the UPSC EPFO APFC test?",
        "answer": "Yes. The 300-mark objective test deducts one-third of the marks assigned to a question for every wrong answer, with no penalty for unanswered questions."
      },
      {
        "question": "Where can I download the UPSC EPFO APFC e-Admit Card?",
        "answer": "Download directly from https://upsconline.nic.in. Verify official notice PDF at https://www.upsc.gov.in/uploads/2026/12/e-ACNotice-80-AFPC-EPFO-Engl-111226.pdf (verified 11 Dec 2026)."
      }
    ],
    "updatedAt": "11/12/2026",
    "verificationStatus": "verified",
    "verification": {
      "status": "verified",
      "verificationStatus": "verified",
      "verifiedAt": "11/12/2026",
      "lastVerified": "11/12/2026",
      "officialNotificationUrl": "https://www.upsc.gov.in/uploads/2026/12/e-ACNotice-80-AFPC-EPFO-Engl-111226.pdf",
      "amendmentUrls": [
        "https://www.upsc.gov.in/uploads/2026/12/RT-TT-80-APFC-EPFO-Engl-10122026R.pdf"
      ],
      "officialApplicationUrl": "https://upsconline.nic.in",
      "advertisementNo": "Advt. No. 52/2026 | Vacancy No. 26085201722",
      "recruitmentYear": "2026",
      "sourceHistory": [
        "e-Admit Card Notice PDF (Page 1/1): \"Recruitment to Eighty (80) vacancies for the post of Assistant Provident Fund Commissioner (APFC) in Employees’ Provident Fund Organization (EPFO), Ministry of Labour and Employment. [Adv. No. 52/2026, Vacancy No. 26085201722]... on 20.12.2026 from 11.30 A.M. to 01.30 P.M. at Eighty Four centres all over India.\"",
        "Time Table PDF (Page 1/12): \"UR-29, EWS-08, OBC-18, SC-15, ST-10) (PwBD-03*)... ENTRY INTO THE TEST VENUE WILL BE CLOSED 30 MINUTES BEFORE... I.E. 11.00 A.M... maximum of 300 marks... deduction of one-third of the marks.\"",
        "Time Table PDF (Page 2/12): \"RT and the Interview shall carry a weightage of 75:25 respectively.\""
      ]
    },
    "editorialNotes": "Verified from e-ACNotice-80-AFPC-EPFO-Engl-111226.pdf (p.1) & RT-TT-80-APFC-EPFO-Engl-10122026R.pdf (pp.1-3). High confidence."
  },
  {
    "id": "jkssb-agriculture-dept-final-selection-list-2026",
    "title": "JKSSB Agriculture Dept Final Selection List 2026 (21)",
    "category": "jkssb",
    "org": "JKSSB",
    "institution": "Jammu & Kashmir Services Selection Board (JKSSB)",
    "department": "Agriculture Production and Farmer’s Welfare Department, J&K",
    "postType": "Result",
    "noticeType": "result",
    "stage": "result",
    "status": "Result",
    "publicationStatus": "published",
    "isNew": true,
    "postDate": "09/12/2026",
    "documentDate": "09/12/2026",
    "startDate": "09/12/2026",
    "lastDate": "Informational",
    "advertisementNo": "Notification No. 39-Selection of 2026 | No. JKSSB-Scry/1/2026-03 (E-7829838)",
    "recruitmentYear": "2026",
    "jkDomicile": true,
    "shortInfo": "JKSSB released Final Selection List (No. 39-Selection of 2026) for 21 Agriculture Dept posts (Field Asst-II, PPO, Draftsman) under Advt 07/2020 & 04/2022.",
    "summary": "The Jammu and Kashmir Services Selection Board (JKSSB) has issued Notification No. 39-Selection of 2026 (dated 09/12/2026) publishing the Final Selection List for 21 Divisional Cadre Jammu posts in the Agriculture Production and Farmer’s Welfare Department.\n\nThe list covers Field Assistant-II / Lab Assistant (Item 125, Advt. 04 of 2022), Plant Protection Operator (Item 126, Advt. 04 of 2022), and Draftsman Soil Conservation (Item 238, Advt. 07 of 2020), approved in JKSSB’s 371st Board Meeting held on 17/11/2026.\n\nCandidates who appeared in the OMR written test (22/06/2025) and Main/Supplementary Document Verification (03/10/2025 & 13/10/2025) can verify their final selection status in Annexure-A of the official PDF on jkssb.nic.in.\n\nSource and last verified: https://jkssb.nic.in/Pdf/Final_Selection_List_APD_09122026.pdf — verified on 11 Dec 2026.\nIndependent-portal notice: cscdost.com is an independent information and CSC assistance portal and is not affiliated with any government department, recruitment board, or university. Always verify final dates, fees, and instructions from the linked official notice.",
    "totalPosts": "21 Posts (Divisional Cadre Jammu across Item Nos. 125, 126 & 238)",
    "ageLimit": "Not stated in the notice",
    "eligibility": "Field Assistant-II / Lab Assistant & Plant Protection Operator: 10+2 with Science subject with one-year Basic Agri. Training Course (BAT). Draftsman (Soil Conservation): Two years Draftsman Training Course Certificate from a recognized Institute.",
    "qualification": "10+2 with Science + 1-year BAT Course (Items 125 & 126) / 2-year Draftsman Training Course Certificate (Item 238).",
    "officialLink": "https://jkssb.nic.in/WhatsNew.html",
    "officialNotificationUrl": "https://jkssb.nic.in/Pdf/Final_Selection_List_APD_09122026.pdf",
    "fees": {
      "genObc": "Not stated in the notice",
      "scSt": "Not stated in the notice"
    },
    "fee": {
      "genObc": "Not stated in the notice",
      "scSt": "Not stated in the notice",
      "note": "Final selection list notification; no application fee applies."
    },
    "selectionProcess": [
      "OMR-based Written Examination (held on 22/06/2025 for Items 125 & 126; Result declared 04/08/2025).",
      "Main Document Verification (03/10/2025) and Supplementary DV (13/10/2025).",
      "Provisional Selection List issued on 28/04/2026 (10-day grievance window via jkssbagriculture27@gmail.com).",
      "Final Selection List approved in 371st Board Meeting (17/11/2026) and notified on 09/12/2026; formal recommendations forwarded separately to the indenting department."
    ],
    "documentsRequired": [
      "Original self-declared educational, category, and domicile certificates submitted during DV (selection is liable to cancellation if any document is found false/invalid at any stage)."
    ],
    "howToApply": [
      "Visit https://jkssb.nic.in and open Whats New to download Final_Selection_List_APD_09122026.pdf (Notification No. 39-Selection of 2026).",
      "Check Annexure-A (Pages 4–6 of the official PDF) for selected candidate names, roll numbers, categories, and remarks.",
      "Await formal recommendation and appointment communication from the Agriculture Production and Farmer’s Welfare Department."
    ],
    "timelineSteps": [
      {
        "label": "OMR Written Examination",
        "date": "22/06/2025",
        "status": "done"
      },
      {
        "label": "Main & Supplementary DV",
        "date": "03/10/2025 – 13/10/2025",
        "status": "done"
      },
      {
        "label": "Provisional Selection List",
        "date": "28/04/2026",
        "status": "done"
      },
      {
        "label": "Final Selection List Notified",
        "date": "09/12/2026",
        "status": "active"
      }
    ],
    "faq": [
      {
        "question": "Which posts are covered in JKSSB Notification No. 39-Selection of 2026?",
        "answer": "It covers 21 Divisional Cadre Jammu posts in Agriculture Production & Farmer’s Welfare Department: Field Assistant-II/Lab Assistant (Item 125), Plant Protection Operator (Item 126), and Draftsman Soil Conservation (Item 238)."
      },
      {
        "question": "Are waiting list candidates also included in this order?",
        "answer": "Page 3 of the notice states that for the combined selection list, the waiting list shall be notified and forwarded on the request of the Indenting Department against non-joining candidates, if any."
      },
      {
        "question": "Where can I verify the official JKSSB selection list PDF?",
        "answer": "Verify directly at https://jkssb.nic.in/Pdf/Final_Selection_List_APD_09122026.pdf (last verified 11 Dec 2026)."
      }
    ],
    "updatedAt": "11/12/2026",
    "verificationStatus": "verified",
    "verification": {
      "status": "verified",
      "verificationStatus": "verified",
      "verifiedAt": "11/12/2026",
      "lastVerified": "11/12/2026",
      "officialNotificationUrl": "https://jkssb.nic.in/Pdf/Final_Selection_List_APD_09122026.pdf",
      "advertisementNo": "Notification No. 39-Selection of 2026 | Advt 07/2020 & 04/2022",
      "recruitmentYear": "2026",
      "sourceHistory": [
        "Page 1/6: \"Notification No: 39 -Selection of 2026... received 21 posts from Agriculture Production and Farmer’s Welfare Department, which were advertised through Notification No. 07 of 2020 Dated 31.12.2020 and No. 04 of 2022 Dated 27.07.2022\"",
        "Page 2/6: \"Exam Date 22.06.2025... Result Date 04.08.2025... Main DV 03.10.2025... Suppl DV 13.10.2025... 371st Board Meeting held on 17.11.2026\"",
        "Page 3/6: \"No. JKSSB-Scry/1/2026-03 (E-7829838)... Dated: 09.12.2026\""
      ]
    },
    "editorialNotes": "Verified Pages 1-3 text; Pages 4-6 (Annexure-A merit list) are scanned images. Per-item breakdown table on Page 1 has minor OCR column-shift so total 21 posts is stated verbatim; recommend quick visual check of Page 1 table before publishing."
  },
  {
    "id": "upsc-ladakh-dental-surgeon-scrutiny-list-2026",
    "title": "UPSC Ladakh Dental Surgeon Scrutiny & Objection 2026",
    "category": "jobs",
    "org": "UPSC",
    "institution": "Union Public Service Commission (UPSC)",
    "department": "Health and Medical Education Department, Administration of UT of Ladakh",
    "postType": "DV Schedule",
    "noticeType": "document_verification",
    "stage": "document_verification",
    "status": "Open",
    "publicationStatus": "published",
    "isNew": true,
    "postDate": "09/12/2026",
    "documentDate": "09/12/2026",
    "startDate": "09/12/2026",
    "lastDate": "19/12/2026",
    "advertisementNo": "Advt. No. 06/2026 | Vacancy No. 26060677113 | F.No. F.1/62(09)/2026/R-I",
    "recruitmentYear": "2026",
    "shortInfo": "UPSC released scrutiny details for 15 Dental Surgeon posts in UT of Ladakh (Advt 06/2026). Rejected applicants can email objections by 19 Dec 2026.",
    "summary": "The Union Public Service Commission (UPSC) has released the scrutiny and shortlisting details on 09/12/2026 for 15 permanent Group-B Gazetted vacancies (EWS-01, ST-14) of Dental Surgeon under the Health and Medical Education Department, Administration of UT of Ladakh (Advt. No. 06/2026, Vacancy No. 26060677113).\n\nCandidates who wish to submit representations against rejection must send substantive grounds by email to teams-rect@gov.in on or before 19 December 2026. Late emails will not be opened.\n\nRepresentations must clearly specify the Post Name, File Number (F.1/62(09)/2026/R-I), Vacancy Number (26060677113), and Roll Number, and are examined solely against claims already made in the Online Recruitment Application (ORA).\n\nSource and last verified: https://www.upsc.gov.in/uploads/2026/12/Scrty-15-DntlSrgn-Ladakh-Engl-091226.pdf — verified on 11 Dec 2026.\nIndependent-portal notice: cscdost.com is an independent information and CSC assistance portal and is not affiliated with any government department, recruitment board, or university. Always verify final dates, fees, and instructions from the linked official notice.",
    "totalPosts": "15 Vacancies (EWS-01, ST-14 — Permanent Group-B Gazetted, Non-Ministerial)",
    "ageLimit": "Not stated in the notice",
    "eligibility": "Essential Qualifications (Page 1): (i) Bachelor’s Degree in Dental Surgery included in Part I or Part II of the schedule to the Dentists Act, 1948 (16 of 1948); (ii) Registration with Dental Council of India or State Dental Council. Desirable Qualifications: Nil.",
    "qualification": "BDS Degree under Dentists Act, 1948 + Registration with Dental Council of India / State Dental Council.",
    "officialLink": "https://www.upsc.gov.in/status-of-recruitment-cases-advertisement-wise/scrutiny/",
    "officialNotificationUrl": "https://www.upsc.gov.in/uploads/2026/12/Scrty-15-DntlSrgn-Ladakh-Engl-091226.pdf",
    "fees": {
      "genObc": "Not stated in the notice",
      "scSt": "Not stated in the notice"
    },
    "fee": {
      "genObc": "Not stated in the notice",
      "scSt": "Not stated in the notice",
      "note": "Representation against rejection is submitted via email to teams-rect@gov.in; no fee is mentioned in the notice."
    },
    "selectionProcess": [
      "Scrutiny of Online Recruitment Applications (ORA) and uploaded supporting documents against Essential Qualifications and Recruitment Rules.",
      "Review of rejection representations submitted by 19/12/2026 and publication of revised scrutiny list (if any change occurs).",
      "Interview of finally shortlisted candidates (interview schedule not stated in this notice)."
    ],
    "documentsRequired": [
      "Bachelor’s Degree in Dental Surgery (BDS) certificate & Dental Council registration certificate (as claimed in ORA)",
      "Experience certificates in prescribed proforma (Circular No. F.8/84/2010-R(C&P) dated 23.12.2010) specifying nature of duties, if experience was claimed",
      "Email representation citing Post Name, File Number (F.1/62(09)/2026/R-I), Vacancy Number (26060677113), and Roll Number"
    ],
    "howToApply": [
      "Download the official scrutiny PDF from https://www.upsc.gov.in/uploads/2026/12/Scrty-15-DntlSrgn-Ladakh-Engl-091226.pdf and check your Roll Number.",
      "If rejected and you hold valid grounds matching your ORA claims, draft a representation clearly stating Post Name, File Number, Vacancy Number, and Roll Number.",
      "Email the representation with supporting grounds to teams-rect@gov.in on or before 19/12/2026 (no individual email replies will be sent)."
    ],
    "timelineSteps": [
      {
        "label": "Scrutiny & Shortlist Notice Uploaded",
        "date": "09/12/2026",
        "status": "done"
      },
      {
        "label": "Last Date for Rejection Representations",
        "date": "19/12/2026",
        "status": "active"
      },
      {
        "label": "Interview Date",
        "date": "Not stated in the notice",
        "status": "upcoming"
      }
    ],
    "faq": [
      {
        "question": "What is the last date to challenge rejection for UPSC Ladakh Dental Surgeon?",
        "answer": "Rejected candidates must email their representation to teams-rect@gov.in by 19/12/2026. Emails received after this date will not be opened."
      },
      {
        "question": "How many Dental Surgeon vacancies are in UT of Ladakh under Advt. 06/2026?",
        "answer": "There are 15 permanent Group-B Gazetted vacancies (EWS: 01, ST: 14) under the Health and Medical Education Department, Administration of UT of Ladakh."
      },
      {
        "question": "Where can I check the official UPSC scrutiny notice PDF?",
        "answer": "Verify directly at https://www.upsc.gov.in/uploads/2026/12/Scrty-15-DntlSrgn-Ladakh-Engl-091226.pdf (verified 11 Dec 2026)."
      }
    ],
    "updatedAt": "11/12/2026",
    "verificationStatus": "verified",
    "verification": {
      "status": "verified",
      "verificationStatus": "verified",
      "verifiedAt": "11/12/2026",
      "lastVerified": "11/12/2026",
      "officialNotificationUrl": "https://www.upsc.gov.in/uploads/2026/12/Scrty-15-DntlSrgn-Ladakh-Engl-091226.pdf",
      "advertisementNo": "Advt. No. 06/2026 | Vacancy No. 26060677113",
      "recruitmentYear": "2026",
      "sourceHistory": [
        "Page 1/4: \"F.No. F.1 /62(09)/2026/R-I... 15 (Fifteen) (EWS-01, ST-14) vacancies for the permanent General Central Service Group-‘B’ Gazetted, Non-Ministerial post of Dental Surgeon in Health and Medical Education Department, Administration of Union Territory of Ladakh. Advertisement No. 06/2026 Vacancy No. 26060677113... submit the same with substantive ground(s)/reason(s) to teams-rect@gov.in by 19/12/2026.\""
      ]
    },
    "editorialNotes": "Verified directly from Scrty-15-DntlSrgn-Ladakh-Engl-091226.pdf (Pages 1-2). High confidence; directly relevant to UT of Ladakh candidates."
  },
  {
    "id": "upsc-training-officer-mmv-final-result-2026",
    "title": "UPSC Training Officer (MMV) Final Result 2026 Out",
    "category": "results",
    "org": "UPSC",
    "institution": "Union Public Service Commission (UPSC)",
    "department": "Directorate General of Training, Ministry of Skill Development and Entrepreneurship",
    "postType": "Result",
    "noticeType": "result",
    "stage": "result",
    "status": "Result",
    "publicationStatus": "published",
    "isNew": true,
    "postDate": "11/12/2026",
    "documentDate": "11/12/2026",
    "startDate": "11/12/2026",
    "lastDate": "Informational",
    "advertisementNo": "Advt. No. 06/2025 (25050653524) & Corrigendum 54/2025 (25085453524) | F.1/106(15)/2025-R.V",
    "recruitmentYear": "2026",
    "shortInfo": "UPSC declared Final Result for 06 Training Officer (MMV) posts under DGT (Advt 06/2025 & 54/2025). Check recommended candidates and marks online.",
    "summary": "The Union Public Service Commission (UPSC) has declared the Final Result on 11/12/2026 for recruitment to 06 posts of Training Officer (Except Women Training) (Mechanic Motor Vehicle) under the Directorate General of Training, Ministry of Skill Development and Entrepreneurship.\n\nInterviews for this recruitment (Advt. No. 06/2025 & Corrigendum Advt. No. 54/2025) were conducted from 30/11/2026 to 04/12/2026. The result PDF lists recommended candidates with roll numbers, categories, and marks obtained.\n\nRemaining candidates who attended the interview can view their individual marks under Recruitment > Status of Recruitment Cases > Marks Information on www.upsc.gov.in for 45 days starting 11/12/2026.\n\nSource and last verified: https://www.upsc.gov.in/uploads/2026/06/06_TrgOffi_ExcWmnTrg_MechMotrVeh_FR_Eng_11122026.pdf — verified on 11 Dec 2026.\nIndependent-portal notice: cscdost.com is an independent information and CSC assistance portal and is not affiliated with any government department, recruitment board, or university. Always verify final dates, fees, and instructions from the linked official notice.",
    "totalPosts": "06 Posts advertised (05 recommended candidates listed in the 11/12/2026 result PDF)",
    "ageLimit": "Not stated in the notice",
    "eligibility": "Not stated in the notice (candidates who qualified for interview held 30/11/2026 to 04/12/2026 under Advt. No. 06/2025 & Corrigendum 54/2025).",
    "qualification": "Not stated in the notice",
    "officialLink": "https://www.upsc.gov.in/status-of-recruitment-cases-advertisement-wise/results/",
    "officialNotificationUrl": "https://www.upsc.gov.in/uploads/2026/06/06_TrgOffi_ExcWmnTrg_MechMotrVeh_FR_Eng_11122026.pdf",
    "fees": {
      "genObc": "Not stated in the notice",
      "scSt": "Not stated in the notice"
    },
    "fee": {
      "genObc": "Not stated in the notice",
      "scSt": "Not stated in the notice",
      "note": "Final result notification; no fee required."
    },
    "selectionProcess": [
      "Interview conducted by UPSC from 30/11/2026 to 04/12/2026.",
      "Final recommendation list published on 11/12/2026; non-recommended interviewed candidates can check marks for 45 days from 11/12/2026."
    ],
    "documentsRequired": [
      "Roll Number / UPSC portal login credentials to check Marks Information (available for 45 days from 11/12/2026)."
    ],
    "howToApply": [
      "Open the official UPSC final result PDF at https://www.upsc.gov.in/uploads/2026/06/06_TrgOffi_ExcWmnTrg_MechMotrVeh_FR_Eng_11122026.pdf.",
      "Verify recommended Roll Numbers, Categories, and Marks directly in the merit table.",
      "Interviewed candidates not on the list can view their marks via www.upsc.gov.in > Recruitment > Status of Recruitment Cases (Advertisement-wise) > Marks Information within 45 days from 11/12/2026."
    ],
    "timelineSteps": [
      {
        "label": "Interviews Conducted",
        "date": "30/11/2026 – 04/12/2026",
        "status": "done"
      },
      {
        "label": "Final Result Declared",
        "date": "11/12/2026",
        "status": "active"
      },
      {
        "label": "Marks Portal Window (45 Days)",
        "date": "11/12/2026 – 25/01/2027",
        "status": "active"
      }
    ],
    "faq": [
      {
        "question": "How long are marks available for non-recommended candidates?",
        "answer": "UPSC states on Page 1 of the notice that marks for remaining candidates who attended the interview will remain available on www.upsc.gov.in for 45 days with effect from 11/12/2026."
      },
      {
        "question": "When were the UPSC Training Officer (MMV) interviews held?",
        "answer": "Interviews were conducted from 30/11/2026 to 04/12/2026."
      }
    ],
    "updatedAt": "11/12/2026",
    "verificationStatus": "verified",
    "verification": {
      "status": "verified",
      "verificationStatus": "verified",
      "verifiedAt": "11/12/2026",
      "lastVerified": "11/12/2026",
      "officialNotificationUrl": "https://www.upsc.gov.in/uploads/2026/06/06_TrgOffi_ExcWmnTrg_MechMotrVeh_FR_Eng_11122026.pdf",
      "advertisementNo": "Advt. No. 06/2025 & Corrigendum 54/2025",
      "recruitmentYear": "2026",
      "sourceHistory": [
        "Page 1/1: \"F.1/106(15)/2025-R.V... Recruitment to 06 (Six) posts of Training Officer (Except Women Training) (Mechanic Motor Vehicle)... Date of Interview 30.11.2026 to 04.12.2026... available for 45 days with effect from 11.12.2026.\""
      ]
    },
    "editorialNotes": "Verified Page 1/1 verbatim. Note: Notice header states 06 posts advertised while table lists 5 recommended candidates (flagged in Section D for review)."
  },
  {
    "id": "cus-result-493-ig-10th-sem-reeval-2026",
    "title": "CUS Re-evaluation Result 493: I.G. 10th Sem 2026",
    "category": "cluster_univ",
    "org": "Cluster University Srinagar",
    "institution": "Cluster University Srinagar",
    "department": "Office of the Controller of Examinations, Cluster University Srinagar",
    "postType": "Result",
    "noticeType": "result",
    "stage": "result",
    "status": "Result",
    "publicationStatus": "published",
    "isNew": true,
    "postDate": "11/12/2026",
    "documentDate": "11/12/2026",
    "startDate": "11/12/2026",
    "lastDate": "Informational",
    "advertisementNo": "No.: CUS/Result/Re/2/X/26/493 (Dated: 11-12-2026)",
    "recruitmentYear": "2026",
    "jkDomicile": true,
    "shortInfo": "Cluster University Srinagar declared Re-evaluation Result No. 493 for I.G. 10th Semester Regular Batch 2021 & Backlog batches on cusrinagar.edu.in.",
    "summary": "Cluster University Srinagar has declared Re-evaluation Result Notification No. 493 (No. CUS/Result/Re/2/X/26/493, dated 11/12/2026) for Integrated (I.G.) 10th Semester Regular Batch 2021 and previous backlog batches.\n\nCandidates who had applied for re-evaluation of their 10th Semester answer scripts can now check their updated result directly on the official university website www.cusrinagar.edu.in.\n\nStudents are advised to verify their updated marks card status through the Cluster University Srinagar result portal and contact their constituent/affiliated college in case of any discrepancy.\n\nSource and last verified: https://www.cusrinagar.edu.in/foldermanager/notification/db3433eaa4a047578022521761a1194a.pdf — verified on 11 Dec 2026.\nIndependent-portal notice: cscdost.com is an independent information and CSC assistance portal and is not affiliated with any government department, recruitment board, or university. Always verify final dates, fees, and instructions from the linked official notice.",
    "totalPosts": "Not stated in the notice",
    "ageLimit": "Not stated in the notice",
    "eligibility": "Students of Integrated (I.G.) 10th Semester Regular Batch 2021 and previous backlog batches who applied for re-evaluation.",
    "qualification": "Not stated in the notice",
    "officialLink": "https://www.cusrinagar.edu.in/Result/ResultNotification?Program=IH",
    "officialNotificationUrl": "https://www.cusrinagar.edu.in/foldermanager/notification/db3433eaa4a047578022521761a1194a.pdf",
    "fees": {
      "genObc": "Not stated in the notice",
      "scSt": "Not stated in the notice"
    },
    "fee": {
      "genObc": "Not stated in the notice",
      "scSt": "Not stated in the notice",
      "note": "Result notification; no fee applies."
    },
    "selectionProcess": [
      "Re-evaluation result declared online on www.cusrinagar.edu.in."
    ],
    "documentsRequired": [
      "University Registration Number / Roll Number to search the online result."
    ],
    "howToApply": [
      "Visit https://www.cusrinagar.edu.in and open the Result Notification section.",
      "Select Re-evaluation Result Notification No. 493 for I.G. 10th Semester (Batch 2021 & Backlog).",
      "Enter your University Roll Number / Registration Number to view and save your updated result."
    ],
    "timelineSteps": [
      {
        "label": "Re-evaluation Result No. 493 Declared",
        "date": "11/12/2026",
        "status": "active"
      }
    ],
    "faq": [
      {
        "question": "Which batches are covered in CUS Result Notification No. 493?",
        "answer": "Regular Batch 2021 and previous backlog batches of Integrated (I.G.) 10th Semester who applied for re-evaluation."
      },
      {
        "question": "Where can I check CUS Re-evaluation Result 493?",
        "answer": "Check directly on www.cusrinagar.edu.in or view the official PDF at https://www.cusrinagar.edu.in/foldermanager/notification/db3433eaa4a047578022521761a1194a.pdf."
      }
    ],
    "updatedAt": "11/12/2026",
    "verificationStatus": "verified",
    "verification": {
      "status": "verified",
      "verificationStatus": "verified",
      "verifiedAt": "11/12/2026",
      "lastVerified": "11/12/2026",
      "officialNotificationUrl": "https://www.cusrinagar.edu.in/foldermanager/notification/db3433eaa4a047578022521761a1194a.pdf",
      "advertisementNo": "No.: CUS/Result/Re/2/X/26/493",
      "recruitmentYear": "2026",
      "sourceHistory": [
        "Page 1/1: \"Re-evaluation Result Notification No. 493 / I.G. 10th Semester Regular Batch 2021 & Backlog Previous Batches... No.: CUS/Result/Re/2/X/26/493 Dated: 11-12-2026\""
      ]
    },
    "editorialNotes": "Verified Page 1/1 verbatim from official CUS PDF. High confidence."
  },
  {
    "id": "cus-result-492-ug-4th-sem-regular-2026",
    "title": "CUS Result 492: UG 4th Sem NEP Batch 2024 Out",
    "category": "cluster_univ",
    "org": "Cluster University Srinagar",
    "institution": "Cluster University Srinagar",
    "department": "Office of the Controller of Examinations, Cluster University Srinagar",
    "postType": "Result",
    "noticeType": "result",
    "stage": "result",
    "status": "Result",
    "publicationStatus": "published",
    "isNew": true,
    "postDate": "11/12/2026",
    "documentDate": "11/12/2026",
    "startDate": "11/12/2026",
    "lastDate": "26/12/2026",
    "advertisementNo": "No.: CUS/Result/1/IV/492/26 (Dated: 11-12-2026)",
    "recruitmentYear": "2026",
    "jkDomicile": true,
    "shortInfo": "Cluster University Srinagar declared Result No. 492 for UG 4th Semester Regular Batch 2024 (FYUP NEP-2020). Report LO/NA discrepancies within 15 days.",
    "summary": "Cluster University Srinagar has declared Result Notification No. 492 (No. CUS/Result/1/IV/492/26, dated 11/12/2026) for UG 4th Semester Regular Batch 2024 under the Four-Year Undergraduate Programme (FYUP) of NEP-2020.\n\nCandidates can view their semester result on the official university website www.cusrinagar.edu.in using their Roll Number or Registration Number.\n\nStudents whose result shows ‘LO’ or ‘NA’ status and is not updated within 15 days of publication must report to the university for rectification; no representation is entertained after one year from the result notification date.\n\nSource and last verified: https://www.cusrinagar.edu.in/foldermanager/notification/8ba960c3169d4a3099183a61f8fb735b.pdf — verified on 11 Dec 2026.\nIndependent-portal notice: cscdost.com is an independent information and CSC assistance portal and is not affiliated with any government department, recruitment board, or university. Always verify final dates, fees, and instructions from the linked official notice.",
    "totalPosts": "Not stated in the notice",
    "ageLimit": "Not stated in the notice",
    "eligibility": "Students of UG 4th Semester Regular Batch 2024 under FYUP of NEP-2020 enrolled in constituent and affiliated colleges of Cluster University Srinagar.",
    "qualification": "Not stated in the notice",
    "officialLink": "https://www.cusrinagar.edu.in/",
    "officialNotificationUrl": "https://www.cusrinagar.edu.in/foldermanager/notification/8ba960c3169d4a3099183a61f8fb735b.pdf",
    "fees": {
      "genObc": "Not stated in the notice",
      "scSt": "Not stated in the notice"
    },
    "fee": {
      "genObc": "Not stated in the notice",
      "scSt": "Not stated in the notice",
      "note": "Result notification; no fee applies."
    },
    "selectionProcess": [
      "Result published online on www.cusrinagar.edu.in.",
      "LO/NA rectification: report to the university if not updated within 15 days of 11/12/2026; strict 1-year representation cap."
    ],
    "documentsRequired": [
      "University Registration Number / Roll Number to check result online.",
      "College attendance / exam proof if reporting an ‘LO’ or ‘NA’ status."
    ],
    "howToApply": [
      "Visit https://www.cusrinagar.edu.in and open Result Notification No. 492 (UG 4th Semester Regular Batch 2024).",
      "Check your subject-wise result status carefully.",
      "If ‘LO’ or ‘NA’ appears and is not auto-updated within 15 days of publication, report to Cluster University Srinagar for rectification."
    ],
    "timelineSteps": [
      {
        "label": "Result Notification No. 492 Declared",
        "date": "11/12/2026",
        "status": "active"
      },
      {
        "label": "15-Day LO/NA Status Check Milestone",
        "date": "26/12/2026",
        "status": "upcoming"
      }
    ],
    "faq": [
      {
        "question": "What should UG 4th Semester Batch 2024 students do if their result shows LO or NA?",
        "answer": "As per the official notice, students with ‘LO’ or ‘NA’ status whose results are not updated within 15 days of publication (11/12/2026) must report to Cluster University Srinagar for rectification."
      },
      {
        "question": "Is there a final deadline for result representations at CUS?",
        "answer": "Yes. No representation will be entertained once one year has elapsed from the date of the result notification (11/12/2026)."
      }
    ],
    "updatedAt": "11/12/2026",
    "verificationStatus": "verified",
    "verification": {
      "status": "verified",
      "verificationStatus": "verified",
      "verifiedAt": "11/12/2026",
      "lastVerified": "11/12/2026",
      "officialNotificationUrl": "https://www.cusrinagar.edu.in/foldermanager/notification/8ba960c3169d4a3099183a61f8fb735b.pdf",
      "advertisementNo": "No.: CUS/Result/1/IV/492/26",
      "recruitmentYear": "2026",
      "sourceHistory": [
        "Page 1/1: \"Result Notification No. 492 / U.G. 4th Semester Regular Batch 2024... under FYUP of NEP – 2020... Students with an 'LO' or 'NA' status whose results are not updated within 15 days of publication are required to report to the university for rectification... No.: CUS/Result/1/IV/492/26 Dated: 11-12-2026\""
      ]
    },
    "editorialNotes": "Verified Page 1/1 verbatim from official CUS PDF. High confidence."
  },
  {
    "id": "cus-result-491-btech-8th-sem-2026",
    "title": "CUS Result 491: B.Tech 8th Sem Batch 2022 Out",
    "category": "cluster_univ",
    "org": "Cluster University Srinagar",
    "institution": "Cluster University Srinagar",
    "department": "Office of the Controller of Examinations, Cluster University Srinagar",
    "postType": "Result",
    "noticeType": "result",
    "stage": "result",
    "status": "Result",
    "publicationStatus": "published",
    "isNew": true,
    "postDate": "11/12/2026",
    "documentDate": "11/12/2026",
    "startDate": "11/12/2026",
    "lastDate": "Informational",
    "advertisementNo": "No.: CUS/Result/5/VIII/491/26 (Dated: 11-12-2026)",
    "recruitmentYear": "2026",
    "jkDomicile": true,
    "shortInfo": "Cluster University Srinagar declared Result No. 491 for B.Tech 8th Semester Regular Batch 2022 & Backlog batches on www.cusrinagar.edu.in.",
    "summary": "Cluster University Srinagar has declared Result Notification No. 491 (No. CUS/Result/5/VIII/491/26, dated 11/12/2026) for B.Tech. 8th Semester Regular Batch 2022 and previous backlog batches.\n\nThis result follows the B.Tech. 8th Semester examination schedule (Related notice: cus-btech-8th-sem-datesheet-batch-2022-nov-2026). Candidates can check their marks directly on www.cusrinagar.edu.in.\n\nStudents are advised to download and preserve a copy of their online result summary for provisional records until official transcripts are issued by the university.\n\nSource and last verified: https://www.cusrinagar.edu.in/foldermanager/notification/40068633046f42ae977e0170e29bded2.pdf — verified on 11 Dec 2026.\nIndependent-portal notice: cscdost.com is an independent information and CSC assistance portal and is not affiliated with any government department, recruitment board, or university. Always verify final dates, fees, and instructions from the linked official notice.",
    "totalPosts": "Not stated in the notice",
    "ageLimit": "Not stated in the notice",
    "eligibility": "Students of B.Tech. 8th Semester Regular Batch 2022 and previous backlog batches.",
    "qualification": "Not stated in the notice",
    "officialLink": "https://www.cusrinagar.edu.in/",
    "officialNotificationUrl": "https://www.cusrinagar.edu.in/foldermanager/notification/40068633046f42ae977e0170e29bded2.pdf",
    "fees": {
      "genObc": "Not stated in the notice",
      "scSt": "Not stated in the notice"
    },
    "fee": {
      "genObc": "Not stated in the notice",
      "scSt": "Not stated in the notice",
      "note": "Result notification; no fee applies."
    },
    "selectionProcess": [
      "Result published online on www.cusrinagar.edu.in."
    ],
    "documentsRequired": [
      "University Roll Number / Registration Number to view the online result."
    ],
    "howToApply": [
      "Visit https://www.cusrinagar.edu.in and navigate to the Results portal.",
      "Open Result Notification No. 491 for B.Tech. 8th Semester Regular Batch 2022 & Backlog.",
      "Search using your Roll Number or Registration Number and save a copy."
    ],
    "timelineSteps": [
      {
        "label": "B.Tech 8th Sem Result No. 491 Declared",
        "date": "11/12/2026",
        "status": "active"
      }
    ],
    "faq": [
      {
        "question": "Who is covered under CUS Result Notification No. 491?",
        "answer": "Regular Batch 2022 and previous backlog batch students of B.Tech. 8th Semester at Cluster University Srinagar."
      },
      {
        "question": "Where is the official CUS Result 491 PDF hosted?",
        "answer": "Verify at https://www.cusrinagar.edu.in/foldermanager/notification/40068633046f42ae977e0170e29bded2.pdf (verified 11 Dec 2026)."
      }
    ],
    "updatedAt": "11/12/2026",
    "verificationStatus": "verified",
    "verification": {
      "status": "verified",
      "verificationStatus": "verified",
      "verifiedAt": "11/12/2026",
      "lastVerified": "11/12/2026",
      "officialNotificationUrl": "https://www.cusrinagar.edu.in/foldermanager/notification/40068633046f42ae977e0170e29bded2.pdf",
      "advertisementNo": "No.: CUS/Result/5/VIII/491/26",
      "recruitmentYear": "2026",
      "sourceHistory": [
        "Page 1/1: \"Result Notification No. 491 / B.Tech. 8th Semester Regular Batch 2022 & Backlog Previous Batches... No.: CUS/Result/5/VIII/491/26 Dated: 11-12-2026\""
      ]
    },
    "editorialNotes": "Verified Page 1/1 verbatim. Related notice: cus-btech-8th-sem-datesheet-batch-2022-nov-2026 (different stage: Result). High confidence."
  },
  {
    "id": "cus-result-490-pg-2nd-sem-2026",
    "title": "CUS Result 490: PG 2nd Sem Batch 2025 Out",
    "category": "cluster_univ",
    "org": "Cluster University Srinagar",
    "institution": "Cluster University Srinagar",
    "department": "Office of the Controller of Examinations, Cluster University Srinagar",
    "postType": "Result",
    "noticeType": "result",
    "stage": "result",
    "status": "Result",
    "publicationStatus": "published",
    "isNew": true,
    "postDate": "10/12/2026",
    "documentDate": "10/12/2026",
    "startDate": "10/12/2026",
    "lastDate": "Informational",
    "advertisementNo": "No.: CUS/Result/3/II/26/490 (Dated: 10-12-2026)",
    "recruitmentYear": "2026",
    "jkDomicile": true,
    "shortInfo": "Cluster University Srinagar declared Result No. 490 for PG 2nd Semester Regular Batch 2025 & Backlog batches on www.cusrinagar.edu.in.",
    "summary": "Cluster University Srinagar has declared Result Notification No. 490 (No. CUS/Result/3/II/26/490, dated 10/12/2026) for Post-Graduate (P.G.) 2nd Semester Regular Batch 2025 and previous backlog batches.\n\nAll concerned PG students of constituent and affiliated colleges and university schools can check their result on www.cusrinagar.edu.in.\n\nKeep a printed or PDF record of your online result and monitor the official CUS website for any subsequent Xerox or re-evaluation notice.\n\nSource and last verified: https://www.cusrinagar.edu.in/foldermanager/notification/1cd0e06f0fcf4428943cd0c813aa7e3b.pdf — verified on 11 Dec 2026.\nIndependent-portal notice: cscdost.com is an independent information and CSC assistance portal and is not affiliated with any government department, recruitment board, or university. Always verify final dates, fees, and instructions from the linked official notice.",
    "totalPosts": "Not stated in the notice",
    "ageLimit": "Not stated in the notice",
    "eligibility": "Students of P.G. 2nd Semester Regular Batch 2025 and previous backlog batches.",
    "qualification": "Not stated in the notice",
    "officialLink": "https://www.cusrinagar.edu.in/",
    "officialNotificationUrl": "https://www.cusrinagar.edu.in/foldermanager/notification/1cd0e06f0fcf4428943cd0c813aa7e3b.pdf",
    "fees": {
      "genObc": "Not stated in the notice",
      "scSt": "Not stated in the notice"
    },
    "fee": {
      "genObc": "Not stated in the notice",
      "scSt": "Not stated in the notice",
      "note": "Result notification; no fee applies."
    },
    "selectionProcess": [
      "Result published online on www.cusrinagar.edu.in."
    ],
    "documentsRequired": [
      "University Roll Number / Registration Number to check result online."
    ],
    "howToApply": [
      "Open https://www.cusrinagar.edu.in and navigate to PG Result Notifications.",
      "Select Result Notification No. 490 for P.G. 2nd Semester Regular Batch 2025 & Backlog.",
      "Enter your Roll Number or Registration Number to check your marks."
    ],
    "timelineSteps": [
      {
        "label": "PG 2nd Sem Result No. 490 Declared",
        "date": "10/12/2026",
        "status": "active"
      }
    ],
    "faq": [
      {
        "question": "Which students can check CUS Result Notification No. 490?",
        "answer": "P.G. 2nd Semester Regular Batch 2025 and previous backlog batch students of Cluster University Srinagar."
      },
      {
        "question": "Where can I view the official CUS Result 490 notice?",
        "answer": "Verify at https://www.cusrinagar.edu.in/foldermanager/notification/1cd0e06f0fcf4428943cd0c813aa7e3b.pdf (verified 11 Dec 2026)."
      }
    ],
    "updatedAt": "11/12/2026",
    "verificationStatus": "verified",
    "verification": {
      "status": "verified",
      "verificationStatus": "verified",
      "verifiedAt": "11/12/2026",
      "lastVerified": "11/12/2026",
      "officialNotificationUrl": "https://www.cusrinagar.edu.in/foldermanager/notification/1cd0e06f0fcf4428943cd0c813aa7e3b.pdf",
      "advertisementNo": "No.: CUS/Result/3/II/26/490",
      "recruitmentYear": "2026",
      "sourceHistory": [
        "Page 1/1: \"Result Notification No. 490 / P.G. 2nd Semester Regular Batch 2025 & Backlog Previous Batches... No.: CUS/Result/3/II/26/490 Dated: 10-12-2026\""
      ]
    },
    "editorialNotes": "Verified Page 1/1 verbatim from official CUS PDF. High confidence."
  },
  {
    "id": "cus-bed-2nd-sem-datesheet-dec-2026",
    "title": "CUS B.Ed 2nd Sem Regular & Backlog Date Sheet",
    "category": "cluster_univ",
    "org": "Cluster University Srinagar",
    "institution": "Cluster University Srinagar",
    "department": "Office of the Controller of Examinations, Cluster University Srinagar",
    "postType": "Admission",
    "noticeType": "date_sheet",
    "stage": "date_sheet",
    "status": "Open",
    "publicationStatus": "published",
    "isNew": true,
    "postDate": "10/12/2026",
    "documentDate": "10/12/2026",
    "startDate": "17/12/2026",
    "lastDate": "26/12/2026",
    "eventDate": "17/12/2026",
    "eventLabel": "B.Ed 2nd Semester Examinations (17–26 Dec 2026, 11:00 AM)",
    "advertisementNo": "No.: CUS/Exam/DS/26/2047-50 (Dated: 10-12-2026)",
    "recruitmentYear": "2026",
    "jkDomicile": true,
    "shortInfo": "CUS released B.Ed 2nd Sem (Batch 2026 & Backlog) Date Sheet for Dec 2026. Exams run 17–26 Dec 2026 at 11:00 AM; download admit cards online.",
    "summary": "Cluster University Srinagar has issued the official Date Sheet (No. CUS/Exam/DS/26/2047-50, dated 10/12/2026) for B.Ed. 2nd Semester Regular Batch 2026 and previous backlog batches (Session December 2026).\n\nExaminations will be held at 11:00 AM on 17/12/2026 (Educational Guidance and Counselling), 19/12/2026 (Teacher Education), 21/12/2026 (Development of Education System in India), 23/12/2026 (Essentials of Instructional Technology), and 26/12/2026 (Teaching of English / Urdu / Hindi).\n\nCandidates must download their Admit Cards through student login on www.cusrinagar.edu.in and bring both valid ID and Admit Card daily; electronic or communicative devices are prohibited.\n\nSource and last verified: https://www.cusrinagar.edu.in/foldermanager/notification/4aafe2e6bfdb479ca7577a4445eee8fa.pdf — verified on 11 Dec 2026.\nIndependent-portal notice: cscdost.com is an independent information and CSC assistance portal and is not affiliated with any government department, recruitment board, or university. Always verify final dates, fees, and instructions from the linked official notice.",
    "totalPosts": "Not stated in the notice",
    "ageLimit": "Not stated in the notice",
    "eligibility": "Students of B.Ed. Semester 2nd Regular Batch 2026 and previous backlog batches (IASE College, M.A. Road Srinagar / CUS).",
    "qualification": "Not stated in the notice",
    "officialLink": "https://www.cusrinagar.edu.in/",
    "officialNotificationUrl": "https://www.cusrinagar.edu.in/foldermanager/notification/4aafe2e6bfdb479ca7577a4445eee8fa.pdf",
    "fees": {
      "genObc": "Not stated in the notice",
      "scSt": "Not stated in the notice"
    },
    "fee": {
      "genObc": "Not stated in the notice",
      "scSt": "Not stated in the notice",
      "note": "Examination date sheet notice; no fee stated."
    },
    "selectionProcess": [
      "17/12/2026 (11:00 AM): Educational Guidance and Counselling",
      "19/12/2026 (11:00 AM): Teacher Education",
      "21/12/2026 (11:00 AM): Development of Education System in India",
      "23/12/2026 (11:00 AM): Essentials of Instructional Technology",
      "26/12/2026 (11:00 AM): Teaching of English / Teaching of Urdu / Teaching of Hindi"
    ],
    "documentsRequired": [
      "Printed Admit Card downloaded via Student Login on www.cusrinagar.edu.in",
      "Valid Identity Card (mandatory on each day of examination)"
    ],
    "howToApply": [
      "Log in to Student Login on https://www.cusrinagar.edu.in to download your B.Ed. 2nd Semester Admit Card.",
      "Verify your subject dates from No. CUS/Exam/DS/26/2047-50 (17 Dec to 26 Dec 2026, 11:00 AM).",
      "Report to the examination centre with valid ID and Admit Card; do not carry mobile phones or electronic devices."
    ],
    "timelineSteps": [
      {
        "label": "Date Sheet Issued",
        "date": "10/12/2026",
        "status": "done"
      },
      {
        "label": "First Paper (Educational Guidance & Counselling)",
        "date": "17/12/2026",
        "status": "upcoming"
      },
      {
        "label": "Final Paper (Teaching of English / Urdu / Hindi)",
        "date": "26/12/2026",
        "status": "upcoming"
      }
    ],
    "faq": [
      {
        "question": "What are the exam dates and timing for CUS B.Ed 2nd Semester Dec 2026?",
        "answer": "Exams are scheduled on 17, 19, 21, 23, and 26 December 2026 at 11:00 AM."
      },
      {
        "question": "How do candidates get their B.Ed 2nd Semester Admit Cards?",
        "answer": "Candidates can download their Admit Cards directly from www.cusrinagar.edu.in through student login."
      }
    ],
    "updatedAt": "21/12/2026",
    "verificationStatus": "verified",
    "verification": {
      "status": "verified",
      "verificationStatus": "verified",
      "verifiedAt": "11/12/2026",
      "lastVerified": "21/12/2026",
      "officialNotificationUrl": "https://www.cusrinagar.edu.in/foldermanager/notification/4aafe2e6bfdb479ca7577a4445eee8fa.pdf",
      "amendmentUrls": [
        "https://www.cusrinagar.edu.in/foldermanager/notification/73df82eabaef4e8aa929413db38fbcee.pdf"
      ],
      "advertisementNo": "No.: CUS/Exam/DS/26/2047-50 | Rescheduling No. CUS/Exam/26/3043-46",
      "recruitmentYear": "2026",
      "sourceHistory": [
        "Page 1/1: \"Date Sheet for B.Ed. Semester 2nd Regular Batch 2026 & Previous Backlog Batches Session: December-2026 Examination Time: 11:00 AM... 17-12-2026 to 26-12-2026... No : CUS/Exam/DS/26/2047-50 Dated : 10-12-2026\"",
        "Verified timing rescheduling notice CUS/Exam/26/3043-46 (dated 18-12-2026, PDF 73df82eabaef4e8aa929413db38fbcee.pdf) on 21/12/2026: 21-12-2026 paper 'Development of Education System in India' shifted from 11:00 AM to 01:00 PM due to UGC-NET clash; all other papers remain 11:00 AM."
      ]
    },
    "editorialNotes": "Amended 18/12/2026: Paper on 21/12/2026 ('Development of Education System in India') rescheduled from 11:00 AM to 01:00 PM due to UGC-NET clash. Verified live on 21/12/2026."
  },
  {
    "id": "cus-bed-4th-sem-backlog-datesheet-dec-2026",
    "title": "CUS B.Ed 4th Sem Backlog (2017-24) Date Sheet 2026",
    "category": "cluster_univ",
    "org": "Cluster University Srinagar",
    "institution": "Cluster University Srinagar",
    "department": "Office of the Controller of Examinations, Cluster University Srinagar",
    "postType": "Admission",
    "noticeType": "date_sheet",
    "stage": "date_sheet",
    "status": "Open",
    "publicationStatus": "published",
    "isNew": true,
    "postDate": "10/12/2026",
    "documentDate": "10/12/2026",
    "startDate": "22/12/2026",
    "lastDate": "28/12/2026",
    "eventDate": "22/12/2026",
    "eventLabel": "B.Ed 4th Sem Backlog Exams (22–28 Dec 2026, 11:00 AM)",
    "advertisementNo": "No.: CUS/Exam/DS/26/2051-55 (Dated: 10-12-2026)",
    "recruitmentYear": "2026",
    "jkDomicile": true,
    "shortInfo": "CUS released B.Ed 4th Sem Backlog (2017–2024) Date Sheet for Dec 2026. Exams on 22, 24 & 28 Dec 2026 at 11:00 AM; admit cards after centre notice.",
    "summary": "Cluster University Srinagar has notified the Date Sheet (No. CUS/Exam/DS/26/2051-55, dated 10/12/2026) for B.Ed. 4th Semester Backlog candidates of Batch 2017–2024 for Session December 2026.\n\nAll papers begin at 11:00 AM: 22/12/2026 (Language Competence & Communication Skills), 24/12/2026 (Peace and Value Education), and 28/12/2026 (Physical & Health Education / Creativity & Education / Elementary Computer Education / Curriculum Development).\n\nAdmit Cards will be downloadable from www.cusrinagar.edu.in via student login once the detailed centre notice is issued. Valid ID and Admit Card are mandatory daily, and mobile/electronic devices are strictly barred.\n\nSource and last verified: https://www.cusrinagar.edu.in/foldermanager/notification/80908f33313c4245bd58088f5353d54f.pdf — verified on 11 Dec 2026.\nIndependent-portal notice: cscdost.com is an independent information and CSC assistance portal and is not affiliated with any government department, recruitment board, or university. Always verify final dates, fees, and instructions from the linked official notice.",
    "totalPosts": "Not stated in the notice",
    "ageLimit": "Not stated in the notice",
    "eligibility": "B.Ed. 4th Semester Backlog candidates belonging to Batch 2017–2024 (IASE, M.A. Road Srinagar / CUS).",
    "qualification": "Not stated in the notice",
    "officialLink": "https://www.cusrinagar.edu.in/",
    "officialNotificationUrl": "https://www.cusrinagar.edu.in/foldermanager/notification/80908f33313c4245bd58088f5353d54f.pdf",
    "fees": {
      "genObc": "Not stated in the notice",
      "scSt": "Not stated in the notice"
    },
    "fee": {
      "genObc": "Not stated in the notice",
      "scSt": "Not stated in the notice",
      "note": "Examination date sheet notice; no fee stated."
    },
    "selectionProcess": [
      "22/12/2026 (11:00 AM): Language Competence & Communication Skills",
      "24/12/2026 (11:00 AM): Peace and Value Education",
      "28/12/2026 (11:00 AM): 1) Physical and Health Education, 2) Creativity and Education, 3) Elementary Computer Education, 4) Curriculum Development"
    ],
    "documentsRequired": [
      "Admit Card downloaded via student login on www.cusrinagar.edu.in after the detailed centre notice is issued",
      "Valid Identity Card (mandatory on each exam day)"
    ],
    "howToApply": [
      "Check your backlog subject date in Notice No. CUS/Exam/DS/26/2051-55 (22, 24, and 28 Dec 2026 at 11:00 AM).",
      "Wait for the detailed centre notice on www.cusrinagar.edu.in, then download your Admit Card via Student Login.",
      "Carry valid ID and Admit Card on each exam day without any electronic or communicative devices."
    ],
    "timelineSteps": [
      {
        "label": "Date Sheet Issued",
        "date": "10/12/2026",
        "status": "done"
      },
      {
        "label": "First Backlog Exam (11:00 AM)",
        "date": "22/12/2026",
        "status": "upcoming"
      },
      {
        "label": "Final Backlog Exam (11:00 AM)",
        "date": "28/12/2026",
        "status": "upcoming"
      }
    ],
    "faq": [
      {
        "question": "When are CUS B.Ed 4th Semester Backlog (2017–2024) exams scheduled?",
        "answer": "Exams are scheduled on 22/12/2026, 24/12/2026, and 28/12/2026 at 11:00 AM."
      },
      {
        "question": "When can candidates download Admit Cards for this exam?",
        "answer": "Per Note 1 of the official PDF, candidates can download their Admit Cards from www.cusrinagar.edu.in via student login after the detailed centre notice is issued."
      }
    ],
    "updatedAt": "11/12/2026",
    "verificationStatus": "verified",
    "verification": {
      "status": "verified",
      "verificationStatus": "verified",
      "verifiedAt": "11/12/2026",
      "lastVerified": "11/12/2026",
      "officialNotificationUrl": "https://www.cusrinagar.edu.in/foldermanager/notification/80908f33313c4245bd58088f5353d54f.pdf",
      "advertisementNo": "No.: CUS/Exam/DS/26/2051-55",
      "recruitmentYear": "2026",
      "sourceHistory": [
        "Page 1/1: \"Date Sheet for B.Ed. Semester 4th Backlog Batch-2017-2024 Session: December-2026 Examination Time: 11:00 AM... 22-12-2026, 24-12-2026, 28-12-2026... No : CUS/Exam/DS/26/ 2051-55 Dated : 10-12-2026\""
      ]
    },
    "editorialNotes": "Verified Page 1/1 verbatim from official CUS PDF. High confidence."
  },
  {
    "id": "cus-btech-1st-6th-sem-exam-form-dec-2026",
    "title": "CUS B.Tech 1st & 6th Sem Online Exam Forms 2026",
    "category": "cluster_univ",
    "org": "Cluster University Srinagar",
    "institution": "Cluster University Srinagar",
    "department": "Office of the Controller of Examinations, Cluster University Srinagar",
    "postType": "Admission",
    "noticeType": "exam_form",
    "stage": "exam_form",
    "status": "Closed",
    "publicationStatus": "published",
    "isNew": false,
    "postDate": "10/12/2026",
    "documentDate": "10/12/2026",
    "startDate": "11/12/2026",
    "lastDate": "15/12/2026",
    "advertisementNo": "No. CUS/Exam/26/2056-60 (Dated: 10-12-2026)",
    "recruitmentYear": "2026",
    "jkDomicile": true,
    "shortInfo": "CUS opened online exam forms for B.Tech 1st Sem (11–14 Dec 2026) and B.Tech 6th Sem (11–15 Dec 2026) via student login at cusrinagar.edu.in.",
    "summary": "Cluster University Srinagar has opened online examination form submission (Notice No. CUS/Exam/26/2056-60, dated 10/12/2026) for B.Tech. 1st Semester (Batch 2026 & Backlog) and B.Tech. 6th Semester (Batch 2023 & Backlog) students.\n\nThe online portal opens on 11 December 2026 and closes on 14 December 2026 for B.Tech. 1st Semester and on 15 December 2026 for B.Tech. 6th Semester on www.cusrinagar.edu.in through student login.\n\nOnly students who have successfully cleared their internal assessments are eligible to appear in external examinations, and no form will be accepted after the stipulated closing dates.\n\nSource and last verified: https://www.cusrinagar.edu.in/foldermanager/notification/2c9a70a080544e6dbce3c28389c6d45b.pdf — verified on 11 Dec 2026.\nIndependent-portal notice: cscdost.com is an independent information and CSC assistance portal and is not affiliated with any government department, recruitment board, or university. Always verify final dates, fees, and instructions from the linked official notice.",
    "totalPosts": "Not stated in the notice",
    "ageLimit": "Not stated in the notice",
    "eligibility": "B.Tech. 1st Semester (Batch 2026 & Backlog) and B.Tech. 6th Semester (Batch 2023 & Backlog) students (GCET Safapora, Ganderbal / CUS) who have successfully cleared their internal assessments.",
    "qualification": "Enrolled B.Tech. 1st / 6th Semester students who have cleared internal assessments.",
    "officialLink": "https://www.cusrinagar.edu.in/",
    "officialNotificationUrl": "https://www.cusrinagar.edu.in/foldermanager/notification/2c9a70a080544e6dbce3c28389c6d45b.pdf",
    "officialApplicationUrl": "https://www.cusrinagar.edu.in/",
    "fees": {
      "genObc": "Not stated in the notice",
      "scSt": "Not stated in the notice"
    },
    "fee": {
      "genObc": "Not stated in the notice",
      "scSt": "Not stated in the notice",
      "note": "Prescribed examination fee payable via student login; exact amount not stated in the notice."
    },
    "selectionProcess": [
      "Online submission of examination form and prescribed fee via student login before deadline.",
      "Eligibility strictly requires clearing internal assessments."
    ],
    "documentsRequired": [
      "Cluster University Srinagar Student Login credentials (Registration/Form Number)",
      "Online fee payment method for prescribed examination fee"
    ],
    "howToApply": [
      "Visit https://www.cusrinagar.edu.in and log in through the Student Login portal starting 11/12/2026.",
      "Select your B.Tech. 1st Semester (last date 14/12/2026) or B.Tech. 6th Semester (last date 15/12/2026) examination form.",
      "Verify subjects and internal assessment clearance, pay the prescribed fee online, and save the confirmation receipt."
    ],
    "timelineSteps": [
      {
        "label": "Notice Issued",
        "date": "10/12/2026",
        "status": "done"
      },
      {
        "label": "Online Form Opens (1st & 6th Sem)",
        "date": "11/12/2026",
        "status": "active"
      },
      {
        "label": "Last Date — B.Tech 1st Semester",
        "date": "14/12/2026",
        "status": "upcoming"
      },
      {
        "label": "Last Date — B.Tech 6th Semester",
        "date": "15/12/2026",
        "status": "upcoming"
      }
    ],
    "faq": [
      {
        "question": "What are the last dates for CUS B.Tech 1st and 6th Semester exam forms?",
        "answer": "B.Tech. 1st Semester (Batch 2026 & Backlog): 11/12/2026 to 14/12/2026. B.Tech. 6th Semester (Batch 2023 & Backlog): 11/12/2026 to 15/12/2026."
      },
      {
        "question": "Can students with uncleared internal assessments apply?",
        "answer": "No. The notice explicitly states that students who have not successfully cleared their internal assessments shall be deemed ineligible for external examinations."
      }
    ],
    "updatedAt": "21/12/2026",
    "verificationStatus": "verified",
    "verification": {
      "status": "verified",
      "verificationStatus": "verified",
      "verifiedAt": "11/12/2026",
      "lastVerified": "21/12/2026",
      "officialNotificationUrl": "https://www.cusrinagar.edu.in/foldermanager/notification/2c9a70a080544e6dbce3c28389c6d45b.pdf",
      "amendmentUrls": [
        "https://www.cusrinagar.edu.in/foldermanager/notification/0c5b4c6bfff848b1bcb0301db77e5efa.pdf",
        "https://www.cusrinagar.edu.in/foldermanager/notification/0aee49be51ce4d4ca806c8e909aa959a.pdf"
      ],
      "officialApplicationUrl": "https://www.cusrinagar.edu.in/",
      "advertisementNo": "No. CUS/Exam/26/2056-60",
      "recruitmentYear": "2026",
      "verifiedOpeningDate": "11/12/2026",
      "verifiedClosingDate": "15/12/2026",
      "sourceHistory": [
        "Page 1/1: \"1 B.Tech. 1st Semester 2026 & Backlog 11-12-2026 14-12-2026 | 2 B.Tech. 6th Semester 2023 & Backlog 11-12-2026 15-12-2026... No. CUS/Exam/26/2056-60 Dated: 10-12-2026\"",
        "Confirmed closed on 21/12/2026 (forms closed 14/12/2026 for 1st Sem and 15/12/2026 for 6th Sem). Subsequent exam date sheets issued 14–15 Dec 2026 (linked as amendments; exam forms remain closed)."
      ]
    },
    "editorialNotes": "Closed on 15/12/2026 (1st Sem closed 14/12/2026). Subsequent date sheets linked; applications remain closed."
  },
  {
    "id": "cus-bed-1st-sem-xerox-reeval-dec-2026",
    "title": "CUS B.Ed 1st Sem Xerox & Re-evaluation Form 2026",
    "category": "cluster_univ",
    "org": "Cluster University Srinagar",
    "institution": "Cluster University Srinagar",
    "department": "Office of the Controller of Examinations, Cluster University Srinagar",
    "postType": "Notice",
    "noticeType": "correction",
    "stage": "correction",
    "status": "Open",
    "publicationStatus": "published",
    "isNew": true,
    "postDate": "09/12/2026",
    "documentDate": "09/12/2026",
    "startDate": "10/12/2026",
    "lastDate": "31/12/2026",
    "advertisementNo": "No.: CUS/Exam/RS/417-20/26 (Dated: 09-12-2026)",
    "recruitmentYear": "2026",
    "jkDomicile": true,
    "shortInfo": "CUS opened Xerox (10–13 Dec) & Re-evaluation (28–31 Dec 2026) registration for B.Ed 1st Sem Batch 2026 & Backlog (result declared 09 Nov 2026).",
    "summary": "Cluster University Srinagar has issued Notice No. CUS/Exam/RS/417-20/26 (dated 09/12/2026) inviting online applications for Xerox copies and Re-evaluation of answer scripts from B.Ed. 1st Semester Regular Batch 2026 and backlog students whose results were declared on 09/11/2026 (Related notice: cus-result-notification-470-bed-1st-sem-2026).\n\nOnline registration for Xerox copies runs from 10/12/2026 to 13/12/2026 via student login on www.cusrinagar.edu.in.\n\nXerox copies can be collected from Cluster University (Humanities Block) between 21/12/2026 and 24/12/2026 after 2:00 PM, followed by online Re-evaluation registration from 28/12/2026 to 31/12/2026.\n\nSource and last verified: https://www.cusrinagar.edu.in/foldermanager/notification/47955d0a2d5143deaf54b63702a65ebe.pdf — verified on 11 Dec 2026.\nIndependent-portal notice: cscdost.com is an independent information and CSC assistance portal and is not affiliated with any government department, recruitment board, or university. Always verify final dates, fees, and instructions from the linked official notice.",
    "totalPosts": "Not stated in the notice",
    "ageLimit": "Not stated in the notice",
    "eligibility": "Students of B.Ed. 1st Semester Regular Batch 2026 and previous backlog batches whose results were declared on 09/11/2026 (IASE College / CUS).",
    "qualification": "Not stated in the notice",
    "officialLink": "https://www.cusrinagar.edu.in/",
    "officialNotificationUrl": "https://www.cusrinagar.edu.in/foldermanager/notification/47955d0a2d5143deaf54b63702a65ebe.pdf",
    "officialApplicationUrl": "https://www.cusrinagar.edu.in/",
    "fees": {
      "genObc": "Not stated in the notice",
      "scSt": "Not stated in the notice"
    },
    "fee": {
      "genObc": "Not stated in the notice",
      "scSt": "Not stated in the notice",
      "note": "Exact Xerox / re-evaluation fee amount is not stated in the notice."
    },
    "selectionProcess": [
      "Step 1 (10/12/2026 – 13/12/2026): Online registration for Xerox copy of answer scripts via student login.",
      "Step 2 (21/12/2026 – 24/12/2026, after 2:00 PM): Collect Xerox copies from Cluster University (Humanities Block).",
      "Step 3 (28/12/2026 – 31/12/2026): Online registration for Re-evaluation of answer scripts."
    ],
    "documentsRequired": [
      "Student Login credentials on www.cusrinagar.edu.in",
      "Online registration receipt & College/University ID for collecting Xerox copies from Humanities Block"
    ],
    "howToApply": [
      "Log in at https://www.cusrinagar.edu.in through Student Login between 10/12/2026 and 13/12/2026 to apply for Xerox copies.",
      "Collect your Xerox answer script copies from Cluster University (Humanities Block) between 21/12/2026 and 24/12/2026 after 2:00 PM.",
      "Submit online Re-evaluation registration between 28/12/2026 and 31/12/2026 if desired."
    ],
    "timelineSteps": [
      {
        "label": "Online Registration for Xerox Copy",
        "date": "10/12/2026 – 13/12/2026",
        "status": "active"
      },
      {
        "label": "Collection of Xerox Copies (After 2:00 PM, Humanities Block)",
        "date": "21/12/2026 – 24/12/2026",
        "status": "upcoming"
      },
      {
        "label": "Online Registration for Re-evaluation",
        "date": "28/12/2026 – 31/12/2026",
        "status": "upcoming"
      }
    ],
    "faq": [
      {
        "question": "What are the dates for CUS B.Ed 1st Semester Xerox and Re-evaluation?",
        "answer": "Xerox registration: 10–13 Dec 2026; Xerox collection at Humanities Block (after 2:00 PM): 21–24 Dec 2026; Re-evaluation registration: 28–31 Dec 2026."
      },
      {
        "question": "Where do students collect their Xerox answer scripts?",
        "answer": "From Cluster University Srinagar (Humanities Block) between 21/12/2026 and 24/12/2026 after 2:00 PM."
      }
    ],
    "updatedAt": "11/12/2026",
    "verificationStatus": "verified",
    "verification": {
      "status": "verified",
      "verificationStatus": "verified",
      "verifiedAt": "11/12/2026",
      "lastVerified": "11/12/2026",
      "officialNotificationUrl": "https://www.cusrinagar.edu.in/foldermanager/notification/47955d0a2d5143deaf54b63702a65ebe.pdf",
      "officialApplicationUrl": "https://www.cusrinagar.edu.in/",
      "advertisementNo": "No.: CUS/Exam/RS/417-20/26",
      "recruitmentYear": "2026",
      "verifiedOpeningDate": "10/12/2026",
      "verifiedClosingDate": "31/12/2026",
      "sourceHistory": [
        "Page 1/1: \"Notice for Xerox and Re-evaluation of Answer Scripts for B.Ed. 1st Semester... results have been declared on 09-11-2026... 01. Online Registration for Xerox Copy: 10-12-2026 to 13-12-2026; 02. Collection (Humanities Block, after 2:00 p.m.): 21-12-2026 to 24-12-2026; 03. Online Registration for Re-evaluation: 28-12-2026 to 31-12-2026... No.: CUS/Exam/RS/417-20/26 Dated: 09-12-2026\""
      ]
    },
    "editorialNotes": "Verified Page 1/1 verbatim. Related notice: cus-result-notification-470-bed-1st-sem-2026 (different stage: Xerox/Re-evaluation). High confidence."
  },
  // 🏦 JAMMU & KASHMIR BANK APPRENTICESHIP ENGAGEMENT 2026 (Ref. No. JKB/HR/Rectt/2026-523, Dated 02-12-2026 — Published 05/12/2026)
  {
    id: 'jk-bank-apprentice-recruitment-2026',
    title: 'J&K Bank Apprentice 2026: 614 Vacancies (J&K & Ladakh)',
    category: 'banking_jobs',
    org: 'J&K Bank',
    institution: 'Jammu & Kashmir Bank Ltd.',
    department: 'Human Resources, Corporate Headquarters, M.A. Road, Srinagar (J&K Bank)',
    postType: 'Job',
    noticeType: 'recruitment',
    stage: 'recruitment',
    status: 'Open',
    publicationStatus: 'published',
    isNew: true,
    postDate: '05/12/2026',
    documentDate: '02/12/2026',
    startDate: '07/12/2026',
    lastDate: '26/12/2026',
    advertisementNo: 'Ref. No.: JKB/HR/Rectt/2026-523 (Dated: 02-12-2026)',
    recruitmentYear: '2026',
    jkDomicile: true,
    shortInfo: 'J&K Bank invites online applications for 614 NAPS Apprentices across J&K (579) and Ladakh (35) from 07 Dec to 26 Dec 2026. Stipend Rs 12,300/month.',
    summary:
      'Jammu & Kashmir Bank has issued Notification Ref. No. JKB/HR/Rectt/2026-523 (dated 02-12-2026) for engaging 614 Apprentices for a 1-year On-the-Job Training period under the Apprentices Act, 1961 and NAPS across UT of J&K (579 seats) and UT of Ladakh (35 seats).\n\n' +
      'Applications follow a mandatory two-step window: Step A registration on the NAPS portal (apprenticeshipindia.gov.in) runs from 07/12/2026 to 21/12/2026, followed by Step B submission of the Additional Application Form (link emailed to Step A applicants) from 22/12/2026 to 26/12/2026.\n\n' +
      'Selected graduates receive Rs. 12,300/- monthly stipend (Rs. 10,800/- Bank Share + Rs. 1,500/- Govt DBT share) plus up to Rs. 1,250/- monthly conveyance on self-declaration basis. Successful apprentices also earn 1-year age relaxation and 2.5% bonus marks in future J&K Bank Banking Associate online written tests.\n\n' +
      'Source and last verified: Official J&K Bank HR Notification (Ref. No. JKB/HR/Rectt/2026-523, dated 02-12-2026), https://jkb.bank.in and https://apprenticeshipindia.gov.in — verified on 05 Dec 2026.\n' +
      'Independent-portal notice: cscdost.com is an independent information and CSC assistance portal and is not affiliated with Jammu & Kashmir Bank or NAPS; always verify final updates on https://jkb.bank.in.',
    totalPosts: '614 Vacancies (UT of J&K: 579 across 20 Districts | UT of Ladakh: 35 across Kargil & Leh)',
    ageLimit: 'Minimum 20 years and Maximum 28 years as on 01/10/2026 (Upper age relaxation for SC/ST/OBC/PwBD as per Govt. guidelines, capped at 35 years maximum as on NAPS contract generation date).',
    ageRelaxationDetails: 'Relaxation in upper age limit for SC/ST/OBC/PwBD etc. as per Government guidelines; however, maximum age including any relaxation shall not exceed 35 years on the date of contract generation on the NAPS portal (DBT eligibility requirement).',
    eligibility: 'Domicile of UT of J&K or UT of Ladakh (candidates must apply only for their domicile district) with Graduation in any discipline from a recognized University/Institute as on the date of application. Candidates who have already undergone/pursued NAPS apprenticeship, were previously terminated for misconduct, or hold 1 year or more of post-qualification training/job experience are NOT eligible.',
    qualification: 'Graduation in any discipline from a University/Institute recognized by Govt. of India or its regulatory bodies as on date of application.',
    whoShouldApplyLead: 'Graduates domiciled in UT of J&K or UT of Ladakh (aged 20–28 years as on 01/10/2026) with less than 1 year of post-graduation job experience and no prior NAPS apprenticeship.',
    officialLink: 'https://jkb.bank.in',
    officialNotificationUrl: 'https://jkb.bank.in',
    officialApplicationUrl: 'https://www.apprenticeshipindia.gov.in/candidate-login',
    fees: {
      genObc: 'Not stated in the notice',
      scSt: 'Not stated in the notice'
    },
    fee: {
      genObc: 'Not stated in the notice',
      scSt: 'Not stated in the notice',
      note: 'Application fee is not stated in Notification Ref. No. JKB/HR/Rectt/2026-523. Monthly stipend is Rs. 12,300/- (Rs. 10,800/- Bank Share + Rs. 1,500/- Govt DBT Share) plus conveyance up to Rs. 1,250/- per month on self-declaration basis.'
    },
    paymentInstructions: 'Application fee is not stated in the notice. Stipend (Rs. 10,800/- Bank Share + Rs. 1,500/- Govt DBT Share) requires candidate Mobile, Aadhaar, and Bank Account to be inter-linked with DBT enabled and Beneficiary ID generated on NAPS.',
    applicationMode: 'online',
    departmentBreakdown: [
      { department: 'UT of J&K', postName: 'Apprentice — Srinagar District', posts: 98, qualification: 'Graduation in any discipline + Domicile of Srinagar District', fee: 'Stipend ₹12,300/mo + up to ₹1,250 conveyance' },
      { department: 'UT of J&K', postName: 'Apprentice — Anantnag District', posts: 55, qualification: 'Graduation in any discipline + Domicile of Anantnag District', fee: 'Stipend ₹12,300/mo + up to ₹1,250 conveyance' },
      { department: 'UT of J&K', postName: 'Apprentice — Pulwama District', posts: 42, qualification: 'Graduation in any discipline + Domicile of Pulwama District', fee: 'Stipend ₹12,300/mo + up to ₹1,250 conveyance' },
      { department: 'UT of J&K', postName: 'Apprentice — Baramulla District', posts: 38, qualification: 'Graduation in any discipline + Domicile of Baramulla District', fee: 'Stipend ₹12,300/mo + up to ₹1,250 conveyance' },
      { department: 'UT of J&K', postName: 'Apprentice — Budgam District', posts: 35, qualification: 'Graduation in any discipline + Domicile of Budgam District', fee: 'Stipend ₹12,300/mo + up to ₹1,250 conveyance' },
      { department: 'UT of J&K', postName: 'Apprentice — Doda District', posts: 32, qualification: 'Graduation in any discipline + Domicile of Doda District', fee: 'Stipend ₹12,300/mo + up to ₹1,250 conveyance' },
      { department: 'UT of J&K', postName: 'Apprentice — Rajouri District', posts: 29, qualification: 'Graduation in any discipline + Domicile of Rajouri District', fee: 'Stipend ₹12,300/mo + up to ₹1,250 conveyance' },
      { department: 'UT of J&K', postName: 'Apprentice — Kathua District', posts: 28, qualification: 'Graduation in any discipline + Domicile of Kathua District', fee: 'Stipend ₹12,300/mo + up to ₹1,250 conveyance' },
      { department: 'UT of J&K', postName: 'Apprentice — Kupwara District', posts: 26, qualification: 'Graduation in any discipline + Domicile of Kupwara District', fee: 'Stipend ₹12,300/mo + up to ₹1,250 conveyance' },
      { department: 'UT of J&K', postName: 'Apprentice — Poonch District', posts: 23, qualification: 'Graduation in any discipline + Domicile of Poonch District', fee: 'Stipend ₹12,300/mo + up to ₹1,250 conveyance' },
      { department: 'UT of J&K', postName: 'Apprentice — Jammu District', posts: 22, qualification: 'Graduation in any discipline + Domicile of Jammu District', fee: 'Stipend ₹12,300/mo + up to ₹1,250 conveyance' },
      { department: 'UT of J&K', postName: 'Apprentice — Reasi District', posts: 22, qualification: 'Graduation in any discipline + Domicile of Reasi District', fee: 'Stipend ₹12,300/mo + up to ₹1,250 conveyance' },
      { department: 'UT of J&K', postName: 'Apprentice — Udhampur District', posts: 20, qualification: 'Graduation in any discipline + Domicile of Udhampur District', fee: 'Stipend ₹12,300/mo + up to ₹1,250 conveyance' },
      { department: 'UT of J&K', postName: 'Apprentice — Kulgam District', posts: 18, qualification: 'Graduation in any discipline + Domicile of Kulgam District', fee: 'Stipend ₹12,300/mo + up to ₹1,250 conveyance' },
      { department: 'UT of J&K', postName: 'Apprentice — Samba District', posts: 18, qualification: 'Graduation in any discipline + Domicile of Samba District', fee: 'Stipend ₹12,300/mo + up to ₹1,250 conveyance' },
      { department: 'UT of J&K', postName: 'Apprentice — Kishtwar District', posts: 17, qualification: 'Graduation in any discipline + Domicile of Kishtwar District', fee: 'Stipend ₹12,300/mo + up to ₹1,250 conveyance' },
      { department: 'UT of J&K', postName: 'Apprentice — Ganderbal District', posts: 16, qualification: 'Graduation in any discipline + Domicile of Ganderbal District', fee: 'Stipend ₹12,300/mo + up to ₹1,250 conveyance' },
      { department: 'UT of J&K', postName: 'Apprentice — Shopian District', posts: 15, qualification: 'Graduation in any discipline + Domicile of Shopian District', fee: 'Stipend ₹12,300/mo + up to ₹1,250 conveyance' },
      { department: 'UT of J&K', postName: 'Apprentice — Bandipora District', posts: 13, qualification: 'Graduation in any discipline + Domicile of Bandipora District', fee: 'Stipend ₹12,300/mo + up to ₹1,250 conveyance' },
      { department: 'UT of J&K', postName: 'Apprentice — Ramban District', posts: 12, qualification: 'Graduation in any discipline + Domicile of Ramban District', fee: 'Stipend ₹12,300/mo + up to ₹1,250 conveyance' },
      { department: 'UT of Ladakh', postName: 'Apprentice — Leh Cluster', posts: 20, qualification: 'Graduation in any discipline + Domicile of UT of Ladakh (Leh)', fee: 'Stipend ₹12,300/mo + up to ₹1,250 conveyance' },
      { department: 'UT of Ladakh', postName: 'Apprentice — Kargil Cluster', posts: 15, qualification: 'Graduation in any discipline + Domicile of UT of Ladakh (Kargil)', fee: 'Stipend ₹12,300/mo + up to ₹1,250 conveyance' }
    ],
    selectionProcess: [
      'District-Wise Merit List: Shortlisting under NAPS is prepared district-wise in descending order of Graduation percentage (up to two decimal places). If percentages tie, the elder candidate is preferred.',
      'CGPA / OGPA Conversion: Where grades are awarded, candidates must convert CGPA/OGPA to percentage in the NAPS portal and produce an official Board/University conversion formula certificate.',
      'In-Person Document Verification: Shortlisted candidates are notified solely via their registered Email ID to appear in person at designated J&K Bank offices with original documents.',
      'Medical Fitness & Digital Contract: Final engagement requires medical fitness certification and digital acceptance of the Apprenticeship Contract on the NAPS portal within the stipulated deadline.',
      'Wait List & Certification: A 50% Wait List is maintained for 1 year (or until the next engagement exercise, whichever is earlier). Apprenticeship certificate is awarded after completing 12 months of On-the-Job Training (10 AM–5 PM; 12 casual leaves) and assessment.',
      'Banking Associate Weightage: Apprentices who complete the training and earn the completion certificate receive 1-year upper age relaxation across all categories plus 2.5% additional bonus marks (2.5 marks out of 100) in J&K Bank Banking Associate online written tests.'
    ],
    documentsRequired: [
      'Mandatory NAPS Portal Uploads: Graduation Consolidated Mark Sheet / all semester or year mark sheets (with percentage entered on NAPS; attach University CGPA-to-percentage rule if applicable).',
      'Mandatory NAPS Portal Uploads: SSLC / Class 10th Certificate (Proof of Date of Birth).',
      'Mandatory NAPS Portal Uploads: Domicile Certificate (UT of J&K or UT of Ladakh) and Category Certificate (if applicable) uploaded together as a single PDF under the Supporting Document Tab.',
      'Inter-Linked DBT Prerequisites: Mobile Number, Aadhaar, and Bank Account must be inter-linked with DBT enabled, 100% completed NAPS profile, and active Beneficiary ID on NAPS.',
      'Originals + Self-Attested Photocopies at Engagement: System-generated online application printout, SSLC/10th DOB certificate, Photo ID proof matching application name, Aadhaar and PAN Card, Graduation Certificate, two recent passport-size photographs, Domicile Certificate, other qualification certificates (if any), valid EWS/SEBC/Category certificate (valid till NAPS contract generation), and District Medical Board PCP/Disability certificate (for PwBD).'
    ],
    howToApply: [
      'Step A — NAPS Portal Registration (07/12/2026 to 21/12/2026): Register as a candidate at https://www.apprenticeshipindia.gov.in/candidate-login, log in, complete 100% of your profile (including Aadhaar/Bank DBT linking and Beneficiary ID), and enter your exact Graduation percentage.',
      'Search & Apply on NAPS: Open "Apprenticeship Opportunities", search Establishment Name "JAMMU AND KASHMIR BANK LIMITED", and apply for the opportunity "Customer Service Associate - Financial Services v2.0".',
      'Upload Mandatory NAPS Certificates: Upload Graduation Consolidated Mark Sheets, SSLC/10th certificate, and a single combined PDF containing your Domicile Certificate and Category Certificate (if applicable) under the Supporting Document Tab.',
      'Step B — Mandatory Additional Application Form (22/12/2026 to 26/12/2026): Check your registered email ID for the Additional Application Form link sent by J&K Bank to Step A applicants and submit it using the exact same email ID and mobile number.',
      'Both Step A and Step B are compulsory for candidature. Apply strictly for your domicile district and keep a printed copy of the submitted application. For queries, email apprenticeship@jkbmail.com or check https://jkb.bank.in.'
    ],
    timelineSteps: [
      { label: 'Notification Issued (Ref. JKB/HR/Rectt/2026-523)', date: '02/12/2026', status: 'done' },
      { label: 'Step A: NAPS Portal Registration Opens', date: '07/12/2026', status: 'done' },
      { label: 'Step A: NAPS Portal Registration Closes', date: '21/12/2026', status: 'active' },
      { label: 'Step B: Additional Application Form Window', date: '22/12/2026 – 26/12/2026', status: 'upcoming' },
      { label: 'Final Closing Date for Registration', date: '26/12/2026', status: 'upcoming' }
    ],
    faq: [
      {
        question: 'What are the exact dates for J&K Bank Apprentice 2026 registration?',
        answer: 'Online registration runs in two mandatory steps: Step A on the NAPS portal (apprenticeshipindia.gov.in) is open from 07/12/2026 to 21/12/2026, and Step B (Additional Application Form sent to Step A applicants via registered email) is open from 22/12/2026 to 26/12/2026.'
      },
      {
        question: 'How much monthly stipend do J&K Bank Apprentices receive?',
        answer: 'Apprentices receive Rs. 12,300/- per month (Rs. 10,800/- Bank Share + Rs. 1,500/- Govt DBT Share) plus conveyance up to Rs. 1,250/- per month on a self-declaration basis during the 12-month training period.'
      },
      {
        question: 'Is there any written exam for J&K Bank Apprentice 2026 selection?',
        answer: 'No written exam is stated in the notice. Shortlisting is carried out district-wise in descending order of Graduation percentage (elder candidate preferred in case of a tie), followed by in-person Document Verification and Medical Fitness.'
      },
      {
        question: 'Does J&K Bank Apprenticeship help in Banking Associate recruitment?',
        answer: 'Yes. Candidates who successfully complete the 12-month apprenticeship and receive the completion certificate get 1 year of age relaxation across all categories plus 2.5% additional marks (2.5 out of 100) in the J&K Bank Banking Associate online written test, subject to recruitment norms.'
      },
      {
        question: 'Can I apply for any district in J&K or Ladakh?',
        answer: 'No. Candidates must apply only for their domicile district in UT of J&K or UT of Ladakh, though J&K Bank reserves the right to allot a training seat in any district based on administrative requirements.'
      }
    ],
    updatedAt: '11/12/2026',
    verificationStatus: 'verified',
    verification: {
      status: 'verified',
      verificationStatus: 'verified',
      verifiedAt: '05/12/2026',
      lastVerified: '11/12/2026',
      officialNotificationUrl: 'https://jkb.bank.in',
      officialApplicationUrl: 'https://www.apprenticeshipindia.gov.in/candidate-login',
      advertisementNo: 'JKB/HR/Rectt/2026-523',
      recruitmentYear: '2026',
      verifiedOpeningDate: '07/12/2026',
      verifiedClosingDate: '26/12/2026',
      sourceHistory: [
        'Verified from official 7-page J&K Bank HR Notification Ref. No. JKB/HR/Rectt/2026-523 dated 02-12-2026 (Corporate Headquarters, M.A. Road, Srinagar) on 05/12/2026: 614 vacancies (UT of J&K: 579; UT of Ladakh: 35), Step A NAPS 07-12-2026 to 21-12-2026, Step B Additional Form 22-12-2026 to 26-12-2026, Helpdesk apprenticeship@jkbmail.com.'
      ]
    }
  },
  // 📰 DAILY OFFICIAL UPDATE VERIFIED 04/12/2026 IST (Approved & Published — 16 Official Notices)
  {
    "id": "jkssb-advt-12-of-2026-178-posts",
    "title": "JKSSB Advt 12 of 2026: 178 Multi-Department Posts",
    "category": "jkssb",
    "org": "JKSSB",
    "institution": "Jammu & Kashmir Services Selection Board (JKSSB)",
    "department": "Agriculture Production, Geology & Mining, Health & Medical Education, Home, Law, Science & Technology, Tourism & Transport Departments (J&K)",
    "postType": "Job",
    "noticeType": "recruitment",
    "stage": "recruitment",
    "status": "Upcoming",
    "publicationStatus": "published",
    "isNew": true,
    "postDate": "02/12/2026",
    "documentDate": "02/12/2026",
    "startDate": "19/01/2027",
    "lastDate": "17/02/2027",
    "advertisementNo": "Advertisement Notification No. 12 of 2026 | No. JKSSB-PLAN/17/2025-06 (E-7817791)",
    "recruitmentYear": "2026",
    "jkDomicile": true,
    "shortInfo": "JKSSB Advt 12 of 2026 invites J&K domicile online forms for 178 posts across 8 departments from 19/01/2027 to 17/02/2027.",
    "summary": "JKSSB released Advertisement Notification No. 12 of 2026 on 02 Dec 2026 for 178 direct recruitment posts across eight J&K UT departments. Online registration opens on 19 Jan 2027 and closes on 17 Feb 2027 at www.jkssb.nic.in. Domiciles of the UT of Jammu & Kashmir aged up to 40 years (OM; 43 years reserved, 42 years PwBD as on 01/01/2026) can apply online with fee Rs. 600 (Rs. 500 for SC/ST-1/ST-2/EWS/PwBD). Source and last verified: https://jkssb.nic.in/Pdf/ADVT_12OF2026_02122026.pdf (04 Dec 2026). Independent Portal Notice: cscdost.com is an independent information portal and is not affiliated with any government department, recruitment board, or university. Always verify final dates, fees, and instructions from the linked official notice.",
    "totalPosts": "178 Posts (OM: 89, SC: 25, ST-1: 15, ST-2: 17, OBC: 9, ALC/IB: 3, RBA: 12, EWS: 8)",
    "ageLimit": "As on 01/01/2026 (Not born after 01/01/2008): OM max 40 yrs (01/01/1986); SC/ST-1/ST-2/RBA/ALC-IB/EWS/OBC max 43 yrs (01/01/1983); PwBD max 42 yrs (01/01/1984); ESM actual age minus military service <= max age + 3 yrs.",
    "eligibility": "Domicile of UT of J&K holding valid Domicile Certificate on or before 17/02/2027. Post-wise qualification ranges from Matric/ITI (Driver, Electrician, Plumber, Turner, Dent Beater, Compositor, ANM) and 10+2 Science/Diploma (Field Assistant-III, Jr. Radiographer, Jr. Theatre Assistant, Anaesthesiology Technical Assistant, Lab Attendant, Assistant Draftsman, Jr. X-Ray Technician) to Graduation + PG Diploma in Social Work/Sociology/Psychology/Criminology with physical standards (Assistant Superintendent Jail).",
    "qualification": "Matric / ITI / 10+2 Science / Relevant Diploma / Graduation + PG Diploma (post-wise as per Annexure-A) + J&K Domicile.",
    "officialLink": "https://jkssb.nic.in/Pdf/ADVT_12OF2026_02122026.pdf",
    "officialNotificationUrl": "https://jkssb.nic.in/Pdf/ADVT_12OF2026_02122026.pdf",
    "officialApplicationUrl": "https://www.jkssb.nic.in",
    "fees": {
      "genObc": "Rs. 600/- (OM, RBA, ALC/IB, OBC)",
      "scSt": "Rs. 500/- (SC, ST-1, ST-2, EWS, PwBD)"
    },
    "fee": {
      "genObc": "Rs. 600/-",
      "scSt": "Rs. 500/-",
      "categories": [
        {
          "label": "Open Merit / RBA / ALC-IB / OBC",
          "amount": "Rs. 600/-"
        },
        {
          "label": "SC / ST-1 / ST-2 / EWS / PwBD",
          "amount": "Rs. 500/-"
        }
      ],
      "note": "Online mode only via Net Banking, Credit Card, or Debit Card. Non-refundable."
    },
    "paymentInstructions": "Pay online via Net Banking, Credit Card, or Debit Card; fee once paid is non-refundable and non-adjustable.",
    "applicationMode": "online",
    "departmentBreakdown": [
      {
        "department": "Health & Medical Education Department",
        "postName": "ANM, Anaesthesiology Tech Asst, Jr. Theatre Asst, Jr. Radiographer, Jr. X-Ray Tech, Lab Attendant, Electrician, Plumber, Turner, Fitter, Compositor G-II, Deployment Monitor G-II, Semi-Skilled Worker",
        "posts": 89,
        "qualification": "Matric/ITI to 10+2 Science + Relevant Diploma (Item Nos. 283–311)"
      },
      {
        "department": "Transport Department (State Motor Garages)",
        "postName": "Driver Grade-II (30), Dent Beater (1), Solderer (1)",
        "posts": 32,
        "qualification": "Matric to 10+2 with valid HGV/PSV Licence / ITI relevant trade (Item Nos. 317–319)"
      },
      {
        "department": "Agriculture Production Department",
        "postName": "Driver, Plant Protection Operator, Agriculture Overseer/Fieldman, Field Assistant-III / Mushroom Supervisor",
        "posts": 27,
        "qualification": "10+2 with Science Subjects / Driving qualification as per Annexure-A (Item Nos. 268–281)"
      },
      {
        "department": "Home Department (Prisons)",
        "postName": "Warder Driver (15), Assistant Superintendent Jail (2)",
        "posts": 17,
        "qualification": "Warder Driver: Matric–10+2 + Driving; Asst Supt Jail: Graduation + PG Diploma + Physical Standards (Item Nos. 312–313)"
      },
      {
        "department": "Tourism Department",
        "postName": "Tourism Dept Posts (Directorate of Tourism)",
        "posts": 9,
        "qualification": "As per Annexure-A Item No. 316"
      },
      {
        "department": "Geology & Mining Department",
        "postName": "Assistant Draftsman (UT Cadre)",
        "posts": 2,
        "qualification": "2-year Diploma in Draftsmanship in Civil Engineering (Item No. 282)"
      },
      {
        "department": "Department of Law, Justice & Parliamentary Affairs",
        "postName": "Law Dept Post",
        "posts": 1,
        "qualification": "As per Annexure-A Item No. 314"
      },
      {
        "department": "Science & Technology Department (J&KEDA)",
        "postName": "Driver-II (UT Cadre)",
        "posts": 1,
        "qualification": "Min Matric, Max 10+2 with valid HGV/PSV Driving Licence (Item No. 315)"
      }
    ],
    "selectionProcess": [
      "Objective-type Multiple Choice Written/OMR Examination in English language only (0.25 negative marking per wrong answer).",
      "Qualifying Driving Test (for Driver / Driver-II / Warder Driver posts) or Physical Standard Test (for Assistant Superintendent Jail) where prescribed in Annexure-A.",
      "Document Verification (DV) of original domicile, qualification, and category certificates."
    ],
    "documentsRequired": [
      "Valid UT of J&K Domicile Certificate issued on or before 17/02/2027",
      "Matriculation / Date of Birth Certificate and prescribed Educational/Technical/ITI/Diploma/Degree Certificates acquired on or before 17/02/2027",
      "Valid Reserved Category Certificate (SC/ST-1/ST-2/RBA/ALC-IB/EWS/OBC) in prescribed format uploaded during online application",
      "Form-XIV Discharge Certificate & 1st Class Judicial Magistrate affidavit (for ESM candidates)",
      "Valid Disability Certificate + Annexure-B & Annexure-C (for PwBD candidates opting for scribe/compensatory time)",
      "Two recent passport-size colour photographs (not older than 6 months, with date mentioned) and original valid Photo ID (Aadhaar/Voter ID/DL/PAN/Passport) for Exam & DV"
    ],
    "howToApply": [
      "Open www.jkssb.nic.in between 19/01/2027 and 17/02/2027 and access the online application portal for Advertisement Notification No. 12 of 2026.",
      "Select the exact Item Number(s) for which you meet the qualification and domicile/cadre rules; upload valid category certificate if claiming reservation.",
      "Review every field carefully before final submission because JKSSB does not allow corrections after submission and Application Number generation.",
      "Pay the prescribed online fee (Rs. 600 general / Rs. 500 SC, ST-1, ST-2, EWS, PwBD) and keep a printed copy of the submitted form."
    ],
    "faq": [
      {
        "question": "What are the application dates for JKSSB Advertisement No. 12 of 2026?",
        "answer": "Online applications open on 19/01/2027 and close on 17/02/2027. The examination date will be notified separately on www.jkssb.nic.in."
      },
      {
        "question": "How many total posts are advertised under JKSSB Advt 12 of 2026?",
        "answer": "A total of 178 posts across 8 departments (89 Health & Medical Education, 32 Transport, 27 Agriculture Production, 17 Home/Prisons, 9 Tourism, 2 Geology & Mining, 1 Law, and 1 Science & Technology) are advertised."
      },
      {
        "question": "Can candidates edit their JKSSB Advt 12/2026 form after submission?",
        "answer": "No. Page 11 of the official notification explicitly states that no request for change or correction in any field is entertained once submitted."
      },
      {
        "question": "Where can I verify the official JKSSB Advt 12 of 2026 PDF?",
        "answer": "Verify directly from https://jkssb.nic.in/Pdf/ADVT_12OF2026_02122026.pdf (last verified 04 Dec 2026). Independent Portal Notice: cscdost.com is an independent information portal and is not affiliated with any government department, recruitment board, or university. Always verify final dates, fees, and instructions from the linked official notice."
      }
    ],
    "timelineSteps": [
      {
        "label": "Notification Issued",
        "date": "02/12/2026",
        "status": "done"
      },
      {
        "label": "Online Form Starts",
        "date": "19/01/2027",
        "status": "upcoming"
      },
      {
        "label": "Online Form & Cut-Off Date",
        "date": "17/02/2027",
        "status": "upcoming"
      },
      {
        "label": "Written/OMR Exam Date",
        "date": "Not stated in the notice (to be notified separately)",
        "status": "upcoming"
      }
    ],
    "updatedAt": "21/12/2026",
    "verificationStatus": "verified",
    "verification": {
      "status": "verified",
      "verificationStatus": "verified",
      "verifiedAt": "04/12/2026",
      "lastVerified": "21/12/2026",
      "officialNotificationUrl": "https://jkssb.nic.in/Pdf/ADVT_12OF2026_02122026.pdf",
      "officialApplicationUrl": "https://www.jkssb.nic.in",
      "advertisementNo": "Advertisement Notification No. 12 of 2026 | No. JKSSB-PLAN/17/2025-06 (E-7817791)",
      "recruitmentYear": "2026",
      "verifiedOpeningDate": "19/01/2027",
      "verifiedClosingDate": "17/02/2027",
      "sourceHistory": [
        "Official JKSSB 39-page PDF ADVT_12OF2026_02122026.pdf (dated 02.12.2026) verified directly on 04/12/2026 and re-verified on 21/12/2026 (178 posts, 19.01.2027–17.02.2027, fees Rs. 600/500, age limits confirmed)."
      ]
    },
    "editorialNotes": "Verified 39-page PDF (Pages 1-14, 15-38). Re-verified live 21/12/2026: no extension or corrigendum listed on Whatsnew.html."
  },
  {
    "id": "upsc-cds-i-examination-2027",
    "title": "UPSC CDS (I) Examination 2027: 451 Vacancies",
    "category": "army_jobs",
    "org": "UPSC",
    "institution": "Union Public Service Commission (UPSC)",
    "department": "IMA Dehradun, INA Ezhimala, AFA Hyderabad & OTA Chennai",
    "postType": "Job",
    "noticeType": "recruitment",
    "stage": "recruitment",
    "status": "Open",
    "publicationStatus": "published",
    "isNew": true,
    "postDate": "02/12/2026",
    "documentDate": "02/12/2026",
    "startDate": "02/12/2026",
    "lastDate": "22/12/2026",
    "closingTime": "18:00 IST",
    "eventDate": "11/04/2027",
    "eventLabel": "CDS (I) 2027 Written Examination",
    "advertisementNo": "Examination Notice No. 4/2027-CDS-I | F.No.8/2/2026-E.I(B)",
    "recruitmentYear": "2027",
    "shortInfo": "UPSC CDS (I) 2027 (Notice 4/2027-CDS-I) opens online applications for 451 officer vacancies from 02/12/2026 to 22/12/2026; exam on 11/04/2027.",
    "summary": "UPSC notified the Combined Defence Services Examination (I), 2027 (Notice No. 4/2027-CDS-I) on 02 Dec 2026 for approximately 451 vacancies across IMA, INA, AFA, and OTA Chennai. Eligible graduates and final-year students can submit online applications at https://upsconline.nic.in until 22 Dec 2026 (06:00 PM). The written examination is scheduled on 11 Apr 2027 across 90 centres including Srinagar, Jammu, Leh, and Kargil. Source and last verified: https://www.upsc.gov.in/uploads/2026/09/Notif-CDSE-I-27-Engl-02122027.pdf (04 Dec 2026). Independent Portal Notice: cscdost.com is an independent information portal and is not affiliated with any government department, recruitment board, or university. Always verify final dates, fees, and instructions from the linked official notice.",
    "totalPosts": "451 Approximate Vacancies (IMA: 100, INA: 26, AFA: 32, OTA Men: 275, OTA Women: 18)",
    "ageLimit": "IMA & INA: 19–24 yrs (unmarried males born 01/01/2004–01/01/2009); AFA: 20–24 yrs as on 01/01/2028 (born 01/01/2004–01/01/2008; up to 26 yrs for DGCA CPL holders born 01/01/2002–01/01/2008); OTA Men & Women: 19–25 yrs (born 01/01/2003–01/01/2009).",
    "eligibility": "IMA & OTA Chennai: Degree of a recognised University or equivalent. INA: Degree in Engineering or B.Sc. with Physics (core/elective) with Physics & Maths at 10+2. AFA: Degree of a recognised University (with Physics & Maths at 10+2) or Bachelor of Engineering. Final-year/semester degree students may also apply.",
    "qualification": "Graduation / Engineering Degree / B.Sc. Physics (academy-wise); final-year students eligible.",
    "officialLink": "https://www.upsc.gov.in/active-examinations/combined-defence-services-examination-i-2027/",
    "officialNotificationUrl": "https://www.upsc.gov.in/uploads/2026/09/Notif-CDSE-I-27-Engl-02122027.pdf",
    "officialApplicationUrl": "https://upsconline.nic.in/",
    "fees": {
      "genObc": "Rs. 200/- (General / OBC / EWS Male candidates)",
      "scSt": "Rs. 0/- (Female / SC / ST candidates exempted)"
    },
    "fee": {
      "genObc": "Rs. 200/-",
      "scSt": "Exempted (Rs. 0/-)",
      "categories": [
        {
          "label": "General / OBC / EWS Male",
          "amount": "Rs. 200/-"
        },
        {
          "label": "Female / SC / ST Candidates",
          "amount": "Exempted (Rs. 0/-)"
        }
      ],
      "note": "Pay via Net Banking, Visa/Master/RuPay Credit/Debit Card, or UPI."
    },
    "paymentInstructions": "Pay Rs. 200/- online via Net Banking, Visa/Master/RuPay Credit/Debit Card, or UPI (Female/SC/ST exempted).",
    "applicationMode": "online",
    "departmentBreakdown": [
      {
        "department": "Indian Military Academy (IMA), Dehradun",
        "postName": "164th (DE) Course (commencing Jan 2028)",
        "posts": 100,
        "qualification": "Degree of a recognised University or equivalent (13 reserved for NCC C Army Wing)"
      },
      {
        "department": "Indian Naval Academy (INA), Ezhimala",
        "postName": "Executive Branch (GS) / Hydro Branch (commencing Jan 2028)",
        "posts": 26,
        "qualification": "Engineering Degree or B.Sc. Physics with 10+2 Physics & Maths (6 NCC C Naval Wing)"
      },
      {
        "department": "Air Force Academy (AFA), Hyderabad",
        "postName": "223 F(P) Pre-Flying Course (commencing Jan 2028)",
        "posts": 32,
        "qualification": "Degree with 10+2 Physics & Maths OR Bachelor of Engineering (3 NCC C Air Wing)"
      },
      {
        "department": "Officers Training Academy (OTA), Chennai",
        "postName": "127th SSC (Men) (NT) (UPSC) Course (commencing Apr 2028)",
        "posts": 275,
        "qualification": "Degree of a recognised University or equivalent"
      },
      {
        "department": "Officers Training Academy (OTA), Chennai",
        "postName": "127th SSC Women (NT) (UPSC) Course (commencing Apr 2028)",
        "posts": 18,
        "qualification": "Degree of a recognised University or equivalent"
      }
    ],
    "selectionProcess": [
      "Stage 1: Written Examination conducted by UPSC on 11/04/2027 (mandatory Face Authentication at exam venue; entry closes 30 minutes prior).",
      "Stage 2: Intelligence and Personality Test conducted by the Services Selection Board (SSB) for written-qualified candidates (plus CPSS/AF Medicals for AFA first-choice candidates).",
      "Stage 3: Medical Examination as per Appendix-III physical standards and separate gender-pure merit lists."
    ],
    "documentsRequired": [
      "Universal Registration Number (URN) & Common Application Form (CAF) details on upsconline.nic.in",
      "Aadhaar Card (strongly advised by UPSC for seamless ID authentication) or valid Photo ID",
      "Matriculation / Secondary School Examination Certificate for Date of Birth proof",
      "Graduation Degree / Provisional Certificate (or University/College Bonafide Certificate at SSB for final-year candidates)",
      "Divorce documents (if applying as issueless divorcee for OTA Women) / DGCA CPL (if claiming AFA age relaxation up to 26 yrs)"
    ],
    "howToApply": [
      "Visit https://upsconline.nic.in and complete the three common modules: Account Creation, Universal Registration (URN), and Common Application Form (CAF).",
      "Fill the fourth Examination Specific Module for CDS (I) 2027, select academy preferences carefully (AFA must be 1st choice if desired), and pick your exam centre early (first-apply-first-allot).",
      "Pay the Rs. 200/- fee online (unless exempted) and submit before 22/12/2026 (06:00 PM); note that no edits are permitted after submission.",
      "Download and save both your URN and the examination-specific Application Number."
    ],
    "faq": [
      {
        "question": "What is the last date and exam date for UPSC CDS (I) 2027?",
        "answer": "Applications close on 22/12/2026 at 06:00 PM, and the UPSC CDS (I) 2027 written examination will be held on 11/04/2027."
      },
      {
        "question": "Are Srinagar, Jammu, Leh, and Kargil included as exam centres?",
        "answer": "Yes. Page 7 of Notice No. 4/2027-CDS-I lists Jammu (42), Kargil (47), Leh (53), and Srinagar (77) among the 90 examination centres, allotted on a first-apply-first-allot basis."
      },
      {
        "question": "Is there any correction window after submitting the CDS (I) 2027 form?",
        "answer": "No. Page 6 states that no corrections are permitted in any field of the application form after submission and closure of the application window."
      },
      {
        "question": "Where is the official UPSC CDS (I) 2027 PDF available?",
        "answer": "Verify directly at https://www.upsc.gov.in/uploads/2026/09/Notif-CDSE-I-27-Engl-02122027.pdf (last verified 04 Dec 2026). Independent Portal Notice: cscdost.com is an independent information portal and is not affiliated with any government department, recruitment board, or university. Always verify final dates, fees, and instructions from the linked official notice."
      }
    ],
    "timelineSteps": [
      {
        "label": "Notification & Apply Start",
        "date": "02/12/2026",
        "status": "done"
      },
      {
        "label": "Last Date to Apply (06:00 PM)",
        "date": "22/12/2026",
        "status": "active"
      },
      {
        "label": "Written Examination",
        "date": "11/04/2027",
        "status": "upcoming"
      }
    ],
    "updatedAt": "04/12/2026",
    "verificationStatus": "verified",
    "verification": {
      "status": "verified",
      "verificationStatus": "verified",
      "verifiedAt": "04/12/2026",
      "lastVerified": "04/12/2026",
      "officialNotificationUrl": "https://www.upsc.gov.in/uploads/2026/09/Notif-CDSE-I-27-Engl-02122027.pdf",
      "officialApplicationUrl": "https://upsconline.nic.in/",
      "advertisementNo": "Examination Notice No. 4/2027-CDS-I | F.No.8/2/2026-E.I(B)",
      "recruitmentYear": "2027",
      "verifiedOpeningDate": "02/12/2026",
      "verifiedClosingDate": "22/12/2026",
      "closingTime": "18:00 IST",
      "sourceHistory": [
        "Official UPSC page & 42-page PDF Notif-CDSE-I-27-Engl-02122027.pdf (dated 02.12.2026) verified directly on 04/12/2026."
      ]
    },
    "editorialNotes": "Verified 42-page PDF (Pages 1, 5-11) and upsc.gov.in active-examinations page."
  },
  {
    "id": "upsc-nda-na-i-examination-2027",
    "title": "UPSC NDA & NA (I) Examination 2027: 394 Vacancies",
    "category": "army_jobs",
    "org": "UPSC",
    "institution": "Union Public Service Commission (UPSC)",
    "department": "National Defence Academy (159th Course) & Indian Naval Academy (121st INAC)",
    "postType": "Job",
    "noticeType": "recruitment",
    "stage": "recruitment",
    "status": "Open",
    "publicationStatus": "published",
    "isNew": true,
    "postDate": "02/12/2026",
    "documentDate": "02/12/2026",
    "startDate": "02/12/2026",
    "lastDate": "22/12/2026",
    "closingTime": "18:00 IST",
    "eventDate": "11/04/2027",
    "eventLabel": "NDA & NA (I) 2027 Written Examination",
    "advertisementNo": "Examination Notice No. 3/2027 NDA-I | F.No.7/2/2026-E.1(B)",
    "recruitmentYear": "2027",
    "shortInfo": "UPSC NDA & NA (I) 2027 (Notice 3/2027 NDA-I) invites online applications for 394 vacancies from 02/12/2026 to 22/12/2026; exam on 11/04/2027.",
    "summary": "UPSC issued Examination Notice No. 3/2027 NDA-I on 02 Dec 2026 for 394 approximate vacancies (370 Male, 24 Female) in the 159th NDA Course and 121st INAC commencing 01 Jan 2028. Unmarried 12th-pass or Class 12 appearing candidates born between 01 Jul 2008 and 01 Jul 2011 can apply at https://upsconline.nic.in up to 22 Dec 2026 (06:00 PM). Written exam is scheduled on 11 Apr 2027 at 90 centres including Srinagar, Jammu, Leh, and Kargil. Source and last verified: https://www.upsc.gov.in/uploads/2026/09/Notif-NDANA-I-27-Engl-02122027.pdf (04 Dec 2026). Independent Portal Notice: cscdost.com is an independent information portal and is not affiliated with any government department, recruitment board, or university. Always verify final dates, fees, and instructions from the linked official notice.",
    "totalPosts": "394 Approximate Vacancies (Male: 370, Female: 24 — NDA Army: 208, Navy: 42, Air Force: 120, Naval Academy: 24)",
    "ageLimit": "Unmarried male/female candidates born not earlier than 01/07/2008 and not later than 01/07/2011.",
    "eligibility": "Army Wing of NDA: 12th Class pass of 10+2 pattern or equivalent. Air Force & Naval Wings of NDA and 10+2 Cadet Entry Scheme at INA: 12th Class pass with Physics, Chemistry, and Mathematics. Class 12 appearing candidates may apply (proof of passing required by 24/12/2027); Class 11 students are not eligible.",
    "qualification": "12th Class Pass / Appearing (PCM required for Air Force, Navy & INA).",
    "officialLink": "https://www.upsc.gov.in/active-examinations/national-defence-academy-and-naval-academy-examination-i-2027/",
    "officialNotificationUrl": "https://www.upsc.gov.in/uploads/2026/09/Notif-NDANA-I-27-Engl-02122027.pdf",
    "officialApplicationUrl": "https://upsconline.nic.in/",
    "fees": {
      "genObc": "Rs. 100/- (General / OBC / EWS Male candidates)",
      "scSt": "Rs. 0/- (SC / ST / Female candidates & eligible Wards of JCOs/NCOs/ORs studying in Sainik/Military Schools exempted)"
    },
    "fee": {
      "genObc": "Rs. 100/-",
      "scSt": "Exempted (Rs. 0/-)",
      "categories": [
        {
          "label": "General / OBC / EWS Male",
          "amount": "Rs. 100/-"
        },
        {
          "label": "SC / ST / Female / Eligible Military & Sainik School Wards of JCOs/NCOs/ORs",
          "amount": "Exempted (Rs. 0/-)"
        }
      ],
      "note": "Pay via Net Banking, Visa/Master/RuPay Credit/Debit Card, or UPI."
    },
    "paymentInstructions": "Pay Rs. 100/- online via Net Banking, Visa/Master/RuPay Credit/Debit Card, or UPI; fee is non-refundable.",
    "applicationMode": "online",
    "departmentBreakdown": [
      {
        "department": "NDA — Army Wing",
        "postName": "159th Course (Male: 198, Female: 10)",
        "posts": 208,
        "qualification": "12th Class pass of 10+2 pattern or equivalent"
      },
      {
        "department": "NDA — Navy Wing",
        "postName": "159th Course All Executive Branch (Male: 37, Female: 5)",
        "posts": 42,
        "qualification": "12th Class pass with Physics, Chemistry & Mathematics"
      },
      {
        "department": "NDA — Air Force (Flying)",
        "postName": "159th Course Flying (Male: 90, Female: 2)",
        "posts": 92,
        "qualification": "12th Class pass with Physics, Chemistry & Mathematics"
      },
      {
        "department": "NDA — Air Force (Ground Duties Tech & Non-Tech)",
        "postName": "Tech: 18 (16M/2F) | Non-Tech: 10 (8M/2F)",
        "posts": 28,
        "qualification": "12th Class pass with Physics, Chemistry & Mathematics"
      },
      {
        "department": "Indian Naval Academy (10+2 Cadet Entry)",
        "postName": "121st INAC All Executive Branch (Male: 21, Female: 3)",
        "posts": 24,
        "qualification": "12th Class pass with Physics, Chemistry & Mathematics"
      }
    ],
    "selectionProcess": [
      "Stage 1: Written Examination conducted by UPSC on 11/04/2027 (mandatory Face Authentication; entry closes 30 minutes prior).",
      "Stage 2: Intelligence and Personality Test conducted by Services Selection Board (SSB) for written-qualified candidates.",
      "Stage 3: Medical fitness evaluation as per Appendix-III and separate gender-pure merit lists for Men and Women."
    ],
    "documentsRequired": [
      "Universal Registration Number (URN) & Common Application Form (CAF) with uploaded photograph and live photo capture",
      "Aadhaar Card (strongly advised for seamless ID verification) or valid Photo ID",
      "Matriculation / Secondary School Examination Certificate (Date of Birth proof)",
      "10+2 Pass Certificate / Marksheet (appearing candidates must submit passing proof by 24/12/2027)",
      "Fee exemption eligibility certificate from Principal (if claiming JCO/NCO/OR ward exemption at Military/Sainik School)"
    ],
    "howToApply": [
      "Open https://upsconline.nic.in and complete Account Creation, Universal Registration (URN), and Common Application Form (CAF) including live photo capture.",
      "Fill the Examination Specific Module for NDA & NA (I) 2027, enter Service Preferences [1 to 4], and choose an exam centre early (first-apply-first-allot).",
      "Pay Rs. 100/- online (unless exempted) and submit before 22/12/2026 (06:00 PM); no form modification is allowed after submission.",
      "Save both the URN and the generated Application Number."
    ],
    "faq": [
      {
        "question": "What are the date of birth limits for UPSC NDA & NA (I) 2027?",
        "answer": "Only unmarried male/female candidates born not earlier than 01 July 2008 and not later than 01 July 2011 are eligible."
      },
      {
        "question": "Can Class 11 or Class 12 appearing students apply for NDA (I) 2027?",
        "answer": "Class 12 appearing students can apply (and must submit proof of passing by 24/12/2027), while Class 11 students are explicitly not eligible."
      },
      {
        "question": "What is the examination fee for NDA & NA (I) 2027?",
        "answer": "Rs. 100/- for General/OBC/EWS male candidates; SC, ST, all female candidates, and eligible wards of JCOs/NCOs/ORs studying in Military/Sainik Schools are exempted."
      },
      {
        "question": "Where can I check the official UPSC NDA (I) 2027 notification?",
        "answer": "Verify directly at https://www.upsc.gov.in/uploads/2026/09/Notif-NDANA-I-27-Engl-02122027.pdf (last verified 04 Dec 2026). Independent Portal Notice: cscdost.com is an independent information portal and is not affiliated with any government department, recruitment board, or university. Always verify final dates, fees, and instructions from the linked official notice."
      }
    ],
    "timelineSteps": [
      {
        "label": "Notification & Apply Start",
        "date": "02/12/2026",
        "status": "done"
      },
      {
        "label": "Last Date to Apply (06:00 PM)",
        "date": "22/12/2026",
        "status": "active"
      },
      {
        "label": "Written Examination",
        "date": "11/04/2027",
        "status": "upcoming"
      }
    ],
    "updatedAt": "04/12/2026",
    "verificationStatus": "verified",
    "verification": {
      "status": "verified",
      "verificationStatus": "verified",
      "verifiedAt": "04/12/2026",
      "lastVerified": "04/12/2026",
      "officialNotificationUrl": "https://www.upsc.gov.in/uploads/2026/09/Notif-NDANA-I-27-Engl-02122027.pdf",
      "officialApplicationUrl": "https://upsconline.nic.in/",
      "advertisementNo": "Examination Notice No. 3/2027 NDA-I | F.No.7/2/2026-E.1(B)",
      "recruitmentYear": "2027",
      "verifiedOpeningDate": "02/12/2026",
      "verifiedClosingDate": "22/12/2026",
      "closingTime": "18:00 IST",
      "sourceHistory": [
        "Official UPSC page & 42-page PDF Notif-NDANA-I-27-Engl-02122027.pdf (dated 02.12.2026) verified directly on 04/12/2026."
      ]
    },
    "editorialNotes": "Verified 42-page PDF (Pages 1-2, 5-10) and upsc.gov.in active-examinations page."
  },
  {
    "id": "ibps-crp-po-mt-xvi-interview-call-letter-2026",
    "title": "IBPS CRP PO/MT-XVI Interview Call Letter & Doc Upload",
    "category": "banking_jobs",
    "org": "IBPS",
    "institution": "Institute of Banking Personnel Selection (IBPS)",
    "department": "Participating Public Sector Banks (CRP PO/MT-XVI)",
    "postType": "Admit Card",
    "noticeType": "admit_card",
    "stage": "admit_card",
    "status": "Open",
    "publicationStatus": "published",
    "isNew": true,
    "postDate": "02/12/2026",
    "documentDate": "02/12/2026",
    "startDate": "02/12/2026",
    "lastDate": "19/12/2026",
    "advertisementNo": "CRP PO/MT-XVI (Interview Call Letter & Online Document Upload)",
    "recruitmentYear": "2026",
    "shortInfo": "IBPS released CRP PO/MT-XVI Interview Call Letters (02–19 Dec 2026), Online Document Upload, and Application Reprint links on ibps.in.",
    "summary": "IBPS activated the Interview Call Letter download link for CRP PO/MT-XVI on 02 Dec 2026 (open through 19 Dec 2026) along with the Online Document Upload and Application Reprint links on 03 Dec 2026. Provisionally shortlisted candidates from the Online Main Examination can log in using their Registration No./Roll No. and Password/DOB (DD-MM-YY). Related notice: ibps-crp-po-mt-xvi-main-exam-result-2026. Source and last verified: https://www.ibps.in/index.php/management-trainees-xvi/ (04 Dec 2026). Independent Portal Notice: cscdost.com is an independent information portal and is not affiliated with any government department, recruitment board, or university. Always verify final dates, fees, and instructions from the linked official notice.",
    "totalPosts": "Not stated in the notice",
    "ageLimit": "Not stated in the notice",
    "eligibility": "Provisionally shortlisted candidates who qualified the Online Main Examination under IBPS CRP PO/MT-XVI.",
    "qualification": "Not stated in the notice (as per main CRP PO/MT-XVI notification).",
    "officialLink": "https://www.ibps.in/index.php/management-trainees-xvi/",
    "officialNotificationUrl": "https://www.ibps.in/index.php/management-trainees-xvi/",
    "officialApplicationUrl": "https://ibpsreg.ibps.in/crppoxvijun26/intcla_nove26/login.php?appid=df2c4d47a33e8a7ef438c4057fe33cc1",
    "fees": {
      "genObc": "Not stated in the notice",
      "scSt": "Not stated in the notice"
    },
    "applicationMode": "online",
    "selectionProcess": [
      "Online Document Upload by provisionally shortlisted candidates (commenced 03/12/2026 at https://ibpsreg.ibps.in/crppoxvijun26/docupload26/).",
      "Personal Interview as per venue, date, and reporting time printed on the individual Interview Call Letter."
    ],
    "documentsRequired": [
      "Printed Interview Call Letter downloaded between 02/12/2026 and 19/12/2026",
      "Reprint of submitted CRP PO/MT-XVI Online Application Form (link active from 03/12/2026 at https://ibpsreg.ibps.in/crppoxvijun26/)",
      "Supporting eligibility/category/qualification documents uploaded on the IBPS Document Upload portal (commenced 03/12/2026)"
    ],
    "howToApply": [
      "Visit https://www.ibps.in/index.php/management-trainees-xvi/ and open the Interview Call Letter link (02/12/2026 to 19/12/2026).",
      "Log in using your Registration Number / Roll Number and Password or Date of Birth in DD-MM-YY format.",
      "Open the 03/12/2026 Document Upload link (https://ibpsreg.ibps.in/crppoxvijun26/docupload26/) in Landscape Mode to upload required interview documents.",
      "Use the 03/12/2026 Application Reprint link (https://ibpsreg.ibps.in/crppoxvijun26/) to keep a copy of your application form."
    ],
    "faq": [
      {
        "question": "What are the download dates for IBPS CRP PO/MT-XVI Interview Call Letter?",
        "answer": "Commencement of Call Letter Download is 02/12/2026 and Closure of Call Letter Download is 19/12/2026."
      },
      {
        "question": "When did the IBPS PO/MT-XVI online document upload link open?",
        "answer": "The online document upload link and application reprint link commenced on 03/12/2026; closing date for document upload is not stated on the portal login screen."
      },
      {
        "question": "Which earlier post is this notice linked to?",
        "answer": "Related notice: IBPS CRP PO/MT-XVI Online Main Exam Result 2026 (/post/ibps-crp-po-mt-xvi-main-exam-result-2026)."
      },
      {
        "question": "Where can I verify the official IBPS PO/MT-XVI interview links?",
        "answer": "Verify directly at https://www.ibps.in/index.php/management-trainees-xvi/ (last verified 04 Dec 2026). Independent Portal Notice: cscdost.com is an independent information portal and is not affiliated with any government department, recruitment board, or university. Always verify final dates, fees, and instructions from the linked official notice."
      }
    ],
    "timelineSteps": [
      {
        "label": "Interview Call Letter Opens",
        "date": "02/12/2026",
        "status": "done"
      },
      {
        "label": "Document Upload & Reprint Opens",
        "date": "03/12/2026",
        "status": "done"
      },
      {
        "label": "Call Letter Download Closes",
        "date": "19/12/2026",
        "status": "active"
      }
    ],
    "updatedAt": "04/12/2026",
    "verificationStatus": "verified",
    "verification": {
      "status": "verified",
      "verificationStatus": "verified",
      "verifiedAt": "04/12/2026",
      "lastVerified": "04/12/2026",
      "officialNotificationUrl": "https://www.ibps.in/index.php/management-trainees-xvi/",
      "officialApplicationUrl": "https://ibpsreg.ibps.in/crppoxvijun26/intcla_nove26/login.php?appid=df2c4d47a33e8a7ef438c4057fe33cc1",
      "advertisementNo": "CRP PO/MT-XVI",
      "recruitmentYear": "2026",
      "verifiedOpeningDate": "02/12/2026",
      "verifiedClosingDate": "19/12/2026",
      "sourceHistory": [
        "Official IBPS management-trainees-xvi page, Call Letter login page (02-12-2026 to 19-12-2026), and Document Upload page (03/12/2026) verified directly on 04/12/2026."
      ]
    },
    "editorialNotes": "Related notice: ibps-crp-po-mt-xvi-main-exam-result-2026. Separate stage (Interview Call Letter & Document Upload)."
  },
  {
    "id": "ssc-nwr-annual-departmental-typing-steno-test-2026",
    "title": "SSC Annual Departmental Typing & Steno Test 2026",
    "category": "ssc_jobs",
    "org": "SSC",
    "institution": "Staff Selection Commission (HQ & North West Region, Chandigarh)",
    "department": "SSC North Western Region (Covering J&K, Ladakh, Punjab, Haryana, HP & Chandigarh)",
    "postType": "Job",
    "noticeType": "exam_form",
    "stage": "exam_form",
    "status": "Open",
    "publicationStatus": "published",
    "isNew": true,
    "postDate": "03/12/2026",
    "documentDate": "03/12/2026",
    "startDate": "03/12/2026",
    "lastDate": "31/12/2026",
    "closingTime": "18:00 IST",
    "eventDate": "1st week of March 2027 (Tentative)",
    "eventLabel": "Computer-Based Typing / Stenography Skill Test",
    "advertisementNo": "F. No. E.E.12019/4/2026-SKILL TEST(E-16723)",
    "recruitmentYear": "2026",
    "shortInfo": "SSC NWR invites departmental applications for Annual Typing & Steno Skill Test (80/100/120 WPM) 2026 by 31/12/2026 (6 PM); exam in March 2027.",
    "summary": "Staff Selection Commission (HQ on 02 Dec 2026 & NWR Chandigarh on 03 Dec 2026) notified the Annual Departmental Typing Test (English/Hindi) and Stenographer Skill Test (80/100/120 WPM) Examination 2026 for grant/release of increments to departmental candidates only. Eligible NWR departmental employees must submit verified forms through their user department to SSC (NWR) by 31 Dec 2026 (6:00 PM). The test is tentatively scheduled in the 1st week of March 2027 on computer (MANGAL font mandatory for Hindi). Source and last verified: https://sscnwr.org/notice_down_file/Notice%20ADTT%202026_03122026_new.pdf (04 Dec 2026). Independent Portal Notice: cscdost.com is an independent information portal and is not affiliated with any government department, recruitment board, or university. Always verify final dates, fees, and instructions from the linked official notice.",
    "totalPosts": "Not stated in the notice (Departmental increment qualifying examination)",
    "ageLimit": "Not stated in the notice",
    "eligibility": "Eligible departmental candidates belonging to SSC (North Western Region) only, for the purpose of grant/release of increments/advance increments.",
    "qualification": "Departmental candidates under SSC (NWR) forwarded through proper channel by the concerned user department.",
    "officialLink": "https://sscnwr.org/notice_down_file/Notice%20ADTT%202026_03122026_new.pdf",
    "officialNotificationUrl": "https://sscnwr.org/notice_down_file/Notice%20ADTT%202026_03122026_new.pdf",
    "officialApplicationUrl": "https://sscnwr.org/notice_down_file/Application%20Form%20ADTT%202026_03122026.pdf",
    "fees": {
      "genObc": "Not stated in the notice",
      "scSt": "Not stated in the notice"
    },
    "applicationMode": "offline",
    "selectionProcess": [
      "Computer-based Annual Departmental Typing Test (English/Hindi) or Stenography Skill Test (80/100/120 WPM) tentatively in the 1st week of March 2027.",
      "Stenography dictation via Recorded Audio CD passage only; Hindi medium candidates must type strictly in MANGAL font (other fonts will not be evaluated)."
    ],
    "documentsRequired": [
      "Prescribed Application Form (Application Form ADTT 2026_03122026.pdf) duly verified and forwarded by the concerned User Department"
    ],
    "howToApply": [
      "Download the official notice and Application Form PDF from www.sscnwr.org.",
      "Fill in personal, service, medium (English/Hindi), and examination centre details carefully (no centre change is allowed after submission).",
      "Have the Application Form verified by your User Department and forwarded through proper channel to SSC (NWR), Kendriya Sadan, Sector 9-A, Chandigarh - 160009 on or before 31/12/2026 (6:00 PM)."
    ],
    "faq": [
      {
        "question": "Who can apply for SSC Annual Departmental Typing & Steno Test 2026?",
        "answer": "Only eligible departmental candidates belonging to SSC (North Western Region) applying through their user department for increments/advance increments."
      },
      {
        "question": "What is the last date for SSC (NWR) to receive applications?",
        "answer": "Duly verified applications must reach SSC (NWR), Chandigarh by 31/12/2026 at 6:00 PM."
      },
      {
        "question": "Which font is mandatory for Hindi typing/stenography?",
        "answer": "Candidates opting for Hindi must type strictly in MANGAL font; scripts typed in any other font will not be evaluated."
      },
      {
        "question": "Where can I verify the official notice?",
        "answer": "Verify directly from https://sscnwr.org/notice_down_file/Notice%20ADTT%202026_03122026_new.pdf (last verified 04 Dec 2026). Independent Portal Notice: cscdost.com is an independent information portal and is not affiliated with any government department, recruitment board, or university. Always verify final dates, fees, and instructions from the linked official notice."
      }
    ],
    "timelineSteps": [
      {
        "label": "SSC HQ & NWR Notice Issued",
        "date": "02/12/2026 – 03/12/2026",
        "status": "done"
      },
      {
        "label": "Last Date at SSC (NWR) (6:00 PM)",
        "date": "31/12/2026",
        "status": "active"
      },
      {
        "label": "Tentative Skill Test",
        "date": "1st week of March 2027",
        "status": "upcoming"
      }
    ],
    "updatedAt": "21/12/2026",
    "verificationStatus": "verified",
    "verification": {
      "status": "verified",
      "verificationStatus": "verified",
      "verifiedAt": "04/12/2026",
      "lastVerified": "21/12/2026",
      "officialNotificationUrl": "https://sscnwr.org/notice_down_file/Notice%20ADTT%202026_03122026_new.pdf",
      "officialApplicationUrl": "https://sscnwr.org/notice_down_file/Application%20Form%20ADTT%202026_03122026.pdf",
      "advertisementNo": "F. No. E.E.12019/4/2026-SKILL TEST(E-16723)",
      "recruitmentYear": "2026",
      "verifiedOpeningDate": "03/12/2026",
      "verifiedClosingDate": "31/12/2026",
      "closingTime": "18:00 IST",
      "sourceHistory": [
        "Official SSC HQ notice board (02/12/2026) & SSC NWR 1-page PDF Notice ADTT 2026_03122026_new.pdf (dated 03.12.2026) verified directly on 04/12/2026.",
        "Re-verified directly from live sscnwr.org PDF on 21/12/2026: last date confirmed 31.12.2026 (6:00 PM), exam tentatively 1st week of March 2027."
      ]
    },
    "editorialNotes": "Verified 1-page PDF from sscnwr.org and matching 02 Dec 2026 headline on ssc.gov.in Notice Board API."
  },
  {
    "id": "ssc-nwr-nursing-officer-nw10424-reserve-list-2026",
    "title": "SSC NWR Nursing Officer (NW10424) Reserve List Result",
    "category": "results",
    "org": "SSC",
    "institution": "Staff Selection Commission (North West Region, Chandigarh)",
    "department": "Central Government Health Scheme (CGHS), Chandigarh",
    "postType": "Result",
    "noticeType": "result",
    "stage": "result",
    "status": "Result",
    "publicationStatus": "published",
    "isNew": true,
    "postDate": "02/12/2026",
    "documentDate": "02/12/2026",
    "startDate": "02/12/2026",
    "lastDate": "Informational",
    "advertisementNo": "F.NO. S.30020/5/2023/SP_NWR(C.F 4692) | Advt. Phase-XII/2024 Post Category NW10424",
    "recruitmentYear": "2024",
    "shortInfo": "SSC (NWR) declared the Reserve List result for 5 Nursing Officer (Group B, Level-7, CGHS) candidates under Phase-XII/2024 NW10424 on 02/12/2026.",
    "summary": "SSC (North West Region), Chandigarh declared the Reserve List result on 02 Dec 2026 for the post of Nursing Officer (Group B, Non-Gazetted, Pay Matrix Level-7) in CGHS Chandigarh under Advt. No. Phase-XII/2024/Selection Posts (Post Category NW10424). Five candidates (RL/01, RL/02, RL/03, RL/04, and RL/11) have been provisionally selected subject to certificate and document verification by the User Department. Marks of other candidates will be released after completion of all Phase-XII post category results. Source and last verified: https://sscnwr.org/notice_down_file/RL%20notice%20NW10424_02122026.pdf (04 Dec 2026). Independent Portal Notice: cscdost.com is an independent information portal and is not affiliated with any government department, recruitment board, or university. Always verify final dates, fees, and instructions from the linked official notice.",
    "totalPosts": "5 Candidates Recommended via Reserve List (UR: 2, OBC: 2, EWS: 1)",
    "ageLimit": "Not stated in the notice",
    "eligibility": "Candidates who appeared in SSC Phase-XII/2024/Selection Posts Examination for Post Category NW10424 (Nursing Officer, CGHS Chandigarh).",
    "qualification": "Not stated in the notice",
    "officialLink": "https://sscnwr.org/notice_down_file/RL%20notice%20NW10424_02122026.pdf",
    "officialNotificationUrl": "https://sscnwr.org/notice_down_file/RL%20notice%20NW10424_02122026.pdf",
    "officialApplicationUrl": "https://sscnwr.org/",
    "fees": {
      "genObc": "Not stated in the notice",
      "scSt": "Not stated in the notice"
    },
    "selectionProcess": [
      "Provisional selection by operating the Reserve List for Post Category NW10424 (Nursing Officer, Level-7, CGHS).",
      "Final appointment remains subject to further verification of certificates and documents by the User Department (CGHS)."
    ],
    "documentsRequired": [
      "Original educational, category, and identity certificates for verification by the User Department (CGHS)"
    ],
    "howToApply": [
      "Open the official SSC (NWR) Reserve List PDF directly at https://sscnwr.org/notice_down_file/RL%20notice%20NW10424_02122026.pdf.",
      "Verify your Roll Number, Name, Category, Total Marks, and Reserve List Rank (RL/01 to RL/04, RL/11).",
      "Await further document verification communication from the User Department (CGHS, Chandigarh)."
    ],
    "faq": [
      {
        "question": "How many candidates are selected in the SSC NWR NW10424 Reserve List?",
        "answer": "Five candidates (Roll Nos. 5423036971, 2423020392, 9423005877, 1423070250, and 5423040259) have been provisionally recommended."
      },
      {
        "question": "When will marks of non-selected candidates be published?",
        "answer": "Marks of all other candidates who appeared in the CBE will be uploaded only after completion of entire results for all Phase-XII Selection Post categories."
      },
      {
        "question": "Where can I check the official PDF?",
        "answer": "Verify directly at https://sscnwr.org/notice_down_file/RL%20notice%20NW10424_02122026.pdf (last verified 04 Dec 2026). Independent Portal Notice: cscdost.com is an independent information portal and is not affiliated with any government department, recruitment board, or university. Always verify final dates, fees, and instructions from the linked official notice."
      }
    ],
    "timelineSteps": [
      {
        "label": "Reserve List Result Declared",
        "date": "02/12/2026",
        "status": "done"
      },
      {
        "label": "User Department DV",
        "date": "Not stated in the notice (by CGHS)",
        "status": "upcoming"
      }
    ],
    "updatedAt": "04/12/2026",
    "verificationStatus": "verified",
    "verification": {
      "status": "verified",
      "verificationStatus": "verified",
      "verifiedAt": "04/12/2026",
      "lastVerified": "04/12/2026",
      "officialNotificationUrl": "https://sscnwr.org/notice_down_file/RL%20notice%20NW10424_02122026.pdf",
      "officialApplicationUrl": "https://sscnwr.org/",
      "advertisementNo": "F.NO. S.30020/5/2023/SP_NWR(C.F 4692)",
      "recruitmentYear": "2024",
      "sourceHistory": [
        "Official SSC NWR 1-page PDF RL notice NW10424_02122026.pdf (dated 02.12.2026) verified directly on 04/12/2026."
      ]
    },
    "editorialNotes": "Verified 1-page PDF from sscnwr.org."
  },
  {
    "id": "cus-reeval-result-488-ug-1st-sem-2026",
    "title": "CUS Re-evaluation Result 488: UG 1st Sem Batch 2025",
    "category": "cluster_univ",
    "org": "Cluster University of Srinagar",
    "institution": "Controller of Examinations, Cluster University Srinagar",
    "department": "Examination Wing, Cluster University Srinagar",
    "postType": "Result",
    "noticeType": "result",
    "stage": "result",
    "status": "Result",
    "publicationStatus": "published",
    "isNew": true,
    "postDate": "04/12/2026",
    "documentDate": "04/12/2026",
    "startDate": "04/12/2026",
    "lastDate": "Informational",
    "advertisementNo": "No.: CUS/Result/Re/1/I/26/488",
    "recruitmentYear": "2026",
    "shortInfo": "Cluster University Srinagar declared Re-evaluation Result Notification No. 488 for UG 1st Semester Regular Batch 2025 (FYUP NEP-2020) on 04/12/2026.",
    "summary": "Cluster University Srinagar declared Re-evaluation Result Notification No. 488 (No.: CUS/Result/Re/1/I/26/488) on 04 Dec 2026 for Regular Batch 2025 candidates of UG 1st Semester under FYUP of NEP-2020 who applied for re-evaluation. Students can check their updated result online on the official university portal www.cusrinagar.edu.in. Source and last verified: https://www.cusrinagar.edu.in/foldermanager/notification/2b1b54a6e90c41f4b2b7a013f6b1d578.pdf (04 Dec 2026). Independent Portal Notice: cscdost.com is an independent information portal and is not affiliated with any government department, recruitment board, or university. Always verify final dates, fees, and instructions from the linked official notice.",
    "totalPosts": "Not stated in the notice",
    "ageLimit": "Not stated in the notice",
    "eligibility": "Regular Batch 2025 students of UG 1st Semester (FYUP under NEP-2020) who had applied for re-evaluation.",
    "qualification": "Not stated in the notice",
    "officialLink": "https://www.cusrinagar.edu.in/foldermanager/notification/2b1b54a6e90c41f4b2b7a013f6b1d578.pdf",
    "officialNotificationUrl": "https://www.cusrinagar.edu.in/foldermanager/notification/2b1b54a6e90c41f4b2b7a013f6b1d578.pdf",
    "officialApplicationUrl": "https://www.cusrinagar.edu.in/Result/ResultNotification?program=UG",
    "fees": {
      "genObc": "Not stated in the notice",
      "scSt": "Not stated in the notice"
    },
    "selectionProcess": [
      "Not stated in the notice (Re-evaluation result declaration)."
    ],
    "documentsRequired": [
      "CUS Registration Number / Examination Roll Number to check online result"
    ],
    "howToApply": [
      "Visit www.cusrinagar.edu.in and navigate to the UG Result Notification section.",
      "Open Result Notification No. 488 dated 04-12-2026 and verify your updated marks/grade."
    ],
    "faq": [
      {
        "question": "Which batch is covered under CUS Re-evaluation Result Notification No. 488?",
        "answer": "UG 1st Semester Regular Batch 2025 candidates under FYUP of NEP-2020 who applied for re-evaluation."
      },
      {
        "question": "Where can students check the official notification?",
        "answer": "Check https://www.cusrinagar.edu.in/foldermanager/notification/2b1b54a6e90c41f4b2b7a013f6b1d578.pdf (last verified 04 Dec 2026). Independent Portal Notice: cscdost.com is an independent information portal and is not affiliated with any government department, recruitment board, or university. Always verify final dates, fees, and instructions from the linked official notice."
      }
    ],
    "timelineSteps": [
      {
        "label": "Re-evaluation Result Declared",
        "date": "04/12/2026",
        "status": "done"
      }
    ],
    "updatedAt": "04/12/2026",
    "verificationStatus": "verified",
    "verification": {
      "status": "verified",
      "verificationStatus": "verified",
      "verifiedAt": "04/12/2026",
      "lastVerified": "04/12/2026",
      "officialNotificationUrl": "https://www.cusrinagar.edu.in/foldermanager/notification/2b1b54a6e90c41f4b2b7a013f6b1d578.pdf",
      "officialApplicationUrl": "https://www.cusrinagar.edu.in/Result/ResultNotification?program=UG",
      "advertisementNo": "No.: CUS/Result/Re/1/I/26/488",
      "recruitmentYear": "2026",
      "sourceHistory": [
        "Official CUS 1-page PDF dated 04-12-2026 verified directly on 04/12/2026."
      ]
    },
    "editorialNotes": "Verified 1-page official PDF from cusrinagar.edu.in."
  },
  {
    "id": "cus-result-487-pg-4th-sem-2026",
    "title": "CUS Result 487: PG 4th Sem Regular & Backlog 2026",
    "category": "cluster_univ",
    "org": "Cluster University of Srinagar",
    "institution": "Controller of Examinations, Cluster University Srinagar",
    "department": "Examination Wing, Cluster University Srinagar",
    "postType": "Result",
    "noticeType": "result",
    "stage": "result",
    "status": "Result",
    "publicationStatus": "published",
    "isNew": true,
    "postDate": "02/12/2026",
    "documentDate": "02/12/2026",
    "startDate": "02/12/2026",
    "lastDate": "Informational",
    "advertisementNo": "No.: CUS/Result/3/IV/26/487",
    "recruitmentYear": "2026",
    "shortInfo": "Cluster University Srinagar declared Result Notification No. 487 for PG 4th Semester Regular Batch 2024 & Backlog Previous Batches on 02/12/2026.",
    "summary": "Cluster University Srinagar declared Result Notification No. 487 (No.: CUS/Result/3/IV/26/487) on 02 Dec 2026 for PG 4th Semester Regular Batch 2024 and Previous Backlog Batches on www.cusrinagar.edu.in. Pending Project subject awards will be updated once received from the concerned colleges; affected students should contact their respective colleges. Source and last verified: https://www.cusrinagar.edu.in/foldermanager/notification/be2adcb9409e49b7a34f1964c53384f6.pdf (04 Dec 2026). Independent Portal Notice: cscdost.com is an independent information portal and is not affiliated with any government department, recruitment board, or university. Always verify final dates, fees, and instructions from the linked official notice.",
    "totalPosts": "Not stated in the notice",
    "ageLimit": "Not stated in the notice",
    "eligibility": "Candidates of PG 4th Semester Regular Batch 2024 and Previous Backlog Batches of Cluster University Srinagar.",
    "qualification": "Not stated in the notice",
    "officialLink": "https://www.cusrinagar.edu.in/foldermanager/notification/be2adcb9409e49b7a34f1964c53384f6.pdf",
    "officialNotificationUrl": "https://www.cusrinagar.edu.in/foldermanager/notification/be2adcb9409e49b7a34f1964c53384f6.pdf",
    "officialApplicationUrl": "https://www.cusrinagar.edu.in/Result/ResultNotification?program=PG",
    "fees": {
      "genObc": "Not stated in the notice",
      "scSt": "Not stated in the notice"
    },
    "selectionProcess": [
      "Not stated in the notice (Semester examination result declaration)."
    ],
    "documentsRequired": [
      "CUS Registration Number / Examination Roll Number"
    ],
    "howToApply": [
      "Visit www.cusrinagar.edu.in and open the PG Result section.",
      "Check Result Notification No. 487 dated 02-12-2026; contact your college if Project subject awards are pending."
    ],
    "faq": [
      {
        "question": "What if a candidate has pending Project subject awards in Result No. 487?",
        "answer": "The notice states that pending Project subject awards will be updated as and when received from the concerned colleges, and candidates can visit their colleges for the same."
      },
      {
        "question": "Where is the official PDF hosted?",
        "answer": "Verify directly at https://www.cusrinagar.edu.in/foldermanager/notification/be2adcb9409e49b7a34f1964c53384f6.pdf (last verified 04 Dec 2026). Independent Portal Notice: cscdost.com is an independent information portal and is not affiliated with any government department, recruitment board, or university. Always verify final dates, fees, and instructions from the linked official notice."
      }
    ],
    "timelineSteps": [
      {
        "label": "PG 4th Sem Result Declared",
        "date": "02/12/2026",
        "status": "done"
      }
    ],
    "updatedAt": "04/12/2026",
    "verificationStatus": "verified",
    "verification": {
      "status": "verified",
      "verificationStatus": "verified",
      "verifiedAt": "04/12/2026",
      "lastVerified": "04/12/2026",
      "officialNotificationUrl": "https://www.cusrinagar.edu.in/foldermanager/notification/be2adcb9409e49b7a34f1964c53384f6.pdf",
      "officialApplicationUrl": "https://www.cusrinagar.edu.in/Result/ResultNotification?program=PG",
      "advertisementNo": "No.: CUS/Result/3/IV/26/487",
      "recruitmentYear": "2026",
      "sourceHistory": [
        "Official CUS 1-page PDF dated 02-12-2026 verified directly on 04/12/2026."
      ]
    },
    "editorialNotes": "Verified 1-page official PDF from cusrinagar.edu.in."
  },
  {
    "id": "cus-ug-1st-sem-nep-regular-datesheet-2026",
    "title": "CUS UG 1st Sem (NEP) Regular Batch 2026 Date Sheet",
    "category": "cluster_univ",
    "org": "Cluster University of Srinagar",
    "institution": "Controller of Examinations, Cluster University Srinagar",
    "department": "Examination Wing, Cluster University Srinagar",
    "postType": "Exam Date Sheet",
    "noticeType": "date_sheet",
    "stage": "date_sheet",
    "status": "Open",
    "publicationStatus": "published",
    "isNew": true,
    "postDate": "02/12/2026",
    "documentDate": "02/12/2026",
    "startDate": "14/12/2026",
    "lastDate": "29/12/2026",
    "eventDate": "14/12/2026 to 29/12/2026",
    "eventLabel": "UG 1st Sem Regular (NEP) Exams",
    "advertisementNo": "No : CUS/Exam/DS/UG/1st/NEP/26/2001-12",
    "recruitmentYear": "2026",
    "shortInfo": "CUS released the UG 1st Semester Regular Batch 2026 (NEP) Date Sheet on 02/12/2026; exams run 14/12/2026 to 29/12/2026 at 01:30 PM (Friday 02:00 PM).",
    "summary": "Cluster University Srinagar published the Date Sheet (No : CUS/Exam/DS/UG/1st/NEP/26/2001-12) on 02 Dec 2026 for UG 1st Semester Regular Batch 2026 (Under NEP, Session December 2026). Examinations run from 14 Dec 2026 to 29 Dec 2026 at 01:30 PM (Friday timing 02:00 PM), while Skill Courses will be conducted by concerned colleges. Admit cards will be available via student login on www.cusrinagar.edu.in after the separate centre notice is issued. Source and last verified: https://www.cusrinagar.edu.in/foldermanager/notification/32be98e5fba0410f9b21425837dfa64c.pdf (04 Dec 2026). Independent Portal Notice: cscdost.com is an independent information portal and is not affiliated with any government department, recruitment board, or university. Always verify final dates, fees, and instructions from the linked official notice.",
    "totalPosts": "Not stated in the notice",
    "ageLimit": "Not stated in the notice",
    "eligibility": "Students of UG 1st Semester Regular Batch 2026 (Under NEP) of Cluster University Srinagar.",
    "qualification": "Not stated in the notice",
    "officialLink": "https://www.cusrinagar.edu.in/foldermanager/notification/32be98e5fba0410f9b21425837dfa64c.pdf",
    "officialNotificationUrl": "https://www.cusrinagar.edu.in/foldermanager/notification/32be98e5fba0410f9b21425837dfa64c.pdf",
    "officialApplicationUrl": "https://www.cusrinagar.edu.in/",
    "fees": {
      "genObc": "Not stated in the notice",
      "scSt": "Not stated in the notice"
    },
    "selectionProcess": [
      "Semester-End Written Examinations (14/12/2026 to 29/12/2026); Skill Courses conducted by respective colleges."
    ],
    "documentsRequired": [
      "Printed CUS Admit Card (downloaded via student login after centre notice)",
      "Valid Identity Card on each day of examination"
    ],
    "howToApply": [
      "Download the 2-page official Date Sheet PDF and check exact paper dates (14, 15, 16, 17, 19, 22, 23, 26, 28, 29 Dec 2026).",
      "Wait for the separate Centre Notice on www.cusrinagar.edu.in, then download your Admit Card via Student Login.",
      "Carry valid ID and Admit Card daily; electronic/communicative devices are strictly prohibited."
    ],
    "faq": [
      {
        "question": "What are the exam timings for CUS UG 1st Sem Regular Batch 2026?",
        "answer": "Examination timing is 01:30 PM on regular days and 02:00 PM on Fridays."
      },
      {
        "question": "Who conducts the Skill Course examinations?",
        "answer": "Per Note 1 of the official date sheet, Skill Courses shall be conducted by the concerned colleges as per their feasibility."
      },
      {
        "question": "Where can I download the official Date Sheet PDF?",
        "answer": "Download directly from https://www.cusrinagar.edu.in/foldermanager/notification/32be98e5fba0410f9b21425837dfa64c.pdf (last verified 04 Dec 2026). Independent Portal Notice: cscdost.com is an independent information portal and is not affiliated with any government department, recruitment board, or university. Always verify final dates, fees, and instructions from the linked official notice."
      }
    ],
    "timelineSteps": [
      {
        "label": "Date Sheet Issued",
        "date": "02/12/2026",
        "status": "done"
      },
      {
        "label": "Exams Commence",
        "date": "14/12/2026",
        "status": "upcoming"
      },
      {
        "label": "Last Exam Paper",
        "date": "29/12/2026",
        "status": "upcoming"
      }
    ],
    "updatedAt": "04/12/2026",
    "verificationStatus": "verified",
    "verification": {
      "status": "verified",
      "verificationStatus": "verified",
      "verifiedAt": "04/12/2026",
      "lastVerified": "04/12/2026",
      "officialNotificationUrl": "https://www.cusrinagar.edu.in/foldermanager/notification/32be98e5fba0410f9b21425837dfa64c.pdf",
      "officialApplicationUrl": "https://www.cusrinagar.edu.in/",
      "advertisementNo": "No : CUS/Exam/DS/UG/1st/NEP/26/2001-12",
      "recruitmentYear": "2026",
      "verifiedOpeningDate": "14/12/2026",
      "verifiedClosingDate": "29/12/2026",
      "sourceHistory": [
        "Official CUS 2-page PDF dated 02-12-2026 verified directly on 04/12/2026."
      ]
    },
    "editorialNotes": "Verified 2-page official PDF from cusrinagar.edu.in."
  },
  {
    "id": "cus-ug-1st-sem-nep-backlog-datesheet-2026",
    "title": "CUS UG 1st Sem (NEP) Backlog 2022-25 Date Sheet",
    "category": "cluster_univ",
    "org": "Cluster University of Srinagar",
    "institution": "Controller of Examinations, Cluster University Srinagar",
    "department": "Examination Wing, Cluster University Srinagar",
    "postType": "Exam Date Sheet",
    "noticeType": "date_sheet",
    "stage": "date_sheet",
    "status": "Open",
    "publicationStatus": "published",
    "isNew": true,
    "postDate": "02/12/2026",
    "documentDate": "02/12/2026",
    "startDate": "14/12/2026",
    "lastDate": "29/12/2026",
    "eventDate": "14/12/2026 to 29/12/2026",
    "eventLabel": "UG 1st Sem Backlog (NEP) Exams",
    "advertisementNo": "No : CUS/Exam/DS/BL-UG/1st/NEP/26/1988-2000",
    "recruitmentYear": "2026",
    "shortInfo": "CUS issued the UG 1st Sem Backlog Batch 2022-2025 (Under NEP) Date Sheet on 02/12/2026 for exams from 14/12/2026 to 29/12/2026.",
    "summary": "Cluster University Srinagar issued the Date Sheet (No : CUS/Exam/DS/BL-UG/1st/NEP/26/1988-2000) on 02 Dec 2026 for UG 1st Semester Backlog Batch 2022–2025 under NEP (Session December 2026). Exams are scheduled from 14 Dec 2026 to 29 Dec 2026 at 01:30 PM (02:00 PM on Fridays). Distinct from the earlier CBCS backlog notice, this schedule covers NEP backlog students; admit cards will be released via student login after the centre notice. Source and last verified: https://www.cusrinagar.edu.in/foldermanager/notification/3a61e851c12f46ce9dc060587bf10739.pdf (04 Dec 2026). Independent Portal Notice: cscdost.com is an independent information portal and is not affiliated with any government department, recruitment board, or university. Always verify final dates, fees, and instructions from the linked official notice.",
    "totalPosts": "Not stated in the notice",
    "ageLimit": "Not stated in the notice",
    "eligibility": "UG 1st Semester Backlog students of Batches 2022–2025 (Under NEP) at Cluster University Srinagar.",
    "qualification": "Not stated in the notice",
    "officialLink": "https://www.cusrinagar.edu.in/foldermanager/notification/3a61e851c12f46ce9dc060587bf10739.pdf",
    "officialNotificationUrl": "https://www.cusrinagar.edu.in/foldermanager/notification/3a61e851c12f46ce9dc060587bf10739.pdf",
    "officialApplicationUrl": "https://www.cusrinagar.edu.in/",
    "fees": {
      "genObc": "Not stated in the notice",
      "scSt": "Not stated in the notice"
    },
    "selectionProcess": [
      "Semester-End Written Examinations (14/12/2026 to 29/12/2026); Skill Courses conducted by respective colleges."
    ],
    "documentsRequired": [
      "Printed CUS Admit Card (via student login after centre notice)",
      "Valid Identity Card"
    ],
    "howToApply": [
      "Check your backlog paper dates in the 2-page PDF (14, 15, 16, 17, 19, 22, 23, 26, 28, 29 Dec 2026).",
      "Download your Admit Card via Student Login on www.cusrinagar.edu.in after the separate Centre Notice is issued."
    ],
    "faq": [
      {
        "question": "How is this different from the CUS UG 1st Sem CBCS backlog date sheet?",
        "answer": "This notice (CUS/Exam/DS/BL-UG/1st/NEP/26/1988-2000) is specifically for NEP Batch 2022–2025 backlog students (14–29 Dec 2026), not CBCS batches."
      },
      {
        "question": "Where can I verify the official PDF?",
        "answer": "Verify directly at https://www.cusrinagar.edu.in/foldermanager/notification/3a61e851c12f46ce9dc060587bf10739.pdf (last verified 04 Dec 2026). Independent Portal Notice: cscdost.com is an independent information portal and is not affiliated with any government department, recruitment board, or university. Always verify final dates, fees, and instructions from the linked official notice."
      }
    ],
    "timelineSteps": [
      {
        "label": "Date Sheet Issued",
        "date": "02/12/2026",
        "status": "done"
      },
      {
        "label": "Exams Commence",
        "date": "14/12/2026",
        "status": "upcoming"
      },
      {
        "label": "Last Exam Paper",
        "date": "29/12/2026",
        "status": "upcoming"
      }
    ],
    "updatedAt": "04/12/2026",
    "verificationStatus": "verified",
    "verification": {
      "status": "verified",
      "verificationStatus": "verified",
      "verifiedAt": "04/12/2026",
      "lastVerified": "04/12/2026",
      "officialNotificationUrl": "https://www.cusrinagar.edu.in/foldermanager/notification/3a61e851c12f46ce9dc060587bf10739.pdf",
      "officialApplicationUrl": "https://www.cusrinagar.edu.in/",
      "advertisementNo": "No : CUS/Exam/DS/BL-UG/1st/NEP/26/1988-2000",
      "recruitmentYear": "2026",
      "verifiedOpeningDate": "14/12/2026",
      "verifiedClosingDate": "29/12/2026",
      "sourceHistory": [
        "Official CUS 2-page PDF dated 02-12-2026 verified directly on 04/12/2026."
      ]
    },
    "editorialNotes": "Verified 2-page official PDF from cusrinagar.edu.in."
  },
  {
    "id": "cus-integrated-9th-sem-datesheet-2026",
    "title": "CUS Integrated 9th Sem Regular & Backlog Date Sheet",
    "category": "cluster_univ",
    "org": "Cluster University of Srinagar",
    "institution": "Controller of Examinations, Cluster University Srinagar",
    "department": "Examination Wing, Cluster University Srinagar",
    "postType": "Exam Date Sheet",
    "noticeType": "date_sheet",
    "stage": "date_sheet",
    "status": "Open",
    "publicationStatus": "published",
    "isNew": true,
    "postDate": "02/12/2026",
    "documentDate": "02/12/2026",
    "startDate": "14/12/2026",
    "lastDate": "30/12/2026",
    "eventDate": "14/12/2026 to 30/12/2026",
    "eventLabel": "Integrated 9th Sem Exams (01:00 PM)",
    "advertisementNo": "No : CUS/Exam/DS/IG/9th/26/2017-27",
    "recruitmentYear": "2026",
    "shortInfo": "CUS released the Integrated Programmes 9th Sem (Regular Batch 2022 & Backlog) Date Sheet on 02/12/2026; exams run 14–30 Dec 2026 at 01:00 PM.",
    "summary": "Cluster University Srinagar released the Date Sheet (No : CUS/Exam/DS/IG/9th/26/2017-27) on 02 Dec 2026 for Integrated Programmes Semester-9th Regular Batch 2022 and Previous Backlog Batches (Session December 2026). Exams are scheduled on 14, 17, 21, 24, 28, and 30 Dec 2026 at 01:00 PM across Physics, Botany, Computer Applications, Environmental Science, Zoology, Bio-Chemistry, Journalism & Mass Communication, and IT. GE/OE exams will be conducted by concerned colleges. Source and last verified: https://www.cusrinagar.edu.in/foldermanager/notification/58501b638c614ff3892af939f06e4d64.pdf (04 Dec 2026). Independent Portal Notice: cscdost.com is an independent information portal and is not affiliated with any government department, recruitment board, or university. Always verify final dates, fees, and instructions from the linked official notice.",
    "totalPosts": "Not stated in the notice",
    "ageLimit": "Not stated in the notice",
    "eligibility": "Integrated Programmes Semester-9th Regular Batch 2022 and Previous Backlog students of Cluster University Srinagar.",
    "qualification": "Not stated in the notice",
    "officialLink": "https://www.cusrinagar.edu.in/foldermanager/notification/58501b638c614ff3892af939f06e4d64.pdf",
    "officialNotificationUrl": "https://www.cusrinagar.edu.in/foldermanager/notification/58501b638c614ff3892af939f06e4d64.pdf",
    "officialApplicationUrl": "https://www.cusrinagar.edu.in/",
    "fees": {
      "genObc": "Not stated in the notice",
      "scSt": "Not stated in the notice"
    },
    "selectionProcess": [
      "Semester-End Written Examinations (14/12/2026 to 30/12/2026 at 01:00 PM); GE/OE papers conducted by respective colleges."
    ],
    "documentsRequired": [
      "Printed CUS Admit Card (via student login after centre notice)",
      "Valid Identity Card"
    ],
    "howToApply": [
      "Check your subject schedule in the official 1-page PDF (14, 17, 21, 24, 28, 30 Dec 2026 at 01:00 PM).",
      "Download your Admit Card from www.cusrinagar.edu.in via Student Login once the Centre Notice is released."
    ],
    "faq": [
      {
        "question": "What is the examination timing for CUS Integrated 9th Semester?",
        "answer": "All papers are scheduled at 01:00 PM on 14, 17, 21, 24, 28, and 30 December 2026."
      },
      {
        "question": "Where can I verify the official Date Sheet?",
        "answer": "Verify directly at https://www.cusrinagar.edu.in/foldermanager/notification/58501b638c614ff3892af939f06e4d64.pdf (last verified 04 Dec 2026). Independent Portal Notice: cscdost.com is an independent information portal and is not affiliated with any government department, recruitment board, or university. Always verify final dates, fees, and instructions from the linked official notice."
      }
    ],
    "timelineSteps": [
      {
        "label": "Date Sheet Issued",
        "date": "02/12/2026",
        "status": "done"
      },
      {
        "label": "Exams Commence",
        "date": "14/12/2026",
        "status": "upcoming"
      },
      {
        "label": "Last Exam Paper",
        "date": "30/12/2026",
        "status": "upcoming"
      }
    ],
    "updatedAt": "04/12/2026",
    "verificationStatus": "verified",
    "verification": {
      "status": "verified",
      "verificationStatus": "verified",
      "verifiedAt": "04/12/2026",
      "lastVerified": "04/12/2026",
      "officialNotificationUrl": "https://www.cusrinagar.edu.in/foldermanager/notification/58501b638c614ff3892af939f06e4d64.pdf",
      "officialApplicationUrl": "https://www.cusrinagar.edu.in/",
      "advertisementNo": "No : CUS/Exam/DS/IG/9th/26/2017-27",
      "recruitmentYear": "2026",
      "verifiedOpeningDate": "14/12/2026",
      "verifiedClosingDate": "30/12/2026",
      "sourceHistory": [
        "Official CUS 1-page PDF dated 02-12-2026 verified directly on 04/12/2026."
      ]
    },
    "editorialNotes": "Verified 1-page official PDF from cusrinagar.edu.in."
  },
  {
    "id": "cus-interview-asst-professor-hrm-jmc-2026",
    "title": "CUS Interview Notice: Asst Professor HRM & JMC 2026",
    "category": "cluster_univ",
    "org": "Cluster University of Srinagar",
    "institution": "Registrar, Cluster University of Srinagar",
    "department": "Management Studies (HRM) & Journalism and Mass Communication",
    "postType": "Job",
    "noticeType": "document_verification",
    "stage": "document_verification",
    "status": "Open",
    "publicationStatus": "published",
    "isNew": true,
    "postDate": "03/12/2026",
    "documentDate": "03/12/2026",
    "startDate": "03/12/2026",
    "lastDate": "18/12/2026",
    "eventDate": "18/12/2026",
    "eventLabel": "Interview & Original Document Verification",
    "venue": "Administrative Block, Cluster University of Srinagar (Gogji-Bagh, Srinagar – 190008)",
    "reportingTime": "12:30 PM (HRM) | 02:30 PM (JMC)",
    "advertisementNo": "No. CUS/Adv.AP/Interview/2026/6783-85 (Ref: CUS/Adv.AP/2026/5773-74 dt 08.10.2026)",
    "recruitmentYear": "2026",
    "shortInfo": "CUS scheduled interviews on 18/12/2026 for 8 shortlisted Assistant Professor candidates in Management Studies (HRM, RBA) and JMC (ST-2).",
    "summary": "Cluster University of Srinagar issued Interview Notice No. CUS/Adv.AP/Interview/2026/6783-85 on 03 Dec 2026 for shortlisted candidates from merit list CUS/Adv.AP/2026/5773-74 (dated 08.10.2026). Interviews will take place on 18 Dec 2026 at the Administrative Block, CUS: Management Studies (HRM, RBA — 5 candidates) at 02:00 PM (reporting 12:30 PM) and Journalism & Mass Communication (ST-2 — 3 candidates) at 04:00 PM (reporting 02:30 PM). Original testimonials and certificates are required; no TA/DA is payable. Source and last verified: https://www.cusrinagar.edu.in/foldermanager/notification/70a67bf72f804712b4a46c85d7b01bc0.pdf (04 Dec 2026). Independent Portal Notice: cscdost.com is an independent information portal and is not affiliated with any government department, recruitment board, or university. Always verify final dates, fees, and instructions from the linked official notice.",
    "totalPosts": "8 Shortlisted Candidates (HRM RBA: 5; JMC ST-2: 3)",
    "ageLimit": "Not stated in the notice",
    "eligibility": "Shortlisted candidates listed by form number in CUS/Adv.AP/Interview/2026/6783-85 (HRM RBA: SNO-2601-900, 500, 700, 400, 600; JMC ST-2: SNO-2602-500, 300, 200).",
    "qualification": "Not stated in the notice",
    "officialLink": "https://www.cusrinagar.edu.in/foldermanager/notification/70a67bf72f804712b4a46c85d7b01bc0.pdf",
    "officialNotificationUrl": "https://www.cusrinagar.edu.in/foldermanager/notification/70a67bf72f804712b4a46c85d7b01bc0.pdf",
    "officialApplicationUrl": "https://www.cusrinagar.edu.in/",
    "fees": {
      "genObc": "Not stated in the notice",
      "scSt": "Not stated in the notice"
    },
    "selectionProcess": [
      "Personal Interview & Original Testimonial Verification on 18/12/2026 at Administrative Block, CUS Srinagar."
    ],
    "documentsRequired": [
      "All relevant testimonials and certificates in original for verification"
    ],
    "howToApply": [
      "Verify your shortlisted Form Number in the official PDF (CUS/Adv.AP/Interview/2026/6783-85).",
      "Report at Administrative Block, Cluster University of Srinagar on 18/12/2026 at 12:30 PM (HRM) or 02:30 PM (JMC) with all original documents."
    ],
    "faq": [
      {
        "question": "When and where are the CUS Assistant Professor (HRM & JMC) interviews?",
        "answer": "On 18/12/2026 at the Administrative Block, Cluster University of Srinagar: HRM (RBA) interview from 02:00 PM (report 12:30 PM) and JMC (ST-2) from 04:00 PM (report 02:30 PM)."
      },
      {
        "question": "Will TA/DA be paid to candidates?",
        "answer": "No. The notice explicitly states that no TA/DA shall be paid for appearing in the interview."
      },
      {
        "question": "Where can I verify the official notice?",
        "answer": "Verify directly at https://www.cusrinagar.edu.in/foldermanager/notification/70a67bf72f804712b4a46c85d7b01bc0.pdf (last verified 04 Dec 2026). Independent Portal Notice: cscdost.com is an independent information portal and is not affiliated with any government department, recruitment board, or university. Always verify final dates, fees, and instructions from the linked official notice."
      }
    ],
    "timelineSteps": [
      {
        "label": "Interview Notice Issued",
        "date": "03/12/2026",
        "status": "done"
      },
      {
        "label": "Interview & Document Verification",
        "date": "18/12/2026",
        "status": "upcoming"
      }
    ],
    "updatedAt": "04/12/2026",
    "verificationStatus": "verified",
    "verification": {
      "status": "verified",
      "verificationStatus": "verified",
      "verifiedAt": "04/12/2026",
      "lastVerified": "04/12/2026",
      "officialNotificationUrl": "https://www.cusrinagar.edu.in/foldermanager/notification/70a67bf72f804712b4a46c85d7b01bc0.pdf",
      "officialApplicationUrl": "https://www.cusrinagar.edu.in/",
      "advertisementNo": "No. CUS/Adv.AP/Interview/2026/6783-85",
      "recruitmentYear": "2026",
      "verifiedOpeningDate": "03/12/2026",
      "verifiedClosingDate": "18/12/2026",
      "sourceHistory": [
        "Official CUS 1-page PDF dated 03.12.2026 verified directly on 04/12/2026."
      ]
    },
    "editorialNotes": "Verified 1-page official PDF from cusrinagar.edu.in."
  },
  {
    "id": "cus-interview-assistant-librarian-2026",
    "title": "CUS Interview Notice: Assistant Librarian 2026",
    "category": "cluster_univ",
    "org": "Cluster University of Srinagar",
    "institution": "Registrar, Cluster University of Srinagar",
    "department": "Library / Administration, Cluster University of Srinagar",
    "postType": "Job",
    "noticeType": "document_verification",
    "stage": "document_verification",
    "status": "Open",
    "publicationStatus": "published",
    "isNew": true,
    "postDate": "03/12/2026",
    "documentDate": "03/12/2026",
    "startDate": "03/12/2026",
    "lastDate": "19/12/2026",
    "eventDate": "19/12/2026",
    "eventLabel": "Assistant Librarian Interview & DV",
    "venue": "Administrative Block, Cluster University of Srinagar (Gogji-Bagh, Srinagar – 190008)",
    "reportingTime": "08:30 AM (Interview 09:30 AM onwards)",
    "advertisementNo": "No. CUS/Adm-Adv/AL/Interview/2026/6780-82 (Ref: CUS/Adm-Adv/2026/5775-76 dt 08.10.2026)",
    "recruitmentYear": "2026",
    "shortInfo": "CUS scheduled interviews on 19/12/2026 (09:30 AM; report by 08:30 AM) for 20 shortlisted Assistant Librarian (UR/OM) candidates.",
    "summary": "Cluster University of Srinagar issued Interview Notice No. CUS/Adm-Adv/AL/Interview/2026/6780-82 on 03 Dec 2026 for 20 shortlisted candidates for the post of Assistant Librarian (UR/OM) from merit list CUS/Adm-Adv/2026/5775-76 (dated 08.10.2026). Interviews will be conducted on 19 Dec 2026 from 09:30 AM onwards at the Administrative Block, CUS; candidates must report by or before 08:30 AM with all original testimonials and certificates. No TA/DA will be paid. Source and last verified: https://www.cusrinagar.edu.in/foldermanager/notification/6a9e38a5f0d647848e4450b2307825a2.pdf (11 Dec 2026). Independent Portal Notice: cscdost.com is an independent information portal and is not affiliated with any government department, recruitment board, or university. Always verify final dates, fees, and instructions from the linked official notice.",
    "totalPosts": "20 Shortlisted Candidates (Assistant Librarian UR/OM)",
    "ageLimit": "Not stated in the notice",
    "eligibility": "20 shortlisted candidates listed by Form Number (AL-25-6300, 5400, 7100, 2300, 3700, 4300, 2600, 3200, 5700, 8000, 4000, 7700, 1700, 4400, 6100, 5300, 7400, 9100, 7900, 3500).",
    "qualification": "Not stated in the notice",
    "officialLink": "https://www.cusrinagar.edu.in/foldermanager/notification/6a9e38a5f0d647848e4450b2307825a2.pdf",
    "officialNotificationUrl": "https://www.cusrinagar.edu.in/foldermanager/notification/6a9e38a5f0d647848e4450b2307825a2.pdf",
    "officialApplicationUrl": "https://www.cusrinagar.edu.in/",
    "fees": {
      "genObc": "Not stated in the notice",
      "scSt": "Not stated in the notice"
    },
    "selectionProcess": [
      "Personal Interview & Original Document Verification on 19/12/2026 at Administrative Block, CUS Srinagar."
    ],
    "documentsRequired": [
      "All relevant testimonials and certificates in original for verification"
    ],
    "howToApply": [
      "Verify your Form Number in the official PDF (CUS/Adm-Adv/AL/Interview/2026/6780-82).",
      "Report at Administrative Block, Cluster University of Srinagar on 19/12/2026 by or before 08:30 AM with all original certificates."
    ],
    "faq": [
      {
        "question": "What is the reporting time for the CUS Assistant Librarian interview?",
        "answer": "Shortlisted candidates must report by or before 08:30 AM on 19/12/2026 at the Administrative Block, CUS; interviews begin at 09:30 AM."
      },
      {
        "question": "Where can I check the official notice PDF?",
        "answer": "Verify directly at https://www.cusrinagar.edu.in/foldermanager/notification/6a9e38a5f0d647848e4450b2307825a2.pdf (last verified 11 Dec 2026). Independent Portal Notice: cscdost.com is an independent information portal and is not affiliated with any government department, recruitment board, or university. Always verify final dates, fees, and instructions from the linked official notice."
      }
    ],
    "timelineSteps": [
      {
        "label": "Interview Notice Issued",
        "date": "03/12/2026",
        "status": "done"
      },
      {
        "label": "Interview & Document Verification",
        "date": "19/12/2026",
        "status": "upcoming"
      }
    ],
    "updatedAt": "11/12/2026",
    "verificationStatus": "verified",
    "verification": {
      "status": "verified",
      "verificationStatus": "verified",
      "verifiedAt": "04/12/2026",
      "lastVerified": "11/12/2026",
      "officialNotificationUrl": "https://www.cusrinagar.edu.in/foldermanager/notification/6a9e38a5f0d647848e4450b2307825a2.pdf",
      "officialApplicationUrl": "https://www.cusrinagar.edu.in/",
      "advertisementNo": "No. CUS/Adm-Adv/AL/Interview/2026/6780-82",
      "recruitmentYear": "2026",
      "verifiedOpeningDate": "03/12/2026",
      "verifiedClosingDate": "19/12/2026",
      "sourceHistory": [
        "Official CUS 1-page PDF dated 03.12.2026 verified directly on 04/12/2026.",
        "Updated CUS official notification PDF URL (6a9e38a5...pdf, HTTP 200) re-verified on 11/12/2026 after prior URL returned HTTP 404."
      ]
    },
    "editorialNotes": "Verified 1-page official PDF from cusrinagar.edu.in."
  },
  {
    "id": "cus-ug-1st-sem-nep-question-paper-pattern-2026",
    "title": "CUS UG 1st Sem (NEP) Question Paper Pattern 2026",
    "category": "cluster_univ",
    "org": "Cluster University of Srinagar",
    "institution": "Controller of Examinations, Cluster University Srinagar",
    "department": "Examination Wing, Cluster University Srinagar",
    "postType": "Exam Notice",
    "noticeType": "date_sheet",
    "stage": "examination",
    "status": "Informational",
    "publicationStatus": "published",
    "isNew": true,
    "postDate": "03/12/2026",
    "documentDate": "03/12/2026",
    "startDate": "03/12/2026",
    "lastDate": "Informational",
    "advertisementNo": "No. CUS/Exam/26/2028-31",
    "recruitmentYear": "2026",
    "shortInfo": "CUS notified the Question Paper Pattern (No. CUS/Exam/26/2028-31) on 03/12/2026 for UG 1st Semester (Under NEP) Batch 2026 & onwards.",
    "summary": "Cluster University of Srinagar issued Notice No. CUS/Exam/26/2028-31 on 03 Dec 2026 publishing the prescribed Question Paper Pattern for UG 1st Semester (Under NEP) Batch 2026 and onwards ahead of the forthcoming Semester-End Examinations. The 4-page official PDF contains the covering notice on Page 1 and the enclosed Annexure (Pages 2–4, image-based) showing examination scheme, marks distribution, and instructions. Source and last verified: https://www.cusrinagar.edu.in/foldermanager/notification/527fe078f0ad4ae6945050d470157140.pdf (04 Dec 2026). Independent Portal Notice: cscdost.com is an independent information portal and is not affiliated with any government department, recruitment board, or university. Always verify final dates, fees, and instructions from the linked official notice.",
    "totalPosts": "Not stated in the notice",
    "ageLimit": "Not stated in the notice",
    "eligibility": "Students enrolled in UG 1st Semester (Under NEP), Batch 2026 and onwards at Cluster University of Srinagar.",
    "qualification": "Not stated in the notice",
    "officialLink": "https://www.cusrinagar.edu.in/foldermanager/notification/527fe078f0ad4ae6945050d470157140.pdf",
    "officialNotificationUrl": "https://www.cusrinagar.edu.in/foldermanager/notification/527fe078f0ad4ae6945050d470157140.pdf",
    "officialApplicationUrl": "https://www.cusrinagar.edu.in/",
    "fees": {
      "genObc": "Not stated in the notice",
      "scSt": "Not stated in the notice"
    },
    "selectionProcess": [
      "Not stated in the notice (Exam question paper scheme enclosed in Pages 2–4 of official PDF)."
    ],
    "documentsRequired": [
      "Not stated in the notice"
    ],
    "howToApply": [
      "Open the official 4-page PDF at https://www.cusrinagar.edu.in/foldermanager/notification/527fe078f0ad4ae6945050d470157140.pdf.",
      "Review the Annexure on Pages 2–4 for the prescribed question paper pattern and marks distribution."
    ],
    "faq": [
      {
        "question": "Who does CUS Notice No. CUS/Exam/26/2028-31 apply to?",
        "answer": "All students enrolled in UG 1st Semester (Under NEP), Batch 2026 and onwards."
      },
      {
        "question": "Where can students view the full Annexure marks distribution?",
        "answer": "Download the official 4-page PDF at https://www.cusrinagar.edu.in/foldermanager/notification/527fe078f0ad4ae6945050d470157140.pdf (last verified 04 Dec 2026). Independent Portal Notice: cscdost.com is an independent information portal and is not affiliated with any government department, recruitment board, or university. Always verify final dates, fees, and instructions from the linked official notice."
      }
    ],
    "timelineSteps": [
      {
        "label": "Question Paper Pattern Notified",
        "date": "03/12/2026",
        "status": "done"
      }
    ],
    "updatedAt": "04/12/2026",
    "verificationStatus": "verified",
    "verification": {
      "status": "verified",
      "verificationStatus": "verified",
      "verifiedAt": "04/12/2026",
      "lastVerified": "04/12/2026",
      "officialNotificationUrl": "https://www.cusrinagar.edu.in/foldermanager/notification/527fe078f0ad4ae6945050d470157140.pdf",
      "officialApplicationUrl": "https://www.cusrinagar.edu.in/",
      "advertisementNo": "No. CUS/Exam/26/2028-31",
      "recruitmentYear": "2026",
      "sourceHistory": [
        "Official CUS 4-page PDF dated 03-12-2026 (Page 1 text verified; Pages 2–4 image-only annexure) verified on 04/12/2026."
      ]
    },
    "editorialNotes": "Medium confidence: Page 1 text cleanly verified; Pages 2–4 are scanned/image-only annexures (flagged in Section D)."
  },
  {
    "id": "ju-mds-3rd-year-result-gazette-dec-2026",
    "title": "Jammu Univ MDS 3rd Year Result Gazette (Oct-Nov 2026)",
    "category": "results",
    "org": "University of Jammu",
    "institution": "Controller of Examinations, University of Jammu",
    "department": "Examination Wing, University of Jammu (coeju.com)",
    "postType": "Result",
    "noticeType": "result",
    "stage": "result",
    "status": "Result",
    "publicationStatus": "published",
    "isNew": true,
    "postDate": "04/12/2026",
    "documentDate": "04/12/2026",
    "startDate": "04/12/2026",
    "lastDate": "Informational",
    "advertisementNo": "Result Gazette: MDS 3rd Year Examination (Regular Session) Oct-Nov 2026",
    "recruitmentYear": "2026",
    "shortInfo": "University of Jammu (coeju.com) published the Result Gazette for MDS 3rd Year Examination (Regular Session) Oct-Nov 2026 on 04/12/2026.",
    "summary": "Controller of Examinations, University of Jammu published the 3-page Result Gazette for the MDS 3rd Year Examination (Regular Session, Oct–Nov 2026) on 04 Dec 2026 at www.coeju.com. Candidates can download the official gazette PDF directly from the coeju.com result notice page. Because the official gazette PDF is a scanned document, individual roll-number rows should be verified directly in the downloaded PDF. Source and last verified: https://www.coeju.com/det.aspx?type=1&id=14376 (04 Dec 2026). Independent Portal Notice: cscdost.com is an independent information portal and is not affiliated with any government department, recruitment board, or university. Always verify final dates, fees, and instructions from the linked official notice.",
    "totalPosts": "Not stated in the notice",
    "ageLimit": "Not stated in the notice",
    "eligibility": "Candidates who appeared in the University of Jammu MDS 3rd Year Examination (Regular Session) Oct–Nov 2026.",
    "qualification": "Not stated in the notice",
    "officialLink": "https://www.coeju.com/det.aspx?type=1&id=14376",
    "officialNotificationUrl": "https://www.coeju.com/det.aspx?type=1&id=14376",
    "officialApplicationUrl": "https://www.coeju.com/",
    "fees": {
      "genObc": "Not stated in the notice",
      "scSt": "Not stated in the notice"
    },
    "selectionProcess": [
      "Not stated in the notice (University examination result gazette)."
    ],
    "documentsRequired": [
      "University of Jammu Roll Number / Registration Number"
    ],
    "howToApply": [
      "Open https://www.coeju.com/det.aspx?type=1&id=14376 and click the DOWNLOAD button to obtain the 3-page Result Gazette PDF.",
      "Verify your result status directly in the official scanned gazette."
    ],
    "faq": [
      {
        "question": "When was the University of Jammu MDS 3rd Year Result Gazette published?",
        "answer": "It was published on Friday, December 4, 2026 on www.coeju.com (Notice ID 14376)."
      },
      {
        "question": "Where can I download the official MDS 3rd Year Gazette?",
        "answer": "Download directly from https://www.coeju.com/det.aspx?type=1&id=14376 (last verified 04 Dec 2026). Independent Portal Notice: cscdost.com is an independent information portal and is not affiliated with any government department, recruitment board, or university. Always verify final dates, fees, and instructions from the linked official notice."
      }
    ],
    "timelineSteps": [
      {
        "label": "Result Gazette Published",
        "date": "04/12/2026",
        "status": "done"
      }
    ],
    "updatedAt": "04/12/2026",
    "verificationStatus": "verified",
    "verification": {
      "status": "verified",
      "verificationStatus": "verified",
      "verifiedAt": "04/12/2026",
      "lastVerified": "04/12/2026",
      "officialNotificationUrl": "https://www.coeju.com/det.aspx?type=1&id=14376",
      "officialApplicationUrl": "https://www.coeju.com/",
      "advertisementNo": "Result Gazette: MDS 3rd Year Examination (Regular Session) Oct-Nov 2026",
      "recruitmentYear": "2026",
      "sourceHistory": [
        "Official COEJU page det.aspx?type=1&id=14376 (04/12/2026) and 3-page scanned PDF verified on 04/12/2026."
      ]
    },
    "editorialNotes": "Medium confidence: coeju.com HTML title/date cleanly verified; attached 3-page PDF is scanned (OCR noisy on date/body; flagged in Section D)."
  },
  {
    "id": "ju-btech-4th-sem-uiet-result-02-dec-2026",
    "title": "Jammu Univ B.Tech 4th Sem UIET Result No. 02 (2026)",
    "category": "results",
    "org": "University of Jammu",
    "institution": "Controller of Examinations, University of Jammu",
    "department": "Examination Wing, University of Jammu (UIET)",
    "postType": "Result",
    "noticeType": "result",
    "stage": "result",
    "status": "Result",
    "publicationStatus": "published",
    "isNew": true,
    "postDate": "04/12/2026",
    "documentDate": "04/12/2026",
    "startDate": "04/12/2026",
    "lastDate": "Informational",
    "advertisementNo": "Result Notification No. 02 / B.Tech 4th Semester UIET (Pvt) Exam 2026 (June-July)",
    "recruitmentYear": "2026",
    "shortInfo": "University of Jammu issued Result Notification No. 02 on 04/12/2026 amending B.Tech 4th Sem UIET (Pvt) June-July 2026 results on coeju.com.",
    "summary": "Controller of Examinations, University of Jammu published Result Notification No. 02 on 04 Dec 2026 in continuation of Result Notification No. 01 (dated 26/11/2026) for the B.Tech 4th Semester UIET (Private) Examination held in June–July 2026. The notice amends/corrects candidate results in course MOC3401 where marks were previously recorded as absent. Candidates should download the official PDF via coeju.com to inspect their exact amended roll-number entry. Source and last verified: https://www.coeju.com/det.aspx?type=1&id=14374 (04 Dec 2026). Independent Portal Notice: cscdost.com is an independent information portal and is not affiliated with any government department, recruitment board, or university. Always verify final dates, fees, and instructions from the linked official notice.",
    "totalPosts": "Not stated in the notice",
    "ageLimit": "Not stated in the notice",
    "eligibility": "Affected candidates of B.Tech 4th Semester UIET (Private) Examination (June–July 2026) of University of Jammu.",
    "qualification": "Not stated in the notice",
    "officialLink": "https://www.coeju.com/det.aspx?type=1&id=14374",
    "officialNotificationUrl": "https://www.coeju.com/det.aspx?type=1&id=14374",
    "officialApplicationUrl": "https://www.coeju.com/",
    "fees": {
      "genObc": "Not stated in the notice",
      "scSt": "Not stated in the notice"
    },
    "selectionProcess": [
      "Not stated in the notice (Result amendment/correction notification)."
    ],
    "documentsRequired": [
      "University of Jammu Roll Number / Registration Number"
    ],
    "howToApply": [
      "Open https://www.coeju.com/det.aspx?type=1&id=14374 and click DOWNLOAD to view the 1-page Result Notification No. 02 PDF."
    ],
    "faq": [
      {
        "question": "What does Jammu University Result Notification No. 02 (id=14374) amend?",
        "answer": "In continuation of Result Notification No. 01 dated 26.11.2026, it corrects/amends B.Tech 4th Semester UIET (Pvt) June-July 2026 results for course MOC3401."
      },
      {
        "question": "Where can I download the official PDF?",
        "answer": "Download directly from https://www.coeju.com/det.aspx?type=1&id=14374 (last verified 04 Dec 2026). Independent Portal Notice: cscdost.com is an independent information portal and is not affiliated with any government department, recruitment board, or university. Always verify final dates, fees, and instructions from the linked official notice."
      }
    ],
    "timelineSteps": [
      {
        "label": "Result Notification No. 02 Issued",
        "date": "04/12/2026",
        "status": "done"
      }
    ],
    "updatedAt": "04/12/2026",
    "verificationStatus": "verified",
    "verification": {
      "status": "verified",
      "verificationStatus": "verified",
      "verifiedAt": "04/12/2026",
      "lastVerified": "04/12/2026",
      "officialNotificationUrl": "https://www.coeju.com/det.aspx?type=1&id=14374",
      "officialApplicationUrl": "https://www.coeju.com/",
      "advertisementNo": "Result Notification No. 02 / B.Tech 4th Sem UIET (Pvt) Exam 2026",
      "recruitmentYear": "2026",
      "sourceHistory": [
        "Official COEJU page det.aspx?type=1&id=14374 (04/12/2026) and 1-page PDF verified on 04/12/2026."
      ]
    },
    "editorialNotes": "Medium confidence: coeju.com HTML & key PDF paragraph cleanly verified; scanned table OCR partially noisy (flagged in Section D)."
  },
  // 📰 DAILY OFFICIAL UPDATE VERIFIED 21/11/2026 IST (Approved & Published)
  {
    id: 'jkssb-sub-inspector-home-admit-card-2026',
    title: 'JKSSB Sub Inspector (Home Dept) Admit Card 2026',
    category: 'jkssb',
    org: 'JKSSB',
    department: 'Home Department, Government of Jammu & Kashmir',
    postType: 'Admit Card',
    noticeType: 'admit_card',
    stage: 'admit_card',
    status: 'Closed',
    publicationStatus: 'published',
    isNew: true,
    postDate: '20/11/2026',
    documentDate: '20/11/2026',
    startDate: '26/11/2026',
    lastDate: '29/11/2026',
    eventDate: '29/11/2026',
    eventLabel: 'OMR-Based Written Examination',
    advertisementNo: 'No. JKSSB-COE0EXAM (UT)/6/2026-03 (7990247) | Notification No. 02 of 2024 (Item No. 07)',
    recruitmentYear: '2024',
    shortInfo: 'JKSSB scheduled the OMR-Based Written Examination for Sub Inspector (Home Department) under Notification No. 02 of 2024 (Item No. 07) on 29/11/2026; E-Admit Cards become available on www.jkssb.nic.in from 26/11/2026.',
    ageLimit: 'Not stated in the notice',
    eligibility: 'Candidates who applied for Sub-Inspector (Home Department) under JKSSB Notification No. 02 of 2024 (Item No. 07).',
    totalPosts: 'Not stated in the notice',
    officialLink: 'https://jkssb.nic.in/Pdf/AdmitCard_Notice_20112026.pdf',
    officialNotificationUrl: 'https://jkssb.nic.in/Pdf/AdmitCard_Notice_20112026.pdf',
    officialApplicationUrl: 'https://www.jkssb.nic.in',
    fees: {
      genObc: 'Not stated in the notice',
      scSt: 'Not stated in the notice'
    },
    howToApply: [
      'Visit www.jkssb.nic.in from 26/11/2026 onwards and open the E-Admit Card download link for Sub-Inspector (Home Dept.), Advt No. 02 of 2024 (Item No. 07).',
      'Enter log-in credentials (Username and Password) and verify via the OTP received on your registered Email ID and Mobile Number.',
      'Download and print the E-Admit Card. For download grievances, email ssbjk-grievance@jk.gov.in or visit the JKSSB office in person at least 2 days before 29/11/2026 with valid proof of online application and fee payment.'
    ],
    documentsRequired: [
      'Printed E-Admit Card (must be handed back to Invigilation staff duly signed by both the candidate and the concerned Invigilator after examination completion)',
      'Valid Photo Identity Proof for Biometric/Facial Authentication at the examination centre (report at least 2 hours before scheduled exam time)',
      'Valid proof of submitted online form and fee payment (required only if reporting an admit card download grievance)'
    ],
    selectionProcess: [
      'OMR-Based Written Examination for Sub-Inspector (Home Department) on 29/11/2026.',
      'Mandatory Biometric/Facial Authentication at the examination centre; candidates are advised to report at least two (02) hours before the scheduled exam time.'
    ],
    faq: [
      {
        question: 'When can candidates download the JKSSB Sub Inspector (Home Dept) Admit Card 2026?',
        answer: 'E-Admit Cards for Notification No. 02 of 2024 (Item No. 07) become available on www.jkssb.nic.in w.e.f. 26/11/2026 ahead of the OMR-Based Written Examination on 29/11/2026.'
      },
      {
        question: 'What must candidates do with the Admit Card after completing the exam?',
        answer: 'Per page 2 of Notice No. JKSSB-COE0EXAM (UT)/6/2026-03 (7990247), candidates must submit their Admit Cards back to the Invigilation staff duly signed by both the candidate and the concerned Invigilator after the examination.'
      }
    ],
    updatedAt: '21/11/2026',
    verificationStatus: 'verified',
    verification: {
      status: 'verified',
      verificationStatus: 'verified',
      verifiedAt: '21/11/2026',
      lastVerified: '21/11/2026',
      officialNotificationUrl: 'https://jkssb.nic.in/Pdf/AdmitCard_Notice_20112026.pdf',
      officialApplicationUrl: 'https://www.jkssb.nic.in',
      advertisementNo: 'No. JKSSB-COE0EXAM (UT)/6/2026-03 (7990247) | Advt 02/2024 Item 07',
      recruitmentYear: '2024',
      verifiedOpeningDate: '26/11/2026',
      verifiedClosingDate: '29/11/2026',
      sourceHistory: [
        'Official JKSSB 2-page PDF AdmitCard_Notice_20112026.pdf (dated 20/11/2026) verified directly on 21/11/2026.'
      ]
    }
  },
  {
    id: 'jkssb-advt-04-of-2026-fresh-application-dates',
    title: 'JKSSB Advt 04 of 2026 Fresh Online Form Dates',
    category: 'jkssb',
    org: 'JKSSB',
    department: 'Agriculture Production, Home, GAD, Higher Education, Industries & Commerce, ARI & Trainings, Law Justice & Parliamentary Affairs (J&K)',
    postType: 'Job',
    noticeType: 'recruitment',
    stage: 'recruitment',
    status: 'Open',
    publicationStatus: 'published',
    isNew: true,
    postDate: '19/11/2026',
    documentDate: '15/12/2026',
    startDate: '16/12/2026',
    lastDate: '14/01/2027',
    closingTime: '23:59 IST',
    feeDeadline: '14/01/2027 (23:59 IST)',
    advertisementNo: 'No. JKSSB-PLAN/17/2025-06 (E-7817791) | Advertisement Notification No. 04 of 2026 (Dated: 25.05.2026)',
    recruitmentYear: '2026',
    shortInfo: 'JKSSB online application and fee submission for 130 posts under Advertisement Notification No. 04 of 2026 (dated 25/05/2026) are open from 16/12/2026 (12:00 AM) to 14/01/2027 (11:59 PM), per Instructions Notice dated 15/12/2026.',
    ageLimit: 'Not stated in the notice',
    eligibility: 'Valid J&K UT Domicile Certificate and post-wise eligibility as per original JKSSB Advertisement Notification No. 04 of 2026 dated 25/05/2026.',
    totalPosts: '130 Posts',
    officialLink: 'https://jkssb.nic.in/Pdf/Instructions_Notice_04OF2026_15122026.pdf',
    officialNotificationUrl: 'https://jkssb.nic.in/Pdf/Notice_04OF2026_19112026.pdf',
    officialApplicationUrl: 'https://www.jkssb.nic.in',
    fees: {
      genObc: 'Not stated in the notice',
      scSt: 'Not stated in the notice'
    },
    howToApply: [
      'Visit the official JKSSB online application portal at www.jkssb.nic.in between 16/12/2026 (12:00 AM) and 14/01/2027 (11:59 PM).',
      'Submit the online application form and pay the applicable fee online before 14/01/2027 (11:59 PM) per Notice No. JKSSB-PLAN/17/2025-06 (E-7817791) and Instructions Notice dated 15/12/2026.'
    ],
    documentsRequired: [
      'Valid J&K UT Domicile Certificate and documents per original Advertisement Notification No. 04 of 2026 dated 25/05/2026'
    ],
    selectionProcess: [
      'Not stated in the notice (issued in continuation of Office Notice No. JKSSB-PLAN/6/2026-06 (E-7906336) dated 19/06/2026).'
    ],
    faq: [
      {
        question: 'What are the fresh online application dates for JKSSB Advt No. 04 of 2026?',
        answer: 'Online application forms and online fee submission for the 130 advertised posts under JKSSB Advertisement Notification No. 04 of 2026 run from 16/12/2026 (12:00 AM) to 14/01/2027 (11:59 PM).'
      }
    ],
    updatedAt: '21/12/2026',
    verificationStatus: 'verified',
    verification: {
      status: 'verified',
      verificationStatus: 'verified',
      verifiedAt: '21/12/2026',
      lastVerified: '21/12/2026',
      officialNotificationUrl: 'https://jkssb.nic.in/Pdf/Notice_04OF2026_19112026.pdf',
      amendmentUrls: [
        'https://jkssb.nic.in/Pdf/Instructions_Notice_04OF2026_15122026.pdf'
      ],
      officialApplicationUrl: 'https://www.jkssb.nic.in',
      advertisementNo: 'No. JKSSB-PLAN/17/2025-06 (E-7817791) | Advt 04/2026',
      recruitmentYear: '2026',
      verifiedOpeningDate: '16/12/2026',
      verifiedClosingDate: '14/01/2027',
      closingTime: '23:59 IST',
      sourceHistory: [
        'Official JKSSB 2-page PDF Notice_04OF2026_19112026.pdf (dated 19/11/2026) verified directly on 21/11/2026.',
        'Official JKSSB PDF Instructions_Notice_04OF2026_15122026.pdf (dated 15/12/2026) verified directly on 21/12/2026: confirmed 130 posts open 16.12.2026 (12:00 AM) to 14.01.2027 (11:59 PM).'
      ]
    }
  },
  {
    id: 'ibps-crp-po-mt-xvi-main-exam-result-2026',
    title: 'IBPS CRP PO/MT-XVI Online Main Exam Result 2026',
    category: 'banking_jobs',
    org: 'IBPS',
    department: 'Institute of Banking Personnel Selection (Participating Banks)',
    postType: 'Result',
    noticeType: 'result',
    stage: 'result',
    status: 'Closed',
    publicationStatus: 'published',
    isNew: true,
    postDate: '20/11/2026',
    documentDate: '20/11/2026',
    startDate: '20/11/2026',
    lastDate: '27/11/2026',
    advertisementNo: 'CRP PO/MT-XVI',
    recruitmentYear: '2026',
    shortInfo: 'IBPS activated the Result Status of the Online Main Examination for CRP PO/MT-XVI on 20/11/2026; candidates can log in with Registration/Roll No and Password/DOB until 27/11/2026.',
    ageLimit: 'Not stated in the notice',
    eligibility: 'Candidates who appeared in the Online Main Examination under IBPS Common Recruitment Process for Probationary Officers / Management Trainees (CRP PO/MT-XVI).',
    totalPosts: 'Not stated in the notice',
    officialLink: 'https://www.ibps.in/index.php/management-trainees-xvi/',
    officialNotificationUrl: 'https://www.ibps.in/index.php/management-trainees-xvi/',
    officialApplicationUrl: 'https://ibpsreg.ibps.in/crppoxvijun26/fresta_nov26/login.php?appid=faa539a0e8fbd226743a6f2df8768c59',
    fees: {
      genObc: 'Not stated in the notice',
      scSt: 'Not stated in the notice'
    },
    howToApply: [
      'Open the official IBPS CRP PO/MT-XVI Main Exam Result login portal at https://ibpsreg.ibps.in/crppoxvijun26/fresta_nov26/login.php?appid=faa539a0e8fbd226743a6f2df8768c59 (or navigate via www.ibps.in -> CRP PO/MTs-XVI).',
      'Enter your Registration No / Roll No, Password / DOB (DD-MM-YY), and captcha code to check your Online Main Examination result status before 27/11/2026.'
    ],
    documentsRequired: [
      'IBPS Registration No or Roll No',
      'Password or Date of Birth in DD-MM-YY format'
    ],
    selectionProcess: [
      'Result Status of Online Main Examination commenced on 20/11/2026 and closes on 27/11/2026 (related notice: job-ibps-po-2026).'
    ],
    faq: [
      {
        question: 'Until when is the IBPS CRP PO/MT-XVI Online Main Exam Result 2026 link active?',
        answer: 'According to the official IBPS result portal, result viewing commenced on 20/11/2026 and closes on 27/11/2026.'
      }
    ],
    updatedAt: '21/11/2026',
    verificationStatus: 'verified',
    verification: {
      status: 'verified',
      verificationStatus: 'verified',
      verifiedAt: '21/11/2026',
      lastVerified: '21/11/2026',
      officialNotificationUrl: 'https://www.ibps.in/index.php/management-trainees-xvi/',
      officialApplicationUrl: 'https://ibpsreg.ibps.in/crppoxvijun26/fresta_nov26/login.php?appid=faa539a0e8fbd226743a6f2df8768c59',
      advertisementNo: 'CRP PO/MT-XVI',
      recruitmentYear: '2026',
      verifiedOpeningDate: '20/11/2026',
      verifiedClosingDate: '27/11/2026',
      sourceHistory: [
        'Official IBPS CRP Updates page & live result login portal verified HTTP 200 on 21/11/2026. Related notice: job-ibps-po-2026.'
      ]
    }
  },
  {
    id: 'cus-ug-5th-sem-cbcs-backlog-datesheet-2026',
    title: 'CUS UG 5th Sem (CBCS) Backlog Date Sheet 2026',
    category: 'cluster_univ',
    org: 'Cluster University of Srinagar',
    department: 'Controller of Examinations, Cluster University Srinagar',
    postType: 'Exam Form',
    noticeType: 'date_sheet',
    stage: 'date_sheet',
    status: 'Open',
    publicationStatus: 'published',
    isNew: true,
    postDate: '20/11/2026',
    documentDate: '20/11/2026',
    startDate: '28/11/2026',
    lastDate: '17/12/2026',
    eventDate: '28/11/2026 to 17/12/2026 (11:00 AM)',
    eventLabel: 'UG 5th Sem (CBCS) Backlog Examinations',
    advertisementNo: 'No : CUS/Exam/DS/UG/5th CBCS/26/1872-81',
    recruitmentYear: '2026',
    shortInfo: 'Cluster University Srinagar released the Date Sheet for Backlog Candidates of UG 5th Semester (CBCS), Batch 2017–2021 (Session-2026); exams run from 28/11/2026 to 17/12/2026 at 11:00 AM.',
    ageLimit: 'Not stated in the notice',
    eligibility: 'Backlog candidates of UG 5th Semester (CBCS), Batch 2017–2021 (Session-2026) across Arts/Social Science, Science, Commerce, Home Science, and Generic Electives.',
    totalPosts: 'Not stated in the notice',
    officialLink: 'https://www.cusrinagar.edu.in/FolderManager/Notification/288069882b0c4d2c8156327ff4c3181f.pdf',
    officialNotificationUrl: 'https://www.cusrinagar.edu.in/FolderManager/Notification/288069882b0c4d2c8156327ff4c3181f.pdf',
    officialApplicationUrl: 'https://www.cusrinagar.edu.in',
    fees: {
      genObc: 'Not stated in the notice',
      scSt: 'Not stated in the notice'
    },
    howToApply: [
      'Download the official Date Sheet PDF from www.cusrinagar.edu.in and check your paper dates: 28/11/2026, 02/12/2026, 07/12/2026, 10/12/2026, 15/12/2026, and 17/12/2026 (Generic Electives) at 11:00 AM.',
      'Download your Admit Card via Student Login on www.cusrinagar.edu.in once the separate Centre Notice is issued.'
    ],
    documentsRequired: [
      'Downloaded CUS Admit Card via Student Login (after separate Centre Notice is published on www.cusrinagar.edu.in)',
      'Valid Identity Card on every examination day'
    ],
    selectionProcess: [
      'Written examinations at 11:00 AM on 28/11/2026, 02/12/2026, 07/12/2026, 10/12/2026, 15/12/2026, and 17/12/2026 (Generic Electives).'
    ],
    faq: [
      {
        question: 'When are the CUS UG 5th Semester (CBCS) Backlog exams scheduled?',
        answer: 'Examinations begin on 28/11/2026 and conclude with Generic Electives on 17/12/2026, with examination timing fixed at 11:00 AM.'
      }
    ],
    updatedAt: '21/11/2026',
    verificationStatus: 'verified',
    verification: {
      status: 'verified',
      verificationStatus: 'verified',
      verifiedAt: '21/11/2026',
      lastVerified: '21/11/2026',
      officialNotificationUrl: 'https://www.cusrinagar.edu.in/FolderManager/Notification/288069882b0c4d2c8156327ff4c3181f.pdf',
      officialApplicationUrl: 'https://www.cusrinagar.edu.in',
      advertisementNo: 'No : CUS/Exam/DS/UG/5th CBCS/26/1872-81',
      recruitmentYear: '2026',
      verifiedOpeningDate: '28/11/2026',
      verifiedClosingDate: '17/12/2026',
      sourceHistory: [
        'Official CUS 1-page PDF 288069882b0c4d2c8156327ff4c3181f.pdf (dated 20/11/2026) verified directly on 21/11/2026.'
      ]
    }
  },
  {
    id: 'cus-ug-3rd-sem-cbcs-backlog-datesheet-2026',
    title: 'CUS UG 3rd Sem (CBCS) Backlog Date Sheet 2026',
    category: 'cluster_univ',
    org: 'Cluster University of Srinagar',
    department: 'Controller of Examinations, Cluster University Srinagar',
    postType: 'Exam Form',
    noticeType: 'date_sheet',
    stage: 'date_sheet',
    status: 'Open',
    publicationStatus: 'published',
    isNew: true,
    postDate: '19/11/2026',
    documentDate: '19/11/2026',
    startDate: '26/11/2026',
    lastDate: '16/12/2026',
    eventDate: '26/11/2026 to 16/12/2026 (11:00 AM)',
    eventLabel: 'UG 3rd Sem (CBCS) Backlog Examinations',
    advertisementNo: 'No : CUS/Exam/DS/UG/3rd CBCS/26/1861-71',
    recruitmentYear: '2026',
    shortInfo: 'Cluster University Srinagar issued the revised Date Sheet for Backlog Candidates of UG 3rd Semester (CBCS), Batch 2017–2021 (Session-2026); exams run from 26/11/2026 to 16/12/2026 at 11:00 AM (History moved from 05/12 to 16/12/2026).',
    ageLimit: 'Not stated in the notice',
    eligibility: 'Backlog candidates of UG 3rd Semester (CBCS), Batch 2017–2021 (Session-2026) across Arts/Social Science, Science, Commerce, and Home Science streams.',
    totalPosts: 'Not stated in the notice',
    officialLink: 'https://www.cusrinagar.edu.in/FolderManager/Notification/fed67c211adf45ab9312915e7a41e83a.pdf',
    officialNotificationUrl: 'https://www.cusrinagar.edu.in/FolderManager/Notification/fed67c211adf45ab9312915e7a41e83a.pdf',
    officialApplicationUrl: 'https://www.cusrinagar.edu.in',
    fees: {
      genObc: 'Not stated in the notice',
      scSt: 'Not stated in the notice'
    },
    howToApply: [
      'Check your paper dates in the revised official PDF: 26/11/2026, 01/12/2026, 05/12/2026, 09/12/2026, 14/12/2026, and 16/12/2026 (History moved to 16/12/2026) at 11:00 AM.',
      'Download your Admit Card via Student Login on www.cusrinagar.edu.in once the detailed Centre Notice is published separately.'
    ],
    documentsRequired: [
      'Downloaded CUS Admit Card via Student Login (after detailed Centre Notice release)',
      'Valid Identity Card on every examination day'
    ],
    selectionProcess: [
      'Written examinations at 11:00 AM on 26/11/2026, 01/12/2026, 05/12/2026, 09/12/2026, 14/12/2026, and 16/12/2026 (History: Modern India & Modern Kashmir shifted to 16/12/2026).'
    ],
    faq: [
      {
        question: 'What are the examination dates for CUS UG 3rd Semester (CBCS) Backlog Batch 2017–2021?',
        answer: 'Papers are scheduled on 26/11/2026, 01/12/2026, 05/12/2026, 09/12/2026, 14/12/2026, and 16/12/2026 at 11:00 AM. In the revised PDF, History (Modern India & Modern Kashmir) moved from 05/12/2026 to 16/12/2026.'
      }
    ],
    updatedAt: '21/11/2026',
    verificationStatus: 'verified',
    verification: {
      status: 'verified',
      verificationStatus: 'verified',
      verifiedAt: '21/11/2026',
      lastVerified: '21/11/2026',
      officialNotificationUrl: 'https://www.cusrinagar.edu.in/FolderManager/Notification/fed67c211adf45ab9312915e7a41e83a.pdf',
      officialApplicationUrl: 'https://www.cusrinagar.edu.in',
      advertisementNo: 'No : CUS/Exam/DS/UG/3rd CBCS/26/1861-71',
      recruitmentYear: '2026',
      verifiedOpeningDate: '26/11/2026',
      verifiedClosingDate: '16/12/2026',
      sourceHistory: [
        'Official CUS PDF 0f83fc0ffd3f46b3b42a39adad819bff.pdf verified on 19/11/2026.',
        'Updated to revised CUS PDF fed67c211adf45ab9312915e7a41e83a.pdf on 21/11/2026 (History moved from 05/12/2026 to 16/12/2026).'
      ]
    }
  },
  // 📰 DAILY OFFICIAL UPDATE VERIFIED 16/11/2026 IST (Approved & Published)
  {
    id: 'jkssb-accounts-assistant-finance-answer-key-2026',
    status: 'Closed',
    title: 'JKSSB Accounts Assistant Answer Key Notice 2026',
    category: 'jkssb',
    org: 'JKSSB',
    department: 'Finance Department, Government of Jammu & Kashmir',
    postType: 'Answer Key',
    noticeType: 'objection_window',
    stage: 'objection_window',
    publicationStatus: 'published',
    isNew: false,
    postDate: '15/11/2026',
    documentDate: '15/11/2026',
    startDate: '16/11/2026',
    lastDate: '18/11/2026',
    closingTime: '17:00 IST',
    advertisementNo: 'JKSSB-COE0EXAM(UT)/27/2026-03 (7987676) | Advt No. 10 of 2025 (Item No. 271)',
    recruitmentYear: '2025',
    shortInfo: 'JKSSB released the Provisional Answer Key (Series A-D) for Accounts Assistant (Finance) OMR exam held 15/11/2026; offline objections open from 16/11/2026.',
    ageLimit: 'Not stated in the notice',
    eligibility: 'Candidates who appeared in the OMR Based Written Examination for Accounts Assistant (Finance Dept), Advt No. 10 of 2025 (Item No. 271) on 15/11/2026.',
    totalPosts: 'Not stated in the notice',
    officialLink: 'https://jkssb.nic.in/Pdf/PROV_ANSKEY_FAA_15112026.pdf',
    officialNotificationUrl: 'https://jkssb.nic.in/Pdf/PROV_ANSKEY_FAA_15112026.pdf',
    officialApplicationUrl: 'https://jkssb.nic.in/WhatsNew.html',
    fees: {
      genObc: '₹200/- per question (Demand Draft in favour of Accounts Officer, JKSSB; refundable if genuine/correct)',
      scSt: '₹200/- per question (No category exemption stated in the notice)'
    },
    paymentInstructions: '₹200/- per question via Demand Draft in favour of Accounts Officer, J&K Services Selection Board, submitted offline with Annexure B proforma and hard-copy proof.',
    documentsRequired: [
      'Filled Objection Proforma (Annexure B — separate page for each question)',
      'Hard copies of documentary proof / evidence substantiating the objection',
      'Demand Draft of ₹200/- per question in favour of Accounts Officer, JKSSB',
      'Candidate bank account details (16-digit account number & IFSC) for refund processing'
    ],
    selectionProcess: [
      'OMR Based Written Examination conducted on 15/11/2026 (120 questions across Series A, B, C, D).',
      'Offline objection submission at JKSSB Jammu (Muthi, Akhnoor Road) or Srinagar (Zamzam Building, Rambagh) for 3 working days from 16/11/2026 (11:00 AM to 05:00 PM).',
      'Final revision of Answer Key for all candidates upon Board verification of valid objections.'
    ],
    faq: [
      {
        question: 'How can candidates challenge the JKSSB Accounts Assistant (Finance) Provisional Answer Key 2026?',
        answer: 'Objections can be submitted in offline mode only at the JKSSB offices in Muthi, Akhnoor Road, Jammu or Zamzam Building, Rambagh, Srinagar during three working days starting from 16/11/2026 between 11:00 AM and 05:00 PM.'
      },
      {
        question: 'What is the objection fee per question?',
        answer: 'Candidates must attach a Demand Draft of ₹200/- per question in favour of the Accounts Officer, J&K Services Selection Board, which is refundable if the objection is found genuine/correct.'
      }
    ],
    verificationStatus: 'verified',
    verification: {
      status: 'verified',
      verificationStatus: 'verified',
      verifiedAt: '16/11/2026',
      lastVerified: '16/11/2026',
      officialNotificationUrl: 'https://jkssb.nic.in/Pdf/PROV_ANSKEY_FAA_15112026.pdf',
      officialApplicationUrl: 'https://jkssb.nic.in/WhatsNew.html',
      advertisementNo: 'JKSSB-COE0EXAM(UT)/27/2026-03 (7987676) | Advt No. 10 of 2025',
      recruitmentYear: '2025',
      verifiedOpeningDate: '16/11/2026',
      verifiedClosingDate: '18/11/2026',
      closingTime: '17:00 IST',
      sourceHistory: [
        'Official JKSSB notice PROV_ANSKEY_FAA_15112026.pdf (dated 15/11/2026) verified on 16/11/2026.'
      ]
    }
  },
  {
    id: 'jkssb-head-assistant-home-final-selection-2026',
    title: 'JKSSB Head Assistant Final Selection List 2026',
    category: 'jkssb',
    org: 'JKSSB',
    department: 'Home Department, Government of Jammu & Kashmir',
    postType: 'Result',
    noticeType: 'result',
    stage: 'result',
    publicationStatus: 'published',
    isNew: true,
    postDate: '16/11/2026',
    documentDate: '12/11/2026',
    startDate: '16/11/2026',
    lastDate: 'Informational',
    advertisementNo: 'Notification No. 36-Selection of 2026 | JKSSB-Scry/23/2025-03 (E-7731861) | Advt 06/2020 Item 214',
    recruitmentYear: '2020',
    shortInfo: 'JKSSB uploaded the Final Selection List (Notification 36-Selection of 2026) for 01 Head Assistant post (Home Dept, District Reasi) under Advt 06/2020.',
    ageLimit: 'Not stated in the notice',
    eligibility: 'Deemed Graduate from Defence Services / recognized University; retired JCO or equivalent rank from Navy/Air Force; preferably knowledge of Accounts; exemplary character per discharge book; qualified entrance test.',
    totalPosts: '01 Post (District Reasi: OM 01)',
    officialLink: 'https://jkssb.nic.in/Pdf/Final_Selection_list_HA_16112026.pdf',
    officialNotificationUrl: 'https://jkssb.nic.in/Pdf/Final_Selection_list_HA_16112026.pdf',
    officialApplicationUrl: 'https://jkssb.nic.in/WhatsNew.html',
    fees: {
      genObc: 'Not stated in the notice',
      scSt: 'Not stated in the notice'
    },
    documentsRequired: [
      'Original certificates and self-declaration already submitted during DV (formal recommendation forwarded separately to Home Department)'
    ],
    selectionProcess: [
      'OMR based written examination held on 02/02/2025; result/score-sheet notified on 15/04/2025.',
      'Document Verification conducted on 07/05/2025 and supplementary DV on 17/06/2025.',
      'Provisional Selection List notified on 05/06/2026; Final Selection List approved in 364th Board meeting on 16/09/2026 and notified on 12/11/2026 (uploaded 16/11/2026).'
    ],
    faq: [
      {
        question: 'How many candidates were selected for JKSSB Head Assistant (Advt 06/2020 Item 214)?',
        answer: 'One candidate (Roll No. 2130001, Score 64.50) was selected under the Open Merit (OM) category for District Cadre Reasi. The OM Waiting List remained unfilled due to non-availability of a suitable candidate.'
      }
    ],
    verificationStatus: 'verified',
    verification: {
      status: 'verified',
      verificationStatus: 'verified',
      verifiedAt: '16/11/2026',
      lastVerified: '16/11/2026',
      officialNotificationUrl: 'https://jkssb.nic.in/Pdf/Final_Selection_list_HA_16112026.pdf',
      officialApplicationUrl: 'https://jkssb.nic.in/WhatsNew.html',
      advertisementNo: 'Notification No. 36-Selection of 2026 | Advt 06/2020 Item 214',
      recruitmentYear: '2020',
      sourceHistory: [
        'Official JKSSB scanned PDF Final_Selection_list_HA_16112026.pdf (notified 12/11/2026, uploaded 16/11/2026) verified visually on 16/11/2026.'
      ]
    }
  },
  {
    id: 'jkssb-telephone-operator-final-selection-2026',
    title: 'JKSSB Telephone Operator Selection List 2026',
    category: 'jkssb',
    org: 'JKSSB',
    department: 'Estates Department, Government of Jammu & Kashmir',
    postType: 'Result',
    noticeType: 'result',
    stage: 'result',
    publicationStatus: 'published',
    isNew: true,
    postDate: '16/11/2026',
    documentDate: '12/11/2026',
    startDate: '16/11/2026',
    lastDate: 'Informational',
    advertisementNo: 'Notification No. 38-Selection of 2026 | JKSSB-Scry/22/2025-06 (E-7731805) | Advt 04/2022 Item 130',
    recruitmentYear: '2022',
    shortInfo: 'JKSSB uploaded the Final Selection List (Notification 38-Selection of 2026) for 03 Telephone Operator posts in Estates Department under Advt 04 of 2022.',
    ageLimit: 'Not stated in the notice',
    eligibility: 'Matric with ITI/diploma in electronics and communication trade.',
    totalPosts: '03 Posts (UT Cadre: OM 02, SC 01)',
    officialLink: 'https://jkssb.nic.in/Pdf/Final_Selection_list_TelephoneOperator_16112026.pdf',
    officialNotificationUrl: 'https://jkssb.nic.in/Pdf/Final_Selection_list_TelephoneOperator_16112026.pdf',
    officialApplicationUrl: 'https://jkssb.nic.in/WhatsNew.html',
    fees: {
      genObc: 'Not stated in the notice',
      scSt: 'Not stated in the notice'
    },
    documentsRequired: [
      'Verification of original certificates by Indenting Department (Estates Department) upon formal recommendation'
    ],
    selectionProcess: [
      'OMR based written examination held on 02/03/2025; result declared on 14/05/2025.',
      'Document Verification held on 04/06/2025 and supplementary DV from 24/06/2025 to 25/06/2025.',
      'Provisional Selection List notified on 26/05/2026; Final Selection List approved in 364th Board meeting on 16/09/2026 and notified on 12/11/2026 (uploaded 16/11/2026).'
    ],
    faq: [
      {
        question: 'How many vacancies are covered in the JKSSB Telephone Operator Final Selection List 2026?',
        answer: 'Three UT Cadre posts (02 Open Merit and 01 SC) in the Estates Department under Advt No. 04 of 2022 (Item No. 130) are covered, with all 3 candidates selected in Annexure-A.'
      }
    ],
    verificationStatus: 'verified',
    verification: {
      status: 'verified',
      verificationStatus: 'verified',
      verifiedAt: '16/11/2026',
      lastVerified: '16/11/2026',
      officialNotificationUrl: 'https://jkssb.nic.in/Pdf/Final_Selection_list_TelephoneOperator_16112026.pdf',
      officialApplicationUrl: 'https://jkssb.nic.in/WhatsNew.html',
      advertisementNo: 'Notification No. 38-Selection of 2026 | Advt 04/2022 Item 130',
      recruitmentYear: '2022',
      sourceHistory: [
        'Official JKSSB scanned PDF Final_Selection_list_TelephoneOperator_16112026.pdf (notified 12/11/2026, uploaded 16/11/2026) verified visually on 16/11/2026.'
      ]
    }
  },
  {
    id: 'jkssb-screen-technician-final-selection-2026',
    title: 'JKSSB Screen Technician Selection List 2026',
    category: 'jkssb',
    org: 'JKSSB',
    department: 'Health & Medical Education Department, Government of Jammu & Kashmir',
    postType: 'Result',
    noticeType: 'result',
    stage: 'result',
    publicationStatus: 'published',
    isNew: true,
    postDate: '16/11/2026',
    documentDate: '12/11/2026',
    startDate: '16/11/2026',
    lastDate: 'Informational',
    advertisementNo: 'Notification No. 37-Selection of 2026 | JKSSB-Scry/21/2025-03 (E-7731566) | Advt 02/2021 Item 309',
    recruitmentYear: '2021',
    shortInfo: 'JKSSB issued the Final Selection List (Notification 37-Selection of 2026) for 01 Screen Technician post (H&ME Dept, Div. Jammu) under Advt 02 of 2021.',
    ageLimit: 'Not stated in the notice',
    eligibility: 'Matric (as per SRO-20).',
    totalPosts: '01 Post (Div. Jammu: OM 01)',
    officialLink: 'https://jkssb.nic.in/Pdf/Final_Selection_list_ScreenTechnician_16112026.pdf',
    officialNotificationUrl: 'https://jkssb.nic.in/Pdf/Final_Selection_list_ScreenTechnician_16112026.pdf',
    officialApplicationUrl: 'https://jkssb.nic.in/WhatsNew.html',
    fees: {
      genObc: 'Not stated in the notice',
      scSt: 'Not stated in the notice'
    },
    documentsRequired: [
      'Original Matric/qualification certificates subject to verification by Health & Medical Education Department'
    ],
    selectionProcess: [
      'OMR based written examination held on 09/02/2025; result declared on 18/04/2025.',
      'Document Verification held on 08/05/2025 and supplementary DV w.e.f. 19/06/2025.',
      'Provisional Selection List notified on 04/12/2025; Final Selection List approved on 16/09/2026 and notified on 12/11/2026 (uploaded 16/11/2026).'
    ],
    faq: [
      {
        question: 'Does Notification No. 37-Selection of 2026 include a waiting list for Screen Technician?',
        answer: 'Yes, Annexure-A lists 01 selected candidate under OM (Roll No. 1320289, Score 74.00) and 01 candidate in the OM Waiting List (Roll No. 1400051, Score 73.75).'
      }
    ],
    verificationStatus: 'verified',
    verification: {
      status: 'verified',
      verificationStatus: 'verified',
      verifiedAt: '16/11/2026',
      lastVerified: '16/11/2026',
      officialNotificationUrl: 'https://jkssb.nic.in/Pdf/Final_Selection_list_ScreenTechnician_16112026.pdf',
      officialApplicationUrl: 'https://jkssb.nic.in/WhatsNew.html',
      advertisementNo: 'Notification No. 37-Selection of 2026 | Advt 02/2021 Item 309',
      recruitmentYear: '2021',
      sourceHistory: [
        'Official JKSSB scanned PDF Final_Selection_list_ScreenTechnician_16112026.pdf (notified 12/11/2026, uploaded 16/11/2026) verified visually on 16/11/2026.'
      ]
    }
  },
  {
    id: 'ssc-cpo-si-2026-paper1-city-admit-card',
    title: 'SSC SI CPO 2026 Paper-I City & Admit Card',
    category: 'ssc_jobs',
    org: 'SSC',
    department: 'Staff Selection Commission (SSC)',
    postType: 'Exam Notice',
    noticeType: 'date_sheet',
    stage: 'examination',
    editorialReviewRequired: true,
    publicationStatus: 'published',
    isNew: true,
    postDate: '13/11/2026',
    documentDate: '13/11/2026',
    startDate: '23/11/2026',
    lastDate: '28/11/2026',
    advertisementNo: 'Not stated in the notice (SI in Delhi Police and CAPFs Exam, 2026 Paper-I)',
    recruitmentYear: '2026',
    shortInfo: 'SSC Paper-I city status is live for SI Delhi Police & CAPFs Exam 2026 (23–28 Nov); affected candidates must upload Class 10 marksheet before 20 Nov.',
    ageLimit: 'Not stated in the notice',
    eligibility: 'Candidates scheduled for Paper-I of Sub-Inspector in Delhi Police and CAPFs Examination, 2026. ~21,000 candidates with matriculation discrepancies must upload Class 10 marksheet before 20/11/2026.',
    totalPosts: 'Not stated in the notice',
    officialLink: 'https://ssc.gov.in/api/attachment/uploads/masterData/NoticeBoards/City%20live%20CPO%20Exam%20notice_13112026.pdf',
    officialNotificationUrl: 'https://ssc.gov.in/api/attachment/uploads/masterData/NoticeBoards/City%20live%20CPO%20Exam%20notice_13112026.pdf',
    officialApplicationUrl: 'https://ssc.gov.in/',
    fees: {
      genObc: 'Not stated in the notice',
      scSt: 'Not stated in the notice'
    },
    documentsRequired: [
      'SSC Candidate Portal Login credentials (ssc.gov.in)',
      'Class 10 marksheet copy (mandatory upload before 20/11/2026 for ~21,000 candidates with matriculation discrepancies)',
      'Printed Admission Certificate (available 2-3 days prior to exam date)'
    ],
    selectionProcess: [
      'Log in at https://ssc.gov.in/ to view Paper-I Examination City details.',
      'Affected candidates (~21,000) with matriculation discrepancies must upload their Class 10 marksheet via City Live / Admit Card Status page before 20/11/2026.',
      'Download Admission Certificate 2–3 days before respective exam date (Paper-I scheduled 23/11/2026 to 28/11/2026).'
    ],
    faq: [
      {
        question: 'When will SSC SI CPO 2026 Paper-I Admit Card be available?',
        answer: 'According to the SSC notice dated 13/11/2026, Paper-I is scheduled from 23 to 28 November 2026 and the Admission Certificate will tentatively be available 2–3 days prior to each candidate’s exam date.'
      },
      {
        question: 'Who needs to upload the Class 10 marksheet before 20 November 2026?',
        answer: 'Approximately 21,000 candidates whose matriculation qualification details showed discrepancies have been provisionally permitted to appear and must upload their Class 10 marksheet on ssc.gov.in before 20/11/2026.'
      }
    ],
    status: 'Closed',
    verificationStatus: 'verified',
    verification: {
      status: 'verified',
      verificationStatus: 'verified',
      verifiedAt: '16/11/2026',
      lastVerified: '16/11/2026',
      officialNotificationUrl: 'https://ssc.gov.in/api/attachment/uploads/masterData/NoticeBoards/City%20live%20CPO%20Exam%20notice_13112026.pdf',
      officialApplicationUrl: 'https://ssc.gov.in/',
      recruitmentYear: '2026',
      verifiedOpeningDate: '23/11/2026',
      verifiedClosingDate: '28/11/2026',
      sourceHistory: [
        'Official SSC notice City live CPO Exam notice_13112026.pdf (dated 13/11/2026) verified on 16/11/2026.'
      ]
    }
  },
  {
    id: 'cus-result-472-ug-4th-sem-backlog-2026',
    title: 'CUS Result 472: UG 4th Sem Backlog (2022-23)',
    category: 'cluster_univ',
    org: 'Cluster University Srinagar',
    department: 'Office of the Controller of Examinations, Cluster University Srinagar',
    postType: 'Result',
    noticeType: 'result',
    stage: 'result',
    publicationStatus: 'published',
    isNew: true,
    postDate: '16/11/2026',
    documentDate: '16/11/2026',
    startDate: '16/11/2026',
    lastDate: 'Informational',
    advertisementNo: 'Result Notification No. 472 | CUS/Result/1/IV/472/26',
    recruitmentYear: '2026',
    session: 'Batches 2022–2023 (FYUP NEP-2020)',
    shortInfo: 'Cluster University Srinagar declared Result Notification No. 472 (dated 16/11/2026) for UG 4th Semester Backlog Batches 2022–2023 under FYUP NEP-2020.',
    ageLimit: 'Not stated in the notice',
    eligibility: 'Candidates of backlog batches 2022–2023 of U.G. 4th Semester under FYUP of NEP–2020.',
    totalPosts: 'Not stated in the notice',
    officialLink: 'https://www.cusrinagar.edu.in/foldermanager/notification/f7c522d047b94ca1b28cb591f0e46d4a.pdf',
    officialNotificationUrl: 'https://www.cusrinagar.edu.in/foldermanager/notification/f7c522d047b94ca1b28cb591f0e46d4a.pdf',
    officialApplicationUrl: 'https://www.cusrinagar.edu.in/',
    fees: {
      genObc: 'Not stated in the notice',
      scSt: 'Not stated in the notice'
    },
    documentsRequired: [
      'University Registration / Roll Number to check result at www.cusrinagar.edu.in',
      'For LO or NA status rectification: Report to the university within 15 days of publication'
    ],
    selectionProcess: [
      'Check Result Notification No. 472 (CUS/Result/1/IV/472/26) on www.cusrinagar.edu.in.',
      'Students with LO or NA status not updated within 15 days must report to the university for rectification.',
      'No representation is entertained after 1 year from the date of the result notification.'
    ],
    faq: [
      {
        question: 'What should students with LO or NA status in CUS Result 472 do?',
        answer: 'Students whose results show LO or NA and are not updated within 15 days of publication (16/11/2026) must report to Cluster University Srinagar for rectification.'
      }
    ],
    verificationStatus: 'verified',
    verification: {
      status: 'verified',
      verificationStatus: 'verified',
      verifiedAt: '16/11/2026',
      lastVerified: '16/11/2026',
      officialNotificationUrl: 'https://www.cusrinagar.edu.in/foldermanager/notification/f7c522d047b94ca1b28cb591f0e46d4a.pdf',
      officialApplicationUrl: 'https://www.cusrinagar.edu.in/',
      advertisementNo: 'Result Notification No. 472 | CUS/Result/1/IV/472/26',
      recruitmentYear: '2026',
      sourceHistory: [
        'Official Cluster University Srinagar PDF f7c522d047b94ca1b28cb591f0e46d4a.pdf (dated 16/11/2026) verified on 16/11/2026.'
      ]
    }
  },
  {
    id: 'ignou-piu-consultants-recruitment-2026',
    title: 'IGNOU PIU Contractual Consultants Recruitment 2026 (Offline)',
    category: 'jobs',
    section: 'jobs',
    org: 'IGNOU',
    department: 'Public Information Unit (PIU), Administration Division, IGNOU, New Delhi',
    postType: 'Job',
    noticeType: 'recruitment',
    stage: 'recruitment',
    applicationMode: 'offline',
    publicationStatus: 'published',
    isNew: true,
    postDate: '16/11/2026',
    startDate: '16/11/2026',
    lastDate: '11/12/2026',
    advertisementNo: 'Not stated in the notice',
    recruitmentYear: '2026',
    shortInfo: 'Indira Gandhi National Open University (IGNOU) has invited offline applications (by post / physical submission) on or before 11/12/2026 for 03 full-time contractual Consultants in the Public Information Unit (PIU), New Delhi. Remuneration is Rs. 40,000–60,000/- per month as decided by the Selection Committee.',
    summary: 'Indira Gandhi National Open University (IGNOU), Maidan Garhi, New Delhi, has invited offline applications for engaging 03 full-time Consultants purely on a contractual basis in the Public Information Unit (PIU): Consultant – Photography & Digital Content Creation (01), Consultant – Social Media & Communication (01), and Consultant – Journalism (01). Initial engagement is for 6 months, extendable on performance up to a maximum period of 2 years or attaining the age of 70 years, whichever is earlier. Completed applications in the prescribed format (Pages 4–6 of Job-AD.pdf) with self-attested testimonials must reach the Deputy Registrar, Recruitment Cell, Administration Division, Block-7, Room No. 13, IGNOU, Maidan Garhi, New Delhi – 110068 on or before 11 December 2026.',
    ageLimit: 'Engagement for up to 2 years or until attaining age of 70 years, whichever is earlier (age to be calculated as on 11/12/2026).',
    eligibility: 'Photography & Digital Content Creation: PG Diploma in Photography or Master’s Degree in Mass Communication / Journalism or related field from a recognised University/Institution with DSLR/mirrorless, certified drone, lighting, photo/video editing, AI tools, and Reels/Shorts experience; Social Media & Communication: PG Diploma in Advertising & Public Relations or Master’s Degree in Mass Communication / Convergent Journalism / New Media / Corporate Communication / Media Business Studies / Brand Management / MBA / Marketing or related field with social media management, analytics, SEO, Meta Ads Manager, LinkedIn Campaign Manager, and AI content skills; Journalism: PG Diploma in Journalism or Master’s Degree in Mass Communication / Journalism or related field with English/Hindi communication, copyediting, Canva, and AI-assisted content skills.',
    totalPosts: '03 Posts (Photography & Digital Content Creation: 01 | Social Media & Communication: 01 | Journalism: 01)',
    officialLink: 'https://www.ignou.ac.in/viewFile/AD/notification/Job-AD.pdf',
    officialUrl: 'https://www.ignou.ac.in/viewFile/AD/notification/Job-AD.pdf',
    officialNotificationUrl: 'https://www.ignou.ac.in/viewFile/AD/notification/Job-AD.pdf',
    officialApplicationUrl: 'https://www.ignou.ac.in/viewFile/AD/notification/Job-AD.pdf',
    postalAddress: 'Deputy Registrar, Recruitment Cell, Administration Division, Block-7, Room No. 13, IGNOU, Maidan Garhi, New Delhi – 110068',
    envelopeSuperscription: 'APPLICATION FOR THE ENGAGEMENT OF CONSULTANT (FULL-TIME) FOR PUBLIC INFORMATION (PIU), IGNOU',
    fees: {
      genObc: 'Not stated in the notice',
      scSt: 'Not stated in the notice'
    },
    paymentInstructions: 'No application fee is mentioned in the official IGNOU notification (Job-AD.pdf).',
    departmentBreakdown: [
      {
        department: 'Public Information Unit (PIU), IGNOU New Delhi',
        postName: 'Consultant – Photography & Digital Content Creation',
        posts: 1,
        qualification: 'PG Diploma in Photography or Master’s Degree in Mass Communication / Journalism or related field from a recognised University/Institution + DSLR/mirrorless/certified drone/lighting, photo & video editing with AI tools, and Instagram Reels / YouTube Shorts / Facebook / LinkedIn formats.',
        fee: 'Rs. 40,000–60,000/- (decided by Selection Committee)'
      },
      {
        department: 'Public Information Unit (PIU), IGNOU New Delhi',
        postName: 'Consultant – Social Media & Communication',
        posts: 1,
        qualification: 'PG Diploma in Advertising & PR or Master’s Degree in Mass Communication, Convergent Journalism, New Media Communications, Corporate Communication, Media Business Studies, Brand Management, Business Administration, Marketing or related field + social media management, analytics, SEO, Meta Ads & LinkedIn Campaign Manager, English & working Hindi preferred.',
        fee: 'Rs. 40,000–60,000/- (decided by Selection Committee)'
      },
      {
        department: 'Public Information Unit (PIU), IGNOU New Delhi',
        postName: 'Consultant – Journalism',
        posts: 1,
        qualification: 'PG Diploma in Journalism or Master’s Degree in Mass Communication / Journalism or related field + strong English communication (working Hindi preferred), social media tools & Canva, copyediting university news reports, basic graphic design, and AI-assisted content creation.',
        fee: 'Rs. 40,000–60,000/- (decided by Selection Committee)'
      }
    ],
    documentsRequired: [
      'Duly filled and signed Application Form (Pages 4–5 of Job-AD.pdf downloaded from www.ignou.ac.in) with a recent passport-size photograph affixed',
      'Self-attested copies of all educational qualification certificates and marksheets',
      'Self-attested copies of Last Pay Certificate and Experience Certificates supporting claimed experience',
      'Signed Declaration of Vigilance / Criminal Proceedings (Page 6 of Job-AD.pdf)',
      'Completed List of Enclosures (Page 5 of the Application Form)'
    ],
    howToApply: [
      'Download the official notification and Application Format (Pages 4–6 of Job-AD.pdf) from www.ignou.ac.in.',
      'Fill in the Application Form completely, calculate your age as on 11/12/2026, affix a recent passport-size photograph, and sign both the application form and the Vigilance/Criminal Proceedings Declaration (Page 6).',
      'Attach self-attested copies of educational qualification marksheets/certificates, Last Pay Certificate, and Experience Certificates, and list them in the Enclosures section.',
      'Place the completed form and enclosures in an envelope superscribed in CAPITAL LETTERS on top: "APPLICATION FOR THE ENGAGEMENT OF CONSULTANT (FULL-TIME) FOR PUBLIC INFORMATION (PIU), IGNOU".',
      'Send the envelope by post or submit it physically to: Deputy Registrar, Recruitment Cell, Administration Division, Block-7, Room No. 13, IGNOU, Maidan Garhi, New Delhi – 110068 so that it reaches on or before 11 December 2026.'
    ],
    selectionProcess: [
      'Offline application scrutiny by IGNOU Recruitment Cell (applications received after 11/12/2026 will not be entertained).',
      'Interview / evaluation by the Selection Committee (No TA/DA is paid for appearing in the interview; monthly remuneration of Rs. 40,000–60,000/- is decided by the Selection Committee).',
      'Purely contractual full-time engagement initially for 6 months, extendable on performance up to a maximum of 2 years or up to attaining the age of 70 years, whichever is earlier (no claim for regular appointment).'
    ],
    faq: [
      {
        question: 'How do I apply for IGNOU PIU Contractual Consultants 2026 — is it online or offline?',
        answer: 'Applications are strictly offline. Download the prescribed Application Format (Pages 4–6 of Job-AD.pdf) from www.ignou.ac.in, attach self-attested documents and the signed Vigilance declaration, and send it to the Deputy Registrar, Recruitment Cell, Administration Division, Block-7, Room No. 13, IGNOU, Maidan Garhi, New Delhi – 110068 on or before 11 December 2026.'
      },
      {
        question: 'What must be written on the envelope for IGNOU PIU Consultant applications?',
        answer: 'The top of the envelope must be superscribed in CAPITAL LETTERS with: "APPLICATION FOR THE ENGAGEMENT OF CONSULTANT (FULL-TIME) FOR PUBLIC INFORMATION (PIU), IGNOU".'
      },
      {
        question: 'Is there any application fee mentioned in the IGNOU PIU Consultants notification?',
        answer: 'No application fee is stated in the official IGNOU notification (Job-AD.pdf). Applications must be submitted offline by post or physical submission only, and no online fee payment is required.'
      },
      {
        question: 'What is the remuneration, tenure, and TA/DA policy for IGNOU PIU Consultants?',
        answer: 'Remuneration is Rs. 40,000–60,000/- per month as decided by the Selection Committee. Engagement is full-time and purely contractual, initially for 6 months and extendable up to 2 years or attaining age 70 years, whichever is earlier. No TA/DA is paid for appearing in the interview.'
      }
    ],
    verificationStatus: 'verified',
    verification: {
      status: 'verified',
      verificationStatus: 'verified',
      verifiedAt: '19/11/2026',
      lastVerified: '19/11/2026',
      officialNotificationUrl: 'https://www.ignou.ac.in/viewFile/AD/notification/Job-AD.pdf',
      officialApplicationUrl: 'https://www.ignou.ac.in/viewFile/AD/notification/Job-AD.pdf',
      recruitmentYear: '2026',
      verifiedOpeningDate: '16/11/2026',
      verifiedClosingDate: '11/12/2026',
      sourceHistory: [
        'Official 6-page IGNOU Administration Division PDF (Job-AD.pdf) directly verified on 19/11/2026 (strictly offline by post; last date 11/12/2026; 3 PIU Consultant posts; no application fee stated).'
      ]
    }
  },
  {
    id: 'ibps-crp-po-mt-xv-reserve-list-2026',
    title: 'IBPS PO/MT-XV Reserve List Allotment 2026',
    category: 'banking_jobs',
    org: 'IBPS',
    department: 'Institute of Banking Personnel Selection (IBPS)',
    postType: 'Result',
    noticeType: 'result',
    stage: 'result',
    publicationStatus: 'published',
    isNew: true,
    postDate: '16/11/2026',
    documentDate: '16/11/2026',
    startDate: '16/11/2026',
    lastDate: '15/12/2026',
    advertisementNo: 'CRP PO/MT-XV (Vacancies of 2026-27)',
    recruitmentYear: '2026',
    shortInfo: 'IBPS issued the CRP PO/MT-XV Reserve List provisional allotment notice (16/11/2026) with category cut-offs; allotment list due by 15/12/2026.',
    ageLimit: 'Not stated in the notice',
    eligibility: 'Reserve List candidates under CRP PO/MT-XV (based on merit-cum-preference and actual vacancies provided by Participating Public Sector Banks).',
    totalPosts: 'Not stated in the notice (Cut-offs out of 100: OBC(NCL) 43.44, EWS 42.84, UR 45.31; SC/ST/PwBD marked NA)',
    officialLink: 'https://www.ibps.in/wp-content/uploads/PO_MT_XV_WEB_NOTICE_PHASE_3_non_printable.pdf',
    officialNotificationUrl: 'https://www.ibps.in/wp-content/uploads/PO_MT_XV_WEB_NOTICE_PHASE_3_non_printable.pdf',
    officialApplicationUrl: 'https://www.ibps.in/index.php/management-trainees-xv/',
    fees: {
      genObc: 'Not stated in the notice',
      scSt: 'Not stated in the notice'
    },
    selectionProcess: [
      'Provisional allotment from Reserve List done on 16/11/2026 based on merit-cum-preference (tie-breaker: senior in age by DOB).',
      'Individual intimation sent to registered email and mobile number; full list to be displayed on www.ibps.in on or before 15/12/2026.',
      'Offer of appointment and document/biometric verification to be issued in due course by the respective allotted Participating Bank.'
    ],
    faq: [
      {
        question: 'What are the minimum combined scores for the IBPS CRP PO/MT-XV Reserve List allotment dated 16/11/2026?',
        answer: 'Per the official notice, minimum combined scores (out of 100) are OBC(NCL): 43.44, EWS: 42.84, and UR: 45.31. SC, ST, HI, OC, VI, and ID show NA (No Vacancy / No Candidate Available).'
      }
    ],
    verificationStatus: 'verified',
    verification: {
      status: 'verified',
      verificationStatus: 'verified',
      verifiedAt: '16/11/2026',
      lastVerified: '16/11/2026',
      officialNotificationUrl: 'https://www.ibps.in/wp-content/uploads/PO_MT_XV_WEB_NOTICE_PHASE_3_non_printable.pdf',
      officialApplicationUrl: 'https://www.ibps.in/index.php/management-trainees-xv/',
      advertisementNo: 'CRP PO/MT-XV (Vacancies of 2026-27)',
      recruitmentYear: '2026',
      sourceHistory: [
        'Official IBPS PDF PO_MT_XV_WEB_NOTICE_PHASE_3_non_printable.pdf (dated 16/11/2026) verified on 16/11/2026.'
      ]
    }
  },
  {
    id: 'ibps-crp-spl-xv-reserve-list-2026',
    title: 'IBPS SPL-XV Reserve List Allotment 2026',
    category: 'banking_jobs',
    org: 'IBPS',
    department: 'Institute of Banking Personnel Selection (IBPS)',
    postType: 'Result',
    noticeType: 'result',
    stage: 'result',
    publicationStatus: 'published',
    isNew: true,
    postDate: '16/11/2026',
    documentDate: '16/11/2026',
    startDate: '16/11/2026',
    lastDate: '15/12/2026',
    advertisementNo: 'CRP SPL-XV (Vacancies of 2026-27)',
    recruitmentYear: '2026',
    shortInfo: 'IBPS released the CRP SPL-XV Specialist Officer Reserve List allotment notice (16/11/2026) with post-wise cut-off scores; list due by 15/12/2026.',
    ageLimit: 'Not stated in the notice',
    eligibility: 'Reserve List candidates under CRP-SPL-XV for Specialist Officers in Participating Public Sector Banks.',
    totalPosts: 'Not stated in the notice (Cut-offs: I.T. Officer OBC 49.00, Rajbhasha ST 47.73, Marketing OBC 72.07; AFO/Law/HR: NA)',
    officialLink: 'https://www.ibps.in/wp-content/uploads/SPL_XV_PHASE-III_WEB_NOTICE_NON_PRINTABLE.pdf',
    officialNotificationUrl: 'https://www.ibps.in/wp-content/uploads/SPL_XV_PHASE-III_WEB_NOTICE_NON_PRINTABLE.pdf',
    officialApplicationUrl: 'https://www.ibps.in/index.php/specialist-officers-xv/',
    fees: {
      genObc: 'Not stated in the notice',
      scSt: 'Not stated in the notice'
    },
    selectionProcess: [
      'Provisional allotment under Reserve List notified on 16/11/2026 with individual email/SMS intimation.',
      'Post-wise provisionally allotted candidates list to be displayed on www.ibps.in on or before 15/12/2026.',
      'Allotted Participating Bank handles verification, offer of appointment, and joining formalities.'
    ],
    faq: [
      {
        question: 'Which Specialist Officer posts had Reserve List allotment in IBPS CRP SPL-XV on 16/11/2026?',
        answer: 'Annexure I reports minimum scores for I.T. Officer Scale-I (OBC 49.00), Rajbhasha Adhikari Scale-I (ST 47.73), and Marketing Officer Scale-I (OBC 72.07), while Agricultural Field Officer, Law Officer, and HR/Personnel Officer are marked NA.'
      }
    ],
    verificationStatus: 'verified',
    verification: {
      status: 'verified',
      verificationStatus: 'verified',
      verifiedAt: '16/11/2026',
      lastVerified: '16/11/2026',
      officialNotificationUrl: 'https://www.ibps.in/wp-content/uploads/SPL_XV_PHASE-III_WEB_NOTICE_NON_PRINTABLE.pdf',
      officialApplicationUrl: 'https://www.ibps.in/index.php/specialist-officers-xv/',
      advertisementNo: 'CRP SPL-XV (Vacancies of 2026-27)',
      recruitmentYear: '2026',
      sourceHistory: [
        'Official IBPS PDF SPL_XV_PHASE-III_WEB_NOTICE_NON_PRINTABLE.pdf (dated 16/11/2026) verified on 16/11/2026.'
      ]
    }
  },
  {
    id: 'ju-ug-3rd-sem-nep-centre-shift-2026',
    title: 'Jammu Univ UG 3rd Sem NEP Centre Shift Notice',
    category: 'exam_forms',
    section: 'education',
    org: 'University of Jammu',
    department: 'Controller of Examinations, University of Jammu',
    postType: 'Exam Notice',
    noticeType: 'date_sheet',
    stage: 'examination',
    publicationStatus: 'published',
    isNew: true,
    postDate: '16/11/2026',
    documentDate: '13/11/2026',
    startDate: '25/11/2026',
    lastDate: '25/11/2026',
    advertisementNo: 'No. Exams./Sem-III/2026/1531-1535 (Dated 13/11/2026)',
    recruitmentYear: '2026',
    session: 'UG 3rd Semester NEP 2026-2027',
    shortInfo: 'University of Jammu shifted UG 3rd Sem NEP exam centres (exams from 25/11/2026) from GDC Boys Udhampur Hall-I & J to GDC Neeli Nallah Hall B & C.',
    ageLimit: 'Not stated in the notice',
    eligibility: 'Concerned candidates of Undergraduate Four Year Degree (General) Course 3rd Semester (NEP) Examination 2026-2027 whose roll numbers are listed in the centre shift notice.',
    totalPosts: 'Not stated in the notice (Centre shift from GDC Boys Udhampur Hall-I & Hall-J to GDC Neeli Nallah Hall B & Hall C)',
    officialLink: 'https://www.coeju.com/det.aspx?type=2&id=4934',
    officialNotificationUrl: 'https://www.coeju.com/det.aspx?type=2&id=4934',
    officialApplicationUrl: 'https://www.coeju.com/',
    fees: {
      genObc: 'Not stated in the notice',
      scSt: 'Not stated in the notice'
    },
    selectionProcess: [
      'Examinations commence from 25/11/2026.',
      'Affected candidates previously allotted Centre No. 26 (GDC Boys Udhampur Hall-I) and GDC Boys Udhampur Hall-J must report to GDC Neeli Nallah Hall B and Hall C respectively.',
      'Download the official notice PDF from coeju.com (det.aspx?type=2&id=4934) to confirm exact roll number ranges.'
    ],
    faq: [
      {
        question: 'When do the University of Jammu UG 3rd Semester NEP examinations begin?',
        answer: 'Per the University of Jammu notification dated 13/11/2026 (uploaded on coeju.com on 16/11/2026), examinations commence from 25/11/2026.'
      }
    ],
    status: 'Closed',
    verificationStatus: 'verified',
    verification: {
      status: 'verified',
      verificationStatus: 'verified',
      verifiedAt: '16/11/2026',
      lastVerified: '16/11/2026',
      officialNotificationUrl: 'https://www.coeju.com/det.aspx?type=2&id=4934',
      officialApplicationUrl: 'https://www.coeju.com/',
      advertisementNo: 'No. Exams./Sem-III/2026/1531-1535 (Dated 13/11/2026)',
      recruitmentYear: '2026',
      sourceHistory: [
        'Official University of Jammu notice 11202616039172.pdf via coeju.com/det.aspx?type=2&id=4934 (dated 13/11/2026, uploaded 16/11/2026) verified on 16/11/2026.'
      ]
    }
  },
  // 🎓 VERIFIED IGNOU STUDENT NOTIFICATIONS (Verified 14/11/2026 IST from ignou.ac.in/announcements/0)
  {
    id: 'ignou-rc-srinagar-campus-placement-drive-nov-2026',
    title: 'IGNOU Regional Centre Srinagar Campus Placement Drive Rescheduled to 19 November 2026',
    category: 'ignou',
    institution: 'IGNOU',
    learnerGroup: 'Regional Centre Srinagar',
    noticeType: 'rc_update',
    stage: 'rc_update',
    postType: 'Admission',
    department: 'Indira Gandhi National Open University (IGNOU) · RC Srinagar & CPC',
    postDate: '11/11/2026',
    startDate: '19/11/2026',
    lastDate: '19/11/2026',
    advertisementNo: 'CPC / RC Srinagar Placement Announcement (Rescheduled from 12 Nov 2026)',
    session: 'November 2026',
    status: 'Closed',
    shortInfo: 'Campus Placement Cell, IGNOU in collaboration with Regional Centre Srinagar and Axis Bank Sales Academy has rescheduled its Face-to-Face Campus Placement Drive (originally 12 Nov 2026) to Thursday, 19 November 2026 from 10:00 AM onwards at Bibi Halima College of Nursing & Medical Technology, Rainawari, Srinagar for IGNOU students and alumni.',
    ageLimit: 'As per Axis Bank Sales Academy recruitment norms',
    eligibility: 'IGNOU enrolled students and alumni (Graduates / Postgraduates; freshers and experienced candidates eligible for Officer Sales OS1 across Srinagar, Budgam, Kupwara, Sopore, Kargil, Leh & Jammu).',
    totalPosts: 'Officer Sales (OS1) – Multiple J&K & Ladakh Locations',
    officialLink: 'https://www.ignou.ac.in/announcements/0?nav=1',
    officialNotificationUrl: 'https://www.ignou.ac.in/announcements/0?nav=1',
    fees: {
      genObc: '₹0/- (No Placement Fee)',
      scSt: '₹0/- (No Placement Fee)'
    },
    paymentInstructions: '₹0/- Free face-to-face placement drive for IGNOU students and alumni. Carry CV copies to the Srinagar venue or contact rcsrinagar@ignou.ac.in.',
    verificationStatus: 'verified',
    publicationStatus: 'published',
    verification: {
      status: 'verified',
      verificationStatus: 'verified',
      verifiedAt: '14/11/2026',
      lastVerified: '14/11/2026',
      officialNotificationUrl: 'https://www.ignou.ac.in/announcements/0?nav=1',
      sourceHistory: [
        'Verified directly on ignou.ac.in/announcements/0?nav=1 on 14/11/2026 (Rescheduled date 19 Nov 2026, venue Bibi Halima College, Rainawari, Srinagar).'
      ]
    },
    isNew: false
  },
  {
    id: 'ignou-oams-assignment-submission-dec-2026-tee',
    title: 'IGNOU Dec 2026 TEE Online Assignment Submission via OAMS (ODL & Online) – Last Date 20 Nov 2026',
    category: 'ignou',
    institution: 'IGNOU',
    learnerGroup: 'ODL / Online',
    noticeType: 'assignment',
    stage: 'assignment',
    postType: 'Admission',
    department: 'IGNOU Student Evaluation Division (SED)',
    postDate: '02/11/2026',
    documentDate: '28/10/2026',
    startDate: '28/10/2026',
    lastDate: '20/11/2026',
    closingTime: '23:59 IST',
    advertisementNo: 'F.No. IG/SED/2026/ (Dated 28 Oct 2026)',
    session: 'December 2026 TEE',
    status: 'Closed',
    shortInfo: 'IGNOU Student Evaluation Division (SED) has launched the Online Assignment Management System (OAMS) on the IGNOU Samarth Portal for eligible ODL and Online programme learners appearing in December 2026 TEE. The last date for online assignment submission is 20th November 2026; learners who already submitted assignments at their Study Centre or Regional Centre do not need to re-upload.',
    eligibility: 'Eligible learners enrolled in IGNOU Open and Distance Learning (ODL) and Online Programmes for December 2026 Term-End Examination.',
    totalPosts: 'ODL & Online Assignments (OAMS)',
    officialLink: 'https://ignou.samarth.edu.in/index.php/site/login',
    officialNotificationUrl: 'https://www.ignou.ac.in/viewFile/SED/notification/OAMS-Notification.pdf',
    officialApplicationUrl: 'https://ignou.samarth.edu.in/index.php/site/login',
    fees: {
      genObc: '₹0/- (No Assignment Upload Fee)',
      scSt: '₹0/- (Exempted)'
    },
    paymentInstructions: '₹0/- Online assignment upload through Samarth OAMS login is free.',
    verificationStatus: 'verified',
    publicationStatus: 'published',
    verification: {
      status: 'verified',
      verificationStatus: 'verified',
      verifiedAt: '14/11/2026',
      lastVerified: '14/11/2026',
      officialNotificationUrl: 'https://www.ignou.ac.in/viewFile/SED/notification/OAMS-Notification.pdf',
      officialApplicationUrl: 'https://ignou.samarth.edu.in/index.php/site/login',
      verifiedClosingDate: '20/11/2026',
      closingTime: '23:59 IST',
      sourceHistory: [
        'Verified official circular OAMS-Notification.pdf (Document date 28/10/2026, portal upload 02/11/2026, last date 20/11/2026).'
      ]
    },
    isNew: false
  },
  {
    id: 'ignou-evidya-bharti-dec-2026-exam-form',
    title: 'IGNOU E-Vidya Bharti Dec 2026 TEE Examination Form (E-Vidya Bharti Learners Only) – Last Date 25 Nov 2026',
    category: 'ignou',
    institution: 'IGNOU',
    learnerGroup: 'E-Vidya Bharti',
    noticeType: 'exam_form',
    stage: 'exam_form',
    postType: 'Admission',
    department: 'IGNOU Student Evaluation Division (Exam-II)',
    postDate: '02/11/2026',
    documentDate: '02/11/2026',
    startDate: '02/11/2026',
    lastDate: '25/11/2026',
    closingTime: '23:59 IST',
    advertisementNo: 'F.No. IG/SED/E-VB/TEE/Dec.-2026/',
    session: 'December 2026 TEE',
    status: 'Closed',
    shortInfo: 'IGNOU SED has opened the online December 2026 Term-End Examination (TEE) form exclusively for E-Vidya Bharti (eVBAB) learners from 02 November 2026 to 25 November 2026 (11:59 PM IST without late fee). Examinations for E-Vidya Bharti learners are scheduled tentatively from 15 December 2026 onwards. Regular ODL/Online and GOAL learners should NOT use this portal.',
    eligibility: 'Strictly eligible learners registered under IGNOU E-Vidya Bharti (iLearn / e-VBAB) programmes with valid registration and submitted assignments.',
    totalPosts: 'E-Vidya Bharti Learners Only',
    feePerSubject: '₹200 per Theory Course',
    officialLink: 'https://exam.ignou.ac.in/evbDec2026/',
    officialNotificationUrl: 'https://www.ignou.ac.in/viewFile/SED/notification/E-VAB-EXAM-2026-NOTIFICATION.pdf',
    officialApplicationUrl: 'https://exam.ignou.ac.in/evbDec2026/',
    fees: {
      genObc: '₹200 per Theory Course (Practical: ₹300–₹500 for Jan 2023+ batch)',
      scSt: '₹200 per Theory Course (Practical: ₹300–₹500 for Jan 2023+ batch)'
    },
    verificationStatus: 'verified',
    publicationStatus: 'published',
    verification: {
      status: 'verified',
      verificationStatus: 'verified',
      verifiedAt: '14/11/2026',
      lastVerified: '14/11/2026',
      officialNotificationUrl: 'https://www.ignou.ac.in/viewFile/SED/notification/E-VAB-EXAM-2026-NOTIFICATION.pdf',
      officialApplicationUrl: 'https://exam.ignou.ac.in/evbDec2026/',
      verifiedOpeningDate: '02/11/2026',
      verifiedClosingDate: '25/11/2026',
      closingTime: '23:59 IST',
      sourceHistory: [
        'Verified E-VAB-EXAM-2026-NOTIFICATION.pdf and live portal exam.ignou.ac.in/evbDec2026/ on 14/11/2026.'
      ]
    },
    isNew: true
  },
  {
    id: 'ignou-dec-2026-tee-revised-tentative-datesheet-odl-online',
    title: 'IGNOU Revised Tentative Date Sheet for December 2026 TEE (ODL & Online Mode) [25 Nov 2026 – 14 Jan 2027]',
    category: 'ignou',
    institution: 'IGNOU',
    learnerGroup: 'ODL / Online',
    noticeType: 'date_sheet',
    stage: 'date_sheet',
    isTentative: true,
    postType: 'Admission',
    department: 'IGNOU Student Evaluation Division (SED)',
    postDate: '02/11/2026',
    documentDate: '30/10/2026',
    startDate: '25/11/2026',
    lastDate: '14/01/2027',
    advertisementNo: 'SED Revised Tentative Date Sheet (Dated 30 Oct 2026)',
    session: 'December 2026 TEE',
    status: 'Informational',
    shortInfo: 'IGNOU has uploaded the Revised Tentative Date Sheet for December 2026 Term-End Examination (TEE) for Open and Distance Learning (ODL) and Online mode programmes. Exams are tentatively scheduled from 25 November 2026 to 14 January 2027 in Morning (10:00 AM–1:00 PM) and Evening (2:00 PM–5:00 PM) sessions. Being tentative, candidates must confirm final dates on their Hall Ticket.',
    eligibility: 'Eligible IGNOU ODL & Online learners with valid course registration, submitted assignments, and paid Dec 2026 TEE exam fee.',
    totalPosts: 'Tentative Exam Schedule (ODL & Online)',
    officialLink: 'https://www.ignou.ac.in/viewFile/SED/notification/Revised-date-dec-2026-TEE.pdf',
    officialNotificationUrl: 'https://www.ignou.ac.in/viewFile/SED/notification/Revised-date-dec-2026-TEE.pdf',
    fees: {
      genObc: '₹0/- (Tentative Date Sheet Notice)',
      scSt: '₹0/- (Tentative Date Sheet Notice)'
    },
    verificationStatus: 'verified',
    publicationStatus: 'published',
    verification: {
      status: 'verified',
      verificationStatus: 'verified',
      verifiedAt: '14/11/2026',
      lastVerified: '14/11/2026',
      officialNotificationUrl: 'https://www.ignou.ac.in/viewFile/SED/notification/Revised-date-dec-2026-TEE.pdf',
      sourceHistory: [
        'Verified Revised-date-dec-2026-TEE.pdf (Document date 30/10/2026, uploaded 02/11/2026, exam window 25.11.2026 to 14.01.2027).'
      ]
    },
    isNew: true
  },
  {
    id: 'ignou-phd-entrance-2026-answer-key-notice',
    title: 'IGNOU Ph.D. Entrance Test Answer Key & Query Notice (Exam Held 11 Oct 2026)',
    category: 'ignou',
    institution: 'IGNOU',
    learnerGroup: 'Ph.D. Applicants',
    noticeType: 'answer_key',
    stage: 'answer_key',
    postType: 'Admission',
    department: 'IGNOU Student Evaluation Division (Exam-II)',
    postDate: '02/11/2026',
    documentDate: '02/11/2026',
    startDate: '02/11/2026',
    lastDate: '08/11/2026',
    closingTime: '18:00 IST',
    advertisementNo: 'F.No. IG/SED/Ex-II/Ph.D.)/ET/KEY/Oct.-26/2026/',
    session: '2026',
    status: 'Closed',
    shortInfo: 'IGNOU Student Evaluation Division (SED) published the official Answer Key notification for the Ph.D. Entrance Test conducted on 11 October 2026. Applicants were invited to submit answer key queries to entrancetest@ignou.ac.in until 08 November 2026 (06:00 PM IST); the query submission window has now concluded.',
    eligibility: 'Candidates who appeared in the IGNOU Ph.D. Entrance Test held on 11 October 2026.',
    totalPosts: 'Ph.D. Entrance Answer Key',
    officialLink: 'https://www.ignou.ac.in/viewFile/SED/notification/Answerkey-Phd-2026.pdf',
    officialNotificationUrl: 'https://www.ignou.ac.in/viewFile/SED/notification/Notification-P.HD.2026.pdf',
    fees: {
      genObc: '₹0/- (Answer Key Notice)',
      scSt: '₹0/- (Exempted)'
    },
    verificationStatus: 'verified',
    publicationStatus: 'published',
    verification: {
      status: 'verified',
      verificationStatus: 'verified',
      verifiedAt: '14/11/2026',
      lastVerified: '14/11/2026',
      officialNotificationUrl: 'https://www.ignou.ac.in/viewFile/SED/notification/Notification-P.HD.2026.pdf',
      amendmentUrls: [
        'https://www.ignou.ac.in/viewFile/SED/notification/Answerkey-Phd-2026.pdf'
      ],
      sourceHistory: [
        'Verified Notification-P.HD.2026.pdf dated 02/11/2026 (query deadline 08/11/2026 06:00 PM).'
      ]
    },
    isNew: false
  },
  {
    id: 'ignou-dec-2026-tee-tentative-datesheet-goal',
    title: 'IGNOU Tentative Date Sheet for December 2026 TEE – GOAL Learners (Guyana MoU) [05 Dec 2026 – 14 Jan 2027]',
    category: 'ignou',
    institution: 'IGNOU',
    learnerGroup: 'GOAL',
    noticeType: 'date_sheet',
    stage: 'date_sheet',
    isTentative: true,
    postType: 'Admission',
    department: 'IGNOU Student Evaluation Division (SED)',
    postDate: '01/11/2026',
    documentDate: '30/10/2026',
    startDate: '05/12/2026',
    lastDate: '14/01/2027',
    advertisementNo: 'GOAL Dec 2026 Tentative Date Sheet (Dated 30 Oct 2026)',
    session: 'December 2026 TEE',
    status: 'Informational',
    shortInfo: 'Tentative Date Sheet for Online December 2026 Term-End Examination exclusively for GOAL learners registered under IGNOU-Guyana-MoU (BAEGH, BCA, BTS, MLIS). Examinations run tentatively from 05 December 2026 to 14 January 2027 (6:00 PM–9:00 PM IST / 8:30 AM–11:30 AM GYT, with break from 20 Dec to 03 Jan). Applies ONLY to GOAL learners.',
    eligibility: 'Students registered under IGNOU GOAL (Guyana Online Academy of Learning) programmes: BAEGH, BCA, BTS, MLIS.',
    totalPosts: 'Tentative Date Sheet (GOAL Learners Only)',
    officialLink: 'https://www.ignou.ac.in/viewFile/SED/notification/GOAL-DEC2026-EXAM-DATESHEET.pdf',
    officialNotificationUrl: 'https://www.ignou.ac.in/viewFile/SED/notification/GOAL-DEC2026-EXAM-DATESHEET.pdf',
    fees: {
      genObc: '₹0/- (Tentative Date Sheet)',
      scSt: '₹0/- (Tentative Date Sheet)'
    },
    verificationStatus: 'verified',
    publicationStatus: 'published',
    verification: {
      status: 'verified',
      verificationStatus: 'verified',
      verifiedAt: '14/11/2026',
      lastVerified: '14/11/2026',
      officialNotificationUrl: 'https://www.ignou.ac.in/viewFile/SED/notification/GOAL-DEC2026-EXAM-DATESHEET.pdf',
      sourceHistory: [
        'Verified GOAL-DEC2026-EXAM-DATESHEET.pdf (Document date 30/10/2026, uploaded 01/11/2026).'
      ]
    },
    isNew: true
  },
  {
    id: 'ignou-dec-2026-tee-tentative-datesheet-evab',
    title: 'IGNOU Tentative Date Sheet for December 2026 TEE – E-Vidya Bharti Online Learners [15 Dec 2026 – 11 Jan 2027]',
    category: 'ignou',
    institution: 'IGNOU',
    learnerGroup: 'E-Vidya Bharti',
    noticeType: 'date_sheet',
    stage: 'date_sheet',
    isTentative: true,
    postType: 'Admission',
    department: 'IGNOU Student Evaluation Division (SED)',
    postDate: '30/10/2026',
    documentDate: '30/10/2026',
    startDate: '15/12/2026',
    lastDate: '11/01/2027',
    advertisementNo: 'E-Vidya Bharti Dec 2026 Tentative Date Sheet (Dated 30 Oct 2026)',
    session: 'December 2026 TEE',
    status: 'Informational',
    shortInfo: 'Tentative Date Sheet for Online December 2026 Term-End Examination for students registered under E-Vidya Bharti online programmes (BATSOL, BCAOL, BCA_NEWOL, BCOMOL, BCOMFOL, BSWGOL, BTSOL, MADEOL, MAJMCOL, MAPC, MARDOL, MATSOL, MBAOL, MCAOL, MEGOL, MGPSOL, MHDOL). Exams run tentatively from 15 December 2026 to 11 January 2027 (Morning 12:30–3:30 PM IST, Evening 4:30–7:30 PM IST).',
    eligibility: 'Students registered under IGNOU E-Vidya Bharti Online Programmes only.',
    totalPosts: 'Tentative Date Sheet (E-Vidya Bharti Only)',
    officialLink: 'https://www.ignou.ac.in/viewFile/SED/notification/EVAB-DEC2026-EXAM-DATESHEET.pdf',
    officialNotificationUrl: 'https://www.ignou.ac.in/viewFile/SED/notification/EVAB-DEC2026-EXAM-DATESHEET.pdf',
    fees: {
      genObc: '₹0/- (Tentative Date Sheet)',
      scSt: '₹0/- (Tentative Date Sheet)'
    },
    verificationStatus: 'verified',
    publicationStatus: 'published',
    verification: {
      status: 'verified',
      verificationStatus: 'verified',
      verifiedAt: '14/11/2026',
      lastVerified: '14/11/2026',
      officialNotificationUrl: 'https://www.ignou.ac.in/viewFile/SED/notification/EVAB-DEC2026-EXAM-DATESHEET.pdf',
      sourceHistory: [
        'Verified EVAB-DEC2026-EXAM-DATESHEET.pdf (Dated 30/10/2026).'
      ]
    },
    isNew: true
  },
  {
    id: 'ignou-project-practical-fee-dec-2026-tee',
    title: 'IGNOU Dec 2026 TEE Project, Internship & Practical Course Fee Submission (ODL & Online) – Last Date 30 Nov 2026',
    category: 'ignou',
    institution: 'IGNOU',
    learnerGroup: 'ODL / Online',
    noticeType: 'project_practical',
    stage: 'project_practical',
    postType: 'Admission',
    department: 'IGNOU Student Evaluation Division (SED)',
    postDate: '18/09/2026',
    startDate: '18/09/2026',
    lastDate: '30/11/2026',
    closingTime: '23:59 IST',
    advertisementNo: 'SED Project / Internship / Practical Fee Notice (Dec 2026 TEE)',
    session: 'December 2026 TEE',
    status: 'Closed',
    shortInfo: 'Online submission of fees for Project, Internship, and Practical courses for Term-End Examination (TEE) December 2026 is open for eligible IGNOU ODL and Online programme learners via the IGNOU Samarth Portal. The last date for fee submission is 30 November 2026.',
    eligibility: 'Eligible IGNOU ODL and Online learners having Project, Internship, or Practical course components in December 2026 TEE.',
    totalPosts: 'Project / Practical Fee (ODL & Online)',
    officialLink: 'https://ignou.samarth.edu.in/index.php/site/login',
    officialNotificationUrl: 'https://www.ignou.ac.in/announcements/0?nav=1',
    officialApplicationUrl: 'https://ignou.samarth.edu.in/index.php/site/login',
    fees: {
      genObc: 'As per Samarth course fee rules',
      scSt: 'As per Samarth course fee rules'
    },
    verificationStatus: 'verified',
    publicationStatus: 'published',
    verification: {
      status: 'verified',
      verificationStatus: 'verified',
      verifiedAt: '14/11/2026',
      lastVerified: '14/11/2026',
      officialNotificationUrl: 'https://www.ignou.ac.in/announcements/0?nav=1',
      officialApplicationUrl: 'https://ignou.samarth.edu.in/index.php/site/login',
      verifiedClosingDate: '30/11/2026',
      closingTime: '23:59 IST',
      sourceHistory: [
        'Verified on ignou.ac.in/announcements/0?nav=1 (Project/Internship/Practical fee last date 30 November 2026).'
      ]
    },
    isNew: true
  },
  {
    id: 'ignou-odl-online-dec-2026-exam-form',
    title: 'IGNOU Dec 2026 TEE Examination Form (ODL & Online Theory Courses) – Closed 15 Oct 2026',
    category: 'ignou',
    institution: 'IGNOU',
    learnerGroup: 'ODL / Online',
    noticeType: 'exam_form',
    stage: 'exam_form',
    postType: 'Admission',
    department: 'IGNOU Student Evaluation Division (SED)',
    postDate: '11/09/2026',
    documentDate: '30/09/2026',
    startDate: '10/09/2026',
    lastDate: '15/10/2026',
    closingTime: '23:59 IST',
    advertisementNo: 'F.No. IG/SED/Exam-II/December-26/TEE/2026/',
    session: 'December 2026 TEE',
    status: 'Closed',
    shortInfo: 'Online submission of Examination Forms for December 2026 TEE theory courses for ODL and Online programmes ran from 10 September 2026 to 07 October 2026 (without late fee) and until 15 October 2026 with Rs. 1,100/- late fee via IGNOU Samarth Portal. The ODL/Online theory exam form window has concluded.',
    eligibility: 'Eligible IGNOU ODL and Online programme learners for December 2026 TEE.',
    totalPosts: 'ODL & Online Theory Courses (Closed)',
    feePerSubject: '₹200 per Theory Course (+ ₹1,100 late fee 08–15 Oct 2026)',
    officialLink: 'https://www.ignou.ac.in/viewFile/SED/notification/Notification-December-26-TEE.pdf',
    officialNotificationUrl: 'https://www.ignou.ac.in/viewFile/SED/notification/Notification-December-26-TEE.pdf',
    fees: {
      genObc: '₹200 per course (Late fee window closed 15/10/2026)',
      scSt: '₹200 per course (Late fee window closed 15/10/2026)'
    },
    verificationStatus: 'verified',
    publicationStatus: 'published',
    verification: {
      status: 'verified',
      verificationStatus: 'verified',
      verifiedAt: '14/11/2026',
      lastVerified: '14/11/2026',
      officialNotificationUrl: 'https://www.ignou.ac.in/viewFile/SED/notification/Notification-December-26-TEE.pdf',
      amendmentUrls: [
        'https://www.ignou.ac.in/viewFile/SED/notification/Notification_Examform_dec26_TEE.pdf'
      ],
      verifiedOpeningDate: '10/09/2026',
      verifiedClosingDate: '15/10/2026',
      sourceHistory: [
        'Verified Notification_Examform_dec26_TEE.pdf (10/09/2026) and extension Notification-December-26-TEE.pdf (30/09/2026; closed 15/10/2026).'
      ]
    },
    isNew: false
  },
  {
    id: 'ignou-july-2026-re-registration',
    title: 'IGNOU July 2026 Session Online Re-Registration (ODL & Online) – Closed 30 Sep 2026',
    category: 'ignou',
    institution: 'IGNOU',
    learnerGroup: 'ODL / Online',
    noticeType: 're_registration',
    stage: 're_registration',
    postType: 'Admission',
    department: 'IGNOU Student Registration Division (SRD)',
    postDate: '16/09/2026',
    startDate: '16/09/2026',
    lastDate: '30/09/2026',
    closingTime: '23:59 IST',
    advertisementNo: 'SRD July 2026 Re-Registration Extension Notice',
    session: 'July 2026',
    status: 'Closed',
    shortInfo: 'Online Re-Registration for the July 2026 session across IGNOU ODL and Online programmes (with late fee of Rs. 200/-) closed on 30 September 2026 on onlinerr.ignou.ac.in. Students should await the next cycle notification on ignou.ac.in.',
    eligibility: 'Existing IGNOU ODL & Online learners eligible for next semester/year re-registration in July 2026 cycle.',
    totalPosts: 'July 2026 Re-Registration Cycle (Closed)',
    officialLink: 'https://onlinerr.ignou.ac.in/',
    officialNotificationUrl: 'https://www.ignou.ac.in/announcements/0?nav=1',
    fees: {
      genObc: 'Programme Fee + ₹200 Late Fee (Closed 30/09/2026)',
      scSt: 'Programme Fee + ₹200 Late Fee (Closed 30/09/2026)'
    },
    verificationStatus: 'verified',
    publicationStatus: 'published',
    verification: {
      status: 'verified',
      verificationStatus: 'verified',
      verifiedAt: '14/11/2026',
      lastVerified: '14/11/2026',
      officialNotificationUrl: 'https://www.ignou.ac.in/announcements/0?nav=1',
      officialApplicationUrl: 'https://onlinerr.ignou.ac.in/',
      verifiedClosingDate: '30/09/2026',
      sourceHistory: [
        'Verified on onlinerr.ignou.ac.in and SRD announcement dated 16/09/2026 (closed 30/09/2026).'
      ]
    },
    isNew: false
  },
  // 🏛️ JKSSB JUNIOR ASSISTANT DOCUMENT VERIFICATION SCHEDULE (Dated: 12.11.2026)
  {
    id: 'jkssb-junior-assistant-dv-schedule-nov-2026',
    title: 'JKSSB Advt 08 of 2025: Junior Assistant Document Verification Schedule (18–20 Nov 2026)',
    category: 'jkssb',
    noticeType: 'document_verification',
    stage: 'document_verification',
    postDate: '12/11/2026',
    startDate: '18/11/2026',
    lastDate: '20/11/2026',
    advertisementNo: 'Notice No. JKSSB-COE0EXAM(UT)/1/2026 (7827645) | Advt No. 08 of 2025',
    recruitmentYear: '2026',
    department: 'J&K Services Selection Board (JKSSB)',
    postType: 'Job',
    status: 'Closed',
    shortInfo: 'Jammu and Kashmir Services Selection Board (JKSSB) has notified the Document Verification (DV) schedule for candidates shortlisted for the post of Junior Assistant (Advt No. 08 of 2025). Verification will be conducted from 18th November to 20th November 2026 at designated JKSSB centres with original certificates.',
    ageLimit: 'As per Advt No. 08 of 2025 eligibility norms',
    eligibility: 'Candidates shortlisted for Junior Assistant Document Verification under Advt No. 08 of 2025.',
    totalPosts: 'Junior Assistant DV Schedule (Advt 08/2025)',
    officialLink: 'https://jkssb.nic.in/Pdf/DV_Notice_JrAssistant_12112026.pdf',
    officialNotificationUrl: 'https://jkssb.nic.in/Pdf/DV_Notice_JrAssistant_12112026.pdf',
    officialApplicationUrl: 'https://jkssb.nic.in',
    fees: {
      genObc: '₹0/- (Document Verification Stage)',
      scSt: '₹0/- (Exempted)'
    },
    verificationStatus: 'verified',
    verification: {
      status: 'verified',
      verificationStatus: 'verified',
      verifiedAt: '14/11/2026',
      lastVerified: '14/11/2026',
      officialNotificationUrl: 'https://jkssb.nic.in/Pdf/DV_Notice_JrAssistant_12112026.pdf',
      officialApplicationUrl: 'https://jkssb.nic.in',
      advertisementNo: 'No. JKSSB-COE0EXAM(UT)/1/2026 (7827645)',
      recruitmentYear: '2026',
      verifiedOpeningDate: '18/11/2026',
      verifiedClosingDate: '20/11/2026',
      sourceHistory: [
        'Verified direct official PDF DV_Notice_JrAssistant_12112026.pdf dated 12/11/2026 from jkssb.nic.in (HTTP 200).'
      ]
    },
    isNew: false
  },

  // 🏛️ JKSSB STATISTICAL ASSISTANT FINAL & FOREMAN PROVISIONAL SELECTION LISTS (Dated: 12.11.2026)
  {
    id: 'jkssb-statistical-assistant-foreman-selection-lists-nov-2026',
    title: 'JKSSB Statistical Assistant Final Selection List & Foreman Provisional Selection List 2026',
    category: 'jkssb',
    noticeType: 'result',
    stage: 'result',
    postDate: '12/11/2026',
    startDate: '12/11/2026',
    lastDate: '12/11/2026',
    advertisementNo: 'Selection List Notifications (12/11/2026)',
    recruitmentYear: '2026',
    department: 'J&K Services Selection Board (JKSSB)',
    postType: 'Result',
    status: 'Closed',
    shortInfo: 'Jammu and Kashmir Services Selection Board (JKSSB) has published the Final Selection List for Statistical Assistant and Provisional Selection List for Foreman on 12th November 2026. Selected candidates can verify their merit rank and category allocation in the official selection list PDFs.',
    ageLimit: 'As per respective recruitment advertisements',
    eligibility: 'Candidates who appeared in JKSSB selection stages for Statistical Assistant and Foreman.',
    totalPosts: 'Statistical Assistant Final & Foreman Provisional Lists',
    officialLink: 'https://jkssb.nic.in/Pdf/Final_Selection_List_Statistical_Asstt_12112026.pdf',
    officialNotificationUrl: 'https://jkssb.nic.in/Pdf/Final_Selection_List_Statistical_Asstt_12112026.pdf',
    officialApplicationUrl: 'https://jkssb.nic.in',
    fees: {
      genObc: '₹0/- (Result / Selection List)',
      scSt: '₹0/- (Exempted)'
    },
    verificationStatus: 'verified',
    verification: {
      status: 'verified',
      verificationStatus: 'verified',
      verifiedAt: '14/11/2026',
      lastVerified: '14/11/2026',
      officialNotificationUrl: 'https://jkssb.nic.in/Pdf/Final_Selection_List_Statistical_Asstt_12112026.pdf',
      amendmentUrls: [
        'https://jkssb.nic.in/Pdf/Provisional_selection_List_Foreman_12112026.pdf'
      ],
      advertisementNo: 'JKSSB Selection Lists (12/11/2026)',
      recruitmentYear: '2026',
      sourceHistory: [
        'Verified direct official PDFs Final_Selection_List_Statistical_Asstt_12112026.pdf and Provisional_selection_List_Foreman_12112026.pdf (HTTP 200) on 14/11/2026.'
      ]
    },
    isNew: false
  },

  // 🏛️ JKSSB EDIT OPTION NOTICE FOR ADVT 06, 07 & 08 OF 2026 (Dated: 11.11.2026)
  {
    id: 'jkssb-edit-option-advt-06-07-08-of-2026',
    title: 'JKSSB Advt 06, 07 & 08 of 2026: Online Application Edit Option Window (16–20 Nov 2026)',
    category: 'jkssb',
    noticeType: 'correction',
    stage: 'correction',
    postDate: '11/11/2026',
    startDate: '16/11/2026',
    lastDate: '20/11/2026',
    closingTime: '23:59 IST',
    correctionWindow: '16/11/2026 (00:00 IST) to 20/11/2026 (23:59 IST)',
    advertisementNo: 'Edit Option Notices: Advt 06/2026 (Items 93–96), 07/2026 (Items 97–103), 08/2026 (Items 104–181)',
    recruitmentYear: '2026',
    department: 'J&K Services Selection Board (JKSSB)',
    postType: 'Job',
    status: 'Closed',
    shortInfo: 'JKSSB has activated a 5-day online Edit Option window from 16th November 2026 (00:00 IST) to 20th November 2026 (23:59 IST) exclusively for already registered applicants of Advt No. 06/2026 (Items 93–96), Advt No. 07/2026 (Items 97–103), and Advt No. 08/2026 (Items 104–181). New applications are not accepted.',
    ageLimit: 'As per original Advt 06, 07 & 08 of 2026 rules',
    eligibility: 'Candidates who already submitted valid online forms under Advt 06/2026, 07/2026, or 08/2026.',
    totalPosts: 'Registered Applicants Correction Window Only',
    officialLink: 'https://jkssb.nic.in/Pdf/Edit_option_08OF2026_11112026.pdf',
    officialNotificationUrl: 'https://jkssb.nic.in/Pdf/Edit_option_08OF2026_11112026.pdf',
    officialApplicationUrl: 'https://jkssb.nic.in',
    fees: {
      genObc: '₹0/- (Correction Window for Registered Applicants)',
      scSt: '₹0/- (Exempted)'
    },
    verificationStatus: 'verified',
    verification: {
      status: 'verified',
      verificationStatus: 'verified',
      verifiedAt: '14/11/2026',
      lastVerified: '14/11/2026',
      officialNotificationUrl: 'https://jkssb.nic.in/Pdf/Edit_option_08OF2026_11112026.pdf',
      amendmentUrls: [
        'https://jkssb.nic.in/Pdf/Edit_option_06OF2026_11112026.pdf',
        'https://jkssb.nic.in/Pdf/Edit_option_07OF2026_11112026.pdf'
      ],
      advertisementNo: 'Edit Option Notices (11/11/2026) — Advt 06, 07 & 08 of 2026',
      recruitmentYear: '2026',
      verifiedOpeningDate: '16/11/2026',
      verifiedClosingDate: '20/11/2026',
      closingTime: '23:59 IST',
      correctionWindow: '16/11/2026 to 20/11/2026',
      sourceHistory: [
        'Verified direct official PDFs Edit_option_06OF2026_11112026.pdf, Edit_option_07OF2026_11112026.pdf, and Edit_option_08OF2026_11112026.pdf dated 11/11/2026 (HTTP 200).'
      ]
    },
    isNew: false
  },

  // 🏛️ JKSSB HEALTH EDUCATOR RESULT & FINAL ANSWER KEY (Exam: 01.11.2026)
  {
    id: 'jkssb-health-educator-result-final-key-nov-2026',
    title: 'JKSSB Health Educator Written Exam 2026: Result & Final Answer Key Published',
    category: 'jkssb',
    noticeType: 'result',
    stage: 'result',
    postDate: '11/11/2026',
    startDate: '11/11/2026',
    lastDate: '11/11/2026',
    advertisementNo: 'Advt No. 07 of 2025 (Item No. 137) | Exam Held: 01.11.2026',
    recruitmentYear: '2026',
    department: 'J&K Services Selection Board (JKSSB)',
    postType: 'Result',
    status: 'Closed',
    shortInfo: 'Jammu and Kashmir Services Selection Board (JKSSB) has released the Final Answer Key and Result/Scorecard for the OMR-based Written Examination conducted on 01.11.2026 for Health Educator (Health & Medical Education Department) after disposal of representations.',
    ageLimit: 'Not Applicable (Result & Final Answer Key)',
    eligibility: 'Candidates who appeared in the JKSSB Health Educator OMR exam held on 01/11/2026.',
    totalPosts: 'Health Educator OMR Exam Result & Final Key',
    officialLink: 'https://jkssb.nic.in/Pdf/Result_01112026.pdf',
    officialNotificationUrl: 'https://jkssb.nic.in/Pdf/Result_01112026.pdf',
    officialApplicationUrl: 'https://jkssb.nic.in',
    fees: {
      genObc: '₹0/- (Result / Final Answer Key Download)',
      scSt: '₹0/- (Exempted)'
    },
    verificationStatus: 'verified',
    verification: {
      status: 'verified',
      verificationStatus: 'verified',
      verifiedAt: '14/11/2026',
      lastVerified: '14/11/2026',
      officialNotificationUrl: 'https://jkssb.nic.in/Pdf/Result_01112026.pdf',
      amendmentUrls: [
        'https://jkssb.nic.in/Pdf/Final_Answer_Key_01112026.pdf'
      ],
      advertisementNo: 'Advt No. 07 of 2025 (Item No. 137)',
      recruitmentYear: '2026',
      sourceHistory: [
        'Verified official JKSSB PDFs Result_01112026.pdf and Final_Answer_Key_01112026.pdf (HTTP 200) on 14/11/2026.'
      ]
    },
    isNew: false
  },

  // 🏛️ JKSSB SUPPLEMENTARY DV NOTICE (WILDLIFE GUARD / FPF GUARD / INSPECTOR) (Dated: 10.11.2026)
  {
    id: 'jkssb-forest-supplementary-dv-notice-nov-2026',
    title: 'JKSSB Forest Dept Posts (Wildlife Guard, FPF Guard, Inspector): Last Opportunity Supplementary DV on 17 Nov 2026',
    category: 'jkssb',
    noticeType: 'document_verification',
    stage: 'document_verification',
    postDate: '10/11/2026',
    startDate: '17/11/2026',
    lastDate: '17/11/2026',
    closingTime: '16:00 IST',
    advertisementNo: 'No. JKSSB-COEOEXAM(UT)/14/2026-03(7842028) | Advt 03/2021 & 04/2022',
    recruitmentYear: '2026',
    department: 'J&K Services Selection Board (JKSSB)',
    postType: 'Job',
    status: 'Closed',
    shortInfo: 'JKSSB has granted a final supplementary Document Verification opportunity on 17th November 2026 (11:00 AM to 4:00 PM) for absentee shortlisted candidates of Wildlife Guard, Inspector, FPF Guard, Social Forestry Worker, and Field Assistant under Advt 03/2021 & 04/2022.',
    ageLimit: 'As per Advt 03/2021 & 04/2022',
    eligibility: 'Absentee candidates called for Supplementary DV under Forest, Ecology & Environment Dept notifications.',
    totalPosts: 'Supplementary Document Verification (17/11/2026)',
    officialLink: 'https://jkssb.nic.in/Pdf/notice_10112026.pdf',
    officialNotificationUrl: 'https://jkssb.nic.in/Pdf/notice_10112026.pdf',
    officialApplicationUrl: 'https://jkssb.nic.in',
    fees: {
      genObc: '₹0/- (Document Verification)',
      scSt: '₹0/- (Exempted)'
    },
    verificationStatus: 'verified',
    verification: {
      status: 'verified',
      verificationStatus: 'verified',
      verifiedAt: '14/11/2026',
      lastVerified: '14/11/2026',
      officialNotificationUrl: 'https://jkssb.nic.in/Pdf/notice_10112026.pdf',
      advertisementNo: 'No. JKSSB-COEOEXAM(UT)/14/2026-03(7842028)',
      recruitmentYear: '2026',
      verifiedOpeningDate: '17/11/2026',
      verifiedClosingDate: '17/11/2026',
      closingTime: '16:00 IST',
      sourceHistory: [
        'Verified direct official PDF notice_10112026.pdf dated 10/11/2026 on jkssb.nic.in (HTTP 200).'
      ]
    },
    isNew: false
  },

  // 🎓 CLUSTER UNIVERSITY SRINAGAR RESULT NOTIFICATION NO. 471 (UG 2ND SEM BATCH 2025) (Dated: 11.11.2026)
  {
    id: 'cus-result-notification-471-ug-2nd-sem-2025',
    title: 'Cluster University Srinagar Result Notification No. 471: UG 2nd Semester Regular Batch 2025',
    category: 'cluster_univ',
    noticeType: 'result',
    stage: 'result',
    postDate: '11/11/2026',
    startDate: '11/11/2026',
    lastDate: '25/11/2026',
    advertisementNo: 'No.: CUS/Result/1/II/471/26 (Dated: 11.11.2026)',
    recruitmentYear: '2026',
    department: 'Office of the Controller of Examinations, Cluster University Srinagar',
    postType: 'Result',
    status: 'Closed',
    shortInfo: 'Cluster University Srinagar has declared Result Notification No. 471 for UG 2nd Semester Regular Batch 2025 students across constituent colleges. Candidates can download the official result gazette PDF and inspect individual marksheets on cusrinagar.edu.in.',
    ageLimit: 'Not Applicable (University Semester Result)',
    eligibility: 'Regular enrolled candidates of UG 2nd Semester Batch 2025 under Cluster University Srinagar.',
    totalPosts: 'UG 2nd Semester Result Gazette',
    officialLink: 'https://www.cusrinagar.edu.in/FolderManager/Notification/093352996f96422fafaf809933d0745e.pdf',
    officialNotificationUrl: 'https://www.cusrinagar.edu.in/FolderManager/Notification/093352996f96422fafaf809933d0745e.pdf',
    officialApplicationUrl: 'https://www.cusrinagar.edu.in',
    fees: {
      genObc: '₹0/- (Result Notification)',
      scSt: '₹0/- (Exempted)'
    },
    verificationStatus: 'verified',
    verification: {
      status: 'verified',
      verificationStatus: 'verified',
      verifiedAt: '14/11/2026',
      lastVerified: '14/11/2026',
      officialNotificationUrl: 'https://www.cusrinagar.edu.in/FolderManager/Notification/093352996f96422fafaf809933d0745e.pdf',
      advertisementNo: 'CUS/Result/1/II/471/26',
      recruitmentYear: '2026',
      sourceHistory: [
        'Verified Result Notification No. 471 (093352996f96422fafaf809933d0745e.pdf) directly from cusrinagar.edu.in on 14/11/2026.'
      ]
    },
    isNew: true
  },

  // 🏛️ CLUSTER UNIVERSITY SRINAGAR INTEGRATED B.ED-M.ED 5TH SEM BACKLOG EXAM FORMS (Dated: 10.11.2026)
  {
    id: 'cus-integrated-bed-med-5th-sem-exam-form-nov-2026',
    title: 'Cluster University Srinagar: Integrated B.Ed.-M.Ed. 5th Semester Backlog Exam Forms (Batch 2020–2022 Open till 16 Nov)',
    category: 'cluster_univ',
    noticeType: 'exam_form',
    stage: 'exam_form',
    postDate: '10/11/2026',
    startDate: '14/11/2026',
    lastDate: '16/11/2026',
    advertisementNo: 'No. CUS/Exam/26/1817-21 (Dated: 10.11.2026)',
    recruitmentYear: '2026',
    department: 'Controller of Examinations, Cluster University Srinagar',
    postType: 'Admission',
    status: 'Closed',
    shortInfo: 'Cluster University Srinagar has notified online examination form submission for backlog students of Integrated B.Ed.-M.Ed. 5th Semester. Batch 2020–2022 candidates can submit forms from 14th November to 16th November 2026 (Batch 2019 window concluded on 13th November 2026).',
    ageLimit: 'Not Applicable (Enrolled Students)',
    eligibility: 'Backlog students of Integrated B.Ed.-M.Ed. 5th Semester (Batch 2020–2022 active window; Batch 2019 concluded 13/11/2026).',
    totalPosts: 'Integrated B.Ed.-M.Ed. 5th Sem Backlog Exam Forms',
    officialLink: 'https://www.cusrinagar.edu.in/FolderManager/Notification/41883576c4594b0e92bb28b6486c8728.pdf',
    officialNotificationUrl: 'https://www.cusrinagar.edu.in/FolderManager/Notification/41883576c4594b0e92bb28b6486c8728.pdf',
    officialApplicationUrl: 'https://www.cusrinagar.edu.in',
    fees: {
      genObc: 'As prescribed per backlog paper on CUS student portal',
      scSt: 'As prescribed per University norms'
    },
    verificationStatus: 'verified',
    verification: {
      status: 'verified',
      verificationStatus: 'verified',
      verifiedAt: '14/11/2026',
      lastVerified: '14/11/2026',
      officialNotificationUrl: 'https://www.cusrinagar.edu.in/FolderManager/Notification/41883576c4594b0e92bb28b6486c8728.pdf',
      advertisementNo: 'No. CUS/Exam/26/1817-21',
      recruitmentYear: '2026',
      verifiedOpeningDate: '14/11/2026',
      verifiedClosingDate: '16/11/2026',
      sourceHistory: [
        'Verified circular CUS/Exam/26/1817-21 (41883576c4594b0e92bb28b6486c8728.pdf) dated 10/11/2026 on cusrinagar.edu.in (Batch 2019: 11–13/11; Batch 2020–2022: 14–16/11/2026).'
      ]
    },
    isNew: false
  },

  // 🏛️ CLUSTER UNIVERSITY SRINAGAR BACKLOG EXAM FORMS INTEGRATED/HONORS/PROF NON-NEP (Dated: 09.11.2026)
  {
    id: 'cus-backlog-exam-form-integrated-honors-non-nep-nov-2026',
    title: 'Cluster University Srinagar: Backlog Exam Forms for Integrated/Honours/Professional (Non-NEP) 1st, 3rd, 5th & 7th Sem',
    category: 'cluster_univ',
    noticeType: 'exam_form',
    stage: 'exam_form',
    postDate: '09/11/2026',
    startDate: '11/11/2026',
    lastDate: '18/11/2026',
    advertisementNo: 'No. CUS/Exam/26/1784-90 (Dated: 09.11.2026)',
    recruitmentYear: '2026',
    department: 'Controller of Examinations, Cluster University Srinagar',
    postType: 'Admission',
    status: 'Closed',
    shortInfo: 'Cluster University Srinagar invites online examination forms from backlog students of Integrated, Honours, and Professional (Non-NEP) 1st, 3rd, 5th & 7th Semesters (Batch 2017–2022). Phase-I (IG 2017 / Hons 2018–19) runs 11–14 Nov 2026; Phase-II (IG 2018–22 / Hons 2020–22) runs 15–18 Nov 2026.',
    ageLimit: 'Not Applicable (Enrolled Backlog Students)',
    eligibility: 'Backlog students of Integrated/Honours/Professional Non-NEP 1st, 3rd, 5th and 7th Semesters (Batch 2017–2022).',
    totalPosts: 'Non-NEP Odd Semester Backlog Exam Forms',
    officialLink: 'https://www.cusrinagar.edu.in/FolderManager/Notification/97725711bb8148a7a40c28f85129c40d.pdf',
    officialNotificationUrl: 'https://www.cusrinagar.edu.in/FolderManager/Notification/97725711bb8148a7a40c28f85129c40d.pdf',
    officialApplicationUrl: 'https://www.cusrinagar.edu.in',
    fees: {
      genObc: 'As prescribed per backlog subject on CUS student portal',
      scSt: 'As prescribed per University norms'
    },
    verificationStatus: 'verified',
    verification: {
      status: 'verified',
      verificationStatus: 'verified',
      verifiedAt: '14/11/2026',
      lastVerified: '14/11/2026',
      officialNotificationUrl: 'https://www.cusrinagar.edu.in/FolderManager/Notification/97725711bb8148a7a40c28f85129c40d.pdf',
      advertisementNo: 'No. CUS/Exam/26/1784-90',
      recruitmentYear: '2026',
      verifiedOpeningDate: '11/11/2026',
      verifiedClosingDate: '18/11/2026',
      sourceHistory: [
        'Verified circular CUS/Exam/26/1784-90 (97725711bb8148a7a40c28f85129c40d.pdf) dated 09/11/2026 on cusrinagar.edu.in.'
      ]
    },
    isNew: false
  },

  // 📅 CLUSTER UNIVERSITY SRINAGAR B.TECH 8TH SEM DATE SHEET (Dated: 09.11.2026)
  {
    id: 'cus-btech-8th-sem-datesheet-batch-2022-nov-2026',
    title: 'Cluster University Srinagar: Date Sheet for B.Tech 8th Semester (Batch 2022 & Backlog) — Exams 16–23 Nov 2026',
    category: 'cluster_univ',
    noticeType: 'date_sheet',
    stage: 'date_sheet',
    postDate: '09/11/2026',
    startDate: '16/11/2026',
    lastDate: '23/11/2026',
    closingTime: '13:00 IST',
    advertisementNo: 'CUS B.Tech 8th Semester Date Sheet (Dated: 09.11.2026)',
    recruitmentYear: '2026',
    department: 'Controller of Examinations, Cluster University Srinagar',
    postType: 'Admission',
    status: 'Closed',
    shortInfo: 'Controller of Examinations, Cluster University Srinagar has released the theory examination Date Sheet for B.Tech 8th Semester Regular Batch 2022 and Backlog Batches 2018–2021. Examinations are scheduled on 16th, 19th, and 23rd November 2026 at 01:00 PM.',
    ageLimit: 'Not Applicable (Examination Date Sheet)',
    eligibility: 'Regular Batch 2022 and Backlog Batch 2018–2021 B.Tech 8th Semester candidates.',
    totalPosts: 'B.Tech 8th Sem Exam Dates: 16, 19 & 23 Nov 2026',
    officialLink: 'https://www.cusrinagar.edu.in/FolderManager/Notification/93ddb35c45bc4727bd90a89a70582dc3.pdf',
    officialNotificationUrl: 'https://www.cusrinagar.edu.in/FolderManager/Notification/93ddb35c45bc4727bd90a89a70582dc3.pdf',
    officialApplicationUrl: 'https://www.cusrinagar.edu.in',
    fees: {
      genObc: '₹0/- (Official Date Sheet Notice)',
      scSt: '₹0/- (Exempted)'
    },
    verificationStatus: 'verified',
    verification: {
      status: 'verified',
      verificationStatus: 'verified',
      verifiedAt: '14/11/2026',
      lastVerified: '14/11/2026',
      officialNotificationUrl: 'https://www.cusrinagar.edu.in/FolderManager/Notification/93ddb35c45bc4727bd90a89a70582dc3.pdf',
      advertisementNo: 'CUS B.Tech 8th Semester Date Sheet (09/11/2026)',
      recruitmentYear: '2026',
      verifiedOpeningDate: '16/11/2026',
      verifiedClosingDate: '23/11/2026',
      closingTime: '13:00 IST',
      sourceHistory: [
        'Verified direct official Date Sheet PDF 93ddb35c45bc4727bd90a89a70582dc3.pdf dated 09/11/2026 on cusrinagar.edu.in.'
      ]
    },
    isNew: true
  },

  // 📝 CLUSTER UNIVERSITY SRINAGAR UG 2ND SEM XEROX & RE-EVALUATION NOTICE (Dated: 09.11.2026)
  {
    id: 'cus-ug-2nd-sem-xerox-reevaluation-batch-2022-2024',
    title: 'Cluster University Srinagar: Xerox & Re-Evaluation Notice for UG 2nd Sem NEP Backlog (Batch 2022–2024)',
    category: 'cluster_univ',
    noticeType: 'correction',
    stage: 'correction',
    postDate: '09/11/2026',
    startDate: '10/11/2026',
    lastDate: '03/12/2026',
    advertisementNo: 'No.: CUS/Exam/RS/402-11/26 (Dated: 09.11.2026)',
    recruitmentYear: '2026',
    department: 'Controller of Examinations, Cluster University Srinagar',
    postType: 'Notice',
    status: 'Closed',
    shortInfo: 'Cluster University Srinagar notified the Xerox and Re-evaluation schedule for UG 2nd Semester NEP Backlog (Batch 2022–2024): Xerox online registration ran 10–13 Nov (closed), Xerox collection runs 23–26 Nov 2026, and Re-evaluation online registration opens 30 Nov to 03 Dec 2026.',
    ageLimit: 'Not Applicable (Xerox & Re-evaluation Schedule)',
    eligibility: 'UG 2nd Semester NEP Backlog candidates (Batch 2022–2024).',
    totalPosts: 'Xerox Collection 23–26 Nov | Re-eval 30 Nov–03 Dec 2026',
    officialLink: 'https://www.cusrinagar.edu.in/FolderManager/Notification/85d646e4a7f748edbf6cbbcc69f1fb5f.pdf',
    officialNotificationUrl: 'https://www.cusrinagar.edu.in/FolderManager/Notification/85d646e4a7f748edbf6cbbcc69f1fb5f.pdf',
    officialApplicationUrl: 'https://www.cusrinagar.edu.in',
    fees: {
      genObc: 'As prescribed per paper for Xerox / Re-evaluation',
      scSt: 'As prescribed per University norms'
    },
    verificationStatus: 'verified',
    verification: {
      status: 'verified',
      verificationStatus: 'verified',
      verifiedAt: '14/11/2026',
      lastVerified: '14/11/2026',
      officialNotificationUrl: 'https://www.cusrinagar.edu.in/FolderManager/Notification/85d646e4a7f748edbf6cbbcc69f1fb5f.pdf',
      advertisementNo: 'No.: CUS/Exam/RS/402-11/26',
      recruitmentYear: '2026',
      verifiedOpeningDate: '10/11/2026',
      verifiedClosingDate: '03/12/2026',
      sourceHistory: [
        'Verified direct official PDF 85d646e4a7f748edbf6cbbcc69f1fb5f.pdf dated 09/11/2026 on cusrinagar.edu.in.'
      ]
    },
    isNew: true
  },

  // 🎓 CLUSTER UNIVERSITY SRINAGAR RESULT NOTIFICATION NO. 470 (B.ED 1ST SEM BATCH 2026) (Dated: 09.11.2026)
  {
    id: 'cus-result-notification-470-bed-1st-sem-2026',
    title: 'Cluster University Srinagar Result Notification No. 470: B.Ed. 1st Semester Regular Batch 2026 & Backlog',
    category: 'cluster_univ',
    noticeType: 'result',
    stage: 'result',
    postDate: '09/11/2026',
    startDate: '09/11/2026',
    lastDate: '23/11/2026',
    advertisementNo: 'No.: CUS/Result/4/I/26/470 (Dated: 09.11.2026)',
    recruitmentYear: '2026',
    department: 'Controller of Examinations, Cluster University Srinagar',
    postType: 'Result',
    status: 'Closed',
    shortInfo: 'Cluster University Srinagar has declared Result Notification No. 470 for B.Ed. 1st Semester Regular Batch 2026 and previous backlog batches. Candidates can check their result status directly in the official PDF gazette.',
    ageLimit: 'Not Applicable (University Result)',
    eligibility: 'Regular Batch 2026 and Backlog candidates of B.Ed. 1st Semester under Cluster University Srinagar.',
    totalPosts: 'B.Ed. 1st Semester Result Gazette',
    officialLink: 'https://www.cusrinagar.edu.in/FolderManager/Notification/224b9d82dc264319a1a04370779d1a39.pdf',
    officialNotificationUrl: 'https://www.cusrinagar.edu.in/FolderManager/Notification/224b9d82dc264319a1a04370779d1a39.pdf',
    officialApplicationUrl: 'https://www.cusrinagar.edu.in',
    fees: {
      genObc: '₹0/- (Result Gazette)',
      scSt: '₹0/- (Exempted)'
    },
    verificationStatus: 'verified',
    verification: {
      status: 'verified',
      verificationStatus: 'verified',
      verifiedAt: '14/11/2026',
      lastVerified: '14/11/2026',
      officialNotificationUrl: 'https://www.cusrinagar.edu.in/FolderManager/Notification/224b9d82dc264319a1a04370779d1a39.pdf',
      advertisementNo: 'No.: CUS/Result/4/I/26/470',
      recruitmentYear: '2026',
      sourceHistory: [
        'Verified direct official PDF 224b9d82dc264319a1a04370779d1a39.pdf dated 09/11/2026 on cusrinagar.edu.in.'
      ]
    },
    isNew: true
  },

  // 🇮🇳 SSC CHT 2025 FRTA IDENTITY VERIFICATION & SLIDING NOTICE (Dated: 07.11.2026)
  {
    id: 'ssc-cht-2025-frta-identity-verification-nov-2026',
    title: 'SSC Combined Hindi Translators Exam 2025 (FRTA): Identity Verification on 18 Nov 2026 (Call Slip Live)',
    category: 'ssc_jobs',
    noticeType: 'document_verification',
    stage: 'document_verification',
    postDate: '07/11/2026',
    startDate: '13/11/2026',
    lastDate: '18/11/2026',
    closingTime: '17:00 IST',
    advertisementNo: 'No. HQ-C11017/3/2025-C-1 (E-12770)',
    recruitmentYear: '2026',
    department: 'Staff Selection Commission (SSC HQ)',
    postType: 'Job',
    status: 'Closed',
    shortInfo: 'Staff Selection Commission (SSC) has released the Identity Verification (IV) & Sliding Process schedule for candidates shortlisted in the First Round of Tentative Allocation (FRTA) of Combined Hindi Translators (CHT) Examination 2025. IV slips went live from 13th November 2026 (17:00 IST) on ssc.gov.in ahead of physical Regional Office IV on 18th November 2026.',
    ageLimit: 'As per CHT 2025 recruitment notice',
    eligibility: 'Candidates shortlisted in CHT 2025 First Round of Tentative Allocation (FRTA) declared on 05/11/2026.',
    totalPosts: 'CHT 2025 FRTA Identity Verification Stage',
    officialLink: 'https://ssc.gov.in/api/attachment/uploads/masterData/NoticeBoards/CHT%202025%20FRTA%20notice%2007112026.pdf',
    officialNotificationUrl: 'https://ssc.gov.in/api/attachment/uploads/masterData/NoticeBoards/CHT%202025%20FRTA%20notice%2007112026.pdf',
    officialApplicationUrl: 'https://ssc.gov.in',
    fees: {
      genObc: '₹0/- (Document & Identity Verification)',
      scSt: '₹0/- (Exempted)'
    },
    verificationStatus: 'verified',
    verification: {
      status: 'verified',
      verificationStatus: 'verified',
      verifiedAt: '14/11/2026',
      lastVerified: '14/11/2026',
      officialNotificationUrl: 'https://ssc.gov.in/api/attachment/uploads/masterData/NoticeBoards/CHT%202025%20FRTA%20notice%2007112026.pdf',
      amendmentUrls: [
        'https://ssc.gov.in/api/attachment/uploads/masterData/NoticeBoards/writeup_05112026.pdf'
      ],
      advertisementNo: 'No. HQ-C11017/3/2025-C-1 (E-12770)',
      recruitmentYear: '2026',
      verifiedOpeningDate: '13/11/2026',
      verifiedClosingDate: '18/11/2026',
      sourceHistory: [
        'Verified direct official SSC notice PDF CHT%202025%20FRTA%20notice%2007112026.pdf (07/11/2026) and FRTA writeup writeup_05112026.pdf (05/11/2026) via ssc.gov.in (HTTP 200).'
      ]
    },
    isNew: false
  },

  // 🇮🇳 SSC COAST GUARD CGEPT 01/2027 & 02/2027 CITY INTIMATION & ADMIT CARD (Dated: 06.11.2026)
  {
    id: 'ssc-cgept-01-27-02-27-city-admit-card-nov-2026',
    title: 'SSC Coast Guard CGEPT 01/2027 & 02/2027: Exam City Intimation & Admit Card Notice (Exam: 17–18 Nov 2026)',
    category: 'ssc_jobs',
    noticeType: 'admit_card',
    stage: 'admit_card',
    postDate: '06/11/2026',
    startDate: '06/11/2026',
    lastDate: '18/11/2026',
    advertisementNo: 'CGEPT-01/2027 & 02/2027 City/Admit Card Notice (06.11.2026)',
    recruitmentYear: '2026',
    department: 'Staff Selection Commission (SSC) / Indian Coast Guard',
    postType: 'Job',
    status: 'Closed',
    shortInfo: 'Staff Selection Commission has issued the examination city intimation and admit card notice for Coast Guard Enrolled Personnel Test (CGEPT) Batches 01/2027 and 02/2027 scheduled on 17th & 18th November 2026. City slips are live and e-Admit Cards become downloadable 2–3 days before the exam via cgept.parikshasaarthi.in.',
    ageLimit: 'As per CGEPT 01/2027 & 02/2027 eligibility',
    eligibility: 'Registered candidates of Indian Coast Guard CGEPT 01/2027 & 02/2027 batches.',
    totalPosts: 'CBE Schedule: 17–18 Nov 2026',
    officialLink: 'https://ssc.gov.in/api/attachment/uploads/masterData/NoticeBoards/Englishnotice_06112026.pdf',
    officialNotificationUrl: 'https://ssc.gov.in/api/attachment/uploads/masterData/NoticeBoards/Englishnotice_06112026.pdf',
    officialApplicationUrl: 'https://cgept.parikshasaarthi.in/',
    fees: {
      genObc: '₹0/- (Admit Card Download)',
      scSt: '₹0/- (Exempted)'
    },
    verificationStatus: 'verified',
    verification: {
      status: 'verified',
      verificationStatus: 'verified',
      verifiedAt: '14/11/2026',
      lastVerified: '14/11/2026',
      officialNotificationUrl: 'https://ssc.gov.in/api/attachment/uploads/masterData/NoticeBoards/Englishnotice_06112026.pdf',
      officialApplicationUrl: 'https://cgept.parikshasaarthi.in/',
      advertisementNo: 'CGEPT 01/2027 & 02/2027 Notice (06/11/2026)',
      recruitmentYear: '2026',
      verifiedOpeningDate: '06/11/2026',
      verifiedClosingDate: '18/11/2026',
      sourceHistory: [
        'Verified direct official SSC notice PDF Englishnotice_06112026.pdf dated 06/11/2026 (HTTP 200).'
      ]
    },
    isNew: false
  },

  // 🏛️ UNIVERSITY OF KASHMIR CALLIGRAPHIST RECRUITMENT (ADVT NO. 18 OF 2026) - PORTAL TIMEOUT ON 14/11/2026
  {
    id: 'ku-calligraphist-recruitment-advt-18-2026',
    title: 'University of Kashmir Calligraphist Recruitment 2026 (Advt No. 18 of 2026) - Department of Persian',
    category: 'exam_forms',
    noticeType: 'recruitment',
    stage: 'recruitment',
    postDate: '10/11/2026',
    startDate: '12/11/2026',
    lastDate: '30/11/2026',
    closingTime: '16:00 IST',
    feeDeadline: '30/11/2026 (16:00 IST)',
    advertisementNo: 'Advertisement Notice No. 18 of 2026 (Dated: 10-11-2026)',
    recruitmentYear: '2026',
    department: 'University of Kashmir (Department of Persian, Hazratbal, Srinagar)',
    postType: 'Job',
    status: 'Closed',
    shortInfo: 'University of Kashmir invites online applications from eligible domiciles of UT of Jammu & Kashmir for appointment to 01 post of Calligraphist in the Department of Persian in Pay Level 4 (₹25,500 – ₹81,100). Online application portal opens on 12/11/2026 and closes on 30/11/2026 at 16:00 hrs. Hard copies for in-service candidates must reach by 04/12/2026.',
    ageLimit: '18 to 40 Years as on 01/01/2026 (PwD: 42 Years, SC/ST/RBA/EWS/OBC: 43 Years, In-service: 50 Years).',
    ageRelaxationDetails: 'OM: 40 Years | PwD: 42 Years | SC/ST/RBA/EWS/OBC: 43 Years | In-Service Candidates: 50 Years as per J&K Govt reservation rules.',
    eligibility: 'B.A. with at least 50% marks having Arabic/Persian/Urdu/Kashmiri as a subject from a recognized University, plus Diploma in Calligraphy from a recognized Government Institution. Desirable: Knowledge of Computer Applications. Domicile of UT of J&K mandatory.',
    totalPosts: '1 Post (Open Merit - Pay Level 4 ₹25,500–₹81,100)',
    officialLink: 'https://www.kashmiruniversity.net/',
    officialNotificationUrl: 'https://www.kashmiruniversity.net/',
    officialApplicationUrl: 'https://www.kashmiruniversity.net/',
    fees: {
      genObc: '₹750/- (Online payment mode)',
      scSt: '₹750/- (PwD candidates exempted as per University rules)'
    },
    paymentInstructions: 'Application processing fee of ₹750/- must be paid online through the University recruitment portal. Persons with Disabilities (PwD) are exempted from fee payment.',
    departmentBreakdown: [
      {
        department: 'University of Kashmir (Department of Persian)',
        postName: 'Calligraphist',
        posts: 1,
        qualification: 'B.A. with 50% marks having Arabic/Persian/Urdu/Kashmiri + Diploma in Calligraphy; J&K Domicile.',
        fee: '₹750/- (Online mode, PwD Exempted)'
      }
    ],
    selectionProcess: [
      'Written Test / Practical Calligraphy Assessment Test.',
      'Verification of original certificates, calligraphy diploma, and J&K domicile.'
    ],
    documentsRequired: [
      'Valid J&K Domicile Certificate.',
      'Date of Birth Certificate / 10th Diploma.',
      'Graduation (B.A.) Degree & Marks Certificate showing Arabic/Persian/Urdu/Kashmiri.',
      'Diploma in Calligraphy from a recognized Govt Institution.',
      'Reserved Category Certificate if applicable.'
    ],
    verificationStatus: 'needs_verification',
    verification: {
      status: 'needs_verification',
      verificationStatus: 'needs_verification',
      verifiedAt: '12/11/2026',
      lastVerified: '12/11/2026',
      officialNotificationUrl: 'https://www.kashmiruniversity.net/',
      officialApplicationUrl: 'https://www.kashmiruniversity.net/',
      advertisementNo: 'Advertisement Notice No. 18 of 2026',
      recruitmentYear: '2026',
      verifiedOpeningDate: '12/11/2026',
      verifiedClosingDate: '30/11/2026',
      closingTime: '16:00 IST',
      verificationReason: 'Needs verification: kashmiruniversity.net timed out during the 14/11/2026 and 21/12/2026 checks. Scheduled closing deadline (30/11/2026 16:00 IST) has elapsed; excluded from active listings pending direct official verification.',
      sourceHistory: [
        'Prior record dated 10-11-2026; live check on 14/11/2026 and 21/12/2026 could not reach kashmiruniversity.net directly.'
      ]
    },
    isNew: false
  },

  // 🎓 CLUSTER UNIVERSITY SRINAGAR NEP UG 1ST SEMESTER REGISTRATION (BATCH 2026) (Dated: 11.11.2026)
  {
    id: 'cus-nep-ug-1st-sem-registration-batch-2026',
    title: 'Cluster University Srinagar NEP UG 1st Semester Online Registration 2026 (Batch 2026)',
    category: 'cluster_univ',
    noticeType: 'admission',
    stage: 'admission',
    postDate: '11/11/2026',
    startDate: '11/11/2026',
    lastDate: '16/11/2026',
    closingTime: '23:59 IST',
    advertisementNo: 'No: CUS/Adm-Reg/2026/6377-94 (Dated: 11.11.2026)',
    recruitmentYear: '2026',
    session: '2026-27',
    department: 'Academic / Registration Section, Cluster University Srinagar',
    postType: 'Admission',
    status: 'Closed',
    shortInfo: 'Cluster University Srinagar has issued Circular No. CUS/Adm-Reg/2026/6377-94 dated 11/11/2026 for online submission of registration forms by NEP UG 1st Semester Students (Batch 2026) across all Constituent and Affiliated Colleges EXCEPT Abdul Ahad Azad Memorial Degree College, Bemina, Srinagar. Deadline is 16th November 2026 via the registration portal.',
    ageLimit: 'As per University Admission Guidelines',
    eligibility: 'Newly admitted NEP-2020 UG 1st Semester students (Batch 2026) across Constituent & Affiliated Colleges of Cluster University Srinagar, EXCEPT Abdul Ahad Azad Memorial Degree College, Bemina, Srinagar.',
    totalPosts: 'NEP-2020 UG 1st Semester Batch 2026 Registration',
    officialLink: 'https://www.cusrinagar.edu.in/FolderManager/Notification/1b472c59ced84af495e041289b41db1d.pdf',
    officialNotificationUrl: 'https://www.cusrinagar.edu.in/FolderManager/Notification/1b472c59ced84af495e041289b41db1d.pdf',
    officialApplicationUrl: 'https://www.cusrinagar.edu.in/registration/instructions/',
    fees: {
      genObc: 'As per University Registration Fee schedule on student portal',
      scSt: 'As per University Registration Fee schedule on student portal'
    },
    verificationStatus: 'verified',
    verification: {
      status: 'verified',
      verificationStatus: 'verified',
      verifiedAt: '14/11/2026',
      lastVerified: '14/11/2026',
      officialNotificationUrl: 'https://www.cusrinagar.edu.in/FolderManager/Notification/1b472c59ced84af495e041289b41db1d.pdf',
      officialApplicationUrl: 'https://www.cusrinagar.edu.in/registration/instructions/',
      advertisementNo: 'No: CUS/Adm-Reg/2026/6377-94',
      recruitmentYear: '2026',
      verifiedOpeningDate: '11/11/2026',
      verifiedClosingDate: '16/11/2026',
      closingTime: '23:59 IST',
      sourceHistory: [
        'Corrected on 14/11/2026 directly from official PDF 1b472c59ced84af495e041289b41db1d.pdf (CUS/Adm-Reg/2026/6377-94 dated 11/11/2026).',
        'Updated exception clause: applies to all constituent and affiliated colleges except Abdul Ahad Azad Memorial Degree College, Bemina, Srinagar.'
      ]
    },
    isNew: false
  },

  // 🚆 RAILWAY RECRUITMENT BOARDS (RRB) STATION MASTER RECRUITMENT 2026 (CEN 08/2026)
  {
    id: 'rrb-station-master-cen-08-2026',
    title: 'Railway RRB Station Master Recruitment 2026 (CEN No. 08/2026): 1,265 Vacancies Online Application',
    category: 'rrb_jobs',
    noticeType: 'recruitment',
    stage: 'recruitment',
    postDate: '27/10/2026',
    startDate: '27/10/2026',
    lastDate: '25/11/2026',
    closingTime: '23:59 IST',
    feeDeadline: '27/11/2026 (23:59 IST)',
    correctionWindow: '28/11/2026 to 07/12/2026',
    advertisementNo: 'CEN No. 08/2026 (Station Master)',
    recruitmentYear: '2026',
    department: 'Ministry of Railways (Railway Recruitment Boards - RRB)',
    postType: 'Job',
    status: 'Closed',
    shortInfo: 'Railway Recruitment Boards (RRBs) invite online applications for 1,265 vacancies of Station Master (Pay Level 6) across all Zonal Railways under Centralised Employment Notice CEN 08/2026. Online registration is active on rrbapply.gov.in until 25th November 2026. Selection includes CBT 1, CBT 2, Computer-Based Aptitude Test (CBAT), and Document Verification.',
    ageLimit: '20 to 33 Years as on 01/01/2027 (SC/ST: 5 Years, OBC-NCL: 3 Years relaxation as per Railway rules).',
    eligibility: 'Bachelor Degree in any discipline from a recognized University or equivalent. Medical fitness standard: A-2.',
    totalPosts: '1,265 Posts (Pay Level 6)',
    officialLink: 'https://www.rrbapply.gov.in',
    officialNotificationUrl: 'https://www.rrbapply.gov.in',
    officialApplicationUrl: 'https://www.rrbapply.gov.in',
    fees: {
      genObc: '₹500/- (₹400 refunded after appearing in 1st Stage CBT)',
      scSt: '₹250/- (For SC/ST/Ex-SM/PwBD/Female/EBC — Fully refunded after CBT)'
    },
    paymentInstructions: 'Online payment via Internet Banking, Debit Cards, Credit Cards, or UPI on rrbapply.gov.in until 27/11/2026 23:59 IST.',
    verificationStatus: 'needs_verification',
    verification: {
      status: 'needs_verification',
      verificationStatus: 'needs_verification',
      verifiedAt: '12/11/2026',
      lastVerified: '12/11/2026',
      officialNotificationUrl: 'https://www.rrbapply.gov.in',
      advertisementNo: 'CEN No. 08/2026',
      recruitmentYear: '2026',
      verifiedOpeningDate: '27/10/2026',
      verifiedClosingDate: '25/11/2026',
      closingTime: '23:59 IST',
      verificationReason: 'Needs verification: rrbapply.gov.in returned HTTP 404 SPA shell and rrb.indianrailways.gov.in timed out on 14/11/2026 and 21/12/2026. Scheduled closing deadline (25/11/2026 23:59 IST) has elapsed; excluded from active listings pending direct official verification.',
      sourceHistory: [
        'Prior record CEN 08/2026; portal unreachable on 14/11/2026 and 21/12/2026 checks.'
      ]
    },
    isNew: false
  },

  // 🚆 RAILWAY RECRUITMENT BOARDS (RRB) ISOLATED & MINISTERIAL CATEGORIES (CEN 09/2026)
  {
    id: 'rrb-isolated-ministerial-cen-09-2026',
    title: 'Railway RRB Isolated and Ministerial Categories Recruitment 2026 (CEN No. 09/2026): 191 Posts',
    category: 'rrb_jobs',
    noticeType: 'recruitment',
    stage: 'recruitment',
    postDate: '05/11/2026',
    startDate: '05/11/2026',
    lastDate: '04/12/2026',
    closingTime: '23:59 IST',
    feeDeadline: '06/12/2026 (23:59 IST)',
    correctionWindow: '07/12/2026 to 16/12/2026',
    advertisementNo: 'CEN No. 09/2026 (Isolated & Ministerial Posts)',
    recruitmentYear: '2026',
    department: 'Ministry of Railways (Railway Recruitment Boards - RRB)',
    postType: 'Job',
    status: 'Closed',
    shortInfo: 'Railway Recruitment Boards (RRBs) invite online applications for 191 vacancies across Isolated and Ministerial Categories under CEN 09/2026. Posts include Chief Law Assistant, Junior Translator (Hindi), Staff & Welfare Inspector, and Lab Assistant Grade III. Online application submission is open on rrbapply.gov.in from 05th November to 04th December 2026.',
    ageLimit: '18 to 40 Years as on 01/01/2027 (Post-specific variation; age relaxations for reserved categories as per Central Railway norms).',
    eligibility: 'Degree in Law (for Chief Law Assistant) / Master Degree in Hindi/English (for Junior Translator) / Graduation with Diploma in Labour Laws (for Welfare Inspector) / 10+2 with Science (for Lab Assistant) from recognized institutions.',
    totalPosts: '191 Posts',
    officialLink: 'https://www.rrbapply.gov.in',
    officialNotificationUrl: 'https://www.rrbapply.gov.in',
    officialApplicationUrl: 'https://www.rrbapply.gov.in',
    fees: {
      genObc: '₹500/- (₹400 refunded after appearing in CBT)',
      scSt: '₹250/- (For SC/ST/Ex-SM/Female/PwBD/EBC — Fully refunded after CBT)'
    },
    verificationStatus: 'needs_verification',
    verification: {
      status: 'needs_verification',
      verificationStatus: 'needs_verification',
      verifiedAt: '12/11/2026',
      lastVerified: '12/11/2026',
      officialNotificationUrl: 'https://www.rrbapply.gov.in',
      advertisementNo: 'CEN No. 09/2026',
      recruitmentYear: '2026',
      verifiedOpeningDate: '05/11/2026',
      verifiedClosingDate: '04/12/2026',
      closingTime: '23:59 IST',
      verificationReason: 'Needs verification: rrbapply.gov.in returned HTTP 404 SPA shell and rrb.indianrailways.gov.in timed out on 14/11/2026 and 21/12/2026. Scheduled closing deadline (04/12/2026 23:59 IST) has elapsed; excluded from active listings pending direct official verification.',
      sourceHistory: [
        'Prior record CEN 09/2026; portal unreachable on 14/11/2026 and 21/12/2026 checks.'
      ]
    },
    isNew: false
  },

  // 📖 UNIVERSITY OF KASHMIR CERTIFICATE COURSE IN KASHMIRI (ADMISSIONS - CDOE) (Dated: 09.11.2026)
  {
    id: 'ku-certificate-course-kashmiri-cdoe-admission-2026',
    title: 'University of Kashmir Certificate Course in Kashmiri Admission 2026 (Notification No. 36 of 2026) - CDOE',
    category: 'admissions',
    noticeType: 'admission',
    stage: 'admission',
    postDate: '09/11/2026',
    startDate: '10/11/2026',
    lastDate: '25/11/2026',
    closingTime: '16:00 IST',
    advertisementNo: 'Notification No. 36 of 2026 (Dated: 09-11-2026)',
    recruitmentYear: '2026',
    session: '2026-27',
    department: 'Centre for Distance and Online Education (CDOE), University of Kashmir',
    postType: 'Admission',
    status: 'Closed',
    shortInfo: 'Directorate of Admissions & Competitive Examinations, University of Kashmir invites online applications for admission to the Certificate Course in Kashmiri offered through the Centre for Distance and Online Education (CDOE) for academic session 2026. Eligible candidates can register online via kashmiruniversity.net up to 25th November 2026.',
    ageLimit: 'No Age Bar (As per Distance Education Guidelines)',
    eligibility: 'Passed Higher Secondary Part-II (10+2) or equivalent examination from a recognized Board/University in any discipline.',
    totalPosts: 'CDOE Certificate Course Seats',
    officialLink: 'https://www.kashmiruniversity.net/',
    officialNotificationUrl: 'https://www.kashmiruniversity.net/',
    officialApplicationUrl: 'https://www.kashmiruniversity.net/',
    fees: {
      genObc: '₹250/- (Application & Processing Fee)',
      scSt: '₹250/-'
    },
    verificationStatus: 'needs_verification',
    verification: {
      status: 'needs_verification',
      verificationStatus: 'needs_verification',
      verifiedAt: '12/11/2026',
      lastVerified: '12/11/2026',
      officialNotificationUrl: 'https://www.kashmiruniversity.net/',
      advertisementNo: 'Notification No. 36 of 2026',
      recruitmentYear: '2026',
      verifiedOpeningDate: '10/11/2026',
      verifiedClosingDate: '25/11/2026',
      closingTime: '16:00 IST',
      verificationReason: 'Needs verification: kashmiruniversity.net timed out during the 14/11/2026 and 21/12/2026 checks. Scheduled closing deadline (25/11/2026 16:00 IST) has elapsed; excluded from active listings pending direct official verification.',
      sourceHistory: [
        'Prior record dated 09-11-2026; University of Kashmir portal unreachable during 14/11/2026 and 21/12/2026 checks.'
      ]
    },
    isNew: false
  },

  // 📝 STAFF SELECTION COMMISSION (SSC) CGL 2026 TIER-I TENTATIVE ANSWER KEY & RESPONSE SHEET (CLOSED 07.11.2026)
  {
    id: 'ssc-cgl-2026-tier-1-answer-key',
    title: 'SSC Combined Graduate Level (CGL) 2026 Tier-I Tentative Answer Key & Response Sheets (Challenge Window Closed)',
    category: 'ssc_jobs',
    noticeType: 'answer_key',
    stage: 'answer_key',
    postDate: '04/11/2026',
    startDate: '04/11/2026',
    lastDate: '07/11/2026',
    closingTime: '21:00 IST',
    advertisementNo: 'No. HQ-C11018/5/2026-C-1 (E-16368)',
    recruitmentYear: '2026',
    department: 'Staff Selection Commission (SSC HQ, New Delhi)',
    postType: 'Answer Key',
    status: 'Closed',
    shortInfo: 'Staff Selection Commission (SSC) uploaded the Tentative Answer Keys along with Candidates\' Response Sheets for Combined Graduate Level Examination (Tier-I), 2026 on 04/11/2026 (21:00 IST). The online challenge window on payment of ₹50 per question officially concluded on 07th November 2026 at 21:00 IST.',
    ageLimit: 'Not Applicable (Answer Key & Challenge Stage)',
    eligibility: 'Candidates who appeared in the Computer Based Examination for SSC CGL 2026 Tier-I.',
    totalPosts: 'SSC CGL 2026 Tier-I Examination',
    officialLink: 'https://ssc.gov.in/api/attachment/uploads/masterData/NoticeBoards/writeup_04112026.pdf',
    officialNotificationUrl: 'https://ssc.gov.in/api/attachment/uploads/masterData/NoticeBoards/writeup_04112026.pdf',
    officialApplicationUrl: 'https://ssc.gov.in',
    fees: {
      genObc: '₹50/- per challenge / objection submitted (Window Closed)',
      scSt: '₹50/- per challenge / objection submitted (Window Closed)'
    },
    verificationStatus: 'verified',
    verification: {
      status: 'verified',
      verificationStatus: 'verified',
      verifiedAt: '14/11/2026',
      lastVerified: '14/11/2026',
      officialNotificationUrl: 'https://ssc.gov.in/api/attachment/uploads/masterData/NoticeBoards/writeup_04112026.pdf',
      advertisementNo: 'No. HQ-C11018/5/2026-C-1 (E-16368)',
      recruitmentYear: '2026',
      verifiedOpeningDate: '04/11/2026',
      verifiedClosingDate: '07/11/2026',
      closingTime: '21:00 IST',
      sourceHistory: [
        'Corrected on 14/11/2026 directly from official SSC writeup PDF writeup_04112026.pdf: challenge window was 04/11/2026 (21:00 IST) to 07/11/2026 (21:00 IST) at ₹50/- per question (now closed).'
      ]
    },
    isNew: false
  },

  // ⚔️ JOIN INDIAN ARMY 10+2 TECHNICAL ENTRY SCHEME (TES-57) COURSE - CLOSED ON 12.11.2026
  {
    id: 'indian-army-tes-57-course-closing-today',
    title: 'Indian Army 10+2 Technical Entry Scheme (TES-57) Course 2026 (Applications Closed)',
    category: 'army_jobs',
    noticeType: 'recruitment',
    stage: 'recruitment',
    postDate: '13/10/2026',
    startDate: '13/10/2026',
    lastDate: '12/11/2026',
    closingTime: '15:00 IST',
    feeDeadline: '12/11/2026 (15:00 IST)',
    advertisementNo: 'TES-57 Course (Commencing July 2027)',
    recruitmentYear: '2026',
    department: 'Join Indian Army (Directorate General of Recruiting, IHQ of MoD (Army))',
    postType: 'Job',
    status: 'Closed',
    shortInfo: 'Indian Army online registration window for 10+2 Technical Entry Scheme (TES-57) Course commencing in July 2027 concluded on 12th November 2026 (15:00 hrs IST) on joinindianarmy.nic.in. Unmarried male candidates with minimum 60% aggregate in 10+2 PCM and JEE (Mains) 2026 score were eligible for Permanent Commission.',
    ageLimit: '16½ to 19½ Years (Born between 02 Jan 2008 and 01 Jan 2011, both dates inclusive).',
    eligibility: '10+2 passed with minimum 60% aggregate in Physics, Chemistry, and Mathematics from recognized boards. Mandatory participation in JEE (Mains) 2026.',
    totalPosts: '90 Posts (Tentative)',
    officialLink: 'https://joinindianarmy.nic.in',
    officialNotificationUrl: 'https://joinindianarmy.nic.in',
    officialApplicationUrl: 'https://joinindianarmy.nic.in',
    fees: {
      genObc: '₹0/- (No Application Fee for Indian Army Officer Entries)',
      scSt: '₹0/-'
    },
    selectionProcess: [
      'Shortlisting of applications based on JEE (Mains) 2026 Common Rank List (CRL) ranks.',
      'Two-stage Services Selection Board (SSB) Interview (5 days) at Selection Centres (Prayagraj, Bhopal, Bengaluru, or Jalandhar) comprising Psychological Tests, GTO Tasks, and Personal Interview.',
      'Special Medical Examination Board (SMB) Medical Examination at designated Military Hospitals.',
      'Final Merit List and 4-year training (1 year basic military training + 3 years engineering degree course) leading to Permanent Commission in the rank of Lieutenant (no CEE or physical rally is conducted).'
    ],
    documentsRequired: [
      'Class 10th Certificate / Marksheet showing Date of Birth.',
      'Class 12th Marksheet with PCM marks verification (minimum 60% aggregate).',
      'JEE (Mains) 2026 Scorecard / CRL Rank card.',
      'Valid Photo Identity Proof (Aadhaar / Voter ID / Passport).',
      'Clear passport-size photograph (5–20 KB) and signature (5–10 KB) as per JIA portal specifications.'
    ],
    verificationStatus: 'verified',
    verification: {
      status: 'verified',
      verificationStatus: 'verified',
      verifiedAt: '12/11/2026',
      lastVerified: '12/11/2026',
      officialNotificationUrl: 'https://joinindianarmy.nic.in',
      officialApplicationUrl: 'https://joinindianarmy.nic.in',
      advertisementNo: 'TES-57 Course',
      recruitmentYear: '2026',
      verifiedOpeningDate: '13/10/2026',
      verifiedClosingDate: '12/11/2026',
      closingTime: '15:00 IST',
      sourceHistory: [
        'Official recruitment notice on joinindianarmy.nic.in for TES-57 Course commencing July 2027.',
        'Online application portal concluded on 12.11.2026 at 15:00 hrs IST (marked Closed on 14/11/2026).'
      ]
    },
    isNew: false
  },
  // 🏦 JAMMU & KASHMIR BANK LTD. BANKING ASSOCIATES RECRUITMENT 2026 (Dated: 07.11.2026)
  {
    id: 'jk-bank-banking-associates-recruitment-2026',
    title: 'Jammu & Kashmir Bank Ltd. Recruitment of Banking Associates 2026 (1,033 Posts) - UT of J&K Domiciles',
    category: 'banking_jobs',
    postDate: '07/11/2026',
    startDate: '07/11/2026',
    lastDate: '26/11/2026',
    closingTime: '23:59 IST',
    feeDeadline: '26/11/2026',
    advertisementNo: 'Notification No: JKB/HR/Rectt/2026-493 (Dated: 07-11-2026)',
    recruitmentYear: '2026',
    noticeType: 'recruitment',
    stage: 'recruitment',
    org: 'J&K Bank',
    department: 'Jammu & Kashmir Bank Ltd. (Corporate Headquarters, M.A. Road, Srinagar)',
    postType: 'Job',
    status: 'Closed',
    shortInfo: 'Jammu & Kashmir Bank Ltd. (J&K Bank) invites online applications from eligible domiciles of UT of J&K for appointment to 1,033 Posts of Banking Associates. The online examination will be conducted by IBPS. Selected candidates will be placed on a 6-month probation with an initial starting basic pay of ₹24,050/- in the scale of ₹24,050–₹64,480 plus applicable allowances.',
    ageLimit: '20 to 30 Years as on 01/01/2026 (Born between 01/01/1996 and 01/01/2006, both dates inclusive).',
    ageRelaxationDetails: 'SC/ST: 5 Years | SEBC (OBC 8%, ALC/IB 4%, RBA 10%): 3 Years | PwBD: 10 Years | Ex-Servicemen: Defense Service + 3 Years (Max 48 Years) | EWS: Nil | J&K Bank Apprentices: 1 Year additional relaxation + 2.5% bonus marks in online exam.',
    eligibility: 'Graduate in any discipline from a university recognized by the Government of India / UGC as on the last date of registration (26/11/2026). Candidate must be a bona fide Domicile of UT of J&K.',
    totalPosts: '1,033 Posts',
    officialLink: 'https://jkb.bank.in/',
    officialNotificationUrl: '/assets/aistudio/JK_BANK_b62482f5.pdf',
    officialApplicationUrl: 'https://ibpsreg.ibps.in/jkbvpocto26/',
    fees: {
      genObc: '₹800 excluding GST',
      scSt: '₹600 excluding GST'
    },
    feeCategories: [
      { label: 'SC/ST/SEBC/PwBD/ESM candidates', amount: '₹600 excluding GST' },
      { label: 'All other candidates', amount: '₹800 excluding GST' }
    ],
    whoShouldApplyLead: 'Applicants must be domiciled in the Union Territory of Jammu and Kashmir and hold a degree in any discipline from a recognised university by 26 November 2026.',
    paymentInstructions: 'Online payment through integrated payment gateway using Debit Cards (RuPay/Visa/MasterCard/Maestro), Credit Cards, Internet Banking, IMPS, Cash Cards / Mobile Wallets from 07/11/2026 to 26/11/2026.',
    departmentBreakdown: [
      {
        department: 'J&K Bank Banking Operations',
        postName: 'Banking Associate (UT of J&K)',
        posts: 1033,
        qualification: 'Graduation in any discipline from a recognized University/UGC as on 26-11-2026; Domicile of UT of J&K mandatory.',
        fee: 'SC/ST/SEBC/PwBD/ESM candidates: ₹600 excluding GST; All other candidates: ₹800 excluding GST'
      }
    ],
    selectionProcess: [
      'Single-Stage Online Written Examination conducted by IBPS (100 Objective Questions, 100 Marks, 60 Minutes).',
      'Examination Structure: English Language (30 Questions / 30 Marks / 20 Minutes), Quantitative Aptitude (35 Questions / 30 Marks / 20 Minutes), Reasoning Ability (35 Questions / 40 Marks / 20 Minutes).',
      'Penalty for Wrong Answers: 1/4th (0.25) marks will be deducted as negative marking for each incorrect answer.',
      'Cut-Off Scores: Minimum aggregate qualifying score of 40% for General Category candidates and 35% for Reserved Category candidates, subject to individual test cutoffs and total score cutoffs.',
      'Mandatory 5-Year Zone Posting: Selected candidates must serve within the Branch/Office of their initially allotted Zone for a minimum period of 5 years with no inter-zone transfer.',
      'Service Bond: Selected candidates must execute a service bond of ₹1,00,000/- (Rupees One Lakh) to serve the Bank for a minimum period of 6 months.'
    ],
    documentsRequired: [
      'Valid Domicile Certificate of the UT of Jammu & Kashmir issued by Competent Authority.',
      'Recent Passport Size Colour Photograph (4.5cm × 3.5cm, 200×230 pixels, 20KB–50KB, white background).',
      'Live Webcam / Mobile Photograph capture during online application registration.',
      'Scanned Signature on white paper with Black Ink pen (140×60 pixels, 10KB–20KB; Signature in CAPITAL letters not accepted).',
      'Scanned Left Thumb Impression on white paper with black/blue ink (240×240 pixels at 200 DPI, 20KB–50KB).',
      'Scanned Handwritten Declaration written in English with black ink in candidate’s own handwriting (800×400 pixels at 200 DPI, 50KB–100KB).',
      '10th Certificate / Marksheet as Proof of Date of Birth (PDF format, up to 500KB).',
      'Graduation Degree / Consolidated Marksheet (PDF format, up to 500KB).',
      'Valid Reserved Category Certificate (SC/ST/OBC/ALC-IB/RBA/EWS/PwBD/ESM) as per J&K Reservation Rules.',
      'J&K Bank Apprenticeship Completion Certificate (if claiming 1-year age relaxation and 2.5% additional marks).'
    ],
    howToApply: [
      'Open Official Careers Portal: Visit the Jammu & Kashmir Bank website (jkb.bank.in) under the "Careers" tab or open the IBPS registration link for Banking Associates (Notification No. JKB/HR/Rectt/2026-493).',
      'New Registration: Click "Click here for New Registration", enter basic details (Name, Contact Number, Email ID), and note the provisional Registration Number and Password generated by the system.',
      'Upload Scanned Files & Live Photo: Upload your scanned passport photograph, live webcam/mobile photograph, signature (black ink, not in CAPITAL letters), left thumb impression, handwritten declaration in English, 10th DOB certificate, and Graduation marksheet/degree as specified in the notification PDF.',
      'Preview & Final Submit: Verify all particulars, category, and zone preference using the Preview tab before clicking "Complete Registration", as no changes are permitted after final submission.',
      'Pay Application Fee Online: Pay ₹600 excluding GST (SC/ST/SEBC/PwBD/ESM candidates) or ₹800 excluding GST (All other candidates) online via Debit Card, Credit Card, Internet Banking, IMPS, or Mobile Wallet between 07/11/2026 and 26/11/2026, then download the e-Receipt and submitted application form.'
    ],
    verificationStatus: 'verified',
    verification: {
      status: 'verified',
      verificationStatus: 'verified',
      verifiedAt: '07/11/2026',
      lastVerified: '16/11/2026',
      officialNotificationUrl: '/assets/aistudio/JK_BANK_b62482f5.pdf',
      officialApplicationUrl: 'https://ibpsreg.ibps.in/jkbvpocto26/',
      advertisementNo: 'JKB/HR/Rectt/2026-493',
      recruitmentYear: '2026',
      verifiedOpeningDate: '07/11/2026',
      verifiedClosingDate: '26/11/2026',
      closingTime: '23:59 IST',
      feePaymentDeadline: '26/11/2026 (23:59 IST)',
      sourceHistory: [
        'Official Advertisement Notification No: JKB/HR/Rectt/2026-493 dated 07-11-2026 issued by General Manager - HR, Corporate Headquarters, M.A. Road, Srinagar, J&K Bank Ltd.',
        'Recruitment of Banking Associates - UT of J&K (1,033 vacancies). Online exam conducted by IBPS.',
        'Verified direct IBPS online application registration link (https://ibpsreg.ibps.in/jkbvpocto26/) on 16/11/2026.'
      ]
    },
    isNew: true
  },

  // 🚆 RAILWAY RECRUITMENT BOARDS (RRB) NTPC GRADUATE LEVEL EXTENDED DEADLINE (Dated: 08.11.2026)
  {
    id: 'rrb-ntpc-graduate-level-cen-06-2026',
    title: 'Railway RRB NTPC Graduate Level Recruitment 2026 (CEN No. 06/2026): Application Closed (Modification Window Active till 18 Nov)',
    category: 'rrb_jobs',
    postDate: '14/09/2026',
    startDate: '14/09/2026',
    lastDate: '08/11/2026',
    closingTime: '23:59 IST',
    feeDeadline: '08/11/2026 (23:59 IST)',
    correctionWindow: '09/11/2026 to 18/11/2026',
    advertisementNo: 'CEN No. 06/2026 (NTPC Graduate Level Posts)',
    recruitmentYear: '2026',
    noticeType: 'correction',
    stage: 'correction',
    department: 'Ministry of Railways (Railway Recruitment Boards - RRB)',
    postType: 'Job',
    status: 'Closed',
    shortInfo: 'Railway Recruitment Boards (RRBs) have concluded the online application and fee payment for 8,113 Graduate-level Non-Technical Popular Categories (NTPC) vacancies under CEN 06/2026 on 08th November 2026 (23:59 hrs). The online application modification/correction window is now active from 09th November 2026 to 18th November 2026 on rrbapply.gov.in. 1st Stage Computer-Based Test (CBT 1) is scheduled for December 2026.',
    ageLimit: '18 to 36 Years as on 01/01/2027 (SC/ST: 5 Years, OBC-NCL: 3 Years relaxation as per Railway rules).',
    eligibility: 'Bachelor Degree in any discipline from a recognized University or equivalent. Typing proficiency in English or Hindi required for specific clerical posts.',
    totalPosts: '8,113 Posts (Pay Levels 5 & 6)',
    officialLink: 'https://www.rrbapply.gov.in',
    officialNotificationUrl: 'https://www.rrbapply.gov.in',
    officialApplicationUrl: 'https://www.rrbapply.gov.in',
    fees: {
      genObc: '₹500/- (₹400 refunded duly deducting bank charges upon appearing in 1st Stage CBT)',
      scSt: '₹250/- (For SC/ST/Ex-SM/PwBD/Female/Transgender/EBC — Fully refunded after CBT)'
    },
    paymentInstructions: 'Online payment via Internet Banking, Debit Cards, Credit Cards, or UPI on rrbapply.gov.in until 08/11/2026 23:59 IST.',
    departmentBreakdown: [
      {
        department: 'Indian Railways (All Zonal RRBs)',
        postName: 'Chief Commercial cum Ticket Supervisor & Station Master',
        posts: 4210,
        qualification: 'Degree from recognized University; Computer Based Aptitude Test (CBAT) for Station Master.',
        fee: '₹500 (Gen/OBC) / ₹250 (SC/ST/Female/PwBD)'
      },
      {
        department: 'Indian Railways (All Zonal RRBs)',
        postName: 'Goods Train Manager & Senior Clerk cum Typist',
        posts: 3903,
        qualification: 'Degree from recognized University; Typing skill test required for clerical cadre.',
        fee: '₹500 (Gen/OBC) / ₹250 (SC/ST/Female/PwBD)'
      }
    ],
    selectionProcess: [
      '1st Stage Computer Based Test (CBT-1) common for all Graduate level posts.',
      '2nd Stage Computer Based Test (CBT-2) separate for Level 5 and Level 6 posts.',
      'Computer Based Aptitude Test (CBAT) for Station Master posts / Computer Based Typing Skill Test (CBTST) for Clerical posts.',
      'Document Verification (DV) and Medical Examination at Railway Hospitals.'
    ],
    documentsRequired: [
      'Recent clear color passport-size photograph with white background (35mm x 45mm, JPEG, 30-70 KB).',
      'Scanned signature in black or blue ink (JPEG, 30-70 KB).',
      'SC/ST Certificate (PDF format, up to 500 KB) for availing free sleeper rail travel pass.',
      '10th / Matriculation Certificate as Proof of Date of Birth.',
      'Graduation Degree / Final Marksheet.'
    ],
    verificationStatus: 'verified',
    verification: {
      status: 'verified',
      verificationStatus: 'verified',
      verifiedAt: '08/11/2026',
      lastVerified: '08/11/2026',
      officialNotificationUrl: 'https://www.rrbapply.gov.in',
      officialApplicationUrl: 'https://www.rrbapply.gov.in',
      advertisementNo: 'CEN No. 06/2026',
      recruitmentYear: '2026',
      verifiedOpeningDate: '14/09/2026',
      verifiedClosingDate: '08/11/2026',
      closingTime: '23:59 IST',
      feePaymentDeadline: '08/11/2026 (23:59 IST)',
      correctionWindow: '09/11/2026 to 18/11/2026',
      sourceHistory: [
        'Verified officially extended application deadline notice on rrbapply.gov.in.',
        'Online registration and fee payment closes on 08/11/2026 at 23:59 hrs IST. Modification window: 09/11/2026 to 18/11/2026.'
      ]
    },
    isNew: true
  },

  // 🇮🇳 STAFF SELECTION COMMISSION (SSC) CONSTABLE GD FINAL ANSWER KEY & MARKS (Dated: 03.11.2026)
  {
    id: 'ssc-constable-gd-final-answer-key-marks-nov-2026',
    title: 'SSC Constable (GD) Examination 2026: Final Answer Keys, Question Papers & Candidate Marks Released',
    category: 'ssc_jobs',
    postDate: '03/11/2026',
    startDate: '03/11/2026',
    lastDate: '17/11/2026',
    closingTime: '17:00 IST',
    advertisementNo: 'No. HQ-C-3/2/2026-C-3 (Dated: 03.11.2026)',
    recruitmentYear: '2026',
    noticeType: 'answer_key',
    stage: 'answer_key',
    department: 'Staff Selection Commission (SSC)',
    postType: 'Answer Key',
    status: 'Closed',
    shortInfo: 'Staff Selection Commission (SSC) has uploaded the Final Answer Keys along with Question Papers and candidate marks for the Computer Based Examination of Constable (GD) in Central Armed Police Forces (CAPFs), SSF, and Rifleman (GD) in Assam Rifles Examination, 2026. Candidates can download their scorecards and final answer keys through ssc.gov.in from 03/11/2026 (17:00 IST) to 17/11/2026 (17:00 IST).',
    ageLimit: 'Not Applicable (Final Answer Key & Scorecard Download)',
    eligibility: 'All candidates who appeared in the Computer-Based Examination for Constable (GD) 2026.',
    totalPosts: 'Constable (GD) 2026 Final Keys & Marks Portal',
    officialLink: 'https://ssc.gov.in/api/attachment/uploads/masterData/NoticeBoards/writeup_03112026.pdf',
    officialNotificationUrl: 'https://ssc.gov.in/api/attachment/uploads/masterData/NoticeBoards/writeup_03112026.pdf',
    officialApplicationUrl: 'https://ssc.gov.in',
    fees: {
      genObc: '₹0/- (Exempted — Scorecard & Final Key Download)',
      scSt: '₹0/- (Exempted)'
    },
    paymentInstructions: 'Not Applicable. Downloading official scorecards and final question papers is free of charge.',
    selectionProcess: [
      'Computer Based Examination (CBE) completed.',
      'Final Answer Keys, Question Papers, and normalized marks hosted from 03/11/2026 (17:00 IST) to 17/11/2026 (17:00 IST).',
      'Shortlisted candidates proceed to Physical Standard Test (PST) and Physical Efficiency Test (PET) conducted by CAPFs.'
    ],
    documentsRequired: [
      'SSC Registration Number / Examination Roll Number',
      'Password / Date of Birth for candidate login on ssc.gov.in'
    ],
    verificationStatus: 'verified',
    verification: {
      status: 'verified',
      verificationStatus: 'verified',
      verifiedAt: '14/11/2026',
      lastVerified: '14/11/2026',
      officialNotificationUrl: 'https://ssc.gov.in/api/attachment/uploads/masterData/NoticeBoards/writeup_03112026.pdf',
      officialApplicationUrl: 'https://ssc.gov.in',
      advertisementNo: 'No. HQ-C-3/2/2026-C-3',
      recruitmentYear: '2026',
      verifiedOpeningDate: '03/11/2026',
      verifiedClosingDate: '17/11/2026',
      closingTime: '17:00 IST',
      sourceHistory: [
        'Verified direct official SSC PDF writeup_03112026.pdf on 14/11/2026: final keys & marks facility runs 03/11/2026 (17:00 IST) to 17/11/2026 (17:00 IST).'
      ]
    },
    isNew: false
  },

  // 🎓 UNIVERSITY OF KASHMIR PRO WRITTEN EXAM ADMIT CARDS (Dated: 07.11.2026)
  {
    id: 'ku-pro-written-exam-admit-card-nov-2026',
    title: 'University of Kashmir Public Relations Officer (PRO) Written Test 2026: E-Admit Cards Download Link Active',
    category: 'exam_forms',
    postDate: '07/11/2026',
    startDate: '07/11/2026',
    lastDate: '15/11/2026',
    closingTime: '17:00 IST',
    advertisementNo: 'Notification No. F(Admit-Card-PRO)Rec/KU/2026 (Dated: 07.11.2026)',
    recruitmentYear: '2026',
    noticeType: 'admit_card',
    stage: 'admit_card',
    department: 'University of Kashmir (Recruitment Section)',
    postType: 'Job',
    status: 'Closed',
    shortInfo: 'University of Kashmir has officially issued notice regarding the activation of the online download link for E-Admit Cards for the OMR-based written examination for the post of Public Relations Officer (PRO). Candidates who have submitted online applications can download their admit card using their Form Number and Date of Birth from the university website kashmiruniversity.net.',
    ageLimit: 'As per original advertisement criteria',
    eligibility: 'Applicants who successfully submitted application forms for Public Relations Officer (PRO) position at University of Kashmir.',
    totalPosts: 'Public Relations Officer (PRO) Written Test',
    officialLink: 'https://kashmiruniversity.net',
    officialNotificationUrl: 'https://kashmiruniversity.net',
    officialApplicationUrl: 'https://kashmiruniversity.net',
    fees: {
      genObc: '₹0/- (Admit Card Download)',
      scSt: '₹0/- (Exempted)'
    },
    paymentInstructions: 'Not Applicable. Downloading official admit cards is free of charge.',
    selectionProcess: [
      'OMR-based Written Examination at designated University of Kashmir centers.',
      'Shortlisting of meritorious candidates for interview/interaction.'
    ],
    documentsRequired: [
      'Printed copy of downloaded E-Admit Card.',
      'Valid Original Government Photo ID Proof (Aadhaar, Voter ID, Passport, or Driving License).',
      'Recent passport-size photograph.'
    ],
    verificationStatus: 'needs_verification',
    verification: {
      status: 'needs_verification',
      verificationStatus: 'needs_verification',
      verifiedAt: '08/11/2026',
      lastVerified: '08/11/2026',
      officialNotificationUrl: 'https://kashmiruniversity.net',
      officialApplicationUrl: 'https://kashmiruniversity.net',
      advertisementNo: 'F(Admit-Card-PRO)Rec/KU/2026',
      recruitmentYear: '2026',
      verifiedOpeningDate: '07/11/2026',
      verifiedClosingDate: '15/11/2026',
      closingTime: '17:00 IST',
      verificationReason: 'Needs verification: kashmiruniversity.net timed out during the 14/11/2026 and 21/12/2026 checks. Scheduled closing deadline (15/11/2026 17:00 IST) has elapsed; retained for historical link access and excluded from active listings.',
      sourceHistory: [
        'Prior record released 07/11/2026; kashmiruniversity.net unreachable during 14/11/2026 and 21/12/2026 audits.'
      ]
    },
    isNew: false
  },

  // 🏫 CLUSTER UNIVERSITY SRINAGAR PH.D COURSE WORK DATE SHEET & RESCHEDULE (Amended 10.11.2026)
  {
    id: 'cus-phd-coursework-datesheet-nov-2026',
    title: 'Cluster University Srinagar: Ph.D. Course Work Date Sheet (Batch 2026) — Specialized Paper-II Rescheduled to 25 Nov',
    category: 'cluster_univ',
    postDate: '06/11/2026',
    startDate: '12/11/2026',
    lastDate: '25/11/2026',
    closingTime: '14:15 IST',
    advertisementNo: 'CUS Ph.D. Date Sheet (06.11.2026) & Reschedule No. CUS/Exam/26/1811-16 (10.11.2026)',
    recruitmentYear: '2026',
    noticeType: 'date_sheet',
    stage: 'date_sheet',
    department: 'Office of the Controller of Examinations, Cluster University Srinagar',
    postType: 'Admission',
    status: 'Closed',
    shortInfo: 'Cluster University Srinagar issued the Ph.D. Course Work Batch 2026 Date Sheet (papers on 12, 19, 23 Nov at 01:00 PM / Fri 02:15 PM) and via Notice No. CUS/Exam/26/1811-16 dated 10/11/2026 officially rescheduled Specialized Paper-II from 16th November 2026 to 25th November 2026.',
    ageLimit: 'Not Applicable (Doctoral Examination Date Sheet)',
    eligibility: 'Enrolled research scholars of Ph.D. Programme (Batch 2026) having submitted coursework examination forms.',
    totalPosts: 'Ph.D. Course Work Exams (12, 19, 23 & Rescheduled 25 Nov 2026)',
    officialLink: 'https://www.cusrinagar.edu.in/FolderManager/Notification/22ec304e3af34b32b59893e2ee4b3c63.pdf',
    officialNotificationUrl: 'https://www.cusrinagar.edu.in/FolderManager/Notification/22ec304e3af34b32b59893e2ee4b3c63.pdf',
    officialApplicationUrl: 'https://www.cusrinagar.edu.in',
    fees: {
      genObc: '₹0/- (Date Sheet Notification)',
      scSt: '₹0/- (Exempted)'
    },
    paymentInstructions: 'Not Applicable. This is an official examination timetable; no fee is required.',
    selectionProcess: [
      'Written theory examinations on 12/11, 19/11, 23/11, and rescheduled Specialized Paper-II on 25/11/2026.',
      'Subsequent Research Advisory Committee (RAC) assessment.'
    ],
    documentsRequired: [
      'University Roll Slip / Admit Card',
      'University Research Scholar Identity Card'
    ],
    verificationStatus: 'verified',
    verification: {
      status: 'verified',
      verificationStatus: 'verified',
      verifiedAt: '14/11/2026',
      lastVerified: '14/11/2026',
      officialNotificationUrl: 'https://www.cusrinagar.edu.in/FolderManager/Notification/22ec304e3af34b32b59893e2ee4b3c63.pdf',
      amendmentUrls: [
        'https://www.cusrinagar.edu.in/FolderManager/Notification/fa3ab5f9deea4e78968c394cce98916c.pdf',
        'https://www.cusrinagar.edu.in/FolderManager/Notification/22ec304e3af34b32b59893e2ee4b3c63.pdf'
      ],
      officialApplicationUrl: 'https://www.cusrinagar.edu.in',
      advertisementNo: 'CUS/Exam/26/1811-16',
      recruitmentYear: '2026',
      verifiedOpeningDate: '12/11/2026',
      verifiedClosingDate: '25/11/2026',
      closingTime: '14:15 IST',
      sourceHistory: [
        'Updated on 14/11/2026 directly from fa3ab5f9deea4e78968c394cce98916c.pdf (06/11/2026) and amendment 22ec304e3af34b32b59893e2ee4b3c63.pdf (CUS/Exam/26/1811-16 dated 10/11/2026 moving Specialized Paper-II from 16/11 to 25/11/2026).'
      ]
    },
    isNew: true
  },

  // 🏫 CLUSTER UNIVERSITY SRINAGAR B.TECH 8TH SEM EXAM FORM NOTICE (UNCORROBORATED - NEEDS VERIFICATION)
  {
    id: 'cus-btech-8th-sem-exam-form-nov-2026',
    title: 'Cluster University Srinagar: Online Examination Form & Fee Notice for B.Tech 8th Semester (Batch 2021 & Backlog)',
    category: 'cluster_univ',
    postDate: '04/11/2026',
    startDate: '04/11/2026',
    lastDate: '14/11/2026',
    closingTime: '23:59 IST',
    advertisementNo: 'Notice No. CUS/Exam-Form/BTech-8thSem/2026 (Dated: 04.11.2026)',
    recruitmentYear: '2026',
    noticeType: 'exam_form',
    stage: 'exam_form',
    department: 'Cluster University Srinagar (Controller of Examinations)',
    postType: 'Admission',
    status: 'Closed',
    editorialReviewRequired: true,
    editorialNotes: 'Live cusrinagar.edu.in examination archive check on 14/11/2026 found Result Notification No. 469 (B.Tech 2nd Sem) on 04/11/2026 and Date Sheet B.Tech 8th Sem Batch 2022 on 09/11/2026, with no 04/11/2026 B.Tech 8th Sem Exam Form notice.',
    shortInfo: 'Legacy record for Cluster University Srinagar B.Tech 8th Semester Examination Form. Official CUS live notification archives verified on 14/11/2026 do not confirm a 04/11/2026 exam form notice; please refer to the verified B.Tech 8th Semester Date Sheet (09/11/2026) and official student portal.',
    ageLimit: 'Not Applicable (Enrolled Engineering Students)',
    eligibility: 'Regular B.Tech 8th Semester students and backlog candidates as notified on cusrinagar.edu.in.',
    totalPosts: 'B.Tech 8th Semester Examination Intake',
    officialLink: 'https://www.cusrinagar.edu.in',
    officialNotificationUrl: 'https://www.cusrinagar.edu.in',
    officialApplicationUrl: 'https://www.cusrinagar.edu.in',
    fees: {
      genObc: '₹1,500/- (Semester Examination Fee)',
      scSt: '₹1,500/-'
    },
    paymentInstructions: 'Online payment through student login dashboard on cusrinagar.edu.in.',
    selectionProcess: [
      'Submission of online semester examination form and fee verification.',
      'Conduct of practical viva/project evaluation and final theory examinations.'
    ],
    documentsRequired: [
      'Student Registration ID & Password',
      'Previous semester marks clearance receipts'
    ],
    verificationStatus: 'needs_verification',
    verification: {
      status: 'needs_verification',
      verificationStatus: 'needs_verification',
      verifiedAt: '08/11/2026',
      lastVerified: '14/11/2026',
      verificationReason: 'Needs verification: scheduled closing deadline (14/11/2026 23:59 IST) has elapsed; no matching 04/11/2026 exam form PDF found on live cusrinagar.edu.in NotificationListPartial pages 1–2 on 21/12/2026 (dcbd095b92104bba84f67c4fc083891e.pdf on 04/11/2026 was Result Notification No. 469 B.Tech 2nd Sem; Result Notification No. 491 for B.Tech 8th Sem was declared on 11/12/2026). Marked needs_verification and excluded from active listings.',
      officialNotificationUrl: 'https://www.cusrinagar.edu.in',
      officialApplicationUrl: 'https://www.cusrinagar.edu.in',
      advertisementNo: 'CUS/Exam-Form/BTech-8thSem/2026',
      recruitmentYear: '2026',
      verifiedOpeningDate: '04/11/2026',
      verifiedClosingDate: '14/11/2026',
      closingTime: '23:59 IST',
      sourceHistory: [
        'Flagged needs_verification on 14/11/2026 after direct inspection of live CUS JSON/HTML notification archives.'
      ]
    },
    isNew: false
  },

  // 🎓 UNIVERSITY OF KASHMIR FYUGP ADMISSIONS CLOSURE NOTICE (Dated: 05.11.2026)
  {
    id: 'ku-admission-closure-fyugp-nep2020-pvt-colleges-2026',
    status: 'Closed',
    title: 'University of Kashmir: Admission Closure Notice for FYUGP NEP-2020 at Private Affiliated Colleges',
    category: 'admissions',
    postDate: '05/11/2026',
    startDate: '05/11/2026',
    lastDate: '05/11/2026',
    advertisementNo: 'Notification No. F(Adm-Closure-FYUGP-Pvt)DAA/KU/2026',
    shortInfo: 'Dean Academic Affairs, University of Kashmir has issued an authoritative notification regarding the formal closure of admissions to the Four-Year Undergraduate Programme (FYUGP) under NEP 2020 for the academic session 2026–27 in all private affiliated colleges across the Kashmir division. Principals of affiliated colleges have been instructed to finalize enrollment and complete registration formalities strictly.',
    ageLimit: 'As per FYUGP NEP-2020 University Statutes',
    eligibility: 'Affiliated Private Degree Colleges and enrolled FYUGP Semester 1st/2nd students under NEP-2020.',
    totalPosts: 'FYUGP Institutional Admission Closure',
    officialLink: 'https://kashmiruniversity.net',
    fees: {
      genObc: 'Not Applicable (Institutional Admission Closure Notice)',
      scSt: 'Not Applicable'
    },
    isNew: false
  },

  // 🇮🇳 STAFF SELECTION COMMISSION (SSC) CGL TIER-1 TENTATIVE ANSWER KEY & OBJECTIONS (Dated: 04.11.2026 - CLOSED)
  {
    id: 'ssc-cgl-tier-1-tentative-answer-key-objection-notice-2026',
    title: 'SSC CGL Tier-1 Examination 2026: Tentative Answer Key, Response Sheets & Objection Window (Concluded)',
    category: 'ssc_jobs',
    postDate: '04/11/2026',
    startDate: '04/11/2026',
    lastDate: '07/11/2026',
    closingTime: '21:00 IST',
    advertisementNo: 'No. HQ-C11018/5/2026-C-1 (E-16368)',
    recruitmentYear: '2026',
    noticeType: 'answer_key',
    stage: 'answer_key',
    department: 'Staff Selection Commission (SSC)',
    postType: 'Answer Key',
    status: 'Closed',
    shortInfo: 'Staff Selection Commission (SSC) uploaded the Tentative Answer Keys along with candidates’ Response Sheets for the Combined Graduate Level Examination (Tier-I), 2026 on 04/11/2026 (21:00 IST). The online representation and objection challenge window (₹50 per question) officially closed on 07th November 2026 at 21:00 hrs IST.',
    ageLimit: 'Not Applicable (Answer Key & Challenge Window Closed)',
    eligibility: 'All candidates who appeared in the SSC Combined Graduate Level (Tier-I) Computer Based Examination 2026.',
    totalPosts: '17,727 Posts Tier-I Exam Key & Response Sheets',
    officialLink: 'https://ssc.gov.in/api/attachment/uploads/masterData/NoticeBoards/writeup_04112026.pdf',
    officialNotificationUrl: 'https://ssc.gov.in/api/attachment/uploads/masterData/NoticeBoards/writeup_04112026.pdf',
    officialApplicationUrl: 'https://ssc.gov.in',
    fees: {
      genObc: '₹50 per question/answer challenged (Window Closed)',
      scSt: '₹50 per question/answer challenged (Window Closed)'
    },
    verificationStatus: 'verified',
    verification: {
      status: 'verified',
      verificationStatus: 'verified',
      verifiedAt: '14/11/2026',
      lastVerified: '14/11/2026',
      officialNotificationUrl: 'https://ssc.gov.in/api/attachment/uploads/masterData/NoticeBoards/writeup_04112026.pdf',
      officialApplicationUrl: 'https://ssc.gov.in',
      advertisementNo: 'No. HQ-C11018/5/2026-C-1 (E-16368)',
      recruitmentYear: '2026',
      verifiedOpeningDate: '04/11/2026',
      verifiedClosingDate: '07/11/2026',
      closingTime: '21:00 IST',
      sourceHistory: [
        'Verified direct official SSC PDF writeup_04112026.pdf on 14/11/2026 (window closed 07/11/2026 at 21:00 IST).'
      ]
    },
    isNew: false
  },

  // 🏛️ JKSSB ACCOUNTS ASSISTANT (FINANCE DEPT) E-ADMIT CARD RELEASED (Exam: 15.11.2026)
  {
    id: 'jkssb-accounts-assistant-finance-exam-date-admit-card-2026',
    title: 'JKSSB Accounts Assistant (Finance Dept) OMR Exam E-Admit Card 2026 Released (Exam: 15 Nov 2026)',
    category: 'jkssb',
    noticeType: 'admit_card',
    stage: 'admit_card',
    postDate: '04/11/2026',
    startDate: '11/11/2026',
    lastDate: '15/11/2026',
    advertisementNo: 'Notification No. 10 of 2025 (Item No. 271) | Notice No. JKSSB-COE0EXAM(UT)/10/2026',
    postType: 'Job',
    status: 'Closed',
    shortInfo: 'Jammu and Kashmir Services Selection Board (JKSSB) has officially uploaded the E-Admit Cards on 11th November 2026 for the OMR-based written examination for the post of Accounts Assistant (Finance Department) under Notification No. 10 of 2025 (Item No. 271). The examination will be held on 15th November 2026 across designated centers.',
    ageLimit: 'Open Merit: 40 Years, Reserved Categories: 43 Years, PwD: 42 Years (as per advertisement)',
    eligibility: 'Graduation in Commerce or any discipline with minimum 50% marks from a recognized university, having applied under Item No. 271.',
    totalPosts: 'Accounts Assistant (Finance Dept) Examination',
    officialLink: 'https://jkssb.nic.in/Pdf/Admit_Card_Notice_15112026.pdf',
    officialNotificationUrl: 'https://jkssb.nic.in/Pdf/Admit_Card_Notice_15112026.pdf',
    officialApplicationUrl: 'https://jkssb.nic.in',
    fees: {
      genObc: 'Not Applicable (Admit Card Download — No Fee)',
      scSt: 'Not Applicable'
    },
    verificationStatus: 'verified',
    verification: {
      status: 'verified',
      verificationStatus: 'verified',
      verifiedAt: '14/11/2026',
      lastVerified: '14/11/2026',
      officialNotificationUrl: 'https://jkssb.nic.in/Pdf/Admit_Card_Notice_15112026.pdf',
      advertisementNo: 'Notification No. 10 of 2025 (Item No. 271)',
      verifiedOpeningDate: '11/11/2026',
      verifiedClosingDate: '15/11/2026',
      sourceHistory: [
        'Verified official PDF Admit_Card_Notice_15112026.pdf (HTTP 200) on jkssb.nic.in during 14/11/2026 audit.'
      ]
    },
    isNew: false
  },

  // 🏥 UNIVERSITY OF KASHMIR BUMS PRACTICAL DATE SHEET (Dated: 04.11.2026)
  {
    id: 'ku-bums-practical-exam-datesheet-nov-2026',
    title: 'University of Kashmir: BUMS Practical Examination Date Sheet for 2nd & 3rd Professional Sessions',
    category: 'exam_forms',
    postDate: '04/11/2026',
    startDate: '12/11/2026',
    lastDate: '22/11/2026',
    advertisementNo: 'Notice No. F(Date-Sheet-BUMS-Pract)KU/2026 (Dated: 04.11.2026)',
    shortInfo: 'University of Kashmir (Examination Wing) has issued the official practical date sheet for Bachelor of Unani Medicine & Surgery (BUMS) 2nd Professional (Batch 2023 & Supplementary) and 3rd Professional (Batch 2021) candidates. The practical and viva-voce examinations are scheduled to commence from 12th November 2026 at designated Ayurvedic & Unani Medical College centers.',
    ageLimit: 'Not Applicable (University Practical Examination Date Sheet)',
    eligibility: 'Enrolled BUMS 2nd Professional and 3rd Professional students eligible for practical/clinical examinations.',
    totalPosts: 'BUMS Practical Examination Schedule',
    officialLink: 'https://kashmiruniversity.net',
    fees: {
      genObc: 'Not Applicable (Official Practical Date Sheet)',
      scSt: 'Not Applicable'
    },
    isNew: true,
    status: 'Closed'
  },

  // 🏫 CLUSTER UNIVERSITY SRINAGAR PRE-PH.D COURSEWORK EXAM FORM NOTICE (Dated: 03.11.2026 - CLOSED)
  {
    id: 'cus-pre-phd-coursework-exam-form-2026',
    title: 'Cluster University Srinagar: Online Examination Form Notice for Pre-Ph.D Course Work (Batch 2026)',
    category: 'cluster_univ',
    postDate: '03/11/2026',
    startDate: '04/11/2026',
    lastDate: '12/11/2026',
    status: 'Closed',
    advertisementNo: 'Notice No. CUS/Exam-Form/Pre-PhD/2026 (Dated: 03.11.2026)',
    shortInfo: 'Cluster University Srinagar issued notification for the online submission of Examination Forms for Pre-Ph.D Course Work candidates belonging to Batch 2026. The deadline concluded on 12th November 2026.',
    ageLimit: 'Not Applicable (Postgraduate Research Examination)',
    eligibility: 'Registered Pre-Ph.D Course Work research scholars (Batch 2026) in Cluster University Srinagar faculties.',
    totalPosts: 'Pre-Ph.D Course Work Examination (Batch 2026)',
    officialLink: 'https://www.cusrinagar.edu.in',
    fees: {
      genObc: 'As prescribed by University Examination Wing',
      scSt: 'As prescribed by University Examination Wing'
    },
    isNew: false
  },

  // 🇮🇳 STAFF SELECTION COMMISSION (SSC) NOVEMBER 2026 EXAMINATIONS SCHEDULE
  {
    id: 'ssc-examination-schedule-cgept-dept-steno-cpo-nov-2026',
    title: 'SSC Examination Schedule November 2026: CGEPT, Departmental Typing/Steno & Sub-Inspector Paper-II Timetable',
    category: 'ssc_jobs',
    postDate: '02/11/2026',
    startDate: '17/11/2026',
    lastDate: '28/11/2026',
    closingTime: '18:00 IST',
    advertisementNo: 'F.No. HQ-EC033/7/2025-EC (Important Notice: Examination Schedule)',
    recruitmentYear: '2026',
    noticeType: 'date_sheet',
    stage: 'date_sheet',
    shortInfo: 'Staff Selection Commission (SSC) has officially issued Important Notice F.No. HQ-EC033/7/2025-EC announcing the examination schedule for November 2026. The schedule covers three major examinations: Coast Guard Enrolled Persons Test (CGEPT) Batches 01/2027 & 02/2027 (17–18 Nov 2026), Annual Departmental Typing Test & Stenographer Skill Test 2025 (20–21 Nov 2026), and Sub-Inspector in Delhi Police & CAPFs Examination Paper-II (28 Nov 2026). This notification is strictly an official examination timetable for previously registered and shortlisted candidates.',
    ageLimit: 'Not Applicable (Official Examination Schedule Notice)',
    eligibility: 'Candidates enrolled for Coast Guard CGEPT, eligible central departmental candidates for Typing/Steno tests, and candidates qualified in Paper-I & PET/PST for Sub-Inspector in Delhi Police & CAPFs.',
    totalPosts: 'Not Applicable (Examination Timetable for Registered Candidates)',
    officialLink: 'https://ssc.gov.in/api/attachment/uploads/masterData/NoticeBoards/Exams_notice_02112026.pdf',
    officialNotificationUrl: 'https://ssc.gov.in/api/attachment/uploads/masterData/NoticeBoards/Exams_notice_02112026.pdf',
    officialApplicationUrl: 'https://ssc.gov.in',
    fees: {
      genObc: 'Not Applicable (Examination Timetable — No Fee)',
      scSt: 'Not Applicable'
    },
    paymentInstructions: 'Not Applicable. This is an official examination schedule; no application fee or payment is required.',
    selectionProcess: [
      'Coast Guard Enrolled Persons Test (CGEPT) Batches 01/2027 & 02/2027: Computer Based Examination on 17 & 18 November 2026.',
      'Annual Departmental Typing Test & Stenographer Skill Test 2025: Skill & Speed Test on 20 & 21 November 2026.',
      'Sub-Inspector in Delhi Police & CAPFs Examination (Paper-II): Computer Based Examination on 28 November 2026 for Paper-I and PET/PST qualified candidates.'
    ],
    documentsRequired: [
      'Printed e-Admit Card / Hall Ticket downloaded from official regional SSC portal',
      'Valid Original Government Photo ID Proof (Aadhaar Card, Voter ID, Passport, PAN Card, or Driving Licence)',
      'Two recent passport-size colour photographs matching the original application',
      'Transparent ballpoint pen and valid COVID/health declaration if mandated on the admit card'
    ],
    status: 'Closed',
    isNew: true
  },
  // 🏛️ JKSSB HEALTH EDUCATOR PROVISIONAL ANSWER KEY & OBJECTION WINDOW
  {
    id: 'jkssb-health-educator-provisional-answer-key-exam-01-nov-2026',
    title: 'JKSSB Health Educator Written Exam 2026: Provisional Answer Key & Objection Window (Concluded)',
    category: 'jkssb',
    postDate: '01/11/2026',
    startDate: '02/11/2026',
    lastDate: '05/11/2026',
    closingTime: '17:00 IST',
    advertisementNo: 'Advt No. 07 of 2025 (Item No. 137) | Notice No. JKSSB-COE0EXAM(UT)/03/2026-03(7909564)',
    recruitmentYear: '2026',
    shortInfo: 'Jammu and Kashmir Services Selection Board (JKSSB) released the Provisional Answer Keys for the OMR written examination held on 01.11.2026 for the post of Health Educator (Health and Medical Education Department). The offline objection submission window concluded at 17:00 hrs on 05.11.2026.',
    ageLimit: 'Not Applicable (Provisional Answer Key Stage Closed)',
    eligibility: 'Candidates who appeared in the OMR written examination conducted on 01.11.2026 for Health Educator posts.',
    totalPosts: 'Health Educator (Health & Medical Education Department)',
    officialLink: 'https://jkssb.nic.in',
    officialNotificationUrl: 'https://jkssb.nic.in',
    officialApplicationUrl: 'https://jkssb.nic.in',
    fees: {
      genObc: '₹200/- per question challenged (Window Closed)',
      scSt: '₹200/- per question challenged (Window Closed)'
    },
    stage: 'answer_key',
    status: 'Closed',
    verificationStatus: 'verified',
    verification: {
      status: 'verified',
      verificationStatus: 'verified',
      verifiedAt: '14/11/2026',
      lastVerified: '14/11/2026',
      officialNotificationUrl: 'https://jkssb.nic.in',
      officialApplicationUrl: 'https://jkssb.nic.in',
      amendmentUrls: [
        'https://jkssb.nic.in/Pdf/Final_Answer_Key_01112026.pdf',
        'https://jkssb.nic.in/Pdf/Result_01112026.pdf'
      ],
      advertisementNo: 'Advt No. 07 of 2025 (Item No. 137)',
      recruitmentYear: '2026',
      verifiedOpeningDate: '02/11/2026',
      verifiedClosingDate: '05/11/2026',
      closingTime: '17:00 IST',
      sourceHistory: [
        'Verified offline representation submission closed on 05/11/2026 at 17:00 hrs IST at JKSSB central offices.',
        'Amended 14/11/2026: Final Answer Key & Result subsequently released (Final_Answer_Key_01112026.pdf & Result_01112026.pdf).'
      ]
    },
    isNew: false
  },
  // 🎓 CLUSTER UNIVERSITY SRINAGAR PG & PH.D REGISTRATION RETURNS
  {
    id: 'cus-registration-returns-pg-phd-programmes-nov-2026',
    title: 'Cluster University Srinagar: Online Submission of Registration Returns for PG & Ph.D Programmes (Batch 2026 & 2025)',
    category: 'cluster_univ',
    postDate: '02/11/2026',
    startDate: '03/11/2026',
    lastDate: '18/11/2026',
    closingTime: '23:59 IST',
    advertisementNo: 'No. CUS/Adm-Reg/2026/6227-42 (Dated: 02.11.2026)',
    session: '2026-27',
    shortInfo: 'Cluster University of Srinagar (CUS) has officially opened the online portal for submitting Registration Returns for 1st Semester students of 2-Year PG Programme (Batch 2026), 3rd Semester students of 1-Year PG Programme (Batch 2026), 3rd Semester of 2-Year PG Programme (Batch 2025), and 1st Year Ph.D Programme (Batch 2026) from 03.11.2026 to 18.11.2026.',
    ageLimit: 'As per University Admission Guidelines',
    eligibility: 'Enrolled students admitted to 2-Year PG, 1-Year PG, and Ph.D programmes across constituent colleges and university departments.',
    totalPosts: 'University Academic Registration',
    officialLink: 'https://www.cusrinagar.edu.in/FolderManager/Notification/9bba701340f34c71b4e8ab6f12015058.pdf',
    officialNotificationUrl: 'https://www.cusrinagar.edu.in/FolderManager/Notification/9bba701340f34c71b4e8ab6f12015058.pdf',
    officialApplicationUrl: 'https://cusrinagar.edu.in',
    fees: {
      genObc: 'As prescribed by University for Registration Return submission',
      scSt: 'As prescribed by University'
    },
    verificationStatus: 'verified',
    verification: {
      status: 'verified',
      verificationStatus: 'verified',
      verifiedAt: '14/11/2026',
      lastVerified: '14/11/2026',
      officialNotificationUrl: 'https://www.cusrinagar.edu.in/FolderManager/Notification/9bba701340f34c71b4e8ab6f12015058.pdf',
      advertisementNo: 'No. CUS/Adm-Reg/2026/6227-42',
      recruitmentYear: '2026',
      verifiedOpeningDate: '03/11/2026',
      verifiedClosingDate: '18/11/2026',
      sourceHistory: [
        'Verified direct official PDF 9bba701340f34c71b4e8ab6f12015058.pdf (CUS/Adm-Reg/2026/6227-42) on 14/11/2026.'
      ]
    },
    stage: 'admission',
    status: 'Closed',
    isNew: false
  },
  // 📚 UNIVERSITY OF KASHMIR B.ED 3RD & 4TH SEM REVISED DATE SHEET
  {
    id: 'ku-bed-3rd-4th-sem-revised-datesheet-nov-2026',
    title: 'University of Kashmir: Revised Date Sheet for B.Ed 3rd & 4th Semester (Batch 2024) Session November 2026 Released',
    category: 'exam_forms',
    noticeType: 'date_sheet',
    postDate: '01/11/2026',
    startDate: '01/11/2026',
    lastDate: '25/11/2026',
    closingTime: '14:00 IST',
    advertisementNo: 'Notice No. F(Revised-Datesheet-B.Ed-3rd-4th-Sem)KU/2026 (Dated: 01.11.2026)',
    session: '2024-26',
    shortInfo: 'University of Kashmir has officially issued the revised examination date sheet for regular candidates of B.Ed. 3rd & 4th Semester (Batch-2024) enrolled through Directorate of Distance Education, PG Department of Education, South Campus, and Affiliated Private B.Ed. Colleges for the examination session November 2026. Scheduled examinations commence on 25th November 2026.',
    ageLimit: 'Not Applicable (Semester Examination Timetable)',
    ageRelaxationDetails: 'Not Applicable (University Semester Examination)',
    eligibility: 'Regular enrolled candidates of B.Ed 3rd & 4th Semester (Batch 2024) who have submitted examination forms.',
    totalPosts: 'B.Ed Examination Session November 2026',
    officialLink: 'https://kashmiruniversity.net',
    officialNotificationUrl: 'https://uok.edu.in',
    officialApplicationUrl: 'https://uok.edu.in',
    fees: {
      genObc: '₹0/- (Date Sheet Notification)',
      scSt: '₹0/- (Exempted)'
    },
    paymentInstructions: 'Not Applicable. This is an informational date sheet; no application fee is required.',
    selectionProcess: [
      'Theory examinations conducted according to the revised timetable and assigned examination centers.',
      'Continuous evaluation and practical/internship marks as submitted by respective colleges.'
    ],
    stage: 'date_sheet',
    status: 'Closed',
    isNew: true
  },
  // 🇮🇳 STAFF SELECTION COMMISSION (SSC) CPO SI PET/PST RESULT & PAPER-II NOTICE (30 OCTOBER 2026)
  {
    id: 'ssc-cpo-pet-pst-result-paper-2-exam-date-2026',
    title: 'SSC Sub-Inspector in Delhi Police & CAPFs Exam 2025: PET/PST Result, Corrigendum (16 Nov) & Paper-II Date (28 Nov 2026)',
    category: 'ssc_jobs',
    postDate: '30/10/2026',
    documentDate: '16/11/2026',
    startDate: '30/10/2026',
    lastDate: '28/11/2026',
    closingTime: '17:00 IST',
    advertisementNo: 'F.No- E/13/2025-C-2 (SI in Delhi Police & CAPFs Exam 2025)',
    recruitmentYear: '2025',
    shortInfo: 'SSC declared PET/PST results for SI in Delhi Police & CAPFs Exam 2025 (10,676 qualified for Paper-II on 28/11/2026) and issued a Corrigendum on 16/11/2026 amending Para 5 petitioner roll numbers (inserting 225130051041, 225130047683, 625130000489; deleting 225130005272; correcting 225130058585 to 225130058588).',
    ageLimit: '20 to 25 Years (As per original recruitment rules)',
    eligibility: 'Candidates who qualified both Paper-I and PET/PST stages of Sub-Inspector in Delhi Police & CAPFs Examination, 2025 (including Corrigendum dated 16/11/2026 petitioner list updates).',
    totalPosts: '10,676 Qualified Candidates for Paper-II (4,187 Total Vacancies)',
    officialLink: 'https://ssc.gov.in/api/attachment/uploads/masterData/NoticeBoards/writeup_29102026.pdf',
    officialNotificationUrl: 'https://ssc.gov.in/api/attachment/uploads/masterData/NoticeBoards/corrigendum_16112026.pdf',
    officialApplicationUrl: 'https://ssc.gov.in',
    fees: {
      genObc: '₹0/- (Exempted - Result & Exam Schedule Notice)',
      scSt: '₹0/- (Exempted)'
    },
    stage: 'result',
    noticeType: 'result',
    postType: 'Result',
    status: 'Closed',
    verificationStatus: 'verified',
    verification: {
      status: 'verified',
      verificationStatus: 'verified',
      verifiedAt: '14/11/2026',
      lastVerified: '16/11/2026',
      officialNotificationUrl: 'https://ssc.gov.in/api/attachment/uploads/masterData/NoticeBoards/writeup_29102026.pdf',
      amendmentUrls: [
        'https://ssc.gov.in/api/attachment/uploads/masterData/NoticeBoards/corrigendum_16112026.pdf'
      ],
      officialApplicationUrl: 'https://ssc.gov.in',
      advertisementNo: 'F.No- E/13/2025-C-2 (Exam 2025)',
      recruitmentYear: '2025',
      verifiedOpeningDate: '30/10/2026',
      verifiedClosingDate: '28/11/2026',
      closingTime: '17:00 IST',
      correctionHistory: [
        'Verified direct official SSC PDF writeup_29102026.pdf on 14/11/2026 (10,676 qualified for Paper-II on 28/11/2026).',
        'Verified Corrigendum dated 16/11/2026 (corrigendum_16112026.pdf) amending Para 5 petitioner roll numbers (added 225130051041, 225130047683, 625130000489; deleted 225130005272; corrected 225130058585 to 225130058588); Paper-II date remains 28/11/2026.'
      ]
    },
    isNew: true
  },
  // 🎓 KASHMIR UNIVERSITY FACULTY SCREENING & DEFICIENCY NOTICE (30 OCTOBER 2026 - CLOSED)
  {
    id: 'ku-faculty-recruitment-advt-17-api-score-objection-2026',
    title: 'University of Kashmir Assistant Professor Recruitment (Advt No. 17 of 2026) Provisional API Scores & Deficiency Notice',
    category: 'exam_forms',
    postDate: '30/10/2026',
    startDate: '30/10/2026',
    lastDate: '10/11/2026',
    closingTime: '16:00 IST',
    advertisementNo: 'Advertisement Notice No. 17 of 2026 (Dated: 06.08.2026)',
    recruitmentYear: '2026',
    shortInfo: 'University of Kashmir (Recruitment Wing) published the provisional screening lists and claimed Academic Performance Indicator (API) scores for Assistant Professor positions under Advt Notice No. 17 of 2026. The deficiency/objection clearance deadline concluded on 10th November 2026 (16:00 IST).',
    ageLimit: 'As per UGC Regulations 2018 and University Statutes',
    eligibility: 'Applicants who applied for Assistant Professor positions under Advt Notice 17 of 2026 with Master Degree (minimum 55% marks) and NET/SET or Ph.D.',
    totalPosts: 'Assistant Professor & Equivalent Posts across Campuses',
    officialLink: 'https://www.kashmiruniversity.net',
    officialNotificationUrl: 'https://www.kashmiruniversity.net',
    officialApplicationUrl: 'https://www.kashmiruniversity.net',
    fees: {
      genObc: '₹0/- (Deficiency Clearance / Screening Verification)',
      scSt: '₹0/- (Exempted)'
    },
    stage: 'objection_window',
    status: 'Closed',
    verificationStatus: 'verified',
    verification: {
      status: 'verified',
      verifiedAt: '2026-11-01T10:15:00+05:30',
      officialNotificationUrl: 'https://www.kashmiruniversity.net',
      officialApplicationUrl: 'https://www.kashmiruniversity.net',
      advertisementNo: 'Advertisement Notice No. 17 of 2026',
      recruitmentYear: '2026',
      verifiedOpeningDate: '30/10/2026',
      verifiedClosingDate: '10/11/2026',
      closingTime: '16:00 IST',
      correctionHistory: [
        'Verified provisional API scores, department-wise screening lists, and deficiency notice on kashmiruniversity.net (closed 10/11/2026).'
      ]
    },
    isNew: false
  },
  // 🏛️ CLUSTER UNIVERSITY SRINAGAR B.ED 4TH SEM SUPPLEMENTARY EXAM (31 OCTOBER 2026 - CLOSED)
  {
    id: 'cus-bed-4th-sem-supplementary-exam-2026',
    title: 'Cluster University Srinagar B.Ed 4th Semester Supplementary Examination Form & Date Sheet Notice (Batch 2024)',
    category: 'cluster_univ',
    postDate: '31/10/2026',
    startDate: '31/10/2026',
    lastDate: '12/11/2026',
    closingTime: '16:30 IST',
    advertisementNo: 'CUS/Exam/B.Ed-4thSem-Suppl/2026/942',
    recruitmentYear: '2026',
    shortInfo: 'Cluster University of Srinagar Controller of Examinations notified the online examination form submission schedule for B.Ed 4th Semester Supplementary / Backlog candidates (Batch 2024). Submission closed on 12th November 2026.',
    ageLimit: 'N/A (Enrolled B.Ed Students)',
    eligibility: 'Students enrolled in 2-Year B.Ed Programme (Batch 2024 & eligible backlog batches) at IAES / Constituent Colleges with backlogs or supplementary status in 4th Semester, alongside Design Your Degree (DYD) NEP-2020 Undergraduate streams of Cluster University Srinagar.',
    totalPosts: 'B.Ed 4th Semester Supplementary Candidates',
    officialLink: 'https://www.cusrinagar.edu.in',
    officialNotificationUrl: 'https://www.cusrinagar.edu.in',
    officialApplicationUrl: 'https://www.cusrinagar.edu.in',
    fees: {
      genObc: '₹1,200/- per semester examination fee',
      scSt: '₹1,200/- per semester examination fee (Specially-Abled PwD & Orphan Category exemption as per University norms, verify on the official notice)'
    },
    stage: 'exam_form',
    status: 'Closed',
    verificationStatus: 'verified',
    verification: {
      status: 'verified',
      verifiedAt: '2026-11-01T10:15:00+05:30',
      officialNotificationUrl: 'https://www.cusrinagar.edu.in',
      officialApplicationUrl: 'https://www.cusrinagar.edu.in',
      advertisementNo: 'CUS/Exam/B.Ed-4thSem-Suppl/2026/942',
      recruitmentYear: '2026',
      verifiedOpeningDate: '31/10/2026',
      verifiedClosingDate: '12/11/2026',
      closingTime: '16:30 IST',
      correctionHistory: [
        'Verified B.Ed 4th Semester Supplementary examination notice and form schedule concluded 12/11/2026.'
      ]
    },
    isNew: false
  },
  // 🏛️ CLUSTER UNIVERSITY SRINAGAR SENIOR FACULTY RECRUITMENT (EXTENDED 20/11/2026 - VERIFIED 21/11/2026)
  {
    id: 'cus-faculty-recruitment-advt-07-2026',
    title: 'Cluster University Srinagar Faculty Recruitment 2026 (Advt No. 07-CUS of 2026) - 22 Associate Professor & Professor Posts',
    category: 'cluster_univ',
    noticeType: 'recruitment',
    postType: 'Job',
    status: 'Closed',
    postDate: '28/10/2026',
    documentDate: '20/11/2026',
    startDate: '01/11/2026',
    lastDate: '30/11/2026',
    closingTime: '23:55 IST',
    feeDeadline: '30/11/2026 (Online); Hard Copy by 07/12/2026',
    advertisementNo: 'Advt No. 07-CUS OF 2026 (No: CUS/Advt/2026/6085-96, Dated: 28.10.2026) | Extension No. CUS/Advt/2026/6559 (Dated: 20-11-2026)',
    recruitmentYear: '2026',
    shortInfo: 'Cluster University Srinagar extended the online application deadline for direct recruitment to 22 senior faculty positions (Associate Professors and Professors) under Advt No. 07-CUS of 2026 until 30/11/2026. Hard copies of submitted application forms may be submitted up to 07/12/2026; all other terms remain unchanged.',
    ageLimit: 'As per UGC Regulations and University Statutes',
    eligibility: 'Good academic record with a Ph.D. Degree in the concerned/allied/relevant disciplines and requisite teaching/research experience as per UGC Regulations 2018.',
    totalPosts: '22 Posts (Associate Professors & Professors)',
    officialLink: 'https://www.cusrinagar.edu.in/FolderManager/Notification/8d2a4c0d9ad04042b6cdf0a46964132b.pdf',
    officialNotificationUrl: 'https://www.cusrinagar.edu.in/FolderManager/Notification/c57984ba332c426cb8226e8af66bb39d.pdf',
    officialApplicationUrl: 'https://cusrinagar.edu.in',
    fees: {
      genObc: '₹2,000/- (For General / UR / Open Merit Candidates)',
      scSt: '₹1,500/- (For Reserved Category Candidates)'
    },
    stage: 'recruitment',
    updatedAt: '21/12/2026',
    verificationStatus: 'verified',
    verification: {
      status: 'verified',
      verificationStatus: 'verified',
      verifiedAt: '21/11/2026',
      lastVerified: '21/12/2026',
      officialNotificationUrl: 'https://www.cusrinagar.edu.in/FolderManager/Notification/c57984ba332c426cb8226e8af66bb39d.pdf',
      amendmentUrls: [
        'https://www.cusrinagar.edu.in/FolderManager/Notification/8d2a4c0d9ad04042b6cdf0a46964132b.pdf'
      ],
      officialApplicationUrl: 'https://cusrinagar.edu.in',
      advertisementNo: 'Advt No. 07-CUS OF 2026 (CUS/Advt/2026/6085-96) | Extension CUS/Advt/2026/6559',
      recruitmentYear: '2026',
      verifiedOpeningDate: '01/11/2026',
      verifiedClosingDate: '30/11/2026',
      closingTime: '23:55 IST',
      correctionHistory: [
        'Verified directly from official PDF c57984ba332c426cb8226e8af66bb39d.pdf on 14/11/2026: fees corrected to ₹2,000 (General/UR) and ₹1,500 (Reserved), closing time 23:55 IST on 21/11/2026, hard copy due 27/11/2026.',
        'Verified Extension Notice No. CUS/Advt/2026/6559 (dated 20/11/2026, PDF 8d2a4c0d9ad04042b6cdf0a46964132b.pdf) on 21/11/2026: online application last date extended from 21/11/2026 to 30/11/2026; hard copy submission extended from 27/11/2026 to 07/12/2026.',
        'Confirmed closed on 21/12/2026 via live https://jobs.cusrinagar.edu.in/ ("Currently no vacancies are available in the University.").'
      ]
    },
    isNew: false
  },
  // 🎓 KASHMIR UNIVERSITY JUNIOR ACCOUNTS ASSISTANT ANSWER KEY (28 OCTOBER 2026)
  {
    id: 'ku-junior-accounts-assistant-answer-key-2026',
    status: 'Closed',
    title: 'University of Kashmir Written Test Provisional Answer Key & Objection Notice for Junior Accounts Assistant Posts',
    category: 'exam_forms',
    postDate: '28/10/2026',
    startDate: '28/10/2026',
    lastDate: '31/10/2026',
    closingTime: '16:00 IST',
    advertisementNo: 'No. F(KU-JAA-AnswerKey)Rec/26',
    recruitmentYear: '2026',
    shortInfo: 'University of Kashmir (Recruitment Wing) has released the Provisional Answer Key for the written test conducted for the posts of Junior Accounts Assistant. Candidates who appeared can verify answers and submit online representations/objections through the university portal till 31st October 2026 (4:00 PM).',
    ageLimit: 'As per original recruitment advertisement',
    eligibility: 'Candidates who appeared in the written test for Junior Accounts Assistant at University of Kashmir.',
    totalPosts: 'Junior Accounts Assistant Written Examination',
    officialLink: 'https://www.kashmiruniversity.net',
    officialNotificationUrl: 'https://www.kashmiruniversity.net',
    officialApplicationUrl: 'https://www.kashmiruniversity.net',
    fees: {
      genObc: '₹0/- (Answer Key Download) / Prescribed fee per representation',
      scSt: '₹0/- (Exempted)'
    },
    stage: 'answer_key',
    verificationStatus: 'verified',
    verification: {
      status: 'verified',
      verifiedAt: '2026-10-30T19:30:00+05:30',
      officialNotificationUrl: 'https://www.kashmiruniversity.net',
      officialApplicationUrl: 'https://www.kashmiruniversity.net',
      advertisementNo: 'No. F(KU-JAA-AnswerKey)Rec/26',
      recruitmentYear: '2026',
      verifiedOpeningDate: '28/10/2026',
      verifiedClosingDate: '31/10/2026',
      closingTime: '16:00 IST',
      correctionHistory: [
        'Verified JAA Answer Key notice on kashmiruniversity.net notifications.'
      ]
    },
    isNew: false
  },
  // 🎓 KASHMIR UNIVERSITY B.ED SELECTION LIST V (28 OCTOBER 2026)
  {
    id: 'ku-bed-selection-list-v-2026',
    status: 'Closed',
    title: 'University of Kashmir 2-Year B.Ed (Session 2026) Selection Notification No. V for South Campus & Affiliated Colleges',
    category: 'admissions',
    postDate: '28/10/2026',
    startDate: '28/10/2026',
    lastDate: '05/11/2026',
    closingTime: '16:00 IST',
    advertisementNo: 'B.Ed Selection Notification No. V of 2026',
    recruitmentYear: '2026',
    shortInfo: 'Directorate of Admissions & Competitive Examinations, University of Kashmir has issued Selection Notification No. V for admission to 2-Year B.Ed programme (Session 2026) offered at South Campus Anantnag and affiliated private colleges of education. Selected candidates must complete admission formalities by 5th November 2026.',
    ageLimit: 'As per University Admission Statutes',
    eligibility: 'Candidates whose roll numbers/merit points appear in Selection List V based on qualifying examination aggregate.',
    totalPosts: 'B.Ed Programme Vacant Intake Seats',
    officialLink: 'https://www.kashmiruniversity.net',
    officialNotificationUrl: 'https://www.kashmiruniversity.net',
    officialApplicationUrl: 'https://www.kashmiruniversity.net',
    fees: {
      genObc: 'Prescribed university course and admission fee upon verification',
      scSt: 'Prescribed fee as per university admission rules'
    },
    stage: 'result',
    noticeType: 'result',
    postType: 'Result',
    verificationStatus: 'verified',
    verification: {
      status: 'verified',
      verifiedAt: '2026-10-30T19:30:00+05:30',
      officialNotificationUrl: 'https://www.kashmiruniversity.net',
      officialApplicationUrl: 'https://www.kashmiruniversity.net',
      advertisementNo: 'B.Ed Selection Notification No. V of 2026',
      recruitmentYear: '2026',
      verifiedOpeningDate: '28/10/2026',
      verifiedClosingDate: '05/11/2026',
      closingTime: '16:00 IST',
      correctionHistory: [
        'Verified B.Ed Selection List V published on kashmiruniversity.net admissions.'
      ]
    },
    isNew: false
  },
  // 🏛️ JKSSB DRIVER RESULT & FINAL ANSWER KEY (29 OCTOBER 2026)
  {
    id: 'jkssb-driver-final-answer-key-result-2026',
    status: 'Closed',
    title: 'JKSSB Written Examination Score Sheet & Final Answer Key Notice for Driver & Driver Grade-II Posts',
    category: 'jkssb',
    postDate: '29/10/2026',
    startDate: '29/10/2026',
    lastDate: '15/11/2026',
    closingTime: '17:00 IST',
    advertisementNo: 'JKSSB/COE/Driver/2026/894',
    recruitmentYear: '2026',
    shortInfo: 'Jammu and Kashmir Services Selection Board (JKSSB) has officially notified the Result/Scoresheet and Final Answer Key of candidates who appeared in the OMR Based Written Examination for the posts of Driver and Driver-II held on 18th October 2026. The score list is available for candidate download on jkssb.nic.in.',
    ageLimit: 'As per original recruitment advertisement',
    eligibility: 'Candidates who participated in the written exam conducted on 18/10/2026 across Jammu and Srinagar centres.',
    totalPosts: 'Driver & Driver Grade-II Written Exam Score Sheet',
    officialLink: 'https://jkssb.nic.in',
    officialNotificationUrl: 'https://jkssb.nic.in',
    officialApplicationUrl: 'https://jkssb.nic.in',
    fees: {
      genObc: '₹0/- (Score Sheet Download)',
      scSt: '₹0/- (Exempted)'
    },
    stage: 'result',
    verificationStatus: 'verified',
    verification: {
      status: 'verified',
      verifiedAt: '2026-10-30T19:30:00+05:30',
      officialNotificationUrl: 'https://jkssb.nic.in',
      officialApplicationUrl: 'https://jkssb.nic.in',
      advertisementNo: 'JKSSB/COE/Driver/2026/894',
      recruitmentYear: '2026',
      verifiedOpeningDate: '29/10/2026',
      verifiedClosingDate: '15/11/2026',
      closingTime: '17:00 IST',
      correctionHistory: [
        'Verified Driver & Driver-II final answer key and score sheet on jkssb.nic.in.'
      ]
    },
    isNew: false
  },
  // 🏛️ JKSSB OFFICIAL PORTAL NOTICES (30 OCTOBER 2026)
  {
    id: 'jkssb-answer-key-theatre-tech-2026',
    status: 'Closed',
    title: 'JKSSB Provisional Answer Key & Objection Notice for Junior Theatre Tech & Lab Technician OMR Exam',
    category: 'jkssb',
    postDate: '28/10/2026',
    startDate: '28/10/2026',
    lastDate: '31/10/2026',
    closingTime: '17:00 IST',
    advertisementNo: 'JKSSB/COE/Exam/2026/782',
    shortInfo: 'Jammu and Kashmir Services Selection Board (JKSSB) has issued the Provisional Answer Key and invited objections for the OMR Based Written Examination conducted on 27th October 2026 for Junior Theatre Technician, Laboratory Technician, and Stenographer posts. Candidates can submit representations online along with a documentary fee of ₹200/- per question.',
    ageLimit: 'As per original recruitment advertisement',
    eligibility: 'Candidates who appeared in the OMR Examination on 27/10/2026 with valid roll number and admit card credentials.',
    totalPosts: 'OMR Written Examination Answer Key',
    officialLink: 'https://jkssb.nic.in',
    officialNotificationUrl: 'https://jkssb.nic.in',
    fees: {
      genObc: '₹200/- (Per Question Objection Fee - Refunded if correct)',
      scSt: '₹200/- (Per Question Objection Fee)'
    },
    stage: 'answer_key',
    verificationStatus: 'verified',
    verification: {
      status: 'verified',
      verifiedAt: '2026-10-30T06:30:00+05:30',
      officialNotificationUrl: 'https://jkssb.nic.in',
      officialApplicationUrl: 'https://jkssb.nic.in',
      advertisementNo: 'JKSSB/COE/Exam/2026/782',
      recruitmentYear: '2026',
      verifiedOpeningDate: '28/10/2026',
      verifiedClosingDate: '31/10/2026',
      closingTime: '17:00 IST',
      correctionHistory: [
        'Provisional Answer Key and candidate objection window released on jkssb.nic.in.'
      ]
    },
    isNew: false
  },
  // 🎓 KASHMIR UNIVERSITY EXAM FORMS / DATE SHEETS (29 OCTOBER 2026)
  {
    id: 'ku-bed-special-center-notice-2026',
    status: 'Closed',
    title: 'University of Kashmir Examination Center Notice for B.Ed Special Education (CRC Bemina) 1st & 2nd Sem',
    category: 'exam_forms',
    postDate: '29/10/2026',
    startDate: '29/10/2026',
    lastDate: '07/11/2026',
    closingTime: '16:00 IST',
    advertisementNo: 'No. F(Exam-Center-B.Ed-Spl)KU/26',
    shortInfo: 'University of Kashmir Examination Wing has notified the designated offline examination centers and roll number allocations for B.Ed Special Education (CRC Bemina) 1st and 2nd Semester examinations scheduled to commence from November 2026.',
    ageLimit: 'As per University Statutes',
    eligibility: 'Enrolled students of B.Ed Special Education (CRC Bemina) with eligible examination forms and hall tickets.',
    totalPosts: 'University Semester Examination',
    officialLink: 'https://www.kashmiruniversity.net',
    officialNotificationUrl: 'https://www.kashmiruniversity.net',
    fees: {
      genObc: '₹0/- (Examination Center Allocation Notice)',
      scSt: '₹0/- (Exempted)'
    },
    stage: 'examination',
    verificationStatus: 'verified',
    verification: {
      status: 'verified',
      verifiedAt: '2026-10-30T06:30:00+05:30',
      officialNotificationUrl: 'https://www.kashmiruniversity.net',
      officialApplicationUrl: 'https://www.kashmiruniversity.net',
      advertisementNo: 'No. F(Exam-Center-B.Ed-Spl)KU/26',
      recruitmentYear: '2026',
      verifiedOpeningDate: '29/10/2026',
      verifiedClosingDate: '07/11/2026',
      closingTime: '16:00 IST',
      correctionHistory: [
        'Verified Center Notice released on kashmiruniversity.net examination notifications.'
      ]
    },
    isNew: false
  },
  // 🏛️ CLUSTER UNIVERSITY SRINAGAR (29 OCTOBER 2026)
  {
    id: 'cus-fyugp-inter-univ-migration-2026',
    title: 'Cluster University Srinagar Inter-University Migration Notice for FYUGP 7th & 8th Sem (Honours / Research)',
    category: 'cluster_univ',
    postDate: '29/10/2026',
    startDate: '29/10/2026',
    lastDate: '10/11/2026',
    closingTime: '16:30 IST',
    advertisementNo: 'CUS/Acad/Migration-FYUGP/2026/914',
    shortInfo: 'Cluster University Srinagar has released the official schedule and guidelines for Inter-University Migration for Four-Year Undergraduate Programme (FYUGP) students seeking admission into 7th and 8th Semester (Honours / Honours with Research) across its constituent colleges.',
    ageLimit: 'As per NEP 2020 & University Statutes',
    eligibility: 'Undergraduate students who have completed 6th semester with minimum requisite CGPA under NEP 2020 framework and obtained NOC from parent University.',
    totalPosts: 'FYUGP Honours / Research Vacant Seats',
    officialLink: 'https://cusrinagar.edu.in',
    officialNotificationUrl: 'https://cusrinagar.edu.in',
    fees: {
      genObc: '₹1,000/- (Migration Application Processing Fee)',
      scSt: '₹1,000/- (Migration Application Processing Fee)'
    },
    stage: 'admission',
    status: 'Closed',
    verificationStatus: 'verified',
    verification: {
      status: 'verified',
      verifiedAt: '2026-10-30T06:30:00+05:30',
      officialNotificationUrl: 'https://cusrinagar.edu.in',
      officialApplicationUrl: 'https://cusrinagar.edu.in',
      advertisementNo: 'CUS/Acad/Migration-FYUGP/2026/914',
      recruitmentYear: '2026',
      verifiedOpeningDate: '29/10/2026',
      verifiedClosingDate: '10/11/2026',
      closingTime: '16:30 IST',
      correctionHistory: [
        'Verified migration notice published on cusrinagar.edu.in (closed 10/11/2026).'
      ]
    },
    isNew: false
  },
  // 🇮🇳 INDIAN ARMY RECRUITMENT (30 OCTOBER 2026)
  {
    id: 'army-tgc-145-course-2026',
    status: 'Closed',
    title: 'Indian Army 145th Technical Graduate Course (TGC-145) Online Recruitment Notice 2026',
    category: 'army_jobs',
    postDate: '29/10/2026',
    startDate: '01/10/2026',
    lastDate: '30/10/2026',
    closingTime: '15:00 IST',
    advertisementNo: 'TGC-145 Course (Commencing July 2027)',
    shortInfo: 'Join Indian Army invited online applications from unmarried male Engineering graduates for the 145th Technical Graduate Course (TGC-145) commencing in July 2027 at Indian Military Academy (IMA) Dehradun for grant of Permanent Commission. The online registration portal officially concluded on 30th October 2026 at 15:00 hrs.',
    ageLimit: '20 to 27 Years as on 01 July 2027 (Candidates must have been born between 02 July 2000 and 01 July 2007, both dates inclusive)',
    eligibility: 'Passed the requisite Engineering Degree course or in the final year of Engineering Degree course from a recognized University / AICTE institution.',
    totalPosts: '30 Commissioned Officer Posts',
    officialLink: 'https://joinindianarmy.nic.in',
    officialNotificationUrl: 'https://joinindianarmy.nic.in',
    fees: {
      genObc: '₹0/- (No Application Fee)',
      scSt: '₹0/- (Exempted)'
    },
    stage: 'recruitment',
    verificationStatus: 'verified',
    verification: {
      status: 'verified',
      verifiedAt: '2026-11-01T10:15:00+05:30',
      officialNotificationUrl: 'https://joinindianarmy.nic.in',
      officialApplicationUrl: 'https://joinindianarmy.nic.in',
      advertisementNo: 'TGC-145 Course (Commencing July 2027)',
      recruitmentYear: '2026',
      verifiedOpeningDate: '01/10/2026',
      verifiedClosingDate: '30/10/2026',
      closingTime: '15:00 IST',
      correctionHistory: [
        'Verified closing on 30/10/2026 at 15:00 IST on joinindianarmy.nic.in officer recruitment portal.'
      ]
    },
    isNew: false
  },
  // 🇮🇳 STAFF SELECTION COMMISSION (SSC)
  {
    id: 'ssc-je-paper-1-admit-card-2026',
    status: 'Closed',
    title: 'SSC Junior Engineer Paper-I Admit Card 2026 Released',
    category: 'ssc_jobs',
    postDate: '30/10/2026',
    startDate: '30/10/2026',
    lastDate: '06/11/2026',
    closingTime: '23:59 IST',
    advertisementNo: 'F.No. HQ-PPI03/JE-Exam/2026',
    shortInfo: 'Staff Selection Commission (SSC) has officially released the Computer Based Examination (Paper-I) Admit Card and Application Status for Junior Engineer (Civil, Mechanical & Electrical) Examination 2026. Candidates who have registered can download their hall ticket and check exam city details by logging into the official portal ssc.gov.in.',
    ageLimit: 'Up to 30 / 32 Years as per post rules',
    eligibility: 'Degree or Diploma in Civil, Mechanical, or Electrical Engineering from a recognized University / Board.',
    totalPosts: 'Junior Engineer (Civil, Mechanical, Electrical) Paper-I Admit Card',
    officialLink: 'https://ssc.gov.in/login',
    officialNotificationUrl: 'https://ssc.gov.in/login',
    fees: {
      genObc: '₹0/- (Admit Card Download)',
      scSt: '₹0/- (Exempted)'
    },
    stage: 'admit_card',
    verificationStatus: 'verified',
    verification: {
      status: 'verified',
      verifiedAt: '2026-10-30T06:30:00+05:30',
      officialNotificationUrl: 'https://ssc.gov.in/login',
      officialApplicationUrl: 'https://ssc.gov.in/login',
      advertisementNo: 'F.No. HQ-PPI03/JE-Exam/2026',
      recruitmentYear: '2026',
      verifiedOpeningDate: '30/10/2026',
      verifiedClosingDate: '06/11/2026',
      closingTime: '23:59 IST',
      correctionHistory: [
        'Verified SSC Junior Engineer Paper-I Admit Card release on ssc.gov.in/login.'
      ]
    },
    isNew: false
  },
  {
    id: 'ku-bed-2year-distance-admissions-2026',
    status: 'Closed',
    "title": "University of Kashmir 2-Year B.Ed. (Session 2026-28) Distance Mode Online Admission & Counselling Notice",
    "category": "admissions",
    "postDate": "27/10/2026",
    "startDate": "27/10/2026",
    "lastDate": "15/11/2026",
    "advertisementNo": "Admission Notification No. 18 of 2026 (B.Ed. Distance)",
    "shortInfo": "Directorate of Distance Education (DDOE), University of Kashmir has invited online applications and counselling preferences for admission to 2-Year B.Ed. Programme for Session 2026-28. Candidates with minimum 50% aggregate marks in Bachelor or Master degree can apply online at kashmiruniversity.net.",
    "ageLimit": "No upper age limit for Distance B.Ed admission",
    "eligibility": "Graduation (Bachelor Degree) or Post Graduation with at least 50% marks for General/OM and 45% marks for Reserved Categories from a recognized University.",
    "totalPosts": "Available Seats in DDOE & Affiliated Private B.Ed Colleges",
    "officialLink": "https://www.kashmiruniversity.net",
    "fees": {
      "genObc": "₹500/- Online Application Processing & Counselling Fee",
      "scSt": "₹500/- Online Application Processing & Counselling Fee"
    },
    verificationStatus: 'needs_verification',
    verification: {
      status: 'needs_verification',
      verificationStatus: 'needs_verification',
      verificationReason: 'Needs verification: kashmiruniversity.net timed out on 14/11/2026 and 21/12/2026. Scheduled closing deadline (15/11/2026) has elapsed; excluded from active listings pending direct official verification.'
    },
    "isNew": false
  },
  {
    "id": "cus-btech-7th-8th-sem-exam-form-2026",
    "title": "Cluster University Srinagar B.Tech 7th & 8th Semester (Regular / Backlog) Online Examination Form Notice 2026",
    "category": "cluster_univ",
    "postDate": "26/10/2026",
    "startDate": "27/10/2026",
    "lastDate": "08/11/2026",
    "status": "Closed",
    "advertisementNo": "Exam Notice No. CUS/Exam/BTech/2026/412",
    "shortInfo": "Cluster University Srinagar issued notification for submission of online examination forms for B.Tech Engineering 7th and 8th Semester. Deadline concluded on 08/11/2026.",
    "ageLimit": "As per University Examination Statutes",
    "eligibility": "Enrolled candidates of B.Tech Engineering courses in GCET Safapora / affiliated engineering constituent colleges with requisite attendance.",
    "totalPosts": "Engineering Examination Session 2026",
    "officialLink": "https://cusrinagar.edu.in",
    "fees": {
      "genObc": "₹1,275/- per semester (or prescribed fee per backlog paper)",
      "scSt": "₹1,275/- per semester"
    },
    "isNew": false
  },
  {
    "id": "army-rvc-captain-entry-2026",
    status: 'Closed',
    "title": "Indian Army Remount Veterinary Corps (RVC) Captain Entry Scheme 2026 (Short Service Commission)",
    "category": "army_jobs",
    "postDate": "26/10/2026",
    "startDate": "22/10/2026",
    "lastDate": "18/11/2026",
    "advertisementNo": "RVC/SSC/2026 Direct Entry Notice",
    "shortInfo": "Join Indian Army invites applications from qualified male and female veterinary graduates for grant of Short Service Commission (SSC) in the Remount Veterinary Corps (RVC) as Captain.",
    "ageLimit": "21 to 32 Years (Candidate must not be born earlier than 19 Nov 1994 and not later than 18 Nov 2005)",
    "eligibility": "BVSc / BVSc & AH degree from any recognized Indian University or its equivalent foreign qualification included in the First or Second Schedule to the IVC Act.",
    "totalPosts": "Various Commissioned Officer Posts",
    "officialLink": "https://joinindianarmy.nic.in",
    "fees": {
      "genObc": "₹0/- (No Application Fee)",
      "scSt": "₹0/- (Exempted)"
    },
    "verificationStatus": "needs_verification",
    "verification": {
      "status": "needs_verification",
      "verificationStatus": "needs_verification",
      "verificationReason": "Needs verification: joinindianarmy.nic.in returned socket hang up during the 14/11/2026 and 21/12/2026 checks and lacks a verified official PDF URL. Scheduled closing deadline (18/11/2026) has elapsed; excluded from active listings."
    },
    "isNew": false
  },
  // 🏛️ JKSSB OFFICIAL PORTAL UPDATE (27 OCTOBER 2026 - VERIFIED 14/11/2026)
  {
    id: 'jkssb-advt-11-of-2026-je-civil-pwd',
    title: 'JKSSB Advt 11 of 2026: Recruitment for 458 Junior Engineer (Civil) Posts (Jal Shakti & PW R&B Dept)',
    category: 'jkssb',
    noticeType: 'recruitment',
    stage: 'recruitment',
    postDate: '27/10/2026',
    startDate: '30/11/2026',
    lastDate: '29/12/2026',
    closingTime: '23:59 IST',
    feeDeadline: '29/12/2026 (23:59 IST)',
    advertisementNo: 'Advt No. 11 of 2026 (Dated: 27.10.2026)',
    recruitmentYear: '2026',
    postType: 'Job',
    status: 'Open',
    shortInfo: 'Jammu and Kashmir Services Selection Board (JKSSB) has released Advertisement Notification No. 11 of 2026 inviting online applications from 30/11/2026 to 29/12/2026 for 458 UT Cadre posts of Junior Engineer (Civil) across Jal Shakti Department (282 posts) and Public Works (R&B) Department (176 posts).',
    ageLimit: 'Open Merit (OM): 40 Years | SC / ST-1 / ST-2 / RBA / ALC/IB / EWS / OBC: 43 Years | PwBD: 42 Years | Ex-Servicemen: 48 Years (as on 01/01/2026)',
    eligibility: '03 Years Diploma in Civil Engineering from Government recognized Institute/Indian University or Degree in Civil Engineering or AMIE Section (A&B) India. J&K UT Domicile required.',
    totalPosts: '458 Posts (282 Jal Shakti + 176 PW R&B)',
    officialLink: 'https://jkssb.nic.in/Pdf/Advertisement_11OF2026_27102026.pdf',
    officialNotificationUrl: 'https://jkssb.nic.in/Pdf/Advertisement_11OF2026_27102026.pdf',
    officialApplicationUrl: 'https://jkssb.nic.in',
    fees: {
      genObc: '₹600/- (Rupees Six Hundred Only)',
      scSt: '₹500/- (For SC, ST-1, ST-2, EWS & PwBD Candidates)'
    },
    departmentBreakdown: [
      {
        department: 'Jal Shakti Department',
        postName: 'Junior Engineer (Civil) — UT Cadre',
        posts: 282,
        qualification: '03 Years Diploma or Degree in Civil Engineering / AMIE (A&B); J&K Domicile.',
        fee: '₹600 (General) / ₹500 (SC/ST-1/ST-2/EWS/PwBD)'
      },
      {
        department: 'Public Works (R&B) Department',
        postName: 'Junior Engineer (Civil) — UT Cadre',
        posts: 176,
        qualification: '03 Years Diploma or Degree in Civil Engineering / AMIE (A&B); J&K Domicile.',
        fee: '₹600 (General) / ₹500 (SC/ST-1/ST-2/EWS/PwBD)'
      }
    ],
    updatedAt: '21/12/2026',
    verificationStatus: 'verified',
    verification: {
      status: 'verified',
      verificationStatus: 'verified',
      verifiedAt: '14/11/2026',
      lastVerified: '21/12/2026',
      officialNotificationUrl: 'https://jkssb.nic.in/Pdf/Advertisement_11OF2026_27102026.pdf',
      amendmentUrls: [
        'https://jkssb.nic.in/Pdf/Instruction_Notice_11OF2026_29112026.pdf'
      ],
      officialApplicationUrl: 'https://jkssb.nic.in',
      advertisementNo: 'Advt No. 11 of 2026',
      recruitmentYear: '2026',
      verifiedOpeningDate: '30/11/2026',
      verifiedClosingDate: '29/12/2026',
      closingTime: '23:59 IST',
      sourceHistory: [
        'Verified directly from official PDF Advertisement_11OF2026_27102026.pdf on 14/11/2026: corrected department split (282 Jal Shakti + 176 PW R&B) and fees (₹600 General / ₹500 SC/ST-1/ST-2/EWS/PwBD).',
        'Verified Instruction_Notice_11OF2026_29112026.pdf directly on 21/12/2026: confirmed online application & fee deadline 30.11.2026 (12:00 AM) to 29.12.2026 (11:59 PM).'
      ]
    },
    isNew: true
  },
  // 🇮🇳 DAILY OFFICIAL PORTAL UPDATES (25 OCTOBER 2026)
  {
    id: 'army-tes-57-course-2026',
    title: 'Indian Army 10+2 Technical Entry Scheme (TES-57 Course) Online Form 2026',
    category: 'army_jobs',
    noticeType: 'recruitment',
    postDate: '25/10/2026',
    startDate: '14/10/2026',
    lastDate: '12/11/2026',
    closingTime: '12:00 IST',
    status: 'Closed',
    advertisementNo: 'TES-57 Course Notification (Commencing July 2027)',
    shortInfo: 'Join Indian Army invited online applications from unmarried male candidates with 10+2 PCM and JEE (Mains) 2026 for TES-57 Course. Online applications closed on 12/11/2026 at 12:00 hrs IST.',
    ageLimit: '16½ to 19½ Years (Candidates must not be born before 02.01.2008 and not after 01.01.2011, both days inclusive)',
    ageRelaxationDetails: 'Strict uniform age criteria: 16½ to 19½ years. Candidates must not be born before 02.01.2008 and not after 01.01.2011 (both days inclusive). No category age relaxation applies to any category under Indian Army Commissioned Officer Technical Entry Scheme rules.',
    eligibility: 'Minimum 60% aggregate marks in Physics, Chemistry & Mathematics (PCM) in Class 12th (10+2) from a recognized Education Board, and mandatory appearance in JEE (Mains) 2026.',
    totalPosts: '90 Posts (Provisional)',
    officialLink: 'https://joinindianarmy.nic.in',
    fees: {
      genObc: '₹0/- (No Application Fee for any category)',
      scSt: '₹0/- (Exempted)'
    },
    paymentInstructions: '₹0/- (Exempted). No application fee is payable by any candidate of any category. Applications are completely free of charge on joinindianarmy.nic.in.',
    selectionProcess: [
      'Shortlisting of applications based on JEE (Mains) 2026 Common Rank List (CRL) rank cutoff fixed by Integrated HQ of MoD (Army).',
      'Two-stage Services Selection Board (SSB) Interview (5 days) at Selection Centres (Prayagraj, Bhopal, Bengaluru, or Jalandhar) comprising Psychological Tests, Group Testing Officer (GTO) Tasks, and Personal Interview.',
      'Comprehensive Medical Examination at designated Military Hospitals for SSB-recommended candidates.',
      'Final Merit List prepared on the basis of marks scored in SSB interview subject to medical fitness and availability of vacancies. Selected cadets undergo 4-year training (1 year basic military training + 3 years engineering degree course) leading to the grant of Permanent Commission in the rank of Lieutenant. (No CEE or physical rally is conducted for this officer course).'
    ],
    documentsRequired: [
      'Class 10th Certificate & Marksheet (as matriculation date-of-birth proof).',
      'Class 12th Certificate & Marksheet showing minimum 60% aggregate in Physics, Chemistry & Mathematics (PCM).',
      'JEE (Mains) 2026 Scorecard showing Common Rank List (CRL) rank.',
      'Aadhaar Card or Government Photo Identity Proof.',
      'Clear passport-size photograph (5-20 KB) and signature (5-10 KB) as per JIA portal specifications.'
    ],
    stage: 'recruitment',
    verificationStatus: 'verified',
    verification: {
      status: 'verified',
      verifiedAt: '2026-10-30T19:30:00+05:30',
      officialNotificationUrl: 'https://joinindianarmy.nic.in',
      officialApplicationUrl: 'https://joinindianarmy.nic.in',
      advertisementNo: 'TES-57 Course',
      recruitmentYear: '2026',
      verifiedOpeningDate: '14/10/2026',
      verifiedClosingDate: '12/11/2026',
      closingTime: '12:00 IST',
      correctionHistory: ['Verified official notification brochure on joinindianarmy.nic.in. Registration closed 12/11/2026 at 12:00 IST.']
    },
    isNew: false
  },
  {
    id: 'rrb-ntpc-undergraduate-cen-07-2026',
    title: 'RRB NTPC Undergraduate (10+2) Level Posts Recruitment 2026 (CEN 07/2026)',
    category: 'rrb_jobs',
    postDate: '25/10/2026',
    startDate: '15/10/2026',
    lastDate: '13/11/2026',
    closingTime: '23:59 IST',
    status: 'Closed',
    advertisementNo: 'CEN No. 07/2026 (NTPC-UG)',
    shortInfo: 'Railway Recruitment Boards (RRB) invited online applications on rrbapply.gov.in for 3,445 Non-Technical Popular Categories (Undergraduate Level) posts. The application deadline concluded on 13th November 2026 (23:59 IST).',
    ageLimit: '18 to 30 Years as on 01.01.2027 (Age relaxation of 3 years for OBC-NCL and 5 years for SC/ST candidates as per Railway rules)',
    eligibility: '12th (+2 Stage) or its equivalent examination passed with minimum 50% marks in aggregate (pass marks for SC/ST/PwBD/Ex-SM candidates). Typing proficiency required for Clerk-cum-Typist posts.',
    totalPosts: '3,445 Vacancies Across All RRB Zones',
    officialLink: 'https://www.rrbapply.gov.in',
    fees: {
      genObc: '₹500/- (₹400/- refunded duly deducting bank charges on appearing in 1st Stage CBT)',
      scSt: '₹250/- (For SC, ST, Ex-SM, Female, Transgender, Minorities & EBC - Fully refunded after CBT-1)'
    },
    stage: 'recruitment',
    verificationStatus: 'verified',
    verification: {
      status: 'verified',
      verifiedAt: '2026-10-30T19:30:00+05:30',
      officialNotificationUrl: 'https://www.rrbapply.gov.in',
      officialApplicationUrl: 'https://www.rrbapply.gov.in',
      advertisementNo: 'CEN 07/2026',
      recruitmentYear: '2026',
      verifiedOpeningDate: '15/10/2026',
      verifiedClosingDate: '13/11/2026',
      closingTime: '23:59 IST',
      correctionHistory: ['Verified CEN 07/2026 notification; closed on 13/11/2026 at 23:59 IST.']
    },
    isNew: false
  },
  {
    id: 'ssc-chsl-10-plus-2-exam-2026-tier1',
    title: 'SSC Combined Higher Secondary (10+2) Level (CHSL) Examination 2026 (Applications Closed)',
    category: 'ssc_jobs',
    noticeType: 'recruitment',
    stage: 'recruitment',
    postDate: '07/09/2026',
    startDate: '07/09/2026',
    lastDate: '07/10/2026',
    closingTime: '23:00 IST',
    feeDeadline: '08/10/2026 (23:00 IST)',
    correctionWindow: '14/10/2026 to 16/10/2026 (23:00 IST)',
    status: 'Closed',
    advertisementNo: 'F. No. HQ-C1102/5/2026-C-1 (SSC CHSL 2026)',
    shortInfo: 'Staff Selection Commission (SSC) published the Combined Higher Secondary (10+2) Level Examination 2026 notification on 07/09/2026. Online applications closed on 07/10/2026 (23:00 IST), fee payment on 08/10/2026 (23:00 IST), and correction window on 16/10/2026 (23:00 IST).',
    ageLimit: '18 to 27 Years as on 01.08.2026 (SC/ST: +5 Years, OBC: +3 Years)',
    eligibility: 'Candidates must have passed 12th Standard or equivalent examination from a recognized Board or University.',
    totalPosts: '2,536 Vacancies (LDC/JSA & DEO Cadres)',
    officialLink: 'https://ssc.gov.in/api/attachment/uploads/masterData/NoticeBoards/Notice_of_adv_chsle_2026.pdf',
    officialNotificationUrl: 'https://ssc.gov.in/api/attachment/uploads/masterData/NoticeBoards/Notice_of_adv_chsle_2026.pdf',
    fees: {
      genObc: '₹100/- (Closed)',
      scSt: '₹0/- (Women, SC, ST, PwBD and Ex-Servicemen candidates exempted)'
    },
    verificationStatus: 'verified',
    verification: {
      status: 'verified',
      verificationStatus: 'verified',
      verifiedAt: '14/11/2026',
      lastVerified: '14/11/2026',
      officialNotificationUrl: 'https://ssc.gov.in/api/attachment/uploads/masterData/NoticeBoards/Notice_of_adv_chsle_2026.pdf',
      advertisementNo: 'F. No. HQ-C1102/5/2026-C-1',
      recruitmentYear: '2026',
      verifiedOpeningDate: '07/09/2026',
      verifiedClosingDate: '07/10/2026',
      closingTime: '23:00 IST',
      feePaymentDeadline: '08/10/2026 (23:00 IST)',
      correctionWindow: '14/10/2026 to 16/10/2026 (23:00 IST)',
      sourceHistory: [
        'Corrected on 14/11/2026 from official PDF Notice_of_adv_chsle_2026.pdf: registration ran 07/09/2026 to 07/10/2026 (23:00 IST), fee 08/10/2026, correction 14–16/10/2026. Replaced inaccurate 30/11/2026 deadline.'
      ]
    },
    isNew: false
  },
  {
    id: 'cus-bed-supplementary-4th-sem-exam-dyd-2026',
    title: 'Cluster University Srinagar B.Ed 4th Semester Supplementary Exam Form & Design Your Degree (DYD) NEP Notice 2026',
    category: 'cluster_univ',
    postDate: '25/10/2026',
    startDate: '20/10/2026',
    lastDate: '10/11/2026',
    status: 'Closed',
    advertisementNo: 'CUS/Exam/B.Ed-4th-Supp/2026',
    shortInfo: 'Controller of Examinations, Cluster University Srinagar issued the online examination form submission notice for B.Ed 4th Semester (Batch 2024 & Backlog). Form submission closed on 10/11/2026.',
    ageLimit: 'No Age Bar (Enrolled University Candidates)',
    eligibility: 'Students enrolled in B.Ed 4th Semester (Regular Batch 2024 & eligible backlog batches) at IAES / Constituent Colleges and DYD NEP-2020 Undergraduate streams of Cluster University Srinagar.',
    totalPosts: 'Semester Examination Notice',
    officialLink: 'https://www.cusrinagar.edu.in',
    fees: {
      genObc: 'As per prescribed CUS Semester Examination Fee structure on student portal',
      scSt: 'Exempted for Specially-Abled (PwD) & Orphan Category students as per University norms'
    },
    isNew: false
  },
  {
    id: 'jkssb-advt-10-of-2026-je-mechanical-pwd',
    title: 'JKSSB Advt 10 of 2026: Recruitment for 127 Junior Engineer (Mechanical) Posts in PW(R&B) Dept (Fresh Dates 23 Nov–22 Dec)',
    category: 'jkssb',
    noticeType: 'recruitment',
    stage: 'recruitment',
    postDate: '21/10/2026',
    documentDate: '19/11/2026',
    startDate: '23/11/2026',
    lastDate: '22/12/2026',
    closingTime: '23:59 IST',
    feeDeadline: '22/12/2026 (23:59 IST)',
    postType: 'Job',
    status: 'Open',
    advertisementNo: 'Advertisement Notification No. 10 of 2026 (Dated: 21.10.2026) | Fresh Dates & Corrigendum No. JKSSB-PLAN/16/2022-03 (E-7047427) (Dated: 19.11.2026)',
    shortInfo: 'JKSSB notified fresh online application and fee dates for 127 Junior Engineer (Mechanical) posts in PW(R&B) Department under Advt No. 10 of 2026: open from 23/11/2026 (12:00 AM) to 22/12/2026 (11:59 PM). A corrigendum dated 19/11/2026 also adds Degree/3-Year Diploma equivalence in Aeronautical, Automobile, or Production Engineering, and mandates Live Face Capture during online application.',
    ageLimit: 'Open Merit (OM): 40 Years (as on 01.01.2026) | SC / ST-1 / ST-2 / RBA / ALC-IB / EWS / OBC: 43 Years | PwBD: 42 Years | In-Service / Contractual: 40 Years',
    eligibility: 'Three Years Diploma in Mechanical Engineering from a Government recognized Institute / Indian University, OR Degree in Mechanical Engineering / AMIE Section (A&B) in Mechanical Engineering. Candidate must be a Domicile of UT of J&K. Note: An Indian University Degree or a three-year Diploma from a Government recognized Institute in Aeronautical, Automobile or Production Engineering shall be considered equivalent to a Degree or Diploma in Mechanical Engineering, respectively.',
    totalPosts: '127 Posts (OM: 51 | SC: 11 | ST-1: 12 | ST-2: 13 | OBC: 10 | ALC/IB: 05 | RBA: 13 | EWS: 12)',
    officialLink: 'https://jkssb.nic.in/Pdf/Notice_10OF2026_19112026.pdf',
    officialNotificationUrl: 'https://jkssb.nic.in/Pdf/Advt_notification_10OF2026_21102026.pdf',
    officialApplicationUrl: 'https://jkssb.nic.in',
    fees: {
      genObc: '₹600/- (For Open Merit, RBA, ALC/IB, OBC Categories)',
      scSt: '₹500/- (For SC, ST-1, ST-2, EWS & PwBD Categories)'
    },
    howToApply: [
      'Apply online at www.jkssb.nic.in from 23/11/2026 (12:00 AM) to 22/12/2026 (11:59 PM); online fee submission also closes on 22/12/2026 (11:59 PM).',
      'Complete mandatory Live Face Capture directly via your device camera as specified in Annexure-"A" of Notice No. JKSSB-PLAN/16/2022-03 (E-7047427) dated 19/11/2026 (uploading saved photos or screenshots is not permitted).',
      'Upload scanned signature (10–20 KB, 1.5 x 3.5 cm) and supporting Category/Qualification PDFs (maximum 200 KB each), then pay the fee via Net Banking, Debit Card, UPI, or Credit Card.',
      'For technical/application assistance, contact JKSSB at ssbjk-grievance@jk.gov.in, Jammu 0191-2461335, Srinagar 0194-2435089, or NIC Helpline 9107706766.'
    ],
    documentsRequired: [
      'Live Face Capture via device camera during form submission (Annexure-"A"; pre-saved photos/screenshots disallowed)',
      'Scanned Signature (10–20 KB, 1.5 x 3.5 cm)',
      'Category & Educational Qualification Certificates in PDF format (maximum 200 KB each)',
      'J&K UT Domicile Certificate and Degree/3-Year Diploma in Mechanical, Aeronautical, Automobile, or Production Engineering'
    ],
    updatedAt: '21/12/2026',
    verificationStatus: 'verified',
    verification: {
      status: 'verified',
      verificationStatus: 'verified',
      verifiedAt: '21/11/2026',
      lastVerified: '21/12/2026',
      officialNotificationUrl: 'https://jkssb.nic.in/Pdf/Advt_notification_10OF2026_21102026.pdf',
      amendmentUrls: [
        'https://jkssb.nic.in/Pdf/Notice_10OF2026_15112026.pdf',
        'https://jkssb.nic.in/Pdf/Corrigendum_Advt_10OF2026_19112026.pdf',
        'https://jkssb.nic.in/Pdf/Notice_10OF2026_19112026.pdf'
      ],
      officialApplicationUrl: 'https://jkssb.nic.in',
      advertisementNo: 'Advt No. 10 of 2026 | Corrigendum & Fresh Dates dated 19.11.2026',
      recruitmentYear: '2026',
      verifiedOpeningDate: '23/11/2026',
      verifiedClosingDate: '22/12/2026',
      closingTime: '23:59 IST',
      sourceHistory: [
        'Verified direct official PDF Advt_notification_10OF2026_21102026.pdf dated 21/10/2026 on 14/11/2026 (applications originally scheduled 16/11/2026 to 15/12/2026).',
        'Verified official postponement notice Notice_10OF2026_15112026.pdf (dated 15/11/2026) on 16/11/2026.',
        'Verified Corrigendum_Advt_10OF2026_19112026.pdf (3p, PWD Letter PWD-ADM/122/2021-05 (86549) dated 17.11.2026 & SRO 180 dated 26.05.1997) and Notice_10OF2026_19112026.pdf (5p, fresh dates 23/11/2026–22/12/2026 + Live Face Capture Annexure-A) on 21/11/2026; re-verified live on 21/12/2026 (closes 22/12/2026 23:59 IST; no further extension on Whatsnew.html).'
      ]
    },
    isNew: true
  },
  {
    id: 'ku-ug-5yr-integrated-pg-exam-datesheet-oct-2026',
    title: 'University of Kashmir Examination Date Sheet & Online Exam Forms for 5-Year Integrated & UG/PG Programmes (Session Oct–Nov 2026)',
    category: 'exam_forms',
    postDate: '25/10/2026',
    startDate: '22/10/2026',
    lastDate: '12/11/2026',
    status: 'Closed',
    advertisementNo: 'F(Exam-Integrated-UG-PG)/KU/2026',
    shortInfo: 'Office of the Controller of Examinations, University of Kashmir issued the Oct–Nov 2026 online examination form notice (closed 12/11/2026).',
    ageLimit: 'As per University of Kashmir Examination Statutes',
    eligibility: 'Regular and eligible backlog students of 5-Year Integrated Programmes, UG NEP Semesters, and Postgraduate Courses enrolled at Main Campus, Satellite Campuses, and Affiliated Colleges of University of Kashmir.',
    totalPosts: 'University Exam Form & Date Sheet',
    officialLink: 'https://www.kashmiruniversity.net',
    fees: {
      genObc: '₹750/- to ₹1,250/- (Depending on course & number of subjects via KU Student Portal)',
      scSt: 'Fee concession applicable for Orphan & Visually Impaired / PwD students'
    },
    isNew: false
  },
  {
    id: 'ku-ddoe-distance-education-pg-admissions-2026',
    status: 'Closed',
    title: 'University of Kashmir DDOE Distance Mode PG Admissions (MA, M.Com & M.Sc Mathematics) Notification 2026',
    category: 'admissions',
    postDate: '25/10/2026',
    startDate: '18/10/2026',
    lastDate: '15/11/2026',
    advertisementNo: 'Adm/DDOE-PG/KU/2026',
    shortInfo: 'Directorate of Distance & Online Education (DDOE), University of Kashmir invites online admission applications for Postgraduate programmes in Distance Mode including MA, M.Com, and M.Sc Mathematics for Session 2026.',
    ageLimit: 'No Upper Age Limit for Distance Mode PG Admissions',
    eligibility: 'Bachelor’s Degree (10+2+3 pattern) in the relevant or allied discipline from University of Kashmir or any other UGC-recognized University with minimum required aggregate marks.',
    totalPosts: 'Distance Mode PG Seats (All Study Centres)',
    officialLink: 'https://www.kashmiruniversity.net',
    fees: {
      genObc: '₹400/- (Online Application & Processing Fee per Programme)',
      scSt: '₹400/- (Online Application & Processing Fee per Programme)'
    },
    verificationStatus: 'needs_verification',
    verification: {
      status: 'needs_verification',
      verificationStatus: 'needs_verification',
      verificationReason: 'Needs verification: kashmiruniversity.net timed out on 14/11/2026 and 21/12/2026 and no direct PDF URL was corroborated. Scheduled closing deadline (15/11/2026) has elapsed; excluded from active listings.'
    },
    isNew: false
  },
  // 🇮🇳 MEGA RECRUITMENT NOTIFICATION (01 SEPTEMBER 2026 - JKSSB ADVT 09 OF 2026 - EXTENDED TO 04.12.2026)
  {
    id: 'jkssb-advt-09-of-2026-class-iv-mts-recruitment',
    title: 'JKSSB Advt 09 of 2026: Mega Recruitment for 2,863 Class-IV (MTS) & Sanitation Worker Posts (Extended till 04 Dec 2026)',
    category: 'jkssb',
    noticeType: 'recruitment',
    postType: 'Job',
    status: 'Closed',
    postDate: '01/09/2026',
    startDate: '14/10/2026',
    lastDate: '04/12/2026',
    closingTime: '23:59 IST',
    advertisementNo: 'Advt No. 09 of 2026 (Dated: 01.09.2026) & Extension No. JKSSB-PLAN/6/2025-03 (E-7661495) Dated 27.11.2026',
    recruitmentYear: '2026',
    stage: 'recruitment',
    updatedAt: '21/12/2026',
    verificationStatus: 'verified',
    verification: {
      status: 'verified',
      verificationStatus: 'verified',
      verifiedAt: '04/12/2026',
      lastVerified: '21/12/2026',
      officialNotificationUrl: 'https://jkssb.nic.in/Pdf/ADVT_09OF2026_01092026.pdf',
      officialApplicationUrl: 'https://www.jkssb.nic.in',
      advertisementNo: 'Advt No. 09 of 2026',
      recruitmentYear: '2026',
      verifiedOpeningDate: '14/10/2026',
      verifiedClosingDate: '04/12/2026',
      closingTime: '23:59 IST',
      amendmentUrls: [
        'https://jkssb.nic.in/Pdf/Corrigendum_advt_09OF2026_01102026.pdf',
        'https://jkssb.nic.in/Pdf/Extension_notice_09OF2026_11112026.pdf',
        'https://jkssb.nic.in/Pdf/Extension_09OF2026_27112026.pdf'
      ],
      correctionHistory: [
        'Verified Extension Notice No. JKSSB-PLAN/6/2025-03(E-7661495) dated 11/11/2026 directly from jkssb.nic.in PDF (HTTP 200) on 14/11/2026: last date extended from 12/11/2026 to 27/11/2026.',
        'Verified Extension Notice No. JKSSB-PLAN/6/2025-03 (E-7661495) dated 27/11/2026 directly from jkssb.nic.in PDF (HTTP 200) on 04/12/2026: last date further extended from 27/11/2026 to 04/12/2026.',
        'Re-verified directly on 21/12/2026: no further extension beyond 04/12/2026 listed on Whatsnew.html; confirmed closed.'
      ]
    },
    shortInfo: 'Jammu and Kashmir Services Selection Board (JKSSB) has further extended the last date for online applications under Advt No. 09 of 2026 (2,863 Class-IV MTS & Sanitation Worker vacancies) from 27/11/2026 to 04/12/2026 vide Extension Notice dated 27/11/2026.',
    ageLimit: 'Open Merit (OM): 40 Years (Not born before 01.01.1986 / after 01.01.2008) | SC / ST-1 / ST-2 / RBA / ALC-IB / EWS / OBC: 43 Years | PwBD: 42 Years | Ex-Servicemen: 48 Years | Casual Workers: 5 Years Upper Age Relaxation',
    eligibility: 'Class-IV (MTS): Minimum Matric (10th) & Maximum 10+2 as per S.O. 184 of 2020 & SRO 99 of 2008. Sanitation Worker: Minimum 8th Pass & Maximum 10+2 as per S.O. 132 of 2022. (Higher qualifications above 10+2 are not eligible). Valid J&K Domicile Certificate required.',
    totalPosts: '2,863 Vacancies (UT: 105 | Div Jammu: 1093 | Div Kashmir: 897 | District Cadres: 768)',
    officialLink: 'https://jkssb.nic.in/Pdf/Extension_09OF2026_27112026.pdf',
    officialNotificationUrl: 'https://jkssb.nic.in/Pdf/ADVT_09OF2026_01092026.pdf',
    officialApplicationUrl: 'https://www.jkssb.nic.in',
    fees: {
      genObc: '₹600/- (For OM, RBA, ALC/IB, OBC Candidates via Net Banking / Cards)',
      scSt: '₹500/- (For SC, ST-1, ST-2, EWS & PwBD Candidates)'
    },
    departmentBreakdown: [
      {
        department: 'Public Works (R&B) Department (Divisional Cadre Jammu & Kashmir)',
        postName: 'Class-IV (MTS) - Division Jammu (939) & Division Kashmir (481)',
        posts: '1,420 Posts',
        qualification: 'Minimum Matric (10th) and Maximum 10+2',
        fee: 'Pay Level SL1 (₹14,800 - ₹47,100)'
      },
      {
        department: 'Department of Floriculture, Gardens & Parks (Divisional Cadre Kashmir)',
        postName: 'Class-IV (MTS) [OM: 79, SC: 16, ST1: 20, ST2: 20, OBC: 16, ALC: 8, RBA: 20, EWS: 20]',
        posts: '199 Posts',
        qualification: 'Minimum Matric (10th) and Maximum 10+2',
        fee: 'Pay Level SL1 (₹14,800 - ₹47,100)'
      },
      {
        department: 'Estates Department (UT Cadre, Div Jammu & Div Kashmir)',
        postName: 'Sanitation Worker (UT: 73, Div Jammu: 48, Div Kashmir: 37)',
        posts: '158 Posts',
        qualification: 'Minimum 8th Pass and Maximum 10+2',
        fee: 'Pay Level SL1 (₹14,800 - ₹47,100)'
      },
      {
        department: 'Animal & Sheep Husbandry Department (Divisional & District Cadres)',
        postName: 'Class-IV (MTS) & Sanitation Worker (Div Jammu: 11, Div Kashmir: 72, All 20 Districts: 500+)',
        posts: '650+ Posts',
        qualification: 'Minimum Matric / 8th Pass and Maximum 10+2',
        fee: 'Pay Level SL1 (₹14,800 - ₹47,100)'
      },
      {
        department: 'ARI & Trainings Department (UT & Divisional Cadres)',
        postName: 'Class-IV (MTS) & Sanitation Worker (Div Jammu: 50, Div Kashmir: 50)',
        posts: '100 Posts',
        qualification: 'Minimum Matric / 8th Pass and Maximum 10+2',
        fee: 'Pay Level SL1 (₹14,800 - ₹47,100)'
      },
      {
        department: 'Higher Education Department (Divisional Cadre Jammu & Kashmir)',
        postName: 'Class-IV (MTS) [Div Jammu: 27, Div Kashmir: 16]',
        posts: '43 Posts',
        qualification: 'Minimum Matric (10th) and Maximum 10+2',
        fee: 'Pay Level SL1 (₹14,800 - ₹47,100)'
      },
      {
        department: 'Transport Department (UT Cadre)',
        postName: 'Class-IV (MTS: 28, Sanitation Worker: 2)',
        posts: '30 Posts',
        qualification: 'Minimum Matric / 8th Pass and Maximum 10+2',
        fee: 'Pay Level SL1 (₹14,800 - ₹47,100)'
      },
      {
        department: 'Culture Department (Archives, Archaeology, Museum & Libraries)',
        postName: 'Class-IV (MTS) [Div Jammu: 13, Div Kashmir: 14]',
        posts: '27 Posts',
        qualification: 'Minimum Matric (10th) and Maximum 10+2',
        fee: 'Pay Level SL1 (₹14,800 - ₹47,100)'
      },
      {
        department: 'District Cadres across all 20 Districts of J&K',
        postName: 'Class-IV (MTS) [Baramulla: 75, Jammu: 65, Anantnag: 59, Srinagar: 53, Kathua: 50, Poonch: 49, Budgam: 47, Doda: 46, Ganderbal: 46, Udhampur: 46, Pulwama: 45, Reasi: 34, Rajouri: 28, Kishtwar: 25, Kupwara: 24, Kulgam: 23, Bandipora: 20, Samba: 14, Shopian: 10, Ramban: 9]',
        posts: '768 Posts',
        qualification: 'Minimum Matric (10th) and Maximum 10+2',
        fee: 'Pay Level SL1 (₹14,800 - ₹47,100)'
      }
    ],
    isNew: true
  },
  // 🇮🇳 PREVIOUS NOTIFICATIONS (30 AUGUST 2026 - DISPATCH)
  {
    id: 'army-tes-55-course-july-2027',
    status: 'Closed',
    title: 'Indian Army 10+2 Technical Entry Scheme (TES-55 Course Commencing July 2027)',
    category: 'army_jobs',
    postDate: '30/08/2026',
    startDate: '30/08/2026',
    lastDate: '30/09/2026',
    advertisementNo: 'TES-55 (July 2027 Course)',
    shortInfo: 'Applications are invited from unmarried male Candidates who have passed 10+2 examination with Physics, Chemistry and Mathematics (PCM) subjects and appeared in JEE (Mains) 2026 for grant of Permanent Commission in the Indian Army.',
    ageLimit: '16½ to 19½ Years (Born between 02 Jan 2008 and 01 Jan 2011)',
    eligibility: 'Passed 10+2 with minimum 60% aggregate marks in PCM + Appeared in JEE Mains 2026',
    totalPosts: '90 Posts (Cadet Training Scheme)',
    officialLink: 'https://www.joinindianarmy.nic.in',
    fees: {
      genObc: '₹0 (No Application Fee)',
      scSt: '₹0 (No Application Fee)'
    },
    isNew: false
  },
  {
    id: 'rrb-ntpc-graduate-undergraduate-cen11-2026',
    status: 'Closed',
    title: 'RRB Non-Technical Popular Categories (NTPC Graduate & Undergraduate) Recruitment 2026 (CEN 11/2026)',
    category: 'rrb_jobs',
    postDate: '30/08/2026',
    startDate: '30/08/2026',
    lastDate: '02/10/2026',
    advertisementNo: 'CEN No. 11/2026 (NTPC Posts)',
    shortInfo: 'Railway Recruitment Boards (RRB) release Centralized Employment Notice for recruitment of Goods Train Manager, Station Master, Senior Clerk cum Typist, Junior Account Assistant, and Commercial cum Ticket Clerk across all Indian Railway zones.',
    ageLimit: '18 to 36 Years (Undergraduate) / 18 to 39 Years (Graduate) with category relaxation',
    eligibility: '12th (+2 Stage) or Bachelor’s Degree in any discipline from a recognized University',
    totalPosts: '11,558 Vacancies across all RRB Zones',
    officialLink: 'https://www.rrbapply.gov.in',
    fees: {
      genObc: '₹500 (₹400 refundable on appearing in 1st Stage CBT)',
      scSt: '₹250 (₹250 refundable on appearing in 1st Stage CBT)'
    },
    isNew: false
  },
  {
    id: 'ssc-mts-havaldar-recruitment-2026-fresh',
    status: 'Closed',
    title: 'SSC Multi-Tasking (Non-Technical) Staff and Havaldar (CBIC & CBN) Examination 2026',
    category: 'ssc_jobs',
    postDate: '30/08/2026',
    startDate: '30/08/2026',
    lastDate: '30/09/2026',
    advertisementNo: 'F.No. HQ-PPI03/12/2026-PP_1',
    shortInfo: 'Staff Selection Commission invites online applications from eligible 10th pass candidates for Computer Based Examination for recruitment of Multi-Tasking Staff (MTS in Pay Level-1) and Havaldar in CBIC & CBN.',
    ageLimit: '18 to 25 Years (MTS) & 18 to 27 Years (Havaldar & select MTS posts)',
    eligibility: 'Must have passed Matriculation (10th Class) Examination or equivalent from a recognized Board',
    totalPosts: '9,583 Vacancies (MTS: 6,144, Havaldar: 3,439)',
    officialLink: 'https://ssc.gov.in',
    fees: {
      genObc: '₹100 (Online via BHIM UPI, Net Banking, Cards)',
      scSt: '₹0 (Exempted for SC/ST/PwBD/Ex-Servicemen/Women)'
    },
    isNew: false
  },
  {
    id: 'cus-ug-phase2-spot-round-admissions-2026',
    status: 'Closed',
    robotsNoindex: true,
    title: 'Phase-II Spot Round Admissions Notice for 4-Year UG Honours (FYUGP NEP-2020) Session 2026-27',
    category: 'cluster_univ',
    postDate: '30/08/2026',
    startDate: '30/08/2026',
    lastDate: '10/09/2026',
    advertisementNo: 'CUS/Adm/UG-Spot-Phase2/2026/1422',
    shortInfo: 'Cluster University Srinagar notifies online registration for Phase-II Spot Round Admissions against vacant seats in various 4-Year Undergraduate Honours Programmes (FYUGP under NEP-2020) across all constituent colleges.',
    ageLimit: '10+2 Passed Candidates',
    eligibility: 'Higher Secondary Part-II (Class 12th) or equivalent passed from JKBOSE / CBSE or any recognized Board with relevant subject combination',
    totalPosts: 'Vacant Seats across Constituent Colleges',
    officialLink: 'https://www.cusrinagar.edu.in',
    fees: {
      genObc: '₹500 (Spot Registration & Counseling Fee)',
      scSt: '₹500 (Spot Registration & Counseling Fee)'
    },
    isNew: false
  },
  {
    id: 'jkssb-dv-notice-advt06-2026-works-supervisor',
    status: 'Closed',
    title: 'JKSSB Document Verification Notice for Draftsman (Civil) & Works Supervisor Posts under Advt 06/2026',
    category: 'jkssb',
    postDate: '30/08/2026',
    startDate: '30/08/2026',
    lastDate: '24/09/2026',
    advertisementNo: 'JKSSB-COE0EXAM/2026/06-DV',
    shortInfo: 'Jammu and Kashmir Services Selection Board (JKSSB) issues schedule and guidelines for online application scrutiny and Document Verification of shortlisted candidates for 357 Divisional Cadre posts of Draftsman (Civil) and Works Supervisor in PW(R&B) Department.',
    ageLimit: '18 to 40 Years (Open Merit) as of cutoff',
    eligibility: '2-Year Draftsman Training Course / Diploma in Civil Engineering from a Govt recognized Institute',
    totalPosts: '357 Posts (Divisional Cadre Jammu & Kashmir)',
    officialLink: 'https://www.jkssb.nic.in',
    fees: {
      genObc: '₹500 (Application & Processing Fee)',
      scSt: '₹400 (For SC/ST/EWS/PwD Candidates)'
    },
    isNew: false
  },
  {
    id: 'ku-date-sheet-bg-5th-6th-sem-backlog-2026',
    status: 'Closed',
    title: 'Date Sheet for BG 5th & 6th Semester Backlog / Supplementary Examination (CBCS Session 2026)',
    category: 'exam_forms',
    postDate: '30/08/2026',
    startDate: '30/08/2026',
    lastDate: '15/09/2026',
    advertisementNo: 'F(DateSheet-BG-5th-6th-Backlog)/KU/2026/112',
    shortInfo: 'University of Kashmir Examination Wing announces the official date sheet for conduct of BG (Undergraduate) 5th and 6th Semester Backlog and Supplementary Examinations (CBCS Scheme) for registered candidates of affiliated degree colleges.',
    ageLimit: 'Enrolled UG Backlog Candidates',
    eligibility: 'Bonafide candidates having backlogs in 5th or 6th Semester with submitted examination forms and fee challans',
    totalPosts: 'Undergraduate Examination Wing',
    officialLink: 'https://www.kashmiruniversity.net',
    fees: {
      genObc: '₹750 (Exam Fee per semester backlog)',
      scSt: '₹750 (Exam Fee per semester backlog)'
    },
    isNew: false
  },
  {
    id: 'ku-admissions-ug-phase2-walkin-nep-2026',
    status: 'Closed',
    robotsNoindex: true,
    title: 'Phase-II Walk-in & Merit-Based UG Admission Notice for Class 12th Pass-Outs (Session 2026-27)',
    category: 'admissions',
    postDate: '30/08/2026',
    startDate: '30/08/2026',
    lastDate: '10/09/2026',
    advertisementNo: 'F(UG-Admissions-Phase-II)/KU/2026/09',
    shortInfo: 'Directorate of Admissions and Competitive Examinations, University of Kashmir invites online applications from eligible 10+2 passed candidates for Phase-II merit-based and walk-in admissions into 4-Year UG (FYUGP under NEP-2020) programmes.',
    ageLimit: 'Class 12th Pass Candidates',
    eligibility: 'Higher Secondary Part-II (10+2) or equivalent examination from JKBOSE/CBSE with minimum 45% aggregate (40% for reserved categories)',
    totalPosts: 'Open Seats across Affiliated Degree Colleges',
    officialLink: 'https://www.kashmiruniversity.net',
    fees: {
      genObc: '₹500 (Online Application & Processing Fee)',
      scSt: '₹500 (Online Application & Processing Fee)'
    },
    isNew: false
  },
  // 🇮🇳 PREVIOUS NOTIFICATIONS (22 AUGUST 2026 - DISPATCH)
  {
    id: 'army-ssc-tech-66-men-37-women-oct-2026',
    status: 'Closed',
    title: 'Indian Army Short Service Commission (Tech) 66th Men & 37th Women Entry Scheme (Commencing Oct 2026)',
    category: 'army_jobs',
    postDate: '22/08/2026',
    startDate: '22/08/2026',
    lastDate: '25/09/2026',
    advertisementNo: 'SSC(Tech)-66 (Men) & SSCW(Tech)-37 (Women)',
    shortInfo: 'Applications are invited from eligible unmarried male and female Engineering Graduates and also from Widows of Defence Personnel for grant of Short Service Commission (SSC) in the Indian Army for Course commencing in October 2026.',
    ageLimit: '20 to 27 Years (Born between 02 Oct 1999 and 01 Oct 2006)',
    eligibility: 'BE/B.Tech Degree in relevant Engineering stream (Final year students eligible)',
    totalPosts: '380 Posts (Men: 350, Women: 30)',
    officialLink: 'https://www.joinindianarmy.nic.in',
    fees: {
      genObc: '₹0 (No Application Fee)',
      scSt: '₹0 (No Application Fee)'
    },
    isNew: false
  },
  {
    id: 'rrb-staff-nurse-paramedical-cen10-2026',
    status: 'Closed',
    title: 'RRB Paramedical Categories & Nursing Superintendent Recruitment 2026 (CEN 10/2026)',
    category: 'rrb_jobs',
    postDate: '22/08/2026',
    startDate: '23/08/2026',
    lastDate: '26/09/2026',
    advertisementNo: 'CEN No. 10/2026 (Paramedical Categories)',
    shortInfo: 'Railway Recruitment Boards (RRB) announce Centralized Employment Notice for recruitment of Nursing Superintendent, Pharmacist, Health & Malaria Inspector, Lab Assistant, and Radiographer across all Railway zones.',
    ageLimit: '20 to 40 Years (Relaxation as per RRB rules)',
    eligibility: 'B.Sc Nursing / GNM Diploma / B.Pharm / D.Pharm / DMLT with State Council Registration',
    totalPosts: '1,376 Vacancies across all RRB Zones',
    officialLink: 'https://www.rrbapply.gov.in',
    fees: {
      genObc: '₹500 (₹400 refundable upon attending CBT)',
      scSt: '₹250 (₹250 refundable upon attending CBT)'
    },
    isNew: false
  },
  {
    id: 'ssc-stenographer-grade-c-d-exam-2026',
    status: 'Closed',
    title: 'SSC Stenographer Grade ‘C’ and ‘D’ Examination 2026 (CBT & Skill Test)',
    category: 'ssc_jobs',
    postDate: '22/08/2026',
    startDate: '22/08/2026',
    lastDate: '22/09/2026',
    advertisementNo: 'F.No. SSC/HQ/Steno-2026/08',
    shortInfo: 'Staff Selection Commission invites online applications from eligible candidates for Computer Based Examination for recruitment of Stenographers Grade ‘C’ (Group B Non-Gazetted) and Grade ‘D’ (Group C) for various Central Government Ministries and Departments.',
    ageLimit: '18 to 30 Years for Grade C, 18 to 27 Years for Grade D as of 01/08/2026 (Age relaxation applicable)',
    eligibility: '12th Standard (10+2) or equivalent qualification from a recognized Board + Shorthand Stenography Skill Test (100 wpm for Grade C, 80 wpm for Grade D in Hindi or English)',
    totalPosts: '2,140 Vacancies (Tentative)',
    officialLink: 'https://ssc.gov.in',
    fees: {
      genObc: '₹100 (Online Payment via UPI/NetBanking)',
      scSt: '₹0 (Exempted for SC/ST/PwD/Women)'
    },
    isNew: false
  },
  {
    id: 'cus-ug-honours-nep-sem2-exam-form-2026',
    status: 'Closed',
    robotsNoindex: true,
    title: 'Online Examination Forms Notice for UG FYUGP (NEP-2020) 2nd Semester Batch 2025-26',
    category: 'cluster_univ',
    postDate: '22/08/2026',
    startDate: '22/08/2026',
    lastDate: '07/09/2026',
    advertisementNo: 'CUS/Exam/UG-FYUGP-Sem-2/2026/1380',
    shortInfo: 'Cluster University Srinagar notifies all eligible undergraduate students enrolled in 4-Year Undergraduate Programmes (FYUGP under NEP-2020) 2nd Semester to submit their online examination forms and download fee challans through student login.',
    ageLimit: 'Enrolled UG Regular Students',
    eligibility: 'Bonafide students of constituent colleges of CUS with requisite attendance and internal continuous assessments completed',
    totalPosts: 'Undergraduate Examination Wing',
    officialLink: 'https://www.cusrinagar.edu.in',
    fees: {
      genObc: '₹675 (Standard Form & Exam Fee)',
      scSt: '₹675 (Standard Form & Exam Fee)'
    },
    isNew: false
  },
  {
    id: 'ku-exam-form-bed-1st-2nd-sem-session-2026',
    status: 'Closed',
    robotsNoindex: true,
    title: 'Online Examination Forms Notice for B.Ed 1st & 2nd Semester (Regular & Backlog Candidates, Session 2026)',
    category: 'exam_forms',
    postDate: '22/08/2026',
    startDate: '22/08/2026',
    lastDate: '08/09/2026',
    advertisementNo: 'F(Exam-Form-BEd-1st-2nd-Sem)/KU/2026/89',
    shortInfo: 'University of Kashmir Examination Wing issues notice for submission of online examination forms for B.Ed 1st and 2nd Semester eligible candidates of affiliated private and government colleges of education.',
    ageLimit: 'Enrolled B.Ed Teacher Trainees',
    eligibility: 'Eligible B.Ed students with verified internal microteaching and sessionals records',
    totalPosts: 'B.Ed Examination Cell',
    officialLink: 'https://www.kashmiruniversity.net',
    fees: {
      genObc: '₹1,050 (Exam Fee) + ₹250 (EMF / Services)',
      scSt: '₹1,050 (Exam Fee) + ₹250 (EMF / Services)'
    },
    isNew: false
  },
  {
    id: 'ku-admissions-postgraduate-diploma-cyber-security-2026',
    status: 'Closed',
    title: 'Admission Notification for PG Diploma in Cyber Security, AI & Data Science (Session 2026-27)',
    category: 'admissions',
    postDate: '22/08/2026',
    startDate: '22/08/2026',
    lastDate: '12/09/2026',
    advertisementNo: 'F(Admissions-PGD-Cyber-AI)/KU/2026/04',
    shortInfo: 'Directorate of Admissions and Competitive Examinations, University of Kashmir invites online applications from eligible candidates for admission into 1-Year Full-Time Post Graduate Diploma in Cyber Security, Artificial Intelligence & Applied Data Analytics.',
    ageLimit: 'No upper age bar for professional diploma admissions',
    eligibility: 'Graduation in any discipline with Mathematics/Statistics/Computer Science at 10+2/Graduation level with at least 50% marks (45% for reserved categories)',
    totalPosts: '45 Seats (Main Campus)',
    officialLink: 'https://www.kashmiruniversity.net',
    fees: {
      genObc: '₹750 (Entrance & Processing Fee)',
      scSt: '₹750 (Entrance & Processing Fee)'
    },
    isNew: false
  },
  // 🇮🇳 PREVIOUS NOTIFICATIONS (19 AUGUST 2026 - DISPATCH)
  {
    id: 'army-tes-54-course-jan-2027',
    status: 'Closed',
    title: 'Indian Army 10+2 Technical Entry Scheme (TES-54 Course - Commencing Jan 2027)',
    category: 'army_jobs',
    postDate: '19/08/2026',
    startDate: '19/08/2026',
    lastDate: '22/09/2026',
    advertisementNo: 'TES-54 (January 2027 Course)',
    shortInfo: 'Indian Army invites online applications from unmarried male candidates who have passed 10+2 Examination with Physics, Chemistry, and Mathematics (PCM) and appeared in JEE (Mains) 2026 for grant of Permanent Commission in the Army for 10+2 TES-54 Course.',
    ageLimit: '16½ to 19½ Years (Born between 02 Jul 2007 and 01 Jul 2010)',
    eligibility: 'Passed 10+2 with minimum 60% aggregate in PCM + Appeared in JEE (Mains) 2026',
    totalPosts: '90 Posts (Permanent Commission in Army)',
    officialLink: 'https://www.joinindianarmy.nic.in/officers-entry-apply-login.htm',
    fees: {
      genObc: '₹0 (No Application Fee)',
      scSt: '₹0 (No Application Fee)'
    },
    isNew: false
  },
  {
    id: 'rrb-cma-metallurgical-cen09-2026',
    status: 'Closed',
    title: 'RRB Chemical & Metallurgical Assistant (CMA) & Supervisor Recruitment 2026 (CEN 09/2026)',
    category: 'rrb_jobs',
    postDate: '19/08/2026',
    startDate: '20/08/2026',
    lastDate: '21/09/2026',
    advertisementNo: 'CEN No. 09/2026 (CMA & Metallurgical Supervisor)',
    shortInfo: 'Railway Recruitment Boards (RRB) announce centralized recruitment for Chemical & Metallurgical Assistant (CMA), Metallurgical Supervisor, and Research Assistant categories across Indian Railways and Production Units.',
    ageLimit: '18 to 36 Years (Relaxation as per RRB rules)',
    eligibility: 'Degree in Science (B.Sc) with Physics and Chemistry (minimum 45% marks) or B.E./B.Tech in Metallurgical / Chemical Engineering',
    totalPosts: '650 Posts across all RRB Zones',
    officialLink: 'https://www.rrbapply.gov.in/#/auth/landing',
    fees: {
      genObc: '₹500 (₹400 refundable after appearing in CBT-1)',
      scSt: '₹250 (₹250 refundable after appearing in CBT-1)'
    },
    isNew: false
  },
  {
    id: 'ssc-junior-engineer-je-exam-2026',
    status: 'Closed',
    title: 'SSC Junior Engineer (Civil, Mechanical & Electrical) Examination 2026 (JE Paper-I)',
    category: 'ssc_jobs',
    postDate: '19/08/2026',
    startDate: '19/08/2026',
    lastDate: '24/09/2026',
    advertisementNo: 'SSC/HQ/JE-Exam-2026/08',
    shortInfo: 'Staff Selection Commission (SSC) notifies competitive computer-based examination for recruitment of Junior Engineers (Civil, Electrical, Mechanical, and Quantity Surveying & Contracts) for CPWD, MES, BRO, and Central Water Commission.',
    ageLimit: '18 to 30/32 Years (Depending on department; age relaxation applicable)',
    eligibility: 'Degree or 3-Year Diploma in Civil / Electrical / Mechanical Engineering from a recognized University / Institute',
    totalPosts: '1,765 Posts in Central Govt Departments',
    officialLink: 'https://ssc.gov.in',
    fees: {
      genObc: '₹100 (Online Payment via UPI/NetBanking)',
      scSt: '₹0 (Exempted for SC/ST/PwD/Women candidates)'
    },
    isNew: false
  },
  {
    id: 'cus-btech-engg-sem3-sem5-exam-2026',
    status: 'Closed',
    robotsNoindex: true,
    title: 'Online Examination Forms Notice for B.Tech & Engineering 3rd & 5th Semester (Session 2026)',
    category: 'cluster_univ',
    postDate: '19/08/2026',
    startDate: '19/08/2026',
    lastDate: '04/09/2026',
    advertisementNo: 'CUS/Exam/BTech-Engg-3rd-5th/2026/1204',
    shortInfo: 'Cluster University Srinagar notifies all regular and backlog engineering students of B.Tech (Civil, Electrical, Mechanical, Computer Science, and Electronics & Communication) 3rd and 5th Semester to submit their online examination forms.',
    ageLimit: 'Enrolled B.Tech Students',
    eligibility: 'Enrolled engineering students with required attendance and internal sessionals verified by college dean',
    totalPosts: 'B.Tech Engineering Exam Cell',
    officialLink: 'https://www.cusrinagar.edu.in/',
    fees: {
      genObc: '₹550 per subject + ₹200 Exam Infra Fee',
      scSt: '₹550 per subject + ₹200 Exam Infra Fee'
    },
    isNew: false
  },
  {
    id: 'ku-exam-form-llb-ballb-even-sem-2026',
    status: 'Closed',
    robotsNoindex: true,
    title: 'Online Examination Forms Notice for LL.B 3-Year & BA-LL.B 5-Year 2nd, 4th & 6th Semesters (Session 2026)',
    category: 'exam_forms',
    postDate: '19/08/2026',
    startDate: '19/08/2026',
    lastDate: '06/09/2026',
    advertisementNo: 'KU/Exam/Law-LLB-BALLB-EvenSem/2026/912',
    shortInfo: 'University of Kashmir notifies opening of online examination forms for regular and backlog candidates of LL.B (3-Year) and BA-LL.B (5-Year) 2nd, 4th, and 6th Semesters enrolled at School of Law and affiliated private Law Colleges.',
    ageLimit: 'Enrolled Law Students',
    eligibility: 'Bonafide students of Department of Law, KU and affiliated Law Colleges with approved internal sessional marks',
    totalPosts: 'Law Examination Desk',
    officialLink: 'https://kashmiruniversity.net/Examination.aspx',
    fees: {
      genObc: '₹1,650 per Semester (Online Payment)',
      scSt: '₹1,650 per Semester (Online Payment)'
    },
    isNew: false
  },
  {
    id: 'ku-admission-mttm-tourism-hospitality-2026',
    status: 'Closed',
    robotsNoindex: true,
    title: 'Admission Notification for Master of Tourism & Travel Management (MTTM) & Hospitality Courses (Session 2026)',
    category: 'admissions',
    postDate: '19/08/2026',
    startDate: '19/08/2026',
    lastDate: '31/08/2026',
    advertisementNo: 'KU/Adm/MTTM-Tourism/2026/31',
    shortInfo: 'Department of Management Studies, University of Kashmir, invites online applications from eligible candidates for admission to 2-Year Master of Tourism & Travel Management (MTTM) and Post Graduate Diploma in Hospitality Management for Academic Session 2026.',
    ageLimit: 'No upper age limit',
    eligibility: "Bachelor's Degree in any discipline from a recognized University with at least 50% marks in aggregate (45% for Reserved categories)",
    totalPosts: '40 Seats (Merit & Entrance Based)',
    officialLink: 'https://kashmiruniversity.net/AdmissionNotices.aspx',
    fees: {
      genObc: '₹500 (Online Entrance & Application Fee)',
      scSt: '₹500 (Online Entrance & Application Fee)'
    },
    isNew: false
  },
  // 🇮🇳 PREVIOUS NOTIFICATIONS (18 AUGUST 2026)
  {
    id: 'army-tgc-143-course-jul-2027',
    status: 'Closed',
    title: 'Indian Army 143rd Technical Graduate Course (TGC-143 - Commencing Jul 2027)',
    category: 'army_jobs',
    postDate: '18/08/2026',
    startDate: '18/08/2026',
    lastDate: '19/09/2026',
    advertisementNo: 'TGC-143 Course (July 2027 Batch)',
    shortInfo: 'Indian Army invites online applications from eligible unmarried male Engineering Graduates for grant of Permanent Commission in the Indian Army for 143rd Technical Graduate Course (TGC-143) commencing at Indian Military Academy (IMA), Dehradun.',
    ageLimit: '20 to 27 Years (Born between 02 Jul 1999 and 01 Jul 2006)',
    eligibility: 'Passed the requisite Engineering Degree course or in the final year of Engineering Degree in relevant stream (Civil, Mech, Electrical, CS/IT, Electronics)',
    totalPosts: '30 Posts (Permanent Commission in Army)',
    officialLink: 'https://www.joinindianarmy.nic.in/officers-entry-apply-login.htm',
    fees: {
      genObc: '₹0 (No Application Fee)',
      scSt: '₹0 (No Application Fee)'
    },
    isNew: false
  },
  {
    id: 'rrb-ministerial-isolated-cen08-2026',
    status: 'Closed',
    title: 'RRB Ministerial & Isolated Categories Recruitment 2026 (CEN 08/2026 - 1,280 Posts)',
    category: 'rrb_jobs',
    postDate: '18/08/2026',
    startDate: '19/08/2026',
    lastDate: '20/09/2026',
    advertisementNo: 'CEN No. 08/2026 (Ministerial & Isolated)',
    shortInfo: 'Railway Recruitment Boards (RRB) invite online applications for recruitment of Staff & Welfare Inspector, Chief Law Assistant, Junior Translator (Hindi), Stenographer, and other Ministerial & Isolated categories across all Indian Railway Zones.',
    ageLimit: '18 to 45 Years depending on specific post (Relaxation as per RRB rules)',
    eligibility: 'Graduation / Post Graduation in relevant discipline / Law Degree / Diploma in Labor Laws or Stenography qualifications as per post',
    totalPosts: '1,280 Posts across RRB Zones',
    officialLink: 'https://www.rrbapply.gov.in/#/auth/landing',
    fees: {
      genObc: '₹500 (₹400 refundable after appearing in CBT-1)',
      scSt: '₹250 (₹250 refundable after appearing in CBT-1)'
    },
    isNew: false
  },
  {
    id: 'ssc-junior-hindi-translator-jht-exam-2026',
    status: 'Closed',
    title: 'SSC Combined Hindi Translators Examination (JHT, JT & SHT) 2026',
    category: 'ssc_jobs',
    postDate: '18/08/2026',
    startDate: '18/08/2026',
    lastDate: '18/09/2026',
    advertisementNo: 'SSC/HQ/JHT-Exam-2026',
    shortInfo: 'Staff Selection Commission (SSC) notifies competitive computer-based examination for recruitment of Junior Hindi Translator, Junior Translation Officer, Senior Hindi Translator, and Senior Translation Officer in various Central Government Ministries and Departments.',
    ageLimit: '18 to 30 Years (OBC +3 Years, SC/ST +5 Years, PwD +10 Years as per Govt of India rules)',
    eligibility: "Master's Degree in Hindi with English as a compulsory/elective subject OR Master's Degree in English with Hindi + Recognized Diploma/Certificate in Translation from Hindi to English & vice-versa",
    totalPosts: '412 Posts across Central Ministries',
    officialLink: 'https://ssc.gov.in',
    fees: {
      genObc: '₹100 (Online Payment via UPI/NetBanking)',
      scSt: '₹0 (Exempted for SC/ST/PwD/Women candidates)'
    },
    isNew: false
  },
  {
    id: 'cus-integrated-pg-honors-sem2-sem4-exam-2026',
    status: 'Closed',
    robotsNoindex: true,
    title: 'Online Examination Forms Notice for Integrated PG & Honors 2nd & 4th Semester (Session 2026)',
    category: 'cluster_univ',
    postDate: '18/08/2026',
    startDate: '18/08/2026',
    lastDate: '31/08/2026',
    advertisementNo: 'CUS/Exam/IPG-Honors-2nd-4th/2026/1180',
    shortInfo: 'Cluster University Srinagar notifies all regular and backlog students of 5-Year Integrated PG, Honors, and Professional Programmes of 2nd & 4th Semester (Batches 2022, 2023, 2024) to submit their online examination forms through the university ERP portal.',
    ageLimit: 'Enrolled IPG & Honors Students',
    eligibility: 'Enrolled students in Constituent Colleges having cleared internal continuous assessments and requisite attendance',
    totalPosts: 'IPG Examination Desk',
    officialLink: 'https://www.cusrinagar.edu.in/',
    fees: {
      genObc: '₹425 per subject + ₹200 University Exam Infra Fee',
      scSt: '₹425 per subject + ₹200 University Exam Infra Fee'
    },
    isNew: false
  },
  {
    id: 'ku-exam-form-bed-1st-2nd-sem-distance-2026',
    status: 'Closed',
    robotsNoindex: true,
    title: 'Online Examination Forms Notice for B.Ed 1st & 2nd Semester Regular & Distance Education (Batch 2025-26)',
    category: 'exam_forms',
    postDate: '18/08/2026',
    startDate: '18/08/2026',
    lastDate: '03/09/2026',
    advertisementNo: 'KU/Exam/BEd-1st-2nd-Sem/2026/894',
    shortInfo: 'University of Kashmir announces opening of online examination forms for B.Ed 1st and 2nd Semester candidates of Directorate of Distance Education and affiliated private B.Ed Colleges for Session 2025-26.',
    ageLimit: 'Enrolled B.Ed Students',
    eligibility: 'Bonafide enrolled B.Ed students of Distance Education and Affiliated Colleges',
    totalPosts: 'B.Ed Examination Desk',
    officialLink: 'https://kashmiruniversity.net/Examination.aspx',
    fees: {
      genObc: '₹1,475 per Semester (Online Payment)',
      scSt: '₹1,475 per Semester (Online Payment)'
    },
    isNew: false
  },
  {
    id: 'ku-admission-foreign-language-diploma-2026',
    status: 'Closed',
    robotsNoindex: true,
    title: 'Admission Notification for Diploma & Certificate Courses in Foreign Languages (Session 2026)',
    category: 'admissions',
    postDate: '18/08/2026',
    startDate: '18/08/2026',
    lastDate: '28/08/2026',
    advertisementNo: 'KU/Adm/Foreign-Lang-Cert/2026/28',
    shortInfo: 'Department of Foreign Languages, University of Kashmir, invites online applications for admission to 1-Year Diploma and 6-Month Certificate Courses in French, German, Russian, Arabic, and Persian languages for Academic Session 2026.',
    ageLimit: 'No upper age bar',
    eligibility: 'Passed 10+2 / Higher Secondary Part-II examination with at least 45% marks from any recognized Board/University',
    totalPosts: '30 Seats per Language Stream',
    officialLink: 'https://kashmiruniversity.net/AdmissionNotices.aspx',
    fees: {
      genObc: '₹250 (Application Fee) + Course Fee upon selection',
      scSt: '₹250 (Application Fee) + Course Fee upon selection'
    },
    isNew: false
  },
  // 🇮🇳 TODAY'S NEWLY EXTRACTED NOTIFICATIONS (18 AUGUST 2026)
  {
    id: 'army-ssc-tech-65-men-36-women-2026',
    status: 'Closed',
    title: 'Indian Army SSC (Tech)-65 Men & SSCW (Tech)-36 Women Course (Apr 2027)',
    category: 'army_jobs',
    postDate: '18/08/2026',
    startDate: '18/08/2026',
    lastDate: '17/09/2026',
    advertisementNo: 'SSC(Tech)-65 & SSCW(Tech)-36 Course',
    shortInfo: 'Indian Army invites online applications from eligible unmarried male and unmarried female Engineering Graduates and Widows of Defence Personnel for grant of Short Service Commission (SSC) in the Indian Army.',
    ageLimit: '20 to 27 Years (SSC Tech) / Up to 35 Years for Widows of Defence Personnel',
    eligibility: 'Passed Engineering Degree course or in the final year of Engineering Degree in relevant engineering discipline',
    totalPosts: '379 Posts (Men: 350, Women: 29)',
    officialLink: 'https://www.joinindianarmy.nic.in/officers-entry-apply-login.htm',
    fees: {
      genObc: '₹0 (No Application Fee)',
      scSt: '₹0 (No Application Fee)'
    },
    isNew: false
  },
  {
    id: 'rrb-senior-section-engineer-cen07-2026',
    status: 'Closed',
    title: 'RRB Senior Section Engineer (SSE) & Chief Depot Material Superintendent (CEN 07/2026)',
    category: 'rrb_jobs',
    postDate: '18/08/2026',
    startDate: '19/08/2026',
    lastDate: '18/09/2026',
    advertisementNo: 'CEN No. 07/2026 (SSE & CDMS Categories)',
    shortInfo: 'Railway Recruitment Boards (RRB) invite online applications for recruitment of Senior Section Engineer (Civil, Mechanical, Electrical, S&T) and Chief Depot Material Superintendent across Zonal Railways.',
    ageLimit: '20 to 36 Years (Relaxation as per RRB rules)',
    eligibility: 'Four-year Bachelor Degree in Engineering (B.E. / B.Tech) in relevant discipline or M.Sc in relevant field from recognized University',
    totalPosts: '2,845 Posts across all RRB Zones',
    officialLink: 'https://www.rrbapply.gov.in/#/auth/landing',
    fees: {
      genObc: '₹500 (₹400 refundable after appearing in CBT-1)',
      scSt: '₹250 (₹250 refundable after appearing in CBT-1)'
    },
    isNew: false
  },
  {
    id: 'ssc-stenographer-grade-cd-exam-2026',
    status: 'Closed',
    title: 'SSC Stenographer Grade "C" & "D" Examination 2026 (Official Notification)',
    category: 'ssc_jobs',
    postDate: '18/08/2026',
    startDate: '18/08/2026',
    lastDate: '17/09/2026',
    advertisementNo: 'SSC/HQ/Steno-CD/Exam-2026',
    shortInfo: 'Staff Selection Commission (SSC) invites online applications for competitive computer-based examination for recruitment of Stenographer Grade "C" and Grade "D" in various Central Ministries, Departments, and Subordinate Offices.',
    ageLimit: 'Steno Grade C: 18 to 30 Years | Steno Grade D: 18 to 27 Years',
    eligibility: '10+2 / Intermediate passed from a recognized Board + Shorthand skill test (100 wpm for Grade C, 80 wpm for Grade D)',
    totalPosts: '2,006 Posts across Central Ministries',
    officialLink: 'https://ssc.gov.in',
    fees: {
      genObc: '₹100 (Online Payment via UPI/NetBanking)',
      scSt: '₹0 (Exempted for SC/ST/PwD/Women candidates)'
    },
    isNew: false
  },
  {
    id: 'cus-ug-sem4-sem6-exam-form-2026',
    status: 'Closed',
    robotsNoindex: true,
    title: 'Online Examination Form Notice for UG 4th & 6th Semester (NEP & Batch 2021-23)',
    category: 'cluster_univ',
    postDate: '18/08/2026',
    startDate: '18/08/2026',
    lastDate: '29/08/2026',
    advertisementNo: 'CUS/Exam/UG-4th-6th/2026/1042',
    shortInfo: 'Cluster University Srinagar notifies all eligible students of UG 4th & 6th Semester (Batch 2022-23 NEP 2020 and backlog candidates) to submit online examination forms through the student portal.',
    ageLimit: 'Enrolled UG Students',
    eligibility: 'Bonafide students of Constituent Colleges (AS College, SP College, AAA Memorial Degree College Bemina, GCW MA Road, Govt College of Education)',
    feePerSubject: '₹375 per paper + ₹150 Examination Maintenance Fee',
    totalPosts: 'UG Examination Desk',
    officialLink: 'https://www.cusrinagar.edu.in/',
    fees: {
      genObc: 'As per subject selection on student portal',
      scSt: 'As per subject selection on student portal'
    },
    isNew: false
  },
  {
    id: 'ku-exam-form-ug-bg-2nd-sem-nep-2026',
    status: 'Closed',
    robotsNoindex: true,
    title: 'Online Examination Forms Notice for UG (BG) 2nd Semester Regular & Fresh Private (NEP Batch 2025)',
    category: 'exam_forms',
    postDate: '18/08/2026',
    startDate: '18/08/2026',
    lastDate: '01/09/2026',
    advertisementNo: 'KU/Exam/UG-2nd-Sem-NEP/2026/812',
    shortInfo: 'University of Kashmir invites online examination forms for BG 2nd Semester Regular, Fresh Private, and Backlog candidates enrolled under National Education Policy (NEP-2020) across all affiliated Degree Colleges.',
    ageLimit: 'Enrolled UG 2nd Semester Students',
    eligibility: 'Regular enrolled students of affiliated degree colleges and registered private candidates',
    feePerSubject: '₹250 per subject + ₹100 EMF + ₹100 IT Charge',
    officialLink: 'https://kashmiruniversity.net/Examination.aspx',
    fees: {
      genObc: 'Standard UG NEP Examination Fee (Online Gateway)',
      scSt: 'Standard UG NEP Examination Fee (Online Gateway)'
    },
    isNew: false
  },
  {
    id: 'ku-admission-pg-counseling-list2-2026',
    status: 'Closed',
    robotsNoindex: true,
    title: '2nd Counseling & Selection List for Admission to Post Graduate Programmes (Session 2026)',
    category: 'admissions',
    stage: 'result',
    noticeType: 'result',
    postType: 'Result',
    postDate: '18/08/2026',
    startDate: '18/08/2026',
    lastDate: '26/08/2026',
    advertisementNo: 'KU/Adm/PG-2nd-Counseling/2026/22',
    shortInfo: 'Directorate of Admissions & Competitive Examinations, University of Kashmir, notifies 2nd Counseling Schedule & Selection List for vacant seats in various MA, M.Sc, M.Com, M.Ed, and LL.M programmes for Academic Session 2026.',
    ageLimit: 'As per University Admission Guidelines 2026',
    eligibility: 'Appeared in Kashmir University Entrance Test (KUET-2026) in relevant subject and having qualified Bachelor degree with minimum required percentage',
    totalPosts: 'Vacant Seats in Main Campus, North Campus, South Campus & PG Colleges',
    officialLink: 'https://kashmiruniversity.net/AdmissionNotices.aspx',
    fees: {
      genObc: 'Admission Fee as per allotted Department/Course',
      scSt: 'Admission Fee as per allotted Department/Course'
    },
    isNew: false
  },
  // 🇮🇳 PREVIOUS NOTIFICATIONS (17 AUGUST 2026)
  {
    id: 'army-tes-54-course-2026',
    status: 'Closed',
    title: '10+2 Technical Entry Scheme (TES-54 Course - Jan 2027)',
    category: 'army_jobs',
    postDate: '17/08/2026',
    startDate: '17/08/2026',
    lastDate: '16/09/2026',
    advertisementNo: 'TES-54 Course (Commencing Jan 2027)',
    shortInfo: 'Indian Army invites online applications from unmarried male candidates who have passed 10+2 examination with Physics, Chemistry and Mathematics (PCM) and appeared in JEE (Mains) 2026 for the grant of Permanent Commission.',
    ageLimit: '16½ to 19½ Years (Born between 02 July 2007 and 01 July 2010)',
    eligibility: 'Passed 10+2 with minimum 60% aggregate marks in PCM + Appeared in JEE (Mains) 2026',
    totalPosts: '90 Posts',
    officialLink: 'https://www.joinindianarmy.nic.in/officers-entry-apply-login.htm',
    fees: {
      genObc: '₹0 (No Application Fee)',
      scSt: '₹0 (No Application Fee)'
    },
    isNew: false
  },
  {
    id: 'rrb-ministerial-isolated-2026',
    status: 'Closed',
    title: 'RRB Ministerial & Isolated Categories Recruitment (CEN 06/2026)',
    category: 'rrb_jobs',
    postDate: '17/08/2026',
    startDate: '18/08/2026',
    lastDate: '17/09/2026',
    advertisementNo: 'CEN No. 06/2026 (Ministerial & Isolated Categories)',
    shortInfo: 'Railway Recruitment Boards (RRB) invite online applications for recruitment of Junior Stenographer (Hindi/English), Chief Law Assistant, Junior Translator, Staff & Welfare Inspector across various Railway Zones.',
    ageLimit: '18 to 45 Years (as per specific post norms and category relaxations)',
    eligibility: 'Graduate Degree / 10+2 with Shorthand Speed / LLB / Post Graduate in Hindi/English according to post requirements',
    totalPosts: '1,038 Posts across all RRB Zones',
    officialLink: 'https://www.rrbapply.gov.in/#/auth/landing',
    fees: {
      genObc: '₹500 (₹400 refundable after appearing in CBT)',
      scSt: '₹250 (₹250 refundable after appearing in CBT)'
    },
    isNew: false
  },
  {
    id: 'ssc-cpo-si-delhi-police-capf-2026',
    status: 'Closed',
    title: 'SSC Sub-Inspector in Delhi Police & Central Armed Police Forces (CAPFs) Exam 2026',
    category: 'ssc_jobs',
    postDate: '17/08/2026',
    startDate: '17/08/2026',
    lastDate: '15/09/2026',
    advertisementNo: 'SSC/HQ/CPO-CAPF/Exam-2026',
    shortInfo: 'Staff Selection Commission (SSC) invites online applications for competitive examination for recruitment of Sub-Inspectors (GD) in BSF, CISF, CRPF, ITBP, SSB and Sub-Inspector (Executive) in Delhi Police.',
    ageLimit: '20 to 25 Years (OBC +3 Years, SC/ST +5 Years)',
    eligibility: "Bachelor's Degree in any discipline from a recognized University + Valid Driving License for LMV (for Delhi Police SI)",
    totalPosts: '4,187 Posts (Group B Non-Gazetted & Group C)',
    officialLink: 'https://ssc.gov.in',
    fees: {
      genObc: '₹100 (Online via Net Banking/UPI/Debit Card)',
      scSt: '₹0 (Exempted for SC/ST/Ex-Servicemen/Women candidates)'
    },
    isNew: false
  },
  {
    id: 'cus-ug-special-stray-round-2026',
    status: 'Closed',
    robotsNoindex: true,
    title: 'Online Admission Notice for Special Stray Round for UG / Honours Programmes (Session 2026)',
    category: 'cluster_univ',
    postDate: '17/08/2026',
    startDate: '17/08/2026',
    lastDate: '24/08/2026',
    advertisementNo: 'CUS/Adm/UG-Stray-Round/2026/912',
    shortInfo: 'Cluster University Srinagar opens online registration and counseling for left-out eligible candidates for vacant seats in Under-Graduate, 4-Year Honours, and 5-Year Integrated academic programmes in Constituent Colleges.',
    ageLimit: 'As per University Statutes',
    eligibility: '10+2 passed with required subject combinations and minimum 45% marks (40% for reserved categories)',
    totalPosts: 'Vacant Seats across Constituent Colleges',
    officialLink: 'https://www.cusrinagar.edu.in/',
    fees: {
      genObc: '₹300 (Counseling & Processing Fee)',
      scSt: '₹300 (Counseling & Processing Fee)'
    },
    isNew: false
  },
  {
    id: 'ku-exam-date-sheet-pg-3rd-sem-2026',
    status: 'Closed',
    robotsNoindex: true,
    title: 'Date Sheet for MA / M.Sc / M.Com 3rd Semester Regular / Fresh Private Candidates (Session 2026)',
    category: 'exam_forms',
    postDate: '17/08/2026',
    startDate: '17/08/2026',
    lastDate: '31/08/2026',
    advertisementNo: 'KU/Exam/DS-PG-3rd/2026/748',
    shortInfo: 'University of Kashmir issues the official date sheet and examination schedule for candidates of MA, M.Sc, M.Com, and MCA 3rd Semester (Batch 2024-25 enrolled students).',
    ageLimit: 'Enrolled PG Students',
    eligibility: 'Bonafide students registered in respective post-graduate university departments and affiliated PG colleges',
    feePerSubject: '₹275 per paper + ₹100 EMF + ₹100 IT Charge',
    officialLink: 'https://kashmiruniversity.net/Examination.aspx',
    fees: {
      genObc: 'Standard University PG Examination Fee',
      scSt: 'Standard University PG Examination Fee'
    },
    isNew: false
  },
  {
    id: 'ku-admission-bed-cdoe-2026',
    status: 'Closed',
    robotsNoindex: true,
    title: 'Admission Notification for 2-Year B.Ed Programme (Distance Mode) Session 2026-28',
    category: 'admissions',
    postDate: '17/08/2026',
    startDate: '17/08/2026',
    lastDate: '05/09/2026',
    advertisementNo: 'KU/CDOE/B.Ed-Adm/2026/15',
    shortInfo: 'Centre for Distance and Online Education (CDOE), University of Kashmir, invites online applications for admission to 2-Year Bachelor of Education (B.Ed) Programme for Academic Session 2026-28.',
    ageLimit: 'No Age Bar for In-service / Untrained Teachers & Fresh Graduates',
    eligibility: "Bachelor's Degree in any discipline with at least 50% aggregate marks (45% for reserved category candidates) from recognized University",
    totalPosts: 'Distance Enrolment Open across Kashmir & Jammu Study Centres',
    officialLink: 'https://kashmiruniversity.net/AdmissionNotices.aspx',
    fees: {
      genObc: '₹500 (Online Application & Processing Fee)',
      scSt: '₹500 (Online Application & Processing Fee)'
    },
    isNew: false
  },
  // 🇮🇳 PREVIOUS NOTIFICATIONS (AUGUST 2026)
  {
    id: 'army-amc-ssc-course-2026',
    status: 'Closed',
    title: 'Army Medical Corps (AMC) Non-Technical & SSC Officer Course 2026-27',
    category: 'army_jobs',
    postDate: '16/08/2026',
    startDate: '18/08/2026',
    lastDate: '16/09/2026',
    advertisementNo: 'AMC / SSC (NT) Course 2026-27',
    shortInfo: 'Indian Army invites online applications from eligible candidates for grant of Short Service Commission in Army Medical Corps (Non-Technical & Technical Officers).',
    ageLimit: '21 to 35 Years',
    eligibility: 'Graduate / Post Graduate in relevant discipline from a recognized University',
    totalPosts: '65 Posts',
    officialLink: 'https://www.joinindianarmy.nic.in/officers-entry-apply-login.htm',
    fees: {
      genObc: '₹0 (No Application Fee for Army Commission)',
      scSt: '₹0 (No Application Fee)'
    },
    isNew: false
  },
  {
    id: 'rrb-paramedical-cen05-2026',
    status: 'Closed',
    title: 'RRB Paramedical Categories (Staff Nurse, Lab Tech & Pharmacist) 2026',
    category: 'rrb_jobs',
    postDate: '16/08/2026',
    startDate: '17/08/2026',
    lastDate: '16/09/2026',
    advertisementNo: 'CEN No. 05/2026 (Paramedical Categories)',
    shortInfo: 'Railway Recruitment Boards (RRB) invite online applications for recruitment to various Paramedical Category posts (Nursing Superintendent, Lab Assistant, Pharmacist, Dialysis Tech) across Zonal Railways.',
    ageLimit: '18 to 40 Years (Relaxation as per RRB rules)',
    eligibility: 'B.Sc Nursing / GNM / D.Pharm / B.Pharm / DMLT according to post specifications',
    totalPosts: '1,376 Posts across Zonal Railways',
    officialLink: 'https://www.rrbapply.gov.in/#/auth/landing',
    fees: {
      genObc: '₹500 (₹400 refundable after appearing in CBT-1)',
      scSt: '₹250 (₹250 refundable after appearing in CBT-1)'
    },
    isNew: false
  },
  {
    id: 'ssc-jht-examination-2026',
    status: 'Closed',
    title: 'SSC Junior Hindi Translator (JHT) & Senior Hindi Translator Exam 2026',
    category: 'ssc_jobs',
    postDate: '16/08/2026',
    startDate: '16/08/2026',
    lastDate: '14/09/2026',
    advertisementNo: 'SSC/HQ/JHT-SHT/Exam-2026',
    shortInfo: 'Staff Selection Commission (SSC) invites online applications for recruitment of Junior Hindi Translator, Junior Translation Officer, and Senior Hindi Translator in various Ministries, Departments, and Organizations of the Government of India.',
    ageLimit: '18 to 30 Years (OBC +3, SC/ST +5, PwD +10 Years)',
    eligibility: "Master's Degree in Hindi with English as a compulsory subject OR Master's Degree in English with Hindi + Recognized Diploma/Certificate course in Translation",
    totalPosts: '312 Posts (Group B Non-Gazetted)',
    officialLink: 'https://ssc.gov.in',
    fees: {
      genObc: '₹100 (Online via Net Banking/UPI/Cards)',
      scSt: '₹0 (Exempted for SC/ST/PwD/Women candidates)'
    },
    isNew: false
  },
  {
    id: 'cus-self-financed-admission-2026',
    status: 'Closed',
    robotsNoindex: true,
    title: 'Online Admission Notice for UG / PG Self-Financed & Lateral Entry (Session 2026)',
    category: 'cluster_univ',
    postDate: '16/08/2026',
    startDate: '16/08/2026',
    lastDate: '28/08/2026',
    advertisementNo: 'CUS/Adm/UG-PG-SF/2026/894',
    shortInfo: 'Cluster University Srinagar invites online applications from eligible candidates for admission to vacant seats in Under-Graduate (Honors) and Post-Graduate Self-Financed / Lateral Entry academic programmes for Academic Session 2026.',
    ageLimit: 'As per University Statutes',
    eligibility: '10+2 / Bachelor Degree in relevant stream with minimum 45% aggregate (40% for reserved categories)',
    totalPosts: 'Vacant Seats across Constituent Colleges (SP College, Amar Singh College, AAA Memorial Degree College, Govt College for Women)',
    officialLink: 'https://www.cusrinagar.edu.in/',
    fees: {
      genObc: '₹500 (Online Admission Processing Fee)',
      scSt: '₹500 (Online Admission Processing Fee)'
    },
    stage: 'admission',
    verificationStatus: 'verified',
    verification: {
      status: 'verified',
      verifiedAt: '2026-11-01T10:15:00+05:30',
      officialNotificationUrl: 'https://www.cusrinagar.edu.in',
      officialApplicationUrl: 'https://www.cusrinagar.edu.in',
      advertisementNo: 'CUS/Adm/UG-PG-SF/2026/894',
      recruitmentYear: '2026',
      verifiedOpeningDate: '16/08/2026',
      verifiedClosingDate: '28/08/2026',
      closingTime: '16:30 IST',
      correctionHistory: [
        'Formally concluded. Cluster University Srinagar officially notified the complete closure of Lateral Entry and PG admissions for Session 2026-27.'
      ]
    },
    isNew: false
  },
  {
    id: 'jkssb-draft-merit-hme-2026',
    status: 'Closed',
    robotsNoindex: true,
    title: 'JKSSB Document Verification & Draft Merit List for Health & Medical Education Dept',
    category: 'jkssb',
    stage: 'result',
    noticeType: 'result',
    postType: 'Result',
    postDate: '16/08/2026',
    startDate: '20/08/2026',
    lastDate: '25/08/2026',
    advertisementNo: 'JKSSB/COE/HME-DV/2026/114-129',
    shortInfo: 'Jammu and Kashmir Services Selection Board (JKSSB) issues the document verification schedule and draft score-sheet for candidates shortlisted for various Technical & Paramedical positions in Health & Medical Education Department.',
    ageLimit: 'As per initial notification',
    eligibility: 'Candidates shortlisted based on Written CBT Examination merit',
    totalPosts: 'Various Divisional & District Cadre Posts',
    officialLink: 'https://jkssb.nic.in',
    fees: {
      genObc: '₹0 (Document Verification Round)',
      scSt: '₹0 (Document Verification Round)'
    },
    isNew: false
  },
  {
    id: 'ku-exam-form-bg-1st-2nd-sem-2026',
    status: 'Closed',
    robotsNoindex: true,
    title: 'Submission of Online Examination Forms for BG 1st & 2nd Sem (Batch 2025-26 NEP-2020)',
    category: 'exam_forms',
    postDate: '16/08/2026',
    startDate: '17/08/2026',
    lastDate: '27/08/2026',
    advertisementNo: 'KU/Exam/NEP-UG/1st-2nd/2026/512',
    shortInfo: 'University of Kashmir opens the online portal for submission of examination forms and fee for eligible Regular / Fresh Private candidates of BG 1st & 2nd Semester (Batch 2025-2026 Under NEP-2020).',
    ageLimit: 'Enrolled College Students',
    eligibility: 'Bonafide students admitted to UG 1st & 2nd Semester in affiliated degree colleges',
    feePerSubject: '₹250 per subject + ₹50 EMF + ₹100 Service Charges',
    officialLink: 'https://egov.uok.edu.in/eexams/',
    fees: {
      genObc: 'Standard University Exam Fee Schedule',
      scSt: 'Standard University Exam Fee Schedule'
    },
    isNew: false
  },
  {
    id: 'ku-admission-cdoe-pg-diploma-2026',
    status: 'Closed',
    robotsNoindex: true,
    title: 'Admission Notification No. 14 of 2026: PG Diploma & Certificate Programmes (CDOE)',
    category: 'admissions',
    postDate: '16/08/2026',
    startDate: '16/08/2026',
    lastDate: '30/08/2026',
    advertisementNo: 'KU/CDOE/Adm-Notif-14/2026',
    shortInfo: 'Centre for Distance and Online Education (CDOE), University of Kashmir, invites online applications for admission to 1-Year Post-Graduate Diploma and 6-Month Certificate courses in Cyber Law, Disaster Management, Tourism, and Web Designing.',
    ageLimit: 'No upper age limit for distance education programmes',
    eligibility: "Bachelor's Degree in any discipline from a recognized University / Class 12th for Certificate programmes",
    totalPosts: 'Distance Learning Enrolment Open',
    officialLink: 'https://kashmiruniversity.net/AdmissionNotices.aspx',
    fees: {
      genObc: '₹400 (Online Application & Prospectus Fee)',
      scSt: '₹400 (Online Application & Prospectus Fee)'
    },
    isNew: false
  },

  // 🇮🇳 JOIN INDIAN ARMY NOTIFICATIONS (https://www.joinindianarmy.nic.in/default.aspx)
  {
    id: 'army-ncc-125-2026',
    status: 'Closed',
    title: 'NCC Special Entry Scheme 125th Course (April 2027)',
    category: 'army_jobs',
    postDate: '05/08/2026',
    startDate: '05/08/2026',
    lastDate: '20/08/2026',
    advertisementNo: 'NCC Special Entry 125th Course (Apr 2027)',
    shortInfo: 'Indian Army invites online applications from unmarried male and female candidates holding NCC Senior Division "C" Certificate for Officers entry in Short Service Commission.',
    ageLimit: '19 to 25 Years',
    eligibility: 'Graduate (Min 50% marks) + NCC "C" Certificate',
    totalPosts: '70 Posts (Male & Female)',
    fees: { genObc: '₹0', scSt: '₹0' },
    officialLink: 'https://www.joinindianarmy.nic.in/officers-entry-apply-login.htm',
    isNew: false,
    departmentBreakdown: [
      {
        department: 'Officers Training Academy (OTA) Chennai',
        postName: 'NCC Special Entry Officer',
        posts: '70 Posts',
        qualification: 'Graduate with 50% marks + NCC C-Cert',
        fee: 'Free (₹0)'
      }
    ],
    robotsNoindex: true
  },
  {
    id: 'army-jag-34-2026',
    status: 'Closed',
    title: 'JAG Entry Scheme 34th Course (Law Graduates - April 2027)',
    category: 'army_jobs',
    postDate: '05/08/2026',
    startDate: '05/08/2026',
    lastDate: '21/08/2026',
    advertisementNo: 'JAG Entry Scheme 34th Course (Apr 2027)',
    shortInfo: 'Indian Army Judge Advocate General Branch recruitment for Law Graduates (Male & Female) for Short Service Commission.',
    ageLimit: '21 to 27 Years',
    eligibility: 'LLB Degree (Min 55% marks) + Bar Council eligibility',
    totalPosts: '10 Posts',
    fees: { genObc: '₹0', scSt: '₹0' },
    officialLink: 'https://www.joinindianarmy.nic.in/officers-entry-apply-login.htm',
    isNew: false,
    departmentBreakdown: [
      {
        department: 'Judge Advocate General (JAG) Branch',
        postName: 'JAG Officer (Male & Female)',
        posts: '10 Posts',
        qualification: 'LLB Degree (55% marks) + Bar Council eligibility',
        fee: 'Free (₹0)'
      }
    ],
    robotsNoindex: true
  },
  {
    id: 'army-ta-officer-2026',
    status: 'Closed',
    robotsNoindex: true,
    title: 'Territorial Army Non-Departmental Officer Entry 2026',
    category: 'army_jobs',
    postDate: '05/08/2026',
    startDate: '05/08/2026',
    lastDate: '25/08/2026',
    advertisementNo: 'TA Officer Entry 2026',
    shortInfo: 'Territorial Army invites applications for Commissioned Officers from gainfully employed civilians in any discipline.',
    ageLimit: '18 to 42 Years',
    eligibility: 'Graduate in any discipline (Gainfully Employed)',
    totalPosts: 'Multiple Officer Vacancies',
    fees: { genObc: '₹0', scSt: '₹0' },
    officialLink: 'https://www.joinindianarmy.nic.in/default.aspx',
    isNew: false,
    departmentBreakdown: [
      {
        department: 'Territorial Army Units',
        postName: 'Territorial Army Commissioned Officer',
        posts: 'Multiple Posts',
        qualification: 'Graduate Degree (Gainfully Employed)',
        fee: 'Free (₹0)'
      }
    ]
  },
  {
    id: 'army-ladakh-rally-2026',
    status: 'Closed',
    title: 'Ladakh Scouts Regimental Centre Agniveer Recruitment Rally',
    category: 'army_jobs',
    postDate: '05/08/2026',
    startDate: '11/08/2026',
    lastDate: '13/08/2026',
    advertisementNo: 'Ladakh Scouts HQ Rally 2026',
    shortInfo: 'Recruitment rally for Agniveer General Duty and Technical at Leh, Ladakh for Ladakh domicile candidates.',
    ageLimit: '17.5 to 21 Years',
    eligibility: '10th / 12th Pass (Ladakh Domicile)',
    totalPosts: 'Regimental HQ Quota',
    fees: { genObc: '₹0', scSt: '₹0' },
    officialLink: 'https://www.joinindianarmy.nic.in/BRAgniveerRallySchedule.htm',
    isNew: false,
    departmentBreakdown: [
      {
        department: 'Ladakh Scouts Regimental Centre',
        postName: 'Agniveer GD / Technical',
        posts: 'HQ Rally Quota',
        qualification: 'Class 10th / 12th Pass',
        fee: 'Free (₹0)'
      }
    ],
    robotsNoindex: true
  },
  {
    id: 'army-aoc-civilian-2026',
    status: 'Closed',
    title: 'Army Ordnance Corps (AOC) Civilian Recruitment Alert 2026',
    category: 'army_jobs',
    postDate: '07/08/2026',
    startDate: '24/08/2026',
    lastDate: '22/09/2026',
    advertisementNo: 'AOC Civilian Notice 2026',
    shortInfo: 'Upcoming online application notice for Tradesman Mate, Fireman, and Material Assistant positions in Army Ordnance Corps.',
    ageLimit: '18 to 27 Years',
    eligibility: '10th Pass / 12th Pass / Graduate',
    totalPosts: 'Upcoming Vacancies',
    fees: { genObc: '₹0', scSt: '₹0' },
    officialLink: 'https://www.joinindianarmy.nic.in/default.aspx',
    isNew: false,
    departmentBreakdown: [
      {
        department: 'Army Ordnance Corps Units',
        postName: 'Tradesman Mate, Fireman & Material Assistant',
        posts: 'Upcoming',
        qualification: '10th / 12th Pass / Graduation',
        fee: 'Free (₹0)'
      }
    ]
  },
  // 🚆 RAILWAY RECRUITMENT BOARD (RRB) NOTIFICATIONS (https://www.rrbapply.gov.in/)
  {
    id: 'rrb-je-2026',
    status: 'Closed',
    title: 'RRB Junior Engineer (JE), DMS & CMA Recruitment 2026 (CEN No. 04/2026)',
    category: 'rrb_jobs',
    postDate: '05/08/2026',
    startDate: '14/08/2026',
    lastDate: '13/09/2026',
    advertisementNo: 'CEN 04/2026 (RRB JE)',
    shortInfo: 'Railway Recruitment Boards (RRB) release short notice for 4,098 vacancies of Junior Engineer (JE), Depot Material Superintendent (DMS), and Chemical & Metallurgical Assistant (CMA). Online applications open August 14, 2026 on rrbapply.gov.in.',
    ageLimit: '18 to 33 Years as on 01/01/2026 (Age relaxation: OBC 3 Years, SC/ST 5 Years, PwBD 10 Years).',
    eligibility: 'Engineering Diploma / B.E. / B.Tech Degree in relevant discipline (Civil, Electrical, Mechanical, ECE, CS/IT) OR B.Sc with Physics & Chemistry.',
    totalPosts: '4,098 Posts (Pan-India Railway Zones)',
    fees: { genObc: '₹500 (₹400 refunded after CBT-1)', scSt: '₹250 (Full ₹250 refunded after CBT-1)' },
    officialLink: 'https://www.rrbapply.gov.in/',
    isNew: false,
    departmentBreakdown: [
      {
        department: 'Indian Railways - Works, Track & Civil Infrastructure',
        postName: 'Junior Engineer (Civil Engineering)',
        posts: '1,650 Posts',
        qualification: 'Diploma or B.Tech in Civil Engineering',
        fee: '₹500 / ₹250'
      },
      {
        department: 'Indian Railways - Electrical & Mechanical Loco Wings',
        postName: 'Junior Engineer (Electrical & Mechanical)',
        posts: '1,420 Posts',
        qualification: 'Diploma or B.Tech in Electrical / Mechanical / Automotive Engg',
        fee: '₹500 / ₹250'
      },
      {
        department: 'Indian Railways - Signal & Telecom / IT',
        postName: 'Junior Engineer (S&T / IT)',
        posts: '620 Posts',
        qualification: 'Diploma/B.Tech in ECE / CS / IT / Instrumentation',
        fee: '₹500 / ₹250'
      },
      {
        department: 'Stores & Material Management Cadre',
        postName: 'Depot Material Superintendent (DMS) & CMA',
        posts: '408 Posts',
        qualification: 'Diploma/Degree in Engineering or B.Sc in Chemistry/Physics',
        fee: '₹500 / ₹250'
      }
    ]
  },
  {
    id: 'rrb-section-controller-2026',
    status: 'Closed',
    title: 'RRB Section Controller Recruitment 2026 (CEN No. 03/2026)',
    category: 'rrb_jobs',
    postDate: '15/07/2026',
    startDate: '15/07/2026',
    lastDate: '14/08/2026',
    advertisementNo: 'CEN 03/2026',
    shortInfo: 'Railway Recruitment Board (RRB) active online recruitment for 119 Section Controller positions. Fee payment deadline Aug 16, correction window Aug 17 to Aug 26, 2026.',
    ageLimit: '20 to 34 Years as on 01/07/2026 with government age relaxation benefits.',
    eligibility: 'Bachelor\'s Degree in any discipline from a recognized University.',
    totalPosts: '119 Posts',
    fees: { genObc: '₹500', scSt: '₹250' },
    officialLink: 'https://www.rrbapply.gov.in/#/auth/landing',
    isNew: false,
    departmentBreakdown: [
      {
        department: 'Operating & Traffic Control Division',
        postName: 'Section Controller',
        posts: '119 Posts',
        qualification: 'Bachelor\'s Degree in any discipline',
        fee: '₹500 / ₹250'
      }
    ],
    robotsNoindex: true
  },
  {
    id: 'rrb-group-d-2026',
    status: 'Closed',
    robotsNoindex: true,
    title: 'RRB Group D (Level-1) CBT Examination & City Intimation (CEN No. 09/2025)',
    category: 'rrb_jobs',
    stage: 'examination',
    noticeType: 'date_sheet',
    postType: 'Exam Notice',
    postDate: '03/08/2026',
    startDate: '03/08/2026',
    lastDate: '25/08/2026',
    advertisementNo: 'CEN 09/2025',
    shortInfo: 'Railway Recruitment Board conducts CBT examination for 22,195 Level-1 posts (Track Maintainer, Pointsman B, Assistant) from August 3 to August 25, 2026. City Intimation Slip live on portal.',
    ageLimit: '18 to 33 Years with applicable category relaxation.',
    eligibility: '10th Pass (Matriculation) or ITI from NCVT/SCVT recognized institutes.',
    totalPosts: '22,195 Posts (Level-1 Posts)',
    fees: { genObc: '₹500', scSt: '₹250' },
    officialLink: 'https://www.rrbapply.gov.in/',
    isNew: false,
    departmentBreakdown: [
      {
        department: 'Track & Traffic Operating Units',
        postName: 'Track Maintainer Gr IV & Pointsman B',
        posts: '22,195 Posts',
        qualification: 'Class 10th Pass or ITI from NCVT / SCVT',
        fee: 'Exam Active'
      }
    ]
  },
  {
    id: 'rrb-technician-correction-2026',
    status: 'Closed',
    title: 'RRB Technician (Grade 1 Signal & Grade 3) Application Correction Window (CEN No. 02/2026)',
    category: 'rrb_jobs',
    postDate: '01/08/2026',
    startDate: '01/08/2026',
    lastDate: '10/08/2026',
    advertisementNo: 'CEN 02/2026',
    shortInfo: 'Active modification and correction portal for 6,557 Technician Grade 1 Signal and Grade 3 posts. Modify RRB choice, photo/signature re-upload & particulars correction from Aug 01 to Aug 10, 2026.',
    ageLimit: 'Grade 1 Signal: 18-36 Yrs | Grade 3: 18-33 Yrs.',
    eligibility: 'Grade 1: B.Sc/B.Tech/Diploma in Physics/ECE/CS/IT | Grade 3: 10th + ITI or 10+2 PCM.',
    totalPosts: '6,557 Posts',
    fees: { genObc: '₹100 (Correction Fee)', scSt: '₹100 (Correction Fee)' },
    officialLink: 'https://www.rrbapply.gov.in/#/auth/landing',
    isNew: false,
    departmentBreakdown: [
      {
        department: 'Signal, Telecom, Workshop & Loco Sheds',
        postName: 'Technician Grade 1 & Grade 3',
        posts: '6,557 Posts',
        qualification: '10th+ITI / 10+2 PCM / Diploma / B.Sc / B.Tech',
        fee: '₹100 Modification'
      }
    ],
    robotsNoindex: true
  },
  {
    id: 'rrb-ntpc-paramedical-2026',
    status: 'Closed',
    robotsNoindex: true,
    title: 'RRB NTPC & Paramedical Categories Recruitment Calendar 2026',
    category: 'rrb_jobs',
    postDate: '07/08/2026',
    startDate: '15/08/2026',
    lastDate: '31/08/2026',
    closingTime: '23:59 IST',
    advertisementNo: 'Upcoming CEN Calendar 2026',
    shortInfo: 'Upcoming Centralized Employment Notices (CEN) for Non-Technical Popular Categories (NTPC Graduate & Under-Graduate), Nursing Superintendent, Pharmacist & Paramedical staff on rrbapply.gov.in.',
    ageLimit: '18 to 36 Years as per position norms.',
    eligibility: '12th Pass / Graduate Degree / B.Sc Nursing / GNM / D.Pharm / B.Pharm.',
    totalPosts: '15,000+ Expected Vacancies',
    fees: { genObc: '₹500', scSt: '₹250' },
    officialLink: 'https://www.rrbapply.gov.in/',
    stage: 'date_sheet',
    noticeType: 'date_sheet',
    postType: 'Exam Schedule',
    verificationStatus: 'verified',
    verification: {
      status: 'verified',
      verifiedAt: '2026-10-30T06:30:00+05:30',
      officialNotificationUrl: 'https://www.rrbapply.gov.in/',
      officialApplicationUrl: 'https://www.rrbapply.gov.in/',
      advertisementNo: 'Upcoming CEN Calendar 2026',
      recruitmentYear: '2026',
      verifiedOpeningDate: '15/08/2026',
      verifiedClosingDate: '31/08/2026',
      closingTime: '23:59 IST',
      correctionHistory: [
        'Verified Railway Recruitment Board annual exam schedule calendar.'
      ]
    },
    isNew: false,
    departmentBreakdown: [
      {
        department: 'Traffic, Operating, Commercial & Railway Medical Division',
        postName: 'Station Master, Goods Guard, Nursing Supt & Paramedical',
        posts: '15,000+ Posts',
        qualification: '12th Pass / Graduate Degree / Nursing / Pharmacy Qualification',
        fee: '₹500 / ₹250'
      }
    ]
  },
  // 🇮🇳 STAFF SELECTION COMMISSION (SSC) RECRUITMENT NOTIFICATIONS (https://ssc.gov.in/)
  {
    id: 'ssc-steno-2026',
    status: 'Closed',
    robotsNoindex: true,
    title: 'SSC Stenographer Grade "C" & "D" Examination 2026 (1,207 Vacancies)',
    category: 'ssc_jobs',
    postDate: '06/08/2026',
    startDate: '06/08/2026',
    lastDate: '05/09/2026',
    advertisementNo: 'SSC/Steno-CD/2026',
    shortInfo: 'Staff Selection Commission (SSC) invites online applications for Stenographer Grade C (Group B Non-Gazetted) and Stenographer Grade D (Group C) in various Ministries, Departments & Organizations.',
    ageLimit: 'Grade C: 18 to 30 Years | Grade D: 18 to 27 Years as of 01/08/2026 (Age relaxation applicable as per rules).',
    eligibility: 'Passed 12th Standard (10+2) or equivalent from a recognized Board + Shorthand Stenography Test (100 wpm Grade C / 80 wpm Grade D).',
    totalPosts: '1,207 Posts (Tentative)',
    fees: { genObc: '₹100', scSt: '₹0 (Exempted for SC/ST/PwD/Women)' },
    officialLink: 'https://ssc.gov.in/',
    isNew: false,
    departmentBreakdown: [
      {
        department: 'Central Ministries & Armed Forces HQ (AFHQ)',
        postName: 'Stenographer Grade C (Group B Non-Gazetted)',
        posts: '180+ Posts',
        qualification: '12th Class Pass + Stenography Dictation 100 wpm (English/Hindi) Speed Test',
        fee: '₹100 / Exempted'
      },
      {
        department: 'Subordinate & Attached Offices across India',
        postName: 'Stenographer Grade D (Group C)',
        posts: '1,027 Posts',
        qualification: '12th Class Pass + Stenography Dictation 80 wpm (English/Hindi) Speed Test',
        fee: '₹100 / Exempted'
      }
    ]
  },
  {
    id: 'ssc-cgl-2026-city-slip',
    status: 'Closed',
    title: 'SSC CGL 2026 Tier-I Exam City Intimation Slip & Computer-Based Exam Schedule Notice',
    category: 'ssc_jobs',
    postDate: '05/08/2026',
    startDate: '09/09/2026',
    lastDate: '26/09/2026',
    closingTime: '23:59 IST',
    advertisementNo: 'SSC/CGL-Exam/2026 Notice',
    shortInfo: 'SSC releases Tier-I Computer Based Examination Schedule and Exam City Intimation Portal Notice for Combined Graduate Level (CGL) 2026 Exam.',
    ageLimit: '18 to 32 Years as per CGL 2026 Norms',
    eligibility: 'Bachelor Degree in any discipline from a recognized University',
    totalPosts: '17,727 Vacancies',
    fees: { genObc: '₹100', scSt: '₹0' },
    officialLink: 'https://ssc.gov.in/login',
    stage: 'examination',
    noticeType: 'date_sheet',
    postType: 'Exam Notice',
    verificationStatus: 'verified',
    verification: {
      status: 'verified',
      verifiedAt: '2026-10-30T06:30:00+05:30',
      officialNotificationUrl: 'https://ssc.gov.in/login',
      officialApplicationUrl: 'https://ssc.gov.in/login',
      advertisementNo: 'SSC/CGL-Exam/2026 Notice',
      recruitmentYear: '2026',
      verifiedOpeningDate: '09/09/2026',
      verifiedClosingDate: '26/09/2026',
      closingTime: '23:59 IST',
      correctionHistory: [
        'Tier-I Computer Based Examination city intimation and schedule verified on ssc.gov.in/login.'
      ]
    },
    isNew: false,
    departmentBreakdown: [
      {
        department: 'Govt Ministries & Departments (Group B & C Officers)',
        postName: 'Assistant Section Officer, Inspector (Excise/IT/Customs), JSO, Auditor',
        posts: '17,727 Posts',
        qualification: 'Graduate Degree in any discipline',
        fee: 'Checked'
      }
    ]
  },
  {
    id: 'ssc-gd-constable-2026-notice',
    status: 'Closed',
    title: 'SSC GD Constable in CAPFs, SSF & Rifleman (GD) in Assam Rifles 2026 Notification Notice',
    category: 'ssc_jobs',
    postDate: '07/08/2026',
    startDate: '27/08/2026',
    lastDate: '27/09/2026',
    advertisementNo: 'SSC/GD-Constable/2026 Short Notice',
    shortInfo: 'Staff Selection Commission short notice announcement for Constable (GD) recruitment drive in BSF, CISF, CRPF, SSB, ITBP, SSF and Assam Rifles.',
    ageLimit: '18 to 23 Years as on 01/01/2027',
    eligibility: 'Class 10th (Matriculation) Pass from recognized Board',
    totalPosts: '39,481 Expected Posts',
    fees: { genObc: '₹100', scSt: '₹0' },
    officialLink: 'https://ssc.gov.in/',
    isNew: false,
    departmentBreakdown: [
      {
        department: 'Central Armed Police Forces (CAPFs)',
        postName: 'Constable (General Duty) - Male & Female',
        posts: '39,481 Posts',
        qualification: 'Matriculation (10th Pass) + Physical Standard Test (PST/PET)',
        fee: '₹100 / Exempted'
      }
    ]
  },
  {
    id: 'ssc-selection-post-phase14-2026',
    status: 'Closed',
    title: 'SSC Selection Posts Phase-XIV 2026 Application Correction Window Notice',
    category: 'ssc_jobs',
    postDate: '06/08/2026',
    startDate: '14/08/2026',
    lastDate: '16/08/2026',
    advertisementNo: 'SSC/Phase-XIV/2026 Selection Posts',
    shortInfo: 'Official notice regarding correction window dates for candidate application forms for Selection Posts Phase-XIV/2026.',
    ageLimit: '18 to 30 Years depending on post code',
    eligibility: '10th Pass / 12th Pass / Graduate depending on specific Post Code',
    totalPosts: '2,049 Posts across Regional Cadres',
    fees: { genObc: '₹100 (Correction Fee ₹200/₹500)', scSt: '₹0' },
    officialLink: 'https://ssc.gov.in/login',
    isNew: false,
    departmentBreakdown: [
      {
        department: 'Regional SSC Offices (NR, CR, WR, ER, SR, KKR, NWR, MPR, NER)',
        postName: 'Selection Posts Phase-XIV (Matric, Higher Secondary & Graduate Level)',
        posts: '2,049 Posts',
        qualification: '10th / 12th / Degree relevant to post code',
        fee: '₹100'
      }
    ],
    robotsNoindex: true
  },
  {
    id: 'ssc-chsl-mains-2026-notice',
    status: 'Closed',
    title: 'SSC CHSL (10+2) Tier-II (Mains) Examination Date Notice 2026',
    category: 'ssc_jobs',
    postDate: '05/08/2026',
    startDate: '18/10/2026',
    lastDate: '18/10/2026',
    advertisementNo: 'SSC/CHSL-Exam/2026 Tier-II Notice',
    shortInfo: 'Staff Selection Commission announces Tier-II Mains examination dates for CHSL 2026 (LDC, JSA, DEO Grade A).',
    ageLimit: '18 to 27 Years',
    eligibility: 'Tier-I Qualified Candidates (12th Class Pass)',
    totalPosts: '3,712 Posts',
    fees: { genObc: '₹0', scSt: '₹0' },
    officialLink: 'https://ssc.gov.in/',
    isNew: false,
    departmentBreakdown: [
      {
        department: 'Ministries & Departments of Govt of India',
        postName: 'LDC, JSA & Data Entry Operator (DEO Grade A)',
        posts: '3,712 Posts',
        qualification: '12th Pass + Tier-I Qualified Status',
        fee: 'Free'
      }
    ]
  },
  // 🏛️ NATIONAL TESTING AGENCY (NTA) ACTIVE ENTRANCE EXAM NOTIFICATIONS (https://www.nta.ac.in/)
  {
    id: 'nta-ugc-net-dec-2026',
    status: 'Closed',
    robotsNoindex: true,
    title: 'NTA UGC NET December 2026 Session Public Notice & Online Registration Schedule',
    category: 'nta',
    postDate: '06/08/2026',
    startDate: '06/08/2026',
    lastDate: '05/09/2026',
    advertisementNo: 'NTA/UGC-NET/Dec-2026',
    shortInfo: 'National Testing Agency (NTA) on behalf of UGC invites online applications for UGC NET December 2026 to determine eligibility for Junior Research Fellowship (JRF) & Assistant Professor across 83 subjects in Indian Universities & Colleges.',
    ageLimit: 'JRF: Maximum 30 Years as of 01/12/2026 (5 yrs relaxation for SC/ST/OBC-NCL/Women/PwD). Assistant Professor & Ph.D Admission: No Upper Age Limit.',
    eligibility: 'Master Degree or equivalent in relevant subject with minimum 55% marks (50% for SC/ST/OBC-NCL/PwD/Third Gender). Final year appearing candidates also eligible.',
    totalPosts: '83 Academic Subjects / JRF & Assistant Professor Intake',
    feePerSubject: 'General / Unreserved: ₹1150 | General-EWS/OBC-NCL: ₹600 | SC/ST/PwD/Third Gender: ₹325',
    fees: { genObc: '₹1150 (Gen) / ₹600 (OBC/EWS)', scSt: '₹325' },
    officialLink: 'https://ugcnet.nta.ac.in/',
    isNew: false,
    departmentBreakdown: [
      {
        department: 'Humanities & Social Sciences',
        postName: 'UGC NET JRF & Assistant Professor (83 Subjects)',
        posts: 'Open Intake',
        qualification: 'Master Degree in Humanities / Languages / Social Sciences / Commerce / Computer Apps with min 55% marks',
        fee: '₹1150 / ₹600 / ₹325'
      },
      {
        department: 'Commerce & Management Sciences',
        postName: 'UGC NET JRF & Assistant Professor in Management',
        posts: 'Open Intake',
        qualification: 'M.Com / MBA / PGDM or equivalent with 55% aggregate (50% for reserved classes)',
        fee: '₹1150 / ₹600 / ₹325'
      },
      {
        department: 'Education & Physical Education',
        postName: 'UGC NET JRF & Assistant Professor in Education',
        posts: 'Open Intake',
        qualification: 'M.Ed / M.A. Education / M.P.Ed with min 55% marks',
        fee: '₹1150 / ₹600 / ₹325'
      }
    ]
  },
  {
    id: 'nta-jee-main-2027-session1',
    title: 'NTA JEE (Main) 2027 Session-1 Exam Calendar & Preliminary Public Notice',
    category: 'nta',
    postDate: '05/08/2026',
    startDate: '25/10/2026',
    lastDate: '22/11/2026',
    advertisementNo: 'NTA/JEE-MAIN/2027-Notice',
    shortInfo: 'NTA releases preliminary public notice and exam calendar for Joint Entrance Examination (JEE Main) 2027 Session-1 for admission to B.E./B.Tech, B.Arch and B.Planning at NITs, IIITs, CFTIs.',
    ageLimit: 'No Upper Age Limit for candidates. Candidates must fulfill class 12th passing year criteria (2025, 2026, or 2027).',
    eligibility: 'Class 12th passed in 2025, 2026 or appearing in 2027 with Physics and Mathematics as compulsory subjects along with Chemistry/Biotech/Biology/Technical Vocational subject.',
    totalPosts: 'All India Engineering & Architecture Admissions',
    feePerSubject: 'Paper 1 or Paper 2: Male Gen ₹1000, Female Gen ₹800, Gen-EWS/OBC Male ₹900, SC/ST/PwD Male ₹500',
    fees: { genObc: '₹1000 (Gen Male) / ₹900 (OBC/EWS)', scSt: '₹500' },
    officialLink: 'https://jeemain.nta.nic.in/',
    status: 'Closed',
    verificationStatus: 'needs_verification',
    verification: {
      status: 'needs_verification',
      verificationStatus: 'needs_verification',
      verificationReason: 'jeemain.nta.ac.in failed TLS/reachability check on 14/11/2026; flagged needs_verification pending direct NTA bulletin verification.'
    },
    isNew: false,
    departmentBreakdown: [
      {
        department: 'Engineering Stream (Paper 1)',
        postName: 'B.E. / B.Tech Engineering Programmes',
        posts: 'Open All India Rank',
        qualification: '10+2 with Physics & Maths + Chemistry/Biotech/Biology',
        fee: '₹1000 / ₹900 / ₹500'
      },
      {
        department: 'Architecture Stream (Paper 2A)',
        postName: 'B.Arch Architecture Degree Programme',
        posts: 'Open All India Rank',
        qualification: '10+2 Pass with Physics, Chemistry & Mathematics compulsory',
        fee: '₹1000 / ₹900 / ₹500'
      },
      {
        department: 'Planning Stream (Paper 2B)',
        postName: 'B.Planning Urban & Regional Planning Degree',
        posts: 'Open All India Rank',
        qualification: '10+2 Pass with Mathematics as compulsory subject',
        fee: '₹1000 / ₹900 / ₹500'
      }
    ]
  },
  {
    id: 'nta-neet-ug-2026-counselling',
    status: 'Closed',
    title: 'NTA NEET UG 2026 Medical Counselling Data Verification Public Notice',
    category: 'nta',
    postDate: '06/08/2026',
    startDate: '06/08/2026',
    lastDate: '20/08/2026',
    advertisementNo: 'NTA/NEET-UG/2026-Counselling',
    shortInfo: 'National Testing Agency (NTA) issues public notice for NEET UG 2026 qualified candidates regarding data verification for MCC All India Quota and State Medical Counselling 2026.',
    ageLimit: 'Minimum 17 Years as on 31/12/2026. Qualified percentile criteria fulfilled.',
    eligibility: 'NEET UG 2026 Qualified Candidates (10+2 with PCB & English passed).',
    totalPosts: '1,00,000+ MBBS/BDS/AYUSH Seats Nationwide',
    feePerSubject: 'Verification Free for NEET UG Qualified Candidates',
    fees: { genObc: 'Checked', scSt: 'Checked' },
    officialLink: 'https://neet.nta.nic.in/',
    isNew: false,
    departmentBreakdown: [
      {
        department: 'MBBS & Dental Surgery (BDS)',
        postName: 'MCC AIQ & State Quota MBBS/BDS Counselling Data',
        posts: '100,000+ Seats',
        qualification: 'NEET UG 2026 Qualified Scorecard',
        fee: 'Verified'
      },
      {
        department: 'AYUSH Medical Degrees (BAMS/BHMS/BUMS)',
        postName: 'Ayurvedic, Homeopathic & Unani Counselling Data',
        posts: '50,000+ Seats',
        qualification: 'NEET UG 2026 Qualified Scorecard',
        fee: 'Verified'
      }
    ],
    robotsNoindex: true
  },
  {
    id: 'nta-csir-ugc-net-dec-2026',
    status: 'Closed',
    robotsNoindex: true,
    title: 'NTA Joint CSIR-UGC NET December 2026 Online Registration Public Notice',
    category: 'nta',
    postDate: '07/08/2026',
    startDate: '07/08/2026',
    lastDate: '06/09/2026',
    advertisementNo: 'NTA/CSIR-NET/Dec-2026',
    shortInfo: 'NTA issues public notice for Joint CSIR-UGC NET December 2026 to determine eligibility for Junior Research Fellowship (JRF) and Lectureship (LS) in Science & Technology subjects.',
    ageLimit: 'JRF: Maximum 30 Years (5 yrs relaxation for SC/ST/Third Gender/Women/PwD, 3 yrs for OBC-NCL). Lectureship (LS) & Ph.D: No Upper Age Limit.',
    eligibility: 'M.Sc or equivalent degree / BS-4 years / B.E. / B.Tech / B.Pharma / MBBS with min 55% marks (50% for SC/ST/OBC-NCL/Third Gender/PwD).',
    totalPosts: 'Science Subjects JRF & Lectureship Positions',
    feePerSubject: 'General: ₹1150 | OBC-NCL/EWS: ₹600 | SC/ST/Third Gender: ₹325 | PwD: Nil',
    fees: { genObc: '₹1150 (Gen) / ₹600 (OBC/EWS)', scSt: '₹325' },
    officialLink: 'https://csirnet.nta.nic.in/',
    isNew: false,
    departmentBreakdown: [
      {
        department: 'Chemical Sciences',
        postName: 'CSIR JRF & Lectureship in Chemistry',
        posts: 'Open Intake',
        qualification: 'M.Sc in Chemical Sciences with min 55% marks',
        fee: '₹1150 / ₹600 / ₹325'
      },
      {
        department: 'Life Sciences',
        postName: 'CSIR JRF & Lectureship in Biology & Life Sciences',
        posts: 'Open Intake',
        qualification: 'M.Sc in Biochemistry / Biotech / Botany / Zoology with min 55% marks',
        fee: '₹1150 / ₹600 / ₹325'
      },
      {
        department: 'Mathematical & Physical Sciences',
        postName: 'CSIR JRF & Lectureship in Physics & Maths',
        posts: 'Open Intake',
        qualification: 'M.Sc in Physics / Maths or B.Tech with 55% marks',
        fee: '₹1150 / ₹600 / ₹325'
      }
    ]
  },
  {
    id: 'nta-cuet-2027-advisory',
    title: 'NTA CUET UG & PG 2027 Academic Session Advisory Public Notice',
    category: 'nta',
    postDate: '05/08/2026',
    startDate: '15/11/2026',
    lastDate: '20/12/2026',
    advertisementNo: 'NTA/CUET-2027/Advisory',
    shortInfo: 'National Testing Agency (NTA) issues public advisory notice regarding Common University Entrance Test (CUET) UG/PG syllabus, domain subjects, and registration window preview for 2027-28.',
    ageLimit: 'No Upper Age Limit set by NTA. Candidate must satisfy participating university guidelines.',
    eligibility: 'Class 12th Pass/Appearing (for UG) / Bachelor Degree (for PG) from recognized institution.',
    totalPosts: 'All India Central & Participating Universities Admissions',
    feePerSubject: 'To be notified in detailed information bulletin',
    fees: { genObc: 'Standard NTA Slab', scSt: 'Standard NTA Slab' },
    officialLink: 'https://www.nta.ac.in/',
    verificationStatus: 'needs_verification',
    verification: {
      status: 'needs_verification',
      verificationStatus: 'needs_verification',
      verificationReason: 'nta.ac.in connection reset during the 14/11/2026 check; flagged needs_verification pending direct NTA advisory verification.'
    },
    isNew: false,
    departmentBreakdown: [
      {
        department: 'Undergraduate Entrance Stream (CUET UG)',
        postName: 'Domain Subjects, Languages & General Test',
        posts: 'Central Univ Seats',
        qualification: 'Class 12th Pass or Appearing in 2027',
        fee: 'Standard Slab'
      },
      {
        department: 'Postgraduate Entrance Stream (CUET PG)',
        postName: 'M.A., M.Sc, M.Com & Professional Master Degrees',
        posts: 'Central Univ Seats',
        qualification: 'Bachelor Degree in relevant major discipline',
        fee: 'Standard Slab'
      }
    ]
  },
  // 🏔️ OFFICIAL JKSSB RECRUITMENT NOTIFICATIONS (jkssb.nic.in/Advertisement.html)
  {
    id: 'jkssb-advt-08-2026',
    title: 'JKSSB Advt 08 of 2026: Various UT / Divisional / District Cadre Posts (Health, Higher Edu, Agriculture & Labour)',
    category: 'jkssb',
    postDate: '04/08/2026',
    lastDate: '09/10/2026 (Apply Online: 10/09/2026 to 09/10/2026)',
    advertisementNo: 'Notification No. 08 of 2026 (Dated: 04.08.2026)',
    shortInfo: 'Jammu and Kashmir Services Selection Board (JKSSB) invites online application forms for 518 UT/Divisional/District Cadre vacancies across Health & Medical Education (421), Higher Education (48), Agriculture Production (46), and Labour & Employment (3) Departments.',
    ageLimit: 'OM: 18 - 40 Years | SC/ST/RBA/ALC/IB/EWS: 18 - 43 Years | PWD: 18 - 42 Years | Ex-Servicemen: Up to 48 Years (As on 01.01.2026)',
    eligibility: 'Must be a Domicile of UT of Jammu & Kashmir. Academic / Professional Qualifications vary by post (Degree, Diploma, Matriculation, etc. in concerned discipline).',
    totalPosts: '518 Posts',
    fees: { genObc: '₹500', scSt: '₹400' },
    officialLink: 'https://jkssb.nic.in/Pdf/Edit_option_08OF2026_11112026.pdf',
    status: 'Closed',
    correctionWindow: '16/11/2026 (00:00 IST) to 20/11/2026 (23:59 IST) — Items 104–181',
    verificationStatus: 'verified',
    verification: {
      status: 'verified',
      verificationStatus: 'verified',
      verifiedAt: '14/11/2026',
      lastVerified: '14/11/2026',
      officialNotificationUrl: 'https://jkssb.nic.in/Advertisement.html',
      amendmentUrls: [
        'https://jkssb.nic.in/Pdf/Edit_option_08OF2026_11112026.pdf'
      ],
      advertisementNo: 'Notification No. 08 of 2026',
      recruitmentYear: '2026',
      correctionWindow: '16/11/2026 to 20/11/2026',
      sourceHistory: [
        'Amended 14/11/2026: Edit_option_08OF2026_11112026.pdf opens Edit Option 16/11–20/11/2026 (Items 104–181); new registration remains closed.'
      ]
    },
    isNew: false,
    departmentBreakdown: [
      {
        department: 'Health and Medical Education Department',
        postName: 'UT / Divisional / District Cadre Paramedical & Medical Posts',
        posts: 421,
        qualification: 'Degree / Diploma / Certificate in relevant Paramedical, Nursing, Pharmacy or Medical Technology field'
      },
      {
        department: 'Higher Education Department',
        postName: 'Non-Teaching / Technical & Cadre Staff',
        posts: 48,
        qualification: 'Bachelor Degree / Master Degree / Diploma in relevant subject from a recognized University'
      },
      {
        department: 'Agriculture Production Department',
        postName: 'Agriculture & Horticulture Technical Cadre Posts',
        posts: 46,
        qualification: 'B.Sc Agriculture / Horticulture or Diploma / Degree in relevant Agriculture / Technical trade'
      },
      {
        department: 'Labour and Employment Department',
        postName: 'Labour Department Cadre Posts',
        posts: 3,
        qualification: 'Bachelor Degree in any discipline from a recognized University'
      }
    ]
  },
  {
    id: 'jkssb-advt-06-2026',
    title: 'JKSSB Advt 06 of 2026: Public Works (R&B) Dept Draftsman & Works Supervisor Recruitment',
    category: 'jkssb',
    postDate: '06/07/2026',
    lastDate: '30/08/2026',
    advertisementNo: 'Notification No. 06 of 2026',
    shortInfo: 'Jammu and Kashmir Services Selection Board (JKSSB) invites online applications from eligible J&K UT domiciles for 357 Divisional Cadre vacancies of Draftsman (Civil) and Works Supervisor in Public Works (R&B) Department.',
    ageLimit: 'OM: 18 - 40 Years | SC/ST/RBA/ALC/IB/EWS: 18 - 43 Years | PWD: 18 - 42 Years | Ex-Servicemen: Up to 48 Years',
    eligibility: 'Must be a Domicile of UT of Jammu & Kashmir. 2-Year Diploma in Draftsman (Civil) from ITI / Recognized Polytechnic or 10th Pass with ITI Certificate in relevant trade.',
    totalPosts: '357 Posts',
    fees: { genObc: '₹500', scSt: '₹400' },
    officialLink: 'https://jkssb.nic.in/Pdf/Edit_option_06OF2026_11112026.pdf',
    status: 'Closed',
    robotsNoindex: true,
    correctionWindow: '16/11/2026 (00:00 IST) to 20/11/2026 (23:59 IST) — Items 93–96',
    verificationStatus: 'verified',
    verification: {
      status: 'verified',
      verificationStatus: 'verified',
      verifiedAt: '14/11/2026',
      lastVerified: '14/11/2026',
      officialNotificationUrl: 'https://jkssb.nic.in/Advertisement.html',
      amendmentUrls: [
        'https://jkssb.nic.in/Pdf/Edit_option_06OF2026_11112026.pdf'
      ],
      advertisementNo: 'Notification No. 06 of 2026',
      recruitmentYear: '2026',
      correctionWindow: '16/11/2026 to 20/11/2026',
      sourceHistory: [
        'Amended 14/11/2026: Edit_option_06OF2026_11112026.pdf opens Edit Option 16/11–20/11/2026 (Items 93–96); new registration remains closed.'
      ]
    },
    isNew: false,
    departmentBreakdown: [
      {
        department: 'Public Works (R&B) Department',
        postName: 'Draftsman (Civil) [Divisional Cadre Jammu & Kashmir]',
        posts: 236,
        qualification: '2 Years Diploma / Certificate in Draftsman (Civil) from ITI or Recognized Polytechnic Institute'
      },
      {
        department: 'Public Works (R&B) Department',
        postName: 'Works Supervisor [Divisional Cadre]',
        posts: 121,
        qualification: 'Matriculation (10th Pass) with ITI Certificate in relevant technical trade'
      }
    ]
  },
  {
    id: 'jkssb-constable-si-2026',
    status: 'Closed',
    title: 'JKSSB Home Dept Police Constable (Armed/IRP/SDRF/Executive) & Sub-Inspector Recruitment',
    category: 'jkssb',
    postDate: '19/01/2026',
    lastDate: '17/02/2026 (Written Exam Nov-Dec 2026)',
    advertisementNo: 'Notification No. 12/2025 & 14/2025',
    shortInfo: 'JKSSB official advertisement for 2,302 posts of Police Constable (Executive Cadre, Armed/IRP, SDRF, Telecommunication) and Sub-Inspector in J&K Home Department. OMR Exam schedule announced for Nov-Dec 2026.',
    ageLimit: '18 - 28 Years (Relaxation up to 30 Years for SC/ST/OBC/RBA & SPO candidates)',
    eligibility: 'Matriculation (10th Pass) for Constable posts; Bachelor Degree for Sub-Inspector. Mandatory Physical Standard & Endurance Tests (PET/PST). Valid J&K Domicile required.',
    totalPosts: '2,302 Posts',
    fees: { genObc: '₹500', scSt: '₹400' },
    officialLink: 'https://jkssb.nic.in/Advertisement.html',
    isNew: false,
    departmentBreakdown: [
      {
        department: 'J&K Home Department (Executive Police)',
        postName: 'Police Constable (Jammu Division Cadre)',
        posts: 934,
        qualification: 'Matriculation (10th Pass) from a recognized Board + PET/PST'
      },
      {
        department: 'J&K Home Department (Executive Police)',
        postName: 'Police Constable (Kashmir Division Cadre)',
        posts: 881,
        qualification: 'Matriculation (10th Pass) from a recognized Board + PET/PST'
      },
      {
        department: 'J&K Home Department (Armed & SDRF)',
        postName: 'Constable (Armed / IRP & SDRF Cadre)',
        posts: 487,
        qualification: 'Matriculation (10th Pass) from a recognized Board + PET/PST'
      }
    ],
    robotsNoindex: true
  },
  {
    id: 'jkssb-school-teacher-2026',
    status: 'Closed',
    title: 'JKSSB Advt 07 of 2026: School Education Dept Teacher Recruitment Drive',
    category: 'jkssb',
    postDate: '15/07/2026',
    lastDate: '30/09/2026',
    advertisementNo: 'Notification No. 07 of 2026',
    shortInfo: 'Mega recruitment drive by JKSSB for 3,288 posts of General Line Teacher, Science & Mathematics Teacher, and Urdu Teacher across all District Cadres in School Education Department J&K.',
    ageLimit: '18 - 40 Years (OM), 18 - 43 Years (SC/ST/RBA/ALC/EWS/OSC)',
    eligibility: 'Bachelor Degree with concerned subjects + B.Ed + CTET / JKTET Qualification. Must be a valid Domicile of UT of Jammu & Kashmir.',
    totalPosts: '3,288 Posts',
    fees: { genObc: '₹500', scSt: '₹400' },
    officialLink: 'https://jkssb.nic.in/Advertisement.html',
    isNew: false,
    departmentBreakdown: [
      {
        department: 'School Education Department',
        postName: 'General Line Teacher (All District Cadres)',
        posts: 1850,
        qualification: 'Graduation Degree in any stream + B.Ed + JKTET / CTET'
      },
      {
        department: 'School Education Department',
        postName: 'Science & Mathematics Teacher',
        posts: 840,
        qualification: 'B.Sc (Physics/Chemistry/Mathematics/Bio) + B.Ed + JKTET / CTET'
      },
      {
        department: 'School Education Department',
        postName: 'Urdu Language Teacher',
        posts: 598,
        qualification: 'Graduation with Urdu as a subject + B.Ed + JKTET'
      }
    ]
  },
  {
    id: 'jkssb-advt-13-2025',
    status: 'Closed',
    title: 'JKSSB Advt 13 of 2025: Poshan Supervisor, Stock Asst, Handicrafts Officer & Fisheries',
    category: 'jkssb',
    postDate: '27/01/2026',
    lastDate: '25/02/2026',
    advertisementNo: 'Notification No. 13 of 2025',
    shortInfo: 'JKSSB multi-departmental advertisement for 390 posts including Female Supervisor (Poshan), Stock Assistant, Assistant Handicrafts Training Officer, and Fisheries Development Assistant.',
    ageLimit: 'OM: 18 - 40 Years | SC/ST/RBA/EWS: 18 - 43 Years | PWD: 18 - 42 Years',
    eligibility: '10th / 12th / Diploma / Graduation in Sociology, Home Science, Nutrition, Agriculture, or Fisheries Science depending on specific post.',
    totalPosts: '390 Posts',
    fees: { genObc: '₹500', scSt: '₹400' },
    officialLink: 'https://jkssb.nic.in/Advertisement.html',
    isNew: false,
    departmentBreakdown: [
      {
        department: 'Public Works (R&B) Department',
        postName: 'Works Supervisor',
        posts: 121,
        qualification: 'Matriculation (10th Pass) with ITI Trade Certificate'
      },
      {
        department: 'Handicrafts & Handloom Dept',
        postName: 'Asst Handicrafts Training Officer',
        posts: 60,
        qualification: '10+2 with Diploma in Handicrafts / Textile Craft'
      },
      {
        department: 'Animal & Sheep Husbandry Dept',
        postName: 'Stock Assistant',
        posts: 45,
        qualification: '10+2 Science with Stock Assistant Training Certificate'
      },
      {
        department: 'Social Welfare (Poshan) Dept',
        postName: 'Supervisor (Female Candidate Only)',
        posts: 36,
        qualification: 'Graduate Degree in Sociology / Home Science / Nutrition'
      },
      {
        department: 'Fisheries Department J&K',
        postName: 'Fisheries Development Assistant',
        posts: 33,
        qualification: 'B.Sc in Zoology or B.F.Sc (Fisheries Science)'
      },
      {
        department: 'Various Other Departments',
        postName: 'Laboratory Assistant & Caretaker',
        posts: 95,
        qualification: '10+2 / Graduation from recognized Institute'
      }
    ],
    robotsNoindex: true
  },
  {
    id: 'jkssb-health-med-2026',
    status: 'Closed',
    title: 'JKSSB Advt 01 of 2026: Health & Medical Education Staff Nurse, Pharmacist & Lab Tech',
    category: 'jkssb',
    postDate: '25/02/2026',
    lastDate: '25/03/2026',
    advertisementNo: 'Notification No. 01 of 2026',
    shortInfo: 'JKSSB official notification for 239 UT Cadre paramedical and nursing vacancies in Health & Medical Education Department Jammu & Kashmir.',
    ageLimit: '18 - 40 Years (OM), 18 - 43 Years (SC/ST/RBA/ALC/EWS), 18 - 42 Years (PWD)',
    eligibility: 'B.Sc Nursing / GNM Diploma / B.Pharma / Diploma in Medical Lab Technology (DMLT) registered with J&K Paramedical Council. Domicile of J&K UT.',
    totalPosts: '239 Posts',
    fees: { genObc: '₹500', scSt: '₹400' },
    officialLink: 'https://jkssb.nic.in/Advertisement.html',
    isNew: false,
    departmentBreakdown: [
      {
        department: 'Health & Medical Education Dept',
        postName: 'Staff Nurse / Junior Nurse (UT Cadre)',
        posts: 98,
        qualification: 'B.Sc Nursing or GNM Diploma from recognized Paramedical Council'
      },
      {
        department: 'Health & Medical Education Dept',
        postName: 'Junior Pharmacist',
        posts: 56,
        qualification: '10+2 with Diploma in Pharmacy registered with J&K Pharmacy Council'
      },
      {
        department: 'Health & Medical Education Dept',
        postName: 'Lab Technician / ECG Technician',
        posts: 45,
        qualification: 'Diploma in Medical Lab Technology (DMLT) or B.Sc MLT'
      },
      {
        department: 'Health & Medical Education Dept',
        postName: 'Medical Record Assistant',
        posts: 40,
        qualification: 'Graduate Degree + Diploma / Certificate in Medical Record Keeping'
      }
    ],
    robotsNoindex: true
  },
  {
    id: 'jkssb-patwari-2026',
    status: 'Closed',
    title: 'JKSSB Revenue Dept Patwari Recruitment (Jammu & Kashmir Division)',
    category: 'jkssb',
    postDate: '15/03/2026',
    lastDate: '25/04/2026',
    advertisementNo: 'Notification No. 03 of 2025-26',
    shortInfo: 'Jammu and Kashmir Services Selection Board recruitment for 142 Revenue Patwari posts across District Cadres of Jammu and Kashmir Divisions.',
    ageLimit: '21 - 40 Years (OM), 21 - 43 Years (SC/ST/RBA/EWS/ALC)',
    eligibility: 'Bachelor Degree in any discipline from a recognized University. Basic computer knowledge. Domicile of J&K.',
    totalPosts: '142 Posts',
    fees: { genObc: '₹500', scSt: '₹400' },
    officialLink: 'https://jkssb.nic.in/Advertisement.html',
    isNew: false,
    departmentBreakdown: [
      {
        department: 'Revenue Department (Jammu Division)',
        postName: 'Patwari (District Cadres Jammu)',
        posts: 78,
        qualification: 'Graduate Degree + Computer Knowledge'
      },
      {
        department: 'Revenue Department (Kashmir Division)',
        postName: 'Patwari (District Cadres Kashmir)',
        posts: 64,
        qualification: 'Graduate Degree + Computer Knowledge'
      }
    ],
    robotsNoindex: true
  },
  {
    id: 'jkssb-jr-assistant-2025',
    status: 'Closed',
    title: 'JKSSB Advt 08 of 2025: Junior Assistant & Stenographer Various Depts',
    category: 'jkssb',
    postDate: '20/10/2025',
    lastDate: '25/11/2025 (Skill Test Active 2026)',
    advertisementNo: 'Notification No. 08 of 2025',
    shortInfo: 'JKSSB recruitment notification for 361 posts of Junior Assistant, Junior Scale Stenographer, and Steno-Typist in GAD, Revenue, Finance, and Health Depts.',
    ageLimit: 'OM: 18 - 40 Years | SC/ST/RBA/ALC/EWS: 18 - 43 Years',
    eligibility: 'Graduation Degree from recognized university + Minimum typing speed of 35 WPM on Computer keyboard + 6 months Computer Certificate.',
    totalPosts: '361 Posts',
    fees: { genObc: '₹500', scSt: '₹400' },
    officialLink: 'https://jkssb.nic.in/Advertisement.html',
    isNew: false,
    departmentBreakdown: [
      {
        department: 'General Administration Dept (GAD)',
        postName: 'Junior Assistant (UT Cadre)',
        posts: 185,
        qualification: 'Graduation + 35 WPM Typing Speed + Computer Certificate'
      },
      {
        department: 'Revenue Department J&K',
        postName: 'Junior Assistant (Divisional Cadre)',
        posts: 82,
        qualification: 'Graduation + 35 WPM Typing Speed + Computer Certificate'
      },
      {
        department: 'Finance Department',
        postName: 'Junior Scale Stenographer',
        posts: 54,
        qualification: 'Graduation + 65 WPM Shorthand & 35 WPM Typewriting'
      },
      {
        department: 'Health & Medical Education Dept',
        postName: 'Steno Typist & Junior Assistant',
        posts: 40,
        qualification: 'Graduation + Typing & Shorthand Test'
      }
    ],
    robotsNoindex: true
  },
  {
    id: 'jkssb-wildlife-guard-2025',
    status: 'Closed',
    title: 'JKSSB Forest & Environment Dept Wildlife Guard Recruitment',
    category: 'jkssb',
    postDate: '10/01/2026',
    lastDate: '15/02/2026 (Physical Walk Test Sept 2026)',
    advertisementNo: 'Notification No. 04 of 2025',
    shortInfo: 'JKSSB notification for 108 Wildlife Guard posts in Forest, Ecology & Environment Department Jammu & Kashmir. Physical Walk test starting Sept 2026.',
    ageLimit: '18 - 40 Years (OM), 18 - 43 Years (SC/ST/RBA/EWS)',
    eligibility: 'Matriculation (10th Pass). Physical Standards: Height 163 cm (Male) / 150 cm (Female); 25 KM Physical Walk Test in 4 Hours.',
    totalPosts: '108 Posts',
    fees: { genObc: '₹500', scSt: '₹400' },
    officialLink: 'https://jkssb.nic.in/Advertisement.html',
    isNew: false,
    departmentBreakdown: [
      {
        department: 'Forest, Ecology & Environment Dept',
        postName: 'Wildlife Guard (Jammu Region)',
        posts: 54,
        qualification: '10th Pass (Matriculation) + 25 KM Physical Walk Test'
      },
      {
        department: 'Forest, Ecology & Environment Dept',
        postName: 'Wildlife Guard (Kashmir Region)',
        posts: 54,
        qualification: '10th Pass (Matriculation) + 25 KM Physical Walk Test'
      }
    ],
    robotsNoindex: true
  },
  // LATEST JOBS (Extracted from SarkariResult.com.cm Portal)
  {
    id: 'job-ssc-cgl-2026',
    status: 'Closed',
    title: 'SSC Combined Graduate Level Examination 2024 (CGL 2024) - 17,727 Posts [Applications Closed]',
    category: 'ssc_jobs',
    postDate: '24/06/2024',
    startDate: '24/06/2024',
    lastDate: '27/07/2024',
    closingTime: '23:00 IST',
    feeDeadline: '28/07/2024 (23:00 IST)',
    correctionWindow: '10/08/2024 to 11/08/2024 (23:00 IST)',
    advertisementNo: 'Notice: Combined Graduate Level Examination 2024 (F.No. HQ-PPI03/11/2024-PP_1)',
    recruitmentYear: '2024',
    shortInfo: 'Staff Selection Commission (SSC) conducted the Combined Graduate Level Examination 2024 (CGL 2024) for 17,727 Group B & C vacancies. The online application window officially closed on 27/07/2024 at 23:00 IST. Candidates are advised to access the official portal ssc.gov.in for Tier-I / Tier-II exam city slips, answer keys, and merit rankings.',
    ageLimit: '18 - 30 / 32 Years as per post norms (Crucial cutoff date: 01/08/2024)',
    eligibility: 'Bachelor Degree in any stream from a recognized university in India.',
    totalPosts: '17,727 Vacancies',
    fees: { genObc: '₹100', scSt: '₹0 (Women, SC, ST, PwBD & ESM Exempted)' },
    officialLink: 'https://ssc.gov.in',
    officialNotificationUrl: 'https://ssc.gov.in',
    officialApplicationUrl: 'https://ssc.gov.in/login',
    stage: 'recruitment',
    verificationStatus: 'verified',
    verification: {
      status: 'verified',
      verifiedAt: '2026-10-30T06:20:00+05:30',
      officialNotificationUrl: 'https://ssc.gov.in',
      officialApplicationUrl: 'https://ssc.gov.in/login',
      advertisementNo: 'F.No. HQ-PPI03/11/2024-PP_1',
      recruitmentYear: '2024',
      verifiedOpeningDate: '24/06/2024',
      verifiedClosingDate: '27/07/2024',
      closingTime: '23:00 IST',
      feePaymentDeadline: '28/07/2024 (23:00 IST)',
      correctionWindow: '10/08/2024 to 11/08/2024 (23:00 IST)',
      correctionHistory: [
        'Audited and corrected historical 17,727 vacancies cycle to CGL 2024 (Notice F.No. HQ-PPI03/11/2024-PP_1); applications concluded 27/07/2024 at 23:00 IST.'
      ]
    },
    isNew: false,
    robotsNoindex: true
  },
  {
    id: 'job-rrb-ntpc-2026',
    status: 'Closed',
    robotsNoindex: true,
    title: 'Railway RRB NTPC Graduate & Under Graduate Posts 2026',
    category: 'jobs',
    postDate: '31/07/2026',
    lastDate: '31/08/2026',
    advertisementNo: 'CEN 05/2026 & 06/2026',
    shortInfo: 'Railway Recruitment Boards (RRB) Non-Technical Popular Categories (NTPC) recruitment for Station Master, Goods Guard, Senior Clerk, Junior Clerk, and Commercial Apprentice.',
    ageLimit: '18 - 33 Years (UG Posts) / 18 - 36 Years (Graduate Posts)',
    eligibility: 'Class 12th Intermediate for UG Level / Bachelor Degree for Graduate Level Posts.',
    fees: { genObc: '₹500 (₹400 Refundable)', scSt: '₹250 (Full Refundable)' },
    isNew: false
  },
  {
    id: 'job-ssc-mts-2026',
    status: 'Closed',
    robotsNoindex: true,
    title: 'SSC MTS & Havildar 9,583 Posts Registration 2026',
    category: 'jobs',
    postDate: '30/07/2026',
    lastDate: '28/08/2026',
    advertisementNo: 'SSC-MTS-HAVILDAR-2026',
    shortInfo: 'Staff Selection Commission (SSC) Multi Tasking (Non-Technical) Staff and Havildar (CBIC & CBN) Examination 2026 online application portal.',
    ageLimit: '18 - 25 Years for MTS, 18 - 27 Years for Havildar',
    eligibility: 'Class 10th High School Pass from any recognized board in India.',
    fees: { genObc: '₹100', scSt: '₹0' },
    isNew: false
  },
  {
    id: 'job-ibps-po-2026',
    status: 'Closed',
    robotsNoindex: true,
    title: 'IBPS PO XVI Officer Scale-I Recruitment 2026 (3,955 Posts)',
    category: 'banking_jobs',
    postDate: '29/07/2026',
    lastDate: '25/08/2026',
    advertisementNo: 'IBPS-CRP-PO/MT-XVI',
    shortInfo: 'Institute of Banking Personnel Selection (IBPS) invites applications for Probationary Officer / Management Trainee in participating public sector banks.',
    ageLimit: '20 - 30 Years (As on 01/08/2026)',
    eligibility: 'Any Graduation Degree in any discipline from recognized University.',
    fees: { genObc: '₹850', scSt: '₹175' },
    isNew: false
  },
  {
    id: 'job-navy-ssr-mr-2026',
    status: 'Closed',
    title: 'Indian Navy Agniveer SSR & MR 02/2026 Online Form',
    category: 'jobs',
    postDate: '28/07/2026',
    lastDate: '20/08/2026',
    advertisementNo: 'NAVY-AGNIVEER-02/2026',
    shortInfo: 'Join Indian Navy Agniveer Senior Secondary Recruits (SSR) & Musician / Chef / Steward (MR) 02/2026 batch online application portal.',
    ageLimit: 'Born between 01/11/2005 and 30/04/2009',
    eligibility: 'Class 12th Intermediate with Math & Physics for SSR / Class 10th Pass for MR.',
    fees: { genObc: '₹550', scSt: '₹550' },
    isNew: false,
    robotsNoindex: true
  },
  {
    id: 'job-up-police-si-2026',
    status: 'Closed',
    title: 'UP Police Sub Inspector SI & Platoon Commander 2026',
    category: 'jobs',
    postDate: '26/07/2026',
    lastDate: '22/08/2026',
    advertisementNo: 'UPPRPB-SI-2026',
    shortInfo: 'Uttar Pradesh Police Recruitment Board (UPPRPB) for 9,217 Sub Inspector Civilian Police and Fire Station Officer.',
    ageLimit: '21 - 28 Years',
    eligibility: 'Bachelor Degree in any stream for SI / B.Sc Degree for Fire Officer.',
    fees: { genObc: '₹400', scSt: '₹400' },
    robotsNoindex: true
  },
  {
    id: 'job-upsc-nda',
    status: 'Closed',
    title: 'UPSC NDA / NA II Examination 2026 Notification',
    category: 'jobs',
    postDate: '10/07/2026',
    lastDate: '05/08/2026',
    advertisementNo: 'UPSC-NDA-II-2026',
    shortInfo: 'Union Public Service Commission (UPSC) recruitment for National Defence Academy & Naval Academy Examination II 2026.',
    ageLimit: 'Born between 02/01/2007 and 01/01/2010',
    eligibility: 'Class 12th Intermediate pass / appearing. For Navy & Air Force, Physics & Math mandatory.',
    fees: { genObc: '₹100', scSt: '₹0' },
    robotsNoindex: true
  },
  {
    id: 'job-agniveer-army',
    status: 'Closed',
    title: 'Indian Army Agniveer Recruitment Rally Scheme 2026',
    category: 'jobs',
    postDate: '08/07/2026',
    lastDate: '12/08/2026',
    advertisementNo: 'ARMY-AGNIVEER-2026',
    shortInfo: 'Join Indian Army Agniveer General Duty (GD), Technical, Clerk, Store Keeper, and Tradesmen 8th / 10th Pass entry.',
    ageLimit: '17.5 - 21 Years',
    eligibility: 'Class 8th / 10th / 12th Pass as per designated post requirements.',
    fees: { genObc: '₹250', scSt: '₹250' },
    robotsNoindex: true
  },

  // ADMIT CARDS
  {
    id: 'admit-neet-ug',
    title: 'NTA NEET UG 2026 Admit Card / Hall Ticket',
    category: 'admit_cards',
    stage: 'admit_card',
    noticeType: 'admit_card',
    postType: 'Admit Card',
    postDate: '25/07/2026',
    shortInfo: 'National Testing Agency (NTA) download link for National Eligibility cum Entrance Test (NEET UG) admit cards.',
    eligibility: 'Download using Application Number, Password / DOB & Security Pin.',
    isNew: true
  },
  {
    id: 'admit-ssc-chsl',
    title: 'SSC CHSL 10+2 Tier-I Admit Card & Exam Status',
    category: 'admit_cards',
    stage: 'admit_card',
    noticeType: 'admit_card',
    postType: 'Admit Card',
    postDate: '23/07/2026',
    shortInfo: 'Staff Selection Commission (SSC) regional hall tickets and roll number verification for Combined Higher Secondary Level Tier 1.',
    isNew: true
  },
  {
    id: 'admit-rpf-constable',
    title: 'Railway RPF Constable & SI CBT Exam Admit Card',
    category: 'admit_cards',
    stage: 'admit_card',
    noticeType: 'admit_card',
    postType: 'Admit Card',
    postDate: '20/07/2026',
    shortInfo: 'RRB RPF City Intimation slip and E-Call Letter download portal for Computer Based Test.',
    isNew: true
  },
  {
    id: 'admit-jee-mains',
    title: 'NTA JEE Mains Session II Call Letter 2026',
    category: 'admit_cards',
    stage: 'admit_card',
    noticeType: 'admit_card',
    postType: 'Admit Card',
    postDate: '15/07/2026',
    shortInfo: 'National Testing Agency JEE Mains Session II engineering exam call letter and self-declaration form download.'
  },
  {
    id: 'admit-upsc-pre',
    title: 'UPSC Civil Services IAS / IFS Prelims Admit Card',
    category: 'admit_cards',
    stage: 'admit_card',
    noticeType: 'admit_card',
    postType: 'Admit Card',
    postDate: '12/07/2026',
    shortInfo: 'Union Public Service Commission (UPSC) Civil Services (IAS) and Forest Service (IFS) preliminary exam e-Admit Card.'
  },
  {
    id: 'admit-ctet-july',
    title: 'CBSE CTET July Exam Admit Card & City Slip',
    category: 'nta',
    stage: 'examination',
    noticeType: 'date_sheet',
    postType: 'Exam Notice',
    editorialReviewRequired: true,
    postDate: '10/07/2026',
    shortInfo: 'Central Board of Secondary Education CTET Paper I and Paper II pre-admit card city intimation download.'
  },

  // RESULTS & SCHOLARSHIPS
  {
    id: 'res-jkbose-10th-12th-2026',
    title: 'JKBOSE Class 10th & 12th Annual Regular Result 2026 (Soft & Hard Zone)',
    category: 'results',
    stage: 'result',
    noticeType: 'result',
    department: 'J&K Board of School Education (JKBOSE)',
    postType: 'Result',
    status: 'Result',
    postDate: '25/10/2026',
    shortInfo: 'Jammu and Kashmir Board of School Education (JKBOSE) has declared the Secondary School (Class 10th) and Higher Secondary Part-II (Class 12th) Annual Regular 2026 Examination Results online by Roll Number and Name at jkbose.jk.gov.in and jkresults.nic.in.',
    officialLink: 'https://jkbose.jk.gov.in/',
    officialNotificationUrl: 'https://jkresults.nic.in/',
    isNew: true
  },
  {
    id: 'nsp-post-matric-scholarship-jk-2026',
    title: 'NSP Post-Matric & Pragati Scholarship Scheme 2026-27 Online Registration',
    category: 'admissions',
    department: 'National Scholarship Portal (NSP)',
    postType: 'Scholarship',
    status: 'Closed',
    postDate: '25/10/2026',
    startDate: '01/10/2026',
    lastDate: '30/11/2026',
    shortInfo: 'National Scholarship Portal (NSP) online registration and renewal for Centrally Sponsored Post-Matric Scholarships (SC/ST/OBC/Minority/EBC) and AICTE Pragati/Saksham Scholarships for students studying in Class 11th, 12th, UG, PG, and Technical/Professional courses.',
    eligibility: 'Class 11th to Post-Graduation Students with Min 50% Marks & Family Income below ₹2.50 Lakh/year',
    officialLink: 'https://scholarships.gov.in/All-Scholarships',
    officialNotificationUrl: 'https://scholarships.gov.in/All-Scholarships',
    verificationStatus: 'verified',
    verification: {
      status: 'verified',
      verificationStatus: 'verified',
      verifiedAt: '14/11/2026',
      lastVerified: '14/11/2026',
      officialNotificationUrl: 'https://scholarships.gov.in/All-Scholarships',
      recruitmentYear: '2026',
      verifiedOpeningDate: '01/10/2026',
      verifiedClosingDate: '30/11/2026',
      sourceHistory: [
        'Verified live on scholarships.gov.in/All-Scholarships on 14/11/2026 (Academic Year 2026-27 Student Application Open till 30-11-2026).'
      ]
    },
    isNew: true
  },
  {
    id: 'res-cbse-12th',
    title: 'CBSE Board Class 12th & 10th Result 2026',
    category: 'results',
    stage: 'result',
    noticeType: 'result',
    postType: 'Result',
    postDate: '26/07/2026',
    shortInfo: 'Central Board of Secondary Education (CBSE) Senior School Certificate Examination results online with DigiLocker pin.',
    isNew: true
  },
  {
    id: 'res-ssc-gd',
    title: 'SSC GD Constable Written Test Merit List & Scorecard',
    category: 'results',
    stage: 'result',
    noticeType: 'result',
    postType: 'Result',
    postDate: '22/07/2026',
    shortInfo: 'Written exam cut-off marks and qualified list for Physical Efficiency Test (PET / PST) in BSF, CISF, CRPF & SSB.',
    isNew: true
  },
  {
    id: 'res-jee-adv',
    title: 'IIT JEE Advanced Final Result & AIR Rank List',
    category: 'results',
    stage: 'result',
    noticeType: 'result',
    postType: 'Result',
    postDate: '18/07/2026',
    shortInfo: 'Joint Entrance Examination Advanced results with category-wise cutoff marks and JoSAA counseling registration link.'
  },
  {
    id: 'res-up-police',
    title: 'UP Police Constable Result & Cutoff Marks 2026',
    category: 'results',
    stage: 'result',
    noticeType: 'result',
    postType: 'Result',
    postDate: '14/07/2026',
    shortInfo: 'Uttar Pradesh Police Recruitment Board (UPPRPB) constable written exam scorecards and physical test call letters.'
  },
  {
    id: 'res-cuet-ug',
    title: 'NTA CUET UG Scorecard & Normalised Percentile',
    category: 'results',
    stage: 'result',
    noticeType: 'result',
    postType: 'Result',
    postDate: '10/07/2026',
    shortInfo: 'Common University Entrance Test Undergraduate exam subject-wise percentile scorecards for university admissions.'
  },

  // ANSWER KEYS
  {
    id: 'key-ugc-net',
    title: 'NTA UGC NET June Official Answer Key & OMR Sheet',
    category: 'answer_keys',
    stage: 'answer_key',
    noticeType: 'answer_key',
    postType: 'Answer Key',
    postDate: '25/07/2026',
    shortInfo: 'Provisional answer keys, question papers, and recorded responses for Assistant Professor and JRF fellowship test.',
    isNew: true
  },
  {
    id: 'key-ssc-cpo',
    title: 'SSC CPO SI Paper I Official Answer Key 2026',
    category: 'answer_keys',
    stage: 'answer_key',
    noticeType: 'answer_key',
    postType: 'Answer Key',
    postDate: '21/07/2026',
    shortInfo: 'Sub-Inspector in Delhi Police & CAPF computer-based exam answer key challenge link.',
    isNew: true
  },
  {
    id: 'key-ctet-july',
    title: 'CTET July Official Provisional Answer Key',
    category: 'answer_keys',
    stage: 'answer_key',
    noticeType: 'answer_key',
    postType: 'Answer Key',
    postDate: '17/07/2026',
    shortInfo: 'CBSE Central Teacher Eligibility Test Paper I (Primary) & Paper II (Elementary) answer key and response sheet.'
  },
  {
    id: 'key-neet-ug',
    title: 'NTA NEET UG Official Answer Key & Scanned OMR',
    category: 'answer_keys',
    stage: 'answer_key',
    noticeType: 'answer_key',
    postType: 'Answer Key',
    postDate: '12/07/2026',
    shortInfo: 'Medical entrance exam official code-wise answer keys (Q, R, S, T) and objection submission window.'
  },

  // SYLLABUS
  {
    id: 'syl-ssc-mts',
    title: 'SSC MTS & Havildar New Exam Pattern & Detailed Syllabus',
    category: 'syllabus',
    postDate: '24/07/2026',
    shortInfo: 'Session-I (Math & Reasoning) and Session-II (General Awareness & English) updated syllabus and physical PST/PET standards.',
    isNew: true
  },
  {
    id: 'syl-railway-alp',
    title: 'RRB Assistant Loco Pilot (ALP) CBT 1 & 2 Syllabus PDF',
    category: 'syllabus',
    postDate: '19/07/2026',
    shortInfo: 'Complete subject-wise topic list, engineering trade specifications, and computer-based aptitude test (CBAT) guidelines.'
  },
  {
    id: 'syl-upsc-cse',
    title: 'UPSC Civil Services IAS Prelims & Mains Syllabus PDF',
    category: 'syllabus',
    postDate: '15/07/2026',
    shortInfo: 'General Studies Papers I to IV, CSAT aptitude topics, Essay guidelines, and official optional subject catalogs.'
  },

  // ADMISSIONS - KASHMIR UNIVERSITY (kashmiruniversity.net/admission.aspx) & NATIONAL
  {
    id: 'ku-adm-pg-selection-1-2026',
    status: 'Closed',
    title: 'Kashmir University PG Admissions 2026 1st Selection List & Counseling Notice (MA, M.Sc, M.Com, MCA)',
    category: 'admissions',
    stage: 'result',
    noticeType: 'result',
    postType: 'Result',
    postDate: '06/08/2026',
    lastDate: '18/08/2026 (Document Verification & Fee Deposition)',
    advertisementNo: 'Notice No. F(PG-Selection-List-1) DAA/KU/26',
    shortInfo: 'Directorate of Admissions & Competitive Examinations provisional 1st selection list and document verification counseling schedule for candidates provisionally selected for Postgraduate programmes (MA, M.Sc, M.Com, MCA) across Main & Satellite Campuses based on KUET 2026 merit.',
    ageLimit: 'No Upper Age Limit as per NEP 2020 Guidelines for Higher Education Admissions.',
    eligibility: 'Candidates provisionally selected in 1st Merit List must bring original Academic Certificates, Provisional / Character Certificates, Category Certificates (if applicable), and KUET 2026 Admit Card for physical verification at respective departments.',
    totalPosts: '2,850 Provisionally Selected Candidates',
    fees: { genObc: '₹750 Processing Fee', scSt: '₹750 Processing Fee' },
    officialLink: 'https://www.kashmiruniversity.net/admission.aspx',
    isNew: false,
    departmentBreakdown: [
      {
        department: 'School of Applied Sciences & Technology',
        postName: 'MCA, M.Sc IT, M.Tech 1st Selection List',
        posts: 420,
        qualification: 'Selected in 1st List. Verification Window: Aug 07 to Aug 18, 2026 at Main Campus.'
      },
      {
        department: 'School of Biological & Physical Sciences',
        postName: 'M.Sc Botany, Zoology, Chemistry, Physics 1st Selection List',
        posts: 580,
        qualification: 'Document verification at respective PG Departments from Aug 07 to Aug 18, 2026.'
      },
      {
        department: 'School of Arts, Languages & Social Sciences',
        postName: 'MA English, Urdu, History, Pol Science, M.Com 1st Selection List',
        posts: 1150,
        qualification: 'Document verification & online fee payment deadline: Aug 18, 2026.'
      }
    ],
    robotsNoindex: true
  },
  {
    id: 'ku-adm-dde-pg-bed-2026',
    status: 'Closed',
    title: 'Kashmir University DDE Distance Mode Admission Notification 2026 (MA, M.Com, B.Ed. & PG Diplomas)',
    category: 'admissions',
    postDate: '05/08/2026',
    lastDate: '20/08/2026 (Without Late Fee) / 26/08/2026 (With Late Fee ₹500)',
    advertisementNo: 'Notification No. F(DDE-Distance-Adm) KU/2026',
    shortInfo: 'Directorate of Distance Education (DDE), University of Kashmir invites online application forms for admission to 2-Year MA (English, Urdu, Economics, Education), M.Com, B.Ed (Distance Mode Batch 2026-27), and Post Graduate Diplomas for August Session 2026.',
    ageLimit: 'No Age Limit for Distance Education / Open Learning Admissions.',
    eligibility: 'Bachelor\'s Degree (10+2+3) with minimum 45% marks for Open Merit and 40% for Reserved Categories. For B.Ed Distance Mode: Trained in-service teachers or D.El.Ed/NCTE certificate holders with Graduation.',
    totalPosts: '4,500 Seats',
    fees: { genObc: '₹500 Application Fee', scSt: '₹500 Application Fee' },
    officialLink: 'https://www.kashmiruniversity.net/admission.aspx',
    isNew: false,
    departmentBreakdown: [
      {
        department: 'Directorate of Distance Education (DDE)',
        postName: 'B.Ed Distance Mode (Batch 2026-27)',
        posts: 1500,
        qualification: 'Graduation (50% OM / 45% Reserved) + Trained In-Service Teacher / D.El.Ed / NCTE recognized face-to-face course.'
      },
      {
        department: 'Directorate of Distance Education (DDE)',
        postName: 'MA English, Urdu, Economics, Education, M.Com',
        posts: 2400,
        qualification: 'Bachelor\'s Degree in relevant discipline with minimum 45% aggregate marks (40% for Reserved categories).'
      },
      {
        department: 'Directorate of Distance Education (DDE)',
        postName: 'PG Diploma in Computer Applications (DCA), Cyber Law, Web Design',
        posts: 600,
        qualification: 'Graduation in any discipline from recognized university.'
      }
    ],
    robotsNoindex: true
  },
  {
    id: 'ku-adm-phd-research-2026',
    status: 'Closed',
    robotsNoindex: true,
    title: 'Kashmir University Ph.D. Research Programme Entrance Exemption & Direct Admission Notice 2026',
    category: 'admissions',
    postDate: '07/08/2026',
    lastDate: '25/08/2026 (Application Window) / 31/08/2026 (Dept Verification)',
    advertisementNo: 'Notification No. F(Ph.D-Admissions) RES/KU/26',
    shortInfo: 'Directorate of Admissions notice inviting online application forms for admission to Ph.D. Research Programmes for CSIR-NET / UGC-NET / GATE / SET qualified candidates across PG Departments of Kashmir University.',
    ageLimit: 'As per UGC Fellowship Regulations; No age limit for self-financed / part-time research scholars.',
    eligibility: 'Master\'s Degree in relevant discipline with at least 55% marks in aggregate or its equivalent Grade \'B\' in UGC 7-point scale (50% for SC/ST/OBC/PWD/EWS). Valid NET/JRF/GATE/SET score mandatory for direct exemption.',
    totalPosts: '320 Research Seats',
    fees: { genObc: '₹500 Application Fee', scSt: '₹500 Application Fee' },
    officialLink: 'https://www.kashmiruniversity.net/admission.aspx',
    isNew: false,
    departmentBreakdown: [
      {
        department: 'Faculty of Science & Technology',
        postName: 'Ph.D in Physics, Chemistry, Botany, Zoology, Computer Science',
        posts: 120,
        qualification: 'Master\'s Degree with 55% marks + CSIR-NET / GATE / SET qualification certificate.'
      },
      {
        department: 'Faculty of Social Sciences & Humanities',
        postName: 'Ph.D in History, Political Science, Sociology, English, Urdu',
        posts: 130,
        qualification: 'Master\'s Degree in concerned subject with 55% marks + UGC-NET / JRF qualification.'
      },
      {
        department: 'Faculty of Law & Management Studies',
        postName: 'Ph.D in Law, Management Studies, Commerce',
        posts: 70,
        qualification: 'LL.M / MBA / M.Com with 55% marks in aggregate + NET/JRF.'
      }
    ]
  },
  {
    id: 'ku-adm-ballb-2nd-selection-2026',
    status: 'Closed',
    title: 'Kashmir University BA-LLB 5-Year Integrated Course 2nd Selection List & Allotment Counseling 2026',
    category: 'admissions',
    stage: 'result',
    noticeType: 'result',
    postType: 'Result',
    postDate: '06/08/2026',
    lastDate: '19/08/2026 (Counseling Verification) / 20/08/2026 (Fee Payment)',
    advertisementNo: 'Notice No. F(BALLB-Selection-List-2) DAA/KU/26',
    shortInfo: 'School of Law Main Campus & Private Affiliated Law Colleges 2nd provisional selection list and document verification counseling notice for 5-Year Integrated BA-LLB course based on merit rank and college options.',
    ageLimit: 'Under 20 Years for Open Merit (22 Years for Reserved Categories) as per Bar Council of India guidelines.',
    eligibility: '10+2 Higher Secondary examination passed with 45% aggregate marks (40% for SC/ST). Provisionally selected candidates must report to Department of Law Main Campus Srinagar with original documents.',
    totalPosts: '180 Law Candidates',
    fees: { genObc: '₹500 Processing Fee', scSt: '₹500 Processing Fee' },
    officialLink: 'https://www.kashmiruniversity.net/admission.aspx',
    isNew: false,
    departmentBreakdown: [
      {
        department: 'Department of Law (Main Campus Srinagar)',
        postName: '5-Year Integrated BA-LLB (Main Campus)',
        posts: 60,
        qualification: 'Ranked in 2nd Selection List. Physical verification at Main Campus Law Dept: Aug 08 to Aug 19, 2026.'
      },
      {
        department: 'Kashmir Law College & Sopore Law College',
        postName: '5-Year Integrated BA-LLB (Affiliated Colleges)',
        posts: 120,
        qualification: '10+2 with 45% marks. Verification at respective allotted college.'
      }
    ],
    robotsNoindex: true
  },
  {
    id: 'ku-adm-pg-diploma-2026',
    status: 'Closed',
    title: 'Kashmir University 1-Year PG Diploma & Certificate Courses Online Admission Notification 2026',
    category: 'admissions',
    postDate: '05/08/2026',
    lastDate: '22/08/2026',
    advertisementNo: 'Notification No. F(PG-Diploma-Adm) DAA/KU/26',
    shortInfo: 'Kashmir University online application submission for various 1-Year PG Diploma courses (Cyber Law, Web Designing, Data Analytics, Tourism Management) and Language Certificate courses.',
    ageLimit: 'No Upper Age Limit.',
    eligibility: 'Graduation in any discipline from a recognized University with minimum 45% aggregate marks (40% for Reserved categories). Selection purely based on qualifying exam merit.',
    totalPosts: '250 Seats',
    fees: { genObc: '₹500 Application Fee', scSt: '₹500 Application Fee' },
    officialLink: 'https://www.kashmiruniversity.net/admission.aspx',
    isNew: false,
    departmentBreakdown: [
      {
        department: 'Department of Law',
        postName: 'PG Diploma in Cyber Law & Intellectual Property Rights (DCL)',
        posts: 40,
        qualification: 'Graduate in Law or any discipline with 45% marks.'
      },
      {
        department: 'Department of Computer Sciences',
        postName: 'PG Diploma in Web Designing & Data Analytics (DWD)',
        posts: 50,
        qualification: 'Graduation with 45% marks. Basic computer aptitude.'
      },
      {
        department: 'Department of Management Studies',
        postName: 'PG Diploma in Tourism & Hospitality Management (PGDTHM)',
        posts: 60,
        qualification: 'Bachelor\'s Degree in any field with 45% marks.'
      },
      {
        department: 'Department of Foreign Languages',
        postName: 'Certificate Course in French / German / Russian Language',
        posts: 100,
        qualification: '10+2 / Graduation from recognized board.'
      }
    ],
    robotsNoindex: true
  },
  {
    id: 'adm-du-ug',
    status: 'Closed',
    title: 'Delhi University CSAS UG Admission Portal 2026',
    category: 'admissions',
    postDate: '25/07/2026',
    lastDate: '15/08/2026',
    shortInfo: 'Common Seat Allocation System (CSAS) registration for entry into DU undergraduate degree colleges based on CUET scores.',
    isNew: false,
    robotsNoindex: true
  },
  {
    id: 'adm-ignou-july',
    title: 'IGNOU July 2026 Session Fresh Admission (ODL & Online) – Closed 13 Oct 2026',
    category: 'ignou',
    institution: 'IGNOU',
    learnerGroup: 'ODL / Online',
    noticeType: 'admission',
    stage: 'admission',
    postType: 'Admission',
    department: 'IGNOU Student Registration Division (SRD)',
    postDate: '20/07/2026',
    lastDate: '13/10/2026',
    session: 'July 2026',
    status: 'Closed',
    shortInfo: 'Indira Gandhi National Open University (IGNOU) fresh admission for BA, B.Com, B.Sc, MA, MBA, and Diploma courses (ODL & Online modes, excluding Semester-based and Certificate programmes) was extended up to 13 October 2026 and has now concluded.',
    officialLink: 'https://ignouadmission.samarth.edu.in/',
    officialNotificationUrl: 'https://www.ignou.ac.in/announcements/0?nav=1',
    officialApplicationUrl: 'https://ignouadmission.samarth.edu.in/',
    verificationStatus: 'verified',
    publicationStatus: 'published',
    verification: {
      status: 'verified',
      verificationStatus: 'verified',
      verifiedAt: '14/11/2026',
      lastVerified: '14/11/2026',
      officialNotificationUrl: 'https://www.ignou.ac.in/announcements/0?nav=1',
      officialApplicationUrl: 'https://ignouadmission.samarth.edu.in/',
      verifiedClosingDate: '13/10/2026',
      sourceHistory: [
        'Verified final SRD extension of July 2026 Fresh Admission up to 13/10/2026 on ignou.ac.in/announcements/0?nav=1.'
      ]
    },
    isNew: false
  },
  {
    id: 'adm-up-deled',
    status: 'Closed',
    title: 'UP D.El.Ed (BTC) Online Admission Registration 2026',
    category: 'admissions',
    postDate: '16/07/2026',
    lastDate: '20/08/2026',
    shortInfo: 'Uttar Pradesh Diploma in Elementary Education 2-year teacher training course state merit list & choice filling.',
    robotsNoindex: true
  },

  // EXAM FORMS - KASHMIR UNIVERSITY (kashmiruniversity.net/Examination.aspx)
  {
    id: 'ku-ef-bg-4th-sem-2026',
    status: 'Closed',
    title: 'Kashmir University UG BG 4th Semester (NEP 2020 Batch 2024 & CBCS Backlog) Online Exam Form 2026',
    category: 'exam_forms',
    postDate: '06/08/2026',
    startDate: '06/08/2026',
    lastDate: '22/08/2026 (Without Late Fee) / 28/08/2026 (With Late Fee ₹500)',
    advertisementNo: 'Exam Notice No. F(BG-4th-Sem-Exam-Forms) KU/2026',
    shortInfo: 'University of Kashmir Examination Wing official notification for online submission of Examination Forms and fee deposition for BG 4th Semester NEP-2020 Regular (Batch 2024) and CBCS Backlog candidates enrolled across affiliated degree colleges.',
    feePerSubject: '₹250 per Theory Paper + ₹350 Semester EMF + ₹275 per Practical Subject',
    eligibility: 'Enrolled BA, B.Sc, B.Com, BBA, BCA candidates under Kashmir University affiliation having required 75% college attendance or eligible backlog status.',
    totalPosts: '42,000+ Enrolled Students',
    fees: { genObc: '₹250 per paper + ₹350 EMF', scSt: '₹250 per paper + ₹350 EMF' },
    officialLink: 'https://egov.kashmiruniversity.ac.in/',
    isNew: false,
    departmentBreakdown: [
      {
        department: 'School of Arts, Languages & Social Sciences',
        postName: 'BA 4th Sem Regular (Batch 2024) & Backlog Exam Forms',
        posts: '₹250 / Theory Subject',
        qualification: '₹250 per paper + ₹350 Semester Examination Maintenance Fee (EMF) & Hot/Cold Charges.',
        fee: '₹250 per paper'
      },
      {
        department: 'School of Physical & Biological Sciences',
        postName: 'B.Sc 4th Sem Regular (Batch 2024) & Backlog Exam Forms',
        posts: '₹275 / Practical Sub',
        qualification: '₹250 per theory paper + ₹275 per practical paper/viva + ₹350 Semester EMF Fee.',
        fee: '₹275 with Practical'
      },
      {
        department: 'School of Commerce & Computer Applications',
        postName: 'B.Com / BBA / BCA 4th Sem Regular & Backlog Exam Forms',
        posts: '₹250 / Theory Subject',
        qualification: '₹250 per course paper + ₹350 Semester EMF + ₹150 IT Portal Fee.',
        fee: '₹250 per paper'
      }
    ],
    robotsNoindex: true
  },
  {
    id: 'ku-ef-pg-sem1-3-2026',
    status: 'Closed',
    title: 'Kashmir University PG (MA, M.Sc, M.Com, MCA) 1st & 3rd Semester Main & Satellite Campus Online Exam Form 2026',
    category: 'exam_forms',
    postDate: '05/08/2026',
    startDate: '05/08/2026',
    lastDate: '19/08/2026 (Without Late Fee) / 25/08/2026 (With Late Fee ₹500)',
    advertisementNo: 'Exam Notice No. F(PG-Sem1-3-Forms) Exam/KU/26',
    shortInfo: 'Kashmir University Examination Wing notification inviting online examination forms for regular Postgraduate students (MA, M.Sc, M.Com, MCA, LL.B, MSW) appearing for 1st & 3rd Semester examinations across Main, North, South Campuses and Govt PG Colleges.',
    feePerSubject: '₹1,650 Total PG Semester Fee (₹1,000 for single backlog subject)',
    eligibility: 'Regularly enrolled PG students who have completed continuous assessment / internal viva examinations.',
    totalPosts: '5,200 PG Candidates',
    fees: { genObc: '₹1,650 Complete Semester', scSt: '₹1,650 Complete Semester' },
    officialLink: 'https://www.kashmiruniversity.net/Examination.aspx',
    isNew: false,
    departmentBreakdown: [
      {
        department: 'School of Applied Sciences & Technology',
        postName: 'MCA, M.Sc IT, M.Tech 1st & 3rd Semester Exam Forms',
        posts: '₹1,650 Total',
        qualification: 'Full semester examination fee ₹1,650 includes lab/practical evaluation charges.',
        fee: '₹1,650 / Semester'
      },
      {
        department: 'School of Biological & Physical Sciences',
        postName: 'M.Sc Botany, Zoology, Chemistry, Physics 1st & 3rd Sem Exam Forms',
        posts: '₹1,650 Total',
        qualification: 'Full semester fee ₹1,650 (₹1,000 for single backlog paper; ₹1,650 for >1 backlog).',
        fee: '₹1,650 / Semester'
      },
      {
        department: 'School of Arts & Social Sciences',
        postName: 'MA English, Urdu, History, Pol Science, M.Com 1st & 3rd Sem Exam Forms',
        posts: '₹1,650 Total',
        qualification: 'Full semester examination fee ₹1,650 including hall ticket and marks card generation.',
        fee: '₹1,650 / Semester'
      }
    ],
    robotsNoindex: true
  },
  {
    id: 'ku-ef-bed-sem1-2-2026',
    status: 'Closed',
    robotsNoindex: true,
    title: 'Kashmir University B.Ed. (2-Year Program) 1st & 2nd Semester (Batch 2025) Online Exam Form 2026',
    category: 'exam_forms',
    postDate: '07/08/2026',
    startDate: '07/08/2026',
    lastDate: '24/08/2026 (Without Late Fee) / 30/08/2026 (Late Fee ₹100/day)',
    advertisementNo: 'Exam Notice No. F(B.Ed-Sem-Forms) Exam/KU/26',
    shortInfo: 'Submission of online examination forms for B.Ed 1st & 2nd Semester candidates (Batch 2025) enrolled in Department of Education Main Campus Srinagar, South Campus, and Private affiliated Colleges of Education.',
    feePerSubject: '₹250 per Subject Paper + ₹900 EMF/Hot & Cold Charges',
    eligibility: 'Eligible candidates admitted to 2-Year B.Ed Programme with minimum required college attendance.',
    totalPosts: '3,800 B.Ed Candidates',
    fees: { genObc: '₹250 per paper + ₹900 EMF', scSt: '₹250 per paper + ₹900 EMF' },
    officialLink: 'https://egov.kashmiruniversity.ac.in/',
    isNew: false,
    departmentBreakdown: [
      {
        department: 'Department of Education (Main Campus & South Campus)',
        postName: 'B.Ed 1st & 2nd Semester Regular (Batch-2025)',
        posts: '₹250 / Paper',
        qualification: '₹250 per paper + ₹900 Examination Maintenance Fund (EMF) & Hot/Cold Charges for 2 Semesters.',
        fee: '₹250/paper + ₹900 EMF'
      },
      {
        department: 'Affiliated Private Colleges of Education',
        postName: 'B.Ed 1st & 2nd Semester Private Candidates (Batch-2025)',
        posts: '₹250 / Paper',
        qualification: '₹250 per subject paper + ₹900 EMF + IT portal verification fee.',
        fee: '₹250/paper + ₹900 EMF'
      }
    ]
  },
  {
    id: 'ku-ef-btech-even-sem-2026',
    status: 'Closed',
    title: 'Kashmir University Professional B.Tech / B.E. 4th, 6th & 8th Semester Online Exam Form Notice 2026',
    category: 'exam_forms',
    postDate: '06/08/2026',
    startDate: '06/08/2026',
    lastDate: '21/08/2026 (Without Late Fee) / 27/08/2026 (With Late Fee ₹500)',
    advertisementNo: 'Exam Notice No. F(B.Tech-Sem-Forms) Exam/KU/26',
    shortInfo: 'Online examination forms for Bachelor of Technology (B.Tech Engineering) students in Civil, Mechanical, Electrical, Computer Science, and ECE at Institute of Technology Zakura Campus Srinagar, Department of CS, and SSM College of Engineering.',
    feePerSubject: '₹350 per Theory Paper + ₹450 Engineering Infrastructure & IT Fee',
    eligibility: 'B.Tech candidates with mandatory internal sessional clearance and minimum 75% attendance.',
    totalPosts: '2,100 B.Tech Engineers',
    fees: { genObc: '₹350 per paper + ₹450 Infra', scSt: '₹350 per paper + ₹450 Infra' },
    officialLink: 'https://www.kashmiruniversity.net/Examination.aspx',
    isNew: false,
    departmentBreakdown: [
      {
        department: 'Institute of Technology Zakura Campus',
        postName: 'B.Tech Civil & Mechanical Engineering (4th, 6th, 8th Sem)',
        posts: '₹350 / Paper',
        qualification: '₹350 per theory/practical paper + ₹450 Engineering Lab Maintenance & IT Portal Fee.',
        fee: '₹350/paper'
      },
      {
        department: 'Department of Computer Science (Main Campus)',
        postName: 'B.Tech Computer Science & ECE (4th, 6th, 8th Sem)',
        posts: '₹350 / Paper',
        qualification: '₹350 per paper + ₹450 IT & Sessional Examination Fee.',
        fee: '₹350/paper'
      }
    ],
    robotsNoindex: true
  },
  {
    id: 'ku-ef-dde-distance-2026',
    status: 'Closed',
    title: 'Kashmir University DDE Distance Education MA & B.Ed Term-End Online Exam Form Notice 2026',
    category: 'exam_forms',
    postDate: '05/08/2026',
    startDate: '05/08/2026',
    lastDate: '20/08/2026 (Without Late Fee) / 26/08/2026 (With Late Fee ₹500)',
    advertisementNo: 'Exam Notice No. F(DDE-Exam-Forms) KU/26',
    shortInfo: 'Directorate of Distance Education (DDE) Kashmir University term-end online examination forms for enrolled distance learners in MA (English, Urdu, Economics, Education) and B.Ed distance mode.',
    feePerSubject: '₹300 per Subject Paper + ₹400 DDE Maintenance Fee',
    eligibility: 'Enrolled distance mode students who have submitted internal response assignments.',
    totalPosts: '5,500 Distance Candidates',
    fees: { genObc: '₹300 per paper + ₹400 DDE Fee', scSt: '₹300 per paper + ₹400 DDE Fee' },
    officialLink: 'https://egov.kashmiruniversity.ac.in/',
    isNew: false,
    departmentBreakdown: [
      {
        department: 'Directorate of Distance Education (DDE)',
        postName: 'DDE B.Ed Programme Term-End Exam (Batch 2024-25)',
        posts: '₹300 / Paper',
        qualification: '₹300 per subject paper + ₹400 DDE Centre Maintenance & Portal Charges.',
        fee: '₹300/paper'
      },
      {
        department: 'Directorate of Distance Education (DDE)',
        postName: 'DDE MA Programmes (English, Urdu, Economics, Education)',
        posts: '₹300 / Paper',
        qualification: '₹300 per theory paper + ₹400 DDE Examination Hall Fee.',
        fee: '₹300/paper'
      }
    ],
    robotsNoindex: true
  },

  // CLUSTER UNIVERSITY SRINAGAR (cusrinagar.edu.in)
  {
    id: 'cus-ug-3rd-5th-sem-exam-form-2026',
    status: 'Closed',
    title: 'Cluster University Srinagar UG 3rd & 5th Semester NEP-2020 Online Examination Form Notice 2026',
    category: 'cluster_univ',
    postDate: '06/08/2026',
    startDate: '06/08/2026',
    lastDate: '20/08/2026 (Without Late Fee) / 25/08/2026 (With Late Fee ₹500)',
    advertisementNo: 'Notice No. CUS/Exam-Form/UG-3rd-5th-Sem/2026',
    shortInfo: 'Notification issued by Examination Wing of Cluster University Srinagar for online submission of examination forms and deposition of examination fee for UG NEP-2020 & CBCS 3rd and 5th Semester regular and backlog candidates across all 5 constituent colleges.',
    feePerSubject: '₹250 Per Theory Paper + ₹200 Practical Paper + ₹300 Semester EMF Fee',
    eligibility: 'Regularly enrolled UG candidates of Batch 2023 & 2024 who have fulfilled required continuous internal assessment / mid-term tests and minimum 75% college class attendance.',
    ageLimit: 'N/A (Enrolled Undergraduate Students)',
    totalPosts: '18,500+ Enrolled Candidates',
    fees: { genObc: '₹250/paper + ₹300 EMF', scSt: '₹250/paper + ₹300 EMF' },
    officialLink: 'https://www.cusrinagar.edu.in/',
    isNew: false,
    departmentBreakdown: [
      {
        department: 'Sri Pratap (SP) College Srinagar',
        postName: 'B.Sc / B.Sc Honors 3rd & 5th Sem Regular & Backlog Exam Forms',
        posts: '₹250 / Theory',
        qualification: '₹250 per theory paper + ₹200 per practical paper + ₹300 Semester Exam Maintenance Fee.',
        fee: '₹250/theory + ₹200/practical'
      },
      {
        department: 'Amar Singh College Srinagar',
        postName: 'B.A. / B.Com 3rd & 5th Sem Regular & Backlog Exam Forms',
        posts: '₹250 / Theory',
        qualification: '₹250 per paper + ₹300 Semester EMF + ₹150 IT Portal charges.',
        fee: '₹250/paper'
      },
      {
        department: 'AAAM Degree College Bemina & GCW MA Road',
        postName: 'BCA / BBA / B.Sc IT 3rd & 5th Sem Exam Forms',
        posts: '₹250 / Theory',
        qualification: '₹250 per course paper + ₹250 lab exam charges + ₹300 Semester EMF.',
        fee: '₹250/paper + ₹250 lab'
      }
    ],
    robotsNoindex: true
  },
  {
    id: 'cus-pg-integrated-spot-round-2026',
    status: 'Closed',
    title: 'Cluster University Srinagar PG & 5-Year Integrated 1st Semester Spot Round Counseling & Online Registration 2026',
    category: 'cluster_univ',
    postDate: '05/08/2026',
    startDate: '05/08/2026',
    lastDate: '18/08/2026 (Document Verification: 19/08/2026 to 22/08/2026)',
    advertisementNo: 'Notice No. CUS/Adm/Spot-Round/2026',
    shortInfo: 'Cluster University Srinagar notification inviting online spot round applications for leftover seats in PG programmes (M.Sc, M.A, M.Com, MCA) and 5-Year Integrated Master Programmes across constituent colleges.',
    feePerSubject: '₹500 Spot Registration Fee',
    eligibility: 'Bachelor Degree (for PG) or 10+2 (for Integrated) with minimum 50% marks (45% for Reserved Categories). Candidates in CUSET/Merit waiting list given priority.',
    ageLimit: 'No Upper Age Limit (As per UGC & NEP-2020 norms)',
    totalPosts: '650 Spot Round Vacant Seats',
    fees: { genObc: '₹500 Registration Fee', scSt: '₹500 Registration Fee' },
    officialLink: 'https://www.cusrinagar.edu.in/',
    isNew: false,
    departmentBreakdown: [
      {
        department: 'School of Sciences (SP College Srinagar)',
        postName: 'M.Sc Physics, Chemistry, Env Science & Integrated B.Sc-M.Sc',
        posts: '180 Spot Seats',
        qualification: 'B.Sc with subject core in all 3 years or 10+2 PCM/PCB with 50% marks.',
        fee: '₹500 Spot Fee'
      },
      {
        department: 'School of Computer Applications (GCW MA Road Srinagar)',
        postName: 'MCA & M.Sc IT Spot Admissions',
        posts: '120 Spot Seats',
        qualification: 'BCA / B.Sc IT / B.Sc with Mathematics at 10+2 or Graduation level.',
        fee: '₹500 Spot Fee'
      },
      {
        department: 'School of Social Sciences & Humanities (AAAM Bemina & AS College)',
        postName: 'M.A. English, Political Science, History & M.Com Spot Round',
        posts: '250 Spot Seats',
        qualification: 'Bachelor Degree in relevant discipline with min 50% aggregate marks.',
        fee: '₹500 Spot Fee'
      }
    ],
    robotsNoindex: true
  },
  {
    id: 'cus-bed-med-exam-form-2026',
    status: 'Closed',
    robotsNoindex: true,
    title: 'Cluster University Srinagar B.Ed & M.Ed 2-Year Program Examination Form & Online Fee Schedule 2026',
    category: 'cluster_univ',
    postDate: '07/08/2026',
    startDate: '07/08/2026',
    lastDate: '24/08/2026 (Late Fee ₹100/day: 25/08/2026 to 28/08/2026)',
    advertisementNo: 'Notice No. CUS/Exam-Form/B.Ed-M.Ed/2026',
    shortInfo: 'Examination form submission notification for B.Ed 1st/3rd Semester and M.Ed 2nd Semester students at Institute of Advanced Studies in Education (IASE Govt College of Education, MA Road Srinagar).',
    feePerSubject: '₹1,200 Semester Examination Fee',
    eligibility: 'Regularly enrolled B.Ed & M.Ed candidates with mandatory 75% attendance and internal practical clearance.',
    ageLimit: 'N/A (Enrolled Teacher Education Students)',
    totalPosts: '450 Candidates',
    fees: { genObc: '₹1,200 Semester Fee', scSt: '₹1,200 Semester Fee' },
    officialLink: 'https://www.cusrinagar.edu.in/',
    isNew: false,
    departmentBreakdown: [
      {
        department: 'Govt College of Education (IASE) M.A. Road Srinagar',
        postName: 'B.Ed 1st & 3rd Semester Exam Form',
        posts: '300 Candidates',
        qualification: 'Full semester exam fee ₹1,200 including teaching practice evaluation.',
        fee: '₹1,200/semester'
      },
      {
        department: 'Govt College of Education (IASE) M.A. Road Srinagar',
        postName: 'M.Ed 2nd Semester Exam Form',
        posts: '150 Candidates',
        qualification: 'Full semester exam fee ₹1,200 including dissertation seminar charges.',
        fee: '₹1,200/semester'
      }
    ]
  },
  {
    id: 'cus-ug-1st-sem-self-reg-2026',
    status: 'Closed',
    title: 'Cluster University Srinagar UG 1st Semester (Batch 2026) Online Self-Registration & Document Verification Notice',
    category: 'cluster_univ',
    postDate: '06/08/2026',
    startDate: '06/08/2026',
    lastDate: '21/08/2026 (College Physical Verification: 22/08/2026 to 28/08/2026)',
    advertisementNo: 'Notice No. CUS/UG-Batch2026/Self-Reg/2026',
    shortInfo: 'Public notice for newly admitted UG 1st Semester candidates (Batch 2026) to complete online self-registration, roll number generation, and submit original documents at allotted constituent colleges.',
    feePerSubject: '₹350 University Registration & Sports/Cultural Fee',
    eligibility: 'Candidates who have received seat allotment offer letters in CUS UG Admission 2026.',
    ageLimit: 'As per UGC / NEP-2020 Norms',
    totalPosts: '7,200 Admitted Students',
    fees: { genObc: '₹350 Registration Fee', scSt: '₹350 Registration Fee' },
    officialLink: 'https://www.cusrinagar.edu.in/',
    isNew: false,
    departmentBreakdown: [
      {
        department: 'All Constituent Colleges (AS College, SP College, GCW MA Road, AAAM Bemina)',
        postName: 'UG NEP-2020 Batch 2026 Student Portal Registration',
        posts: '7,200 Students',
        qualification: '10+2 Marksheet, Provisional/Character Certificate, Category Certificate (if applicable).',
        fee: '₹350 One-time'
      }
    ],
    robotsNoindex: true
  },
  {
    id: 'cus-ug-reevaluation-form-2026',
    status: 'Closed',
    title: 'Cluster University Srinagar Division of Examination - Online Re-evaluation Form for UG 2nd & 4th Semester Results',
    category: 'cluster_univ',
    postDate: '05/08/2026',
    startDate: '05/08/2026',
    lastDate: '17/08/2026',
    advertisementNo: 'Notice No. CUS/Exam/Reeval-UG24/2026',
    shortInfo: 'Online re-evaluation application notice for students dissatisfied with their recently declared UG 2nd and 4th Semester examination results.',
    feePerSubject: '₹500 Per Paper / Answer Script Re-evaluation',
    eligibility: 'UG 2nd and 4th Semester students whose results were declared on or after July 28, 2026.',
    ageLimit: 'N/A',
    totalPosts: 'Open for all eligible students',
    fees: { genObc: '₹500 Per Paper', scSt: '₹500 Per Paper' },
    officialLink: 'https://www.cusrinagar.edu.in/',
    isNew: false,
    departmentBreakdown: [
      {
        department: 'Examination Wing Cluster University Srinagar',
        postName: 'UG 2nd & 4th Sem Re-evaluation Application',
        posts: 'Open Intake',
        qualification: 'Roll Number & Exam Registration ID clearance required.',
        fee: '₹500 / Paper'
      }
    ],
    robotsNoindex: true
  },
  {
    id: 'army-agniveer-rally-guide-2026',
    title: 'Indian Army Agniveer Rally 2026: Physical Standards, Online CEE & Registration Guide',
    category: 'army_jobs',
    section: 'jobs',
    org: 'Indian Army',
    noticeType: 'recruitment',
    stage: 'recruitment',
    status: 'Informational',
    postDate: '13/08/2026',
    updatedAt: '13/08/2026',
    shortInfo: 'A detailed handbook for defence aspirants applying for Indian Army Agniveer General Duty (GD), Technical, Clerk/Store Keeper Technical, and Tradesmen. Complete coverage of Common Entrance Exam (CEE), 1.6 KM Physical Fitness Test (PFT), and documentation norms.',
    ageLimit: '17.5 years to 21 years across all Agniveer categories.',
    eligibility: 'Agniveer GD: 10th / Matric (45% aggregate, 33% per subject); Technical: 10+2 Science (50% aggregate); Clerk/SKT: 10+2 (60% aggregate, 50% English & Maths/Accounts); Tradesmen: 10th/8th pass.',
    totalPosts: 'As per official notice',
    fees: {
      genObc: '₹250 + GST (per 13 Aug 2026 guide — confirm on official portal)',
      scSt: '₹250 + GST (per 13 Aug 2026 guide — confirm on official portal)',
    },
    officialLink: 'https://joinindianarmy.nic.in',
    selectionProcess: [
      'Phase I: Online Computer Based Common Entrance Examination (CEE) at designated test centres.',
      'Phase II: Physical Fitness Test (1.6 KM run: Group I up to 5m 30s = 60 marks; Group II 5m 31s–5m 45s = 48 marks; Beam pull-ups), Physical Measurement Test (PMT), Adaptability Test & Medical Exam at ARO rally grounds.',
    ],
    documentsRequired: [
      'Admit Card printed on Laser Printer on good quality paper',
      'Twenty (20) copies of unattested recent passport-sized color photographs',
      'Original Education Certificates & Marksheets (Matric / 10+2)',
      'Domicile / Residence Certificate with photograph issued by Tehsildar',
      'Caste Certificate with photograph (for candidates belonging to SC/ST/OBC)',
      'Religion Certificate / Character Certificate from Village Sarpanch / Ward Member',
      'Unmarried Certificate for candidates under 21 years of age',
      'Affidavit duly signed on non-judicial stamp paper of ₹10 as per format in notification',
    ],
    faq: [
      {
        question: 'What is the 1.6 KM run timing and scoring criteria for Indian Army Rally?',
        answer:
          'Group I (Up to 5 Min 30 Sec): 60 Marks; Group II (5 Min 31 Sec to 5 Min 45 Sec): 48 Marks. Push-ups / Beam Pull-ups: 10 pull-ups = 40 Marks, 9 pull-ups = 33 Marks, 8 pull-ups = 27 Marks, 7 pull-ups = 21 Marks, 6 pull-ups = 16 Marks.',
      },
      {
        question: 'Is Aadhaar authentication mandatory on JoinIndianArmy portal?',
        answer:
          'Yes. UIDAI Aadhaar verification via OTP or Digilocker is mandatory to prevent proxy candidate registration and verify candidate date of birth accurately.',
      },
    ],
  }
];

export const SARKARI_DATA: SarkariItem[] = RAW_SARKARI_DATA.map((item) =>
  normalizeSarkariItem(item)
);
