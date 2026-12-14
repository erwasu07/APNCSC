import dns from 'dns/promises';
import net from 'net';
import { SARKARI_DATA, type SarkariItem } from '../data/sarkariData';
import { getCustomSarkariPosts } from '../dbServer';

export type PortalSourceGroup = 'core' | 'rrb_regional' | 'existing_portal';

export interface OfficialPortalSource {
  id: string;
  name: string;
  org: string;
  url: string;
  /** Public homepage URL shown in generated articles when `url` is a JSON API or feed endpoint */
  publicPortalUrl?: string;
  /** Additional verified subpages (e.g., Results + Notifications) scanned alongside `url` */
  additionalUrls?: string[];
  /** Authoritative fallback mirrors tried only if primary URL fails or yields 0 notices */
  fallbackUrls?: string[];
  parserType: 'html_links' | 'ssc_api' | 'rss_or_html';
  defaultCategory: SarkariItem['category'];
  jkDomicile?: boolean;
  group: PortalSourceGroup;
  enabled: boolean;
}

/**
 * Core requested official government, banking, education, and university portals
 * plus RRB Central & all 21 official Regional RRB websites.
 * All domains and endpoints verified against authoritative official government portals.
 */
export const CORE_OFFICIAL_SOURCES: OfficialPortalSource[] = [
  // 1. JKSSB
  {
    id: 'jkssb-main',
    name: 'JKSSB Official Portal',
    org: 'JKSSB',
    url: 'https://jkssb.nic.in/',
    additionalUrls: ['https://jkssb.nic.in/WhatsNew.html'],
    fallbackUrls: ['https://www.jkssb.nic.in/'],
    parserType: 'html_links',
    defaultCategory: 'jkssb',
    jkDomicile: true,
    group: 'core',
    enabled: true,
  },
  // 2. SSC (Central via verified public JSON NoticeBoard API + North Western Region for J&K)
  {
    id: 'ssc-central',
    name: 'Staff Selection Commission (SSC)',
    org: 'SSC',
    url: 'https://ssc.gov.in/api/general-website/portal/notice-boards?page=1&limit=30&attributes=headline&contentType=notice-boards',
    publicPortalUrl: 'https://ssc.gov.in/',
    fallbackUrls: ['https://www.sscer.org/', 'https://ssc.gov.in/'],
    parserType: 'ssc_api',
    defaultCategory: 'ssc_jobs',
    group: 'core',
    enabled: true,
  },
  {
    id: 'ssc-nwr',
    name: 'SSC North Western Region (J&K / Chandigarh)',
    org: 'SSC NWR',
    url: 'https://www.sscnwr.org/',
    fallbackUrls: ['https://sscnwr.org/'],
    parserType: 'html_links',
    defaultCategory: 'ssc_jobs',
    group: 'core',
    enabled: true,
  },
  // 3. UPSC
  {
    id: 'upsc-whatsnew',
    name: 'UPSC Official Portal (What’s New & Notices)',
    org: 'UPSC',
    url: 'https://www.upsc.gov.in/whats-new',
    fallbackUrls: [
      'https://www.upsc.gov.in/examinations/active-exams',
      'https://www.upsc.gov.in/recruitment-tests/notice/',
      'https://upsconline.nic.in/',
      'https://upsconline.gov.in/',
    ],
    parserType: 'rss_or_html',
    defaultCategory: 'jobs',
    group: 'core',
    enabled: true,
  },
  // 4. IBPS
  {
    id: 'ibps-main',
    name: 'IBPS Official Portal',
    org: 'IBPS',
    url: 'https://www.ibps.in/',
    additionalUrls: ['https://www.ibps.in/index.php/feed/'],
    fallbackUrls: ['https://www.ibps.in/feed/'],
    parserType: 'rss_or_html',
    defaultCategory: 'banking_jobs',
    group: 'core',
    enabled: true,
  },
  // 5. RRB Central Portal
  {
    id: 'rrb-apply',
    name: 'RRB Central Portal (rrbapply.gov.in / Indian Railways)',
    org: 'RRB',
    url: 'https://rrb.indianrailways.gov.in/',
    publicPortalUrl: 'https://www.rrbapply.gov.in/',
    fallbackUrls: ['https://www.rrbapply.gov.in/'],
    parserType: 'html_links',
    defaultCategory: 'rrb_jobs',
    group: 'core',
    enabled: true,
  },
  // 6. Indian Army
  {
    id: 'indian-army',
    name: 'Join Indian Army',
    org: 'Indian Army',
    url: 'https://joinindianarmy.nic.in/',
    fallbackUrls: ['https://www.joinindianarmy.nic.in/'],
    parserType: 'html_links',
    defaultCategory: 'army_jobs',
    group: 'core',
    enabled: true,
  },
  // 7. J&K Bank
  {
    id: 'jkbank-careers',
    name: 'J&K Bank Careers & Recruitment',
    org: 'J&K Bank',
    url: 'https://www.jkbank.com/others/common/jobs.php',
    fallbackUrls: ['https://jkb.bank.in/', 'https://www.jkbank.com/'],
    parserType: 'html_links',
    defaultCategory: 'banking_jobs',
    jkDomicile: true,
    group: 'core',
    enabled: true,
  },
  // 8. JKBOSE
  {
    id: 'jkbose-main',
    name: 'JKBOSE Official Portal',
    org: 'JKBOSE',
    url: 'https://jkbose.nic.in/',
    fallbackUrls: ['https://jkbose.jk.gov.in/'],
    parserType: 'html_links',
    defaultCategory: 'exam_forms',
    jkDomicile: true,
    group: 'core',
    enabled: true,
  },
  // 9. University of Kashmir
  {
    id: 'kashmir-univ-main',
    name: 'University of Kashmir (Notices, Exams & Admissions)',
    org: 'University of Kashmir',
    url: 'https://www.kashmiruniversity.net/',
    fallbackUrls: [
      'https://egov.uok.edu.in/',
      'https://uok.edu.in/',
      'https://egov.kashmiruniversity.ac.in/',
    ],
    parserType: 'html_links',
    defaultCategory: 'exam_forms',
    jkDomicile: true,
    group: 'core',
    enabled: true,
  },
  // 10. University of Jammu
  {
    id: 'jammu-univ-main',
    name: 'University of Jammu & COEJU',
    org: 'University of Jammu',
    url: 'https://www.coeju.com/',
    fallbackUrls: ['https://www.jammuuniversity.ac.in/'],
    parserType: 'html_links',
    defaultCategory: 'exam_forms',
    jkDomicile: true,
    group: 'core',
    enabled: true,
  },
  // 11. Cluster University Srinagar
  {
    id: 'cluster-univ-srinagar',
    name: 'Cluster University Srinagar',
    org: 'Cluster University Srinagar',
    url: 'https://www.cusrinagar.edu.in/Notification/Notification',
    additionalUrls: ['https://www.cusrinagar.edu.in/Result/ResultNotification'],
    fallbackUrls: ['https://www.cusrinagar.edu.in/'],
    parserType: 'html_links',
    defaultCategory: 'cluster_univ',
    jkDomicile: true,
    group: 'core',
    enabled: true,
  },
];

