/**
 * Shared Homepage Feed & Deadline Selection Module
 * Used identically by both Server-Side Rendering (src/serverContentRenderer.ts)
 * and Browser Client Rendering (src/components/PortalHomepage.tsx) so the
 * initial HTML and interactive browser Jobs/Updates/Closing Soon lists match 1:1.
 */

import {
  isEducationSarkariItem,
  isPublishedSarkariItem,
  isRecruitmentSarkariItem,
  type SarkariItem,
} from '../data/sarkariMeta';
import { getDeduplicatedSarkariPosts, resolvePostOrg } from '../data/sarkariMigration';
import {
  computeSarkariStatus,
  getActiveClosingDeadlines,
  type ActiveClosingDeadlineItem,
} from './sarkariStatus';
import { isOlderThan12Months } from './postLifecycle';
import {
  classifySarkariNotice,
  isGenuineAdmitCardPost,
  isGenuineResultPost,
  isGenuineAnswerKeyPost,
} from './noticeClassification';

export type HomepageUpdatesTabId = 'jobs' | 'admit_card' | 'results' | 'answer_key' | 'admission';

export interface HomepageFeedBuckets {
  jobs: SarkariItem[];
  admit_card: SarkariItem[];
  results: SarkariItem[];
  answer_key: SarkariItem[];
  admission: SarkariItem[];
}

export interface HomepageFeedData {
  verifiedPosts: SarkariItem[];
  buckets: HomepageFeedBuckets;
  closingSoonDeadlines: ActiveClosingDeadlineItem[];
}

export function isJkPriorityItem(item: SarkariItem): boolean {
  if (item.jkDomicile) return true;
  if (
    item.category === 'govt_schemes' ||
    item.category === 'jkssb' ||
    item.category === 'banking_jobs' ||
    item.category === 'cluster_univ' ||
    item.category === 'admissions' ||
    item.category === 'exam_forms'
  ) {
    return true;
  }
  const haystack = `${item.title} ${item.org || resolvePostOrg(item)} ${item.department || ''} ${item.institution || ''}`.toLowerCase();
  return /jkssb|j&k|jammu|kashmir|srinagar|cluster\s*univ|skuast|jkpsc|jk\s*bank|bopee|jkbose/.test(haystack);
}

export function parseHomepagePostTimestamp(dateStr?: string): number {
  if (!dateStr) return 0;
  const m = String(dateStr).match(/(\d{1,2})[/-](\d{1,2})[/-](\d{4})/);
  if (!m) return 0;
  return Date.UTC(parseInt(m[3], 10), parseInt(m[2], 10) - 1, parseInt(m[1], 10));
}

export function sortByNewestPostDate(a: SarkariItem, b: SarkariItem): number {
  return (
    parseHomepagePostTimestamp(b.postDate || b.documentDate) -
    parseHomepagePostTimestamp(a.postDate || a.documentDate)
  );
}

export function formatShortChipTitle(item: SarkariItem): string {
  const clean = item.title
    .replace(/\b202[4-9]\b/g, '')
    .replace(/\b(Notification|Recruitment|Online Form|Application|Exam Form)\b/gi, '')
    .replace(/\s+/g, ' ')
    .trim();
  const words = clean.split(' ').filter(Boolean);
  if (words.length <= 3) return clean || item.org || resolvePostOrg(item);
  return words.slice(0, 3).join(' ');
}

export function buildHomepageFeedData(
  allPosts: SarkariItem[],
  customNow?: Date
): HomepageFeedData {
  const deduped = getDeduplicatedSarkariPosts(allPosts);

  const metaByItem = new Map<
    SarkariItem,
    { status: ReturnType<typeof computeSarkariStatus>; isJk: number; postTs: number }
  >();

  const verifiedPosts: SarkariItem[] = [];
  for (const item of deduped) {
    if (!isPublishedSarkariItem(item) || item.isCancelled) continue;
    if (isOlderThan12Months(item)) continue;
    const status = computeSarkariStatus(item, customNow);
    if (status.verificationStatus === 'needs_verification') continue;
    metaByItem.set(item, {
      status,
      isJk: isJkPriorityItem(item) ? 1 : 0,
      postTs: parseHomepagePostTimestamp(item.postDate || item.documentDate),
    });
    verifiedPosts.push(item);
  }

  const compareJkFirst = (a: SarkariItem, b: SarkariItem, prioritizeOpen: boolean) => {
    const mA = metaByItem.get(a)!;
    const mB = metaByItem.get(b)!;
    if (mA.isJk !== mB.isJk) return mB.isJk - mA.isJk;

    if (prioritizeOpen && mA.status.canApplyOnline !== mB.status.canApplyOnline) {
      return mA.status.canApplyOnline ? -1 : 1;
    }
    if (mA.status.isUrgentUnder7Days !== mB.status.isUrgentUnder7Days) {
      return mA.status.isUrgentUnder7Days ? -1 : 1;
    }
    return mB.postTs - mA.postTs;
  };

  const jobs: SarkariItem[] = [];
  const admit_card: SarkariItem[] = [];
  const results: SarkariItem[] = [];
  const answer_key: SarkariItem[] = [];
  const admission: SarkariItem[] = [];

  for (const item of verifiedPosts) {
    const cls = classifySarkariNotice(item);
    if (cls.isProcurementOrVendor) continue;

    if (isGenuineAnswerKeyPost(item)) {
      answer_key.push(item);
    } else if (isGenuineResultPost(item)) {
      results.push(item);
    } else if (isGenuineAdmitCardPost(item)) {
      admit_card.push(item);
    } else if (item.category === 'govt_schemes' || item.noticeType === 'scheme' || item.stage === 'scheme') {
      jobs.push(item);
    } else if (cls.recommendedCategory === 'academic_calendar' || cls.recommendedCategory === 'university_notices') {
      continue; // General notices must not fill the admissions tab.
    } else if (isEducationSarkariItem(item)) {
      admission.push(item);
    } else if (isRecruitmentSarkariItem(item)) {
      if (cls.canonicalType === 'recruitment' || cls.canonicalType === 'document_verification') {
        jobs.push(item);
      }
    }
  }

  const buckets: HomepageFeedBuckets = {
    jobs: jobs.sort((a, b) => compareJkFirst(a, b, true)),
    admit_card: admit_card.sort((a, b) => compareJkFirst(a, b, false)),
    results: results.sort((a, b) => compareJkFirst(a, b, false)),
    answer_key: answer_key.sort((a, b) => compareJkFirst(a, b, false)),
    admission: admission.sort((a, b) => compareJkFirst(a, b, true)),
  };

  const closingSoonDeadlines = getActiveClosingDeadlines(deduped, {
    customNow,
    maxDays: 7,
  }).slice(0, 4);

  return {
    verifiedPosts,
    buckets,
    closingSoonDeadlines,
  };
}
