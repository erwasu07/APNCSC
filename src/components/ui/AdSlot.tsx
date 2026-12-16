import React, { useEffect, useRef } from 'react';
import { useLanguage } from '../../contexts/LanguageContext';

interface AdSlotProps {
  slotId?: string;
  className?: string;
  hideLabel?: boolean;
}

declare global {
  interface Window {
    adsbygoogle?: unknown[];
  }
}

const VALID_NUMERIC_SLOT_RE = /^\d{8,14}$/;

export function resolveAdSlotCandidate(slotId?: string): string {
  const envDefaultSlot =
    typeof import.meta !== 'undefined' && (import.meta as any).env?.VITE_ADSENSE_SLOT_DEFAULT
      ? String((import.meta as any).env.VITE_ADSENSE_SLOT_DEFAULT).trim()
      : '';
  return (slotId && slotId !== 'auto' ? slotId : envDefaultSlot).trim();
}

export function hasValidAdSlot(slotId?: string): boolean {
  return VALID_NUMERIC_SLOT_RE.test(resolveAdSlotCandidate(slotId));
}

/**
 * Policy-compliant Google AdSense display slot.
 *
 * - Site-wide Auto Ads are loaded via the single async `adsbygoogle.js?client=ca-pub-3600904217061779`
 *   script in `index.html`.
 * - Manual `<ins class="adsbygoogle">` units require a valid numeric `data-ad-slot` from the
 *   AdSense dashboard (passed via `slotId` prop or `VITE_ADSENSE_SLOT_DEFAULT`). Passing a
 *   non-numeric string such as `"auto"` or pushing a hidden `width: 0px` responsive container causes
 *   `googleads.g.doubleclick.net/pagead/ads` to reject the request with HTTP 400.
 */
export function AdSlot({ slotId, className = '', hideLabel = false }: AdSlotProps) {
  const { t } = useLanguage();
  const pushedRef = useRef(false);
  const insRef = useRef<HTMLModElement | null>(null);

  const candidateSlot = resolveAdSlotCandidate(slotId);
  const hasValidSlot = VALID_NUMERIC_SLOT_RE.test(candidateSlot);

  useEffect(() => {
    if (!hasValidSlot || pushedRef.current) return;
    const insEl = insRef.current;
    if (!insEl) return;
    if (insEl.getAttribute('data-adsbygoogle-status')) {
      pushedRef.current = true;
      return;
    }
    // Skip hidden responsive containers (e.g. lg:hidden on desktop) so AdSense never requests width=0
    if (insEl.offsetWidth <= 0) return;

    try {
      if (typeof window !== 'undefined') {
        window.adsbygoogle = window.adsbygoogle || [];
        window.adsbygoogle.push({});
        pushedRef.current = true;
      }
    } catch {
      // Ignore AdSense initialization errors in preview/ad-blocked environments
    }
  }, [hasValidSlot]);

  if (!hasValidSlot) {
    return null;
  }

  return (
    <aside
      aria-label={t.adLabel}
      className={`w-full my-3 px-3 py-2.5 bg-[var(--bg-surface)] border border-[var(--border-default)] rounded-xl text-center min-h-[120px] md:min-h-[112px] overflow-hidden flex flex-col items-center justify-center ${className}`}
    >
      {!hideLabel && (
        <span className="text-[11px] font-semibold uppercase tracking-widest text-[var(--text-muted)] mb-1 shrink-0">
          {t.adLabel}
        </span>
      )}
      <ins
        ref={insRef}
        className="adsbygoogle block w-full overflow-hidden"
        style={{ display: 'block', minHeight: '90px' }}
        data-ad-client="ca-pub-3600904217061779"
        data-ad-slot={candidateSlot}
        data-ad-format="auto"
        data-full-width-responsive="true"
      />
    </aside>
  );
}

export default AdSlot;
