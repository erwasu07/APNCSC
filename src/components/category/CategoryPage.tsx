import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowRight,
  Calculator,
  Camera,
  Crop,
  FileArchive,
  FileCheck2,
  FileDown,
  FileImage,
  Files,
  Image as ImageIcon,
  Minimize2,
  PenTool,
  Receipt,
  RefreshCw,
  RotateCw,
  Scissors,
  Search,
  ShieldAlert,
  Split,
  Wrench,
  X,
} from 'lucide-react';
import './category-midnight.css';
import {
  buildCategoryDataset,
  type CategorySlug,
  type NormalizedCategoryItem,
  type StatusFilterId,
} from './categoryDataMapper';
import { useSyncedSarkariPosts } from '../../utils/postDataSync';
import { CORE_CATEGORIES, SITE_ORIGIN, getCategorySeoMeta, IGNOU_EDUCATION_SEO } from '../../utils/seoConfig';
import type { SarkariItem } from '../../data/sarkariData';
import type { ServiceItem } from '../../servicesData';
import { PUBLISHED_GUIDE_ARTICLES as STATIC_GUIDES, type GuideArticle } from '../../data/guidesData';
import { AdSlot } from '../ui';

const PAGE_BATCH_SIZE = 20;

const CATEGORY_NAV_PILLS: { slug: CategorySlug; label: string; href: string }[] = [
  { slug: 'jobs', label: 'Jobs', href: '/jobs' },
  { slug: 'education', label: 'Education', href: '/education' },
  { slug: 'schemes', label: 'Schemes', href: '/schemes' },
  { slug: 'services', label: 'Services', href: '/services' },
  { slug: 'tools', label: 'Tools', href: '/tools' },
  { slug: 'calculators', label: 'Calculators', href: '/calculators' },
];

const LEGAL_FOOTER_LINKS = [
  { label: 'About', href: '/about-us' },
  { label: 'Contact', href: '/contact-us' },
  { label: 'Editorial Policy', href: '/editorial-policy' },
  { label: 'Privacy', href: '/privacy-policy' },
  { label: 'Terms', href: '/terms-of-service' },
  { label: 'Disclaimer', href: '/disclaimer' },
  { label: 'Refund', href: '/refund-policy' },
];

export interface CategoryPageProps {
  category: CategorySlug;
  educationSubRoute?: boolean;
  routeSearch?: string;
  onNavigateRoute?: (path: string) => void;
  onOpenPost?: (item: SarkariItem) => void;
  onOpenScheme?: (schemeId: string) => void;
  onOpenService?: (service: ServiceItem) => void;
  onOpenTool?: (toolId: string) => void;
  onApplyService?: (serviceName?: string) => void;
}

function normalizeUrlOrgParam(rawOrg: string | null, category: CategorySlug): string {
  if (!rawOrg) return 'all';
  const lower = rawOrg.trim().toLowerCase();
  if (category === 'jobs') {
    if (lower === 'jkssb') return 'JKSSB';
    if (lower === 'ssc' || lower === 'ssc_jobs') return 'SSC';
    if (lower === 'rrb' || lower === 'rrb_jobs') return 'RRB';
    if (lower === 'army' || lower === 'indian army' || lower === 'army_jobs') return 'Indian Army';
    if (lower === 'banking' || lower === 'banking_jobs' || lower.includes('ibps')) return 'Banking';
  }
  if (category === 'education') {
    if (lower === 'ignou') return 'IGNOU';
    if (lower.includes('kashmir')) return 'Kashmir Univ';
    if (lower.includes('cluster')) return 'Cluster Univ';
    if (lower.includes('nta')) return 'NTA';
  }
  return rawOrg.trim();
}

function renderItemIcon(iconName?: string): React.ReactNode {
  switch (iconName) {
    case 'Minimize2':
      return <Minimize2 className="w-5 h-5" aria-hidden="true" />;
    case 'Crop':
      return <Crop className="w-5 h-5" aria-hidden="true" />;
    case 'FileImage':
      return <FileImage className="w-5 h-5" aria-hidden="true" />;
    case 'FileDown':
      return <FileDown className="w-5 h-5" aria-hidden="true" />;
    case 'Files':
      return <Files className="w-5 h-5" aria-hidden="true" />;
    case 'Split':
      return <Split className="w-5 h-5" aria-hidden="true" />;
    case 'FileArchive':
      return <FileArchive className="w-5 h-5" aria-hidden="true" />;
    case 'Scissors':
      return <Scissors className="w-5 h-5" aria-hidden="true" />;
    case 'Camera':
      return <Camera className="w-5 h-5" aria-hidden="true" />;
    case 'Signature':
      return <PenTool className="w-5 h-5" aria-hidden="true" />;
    case 'RefreshCw':
      return <RefreshCw className="w-5 h-5" aria-hidden="true" />;
    case 'RotateCw':
      return <RotateCw className="w-5 h-5" aria-hidden="true" />;
    case 'ShieldAlert':
      return <ShieldAlert className="w-5 h-5" aria-hidden="true" />;
    case 'Calculator':
      return <Calculator className="w-5 h-5" aria-hidden="true" />;
    case 'Image':
      return <ImageIcon className="w-5 h-5" aria-hidden="true" />;
    case 'Receipt':
      return <Receipt className="w-5 h-5" aria-hidden="true" />;
    case 'FileCheck2':
      return <FileCheck2 className="w-5 h-5" aria-hidden="true" />;
    default:
      return <Wrench className="w-5 h-5" aria-hidden="true" />;
  }
}

