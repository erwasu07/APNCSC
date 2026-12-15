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
import { classifyNoticeStageAndType, type ExtractedNoticeCandidate } from '../src/server/pdfExtractor';
import {
  evaluateCandidateAgainstDatabase,
  hashNormalizedUrl,
  normalizeOfficialUrl,
  type ExistingCorpusSnapshot,
  type DedupEvaluationResult,
} from '../src/server/dedupEngine';
import {
  isFalsePositivePortalLink,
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
    allKnownPdfHashes: new Map(),
  };
}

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
    corpus.reviewQueueByUrlHash!.set(KU_URL_HASH, rqRecord);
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

test('Default publishMode remains draft_only', () => {
  const settings = getAutoSyncSettings();
  assert.equal(settings.publishMode, 'draft_only');
});

console.log(`\nCompleted regression suite: ${passed} checks passed.\n`);
if (process.exitCode && process.exitCode !== 0) {
  process.exit(process.exitCode);
}
