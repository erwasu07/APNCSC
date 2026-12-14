import type { ServiceItem } from './servicesMeta';
import { CORE_SERVICE_ENRICHMENTS, type ServiceEnrichmentPatch } from './serviceEnrichmentsCore';
import { JK_REVENUE_SERVICE_ENRICHMENTS } from './serviceEnrichmentsJkRevenue';
import { SERVICE_CSV_PRICES_AND_COMPLIANCE } from './serviceCsvPricesAndCompliance';
import { computeServicePricingBreakdown } from '../utils/servicePricing';

export const ALL_SERVICE_ENRICHMENTS: Record<string, ServiceEnrichmentPatch> = {
  ...CORE_SERVICE_ENRICHMENTS,
  ...JK_REVENUE_SERVICE_ENRICHMENTS,
};

/**
 * Merges verified, plain-English enrichments AND authoritative CSV final customer prices /
 * compliance flags onto base ServiceItem records without altering any service ID, URL slug,
 * or auto-approving live indexing.
 */
export function applyServiceEnrichments(baseServices: ServiceItem[]): ServiceItem[] {
  return baseServices.map((svc) => {
    const patch = ALL_SERVICE_ENRICHMENTS[svc.id];
    const csvPatch = SERVICE_CSV_PRICES_AND_COMPLIANCE[svc.id];

    let merged: ServiceItem = {
      ...svc,
      ...(patch || {}),
      id: svc.id,
      name: svc.name,
      category: svc.category,
      // Never auto-approve live indexing without explicit admin review
      indexingApproved: svc.indexingApproved === true ? true : false,
    };

    if (csvPatch) {
      const mergedFaqs = [
        ...(Array.isArray(merged.faqs) ? merged.faqs : []),
        ...(Array.isArray(csvPatch.extraFaqs) ? csvPatch.extraFaqs : []),
      ];
      const mergedInstructions = [
        ...(Array.isArray(merged.importantInstructions) ? merged.importantInstructions : []),
        ...(csvPatch.extraInstruction ? [csvPatch.extraInstruction] : []),
      ];

      merged = {
        ...merged,
        name: csvPatch.name !== undefined ? csvPatch.name : merged.name,
        description: csvPatch.description !== undefined ? csvPatch.description : merged.description,
        price: csvPatch.price,
        totalCustomerPrice: csvPatch.totalCustomerPrice,
        officialFee: csvPatch.officialFee !== undefined ? csvPatch.officialFee : merged.officialFee,
        cscCharge: csvPatch.cscCharge !== undefined ? csvPatch.cscCharge : merged.cscCharge,
        estimatedTime: csvPatch.estimatedTime !== undefined ? csvPatch.estimatedTime : merged.estimatedTime,
        officialUrl: csvPatch.officialUrl !== undefined ? csvPatch.officialUrl : merged.officialUrl,
        isFreeOfficialPortal: csvPatch.isFreeOfficialPortal ?? merged.isFreeOfficialPortal,
        complianceReviewRequired: csvPatch.complianceReviewRequired ?? false,
        complianceNote: csvPatch.complianceNote,
        officialVerificationPending: csvPatch.officialVerificationPending ?? false,
        officialVerificationNote: csvPatch.officialVerificationNote,
        checkoutBlocked: csvPatch.checkoutBlocked ?? false,
        checkoutBlockReason: csvPatch.checkoutBlockReason,
        priceConflictNote: csvPatch.priceConflictNote,
        evidenceSource: csvPatch.evidenceSource !== undefined ? csvPatch.evidenceSource : merged.evidenceSource,
        howCscDostAssists: csvPatch.howCscDostAssists,
        faqs: mergedFaqs,
        importantInstructions: mergedInstructions,
        requiresManualFeeVerification: Boolean(csvPatch.officialVerificationPending),
      };

      const pricing = computeServicePricingBreakdown(merged);
      merged.feeLines = pricing.feeLines;
      if (!csvPatch.cscCharge && pricing.derivedAssistanceDisplay) {
        merged.cscCharge = pricing.derivedAssistanceDisplay;
      }
      if (merged.complianceReviewRequired || merged.officialVerificationPending) {
        merged.robotsNoindex = true;
        merged.indexingApproved = false;
        // Never invent or display a verified date for unresolved compliance/variable-fee services
        merged.lastVerifiedDate = '';
      } else if (csvPatch.lastVerifiedDate !== undefined) {
        merged.lastVerifiedDate = csvPatch.lastVerifiedDate;
      }
    }

    return merged;
  });
}
