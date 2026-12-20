/**
 * Production Regression Test Suite — CSC Dost Automated Daily Content Updater
 * Covers all fixes from the 15 December 2026 (8 PM IST) Production Diagnostic Report:
 *  1. Procurement / Tender / Vendor Licence Renewal Exclusion (incl. exact IBPS Red Hat RHEL case)
 *  2. Cross-Store PDF SHA-256 Amendment Deduplication (incl. exact Kashmir Univ 11254.pdf case)
 *  3. Read-Only Draft Reconciliation Report + Formula-Safe CSV Export (zero DB mutation)
 *  4. Strict Admit Cards & Results Classification Preservation
 *  5. Hardened Smart Auto-Publish 5-Class Rejection Gate (regardless of 100% confidence)
 *  6. Default publishMode === 'draft_only' preservation
 *
 * Run with: npx tsx scripts/test-autosync-regressions.ts
 */

import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import crypto from 'node:crypto';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';

import {
  classifySarkariNotice,
  detectProcurementOrVendorNotice,
  isGenuineAdmitCardPost,
  isGenuineResultPost,
} from '../src/utils/noticeClassification';
import {
  classifyNoticeStageAndType,
  extractStructuredFieldsFromText,
  buildExtractedNoticeCandidate,
  type ExtractedNoticeCandidate,
} from '../src/server/pdfExtractor';
import {
  evaluateCandidateAgainstDatabase,
  hashNormalizedUrl,
  normalizeOfficialUrl,
  type ExistingCorpusSnapshot,
  type DedupEvaluationResult,
} from '../src/server/dedupEngine';
import {
  isFalsePositivePortalLink,
  isIbpsInteractivePage,
  evaluateSmartAutoPublishEligibility,
} from '../src/server/dailyAutoUpdater';
import {
  buildReadOnlyDraftReconciliationReport,
  formatDraftReconciliationCsv,
  getAutoSyncSettings,
  getResolvedDbPath,
} from '../src/dbServer';
import type { SarkariItem } from '../src/data/sarkariMeta';

let passed = 0;
function test(name: string, fn: () => void): void {
  try {
    fn();
    passed++;
    console.log(`  [PASS] ${name}`);
  } catch (err: any) {
    console.error(`  [FAIL] ${name}`);
    console.error('        ', err?.message || err);
    process.exitCode = 1;
  }
}

function sha256(s: string): string {
  return crypto.createHash('sha256').update(s).digest('hex');
}

function makeCandidate(overrides: Partial<ExtractedNoticeCandidate> = {}): ExtractedNoticeCandidate {
  return {
    sourceId: 'ibps',
    sourceName: 'IBPS Official',
    org: 'IBPS',
    title: 'IBPS Probationary Officers Recruitment Notification 2026',
    category: 'banking_jobs',
    stage: 'recruitment',
    noticeType: 'recruitment',
    noticeCategoryLabel: 'Jobs',
    canonicalType: 'recruitment',
    isAmbiguous: false,
    isProcurementOrVendor: false,
    isAmendmentOrExtension: false,
    advertisementNo: 'ADVT-2026-01',
    examYear: '2026',
    postDate: '15/12/2026',
    documentDate: '15/12/2026',
    publishedDateSource: 'explicit_label',
    publishedDateMs: Date.parse('2026-12-15T00:00:00.000Z'),
    startDate: '15/12/2026',
    lastDate: '31/12/2026',
    totalPosts: '500',
    ageLimit: '20 to 30 Years',
    eligibility: 'Graduate from a recognized university',
    fees: { genObc: 'Rs. 850/-', scSt: 'Rs. 175/-' },
    shortInfo: 'Official recruitment advertisement for Probationary Officers 2026.',
    summary: 'Detailed official recruitment notice for Probationary Officers 2026.',
    officialLink: 'https://www.ibps.in/index.php/sample-notice-2026/',
    officialNotificationUrl: 'https://www.ibps.in/index.php/sample-notice-2026/',
    pdfSha256: sha256('sample-pdf-default'),
    confidence: 100,
    uncertainReasons: [],
    sourceExcerpt: 'Official recruitment advertisement for Probationary Officers 2026.',
    ...overrides,
  };
}

function makeEmptyCorpus(): ExistingCorpusSnapshot {
  return {
    allPosts: [],
    uniqueIndex: { slugs: {}, urlHashes: {}, pdfHashes: {}, compositeKeys: {} },
    reviewQueueUrls: new Set(),
    reviewQueuePdfHashes: new Map(),
    reviewQueueByUrlHash: new Map(),
    reviewQueueByPostId: new Map(),
    allKnownPdfHashes: new Map(),
    allKnownPdfHashPrefixes: new Map(),
  };
}

import { claimNoticeKey, reconcileLoginOnly, splitScanDiagnostics } from '../src/server/dailyAutoUpdater';

test('SSC final vacancy statement stays under SSC without an application deadline', () => {
  const title = 'Updated Final Vacancy for Multi-Tasking(Non-Technical) and Havaldar (CBIC & CBN) Examination 2025 (As on 14.12.2026)';
  const cls = classifySarkariNotice({title,category:'ssc_jobs',stage:'recruitment',noticeType:'recruitment'});
  assert.equal(cls.recommendedCategory,'ssc_jobs');
  assert.equal(cls.stage,'rc_update');
  assert.equal(cls.isAmbiguous,true);
  const fields = extractStructuredFieldsFromText(title,'');
  assert.equal(fields.evidenceSnippets.publicationDateSnippets.length,0);
  assert.equal(fields.lastDate,undefined);
  assert.ok(extractStructuredFieldsFromText(title,'Dated: 18-12-2026').evidenceSnippets.publicationDateSnippets[0].includes('18-12-2026'));
});
test('Real SSC vacancy applications keep their deadline requirement',()=>{
  const cls = classifySarkariNotice({title:'Revised vacancies for SSC recruitment – apply online by 28 December 2026',category:'ssc_jobs'});
  assert.equal(cls.stage,'recruitment');
});

test('Exam timing changes and UGC-NET schedules override stale admission routing', () => {
  for (const [category, title] of [
    ['cluster_univ', 'Notice for rescheduling of Examination Timing of the Paper “Development of Education System in India” – B.Ed. 2nd Semester'],
    ['nta', 'Schedule of UGC-NET December 2026 Examination to be held on 21 December 2026-reg.'],
  ] as const) {
    const cls = classifySarkariNotice({title, category, stage:'admission'});
    assert.equal(cls.stage, 'date_sheet');
    assert.equal(cls.canonicalType, 'exam_schedule');
    assert.equal(cls.isGenuineAdmitCard, false);
  }
});

test('A second feed cannot count the same PDF again but a revised PDF still counts', () => {
  const seen = new Set<string>();
  assert.deepEqual(['pdf:one','pdf:one','pdf:revision'].map(k => claimNoticeKey(seen,k)), [true,false,true]);
  assert.equal(seen.size,2);
});

test('Login-only checkpoint recovery ignores historical portals and counts each source once', () => {
  const h = {name:'Candidate portal',url:'https://example.test/',lastRunId:'current',lastStatus:'login_only'};
  const health = {nta:h, ignou:h, other:{...h,lastRunId:'old'}} as any;
  const logs = reconcileLoginOnly('current',health,[]);
  assert.equal(logs.length,2);
  assert.equal(reconcileLoginOnly('current',health,logs).length,2);
});

test('PDF size limits, OCR issues and broken links are separate diagnostics', () => {
  const d = splitScanDiagnostics(['pdf_size_limit','ocr_failed','network'].map(errorCategory => ({errorCategory})) as any);
  assert.deepEqual([d.sizeIssues.length, d.ocrIssues.length, d.brokenLinks.length],[1,1,1]);
  assert.equal(d.brokenLinks[0].errorCategory,'network');
});

