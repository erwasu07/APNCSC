import { PDFDocument, StandardFonts, rgb } from 'pdf-lib';

export interface ReceiptEligibleTransaction {
  txnid: string;
  appId?: string;
  tokenId?: string;
  customerName?: string;
  customerPhone?: string;
  serviceName?: string;
  totalAmount?: number;
  status?: string;
  payuEnv?: string;
  payuMihpayid?: string;
  bankRefNum?: string;
  paymentMode?: string;
  hashVerified?: boolean;
  apiVerified?: boolean;
  liveCaptured?: boolean;
  qrToken?: string;
  paidAt?: string;
  updatedAt?: string;
  createdAt?: string;
}

export function isLiveCaptureEnv(envVal?: string): boolean {
  const env = String(envVal || '').trim().toLowerCase();
  return env === 'production' || env === 'prod' || env === 'live';
}

export function isTransactionEligibleForPaidReceipt(txn: ReceiptEligibleTransaction | null | undefined): {
  eligible: boolean;
  reason?: string;
} {
  if (!txn) {
    return { eligible: false, reason: 'Transaction record not found.' };
  }
  if (String(txn.status || '').toLowerCase() !== 'paid') {
    return {
      eligible: false,
      reason: `Receipt PDF is blocked until payment status is paid (current: ${txn.status || 'unknown'}).`,
    };
  }
  if (!txn.apiVerified) {
    return {
      eligible: false,
      reason: 'Receipt PDF requires PayU API capture verification.',
    };
  }
  if (!txn.liveCaptured || !isLiveCaptureEnv(txn.payuEnv)) {
    return {
      eligible: false,
      reason: 'Sandbox/test captures cannot issue official paid customer receipts.',
    };
  }
  return { eligible: true };
}

/**
 * Standard Helvetica WinAnsi font only supports Latin-1 / ASCII safely.
 * Substitute non-Latin-1 characters cleanly so pdf-lib never throws encoding errors.
 */
export function sanitizeWinAnsiText(input: unknown, fallback = 'N/A'): string {
  const raw = String(input ?? '').trim();
  if (!raw) return fallback;
  const replaced = raw
    .replace(/₹/g, 'INR ')
    .replace(/[\u2018\u2019]/g, "'")
    .replace(/[\u201C\u201D]/g, '"')
    .replace(/[\u2013\u2014]/g, '-')
    .replace(/[^\x20-\x7E\xA0-\xFF]/g, '?')
    .replace(/\s+/g, ' ')
    .trim();
  return replaced || fallback;
}

