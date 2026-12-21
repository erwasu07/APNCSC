import dns from 'dns/promises';
import net from 'net';
import { SARKARI_DATA, type SarkariItem } from '../data/sarkariData';
import { getCustomSarkariPosts } from '../dbServer';

export type PortalSourceGroup = 'core' | 'rrb_regional' | 'existing_portal';

export type PortalParserType =
  | 'html_links'
  | 'html_table'
  | 'ssc_api'
  | 'rss_or_html'
  | 'wp_json_or_html'
  | 'nta_s3waas'
  | 'nsp_scholarships'
  | 'naps_api'
  | 'cusrinagar_partial'
  | 'coeju_onclick';

export interface PortalPostEndpoint {
  url: string;
  body: string;
  contentType?: string;
  label?: string;
}

export interface OfficialPortalSource {
  id: string;
  name: string;
  org: string;
  url: string;
  /** Public homepage URL shown in generated articles when `url` is a JSON API or AJAX partial endpoint */
  publicPortalUrl?: string;
  /** Additional verified subpages (e.g., Results + Notifications) scanned alongside `url` */
  additionalUrls?: string[];
  /** Permitted public POST/AJAX table endpoints (e.g., CUSrinagar NotificationListPartial) */
  postEndpoints?: PortalPostEndpoint[];
  /** Authoritative fallback mirrors tried only if primary URL fails, is restricted, or yields 0 notices */
  fallbackUrls?: string[];
  /** Optional parser type override when fallback URLs use a different structure (e.g., SSC Central JSON API) */
  fallbackParserType?: PortalParserType;
  /** Optional exam/topic filter regex applied when reading from a shared central notice board (e.g. NTA Central -> NEET/JEE/CSIR) */
  centralFallbackFilterPattern?: string;
  /** Human-readable extraction strategy label for diagnostic reporting */
  extractionMethodLabel?: string;
  /** Indicates this source is a Regional RRB sharing central CEN notices */
  rrbRegionTag?: string;
  /** Distinguishes active public notice feeds from verified candidate login/application shells (Phase 5) */
  portalRole?: 'notice_feed' | 'login_only';
  parserType: PortalParserType;
  defaultCategory: SarkariItem['category'];
  jkDomicile?: boolean;
  group: PortalSourceGroup;
  enabled: boolean;
}

const SSC_CENTRAL_NOTICE_API =
  'https://ssc.gov.in/api/general-website/portal/notice-boards?page=1&limit=30&attributes=headline&contentType=notice-boards';

const RRB_CENTRAL_FALLBACK_URLS = [
  'https://rrb.indianrailways.gov.in/',
  'https://www.rrbapply.gov.in/',
];

const NTA_CENTRAL_FALLBACK_URLS = [
  'https://exams.nta.nic.in/',
  'https://www.nta.ac.in/NoticeBoardArchive',
  'https://www.nta.ac.in/',
  'https://exams.nta.ac.in/',
];

/**
 * Core requested official government, banking, education, and university portals
 * plus RRB Central & all 21 official Regional RRB websites.
 * All domains, endpoints, and central fallbacks verified against authoritative official government portals.
 */