test('Apprentice engagement overrides stale exam form tags, including re-advertisements', () => {
  const title='Re-Advertisement Notice for Engagement of Apprentices (2026–27); Dated: 18-12-2026';
  const x=classifySarkariNotice({title,org:'University of Kashmir',category:'exam_forms',stage:'exam_form'});
  assert.equal(x.recommendedCategory,'jobs');
  assert.equal(x.stage,'recruitment');
  assert.equal(x.isAmendmentOrExtension,false);
  const c=buildExtractedNoticeCandidate({raw:{title, org:'University of Kashmir',defaultCategory:'exam_forms',sourceId:'kashmir-univ-main',sourceName:'KU',portalUrl:'https://www.kashmiruniversity.net/',noticeUrl:'https://www.kashmiruniversity.net/events/11260.pdf',isPdfUrl:true},pdfSha256:sha256(title),fetchedText:'Advertisement No 10/2026. '+ 'Applications are invited for apprentice posts. '.repeat(10)});
  assert.ok(c.confidence < 95);
  assert.ok(c.uncertainReasons.some(x=>x.includes('Closing/deadline')));
});
test('Winter vacation, housing and generic university circulars require editorial review',()=>{
  for(const [title,cat] of [['Winter Vacations in Main Campus and Off-site Campuses; Dated: 18-12-2026','academic_calendar'],['Implementation of Revised Hostel Accommodation Policy','university_notices'],['University circular regarding campus transport','university_notices']]){
    const cls=classifySarkariNotice({title,org:'University of Kashmir',defaultCategory:'exam_forms'});
    assert.equal(cls.recommendedCategory,cat);
    assert.equal(cls.isAmbiguous,true);
    assert.equal(cls.canonicalType,'general_notice');
  }
});
test('Apprentice result titles stay outside recruitment',()=>{
  const cls=classifySarkariNotice({title:'Final Selection List for Engagement of Apprentices 2026',defaultCategory:'exam_forms'});
  assert.equal(cls.isGenuineResult,true);
});
test('Nested IBPS sign-ins and obsolete Bengaluru navigation are distinguished from notices',()=>{
  assert.ok(isIbpsInteractivePage('https://ibpsreg.ibps.in/csaxvijul26/opresta_decr26/login.php?appid=abc'));
  assert.ok(!isIbpsInteractivePage('https://ibpsreg.ibps.in.example.org/login.php'));
  assert.ok(isFalsePositivePortalLink('This Existing (old) website will be discontinued','https://rrbbnc.gov.in/index_org.html').reject);
  assert.ok(!isFalsePositivePortalLink('RRB Recruitment Notification 2026 Junior Engineer','https://rrbbnc.gov.in/2026.pdf').reject);
});
test('Apprentice application deadlines accept ordinal and dotted dates but reject conflicts',()=>{
  const read=(t:string)=>extractStructuredFieldsFromText('Engagement of Apprentices',t).lastDate;
  assert.equal(read('Apply latest by 23 rd December, 2026'),'23/12/2026');
  assert.equal(read('Closing date for receipt of online applications: 24.12.2026'),'24/12/2026');
  assert.equal(read('Apply by 24/12/2026. Apply by 25/12/2026.'),undefined);
  assert.equal(read('Apply by 31/02/2027'),undefined);
  assert.equal(read('Exam Date 24/12/2026'),undefined);
});
test('Separate Civil, Mechanical and Electrical JE answer keys, including a shared advertisement', () => {
  const corpus = makeEmptyCorpus();
  const org = 'University of Kashmir';
  const title = 'Final Answer Key for the Post of Junior Engineer (Electrical); Dated: 17-12-2026';
  const link = 'https://www.kashmiruniversity.net/events/11259.pdf';
  const old = makeCandidate({title, org, stage:'answer_key', officialNotificationUrl:link, pdfSha256:'a'.repeat(64)});
  const first = evaluateCandidateAgainstDatabase(old, corpus);
  const post = {...old, id:first.proposedSlug, publicationStatus:'draft'} as any;
  corpus.allPosts.push(post);
  for (const k of first.compositeKeys) corpus.uniqueIndex.compositeKeys[k] = post.id;
  for (const k of first.urlHashes) corpus.uniqueIndex.urlHashes[k] = post.id;
  for (const branch of ['Civil','Mechanical']) {
    const other = {...old, title:'Revised Answer Key or the Post of Junior Engineer ('+branch+'); Dated: 17-12-2026',
      officialNotificationUrl:link.replace('11259','11258'),pdfSha256:'b'.repeat(64)};
    for (const isAmendmentOrExtension of [true,false]) {
      const r = evaluateCandidateAgainstDatabase({...other,isAmendmentOrExtension},corpus);
      assert.equal(r.decision,'publish_new');
      assert.notEqual(r.proposedSlug,post.id);
      assert.equal(r.matchedPostId,undefined);
    }
    const clash = evaluateCandidateAgainstDatabase({...other,officialNotificationUrl:link}, corpus);
    assert.equal(clash.manualDedupReviewFlag,true);
    assert.notEqual(clash.decision,'update_existing');
  }
  const revised = evaluateCandidateAgainstDatabase({...old,pdfSha256:'c'.repeat(64)},corpus);
  assert.equal(revised.decision,'update_existing');
  assert.equal(revised.matchedPostId,post.id);
});
test('UPSC section links are excluded while specific notices remain eligible for extraction', () => {
  const url = 'https://www.upsc.gov.in/recruitment-representation-on-question-papers/';
  assert.ok(isFalsePositivePortalLink('Recruitment Representation on Question Papers',url).reject);
  assert.equal(isFalsePositivePortalLink('UPSC Recruitment Representation on Question Papers 2026',url+'notice.pdf').reject,false);
});
test('University JE answer keys leave the exam forms bucket', () => {
  for (const branch of ['Civil','Electrical']) {
    const cls = classifySarkariNotice({title:'Revised Answer Key for the Post of Junior Engineer ('+branch+')',defaultCategory:'exam_forms'});
    assert.equal(cls.recommendedCategory,'answer_keys');
  }
});
console.log('\n=== 1. Procurement / Tender / Licence Renewal Exclusion (incl. IBPS Red Hat Case) ===');

test('Exact IBPS Red Hat Enterprise Linux Server Licence Renewal tender is blocked at detector, classifier, link filter, and PDF stage', () => {
  const title = 'Tender Notice for Red Hat Enterprise Linux Server Licence Renewal for IBPS';
  const url = 'https://www.ibps.in/index.php/red-hat-enterprise-linux-server-licence-renewal/';
  const text =
    'Institute of Banking Personnel Selection invites sealed bids / RFP from authorized OEM partners for Red Hat Enterprise Linux Server Licence Renewal (RHEL subscription) for 3 years.';

  const proc = detectProcurementOrVendorNotice({
    title,
    officialNotificationUrl: url,
    shortInfo: text,
  });
  assert.equal(proc.isProcurement, true);
  assert.ok((proc.reason || '').length > 0);

  const fp = isFalsePositivePortalLink(title, url, text);
  assert.equal(fp.reject, true);
  assert.equal(fp.isProcurement, true);

  const cls = classifySarkariNotice({
    title,
    shortInfo: text,
    officialNotificationUrl: url,
    org: 'IBPS',
    defaultCategory: 'banking_jobs',
  });
  assert.equal(cls.isProcurementOrVendor, true);
  assert.notEqual(cls.recommendedCategory, 'banking_jobs');
  assert.notEqual(cls.recommendedCategory, 'admit_cards');
  assert.notEqual(cls.recommendedCategory, 'results');
  assert.equal(cls.isGenuineAdmitCard, false);
  assert.equal(cls.isGenuineResult, false);

  const pdfCls = classifyNoticeStageAndType(
    title,
    text,
    { defaultCategory: 'banking_jobs', org: 'IBPS' },
    url
  );
  assert.equal(pdfCls.isProcurementOrVendor, true);
});

test('Procurement variants (RFP, EOI, quotation, vendor registration, equipment purchase, AMC, body-only RFQ) are all excluded', () => {
  const cases = [
    {
      title: 'Request for Proposal (RFP) for Cloud Security Audit Services',
      officialNotificationUrl: 'https://www.ibps.in/rfp-cloud-audit.pdf',
      shortInfo: 'Sealed technical and commercial bids invited from empanelled agencies.',
    },
    {
      title: 'Expression of Interest (EOI) for Empanelment of Printing Vendors',
      officialNotificationUrl: 'https://www.kashmiruniversity.net/events/eoi-vendors.pdf',
      shortInfo: 'Vendor registration and empanelment for confidential printing.',
    },
    {
      title: 'Notice Inviting Quotation (NIQ) for Supply of Desktop Computers and Printers',
      officialNotificationUrl: 'https://www.cusrinagar.edu.in/niq-computers.pdf',
      shortInfo: 'Supply and installation of IT equipment and office furniture.',
    },
    {
      title: 'Annual Maintenance Contract (AMC) for UPS and Air Conditioners',
      officialNotificationUrl: 'https://www.jkssb.nic.in/tenders/amc-ups-2026.pdf',
      shortInfo: 'Comprehensive AMC quotation invited through GeM bid.',
    },
    {
      title: 'Notice No. 45/2026', // generic title; procurement keywords only inside PDF body
      officialNotificationUrl: 'https://www.ibps.in/wp-content/uploads/2026/12/notice-45.pdf',
      sourceExcerpt:
        'This document is a Request for Quotation (RFQ) for Red Hat Enterprise Linux Server Licence Renewal and firewall hardware procurement.',
    },
  ];

  for (const c of cases) {
    const res = detectProcurementOrVendorNotice(c);
    assert.equal(res.isProcurement, true, `Expected procurement exclusion for: ${c.title}`);
  }
});

test('Legitimate recruitment notice containing soft word "Procurement Officer" is NOT falsely excluded', () => {
  const title = 'IBPS Recruitment Notification for Procurement Officer & Supply Chain Manager Posts 2026';
  const url = 'https://www.ibps.in/index.php/recruitment-procurement-officer-2026/';
  const text =
    'Online applications are invited from eligible candidates for 25 vacancies of Procurement Officer. Written examination and interview schedule enclosed. Last date to apply online is 31/12/2026.';

  const proc = detectProcurementOrVendorNotice({
    title,
    officialNotificationUrl: url,
    shortInfo: text,
  });
  assert.equal(proc.isProcurement, false, `Should allow legitimate recruitment notice, got: ${proc.reason}`);

  const fp = isFalsePositivePortalLink(title, url, text);
  assert.equal(fp.reject, false);
});

console.log('\n=== 2. Cross-Store PDF SHA-256 Amendment Deduplication (Kashmir Univ 11254.pdf) ===');

const KU_URL = 'https://www.kashmiruniversity.net/events/11254.pdf';
const KU_SHA_V1 = sha256('kashmir-university-11254-pdf-v1-bytes');
const KU_SHA_V2 = sha256('kashmir-university-11254-pdf-v2-revised-bytes');
const KU_URL_HASH = hashNormalizedUrl(KU_URL);

function makeKuCandidate(pdfHash = KU_SHA_V1): ExtractedNoticeCandidate {
  return makeCandidate({
    sourceId: 'kashmir_univ',
    sourceName: 'University of Kashmir',
    org: 'University of Kashmir',
    title: 'University of Kashmir Admission Extension Notice 11254 (2026)',
    category: 'admissions',
    stage: 'admission',
    noticeType: 'admission',
    canonicalType: 'admission',
    noticeCategoryLabel: 'Admissions',
    isAmendmentOrExtension: true,
    advertisementNo: 'KU-ADM-2026-11254',
    officialLink: KU_URL,
    officialNotificationUrl: KU_URL,
    pdfSha256: pdfHash,
    shortInfo: 'Last date for online submission of admission forms extended till 25/12/2026.',
    sourceExcerpt: 'Last date for online submission of admission forms extended till 25/12/2026.',
  });
}

test('Identical 11254.pdf SHA-256 already on a PUBLISHED post returns duplicate_skip (never update_existing)', () => {
  const corpus = makeEmptyCorpus();
  const publishedPost: SarkariItem & { pdfSha256?: string } = {
    id: 'ku-admission-11254',
    title: 'University of Kashmir Admission Notice 2026',
    category: 'admissions',
    postDate: '12/12/2026',
    lastDate: '20/12/2026',
    shortInfo: 'Admission notice',
    officialLink: KU_URL,
    officialNotificationUrl: KU_URL,
    publicationStatus: 'published',
    pdfSha256: KU_SHA_V1,
    verification: {
      verificationStatus: 'verified',
    },
  };
  corpus.allPosts.push(publishedPost);
  corpus.allKnownPdfHashes!.set(KU_SHA_V1, {
    id: publishedPost.id,
    source: 'published',
    post: publishedPost,
  });

  const evalRes = evaluateCandidateAgainstDatabase(makeKuCandidate(KU_SHA_V1), corpus);
  assert.equal(evalRes.decision, 'duplicate_skip');
  assert.equal(evalRes.isRepeatedAmendment, true);
});

test('Identical 11254.pdf SHA-256 already in an EXISTING DRAFT returns duplicate_skip', () => {
  const corpus = makeEmptyCorpus();
  const draftPost: SarkariItem & { pdfSha256?: string } = {
    id: 'ku-admission-11254-draft',
    title: 'University of Kashmir Admission Notice 2026',
    category: 'admissions',
    postDate: '12/12/2026',
    lastDate: '20/12/2026',
    shortInfo: 'Draft admission notice',
    officialLink: KU_URL,
    officialNotificationUrl: KU_URL,
    publicationStatus: 'draft',
    pdfSha256: KU_SHA_V1,
    verification: {
      verificationStatus: 'verified',
    },
  };
  corpus.allPosts.push(draftPost);
  corpus.allKnownPdfHashes!.set(KU_SHA_V1, {
    id: draftPost.id,
    source: 'draft',
    post: draftPost,
  });

  const evalRes = evaluateCandidateAgainstDatabase(makeKuCandidate(KU_SHA_V1), corpus);
  assert.equal(evalRes.decision, 'duplicate_skip');
  assert.equal(evalRes.isRepeatedAmendment, true);
});