export async function generatePayUReceiptPdfBuffer(
  txn: ReceiptEligibleTransaction,
  qrLookupUrl: string
): Promise<Buffer> {
  const eligibility = isTransactionEligibleForPaidReceipt(txn);
  if (!eligibility.eligible) {
    throw new Error(eligibility.reason || 'Transaction is not eligible for receipt generation.');
  }

  const pdfDoc = await PDFDocument.create();
  const page = pdfDoc.addPage([595.28, 841.89]); // A4 portrait
  const fontBold = await pdfDoc.embedFont(StandardFonts.HelveticaBold);
  const fontRegular = await pdfDoc.embedFont(StandardFonts.Helvetica);

  const navy = rgb(0.063, 0.102, 0.212); // #101A36
  const cobalt = rgb(0.141, 0.333, 0.902); // #2455E6
  const slate = rgb(0.35, 0.4, 0.48);
  const darkText = rgb(0.08, 0.1, 0.15);
  const green = rgb(0.086, 0.639, 0.29);
  const border = rgb(0.86, 0.89, 0.93);

  const margin = 48;
  const contentWidth = 595.28 - margin * 2;

  // Header band
  page.drawRectangle({
    x: 0,
    y: 742,
    width: 595.28,
    height: 100,
    color: navy,
  });

  page.drawText('CSC DOST', {
    x: margin,
    y: 800,
    size: 20,
    font: fontBold,
    color: rgb(1, 1, 1),
  });

  page.drawText('VERIFIED PAYMENT RECEIPT', {
    x: margin,
    y: 778,
    size: 11,
    font: fontBold,
    color: rgb(0.96, 0.62, 0.04),
  });

  page.drawText('Independent Citizen Assistance Portal · cscdost.com', {
    x: margin,
    y: 758,
    size: 9,
    font: fontRegular,
    color: rgb(0.82, 0.86, 0.92),
  });

  // Live capture badge on right
  page.drawRectangle({
    x: 395,
    y: 776,
    width: 152,
    height: 26,
    color: green,
  });
  page.drawText('LIVE CAPTURE VERIFIED', {
    x: 407,
    y: 785,
    size: 9.5,
    font: fontBold,
    color: rgb(1, 1, 1),
  });

  let y = 708;
  const rows: Array<[string, string]> = [
    ['Application Reference', sanitizeWinAnsiText(txn.appId || txn.tokenId)],
    ['Transaction ID (txnid)', sanitizeWinAnsiText(txn.txnid)],
    ['PayU Reference (mihpayid)', sanitizeWinAnsiText(txn.payuMihpayid)],
    ['Bank Reference Number', sanitizeWinAnsiText(txn.bankRefNum)],
    ['Payment Mode', sanitizeWinAnsiText(txn.paymentMode || 'ONLINE')],
    ['Customer Name', sanitizeWinAnsiText(txn.customerName)],
    ['Customer Mobile', sanitizeWinAnsiText(txn.customerPhone)],
    ['Service Selected', sanitizeWinAnsiText(txn.serviceName)],
    ['Amount Captured', `INR ${Number(txn.totalAmount || 0).toFixed(2)}`],
    ['Capture Timestamp', sanitizeWinAnsiText(txn.paidAt || txn.updatedAt || txn.createdAt)],
    ['Verification Status', 'Paid · Live Gateway Capture Verified'],
  ];

  page.drawText('Payment & Order Details', {
    x: margin,
    y,
    size: 13,
    font: fontBold,
    color: navy,
  });
  y -= 14;

  for (const [label, value] of rows) {
    y -= 28;
    page.drawLine({
      start: { x: margin, y: y + 20 },
      end: { x: margin + contentWidth, y: y + 20 },
      thickness: 0.7,
      color: border,
    });
    page.drawText(label, {
      x: margin + 4,
      y: y + 4,
      size: 10,
      font: fontBold,
      color: slate,
    });
    const clippedValue = value.length > 56 ? `${value.slice(0, 53)}...` : value;
    page.drawText(clippedValue, {
      x: 230,
      y: y + 4,
      size: 10,
      font: fontRegular,
      color: darkText,
    });
  }

  y -= 32;
  page.drawLine({
    start: { x: margin, y: y + 18 },
    end: { x: margin + contentWidth, y: y + 18 },
    thickness: 0.7,
    color: border,
  });

  if (qrLookupUrl) {
    page.drawText('Opaque Verification Reference:', {
      x: margin,
      y,
      size: 9.5,
      font: fontBold,
      color: cobalt,
    });
    y -= 14;
    page.drawText(sanitizeWinAnsiText(qrLookupUrl), {
      x: margin,
      y,
      size: 8.5,
      font: fontRegular,
      color: slate,
    });
  }

  // Disclaimer footer
  page.drawLine({
    start: { x: margin, y: 84 },
    end: { x: margin + contentWidth, y: 84 },
    thickness: 0.7,
    color: border,
  });
  page.drawText(
    'Note: Gateway capture confirms CSC DOST payment receipt; final bank settlement follows merchant schedule.',
    {
      x: margin,
      y: 66,
      size: 8.5,
      font: fontRegular,
      color: slate,
    }
  );
  page.drawText(
    'CSC DOST (Authorised CSC VLE ID 212515670018, Qazigund, Anantnag J&K) is an independent citizen portal.',
    {
      x: margin,
      y: 52,
      size: 8.5,
      font: fontRegular,
      color: slate,
    }
  );

  const bytes = await pdfDoc.save();
  return Buffer.from(bytes);
}
