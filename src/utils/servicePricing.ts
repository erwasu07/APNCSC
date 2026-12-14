import type { ServiceItem } from '../data/servicesMeta';

export interface ParsedCustomerPrice {
  raw: string;
  display: string;
  numericTotal: number | null;
  isMultiRate: boolean;
  isValid: boolean;
}

export interface ServicePricingBreakdown {
  finalCustomerPriceRaw: string;
  finalCustomerPriceDisplay: string;
  finalCustomerPriceNumeric: number | null;
  isMultiRate: boolean;
  officialFeeDisplay: string;
  fixedOfficialFeeRupees: number | null;
  derivedAssistanceFeeRupees: number | null;
  derivedAssistanceDisplay: string;
  isFreeOfficialPortal: boolean;
  isPrivateLocalService: boolean;
  feeLines: string[];
  summaryText: string;
  hasFinalPrice: boolean;
}

/**
 * Formats an integer rupee value with Indian grouping (e.g., 2699 -> "₹2,699").
 */
export function formatRupees(amount: number): string {
  const safe = Math.max(0, Math.round(amount));
  return `₹${safe.toLocaleString('en-IN')}`;
}

/**
 * Parses the CSV/service `price` column as a FINAL CUSTOMER PRICE (all-inclusive).
 * Never sums multiple rupee tokens (e.g., preserves "Black and white ₹5 | Colour ₹10" verbatim).
 */
export function parseFinalCustomerPrice(rawPrice?: string | null): ParsedCustomerPrice {
  const raw = String(rawPrice || '').trim();
  if (!raw || /\[VERIFY\]/i.test(raw) || /\bask us\b/i.test(raw)) {
    return {
      raw,
      display: '',
      numericTotal: null,
      isMultiRate: false,
      isValid: false,
    };
  }

  // Exact preservation for multi-tier print pricing (e.g. "Black and white ₹5 | Colour ₹10")
  if (raw.includes('|') || (/black\s*(?:and|&)\s*white/i.test(raw) && /colou?r/i.test(raw))) {
    return {
      raw,
      display: raw,
      numericTotal: null,
      isMultiRate: true,
      isValid: true,
    };
  }

  // Pure numeric CSV cell like "70", "99", "2699", "149.00"
  if (/^\d+(?:\.\d{1,2})?$/.test(raw)) {
    const val = Math.round(Number(raw));
    return {
      raw,
      display: formatRupees(val),
      numericTotal: val,
      isMultiRate: false,
      isValid: val >= 0,
    };
  }

  // Rupee-prefixed single total like "₹150", "₹2,699", "₹150 (Final Customer Price)"
  const singleMatch = raw.match(/₹\s*([\d,]+(?:\.\d{1,2})?)/);
  if (singleMatch && !/\+/.test(raw)) {
    const val = Math.round(Number(singleMatch[1].replace(/,/g, '')));
    if (Number.isFinite(val)) {
      return {
        raw,
        display: formatRupees(val),
        numericTotal: val,
        isMultiRate: false,
        isValid: true,
      };
    }
  }

  return {
    raw,
    display: raw,
    numericTotal: null,
    isMultiRate: false,
    isValid: Boolean(raw),
  };
}

/**
 * Extracts a single verified fixed government fee in rupees, or returns:
 * - 0 when official registration is explicitly ₹0 / Free / Not applicable (private local service)
 * - null when the official fee varies by category, jurisdiction, slab, or is unverified
 */
export function parseFixedOfficialFeeRupees(officialFee?: string | null): number | null {
  const s = String(officialFee || '').trim();
  if (!s || /\[VERIFY\]/i.test(s) || /\bask us\b/i.test(s)) return null;

  if (/not applicable to a private service/i.test(s) || /no government fee/i.test(s)) {
    return 0;
  }

  if (/^₹\s*0\b/i.test(s) || /\b₹\s*0\b/.test(s) || /^free\b/i.test(s) || /\bfree\s*\(₹\s*0\)/i.test(s)) {
    // Only treat as fixed ₹0 if it does not also cite another non-zero range/fee
    const otherAmounts = [...s.matchAll(/₹\s*([\d,]+)/g)]
      .map((m) => parseInt(m[1].replace(/,/g, ''), 10))
      .filter((n) => Number.isFinite(n) && n > 0);
    if (otherAmounts.length === 0) return 0;
  }

  // Variable or range-based official fees must NOT be collapsed into a fake single number
  if (
    /\b(varies|vary|variable|depends|as per|slab|range|additional|plus|separate|from\s*₹|to\s*₹|–|-)\b/i.test(s) &&
    !/including taxes/i.test(s)
  ) {
    const matches = [...s.matchAll(/₹\s*([\d,]+)/g)];
    if (matches.length !== 1 || /\b(varies|vary|variable|depends|as per|slab|from\s*₹)\b/i.test(s)) {
      return null;
    }
  }

  const allRupees = [...s.matchAll(/₹\s*([\d,]+)/g)]
    .map((m) => parseInt(m[1].replace(/,/g, ''), 10))
    .filter((n) => Number.isFinite(n));

  if (allRupees.length === 1) {
    return allRupees[0];
  }

  return null;
}

/**
 * Computes transparent customer pricing breakdown for any ServiceItem.
 * CRITICAL RULE: `price` / `totalCustomerPrice` is the FINAL CUSTOMER PRICE inclusive of
 * applicable government fees. Government fees are NEVER added a second time.
 */