test('Identical 11254.pdf SHA-256 already in PENDING or DISMISSED reviewQueue returns duplicate_skip (prevents repeated amendment queue)', () => {
  for (const rqStatus of ['pending', 'dismissed'] as const) {
    const corpus = makeEmptyCorpus();
    const rqRecord = {
      id: `upd_ku_${rqStatus}`,
      kind: 'update_proposal' as const,
      status: rqStatus,
      postId: 'ku-admission-main',
      pdfSha256: KU_SHA_V1,
      officialUrl: KU_URL,
    };
    corpus.reviewQueuePdfHashes!.set(KU_SHA_V1, rqRecord);
    corpus.reviewQueueByUrlHash!.set(KU_URL_HASH, [rqRecord]);
    corpus.reviewQueueByPostId!.set('ku-admission-main', [rqRecord]);
    corpus.allKnownPdfHashes!.set(KU_SHA_V1, {
      id: rqRecord.id,
      source: 'review_queue',
      status: rqStatus,
    });

    const evalRes = evaluateCandidateAgainstDatabase(makeKuCandidate(KU_SHA_V1), corpus);
    assert.equal(evalRes.decision, 'duplicate_skip', `Failed for reviewQueue status=${rqStatus}`);
    assert.equal(evalRes.isRepeatedAmendment, true);
  }
});

test('Identical 11254.pdf SHA-256 already in ARCHIVED post or amendmentPdfHashes returns duplicate_skip', () => {
  const corpus = makeEmptyCorpus();
  const archivedPost: SarkariItem = {
    id: 'ku-admission-archived',
    title: 'University of Kashmir Admission Notice 2026',
    category: 'admissions',
    postDate: '11/12/2026',
    lastDate: '15/12/2026',
    shortInfo: 'Archived post',
    officialLink: 'https://www.kashmiruniversity.net/events/11200.pdf',
    publicationStatus: 'archived',
    verification: {
      verificationStatus: 'verified',
      amendmentPdfHashes: [KU_SHA_V1],
    },
  };
  corpus.allPosts.push(archivedPost);
  corpus.allKnownPdfHashes!.set(KU_SHA_V1, {
    id: archivedPost.id,
    source: 'archived',
    post: archivedPost,
  });

  const evalRes = evaluateCandidateAgainstDatabase(makeKuCandidate(KU_SHA_V1), corpus);
  assert.equal(evalRes.decision, 'duplicate_skip');
  assert.equal(evalRes.isRepeatedAmendment, true);
});

test('GENUINE REVISION: Same URL 11254.pdf serving a DIFFERENT PDF SHA-256 triggers update_existing with pdfRevisionDetected=true', () => {
  const corpus = makeEmptyCorpus();
  const existingPost: SarkariItem & { pdfSha256?: string } = {
    id: 'ku-admission-11254',
    title: 'University of Kashmir Admission Notice 11254 (2026)',
    category: 'admissions',
    postDate: '12/12/2026',
    lastDate: '20/12/2026',
    shortInfo: 'Initial admission notice',
    officialLink: KU_URL,
    officialNotificationUrl: KU_URL,
    publicationStatus: 'published',
    pdfSha256: KU_SHA_V1,
    verification: {
      verificationStatus: 'verified',
    },
  };
  corpus.allPosts.push(existingPost);
  corpus.uniqueIndex.urlHashes[KU_URL_HASH] = existingPost.id;
  corpus.allKnownPdfHashes!.set(KU_SHA_V1, {
    id: existingPost.id,
    source: 'published',
    post: existingPost,
  });

  const evalRes = evaluateCandidateAgainstDatabase(makeKuCandidate(KU_SHA_V2), corpus);
  assert.equal(evalRes.decision, 'update_existing');
  assert.equal(evalRes.pdfRevisionDetected, true);
  assert.equal(evalRes.matchedPostId, existingPost.id);
});

console.log('\n=== 3. Read-Only Draft Reconciliation Report & Formula-Safe CSV Export ===');

test('buildReadOnlyDraftReconciliationReport does NOT mutate db.json and accurately reconciles backup snapshots + CSV formula injection', () => {
  const dbPath = getResolvedDbPath();
  const dbHashBefore = fs.existsSync(dbPath) ? sha256(fs.readFileSync(dbPath, 'utf-8')) : null;

  const tmpBackupDir = fs.mkdtempSync(path.join(os.tmpdir(), 'cscdost-reconcile-test-'));
  try {
    const fakeBackupPosts: any[] = [];
    for (let i = 1; i <= 21; i++) {
      fakeBackupPosts.push({
        id: `sim-draft-${i}`,
        title:
          i === 1
            ? 'Tender Notice for Red Hat Enterprise Linux Server Licence Renewal'
            : i === 2
            ? '=HYPERLINK("http://evil.example","Malicious Formula Title")'
            : `Simulated Draft Notification #${i}`,
        org: i === 1 ? 'IBPS' : 'JKSSB',
        category: i === 1 ? 'banking_jobs' : 'jkssb',
        publicationStatus: 'draft',
        autoSynced: true,
        autoSyncedAt: '2026-12-14T10:00:00.000Z',
        officialLink: i === 1 ? 'https://www.ibps.in/rhel-licence-renewal.pdf' : `https://jkssb.nic.in/notice-${i}.pdf`,
      });
    }
    fs.writeFileSync(
      path.join(tmpBackupDir, 'db-20261214-143000-pre-autosync.json'),
      JSON.stringify({ settings: {}, customPosts: fakeBackupPosts, reviewQueue: [] }),
      'utf-8'
    );

    const report = buildReadOnlyDraftReconciliationReport({ backupDirOverride: tmpBackupDir });
    assert.equal(report.readOnly, true);
    assert.equal(report.mutationPerformed, false);
    assert.equal(report.storageDiagnostics.backupsScanned, 1);
    assert.equal(report.summary.peakHistoricalDrafts, 21);
    assert.ok(report.summary.deletedOrRemovedCount >= 21);

    const ibpsRec = report.records.find((r) => r.postId === 'sim-draft-1');
    assert.ok(ibpsRec, 'Expected IBPS historical draft record');
    assert.equal(ibpsRec!.reconciliationStatus, 'deleted');
    assert.equal(ibpsRec!.isProcurementWarning, true);

    const csv = formatDraftReconciliationCsv(report);
    assert.ok(csv.includes("'=HYPERLINK"), 'CSV export must neutralize leading = formula injection');
  } finally {
    fs.rmSync(tmpBackupDir, { recursive: true, force: true });
  }

  const dbHashAfter = fs.existsSync(dbPath) ? sha256(fs.readFileSync(dbPath, 'utf-8')) : null;
  assert.equal(dbHashAfter, dbHashBefore, 'db.json MUST remain byte-for-byte untouched by read-only reconciliation');
});

console.log('\n=== 4. Strict Admit Cards & Results Classification Preservation ===');

test('Admit Cards tab strictly includes genuine Admit Cards and excludes Date Sheets / City Intimations / Results', () => {
  assert.equal(
    isGenuineAdmitCardPost({
      id: 'jkssb-admit-1',
      title: 'JKSSB Constable Admit Card 2026 Released — Download Hall Ticket',
      category: 'admit_cards',
      postDate: '15/12/2026',
      lastDate: '25/12/2026',
      shortInfo: 'Download OMR examination admit card / call letter from jkssb.nic.in.',
      officialLink: 'https://jkssb.nic.in',
    }),
    true
  );

  assert.equal(
    isGenuineAdmitCardPost({
      id: 'ku-datesheet-1',
      title: 'University of Kashmir BG 3rd Semester Date Sheet 2026',
      category: 'admit_cards',
      postDate: '15/12/2026',
      lastDate: '25/12/2026',
      shortInfo: 'Examination schedule and date sheet for regular candidates.',
      officialLink: 'https://kashmiruniversity.net',
    }),
    false
  );

  assert.equal(
    isGenuineAdmitCardPost({
      id: 'rrb-city-intimation-1',
      title: 'RRB NTPC Exam City Intimation Slip 2026 Out',
      category: 'admit_cards',
      postDate: '15/12/2026',
      lastDate: '25/12/2026',
      shortInfo: 'Check exam city and shift intimation slip.',
      officialLink: 'https://rrbcdg.gov.in',
    }),
    false
  );
});

test('Results tab strictly includes genuine Results / Merit Lists and excludes Answer Keys / Recruitment / Admit Cards', () => {
  assert.equal(
    isGenuineResultPost({
      id: 'jkssb-res-1',
      title: 'JKSSB Final Selection List & Merit List for Junior Assistant 2026',
      category: 'results',
      postDate: '15/12/2026',
      lastDate: '31/12/2026',
      shortInfo: 'Provisional and final selection list released.',
      officialLink: 'https://jkssb.nic.in',
    }),
    true
  );

  assert.equal(
    isGenuineResultPost({
      id: 'ssc-ak-1',
      title: 'SSC CGL Tier-1 Provisional Answer Key 2026 Released',
      category: 'results',
      postDate: '15/12/2026',
      lastDate: '20/12/2026',
      shortInfo: 'Download provisional answer key and raise objections.',
      officialLink: 'https://ssc.gov.in',
    }),
    false
  );
});

console.log('\n=== 5. Hardened Smart Auto-Publish 5-Class Safety Gate ===');

const baseSettings = {
  autoPublishEnabled: true,
  publishMode: 'smart_auto_publish' as const,
  initialCutoffDateIst: '2026-12-11',
  overlapHours: 48,
  scheduleHoursIst: [8, 14, 20],
  maxPostsPerRun: 40,
  minAutoPublishConfidence: 95,
};
const passingQualityGate = {
  passed: true,
  blockAutoPublish: false,
  errors: [] as string[],
  warnings: [] as string[],
  wordCount: 450,
  repetitiveSentenceCount: 0,
};
const baseEval: DedupEvaluationResult = {
  decision: 'publish_new',
  reason: 'Brand new verified notice',
  proposedSlug: 'ibps-po-recruitment-2026',
  urlHashes: [],
  compositeKeys: [],
};

