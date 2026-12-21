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
const asOf = values['as-of'] || istDay(new Date());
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
    officialNotificationUrl: d.officialUrl,
  });
  const block =
    d.isFalsePositive ||
    d.isProcurementNotice ||
    c.isProcurementOrVendor ||
    c.isAmbiguous ||
    /(?:<script|Info & Formats|check your exam result)/i.test(d.title);
  const exam = ['exam_instructions', 'exam_centre', 'typing_skill_test', 'exam_schedule'].includes(
    c.canonicalType,
  );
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
  const correction =
    exam ||
    ['academic_calendar', 'university_notices'].includes(c.recommendedCategory) ||
    (category === 'exam_forms' && c.canonicalType === 'recruitment' && /apprentice/i.test(d.title));
  if (correction) {
    change('category', category, c.recommendedCategory);
    change('noticeCategoryLabel', label, c.noticeCategoryLabel);
    if (!audit) {
      change('stage', d.stage, c.stage);
      change('noticeType', d.noticeType, c.noticeType);
      change('postType', d.postType, c.postType);
    }
    if (exam && !dates.deadline && !d.verifiedDates?.selected) {
      change('lastDate', d.lastDate, null);
      if (!audit) change('applyEnd', d.applyEnd, null);
    }
  }
  return {
    draft_id: id,
    title: d.title,
    disposition: block ? 'hold for manual review' : changes.length ? 'proposed' : 'no automatic change',
    classification: block ? null : c.canonicalType,
    deadlineFromTitle: dates,
    changes,
    reviewNotes: d.issues || [],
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
      note: 'No publication or deletion. Dates use title evidence only. Missing labels appear as null. Audit exports omit stage, postType, noticeType and applyEnd. Re-preview actual DB before any apply.',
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
    const backup = file + '.v7-' + new Date().toISOString().replace(/:/g, '-') + '.bak.json';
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