/**
 * All 21 official Regional Railway Recruitment Board (RRB) websites
 * Verified against live DNS records (fixed www.rrbmumbai.gov.in -> rrbmumbai.gov.in,
 * www.rrbsiliguri.gov.in -> rrbsiliguri.gov.in, rrbbhopal.gov.in -> rrbbpl.nic.in).
 */
export const RRB_REGIONAL_SOURCES: OfficialPortalSource[] = [
  { id: 'rrb-jammu', name: 'RRB Jammu-Srinagar', org: 'RRB Jammu-Srinagar', url: 'https://www.rrbjammu.nic.in/', fallbackUrls: ['https://rrbjammu.nic.in/'], parserType: 'html_links', defaultCategory: 'rrb_jobs', jkDomicile: true, group: 'rrb_regional', enabled: true },
  { id: 'rrb-ahmedabad', name: 'RRB Ahmedabad', org: 'RRB Ahmedabad', url: 'https://www.rrbahmedabad.gov.in/', fallbackUrls: ['https://rrbahmedabad.gov.in/'], parserType: 'html_links', defaultCategory: 'rrb_jobs', group: 'rrb_regional', enabled: true },
  { id: 'rrb-ajmer', name: 'RRB Ajmer', org: 'RRB Ajmer', url: 'https://www.rrbajmer.gov.in/', fallbackUrls: ['https://rrbajmer.gov.in/'], parserType: 'html_links', defaultCategory: 'rrb_jobs', group: 'rrb_regional', enabled: true },
  { id: 'rrb-prayagraj', name: 'RRB Prayagraj (Allahabad)', org: 'RRB Prayagraj', url: 'https://www.rrbald.gov.in/', fallbackUrls: ['https://rrbald.gov.in/', 'https://rrbpryj.gov.in/'], parserType: 'html_links', defaultCategory: 'rrb_jobs', group: 'rrb_regional', enabled: true },
  { id: 'rrb-bengaluru', name: 'RRB Bengaluru', org: 'RRB Bengaluru', url: 'https://www.rrbbnc.gov.in/', fallbackUrls: ['https://rrbbnc.gov.in/'], parserType: 'html_links', defaultCategory: 'rrb_jobs', group: 'rrb_regional', enabled: true },
  { id: 'rrb-bhopal', name: 'RRB Bhopal', org: 'RRB Bhopal', url: 'https://rrbbpl.nic.in/', fallbackUrls: ['https://www.rrbbpl.nic.in/'], parserType: 'html_links', defaultCategory: 'rrb_jobs', group: 'rrb_regional', enabled: true },
  { id: 'rrb-bhubaneswar', name: 'RRB Bhubaneswar', org: 'RRB Bhubaneswar', url: 'https://www.rrbbbs.gov.in/', fallbackUrls: ['https://rrbbbs.gov.in/'], parserType: 'html_links', defaultCategory: 'rrb_jobs', group: 'rrb_regional', enabled: true },
  { id: 'rrb-bilaspur', name: 'RRB Bilaspur', org: 'RRB Bilaspur', url: 'https://rrbbilaspur.gov.in/', parserType: 'html_links', defaultCategory: 'rrb_jobs', group: 'rrb_regional', enabled: true },
  { id: 'rrb-chandigarh', name: 'RRB Chandigarh', org: 'RRB Chandigarh', url: 'https://www.rrbcdg.gov.in/', fallbackUrls: ['https://rrbcdg.gov.in/'], parserType: 'html_links', defaultCategory: 'rrb_jobs', group: 'rrb_regional', enabled: true },
  { id: 'rrb-chennai', name: 'RRB Chennai', org: 'RRB Chennai', url: 'https://www.rrbchennai.gov.in/', fallbackUrls: ['https://rrbchennai.gov.in/'], parserType: 'html_links', defaultCategory: 'rrb_jobs', group: 'rrb_regional', enabled: true },
  { id: 'rrb-gorakhpur', name: 'RRB Gorakhpur', org: 'RRB Gorakhpur', url: 'https://www.rrbgkp.gov.in/', fallbackUrls: ['https://rrbgkp.gov.in/'], parserType: 'html_links', defaultCategory: 'rrb_jobs', group: 'rrb_regional', enabled: true },
  { id: 'rrb-guwahati', name: 'RRB Guwahati', org: 'RRB Guwahati', url: 'https://www.rrbguwahati.gov.in/', fallbackUrls: ['https://rrbguwahati.gov.in/'], parserType: 'html_links', defaultCategory: 'rrb_jobs', group: 'rrb_regional', enabled: true },
  { id: 'rrb-kolkata', name: 'RRB Kolkata', org: 'RRB Kolkata', url: 'https://www.rrbkolkata.gov.in/', fallbackUrls: ['https://rrbkolkata.gov.in/'], parserType: 'html_links', defaultCategory: 'rrb_jobs', group: 'rrb_regional', enabled: true },
  { id: 'rrb-malda', name: 'RRB Malda', org: 'RRB Malda', url: 'https://www.rrbmalda.gov.in/', fallbackUrls: ['https://rrbmalda.gov.in/'], parserType: 'html_links', defaultCategory: 'rrb_jobs', group: 'rrb_regional', enabled: true },
  { id: 'rrb-mumbai', name: 'RRB Mumbai', org: 'RRB Mumbai', url: 'https://rrbmumbai.gov.in/', parserType: 'html_links', defaultCategory: 'rrb_jobs', group: 'rrb_regional', enabled: true },
  { id: 'rrb-muzaffarpur', name: 'RRB Muzaffarpur', org: 'RRB Muzaffarpur', url: 'https://www.rrbmuzaffarpur.gov.in/', fallbackUrls: ['https://rrbmuzaffarpur.gov.in/'], parserType: 'html_links', defaultCategory: 'rrb_jobs', group: 'rrb_regional', enabled: true },
  { id: 'rrb-patna', name: 'RRB Patna', org: 'RRB Patna', url: 'https://www.rrbpatna.gov.in/', fallbackUrls: ['https://rrbpatna.gov.in/'], parserType: 'html_links', defaultCategory: 'rrb_jobs', group: 'rrb_regional', enabled: true },
  { id: 'rrb-ranchi', name: 'RRB Ranchi', org: 'RRB Ranchi', url: 'https://www.rrbranchi.gov.in/', fallbackUrls: ['https://rrbranchi.gov.in/'], parserType: 'html_links', defaultCategory: 'rrb_jobs', group: 'rrb_regional', enabled: true },
  { id: 'rrb-secunderabad', name: 'RRB Secunderabad', org: 'RRB Secunderabad', url: 'https://rrbsecunderabad.gov.in/', parserType: 'html_links', defaultCategory: 'rrb_jobs', group: 'rrb_regional', enabled: true },
  { id: 'rrb-siliguri', name: 'RRB Siliguri', org: 'RRB Siliguri', url: 'https://rrbsiliguri.gov.in/', parserType: 'html_links', defaultCategory: 'rrb_jobs', group: 'rrb_regional', enabled: true },
  { id: 'rrb-thiruvananthapuram', name: 'RRB Thiruvananthapuram', org: 'RRB Thiruvananthapuram', url: 'https://www.rrbthiruvananthapuram.gov.in/', parserType: 'html_links', defaultCategory: 'rrb_jobs', group: 'rrb_regional', enabled: true },
];