export function computeServicePricingBreakdown(service: ServiceItem): ServicePricingBreakdown {
  const isPrivateLocalService =
    service.category === 'digital' ||
    /not applicable to a private service/i.test(service.officialFee || '') ||
    /csc dost local service/i.test(service.issuingAuthority || '');

  const parsedFinal = parseFinalCustomerPrice(service.totalCustomerPrice || service.price);
  const officialFeeRaw = String(service.officialFee || '').trim();
  const hasExplicitOfficialFee =
    Boolean(officialFeeRaw) && !/\[VERIFY\]/i.test(officialFeeRaw) && !/\bask us\b/i.test(officialFeeRaw);
  const fixedOfficialFeeRupees = hasExplicitOfficialFee ? parseFixedOfficialFeeRupees(officialFeeRaw) : null;

  const isFreeOfficialPortal =
    Boolean(service.isFreeOfficialPortal) ||
    (!isPrivateLocalService && fixedOfficialFeeRupees === 0);

  let derivedAssistanceFeeRupees: number | null = null;
  if (
    !parsedFinal.isMultiRate &&
    parsedFinal.numericTotal !== null &&
    fixedOfficialFeeRupees !== null &&
    parsedFinal.numericTotal >= fixedOfficialFeeRupees
  ) {
    derivedAssistanceFeeRupees = parsedFinal.numericTotal - fixedOfficialFeeRupees;
  }

  const officialFeeDisplay = isPrivateLocalService
    ? 'Not applicable (private CSC Dost counter service)'
    : hasExplicitOfficialFee
      ? officialFeeRaw
      : 'Varies by authority / verify current official schedule before payment';

  let derivedAssistanceDisplay = '';
  if (parsedFinal.isMultiRate) {
    derivedAssistanceDisplay = parsedFinal.display;
  } else if (isPrivateLocalService && parsedFinal.display) {
    derivedAssistanceDisplay = `${parsedFinal.display} (CSC Dost private service charge)`;
  } else if (derivedAssistanceFeeRupees !== null && parsedFinal.display) {
    if (isFreeOfficialPortal) {
      derivedAssistanceDisplay = `${formatRupees(derivedAssistanceFeeRupees)} optional independent filing assistance (official self-service portal is ₹0)`;
    } else {
      derivedAssistanceDisplay = `${formatRupees(derivedAssistanceFeeRupees)} (included in ${parsedFinal.display} final customer price)`;
    }
  } else if (parsedFinal.display) {
    derivedAssistanceDisplay = `Included within ${parsedFinal.display} final customer price (government fees are not added twice)`;
  } else if (service.cscCharge && !/\[VERIFY\]/i.test(service.cscCharge)) {
    derivedAssistanceDisplay = service.cscCharge.trim();
  }

  const feeLines: string[] = [];
  if (parsedFinal.isMultiRate) {
    feeLines.push(`Final Customer Rates: ${parsedFinal.display}`);
    feeLines.push('Official Government Fee: Not applicable (private local service)');
  } else if (parsedFinal.display) {
    if (isPrivateLocalService) {
      feeLines.push(`Final Customer Price: ${parsedFinal.display}`);
      feeLines.push('Official Government Fee: Not applicable (private CSC Dost local service)');
    } else if (isFreeOfficialPortal) {
      feeLines.push(`Final Customer Price: ${parsedFinal.display} (Optional Assisted Filing)`);
      feeLines.push(`Official Government Fee: ${officialFeeDisplay}`);
      if (derivedAssistanceFeeRupees !== null) {
        feeLines.push(`CSC Dost Assistance Charge: ${formatRupees(derivedAssistanceFeeRupees)} (total payable: ${parsedFinal.display})`);
      }
    } else if (fixedOfficialFeeRupees !== null && derivedAssistanceFeeRupees !== null) {
      feeLines.push(`Final Customer Price (All-Inclusive): ${parsedFinal.display}`);
      feeLines.push(`Official Government Fee (Included): ${officialFeeDisplay}`);
      feeLines.push(`CSC Dost Assistance Share (Included): ${formatRupees(derivedAssistanceFeeRupees)}`);
    } else {
      feeLines.push(`Final Customer Price (All-Inclusive): ${parsedFinal.display}`);
      feeLines.push(`Official Government Fee: ${officialFeeDisplay}`);
    }
  } else if (hasExplicitOfficialFee) {
    feeLines.push(`Official Government Fee: ${officialFeeDisplay}`);
  }

  const summaryText = parsedFinal.isMultiRate
    ? parsedFinal.display
    : parsedFinal.display
      ? isPrivateLocalService
        ? `${parsedFinal.display} (Final Customer Price)`
        : isFreeOfficialPortal
          ? `${parsedFinal.display} Total (Official Portal ₹0)`
          : `${parsedFinal.display} (Final Price incl. Govt Fee)`
      : officialFeeDisplay;

  return {
    finalCustomerPriceRaw: parsedFinal.raw,
    finalCustomerPriceDisplay: parsedFinal.display,
    finalCustomerPriceNumeric: parsedFinal.numericTotal,
    isMultiRate: parsedFinal.isMultiRate,
    officialFeeDisplay,
    fixedOfficialFeeRupees,
    derivedAssistanceFeeRupees,
    derivedAssistanceDisplay,
    isFreeOfficialPortal,
    isPrivateLocalService,
    feeLines,
    summaryText,
    hasFinalPrice: parsedFinal.isValid,
  };
}
