import { useState, useEffect, useMemo } from 'react';
import {
  type SarkariItem,
  isPublishedSarkariItem,
  parseSarkariDateSortValue,
} from '../data/sarkariMeta';
import type { ServiceItem } from '../data/servicesMeta';
import type { GuideArticle } from '../data/guidesData';
import { normalizeSarkariItem } from '../data/sarkariMigration';
import { getInitialBootstrapData } from './bootstrapData';

let cachedFullPosts: SarkariItem[] | null = null;
let cachedSummaryPosts: SarkariItem[] | null = null;
let cachedHomepagePosts: SarkariItem[] | null = null;

let inflightFullFetch: Promise<SarkariItem[]> | null = null;
let inflightSummaryFetch: Promise<SarkariItem[]> | null = null;
let inflightHomepageFetch: Promise<SarkariItem[]> | null = null;

const fullPostCache = new Map<string, SarkariItem>();
const relatedPostsCache = new Map<string, SarkariItem[]>();
const inflightSinglePostMap = new Map<
  string,
  Promise<{ post: SarkariItem | null; relatedPosts: SarkariItem[] }>
>();

const searchCache = new Map<
  string,
  { expiresAt: number; result: { posts: SarkariItem[]; services: ServiceItem[]; guides: GuideArticle[] } }
>();
const inflightSearchMap = new Map<
  string,
  Promise<{ posts: SarkariItem[]; services: ServiceItem[]; guides: GuideArticle[] }>
>();

// Seed caches synchronously from server-injected __CSC_INITIAL_DATA__ if present
function hydrateCachesFromBootstrap(): void {
  const boot = getInitialBootstrapData();
  if (!boot) return;
  if (boot.route === 'home' && Array.isArray(boot.posts) && boot.posts.length > 0 && !cachedHomepagePosts) {
    cachedHomepagePosts = boot.posts.map((p) => normalizeSarkariItem(p));
  }
  if (boot.route === 'post' && boot.post && boot.post.id) {
    const normalized = normalizeSarkariItem(boot.post);
    if (!fullPostCache.has(normalized.id)) {
      fullPostCache.set(normalized.id, normalized);
    }
    if (Array.isArray(boot.relatedPosts) && !relatedPostsCache.has(normalized.id)) {
      relatedPostsCache.set(
        normalized.id,
        boot.relatedPosts.map((p) => normalizeSarkariItem(p))
      );
    }
  }
}

hydrateCachesFromBootstrap();

async function loadStaticSarkariFallback(): Promise<SarkariItem[]> {
  const mod = await import('../data/sarkariData');
  return mod.SARKARI_DATA;
}

export function mergeSarkariPostsList(
  staticPosts: SarkariItem[],
  runtimePosts: SarkariItem[]
): SarkariItem[] {
  const byId = new Map<string, SarkariItem>();
  for (const item of staticPosts) {
    if (item && item.id) byId.set(item.id, normalizeSarkariItem(item));
  }
  for (const item of runtimePosts) {
    if (!item || !item.id) continue;
    const prev = byId.get(item.id);
    byId.set(item.id, normalizeSarkariItem(prev ? { ...prev, ...item } : item));
  }
  return Array.from(byId.values());
}

export function getInitialBootPostsSnapshot(): SarkariItem[] {
  hydrateCachesFromBootstrap();
  if (cachedFullPosts && cachedFullPosts.length > 0) return cachedFullPosts;
  if (cachedSummaryPosts && cachedSummaryPosts.length > 0) return cachedSummaryPosts;
  if (cachedHomepagePosts && cachedHomepagePosts.length > 0) return cachedHomepagePosts;
  const boot = getInitialBootstrapData();
  if (boot?.route === 'post' && boot.post) {
    return [boot.post, ...(boot.relatedPosts || [])].map((p) => normalizeSarkariItem(p));
  }
  return [];
}

export function getCachedFullPost(slug: string): SarkariItem | null {
  hydrateCachesFromBootstrap();
  return fullPostCache.get(slug) || null;
}

export function getCachedRelatedPosts(slug: string): SarkariItem[] {
  hydrateCachesFromBootstrap();
  return relatedPostsCache.get(slug) || [];
}