export const CORE_OFFICIAL_SOURCES: OfficialPortalSource[] = [
  // 1. JKSSB (Priority #1 — verified Whatsnew.html & SelectionList.html via strict ISRG Root YR cross-cert chain)
  {
    id: 'jkssb-main',
    name: 'JKSSB Official Portal',
    org: 'JKSSB',
    url: 'https://jkssb.nic.in/Whatsnew.html',
    publicPortalUrl: 'https://jkssb.nic.in/',
    additionalUrls: ['https://jkssb.nic.in/SelectionList.html'],
    fallbackUrls: ['https://jkssb.nic.in/', 'https://www.jkssb.nic.in/'],
    parserType: 'html_table',
    extractionMethodLabel: 'HTML Table Adapter (Strict Verified CA Chain)',
    defaultCategory: 'jkssb',
    jkDomicile: true,
    group: 'core',
    enabled: true,
  },
  // 2. SSC (Central via verified public JSON NoticeBoard API + North Western Region with permitted SSC Central fallback)
  {
    id: 'ssc-central',
    name: 'Staff Selection Commission (SSC)',
    org: 'SSC',
    url: SSC_CENTRAL_NOTICE_API,
    publicPortalUrl: 'https://ssc.gov.in/',
    fallbackUrls: ['https://www.sscer.org/', 'https://ssc.gov.in/'],
    parserType: 'ssc_api',
    extractionMethodLabel: 'Official SSC Public JSON API',
    defaultCategory: 'ssc_jobs',
    group: 'core',
    enabled: true,
  },
  {
    id: 'ssc-nwr',
    name: 'SSC North Western Region (J&K / Chandigarh)',
    org: 'SSC NWR',
    url: 'https://www.sscnwr.org/',
    publicPortalUrl: 'https://www.sscnwr.org/',
    fallbackUrls: ['https://sscnwr.org/', SSC_CENTRAL_NOTICE_API],
    fallbackParserType: 'ssc_api',
    extractionMethodLabel: 'Regional HTML + Permitted SSC Central API Fallback',
    parserType: 'html_links',
    defaultCategory: 'ssc_jobs',
    jkDomicile: true,
    group: 'core',
    enabled: true,
  },
  // 3. UPSC (Verified live: official /rss-feed/ serves current Recruitment Advertisement PDFs + pubDates)
  {
    id: 'upsc-whatsnew',
    name: 'UPSC Official Portal (What’s New & Notices)',
    org: 'UPSC',
    url: 'https://www.upsc.gov.in/rss-feed/',
    publicPortalUrl: 'https://www.upsc.gov.in/whats-new/',
    additionalUrls: ['https://www.upsc.gov.in/whats-new/'],
    fallbackUrls: [
      'https://www.upsc.gov.in/active-examinations/',
      'https://upsconline.nic.in/',
      'https://upsconline.gov.in/',
    ],
    parserType: 'rss_or_html',
    extractionMethodLabel: 'Official UPSC RSS Feed + What’s New HTML Adapter',
    defaultCategory: 'jobs',
    group: 'core',
    enabled: true,
  },
  // 4. IBPS (Dedicated WordPress REST API + RSS + official CRP recruitment subpages)
  {
    id: 'ibps-main',
    name: 'IBPS Official Portal',
    org: 'IBPS',
    url: 'https://www.ibps.in/index.php/wp-json/wp/v2/posts?per_page=20',
    publicPortalUrl: 'https://www.ibps.in/',
    additionalUrls: ['https://www.ibps.in/', 'https://www.ibps.in/index.php/feed/'],
    fallbackUrls: [
      'https://www.ibps.in/wp-json/wp/v2/posts?per_page=20',
      'https://www.ibps.in/feed/',
      'https://www.ibps.in/index.php/crp-po-mt/',
      'https://www.ibps.in/index.php/crp-clerical-cadre/',
      'https://www.ibps.in/index.php/crp-rrb/',
      'https://www.ibps.in/index.php/crp-specialist-officers/',
      'https://www.ibps.in/index.php/management-trainees-xvi/',
    ],
    parserType: 'wp_json_or_html',
    extractionMethodLabel: 'IBPS WP REST API + RSS + Official CRP Notice Adapter',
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
    fallbackUrls: ['https://www.rrbapply.gov.in/', 'https://indianrailways.gov.in/railwayboard/view_section.jsp?lang=0&id=0,7,1281'],
    parserType: 'html_table',
    extractionMethodLabel: 'Official Indian Railways RRB Directory & Table Adapter',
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
    additionalUrls: ['https://joinindianarmy.nic.in/latest-rally-jco-or.htm', 'https://joinindianarmy.nic.in/final-result-jco-or.htm'],
    fallbackUrls: ['https://www.joinindianarmy.nic.in/'],
    parserType: 'html_links',
    extractionMethodLabel: 'Official Army Portal & Rally/Result Subpages',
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
    publicPortalUrl: 'https://www.jkbank.com/others/common/jobs.php',
    fallbackUrls: ['https://jkb.bank.in/', 'https://www.jkbank.com/'],
    parserType: 'html_table',
    extractionMethodLabel: 'HTML Recruitment Table Adapter',
    defaultCategory: 'banking_jobs',
    jkDomicile: true,
    group: 'core',
    enabled: true,
  },
  // 8. JKBOSE (Updated primary to active official jkbose.jk.gov.in + jkresults.nic.in for Class 10/11/12 Results)
  {
    id: 'jkbose-main',
    name: 'JKBOSE Official Portal & Results',
    org: 'JKBOSE',
    url: 'https://jkbose.jk.gov.in/',
    publicPortalUrl: 'https://jkbose.jk.gov.in/',
    additionalUrls: ['https://jkresults.nic.in/'],
    fallbackUrls: ['https://jkbose.nic.in/'],
    parserType: 'html_table',
    extractionMethodLabel: 'JKBOSE Primary + Official JKResults Portal',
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
    publicPortalUrl: 'https://www.kashmiruniversity.net/',
    additionalUrls: ['https://www.kashmiruniversity.net/events.aspx', 'https://egov.uok.edu.in/'],
    fallbackUrls: [
      'https://uok.edu.in/',
      'https://egov.kashmiruniversity.ac.in/',
    ],
    parserType: 'html_table',
    extractionMethodLabel: 'KU Main + eGov Notice Table Adapter',
    defaultCategory: 'exam_forms',
    jkDomicile: true,
    group: 'core',
    enabled: true,
  },
  // 10. University of Jammu & COEJU (Supports onclick="window.open('det.aspx?...')" links!)
  {
    id: 'jammu-univ-main',
    name: 'University of Jammu & COEJU',
    org: 'University of Jammu',
    url: 'https://www.coeju.com/',
    publicPortalUrl: 'https://www.coeju.com/',
    additionalUrls: ['https://www.jammuuniversity.ac.in/'],
    fallbackUrls: ['https://www.jammuuniversity.ac.in/'],
    parserType: 'coeju_onclick',
    extractionMethodLabel: 'COEJU OnClick & HTML Notice Adapter',
    defaultCategory: 'exam_forms',
    jkDomicile: true,
    group: 'core',
    enabled: true,
  },
  // 11. Cluster University Srinagar (Uses verified official public AJAX table partials!)
  {
    id: 'cluster-univ-srinagar',
    name: 'Cluster University Srinagar',
    org: 'Cluster University Srinagar',
    url: 'https://www.cusrinagar.edu.in/Notification/Notification',
    publicPortalUrl: 'https://www.cusrinagar.edu.in/Notification/Notification',
    postEndpoints: [
      {
        url: 'https://www.cusrinagar.edu.in/Notification/NotificationListPartial',
        body: 'parameter=%7B%22PageInfo%22%3A%7B%22PageNumber%22%3A1%2C%22PageSize%22%3A20%7D%7D',
        contentType: 'application/x-www-form-urlencoded',
        label: 'Notifications Table Partial',
      },
      {
        url: 'https://www.cusrinagar.edu.in/Result/ResultNotificationList',
        body: 'parameter=%7B%22PageInfo%22%3A%7B%22PageNumber%22%3A1%2C%22PageSize%22%3A15%7D%7D',
        contentType: 'application/x-www-form-urlencoded',
        label: 'Result Notifications Table Partial',
      },
    ],
    fallbackUrls: ['https://www.cusrinagar.edu.in/Result/ResultNotification', 'https://www.cusrinagar.edu.in/'],
    parserType: 'cusrinagar_partial',
    extractionMethodLabel: 'Official CUSrinagar Table Partial Adapter',
    defaultCategory: 'cluster_univ',
    jkDomicile: true,
    group: 'core',
    enabled: true,
  },
];