import { noticeReviewWarnings } from '../src/server/dailyAutoUpdater';
import { extractAdvertisementNumber as readReference } from '../src/server/pdfExtractor';
test('Hostel OCR does not invent an admissions transfer or a nonnumeric reference', () => {
  const title = 'Implementation of Revised Hostel Accommodation Policy; Dated: 16-12-2026';
  const result = classifySarkariNotice({ title, category:'exam_forms' });
  assert.ok(result.isAmbiguous);
  assert.notEqual(result.recommendedCategory,'admissions');
  assert.equal(readReference('Notification tres/Units'),undefined);
  assert.ok(noticeReviewWarnings(title,'Dated: 06-11-2026').length);
});
test('Advertisement extensions keep both submission methods separate despite stale correction stage', () => {
  const title = 'Extension Notice-cum-Corrigendum regarding Advertisement Notices No. 19 & 20 of 2026';
  const text = [19,20].map(n => 'For the posts advertised vide Advertisement Notice No. '+n+' of 2026: Last date of Submission of Online Forms: '+(n+4)+' rd December, 2026 Last date for Submission of Hard copy: '+(n+11)+' th December, 2026').join(' ');
  const reasons = noticeReviewWarnings(title,text);
  assert.equal(reasons.length,5);
  assert.match(reasons[1],/19 of 2026.*23 December/);
  assert.match(reasons[4],/20 of 2026.*31 December/);
  assert.equal(classifySarkariNotice({title,stage:'correction',category:'exam_forms'}).noticeCategoryLabel,'Existing Article Update');
});
test('Student housing policy cannot default to exam forms', () => {
  const cls = classifySarkariNotice({title:'Implementation of Revised Hostel Accommodation Policy; Dated: 16-12-2026', category:'exam_forms'});
  assert.equal(cls.isAmbiguous,true);
  assert.equal(cls.canonicalType,'general_notice');
  assert.equal(cls.noticeCategoryLabel,'Important Notice');
});
test('Malformed navigation and portal changes never qualify as notice titles', () => {
  for(const title of ['pan> Info & Formats | FAQ <script src="/', '> Advertisement | Info & Formats <spa',
    'Portal Update Detected on Join Indian Army','Result@JKBOSE Check your exam results']){
    assert.ok(isFalsePositivePortalLink(title,'https://jkssb.nic.in/example.pdf').reject);
  }
});
test('An exam date cannot substitute for a closing deadline', () => {
  const gate = evaluateSmartAutoPublishEligibility({
    candidate:makeCandidate({lastDate:undefined,eventDate:'31/12/2026',stage:'recruitment'}),
    qualityGate:passingQualityGate,evalRes:baseEval,brokenLinkUrls:new Set(),
    settings:baseSettings,combinedUncertainReasons:[],articleWordCount:450
  });
  assert.ok(gate.failedChecks.some(c=>c.includes('Missing verified closing deadline')));
  assert.equal(gate.eligible,false);
});
test('Smart Auto-Publish rejects PROCUREMENT notice even at confidence=100%', () => {
  const c = makeCandidate({
    title: 'Red Hat Enterprise Linux Server Licence Renewal Tender',
    isProcurementOrVendor: true,
    procurementReason: 'Matched licence renewal tender',
    confidence: 100,
  });
  const gate = evaluateSmartAutoPublishEligibility({
    candidate: c,
    qualityGate: passingQualityGate,
    evalRes: baseEval,
    brokenLinkUrls: new Set(),
    settings: baseSettings,
    combinedUncertainReasons: [],
    articleWordCount: 450,
  });
  assert.equal(gate.eligible, false);
});

test('Smart Auto-Publish rejects AMBIGUOUS classification even at confidence=100%', () => {
  const c = makeCandidate({
    isAmbiguous: true,
    ambiguityReason: 'Mixed admit card and result signals',
    confidence: 100,
  });
  const gate = evaluateSmartAutoPublishEligibility({
    candidate: c,
    qualityGate: passingQualityGate,
    evalRes: baseEval,
    brokenLinkUrls: new Set(),
    settings: baseSettings,
    combinedUncertainReasons: [],
    articleWordCount: 450,
  });
  assert.equal(gate.eligible, false);
});

test('Smart Auto-Publish rejects REPEATED AMENDMENT even at confidence=100%', () => {
  const c = makeCandidate({ confidence: 100 });
  const gate = evaluateSmartAutoPublishEligibility({
    candidate: c,
    qualityGate: passingQualityGate,
    evalRes: {
      ...baseEval,
      decision: 'duplicate_skip',
      isRepeatedAmendment: true,
      reason: 'Identical PDF hash already queued',
    },
    brokenLinkUrls: new Set(),
    settings: baseSettings,
    combinedUncertainReasons: [],
    articleWordCount: 450,
  });
  assert.equal(gate.eligible, false);
});

test('Smart Auto-Publish rejects UNVERIFIED / HTTP-LAST-MODIFIED / PDF-METADATA / NONE publication date even at confidence=100%', () => {
  for (const badSrc of ['http_last_modified', 'pdf_metadata', 'none'] as const) {
    const c = makeCandidate({
      publishedDateSource: badSrc,
      confidence: 100,
    });
    const gate = evaluateSmartAutoPublishEligibility({
      candidate: c,
      qualityGate: passingQualityGate,
      evalRes: baseEval,
      brokenLinkUrls: new Set(),
      settings: baseSettings,
      combinedUncertainReasons: [],
      articleWordCount: 450,
    });
    assert.equal(gate.eligible, false, `Expected rejection for publishedDateSource=${badSrc}`);
  }
});

test('Smart Auto-Publish rejects BROKEN official link even at confidence=100%', () => {
  const c = makeCandidate({ confidence: 100 });
  const broken = new Set<string>([normalizeOfficialUrl(c.officialNotificationUrl)]);
  const gate = evaluateSmartAutoPublishEligibility({
    candidate: c,
    qualityGate: passingQualityGate,
    evalRes: baseEval,
    brokenLinkUrls: broken,
    settings: baseSettings,
    combinedUncertainReasons: [],
    articleWordCount: 450,
  });
  assert.equal(gate.eligible, false);
});

test('Smart Auto-Publish rejects an oversized PDF even at confidence=100%', () => {
  const c = makeCandidate({ confidence: 100 });
  const broken = new Set<string>([normalizeOfficialUrl(c.officialNotificationUrl)]);
  const gate = evaluateSmartAutoPublishEligibility({
    candidate: c,
    qualityGate: passingQualityGate,
    evalRes: baseEval,
    brokenLinkUrls: new Set(), oversizedUrls: broken,
    settings: baseSettings,
    combinedUncertainReasons: [],
    articleWordCount: 450,
  });
  assert.equal(gate.eligible, false);
  assert.ok(gate.failedChecks.some(reason => reason.includes('processing limit')));
});

test('Default publishMode remains draft_only', () => {
  const settings = getAutoSyncSettings();
  assert.equal(settings.publishMode, 'draft_only');
});

console.log('\n=== 6. Pending PDF Revision Detection & Consecutive Identical Scans (11254.pdf / b9ba62e1ba) ===');

const KU_HASH_B9BA = 'b9ba62e1ba' + sha256('kashmir-university-11254-b9ba62e1ba').slice(10);
const KU_HASH_REV2 = 'c1d2e3f4a5' + sha256('kashmir-university-11254-rev2').slice(10);
const KU_HASH_REV3 = 'd4e5f6a7b8' + sha256('kashmir-university-11254-rev3').slice(10);

test('Legacy unhashed pending queue item with correlated run-log hash skips identical b9ba62e1ba and allows genuine new hash', () => {
  const corpus = makeEmptyCorpus();
  const basePost: SarkariItem & { pdfSha256?: string } = {
    id: 'ku-pg-admissions-2026',
    title: 'University of Kashmir PG Admissions Notification 2026',
    category: 'admissions',
    postDate: '12/12/2026',
    lastDate: '20/12/2026',
    advertisementNo: 'KU-ADM-2026-11254',
    shortInfo: 'Original admission notice.',
    officialLink: 'https://www.kashmiruniversity.net/events/11200.pdf',
    officialNotificationUrl: 'https://www.kashmiruniversity.net/events/11200.pdf',
    publicationStatus: 'published',
    pdfSha256: sha256('ku-original-11200'),
    verification: { verificationStatus: 'verified' },
  };
  corpus.allPosts.push(basePost);

  // Legacy 8 PM queue record lacking stored `pdfSha256`, correlated read-only via run logs (`resolvedPdfHashes`)
  const legacyRec = {
    id: 'upd_ku-pg-admissions-2026_legacy8pm',
    kind: 'update_proposal' as const,
    status: 'pending' as const,
    postId: basePost.id,
    pdfSha256: undefined,
    resolvedPdfHashes: [KU_HASH_B9BA],
    officialUrl: KU_URL,
  };
  corpus.reviewQueueUrls.add(KU_URL_HASH);
  corpus.reviewQueueByUrlHash!.set(KU_URL_HASH, [legacyRec]);
  corpus.reviewQueueByPostId!.set(basePost.id.toLowerCase(), [legacyRec]);
  corpus.reviewQueuePdfHashes!.set(KU_HASH_B9BA, legacyRec);

  // 9:57 PM scan arrives with exact same b9ba62e1ba hash -> MUST skip!
  const sameEval = evaluateCandidateAgainstDatabase(makeKuCandidate(KU_HASH_B9BA), corpus);
  assert.equal(sameEval.decision, 'duplicate_skip');
  assert.equal(sameEval.isRepeatedAmendment, true);

  // Later scan arrives with genuine new hash -> MUST allow update_existing!
  const rev2Eval = evaluateCandidateAgainstDatabase(makeKuCandidate(KU_HASH_REV2), corpus);
  assert.equal(rev2Eval.decision, 'update_existing');
  assert.equal(rev2Eval.pdfRevisionDetected, true);
  assert.equal(rev2Eval.matchedPostId, basePost.id);
});