const NON_OFFICIAL_HOSTS_BLOCKLIST = new Set([
  'cscdost.com',
  'www.cscdost.com',
  'localhost',
  '127.0.0.1',
  'google.com',
  'www.google.com',
  'youtube.com',
  'www.youtube.com',
  'youtu.be',
  'facebook.com',
  'www.facebook.com',
  'whatsapp.com',
  'chat.whatsapp.com',
  't.me',
  'telegram.me',
  'instagram.com',
  'x.com',
  'twitter.com',
]);

function normalizeHost(host: string): string {
  return host.toLowerCase().replace(/^www\./, '').trim();
}

function isOfficialDomainShape(hostname: string): boolean {
  const h = hostname.toLowerCase();
  if (NON_OFFICIAL_HOSTS_BLOCKLIST.has(h) || NON_OFFICIAL_HOSTS_BLOCKLIST.has(normalizeHost(h))) {
    return false;
  }
  return (
    /\.(gov|nic|edu|ac|res|bank)\.in$/i.test(h) ||
    h.endsWith('.ibps.in') ||
    h === 'ibps.in' ||
    h.endsWith('kashmiruniversity.net') ||
    h.endsWith('coeju.com') ||
    h.endsWith('jkbank.com') ||
    h.endsWith('sscnwr.org') ||
    h.endsWith('sscer.org') ||
    h.endsWith('parikshasaarthi.in')
  );
}

