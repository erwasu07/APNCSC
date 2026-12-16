import React, { useState, useEffect, useMemo, useRef } from 'react';
import {
  ArrowRight,
  BarChart3,
  Briefcase,
  Calculator,
  Camera,
  Car,
  ChevronDown,
  Clock,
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
import type { SarkariItem } from '../data/sarkariMeta';
import { resolvePostOrg } from '../data/sarkariMigration';
import { computeSarkariStatus, getActiveClosingDeadlines } from '../utils/sarkariStatus';
import { useSyncedSarkariPosts, searchPortalApi } from '../utils/postDataSync';
import { buildHomepageFeedData, type HomepageUpdatesTabId } from '../utils/homepageFeed';
import type { ServiceItem } from '../data/servicesMeta';
import type { GuideArticle } from '../data/guidesData';
import { TOOLS_LIST } from './tools/toolsData';
import { usePublicAlertsConfig } from './ui/AlertsBox';
import { AdSlot } from './ui/AdSlot';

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

type UpdatesTabId = HomepageUpdatesTabId;

const RECENT_SEARCHES_KEY = 'csc_recent_searches';

const UPDATES_TABS: { id: UpdatesTabId; label: string; viewAllLabel: string; href: string }[] = [
  { id: 'jobs', label: 'Jobs', viewAllLabel: 'View all jobs', href: '/jobs' },
  { id: 'admit_card', label: 'Admit Card', viewAllLabel: 'View all admit cards', href: '/jobs?tab=admit_cards' },
  { id: 'results', label: 'Results', viewAllLabel: 'View all results', href: '/jobs?tab=results' },
  { id: 'answer_key', label: 'Answer Key', viewAllLabel: 'View all answer keys', href: '/jobs?tab=answer_keys' },
  { id: 'admission', label: 'Admission', viewAllLabel: 'View all admissions', href: '/education' },
];

const HERO_CHIPS = ['JKSSB', 'SSC', 'Railway', 'Army', 'PM-KISAN', 'Aadhaar'] as const;

const CATEGORY_GRID_ITEMS: {
  id: string;
  Icon: LucideIcon;
  accentClass: string;
  label: string;
  href: string;
}[] = [
  { id: 'jobs', Icon: Briefcase, accentClass: 'text-[#2455E6] dark:text-[#60A5FA]', label: 'Jobs', href: '/jobs' },
  { id: 'admit', Icon: IdCard, accentClass: 'text-[#0F9D6B] dark:text-[#6EE7B7]', label: 'Admit Card', href: '/jobs?tab=admit_cards' },
  { id: 'results', Icon: BarChart3, accentClass: 'text-[#7C3AED] dark:text-[#C4B5FD]', label: 'Results', href: '/jobs?tab=results' },
  { id: 'keys', Icon: KeyRound, accentClass: 'text-[#D97706] dark:text-[#FCD34D]', label: 'Answer Key', href: '/jobs?tab=answer_keys' },
  { id: 'admission', Icon: GraduationCap, accentClass: 'text-[#0284C7] dark:text-[#7DD3FC]', label: 'Admission', href: '/education' },
  { id: 'schemes', Icon: Landmark, accentClass: 'text-[#047857] dark:text-[#6EE7B7]', label: 'Schemes', href: '/schemes' },
  { id: 'tools', Icon: Wrench, accentClass: 'text-[#475569] dark:text-[#CBD5E1]', label: 'Tools', href: '/tools' },
  { id: 'deadlines', Icon: Clock, accentClass: 'text-[#C81E24] dark:text-[#FCA5A5]', label: 'Deadlines', href: '/deadlines' },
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
  const [remoteSearchResults, setRemoteSearchResults] = useState<{
    query: string;
    posts: SarkariItem[];
    services: ServiceItem[];
    guides: GuideArticle[];
  } | null>(null);
  const [activeTab, setActiveTab] = useState<UpdatesTabId>('jobs');
  const [openFaqIdx, setOpenFaqIdx] = useState<number | null>(0);
  const tabButtonRefs = useRef<Record<string, HTMLButtonElement | null>>({});
  const searchContainerRef = useRef<HTMLDivElement | null>(null);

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

  // Execute cross-list search ("Go" or quick chip) and jump to the first matching tab
  const applySearchAndJump = (rawQuery: string) => {
    const trimmed = rawQuery.trim();
    setSearchInput(trimmed);
    setActiveFilterQuery(trimmed);
    setSearchDropdownOpen(false);
    if (trimmed) {
      persistRecentSearch(trimmed);
      const tabOrder: UpdatesTabId[] = [
        activeTab,
        ...(['jobs', 'admit_card', 'results', 'answer_key', 'admission'] as UpdatesTabId[]).filter(
          (id) => id !== activeTab
        ),
      ];
      const firstMatchingTab = tabOrder.find((tabId) =>
        bucketedLists[tabId].some((item) => postMatchesQuery(item, trimmed))
      );
      if (firstMatchingTab) {
        setActiveTab(firstMatchingTab);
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

  // Closing soon notices (within 7 days, shared with SSR)
  const closingSoonChips = homepageFeed.closingSoonDeadlines;

  // Sidebar Closing soon list (within 7 days, fallback to upcoming deadlines)
  const closingSoonSidebarList = useMemo(() => {
    if (closingSoonChips.length > 0) return closingSoonChips;
    return getActiveClosingDeadlines(allPosts, { includeAllActive: true }).slice(0, 4);
  }, [closingSoonChips, allPosts]);

  // Active tab list (filtered by search query if present; 5 rows on mobile/tablet, up to 7 on desktop)
  const visibleTabPosts = useMemo(() => {
    const source = bucketedLists[activeTab];
    const filtered = activeFilterQuery
      ? source.filter((item) => postMatchesQuery(item, activeFilterQuery))
      : source;
    return filtered.slice(0, 7);
  }, [bucketedLists, activeTab, activeFilterQuery]);

  // Extra cross-portal matches for Services / Schemes / Tools when filtering (e.g. PM-KISAN, Aadhaar)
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

  // Featured horizontal CSC services row
  const swipeServices = useMemo(() => {
    const orderedIds = Object.keys(SERVICE_CARD_META);
    return orderedIds
      .map((id) => services.find((s) => s.id === id))
      .filter((s): s is ServiceItem => Boolean(s));
  }, [services]);

  // Featured horizontal Tools row
  const swipeTools = useMemo(() => {
    const orderedIds = Object.keys(TOOL_CARD_META);
    return orderedIds
      .map((id) => TOOLS_LIST.find((t) => t.id === id))
      .filter((t): t is NonNullable<typeof t> => Boolean(t));
  }, []);

  // Featured Guides & Schemes
  const featuredGuides = useMemo(() => publishedGuides.slice(0, 4), [publishedGuides]);

  const currentTabConfig = UPDATES_TABS.find((t) => t.id === activeTab) || UPDATES_TABS[0];

  const getRowStatusLabel = (item: SarkariItem) => {
    const st = computeSarkariStatus(item);
    if (st.closesToday && (st.isOpen || st.isClosingSoon)) {
      return {
        label: 'Closes Today',
        cls: 'text-[#C81E24] dark:text-[#FCA5A5]',
      };
    }
    if (
      st.stage === 'result' ||
      st.stage === 'grade_card' ||
      st.stage === 'admit_card' ||
      st.stage === 'answer_key' ||
      st.stage === 'objection_window'
    ) {
      return {
        label: 'Released',
        cls: 'text-[#0A6B49] dark:text-[#6EE7B7]',
      };
    }
    if (item.isNew) {
      return {
        label: 'New',
        cls: 'text-[#0A6B49] dark:text-[#6EE7B7]',
      };
    }
    if (st.canApplyOnline) {
      return {
        label: 'Active Form',
        cls: 'text-[#2455E6] dark:text-[#93C5FD]',
      };
    }
    return {
      label: st.isClosed ? 'Closed' : 'Notice',
      cls: 'text-[#5B6478] dark:text-slate-400',
    };
  };

  const formatShortChipTitle = (item: SarkariItem) => {
    const org = item.org || resolvePostOrg(item);
    const shortTitle = item.title.length > 26 ? `${item.title.slice(0, 24).trim()}…` : item.title;
    return org && !shortTitle.toUpperCase().startsWith(org.toUpperCase())
      ? `${org} · ${shortTitle}`
      : shortTitle;
  };

  const showSuggestionsDropdown =
    searchDropdownOpen &&
    ((instantSuggestions &&
      (instantSuggestions.posts.length > 0 ||
        instantSuggestions.services.length > 0 ||
        instantSuggestions.guides.length > 0)) ||
      (!searchInput.trim() && recentSearches.length > 0));

  return (
    <div className="w-full pb-4 text-start">
      {/* ================================================================== */}
      {/* HERO & STATS STRIP (Full-width navy block on Desktop >=1024)       */}
      {/* ================================================================== */}
      <div className="lg:bg-[linear-gradient(135deg,#101A36_0%,#1C2C66_100%)] lg:relative">
        <section className="relative bg-[linear-gradient(135deg,#101A36_0%,#1C2C66_100%)] lg:bg-none text-white max-w-[1180px] mx-auto px-3 sm:px-4 lg:px-6 pt-5 lg:pt-8 pb-[44px] lg:pb-0">
          <div className="relative z-20 lg:max-w-[660px] space-y-2.5 lg:space-y-3.5">
            <h1 className="text-[22px] lg:text-[36px] font-extrabold leading-[1.22] lg:leading-[1.16] tracking-tight text-white m-0 [text-wrap:balance]">
              Every government update,{' '}
              <span className="text-[#F59E0B]">one trusted place</span>
            </h1>

            <p className="text-[13px] lg:text-[15px] text-[#CBD5E1] leading-snug m-0">
              J&amp;K and all-India job notices, admit cards, results, schemes, and verified CSC citizen services.
            </p>

            {/* Search Bar + Recent/Instant Dropdown */}
            <div ref={searchContainerRef} className="relative">
              <form
                role="search"
                onSubmit={(e) => {
                  e.preventDefault();
                  applySearchAndJump(searchInput);
                }}
                className="bg-white rounded-[12px] p-1 ps-3 flex items-center gap-1.5 shadow-sm"
              >
                <Search className="w-4 h-4 text-[#5B6478] shrink-0" aria-hidden="true" />
                <label htmlFor="portal-inline-search-input" className="sr-only">
                  Search JKSSB, SSC, Aadhaar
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
                  placeholder="Search JKSSB, SSC, Aadhaar, Ration Card…"
                  className="flex-1 min-w-0 bg-transparent text-[13.5px] lg:text-[14px] text-[#101A36] placeholder:text-[#5B6478] outline-none border-none py-1.5"
                />
                {searchInput && (
                  <button
                    type="button"
                    onClick={() => {
                      setSearchInput('');
                      setActiveFilterQuery('');
                    }}
                    aria-label="Clear search"
                    className="min-w-[36px] min-h-[36px] text-[#5B6478] hover:text-[#101A36] cursor-pointer inline-flex items-center justify-center"
                  >
                    <X className="w-4 h-4" aria-hidden="true" />
                  </button>
                )}
                <button
                  type="submit"
                  className="bg-[#2455E6] hover:bg-[#1D4ED8] text-white font-bold text-[13px] rounded-[9px] px-4 lg:px-5 min-h-[40px] shrink-0 cursor-pointer transition-colors whitespace-nowrap"
                >
                  Search
                </button>
              </form>

              {showSuggestionsDropdown && (
                <div
                  role="region"
                  aria-label="Search suggestions"
                  className="absolute left-0 right-0 top-[calc(100%+6px)] z-40 rounded-[12px] bg-white dark:bg-[#16213A] text-[#101A36] dark:text-slate-100 border border-[#E3E8F2] dark:border-[#283757] shadow-lg overflow-hidden divide-y divide-[#E3E8F2] dark:divide-[#283757]"
                >
                  {!searchInput.trim() && recentSearches.length > 0 && (
                    <div className="p-3">
                      <div className="flex items-center justify-between gap-2 mb-2">
                        <span className="text-[11px] font-bold text-[#5B6478] dark:text-[#94A3B8] inline-flex items-center gap-1.5">
                          <History className="w-3.5 h-3.5" aria-hidden="true" />
                          Recent searches
                        </span>
                        <button
                          type="button"
                          onClick={clearRecentSearches}
                          className="text-[11px] font-semibold text-[#2455E6] dark:text-[#60A5FA] hover:underline cursor-pointer"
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
                            className="min-h-[32px] px-2.5 py-1 rounded-md bg-[#F4F6FB] dark:bg-[#1E2C4A] hover:bg-[#EEF2FF] dark:hover:bg-[#293B61] text-[12px] font-semibold text-[#101A36] dark:text-slate-100 border border-[#E3E8F2] dark:border-[#283757] cursor-pointer"
                          >
                            {recent}
                          </button>
                        ))}
                      </div>
                    </div>
                  )}

                  {instantSuggestions && instantSuggestions.posts.length > 0 && (
                    <div className="p-2">
                      <div className="px-2 py-1 text-[11px] font-bold text-[#5B6478] dark:text-[#94A3B8]">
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
                          className="px-2 py-2 rounded-lg hover:bg-[#EEF2FF] dark:hover:bg-[#1E2C4A] flex items-center justify-between gap-2 text-[12.5px] font-semibold text-[#101A36] dark:text-white no-underline"
                        >
                          <span className="truncate">{p.title}</span>
                          <span className="text-[11px] text-[#5B6478] dark:text-[#94A3B8] shrink-0">
                            {p.org || resolvePostOrg(p)}
                          </span>
                        </a>
                      ))}
                    </div>
                  )}

                  {instantSuggestions &&
                    (instantSuggestions.services.length > 0 || instantSuggestions.guides.length > 0) && (
                      <div className="p-2">
                        <div className="px-2 py-1 text-[11px] font-bold text-[#5B6478] dark:text-[#94A3B8]">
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
                            className="px-2 py-2 rounded-lg hover:bg-[#EEF2FF] dark:hover:bg-[#1E2C4A] flex items-center justify-between gap-2 text-[12.5px] font-semibold text-[#101A36] dark:text-white no-underline"
                          >
                            <span className="truncate">{s.name}</span>
                            <span className="text-[11px] font-bold text-[#2455E6] dark:text-[#60A5FA] shrink-0 tabular-nums">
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
                            className="px-2 py-2 rounded-lg hover:bg-[#EEF2FF] dark:hover:bg-[#1E2C4A] flex items-center justify-between gap-2 text-[12.5px] font-semibold text-[#101A36] dark:text-white no-underline"
                          >
                            <span className="truncate">{g.title}</span>
                            <span className="text-[11px] font-bold text-[#0A6B49] dark:text-[#6EE7B7] shrink-0">
                              Guide
                            </span>
                          </a>
                        ))}
                      </div>
                    )}
                </div>
              )}
            </div>

            {/* Interactive Quick Filter Chips */}
            <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar pt-0.5">
              {HERO_CHIPS.map((chip) => {
                const active = activeFilterQuery.toLowerCase() === chip.toLowerCase();
                return (
                  <button
                    key={chip}
                    type="button"
                    onClick={() => {
                      if (active) {
                        setSearchInput('');
                        setActiveFilterQuery('');
                      } else {
                        applySearchAndJump(chip);
                      }
                    }}
                    className={`min-h-[36px] px-3 py-1 rounded-lg text-[12px] font-semibold whitespace-nowrap shrink-0 border transition-colors cursor-pointer ${
                      active
                        ? 'bg-[#F59E0B] text-[#101A36] border-[#F59E0B]'
                        : 'bg-white/12 hover:bg-white/20 text-white border-white/30'
                    }`}
                  >
                    {chip}
                  </button>
                );
              })}
            </div>

            {/* Application Quick Shortcuts */}
            <div className="flex flex-wrap items-center gap-2 pt-1">
              <a
                href="/apply"
                onClick={(e) => {
                  e.preventDefault();
                  navigate('/apply');
                }}
                className="min-h-[40px] px-4 py-2 rounded-[9px] bg-[#F59E0B] hover:bg-[#D97706] text-[#101A36] text-[12.5px] font-bold no-underline inline-flex items-center gap-1.5 transition-colors whitespace-nowrap shrink-0"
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
                className="min-h-[40px] px-4 py-2 rounded-[9px] bg-white/12 hover:bg-white/20 text-white border border-white/25 text-[12.5px] font-bold no-underline inline-flex items-center gap-1.5 transition-colors whitespace-nowrap shrink-0"
              >
                <span>Track Application</span>
              </a>
            </div>
          </div>
        </section>

        {/* STATS STRIP (Loaded list counts; may differ from full catalog totals) */}
        <div className="max-w-[1180px] mx-auto px-3 sm:px-4 lg:px-6 -mt-8 lg:mt-7 lg:pb-7 relative z-10">
          <div
            className="grid grid-cols-4 gap-2 lg:gap-4"
            aria-label="Loaded portal counts (reflects currently loaded lists)"
          >
            {[
              { value: String(homepageFeed.verifiedPosts.length), label: 'Loaded Posts' },
              { value: String(bucketedLists.jobs.length), label: 'Job Updates' },
              { value: String(bucketedLists.admission.length), label: 'Admissions' },
              { value: String(services.length), label: 'CSC Services' },
            ].map((stat) => (
              <div
                key={stat.label}
                className="bg-white dark:bg-[#16213A] border border-[#E3E8F2] dark:border-[#283757] rounded-[12px] py-2.5 lg:py-3 px-1 lg:px-3 text-center"
              >
                <div className="text-[15px] lg:text-[18px] font-extrabold text-[#101A36] dark:text-white leading-tight tabular-nums">
                  {stat.value}
                </div>
                <div className="text-[10px] lg:text-[12px] font-semibold text-[#5B6478] dark:text-[#94A3B8] mt-0.5 leading-tight truncate">
                  {stat.label}
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Main Content Container */}
      <div className="max-w-[1180px] mx-auto p-3 sm:p-4 lg:px-6 lg:py-6 space-y-5 lg:space-y-7">
        {/* CATEGORIES GRID */}
        <section aria-labelledby="categories-heading">
          <h2
            id="categories-heading"
            className="text-[15px] lg:text-[17px] font-extrabold text-[#101A36] dark:text-white mb-2.5 m-0"
          >
            Browse by Category
          </h2>
          <div className="grid grid-cols-4 lg:grid-cols-8 gap-2 lg:gap-3">
            {CATEGORY_GRID_ITEMS.map(({ id, Icon, accentClass, label, href }) => (
              <a
                key={id}
                href={href}
                onClick={(e) => {
                  e.preventDefault();
                  navigate(href);
                }}
                className="bg-white dark:bg-[#16213A] border border-[#E3E8F2] dark:border-[#283757] hover:border-[#2455E6] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#2455E6] rounded-[12px] py-2.5 px-1 min-h-[72px] lg:min-h-[82px] flex flex-col items-center justify-center gap-1.5 no-underline transition-colors"
              >
                <Icon className={`w-5 h-5 lg:w-[22px] lg:h-[22px] ${accentClass}`} aria-hidden="true" />
                <span className="text-[11px] lg:text-[12px] font-bold text-[#101A36] dark:text-white leading-tight text-center">
                  {label}
                </span>
              </a>
            ))}
          </div>
        </section>

        {/* CLOSING SOON STRIP */}
        {closingSoonChips.length > 0 && (
          <section
            aria-label="Closing soon deadlines"
            className="w-full rounded-[12px] border border-[#E5484D]/35 bg-[#E5484D]/[0.07] dark:bg-[#E5484D]/15 px-3 lg:px-4 py-2 lg:py-2.5 flex items-center gap-2 overflow-x-auto no-scrollbar"
          >
            <span className="text-[12px] lg:text-[13px] font-extrabold text-[#C81E24] dark:text-[#FCA5A5] shrink-0 whitespace-nowrap inline-flex items-center gap-1.5">
              <Clock className="w-3.5 h-3.5" aria-hidden="true" />
              <span>Closing soon:</span>
            </span>
            {closingSoonChips.map((d) => (
              <a
                key={d.item.id}
                href={`/post/${d.item.id}`}
                onClick={(e) => {
                  e.preventDefault();
                  onOpenJob(d.item);
                }}
                className="min-h-[36px] px-2.5 py-1 bg-white dark:bg-[#16213A] border border-[#E5484D]/30 hover:border-[#E5484D] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#2455E6] rounded-[8px] inline-flex items-center gap-1.5 text-[11.5px] lg:text-[12px] font-semibold text-[#101A36] dark:text-white whitespace-nowrap shrink-0 no-underline transition-colors"
              >
                <span>{formatShortChipTitle(d.item)}</span>
                <span className="text-[11px] font-bold text-[#C81E24] dark:text-[#FCA5A5] tabular-nums">
                  · {d.closesToday ? 'Today' : `${Math.max(1, d.daysRemaining)}d`}
                </span>
              </a>
            ))}
          </section>
        )}

        {/* MAIN 2-COLUMN DESKTOP AREA (~68% Left / ~32% Sticky Right) */}
        <div className="grid grid-cols-1 lg:grid-cols-[minmax(0,68fr)_minmax(0,32fr)] gap-5 lg:gap-6 items-start">
          {/* LEFT COLUMN */}
          <div className="min-w-0 space-y-5 lg:space-y-7">
            <div className="lg:hidden">
              <AdSlot />
            </div>

            {/* LATEST UPDATES */}
            <section id="latest-updates-section" aria-labelledby="latest-updates-heading" className="scroll-mt-20">
              <div className="flex items-center justify-between gap-2 mb-2">
                <h2
                  id="latest-updates-heading"
                  className="text-[15px] lg:text-[17px] font-extrabold text-[#101A36] dark:text-white m-0"
                >
                  Important Notifications &amp; J&amp;K Updates
                </h2>
                <a
                  href={currentTabConfig.href}
                  aria-label={`View all ${currentTabConfig.label.toLowerCase()}`}
                  onClick={(e) => {
                    e.preventDefault();
                    navigate(currentTabConfig.href);
                  }}
                  className="min-h-[44px] px-2 inline-flex items-center gap-1 text-[12.5px] lg:text-[13px] font-bold text-[#2455E6] dark:text-[#60A5FA] no-underline hover:underline rounded whitespace-nowrap"
                >
                  <span>View all</span>
                  <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
                </a>
              </div>

              {activeFilterQuery && (
                <div className="flex items-center justify-between gap-2 mb-2 px-3 py-1.5 rounded-[10px] bg-[#EEF2FF] dark:bg-[#1E2C4A] border border-[#2455E6]/25 text-[12px]">
                  <span className="font-semibold text-[#101A36] dark:text-white truncate">
                    Filtering: <strong>{activeFilterQuery}</strong>
                  </span>
                  <button
                    type="button"
                    onClick={() => {
                      setSearchInput('');
                      setActiveFilterQuery('');
                    }}
                    className="font-bold text-[#2455E6] dark:text-[#60A5FA] cursor-pointer shrink-0 min-h-[32px] px-1"
                  >
                    Clear
                  </button>
                </div>
              )}

              {/* Segmented Filter Tabs */}
              <div
                role="tablist"
                aria-label="Latest update categories"
                className="flex items-center gap-1.5 lg:gap-2 overflow-x-auto no-scrollbar pb-2.5"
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
                      className={`min-h-[40px] px-3.5 lg:px-4 rounded-lg text-[12px] lg:text-[12.5px] font-bold whitespace-nowrap shrink-0 border transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#2455E6] ${
                        isActive
                          ? 'bg-[#2455E6] text-white border-[#2455E6]'
                          : 'bg-white dark:bg-[#16213A] text-[#5B6478] dark:text-[#CBD5E1] border-[#E3E8F2] dark:border-[#283757] hover:border-[#2455E6]/50'
                      }`}
                    >
                      {tab.label}
                    </button>
                  );
                })}
              </div>

              {/* Single Active List Card */}
              <div
                id="latest-updates-tabpanel"
                role="tabpanel"
                aria-labelledby={`updates-tab-${activeTab}`}
                className="bg-white dark:bg-[#16213A] border border-[#E3E8F2] dark:border-[#283757] rounded-[14px] overflow-hidden divide-y divide-[#E3E8F2] dark:divide-[#283757]"
              >
                {visibleTabPosts.length > 0 ? (
                  visibleTabPosts.map((item, idx) => {
                    const statusLabel = getRowStatusLabel(item);
                    const org = item.org || resolvePostOrg(item);
                    return (
                      <a
                        key={item.id}
                        href={`/post/${item.id}`}
                        onClick={(e) => {
                          e.preventDefault();
                          onOpenJob(item);
                        }}
                        className={`${
                          idx >= 5 ? 'hidden lg:flex' : 'flex'
                        } min-h-[52px] px-3.5 lg:px-4 py-2.5 lg:py-3 items-center justify-between gap-3 hover:bg-[#EEF2FF]/60 dark:hover:bg-[#1E2C4A]/60 transition-colors no-underline`}
                      >
                        <div className="flex-1 min-w-0">
                          <div className="text-[13.5px] font-semibold text-[#101A36] dark:text-[#F1F5F9] leading-snug line-clamp-2">
                            {item.title}
                          </div>
                          <div className="mt-0.5 flex flex-wrap items-center gap-x-2 text-[11.5px] text-[#5B6478] dark:text-[#94A3B8] tabular-nums">
                            <span>{org}</span>
                            {item.lastDate && (
                              <>
                                <span aria-hidden="true">·</span>
                                <span>Last date: {item.lastDate}</span>
                              </>
                            )}
                          </div>
                        </div>
                        <span className={`text-[11px] font-bold whitespace-nowrap shrink-0 ${statusLabel.cls}`}>
                          {statusLabel.label}
                        </span>
                      </a>
                    );
                  })
                ) : (
                  <div className="px-4 py-6 text-center space-y-2">
                    <p className="text-[13px] font-semibold text-[#101A36] dark:text-white m-0">
                      No updates found matching &ldquo;{activeFilterQuery}&rdquo; under {currentTabConfig.label}.
                    </p>
                    <button
                      type="button"
                      onClick={() => {
                        setSearchInput('');
                        setActiveFilterQuery('');
                      }}
                      className="min-h-[36px] px-3 rounded-lg bg-[#EEF2FF] dark:bg-[#1E2C4A] text-[12px] font-bold text-[#2455E6] dark:text-[#60A5FA] cursor-pointer"
                    >
                      Reset filter
                    </button>
                  </div>
                )}

                <a
                  href={currentTabConfig.href}
                  onClick={(e) => {
                    e.preventDefault();
                    navigate(currentTabConfig.href);
                  }}
                  className="min-h-[44px] px-3.5 py-2 flex items-center justify-center gap-1.5 text-[13px] font-bold text-[#2455E6] dark:text-[#60A5FA] hover:bg-[#EEF2FF]/40 dark:hover:bg-[#1E2C4A]/40 no-underline transition-colors"
                >
                  <span>{currentTabConfig.viewAllLabel}</span>
                  <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
                </a>
              </div>

              {/* Matching Services / Schemes / Tools when Search Query is Active */}
              {extraSearchMatches && (
                <div className="mt-3 bg-white dark:bg-[#16213A] border border-[#E3E8F2] dark:border-[#283757] rounded-[14px] p-3 space-y-2">
                  <div className="text-[12px] font-bold text-[#5B6478] dark:text-[#94A3B8]">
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
                        className="min-h-[40px] px-3 py-1.5 rounded-[10px] bg-[#F4F6FB] dark:bg-[#1E2C4A] flex items-center justify-between gap-2 text-[12.5px] font-semibold text-[#101A36] dark:text-white no-underline"
                      >
                        <span className="truncate">{scheme.title}</span>
                        <span className="text-[11px] font-bold text-[#0A6B49] dark:text-[#6EE7B7] shrink-0">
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
                        className="min-h-[40px] px-3 py-1.5 rounded-[10px] bg-[#F4F6FB] dark:bg-[#1E2C4A] flex items-center justify-between gap-2 text-[12.5px] font-semibold text-[#101A36] dark:text-white no-underline"
                      >
                        <span className="truncate">{svc.name}</span>
                        <span className="text-[11px] font-bold text-[#2455E6] dark:text-[#93C5FD] shrink-0">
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
                        className="min-h-[40px] px-3 py-1.5 rounded-[10px] bg-[#F4F6FB] dark:bg-[#1E2C4A] flex items-center justify-between gap-2 text-[12.5px] font-semibold text-[#101A36] dark:text-white no-underline"
                      >
                        <span className="truncate">{tool.name}</span>
                        <span className="text-[11px] font-bold text-[#92400E] dark:text-[#FCD34D] shrink-0">
                          Tool
                        </span>
                      </a>
                    ))}
                  </div>
                </div>
              )}
            </section>

            {/* CSC DIGITAL SERVICES */}
            <section aria-labelledby="csc-services-heading">
              <div className="flex items-center justify-between gap-2 mb-2">
                <h2
                  id="csc-services-heading"
                  className="text-[15px] lg:text-[17px] font-extrabold text-[#101A36] dark:text-white m-0"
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
                  className="min-h-[44px] px-2 inline-flex items-center gap-1 text-[12.5px] lg:text-[13px] font-bold text-[#2455E6] dark:text-[#60A5FA] no-underline hover:underline rounded whitespace-nowrap"
                >
                  <span>All 76 services</span>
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
                      className="w-[144px] shrink-0 lg:w-auto lg:shrink bg-white dark:bg-[#16213A] border border-[#E3E8F2] dark:border-[#283757] hover:border-[#2455E6] rounded-[12px] p-3 flex flex-col justify-between gap-2 no-underline transition-colors"
                    >
                      <div className="flex items-center justify-between gap-2">
                        <Icon className="w-5 h-5 text-[#2455E6] dark:text-[#60A5FA]" aria-hidden="true" />
                        {priceLabel && (
                          <span className="text-[11px] font-bold text-[#0A6B49] dark:text-[#6EE7B7] tabular-nums">
                            {priceLabel}
                          </span>
                        )}
                      </div>
                      <div className="space-y-0.5">
                        <div className="text-[13px] font-bold text-[#101A36] dark:text-white leading-tight line-clamp-2">
                          {meta.shortTitle}
                        </div>
                        <div className="text-[11px] text-[#5B6478] dark:text-[#94A3B8] leading-snug line-clamp-2">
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
              <div className="flex items-center justify-between gap-2 mb-2">
                <h2
                  id="free-tools-heading"
                  className="text-[15px] lg:text-[17px] font-extrabold text-[#101A36] dark:text-white m-0"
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
                  className="min-h-[44px] px-2 inline-flex items-center gap-1 text-[12.5px] lg:text-[13px] font-bold text-[#2455E6] dark:text-[#60A5FA] no-underline hover:underline rounded whitespace-nowrap"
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
                      className="w-[140px] shrink-0 lg:w-auto lg:shrink bg-white dark:bg-[#16213A] border border-[#E3E8F2] dark:border-[#283757] hover:border-[#2455E6] rounded-[12px] p-3 flex flex-col justify-between gap-2 no-underline transition-colors"
                    >
                      <Icon className="w-5 h-5 text-[#101A36] dark:text-[#CBD5E1]" aria-hidden="true" />
                      <div className="space-y-0.5">
                        <div className="text-[13px] font-bold text-[#101A36] dark:text-white leading-tight line-clamp-2">
                          {meta.shortTitle}
                        </div>
                        <div className="text-[11px] text-[#5B6478] dark:text-[#94A3B8] leading-snug line-clamp-2">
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
                  className="w-[140px] shrink-0 lg:w-auto lg:shrink bg-white dark:bg-[#16213A] border border-[#E3E8F2] dark:border-[#283757] hover:border-[#2455E6] rounded-[12px] p-3 flex flex-col justify-between gap-2 no-underline transition-colors"
                >
                  <Calculator className="w-5 h-5 text-[#2455E6] dark:text-[#60A5FA]" aria-hidden="true" />
                  <div className="space-y-0.5">
                    <div className="text-[13px] font-bold text-[#101A36] dark:text-white leading-tight line-clamp-2">
                      Age Calculator
                    </div>
                    <div className="text-[11px] text-[#5B6478] dark:text-[#94A3B8] leading-snug line-clamp-2">
                      JKSSB &amp; SSC
                    </div>
                  </div>
                </a>
              </div>
            </section>

            {/* GUIDES & SCHEMES */}
            {featuredGuides.length > 0 && (
              <section aria-labelledby="guides-schemes-heading">
                <div className="flex items-center justify-between gap-2 mb-2">
                  <h2
                    id="guides-schemes-heading"
                    className="text-[15px] lg:text-[17px] font-extrabold text-[#101A36] dark:text-white m-0"
                  >
                    Guides &amp; Schemes
                  </h2>
                  <a
                    href="/schemes"
                    onClick={(e) => {
                      e.preventDefault();
                      navigate('/schemes');
                    }}
                    className="min-h-[44px] px-2 inline-flex items-center gap-1 text-[12.5px] lg:text-[13px] font-bold text-[#2455E6] dark:text-[#60A5FA] no-underline hover:underline rounded whitespace-nowrap"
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
                      className="bg-white dark:bg-[#16213A] border border-[#E3E8F2] dark:border-[#283757] hover:border-[#2455E6] rounded-[12px] p-3.5 space-y-1.5 no-underline transition-colors"
                    >
                      <div className="text-[11px] font-semibold text-[#5B6478] dark:text-[#94A3B8]">
                        {guide.category}
                        {guide.readTime ? ` · ${guide.readTime}` : ''}
                      </div>
                      <h3 className="text-[13.5px] font-bold text-[#101A36] dark:text-white leading-snug m-0 line-clamp-2">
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
            className="space-y-4 lg:sticky lg:top-[96px]"
          >
            {/* 1. Desktop Closing Soon List */}
            {closingSoonSidebarList.length > 0 && (
              <section
                aria-labelledby="sidebar-closing-heading"
                className="hidden lg:block bg-white dark:bg-[#16213A] border border-[#E3E8F2] dark:border-[#283757] rounded-[14px] overflow-hidden"
              >
                <div className="px-4 py-3 border-b border-[#E3E8F2] dark:border-[#283757] flex items-center justify-between gap-2">
                  <h2
                    id="sidebar-closing-heading"
                    className="text-[14.5px] font-extrabold text-[#101A36] dark:text-white m-0 inline-flex items-center gap-1.5"
                  >
                    <Clock className="w-4 h-4 text-[#C81E24] dark:text-[#FCA5A5]" aria-hidden="true" />
                    <span>Closing soon</span>
                  </h2>
                  <a
                    href="/deadlines"
                    onClick={(e) => {
                      e.preventDefault();
                      navigate('/deadlines');
                    }}
                    className="text-[12px] font-bold text-[#2455E6] dark:text-[#60A5FA] no-underline hover:underline whitespace-nowrap"
                  >
                    All deadlines →
                  </a>
                </div>
                <div className="divide-y divide-[#E3E8F2] dark:divide-[#283757]">
                  {closingSoonSidebarList.map((d) => (
                    <a
                      key={d.item.id}
                      href={`/post/${d.item.id}`}
                      onClick={(e) => {
                        e.preventDefault();
                        onOpenJob(d.item);
                      }}
                      className="px-4 py-2.5 flex items-start justify-between gap-2.5 hover:bg-[#EEF2FF]/60 dark:hover:bg-[#1E2C4A]/60 transition-colors no-underline"
                    >
                      <div className="min-w-0 flex-1 space-y-0.5">
                        <div className="text-[12.5px] font-semibold text-[#101A36] dark:text-[#F1F5F9] leading-snug line-clamp-2">
                          {d.item.title}
                        </div>
                        <div className="text-[11px] text-[#5B6478] dark:text-[#94A3B8] truncate tabular-nums">
                          {d.institution} · {d.closingDate}
                        </div>
                      </div>
                      <span className="text-[11px] font-bold text-[#C81E24] dark:text-[#FCA5A5] shrink-0 tabular-nums mt-0.5">
                        {d.closesToday ? 'Today' : `${Math.max(1, d.daysRemaining)}d left`}
                      </span>
                    </a>
                  ))}
                </div>
              </section>
            )}

            {/* 2. Navy WhatsApp + Telegram CTA Card */}
            <section
              aria-label="Free job and result alerts"
              className="bg-[#101A36] text-white rounded-[14px] p-4 space-y-3"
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
                  className="min-h-[44px] px-3 py-2 rounded-[10px] bg-[#047857] hover:bg-[#065F46] text-white font-bold text-[12px] inline-flex items-center justify-center gap-1.5 no-underline transition-colors"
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
              className="bg-white dark:bg-[#16213A] border border-[#E3E8F2] dark:border-[#283757] rounded-[14px] p-4 space-y-2"
            >
              <div className="flex items-center gap-2 text-[#101A36] dark:text-white">
                <ShieldCheck className="w-4 h-4 text-[#0F9D6B] shrink-0" aria-hidden="true" />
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
                  className="text-[#2455E6] dark:text-[#60A5FA] hover:underline no-underline"
                >
                  Editorial Policy →
                </a>
                <a
                  href="/about-us"
                  onClick={(e) => {
                    e.preventDefault();
                    navigate('/about-us');
                  }}
                  className="text-[#2455E6] dark:text-[#60A5FA] hover:underline no-underline"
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
                className="text-[15px] font-extrabold text-[#101A36] dark:text-white mb-2 m-0"
              >
                Quick FAQ
              </h2>

              <div className="bg-white dark:bg-[#16213A] border border-[#E3E8F2] dark:border-[#283757] rounded-[14px] overflow-hidden divide-y divide-[#E3E8F2] dark:divide-[#283757]">
                {HOMEPAGE_FAQS.map((faq, idx) => {
                  const isOpen = openFaqIdx === idx;
                  return (
                    <div key={faq.q}>
                      <button
                        type="button"
                        aria-expanded={isOpen}
                        onClick={() => setOpenFaqIdx(isOpen ? null : idx)}
                        className="w-full min-h-[44px] px-3.5 py-3 flex items-center justify-between gap-2 text-start cursor-pointer hover:bg-[#F4F6FB]/70 dark:hover:bg-[#1E2C4A]/50 transition-colors"
                      >
                        <span className="text-[13px] font-bold text-[#101A36] dark:text-white leading-snug">
                          {faq.q}
                        </span>
                        <ChevronDown
                          className={`w-4 h-4 text-[#5B6478] dark:text-[#94A3B8] shrink-0 transition-transform ${
                            isOpen ? 'rotate-180' : ''
                          }`}
                          aria-hidden="true"
                        />
                      </button>
                      {isOpen && (
                        <p className="px-3.5 pb-3 pt-0 text-[12.5px] text-[#5B6478] dark:text-[#CBD5E1] leading-relaxed m-0">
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
