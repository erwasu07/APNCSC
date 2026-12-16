import React, { useState, useEffect, useMemo, useRef } from 'react';
import {
  ArrowRight,
  BarChart3,
  Bookmark,
  Briefcase,
  Calculator,
  CalendarClock,
  Camera,
  Car,
  ChevronDown,
  FileCheck2,
  FileDown,
  FileStack,
  FileText,
  Globe,
  GraduationCap,
  HeartPulse,
  History,
  IdCard,
  Image as ImageIcon,
  KeyRound,
  Landmark,
  LayoutGrid,
  MessageCircle,
  PenTool,
  Scissors,
  Search,
  Send,
  ShieldCheck,
  ShoppingBag,
  Smartphone,
  Sprout,
  Wrench,
  X,
  type LucideIcon,
} from 'lucide-react';
import { isEducationSarkariItem, type SarkariItem } from '../data/sarkariMeta';
import { resolvePostOrg } from '../data/sarkariMigration';
import { computeSarkariStatus, getActiveClosingDeadlines } from '../utils/sarkariStatus';
import { useSyncedSarkariPosts, searchPortalApi } from '../utils/postDataSync';
import {
  buildHomepageFeedData,
  isJkPriorityItem,
  parseHomepagePostTimestamp,
  type HomepageUpdatesTabId,
} from '../utils/homepageFeed';
import {
  classifySarkariNotice,
  isGenuineAdmitCardPost,
  isGenuineAnswerKeyPost,
  isGenuineResultPost,
} from '../utils/noticeClassification';
import type { ServiceItem } from '../data/servicesMeta';
import type { GuideArticle } from '../data/guidesData';
import { TOOLS_LIST } from './tools/toolsData';
import { usePublicAlertsConfig } from './ui/AlertsBox';
import { AdSlot } from './ui/AdSlot';
import DalLakeHeroArt from './DalLakeHeroArt';

export interface PortalHomepageProps {
  onOpenJob: (item: SarkariItem) => void;
  onOpenService: (item: ServiceItem) => void;
  onApplyService: (serviceName: string) => void;
  onOpenGuide?: (guideId: string) => void;
  onOpenTrack?: () => void;
  onOpenLegal?: (tab: 'privacy' | 'terms' | 'disclaimer') => void;
  onNavigateRoute?: (route: string) => void;
  publishedGuides?: GuideArticle[];
  services?: ServiceItem[];
}

type UpdatesTabId = 'all' | HomepageUpdatesTabId;

const RECENT_SEARCHES_KEY = 'csc_recent_searches';
const SAVED_POSTS_KEY = 'csc_saved_posts';

const UPDATES_TABS: { id: UpdatesTabId; label: string; viewAllLabel: string; href: string }[] = [
  { id: 'all', label: 'All updates', viewAllLabel: 'View all updates', href: '/jobs' },
  { id: 'jobs', label: 'Jobs', viewAllLabel: 'View all jobs', href: '/jobs' },
  { id: 'admit_card', label: 'Admit Cards', viewAllLabel: 'View all admit cards', href: '/jobs?tab=admit_cards' },
  { id: 'results', label: 'Results', viewAllLabel: 'View all results', href: '/jobs?tab=results' },
  { id: 'answer_key', label: 'Answer Keys', viewAllLabel: 'View all answer keys', href: '/jobs?tab=answer_keys' },
  { id: 'admission', label: 'Admissions', viewAllLabel: 'View all admissions', href: '/education' },
];

const HERO_CHIPS: { label: string; hideOnXs?: boolean }[] = [
  { label: 'JKSSB' },
  { label: 'SSC' },
  { label: 'RRB' },
  { label: 'JKBOSE', hideOnXs: true },
];

const CATEGORY_GRID_ITEMS: {
  id: string;
  Icon: LucideIcon;
  iconBoxClass: string;
  iconColorClass: string;
  label: string;
  href: string;
}[] = [
  {
    id: 'jobs',
    Icon: Briefcase,
    iconBoxClass: 'bg-[#EAF1FF] dark:bg-[#1D4ED8]/20',
    iconColorClass: 'text-[#1D4ED8] dark:text-[#60A5FA]',
    label: 'Jobs',
    href: '/jobs',
  },
  {
    id: 'admit',
    Icon: IdCard,
    iconBoxClass: 'bg-[#F3EEFF] dark:bg-[#7C3AED]/20',
    iconColorClass: 'text-[#7C3AED] dark:text-[#C4B5FD]',
    label: 'Admit Cards',
    href: '/jobs?tab=admit_cards',
  },
  {
    id: 'results',
    Icon: BarChart3,
    iconBoxClass: 'bg-[#E8FBF0] dark:bg-[#059669]/20',
    iconColorClass: 'text-[#059669] dark:text-[#6EE7B7]',
    label: 'Results',
    href: '/jobs?tab=results',
  },
  {
    id: 'keys',
    Icon: KeyRound,
    iconBoxClass: 'bg-[#FFF5E6] dark:bg-[#D97706]/20',
    iconColorClass: 'text-[#D97706] dark:text-[#FCD34D]',
    label: 'Answer Keys',
    href: '/jobs?tab=answer_keys',
  },
  {
    id: 'admission',
    Icon: GraduationCap,
    iconBoxClass: 'bg-[#FCEEF4] dark:bg-[#DB2777]/20',
    iconColorClass: 'text-[#DB2777] dark:text-[#F472B6]',
    label: 'Admissions',
    href: '/education',
  },
  {
    id: 'schemes',
    Icon: Landmark,
    iconBoxClass: 'bg-[#E6F9FB] dark:bg-[#0891B2]/20',
    iconColorClass: 'text-[#0891B2] dark:text-[#67E8F9]',
    label: 'Schemes',
    href: '/schemes',
  },
  {
    id: 'services',
    Icon: LayoutGrid,
    iconBoxClass: 'bg-[#EEF0FF] dark:bg-[#4F46E5]/20',
    iconColorClass: 'text-[#4F46E5] dark:text-[#A5B4FC]',
    label: 'Services',
    href: '/services',
  },
  {
    id: 'deadlines',
    Icon: CalendarClock,
    iconBoxClass: 'bg-[#FDECEE] dark:bg-[#E11D48]/20',
    iconColorClass: 'text-[#E11D48] dark:text-[#FDA4AF]',
    label: 'Deadlines',
    href: '/deadlines',
  },
];

const SERVICE_CARD_META: Record<string, { Icon: LucideIcon; shortTitle: string; shortDesc: string }> = {
  'csc-pan': { Icon: IdCard, shortTitle: 'PAN Card', shortDesc: 'New & e-KYC' },
  'csc-aadhaar': { Icon: Smartphone, shortTitle: 'Aadhaar', shortDesc: 'Address & ASK' },
  'csc-ayushman': { Icon: HeartPulse, shortTitle: 'Ayushman', shortDesc: '₹5L Health Card' },
  'csc-certificates': { Icon: FileCheck2, shortTitle: 'Certificates', shortDesc: 'Domicile & Caste' },
  'csc-pmkisan': { Icon: Sprout, shortTitle: 'PM-KISAN', shortDesc: 'e-KYC & Status' },
  'csc-passport': { Icon: Globe, shortTitle: 'Passport', shortDesc: 'Fresh & Renewal' },
  'csc-ration': { Icon: ShoppingBag, shortTitle: 'Ration Card', shortDesc: 'Add & Updates' },
  'csc-dl': { Icon: Car, shortTitle: 'Driving Licence', shortDesc: 'LL & Renewal' },
};

const TOOL_CARD_META: Record<string, { Icon: LucideIcon; shortTitle: string; shortDesc: string }> = {
  'image-compressor': { Icon: ImageIcon, shortTitle: 'Photo Resize', shortDesc: '20KB / 50KB target' },
  'passport-photo-maker': { Icon: Camera, shortTitle: 'Passport Photo', shortDesc: 'A4 Print Sheet' },
  'signature-resizer': { Icon: PenTool, shortTitle: 'Sign Resizer', shortDesc: '10–20 KB Crop' },
  'pdf-merge': { Icon: FileStack, shortTitle: 'Merge PDF', shortDesc: 'Combine files' },
  'image-to-pdf': { Icon: FileText, shortTitle: 'JPG to PDF', shortDesc: 'A4 Document' },
  'pdf-compressor': { Icon: FileDown, shortTitle: 'Compress PDF', shortDesc: 'Reduce MB size' },
  'background-remover': { Icon: Scissors, shortTitle: 'Remove BG', shortDesc: 'White backdrop' },
};

const HOMEPAGE_FAQS = [
  {
    q: 'Is CSC DOST an official government website?',
    a: 'No. CSC DOST is an independent citizen portal run by Authorized CSC VLE Wasim Ahmad Khanday (VLE ID: 212515670018, Sangran Qazigund, Anantnag, J&K). Always confirm final dates and eligibility on the official authority website linked on every page.',
  },
  {
    q: 'How can I apply or get help with an online form?',
    a: 'Every notification includes the official portal link and step-by-step instructions. For assisted CSC form filling, document scanning, or status tracking, call +91 70068 33767 or visit Sangran Qazigund.',
  },
];