test('Legacy unhashed pending queue item with ZERO resolvable hashes still skips identical URL until reviewed', () => {
  const corpus = makeEmptyCorpus();
  const basePost: SarkariItem & { pdfSha256?: string } = {
    id: 'ku-pg-admissions-2026',
    title: 'University of Kashmir PG Admissions Notification 2026',
    category: 'admissions',
    postDate: '12/12/2026',
    lastDate: '20/12/2026',
    advertisementNo: 'KU-ADM-2026-11254',
    shortInfo: 'Original admission notice.',
    officialLink: KU_URL,
    officialNotificationUrl: KU_URL,
    publicationStatus: 'published',
    pdfSha256: sha256('ku-original-11254'),
    verification: { verificationStatus: 'verified' },
  };
  corpus.allPosts.push(basePost);
  corpus.uniqueIndex.urlHashes[KU_URL_HASH] = basePost.id;

  const unhashedPendingRec = {
    id: 'upd_ku-pg-admissions-2026_nohash',
    kind: 'update_proposal' as const,
    status: 'pending' as const,
    postId: basePost.id,
    pdfSha256: undefined,
    resolvedPdfHashes: [],
    officialUrl: KU_URL,
  };
  corpus.reviewQueueUrls.add(KU_URL_HASH);
  corpus.reviewQueueByUrlHash!.set(KU_URL_HASH, [unhashedPendingRec]);
  corpus.reviewQueueByPostId!.set(basePost.id.toLowerCase(), [unhashedPendingRec]);

  // Signal 2 sees new hash vs basePost, BUT evaluateRevisionAgainstPostAndQueue catches unhashed pending entry at same URL!
  const evalRes = evaluateCandidateAgainstDatabase(makeKuCandidate(KU_HASH_B9BA), corpus);
  assert.equal(evalRes.decision, 'duplicate_skip');
  assert.equal(evalRes.isRepeatedAmendment, true);
});

test('Multi-revision pending awareness & correctionHistory SHA-256 prefix matching prevent bestAmendmentTarget bypass', () => {
  const corpus = makeEmptyCorpus();
  const basePost: SarkariItem & { pdfSha256?: string } = {
    id: 'ku-pg-admissions-2026',
    title: 'University of Kashmir PG Admissions Notification 2026',
    org: 'University of Kashmir',
    category: 'admissions',
    postDate: '12/12/2026',
    lastDate: '20/12/2026',
    advertisementNo: 'KU-ADM-2026-11254',
    shortInfo: 'Original admission notice.',
    officialLink: 'https://www.kashmiruniversity.net/events/11200.pdf',
    officialNotificationUrl: 'https://www.kashmiruniversity.net/events/11200.pdf',
    publicationStatus: 'published',
    pdfSha256: sha256('ku-original-11200'),
    verification: {
      verificationStatus: 'verified',
      correctionHistory: [
        `14/12/2026: Earlier revision applied [https://www.kashmiruniversity.net/events/11250.pdf] [sha256:${KU_HASH_REV2.slice(0, 12)}]`,
      ],
    },
  };
  corpus.allPosts.push(basePost);
  corpus.allKnownPdfHashPrefixes!.set(KU_HASH_REV2.slice(0, 12), {
    id: basePost.id,
    source: 'amendment',
    status: 'published',
    post: basePost,
  });

  // Pending revision b9ba62e1ba at same URL + a different mirror URL matching via Advt No / title (bestAmendmentTarget)
  const pendingRec = {
    id: `upd_${basePost.id}_${KU_HASH_B9BA.slice(0, 12)}`,
    kind: 'update_proposal' as const,
    status: 'pending' as const,
    postId: basePost.id,
    pdfSha256: KU_HASH_B9BA,
    resolvedPdfHashes: [KU_HASH_B9BA],
    officialUrl: KU_URL,
  };
  corpus.reviewQueueByUrlHash!.set(KU_URL_HASH, [pendingRec]);
  corpus.reviewQueueByPostId!.set(basePost.id.toLowerCase(), [pendingRec]);

  // Same hash on a mirror URL matching bestAmendmentTarget (composite key) must still skip via reviewQueueByPostId!
  const mirrorSameHash = makeKuCandidate(KU_HASH_B9BA);
  mirrorSameHash.officialNotificationUrl = 'https://www.kashmiruniversity.net/events/11254-mirror.pdf';
  mirrorSameHash.officialLink = mirrorSameHash.officialNotificationUrl;
  const evalMirror = evaluateCandidateAgainstDatabase(mirrorSameHash, corpus);
  assert.equal(evalMirror.decision, 'duplicate_skip');
  assert.equal(evalMirror.isRepeatedAmendment, true);

  // Hash recorded only in correctionHistory [sha256:...] 12-char prefix must also skip!
  const mirrorRev2 = makeKuCandidate(KU_HASH_REV2);
  mirrorRev2.officialNotificationUrl = 'https://www.kashmiruniversity.net/events/11254-mirror.pdf';
  mirrorRev2.officialLink = mirrorRev2.officialNotificationUrl;
  const evalPrefix = evaluateCandidateAgainstDatabase(mirrorRev2, corpus);
  assert.equal(evalPrefix.decision, 'duplicate_skip');
  assert.equal(evalPrefix.isRepeatedAmendment, true);

  // Brand new hash KU_HASH_REV3 on 11254.pdf while KU_HASH_B9BA is pending MUST queue alongside it!
  const evalRev3 = evaluateCandidateAgainstDatabase(makeKuCandidate(KU_HASH_REV3), corpus);
  assert.equal(evalRev3.decision, 'update_existing');
  assert.equal(evalRev3.pdfRevisionDetected, true);
});

