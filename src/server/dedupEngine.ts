import crypto from 'crypto';
import { SARKARI_DATA, type SarkariItem, type NoticeStage } from '../data/sarkariData';
import {
  getCustomSarkariPosts,
  getReviewQueue,
  getAutoSyncUniqueIndex,
  getAutoSyncRuns,
  type AutoSyncUniqueIndex,
} from '../dbServer';
import { extractExamSession, type ExtractedNoticeCandidate } from './pdfExtractor';

export type DedupDecisionType =
  | 'duplicate_skip'
  | 'update_existing'
  | 'publish_new'
  | 'publish_new_stage';

export interface DedupEvaluationResult {
  decision: DedupDecisionType;
  reason: string;
  matchedPostId?: string;
  matchedPost?: SarkariItem;
  relatedParentPostId?: string;
  proposedSlug: string;
  urlHashes: string[];
  compositeKeys: string[];
  /** True when title similarity is moderate (0.75-0.91) with different URL/PDF — saved as draft for review instead of silently discarded */
  manualDedupReviewFlag?: boolean;
  suspectedSimilarPostId?: string;
  suspectedSimilarityScore?: number;
  /** True when the same official URL now serves a different PDF SHA-256 hash (genuine revision/corrigendum) */
  pdfRevisionDetected?: boolean;
  /** True when an identical amendment/update PDF or URL was already recorded across posts, drafts, archive, or review queue */
  isRepeatedAmendment?: boolean;
}

const STOP_WORDS = new Set([
  'the', 'for', 'and', 'with', 'from', 'into', 'this', 'that', 'under', 'regarding',
  'notice', 'notification', 'official', 'online', 'portal', 'india', 'jammu', 'kashmir',
  'pdf', 'download', 'link', 'check', 'here', 'click', 'view', 'details', 'dated',
  'post', 'posts', 'various', 'department', 'government', 'board', 'university',
]);

export function normalizeOfficialUrl(rawUrl?: string): string {
  if (!rawUrl) return '';
  try {
    const u = new URL(rawUrl.trim());
    const host = u.hostname.toLowerCase().replace(/^www\./, '');
    // Strip tracking params while keeping meaningful query params (like notice id)
    const cleanParams = new URLSearchParams();
    for (const [k, v] of Array.from(u.searchParams.entries()).sort((a, b) => a[0].localeCompare(b[0]))) {
      if (/^(utm_|fbclid|gclid|ref|source|_t|ts|timestamp)$/i.test(k)) continue;
      cleanParams.set(k.toLowerCase(), v.trim());
    }
    const qs = cleanParams.toString();
    const pathname = u.pathname.replace(/\/+$/, '').toLowerCase() || '/';
    return `${host}${pathname}${qs ? `?${qs}` : ''}`;
  } catch {
    return String(rawUrl).trim().toLowerCase().replace(/\/+$/, '');
  }
}

export function isSpecificNoticeUrl(rawUrl?: string): boolean {
  if (!rawUrl) return false;
  try {
    const u = new URL(rawUrl.trim());
    return (u.pathname && u.pathname.length > 4 && u.pathname !== '/index.html' && u.pathname !== '/index.php') || u.search.length > 2;
  } catch {
    return false;
  }
}

export function hashNormalizedUrl(rawUrl?: string): string {
  const norm = normalizeOfficialUrl(rawUrl);
  if (!norm || !isSpecificNoticeUrl(rawUrl)) return '';
  return crypto.createHash('sha256').update(norm).digest('hex').slice(0, 24);
}