export async function fetchSinglePost(
  slug: string,
  force = false
): Promise<{ post: SarkariItem | null; relatedPosts: SarkariItem[] }> {
  hydrateCachesFromBootstrap();
  const cleanSlug = slug.trim();
  if (!cleanSlug) return { post: null, relatedPosts: [] };

  if (!force && fullPostCache.has(cleanSlug)) {
    return {
      post: fullPostCache.get(cleanSlug) || null,
      relatedPosts: relatedPostsCache.get(cleanSlug) || [],
    };
  }

  if (!force && inflightSinglePostMap.has(cleanSlug)) {
    return inflightSinglePostMap.get(cleanSlug)!;
  }

  const req = fetch(`/api/post/${encodeURIComponent(cleanSlug)}`)
    .then(async (res) => {
      if (res.status === 404) {
        return { post: null, relatedPosts: [] as SarkariItem[] };
      }
      if (!res.ok) {
        throw new Error(`HTTP ${res.status}`);
      }
      const data = await res.json();
      if (data?.success && data.post) {
        const normalized = normalizeSarkariItem(data.post);
        const related: SarkariItem[] = Array.isArray(data.relatedPosts)
          ? data.relatedPosts.map((p: SarkariItem) => normalizeSarkariItem(p))
          : [];
        fullPostCache.set(cleanSlug, normalized);
        if (normalized.id && normalized.id !== cleanSlug) {
          fullPostCache.set(normalized.id, normalized);
        }
        relatedPostsCache.set(cleanSlug, related);
        if (normalized.id) relatedPostsCache.set(normalized.id, related);
        return { post: normalized, relatedPosts: related };
      }
      return { post: null, relatedPosts: [] as SarkariItem[] };
    })
    .catch(async () => {
      // Offline / API-unavailable fallback: lazily import static dataset
      try {
        const all = await loadStaticSarkariFallback();
        const found = all.find((p) => p.id === cleanSlug && isPublishedSarkariItem(p)) || null;
        if (found) {
          fullPostCache.set(cleanSlug, found);
          const related = all
            .filter((p) => p.id !== found.id && p.category === found.category && isPublishedSarkariItem(p))
            .slice(0, 6);
          relatedPostsCache.set(cleanSlug, related);
          return { post: found, relatedPosts: related };
        }
      } catch {
        // ignore
      }
      return { post: null, relatedPosts: [] as SarkariItem[] };
    })
    .finally(() => {
      inflightSinglePostMap.delete(cleanSlug);
    });

  inflightSinglePostMap.set(cleanSlug, req);
  return req;
}

export async function fetchHomepageFeed(force = false): Promise<SarkariItem[]> {
  hydrateCachesFromBootstrap();
  if (!force && cachedHomepagePosts && cachedHomepagePosts.length > 0) {
    return cachedHomepagePosts;
  }
  if (!force && inflightHomepageFetch) {
    return inflightHomepageFetch;
  }

  inflightHomepageFetch = fetch('/api/homepage-feed')
    .then((r) => (r.ok ? r.json() : null))
    .then((d) => {
      if (d?.success && Array.isArray(d.posts) && d.posts.length > 0) {
        cachedHomepagePosts = d.posts.map((p: SarkariItem) => normalizeSarkariItem(p));
        return cachedHomepagePosts;
      }
      return fetchSyncedSarkariPosts(force, { summary: true });
    })
    .catch(() => fetchSyncedSarkariPosts(force, { summary: true }))
    .finally(() => {
      inflightHomepageFetch = null;
    });

  return inflightHomepageFetch;
}

export async function fetchSyncedSarkariPosts(
  force = false,
  options?: { summary?: boolean }
): Promise<SarkariItem[]> {
  hydrateCachesFromBootstrap();
  const useSummary = Boolean(options?.summary);

  if (useSummary) {
    if (!force && cachedSummaryPosts && cachedSummaryPosts.length > 0) {
      return cachedSummaryPosts;
    }
    if (!force && cachedFullPosts && cachedFullPosts.length > 0) {
      return cachedFullPosts;
    }
    if (!force && inflightSummaryFetch) {
      return inflightSummaryFetch;
    }

    inflightSummaryFetch = fetch('/api/sarkari-posts?summary=1')
      .then((r) => (r.ok ? r.json() : null))
      .then((d) => {
        if (d && Array.isArray(d.posts)) {
          cachedSummaryPosts = d.posts.map((p: SarkariItem) => normalizeSarkariItem(p));
          return cachedSummaryPosts;
        }
        return loadStaticSarkariFallback();
      })
      .catch(() => cachedSummaryPosts || cachedFullPosts || loadStaticSarkariFallback())
      .finally(() => {
        inflightSummaryFetch = null;
      });

    return inflightSummaryFetch;
  }

  if (!force && cachedFullPosts && cachedFullPosts.length > 0) {
    return cachedFullPosts;
  }
  if (!force && inflightFullFetch) {
    return inflightFullFetch;
  }

  inflightFullFetch = fetch('/api/sarkari-posts')
    .then((r) => (r.ok ? r.json() : null))
    .then((d) => {
      if (d && Array.isArray(d.posts) && d.posts.length > 0) {
        const normalized = d.posts.map((p: SarkariItem) => normalizeSarkariItem(p));
        cachedFullPosts = normalized;
        cachedSummaryPosts = normalized;
        for (const item of normalized) {
          if (item.id) fullPostCache.set(item.id, item);
        }
        return cachedFullPosts;
      }
      return loadStaticSarkariFallback();
    })
    .catch(() => cachedFullPosts || loadStaticSarkariFallback())
    .finally(() => {
      inflightFullFetch = null;
    });

  return inflightFullFetch;
}