export default function CategoryPage({
  category,
  educationSubRoute = false,
  routeSearch,
  onNavigateRoute,
  onOpenPost,
  onOpenScheme,
  onOpenService,
  onOpenTool,
  onApplyService,
}: CategoryPageProps) {
  const syncedPosts = useSyncedSarkariPosts(true);
  const pendingTagRef = useRef<string | null>(null);

  const rawSearch =
    routeSearch !== undefined
      ? routeSearch
      : typeof window !== 'undefined'
      ? window.location.search
      : '';

  const [searchQuery, setSearchQuery] = useState<string>(() => {
    const p = new URLSearchParams(rawSearch);
    return p.get('q') || '';
  });

  const resolveStatusFromSearch = (searchStr: string): StatusFilterId => {
    const p = new URLSearchParams(searchStr);
    const t = (p.get('tab') || '').toLowerCase().trim();
    const f = (p.get('filter') || '').toLowerCase().trim();
    if (t === 'admit_cards' || t === 'admit_card' || t === 'exams') return 'admit_cards';
    if (t === 'answer_keys' || t === 'answer_key' || (t === 'results' && f === 'answer_key')) return 'answer_keys';
    if (t === 'results' || t === 'result') return 'results';
    if (t === 'archive') return 'closed';
    if (t === 'open_now' || t === 'upcoming') return 'open';
    return 'all';
  };

  const [activeStatus, setActiveStatus] = useState<StatusFilterId>(() => resolveStatusFromSearch(rawSearch));

  const [activeTag, setActiveTag] = useState<string>(() => {
    if (category === 'education' && educationSubRoute) return 'IGNOU';
    const p = new URLSearchParams(rawSearch);
    return normalizeUrlOrgParam(p.get('org'), category);
  });

  const [visibleLimit, setVisibleLimit] = useState<number>(PAGE_BATCH_SIZE);
  const [publishedGuides, setPublishedGuides] = useState<GuideArticle[]>(STATIC_GUIDES);

  useEffect(() => {
    if (category !== 'schemes') return;
    let cancelled = false;
    fetch('/api/guides')
      .then((res) => (res.ok ? res.json() : null))
      .then((data) => {
        if (!cancelled && data?.success && Array.isArray(data.guides)) {
          setPublishedGuides(data.guides);
        }
      })
      .catch(() => {});
    return () => {
      cancelled = true;
    };
  }, [category]);

  // Sync filters cleanly when navigating between category routes or subroutes
  useEffect(() => {
    const p = new URLSearchParams(rawSearch);
    const qParam = p.get('q') || '';
    const orgParam = p.get('org');

    setSearchQuery(qParam);
    setVisibleLimit(PAGE_BATCH_SIZE);

    if (pendingTagRef.current !== null) {
      setActiveTag(pendingTagRef.current);
      pendingTagRef.current = null;
    } else if (category === 'education' && educationSubRoute) {
      setActiveTag('IGNOU');
    } else if (orgParam) {
      setActiveTag(normalizeUrlOrgParam(orgParam, category));
    } else {
      setActiveTag('all');
    }

    setActiveStatus(resolveStatusFromSearch(rawSearch));
  }, [category, educationSubRoute, rawSearch]);

  // Load Manrope + Instrument Serif dynamically ONLY while CategoryPage is mounted
  useEffect(() => {
    if (typeof document === 'undefined') return;
    const linkId = 'cm-google-fonts';
    let link = document.getElementById(linkId) as HTMLLinkElement | null;
    if (!link) {
      link = document.createElement('link');
      link.id = linkId;
      link.rel = 'stylesheet';
      link.href =
        'https://fonts.googleapis.com/css2?family=Manrope:wght@400;500;600;700;800&family=Instrument+Serif:ital@1&display=swap';
      document.head.appendChild(link);
    }
    return () => {
      try {
        const el = document.getElementById(linkId);
        if (el && el.parentNode) el.parentNode.removeChild(el);
      } catch {}
    };
  }, []);

  const dataset = useMemo(
    () => buildCategoryDataset(category, syncedPosts, educationSubRoute, publishedGuides),
    [category, syncedPosts, educationSubRoute, publishedGuides]
  );

  // Inject structured CollectionPage + BreadcrumbList JSON-LD for active category
  useEffect(() => {
    if (typeof document === 'undefined') return;
    const scriptId = 'cm-collection-schema';
    const meta =
      category === 'education' && educationSubRoute
        ? IGNOU_EDUCATION_SEO
        : getCategorySeoMeta(category);
    const catMeta = CORE_CATEGORIES.find((c) => c.slug === category);

    const schema = {
      '@context': 'https://schema.org',
      '@type': 'CollectionPage',
      name: meta.title,
      description: meta.description,
      url: meta.canonicalUrl,
      isPartOf: {
        '@type': 'WebSite',
        name: 'CSC DOST',
        url: `${SITE_ORIGIN}/`,
      },
      mainEntity: {
        '@type': 'ItemList',
        name: catMeta?.label || meta.title,
        numberOfItems: dataset.allItems.length,
        itemListElement: dataset.allItems.slice(0, 20).map((item, idx) => ({
          '@type': 'ListItem',
          position: idx + 1,
          name: item.title,
          url: `${SITE_ORIGIN}${item.href}`,
        })),
      },
    };

    let script = document.getElementById(scriptId) as HTMLScriptElement | null;
    if (!script) {
      script = document.createElement('script');
      script.id = scriptId;
      script.type = 'application/ld+json';
      document.head.appendChild(script);
    }
    script.textContent = JSON.stringify(schema);

    return () => {
      try {
        const el = document.getElementById(scriptId);
        if (el && el.parentNode) el.parentNode.removeChild(el);
      } catch {}
    };
  }, [category, educationSubRoute, dataset.allItems]);

  const isStrictDedicatedNoticeTab =
    dataset.hero.hasDeadlines &&
    (activeStatus === 'admit_cards' || activeStatus === 'results' || activeStatus === 'answer_keys');

  // 1. Search-filtered pool (used to keep status & tag counts responsive to search)
  const searchFilteredItems = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) return dataset.allItems;
    return dataset.allItems.filter((item) => item.searchHaystack.includes(q));
  }, [dataset.allItems, searchQuery]);

  // 2. Apply strict status scope BEFORE tag pills so org tags only reflect the active tab
  const statusScopedSearchItems = useMemo(() => {
    if (!dataset.hero.hasDeadlines) return searchFilteredItems;
    if (activeStatus === 'admit_cards') {
      return searchFilteredItems
        .filter((i) => i.isGenuineAdmitCard === true)
        .sort((a, b) => b.postTimestampMs - a.postTimestampMs);
    }
    if (activeStatus === 'results') {
      return searchFilteredItems
        .filter((i) => i.isGenuineResult === true)
        .sort((a, b) => b.postTimestampMs - a.postTimestampMs);
    }
    if (activeStatus === 'answer_keys') {
      return searchFilteredItems
        .filter((i) => i.isGenuineAnswerKey === true)
        .sort((a, b) => b.postTimestampMs - a.postTimestampMs);
    }
    const primaryPool = searchFilteredItems.filter((i) => i.isPrimarySectionItem !== false);
    if (activeStatus === 'all') return primaryPool;
    return primaryPool.filter((i) => i.statusBucket === activeStatus);
  }, [searchFilteredItems, dataset.hero.hasDeadlines, activeStatus]);

  // Dynamic tag pills for the current tab (keeps org counts 100% accurate inside Admit Cards & Results)
  const activeTagOptions = useMemo(() => {
    if (!dataset.hero.hasDeadlines) return dataset.tagOptions;
    const counts = new Map<string, number>();
    for (const item of statusScopedSearchItems) {
      counts.set(item.tag, (counts.get(item.tag) || 0) + 1);
    }
    const opts: { id: string; label: string; count: number }[] = [
      { id: 'all', label: 'All', count: statusScopedSearchItems.length },
    ];
    for (const [tag, count] of Array.from(counts.entries()).sort((a, b) => b[1] - a[1])) {
      opts.push({ id: tag, label: tag, count });
    }
    return opts;
  }, [dataset.hero.hasDeadlines, dataset.tagOptions, statusScopedSearchItems]);

  // 3. Status counts across current search (respecting active org tag when selected)
  const liveStatusCounts = useMemo<Record<StatusFilterId, number>>(() => {
    const tagFiltered =
      activeTag === 'all'
        ? searchFilteredItems
        : searchFilteredItems.filter((item) => item.tag === activeTag);
    const primaryOnly = tagFiltered.filter((i) => i.isPrimarySectionItem !== false);
    return {
      all: primaryOnly.length,
      open: primaryOnly.filter((i) => i.statusBucket === 'open').length,
      admit_cards: tagFiltered.filter((i) => i.isGenuineAdmitCard === true).length,
      results: tagFiltered.filter((i) => i.isGenuineResult === true).length,
      answer_keys: tagFiltered.filter((i) => i.isGenuineAnswerKey === true).length,
      updates: primaryOnly.filter((i) => i.statusBucket === 'updates').length,
      closed: primaryOnly.filter((i) => i.statusBucket === 'closed').length,
    };
  }, [searchFilteredItems, activeTag]);

  // 4. Final filtered list (across ALL matching items before slicing to 20)
  const filteredItems = useMemo(() => {
    const base =
      activeTag === 'all'
        ? statusScopedSearchItems
        : statusScopedSearchItems.filter((item) => item.tag === activeTag);

    // Non-deadline categories sort alphabetically when actively filtering
    if (!dataset.hero.hasDeadlines && (searchQuery.trim() !== '' || activeTag !== 'all')) {
      return [...base].sort((a, b) => a.title.localeCompare(b.title));
    }
    return base;
  }, [statusScopedSearchItems, activeTag, dataset.hero.hasDeadlines, searchQuery]);

  const isFilteringNonDeadline =
    !dataset.hero.hasDeadlines && (searchQuery.trim() !== '' || activeTag !== 'all');

  // Slice to visibleLimit (20 initially, +20 per "Load more")
  const visibleItems = useMemo(
    () => filteredItems.slice(0, visibleLimit),
    [filteredItems, visibleLimit]
  );

  // Organize visibleItems into display groups
  const groupedSections = useMemo(() => {
    if (dataset.hero.hasDeadlines) {
      if (activeStatus === 'admit_cards') {
        return visibleItems.length > 0
          ? [
              {
                id: 'admit_cards',
                label: 'Verified Admit Cards & Call Letters',
                dotTone: 'is-green' as const,
                items: visibleItems,
              },
            ]
          : [];
      }
      if (activeStatus === 'results') {
        return visibleItems.length > 0
          ? [
              {
                id: 'results',
                label: 'Declared Results, Merit & Selection Lists',
                dotTone: 'is-amber' as const,
                items: visibleItems,
              },
            ]
          : [];
      }
      if (activeStatus === 'answer_keys') {
        return visibleItems.length > 0
          ? [
              {
                id: 'answer_keys',
                label: 'Official Answer Keys & Objections',
                dotTone: 'is-amber' as const,
                items: visibleItems,
              },
            ]
          : [];
      }

      const buckets: {
        id: string;
        label: string;
        dotTone: 'is-green' | 'is-amber' | 'is-muted';
        items: NormalizedCategoryItem[];
      }[] = [
        {
          id: 'open',
          label: 'Applications open',
          dotTone: 'is-green',
          items: visibleItems.filter((i) => i.statusBucket === 'open'),
        },
        {
          id: 'updates',
          label: 'Exam notices and updates',
          dotTone: 'is-amber',
          items: visibleItems.filter((i) => i.statusBucket === 'updates'),
        },
        {
          id: 'closed',
          label: 'Closed',
          dotTone: 'is-muted',
          items: visibleItems.filter((i) => i.statusBucket === 'closed'),
        },
      ];
      return buckets.filter((g) => g.items.length > 0);
    }

    if (isFilteringNonDeadline) {
      return visibleItems.length > 0
        ? [
            {
              id: 'filtered',
              label: activeTag !== 'all' ? activeTag : 'Matching results',
              dotTone: 'is-blue' as const,
              items: visibleItems,
            },
          ]
        : [];
    }

    // Group non-deadline categories cleanly by tag
    const groupMap = new Map<string, NormalizedCategoryItem[]>();
    for (const item of visibleItems) {
      const list = groupMap.get(item.tag) || [];
      list.push(item);
      groupMap.set(item.tag, list);
    }
    return Array.from(groupMap.entries()).map(([tag, items]) => ({
      id: tag,
      label: tag,
      dotTone: 'is-blue' as const,
      items,
    }));
  }, [dataset.hero.hasDeadlines, activeStatus, visibleItems, isFilteringNonDeadline, activeTag]);

  const navigateRoute = (e: React.MouseEvent<HTMLElement>, href: string) => {
    if (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey || e.button !== 0) return;
    if (onNavigateRoute) {
      e.preventDefault();
      onNavigateRoute(href);
    }
  };

  const handleOpenItem = (e: React.MouseEvent<HTMLAnchorElement>, item: NormalizedCategoryItem) => {
    if (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey || e.button !== 0) return;
    e.preventDefault();

    if (item.rawPost && onOpenPost) {
      onOpenPost(item.rawPost);
      return;
    }
    if (item.rawScheme && onOpenScheme) {
      onOpenScheme(item.rawScheme.id);
      return;
    }
    if (item.rawService && onOpenService) {
      onOpenService(item.rawService);
      return;
    }
    if (item.rawTool && onOpenTool) {
      onOpenTool(item.rawTool.id);
      return;
    }
    if (onNavigateRoute) {
      onNavigateRoute(item.href);
      return;
    }
    window.location.href = item.href;
  };

  const handleApplyClick = (e: React.MouseEvent<HTMLAnchorElement>) => {
    if (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey || e.button !== 0) return;
    if (onApplyService) {
      e.preventDefault();
      onApplyService();
    } else if (onNavigateRoute) {
      e.preventDefault();
      onNavigateRoute('/apply');
    }
  };

  const handleSelectTag = (tagId: string) => {
    setVisibleLimit(PAGE_BATCH_SIZE);
    if (category === 'education' && educationSubRoute && tagId !== 'IGNOU' && onNavigateRoute) {
      pendingTagRef.current = tagId;
      onNavigateRoute('/education');
      return;
    }
    setActiveTag(tagId);
  };

  const handleSelectStatusTab = (nextStatus: StatusFilterId) => {
    setActiveStatus(nextStatus);
    setActiveTag('all');
    setVisibleLimit(PAGE_BATCH_SIZE);
    if (category === 'jobs' && typeof window !== 'undefined') {
      const targetHref =
        nextStatus === 'admit_cards'
          ? '/jobs?tab=admit_cards'
          : nextStatus === 'results'
          ? '/jobs?tab=results'
          : nextStatus === 'answer_keys'
          ? '/jobs?tab=answer_keys'
          : nextStatus === 'closed'
          ? '/jobs?tab=archive'
          : nextStatus === 'open'
          ? '/jobs?tab=open_now'
          : '/jobs';
      if (onNavigateRoute) {
        onNavigateRoute(targetHref);
      } else {
        window.history.replaceState({}, '', targetHref);
      }
    }
  };

  const handleResetFilters = () => {
    setSearchQuery('');
    setActiveStatus('all');
    setVisibleLimit(PAGE_BATCH_SIZE);
    if (category === 'education' && educationSubRoute && onNavigateRoute) {
      pendingTagRef.current = 'all';
      onNavigateRoute('/education');
    } else if (category === 'jobs' && onNavigateRoute) {
      setActiveTag('all');
      onNavigateRoute('/jobs');
    } else {
      setActiveTag('all');
    }
  };

  const effectiveHeroLead =
    category === 'jobs' && activeStatus === 'admit_cards'
      ? 'Admit Cards '
      : category === 'jobs' && activeStatus === 'results'
      ? 'Exam & Recruitment '
      : category === 'jobs' && activeStatus === 'answer_keys'
      ? 'Official '
      : dataset.hero.h1Lead;

  const effectiveHeroAccent =
    category === 'jobs' && activeStatus === 'admit_cards'
      ? '& Hall Tickets'
      : category === 'jobs' && activeStatus === 'results'
      ? 'Results'
      : category === 'jobs' && activeStatus === 'answer_keys'
      ? 'Answer Keys'
      : dataset.hero.h1Accent;

  const effectiveHeroDesc =
    category === 'jobs' && activeStatus === 'admit_cards'
      ? 'Verified official Admit Card, Hall Ticket, and Examination / Interview Call Letter release notices only. Exam schedules, date sheets, city slips, and general notices are strictly excluded.'
      : category === 'jobs' && activeStatus === 'results'
      ? 'Verified Examination Results, Recruitment Results, Merit Lists, Provisional & Final Selection Lists, Waiting Lists, and Scorecards only.'
      : category === 'jobs' && activeStatus === 'answer_keys'
      ? 'Official Provisional & Final Answer Keys, Response Sheets, and Objection Challenge windows separated from Results.'
      : dataset.hero.description;

  const effectiveSearchPlaceholder =
    activeStatus === 'admit_cards'
      ? 'Search verified Admit Cards, Hall Tickets, or Call Letters...'
      : activeStatus === 'results'
      ? 'Search declared Results, Merit Lists, Selection Lists, or Scorecards...'
      : activeStatus === 'answer_keys'
      ? 'Search official Answer Keys or Objection Windows...'
      : dataset.hero.searchPlaceholder;

  const remainingCount = Math.max(0, filteredItems.length - visibleItems.length);
  const useIconBadge = category === 'tools' || category === 'calculators';

  return (
    <div className="cat-midnight">
      {/* 1. LIVE STRIP (Deadlines categories: jobs, education — hidden on pure Admit Cards / Results tabs) */}
      {dataset.hero.hasDeadlines && !isStrictDedicatedNoticeTab && dataset.liveStripItem && (
        <div className="cm-live-strip">
          <div className="cm-container">
            <a
              href={dataset.liveStripItem.href}
              onClick={(e) => handleOpenItem(e, dataset.liveStripItem!)}
              className="cm-live-strip-link"
            >
              <span className="cm-live-strip-dot" aria-hidden="true" />
              <span className="cm-live-strip-days">
                {dataset.liveStripItem.daysRemaining === 0
                  ? 'Closes today'
                  : `${dataset.liveStripItem.daysRemaining} days left`}
              </span>
              <span className="cm-live-strip-text">
                {dataset.liveStripItem.title} closes {dataset.liveStripItem.dateDisplay} →
              </span>
            </a>
          </div>
        </div>
      )}

      {/* 2. HERO */}
      <header className="cm-hero">
        <div className="cm-hero-grid" aria-hidden="true" />
        <div className="cm-container cm-hero-inner">
          {/* Top Brand + Apply Pill Row */}
          <div className="cm-hero-topbar cm-anim">
            <a
              href="/"
              onClick={(e) => navigateRoute(e, '/')}
              className="cm-brand"
              aria-label="CSC DOST Homepage"
            >
              <span className="cm-brand-mark" aria-hidden="true">
                CD
              </span>
              <span className="cm-brand-name">CSC DOST</span>
            </a>

            <a
              href="/apply"
              onClick={handleApplyClick}
              className="cm-btn-primary cm-btn-sm"
            >
              <span>Apply Now</span>
              <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
            </a>
          </div>

          {/* Scrollable 6-Category Pill Navigation */}
          <nav aria-label="Portal Categories" className="cm-catnav cm-anim cm-delay-1">
            {CATEGORY_NAV_PILLS.map((pill) => {
              const isActive = pill.slug === category;
              return (
                <a
                  key={pill.slug}
                  href={pill.href}
                  onClick={(e) => navigateRoute(e, pill.href)}
                  aria-current={isActive ? 'page' : undefined}
                  className={`cm-catnav-pill ${isActive ? 'is-active' : ''}`}
                >
                  {pill.label}
                </a>
              );
            })}
          </nav>

          {/* Live Bulletin Status Pill */}
          <div className="cm-live-tag cm-anim cm-delay-2">
            <span className="cm-live-tag-dot" aria-hidden="true" />
            <span>Live bulletin · updated {dataset.updatedLabel}</span>
          </div>

          {/* Hero Title (up to 76px with Instrument Serif italic accent) */}
          <h1 className="cm-h1 cm-anim cm-delay-2">
            {effectiveHeroLead}
            <em className="cm-h1-accent">{effectiveHeroAccent}</em>
          </h1>

          <p className="cm-hero-desc cm-anim cm-delay-3">{effectiveHeroDesc}</p>

          {category === 'education' && (
            <a
              href={educationSubRoute ? '/education' : '/education/ignou'}
              onClick={(e) =>
                navigateRoute(e, educationSubRoute ? '/education' : '/education/ignou')
              }
              className="cm-subroute-link cm-anim cm-delay-3"
            >
              <span>
                {educationSubRoute
                  ? '← Back to all Education & Admissions'
                  : 'Open IGNOU Dedicated Bulletin →'}
              </span>
            </a>
          )}
        </div>
      </header>

      {/* 3. GLASS STATS CARD */}
      <section aria-label="Category Statistics" className="cm-stats-wrap cm-anim cm-delay-3">
        <div className="cm-container">
          <div className="cm-stats-card">
            {dataset.stats.map((stat) => (
              <div key={stat.label} className="cm-stat-cell">
                <span className="cm-stat-val">{stat.value}</span>
                <span className="cm-stat-label">{stat.label}</span>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* 4. FEATURED RAIL (hidden on pure Admit Cards / Results / Answer Keys views so zero unrelated notices appear) */}
      {!isStrictDedicatedNoticeTab && dataset.featuredItems.length > 0 && (
        <section aria-label={dataset.hero.featuredTitle} className="cm-rail-section cm-anim cm-delay-4">
          <div className="cm-container">
            <div className="cm-section-kicker">
              <h2 className="cm-kicker-title">
                <span
                  className={`cm-dot-glow ${dataset.hero.hasDeadlines ? 'is-amber' : 'is-blue'}`}
                  aria-hidden="true"
                />
                <span>{dataset.hero.featuredTitle}</span>
              </h2>
            </div>

            <div className="cm-rail">
              {dataset.featuredItems.map((item) => {
                const isDeadline = dataset.hero.hasDeadlines && item.daysRemaining !== null;
                return (
                  <a
                    key={`rail-${item.id}`}
                    href={item.href}
                    onClick={(e) => handleOpenItem(e, item)}
                    className="cm-rail-card"
                  >
                    <div className="cm-rail-card-inner">
                      <div>
                        <div className="cm-rail-label">
                          <span>
                            {item.tag} · {item.statusLabel}
                          </span>
                        </div>
                        <h3 className="cm-rail-title" style={{ marginTop: 8 }}>
                          {item.title}
                        </h3>
                        {!isDeadline && item.description && (
                          <p className="cm-rail-desc" style={{ marginTop: 6 }}>
                            {item.description}
                          </p>
                        )}
                      </div>

                      {isDeadline ? (
                        <div>
                          <div className="cm-rail-progress-track" style={{ marginBottom: 12 }}>
                            <div
                              className={`cm-rail-progress-bar ${
                                (item.daysRemaining ?? 99) <= 7 ? 'is-urgent' : ''
                              }`}
                              style={{ width: `${item.progressPct ?? 40}%` }}
                            />
                          </div>
                          <div className="cm-rail-foot">
                            <div>
                              <span className="cm-rail-days-num">
                                {item.daysRemaining === 0 ? 'Today' : item.daysRemaining}
                              </span>
                              <span className="cm-rail-days-sub">
                                {item.daysRemaining === 0
                                  ? `Closes ${item.dateDisplay}`
                                  : `days left · ${item.dateDisplay}`}
                              </span>
                            </div>
                            <span className="cm-round-arrow" aria-hidden="true">
                              <ArrowRight className="w-4 h-4" />
                            </span>
                          </div>
                        </div>
                      ) : (
                        <div className="cm-rail-foot">
                          <div className="cm-badge-46" aria-hidden="true">
                            {useIconBadge ? renderItemIcon(item.iconName) : item.initials}
                          </div>
                          <span className="cm-round-arrow" aria-hidden="true">
                            <ArrowRight className="w-4 h-4" />
                          </span>
                        </div>
                      )}
                    </div>
                  </a>
                );
              })}
            </div>
          </div>
        </section>
      )}

      {/* 5. STICKY GLASS FILTER BAR */}
      <div className="cm-filter-bar">
        <div className="cm-container cm-filter-stack">
          <div className="cm-search-wrap">
            <Search className="w-4 h-4 cm-search-icon" aria-hidden="true" />
            <input
              type="search"
              value={searchQuery}
              onChange={(e) => {
                setSearchQuery(e.target.value);
                setVisibleLimit(PAGE_BATCH_SIZE);
              }}
              placeholder={effectiveSearchPlaceholder}
              aria-label={`Search ${dataset.hero.navLabel}`}
              className="cm-search-input"
            />
            {searchQuery && (
              <button
                type="button"
                onClick={() => {
                  setSearchQuery('');
                  setVisibleLimit(PAGE_BATCH_SIZE);
                }}
                aria-label="Clear search"
                className="cm-search-clear"
              >
                <X className="w-4 h-4" />
              </button>
            )}
          </div>

          {/* Status & Dedicated Strict Notice Tabs for deadline categories (jobs, education) */}
          {dataset.hero.hasDeadlines && (
            <div className="cm-pills-row" role="tablist" aria-label="Filter by notice category or status">
              {(category === 'jobs'
                ? ([
                    { id: 'all', label: 'All Jobs' },
                    { id: 'open', label: 'Open' },
                    { id: 'admit_cards', label: 'Admit Cards' },
                    { id: 'results', label: 'Results' },
                    { id: 'answer_keys', label: 'Answer Keys' },
                    { id: 'closed', label: 'Closed' },
                  ] as const)
                : ([
                    { id: 'all', label: 'All' },
                    { id: 'open', label: 'Open' },
                    { id: 'admit_cards', label: 'Admit Cards' },
                    { id: 'results', label: 'Results' },
                    { id: 'updates', label: 'Updates' },
                    { id: 'closed', label: 'Closed' },
                  ] as const)
              ).map((pill) => (
                <button
                  key={pill.id}
                  type="button"
                  role="tab"
                  aria-selected={activeStatus === pill.id}
                  onClick={() => handleSelectStatusTab(pill.id)}
                  className={`cm-pill ${activeStatus === pill.id ? 'is-active' : ''}`}
                >
                  <span>{pill.label}</span>
                  <span className="cm-pill-count">{liveStatusCounts[pill.id]}</span>
                </button>
              ))}
            </div>
          )}

          {/* Scrollable Tag Pills built dynamically from items matching the active tab */}
          {activeTagOptions.length > 1 && (
            <div className="cm-pills-row" aria-label="Filter by tag">
              {activeTagOptions.map((opt) => (
                <button
                  key={opt.id}
                  type="button"
                  aria-pressed={activeTag === opt.id}
                  onClick={() => handleSelectTag(opt.id)}
                  className={`cm-pill ${activeTag === opt.id ? 'is-active' : ''}`}
                >
                  <span>{opt.label}</span>
                  <span className="cm-pill-count">{opt.count}</span>
                </button>
              ))}
            </div>
          )}
        </div>
      </div>

      {/* 6 & 7. GROUPS + ITEM ROWS + ADS + LOAD MORE */}
      <div className="cm-container cm-list-body">
        {groupedSections.length > 0 ? (
          groupedSections.map((group, groupIdx) => (
            <React.Fragment key={group.id}>
              <section aria-labelledby={`cm-group-${group.id}`} className="cm-group">
                <div className="cm-group-head">
                  <h2 id={`cm-group-${group.id}`} className="cm-kicker-title">
                    <span className={`cm-dot-glow ${group.dotTone}`} aria-hidden="true" />
                    <span>{group.label}</span>
                  </h2>
                  <span className="cm-group-count cm-tabular">{group.items.length}</span>
                </div>

                <div>
                  {group.items.map((item) => {
                    const dotClass =
                      item.statusBucket === 'open'
                        ? 'is-open'
                        : item.statusBucket === 'updates'
                        ? 'is-update'
                        : 'is-closed';

                    const showCountdown =
                      dataset.hero.hasDeadlines && item.daysRemaining !== null;
                    const showUpcomingDays =
                      dataset.hero.hasDeadlines &&
                      item.daysRemaining === null &&
                      item.daysToStart !== null;
                    const showEnded =
                      dataset.hero.hasDeadlines &&
                      item.daysRemaining === null &&
                      item.daysToStart === null &&
                      item.hasPastDeadlineDate;

                    return (
                      <a
                        key={item.id}
                        href={item.href}
                        onClick={(e) => handleOpenItem(e, item)}
                        className="cm-row"
                      >
                        <span className="cm-badge-46" aria-hidden="true">
                          {useIconBadge ? renderItemIcon(item.iconName) : item.initials}
                        </span>

                        <div className="cm-row-main">
                          <h3 className="cm-row-title">{item.title}</h3>
                          <div className="cm-row-meta">
                            <span className={`cm-status-dot ${dotClass}`} aria-hidden="true" />
                            <span>{item.tag}</span>
                            {item.dateDisplay && (
                              <>
                                <span aria-hidden="true">·</span>
                                <span>{item.dateDisplay}</span>
                              </>
                            )}
                          </div>
                        </div>

                        <div className="cm-row-right">
                          {showCountdown ? (
                            <>
                              <span
                                className={`cm-days-big ${
                                  (item.daysRemaining ?? 99) <= 7 ? 'is-urgent' : ''
                                }`}
                              >
                                {item.daysRemaining === 0 ? 'Today' : item.daysRemaining}
                              </span>
                              <span className="cm-days-sub">
                                {item.daysRemaining === 0
                                  ? 'closes'
                                  : item.daysRemaining === 1
                                  ? 'day left'
                                  : 'days left'}
                              </span>
                            </>
                          ) : showUpcomingDays ? (
                            <>
                              <span className="cm-days-big">{item.daysToStart}</span>
                              <span className="cm-days-sub">to open</span>
                            </>
                          ) : showEnded ? (
                            <span className="cm-days-big is-ended">Ended</span>
                          ) : (
                            <span className="cm-row-arrow" aria-hidden="true">
                              <ArrowRight className="w-4 h-4" />
                            </span>
                          )}
                        </div>
                      </a>
                    );
                  })}
                </div>
              </section>

              {/* Google AdSense Slot cleanly placed between groups */}
              {groupIdx < groupedSections.length - 1 && (
                <div className="cm-ad-wrap">
                  <AdSlot />
                </div>
              )}
            </React.Fragment>
          ))
        ) : (
          <div className="cm-empty">
            <h2 className="cm-empty-title">
              {activeStatus === 'admit_cards'
                ? 'No verified Admit Cards matched your filter'
                : activeStatus === 'results'
                ? 'No verified Results matched your filter'
                : activeStatus === 'answer_keys'
                ? 'No verified Answer Keys matched your filter'
                : 'No matching items found'}
            </h2>
            <p className="cm-empty-desc">
              {activeStatus === 'admit_cards'
                ? 'This tab strictly lists official Admit Card, Hall Ticket, and Call Letter releases only. Exam dates, city slips, and general notices are excluded.'
                : activeStatus === 'results'
                ? 'This tab strictly lists verified Results, Merit Lists, Selection Lists, Waiting Lists, and Scorecards only.'
                : 'Try clearing your search or switching status and category tags.'}
            </p>
            <button type="button" onClick={handleResetFilters} className="cm-btn-secondary">
              Reset filters
            </button>
          </div>
        )}

        {/* Load more pagination (+20 items per tap) */}
        {remainingCount > 0 && (
          <div className="cm-load-more-wrap">
            <button
              type="button"
              onClick={() => setVisibleLimit((prev) => prev + PAGE_BATCH_SIZE)}
              className="cm-btn-secondary"
            >
              <span>Load more</span>
              <span className="cm-tabular">({remainingCount} remaining)</span>
            </button>
          </div>
        )}

        {/* Single AdSlot below single-group listings so AdSense stays preserved */}
        {groupedSections.length === 1 && (
          <div className="cm-ad-wrap">
            <AdSlot />
          </div>
        )}

        {/* 8. HELP PANEL */}
        <section aria-label="Assisted Application Support" className="cm-help-panel">
          <div className="cm-help-panel-inner">
            <div>
              <h2 className="cm-help-title">Need help filling the form?</h2>
              <p className="cm-help-desc">
                Submit your documents online to our Authorised CSC desk or visit our Sangran
                Qazigund centre for verification and filing.
              </p>
            </div>
            <a href="/apply" onClick={handleApplyClick} className="cm-btn-primary">
              <span>Apply Now</span>
              <ArrowRight className="w-4 h-4" aria-hidden="true" />
            </a>
          </div>
        </section>

        {/* 9. PUBLISHER BLOCK */}
        <section aria-label="Publisher Disclosure" className="cm-publisher">
          <p>
            Wasim Ahmad Khanday, Authorised CSC VLE ID 212515670018, Sangran Qazigund, Anantnag,
            J&amp;K 192221, +91 70068 33767
          </p>
          <p>CSC DOST is not a government website.</p>
          <nav aria-label="Legal & Support Links" className="cm-publisher-links">
            {LEGAL_FOOTER_LINKS.map((link) => (
              <a
                key={link.href}
                href={link.href}
                onClick={(e) => navigateRoute(e, link.href)}
              >
                {link.label}
              </a>
            ))}
          </nav>
        </section>
      </div>

      {/* 10. MOBILE FIXED BOTTOM BAR (hidden >= 768px) */}
      <div className="cm-mobile-bar">
        <div className="cm-mobile-bar-inner">
          <span className="cm-mobile-bar-text">
            Need help applying? Visit our assisted desk
          </span>
          <a href="/apply" onClick={handleApplyClick} className="cm-btn-primary cm-btn-sm">
            <span>Apply Now</span>
            <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
          </a>
        </div>
      </div>
    </div>
  );
}
