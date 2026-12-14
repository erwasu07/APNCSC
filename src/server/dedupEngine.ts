import crypto from 'crypto';
import { SARKARI_DATA, type SarkariItem, type NoticeStage } from '../data/sarkariData';
import {
  getCustomSarkariPosts,
  getReviewQueue,
  getAutoSyncUniqueIndex,
  type AutoSyncUniqueIndex,
} from '../dbServer';
import type { ExtractedNoticeCandidate } from './pdfExtractor';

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

export function buildCompositeKeys(params: {
  org?: string;
  advtNo?: string;
  year?: string;
  stage?: string;
  rrbRegionTag?: string;
  title?: string;
}): { exactStageKey?: string; baseRecruitmentKey?: string } {
  const baseOrgKey = normalizeOrgKey(params.org);
  const advtKey = normalizeAdvtNo(params.advtNo);
  const yearKey = String(params.year || '').replace(/[^0-9]/g, '').slice(0, 4);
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

  const baseRecruitmentKey = `${baseOrgKey}|${advtKey}|${yearKey || 'any'}`;
  const exactStageKey = `${orgKey}|${advtKey}|${yearKey || 'any'}|${stageKey}`;
  return { exactStageKey, baseRecruitmentKey };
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
  return base.replace(/-+/g, '-').replace(/^-+|-+$/g, '').slice(0, 96);
}

export interface ExistingCorpusSnapshot {
  allPosts: SarkariItem[]; // Includes static SARKARI_DATA + customPosts (published, draft, AND archived!)
  uniqueIndex: AutoSyncUniqueIndex;
  reviewQueueUrls: Set<string>;
}

