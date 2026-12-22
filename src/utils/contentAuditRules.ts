import { checkConsecutiveCopiedSentences, countWords } from './contentQualityValidator';

export type ContentAuditClass = 'A' | 'B' | 'C' | 'D';

export interface ContentAuditThresholds {
  minClassAWords: number;
  thinWordThreshold: number;
  maxConsecutiveCopiedAllowed: number;
  nearDuplicateJaccardThreshold: number;
}

export const DEFAULT_AUDIT_THRESHOLDS: ContentAuditThresholds = {
  minClassAWords: 400,
  thinWordThreshold: 300,
  maxConsecutiveCopiedAllowed: 2,
  nearDuplicateJaccardThreshold: 0.65,
};

/**
 * Strips navigation, headers, footers, ads, social buttons, related-notices blocks,
 * and shared site-wide boilerplate chrome so duplicate similarity compares ONLY unique
 * main body content.
 */
export function stripBoilerplateForAudit(htmlOrText: string): string {
  return String(htmlOrText || '')
    .replace(/<header\b[^>]*class=["'][^"']*(?:ssr-site-header|csc-ssr-header)[^"']*["'][^>]*>[\s\S]*?<\/header>/gi, ' ')
    .replace(/<div\b[^>]*class=["'][^"']*(?:csc-ssr-ticker|csc-ssr-disclosure|ad-slot|social-share|share-bar)[^"']*["'][^>]*>[\s\S]*?<\/div>/gi, ' ')
    .replace(/<(?:section|div|aside)\b[^>]*data-audit-boilerplate=["']true["'][^>]*>[\s\S]*?<\/(?:section|div|aside)>/gi, ' ')
    .replace(/<section\b[^>]*aria-label=["'][^"']*(?:Related|Share|Disclaimer|Policy|Support|Help|Advertisement)[^"']*["'][^>]*>[\s\S]*?<\/section>/gi, ' ')
    .replace(/<nav\b[\s\S]*?<\/nav>/gi, ' ')
    .replace(/<footer\b[\s\S]*?<\/footer>/gi, ' ')
    .replace(/<aside\b[\s\S]*?<\/aside>/gi, ' ')
    .replace(/<details\b[\s\S]*?<\/details>/gi, ' ')
    .replace(/<script\b[\s\S]*?<\/script>/gi, ' ')
    .replace(/<style\b[\s\S]*?<\/style>/gi, ' ')
    .replace(/<[^>]+>/g, ' ')
    .replace(/&[a-z0-9#]+;/gi, ' ')
    // Strip recurring shared editorial & legal boilerplate sentences so distinct notices do not collide on template text
    .replace(/CSC DOST[^.]*independent[^.]*\./gi, ' ')
    .replace(/(?:Wasim Ahmad Khanday|Er\. Wasu)[^.]*\./gi, ' ')
    .replace(/Sangran Qazigund[^.]*\./gi, ' ')
    .replace(/Authorized CSC VLE[^.]*\./gi, ' ')
    .replace(/We are NOT an official government website[^.]*\./gi, ' ')
    .replace(/Always verify[^.]*official[^.]*\./gi, ' ')
    .replace(/Keep your registration number[^.]*\./gi, ' ')
    .replace(/Avoid waiting (?:for|until) the final[^.]*\./gi, ' ')
    .replace(/Need help applying\?[^.]*\./gi, ' ')
    .replace(/Enquire on WhatsApp|Call \+91 70068 33767|Apply Online|Print|Share/gi, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

export function normalizeTextForAudit(text: string): string {
  return String(text || '')
    .replace(/<[^>]+>/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

export function buildWordShingles(text: string, shingleSize = 5): Set<string> {
  const words = normalizeTextForAudit(text)
    .toLowerCase()
    .replace(/[^\p{L}\p{N}\s]/gu, ' ')
    .split(/\s+/)
    .filter((w) => w.length >= 2);

  const shingles = new Set<string>();
  if (words.length < shingleSize) {
    if (words.length > 0) shingles.add(words.join(' '));
    return shingles;
  }
  for (let i = 0; i <= words.length - shingleSize; i++) {
    shingles.add(words.slice(i, i + shingleSize).join(' '));
  }
  return shingles;
}

export function jaccardSimilarity(a: Set<string>, b: Set<string>): number {
  if (a.size === 0 || b.size === 0) return 0;
  let intersection = 0;
  const [smaller, larger] = a.size <= b.size ? [a, b] : [b, a];
  smaller.forEach((item) => {
    if (larger.has(item)) intersection++;
  });
  const union = a.size + b.size - intersection;
  return union === 0 ? 0 : intersection / union;
}

export function detectOutboundOfficialLinks(htmlOrText: string): string[] {
  const matches = new Set<string>();
  const urlRegex = /href=["'](https?:\/\/[^"']+)["']/gi;
  let m: RegExpExecArray | null;
  while ((m = urlRegex.exec(htmlOrText)) !== null) {
    const href = m[1];
    try {
      const parsed = new URL(href);
      const host = parsed.hostname.toLowerCase();
      if (host.includes('cscdost.com')) continue;
      if (
        host.endsWith('.gov.in') ||
        host.endsWith('.nic.in') ||
        host.endsWith('.ac.in') ||
        host.endsWith('.edu.in') ||
        host.includes('kashmiruniversity') ||
        host.includes('cusrinagar') ||
        host.includes('coeju.com') ||
        host.includes('ntaonline.in') ||
        host.includes('jkb.bank.in') ||
        host.includes('parikshasaarthi.in') ||
        host.includes('cdac.in') ||
        host.includes('ignou') ||
        host.includes('ibps') ||
        host.includes('jkbank') ||
        host.includes('samarth') ||
        host.includes('digilocker') ||
        // Regional SSC official portals
        host.includes('sscnwr.org') ||
        host.includes('sscer.org') ||
        host.includes('sscsr.gov.in') ||
        host.includes('sscnr.nic.in') ||
        host.includes('sscwr.net') ||
        host.includes('sscmpr.org') ||
        host.includes('ssckkr.kar.nic.in') ||
        host.includes('sscner.org.in') ||
        host.includes('ssc-cr.org') ||
        // Official Indian citizen service / e-governance / financial portals
        host.includes('protean-tinpan.com') ||
        host.includes('onlineservices.nsdl.com') ||
        host.includes('tin-nsdl.com') ||
        host.includes('utiitsl.com') ||
        host.includes('npci.org.in') ||
        host.includes('rbi.org.in') ||
        host.includes('irctc.co.in') ||
        host.includes('nvsp.in') ||
        host.includes('csc.gov.in') ||
        host.includes('umang.gov.in') ||
        host.includes('epfindia.gov.in') ||
        host.includes('passportindia.gov.in') ||
        host.includes('parivahan.gov.in')
      ) {
        matches.add(href);
      }
    } catch {}
  }
  return Array.from(matches);
}

// ============================================================================
// SEMANTIC ENTITY-AWARE DUPLICATE ANALYSIS (Prevents Template False Positives)
// ============================================================================

export interface SemanticPageFingerprint {
  id: string;
  path: string;
  kind: 'post' | 'service' | 'tool' | 'guide' | 'static';
  title: string;
  organization: string;
  serviceOrCategory: string;
  examName: string;
  notificationNumbers: string[];
  years: string[];
  semesterOrCourseTokens: string[];
  intentStage: string;
  deepOfficialUrl: string;
  titleTokens: Set<string>;
  shingles: Set<string>;
}

const TITLE_STOP_WORDS = new Set([
  'the', 'and', 'for', 'with', 'from', 'into', 'under', 'various', 'posts', 'post',
  'notice', 'notification', 'exam', 'examination', 'recruitment', 'online', 'form',
  'forms', 'official', 'pdf', 'download', 'apply', 'latest', 'update', 'details',
  'check', 'direct', 'link', 'status', 'date', 'dates', 'schedule', 'list', '2024',
  '2025', '2026', '2027', '2028', 'india', 'indian', 'jammu', 'kashmir', 'govt',
  'government', 'department', 'dept', 'portal', 'csc', 'dost', 'service', 'services',
  'certificate', 'certificates', 'card', 'smart', 'pvc', 'instant', 'online',
]);

const GENERIC_PORTAL_PATHS = new Set([
  '', '/', '/index.html', '/index.php', '/default.aspx', '/home', '/en', '/en/',
  '/advertisement.html', '/examination.aspx', '/admission.aspx', '/admissionnotices.aspx',
  '/officers-entry-apply-login.htm', '/#/auth/landing', '/auth/landing',
]);

function normalizeOrgKey(rawOrg?: string, title?: string): string {
  const combined = `${rawOrg || ''} ${title || ''}`.toLowerCase();
  if (/\bjkssb\b|j&k\s+services\s+selection/i.test(combined)) return 'jkssb';
  if (/\bjkbose\b/i.test(combined)) return 'jkbose';
  if (/\bjkpsc\b/i.test(combined)) return 'jkpsc';
  if (/\bjk\s*bank\b|j&k\s*bank/i.test(combined)) return 'jkbank';
  if (/\bcluster\s+university\b|\bcusrinagar\b|\bcus\b/i.test(combined)) return 'cluster_univ_srinagar';
  if (/\bkashmir\s+university\b|\buniversity\s+of\s+kashmir\b|\bku\b/i.test(combined)) return 'kashmir_university';
  if (/\bjammu\s+university\b|\buniversity\s+of\s+jammu\b/i.test(combined)) return 'jammu_university';
  if (/\bignou\b/i.test(combined)) return 'ignou';
  if (/\brrb\b|railway\s+recruitment/i.test(combined)) return 'rrb';
  if (/\bssc\b|staff\s+selection\s+commission/i.test(combined)) return 'ssc';
  if (/\bupsc\b/i.test(combined)) return 'upsc';
  if (/\bibps\b/i.test(combined)) return 'ibps';
  if (/\bnta\b|\bneet\b|\bjee\b|\bcuet\b|\bugc[\s-]*net\b|\bcsir[\s-]*net\b/i.test(combined)) return 'nta';
  if (/\bindian\s+army\b|\bagniveer\b|\btes[\s-]?\d+|\btgc[\s-]?\d+|\bterritorial\s+army\b|\baoc\b|\barmy\s+medical\b|\bncc\s+special\b|\bjag\s+entry\b|\bssc\s*\(tech\)/i.test(combined)) return 'indian_army';
  if (/\bnsp\b|national\s+scholarship/i.test(combined)) return 'nsp';
  if (/\bsbi\b|state\s+bank\s+of\s+india/i.test(combined)) return 'sbi';
  if (/\brbi\b|reserve\s+bank/i.test(combined)) return 'rbi';
  return String(rawOrg || '').toLowerCase().replace(/[^a-z0-9]+/g, '_').replace(/^_|_$/g, '') || 'other';
}

function extractExamSignature(title: string, advtNo?: string): string {
  const s = `${title} ${advtNo || ''}`.toLowerCase();
  const patterns: Array<[RegExp, string]> = [
    [/\bneet[\s-]*(ug|pg|mds|ss)\b/i, 'neet_$1'],
    [/\bjee[\s-]*(main|mains|advanced|adv)\b/i, 'jee_$1'],
    [/\bcuet[\s-]*(ug|pg)\b/i, 'cuet_$1'],
    [/\bcsir[\s-]*ugc[\s-]*net\b|\bcsir[\s-]*net\b/i, 'csir_net'],
    [/\bugc[\s-]*net\b/i, 'ugc_net'],
    [/\bibps\b.*\b(po|mt|po\/mt)\b/i, 'ibps_po_mt'],
    [/\bibps\b.*\b(spl|so|specialist)\b/i, 'ibps_spl'],
    [/\bibps\b.*\b(clerk|csa)\b/i, 'ibps_clerk'],
    [/\bibps\b.*\brrb\b/i, 'ibps_rrb'],
    [/\bssc\b.*\bcgl\b|combined\s+graduate\s+level/i, 'ssc_cgl'],
    [/\bssc\b.*\bchsl\b/i, 'ssc_chsl'],
    [/\bssc\b.*\bmts\b|multi[\s-]*tasking/i, 'ssc_mts'],
    [/\bssc\b.*\b(je|junior\s+engineer)\b/i, 'ssc_je'],
    [/\bssc\b.*\b(jht|hindi\s+translator)\b/i, 'ssc_jht'],
    [/\bssc\b.*\b(steno|stenographer)\b/i, 'ssc_steno'],
    [/\bssc\b.*\bcpo\b/i, 'ssc_cpo'],
    [/\bssc\b.*\bgd\b/i, 'ssc_gd'],
    [/\bssc\b.*\bselection\s+post\b/i, 'ssc_selection_post'],
    [/\bssc\b.*\bnursing\s+officer\b/i, 'ssc_nursing_officer'],
    [/\bssc\b.*\bdepartmental\s+typing\b/i, 'ssc_dept_typing'],
    [/\btes[\s-]*(\d{2})\b/i, 'army_tes_$1'],
    [/\btgc[\s-]*(\d{2,3})\b/i, 'army_tgc_$1'],
    [/\bssc\s*\(?tech\)?[\s-]*(\d{2})\b/i, 'army_ssc_tech_$1'],
    [/\bncc\b.*\b(\d{2,3})(?:th|st|nd|rd)?\b/i, 'army_ncc_$1'],
    [/\bjag\b.*\b(\d{2,3})(?:th|st|nd|rd)?\b/i, 'army_jag_$1'],
    [/\brvc\b/i, 'army_rvc'],
    [/\bamc\b/i, 'army_amc'],
    [/\bterritorial\s+army\b/i, 'army_ta'],
    [/\baoc\b|ordnance\s+corps/i, 'army_aoc'],
    [/\bagniveer\b/i, 'army_agniveer'],
    [/\bntpc\b.*\b(under[\s-]*graduate|ug)\b/i, 'rrb_ntpc_ug'],
    [/\bntpc\b.*\bgraduate\b/i, 'rrb_ntpc_grad'],
    [/\bparamedical\b/i, 'rrb_paramedical'],
    [/\bsenior\s+section\s+engineer\b|\bsse\b/i, 'rrb_sse'],
    [/\bsection\s+controller\b/i, 'rrb_section_controller'],
    [/\bstation\s+master\b/i, 'rrb_station_master'],
    [/\bchemical\b.*\bmetallurgical\b|\bcma\b/i, 'rrb_cma'],
    [/\bministerial\b|\bisolated\b/i, 'rrb_ministerial_isolated'],
    [/\btechnician\b/i, 'rrb_technician'],
    [/\balp\b|assistant\s+loco\s+pilot/i, 'rrb_alp'],
    [/\bgroup[\s-]*d\b|level[\s-]*1\b/i, 'rrb_group_d'],
    [/\brpf\b/i, 'rrb_rpf'],
    [/\bgoal\b|guyana\s+mou/i, 'ignou_goal'],
    [/\be[\s-]*vidya\s*bharti\b|\bevab\b/i, 'ignou_evab'],
    [/\bphd\b|\bph\.d\b/i, 'phd'],
  ];

  for (const [regex, template] of patterns) {
    const match = s.match(regex);
    if (match) {
      let out = template;
      if (match[1]) out = out.replace('$1', match[1].toLowerCase().replace(/^mains$/, 'main').replace(/^adv$/, 'advanced'));
      return out;
    }
  }
  return '';
}

function extractNotificationNumbers(title: string, advtNo?: string): string[] {
  const s = `${title} ${advtNo || ''}`;
  const found = new Set<string>();

  // CEN numbers (e.g. CEN 06/2026, CEN No. 08/2026, CEN05-2026)
  for (const m of s.matchAll(/\bcen\s*(?:no\.?\s*)?0*(\d{1,2})\s*[\/\-]\s*(20\d{2})\b/gi)) {
    found.add(`cen_${m[1]}_${m[2]}`);
  }
  // Advt / Notification numbers (e.g. Advt 09 of 2026, Notification No. 11/2026, Notification No. 471)
  for (const m of s.matchAll(/\b(?:advt\.?|advertisement|notification|notif\.?)\s*(?:no\.?\s*)?0*(\d{1,4})(?:\s*(?:of|[\/\-])\s*(20\d{2}))?/gi)) {
    found.add(m[2] ? `advt_${m[1]}_${m[2]}` : `notif_${m[1]}`);
  }
  // Course / batch numbers like TES-54, TES-55, TES-57, TGC-143, TGC-145, NCC-125, JAG-34
  for (const m of s.matchAll(/\b(tes|tgc|ncc|jag|ssc[\s-]*tech)[\s-]*0*(\d{2,3})\b/gi)) {
    found.add(`${m[1].toLowerCase().replace(/\s+/g, '')}_${m[2]}`);
  }
  // File/HQ reference numbers (e.g., HQ-C11018/5/2026-C-1, NW10424)
  for (const m of s.matchAll(/\b(hq-[a-z0-9\/-]+|nw\d{4,6})\b/gi)) {
    found.add(`ref_${m[1].toLowerCase()}`);
  }
  return Array.from(found);
}

function extractSemesterOrCourseTokens(title: string): string[] {
  const s = title.toLowerCase();
  const tokens = new Set<string>();
  for (const m of s.matchAll(/\b([1-8](?:st|nd|rd|th))\s*(?:sem|semester)\b/gi)) {
    tokens.add(`sem_${m[1].toLowerCase()}`);
  }
  if (/\b(even\s+sem|odd\s+sem)\b/i.test(s)) {
    tokens.add(s.match(/\b(even|odd)\s+sem/i)![1].toLowerCase() + '_sem');
  }
  const courses: Array<[RegExp, string]> = [
    [/\bb\.?\s*ed\b/i, 'course_bed'],
    [/\bll\.?\s*b\b|\bba[\s-]*llb\b/i, 'course_law'],
    [/\bb\.?\s*tech\b|\bb\.?\s*e\.\b/i, 'course_btech'],
    [/\bmttm\b|tourism/i, 'course_mttm'],
    [/\bforeign\s+language/i, 'course_foreign_lang'],
    [/\bpg\s+diploma\b/i, 'course_pg_diploma'],
    [/\bph\.?\s*d\b/i, 'course_phd'],
    [/\bintegrated\s+pg\b|\b5[\s-]*year\b|\bfyugp\b/i, 'course_integrated'],
    [/\b(je\s+civil|civil\s+pwd)\b/i, 'post_je_civil'],
    [/\b(je\s+mechanical|mechanical\s+pwd)\b/i, 'post_je_mech'],
    [/\bclass[\s-]*iv\b|\bmts\b/i, 'post_class_iv'],
    [/\bpatwari\b/i, 'post_patwari'],
    [/\bconstable\b/i, 'post_constable'],
    [/\bteacher\b/i, 'post_teacher'],
    [/\bdriver\b/i, 'post_driver'],
    [/\bhealth\s+educator\b/i, 'post_health_educator'],
    [/\btheatre\s+tech/i, 'post_theatre_tech'],
    [/\bworks\s+supervisor\b/i, 'post_works_supervisor'],
    [/\baccounts\s+assistant\b/i, 'post_accounts_assistant'],
    [/\bjunior\s+assistant\b/i, 'post_junior_assistant'],
    [/\bwildlife\s+guard\b/i, 'post_wildlife_guard'],
    [/\bstaff\s+nurse\b/i, 'post_staff_nurse'],
    [/\bfaculty\b/i, 'post_faculty'],
    [/\bsupplementary\b/i, 'mode_supplementary'],
    [/\bbacklog\b/i, 'mode_backlog'],
    [/\bdistance\b|\bddoe\b|\bcdoe\b/i, 'mode_distance'],
    [/\bspot\s+round\b/i, 'round_spot'],
    [/\b1st\s+(?:selection|counsel|merit)/i, 'round_1'],
    [/\b2nd\s+(?:selection|counsel|merit)/i, 'round_2'],
    [/\bselection\s+list[\s-]*(?:v|5)\b/i, 'round_5'],
  ];
  for (const [rx, tok] of courses) {
    if (rx.test(s)) tokens.add(tok);
  }
  return Array.from(tokens);
}

function extractIntentStage(title: string, category?: string, stage?: string): string {
  const s = `${title} ${category || ''} ${stage || ''}`.toLowerCase();
  if (/\badmit\s*card\b|\bhall\s*ticket\b|\bcall\s*letter\b|\bcity\s*intimation\b/.test(s)) return 'admit_card';
  if (/\banswer\s*key\b|\bresponse\s*sheet\b|\bobjection\b/.test(s)) return 'answer_key';
  if (/\bresult\b|\bmerit\s*list\b|\bselection\s*list\b|\breserve\s*list\b|\bscore\s*card\b/.test(s)) return 'result';
  if (/\bdate\s*sheet\b|\bdatesheet\b|\btimetable\b|\bexam\s*schedule\b/.test(s)) return 'datesheet';
  if (/\bedit\s*option\b|\bcorrection\s*window\b/.test(s)) return 'correction';
  if (/\bdocument\s*verification\b|\bdv\s*notice\b/.test(s)) return 'dv';
  if (/\bscholarship\b|\bnsp\b/.test(s)) return 'scholarship';
  if (/\badmission\b|\bcounseling\b|\bcounselling\b|\bre-?registration\b|\bregistration\b|\bself-?reg/.test(s)) return 'admission_reg';
  if (/\bexam\s*form\b|\bexamination\s*form\b|\bpractical\s*fee\b/.test(s)) return 'exam_form';
  return 'recruitment';
}

function normalizeDeepOfficialUrl(rawUrl?: string): string {
  const trimmed = String(rawUrl || '').trim();
  if (!trimmed) return '';
  try {
    const parsed = new URL(trimmed);
    const cleanPath = parsed.pathname.toLowerCase().replace(/\/+$/, '');
    const full = `${parsed.hostname.toLowerCase().replace(/^www\./, '')}${cleanPath}${parsed.search.toLowerCase()}`;
    if (GENERIC_PORTAL_PATHS.has(cleanPath) || GENERIC_PORTAL_PATHS.has(cleanPath + parsed.hash.toLowerCase())) {
      return '';
    }
    // Only treat specific document/PDF/notice paths as deep unique links
    if (cleanPath.length < 14 && !parsed.search) return '';
    return full;
  } catch {
    return '';
  }
}

export function buildSemanticFingerprint(input: {
  id: string;
  path: string;
  kind: 'post' | 'service' | 'tool' | 'guide' | 'static';
  title: string;
  org?: string;
  category?: string;
  stage?: string;
  advertisementNo?: string;
  officialUrl?: string;
  html: string;
}): SemanticPageFingerprint {
  const years = Array.from(new Set((`${input.title} ${input.advertisementNo || ''}`.match(/\b202[4-9]\b/g) || [])));
  const titleWords = input.title
    .toLowerCase()
    .replace(/[^a-z0-9\s]/g, ' ')
    .split(/\s+/)
    .filter((w) => w.length >= 2 && !TITLE_STOP_WORDS.has(w));

  return {
    id: input.id,
    path: input.path,
    kind: input.kind,
    title: input.title,
    organization: normalizeOrgKey(input.org, input.title),
    serviceOrCategory: String(input.category || input.kind).toLowerCase(),
    examName: extractExamSignature(input.title, input.advertisementNo),
    notificationNumbers: extractNotificationNumbers(input.title, input.advertisementNo),
    years,
    semesterOrCourseTokens: extractSemesterOrCourseTokens(input.title),
    intentStage: input.kind === 'post' ? extractIntentStage(input.title, input.category, input.stage) : input.kind,
    deepOfficialUrl: normalizeDeepOfficialUrl(input.officialUrl),
    titleTokens: new Set(titleWords),
    shingles: buildWordShingles(stripBoilerplateForAudit(input.html), 5),
  };
}

export interface SemanticDuplicateEvaluation {
  isDuplicate: boolean;
  confidence: 'verified' | 'high' | 'medium' | 'none';
  contentSimilarity: number;
  titleSimilarity: number;
  reason: string;
}

/**
 * Evaluates whether two pages are genuine duplicates based on actual content,
 * organization, service type, examination name, year, notification number,
 * and user search intent — NEVER flagging distinct exams/services just because
 * they share page templates or common phrasing.
 */
export function analyzeSemanticDuplicatePair(
  a: SemanticPageFingerprint,
  b: SemanticPageFingerprint
): SemanticDuplicateEvaluation {
  if (a.path === b.path || a.kind !== b.kind) {
    return { isDuplicate: false, confidence: 'none', contentSimilarity: 0, titleSimilarity: 0, reason: '' };
  }

  // Distinct citizen services, tools, guides, and static pages have distinct user search intent
  // unless explicitly marked as duplicates in the database.
  if (a.kind !== 'post') {
    const contentSim = jaccardSimilarity(a.shingles, b.shingles);
    const titleSim = jaccardSimilarity(a.titleTokens, b.titleTokens);
    // Only flag non-posts if nearly identical (>82% unique body AND >75% title overlap)
    if (contentSim >= 0.82 && titleSim >= 0.75) {
      return {
        isDuplicate: true,
        confidence: 'high',
        contentSimilarity: contentSim,
        titleSimilarity: titleSim,
        reason: `Near-identical ${a.kind} content (${Math.round(contentSim * 100)}% body, ${Math.round(titleSim * 100)}% title overlap)`,
      };
    }
    return { isDuplicate: false, confidence: 'none', contentSimilarity: contentSim, titleSimilarity: titleSim, reason: '' };
  }

  // 1. Different organization -> NEVER duplicates (e.g., NEET vs JEE, JKSSB vs SSC, KU vs CUS)
  if (a.organization !== 'other' && b.organization !== 'other' && a.organization !== b.organization) {
    return { isDuplicate: false, confidence: 'none', contentSimilarity: 0, titleSimilarity: 0, reason: '' };
  }

  // 2. Different search intent stage -> NEVER duplicates (e.g., Recruitment Form vs Admit Card vs Result vs Edit Window)
  if (a.intentStage !== b.intentStage) {
    return { isDuplicate: false, confidence: 'none', contentSimilarity: 0, titleSimilarity: 0, reason: '' };
  }

  // 3. Different explicit exam/course code -> NEVER duplicates (e.g., IBPS PO vs SPL, NEET vs JEE, TES-54 vs TES-55, SSC JE vs JHT)
  if (a.examName && b.examName && a.examName !== b.examName) {
    return { isDuplicate: false, confidence: 'none', contentSimilarity: 0, titleSimilarity: 0, reason: '' };
  }

  // 4. Different explicit notification / Advt / CEN / course numbers -> NEVER duplicates (e.g., CEN 06 vs CEN 08, Advt 09 vs Advt 10, Notif 470 vs 471)
  if (a.notificationNumbers.length > 0 && b.notificationNumbers.length > 0) {
    const setB = new Set(b.notificationNumbers);
    const hasSharedNum = a.notificationNumbers.some((n) => setB.has(n));
    if (!hasSharedNum) {
      return { isDuplicate: false, confidence: 'none', contentSimilarity: 0, titleSimilarity: 0, reason: '' };
    }
  }

  // 5. Conflicting semester/course/post discriminators -> NEVER duplicates (e.g., 3rd Sem vs 5th Sem, B.Ed vs LL.B, JE Civil vs JE Mech, 1st Selection List vs 2nd)
  if (a.semesterOrCourseTokens.length > 0 && b.semesterOrCourseTokens.length > 0) {
    const setB = new Set(b.semesterOrCourseTokens);
    const hasSharedCourse = a.semesterOrCourseTokens.some((t) => setB.has(t));
    if (!hasSharedCourse) {
      return { isDuplicate: false, confidence: 'none', contentSimilarity: 0, titleSimilarity: 0, reason: '' };
    }
    // Check explicit semester or round conflicts (e.g. sem_3rd vs sem_5th, round_1 vs round_2)
    const semsA = a.semesterOrCourseTokens.filter((t) => t.startsWith('sem_'));
    const semsB = b.semesterOrCourseTokens.filter((t) => t.startsWith('sem_'));
    if (semsA.length > 0 && semsB.length > 0 && !semsA.some((t) => semsB.includes(t))) {
      return { isDuplicate: false, confidence: 'none', contentSimilarity: 0, titleSimilarity: 0, reason: '' };
    }
    const roundsA = a.semesterOrCourseTokens.filter((t) => t.startsWith('round_'));
    const roundsB = b.semesterOrCourseTokens.filter((t) => t.startsWith('round_'));
    if (roundsA.length > 0 && roundsB.length > 0 && !roundsA.some((t) => roundsB.includes(t))) {
      return { isDuplicate: false, confidence: 'none', contentSimilarity: 0, titleSimilarity: 0, reason: '' };
    }
  }

  // 6. Conflicting explicit years (e.g., 2025 vs 2026) when neither spans both
  if (a.years.length > 0 && b.years.length > 0) {
    const setB = new Set(b.years);
    if (!a.years.some((y) => setB.has(y))) {
      return { isDuplicate: false, confidence: 'none', contentSimilarity: 0, titleSimilarity: 0, reason: '' };
    }
  }

  const contentSim = jaccardSimilarity(a.shingles, b.shingles);
  const titleSim = jaccardSimilarity(a.titleTokens, b.titleTokens);

  // Signal A: Exact same specific official PDF/notice URL + same org & stage
  if (a.deepOfficialUrl && b.deepOfficialUrl && a.deepOfficialUrl === b.deepOfficialUrl && titleSim >= 0.45) {
    return {
      isDuplicate: true,
      confidence: 'verified',
      contentSimilarity: contentSim,
      titleSimilarity: titleSim,
      reason: `Same organization (${a.organization.toUpperCase()}), same intent (${a.intentStage}), and identical official notice URL (${Math.round(titleSim * 100)}% title overlap)`,
    };
  }

  // Signal B: Same exact Advertisement/CEN/Ref number + same org, exam & stage
  if (a.notificationNumbers.length > 0 && b.notificationNumbers.length > 0) {
    const sharedNums = a.notificationNumbers.filter((n) => b.notificationNumbers.includes(n));
    if (sharedNums.length > 0 && titleSim >= 0.50) {
      return {
        isDuplicate: true,
        confidence: 'high',
        contentSimilarity: contentSim,
        titleSimilarity: titleSim,
        reason: `Same organization (${a.organization.toUpperCase()}), matching notification ID (${sharedNums[0]}), same intent (${a.intentStage}), and ${Math.round(titleSim * 100)}% title overlap`,
      };
    }
  }

  // Signal C: High unique-body similarity after boilerplate stripping + high semantic title overlap
  if (contentSim >= DEFAULT_AUDIT_THRESHOLDS.nearDuplicateJaccardThreshold && titleSim >= 0.60) {
    return {
      isDuplicate: true,
      confidence: 'high',
      contentSimilarity: contentSim,
      titleSimilarity: titleSim,
      reason: `Same organization (${a.organization.toUpperCase()}), same intent (${a.intentStage}), ${Math.round(contentSim * 100)}% unique-body overlap and ${Math.round(titleSim * 100)}% title similarity`,
    };
  }

  // Signal D: Very high semantic title overlap (e.g., two duplicate notices for same batch/semester without shared Advt No)
  if (titleSim >= 0.64 && contentSim >= 0.35) {
    return {
      isDuplicate: true,
      confidence: 'medium',
      contentSimilarity: contentSim,
      titleSimilarity: titleSim,
      reason: `Same organization (${a.organization.toUpperCase()}), same intent (${a.intentStage}), ${Math.round(titleSim * 100)}% title overlap and ${Math.round(contentSim * 100)}% body overlap — verify before merging`,
    };
  }

  return { isDuplicate: false, confidence: 'none', contentSimilarity: contentSim, titleSimilarity: titleSim, reason: '' };
}

export interface ClassifyAuditInput {
  url: string;
  httpStatus: number;
  title: string;
  metaDescription: string;
  h1Count: number;
  wordCount: number;
  hasOfficialLink: boolean;
  hasLastUpdated: boolean;
  hasFaqOrHowTo: boolean;
  copiedRunLength: number;
  highestJaccardScore: number;
  nearDuplicateOf?: string;
  duplicateReason?: string;
  isGenuineDuplicate?: boolean;
  canonicalMismatch: boolean;
  robotsMeta?: string;
  sourceText?: string;
}

export function classifyAuditPage(input: ClassifyAuditInput): {
  auditClass: ContentAuditClass;
  reasons: string[];
} {
  const reasons: string[] = [];
  const cleanPath = (() => {
    try {
      return new URL(input.url).pathname;
    } catch {
      return input.url;
    }
  })();

  if (input.httpStatus !== 200) {
    reasons.push(`HTTP ${input.httpStatus} (expected 200)`);
  }
  if (!input.title || input.title.trim().length < 10) {
    reasons.push('Missing or very short <title>');
  }
  if (!input.metaDescription || input.metaDescription.trim().length < 30) {
    reasons.push('Missing or weak <meta name="description">');
  }
  if (input.h1Count !== 1) {
    reasons.push(`Expected 1 <h1>, found ${input.h1Count}`);
  }

  const isPostRoute = /^\/(post|job|notice)\//i.test(cleanPath);
  const isServiceOrClusterRoute =
    /^\/service\//i.test(cleanPath) || /^\/services\/cluster\//i.test(cleanPath);
  const isToolOrUtilityRoute =
    /^\/tools(\/|$)/i.test(cleanPath) ||
    cleanPath === '/calculators' ||
    cleanPath === '/archive';
  const isStructuredNonPostRoute = !isPostRoute;

  // Class D: broken status, verified/semantic duplicate collision, or excessive copied sentences
  if (input.httpStatus >= 400 || input.httpStatus === 0) {
    return { auditClass: 'D', reasons };
  }
  if (input.copiedRunLength > DEFAULT_AUDIT_THRESHOLDS.maxConsecutiveCopiedAllowed) {
    reasons.push(
      `${input.copiedRunLength} consecutive sentences match raw official excerpt (>2)`
    );
    return { auditClass: 'D', reasons };
  }
  if (input.isGenuineDuplicate && input.nearDuplicateOf) {
    reasons.push(
      input.duplicateReason ||
        `Verified duplicate of ${input.nearDuplicateOf} — review before approving 301 merge`
    );
    return { auditClass: 'D', reasons };
  }
  if (
    input.highestJaccardScore >= DEFAULT_AUDIT_THRESHOLDS.nearDuplicateJaccardThreshold &&
    input.nearDuplicateOf
  ) {
    reasons.push(
      input.duplicateReason ||
        `High-confidence duplicate (${(input.highestJaccardScore * 100).toFixed(0)}% unique-content overlap with ${input.nearDuplicateOf})`
    );
    return { auditClass: 'D', reasons };
  }

  if (input.canonicalMismatch) {
    reasons.push('Canonical URL does not match requested path');
  }

  const minRequiredClassAWords = isPostRoute
    ? DEFAULT_AUDIT_THRESHOLDS.minClassAWords
    : DEFAULT_AUDIT_THRESHOLDS.thinWordThreshold;

  // Missing key quality signals
  if (input.wordCount < DEFAULT_AUDIT_THRESHOLDS.thinWordThreshold) {
    reasons.push(`Thin main content (${input.wordCount} words < 300)`);
  } else if (isPostRoute && input.wordCount < DEFAULT_AUDIT_THRESHOLDS.minClassAWords) {
    reasons.push(`Below 400-word article target (${input.wordCount} words)`);
  }

  if ((isPostRoute || isServiceOrClusterRoute) && !input.hasOfficialLink) {
    reasons.push('Missing outbound official .gov.in/.nic.in/university link');
  }
  if ((isPostRoute || isServiceOrClusterRoute) && !input.hasLastUpdated) {
    reasons.push('Missing visible Last updated / Last Verified timestamp');
  }

  // Class C: thin (<300 words) or serious structural problem on non-utility pages
  if (input.wordCount < DEFAULT_AUDIT_THRESHOLDS.thinWordThreshold) {
    return { auditClass: 'C', reasons };
  }
  if (input.canonicalMismatch && isPostRoute) {
    return { auditClass: 'C', reasons };
  }

  // Class A check: complete structure, metadata, official links & timestamps without arbitrary filler
  if (
    input.wordCount >= minRequiredClassAWords &&
    input.h1Count === 1 &&
    Boolean(input.title && input.title.trim().length >= 10) &&
    Boolean(input.metaDescription && input.metaDescription.trim().length >= 30) &&
    (!isPostRoute || (input.hasOfficialLink && input.hasLastUpdated)) &&
    (!isServiceOrClusterRoute || (input.hasOfficialLink && input.hasLastUpdated && input.hasFaqOrHowTo)) &&
    (!isStructuredNonPostRoute || !input.canonicalMismatch)
  ) {
    return { auditClass: 'A', reasons: reasons.length > 0 ? reasons : ['Meets all Class A quality thresholds'] };
  }

  // Utility routes with strong tool guidance (>300 words) still qualify as Class B if metadata is incomplete
  if (isToolOrUtilityRoute && input.wordCount >= 300 && input.h1Count === 1) {
    return { auditClass: 'B', reasons };
  }

  return { auditClass: 'B', reasons };
}

export function evaluatePostCopyAndWords(candidateText: string, sourceText?: string) {
  return {
    wordCount: countWords(candidateText),
    copiedCheck: checkConsecutiveCopiedSentences(
      candidateText,
      sourceText,
      DEFAULT_AUDIT_THRESHOLDS.maxConsecutiveCopiedAllowed
    ),
  };
}
