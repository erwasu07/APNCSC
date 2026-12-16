import React from 'react';
import { BarChart3, Bell, Briefcase, Home, Landmark, type LucideIcon } from 'lucide-react';

export type BottomNavTab = 'home' | 'jobs' | 'results' | 'services' | 'alerts';

interface MobileBottomNavProps {
  activeTab: BottomNavTab;
  onNavigate: (tab: BottomNavTab) => void;
  unreadAlertsCount?: number;
}

export default function MobileBottomNav({
  activeTab,
  onNavigate,
  unreadAlertsCount = 0,
}: MobileBottomNavProps) {
  const navItems: {
    id: BottomNavTab;
    label: string;
    href?: string;
    Icon: LucideIcon;
  }[] = [
    { id: 'home', label: 'Home', href: '/', Icon: Home },
    { id: 'jobs', label: 'Jobs', href: '/jobs', Icon: Briefcase },
    { id: 'results', label: 'Results', href: '/jobs?tab=results', Icon: BarChart3 },
    { id: 'services', label: 'Services', href: '/services', Icon: Landmark },
    { id: 'alerts', label: 'Alerts', Icon: Bell },
  ];

  return (
    <nav
      aria-label="Bottom Navigation"
      className="fixed bottom-0 inset-x-0 max-w-[480px] sm:max-w-[720px] mx-auto z-40 bg-white dark:bg-[#111A2E] border-t border-[#E3E8F2] dark:border-[#283757] px-1.5 pt-1.5 pb-[max(0.4rem,env(safe-area-inset-bottom))] shadow-[0_-4px_18px_rgba(15,23,42,0.08)] grid lg:hidden grid-cols-5 select-none"
    >
      {navItems.map(({ id, label, href, Icon }) => {
        const isActive = activeTab === id;
        const commonClasses = `min-h-[44px] flex flex-col items-center justify-center rounded-[10px] px-1 py-1 transition-colors cursor-pointer no-underline relative focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#1D4ED8] focus-visible:ring-inset ${
          isActive
            ? 'text-[#1D4ED8] dark:text-[#60A5FA] bg-[#EEF4FF] dark:bg-[#1E2C4A]'
            : 'text-[#64748B] dark:text-[#94A3B8] hover:text-[#0F172A] dark:hover:text-white'
        }`;

        const content = (
          <>
            <span className="relative inline-flex items-center justify-center" aria-hidden="true">
              <Icon
                className={`w-[19px] h-[19px] ${id === 'alerts' && !isActive ? 'text-[#D97706]' : ''}`}
                strokeWidth={isActive ? 2.25 : 1.9}
              />
              {id === 'alerts' && unreadAlertsCount > 0 && (
                <span className="absolute -top-1.5 -end-2 min-w-[16px] h-[16px] px-1 rounded-full bg-[#DC2626] text-white text-[9px] font-extrabold flex items-center justify-center leading-none tabular-nums shadow-sm">
                  {unreadAlertsCount > 9 ? '9+' : unreadAlertsCount}
                </span>
              )}
            </span>
            <span className="text-[10px] font-bold mt-1 leading-none truncate max-w-full">
              {label}
            </span>
          </>
        );

        if (href) {
          return (
            <a
              key={id}
              href={href}
              onClick={(e) => {
                e.preventDefault();
                onNavigate(id);
              }}
              aria-current={isActive ? 'page' : undefined}
              className={commonClasses}
            >
              {content}
            </a>
          );
        }

        return (
          <button
            key={id}
            type="button"
            onClick={() => onNavigate(id)}
            aria-current={isActive ? 'page' : undefined}
            className={commonClasses}
          >
            {content}
          </button>
        );
      })}
    </nav>
  );
}