/**
 * All 21 official Regional Railway Recruitment Board (RRB) websites verified against the
 * official Indian Railways directory (`indianrailways.gov.in` / `rrb.indianrailways.gov.in`).
 * Each regional portal keeps its exact regional domain and notice/result pages first,
 * and falls back ONLY to verified official central RRB notice boards for common CEN updates
 * (which are deduplicated across all 21 regions in dedupEngine while preserving region-specific
 * results, admit cards, and RRB Jammu-Srinagar notices independently).
 */
export const RRB_REGIONAL_SOURCES: OfficialPortalSource[] = [
  {
    id: 'rrb-jammu',
    name: 'RRB Jammu-Srinagar',
    org: 'RRB Jammu-Srinagar',
    rrbRegionTag: 'jammu',
    url: 'https://www.rrbjammu.nic.in/',
    publicPortalUrl: 'https://www.rrbjammu.nic.in/',
    additionalUrls: ['https://www.rrbjammu.nic.in/results.html'],
    fallbackUrls: ['https://rrbjammu.nic.in/', ...RRB_CENTRAL_FALLBACK_URLS],
    parserType: 'html_table',
    extractionMethodLabel: 'Regional RRB Table + Central CEN Fallback',
    defaultCategory: 'rrb_jobs',
    jkDomicile: true,
    group: 'rrb_regional',
    enabled: true,
  },
  {
    id: 'rrb-ahmedabad',
    name: 'RRB Ahmedabad',
    org: 'RRB Ahmedabad',
    rrbRegionTag: 'ahmedabad',
    url: 'https://www.rrbahmedabad.gov.in/',
    publicPortalUrl: 'https://www.rrbahmedabad.gov.in/',
    fallbackUrls: ['https://rrbahmedabad.gov.in/', ...RRB_CENTRAL_FALLBACK_URLS],
    parserType: 'html_table',
    extractionMethodLabel: 'Regional RRB Table + Central CEN Fallback',
    defaultCategory: 'rrb_jobs',
    group: 'rrb_regional',
    enabled: true,
  },
  {
    id: 'rrb-ajmer',
    name: 'RRB Ajmer',
    org: 'RRB Ajmer',
    rrbRegionTag: 'ajmer',
    url: 'https://www.rrbajmer.gov.in/',
    publicPortalUrl: 'https://www.rrbajmer.gov.in/',
    fallbackUrls: ['https://rrbajmer.gov.in/', ...RRB_CENTRAL_FALLBACK_URLS],
    parserType: 'html_table',
    extractionMethodLabel: 'Regional RRB Table + Central CEN Fallback',
    defaultCategory: 'rrb_jobs',
    group: 'rrb_regional',
    enabled: true,
  },
  {
    id: 'rrb-prayagraj',
    name: 'RRB Prayagraj (Allahabad)',
    org: 'RRB Prayagraj',
    rrbRegionTag: 'prayagraj',
    url: 'https://www.rrbald.gov.in/',
    publicPortalUrl: 'https://www.rrbald.gov.in/',
    additionalUrls: ['https://rrbpryj.gov.in/'],
    fallbackUrls: ['https://rrbald.gov.in/', ...RRB_CENTRAL_FALLBACK_URLS],
    parserType: 'html_table',
    extractionMethodLabel: 'Regional RRB Table + Central CEN Fallback',
    defaultCategory: 'rrb_jobs',
    group: 'rrb_regional',
    enabled: true,
  },
  {
    id: 'rrb-bengaluru',
    name: 'RRB Bengaluru',
    org: 'RRB Bengaluru',
    rrbRegionTag: 'bengaluru',
    url: 'https://www.rrbbnc.gov.in/',
    publicPortalUrl: 'https://www.rrbbnc.gov.in/',
    fallbackUrls: ['https://rrbbnc.gov.in/', ...RRB_CENTRAL_FALLBACK_URLS],
    parserType: 'html_table',
    extractionMethodLabel: 'Regional RRB Table + Central CEN Fallback',
    defaultCategory: 'rrb_jobs',
    group: 'rrb_regional',
    enabled: true,
  },
  {
    id: 'rrb-bhopal',
    name: 'RRB Bhopal',
    org: 'RRB Bhopal',
    rrbRegionTag: 'bhopal',
    url: 'https://rrbbhopal.gov.in/',
    publicPortalUrl: 'https://rrbbhopal.gov.in/',
    additionalUrls: ['https://rrbbpl.nic.in/'],
    fallbackUrls: ['https://www.rrbbpl.nic.in/', ...RRB_CENTRAL_FALLBACK_URLS],
    parserType: 'html_table',
    extractionMethodLabel: 'Regional RRB Table + Central CEN Fallback',
    defaultCategory: 'rrb_jobs',
    group: 'rrb_regional',
    enabled: true,
  },
  {
    id: 'rrb-bhubaneswar',
    name: 'RRB Bhubaneswar',
    org: 'RRB Bhubaneswar',
    rrbRegionTag: 'bhubaneswar',
    url: 'https://www.rrbbbs.gov.in/',
    publicPortalUrl: 'https://www.rrbbbs.gov.in/',
    fallbackUrls: ['https://rrbbbs.gov.in/', ...RRB_CENTRAL_FALLBACK_URLS],
    parserType: 'html_table',
    extractionMethodLabel: 'Regional RRB Table + Central CEN Fallback',
    defaultCategory: 'rrb_jobs',
    group: 'rrb_regional',
    enabled: true,
  },
  {
    id: 'rrb-bilaspur',
    name: 'RRB Bilaspur',
    org: 'RRB Bilaspur',
    rrbRegionTag: 'bilaspur',
    url: 'https://rrbbilaspur.gov.in/',
    publicPortalUrl: 'https://rrbbilaspur.gov.in/',
    fallbackUrls: ['https://www.rrbbilaspur.gov.in/', ...RRB_CENTRAL_FALLBACK_URLS],
    parserType: 'html_table',
    extractionMethodLabel: 'Regional RRB Table + Central CEN Fallback',
    defaultCategory: 'rrb_jobs',
    group: 'rrb_regional',
    enabled: true,
  },
  {
    id: 'rrb-chandigarh',
    name: 'RRB Chandigarh',
    org: 'RRB Chandigarh',
    rrbRegionTag: 'chandigarh',
    url: 'https://rrbcdg.gov.in/',
    publicPortalUrl: 'https://rrbcdg.gov.in/',
    fallbackUrls: ['https://www.rrbcdg.gov.in/', ...RRB_CENTRAL_FALLBACK_URLS],
    parserType: 'html_table',
    extractionMethodLabel: 'Regional RRB Table + Central CEN Fallback',
    defaultCategory: 'rrb_jobs',
    group: 'rrb_regional',
    enabled: true,
  },
  {
    id: 'rrb-chennai',
    name: 'RRB Chennai',
    org: 'RRB Chennai',
    rrbRegionTag: 'chennai',
    url: 'https://rrbchennai.gov.in/',
    publicPortalUrl: 'https://rrbchennai.gov.in/',
    fallbackUrls: ['https://www.rrbchennai.gov.in/', ...RRB_CENTRAL_FALLBACK_URLS],
    parserType: 'html_table',
    extractionMethodLabel: 'Regional RRB Table + Central CEN Fallback',
    defaultCategory: 'rrb_jobs',
    group: 'rrb_regional',
    enabled: true,
  },
  {
    id: 'rrb-gorakhpur',
    name: 'RRB Gorakhpur',
    org: 'RRB Gorakhpur',
    rrbRegionTag: 'gorakhpur',
    url: 'https://rrbgkp.gov.in/',
    publicPortalUrl: 'https://rrbgkp.gov.in/',
    fallbackUrls: ['https://www.rrbgkp.gov.in/', ...RRB_CENTRAL_FALLBACK_URLS],
    parserType: 'html_table',
    extractionMethodLabel: 'Regional RRB Table + Central CEN Fallback',
    defaultCategory: 'rrb_jobs',
    group: 'rrb_regional',
    enabled: true,
  },
  {
    id: 'rrb-guwahati',
    name: 'RRB Guwahati',
    org: 'RRB Guwahati',
    rrbRegionTag: 'guwahati',
    url: 'https://www.rrbguwahati.gov.in/',
    publicPortalUrl: 'https://www.rrbguwahati.gov.in/',
    fallbackUrls: ['https://rrbguwahati.gov.in/', ...RRB_CENTRAL_FALLBACK_URLS],
    parserType: 'html_table',
    extractionMethodLabel: 'Regional RRB Table + Central CEN Fallback',
    defaultCategory: 'rrb_jobs',
    group: 'rrb_regional',
    enabled: true,
  },
  {
    id: 'rrb-kolkata',
    name: 'RRB Kolkata',
    org: 'RRB Kolkata',
    rrbRegionTag: 'kolkata',
    url: 'https://rrbkolkata.gov.in/',
    publicPortalUrl: 'https://rrbkolkata.gov.in/',
    fallbackUrls: ['https://www.rrbkolkata.gov.in/', ...RRB_CENTRAL_FALLBACK_URLS],
    parserType: 'html_table',
    extractionMethodLabel: 'Regional RRB Table + Central CEN Fallback',
    defaultCategory: 'rrb_jobs',
    group: 'rrb_regional',
    enabled: true,
  },
  {
    id: 'rrb-malda',
    name: 'RRB Malda',
    org: 'RRB Malda',
    rrbRegionTag: 'malda',
    url: 'https://www.rrbmalda.gov.in/',
    publicPortalUrl: 'https://www.rrbmalda.gov.in/',
    fallbackUrls: ['https://rrbmalda.gov.in/', ...RRB_CENTRAL_FALLBACK_URLS],
    parserType: 'html_table',
    extractionMethodLabel: 'Regional RRB Table + Central CEN Fallback',
    defaultCategory: 'rrb_jobs',
    group: 'rrb_regional',
    enabled: true,
  },
  {
    id: 'rrb-mumbai',
    name: 'RRB Mumbai',
    org: 'RRB Mumbai',
    rrbRegionTag: 'mumbai',
    url: 'https://www.rrbmumbai.gov.in/',
    publicPortalUrl: 'https://www.rrbmumbai.gov.in/',
    fallbackUrls: ['https://rrbmumbai.gov.in/', ...RRB_CENTRAL_FALLBACK_URLS],
    parserType: 'html_table',
    extractionMethodLabel: 'Regional RRB Table + Central CEN Fallback',
    defaultCategory: 'rrb_jobs',
    group: 'rrb_regional',
    enabled: true,
  },
  {
    id: 'rrb-muzaffarpur',
    name: 'RRB Muzaffarpur',
    org: 'RRB Muzaffarpur',
    rrbRegionTag: 'muzaffarpur',
    url: 'https://www.rrbmuzaffarpur.gov.in/',
    publicPortalUrl: 'https://www.rrbmuzaffarpur.gov.in/',
    fallbackUrls: ['https://rrbmuzaffarpur.gov.in/', ...RRB_CENTRAL_FALLBACK_URLS],
    parserType: 'html_table',
    extractionMethodLabel: 'Regional RRB Table + Central CEN Fallback',
    defaultCategory: 'rrb_jobs',
    group: 'rrb_regional',
    enabled: true,
  },
  {
    id: 'rrb-patna',
    name: 'RRB Patna',
    org: 'RRB Patna',
    rrbRegionTag: 'patna',
    url: 'https://rrbpatna.gov.in/',
    publicPortalUrl: 'https://rrbpatna.gov.in/',
    fallbackUrls: ['https://www.rrbpatna.gov.in/', ...RRB_CENTRAL_FALLBACK_URLS],
    parserType: 'html_table',
    extractionMethodLabel: 'Regional RRB Table + Central CEN Fallback',
    defaultCategory: 'rrb_jobs',
    group: 'rrb_regional',
    enabled: true,
  },
  {
    id: 'rrb-ranchi',
    name: 'RRB Ranchi',
    org: 'RRB Ranchi',
    rrbRegionTag: 'ranchi',
    url: 'https://www.rrbranchi.gov.in/',
    publicPortalUrl: 'https://www.rrbranchi.gov.in/',
    fallbackUrls: ['https://rrbranchi.gov.in/', ...RRB_CENTRAL_FALLBACK_URLS],
    parserType: 'html_table',
    extractionMethodLabel: 'Regional RRB Table + Central CEN Fallback',
    defaultCategory: 'rrb_jobs',
    group: 'rrb_regional',
    enabled: true,
  },
  {
    id: 'rrb-secunderabad',
    name: 'RRB Secunderabad',
    org: 'RRB Secunderabad',
    rrbRegionTag: 'secunderabad',
    url: 'https://rrbsecunderabad.gov.in/',
    publicPortalUrl: 'https://rrbsecunderabad.gov.in/',
    fallbackUrls: ['https://www.rrbsecunderabad.gov.in/', ...RRB_CENTRAL_FALLBACK_URLS],
    parserType: 'html_table',
    extractionMethodLabel: 'Regional RRB Table + Central CEN Fallback',
    defaultCategory: 'rrb_jobs',
    group: 'rrb_regional',
    enabled: true,
  },
  {
    id: 'rrb-siliguri',
    name: 'RRB Siliguri',
    org: 'RRB Siliguri',
    rrbRegionTag: 'siliguri',
    url: 'https://www.rrbsiliguri.gov.in/',
    publicPortalUrl: 'https://www.rrbsiliguri.gov.in/',
    fallbackUrls: ['https://rrbsiliguri.gov.in/', ...RRB_CENTRAL_FALLBACK_URLS],
    parserType: 'html_table',
    extractionMethodLabel: 'Regional RRB Table + Central CEN Fallback',
    defaultCategory: 'rrb_jobs',
    group: 'rrb_regional',
    enabled: true,
  },
  {
    id: 'rrb-thiruvananthapuram',
    name: 'RRB Thiruvananthapuram',
    org: 'RRB Thiruvananthapuram',
    rrbRegionTag: 'thiruvananthapuram',
    url: 'https://www.rrbthiruvananthapuram.gov.in/',
    publicPortalUrl: 'https://www.rrbthiruvananthapuram.gov.in/',
    fallbackUrls: ['https://rrbthiruvananthapuram.gov.in/', ...RRB_CENTRAL_FALLBACK_URLS],
    parserType: 'html_table',
    extractionMethodLabel: 'Regional RRB Table + Central CEN Fallback',
    defaultCategory: 'rrb_jobs',
    group: 'rrb_regional',
    enabled: true,
  },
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

/**
 * Narrow, path-scoped allowlist for verified official exam delivery portals linked directly
 * from authoritative government sites (e.g. Join Indian Army CEE admit card links on TCS iON).
 * NEVER allowlists an entire third-party domain automatically — strictly requires BOTH exact
 * hostname AND exact verified path prefix!
 */
export interface NarrowPathAllowRule {
  hostname: string;
  allowedPathPrefixes: string[];
  authorityName: string;
  verifiedViaPortal: string;
}

export const NARROW_VERIFIED_EXTERNAL_PATH_ALLOWLIST: NarrowPathAllowRule[] = [
  {
    hostname: 'cdn.digialm.com',
    // Strictly narrow TCS iON Join Indian Army CEE admit card & candidate portal paths only (Org IDs 2349 & 1258)
    // NEVER allowlists the entire cdn.digialm.com domain.
    allowedPathPrefixes: [
      '/eforms/configuredhtml/2349/',
      '/eforms/configuredhtml/1258/',
      '/eforms/loginaction.do?subaction=viewloginpage&orgid=2349',
      '/eforms/loginaction.do?subaction=viewloginpage&orgid=1258',
      '/eforms/loginaction.do?subaction=viewloginpage&formid=',
      '/per/g27/pub/2349/',
      '/per/g28/pub/2349/',
      '/per/g27/pub/1258/',
      '/per/g28/pub/1258/',
    ],
    authorityName: 'Indian Army (Join Indian Army CEE Admit Card via TCS iON)',
    verifiedViaPortal: 'https://joinindianarmy.nic.in/',
  },
  {
    hostname: 'cdn3.digialm.com',
    allowedPathPrefixes: [
      '/eforms/configuredhtml/2349/',
      '/eforms/loginaction.do?subaction=viewloginpage&orgid=2349',
      '/per/g27/pub/2349/',
    ],
    authorityName: 'Indian Army (Join Indian Army CEE Admit Card via TCS iON CDN3)',
    verifiedViaPortal: 'https://joinindianarmy.nic.in/',
  },
  {
    hostname: 'g27.digialm.com',
    allowedPathPrefixes: [
      '/eforms/configuredhtml/2349/',
      '/eforms/loginaction.do?subaction=viewloginpage&orgid=2349',
      '/per/g27/pub/2349/',
    ],
    authorityName: 'Indian Army (Join Indian Army CEE Portal via TCS iON G27)',
    verifiedViaPortal: 'https://joinindianarmy.nic.in/',
  },
];

/**
 * Checks whether a URL matches an explicitly verified narrow path-scoped external destination.
 * Rejects unrelated paths on the same third-party host (never approves whole third-party domains).
 */
export function isVerifiedNarrowExternalDestination(parsed: URL): { allowed: boolean; rule?: NarrowPathAllowRule } {
  if (parsed.protocol !== 'https:') return { allowed: false };
  const host = parsed.hostname.toLowerCase();
  const pathAndQueryLower = `${parsed.pathname}${parsed.search}`.toLowerCase();

  for (const rule of NARROW_VERIFIED_EXTERNAL_PATH_ALLOWLIST) {
    if (host !== rule.hostname.toLowerCase()) continue;
    if (rule.allowedPathPrefixes.some((prefix) => pathAndQueryLower.startsWith(prefix.toLowerCase()))) {
      return { allowed: true, rule };
    }
  }
  return { allowed: false };
}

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
    h.endsWith('.ntaonline.in') ||
    h === 'ntaonline.in' ||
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

function isStaticFileCdnHost(hostname: string): boolean {
  const h = normalizeHost(hostname);
  return (
    h.endsWith('.s3waas.gov.in') ||
    h.startsWith('cdnbbsr.') ||
    h.startsWith('cdn.') ||
    h.startsWith('cdn3.') ||
    h.startsWith('static.') ||
    h.startsWith('assets.') ||
    h.startsWith('files.') ||
    h.startsWith('media.') ||
    h.includes('digialm.com')
  );
}

/**
 * Dynamically merges CORE_OFFICIAL_SOURCES, all 21 RRB_REGIONAL_SOURCES,
 * and every verified official portal linked across existing published posts in SARKARI_DATA + customPosts.
 */
export function getAllVerifiedPortalSources(): OfficialPortalSource[] {
  const result: OfficialPortalSource[] = [
    ...CORE_OFFICIAL_SOURCES,
    ...RRB_REGIONAL_SOURCES,
  ];
  const coveredHosts = new Set<string>([
    // Already covered by dedicated existing_portal definitions below (prevents duplicate 50th pending portals!)
    'ugcnet.nta.nic.in',
    'exams.nta.nic.in',
    'dgt.gov.in',
    'msde.gov.in',
    'joinindiancoastguard.cdac.in',
  ]);
  for (const s of result) {
    for (const u of [s.url, s.publicPortalUrl, ...(s.additionalUrls || []), ...(s.fallbackUrls || [])]) {
      if (!u) continue;
      try {
        coveredHosts.add(normalizeHost(new URL(u).hostname));
      } catch {}
    }
  }

  // Only published custom posts + static SARKARI_DATA seed monitored portals (never unreviewed drafts!)
  const publishedCustomPosts = (getCustomSarkariPosts() as SarkariItem[]).filter(
    (p) => p && p.publicationStatus !== 'draft'
  );
  const allPosts: SarkariItem[] = [...publishedCustomPosts, ...SARKARI_DATA];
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
        if (isStaticFileCdnHost(u.hostname)) continue;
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
    let publicPortalUrl: string | undefined;
    let additionalUrls: string[] | undefined;
    let fallbackUrls: string[] | undefined;
    let fallbackParserType: PortalParserType | undefined;
    let parserType: PortalParserType = 'html_links';
    let centralFallbackFilterPattern: string | undefined;
    let extractionMethodLabel = 'HTML Noticeboard Adapter';
    let portalRole: 'notice_feed' | 'login_only' = 'notice_feed';

    if (host === 'ignou.ac.in') {
      // Verified live: /announcements/0?nav=6 serves 670 announcement table rows & 459 official PDFs
      primaryUrl = 'https://www.ignou.ac.in/announcements/0?nav=6';
      publicPortalUrl = 'https://www.ignou.ac.in/announcements/0';
      fallbackUrls = ['https://www.ignou.ac.in/'];
      parserType = 'html_table';
      extractionMethodLabel = 'IGNOU Announcements Table Adapter (?nav=6)';
    } else if (host === 'nta.ac.in') {
      primaryUrl = 'https://www.nta.ac.in/NoticeBoardArchive';
      publicPortalUrl = 'https://www.nta.ac.in/';
      additionalUrls = ['https://exams.nta.nic.in/'];
      fallbackUrls = ['https://exams.nta.nic.in/', 'https://www.nta.ac.in/', 'https://exams.nta.ac.in/'];
      fallbackParserType = 'nta_s3waas';
      parserType = 'html_table';
      extractionMethodLabel = 'NTA NoticeBoardArchive + Official Exams NIC S3WaaS Adapter';
    } else if (host === 'neet.nta.nic.in') {
      primaryUrl = 'https://neet.nta.nic.in/public-notices/';
      publicPortalUrl = 'https://neet.nta.nic.in/';
      additionalUrls = ['https://neet.nta.nic.in/'];
      fallbackUrls = NTA_CENTRAL_FALLBACK_URLS;
      fallbackParserType = 'html_table';
      centralFallbackFilterPattern = '\\bneet\\b|national\\s+eligibility\\s+cum\\s+entrance';
      parserType = 'nta_s3waas';
      extractionMethodLabel = 'NEET S3WaaS Public Notices + NTA Central Fallback';
    } else if (host === 'jeemain.nta.nic.in') {
      primaryUrl = 'https://jeemain.nta.nic.in/public-notices/';
      publicPortalUrl = 'https://jeemain.nta.nic.in/';
      additionalUrls = ['https://jeemain.nta.nic.in/'];
      fallbackUrls = NTA_CENTRAL_FALLBACK_URLS;
      fallbackParserType = 'html_table';
      centralFallbackFilterPattern = '\\bjee\\s*(?:\\(?main\\)?)?\\b|joint\\s+entrance\\s+examination';
      parserType = 'nta_s3waas';
      extractionMethodLabel = 'JEE Main S3WaaS Public Notices + NTA Central Fallback';
    } else if (host === 'csirnet.nta.nic.in') {
      // Verified live: root `/` returns HTTP 200 with active Public Notices & PDFs (`/public-notices/` returns HTTP 404!)
      primaryUrl = 'https://csirnet.nta.nic.in/';
      publicPortalUrl = 'https://csirnet.nta.nic.in/';
      fallbackUrls = ['https://csirnet.nta.nic.in/archive/', ...NTA_CENTRAL_FALLBACK_URLS];
      fallbackParserType = 'html_table';
      centralFallbackFilterPattern = '\\bcsir\\b|joint\\s+csir';
      parserType = 'nta_s3waas';
      extractionMethodLabel = 'CSIR NET S3WaaS Public Notices + NTA Central Fallback';
    } else if (host === 'ugcnet.nta.ac.in') {
      // Verified live: active Dec 2026 UGC NET portal on `ugcnet.nta.nic.in/` returns HTTP 200 (`/public-notices/` returns HTTP 404!)
      // Preserve source ID `portal-ugcnet-nta-ac-in` for scan history continuity while scanning active official ugcnet.nta.nic.in first!
      primaryUrl = 'https://ugcnet.nta.nic.in/';
      publicPortalUrl = 'https://ugcnet.nta.nic.in/';
      fallbackUrls = ['https://ugcnet.nta.nic.in/archive/', 'https://ugcnet.nta.ac.in/', ...NTA_CENTRAL_FALLBACK_URLS];
      fallbackParserType = 'html_table';
      centralFallbackFilterPattern = '\\bugc\\s*-?\\s*net\\b';
      parserType = 'nta_s3waas';
      extractionMethodLabel = 'UGC-NET Official S3WaaS (ugcnet.nta.nic.in) + NTA Central Fallback';
    } else if (host === 'scholarships.gov.in') {
      // Verified live: ViewMoreAnnouncement, student-announcements & All-Scholarships serve AY 2026-27 announcements & deadlines
      primaryUrl = 'https://scholarships.gov.in/ViewMoreAnnouncement';
      publicPortalUrl = 'https://scholarships.gov.in/';
      additionalUrls = [
        'https://scholarships.gov.in/student-announcements',
        'https://scholarships.gov.in/All-Scholarships',
      ];
      fallbackUrls = ['https://scholarships.gov.in/'];
      parserType = 'nsp_scholarships';
      extractionMethodLabel = 'NSP Dedicated Announcements & Active Schemes Adapter';
    } else if (host === 'apprenticeshipindia.gov.in') {
      // Official NAPS portal + permitted public opportunities API + verified live DGT & MSDE official notices fallback
      primaryUrl = 'https://www.apprenticeshipindia.gov.in/';
      publicPortalUrl = 'https://www.apprenticeshipindia.gov.in/';
      fallbackUrls = [
        'https://api.apprenticeshipindia.gov.in/opportunities?page=1&page_size=15',
        'https://dgt.gov.in/en',
        'https://msde.gov.in/',
      ];
      fallbackParserType = 'naps_api';
      centralFallbackFilterPattern =
        '\\bapprentice|naps\\b|skill\\s+india|dgt\\b|iti\\b|craftsmen|training|recruitment|advertisement|extension';
      parserType = 'naps_api';
      extractionMethodLabel = 'NAPS Official Portal + Public Opportunities API & DGT/MSDE Fallback';
    } else if (host === 'cnr.nic.in') {
      // Verified live: cnr.nic.in is NTA's authenticated application-form login gateway (returns "Please enter complete correct url." at root)
      portalRole = 'login_only';
      parserType = 'html_links';
      extractionMethodLabel = 'Verified Candidate Application / Login Portal (Login-Only, Non-Feed)';
    } else if (host === 'onlinerr.ignou.ac.in') {
      // Verified live: onlinerr.ignou.ac.in is IGNOU's Samarth Student Re-Registration login portal (announcements live on ignou.ac.in)
      portalRole = 'login_only';
      parserType = 'html_links';
      extractionMethodLabel = 'IGNOU Samarth Re-Registration Portal (Login-Only, Non-Feed)';
    } else if (host === 'exam.ignou.ac.in' || host === 'ignou.samarth.edu.in' || host === 'ignouadmission.samarth.edu.in') {
      fallbackUrls = ['https://www.ignou.ac.in/announcements/0?nav=6'];
      centralFallbackFilterPattern =
        host === 'exam.ignou.ac.in'
          ? 'exam|hall\\s*ticket|date\\s*sheet|tee|re-?evaluation|result'
          : 'admission|fresh\\s*admission|odl|online\\s*programme';
      parserType = 'html_table';
      extractionMethodLabel = 'IGNOU Portal + Central Announcements Fallback';
    } else if (host === 'ibpsreg.ibps.in') {
      fallbackUrls = [
        'https://www.ibps.in/index.php/wp-json/wp/v2/posts?per_page=20',
        'https://www.ibps.in/index.php/feed/',
        'https://www.ibps.in/',
      ];
      fallbackParserType = 'wp_json_or_html';
      parserType = 'wp_json_or_html';
      extractionMethodLabel = 'IBPS Registration Portal + Official IBPS Feed Fallback';
    } else if (host === 'fcsca.jk.gov.in') {
      primaryUrl = 'https://fcsca.jk.gov.in/';
      publicPortalUrl = 'https://fcsca.jk.gov.in/';
      additionalUrls = ['https://fcsca.jk.gov.in/orders-notifications/', 'https://fcsca.jk.gov.in/whats-new/'];
      parserType = 'html_table';
      extractionMethodLabel = 'J&K FCS&CA Orders & Notice Table Adapter';
    } else if (host === 'jk.smartpds.nic.in') {
      primaryUrl = 'https://jk.smartpds.nic.in/';
      publicPortalUrl = 'https://jk.smartpds.nic.in/';
      fallbackUrls = ['https://fcsca.jk.gov.in/orders-notifications/', 'https://fcsca.jk.gov.in/'];
      parserType = 'html_table';
      extractionMethodLabel = 'J&K SmartPDS + FCS&CA Notice Adapter';
    } else if (host === 'cgept.parikshasaarthi.in') {
      primaryUrl = 'https://cgept.parikshasaarthi.in/';
      publicPortalUrl = 'https://cgept.parikshasaarthi.in/';
      fallbackUrls = ['https://joinindiancoastguard.cdac.in/cgept/', 'https://joinindiancoastguard.cdac.in/'];
      parserType = 'html_table';
      extractionMethodLabel = 'Coast Guard CGEPT + Official CDAC Portal Adapter';
    }

    result.push({
      id: `portal-${host.replace(/[^a-z0-9]+/g, '-')}`,
      name: meta.name,
      org: meta.org,
      url: primaryUrl,
      publicPortalUrl,
      additionalUrls,
      fallbackUrls,
      fallbackParserType,
      centralFallbackFilterPattern,
      extractionMethodLabel,
      portalRole,
      parserType,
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
 * Validates that an outbound URL uses http/https, points to an allowlisted official host
 * OR an explicitly verified narrow path-scoped exam destination (never a whole third-party domain),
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
  hasIpv6?: boolean;
  narrowExternalRule?: NarrowPathAllowRule;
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

  const narrowCheck = isVerifiedNarrowExternalDestination(parsed);
  const hostAllowed =
    allowedHosts.has(normHost) ||
    allowedHosts.has(host) ||
    isOfficialDomainShape(host) ||
    narrowCheck.allowed;

  if (!hostAllowed) {
    return {
      ok: false,
      errorCategory: 'allowlist',
      reason: `Host ${host} (path ${parsed.pathname}) is outside verified official portal allowlist`,
    };
  }

  const ipv4Addresses: string[] = [];
  let hasIpv6 = false;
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
      } else if (rec.family === 6) {
        hasIpv6 = true;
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

  return {
    ok: true,
    url: parsed,
    ipv4Addresses,
    hasIpv6,
    narrowExternalRule: narrowCheck.rule,
  };
}

export function buildAllowedOfficialHostsSet(sources: OfficialPortalSource[]): Set<string> {
  const set = new Set<string>();
  for (const s of sources) {
    const allUrls = [
      s.url,
      s.publicPortalUrl,
      ...(s.additionalUrls || []),
      ...(s.fallbackUrls || []),
      ...(s.postEndpoints || []).map((p) => p.url),
    ];
    for (const u of allUrls) {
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