export async function searchPortalApi(
  query: string
): Promise<{ posts: SarkariItem[]; services: ServiceItem[]; guides: GuideArticle[] }> {
  const clean = query.trim().toLowerCase();
  if (!clean) {
    return { posts: [], services: [], guides: [] };
  }

  const cached = searchCache.get(clean);
  if (cached && cached.expiresAt > Date.now()) {
    return cached.result;
  }
  if (inflightSearchMap.has(clean)) {
    return inflightSearchMap.get(clean)!;
  }

  const req = fetch(`/api/search?q=${encodeURIComponent(clean)}&limit=30`)
    .then((r) => (r.ok ? r.json() : null))
    .then((d) => {
      const result = {
        posts: Array.isArray(d?.posts)
          ? d.posts.map((p: SarkariItem) => normalizeSarkariItem(p))
          : [],
        services: Array.isArray(d?.services) ? (d.services as ServiceItem[]) : [],
        guides: Array.isArray(d?.guides) ? (d.guides as GuideArticle[]) : [],
      };
      searchCache.set(clean, { expiresAt: Date.now() + 30_000, result });
      if (searchCache.size > 40) {
        const firstKey = searchCache.keys().next().value;
        if (firstKey) searchCache.delete(firstKey);
      }
      return result;
    })
    .catch(() => ({ posts: [], services: [], guides: [] }))
    .finally(() => {
      inflightSearchMap.delete(clean);
    });

  inflightSearchMap.set(clean, req);
  return req;
}

export function notifySarkariPostsUpdated(): void {
  cachedFullPosts = null;
  cachedSummaryPosts = null;
  cachedHomepagePosts = null;
  fullPostCache.clear();
  relatedPostsCache.clear();
  searchCache.clear();
  if (typeof window !== 'undefined') {
    window.dispatchEvent(new CustomEvent('csc-posts-updated'));
  }
}

export interface UseSyncedPostsOptions {
  mode?: 'summary' | 'full' | 'homepage' | 'bootstrap-only';
}

export function useSyncedSarkariPosts(
  includeUnpublished = false,
  options?: UseSyncedPostsOptions
): SarkariItem[] {
  const mode = options?.mode || 'summary';
  const [allPosts, setAllPosts] = useState<SarkariItem[]>(() => getInitialBootPostsSnapshot());

  useEffect(() => {
    let mounted = true;

    const load = (force = false) => {
      if (mode === 'bootstrap-only' && !force) {
        const snap = getInitialBootPostsSnapshot();
        if (mounted && snap.length > 0) setAllPosts(snap);
        return;
      }
      if (mode === 'homepage') {
        fetchHomepageFeed(force).then((list) => {
          if (mounted) setAllPosts(list);
        });
        return;
      }
      fetchSyncedSarkariPosts(force, { summary: mode === 'summary' }).then((list) => {
        if (mounted) setAllPosts(list);
      });
    };

    load(false);

    const handleRefresh = () => {
      load(true);
    };

    window.addEventListener('csc-posts-updated', handleRefresh);
    return () => {
      mounted = false;
      window.removeEventListener('csc-posts-updated', handleRefresh);
    };
  }, [mode]);

  if (includeUnpublished) return allPosts;
  return allPosts.filter(isPublishedSarkariItem);
}

export function sortByNewestPostDate(a: SarkariItem, b: SarkariItem): number {
  return parseSarkariDateSortValue(b.postDate) - parseSarkariDateSortValue(a.postDate);
}
