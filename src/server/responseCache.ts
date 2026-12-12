/**
 * Bounded in-memory LRU + TTL cache for public HTML, JSON route payloads, and sitemaps.
 * Zero external dependencies — safe for Hostinger Node.js / LiteSpeed / Passenger memory limits.
 */

export interface CacheEntry<T> {
  value: T;
  expiresAt: number;
  sizeBytes: number;
  tags: string[];
  etag: string;
}

export class BoundedMemoryCache<T = string> {
  private readonly store = new Map<string, CacheEntry<T>>();
  private readonly maxEntries: number;
  private readonly maxBytes: number;
  private totalBytes = 0;

  constructor(options: { maxEntries?: number; maxBytes?: number } = {}) {
    this.maxEntries = Math.max(16, options.maxEntries ?? 250);
    this.maxBytes = Math.max(256 * 1024, options.maxBytes ?? 16 * 1024 * 1024); // default 16 MB ceiling
  }

  get(key: string): CacheEntry<T> | null {
    const entry = this.store.get(key);
    if (!entry) return null;
    if (Date.now() > entry.expiresAt) {
      this.delete(key);
      return null;
    }
    // Refresh LRU order (Map preserves insertion order)
    this.store.delete(key);
    this.store.set(key, entry);
    return entry;
  }

  set(
    key: string,
    value: T,
    options: { ttlMs: number; tags?: string[]; etag?: string; sizeBytes?: number }
  ): CacheEntry<T> {
    if (this.store.has(key)) {
      this.delete(key);
    }

    const estimatedBytes =
      typeof options.sizeBytes === 'number'
        ? options.sizeBytes
        : typeof value === 'string'
        ? Buffer.byteLength(value, 'utf-8')
        : Buffer.isBuffer(value)
        ? value.length
        : Buffer.byteLength(JSON.stringify(value) || '', 'utf-8');

    // Never store a single oversized item that exceeds half the cache budget
    if (estimatedBytes > this.maxBytes * 0.5) {
      return {
        value,
        expiresAt: Date.now() + options.ttlMs,
        sizeBytes: estimatedBytes,
        tags: options.tags || [],
        etag: options.etag || '',
      };
    }

    const entry: CacheEntry<T> = {
      value,
      expiresAt: Date.now() + options.ttlMs,
      sizeBytes: estimatedBytes,
      tags: options.tags || [],
      etag: options.etag || '',
    };

    // Evict oldest LRU entries until within entry count and memory byte budget
    while (
      this.store.size >= this.maxEntries ||
      (this.totalBytes + estimatedBytes > this.maxBytes && this.store.size > 0)
    ) {
      const oldestKey = this.store.keys().next().value;
      if (oldestKey === undefined) break;
      this.delete(oldestKey);
    }

    this.store.set(key, entry);
    this.totalBytes += estimatedBytes;
    return entry;
  }

  delete(key: string): boolean {
    const existing = this.store.get(key);
    if (!existing) return false;
    this.totalBytes = Math.max(0, this.totalBytes - existing.sizeBytes);
    return this.store.delete(key);
  }

  invalidateByTag(tag: string): number {
    let removed = 0;
    for (const [key, entry] of this.store.entries()) {
      if (entry.tags.includes(tag)) {
        this.delete(key);
        removed++;
      }
    }
    return removed;
  }

  clear(): void {
    this.store.clear();
    this.totalBytes = 0;
  }

  stats(): { entries: number; bytes: number; maxEntries: number; maxBytes: number } {
    return {
      entries: this.store.size,
      bytes: this.totalBytes,
      maxEntries: this.maxEntries,
      maxBytes: this.maxBytes,
    };
  }
}

/**
 * Safely serialize JSON for inline <script type="application/json"> embedding.
 * Escapes HTML/script-breaking characters (<, >, &, U+2028, U+2029) to prevent XSS.
 */
export function safeJsonForHtmlScript(data: unknown): string {
  return JSON.stringify(data)
    .replace(/</g, '\\u003c')
    .replace(/>/g, '\\u003e')
    .replace(/&/g, '\\u0026')
    .replace(/\u2028/g, '\\u2028')
    .replace(/\u2029/g, '\\u2029');
}
