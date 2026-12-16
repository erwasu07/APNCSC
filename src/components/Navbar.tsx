import React, { useState, useEffect, useRef } from 'react';
import { Bell, Menu, Moon, Search, Sun, X } from 'lucide-react';
import { LegalTab } from './PrivacyPolicyModal';
import { useLanguage } from '../contexts/LanguageContext';

interface NavbarProps {
  cafeName: string;
  currentPath?: string;
  onOpenPrivacyPolicy?: (tab?: LegalTab) => void;
  onOpenAdmin?: () => void;
  onHomeClick?: () => void;
  onOpenNotificationCenter?: () => void;
  unreadNotificationCount?: number;
}

export default function Navbar({
  cafeName,
  currentPath = '/',
  onHomeClick,
  onOpenNotificationCenter,
  unreadNotificationCount = 0,
}: NavbarProps) {
  const { t } = useLanguage();
  const [quickSearchOpen, setQuickSearchOpen] = useState(false);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [headerSearch, setHeaderSearch] = useState('');
  const [isDark, setIsDark] = useState<boolean>(() => {
    if (typeof document !== 'undefined') {
      return document.documentElement.classList.contains('dark');
    }
    return false;
  });
  const quickSearchInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    const syncState = () => {
      if (typeof document !== 'undefined') {
        setIsDark(document.documentElement.classList.contains('dark'));
      }
    };
    syncState();
    window.addEventListener('csc-theme-change', syncState);
    window.addEventListener('storage', syncState);
    return () => {
      window.removeEventListener('csc-theme-change', syncState);
      window.removeEventListener('storage', syncState);
    };
  }, []);

  useEffect(() => {
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        if (quickSearchOpen) setQuickSearchOpen(false);
        if (mobileMenuOpen) setMobileMenuOpen(false);
      }
    };
    document.addEventListener('keydown', handleKeyDown);
    return () => document.removeEventListener('keydown', handleKeyDown);
  }, [quickSearchOpen, mobileMenuOpen]);

  useEffect(() => {
    if (quickSearchOpen) {
      setTimeout(() => quickSearchInputRef.current?.focus(), 40);
    }
  }, [quickSearchOpen]);

  const handleToggleTheme = () => {
    const nextDark = !isDark;
    try {
      localStorage.setItem('csc_theme', nextDark ? 'dark' : 'light');
      document.documentElement.classList.toggle('dark', nextDark);
      document.documentElement.classList.toggle('light', !nextDark);
      setIsDark(nextDark);
      window.dispatchEvent(new CustomEvent('csc-theme-change'));
    } catch {}
  };

  const navigateToPath = (urlPath: string) => {
    setQuickSearchOpen(false);
    setMobileMenuOpen(false);
    try {
      const currentFull = `${window.location.pathname}${window.location.search}`;
      if (currentFull !== urlPath || window.location.hash) {
        window.history.pushState(null, '', urlPath);
      }
      window.dispatchEvent(new PopStateEvent('popstate'));
    } catch {
      window.location.href = urlPath;
    }
    try {
      window.scrollTo({ top: 0, behavior: 'smooth' });
    } catch {}
  };

  const handleLogoClick = () => {
    setQuickSearchOpen(false);
    setMobileMenuOpen(false);
    if (onHomeClick) {
      onHomeClick();
    } else {
      navigateToPath('/');
    }
  };

  const handleSearchButtonClick = () => {
    setMobileMenuOpen(false);
    const isHome = typeof window !== 'undefined' && window.location.pathname === '/';
    const inlineInput = document.getElementById('portal-inline-search-input');
    if (isHome && inlineInput) {
      inlineInput.scrollIntoView({ behavior: 'smooth', block: 'center' });
      setTimeout(() => inlineInput.focus(), 80);
      return;
    }
    setQuickSearchOpen((prev) => !prev);
  };

  const handleSearchSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = headerSearch.trim();
    setQuickSearchOpen(false);
    if (typeof window !== 'undefined' && window.location.pathname !== '/') {
      navigateToPath('/');
      setTimeout(() => {
        window.dispatchEvent(
          new CustomEvent('csc-header-search', {
            detail: { query: trimmed, submit: true },
          })
        );
      }, 140);
    } else {
      window.dispatchEvent(
        new CustomEvent('csc-header-search', {
          detail: { query: trimmed, submit: true },
        })
      );
    }
  };

  const currentSearch =
    typeof window !== 'undefined' ? window.location.search.toLowerCase() : '';

  const desktopNavItems: { label: string; href: string; isActive: boolean }[] = [
    {
      label: 'Home',
      href: '/',
      isActive: currentPath === '/',
    },
    {
      label: 'Jobs',
      href: '/jobs',
      isActive:
        currentPath === '/jobs' &&
        !currentSearch.includes('tab=admit_cards') &&
        !currentSearch.includes('tab=exams') &&
        !currentSearch.includes('tab=results') &&
        !currentSearch.includes('tab=answer_keys'),
    },
    {
      label: 'Admit Card',
      href: '/jobs?tab=admit_cards',
      isActive:
        currentPath === '/jobs' &&
        (currentSearch.includes('tab=admit_cards') || currentSearch.includes('tab=exams')),
    },
    {
      label: 'Results',
      href: '/jobs?tab=results',
      isActive:
        currentPath === '/jobs' &&
        currentSearch.includes('tab=results') &&
        !currentSearch.includes('filter=answer_key'),
    },
    {
      label: 'Admissions',
      href: '/education',
      isActive: currentPath.startsWith('/education'),
    },
    {
      label: 'Services',
      href: '/services',
      isActive: currentPath === '/services' || currentPath.startsWith('/service/'),
    },
    {
      label: 'Tools',
      href: '/tools',
      isActive: currentPath.startsWith('/tools') || currentPath === '/calculators',
    },
  ];

  const mobileDrawerLinks: { label: string; href: string }[] = [
    { label: 'Home', href: '/' },
    { label: 'Jobs & Recruitment', href: '/jobs' },
    { label: 'Admit Cards', href: '/jobs?tab=admit_cards' },
    { label: 'Results', href: '/jobs?tab=results' },
    { label: 'Answer Keys', href: '/jobs?tab=answer_keys' },
    { label: 'Admissions & IGNOU', href: '/education' },
    { label: 'Government Schemes', href: '/schemes' },
    { label: 'CSC E-Services', href: '/services' },
    { label: 'Document Tools', href: '/tools' },
    { label: 'Apply for Service', href: '/apply' },
    { label: 'Track Application', href: '/track' },
    { label: 'Closing Deadlines', href: '/deadlines' },
  ];

  return (
    <header className="sticky top-0 z-40 w-full bg-white dark:bg-[#111A2E] text-[#0F172A] dark:text-white border-b border-[#E3E8F2] dark:border-[#283757] pt-[env(safe-area-inset-top)]">
      <div className="max-w-[1180px] mx-auto px-3 sm:px-4 lg:px-6 h-[56px] lg:h-[64px] flex items-center justify-between gap-2 lg:gap-8">
        {/* Zone 1: Brand wordmark (clean single-line) */}
        <a
          href="/"
          onClick={(e) => {
            e.preventDefault();
            handleLogoClick();
          }}
          aria-label={`${cafeName || t.brandName} Home`}
          className="min-h-[44px] inline-flex items-center gap-2.5 no-underline rounded-lg shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#1D4ED8]"
        >
          <span
            aria-hidden="true"
            className="w-[32px] h-[32px] rounded-[10px] bg-gradient-to-br from-[#2563EB] to-[#1D4ED8] text-white font-extrabold text-[12px] tracking-tight flex items-center justify-center shrink-0 shadow-[0_2px_8px_rgba(29,78,216,0.28)]"
          >
            CD
          </span>
          <span className="text-[17px] font-extrabold tracking-tight text-[#0F172A] dark:text-white whitespace-nowrap">
            CSC DOST
          </span>
        </a>

        {/* Zone 2: Horizontal Navigation (Desktop >=1024px) */}
        <nav
          aria-label="Primary Navigation"
          className="hidden lg:flex items-center justify-center gap-5 xl:gap-6 min-w-0"
        >
          {desktopNavItems.map((item) => (
            <a
              key={item.href}
              href={item.href}
              onClick={(e) => {
                e.preventDefault();
                navigateToPath(item.href);
              }}
              aria-current={item.isActive ? 'page' : undefined}
              className={`min-h-[40px] inline-flex items-center px-0.5 text-[13.5px] font-semibold whitespace-nowrap shrink-0 no-underline border-b-2 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#1D4ED8] ${
                item.isActive
                  ? 'text-[#1D4ED8] dark:text-[#60A5FA] border-[#1D4ED8] dark:border-[#60A5FA]'
                  : 'text-[#334155] dark:text-slate-200 border-transparent hover:text-[#1D4ED8] dark:hover:text-[#60A5FA]'
              }`}
            >
              {item.label}
            </a>
          ))}
        </nav>

        {/* Zone 3: Search + Theme (Desktop) + Alerts + Mobile Menu */}
        <div className="flex items-center gap-1.5 lg:gap-2 shrink-0">
          <button
            type="button"
            onClick={handleSearchButtonClick}
            aria-label={quickSearchOpen ? 'Close search' : 'Search portal'}
            aria-expanded={quickSearchOpen}
            className="min-w-[40px] min-h-[40px] inline-flex items-center justify-center rounded-[10px] cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#1D4ED8]"
          >
            <span className="w-[36px] h-[36px] rounded-[10px] bg-[#EEF4FF] dark:bg-[#1E2C4A] hover:bg-[#DFE9FF] dark:hover:bg-[#293B61] text-[#1D4ED8] dark:text-[#93C5FD] inline-flex items-center justify-center transition-colors">
              {quickSearchOpen ? (
                <X className="w-4 h-4" aria-hidden="true" />
              ) : (
                <Search className="w-4 h-4" aria-hidden="true" />
              )}
            </span>
          </button>

          <button
            type="button"
            onClick={handleToggleTheme}
            aria-label={isDark ? 'Switch to light theme' : 'Switch to dark theme'}
            title={isDark ? 'Switch to light theme' : 'Switch to dark theme'}
            className="hidden lg:inline-flex min-w-[40px] min-h-[40px] items-center justify-center rounded-[10px] cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#1D4ED8]"
          >
            <span className="w-[36px] h-[36px] rounded-[10px] bg-[#F1F5F9] dark:bg-[#1E2C4A] hover:bg-[#E2E8F0] dark:hover:bg-[#293B61] text-[#334155] dark:text-amber-300 inline-flex items-center justify-center transition-colors">
              {isDark ? (
                <Sun className="w-4 h-4" aria-hidden="true" />
              ) : (
                <Moon className="w-4 h-4" aria-hidden="true" />
              )}
            </span>
          </button>

          {/* Mobile/Tablet Notification Bell */}
          <button
            type="button"
            onClick={() => {
              setMobileMenuOpen(false);
              if (onOpenNotificationCenter) onOpenNotificationCenter();
            }}
            aria-label={
              unreadNotificationCount > 0
                ? `Notifications (${unreadNotificationCount} unread)`
                : 'Notifications'
            }
            className="lg:hidden min-w-[40px] min-h-[40px] inline-flex items-center justify-center rounded-[10px] cursor-pointer relative focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#1D4ED8]"
          >
            <span className="w-[36px] h-[36px] rounded-[10px] bg-[#FFF8EB] dark:bg-[#1E2C4A] hover:bg-[#FFEFD1] dark:hover:bg-[#293B61] text-[#D97706] dark:text-amber-300 inline-flex items-center justify-center transition-colors relative">
              <Bell className="w-4 h-4 fill-current" aria-hidden="true" />
              {unreadNotificationCount > 0 && (
                <span className="absolute -top-1.5 -end-1.5 min-w-[18px] h-[18px] px-1 rounded-full bg-[#DC2626] text-white text-[9.5px] font-extrabold leading-none flex items-center justify-center tabular-nums shadow-sm">
                  {unreadNotificationCount > 9 ? '9+' : unreadNotificationCount}
                </span>
              )}
            </span>
          </button>

          {/* Mobile/Tablet Drawer Toggle */}
          <button
            type="button"
            onClick={() => {
              setQuickSearchOpen(false);
              setMobileMenuOpen((prev) => !prev);
            }}
            aria-label={mobileMenuOpen ? 'Close navigation menu' : 'Open navigation menu'}
            aria-expanded={mobileMenuOpen}
            aria-controls="mobile-nav-drawer"
            className="lg:hidden min-w-[40px] min-h-[40px] inline-flex items-center justify-center rounded-[10px] cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#1D4ED8]"
          >
            <span className="w-[36px] h-[36px] rounded-[10px] bg-[#F1F5F9] dark:bg-[#1E2C4A] hover:bg-[#E2E8F0] dark:hover:bg-[#293B61] text-[#0F172A] dark:text-white inline-flex items-center justify-center transition-colors">
              {mobileMenuOpen ? (
                <X className="w-4 h-4" aria-hidden="true" />
              ) : (
                <Menu className="w-4 h-4" aria-hidden="true" />
              )}
            </span>
          </button>

          {/* Desktop Primary Action: Join Alerts */}
          <button
            type="button"
            onClick={() => {
              if (onOpenNotificationCenter) onOpenNotificationCenter();
            }}
            className="hidden lg:inline-flex items-center justify-center gap-1.5 min-h-[38px] px-3.5 rounded-[10px] bg-[#1D4ED8] hover:bg-[#1E40AF] text-white text-[13px] font-bold whitespace-nowrap shrink-0 cursor-pointer transition-colors relative shadow-[0_2px_8px_rgba(29,78,216,0.22)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#1D4ED8]"
          >
            <Bell className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
            <span>Join Alerts</span>
            {unreadNotificationCount > 0 && (
              <span className="ms-0.5 min-w-[18px] h-[18px] px-1 rounded-full bg-[#F59E0B] text-[#0A1329] text-[10px] font-extrabold inline-flex items-center justify-center leading-none tabular-nums">
                {unreadNotificationCount > 9 ? '9+' : unreadNotificationCount}
              </span>
            )}
          </button>
        </div>
      </div>

      {/* Expandable Compact Quick Search Bar */}
      {quickSearchOpen && (
        <div className="border-t border-[#E3E8F2] dark:border-[#283757] bg-[#F4F6FB] dark:bg-[#0B1120] px-3 sm:px-4 lg:px-6 py-2">
          <form
            onSubmit={handleSearchSubmit}
            role="search"
            className="max-w-[1180px] mx-auto flex items-center gap-2"
          >
            <label htmlFor="header-quick-search-input" className="sr-only">
              Search JKSSB, SSC, Aadhaar
            </label>
            <input
              ref={quickSearchInputRef}
              id="header-quick-search-input"
              type="search"
              value={headerSearch}
              onChange={(e) => setHeaderSearch(e.target.value)}
              placeholder="Search JKSSB, SSC, Aadhaar…"
              className="flex-1 min-h-[44px] px-3 bg-white dark:bg-[#16213A] border border-[#E3E8F2] dark:border-[#283757] rounded-[10px] text-[13px] text-[#0F172A] dark:text-white placeholder:text-[#5B6478] dark:placeholder:text-[#94A3B8] outline-none focus:border-[#1D4ED8]"
            />
            <button
              type="submit"
              className="min-h-[44px] px-4 rounded-[9px] bg-[#1D4ED8] hover:bg-[#1E40AF] text-white text-[13px] font-bold shrink-0 cursor-pointer whitespace-nowrap"
            >
              Go
            </button>
          </form>
        </div>
      )}

      {/* Mobile Navigation Drawer (<1024px) */}
      {mobileMenuOpen && (
        <nav
          id="mobile-nav-drawer"
          aria-label="Mobile Navigation"
          className="lg:hidden border-t border-[#E3E8F2] dark:border-[#283757] bg-white dark:bg-[#111A2E] px-3 sm:px-4 py-3 space-y-2.5"
        >
          <div className="grid grid-cols-2 gap-1.5">
            {mobileDrawerLinks.map((link) => (
              <a
                key={link.href}
                href={link.href}
                onClick={(e) => {
                  e.preventDefault();
                  navigateToPath(link.href);
                }}
                className="min-h-[44px] px-3 py-2 rounded-[10px] bg-[#F4F6FB] dark:bg-[#16213A] hover:bg-[#EEF2FF] dark:hover:bg-[#1E2C4A] border border-[#E3E8F2] dark:border-[#283757] text-[13px] font-semibold text-[#0F172A] dark:text-slate-100 no-underline flex items-center"
              >
                <span className="truncate">{link.label}</span>
              </a>
            ))}
          </div>
          <button
            type="button"
            onClick={handleToggleTheme}
            className="w-full min-h-[42px] px-3 rounded-[10px] bg-[#F8FAFC] dark:bg-[#16213A] border border-[#E3E8F2] dark:border-[#283757] text-[13px] font-semibold text-[#334155] dark:text-slate-200 flex items-center justify-between cursor-pointer"
          >
            <span>{isDark ? 'Switch to Light Mode' : 'Switch to Dark Mode'}</span>
            {isDark ? (
              <Sun className="w-4 h-4 text-amber-300" aria-hidden="true" />
            ) : (
              <Moon className="w-4 h-4 text-[#1D4ED8]" aria-hidden="true" />
            )}
          </button>
        </nav>
      )}

      {/* Persistent Non-Government Disclosure Strip on Every Page */}
      <div className="min-h-[26px] flex items-center border-t border-[#E3E8F2] dark:border-[#283757] bg-[#F8FAFC] dark:bg-[#0D1426] px-3 sm:px-4 lg:px-6 py-1">
        <div className="w-full max-w-[1180px] mx-auto flex flex-wrap items-center justify-between gap-x-3 gap-y-0.5 text-[11px] text-[#475569] dark:text-slate-300 leading-tight">
          <span>
            Independent citizen portal &mdash; <strong className="text-[#0F172A] dark:text-white">not</strong> an official government website.
          </span>
          <a
            href="/disclaimer"
            onClick={(e) => {
              e.preventDefault();
              navigateToPath('/disclaimer');
            }}
            className="font-semibold text-[#1D4ED8] dark:text-[#60A5FA] hover:underline whitespace-nowrap focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#1D4ED8] rounded"
          >
            Read Disclaimer &rarr;
          </a>
        </div>
      </div>
    </header>
  );
}