/**
 * Loads the complete existing corpus including ALL published posts, drafts, archived posts,
 * review queue items, and the database uniqueness index.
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

  const reviewQueueUrls = new Set<string>();
  for (const q of getReviewQueue()) {
    if (!q || q.status === 'dismissed') continue;
    const h = hashNormalizedUrl(q.officialNotificationUrl || q.sourceUrl);
    if (h) reviewQueueUrls.add(h);
  }

  return {
    allPosts: Array.from(mergedById.values()),
    uniqueIndex: getAutoSyncUniqueIndex(),
    reviewQueueUrls,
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

  const candidateKeys = buildCompositeKeys({
    org: candidate.org,
    advtNo: candidate.advertisementNo,
    year: candidate.examYear,
    stage: candidate.stage,
    rrbRegionTag: candidate.rrbRegionTag,
    title: candidate.title,
  });
  const compositeKeys = candidateKeys.exactStageKey ? [candidateKeys.exactStageKey] : [];

  // Signal 1: Exact PDF SHA-256 hash match in unique index
  if (candidate.pdfSha256 && corpus.uniqueIndex.pdfHashes[candidate.pdfSha256]) {
    const existingId = corpus.uniqueIndex.pdfHashes[candidate.pdfSha256];
    return {
      decision: 'duplicate_skip',
      reason: `Exact PDF SHA-256 hash match (${candidate.pdfSha256.slice(0, 12)}…) with existing post "${existingId}"`,
      matchedPostId: existingId,
      proposedSlug,
      urlHashes,
      compositeKeys,
    };
  }

  // Signal 2: Exact canonical official notice URL hash match in unique index
  if (notifUrlHash && corpus.uniqueIndex.urlHashes[notifUrlHash]) {
    const existingId = corpus.uniqueIndex.urlHashes[notifUrlHash];
    return {
      decision: 'duplicate_skip',
      reason: `Exact official notification URL already indexed for post "${existingId}"`,
      matchedPostId: existingId,
      proposedSlug,
      urlHashes,
      compositeKeys,
    };
  }

  // Signal 3: Exact composite key (org + advtNo + year + stage) match in unique index
  if (candidateKeys.exactStageKey && corpus.uniqueIndex.compositeKeys[candidateKeys.exactStageKey] && !candidate.isAmendmentOrExtension) {
    const existingId = corpus.uniqueIndex.compositeKeys[candidateKeys.exactStageKey];
    return {
      decision: 'duplicate_skip',
      reason: `Composite key (${candidateKeys.exactStageKey}) already exists for post "${existingId}"`,
      matchedPostId: existingId,
      proposedSlug,
      urlHashes,
      compositeKeys,
    };
  }

  const candOrg = normalizeOrgKey(candidate.org);
  const candStage = normalizeStageGroup(candidate.stage);
  const candNormUrl = normalizeOfficialUrl(candidate.officialNotificationUrl);
  const candHasSpecificUrl = isSpecificNoticeUrl(candidate.officialNotificationUrl);

  // Signal 3b: Pending / unreviewed draft URL match in Staff Review Queue
  if (candHasSpecificUrl && notifUrlHash && corpus.reviewQueueUrls.has(notifUrlHash)) {
    return {
      decision: 'duplicate_skip',
      reason: 'Official notification URL already exists in pending Draft / Staff Review Queue',
      proposedSlug,
      urlHashes,
      compositeKeys,
    };
  }

  let bestAmendmentTarget: { post: SarkariItem; score: number; reason: string } | null = null;
  let relatedParentPost: SarkariItem | undefined;

  for (const post of corpus.allPosts) {
    if (!post?.id) continue;

    // 1. Exact slug check across ALL posts (including drafts & archived)
    if (post.id.toLowerCase() === proposedSlugKey) {
      if (candidate.isAmendmentOrExtension) {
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

    // 2. Exact official notification URL match across ALL posts & amendment URLs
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
        return {
          decision: 'duplicate_skip',
          reason: `Official notification URL already present on existing post "${post.id}"`,
          matchedPostId: post.id,
          matchedPost: post,
          proposedSlug,
          urlHashes,
          compositeKeys,
        };
      }
    }

    // 3. Stored PDF hash check on existing post metadata
    const existingPdfHash = (post as any).pdfSha256;
    if (candidate.pdfSha256 && existingPdfHash && existingPdfHash === candidate.pdfSha256) {
      return {
        decision: 'duplicate_skip',
        reason: `PDF SHA-256 hash matches existing post "${post.id}"`,
        matchedPostId: post.id,
        matchedPost: post,
        proposedSlug,
        urlHashes,
        compositeKeys,
      };
    }

    const postOrg = normalizeOrgKey(post.org || post.institution || post.department || post.category);
    const postStage = normalizeStageGroup(post.stage || post.noticeType || post.category);
    const postYear =
      post.recruitmentYear ||
      post.title?.match(/\b(202[4-9]|2030)\b/)?.[1] ||
      post.postDate?.match(/\b(202[4-9]|2030)\b/)?.[1];

    const postKeys = buildCompositeKeys({
      org: postOrg,
      advtNo: post.advertisementNo || post.verification?.advertisementNo,
      year: postYear,
      stage: postStage,
      rrbRegionTag: (post as any).rrbRegionTag,
      title: post.title,
    });

    // 4. Composite key comparison: same org + advtNo + year
    if (
      candidateKeys.baseRecruitmentKey &&
      postKeys.baseRecruitmentKey &&
      candidateKeys.baseRecruitmentKey === postKeys.baseRecruitmentKey
    ) {
      const sameExactStageKey =
        Boolean(candidateKeys.exactStageKey) &&
        candidateKeys.exactStageKey === postKeys.exactStageKey;
      if (candidate.isAmendmentOrExtension && (postStage === candStage || postStage === 'recruitment')) {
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

    // 5. Title similarity check (within same org or globally very high similarity)
    const sim = computeTitleSimilarity(candidate.title, post.title || '');
    const sameOrg = candOrg === postOrg || candOrg === 'other' || postOrg === 'other';
    const sameYear = !candidate.examYear || !postYear || candidate.examYear === postYear;

    if (candidate.isAmendmentOrExtension && sameOrg && sameYear && sim >= 0.52) {
      if (!bestAmendmentTarget || sim > bestAmendmentTarget.score) {
        bestAmendmentTarget = {
          post,
          score: sim,
          reason: `Deadline extension/corrigendum matched existing post "${post.id}" (title similarity ${(sim * 100).toFixed(0)}%)`,
        };
      }
      continue;
    }

    if (sameOrg && sameYear && postStage === candStage && sim >= 0.78) {
      return {
        decision: 'duplicate_skip',
        reason: `High title similarity (${(sim * 100).toFixed(0)}%) within same org/year/stage against "${post.id}"`,
        matchedPostId: post.id,
        matchedPost: post,
        proposedSlug,
        urlHashes,
        compositeKeys,
      };
    }

    if (sim >= 0.90 && postStage === candStage) {
      return {
        decision: 'duplicate_skip',
        reason: `Near-identical title (${(sim * 100).toFixed(0)}%) matches existing post "${post.id}" (${post.publicationStatus || 'published'})`,
        matchedPostId: post.id,
        matchedPost: post,
        proposedSlug,
        urlHashes,
        compositeKeys,
      };
    }

    // Catch exact / near-exact title duplicates against legacy static articles or drafts even if inferred stage differs
    if (sim >= 0.94 && !candidate.isAmendmentOrExtension) {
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
  }

  // Rule 4: Update existing article in-place for corrections & deadline extensions while preserving URL & SEO
  if (bestAmendmentTarget) {
    return {
      decision: 'update_existing',
      reason: bestAmendmentTarget.reason,
      matchedPostId: bestAmendmentTarget.post.id,
      matchedPost: bestAmendmentTarget.post,
      proposedSlug: bestAmendmentTarget.post.id,
      urlHashes,
      compositeKeys,
    };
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
    };
  }

  return {
    decision: 'publish_new',
    reason: 'Verified unique notice across all 7 deduplication checks',
    proposedSlug,
    urlHashes,
    compositeKeys,
  };
}
