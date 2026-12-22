import { isoDay, istDay, noticeDates } from './noticeDates';

type Item = {
  title: string;
  stage?: string;
  canonicalType?: string;
  lastDate?: string;
  correctionWindow?: string;
  eventDate?: string;
  verifiedDates?: ReturnType<typeof noticeDates>;
};

export function timing(item: Item, now = new Date()) {
  const today = istDay(now);
  const { title, stage, canonicalType: type } = item;
  const issues: string[] = [];
  const challenge = /\b(?:inviting challenges|objections?|challenge window|tentative answer keys?|provisional answer keys?)\b/i.test(title);
  const exam = ['exam_schedule','exam_centre','exam_city','typing_skill_test','exam_instructions','admit_card'].includes(type)
    || (/\b(?:conduct of|appear(?:ing)? (?:at|in)|rescheduling of)\b.*\bexam(?:ination)?s?\b/i.test(title)
       && !['result','answer_key'].includes(type));
  const registration = /\b(?:re[- ]?)?registration (?:for|form|of|link)|applications? (?:are )?invited|re[- ]?evaluation of answer scripts/i.test(title);
  const requires = challenge || registration || stage === 'correction' ||
    (!exam && !['result','answer_key','syllabus'].includes(type) &&
    ['admission','recruitment','exam_form','re_registration'].includes(stage));
  const eventDays = new Set<string>();
  if (exam) {
    for (const x of [...noticeDates(title, now).evidence, ...(item.verifiedDates?.evidence || [])]) {
      if (x.kind === 'exam' && x.confidence >= 85 && isoDay(x.date)) eventDays.add(x.date);
    }
    // A generic eventDate can be a publication date. Never use it to establish an exam date.
    if (!eventDays.size) issues.push('Verify the examination date against the official schedule');
    if (eventDays.size > 1 || /reschedul|postpon|revised|\d{4}\s*(?:to|through|–)\s*\d/i.test(title))
      issues.push('Verify the complete or revised schedule manually');
    if (eventDays.size && [...eventDays].every(day => day < today))
      issues.push('Past examination date — hold for review (' + [...eventDays].join(', ') + ')');
  }
  const deadline = stage === 'correction' && item.correctionWindow
    ? item.correctionWindow.split(/\s+to\s+/i)[1] : item.lastDate;
  const close = deadline && isoDay(deadline);
  if (challenge) {
    const windows = item.verifiedDates?.evidence.filter(x => x.kind === 'other_submission' &&
      /objection|challenge/i.test(x.snippet) && /deadline|last date|clos(?:ing|es)|until|up to|by\b/i.test(x.snippet)
      && x.confidence >= 85 && isoDay(x.date)) || [];
    if (windows.length !== 1 || windows[0].date < today)
      issues.push('Verify a current objection or challenge deadline');
  } else if (requires && !close) issues.push('Missing verified closing deadline for submission or registration');
  if (deadline && (!close || close < today)) issues.push('Past or invalid deadline — review before publication');
  if (item.verifiedDates?.multiple) issues.push('Multiple submission dates require manual review');
  return { requires, issues, exam, eventDays: [...eventDays] };
}

export function effectiveMode(mode?: string, enabled = process.env.CSC_V8_SELECTIVE_PUBLISH) {
  if (mode === 'paused') return 'paused';
  return mode === 'smart_auto_publish' && enabled === '1' ? 'smart_auto_publish' : 'draft_only';
}

export function verifiedSummary(item: Item, org: string, now: Date) {
  const check = timing(item, now);
  if (check.issues.length) return;
  const day = check.eventDays[0]?.split('-').reverse().join('/');
  switch (item.canonicalType) {
    case 'result':
      return /shor[t]?listed candidates/i.test(item.title)
        ? org + ' has released a shortlist. Match your roll number and programme with the official list. Shortlisting alone does not confirm final selection.'
        : 'Check the result from ' + org + ' using your roll number. Confirm the examination stage and read the instructions for any further verification.';
    case 'answer_key':
      return 'Match the paper and question set with the key from ' + org + ' before comparing answers. Use the version identified in the linked notice.';
    case 'exam_schedule':
    case 'exam_centre':
    case 'exam_instructions':
      if (day) return 'The examination is scheduled for ' + day + '. Check the applicable paper, reporting time and centre in the notice from ' + org + ' before travelling.';
  }
}

// Retain only extraction promises per scan. Different URLs can serve the same document.
export function oncePerScan<T>(cache: Map<string, Promise<T>>, key: string, read: () => Promise<T>) {
  const found = cache.get(key);
  if (found) return found;
  const pending = Promise.resolve().then(read);
  cache.set(key, pending);
  return pending;
}
