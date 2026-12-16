import React, { useEffect, useState } from 'react';
import {
  ArrowLeft,
  CheckCircle2,
  AlertTriangle,
  XCircle,
  Clock,
  RefreshCw,
  Printer,
  Download,
  ShieldCheck,
  Search,
} from 'lucide-react';

interface VerifiedReceiptPayload {
  valid: boolean;
  error?: string;
  txnid?: string;
  appId?: string;
  maskedName?: string;
  serviceName?: string;
  amount?: number;
  status?: string;
  rawGatewayStatus?: string;
  paymentMode?: string;
  payuMihpayid?: string;
  bankRefNum?: string;
  apiVerified?: boolean;
  liveCaptured?: boolean;
  payuEnv?: string;
  paidAt?: string | null;
  verifiedAt?: string;
  settlementNote?: string;
}

interface ReceiptVerificationViewProps {
  token: string;
  onBack: () => void;
  onTrackApplication?: (appId: string) => void;
}

function formatIstTime(iso?: string | null): string {
  if (!iso) return 'Not recorded';
  const dt = new Date(iso);
  if (Number.isNaN(dt.getTime())) return String(iso);
  return (
    dt.toLocaleString('en-IN', {
      timeZone: 'Asia/Kolkata',
      day: '2-digit',
      month: 'short',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
      hour12: true,
    }) + ' IST'
  );
}