function inferPortalMetaFromHost(
  host: string,
  samplePost?: SarkariItem
): { name: string; org: string; category: SarkariItem['category']; jkDomicile?: boolean } {
  const h = normalizeHost(host);
  if (h.includes('ignou')) return { name: `IGNOU Portal (${h})`, org: 'IGNOU', category: 'ignou' };
  if (h.includes('nta')) return { name: `NTA Examination Portal (${h})`, org: 'NTA', category: 'nta' };
  if (h.includes('scholarship')) return { name: `National Scholarship Portal (${h})`, org: 'NSP', category: 'scholarships' };
  if (h.includes('fcsca.jk') || h.includes('smartpds')) return { name: `J&K FCS&CA Portal (${h})`, org: 'J&K FCS&CA', category: 'govt_schemes', jkDomicile: true };
  if (h.includes('apprenticeshipindia')) return { name: `NAPS Apprenticeship Portal (${h})`, org: 'NAPS India', category: 'jobs' };
  if (h.includes('kashmiruniversity') || h.includes('uok.edu.in')) return { name: `University of Kashmir (${h})`, org: 'University of Kashmir', category: 'exam_forms', jkDomicile: true };
  if (h.includes('coeju') || h.includes('jammuuniversity')) return { name: `University of Jammu (${h})`, org: 'University of Jammu', category: 'exam_forms', jkDomicile: true };
  if (h.includes('ibps')) return { name: `IBPS Portal (${h})`, org: 'IBPS', category: 'banking_jobs' };
  if (h.includes('cgept')) return { name: `Indian Coast Guard / CGEPT (${h})`, org: 'Indian Coast Guard', category: 'army_jobs' };
  return {
    name: samplePost?.org ? `${samplePost.org} (${h})` : `Official Portal (${h})`,
    org: samplePost?.org || samplePost?.institution || h,
    category: samplePost?.category || 'jobs',
    jkDomicile: samplePost?.jkDomicile,
  };
}

