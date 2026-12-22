import { createHash } from 'node:crypto';
import { classifySarkariNotice } from '../utils/noticeClassification';
import { istDay, isoDay, noticeDates } from './noticeDates';
import { timing } from './publishingV8';
import type { DraftAuditFinding } from './dailyAutoUpdater';

type Draft = Record<string, any>;
export type Change = { field:string; before:string|null; after:string|null };
export type Action = { id:string; title:string; kind:'Archive'|'Quarantine'|'Category'|'Restore'; reason:string; changes:Change[] };

export function planRecovery(rows:DraftAuditFinding[], posts:Draft[], now = new Date()) {
  const actions:Action[] = [];
  const byId = new Map(posts.map(post=>[post.id,post]));
  if (byId.size !== posts.length || new Set(rows.map(r=>r.postId)).size !== rows.length)
    throw Error('Duplicate record ID. Resolve before proceeding.');
  for (const row of rows) {
    const post = byId.get(row.postId);
    if (!post || !post.id || post.publicationStatus !== 'draft') throw Error('Draft changed. Refresh the audit.');
    const title = post.title || '';
    const cls = classifySarkariNotice({title, org:post.org, defaultCategory:post.category,
      officialNotificationUrl:row.officialUrl});
    const plan = (kind:Action['kind'],reason:string,fields:Record<string,string|null>) => {
      const changes = Object.entries(fields).filter(([key,value])=>(post[key]??null)!==value)
        .map(([field,after])=>({field,before:post[field]??null,after}));
      if (changes.length) actions.push({id:post.id,title,kind,reason,changes});
    };
    if (post.v9Hold) {
      plan('Restore','Return to review. All validation checks still apply.',{v9Hold:null});
      continue;
    }
    if (row.liveLinkStatus === 'audit_error' || !title) continue;
    if (row.isProcurementNotice || cls.isProcurementOrVendor || row.isFalsePositive) {
      plan('Quarantine',row.isProcurementNotice || cls.isProcurementOrVendor ? 'Procurement or vendor request' : 'Invalid notice or navigation fragment',{v9Hold:'quarantine'});
      continue;
    }
    if (row.duplicateOfId) {
      if (row.recommendation==='discard_outdated_or_duplicate' && /exact official url|identical pdf|duplicate official url/i.test(row.duplicateReason || ''))
        plan('Quarantine','Same source as '+row.duplicateOfId,{v9Hold:'quarantine'});
      continue;
    }
    if (row.isPreCutoffOrUndated || row.recommendation==='merge_into_existing') continue;
    const t = timing({title,canonicalType:cls.canonicalType,stage:cls.stage,verifiedDates:post.verifiedDates},now);
    const explicit = noticeDates(title,now).evidence.filter(x=>x.kind==='exam');
    const printedDates=title.match(/\b(?:20\d\d[-/]\d{1,2}[-/]\d{1,2}|\d{1,2}(?:st|nd|rd|th)?[\s./-]+(?:\d{1,2}|[a-z]{3,9})[ ,./-]+20\d\d)\b/gi)||[];
    if (t.exam && printedDates.length===1 && t.eventDays.length===1 && explicit.length===1 && explicit[0].date<istDay(now) &&
        !/re[- ]?schedul|revis|postpon|cancel|corrigendum|extension|\d{4}\s*(?:to|through|[-–—&,])\s*\d/i.test(title) &&
        (title.match(/\b20\d\d\b/g)||[]).length<=2 &&
        (!post.eventDate || isoDay(post.eventDate)===explicit[0].date)) {
      plan('Archive','Exam date in title has passed · '+explicit[0].date,{v9Hold:'archive'});
      continue;
    }
    if (!row.categoryMismatch || row.suggestedCategory!==cls.recommendedCategory || post.category===cls.recommendedCategory) continue;
    const dest = cls.recommendedCategory;
    const supported = (dest==='results' && cls.isGenuineResult && !cls.isAmbiguous && /short?listed candidates/i.test(title)) ||
      (post.category==='exam_forms' && (
        (dest==='jobs' && cls.stage==='recruitment' && /apprentice/i.test(title)) ||
        (dest==='academic_calendar' && /vacation|holiday|academic calendar/i.test(title)) ||
        (dest==='university_notices' && /hostel/i.test(title))));
    if (supported) plan('Category','Routing fields only. Verify dates and source separately.',{
      category:dest,stage:cls.stage,noticeType:cls.noticeType,noticeCategoryLabel:cls.noticeCategoryLabel,
      type:cls.structuredType,postType:cls.postType,section:['academic_calendar','university_notices'].includes(dest)?'education':'jobs'
    });
  }
  const token = createHash('sha256').update(JSON.stringify([istDay(now),posts,actions])).digest('hex');
  return {token,actions};
}

