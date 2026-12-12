import type { SarkariItem } from '../data/sarkariMeta';
import type { ServiceItem } from '../data/servicesMeta';
import type { GuideArticle } from '../data/guidesData';
import type { Announcement, WebsiteSettings } from '../types';

export interface CscInitialBootstrapData {
  route: 'home' | 'post' | 'scheme' | 'service' | 'directory' | 'static';
  posts?: SarkariItem[];
  totalPosts?: number;
  post?: SarkariItem;
  relatedPosts?: SarkariItem[];
  guide?: GuideArticle;
  guides?: GuideArticle[];
  guidesIsCompact?: boolean;
  service?: ServiceItem;
  services?: ServiceItem[];
  servicesIsCompact?: boolean;
  settings?: WebsiteSettings;
  announcements?: Announcement[];
  alertsConfig?: {
    whatsappUrl: string;
    whatsappType: 'channel' | 'group';
    channelUrl: string;
    groupInviteUrl: string;
    telegramUrl: string;
  };
}

let cachedBootstrap: CscInitialBootstrapData | null | undefined;

/**
 * Safely parse the server-injected `<script id="__CSC_INITIAL_DATA__" type="application/json">`
 * payload once on boot. Returns null when running without SSR bootstrap (e.g., pure client dev).
 */
export function getInitialBootstrapData(): CscInitialBootstrapData | null {
  if (cachedBootstrap !== undefined) {
    return cachedBootstrap;
  }
  if (typeof document === 'undefined') {
    cachedBootstrap = null;
    return null;
  }
  try {
    const el = document.getElementById('__CSC_INITIAL_DATA__');
    if (!el || !el.textContent) {
      cachedBootstrap = null;
      return null;
    }
    const parsed = JSON.parse(el.textContent) as CscInitialBootstrapData;
    if (parsed && typeof parsed === 'object') {
      cachedBootstrap = parsed;
      return cachedBootstrap;
    }
  } catch {
    // Malformed or absent payload — safely fall back to route APIs
  }
  cachedBootstrap = null;
  return null;
}