const MONTH_ABBR = ['JAN', 'FEB', 'MAR', 'APR', 'MAY', 'JUN', 'JUL', 'AUG', 'SEP', 'OCT', 'NOV', 'DEC'];

function parseDeadlineTile(dateStr?: string): { day: string; month: string } {
  const raw = String(dateStr || '').trim();
  if (!raw) return { day: '—', month: 'SOON' };

  const numericMatch = raw.match(/^(\d{1,2})[/-](\d{1,2})[/-](\d{2,4})/);
  if (numericMatch) {
    const day = numericMatch[1].padStart(2, '0');
    const mIdx = parseInt(numericMatch[2], 10) - 1;
    return {
      day,
      month: MONTH_ABBR[mIdx] || 'SOON',
    };
  }

  const textMatch = raw.match(/(\d{1,2})\s+([A-Za-z]{3,})/);
  if (textMatch) {
    return {
      day: textMatch[1].padStart(2, '0'),
      month: textMatch[2].slice(0, 3).toUpperCase(),
    };
  }

  return { day: '!', month: 'SOON' };
}

function getRowCategoryVisual(item: SarkariItem): {
  label: string;
  Icon: LucideIcon;
  iconBoxClass: string;
  iconColorClass: string;
  badgeClass: string;
} {
  if (isGenuineAnswerKeyPost(item)) {
    return {
      label: 'Answer Keys',
      Icon: KeyRound,
      iconBoxClass: 'bg-[#FFF5E6] dark:bg-[#D97706]/20',
      iconColorClass: 'text-[#D97706] dark:text-[#FCD34D]',
      badgeClass: 'bg-[#FFF5E6] text-[#B45309] dark:bg-[#D97706]/20 dark:text-[#FCD34D]',
    };
  }
  if (isGenuineResultPost(item)) {
    return {
      label: 'Results',
      Icon: BarChart3,
      iconBoxClass: 'bg-[#E8FBF0] dark:bg-[#059669]/20',
      iconColorClass: 'text-[#059669] dark:text-[#6EE7B7]',
      badgeClass: 'bg-[#E8FBF0] text-[#047857] dark:bg-[#059669]/20 dark:text-[#6EE7B7]',
    };
  }
  if (isGenuineAdmitCardPost(item)) {
    return {
      label: 'Admit Cards',
      Icon: IdCard,
      iconBoxClass: 'bg-[#F3EEFF] dark:bg-[#7C3AED]/20',
      iconColorClass: 'text-[#7C3AED] dark:text-[#C4B5FD]',
      badgeClass: 'bg-[#F3EEFF] text-[#6D28D9] dark:bg-[#7C3AED]/20 dark:text-[#C4B5FD]',
    };
  }
  if (isEducationSarkariItem(item)) {
    return {
      label: 'Admissions',
      Icon: GraduationCap,
      iconBoxClass: 'bg-[#FCEEF4] dark:bg-[#DB2777]/20',
      iconColorClass: 'text-[#DB2777] dark:text-[#F472B6]',
      badgeClass: 'bg-[#FCEEF4] text-[#BE185D] dark:bg-[#DB2777]/20 dark:text-[#F472B6]',
    };
  }
  return {
    label: 'Jobs',
    Icon: Briefcase,
    iconBoxClass: 'bg-[#EAF1FF] dark:bg-[#1D4ED8]/20',
    iconColorClass: 'text-[#1D4ED8] dark:text-[#60A5FA]',
    badgeClass: 'bg-[#EAF1FF] text-[#1D4ED8] dark:bg-[#1D4ED8]/20 dark:text-[#93C5FD]',
  };
}

function matchesSearchTerm(text: string, query: string): boolean {
  const q = query.trim().toLowerCase();
  if (!q) return true;
  const normalized = text.toLowerCase();
  if (normalized.includes(q)) return true;
  if (q === 'railway' && /\brrb\b|railway/.test(normalized)) return true;
  if (q === 'army' && /agniveer|join\s*indian\s*army|\barmy\b/.test(normalized)) return true;
  if (q === 'pm-kisan' && /pm[\s-]*kisan|kisan/.test(normalized)) return true;
  return false;
}

function postMatchesQuery(item: SarkariItem, query: string): boolean {
  if (!query.trim()) return true;
  const hay = [
    item.title,
    item.org,
    item.department,
    item.institution,
    item.shortInfo,
    item.summary,
    item.category,
  ]
    .filter(Boolean)
    .join(' ');
  return matchesSearchTerm(hay, query);
}