test('E2E consecutive-scan runDailyContentAutoSync in isolated temp DB: skips identical 9:57 PM scan with zero alerts/counters, queues genuine rev alongside pending, respects dismissed hashes, & protects pending retention', () => {
  const tmpDataDir = fs.mkdtempSync(path.join(os.tmpdir(), 'cscdost-e2e-rev-'));
  const runnerFile = path.join(tmpDataDir, 'e2e-runner.ts');
  try {
    fs.writeFileSync(
      path.join(tmpDataDir, 'db.json'),
      JSON.stringify({ settings: {}, postHealthOverrides: { _e2e_isolation: {} }, customPosts: [], reviewQueue: [], autoSyncNotifications: [], autoSyncRuns: [] }),
      'utf-8'
    );
    const repoRoot = process.cwd();
    const runnerCode = `
import assert from 'node:assert/strict';
import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import {
  commitAutoSyncPostAtomic,
  getReviewQueue,
  updateReviewQueueItemStatus,
  upsertReviewQueueItem,
  getAutoSyncState,
  getAutoSyncNotifications,
  getAutoSyncRuns,
  getResolvedDbPath,
} from ${JSON.stringify(path.join(repoRoot, 'src/dbServer'))};
import { runDailyContentAutoSync } from ${JSON.stringify(path.join(repoRoot, 'src/server/dailyAutoUpdater'))};

function sha256(s: string): string {
  return crypto.createHash('sha256').update(s).digest('hex');
}

const KU_URL = 'https://www.kashmiruniversity.net/events/11254.pdf';
const HASH_ORIGINAL = sha256('ku-original-article-11200');
const HASH_8PM = 'b9ba62e1ba' + sha256('ku-11254-8pm-pdf').slice(10);
const HASH_GENUINE_V2 = 'c1d2e3f4a5' + sha256('ku-11254-genuine-v2').slice(10);
const HASH_GENUINE_V3 = 'd4e5f6a7b8' + sha256('ku-11254-genuine-v3').slice(10);

function makeKuAmendmentCandidate(pdfSha256: string, lastDate: string, postDate = '15/12/2026') {
  return {
    sourceId: 'kashmir_univ',
    sourceName: 'University of Kashmir',
    org: 'University of Kashmir',
    title: 'University of Kashmir Admission Extension Notice 11254 (2026)',
    category: 'admissions',
    stage: 'admission' as const,
    noticeType: 'admission',
    noticeCategoryLabel: 'Admissions' as const,
    canonicalType: 'admission' as const,
    isAmbiguous: false,
    isProcurementOrVendor: false,
    isAmendmentOrExtension: true,
    advertisementNo: 'KU-ADM-2026-11254',
    examYear: '2026',
    postDate,
    documentDate: postDate,
    publishedDateSource: 'explicit_label' as const,
    publishedDateMs: Date.parse('2026-12-15T00:00:00.000Z'),
    startDate: '12/12/2026',
    lastDate,
    totalPosts: 'See Notification',
    ageLimit: 'As per KU norms',
    eligibility: 'As per Kashmir University admission eligibility criteria',
    fees: { genObc: 'Rs. 500/-', scSt: 'Rs. 250/-' },
    shortInfo: 'University of Kashmir extended last date for admission forms till ' + lastDate + ' under Notice 11254.',
    summary: 'Official admission form date extension notice 11254 issued by University of Kashmir. Last date extended till ' + lastDate + '.',
    officialLink: KU_URL,
    officialNotificationUrl: KU_URL,
    pdfSha256,
    confidence: 98,
    uncertainReasons: [],
    sourceExcerpt: 'Admission extension notice 11254 last date extended till ' + lastDate + '.',
  };
}

async function main() {
  // Seed published parent KU post
  await commitAutoSyncPostAtomic({
    mode: 'insert',
    post: {
      id: 'ku-admission-main-2026',
      title: 'University of Kashmir Admission Notification 11254 (2026)',
      org: 'University of Kashmir',
      category: 'admissions',
      postDate: '12/12/2026',
      lastDate: '18/12/2026',
      advertisementNo: 'KU-ADM-2026-11254',
      shortInfo: 'Original Kashmir University admission notice.',
      officialLink: 'https://www.kashmiruniversity.net/events/11200.pdf',
      officialNotificationUrl: 'https://www.kashmiruniversity.net/events/11200.pdf',
      publicationStatus: 'published',
      pdfSha256: HASH_ORIGINAL,
      verification: { verificationStatus: 'verified' },
    } as any,
    urlHashes: [],
    pdfSha256: HASH_ORIGINAL,
    compositeKeys: [],
  });

  // SCAN 1 (8:00 PM IST): queues b9ba62e1ba... once
  const run1 = await runDailyContentAutoSync({
    trigger: 'manual',
    dryRun: false,
    now: new Date('2026-12-15T14:30:00.000Z'), // 8:00 PM IST
    injectedCandidates: [makeKuAmendmentCandidate(HASH_8PM, '25/12/2026'), makeKuAmendmentCandidate(HASH_8PM, '25/12/2026')],
  });
  assert.equal(run1.draftsCount, 1, 'Run 1 should queue 1 pending update_proposal');
  assert.equal(run1.actualDraftsSavedCount, 1);
  assert.equal(run1.newlyDiscoveredCount, 1);
  assert.equal(run1.duplicatesSkippedCount, 0);
  assert.equal(run1.repeatedInRunCount, 1);
  assert.equal(run1.uniqueVerifiedNoticesCount, run1.newlyDiscoveredCount + run1.previouslyProcessedCount);

  const qAfter1 = getReviewQueue();
  assert.equal(qAfter1.length, 1);
  assert.equal(qAfter1[0].status, 'pending');
  assert.equal(qAfter1[0].pdfSha256, HASH_8PM);
  const firstDetectedAt = qAfter1[0].detectedAt;
  assert.equal(getAutoSyncState().totalDraftsQueued, 1);
  assert.equal(getAutoSyncNotifications(50).filter((n) => n.type === 'new_posts').length, 1);

  // SCAN 2 (9:57 PM IST): identical b9ba62e1ba... -> MUST skip cleanly with ZERO rewrites/counters/alerts!
  const run2 = await runDailyContentAutoSync({
    trigger: 'manual',
    dryRun: false,
    now: new Date('2026-12-15T16:27:00.000Z'), // 9:57 PM IST
    injectedCandidates: [makeKuAmendmentCandidate(HASH_8PM, '25/12/2026')],
  });
  assert.equal(run2.draftsCount, 0, 'Run 2 must NOT increment draftsCount');
  assert.equal(run2.actualDraftsSavedCount, 0, 'Run 2 must NOT increment actualDraftsSavedCount');
  assert.equal(run2.updatedCount, 0);
  assert.equal(run2.publishedCount, 0);
  assert.equal(run2.newlyDiscoveredCount, 0, 'Run 2 must NOT increment newlyDiscoveredCount');
  assert.equal(run2.duplicatesSkippedCount, 1, 'Run 2 must skip identical pending revision');

  const qAfter2 = getReviewQueue();
  assert.equal(qAfter2.length, 1, 'Review queue length must remain 1');
  assert.equal(qAfter2[0].detectedAt, firstDetectedAt, 'Existing pending draft must NOT be rewritten');
  assert.equal(getAutoSyncState().totalDraftsQueued, 1, 'totalDraftsQueued must NOT increment');
  assert.equal(getAutoSyncNotifications(50).filter((n) => n.type === 'new_posts').length, 1, 'No new_posts alert on skipped duplicate');

  // SCAN 3 (10:30 PM IST): genuine new PDF revision arrives while Run 1 is STILL pending -> queues alongside Run 1!
  const run3 = await runDailyContentAutoSync({
    trigger: 'manual',
    dryRun: false,
    now: new Date('2026-12-15T17:00:00.000Z'),
    injectedCandidates: [makeKuAmendmentCandidate(HASH_GENUINE_V2, '30/12/2026')],
  });
  assert.equal(run3.draftsCount, 1, 'Genuine V2 revision must queue alongside pending V1');
  assert.equal(getReviewQueue().length, 2, 'Both V1 and V2 must remain pending side-by-side');
  assert.equal(getAutoSyncState().totalDraftsQueued, 2);
  assert.equal(getAutoSyncNotifications(50).filter((n) => n.type === 'new_posts').length, 2);

  // SCAN 4 (10:45 PM IST): repeating V2 while V1 and V2 are both pending -> skip!
  const run4 = await runDailyContentAutoSync({
    trigger: 'manual',
    dryRun: false,
    now: new Date('2026-12-15T17:15:00.000Z'),
    injectedCandidates: [makeKuAmendmentCandidate(HASH_GENUINE_V2, '30/12/2026')],
  });
  assert.equal(run4.draftsCount, 0);
  assert.equal(run4.duplicatesSkippedCount, 1);
  assert.equal(getReviewQueue().length, 2);
  assert.equal(getAutoSyncNotifications(50).filter((n) => n.type === 'new_posts').length, 2);

  // SCAN 5: Manually dismiss V2 and verify V2 remains skipped until V3 arrives
  const v2Item = getReviewQueue().find((r) => r.pdfSha256 === HASH_GENUINE_V2)!;
  updateReviewQueueItemStatus(v2Item.id, 'dismissed', 'Admin Tester');
  const run5 = await runDailyContentAutoSync({
    trigger: 'manual',
    dryRun: false,
    now: new Date('2026-12-15T17:30:00.000Z'),
    injectedCandidates: [makeKuAmendmentCandidate(HASH_GENUINE_V2, '30/12/2026')],
  });
  assert.equal(run5.draftsCount, 0, 'Dismissed hash V2 must stay skipped');
  assert.equal(run5.duplicatesSkippedCount, 1);

  const run6 = await runDailyContentAutoSync({
    trigger: 'manual',
    dryRun: false,
    now: new Date('2026-12-15T17:45:00.000Z'),
    injectedCandidates: [makeKuAmendmentCandidate(HASH_GENUINE_V3, '05/01/2027')],
  });
  assert.equal(run6.draftsCount, 1, 'Brand-new hash V3 after dismissal must queue');
  assert.equal(getReviewQueue().length, 3);

  // Verify Run 1 created a genuine update_proposal on the seeded parent post
  assert.equal(qAfter1[0].kind, 'update_proposal');
  assert.equal(qAfter1[0].postId, 'ku-admission-main-2026');
  // Pending retention check (> 200 items in reviewQueue must NEVER evict active pending entries)
  for (let i = 0; i < 205; i++) {
    upsertReviewQueueItem({
      id: 'resolved_bulk_' + i,
      kind: 'update_proposal',
      postId: 'bulk-post-' + i,
      title: 'Resolved Bulk Item ' + i,
      category: 'jobs',
      sourceId: 'jkssb',
      sourceUrl: 'https://jkssb.nic.in/bulk-' + i + '.pdf',
      officialNotificationUrl: 'https://jkssb.nic.in/bulk-' + i + '.pdf',
      confidence: 90,
      validationFlags: [],
      reviewStatus: 'rejected',
      status: 'dismissed',
      detectedAt: '2026-12-14T10:00:00.000Z',
    });
  }
  const finalQueue = getReviewQueue();
  assert.equal(finalQueue.length, 200);
  const pendingCount = finalQueue.filter((r) => r.status === 'pending').length;
  assert.equal(pendingCount, 2, 'All active pending items must survive 200-item cap eviction');

  // Strip pdfSha256 and hash-suffix on disk to prepare legacy 8 PM entry for Scan 7 in a fresh process
  const dbPath = getResolvedDbPath();
  const rawDb = JSON.parse(fs.readFileSync(dbPath, 'utf-8'));
  const targetLegacy = rawDb.reviewQueue.find((r: any) => r.pdfSha256 === HASH_8PM);
  assert.ok(targetLegacy, 'Expected pending HASH_8PM item to survive 200-item cap');
  delete targetLegacy.pdfSha256;
  targetLegacy.id = 'upd_legacy_no_sha_8pm';
  fs.writeFileSync(dbPath, JSON.stringify(rawDb, null, 2), 'utf-8');
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
`;
    fs.writeFileSync(runnerFile, runnerCode, 'utf-8');
    execFileSync(process.execPath, ['--import', 'tsx', runnerFile], {
      cwd: repoRoot,
      env: { ...process.env, CSC_DATA_DIR: tmpDataDir },
      stdio: 'pipe',
    });

    // SCAN 7 in a fresh process: loads legacy unhashed reviewQueue item + prior autoSyncRuns from disk
    const legacyScanFile = path.join(tmpDataDir, 'e2e-legacy-scan7.ts');
    const legacyScanCode = `
import assert from 'node:assert/strict';
import crypto from 'node:crypto';
import fs from 'node:fs';
import { getResolvedDbPath, getAutoSyncState, getAutoSyncNotifications } from ${JSON.stringify(path.join(repoRoot, 'src/dbServer'))};
import { runDailyContentAutoSync } from ${JSON.stringify(path.join(repoRoot, 'src/server/dailyAutoUpdater'))};

function sha256(s: string): string {
  return crypto.createHash('sha256').update(s).digest('hex');
}

const KU_URL = 'https://www.kashmiruniversity.net/events/11254.pdf';
const HASH_8PM = 'b9ba62e1ba' + sha256('ku-11254-8pm-pdf').slice(10);

async function main() {
  const notifBefore = getAutoSyncNotifications(50).filter((n) => n.type === 'new_posts').length;
  const queuedBefore = getAutoSyncState().totalDraftsQueued;

  const run7 = await runDailyContentAutoSync({
    trigger: 'manual',
    dryRun: false,
    now: new Date('2026-12-15T18:00:00.000Z'),
    injectedCandidates: [{
      sourceId: 'kashmir_univ',
      sourceName: 'University of Kashmir',
      org: 'University of Kashmir',
      title: 'University of Kashmir Admission Extension Notice 11254 (2026)',
      category: 'admissions',
      stage: 'admission',
      noticeType: 'admission',
      noticeCategoryLabel: 'Admissions',
      canonicalType: 'admission',
      isAmbiguous: false,
      isProcurementOrVendor: false,
      isAmendmentOrExtension: true,
      advertisementNo: 'KU-ADM-2026-11254',
      examYear: '2026',
      postDate: '15/12/2026',
      documentDate: '15/12/2026',
      publishedDateSource: 'explicit_label',
      publishedDateMs: Date.parse('2026-12-15T00:00:00.000Z'),
      startDate: '12/12/2026',
      lastDate: '25/12/2026',
      totalPosts: 'See Notification',
      ageLimit: 'As per KU norms',
      eligibility: 'As per Kashmir University admission eligibility criteria',
      fees: { genObc: 'Rs. 500/-', scSt: 'Rs. 250/-' },
      shortInfo: 'University of Kashmir extended last date for admission forms till 25/12/2026 under Notice 11254.',
      summary: 'Official admission form date extension notice 11254 issued by University of Kashmir.',
      officialLink: KU_URL,
      officialNotificationUrl: KU_URL,
      pdfSha256: HASH_8PM,
      confidence: 98,
      uncertainReasons: [],
      sourceExcerpt: 'Admission extension notice 11254 last date extended till 25/12/2026.',
    }],
  });

  assert.equal(run7.draftsCount, 0, 'Legacy unhashed 8 PM entry must skip via read-only run-log correlation');
  assert.equal(run7.duplicatesSkippedCount, 1);
  assert.equal(getAutoSyncState().totalDraftsQueued, queuedBefore);
  assert.equal(getAutoSyncNotifications(50).filter((n) => n.type === 'new_posts').length, notifBefore);

  const rawDbAfter7 = JSON.parse(fs.readFileSync(getResolvedDbPath(), 'utf-8'));
  const legacyAfter = rawDbAfter7.reviewQueue.find((r: any) => r.id === 'upd_legacy_no_sha_8pm');
  assert.ok(legacyAfter);
  assert.equal(legacyAfter.pdfSha256, undefined, 'Legacy reviewQueue entry must remain unmutated on disk');
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
`;
    fs.writeFileSync(legacyScanFile, legacyScanCode, 'utf-8');
    execFileSync(process.execPath, ['--import', 'tsx', legacyScanFile], {
      cwd: repoRoot,
      env: { ...process.env, CSC_DATA_DIR: tmpDataDir },
      stdio: 'pipe',
    });
  } finally {
    fs.rmSync(tmpDataDir, { recursive: true, force: true });
  }
});

console.log('\n=== 7. Deadline Intelligence, Stage-Aware Rules & Procurement / OCR Gates ===');