export default function ReceiptVerificationView({
  token,
  onBack,
  onTrackApplication,
}: ReceiptVerificationViewProps) {
  const [data, setData] = useState<VerifiedReceiptPayload | null>(null);
  const [loading, setLoading] = useState<boolean>(true);
  const [refreshTick, setRefreshTick] = useState<number>(0);

  useEffect(() => {
    const cleanToken = String(token || '').trim();
    if (!cleanToken) {
      setData({ valid: false, error: 'Missing receipt verification token.' });
      setLoading(false);
      return;
    }

    let active = true;
    setLoading(true);
    fetch(`/api/payu/qr/${encodeURIComponent(cleanToken)}?format=json`, {
      headers: { Accept: 'application/json' },
      cache: 'no-store',
    })
      .then(async (res) => {
        const json = await res.json().catch(() => null);
        if (!active) return;
        if (!json) {
          setData({ valid: false, error: 'Unable to parse receipt verification response.' });
          return;
        }
        setData(json);
      })
      .catch(() => {
        if (!active) return;
        setData({ valid: false, error: 'Network error while verifying receipt reference.' });
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
    };
  }, [token, refreshTick]);

  const statusLower = String(data?.status || '').toLowerCase();
  const isVerifiedLivePaid =
    Boolean(data?.valid) && statusLower === 'paid' && Boolean(data?.apiVerified) && Boolean(data?.liveCaptured);
  const isTestOrUnverifiedPaid = Boolean(data?.valid) && statusLower === 'paid' && !isVerifiedLivePaid;
  const isRefunded = statusLower === 'refunded' || statusLower === 'partially_refunded';
  const isPending =
    statusLower === 'pending' ||
    statusLower === 'initiated' ||
    statusLower === 'authorized' ||
    statusLower === 'verification_required';

  const statusMeta = !data?.valid
    ? {
        badge: 'Invalid / Not Found',
        title: 'Receipt Reference Not Verified',
        toneClass: 'bg-red-50 border-red-200 text-red-900',
        pillClass: 'bg-red-100 text-red-800',
        Icon: XCircle,
        iconColor: 'text-red-600',
      }
    : isVerifiedLivePaid
    ? {
        badge: 'Verified Paid Receipt',
        title: 'Authentic Live Payment Capture Confirmed',
        toneClass: 'bg-emerald-50 border-emerald-200 text-emerald-950',
        pillClass: 'bg-emerald-100 text-emerald-800',
        Icon: CheckCircle2,
        iconColor: 'text-emerald-600',
      }
    : isTestOrUnverifiedPaid
    ? {
        badge: 'Test / Unverified Capture',
        title: 'Payment Recorded Without Live Gateway Capture',
        toneClass: 'bg-amber-50 border-amber-200 text-amber-950',
        pillClass: 'bg-amber-100 text-amber-800',
        Icon: AlertTriangle,
        iconColor: 'text-amber-600',
      }
    : isRefunded
    ? {
        badge: statusLower === 'partially_refunded' ? 'Partially Refunded' : 'Refunded',
        title: 'Payment Refunded / Reversed',
        toneClass: 'bg-purple-50 border-purple-200 text-purple-950',
        pillClass: 'bg-purple-100 text-purple-800',
        Icon: AlertTriangle,
        iconColor: 'text-purple-600',
      }
    : isPending
    ? {
        badge: 'Pending Capture',
        title: 'Payment Is Still Pending Confirmation',
        toneClass: 'bg-blue-50 border-blue-200 text-blue-950',
        pillClass: 'bg-blue-100 text-blue-800',
        Icon: Clock,
        iconColor: 'text-blue-600',
      }
    : {
        badge: data.status ? data.status.replace(/_/g, ' ').toUpperCase() : 'Not Captured',
        title: 'Payment Not Captured',
        toneClass: 'bg-red-50 border-red-200 text-red-950',
        pillClass: 'bg-red-100 text-red-800',
        Icon: XCircle,
        iconColor: 'text-red-600',
      };

  const StatusIcon = statusMeta.Icon;

  return (
    <div className="min-h-screen bg-[#F6F8FC] text-[#101828] font-sans w-full">
      <header className="w-full bg-white border-b border-[#E4E7EC] print:hidden">
        <div className="max-w-2xl mx-auto px-4 py-3 flex items-center justify-between gap-3">
          <button
            type="button"
            onClick={onBack}
            className="flex items-center gap-2.5 min-w-0 text-left cursor-pointer rounded-lg focus:outline-none focus-visible:ring-2 focus-visible:ring-[#175CD3]"
          >
            <img
              src="/favicon.svg"
              alt="CSC DOST Emblem"
              width={32}
              height={32}
              className="w-8 h-8 rounded-lg shrink-0 object-contain"
            />
            <div className="min-w-0">
              <span className="text-sm sm:text-base font-extrabold tracking-tight text-[#0B1F3A] block leading-none">
                CSC <span className="text-[#175CD3]">DOST</span>
              </span>
              <span className="text-[11px] text-[#475467] block mt-0.5 truncate">
                Receipt Verification Desk
              </span>
            </div>
          </button>

          <button
            type="button"
            onClick={onBack}
            className="inline-flex items-center gap-1.5 min-h-[44px] px-3.5 py-2 bg-white hover:bg-[#F6F8FC] text-[#101828] border border-[#E4E7EC] text-xs sm:text-sm font-semibold rounded-lg transition-colors cursor-pointer"
          >
            <ArrowLeft className="w-4 h-4 text-[#475467]" aria-hidden="true" />
            <span>Back to Portal</span>
          </button>
        </div>
      </header>

      <main className="max-w-2xl mx-auto px-4 py-6 sm:py-8 space-y-5">
        <div className="bg-white border border-[#E4E7EC] rounded-2xl shadow-sm overflow-hidden">
          <div className="bg-[#0B1F3A] text-white px-5 py-4 flex items-center justify-between gap-3">
            <div>
              <p className="text-[11px] uppercase tracking-wider font-semibold text-blue-200">
                CSC DOST • Payment Verification
              </p>
              <h1 className="text-lg sm:text-xl font-bold mt-0.5">
                Public Receipt Authenticity Check
              </h1>
            </div>
            <ShieldCheck className="w-7 h-7 text-emerald-400 shrink-0" aria-hidden="true" />
          </div>

          {loading ? (
            <div className="p-8 flex flex-col items-center justify-center text-center gap-3">
              <RefreshCw className="w-6 h-6 text-[#175CD3] animate-spin" aria-hidden="true" />
              <p className="text-sm font-medium text-[#475467]">
                Checking live receipt record against CSC DOST database...
              </p>
            </div>
          ) : (
            <div className="p-5 sm:p-6 space-y-5">
              <div className={`p-4 rounded-xl border flex items-start gap-3 ${statusMeta.toneClass}`}>
                <StatusIcon className={`w-5 h-5 shrink-0 mt-0.5 ${statusMeta.iconColor}`} aria-hidden="true" />
                <div className="min-w-0 flex-1 space-y-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className={`px-2.5 py-0.5 rounded-full text-xs font-bold ${statusMeta.pillClass}`}>
                      {statusMeta.badge}
                    </span>
                    {data?.payuEnv && data.valid && (
                      <span className="text-[11px] font-mono uppercase opacity-75">
                        Gateway: {data.payuEnv}
                      </span>
                    )}
                  </div>
                  <h2 className="text-sm sm:text-base font-bold">{statusMeta.title}</h2>
                  {!data?.valid && (
                    <p className="text-xs leading-relaxed">
                      {data?.error || 'No matching payment receipt reference was found for this QR code.'}
                    </p>
                  )}
                </div>
              </div>

              {data?.valid && (
                <dl className="divide-y divide-[#E4E7EC] border-t border-b border-[#E4E7EC] text-sm">
                  {data.maskedName && (
                    <div className="py-3 flex flex-col sm:flex-row sm:items-center justify-between gap-1">
                      <dt className="text-[#475467] font-medium">Applicant (Masked)</dt>
                      <dd className="font-semibold text-[#101828] sm:text-right">{data.maskedName}</dd>
                    </div>
                  )}
                  <div className="py-3 flex flex-col sm:flex-row sm:items-center justify-between gap-1">
                    <dt className="text-[#475467] font-medium">Application Reference</dt>
                    <dd className="font-mono font-bold text-[#101828] sm:text-right">{data.appId || 'N/A'}</dd>
                  </div>
                  <div className="py-3 flex flex-col sm:flex-row sm:items-center justify-between gap-1">
                    <dt className="text-[#475467] font-medium">Service</dt>
                    <dd className="font-semibold text-[#101828] sm:text-right">{data.serviceName || 'CSC Service'}</dd>
                  </div>
                  <div className="py-3 flex flex-col sm:flex-row sm:items-center justify-between gap-1">
                    <dt className="text-[#475467] font-medium">Amount</dt>
                    <dd className="font-mono font-bold text-base text-[#101828] sm:text-right tabular-nums">
                      ₹{Number(data.amount || 0).toFixed(2)}
                    </dd>
                  </div>
                  {data.paymentMode && (
                    <div className="py-3 flex flex-col sm:flex-row sm:items-center justify-between gap-1">
                      <dt className="text-[#475467] font-medium">Payment Method</dt>
                      <dd className="font-medium text-[#101828] sm:text-right">{data.paymentMode}</dd>
                    </div>
                  )}
                  <div className="py-3 flex flex-col sm:flex-row sm:items-center justify-between gap-1">
                    <dt className="text-[#475467] font-medium">Transaction Reference</dt>
                    <dd className="font-mono text-xs text-[#101828] sm:text-right break-all">{data.txnid || 'N/A'}</dd>
                  </div>
                  {data.payuMihpayid && (
                    <div className="py-3 flex flex-col sm:flex-row sm:items-center justify-between gap-1">
                      <dt className="text-[#475467] font-medium">PayU Reference (mihpayid)</dt>
                      <dd className="font-mono text-xs text-[#101828] sm:text-right">{data.payuMihpayid}</dd>
                    </div>
                  )}
                  <div className="py-3 flex flex-col sm:flex-row sm:items-center justify-between gap-1">
                    <dt className="text-[#475467] font-medium">Payment Timestamp</dt>
                    <dd className="font-mono text-xs text-[#475467] sm:text-right">{formatIstTime(data.paidAt)}</dd>
                  </div>
                </dl>
              )}

              <div className="p-3.5 rounded-xl bg-[#F6F8FC] border border-[#E4E7EC] text-xs text-[#475467] leading-relaxed space-y-1">
                <p className="font-semibold text-[#101828]">Verification & Privacy Notice</p>
                <p>
                  {data?.settlementNote ||
                    'Gateway capture confirms CSC DOST payment receipt; final bank settlement follows merchant schedule.'}
                </p>
                <p>
                  For citizen privacy, mobile numbers, emails, and documents are hidden on public QR verification pages. CSC DOST (VLE ID 212515670018, Qazigund, Anantnag J&amp;K) is an independent citizen facilitation desk.
                </p>
              </div>

              <div className="flex flex-wrap items-center gap-2.5 pt-1 print:hidden">
                <button
                  type="button"
                  onClick={() => setRefreshTick((t) => t + 1)}
                  className="inline-flex items-center gap-1.5 min-h-[44px] px-4 py-2 bg-white hover:bg-[#F6F8FC] text-[#101828] border border-[#E4E7EC] rounded-lg text-xs font-semibold cursor-pointer"
                >
                  <RefreshCw className="w-4 h-4 text-[#175CD3]" aria-hidden="true" />
                  <span>Recheck Live Status</span>
                </button>

                <button
                  type="button"
                  onClick={() => window.print()}
                  className="inline-flex items-center gap-1.5 min-h-[44px] px-4 py-2 bg-white hover:bg-[#F6F8FC] text-[#101828] border border-[#E4E7EC] rounded-lg text-xs font-semibold cursor-pointer"
                >
                  <Printer className="w-4 h-4 text-[#475467]" aria-hidden="true" />
                  <span>Print Verification</span>
                </button>

                {isVerifiedLivePaid && data?.txnid && (
                  <a
                    href={`/api/payu/receipt/${encodeURIComponent(data.txnid)}`}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1.5 min-h-[44px] px-4 py-2 bg-[#16A34A] hover:bg-[#15803D] text-white rounded-lg text-xs font-bold"
                  >
                    <Download className="w-4 h-4" aria-hidden="true" />
                    <span>Download Paid PDF</span>
                  </a>
                )}

                {data?.appId && onTrackApplication && (
                  <button
                    type="button"
                    onClick={() => onTrackApplication(data.appId!)}
                    className="inline-flex items-center gap-1.5 min-h-[44px] px-4 py-2 bg-[#175CD3] hover:bg-[#144CB3] text-white rounded-lg text-xs font-bold cursor-pointer"
                  >
                    <Search className="w-4 h-4" aria-hidden="true" />
                    <span>Track Application</span>
                  </button>
                )}
              </div>
            </div>
          )}
        </div>
      </main>
    </div>
  );
}