export function reviewedPosts(plan:ReturnType<typeof planRecovery>,posts:Draft[],request:any) {
  const ids = request?.ids;
  if (request?.approve!==true || request.token!==plan.token || !Array.isArray(ids) || !ids.length ||
      ids.some(id=>typeof id!=='string') || new Set(ids).size!==ids.length) throw Error('Refresh preview and approve your selection.');
  const selected = new Map(plan.actions.filter(a=>ids.includes(a.id)).map(a=>[a.id,a]));
  if(selected.size!==ids.length) throw Error('Invalid or stale selection.');
  return posts.map(post=>{
    const action = selected.get(post.id);
    if (!action) return post;
    if (post.publicationStatus!=='draft') throw Error('Draft changed.');
    const updated = {...post};
    for (const c of action.changes) {
      if ((post[c.field]??null)!==c.before) throw Error('Draft changed.');
      if (c.after===null) delete updated[c.field];
      else updated[c.field]=c.after;
    }
    return updated;
  });
}

// Recover only a single, labelled application date from complete machine-readable text.
export function recoverClosing(text:string, now=new Date()) {
  if (/objection|challenge|hard\s*cop|correction window|extended|fee payment|corrigendum|advertisements?\s+nos?\.?\s*\d+\s*(?:&|and)/i.test(text)) return;
  const matches = [...text.matchAll(/\b(?:applications?(?:\s+forms?)?\s+(?:(?:must|should|may|can)\s+be\s+)?(?:submitted|received|accepted)|apply\s+online)\s+(?:on\s+or\s+before|no\s+later\s+than|until|up\s*to|by)\s*[:–-]?\s*(\d{1,2}(?:st|nd|rd|th)?[\s./-]+(?:\d{1,2}|[a-z]{3,9})[ ,./-]+20\d\d)\b/gi)];
  if (matches.length!==1 || /(?:last date|deadline|closing date|application window|(?:from|between)\s+\d)/i.test(text)) return;
  const iso = isoDay(matches[0][1]);
  if (!iso || iso<istDay(now)) return;
  const remainder=text.slice(matches[0].index!+matches[0][0].length);
  if (/^\s*(?:,|or|and|to|[-–])\s*\d{1,2}[./-]\d/i.test(remainder)) return;
  const dates = noticeDates(text,now);
  if (dates.multiple || dates.evidence.some(x=>['application','submission','other_submission'].includes(x.kind) && x.date!==iso)) return;
  return {value:iso.split('-').reverse().join('/'),snippet:matches[0][0]};
}

export function readerDescription(title:string,org:string,body:string,kind:string) {
  const words = title.toLowerCase().match(/[a-z0-9]{4,}/g) || [];
  const source = new Set(body.toLowerCase().match(/[a-z0-9]{4,}/g));
  if (!org || body.trim().length < 100 || new Set(words.filter(x=>source.has(x))).size<2) return;
  const subject = title.replace(/;?\s*dated\s*:.*/i,'').trim().slice(0,180);
  if (/interview schedule/i.test(title) && /interview/i.test(body))
    return org+' lists interview arrangements for “'+subject+'”. Match your programme and candidate number to the correct entry, then check the reporting time, venue and documents requested before attending.';
  if (kind==='result' && /shortlist|selection list|result/i.test(body))
    return org+' issued “'+subject+'”. Check your identifier against the correct programme and stage. Read the instructions for verification before treating a provisional entry as final.';
  if (kind==='answer_key' && /answer\s*key/i.test(body))
    return 'Use the paper code and question set in “'+subject+'” from '+org+' to compare your answers. Check whether this version is provisional or final before submitting any objection.';
  if (kind==='exam_schedule' && /exam|schedule|date sheet/i.test(body))
    return org+' provides the timetable in “'+subject+'”. Locate your paper and semester, then check the session and reporting instructions against your admit card.';
}
