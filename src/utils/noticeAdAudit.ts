import {isPublishedSarkariItem, type SarkariItem} from '../data/sarkariMeta';
import {noticePortal} from '../data/noticePortals';
import {evaluatePostCopyAndWords} from './contentAuditRules';

export function auditText(p: SarkariItem) {
  // Only post-specific material. Do not count template FAQs, links, raw excerpts or duplicated summaries.
  const f = p.formArticle;
  const blocks = f ? [
    ...(f.introParagraphs || []), ...(f.whatIsCbdcParagraphs || []), ...(f.whoShouldFill || []),
    ...(f.requiredDetailsTable || []).flatMap(r => [r.field, r.details]), ...(f.howToFillSteps || []),
    ...(f.importantNoticeLines || []),
  ] : [
    p.summary?.trim() || p.shortInfo, p.eligibility, p.qualification, p.ageLimit, p.ageRelaxationDetails,
    ...(p.howToApply || []), ...(p.documents || p.documentsRequired || []), ...(p.selectionProcess || []),
  ];
  blocks.push(...(p.faq || []).flatMap(row => [row.question, row.answer]));
  const unique = new Map<string,string>();
  for (const block of blocks) {
    if (typeof block !== 'string') continue;
    const clean = block.replace(/<[^>]+>|https?:\/\/\S+/gi, ' ').replace(/\s+/g,' ').trim();
    const key = clean.toLowerCase().replace(/[^\p{L}\p{N}]+/gu,' ').trim();
    if (key && !/^(?:n a|na|not applicable|not available|tba)$/.test(key)) unique.set(key,clean);
  }
  return [...unique.values()].join('\n');
}

function external(value?:string) {
  try {
    const u = new URL(value || '');
    return u.protocol === 'https:' && !u.username && !u.password && u.hostname.includes('.') &&
      !/(^|\.)(cscdost\.com|example\.(com|org|net)|localhost|invalid|test)$|^\d+\./i.test(u.hostname);
  } catch { return false; }
}

export function auditNotice(p:SarkariItem, reviewed = false) {
  const check = evaluatePostCopyAndWords(auditText(p),p.sourceExcerpt);
  const direct = [p.notificationPdfUrl,p.verification?.officialNotificationUrl,p.officialNotificationUrl,
    p.officialUrl,p.verification?.officialApplicationUrl,p.officialApplicationUrl,p.officialLink].find(external);
  const directory = direct ? undefined : noticePortal(p.id);
  const copied = !!check.copiedCheck?.hasExcessiveCopy;
  const review = !!(p.editorialReviewRequired && !reviewed) || copied;
  const holds = [
    !isPublishedSarkariItem(p) && 'Unpublished',
    check.wordCount < 250 && 'Under 250 words',
    !direct && (directory ? 'Authority portal only' : 'Missing source'),
    review && 'Editorial review required',
  ].filter(Boolean) as string[];
  return {wordCount:check.wordCount, copied, review, holds, directory, source:direct || directory};
}

export function activePortalFailure(status:string, failures:number) {
  if (['extracted','ok','central_fallback','login_only','reachable_no_notices','restricted','robots_restricted'].includes(status)) return false;
  return status === 'failing' || status === 'failed' || failures >= 2;
}
