import { timing } from '../src/server/publishingV8';
import { SARKARI_DATA } from '../src/data/sarkariData';
// Offline only. Stop writers before applying a reviewed database preview.
// Audit exports are read-only and never treated as database backups.
import fs from 'node:fs';
import { createHash, randomUUID } from 'node:crypto';
import { parseArgs } from 'node:util';
import { classifySarkariNotice } from '../src/utils/noticeClassification';
import { isoDay, istDay, noticeDates } from '../src/server/noticeDates';
const { values } = parseArgs({
  options: {
    input: { type: 'string' },
    apply: { type: 'boolean' },
    reviewed: { type: 'string' },
    'as-of': { type: 'string' },
    offline: { type: 'boolean' },
  },
});
const file = values.input;
if (!file || !fs.lstatSync(file).isFile()) throw Error('Supply --input path/to/db.json or audit JSON');
const bytes = fs.readFileSync(file);
const db = JSON.parse(bytes.toString());
const audit = Array.isArray(db.drafts);
if (!audit && !Array.isArray(db.customPosts)) throw Error('Unknown input schema');
const drafts: any[] = audit ? db.drafts : db.customPosts.filter((d: any) => d?.publicationStatus === 'draft');
const asOf = values['as-of'] || istDay(audit && db.auditedAt ? new Date(db.auditedAt) : new Date());
const identities = new Map<string, number>();
function keys(d: any) {
  const keys: string[] = [];
  if (d.pdfSha256) keys.push('pdf:' + d.pdfSha256);
  try {
    const u = new URL(d.officialNotificationUrl || d.notificationPdfUrl || d.officialUrl || d.officialLink);
    u.hash = '';
    keys.push('url:' + u.href);
  } catch {}
  return keys;
}
if (!audit) for (const item of [...db.customPosts, ...SARKARI_DATA]) {
  if (item) for (const key of keys(item)) identities.set(key, (identities.get(key) || 0) + 1);
}
if (isoDay(asOf) !== asOf) throw Error('Expected --as-of YYYY-MM-DD');
const seen = new Set<string>();
const rows = drafts.map((d) => {
  const id = audit ? d.postId : d.id;
  if (!id || seen.has(id)) throw Error('Missing or duplicate draft ID');
  seen.add(id);
  const category = audit ? d.currentCategory : d.category;
  const label = audit ? d.currentNoticeCategoryLabel : d.noticeCategoryLabel;
  const c = classifySarkariNotice({
    title: d.title,
    org: d.org,
    defaultCategory: category,
    officialNotificationUrl: d.officialNotificationUrl || d.notificationPdfUrl || d.officialUrl,
    sourceExcerpt: d.sourceExcerpt,
    summary: d.summary,
    shortInfo: d.shortInfo,
  });
  const duplicate = d.duplicateOfId || d.isPreCutoffOrUndated || d.recommendation === 'discard_outdated_or_duplicate' ||
    keys(d).some(key => identities.get(key) > 1);
  const excluded = d.isFalsePositive || d.isProcurementNotice || c.isProcurementOrVendor ||
    /(?:<script|Info & Formats|check your exam result)/i.test(d.title);
  const policy = timing({ ...d, stage:c.stage, canonicalType:c.canonicalType }, new Date(asOf));
  const expired = policy.issues.some(x => x.startsWith('Past examination'));
  const routingOnly = c.recommendedCategory === 'academic_calendar' ||
    (c.recommendedCategory === 'university_notices' && /hostel/i.test(d.title));
  const block = excluded || duplicate || expired || (c.isAmbiguous && !routingOnly);
  const dates = noticeDates(d.title, new Date(asOf), d.isImageOnlyPdf ? (d.ocrConfidence ?? 0) : undefined);
  const changes: { draft_id: string; field: string; old_value: unknown; new_value: unknown }[] = [];
  function change(field: string, old: any, value: any) {
    if ((old ?? null) === value || block) return;
    changes.push({ draft_id: id, field, old_value: old ?? null, new_value: value });
    if (!audit) {
      if (value === null) delete d[field];
      else d[field] = value;
    }
  }
  const correction = routingOnly ||
    (category === 'exam_forms' && c.canonicalType === 'recruitment' && /apprentice/i.test(d.title)) ||
    (c.isGenuineResult && /\bshort?listed candidates\b/i.test(d.title));
  if (correction) {
    change('category', category, c.recommendedCategory);
    change('noticeCategoryLabel', label, c.noticeCategoryLabel);
    if (!audit) {
      change('stage', d.stage, c.stage);
      change('noticeType', d.noticeType, c.noticeType);
      change('postType', d.postType, c.postType);
      change('type', d.type, c.structuredType);
      if (routingOnly) change('section', d.section, 'education');
      if (c.recommendedCategory === 'jobs') change('section', d.section, 'jobs');
    }
  }
  const notes = [...(d.issues || []), ...policy.issues];
  if (c.isAmbiguous && c.ambiguityReason) notes.push(c.ambiguityReason);
  return {
    draft_id: id,
    title: d.title,
    disposition: excluded ? 'Excluded' : duplicate ? 'Duplicate or outdated' : expired ? 'Past exam' :
      changes.length ? 'Routing preview' : notes.length || d.recommendation !== 'ready_to_publish'
        ? 'Verify manually' : 'Editorial review',
    source: d.officialNotificationUrl || d.officialUrl,
    classification: block ? null : c.canonicalType,
    deadlineFromTitle: dates,
    changes,
    reviewNotes: notes,
  };
});
const snapshot = createHash('sha256').update(bytes).update(JSON.stringify({ rows, asOf })).digest('hex');
const changed = rows.filter((r) => r.changes.length);
console.log(
  JSON.stringify(
    {
      mode: 'preview',
      input: audit ? 'audit export (read only)' : 'database',
      snapshot,
      asOf,
      auditedAt: db.auditedAt,
      drafts: rows.length,
      changedDrafts: changed.length,
      fields: changed.flatMap((r) => r.changes).length,
      note: 'Routing fields only. No deletions, publications or date changes. Audit exports omit database fields. Preview actual DB before any apply.',
      rows,
    },
    null,
    2,
  ),
);
if (values.apply) {
  if (audit || !values.offline || values.reviewed !== snapshot || asOf !== istDay(new Date()))
    throw Error('Requires offline database, --offline and current --reviewed snapshot');
  if (changed.length) {
    const backup = file + '.v8-' + new Date().toISOString().replace(/:/g, '-') + '.bak.json';
    const tmp = file + '.' + randomUUID() + '.tmp';
    if (!bytes.equals(fs.readFileSync(file))) throw Error('Stale preview');
    fs.writeFileSync(backup, bytes, { flag: 'wx', mode: 0o600, flush: true });
    if (!bytes.equals(fs.readFileSync(backup))) throw Error('Backup verification failed');
    try {
      fs.writeFileSync(tmp, JSON.stringify(db), { flag: 'wx', mode: 0o600, flush: true });
      if (!bytes.equals(fs.readFileSync(file))) throw Error('Concurrent update, aborting');
      fs.renameSync(tmp, file);
      console.error('Applied offline. Backup ' + backup);
    } finally {
      fs.rmSync(tmp, { force: true });
    }
  }
}