test('extractStructuredFieldsFromText detects startDate, extended closing deadline superseding initial deadline, and correctionWindow (incl. Hindi/Urdu)', () => {
  const sampleText = [
    'JAMMU AND KASHMIR SERVICES SELECTION BOARD',
    'Dated: 14/12/2026   Advt No: 09 of 2026',
    'Start Date of Submission of Online Application: 15/12/2026',
    'Last Date for submission of online application: 20/12/2026',
    'Corrigendum: In partial modification, the last date for online application is hereby extended up to 28/12/2026.',
    'Correction Window: 29/12/2026 to 31/12/2026',
  ].join('\n');

  const fields = extractStructuredFieldsFromText('JKSSB Recruitment Notification 2026', sampleText);
  assert.equal(fields.startDate, '15/12/2026');
  assert.equal(fields.extendedLastDate, '28/12/2026');
  assert.equal(fields.lastDate, '28/12/2026');
  assert.equal(fields.correctionWindow, '29/12/2026 to 31/12/2026');
  assert.ok(fields.evidenceSnippets.deadlineSnippets.length >= 2);

  const hindiUrduText = [
    'आवेदन प्रारंभ तिथि: 16/12/2026',
    'अंतिम तिथि: 30/12/2026',
    'آخری تاریخ: 30/12/2026',
  ].join('\n');
  const huFields = extractStructuredFieldsFromText('Hindi Urdu Notice', hindiUrduText);
  assert.equal(huFields.startDate, '16/12/2026');
  assert.equal(huFields.lastDate, '30/12/2026');
});

test('Stage-aware deadline requirement flags missing deadline for Recruitment/Admissions but NOT for Date Sheets/Results, and never invents crawl postDate', () => {
  const recruitmentMissingDeadline = buildExtractedNoticeCandidate({
    raw: {
      sourceId: 'jkssb',
      sourceName: 'JKSSB',
      org: 'JKSSB',
      defaultCategory: 'jkssb',
      portalUrl: 'https://jkssb.nic.in/',
      noticeUrl: 'https://jkssb.nic.in/advt-09-2026.pdf',
      title: 'JKSSB Recruitment Notification for Junior Assistant Posts 2026',
      isPdfUrl: true,
    },
    fetchedText: 'JKSSB invites online applications for 120 Junior Assistant posts. Qualification: Graduate.',
    pdfSha256: sha256('jkssb-no-deadline'),
  });
  assert.ok(!recruitmentMissingDeadline.postDate, 'Missing official publication date must stay empty (never crawl date)');
  assert.ok(
    recruitmentMissingDeadline.uncertainReasons.some((r) => /closing\/deadline|closing deadline/i.test(r)),
    'Recruitment missing deadline must carry uncertainReason'
  );
  assert.ok(recruitmentMissingDeadline.confidence < 95);

  const resultNoDeadline = buildExtractedNoticeCandidate({
    raw: {
      sourceId: 'jkssb',
      sourceName: 'JKSSB',
      org: 'JKSSB',
      defaultCategory: 'results',
      portalUrl: 'https://jkssb.nic.in/',
      noticeUrl: 'https://jkssb.nic.in/result-class4-2026.pdf',
      title: 'JKSSB Final Result and Selection List for Class IV 2026',
      publishedDateHint: '15/12/2026',
      publishedDateHintSource: 'api_or_feed',
      isPdfUrl: true,
    },
    fetchedText: 'Dated: 15/12/2026. Final merit list and result declared for Class IV posts.',
    pdfSha256: sha256('jkssb-result-no-deadline'),
  });
  assert.equal(
    resultNoDeadline.uncertainReasons.some((r) => /closing deadline/i.test(r)),
    false,
    'Results / selection lists must NOT require an application closing deadline'
  );
});

test('Smart Auto-Publish blocks scanned OCR failure drafts & missing-deadline recruitment drafts even if text is long', () => {
  const scannedCandidate = makeCandidate({
    isImageOnlyPdf: true,
    ocrUsed: false,
    ocrError: 'Source PDF is scanned/image-only and OCR extraction failed',
    confidence: 68,
    uncertainReasons: ['Source PDF is image-only/scanned and multi-language OCR could not extract text'],
  });
  const gate = evaluateSmartAutoPublishEligibility({
    candidate: scannedCandidate,
    qualityGate: passingQualityGate,
    evalRes: baseEval,
    brokenLinkUrls: new Set(),
    settings: baseSettings,
    combinedUncertainReasons: scannedCandidate.uncertainReasons,
    articleWordCount: 450,
  });
  assert.equal(gate.eligible, false);
});

console.log('\n=== 8. E2E Streaming 10 MB PDF Cap, Scanned OCR Fallback, Draft Re-Audit & Metadata Repair ===');