export function normalizeOrgKey(org?: string): string {
  const s = String(org || '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, ' ')
    .trim();
  if (s.includes('jkssb')) return 'jkssb';
  if (s.includes('ssc nwr')) return 'ssc';
  if (s.includes('staff selection') || s === 'ssc') return 'ssc';
  if (s.includes('upsc') || s.includes('union public service')) return 'upsc';
  if (s.includes('ibps')) return 'ibps';
  if (s.includes('rrb') || s.includes('railway recruitment')) return 'rrb';
  if (s.includes('indian army') || s.includes('joinindianarmy')) return 'army';
  if (s.includes('j k bank') || s.includes('jk bank') || s.includes('jammu and kashmir bank')) return 'jkbank';
  if (s.includes('jkbose')) return 'jkbose';
  if (s.includes('cluster university')) return 'cusrinagar';
  if (s.includes('kashmir university') || s.includes('university of kashmir') || s === 'uok') return 'uok';
  if (s.includes('jammu university') || s.includes('university of jammu') || s.includes('coeju')) return 'ju';
  if (s.includes('ignou')) return 'ignou';
  if (s.includes('nta')) return 'nta';
  return s.replace(/\s+/g, '').slice(0, 24) || 'other';
}

export function normalizeAdvtNo(advt?: string): string {
  if (!advt) return '';
  const raw = String(advt).trim();
  // Prefer canonical CEN NN/YYYY or NN/YYYY / NN of YYYY core identifier when present
  const cenMatch = raw.match(/\bcen\s*(?:no\.?\s*)?0*(\d{1,3})\s*(?:of|\/|\-)\s*(202\d)\b/i);
  if (cenMatch) {
    return `cen${cenMatch[1]}/${cenMatch[2]}`;
  }
  const numYearMatch = raw.match(/\b0*(\d{1,3})\s*(?:of|\/|\-)\s*(202\d)\b/i);
  if (numYearMatch) {
    return `${numYearMatch[1]}/${numYearMatch[2]}`;
  }
  return raw
    .toLowerCase()
    .replace(/\b(?:advt|advertisement|notification|notif|notice|no|number|of)\b/g, '')
    .replace(/[^a-z0-9]+/g, '')
    .trim();
}

export function normalizeStageGroup(stage?: string): string {
  const s = String(stage || 'recruitment').toLowerCase();
  if (s === 'admit_card') return 'admit_card';
  if (s === 'answer_key' || s === 'objection_window') return 'answer_key';
  if (s === 'result' || s === 'grade_card') return 'result';
  if (s === 'document_verification') return 'dv';
  if (s === 'date_sheet' || s === 'examination') return 'exam_schedule';
  if (s === 'exam_form') return 'exam_form';
  if (s === 'admission' || s === 're_registration') return 'admission';
  if (s === 'scheme') return 'scheme';
  if (s === 'correction') return 'correction';
  return 'recruitment';
}

// Job discipline belongs to the title, never infer it from the portal's boilerplate.
export function engineeringBranch(title = ''): string {
  if (!/\b(?:engineers?|engineering|je|ae|aee)\b/i.test(title)) return '';
  const matches = new Set<string>();
  for (const token of title.toLowerCase().match(/\b(?:civil|mechanical|electrical|electronics|telecommunications?|computer|chemical|automobile|instrumentation|environmental|biomedical|structural|aerospace|agricultural)\b/g) || []) {
    matches.add(token.replace(/telecommunications$/, 'telecommunication'));
  }
  return [...matches].sort().join('-');
}

export function buildCompositeKeys(params: {
  org?: string;
  advtNo?: string;
  year?: string;
  session?: string;
  stage?: string;
  rrbRegionTag?: string;
  title?: string;
}): { exactStageKey?: string; baseRecruitmentKey?: string } {
  const baseOrgKey = normalizeOrgKey(params.org);
  const advtKey = normalizeAdvtNo(params.advtNo);
  const yearKey = String(params.year || '').replace(/[^0-9]/g, '').slice(0, 4);
  const sessionKey = String(params.session || '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '')
    .slice(0, 16);
  const stageKey = normalizeStageGroup(params.stage);
  if (!baseOrgKey || !advtKey || advtKey.length < 3) {
    return {};
  }
  // For Regional RRBs: consolidate common national CEN recruitment/schedule notices under shared 'rrb',
  // while preserving region-specific results, provisional panels, DV lists, cut-offs, and RRB Jammu-Srinagar
  // regional notices independently!
  const isRegionSpecificStage =
    stageKey === 'result' ||
    stageKey === 'dv' ||
    (stageKey === 'admit_card' && Boolean(params.rrbRegionTag)) ||
    /\b(panel|cut[\s-]?off|provisional\s*part\s*panel|document\s*verification|dv\s*list|jammu|srinagar)\b/i.test(
      params.title || ''
    );
  const orgKey =
    baseOrgKey === 'rrb' && params.rrbRegionTag && isRegionSpecificStage
      ? `rrb_${params.rrbRegionTag.toLowerCase()}`
      : baseOrgKey;

  const field = engineeringBranch(params.title);
  const scope = field ? '|discipline=' + field : '';
  const baseRecruitmentKey = `${baseOrgKey}|${advtKey}|${yearKey || 'any'}${sessionKey ? `|${sessionKey}` : ''}`;
  const exactStageKey = `${orgKey}|${advtKey}|${yearKey || 'any'}${sessionKey ? `|${sessionKey}` : ''}|${stageKey}`;
  return { exactStageKey: exactStageKey + scope, baseRecruitmentKey: baseRecruitmentKey + scope };
}

function tokenizeTitle(title: string): string[] {
  return String(title || '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, ' ')
    .split(/\s+/)
    .filter((w) => w.length >= 3 && !STOP_WORDS.has(w));
}

function tokenJaccardSimilarity(a: string, b: string): number {
  const setA = new Set(tokenizeTitle(a));
  const setB = new Set(tokenizeTitle(b));
  if (setA.size === 0 || setB.size === 0) return 0;
  let intersection = 0;
  for (const w of setA) {
    if (setB.has(w)) intersection++;
  }
  const union = setA.size + setB.size - intersection;
  return union === 0 ? 0 : intersection / union;
}

function charBigramDice(a: string, b: string): number {
  const norm = (s: string) => s.toLowerCase().replace(/[^a-z0-9]+/g, ' ').trim();
  const s1 = norm(a);
  const s2 = norm(b);
  if (s1.length < 4 || s2.length < 4) return s1 === s2 ? 1 : 0;
  const bigrams = (s: string) => {
    const map = new Map<string, number>();
    for (let i = 0; i < s.length - 1; i++) {
      const bg = s.slice(i, i + 2);
      map.set(bg, (map.get(bg) || 0) + 1);
    }
    return map;
  };
  const m1 = bigrams(s1);
  const m2 = bigrams(s2);
  let overlap = 0;
  for (const [bg, count] of m1.entries()) {
    const other = m2.get(bg) || 0;
    overlap += Math.min(count, other);
  }
  return (2 * overlap) / (s1.length - 1 + (s2.length - 1));
}

export function computeTitleSimilarity(a: string, b: string): number {
  const jaccard = tokenJaccardSimilarity(a, b);
  const dice = charBigramDice(a, b);
  return Number((jaccard * 0.65 + dice * 0.35).toFixed(4));
}

export function generateCanonicalSlug(candidate: Pick<ExtractedNoticeCandidate, 'org' | 'title' | 'stage' | 'examYear' | 'advertisementNo'>): string {
  const orgPrefix = normalizeOrgKey(candidate.org);
  const cleanTitle = candidate.title
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 72)
    .replace(/-+$/, '');

  let base = cleanTitle.startsWith(orgPrefix) ? cleanTitle : `${orgPrefix}-${cleanTitle}`;
  if (candidate.examYear && !base.includes(candidate.examYear)) {
    base = `${base}-${candidate.examYear}`;
  }
  const stageSuffix = normalizeStageGroup(candidate.stage);
  if (
    stageSuffix !== 'recruitment' &&
    !base.includes(stageSuffix.replace('_', '-')) &&
    !base.includes(stageSuffix.replace('_', ''))
  ) {
    base = `${base}-${stageSuffix.replace('_', '-')}`;
  }
  const slug = base.replace(/-+/g, '-').replace(/^-+|-+$/g, '').slice(0, 96);
  const field = engineeringBranch(candidate.title);
  if (!field || slug.split('-').includes(field)) return slug;
  const suffix = field.length > 32 ? crypto.createHash('sha256').update(field).digest('hex').slice(0,16) : field;
  return slug.slice(0,95-suffix.length).replace(/-+$/, '') + '-' + suffix;
}

export interface ReviewQueueFingerprintRecord {
  id: string;
  kind: 'new_draft' | 'update_proposal';
  status: 'pending' | 'approved' | 'dismissed';
  postId?: string;
  pdfSha256?: string;
  /** Read-only correlated hashes/prefixes (stored pdfSha256 + autoSyncRuns + queue ID suffix) */
  resolvedPdfHashes?: string[];
  officialUrl?: string;
}

export interface KnownPdfHashOwner {
  id: string;
  source: 'published' | 'draft' | 'archived' | 'amendment' | 'review_queue' | 'unique_index';
  status?: string;
  post?: SarkariItem;
}

export interface ExistingCorpusSnapshot {
  allPosts: SarkariItem[]; // Includes static SARKARI_DATA + customPosts (published, draft, AND archived!)
  uniqueIndex: AutoSyncUniqueIndex;
  reviewQueueUrls: Set<string>;
  reviewQueuePdfHashes?: Map<string, ReviewQueueFingerprintRecord>;
  reviewQueueByUrlHash?: Map<string, ReviewQueueFingerprintRecord[]>;
  reviewQueueByPostId?: Map<string, ReviewQueueFingerprintRecord[]>;
  allKnownPdfHashes?: Map<string, KnownPdfHashOwner>;
  allKnownPdfHashPrefixes?: Map<string, KnownPdfHashOwner>;
}

function classifyPostStoreBucket(post: SarkariItem): 'published' | 'draft' | 'archived' {
  const pub = String((post as any)?.publicationStatus || '').toLowerCase();
  const st = String(post?.status || '').toLowerCase();
  if (pub === 'archived' || st === 'archived') return 'archived';
  if (pub === 'draft') return 'draft';
  return 'published';
}

function normalizePdfHash(hash?: string): string {
  return String(hash || '').trim().toLowerCase();
}

function extractSha256PrefixFromQueueId(queueId?: string): string | undefined {
  const m = String(queueId || '').trim().match(/^upd_.+_([a-f0-9]{10,64})$/i);
  return m ? m[1].toLowerCase() : undefined;
}

function extractSha256MarkersFromHistory(history?: string[]): string[] {
  if (!Array.isArray(history) || history.length === 0) return [];
  const markers = new Set<string>();
  for (const entry of history) {
    const str = String(entry || '');
    const regex = /\[sha256:([a-f0-9]{10,64})\]/gi;
    let m: RegExpExecArray | null;
    while ((m = regex.exec(str)) !== null) {
      markers.add(m[1].toLowerCase());
    }
  }
  return Array.from(markers);
}

function doesCandidateHashMatchKnown(candHash: string, knownHashOrPrefix?: string): boolean {
  if (!candHash || !knownHashOrPrefix) return false;
  const known = knownHashOrPrefix.trim().toLowerCase();
  if (!known) return false;
  if (known.length >= 64) return candHash === known;
  if (known.length >= 10) return candHash.startsWith(known);
  return false;
}

function collectQueueRecordHashes(rec: ReviewQueueFingerprintRecord): string[] {
  const out = new Set<string>();
  const direct = normalizePdfHash(rec.pdfSha256);
  if (direct) out.add(direct);
  for (const h of rec.resolvedPdfHashes || []) {
    const norm = normalizePdfHash(h);
    if (norm) out.add(norm);
  }
  const idPrefix = extractSha256PrefixFromQueueId(rec.id);
  if (idPrefix) out.add(idPrefix);
  return Array.from(out);
}

/**
 * Loads the complete existing corpus including ALL published posts, drafts, archived posts,
 * pending/approved/dismissed review queue items, stored amendment PDF hashes, historical run-log hashes,
 * and the database uniqueness index — strictly READ-ONLY without mutating stored records.
 */
export function loadFullExistingCorpus(): ExistingCorpusSnapshot {
  const customPosts = (getCustomSarkariPosts() as SarkariItem[]) || [];
  const mergedById = new Map<string, SarkariItem>();
  // Custom posts take precedence over static posts of the same ID
  for (const p of customPosts) {
    if (p?.id) mergedById.set(p.id.toLowerCase(), p);
  }
  for (const p of SARKARI_DATA) {
    if (p?.id && !mergedById.has(p.id.toLowerCase())) {
      mergedById.set(p.id.toLowerCase(), p);
    }
  }

  const allPosts = Array.from(mergedById.values());
  const uniqueIndex = getAutoSyncUniqueIndex();

  const allKnownPdfHashes = new Map<string, KnownPdfHashOwner>();
  const allKnownPdfHashPrefixes = new Map<string, KnownPdfHashOwner>();

  for (const post of allPosts) {
    if (!post?.id) continue;
    const bucket = classifyPostStoreBucket(post);
    const primaryHash = normalizePdfHash((post as any)?.pdfSha256 || (post as any)?.autoSyncMeta?.pdfSha256);
    if (primaryHash && !allKnownPdfHashes.has(primaryHash)) {
      allKnownPdfHashes.set(primaryHash, { id: post.id, source: bucket, status: bucket, post });
    }
    const amendHashes: string[] = Array.isArray(post.verification?.amendmentPdfHashes)
      ? post.verification!.amendmentPdfHashes!
      : [];
    for (const ah of amendHashes) {
      const cleanAh = normalizePdfHash(ah);
      if (cleanAh && !allKnownPdfHashes.has(cleanAh)) {
        allKnownPdfHashes.set(cleanAh, { id: post.id, source: 'amendment', status: bucket, post });
      }
    }
    for (const marker of extractSha256MarkersFromHistory(post.verification?.correctionHistory)) {
      const owner: KnownPdfHashOwner = { id: post.id, source: 'amendment', status: bucket, post };
      if (marker.length >= 64) {
        if (!allKnownPdfHashes.has(marker)) allKnownPdfHashes.set(marker, owner);
      } else {
        const prefixKey = marker.slice(0, 12);
        if (!allKnownPdfHashPrefixes.has(prefixKey)) {
          allKnownPdfHashPrefixes.set(prefixKey, owner);
        }
      }
    }
  }

  // Read-only correlation from historical non-dry-run Auto-Sync run logs so legacy reviewQueue
  // entries lacking `pdfSha256` (e.g. an earlier 8 PM queue entry) still match their SHA-256 cleanly!
  const runDraftHashesByPostAndUrl = new Map<string, Set<string>>();
  const runDraftHashesByUrlHash = new Map<string, Set<string>>();
  const runDraftHashesByPostId = new Map<string, Set<string>>();
  const runAllHashesByUrlHash = new Map<string, Set<string>>();

  const addToSetMap = (map: Map<string, Set<string>>, key: string, val: string) => {
    if (!key || !val) return;
    let set = map.get(key);
    if (!set) {
      set = new Set<string>();
      map.set(key, set);
    }
    set.add(val);
  };

  for (const run of getAutoSyncRuns(50)) {
    if (!run || run.dryRun) continue;
    for (const item of run.draftItems || []) {
      if (!item || item.dryRunSimulated) continue;
      const hash = normalizePdfHash(item.pdfSha256);
      if (!hash) continue;
      const uHash = hashNormalizedUrl(item.officialUrl);
      const pKey = String(item.postId || '').trim().toLowerCase();
      if (pKey && uHash) addToSetMap(runDraftHashesByPostAndUrl, `${pKey}|${uHash}`, hash);
      if (uHash) {
        addToSetMap(runDraftHashesByUrlHash, uHash, hash);
        addToSetMap(runAllHashesByUrlHash, uHash, hash);
      }
      if (pKey) addToSetMap(runDraftHashesByPostId, pKey, hash);
    }
    for (const item of [...(run.updatedItems || []), ...(run.publishedItems || [])]) {
      if (!item || item.dryRunSimulated) continue;
      const hash = normalizePdfHash(item.pdfSha256);
      if (!hash) continue;
      const uHash = hashNormalizedUrl(item.officialUrl);
      if (uHash) addToSetMap(runAllHashesByUrlHash, uHash, hash);
    }
  }

  // Track ALL review queue entries (pending, approved, AND dismissed) by both URL hash and postId
  // so unchanged PDFs (e.g. Kashmir University 11254.pdf) are NEVER queued repeatedly across runs,
  // while genuinely new revisions (different SHA-256) CAN be queued alongside older pending drafts!
  const reviewQueueUrls = new Set<string>();
  const reviewQueuePdfHashes = new Map<string, ReviewQueueFingerprintRecord>();
  const reviewQueueByUrlHash = new Map<string, ReviewQueueFingerprintRecord[]>();
  const reviewQueueByPostId = new Map<string, ReviewQueueFingerprintRecord[]>();

  for (const q of getReviewQueue()) {
    if (!q || !q.id) continue;
    const urlStr = q.officialNotificationUrl || q.sourceUrl || '';
    const h = hashNormalizedUrl(urlStr);
    const postKey = String(q.postId || '').trim().toLowerCase();
    const qPdfHash = normalizePdfHash(q.pdfSha256) || undefined;
    const resolvedSet = new Set<string>();
    if (qPdfHash) resolvedSet.add(qPdfHash);

    // Legacy record correlation (strictly read-only): recover hash from prior run logs or queue ID
    if (!qPdfHash) {
      const candidatesFromRun =
        (postKey && h ? runDraftHashesByPostAndUrl.get(`${postKey}|${h}`) : undefined) ||
        (h ? runDraftHashesByUrlHash.get(h) : undefined) ||
        (postKey ? runDraftHashesByPostId.get(postKey) : undefined) ||
        (h ? runAllHashesByUrlHash.get(h) : undefined);
      if (candidatesFromRun) {
        for (const rh of candidatesFromRun) {
          resolvedSet.add(rh);
        }
      }
      const idPrefix = extractSha256PrefixFromQueueId(q.id);
      if (idPrefix) resolvedSet.add(idPrefix);
    }

    const resolvedPdfHashes = Array.from(resolvedSet);
    const rec: ReviewQueueFingerprintRecord = {
      id: q.id,
      kind: q.kind,
      status: q.status,
      postId: q.postId,
      pdfSha256: qPdfHash,
      resolvedPdfHashes,
      officialUrl: urlStr,
    };

    if (h) {
      reviewQueueUrls.add(h);
      const list = reviewQueueByUrlHash.get(h) || [];
      list.push(rec);
      reviewQueueByUrlHash.set(h, list);
    }
    if (postKey) {
      const list = reviewQueueByPostId.get(postKey) || [];
      list.push(rec);
      reviewQueueByPostId.set(postKey, list);
    }

    const linkedPost = postKey ? mergedById.get(postKey) : undefined;
    for (const resolvedHash of resolvedPdfHashes) {
      if (resolvedHash.length >= 64) {
        if (!reviewQueuePdfHashes.has(resolvedHash)) {
          reviewQueuePdfHashes.set(resolvedHash, rec);
        }
        if (!allKnownPdfHashes.has(resolvedHash)) {
          allKnownPdfHashes.set(resolvedHash, {
            id: q.postId || q.id,
            source: 'review_queue',
            status: `${q.kind}:${q.status}`,
            post: linkedPost,
          });
        }
      } else if (resolvedHash.length >= 10) {
        const prefixKey = resolvedHash.slice(0, 12);
        if (!allKnownPdfHashPrefixes.has(prefixKey)) {
          allKnownPdfHashPrefixes.set(prefixKey, {
            id: q.postId || q.id,
            source: 'review_queue',
            status: `${q.kind}:${q.status}`,
            post: linkedPost,
          });
        }
      }
    }
  }

  for (const [rawHash, ownerId] of Object.entries(uniqueIndex.pdfHashes || {})) {
    const hash = normalizePdfHash(rawHash);
    if (hash && ownerId && !allKnownPdfHashes.has(hash)) {
      allKnownPdfHashes.set(hash, {
        id: ownerId,
        source: 'unique_index',
        post: mergedById.get(ownerId.toLowerCase()),
      });
    }
  }

  return {
    allPosts,
    uniqueIndex,
    reviewQueueUrls,
    reviewQueuePdfHashes,
    reviewQueueByUrlHash,
    reviewQueueByPostId,
    allKnownPdfHashes,
    allKnownPdfHashPrefixes,
  };
}

/**
 * Evaluates an extracted official notice against the ENTIRE database using all 7 matching signals:
 * 1. Exact slug
 * 2. Canonical official notification URL hash
 * 3. Exact PDF binary SHA-256 hash
 * 4. Composite key (org + advertisementNo + examYear + stage)
 * 5. Same recruitment different exam stage -> publish_new_stage (Rule 5)
 * 6. Amendment / Corrigendum / Deadline Extension -> update_existing preserving URL & SEO (Rule 4)
 * 7. Title similarity (Jaccard + bigram Dice) within same org & year & stage -> duplicate_skip
 */
export function evaluateCandidateAgainstDatabase(
  candidate: ExtractedNoticeCandidate,
  corpus: ExistingCorpusSnapshot
): DedupEvaluationResult {
  const proposedSlug = generateCanonicalSlug(candidate);
  const proposedSlugKey = proposedSlug.toLowerCase();

  const notifUrlHash = hashNormalizedUrl(candidate.officialNotificationUrl);
  const urlHashes = [notifUrlHash].filter(Boolean);

  const candSession =
    candidate.examSession ||
    extractExamSession(`${candidate.title} ${candidate.advertisementNo || ''}`);
  const candAdvtNorm = normalizeAdvtNo(candidate.advertisementNo);
  const isUpdateOrExtension =
    Boolean(candidate.isAmendmentOrExtension) ||
    candidate.noticeCategoryLabel === 'Existing Article Update';

  const candidateKeys = buildCompositeKeys({
    org: candidate.org,
    advtNo: candidate.advertisementNo,
    year: candidate.examYear,
    session: candSession,
    stage: candidate.stage,
    rrbRegionTag: candidate.rrbRegionTag,
    title: candidate.title,
  });
  const compositeKeys = candidateKeys.exactStageKey ? [candidateKeys.exactStageKey] : [];

  const postsById = new Map<string, SarkariItem>();
  for (const p of corpus.allPosts) {
    if (p?.id) postsById.set(p.id.toLowerCase(), p);
  }

  const candPdfHash = normalizePdfHash(candidate.pdfSha256);

  const field = engineeringBranch(candidate.title);
  // Missing/contradictory discipline cannot establish an amendment, even at a reused URL.
  const incompatible = (p: SarkariItem) => field !== engineeringBranch(p.title);
  const heldIdentity = (p: SarkariItem): DedupEvaluationResult => ({
    decision: 'publish_new', manualDedupReviewFlag: true, suspectedSimilarPostId: p.id,
    reason: 'Engineering discipline differs or is missing at a shared URL. Review separately.',
    proposedSlug: proposedSlugKey === p.id.toLowerCase()
      ? proposedSlug.slice(0,78) + '-' + crypto.createHash('sha256').update(candidate.title).digest('hex').slice(0,12)
      : proposedSlug,
    urlHashes: [], compositeKeys: [],
  });

  // Unified gate before returning `update_existing`: compares the incoming PDF against BOTH
  // the original/target article (primary hash, amendmentPdfHashes, correctionHistory markers)
  // AND every pending/approved/dismissed revision in reviewQueue (for targetPost OR notifUrlHash).
  const evaluateRevisionAgainstPostAndQueue = (
    targetPost: SarkariItem,
    updateReason: string,
    pdfRevisionDetectedFlag?: boolean
  ): DedupEvaluationResult => {
    if (incompatible(targetPost)) return heldIdentity(targetPost);
    const existingPrimaryHash = normalizePdfHash(
      (targetPost as any)?.pdfSha256 || (targetPost as any)?.autoSyncMeta?.pdfSha256
    );
    const existingAmendHashes = (targetPost.verification?.amendmentPdfHashes || [])
      .map((h) => normalizePdfHash(h))
      .filter(Boolean);
    const historyHashMarkers = extractSha256MarkersFromHistory(targetPost.verification?.correctionHistory);

    // 1. Check original article primary hash, recorded amendment hashes, and correctionHistory SHA-256 prefixes
    if (candPdfHash) {
      if (existingPrimaryHash && doesCandidateHashMatchKnown(candPdfHash, existingPrimaryHash)) {
        return {
          decision: 'duplicate_skip',
          reason: `Identical PDF SHA-256 (${candPdfHash.slice(0, 12)}…) matches original article "${targetPost.id}" — skipping unchanged notice/amendment`,
          matchedPostId: targetPost.id,
          matchedPost: targetPost,
          proposedSlug,
          urlHashes,
          compositeKeys,
          isRepeatedAmendment: true,
        };
      }
      if (existingAmendHashes.some((ah) => doesCandidateHashMatchKnown(candPdfHash, ah))) {
        return {
          decision: 'duplicate_skip',
          reason: `Identical PDF SHA-256 (${candPdfHash.slice(0, 12)}…) already recorded in amendmentPdfHashes on "${targetPost.id}" — skipping repeated amendment`,
          matchedPostId: targetPost.id,
          matchedPost: targetPost,
          proposedSlug,
          urlHashes,
          compositeKeys,
          isRepeatedAmendment: true,
        };
      }
      if (historyHashMarkers.some((mh) => doesCandidateHashMatchKnown(candPdfHash, mh))) {
        return {
          decision: 'duplicate_skip',
          reason: `Identical PDF SHA-256 (${candPdfHash.slice(0, 12)}…) already recorded in correctionHistory on "${targetPost.id}" — skipping repeated amendment`,
          matchedPostId: targetPost.id,
          matchedPost: targetPost,
          proposedSlug,
          urlHashes,
          compositeKeys,
          isRepeatedAmendment: true,
        };
      }
    }

    // 2. Check ALL pending / approved / dismissed review queue revisions linked to targetPost OR notifUrlHash
    const relatedRecordsMap = new Map<string, ReviewQueueFingerprintRecord>();
    for (const r of corpus.reviewQueueByPostId?.get(targetPost.id.toLowerCase()) || []) {
      relatedRecordsMap.set(r.id, r);
    }
    if (notifUrlHash) {
      for (const r of corpus.reviewQueueByUrlHash?.get(notifUrlHash) || []) {
        relatedRecordsMap.set(r.id, r);
      }
    }

    for (const rec of relatedRecordsMap.values()) {
      const recHashes = collectQueueRecordHashes(rec);
      if (candPdfHash && recHashes.some((rh) => doesCandidateHashMatchKnown(candPdfHash, rh))) {
        return {
          decision: 'duplicate_skip',
          reason: `Identical PDF SHA-256 (${candPdfHash.slice(0, 12)}…) already ${rec.status} in review queue "${rec.id}" (${rec.kind}) for "${targetPost.id}" — skipping repeated revision`,
          matchedPostId: targetPost.id,
          matchedPost: targetPost,
          proposedSlug,
          urlHashes,
          compositeKeys,
          isRepeatedAmendment: true,
        };
      }
      const recUrlHash = hashNormalizedUrl(rec.officialUrl);
      const sameUrl = Boolean(notifUrlHash && recUrlHash && notifUrlHash === recUrlHash);
      // If a legacy pending queue item has NO resolvable hash anywhere for this exact URL, do not re-queue!
      if (rec.status === 'pending' && sameUrl && recHashes.length === 0) {
        return {
          decision: 'duplicate_skip',
          reason: `Legacy pending revision "${rec.id}" already awaiting review at identical URL for "${targetPost.id}" — skipping repeated queue entry`,
          matchedPostId: targetPost.id,
          matchedPost: targetPost,
          proposedSlug,
          urlHashes,
          compositeKeys,
          isRepeatedAmendment: true,
        };
      }
      // Without an incoming binary PDF hash, any active/dismissed queue record at the same URL is unchanged
      if (!candPdfHash && sameUrl) {
        return {
          decision: 'duplicate_skip',
          reason: `Official URL already present in review queue "${rec.id}" (${rec.kind}:${rec.status}) with no binary PDF revision hash`,
          matchedPostId: targetPost.id,
          matchedPost: targetPost,
          proposedSlug,
          urlHashes,
          compositeKeys,
          isRepeatedAmendment: true,
        };
      }
    }

    const isRevision =
      typeof pdfRevisionDetectedFlag === 'boolean'
        ? pdfRevisionDetectedFlag
        : Boolean(candPdfHash && existingPrimaryHash && existingPrimaryHash !== candPdfHash);

    return {
      decision: 'update_existing',
      reason: updateReason,
      matchedPostId: targetPost.id,
      matchedPost: targetPost,
      proposedSlug: targetPost.id,
      urlHashes,
      compositeKeys,
      ...(isRevision ? { pdfRevisionDetected: true } : {}),
    };
  };

  // Signal 1: Exact PDF SHA-256 hash (or recorded 12-char SHA-256 prefix) match across ALL stores
  // (unique index, published posts, existing drafts, archived records, amendment history, AND pending/approved/dismissed review queue!)
  // Prevents reprocessing an identical unchanged PDF (e.g. Kashmir University 11254.pdf) even as an amendment!
  if (candPdfHash) {
    const indexedOwnerId = corpus.uniqueIndex.pdfHashes[candPdfHash];
    const rqOwner = corpus.reviewQueuePdfHashes?.get(candPdfHash);
    const knownOwner = corpus.allKnownPdfHashes?.get(candPdfHash);
    const prefixOwner = corpus.allKnownPdfHashPrefixes?.get(candPdfHash.slice(0, 12));

    if (indexedOwnerId) {
      const matchedPost = postsById.get(indexedOwnerId.toLowerCase());
      return {
        decision: 'duplicate_skip',
        reason: `Identical PDF SHA-256 hash (${candPdfHash.slice(0, 12)}…) matches indexed post "${indexedOwnerId}" — skipping unchanged notice/amendment`,
        matchedPostId: indexedOwnerId,
        matchedPost,
        proposedSlug,
        urlHashes,
        compositeKeys,
        isRepeatedAmendment: isUpdateOrExtension,
      };
    }

    if (rqOwner) {
      const matchedPost = rqOwner.postId ? postsById.get(rqOwner.postId.toLowerCase()) : undefined;
      return {
        decision: 'duplicate_skip',
        reason: `Identical PDF SHA-256 hash (${candPdfHash.slice(0, 12)}…) already exists in review queue "${rqOwner.id}" (${rqOwner.kind}:${rqOwner.status}) — skipping repeated amendment/draft`,
        matchedPostId: rqOwner.postId || rqOwner.id,
        matchedPost,
        proposedSlug,
        urlHashes,
        compositeKeys,
        isRepeatedAmendment: rqOwner.kind === 'update_proposal' || isUpdateOrExtension,
      };
    }

    if (knownOwner) {
      const matchedPost = knownOwner.post || postsById.get(knownOwner.id.toLowerCase());
      return {
        decision: 'duplicate_skip',
        reason: `Identical PDF SHA-256 hash (${candPdfHash.slice(0, 12)}…) already recorded in ${knownOwner.source} record "${knownOwner.id}" — skipping unchanged PDF`,
        matchedPostId: knownOwner.id,
        matchedPost,
        proposedSlug,
        urlHashes,
        compositeKeys,
        isRepeatedAmendment: knownOwner.source === 'amendment' || isUpdateOrExtension,
      };
    }

    if (prefixOwner) {
      const matchedPost = prefixOwner.post || postsById.get(prefixOwner.id.toLowerCase());
      return {
        decision: 'duplicate_skip',
        reason: `Identical PDF SHA-256 prefix (${candPdfHash.slice(0, 12)}…) already recorded in ${prefixOwner.source} record "${prefixOwner.id}" — skipping unchanged revision`,
        matchedPostId: prefixOwner.id,
        matchedPost,
        proposedSlug,
        urlHashes,
        compositeKeys,
        isRepeatedAmendment: true,
      };
    }
  }

  // Signal 2: Exact canonical official notice URL hash match in unique index
  // If the URL matches an existing post BUT a new, DIFFERENT PDF SHA-256 binary is served
  // at that URL (and not already seen in Signal 1 or pending/dismissed review queue), detect a genuine revision!
  if (notifUrlHash && corpus.uniqueIndex.urlHashes[notifUrlHash]) {
    const existingId = corpus.uniqueIndex.urlHashes[notifUrlHash];
    const matchedPost = postsById.get(existingId.toLowerCase());
    const existingPdfHash = normalizePdfHash(
      (matchedPost as any)?.pdfSha256 || (matchedPost as any)?.autoSyncMeta?.pdfSha256
    );
    const existingAmendHashes = (matchedPost?.verification?.amendmentPdfHashes || [])
      .map((h) => normalizePdfHash(h))
      .filter(Boolean);
    if (
      matchedPost &&
      candPdfHash &&
      existingPdfHash &&
      existingPdfHash !== candPdfHash &&
      !existingAmendHashes.includes(candPdfHash)
    ) {
      return evaluateRevisionAgainstPostAndQueue(
        matchedPost,
        `Genuine PDF revision detected at existing official URL for "${existingId}" (SHA-256 ${existingPdfHash.slice(0, 10)}… -> ${candPdfHash.slice(0, 10)}…) — updating existing article`,
        true
      );
    }
    return {
      decision: 'duplicate_skip',
      reason: `Exact official notification URL already indexed for post "${existingId}" with unchanged PDF`,
      matchedPostId: existingId,
      matchedPost,
      proposedSlug,
      urlHashes,
      compositeKeys,
      isRepeatedAmendment: isUpdateOrExtension,
    };
  }

  // Signal 3: Exact composite key (org + advtNo + year + session + stage) match in unique index
  if (candidateKeys.exactStageKey && corpus.uniqueIndex.compositeKeys[candidateKeys.exactStageKey] && !isUpdateOrExtension) {
    const existingId = corpus.uniqueIndex.compositeKeys[candidateKeys.exactStageKey];
    return {
      decision: 'duplicate_skip',
      reason: `Composite key (${candidateKeys.exactStageKey}) already exists for post "${existingId}"`,
      matchedPostId: existingId,
      matchedPost: postsById.get(existingId.toLowerCase()),
      proposedSlug,
      urlHashes,
      compositeKeys,
    };
  }

  const candOrg = normalizeOrgKey(candidate.org);
  const candStage = normalizeStageGroup(candidate.stage);
  const candNormUrl = normalizeOfficialUrl(candidate.officialNotificationUrl);
  const candHasSpecificUrl = isSpecificNoticeUrl(candidate.officialNotificationUrl);

  // Signal 3b: Existing / pending / approved / dismissed URL match in Staff Review Queue
  // Checks ALL revisions queued for this URL (multi-revision aware) and only passes through
  // if the incoming PDF SHA-256 is genuinely DIFFERENT from every known pending/approved/dismissed/article hash!
  if (candHasSpecificUrl && notifUrlHash && (corpus.reviewQueueUrls.has(notifUrlHash) || corpus.reviewQueueByUrlHash?.has(notifUrlHash))) {
    const rqList = corpus.reviewQueueByUrlHash?.get(notifUrlHash) || [];
    for (const rqRec of rqList) {
      const rqHashes = collectQueueRecordHashes(rqRec);
      if (candPdfHash && rqHashes.some((rh) => doesCandidateHashMatchKnown(candPdfHash, rh))) {
        const matchedPost = rqRec.postId ? postsById.get(rqRec.postId.toLowerCase()) : undefined;
        return {
          decision: 'duplicate_skip',
          reason: `Identical PDF SHA-256 (${candPdfHash.slice(0, 12)}…) already ${rqRec.status} in review queue "${rqRec.id}" (${rqRec.kind}) — skipping repeated revision`,
          matchedPostId: rqRec.postId || rqRec.id,
          matchedPost,
          proposedSlug,
          urlHashes,
          compositeKeys,
          isRepeatedAmendment: rqRec.kind === 'update_proposal' || isUpdateOrExtension,
        };
      }
      if (rqRec.status === 'pending' && rqHashes.length === 0) {
        const matchedPost = rqRec.postId ? postsById.get(rqRec.postId.toLowerCase()) : undefined;
        return {
          decision: 'duplicate_skip',
          reason: `Official notification URL already awaiting review in pending queue entry "${rqRec.id}" (${rqRec.kind}) — skipping repeated queue entry`,
          matchedPostId: rqRec.postId || rqRec.id,
          matchedPost,
          proposedSlug,
          urlHashes,
          compositeKeys,
          isRepeatedAmendment: rqRec.kind === 'update_proposal' || isUpdateOrExtension,
        };
      }
    }

    if (!candPdfHash || rqList.length === 0) {
      const firstRec = rqList[0];
      return {
        decision: 'duplicate_skip',
        reason: firstRec
          ? `Official notification URL already present in review queue "${firstRec.id}" (${firstRec.kind}:${firstRec.status}) with unchanged PDF`
          : 'Official notification URL already exists in pending Draft / Staff Review Queue',
        matchedPostId: firstRec?.postId || firstRec?.id,
        proposedSlug,
        urlHashes,
        compositeKeys,
        isRepeatedAmendment: firstRec?.kind === 'update_proposal' || isUpdateOrExtension,
      };
    }

    // All existing queue entries at this URL had DIFFERENT resolved hashes — check linked parent post
    const targetPost = rqList
      .map((r) => (r.postId ? postsById.get(r.postId.toLowerCase()) : undefined))
      .find(Boolean);
    if (targetPost) {
      const priorHashSample = collectQueueRecordHashes(rqList[0])[0] || 'prior-rev';
      return evaluateRevisionAgainstPostAndQueue(
        targetPost,
        `Genuine PDF revision detected at queued official URL for "${targetPost.id}" (SHA-256 ${priorHashSample.slice(0, 10)}… -> ${candPdfHash.slice(0, 10)}…)`,
        true
      );
    }
  }

  let bestAmendmentTarget: { post: SarkariItem; score: number; reason: string } | null = null;
  let relatedParentPost: SarkariItem | undefined;
  let suspectedSimilarMatch: { post: SarkariItem; score: number } | undefined;

  for (const post of corpus.allPosts) {
    if (!post?.id) continue;

    if (incompatible(post)) {
      if (post.id.toLowerCase() === proposedSlugKey) return heldIdentity(post);
      continue;
    }

    // 1. Exact slug check across ALL posts (including drafts & archived)
    if (post.id.toLowerCase() === proposedSlugKey) {
      if (isUpdateOrExtension) {
        bestAmendmentTarget = { post, score: 1, reason: `Exact slug match for amendment/extension (${post.id})` };
        break;
      }
      return {
        decision: 'duplicate_skip',
        reason: `Exact slug match with existing post "${post.id}" (${post.publicationStatus || 'published'})`,
        matchedPostId: post.id,
        matchedPost: post,
        proposedSlug,
        urlHashes,
        compositeKeys,
      };
    }

    // 2. Stored PDF hash check on existing post metadata, amendment hashes, & correctionHistory
    const existingPdfHash = normalizePdfHash((post as any)?.pdfSha256 || (post as any)?.autoSyncMeta?.pdfSha256);
    const existingAmendHashes = (post.verification?.amendmentPdfHashes || [])
      .map((h) => normalizePdfHash(h))
      .filter(Boolean);
    const historyHashMarkers = extractSha256MarkersFromHistory(post.verification?.correctionHistory);
    if (
      candPdfHash &&
      ((existingPdfHash && doesCandidateHashMatchKnown(candPdfHash, existingPdfHash)) ||
        existingAmendHashes.some((ah) => doesCandidateHashMatchKnown(candPdfHash, ah)) ||
        historyHashMarkers.some((mh) => doesCandidateHashMatchKnown(candPdfHash, mh)))
    ) {
      return {
        decision: 'duplicate_skip',
        reason: `Identical PDF SHA-256 hash matches existing ${classifyPostStoreBucket(post)} post "${post.id}" — skipping unchanged notice/amendment`,
        matchedPostId: post.id,
        matchedPost: post,
        proposedSlug,
        urlHashes,
        compositeKeys,
        isRepeatedAmendment:
          isUpdateOrExtension ||
          existingAmendHashes.includes(candPdfHash) ||
          historyHashMarkers.some((mh) => doesCandidateHashMatchKnown(candPdfHash, mh)),
      };
    }

    // 3. Exact official notification URL match across ALL posts & amendment URLs
    if (candHasSpecificUrl && candNormUrl) {
      const postUrls = [
        post.officialNotificationUrl,
        post.notificationPdfUrl,
        post.officialLink,
        ...(post.verification?.amendmentUrls || []),
      ]
        .filter(Boolean)
        .map((u) => normalizeOfficialUrl(u));

      if (postUrls.includes(candNormUrl)) {
        // Detect changed PDF binary served at the exact same official URL (genuine revision),
        // strictly checking all pending/approved/dismissed queue items too!
        if (
          candPdfHash &&
          existingPdfHash &&
          existingPdfHash !== candPdfHash &&
          !existingAmendHashes.includes(candPdfHash)
        ) {
          return evaluateRevisionAgainstPostAndQueue(
            post,
            `Genuine PDF revision detected at existing official URL for "${post.id}" (SHA-256 ${existingPdfHash.slice(0, 10)}… -> ${candPdfHash.slice(0, 10)}…)`,
            true
          );
        }
        return {
          decision: 'duplicate_skip',
          reason: `Official notification URL already present on existing ${classifyPostStoreBucket(post)} post "${post.id}"`,
          matchedPostId: post.id,
          matchedPost: post,
          proposedSlug,
          urlHashes,
          compositeKeys,
          isRepeatedAmendment: isUpdateOrExtension,
        };
      }
    }

    const postOrg = normalizeOrgKey(post.org || post.institution || post.department || post.category);
    const postStage = normalizeStageGroup(post.stage || post.noticeType || post.category);
    const postYear =
      post.recruitmentYear ||
      post.title?.match(/\b(202[4-9]|2030)\b/)?.[1] ||
      post.postDate?.match(/\b(202[4-9]|2030)\b/)?.[1];
    const postSession =
      (post as any).examSession ||
      extractExamSession(`${post.title || ''} ${post.advertisementNo || ''}`);
    const postAdvtNorm = normalizeAdvtNo(post.advertisementNo || post.verification?.advertisementNo);

    const postKeys = buildCompositeKeys({
      org: postOrg,
      advtNo: post.advertisementNo || post.verification?.advertisementNo,
      year: postYear,
      session: postSession,
      stage: postStage,
      rrbRegionTag: (post as any).rrbRegionTag,
      title: post.title,
    });

    // 4. Composite key comparison: same org + advtNo + year + session
    if (
      candidateKeys.baseRecruitmentKey &&
      postKeys.baseRecruitmentKey &&
      candidateKeys.baseRecruitmentKey === postKeys.baseRecruitmentKey
    ) {
      const sameExactStageKey =
        Boolean(candidateKeys.exactStageKey) &&
        candidateKeys.exactStageKey === postKeys.exactStageKey;
      if (candStage === 'answer_key' && postStage !== candStage) {
        if (postStage === 'recruitment') relatedParentPost = post;
        continue;
      }
      if (isUpdateOrExtension && (postStage === candStage || postStage === 'recruitment' || postStage === 'admission')) {
        bestAmendmentTarget = {
          post,
          score: 0.98,
          reason: `Corrigendum/extension matched existing ${postOrg.toUpperCase()} Advt (${post.advertisementNo}) post "${post.id}"`,
        };
        break;
      }
      if (postStage === candStage && sameExactStageKey) {
        return {
          decision: 'duplicate_skip',
          reason: `Same org + Advt No (${candidate.advertisementNo}) + year (${candidate.examYear || 'any'}) + stage (${candStage}) matches "${post.id}"`,
          matchedPostId: post.id,
          matchedPost: post,
          proposedSlug,
          urlHashes,
          compositeKeys,
        };
      } else if (postStage !== candStage) {
        // Rule 5: Genuinely new examination stage for an existing recruitment (e.g. Admit Card / Result / Answer Key / DV)
        relatedParentPost = post;
      }
    }

    // 5. Phase 6 multi-signal title similarity check:
    // NEVER automatically discard solely on 78% title similarity when URLs/PDFs/AdvtNos/sessions differ!
    const sim = computeTitleSimilarity(candidate.title, post.title || '');
    const sameOrg = candOrg === postOrg || candOrg === 'other' || postOrg === 'other';
    const sameYear = !candidate.examYear || !postYear || candidate.examYear === postYear;
    const sameSession = !candSession || !postSession || candSession === postSession;
    const sameRegion =
      !candidate.rrbRegionTag ||
      !(post as any).rrbRegionTag ||
      candidate.rrbRegionTag === (post as any).rrbRegionTag;
    const conflictingAdvtNumbers =
      Boolean(candAdvtNorm) && Boolean(postAdvtNorm) && candAdvtNorm !== postAdvtNorm;

    // Answer keys at different URLs cannot amend a different stage by title similarity alone.
    if (candStage === 'answer_key' && isUpdateOrExtension && sim >= 0.55 && sameOrg &&
        (postStage !== candStage || !candAdvtNorm || !field)) {
      if (!suspectedSimilarMatch || sim > suspectedSimilarMatch.score) suspectedSimilarMatch = {post, score: sim};
      continue;
    }
    if (isUpdateOrExtension && sameOrg && sameYear && sameSession && !conflictingAdvtNumbers && sim >= 0.55) {
      if (!bestAmendmentTarget || sim > bestAmendmentTarget.score) {
        bestAmendmentTarget = {
          post,
          score: sim,
          reason: `Deadline extension/corrigendum matched existing post "${post.id}" (title similarity ${(sim * 100).toFixed(0)}%)`,
        };
      }
      continue;
    }

    if (conflictingAdvtNumbers) {
      // Distinct official advertisement / notification numbers are NEVER duplicates!
      continue;
    }

    // Strict auto-skip requires >= 92% title similarity + matching org, year, session, region, and stage
    if (sameOrg && sameYear && sameSession && sameRegion && postStage === candStage && sim >= 0.92) {
      return {
        decision: 'duplicate_skip',
        reason: `Near-identical notice (${(sim * 100).toFixed(0)}% similarity) with matching org/year/session/stage against "${post.id}"`,
        matchedPostId: post.id,
        matchedPost: post,
        proposedSlug,
        urlHashes,
        compositeKeys,
      };
    }

    // Exact / near-exact title duplicates against legacy static articles or drafts (>= 96%)
    if (sim >= 0.96 && sameYear && sameSession && !isUpdateOrExtension) {
      return {
        decision: 'duplicate_skip',
        reason: `Exact/near-identical title (${(sim * 100).toFixed(0)}%) already exists on post "${post.id}" (${post.publicationStatus || 'published'})`,
        matchedPostId: post.id,
        matchedPost: post,
        proposedSlug,
        urlHashes,
        compositeKeys,
      };
    }

    // Moderate similarity (75%-91%) with DIFFERENT URL & DIFFERENT/unmatched PDF:
    // Flag for manual staff draft review instead of silently discarding a potentially distinct notice!
    if (sameOrg && sameYear && sameSession && postStage === candStage && sim >= 0.75 && sim < 0.92) {
      if (!suspectedSimilarMatch || sim > suspectedSimilarMatch.score) {
        suspectedSimilarMatch = { post, score: sim };
      }
    }
  }

  // Rule 4: Update existing article in-place for corrections & deadline extensions while preserving URL & SEO
  // Always verify against BOTH the target article AND all pending/approved/dismissed queue revisions!
  if (bestAmendmentTarget) {
    return evaluateRevisionAgainstPostAndQueue(
      bestAmendmentTarget.post,
      bestAmendmentTarget.reason
    );
  }

  // Rule 5: Publish genuinely new examination stage separately (linked to parent recruitment)
  if (relatedParentPost) {
    return {
      decision: 'publish_new_stage',
      reason: `New exam stage (${candStage}) detected for existing recruitment "${relatedParentPost.id}" — publishing as separate stage article`,
      relatedParentPostId: relatedParentPost.id,
      proposedSlug,
      urlHashes,
      compositeKeys,
      ...(suspectedSimilarMatch
        ? {
            manualDedupReviewFlag: true,
            suspectedSimilarPostId: suspectedSimilarMatch.post.id,
            suspectedSimilarityScore: suspectedSimilarMatch.score,
          }
        : {}),
    };
  }

  return {
    decision: 'publish_new',
    reason: suspectedSimilarMatch
      ? `Unique URL/PDF notice flagged for manual similarity review (${(suspectedSimilarMatch.score * 100).toFixed(0)}% title overlap with "${suspectedSimilarMatch.post.id}")`
      : 'Verified unique notice across all deduplication signals (URL, PDF SHA-256, Advt No., org, year, session, stage, region)',
    proposedSlug,
    urlHashes,
    compositeKeys,
    ...(suspectedSimilarMatch
      ? {
          manualDedupReviewFlag: true,
          suspectedSimilarPostId: suspectedSimilarMatch.post.id,
          suspectedSimilarityScore: suspectedSimilarMatch.score,
        }
      : {}),
  };
}
