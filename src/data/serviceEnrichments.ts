import type { ServiceItem } from './servicesMeta';
import { CORE_SERVICE_ENRICHMENTS, type ServiceEnrichmentPatch } from './serviceEnrichmentsCore';
import { JK_REVENUE_SERVICE_ENRICHMENTS } from './serviceEnrichmentsJkRevenue';

export const ALL_SERVICE_ENRICHMENTS: Record<string, ServiceEnrichmentPatch> = {
  ...CORE_SERVICE_ENRICHMENTS,
  ...JK_REVENUE_SERVICE_ENRICHMENTS,
};

/**
 * Merges verified, plain-English enrichments onto base ServiceItem records
 * without altering any service ID, URL slug, or live indexing approval flags.
 */
export function applyServiceEnrichments(baseServices: ServiceItem[]): ServiceItem[] {
  return baseServices.map((svc) => {
    const patch = ALL_SERVICE_ENRICHMENTS[svc.id];
    if (!patch) return svc;
    return {
      ...svc,
      ...patch,
      id: svc.id,
      name: svc.name,
      category: svc.category,
      // Never auto-approve live indexing without explicit admin review
      indexingApproved: svc.indexingApproved === true ? true : false,
    };
  });
}