test('E2E in isolated temp DB: 269KB/618KB PDFs pass Draft Re-Audit, >10MB chunked PDF classifies as pdf_size_limit, scanned image PDF uses OCR, and Metadata Repair creates backup + preserves Draft', () => {
  const tmpDataDir = fs.mkdtempSync(path.join(os.tmpdir(), 'cscdost-e2e-repair-'));
  const runnerFile = path.join(tmpDataDir, 'e2e-repair-runner.ts');
  try {
    fs.writeFileSync(
      path.join(tmpDataDir, 'db.json'),
      JSON.stringify({ settings: {}, postHealthOverrides: { _e2e_isolation: {} }, customPosts: [], reviewQueue: [], autoSyncNotifications: [], autoSyncRuns: [] }),
      'utf-8'
    );
    const repoRoot = process.cwd();
    const runnerCode = `
import assert from 'node:assert/strict';
import crypto from 'node:crypto';
import fs from 'node:fs';
import { createRequire } from 'node:module';
import path from 'node:path';
const req = createRequire(${JSON.stringify(path.join(repoRoot, 'package.json'))});
// Isolate DNS alongside the mocked HTTP responses in this disposable test process.
req('node:dns/promises').lookup = async () => [{address:'93.184.216.34', family:4}];
const { PDFDocument, StandardFonts } = req('pdf-lib');
const sharp = req('sharp');
import {
  getAutoSyncRuntimeConfig,
  safeFetchOfficialResource,
  auditExistingAutoSyncDrafts,
  previewDraftMetadataRepair,
  applyApprovedDraftMetadataRepair,
} from ${JSON.stringify(path.join(repoRoot, 'src/server/dailyAutoUpdater'))};
import { extractTextAndHashFromPdfBuffer } from ${JSON.stringify(path.join(repoRoot, 'src/server/pdfExtractor'))};
import {
  commitAutoSyncPostAtomic,
  getCustomSarkariPosts,
  getDb,
  getResolvedDbPath,
} from ${JSON.stringify(path.join(repoRoot, 'src/dbServer'))};

async function makeValidPdfOfSize(minBytes: number, bodyText: string): Promise<Buffer> {
  const doc = await PDFDocument.create();
  const font = await doc.embedFont(StandardFonts.Helvetica);
  const page = doc.addPage([1200, 800]);
  page.drawText(bodyText, { x: 40, y: 740, size: 12, font });
  const baseBytes = Buffer.from(await doc.save());
  if (baseBytes.length >= minBytes) return baseBytes;
  const padSize = minBytes - baseBytes.length;
  const paddingComment = Buffer.from('\\n% ' + 'A'.repeat(Math.max(0, padSize - 3)));
  return Buffer.concat([baseBytes, paddingComment]);
}

async function makeScannedImagePdf(textLines: string[]): Promise<Buffer> {
  const tspans = textLines
    .map((line, i) => '<text x="48" y="' + (110 + i * 54) + '" font-family="DejaVu Sans, sans-serif" font-size="30" fill="#111">' + line.replace(/&/g, '&amp;').replace(/</g, '&lt;') + '</text>')
    .join('');
  const svg = '<svg xmlns="http://www.w3.org/2000/svg" width="1200" height="460"><rect width="1200" height="460" fill="#ffffff"/>' + tspans + '</svg>';
  const jpegBuf = await sharp(Buffer.from(svg)).jpeg({ quality: 95 }).toBuffer();
  const doc = await PDFDocument.create();
  const img = await doc.embedJpg(jpegBuf);
  const page = doc.addPage([1200, 460]);
  page.drawImage(img, { x: 0, y: 0, width: 1200, height: 460 });
  return Buffer.from(await doc.save());
}

async function main() {
  // 1. Default 10 MB limit in runtime config
  const cfg = getAutoSyncRuntimeConfig();
  assert.equal(cfg.maxPdfBytes, 10 * 1024 * 1024);

  // 2. Build 269 KB and 618 KB valid PDFs (the exact production failure sizes)
  const pdf269 = await makeValidPdfOfSize(276_000, 'JKSSB Recruitment Advertisement 09 of 2026 Dated 15/12/2026 Last Date: 20/12/2026');
  const pdf618 = await makeValidPdfOfSize(
    633_000,
    'University of Kashmir Admission Extension Notice 11254 Dated 15/12/2026 Last Date: 18/12/2026 extended up to 28/12/2026'
  );
  assert.ok(pdf269.length > 269 * 1024);
  assert.ok(pdf618.length > 618 * 1024);

  // 3. Build a real image-only scanned PDF (zero text operators)
  const scannedPdf = await makeScannedImagePdf([
    'JKSSB OFFICIAL NOTIFICATION NO 10 OF 2026',
    'Dated: 15/12/2026',
    'Last Date to Apply Online: 29/12/2026',
  ]);

  // 4. Build a noisy unreadable image-only PDF to verify safe low-confidence Draft routing
  const noiseImg = await sharp({
    create: { width: 300, height: 120, channels: 3, background: { r: 245, g: 245, b: 245 } },
  }).jpeg().toBuffer();
  const blankScannedDoc = await PDFDocument.create();
  const blankImg = await blankScannedDoc.embedJpg(noiseImg);
  blankScannedDoc.addPage([300, 120]).drawImage(blankImg, { x: 0, y: 0, width: 300, height: 120 });
  const unreadableScannedPdf = Buffer.from(await blankScannedDoc.save());

  // Test OCR extraction on image-only PDFs directly
  const ocrRes = await extractTextAndHashFromPdfBuffer(scannedPdf);
  assert.equal(ocrRes.isImageOnlyPdf, true);
  assert.equal(ocrRes.ocrUsed, true);
  assert.ok(ocrRes.text.includes('15/12/2026'), 'OCR should extract printed Dated 15/12/2026, got: ' + ocrRes.text);
  assert.ok(ocrRes.text.includes('29/12/2026'), 'OCR should extract Last Date 29/12/2026, got: ' + ocrRes.text);

  const unreadableRes = await extractTextAndHashFromPdfBuffer(unreadableScannedPdf);
  assert.equal(unreadableRes.isImageOnlyPdf, true);
  assert.ok(unreadableRes.ocrError || !unreadableRes.text.trim(), 'Unreadable image-only PDF must not fabricate text');

  // 5. Mock fetch serving 269KB PDF, 618KB PDF, and an >10MB chunked stream (no Content-Length)
  const allowedHosts = new Set(['jkssb.nic.in', 'www.jkssb.nic.in', 'kashmiruniversity.net', 'www.kashmiruniversity.net']);
  const mockFetch = (async (input: any): Promise<Response> => {
    const url = typeof input === 'string' ? input : input.url;
    if (url.includes('robots.txt')) {
      return new Response('User-agent: *\\nAllow: /\\n', { status: 200, headers: { 'content-type': 'text/plain' } });
    }
    if (url.includes('269kb-notice.pdf')) {
      return new Response(pdf269, { status: 200, headers: { 'content-type': 'application/pdf', 'content-length': String(pdf269.length) } });
    }
    if (url.includes('618kb-notice.pdf')) {
      return new Response(pdf618, { status: 200, headers: { 'content-type': 'application/pdf', 'content-length': String(pdf618.length) } });
    }
    if (url.includes('oversized-12mb.pdf')) {
      let sent = 0;
      const chunk = Buffer.alloc(512 * 1024, 0x41);
      chunk.write('%PDF-1.4\\n', 0);
      const stream = new ReadableStream({
        pull(controller) {
          if (sent >= 12 * 1024 * 1024) {
            controller.close();
            return;
          }
          sent += chunk.length;
          controller.enqueue(new Uint8Array(chunk));
        },
      });
      return new Response(stream, { status: 200, headers: { 'content-type': 'application/pdf' } });
    }
    return new Response('Not Found', { status: 404 });
  }) as typeof fetch;

  // Test oversized chunked PDF stream aborts & classifies as pdf_size_limit (NEVER 'network')
  const oversizedRes = await safeFetchOfficialResource({
    url: 'https://jkssb.nic.in/oversized-12mb.pdf',
    allowedHosts,
    maxBytes: cfg.maxPdfBytes,
    expectBinary: true,
    maxAttempts: 1,
    fetchImpl: mockFetch,
  });
  assert.equal(oversizedRes.ok, false);
  assert.equal(oversizedRes.errorCategory, 'pdf_size_limit', 'Oversized PDF must classify as pdf_size_limit, not network');
  assert.match(oversizedRes.error || '', /exceed(?:s|ed)/i);

  // Seed two drafts matching the 269 KB and 618 KB production draft errors
  await commitAutoSyncPostAtomic({
    mode: 'insert',
    post: {
      id: 'draft-269kb-jkssb',
      title: 'JKSSB Recruitment Advertisement 09 of 2026',
      org: 'JKSSB',
      category: 'jkssb',
      postDate: '15/12/2026',
      shortInfo: 'JKSSB advertisement notice.',
      officialLink: 'https://jkssb.nic.in/269kb-notice.pdf',
      officialNotificationUrl: 'https://jkssb.nic.in/269kb-notice.pdf',
      publicationStatus: 'draft',
      autoSynced: true,
      verification: { verificationStatus: 'needs_review' },
    } as any,
    urlHashes: [],
    compositeKeys: [],
  });

  await commitAutoSyncPostAtomic({
    mode: 'insert',
    post: {
      id: 'draft-618kb-ku',
      title: 'University of Kashmir Admission Extension Notice 11254',
      org: 'University of Kashmir',
      category: 'admissions',
      postDate: '15/12/2026',
      lastDate: '18/12/2026',
      shortInfo: 'KU admission date extension notice.',
      officialLink: 'https://www.kashmiruniversity.net/618kb-notice.pdf',
      officialNotificationUrl: 'https://www.kashmiruniversity.net/618kb-notice.pdf',
      publicationStatus: 'draft',
      autoSynced: true,
      verification: { verificationStatus: 'needs_review' },
    } as any,
    urlHashes: [],
    compositeKeys: [],
  });

  let redirectCalls = 0;
  const loop = await safeFetchOfficialResource({
    url:'https://www.kashmiruniversity.net/loop',allowedHosts,maxBytes:10240,maxAttempts:1,
    fetchImpl:async input => {if (String(input).includes('robots.txt')) return mockFetch(input); redirectCalls++; return new Response(null,{status:302,headers:{location:'/loop'}});}
  });
  assert.equal(redirectCalls,1);
  assert.match(loop.error || '',/Redirect loop/);

  // 6. Run live Draft Re-Audit — 269KB & 618KB MUST pass with zero safety-cap errors!
  const auditReport = await auditExistingAutoSyncDrafts({ liveCheckUrls: true, fetchImpl: mockFetch });
  assert.equal(auditReport.totalDraftsAudited, 2);
  for (const d of auditReport.drafts) {
    assert.equal(d.liveLinkStatus, 200, 'Expected HTTP 200 for ' + d.postId + ', got ' + d.liveLinkStatus + ' / ' + d.liveLinkError);
    assert.equal(
      d.issues.some((iss) => /safety cap/i.test(iss)),
      false,
      '269KB/618KB PDFs must NOT trigger safety cap errors: ' + d.issues.join('; ')
    );
  }

  // Split live checks preserve the full duplicate context without fetching other drafts.
  const beforeAudit = fs.readFileSync(getResolvedDbPath());
  const baseAudit = await auditExistingAutoSyncDrafts({liveCheckUrls:false});
  let checks = 0;
  const single = await auditExistingAutoSyncDrafts({
    liveCheckUrls:true, liveIndex:1, expectedSnapshot:baseAudit.snapshot,
    fetchImpl:async input => { checks++; return mockFetch(input); },
  });
  assert.equal(checks,1);
  assert.equal(single.drafts.length,1);
  assert.deepEqual(single.drafts[0],auditReport.drafts[1]);
  await assert.rejects(auditExistingAutoSyncDrafts({
    liveCheckUrls:true,liveIndex:0,expectedSnapshot:'old',fetchImpl:mockFetch,
  }),/DRAFT_AUDIT_CHANGED/);
  const restricted = await auditExistingAutoSyncDrafts({
    liveCheckUrls:true,liveIndex:0,expectedSnapshot:baseAudit.snapshot,
    fetchImpl:async () => new Response('Forbidden',{status:403}),
  });
  assert.notEqual(restricted.drafts[0].recommendation,'ready_to_publish');
  assert.ok(restricted.drafts[0].issues.some(i=>i.includes('link check failed')));
  assert.deepEqual(fs.readFileSync(getResolvedDbPath()),beforeAudit);

  // 7. Preview Metadata Repair (Strictly Read-Only: db.json SHA-256 unchanged!)
  const dbPath = getResolvedDbPath();
  const dbHashBeforePreview = crypto.createHash('sha256').update(fs.readFileSync(dbPath)).digest('hex');

  const preview = await previewDraftMetadataRepair('draft-618kb-ku', { fetchImpl: mockFetch, useLiveFetch: true });
  assert.equal(preview.officialSupportingEvidence.liveFetchOk, true);
  assert.equal(preview.currentMetadata.lastDate, '18/12/2026');
  assert.equal(preview.proposedMetadata.lastDate, '28/12/2026', 'Preview should propose extended closing date 28/12/2026');
  assert.ok(preview.changedFields.some((c) => c.field === 'lastDate' && c.after === '28/12/2026'));

  const dbHashAfterPreview = crypto.createHash('sha256').update(fs.readFileSync(dbPath)).digest('hex');
  assert.equal(dbHashAfterPreview, dbHashBeforePreview, 'Preview Metadata Repair must NEVER mutate db.json');

  // 8. Admin-Approved Apply Metadata Repair (Creates backup, preserves draft status, records lifecycle event)
  const applied = await applyApprovedDraftMetadataRepair({
    postId: 'draft-618kb-ku',
    approvedMetadata: preview.proposedMetadata,
    actor: 'Test Admin',
  });
  assert.ok(fs.existsSync(applied.backupPath), 'Automatic pre-repair backup file must exist');
  assert.equal(applied.post.publicationStatus, 'draft', 'Repair must strictly keep draft status');
  assert.equal(applied.post.lastDate, '28/12/2026');

  const storedAfter = getCustomSarkariPosts().find((p) => p.id === 'draft-618kb-ku');
  assert.equal(storedAfter?.publicationStatus, 'draft');
  assert.equal(storedAfter?.lastDate, '28/12/2026');

  const events = getDb().draftLifecycleLog || [];
  assert.ok(
    events.some((e) => e.postId === 'draft-618kb-ku' && e.action === 'metadata_repaired'),
    'Expected metadata_repaired lifecycle audit event'
  );
  const circular = {id:'ku-winter',title:'Winter Vacations in Main Campus and Off-site Campuses; Dated: 18-12-2026',
    org:'University of Kashmir', category:'exam_forms',stage:'exam_form',noticeType:'exam_form',
    postDate:'18/12/2026',shortInfo:'Winter vacations', publicationStatus:'draft',
    officialNotificationUrl:'https://www.kashmiruniversity.net/events/11261.pdf',autoSynced:true,
    verification:{verificationStatus:'needs_review'}};
  await commitAutoSyncPostAtomic({mode:'insert', post:circular as any,urlHashes:[],compositeKeys:[]});
  const route = await previewDraftMetadataRepair(circular.id,{useLiveFetch:false});
  assert.equal(route.categoryOnly?.category,'academic_calendar');
  const saved = await applyApprovedDraftMetadataRepair({postId:circular.id,routingOnly:true,
    expectedSnapshot:route.currentMetadata, approvedMetadata:{...route.categoryOnly,lastDate:'31/12/2026',postDate:'10/12/2026'}});
  assert.equal(saved.post.category,'academic_calendar');
  assert.equal(saved.post.publicationStatus,'draft');
  assert.equal(saved.post.postDate,'18/12/2026');
  assert.ok(!saved.post.lastDate);
  assert.ok(!saved.post.verification?.lastVerified);
  assert.ok(fs.existsSync(saved.backupPath));
  await assert.rejects(applyApprovedDraftMetadataRepair({postId:circular.id,routingOnly:true,
    expectedSnapshot:route.currentMetadata,approvedMetadata:route.categoryOnly!}),/changed during verification/);
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
`;
    fs.writeFileSync(runnerFile, runnerCode, 'utf-8');
    execFileSync(process.execPath, ['--import', 'tsx', runnerFile], {
      cwd: repoRoot,
      env: { ...process.env, CSC_DATA_DIR: tmpDataDir },
      stdio: 'pipe',
    });
  } finally {
    fs.rmSync(tmpDataDir, { recursive: true, force: true });
  }
});

console.log(`\nCompleted regression suite: ${passed} checks passed.\n`);
if (process.exitCode && process.exitCode !== 0) {
  process.exit(process.exitCode);
}
