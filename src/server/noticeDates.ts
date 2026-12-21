// ISO dates are the interchange format. The existing article schema uses DD/MM/YYYY.
export function isoDay(raw: string) {
  const words = raw
    .toLowerCase()
    .replace(/(\d)(st|nd|rd|th)\b/g, '$1')
    .trim()
    .split(/[-.,/\s]+/);
  if (words.length !== 3) return null;
  if (words[0].length === 4) words.reverse();
  const [d, m, y] = words;
  const month = /^\d{1,2}$/.test(m)
    ? +m
    : 'january february march april may june july august september october november december'
        .split(' ')
        .findIndex((s) => s === m || s.slice(0, 3) === m) + 1;
  if (!/^\d{1,2}$/.test(d) || !/^20\d\d$/.test(y) || month < 1 || month > 12) return null;
  const iso = y + '-' + String(month).padStart(2, '0') + '-' + d.padStart(2, '0');
  return new Date(Date.UTC(+y, month - 1, +d)).toISOString().startsWith(iso) ? iso : null;
}
export const istDay = (now: Date) => new Date(+now + 19800000).toISOString().slice(0, 10);
export function noticeDates(text: string, now = new Date(), ocr?: number) {
  const evidence: { kind: string; date: string; confidence: number; snippet: string; upcoming: boolean }[] =
    [];
  const today = istDay(now);
  const score = ocr === undefined ? 95 : Number.isFinite(ocr) ? Math.max(0, Math.min(ocr, 99)) : 0;
  const re =
    /\b(?:20\d\d[-/]\d\d[-/]\d\d|\d{1,2}(?:\s*(?:st|nd|rd|th))?[\s./-]+(?:\d{1,2}|[a-z]{3,9})[ ,./-]+20\d\d)\b/gi;
  let end = 0;
  for (const match of text.slice(0, 50000).matchAll(re)) {
    const label = text
      .slice(Math.max(end, match.index! - 110), match.index)
      .split(/[;\n|]/)
      .pop()!
      .trim();
    end = match.index! + match[0].length;
    const date = isoDay(match[0].replace(/(\d)\s+(st|nd|rd|th)\b/i, '$1$2'));
    if (!date || !label) continue;
    const close =
      /last\s+date|clos(?:es|ing)|deadline|extended\s+(?:to|till|until|up\s*to)|apply\s+(?:latest\s+)?by|submit\s+by|अंतिम तिथि|آخری تاریخ/i.test(
        label,
      );
    const exam =
      /exam(?:ination)?\s+(?:date|to be held|scheduled)|date of (?:the )?(?:written )?exam|(?:to be |being )?held on|scheduled (?:for|on)/i.test(
        label,
      );
    const excluded =
      /\b(?:result|published|publication|issued|uploaded|interview|admit card|date of birth|age as on|as of|as on)\s*(?:on|date)?[:\s-]*$/i.test(
        label,
      );
    if (excluded) continue;
    const kind =
      exam && !/exam(?:ination)?\s+forms?/i.test(label)
        ? 'exam'
        : /hard\s*cop|physical cop|fee payment|payment of fee|objection|challenge|correction/i.test(label)
          ? 'other_submission'
          : close
            ? /submit|submission/i.test(label)
              ? 'submission'
              : 'application'
            : /start date|opening date|applications? (?:open|from)/i.test(label)
              ? 'opening'
              : '';
    if (kind)
      evidence.push({
        kind,
        date,
        snippet: label + ' ' + match[0],
        confidence: score,
        upcoming: date >= today,
      });
  }
  const main = evidence.filter((x) => ['application', 'submission'].includes(x.kind));
  const extended = main.filter((x) => /extended/i.test(x.snippet));
  const choices =
    extended.length && !/advertisement.{0,30}\d+\s*(?:&|and)\s*\d+/i.test(text) ? extended : main;
  const distinct = new Set(choices.map((x) => x.date));
  const selected = score >= 85 && distinct.size === 1 && choices[0]?.upcoming ? choices[0] : null;
  return {
    status: selected ? 'verified' : 'unverified',
    deadline: selected?.date ?? null,
    selected,
    evidence,
    multiple:
      new Set(main.map((x) => x.date)).size > 1 ||
      (evidence.some((x) => x.kind === 'other_submission') && main.length > 0),
  };
}
