import { AsyncLocalStorage } from 'node:async_hooks';
import { createHash } from 'node:crypto';
import { CookieJar } from 'tough-cookie';
import { load } from 'cheerio';
import type { RawDiscoveredNotice } from './pdfExtractor';
import type { OfficialPortalSource } from './portalSources';

export const setting = (key: string, def: number, min: number, max: number) => {
  const n = Number(process.env[key]);
  return Number.isInteger(n) && n >= min && n <= max ? n : def;
};
export function publicUrl(value: string, base?: string) {
  try {
    const u = new URL(value, base);
    return u.origin + u.pathname.replace(/;[^/]+|[a-z0-9_-]{40,}/gi, '[redacted]') + (u.search ? '?…' : '');
  } catch {
    return '[invalid URL]';
  }
}
const hash = (s: string) => createHash('sha256').update(s).digest('hex');
type Link = { url: string; title: string; central: boolean };
export function context(id: string) {
  return {
    id,
    jar: new CookieJar(),
    start: Date.now(),
    trace: [] as object[],
    layouts: [] as object[],
    links: [] as Link[],
    pdfs: [] as any[],
    checked: [] as string[],
    dates: [] as object[],
  };
}
export const scans = new AsyncLocalStorage<ReturnType<typeof context>>();
export function regional(html: string, url: string, src: OfficialPortalSource) {
  const $ = load(html);
  const counts: Record<string, number> = {};
  const notices = new Map<string, RawDiscoveredNotice>();
  const root = new URL(url);
  $('script,style,nav,footer,header').remove();
  $('a[href],[onclick],object[data],iframe[src]').each((_, el) => {
    const n = $(el);
    const target = n.attr('onclick') || n.attr('href') || n.attr('data') || n.attr('src') || '';
    const path = target.match(/(?:window\.open\s*\(|location(?:\.href)?\s*=)\s*['"]([^'"]+)/i)?.[1] || target;
    if (!path || path.startsWith('#')) return;
    let u: URL;
    try {
      u = new URL(path, root);
    } catch {
      return;
    }
    if (
      !/^https?:$/.test(u.protocol) ||
      u.username ||
      u.password ||
      u.hostname.replace(/^www\./, '') !== root.hostname.replace(/^www\./, '')
    )
      return;
    const box = n.closest('tr,li,article,.card,.news-item,.notice,.ticker,marquee,p');
    const layout = box.is('tr')
      ? 'table'
      : box.is('li,marquee,.ticker')
        ? 'list'
        : box.length
          ? 'card'
          : 'link';
    const own = [n.attr('title'), n.text(), n.find('img').attr('alt')].filter(Boolean).join(' ').trim();
    // Use the full row for short download links and date columns. Cards often have separate headings.
    const head = box.find('h2,h3,h4,.title,.headline').first().text();
    const row = box
      .find('td,th')
      .map((_, cell) => $(cell).text().trim())
      .get()
      .join(' ');
    const context = layout === 'table' ? row : layout === 'card' && head ? head : box.text();
    const label = (own.length < 18 && box.length ? context : own).replace(/\s+/g, ' ').trim();
    if (
      label.length < 12 ||
      label.length > 420 ||
      !/\b(?:cen|notification|corrigendum|result|panel|document verification|dv|exam\w*|notice|cbt|answer key|recruitment|vacanc\w*|shortlist\w*)\b/i.test(
        label,
      )
    )
      return;
    const pdf = /\.pdf\b/i.test(u.pathname + u.search);
    if (!pdf && !/\d|shortlist|corrigendum|verification/i.test(label)) return;
    u.hash = '';
    if (notices.has(u.href)) return;
    counts[layout] = (counts[layout] || 0) + 1;
    const date = box
      .find('td,time')
      .first()
      .text()
      .trim()
      .match(/^\d{1,2}[./-]\d{1,2}[./-]20\d\d$/)?.[0];
    notices.set(u.href, {
      sourceId: src.id,
      sourceName: src.name,
      org: src.org,
      defaultCategory: src.defaultCategory,
      rrbRegionTag: src.rrbRegionTag,
      title: label,
      noticeUrl: u.href,
      portalUrl: url,
      isPdfUrl: pdf,
      ...(date
        ? { publishedDateHint: date.replace(/[.-]/g, '/'), publishedDateHintSource: 'table_column' as const }
        : {}),
    });
  });
  scans.getStore()?.layouts.push({ url: publicUrl(url), counts, anchors: $('a').length });
  return [...notices.values()];
}

type Failure = { key: string; id: string; kind: string; level: number; reason: string; url?: string };
export function report(health: any[], run: any, previous: Failure[] = []) {
  const failures: Failure[] = [];
  const checked = new Set<string>();
  const add = (id: string, kind: string, reason: string, level: number, url?: string) => {
    const key = hash([id, kind, reason, url].join('|'));
    if (!failures.some((f) => f.key === key)) failures.push({ key, id, kind, reason, level, url });
  };
  const links: Link[] = health.flatMap((h) => h.v7?.links || []);
  const title = (l: Link) => l.title.toLowerCase().replace(/[^\p{L}\p{N}]/gu, '');
  const central = links.filter((l) => l.central);
  const regionalSources = health
    .filter((h) => h.group === 'rrb_regional')
    .map((h) => ({
      sourceId: h.sourceId,
      url: h.url,
      source: h.lastStatus === 'extracted' ? 'direct' : h.lastStatus,
      directError: h.lastDirectError,
      requests: h.v7?.trace ?? null,
      layouts: h.v7?.layouts ?? null,
      regionalOnlyCandidates: central.length
        ? (h.v7?.links || []).filter(
            (l: Link) => !l.central && !central.some((c) => c.url === l.url || title(c) === title(l)),
          )
        : null,
    }));
  for (const h of health) {
    for (const u of h.v7?.checked || []) checked.add(u);
    if (['extracted', 'login_only', 'pending'].includes(h.lastStatus)) continue;
    const cause = h.lastDirectError || h.lastError || '';
    const root = /redirect loop/i.test(cause)
      ? 'redirect_loop'
      : /redirect limit/i.test(cause)
        ? 'redirect_limit'
        : cause.match(/ENOTFOUND|EAI_AGAIN|ECONNRESET|timeout|TLS|robots/i)?.[0] || h.lastErrorCategory || '';
    add(
      h.sourceId,
      h.lastStatus,
      [root, h.lastFailedHttpStatus || h.lastHttpStatus].join(' '),
      h.lastStatus === 'failing' ? 3 : 1,
    );
  }
  for (const item of [...run.ocrIssues, ...run.brokenLinks, ...run.sizeIssues]) {
    const score = Number(item.error?.match(/(\d+)%/)?.[1] ?? 100);
    const reason = /timeout|timed out/i.test(item.error)
      ? 'timeout'
      : score < 100
        ? 'confidence'
        : String(item.statusCode || item.errorCategory);
    add(
      item.sourceId,
      item.errorCategory || 'link',
      reason,
      score < 60 ? 3 : score < 85 ? 2 : 1,
      publicUrl(item.url),
    );
  }
  const changes: string[] = [];
  let suppressedAlertCount = 0;
  for (const f of failures) {
    const old = previous.find((p) => p.key === f.key);
    if (old && old.level >= f.level) suppressedAlertCount++;
    else changes.push([old ? 'Worse' : 'New', f.id, f.kind, f.reason, f.url].join(' ').trim());
  }
  const active = [...failures];
  for (const old of previous) {
    if (failures.some((f) => f.id === old.id && f.url === old.url && (!old.url || f.kind === old.kind)))
      continue;
    if (
      old.url
        ? checked.has(old.url)
        : health.some((h) => h.sourceId === old.id && h.lastStatus === 'extracted')
    )
      changes.push(['Recovered', old.id, old.kind, old.url].join(' ').trim());
    else active.push(old);
  }
  const army = health.find((h) => h.sourceId === 'indian-army');
  return {
    regionalSources,
    army: {
      trace: army?.v7?.trace ?? null,
      finalUrl: army?.v7?.trace?.at(-1)?.url ?? null,
      error: army?.lastError,
      openUntil: army?.v7?.openUntil,
      skipped: army?.v7?.skipped,
    },
    pdfs: health.flatMap((h) => h.v7?.pdfs || []),
    dates: health.flatMap((h) => h.v7?.dates || []),
    counts: {
      ocr: run.ocrIssues.length,
      broken: run.brokenLinks.length,
      size: run.sizeIssues.length,
      failures: failures.length,
    },
    active,
    changes,
    suppressedAlertCount,
  };
}