/**
 * Dynamically merges CORE_OFFICIAL_SOURCES, all 21 RRB_REGIONAL_SOURCES,
 * and every verified official portal linked across existing posts in SARKARI_DATA + customPosts.
 */
export function getAllVerifiedPortalSources(): OfficialPortalSource[] {
  const result: OfficialPortalSource[] = [
    ...CORE_OFFICIAL_SOURCES,
    ...RRB_REGIONAL_SOURCES,
  ];
  const coveredHosts = new Set<string>();
  for (const s of result) {
    for (const u of [s.url, s.publicPortalUrl, ...(s.additionalUrls || []), ...(s.fallbackUrls || [])]) {
      if (!u) continue;
      try {
        coveredHosts.add(normalizeHost(new URL(u).hostname));
      } catch {}
    }
  }

  const allPosts: SarkariItem[] = [...(getCustomSarkariPosts() as SarkariItem[]), ...SARKARI_DATA];
  const discoveredByHost = new Map<string, { url: string; samplePost: SarkariItem }>();

  for (const post of allPosts) {
    if (!post) continue;
    const candidates = [post.officialLink, post.officialApplicationUrl, post.officialNotificationUrl];
    for (const raw of candidates) {
      if (!raw || typeof raw !== 'string' || !/^https?:\/\//i.test(raw.trim())) continue;
      try {
        const u = new URL(raw.trim());
        const normHost = normalizeHost(u.hostname);
        if (coveredHosts.has(normHost) || discoveredByHost.has(normHost)) continue;
        if (!isOfficialDomainShape(u.hostname)) continue;
        // Monitor the portal root (not individual deep PDF links) so new notices are discovered
        const portalRoot = `${u.protocol}//${u.hostname}/`;
        discoveredByHost.set(normHost, { url: portalRoot, samplePost: post });
      } catch {
        // Ignore malformed URLs
      }
    }
  }

  for (const [host, info] of Array.from(discoveredByHost.entries()).sort((a, b) => a[0].localeCompare(b[0]))) {
    const meta = inferPortalMetaFromHost(host, info.samplePost);
    let primaryUrl = info.url;
    let fallbackUrls: string[] | undefined;

    if (host === 'ignou.ac.in') {
      primaryUrl = 'https://www.ignou.ac.in/announcements/0';
      fallbackUrls = [info.url];
    } else if (host === 'nta.ac.in') {
      primaryUrl = 'https://www.nta.ac.in/NoticeBoardArchive';
      fallbackUrls = ['https://www.nta.ac.in/', 'https://exams.nta.ac.in/'];
    } else if (host === 'scholarships.gov.in') {
      primaryUrl = 'https://scholarships.gov.in/';
    }

    result.push({
      id: `portal-${host.replace(/[^a-z0-9]+/g, '-')}`,
      name: meta.name,
      org: meta.org,
      url: primaryUrl,
      fallbackUrls,
      parserType: 'html_links',
      defaultCategory: meta.category,
      jkDomicile: meta.jkDomicile,
      group: 'existing_portal',
      enabled: true,
    });
  }

  return result;
}

/**
 * Checks whether an IPv4 or IPv6 address belongs to loopback, private, link-local, or reserved ranges.
 */
export function isPrivateOrReservedIp(ip: string): boolean {
  if (!ip) return true;
  if (net.isIPv4(ip)) {
    const parts = ip.split('.').map((n) => parseInt(n, 10));
    if (parts.length !== 4 || parts.some((n) => Number.isNaN(n))) return true;
    const [a, b] = parts;
    if (a === 0 || a === 10 || a === 127) return true;
    if (a === 169 && b === 254) return true; // Cloud metadata & link-local
    if (a === 172 && b >= 16 && b <= 31) return true;
    if (a === 192 && b === 168) return true;
    if (a === 100 && b >= 64 && b <= 127) return true; // CGNAT
    if (a >= 224) return true; // Multicast / reserved
    return false;
  }
  if (net.isIPv6(ip)) {
    const lower = ip.toLowerCase();
    if (lower === '::1' || lower === '::' || lower.startsWith('fc') || lower.startsWith('fd') || lower.startsWith('fe80')) {
      return true;
    }
    if (lower.startsWith('::ffff:')) {
      return isPrivateOrReservedIp(lower.slice(7));
    }
    return false;
  }
  return true;
}

/**
 * Validates that an outbound URL uses http/https, points to an allowlisted official host,
 * and does not resolve to private/loopback/link-local addresses.
 * Returns verified public IPv4 addresses when available to support safe IPv4 fallback.
 */
export async function validateOutboundOfficialUrl(
  rawUrl: string,
  allowedHosts: Set<string>
): Promise<{
  ok: boolean;
  url?: URL;
  ipv4Addresses?: string[];
  errorCategory?: 'dns' | 'allowlist';
  errorCode?: string;
  reason?: string;
}> {
  let parsed: URL;
  try {
    parsed = new URL(rawUrl);
  } catch {
    return { ok: false, errorCategory: 'allowlist', reason: 'Invalid URL format' };
  }

  if (parsed.protocol !== 'https:' && parsed.protocol !== 'http:') {
    return { ok: false, errorCategory: 'allowlist', reason: `Blocked protocol ${parsed.protocol}` };
  }

  const host = parsed.hostname.toLowerCase();
  const normHost = normalizeHost(host);
  if (
    host === 'localhost' ||
    host.endsWith('.local') ||
    host.endsWith('.internal') ||
    net.isIP(host) !== 0
  ) {
    return { ok: false, errorCategory: 'allowlist', reason: 'Direct IP or local host blocked' };
  }

  const hostAllowed =
    allowedHosts.has(normHost) ||
    allowedHosts.has(host) ||
    isOfficialDomainShape(host);
  if (!hostAllowed) {
    return { ok: false, errorCategory: 'allowlist', reason: `Host ${host} is outside verified official portal allowlist` };
  }

  const ipv4Addresses: string[] = [];
  try {
    const records = await dns.lookup(host, { all: true, verbatim: true });
    if (!records || records.length === 0) {
      return { ok: false, errorCategory: 'dns', errorCode: 'ENODATA', reason: `DNS lookup returned no IP addresses for ${host}` };
    }
    for (const rec of records) {
      if (isPrivateOrReservedIp(rec.address)) {
        return { ok: false, errorCategory: 'allowlist', reason: `Host ${host} resolved to private/reserved IP` };
      }
      if (rec.family === 4 && net.isIPv4(rec.address)) {
        ipv4Addresses.push(rec.address);
      }
    }
  } catch (err: any) {
    const code = String(err?.code || 'DNS_ERROR');
    return {
      ok: false,
      errorCategory: 'dns',
      errorCode: code,
      reason: `DNS resolution failed for ${host} (${code}: ${err?.message || 'host not found'})`,
    };
  }

  return { ok: true, url: parsed, ipv4Addresses };
}

export function buildAllowedOfficialHostsSet(sources: OfficialPortalSource[]): Set<string> {
  const set = new Set<string>();
  for (const s of sources) {
    for (const u of [s.url, s.publicPortalUrl, ...(s.additionalUrls || []), ...(s.fallbackUrls || [])]) {
      if (!u) continue;
      try {
        const h = new URL(u).hostname.toLowerCase();
        set.add(h);
        set.add(normalizeHost(h));
      } catch {}
    }
  }
  return set;
}