function loadRecentSearches(): string[] {
  try {
    const raw = localStorage.getItem(RECENT_SEARCHES_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return parsed.filter((x): x is string => typeof x === 'string' && x.trim().length > 0).slice(0, 5);
  } catch {
    return [];
  }
}

function loadSavedPostIds(): string[] {
  try {
    const raw = localStorage.getItem(SAVED_POSTS_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return parsed.filter((x): x is string => typeof x === 'string' && x.trim().length > 0);
  } catch {
    return [];
  }
}

const PortalHomepage = React.memo(function PortalHomepage({
  onOpenJob,
  onOpenService,
  onOpenGuide,
  onNavigateRoute,
  publishedGuides = [],
  services = [],
}: PortalHomepageProps) {
  const allPosts = useSyncedSarkariPosts(false, { mode: 'homepage' });
  const alertsConfig = usePublicAlertsConfig();

  const [searchInput, setSearchInput] = useState('');
  const [activeFilterQuery, setActiveFilterQuery] = useState('');
  const [searchDropdownOpen, setSearchDropdownOpen] = useState(false);
  const [recentSearches, setRecentSearches] = useState<string[]>(() => loadRecentSearches());
  const [savedPostIds, setSavedPostIds] = useState<string[]>(() => loadSavedPostIds());
  const [showSavedOnly, setShowSavedOnly] = useState(false);
  const [remoteSearchResults, setRemoteSearchResults] = useState<{
    query: string;
    posts: SarkariItem[];
    services: ServiceItem[];
    guides: GuideArticle[];
  } | null>(null);
  const [activeTab, setActiveTab] = useState<UpdatesTabId>('all');
  const [openFaqIdx, setOpenFaqIdx] = useState<number | null>(0);
  const tabButtonRefs = useRef<Record<string, HTMLButtonElement | null>>({});
  const searchContainerRef = useRef<HTMLDivElement | null>(null);

  const savedPostIdSet = useMemo(() => new Set(savedPostIds), [savedPostIds]);

  const toggleSavePost = (postId: string, e: React.MouseEvent) => {
    e.preventDefault();
    e.stopPropagation();
    setSavedPostIds((prev) => {
      const exists = prev.includes(postId);
      const next = exists ? prev.filter((id) => id !== postId) : [postId, ...prev];
      try {
        localStorage.setItem(SAVED_POSTS_KEY, JSON.stringify(next));
      } catch {}
      return next;
    });
  };

  const persistRecentSearch = (query: string) => {
    const cleaned = query.trim();
    if (cleaned.length < 2) return;
    setRecentSearches((prev) => {
      const next = [cleaned, ...prev.filter((item) => item.toLowerCase() !== cleaned.toLowerCase())].slice(0, 5);
      try {
        localStorage.setItem(RECENT_SEARCHES_KEY, JSON.stringify(next));
      } catch {}
      return next;
    });
  };

  const clearRecentSearches = () => {
    setRecentSearches([]);
    try {
      localStorage.removeItem(RECENT_SEARCHES_KEY);
    } catch {}
  };

  // Close instant search suggestions on outside click or Escape
  useEffect(() => {
    const handlePointerDown = (e: MouseEvent) => {
      if (searchContainerRef.current && !searchContainerRef.current.contains(e.target as Node)) {
        setSearchDropdownOpen(false);
      }
    };
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setSearchDropdownOpen(false);
    };
    document.addEventListener('mousedown', handlePointerDown);
    document.addEventListener('keydown', handleKey);
    return () => {
      document.removeEventListener('mousedown', handlePointerDown);
      document.removeEventListener('keydown', handleKey);
    };
  }, []);

  // Query server /api/search when filtering so users find matches across the entire catalog
  useEffect(() => {
    const q = activeFilterQuery.trim();
    if (!q) {
      setRemoteSearchResults(null);
      return;
    }
    let cancelled = false;
    const timer = window.setTimeout(() => {
      searchPortalApi(q).then((res) => {
        if (!cancelled) {
          setRemoteSearchResults({ query: q, ...res });
        }
      });
    }, 180);
    return () => {
      cancelled = true;
      window.clearTimeout(timer);
    };
  }, [activeFilterQuery]);

  const navigate = (path: string) => {
    if (onNavigateRoute) {
      onNavigateRoute(path);
      return;
    }
    try {
      window.history.pushState(null, '', path);
      window.dispatchEvent(new PopStateEvent('popstate'));
    } catch {
      window.location.href = path;
    }
  };

  // Merge remote search hits (if any) with homepage posts when searching
  const effectivePostsForFeed = useMemo(() => {
    if (!activeFilterQuery || !remoteSearchResults || remoteSearchResults.query !== activeFilterQuery.trim()) {
      return allPosts;
    }
    const byId = new Map<string, SarkariItem>();
    for (const p of allPosts) byId.set(p.id, p);
    for (const p of remoteSearchResults.posts) {
      if (p && p.id && !byId.has(p.id)) byId.set(p.id, p);
    }
    return Array.from(byId.values());
  }, [allPosts, activeFilterQuery, remoteSearchResults]);

  // Shared SSR + CSR homepage feed selector so initial HTML and browser lists match 1:1
  const homepageFeed = useMemo(() => buildHomepageFeedData(effectivePostsForFeed), [effectivePostsForFeed]);
  const bucketedLists = homepageFeed.buckets;

  // Unified newest-first "All updates" list excluding procurement notices
  const allUpdatesList = useMemo(() => {
    const filtered = homepageFeed.verifiedPosts.filter(
      (item) => !classifySarkariNotice(item).isProcurementOrVendor
    );
    return [...filtered].sort((a, b) => {
      const tsDiff =
        parseHomepagePostTimestamp(b.postDate || b.documentDate) -
        parseHomepagePostTimestamp(a.postDate || a.documentDate);
      if (tsDiff !== 0) return tsDiff;
      const jkA = isJkPriorityItem(a) ? 1 : 0;
      const jkB = isJkPriorityItem(b) ? 1 : 0;
      return jkB - jkA;
    });
  }, [homepageFeed.verifiedPosts]);

  // Execute cross-list search ("Search" or Popular pill) and scroll to updates
  const applySearchAndJump = (rawQuery: string) => {
    const trimmed = rawQuery.trim();
    setSearchInput(trimmed);
    setActiveFilterQuery(trimmed);
    setSearchDropdownOpen(false);
    setShowSavedOnly(false);
    if (trimmed) {
      persistRecentSearch(trimmed);
      if (activeTab !== 'all') {
        const currentBucketHasMatch = bucketedLists[activeTab].some((item) =>
          postMatchesQuery(item, trimmed)
        );
        if (!currentBucketHasMatch) {
          setActiveTab('all');
        }
      }

      const sectionEl = document.getElementById('latest-updates-section');
      if (sectionEl) {
        sectionEl.scrollIntoView({ behavior: 'smooth', block: 'start' });
      }
    }
  };

  const applySearchRef = useRef(applySearchAndJump);
  applySearchRef.current = applySearchAndJump;

  useEffect(() => {
    const handleHeaderSearch = (e: Event) => {
      const custom = e as CustomEvent<{ query?: string; submit?: boolean }>;
      if (typeof custom.detail?.query === 'string') {
        setSearchInput(custom.detail.query);
        setActiveFilterQuery(custom.detail.query.trim());
        if (custom.detail.submit) {
          applySearchRef.current(custom.detail.query);
        }
      }
    };
    window.addEventListener('csc-header-search', handleHeaderSearch);
    return () => window.removeEventListener('csc-header-search', handleHeaderSearch);
  }, []);

  // Instant suggestions shown in dropdown when user types >= 2 chars
  const instantSuggestions = useMemo(() => {
    const q = searchInput.trim();
    if (q.length < 2) return null;
    const postsSource =
      remoteSearchResults && remoteSearchResults.query === q && remoteSearchResults.posts.length > 0
        ? remoteSearchResults.posts
        : effectivePostsForFeed;
    const svcSource =
      remoteSearchResults && remoteSearchResults.query === q && remoteSearchResults.services.length > 0
        ? remoteSearchResults.services
        : services;
    const guideSource =
      remoteSearchResults && remoteSearchResults.query === q && remoteSearchResults.guides.length > 0
        ? remoteSearchResults.guides
        : publishedGuides;

    const matchedPosts = postsSource.filter((p) => postMatchesQuery(p, q)).slice(0, 4);
    const matchedServices = svcSource
      .filter((s) => matchesSearchTerm(`${s.name} ${s.description}`, q))
      .slice(0, 3);
    const matchedGuides = guideSource
      .filter((g) => matchesSearchTerm(`${g.title} ${g.summary}`, q))
      .slice(0, 2);

    return { posts: matchedPosts, services: matchedServices, guides: matchedGuides };
  }, [searchInput, remoteSearchResults, effectivePostsForFeed, services, publishedGuides]);

  // Sidebar Closing soon list (within 7 days, fallback to upcoming deadlines)
  const closingSoonSidebarList = useMemo(() => {
    if (homepageFeed.closingSoonDeadlines.length > 0) return homepageFeed.closingSoonDeadlines;
    return getActiveClosingDeadlines(allPosts, { includeAllActive: true }).slice(0, 4);
  }, [homepageFeed.closingSoonDeadlines, allPosts]);

  // Active tab list (filtered by search query and optional Saved bookmark filter)
  const visibleTabPosts = useMemo(() => {
    const source = activeTab === 'all' ? allUpdatesList : bucketedLists[activeTab];
    let filtered = activeFilterQuery
      ? source.filter((item) => postMatchesQuery(item, activeFilterQuery))
      : source;
    if (showSavedOnly) {
      filtered = filtered.filter((item) => savedPostIdSet.has(item.id));
    }
    return filtered.slice(0, 8);
  }, [activeTab, allUpdatesList, bucketedLists, activeFilterQuery, showSavedOnly, savedPostIdSet]);

  // Extra cross-portal matches for Services / Schemes / Tools when filtering
  const extraSearchMatches = useMemo(() => {
    if (!activeFilterQuery) return null;
    const serviceSource =
      remoteSearchResults && remoteSearchResults.query === activeFilterQuery.trim() && remoteSearchResults.services.length > 0
        ? remoteSearchResults.services
        : services;
    const guideSource =
      remoteSearchResults && remoteSearchResults.query === activeFilterQuery.trim() && remoteSearchResults.guides.length > 0
        ? remoteSearchResults.guides
        : publishedGuides;
    const matchedServices = serviceSource
      .filter((s) => matchesSearchTerm(`${s.name} ${s.description}`, activeFilterQuery))
      .slice(0, 3);
    const matchedSchemes = guideSource
      .filter((g) => matchesSearchTerm(`${g.title} ${g.summary}`, activeFilterQuery))
      .slice(0, 3);
    const matchedTools = TOOLS_LIST.filter((t) =>
      matchesSearchTerm(`${t.name} ${t.shortDescription}`, activeFilterQuery)
    ).slice(0, 2);
    if (matchedServices.length === 0 && matchedSchemes.length === 0 && matchedTools.length === 0) return null;
    return { services: matchedServices, schemes: matchedSchemes, tools: matchedTools };
  }, [activeFilterQuery, publishedGuides, services, remoteSearchResults]);

  // Featured CSC services row
  const swipeServices = useMemo(() => {
    const orderedIds = Object.keys(SERVICE_CARD_META);
    return orderedIds
      .map((id) => services.find((s) => s.id === id))
      .filter((s): s is ServiceItem => Boolean(s));
  }, [services]);

  // Featured Tools row
  const swipeTools = useMemo(() => {
    const orderedIds = Object.keys(TOOL_CARD_META);
    return orderedIds
      .map((id) => TOOLS_LIST.find((t) => t.id === id))
      .filter((t): t is NonNullable<typeof t> => Boolean(t));
  }, []);

  // Featured Guides & Schemes
  const featuredGuides = useMemo(() => publishedGuides.slice(0, 4), [publishedGuides]);

  const currentTabConfig = UPDATES_TABS.find((t) => t.id === activeTab) || UPDATES_TABS[0];

  const showSuggestionsDropdown =
    searchDropdownOpen &&
    ((instantSuggestions &&
      (instantSuggestions.posts.length > 0 ||
        instantSuggestions.services.length > 0 ||
        instantSuggestions.guides.length > 0)) ||
      (!searchInput.trim() && recentSearches.length > 0));

  return (
    <div className="w-full pb-6 text-start bg-[#F4F7FC] dark:bg-[#0B1120]">
      {/* ================================================================== */}
      {/* DAL LAKE ROUNDED HERO CARD                                         */}
      {/* ================================================================== */}
      <div className="max-w-[1180px] mx-auto px-3 sm:px-4 lg:px-6 pt-3.5 lg:pt-6">
        <section
          aria-labelledby="homepage-hero-heading"
          className="relative rounded-[20px] overflow-hidden border border-[#D4E2F7] dark:border-[#283757] bg-[linear-gradient(135deg,#F3F8FF_0%,#E0EEFF_58%,#CCE2FF_100%)] dark:bg-[linear-gradient(135deg,#0E1B36_0%,#14284E_55%,#1A3668_100%)] shadow-[0_8px_28px_rgba(29,78,216,0.06)]"
        >
          {/* Desktop Scenic Backdrop (spans full hero card) */}
          <div className="relative z-20 p-5 sm:p-7 lg:px-11 lg:py-10 lg:max-w-[610px] space-y-3.5 lg:space-y-4">
            <div className="text-[11px] font-extrabold uppercase tracking-[0.07em] text-[#1D4ED8] dark:text-[#60A5FA] inline-flex items-center gap-1.5">
              <span aria-hidden="true">•</span>
              <span>JAMMU &amp; KASHMIR + ALL INDIA</span>
            </div>

            <h1
              id="homepage-hero-heading"
              className="text-[28px] sm:text-[32px] lg:text-[40px] font-extrabold leading-[1.12] tracking-tight text-[#0F172A] dark:text-white m-0 [text-wrap:balance]"
            >
              Find your{' '}
              <span className="text-[#1D4ED8] dark:text-[#60A5FA]">next opportunity.</span>
            </h1>

            <p className="text-[13.5px] lg:text-[15px] text-[#475569] dark:text-[#CBD5E1] leading-relaxed m-0 max-w-[460px]">
              Jobs, admit cards, results and citizen services in one place.
            </p>

            {/* Search Bar + Recent/Instant Suggestions Dropdown */}
            <div ref={searchContainerRef} className="relative pt-1">
              <form
                role="search"
                onSubmit={(e) => {
                  e.preventDefault();
                  applySearchAndJump(searchInput);
                }}
                className="bg-white dark:bg-[#16213A] rounded-[14px] p-1.5 ps-3.5 flex items-center gap-2 border border-[#DCE5F5] dark:border-[#334873] shadow-[0_6px_20px_rgba(15,23,42,0.06)]"
              >
                <Search className="w-4 h-4 text-[#64748B] dark:text-[#94A3B8] shrink-0" aria-hidden="true" />
                <label htmlFor="portal-inline-search-input" className="sr-only">
                  Search JKSSB, SSC, PAN card
                </label>
                <input
                  id="portal-inline-search-input"
                  type="search"
                  value={searchInput}
                  onFocus={() => setSearchDropdownOpen(true)}
                  onChange={(e) => {
                    setSearchInput(e.target.value);
                    setActiveFilterQuery(e.target.value.trim());
                    setSearchDropdownOpen(true);
                  }}
                  placeholder="Search JKSSB, SSC, PAN card..."
                  className="flex-1 min-w-0 bg-transparent text-[13.5px] lg:text-[14px] text-[#0F172A] dark:text-white placeholder:text-[#64748B] dark:placeholder:text-[#94A3B8] outline-none border-none py-1.5"
                />
                {searchInput && (
                  <button
                    type="button"
                    onClick={() => {
                      setSearchInput('');
                      setActiveFilterQuery('');
                    }}
                    aria-label="Clear search"
                    className="min-w-[36px] min-h-[36px] text-[#64748B] hover:text-[#0F172A] dark:hover:text-white cursor-pointer inline-flex items-center justify-center"
                  >
                    <X className="w-4 h-4" aria-hidden="true" />
                  </button>
                )}
                <button
                  type="submit"
                  className="bg-[#1D4ED8] hover:bg-[#1E40AF] text-white font-bold text-[13px] rounded-[10px] px-4 lg:px-6 min-h-[40px] shrink-0 cursor-pointer transition-colors whitespace-nowrap"
                >
                  Search
                </button>
              </form>

              {showSuggestionsDropdown && (
                <div
                  role="region"
                  aria-label="Search suggestions"
                  className="absolute left-0 right-0 top-[calc(100%+6px)] z-40 rounded-[12px] bg-white dark:bg-[#16213A] text-[#0F172A] dark:text-slate-100 border border-[#E3E8F2] dark:border-[#283757] shadow-lg overflow-hidden divide-y divide-[#E3E8F2] dark:divide-[#283757]"
                >
                  {!searchInput.trim() && recentSearches.length > 0 && (
                    <div className="p-3">
                      <div className="flex items-center justify-between gap-2 mb-2">
                        <span className="text-[11px] font-bold text-[#64748B] dark:text-[#94A3B8] inline-flex items-center gap-1.5">
                          <History className="w-3.5 h-3.5" aria-hidden="true" />
                          Recent searches
                        </span>
                        <button
                          type="button"
                          onClick={clearRecentSearches}
                          className="text-[11px] font-semibold text-[#1D4ED8] dark:text-[#60A5FA] hover:underline cursor-pointer"
                        >
                          Clear history
                        </button>
                      </div>
                      <div className="flex flex-wrap gap-1.5">
                        {recentSearches.map((recent) => (
                          <button
                            key={recent}
                            type="button"
                            onClick={() => applySearchAndJump(recent)}
                            className="min-h-[32px] px-2.5 py-1 rounded-md bg-[#F4F6FB] dark:bg-[#1E2C4A] hover:bg-[#EEF2FF] dark:hover:bg-[#293B61] text-[12px] font-semibold text-[#0F172A] dark:text-slate-100 border border-[#E3E8F2] dark:border-[#283757] cursor-pointer"
                          >
                            {recent}
                          </button>
                        ))}
                      </div>
                    </div>
                  )}

                  {instantSuggestions && instantSuggestions.posts.length > 0 && (
                    <div className="p-2">
                      <div className="px-2 py-1 text-[11px] font-bold text-[#64748B] dark:text-[#94A3B8]">
                        Matching Notices
                      </div>
                      {instantSuggestions.posts.map((p) => (
                        <a
                          key={p.id}
                          href={`/post/${p.id}`}
                          onClick={(e) => {
                            e.preventDefault();
                            persistRecentSearch(searchInput);
                            setSearchDropdownOpen(false);
                            onOpenJob(p);
                          }}
                          className="px-2 py-2 rounded-lg hover:bg-[#EEF2FF] dark:hover:bg-[#1E2C4A] flex items-center justify-between gap-2 text-[12.5px] font-semibold text-[#0F172A] dark:text-white no-underline"
                        >
                          <span className="truncate">{p.title}</span>
                          <span className="text-[11px] text-[#64748B] dark:text-[#94A3B8] shrink-0">
                            {p.org || resolvePostOrg(p)}
                          </span>
                        </a>
                      ))}
                    </div>
                  )}

                  {instantSuggestions &&
                    (instantSuggestions.services.length > 0 || instantSuggestions.guides.length > 0) && (
                      <div className="p-2">
                        <div className="px-2 py-1 text-[11px] font-bold text-[#64748B] dark:text-[#94A3B8]">
                          Services &amp; Schemes
                        </div>
                        {instantSuggestions.services.map((s) => (
                          <a
                            key={s.id}
                            href={`/service/${s.id}`}
                            onClick={(e) => {
                              e.preventDefault();
                              persistRecentSearch(searchInput);
                              setSearchDropdownOpen(false);
                              onOpenService(s);
                            }}
                            className="px-2 py-2 rounded-lg hover:bg-[#EEF2FF] dark:hover:bg-[#1E2C4A] flex items-center justify-between gap-2 text-[12.5px] font-semibold text-[#0F172A] dark:text-white no-underline"
                          >
                            <span className="truncate">{s.name}</span>
                            <span className="text-[11px] font-bold text-[#1D4ED8] dark:text-[#60A5FA] shrink-0 tabular-nums">
                              {typeof s.price === 'number' && s.price > 0 ? `₹${s.price}` : 'Service'}
                            </span>
                          </a>
                        ))}
                        {instantSuggestions.guides.map((g) => (
                          <a
                            key={g.id}
                            href={`/scheme/${g.id}`}
                            onClick={(e) => {
                              e.preventDefault();
                              persistRecentSearch(searchInput);
                              setSearchDropdownOpen(false);
                              if (onOpenGuide) onOpenGuide(g.id);
                              else navigate(`/scheme/${g.id}`);
                            }}
                            className="px-2 py-2 rounded-lg hover:bg-[#EEF2FF] dark:hover:bg-[#1E2C4A] flex items-center justify-between gap-2 text-[12.5px] font-semibold text-[#0F172A] dark:text-white no-underline"
                          >
                            <span className="truncate">{g.title}</span>
                            <span className="text-[11px] font-bold text-[#059669] dark:text-[#6EE7B7] shrink-0">
                              Guide
                            </span>
                          </a>
                        ))}
                      </div>
                    )}
                </div>
              )}
            </div>

            {/* Popular Quick Filter Pills */}
            <div className="flex items-center gap-2 overflow-x-auto no-scrollbar pt-0.5">
              <span className="text-[12px] font-semibold text-[#475569] dark:text-[#94A3B8] shrink-0">
                Popular
              </span>
              {HERO_CHIPS.map(({ label, hideOnXs }) => {
                const active = activeFilterQuery.toLowerCase() === label.toLowerCase();
                return (
                  <button
                    key={label}
                    type="button"
                    onClick={() => {
                      if (active) {
                        setSearchInput('');
                        setActiveFilterQuery('');
                      } else {
                        applySearchAndJump(label);
                      }
                    }}
                    className={`${
                      hideOnXs ? 'hidden sm:inline-flex' : 'inline-flex'
                    } items-center min-h-[32px] px-3 py-1 rounded-full text-[12px] font-bold whitespace-nowrap shrink-0 border transition-colors cursor-pointer ${
                      active
                        ? 'bg-[#1D4ED8] text-white border-[#1D4ED8]'
                        : 'bg-white/95 dark:bg-[#1E2C4A] hover:bg-white text-[#1E293B] dark:text-slate-100 border-[#DCE5F5] dark:border-[#334873] shadow-[0_1px_3px_rgba(15,23,42,0.04)]'
                    }`}
                  >
                    {label}
                  </button>
                );
              })}
            </div>
          </div>

          {/* Original Dal Lake SVG Scenic Artwork (desktop backdrop + mobile bottom vista) */}
          <DalLakeHeroArt />
        </section>
      </div>

      {/* Main Content Container */}
      <div className="max-w-[1180px] mx-auto px-3 sm:px-4 lg:px-6 pt-4 lg:pt-6 space-y-5 lg:space-y-7">
        {/* ================================================================== */}
        {/* 8-CATEGORY PASTEL ICON TILE ROW                                    */}
        {/* ================================================================== */}
        <section aria-label="Browse categories">
          <div className="grid grid-cols-4 lg:grid-cols-8 gap-2.5 lg:gap-3.5">
            {CATEGORY_GRID_ITEMS.map(({ id, Icon, iconBoxClass, iconColorClass, label, href }) => (
              <a
                key={id}
                href={href}
                onClick={(e) => {
                  e.preventDefault();
                  navigate(href);
                }}
                className="group bg-white dark:bg-[#16213A] border border-[#E3E8F2] dark:border-[#283757] hover:border-[#1D4ED8] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#1D4ED8] rounded-[16px] py-3.5 px-1.5 min-h-[92px] lg:min-h-[104px] flex flex-col items-center justify-center gap-2 no-underline shadow-[0_2px_8px_rgba(15,23,42,0.03)] transition-all"
              >
                <span
                  className={`w-[42px] h-[42px] lg:w-[44px] lg:h-[44px] rounded-[12px] inline-flex items-center justify-center transition-transform group-hover:scale-105 ${iconBoxClass}`}
                >
                  <Icon className={`w-5 h-5 ${iconColorClass}`} aria-hidden="true" />
                </span>
                <span className="text-[11.5px] lg:text-[12.5px] font-bold text-[#0F172A] dark:text-white leading-tight text-center">
                  {label}
                </span>
              </a>
            ))}
          </div>
        </section>

        {/* ================================================================== */}
        {/* MAIN 2-COLUMN DESKTOP AREA (~66% Left / ~34% Right)                */}
        {/* ================================================================== */}
        <div className="grid grid-cols-1 lg:grid-cols-[minmax(0,66fr)_minmax(0,34fr)] gap-5 lg:gap-6 items-start">
          {/* LEFT COLUMN */}
          <div className="min-w-0 space-y-5 lg:space-y-6">
            {/* LATEST UPDATES UNIFIED CARD */}
            <section
              id="latest-updates-section"
              aria-labelledby="latest-updates-heading"
              className="scroll-mt-20 bg-white dark:bg-[#16213A] border border-[#E3E8F2] dark:border-[#283757] rounded-[18px] overflow-hidden shadow-[0_2px_12px_rgba(15,23,42,0.03)]"
            >
              <div className="px-4 lg:px-5 pt-4 lg:pt-5 pb-3 border-b border-[#EEF2F7] dark:border-[#283757] space-y-3">
                {/* Title + Saved Toggle Button */}
                <div className="flex items-center justify-between gap-2">
                  <h2
                    id="latest-updates-heading"
                    className="text-[18px] lg:text-[20px] font-extrabold text-[#0F172A] dark:text-white tracking-tight m-0"
                  >
                    Latest updates
                  </h2>
                  <button
                    type="button"
                    aria-pressed={showSavedOnly}
                    onClick={() => setShowSavedOnly((prev) => !prev)}
                    className={`min-h-[36px] px-3 rounded-[10px] border text-[12.5px] font-semibold inline-flex items-center gap-1.5 cursor-pointer transition-colors whitespace-nowrap shrink-0 ${
                      showSavedOnly
                        ? 'bg-[#1D4ED8] text-white border-[#1D4ED8]'
                        : 'bg-[#F8FAFC] dark:bg-[#1E2C4A] text-[#334155] dark:text-slate-200 border-[#E3E8F2] dark:border-[#334873] hover:border-[#1D4ED8]/50'
                    }`}
                  >
                    <Bookmark
                      className={`w-3.5 h-3.5 ${showSavedOnly ? 'fill-current' : ''}`}
                      aria-hidden="true"
                    />
                    <span>
                      Saved{savedPostIds.length > 0 ? ` (${savedPostIds.length})` : ''}
                    </span>
                  </button>
                </div>

                {activeFilterQuery && (
                  <div className="flex items-center justify-between gap-2 px-3 py-1.5 rounded-[10px] bg-[#EEF4FF] dark:bg-[#1E2C4A] border border-[#1D4ED8]/25 text-[12px]">
                    <span className="font-semibold text-[#0F172A] dark:text-white truncate">
                      Filtering: <strong>{activeFilterQuery}</strong>
                    </span>
                    <button
                      type="button"
                      onClick={() => {
                        setSearchInput('');
                        setActiveFilterQuery('');
                      }}
                      className="font-bold text-[#1D4ED8] dark:text-[#60A5FA] cursor-pointer shrink-0 min-h-[32px] px-1"
                    >
                      Clear
                    </button>
                  </div>
                )}

                {/* Segmented Pill Filter Tabs */}
                <div
                  role="tablist"
                  aria-label="Latest update categories"
                  className="flex items-center gap-1.5 lg:gap-2 overflow-x-auto no-scrollbar pb-0.5"
                >
                  {UPDATES_TABS.map((tab, tabIdx) => {
                    const isActive = activeTab === tab.id;
                    return (
                      <button
                        key={tab.id}
                        ref={(el) => {
                          tabButtonRefs.current[tab.id] = el;
                        }}
                        id={`updates-tab-${tab.id}`}
                        role="tab"
                        type="button"
                        tabIndex={isActive ? 0 : -1}
                        aria-selected={isActive}
                        aria-controls="latest-updates-tabpanel"
                        onClick={() => setActiveTab(tab.id)}
                        onKeyDown={(e) => {
                          let nextIdx = -1;
                          if (e.key === 'ArrowRight') nextIdx = (tabIdx + 1) % UPDATES_TABS.length;
                          else if (e.key === 'ArrowLeft')
                            nextIdx = (tabIdx - 1 + UPDATES_TABS.length) % UPDATES_TABS.length;
                          else if (e.key === 'Home') nextIdx = 0;
                          else if (e.key === 'End') nextIdx = UPDATES_TABS.length - 1;
                          if (nextIdx >= 0) {
                            e.preventDefault();
                            const nextTab = UPDATES_TABS[nextIdx];
                            setActiveTab(nextTab.id);
                            tabButtonRefs.current[nextTab.id]?.focus();
                          }
                        }}
                        className={`min-h-[34px] px-3.5 rounded-full text-[12px] lg:text-[12.5px] font-bold whitespace-nowrap shrink-0 transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#1D4ED8] ${
                          isActive
                            ? 'bg-[#1D4ED8] text-white'
                            : 'bg-[#F4F6FB] dark:bg-[#1E2C4A] text-[#475569] dark:text-[#CBD5E1] hover:bg-[#E8EEF9] dark:hover:bg-[#293B61]'
                        }`}
                      >
                        {tab.label}
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Tab Panel Feed List */}
              <div
                id="latest-updates-tabpanel"
                role="tabpanel"
                aria-labelledby={`updates-tab-${activeTab}`}
                className="divide-y divide-[#EEF2F7] dark:divide-[#283757]"
              >
                {visibleTabPosts.length > 0 ? (
                  visibleTabPosts.map((item, idx) => {
                    const org = item.org || resolvePostOrg(item);
                    const dateText = item.postDate || item.documentDate || item.lastDate;
                    const vis = getRowCategoryVisual(item);
                    const RowIcon = vis.Icon;
                    const isSaved = savedPostIdSet.has(item.id);

                    return (
                      <div
                        key={item.id}
                        className={`${
                          idx >= 6 ? 'hidden lg:flex' : 'flex'
                        } min-h-[60px] px-4 lg:px-5 py-3 items-center justify-between gap-3 hover:bg-[#F8FAFF] dark:hover:bg-[#1E2C4A]/50 transition-colors`}
                      >
                        <a
                          href={`/post/${item.id}`}
                          onClick={(e) => {
                            e.preventDefault();
                            onOpenJob(item);
                          }}
                          className="flex-1 min-w-0 flex items-center gap-3 no-underline"
                        >
                          <span
                            aria-hidden="true"
                            className={`w-9 h-9 rounded-[10px] inline-flex items-center justify-center shrink-0 ${vis.iconBoxClass}`}
                          >
                            <RowIcon className={`w-4 h-4 ${vis.iconColorClass}`} />
                          </span>
                          <div className="flex-1 min-w-0">
                            <div className="text-[13.5px] lg:text-[14px] font-bold text-[#0F172A] dark:text-[#F1F5F9] leading-snug line-clamp-2">
                              {item.title}
                            </div>
                            <div className="mt-0.5 flex flex-wrap items-center gap-x-1.5 text-[11.5px] text-[#64748B] dark:text-[#94A3B8] tabular-nums">
                              <span>{org}</span>
                              {dateText && (
                                <>
                                  <span aria-hidden="true">·</span>
                                  <span>{dateText}</span>
                                </>
                              )}
                            </div>
                          </div>
                        </a>

                        <div className="flex items-center gap-2 shrink-0">
                          <span
                            className={`hidden sm:inline-flex items-center px-2 py-0.5 rounded-md text-[11px] font-bold whitespace-nowrap ${vis.badgeClass}`}
                          >
                            {vis.label}
                          </span>
                          <button
                            type="button"
                            onClick={(e) => toggleSavePost(item.id, e)}
                            aria-label={isSaved ? `Remove ${item.title} from saved` : `Save ${item.title}`}
                            aria-pressed={isSaved}
                            className={`min-w-[34px] min-h-[34px] rounded-lg inline-flex items-center justify-center cursor-pointer transition-colors ${
                              isSaved
                                ? 'text-[#1D4ED8] dark:text-[#60A5FA] bg-[#EEF4FF] dark:bg-[#1D4ED8]/20'
                                : 'text-[#94A3B8] hover:text-[#0F172A] dark:hover:text-white hover:bg-[#F1F5F9] dark:hover:bg-[#1E2C4A]'
                            }`}
                          >
                            <Bookmark
                              className={`w-4 h-4 ${isSaved ? 'fill-current' : ''}`}
                              aria-hidden="true"
                            />
                          </button>
                        </div>
                      </div>
                    );
                  })
                ) : (
                  <div className="px-4 py-8 text-center space-y-2.5">
                    <p className="text-[13.5px] font-semibold text-[#0F172A] dark:text-white m-0">
                      {showSavedOnly
                        ? 'No saved notifications yet. Click the bookmark icon on any update to save it here.'
                        : `No updates found matching "${activeFilterQuery}" under ${currentTabConfig.label}.`}
                    </p>
                    <button
                      type="button"
                      onClick={() => {
                        setShowSavedOnly(false);
                        setSearchInput('');
                        setActiveFilterQuery('');
                      }}
                      className="min-h-[36px] px-3.5 rounded-lg bg-[#EEF4FF] dark:bg-[#1E2C4A] text-[12px] font-bold text-[#1D4ED8] dark:text-[#60A5FA] cursor-pointer"
                    >
                      {showSavedOnly ? 'Show all updates' : 'Reset filter'}
                    </button>
                  </div>
                )}

                <a
                  href={currentTabConfig.href}
                  onClick={(e) => {
                    e.preventDefault();
                    navigate(currentTabConfig.href);
                  }}
                  className="min-h-[46px] px-4 py-2 flex items-center justify-center gap-1.5 text-[13px] font-bold text-[#1D4ED8] dark:text-[#60A5FA] hover:bg-[#F8FAFF] dark:hover:bg-[#1E2C4A]/40 no-underline transition-colors"
                >
                  <span>{currentTabConfig.viewAllLabel}</span>
                  <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
                </a>
              </div>
            </section>

            {/* Matching Services / Schemes / Tools when Search Query is Active */}
            {extraSearchMatches && (
              <div className="bg-white dark:bg-[#16213A] border border-[#E3E8F2] dark:border-[#283757] rounded-[16px] p-3.5 space-y-2">
                <div className="text-[12px] font-bold text-[#64748B] dark:text-[#94A3B8]">
                  Matching Services, Schemes &amp; Tools
                </div>
                <div className="space-y-1.5">
                  {extraSearchMatches.schemes.map((scheme) => (
                    <a
                      key={scheme.id}
                      href={`/scheme/${scheme.id}`}
                      onClick={(e) => {
                        e.preventDefault();
                        if (onOpenGuide) onOpenGuide(scheme.id);
                        else navigate(`/scheme/${scheme.id}`);
                      }}
                      className="min-h-[40px] px-3 py-1.5 rounded-[10px] bg-[#F4F6FB] dark:bg-[#1E2C4A] flex items-center justify-between gap-2 text-[12.5px] font-semibold text-[#0F172A] dark:text-white no-underline"
                    >
                      <span className="truncate">{scheme.title}</span>
                      <span className="text-[11px] font-bold text-[#059669] dark:text-[#6EE7B7] shrink-0">
                        Scheme Guide
                      </span>
                    </a>
                  ))}
                  {extraSearchMatches.services.map((svc) => (
                    <a
                      key={svc.id}
                      href={`/service/${svc.id}`}
                      onClick={(e) => {
                        e.preventDefault();
                        onOpenService(svc);
                      }}
                      className="min-h-[40px] px-3 py-1.5 rounded-[10px] bg-[#F4F6FB] dark:bg-[#1E2C4A] flex items-center justify-between gap-2 text-[12.5px] font-semibold text-[#0F172A] dark:text-white no-underline"
                    >
                      <span className="truncate">{svc.name}</span>
                      <span className="text-[11px] font-bold text-[#1D4ED8] dark:text-[#93C5FD] shrink-0">
                        CSC Service
                      </span>
                    </a>
                  ))}
                  {extraSearchMatches.tools.map((tool) => (
                    <a
                      key={tool.id}
                      href={`/tools/${tool.id}`}
                      onClick={(e) => {
                        e.preventDefault();
                        navigate(`/tools/${tool.id}`);
                      }}
                      className="min-h-[40px] px-3 py-1.5 rounded-[10px] bg-[#F4F6FB] dark:bg-[#1E2C4A] flex items-center justify-between gap-2 text-[12.5px] font-semibold text-[#0F172A] dark:text-white no-underline"
                    >
                      <span className="truncate">{tool.name}</span>
                      <span className="text-[11px] font-bold text-[#B45309] dark:text-[#FCD34D] shrink-0">
                        Tool
                      </span>
                    </a>
                  ))}
                </div>
              </div>
            )}

            <div className="lg:hidden">
              <AdSlot />
            </div>

            {/* Citizen Quick Shortcuts + Live Feed Summary Bar */}
            <section
              aria-label="Citizen application shortcuts and loaded feed summary"
              className="bg-white dark:bg-[#16213A] border border-[#E3E8F2] dark:border-[#283757] rounded-[16px] p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3 shadow-[0_2px_10px_rgba(15,23,42,0.03)]"
            >
              <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-[12px] text-[#475569] dark:text-[#CBD5E1] tabular-nums">
                <span>
                  <strong className="text-[#0F172A] dark:text-white font-extrabold">
                    {homepageFeed.verifiedPosts.length}
                  </strong>{' '}
                  Loaded Posts
                </span>
                <span aria-hidden="true">·</span>
                <span>
                  <strong className="text-[#0F172A] dark:text-white font-extrabold">
                    {bucketedLists.jobs.length}
                  </strong>{' '}
                  Job Updates
                </span>
                <span aria-hidden="true">·</span>
                <span>
                  <strong className="text-[#0F172A] dark:text-white font-extrabold">
                    {services.length}
                  </strong>{' '}
                  CSC Services
                </span>
              </div>
              <div className="flex flex-wrap items-center gap-2 shrink-0">
                <a
                  href="/apply"
                  onClick={(e) => {
                    e.preventDefault();
                    navigate('/apply');
                  }}
                  className="min-h-[38px] px-3.5 py-1.5 rounded-[10px] bg-[#1D4ED8] hover:bg-[#1E40AF] text-white text-[12.5px] font-bold no-underline inline-flex items-center gap-1.5 transition-colors whitespace-nowrap"
                >
                  <span>Apply for Service</span>
                  <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
                </a>
                <a
                  href="/track"
                  onClick={(e) => {
                    e.preventDefault();
                    navigate('/track');
                  }}
                  className="min-h-[38px] px-3.5 py-1.5 rounded-[10px] bg-[#F4F6FB] dark:bg-[#1E2C4A] hover:bg-[#E8EEF9] text-[#0F172A] dark:text-white border border-[#E3E8F2] dark:border-[#334873] text-[12.5px] font-bold no-underline inline-flex items-center transition-colors whitespace-nowrap"
                >
                  <span>Track Application</span>
                </a>
              </div>
            </section>

            {/* CSC DIGITAL SERVICES */}
            <section aria-labelledby="csc-services-heading">
              <div className="flex items-center justify-between gap-2 mb-2.5">
                <h2
                  id="csc-services-heading"
                  className="text-[16px] lg:text-[18px] font-extrabold text-[#0F172A] dark:text-white m-0"
                >
                  CSC Digital Services
                </h2>
                <a
                  href="/services"
                  aria-label="View all CSC citizen services"
                  onClick={(e) => {
                    e.preventDefault();
                    navigate('/services');
                  }}
                  className="min-h-[40px] px-2 inline-flex items-center gap-1 text-[12.5px] lg:text-[13px] font-bold text-[#1D4ED8] dark:text-[#60A5FA] no-underline hover:underline rounded whitespace-nowrap"
                >
                  <span>All {services.length || 76} services</span>
                  <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
                </a>
              </div>

              <div className="flex gap-2.5 overflow-x-auto no-scrollbar pb-1 lg:grid lg:grid-cols-4 lg:gap-3 lg:overflow-visible lg:pb-0">
                {swipeServices.map((svc) => {
                  const meta = SERVICE_CARD_META[svc.id] || {
                    Icon: Landmark,
                    shortTitle: svc.name,
                    shortDesc: svc.estimatedTime || 'CSC Help',
                  };
                  const Icon = meta.Icon;
                  const priceLabel = typeof svc.price === 'number' && svc.price > 0 ? `₹${svc.price}` : null;
                  return (
                    <a
                      key={svc.id}
                      href={`/service/${svc.id}`}
                      onClick={(e) => {
                        e.preventDefault();
                        onOpenService(svc);
                      }}
                      className="w-[144px] shrink-0 lg:w-auto lg:shrink bg-white dark:bg-[#16213A] border border-[#E3E8F2] dark:border-[#283757] hover:border-[#1D4ED8] rounded-[14px] p-3 flex flex-col justify-between gap-2 no-underline shadow-[0_1px_4px_rgba(15,23,42,0.02)] transition-colors"
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span className="w-8 h-8 rounded-[9px] bg-[#EAF1FF] dark:bg-[#1D4ED8]/20 inline-flex items-center justify-center">
                          <Icon className="w-4 h-4 text-[#1D4ED8] dark:text-[#60A5FA]" aria-hidden="true" />
                        </span>
                        {priceLabel && (
                          <span className="text-[11px] font-bold text-[#059669] dark:text-[#6EE7B7] tabular-nums">
                            {priceLabel}
                          </span>
                        )}
                      </div>
                      <div className="space-y-0.5">
                        <div className="text-[13px] font-bold text-[#0F172A] dark:text-white leading-tight line-clamp-2">
                          {meta.shortTitle}
                        </div>
                        <div className="text-[11px] text-[#64748B] dark:text-[#94A3B8] leading-snug line-clamp-2">
                          {meta.shortDesc}
                          {svc.estimatedTime ? ` · ${svc.estimatedTime}` : ''}
                        </div>
                      </div>
                    </a>
                  );
                })}
              </div>
            </section>

            {/* FREE DOCUMENT TOOLS */}
            <section aria-labelledby="free-tools-heading">
              <div className="flex items-center justify-between gap-2 mb-2.5">
                <h2
                  id="free-tools-heading"
                  className="text-[16px] lg:text-[18px] font-extrabold text-[#0F172A] dark:text-white m-0"
                >
                  Free Document Tools
                </h2>
                <a
                  href="/tools"
                  aria-label="View all free document tools"
                  onClick={(e) => {
                    e.preventDefault();
                    navigate('/tools');
                  }}
                  className="min-h-[40px] px-2 inline-flex items-center gap-1 text-[12.5px] lg:text-[13px] font-bold text-[#1D4ED8] dark:text-[#60A5FA] no-underline hover:underline rounded whitespace-nowrap"
                >
                  <span>All tools</span>
                  <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
                </a>
              </div>

              <div className="flex gap-2.5 overflow-x-auto no-scrollbar pb-1 lg:grid lg:grid-cols-4 lg:gap-3 lg:overflow-visible lg:pb-0">
                {swipeTools.map((tool) => {
                  const meta = TOOL_CARD_META[tool.id] || {
                    Icon: Wrench,
                    shortTitle: tool.name,
                    shortDesc: 'Browser tool',
                  };
                  const Icon = meta.Icon;
                  return (
                    <a
                      key={tool.id}
                      href={`/tools/${tool.id}`}
                      onClick={(e) => {
                        e.preventDefault();
                        navigate(`/tools/${tool.id}`);
                      }}
                      className="w-[140px] shrink-0 lg:w-auto lg:shrink bg-white dark:bg-[#16213A] border border-[#E3E8F2] dark:border-[#283757] hover:border-[#1D4ED8] rounded-[14px] p-3 flex flex-col justify-between gap-2 no-underline shadow-[0_1px_4px_rgba(15,23,42,0.02)] transition-colors"
                    >
                      <Icon className="w-5 h-5 text-[#1E293B] dark:text-[#CBD5E1]" aria-hidden="true" />
                      <div className="space-y-0.5">
                        <div className="text-[13px] font-bold text-[#0F172A] dark:text-white leading-tight line-clamp-2">
                          {meta.shortTitle}
                        </div>
                        <div className="text-[11px] text-[#64748B] dark:text-[#94A3B8] leading-snug line-clamp-2">
                          {meta.shortDesc}
                        </div>
                      </div>
                    </a>
                  );
                })}

                <a
                  href="/calculators"
                  onClick={(e) => {
                    e.preventDefault();
                    navigate('/calculators');
                  }}
                  className="w-[140px] shrink-0 lg:w-auto lg:shrink bg-white dark:bg-[#16213A] border border-[#E3E8F2] dark:border-[#283757] hover:border-[#1D4ED8] rounded-[14px] p-3 flex flex-col justify-between gap-2 no-underline shadow-[0_1px_4px_rgba(15,23,42,0.02)] transition-colors"
                >
                  <Calculator className="w-5 h-5 text-[#1D4ED8] dark:text-[#60A5FA]" aria-hidden="true" />
                  <div className="space-y-0.5">
                    <div className="text-[13px] font-bold text-[#0F172A] dark:text-white leading-tight line-clamp-2">
                      Age Calculator
                    </div>
                    <div className="text-[11px] text-[#64748B] dark:text-[#94A3B8] leading-snug line-clamp-2">
                      JKSSB &amp; SSC
                    </div>
                  </div>
                </a>
              </div>
            </section>

            {/* GUIDES & SCHEMES */}
            {featuredGuides.length > 0 && (
              <section aria-labelledby="guides-schemes-heading">
                <div className="flex items-center justify-between gap-2 mb-2.5">
                  <h2
                    id="guides-schemes-heading"
                    className="text-[16px] lg:text-[18px] font-extrabold text-[#0F172A] dark:text-white m-0"
                  >
                    Guides &amp; Schemes
                  </h2>
                  <a
                    href="/schemes"
                    onClick={(e) => {
                      e.preventDefault();
                      navigate('/schemes');
                    }}
                    className="min-h-[40px] px-2 inline-flex items-center gap-1 text-[12.5px] lg:text-[13px] font-bold text-[#1D4ED8] dark:text-[#60A5FA] no-underline hover:underline rounded whitespace-nowrap"
                  >
                    <span>All guides</span>
                    <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
                  </a>
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  {featuredGuides.map((guide) => (
                    <a
                      key={guide.id}
                      href={`/scheme/${guide.id}`}
                      onClick={(e) => {
                        e.preventDefault();
                        if (onOpenGuide) onOpenGuide(guide.id);
                        else navigate(`/scheme/${guide.id}`);
                      }}
                      className="bg-white dark:bg-[#16213A] border border-[#E3E8F2] dark:border-[#283757] hover:border-[#1D4ED8] rounded-[14px] p-3.5 space-y-1.5 no-underline shadow-[0_1px_4px_rgba(15,23,42,0.02)] transition-colors"
                    >
                      <div className="text-[11px] font-semibold text-[#64748B] dark:text-[#94A3B8]">
                        {guide.category}
                        {guide.readTime ? ` · ${guide.readTime}` : ''}
                      </div>
                      <h3 className="text-[13.5px] font-bold text-[#0F172A] dark:text-white leading-snug m-0 line-clamp-2">
                        {guide.title}
                      </h3>
                      <p className="text-[12px] text-[#475569] dark:text-[#CBD5E1] leading-relaxed m-0 line-clamp-2">
                        {guide.summary}
                      </p>
                    </a>
                  ))}
                </div>
              </section>
            )}

            <div className="lg:hidden">
              <AdSlot />
            </div>
          </div>

          {/* RIGHT SIDEBAR (Sticky on Desktop >=1024px) */}
          <aside
            aria-label="Closing deadlines, alerts and portal trust summary"
            className="space-y-5 lg:sticky lg:top-[96px]"
          >
            {/* 1. Closing Soon Card with Peach Date Badges (Visible on Desktop & Mobile) */}
            {closingSoonSidebarList.length > 0 && (
              <section
                aria-labelledby="sidebar-closing-heading"
                className="bg-white dark:bg-[#16213A] border border-[#E3E8F2] dark:border-[#283757] rounded-[18px] overflow-hidden shadow-[0_2px_12px_rgba(15,23,42,0.03)]"
              >
                <div className="px-4 lg:px-5 pt-4 pb-3 border-b border-[#EEF2F7] dark:border-[#283757] flex items-center gap-2">
                  <CalendarClock className="w-4 h-4 text-[#EA580C] dark:text-[#FB923C] shrink-0" aria-hidden="true" />
                  <h2
                    id="sidebar-closing-heading"
                    className="text-[16px] lg:text-[17px] font-extrabold text-[#0F172A] dark:text-white m-0"
                  >
                    Closing soon
                  </h2>
                </div>
                <div className="divide-y divide-[#EEF2F7] dark:divide-[#283757]">
                  {closingSoonSidebarList.map((d) => {
                    const tile = parseDeadlineTile(d.closingDate || d.item.lastDate);
                    return (
                      <a
                        key={d.item.id}
                        href={`/post/${d.item.id}`}
                        onClick={(e) => {
                          e.preventDefault();
                          onOpenJob(d.item);
                        }}
                        className="px-4 lg:px-5 py-3 flex items-center gap-3 hover:bg-[#F8FAFF] dark:hover:bg-[#1E2C4A]/50 transition-colors no-underline"
                      >
                        <div
                          aria-hidden="true"
                          className="w-[46px] h-[46px] rounded-[11px] bg-[#FFF1EB] dark:bg-[#9A3412]/25 border border-[#FED7C7] dark:border-[#EA580C]/35 flex flex-col items-center justify-center shrink-0 tabular-nums"
                        >
                          <span className="text-[15px] font-extrabold text-[#C2410C] dark:text-[#FDBA74] leading-none">
                            {tile.day}
                          </span>
                          <span className="text-[9.5px] font-bold uppercase tracking-wider text-[#EA580C] dark:text-[#FB923C] mt-0.5 leading-none">
                            {tile.month}
                          </span>
                        </div>
                        <div className="min-w-0 flex-1 space-y-0.5">
                          <div className="text-[13px] font-bold text-[#0F172A] dark:text-[#F1F5F9] leading-snug line-clamp-2">
                            {d.item.title}
                          </div>
                          <div className="text-[11.5px] text-[#64748B] dark:text-[#94A3B8] truncate tabular-nums">
                            {d.institution} · {d.closesToday ? 'Closes today' : `${Math.max(1, d.daysRemaining)}d left`}
                          </div>
                        </div>
                      </a>
                    );
                  })}
                </div>
                <a
                  href="/deadlines"
                  onClick={(e) => {
                    e.preventDefault();
                    navigate('/deadlines');
                  }}
                  className="min-h-[44px] px-4 py-2 border-t border-[#EEF2F7] dark:border-[#283757] flex items-center justify-center gap-1.5 text-[12.5px] font-bold text-[#1D4ED8] dark:text-[#60A5FA] hover:bg-[#F8FAFF] dark:hover:bg-[#1E2C4A]/40 no-underline transition-colors"
                >
                  <span>View all deadlines</span>
                  <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
                </a>
              </section>
            )}

            {/* 2. Navy WhatsApp + Telegram CTA Card */}
            <section
              aria-label="Free job and result alerts"
              className="bg-[#0F172A] text-white rounded-[18px] p-4 lg:p-5 space-y-3"
            >
              <div className="space-y-1">
                <h2 className="text-[15px] font-extrabold text-white m-0 leading-snug">
                  Get instant J&amp;K job &amp; result alerts
                </h2>
                <p className="text-[12.5px] text-[#CBD5E1] m-0 leading-relaxed">
                  Daily official notifications, admit cards and closing reminders straight on your phone.
                </p>
              </div>

              <div className="grid grid-cols-2 gap-2">
                <a
                  href={alertsConfig.whatsappUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="min-h-[44px] px-3 py-2 rounded-[10px] bg-[#059669] hover:bg-[#047857] text-white font-bold text-[12px] inline-flex items-center justify-center gap-1.5 no-underline transition-colors"
                >
                  <MessageCircle className="w-4 h-4 shrink-0" aria-hidden="true" />
                  <span>
                    {alertsConfig.whatsappType === 'channel' ? 'WhatsApp' : 'WhatsApp Group'}
                  </span>
                </a>

                {alertsConfig.telegramUrl ? (
                  <a
                    href={alertsConfig.telegramUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="min-h-[44px] px-3 py-2 rounded-[10px] bg-white/12 hover:bg-white/20 border border-white/20 text-white font-bold text-[12px] inline-flex items-center justify-center gap-1.5 no-underline transition-colors"
                  >
                    <Send className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                    <span>Telegram</span>
                  </a>
                ) : (
                  <span
                    aria-label="Telegram channel coming soon"
                    className="min-h-[44px] px-3 py-2 rounded-[10px] bg-white/10 border border-white/15 text-slate-200 font-bold text-[12px] inline-flex items-center justify-center gap-1.5 text-center"
                  >
                    <Send className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                    <span>Telegram · Soon</span>
                  </span>
                )}
              </div>
            </section>

            {/* 3. Trust & Transparency Verification Card */}
            <section
              aria-labelledby="trust-transparency-heading"
              className="bg-white dark:bg-[#16213A] border border-[#E3E8F2] dark:border-[#283757] rounded-[18px] p-4 lg:p-5 space-y-2 shadow-[0_2px_10px_rgba(15,23,42,0.03)]"
            >
              <div className="flex items-center gap-2 text-[#0F172A] dark:text-white">
                <ShieldCheck className="w-4 h-4 text-[#059669] shrink-0" aria-hidden="true" />
                <h2 id="trust-transparency-heading" className="text-[14px] font-extrabold m-0">
                  Trust &amp; Transparency
                </h2>
              </div>
              <p className="text-[12px] text-[#475569] dark:text-[#CBD5E1] leading-relaxed m-0">
                Operated by Authorized CSC VLE <strong>Wasim Ahmad Khanday</strong> (VLE ID:{' '}
                <span className="font-mono tabular-nums">212515670018</span>) at Sangran Qazigund, Anantnag. Every circular links directly to the issuing authority for independent verification.
              </p>
              <div className="flex flex-wrap gap-3 pt-1 text-[12px] font-bold">
                <a
                  href="/editorial-policy"
                  onClick={(e) => {
                    e.preventDefault();
                    navigate('/editorial-policy');
                  }}
                  className="text-[#1D4ED8] dark:text-[#60A5FA] hover:underline no-underline"
                >
                  Editorial Policy →
                </a>
                <a
                  href="/about-us"
                  onClick={(e) => {
                    e.preventDefault();
                    navigate('/about-us');
                  }}
                  className="text-[#1D4ED8] dark:text-[#60A5FA] hover:underline no-underline"
                >
                  About CSC DOST →
                </a>
              </div>
            </section>

            {/* 4. Desktop Sticky Sidebar AdSense Slot */}
            <div className="hidden lg:block">
              <AdSlot />
            </div>

            {/* 5. 2-Item FAQ Accordion */}
            <section aria-labelledby="homepage-faq-heading">
              <h2
                id="homepage-faq-heading"
                className="text-[15px] font-extrabold text-[#0F172A] dark:text-white mb-2 m-0"
              >
                Quick FAQ
              </h2>

              <div className="bg-white dark:bg-[#16213A] border border-[#E3E8F2] dark:border-[#283757] rounded-[18px] overflow-hidden divide-y divide-[#EEF2F7] dark:divide-[#283757] shadow-[0_2px_10px_rgba(15,23,42,0.03)]">
                {HOMEPAGE_FAQS.map((faq, idx) => {
                  const isOpen = openFaqIdx === idx;
                  return (
                    <div key={faq.q}>
                      <button
                        type="button"
                        aria-expanded={isOpen}
                        onClick={() => setOpenFaqIdx(isOpen ? null : idx)}
                        className="w-full min-h-[44px] px-4 py-3 flex items-center justify-between gap-2 text-start cursor-pointer hover:bg-[#F8FAFF] dark:hover:bg-[#1E2C4A]/50 transition-colors"
                      >
                        <span className="text-[13px] font-bold text-[#0F172A] dark:text-white leading-snug">
                          {faq.q}
                        </span>
                        <ChevronDown
                          className={`w-4 h-4 text-[#64748B] dark:text-[#94A3B8] shrink-0 transition-transform ${
                            isOpen ? 'rotate-180' : ''
                          }`}
                          aria-hidden="true"
                        />
                      </button>
                      {isOpen && (
                        <p className="px-4 pb-3 pt-0 text-[12.5px] text-[#475569] dark:text-[#CBD5E1] leading-relaxed m-0">
                          {faq.a}
                        </p>
                      )}
                    </div>
                  );
                })}
              </div>
            </section>
          </aside>
        </div>
      </div>
    </div>
  );
});

export default PortalHomepage;
