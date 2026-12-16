import React, { useEffect, useMemo, useState } from 'react';
import {
  AlertTriangle,
  CheckCircle2,
  Download,
  ExternalLink,
  FileSearch,
  Printer,
  Radio,
  RefreshCw,
  Search,
  ShieldCheck,
  X,
} from 'lucide-react';
import QRCode from 'qrcode';

interface PayUTransactionRecord {
  txnid: string;
  tokenId?: string;
  appId?: string;
  customerName?: string;
  phone?: string;
  serviceName?: string;
  paymentMethod?: string;
  paymentMode?: string;
  totalAmount?: number;
  status?: string;
  rawGatewayStatus?: string;
  mihpayid?: string;
  payuMihpayid?: string;
  bankRefNum?: string;
  payuEnv?: string;
  apiVerified?: boolean;
  hashVerified?: boolean;
  liveCaptured?: boolean;
  qrToken?: string;
  remoteSyncWarning?: boolean;
  remoteSyncError?: string;
  offlineReceiptNo?: string;
  offlineCollectedBy?: string;
  errorMessage?: string;
  createdAt?: string;
  updatedAt?: string;
  paidAt?: string;
}

interface ReconciliationAnomaly {
  type:
    | 'missing_txnid'
    | 'paid_txn_pending_app'
    | 'duplicate_attempts'
    | 'amount_mismatch'
    | 'unverified_paid'
    | 'missing_receipt'
    | 'sync_warning';
  severity: 'high' | 'medium' | 'low';
  appId: string;
  txnid: string;
  amount: number;
  status: string;
  detail: string;
}

interface ReconciliationPreviewData {
  generatedAt: string;
  totalTransactions: number;
  totalAppointments: number;
  anomalyCount: number;
  countsByType: Record<string, number>;
  anomalies: ReconciliationAnomaly[];
}

type StatusFilter =
  | 'all'
  | 'paid'
  | 'initiated'
  | 'pending'
  | 'authorized'
  | 'failed'
  | 'cancelled'
  | 'flagged'
  | 'refunded'
  | 'sync_warning';

interface AdminPayuTransactionsTabProps {
  adminToken?: string;
}

function formatIst(iso?: string): string {
  if (!iso) return 'Timestamp unavailable';
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return String(iso);
  return (
    d.toLocaleString('en-IN', {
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

function csvSafeCell(v: unknown): string {
  const raw = String(v ?? '').replace(/\r?\n/g, ' ').trim();
  const safe = /^[=+\-@\t\r]/.test(raw) ? `'${raw}` : raw;
  return `"${safe.replace(/"/g, '""')}"`;
}

export default function AdminPayuTransactionsTab({ adminToken }: AdminPayuTransactionsTabProps) {
  const [transactions, setTransactions] = useState<PayUTransactionRecord[]>([]);
  const [loading, setLoading] = useState<boolean>(true);
  const [error, setError] = useState<string | null>(null);
  const [searchQuery, setSearchQuery] = useState<string>('');
  const [statusFilter, setStatusFilter] = useState<StatusFilter>('all');
  const [recheckingTxnId, setRecheckingTxnId] = useState<string | null>(null);
  const [actionMessage, setActionMessage] = useState<{ type: 'success' | 'error'; text: string } | null>(null);
  const [lastRefreshedAt, setLastRefreshedAt] = useState<string>('');
  const [sseConnected, setSseConnected] = useState<boolean>(false);

  // Historical Reconciliation Preview (read-only)
  const [showReconciliation, setShowReconciliation] = useState<boolean>(false);
  const [reconcileLoading, setReconcileLoading] = useState<boolean>(false);
  const [reconcileData, setReconcileData] = useState<ReconciliationPreviewData | null>(null);

  // Selected Transaction A4 Receipt Preview Modal
  const [previewTxn, setPreviewTxn] = useState<PayUTransactionRecord | null>(null);
  const [previewQrDataUrl, setPreviewQrDataUrl] = useState<string>('');

  const getToken = () =>
    adminToken ||
    (typeof window !== 'undefined' ? window.sessionStorage.getItem('csc_admin_token') || '' : '');

  const getAuthHeaders = (includeJson = false): Record<string, string> => {
    const token = getToken();
    const headers: Record<string, string> = {};
    if (token) {
      headers.Authorization = `Bearer ${token}`;
      headers['x-admin-token'] = token;
    }
    if (includeJson) {
      headers['Content-Type'] = 'application/json';
    }
    return headers;
  };

  const fetchTransactions = async (silent = false) => {
    if (!silent) setLoading(true);
    try {
      const res = await fetch('/api/payu/transactions', {
        cache: 'no-store',
        headers: getAuthHeaders(),
      });
      const data = await res.json();
      if (!res.ok || !data?.success) {
        throw new Error(data?.error || `HTTP ${res.status}`);
      }
      setTransactions(Array.isArray(data.transactions) ? data.transactions : []);
      setError(null);
      setLastRefreshedAt(new Date().toLocaleTimeString('en-IN'));
    } catch (err: any) {
      if (!silent) {
        setError(err?.message || 'Unable to load payment transactions.');
      }
    } finally {
      if (!silent) setLoading(false);
    }
  };

  const loadReconciliationPreview = async () => {
    setReconcileLoading(true);
    try {
      const res = await fetch('/api/payu/reconciliation-preview', {
        cache: 'no-store',
        headers: getAuthHeaders(),
      });
      const data = await res.json();
      if (!res.ok || !data?.success) {
        throw new Error(data?.error || `HTTP ${res.status}`);
      }
      setReconcileData(data);
      setShowReconciliation(true);
    } catch (err: any) {
      setActionMessage({
        type: 'error',
        text: err?.message || 'Unable to load historical reconciliation preview.',
      });
    } finally {
      setReconcileLoading(false);
    }
  };

  useEffect(() => {
    fetchTransactions(false);

    let sse: EventSource | null = null;
    try {
      const token = getToken();
      if (token) {
        sse = new EventSource(`/api/realtime/stream?adminToken=${encodeURIComponent(token)}`);
        sse.onopen = () => setSseConnected(true);
        sse.onerror = () => setSseConnected(false);
        sse.onmessage = (evt) => {
          try {
            const msg = JSON.parse(evt.data);
            if (msg?.type === 'CONNECTED') {
              setSseConnected(true);
            }
            if (msg?.type === 'PAYU_TRANSACTION_UPDATED' || msg?.type === 'APPOINTMENT_UPDATED') {
              fetchTransactions(true);
            }
          } catch {}
        };
      }
    } catch {
      setSseConnected(false);
    }

    const pollTimer = setInterval(() => {
      fetchTransactions(true);
    }, 15000);

    return () => {
      if (sse) sse.close();
      clearInterval(pollTimer);
    };
  }, [adminToken]);

  useEffect(() => {
    if (!previewTxn?.qrToken) {
      setPreviewQrDataUrl('');
      return;
    }
    const url = `${window.location.origin}/verify-receipt/${encodeURIComponent(previewTxn.qrToken)}`;
    QRCode.toDataURL(url, { width: 136, margin: 1 })
      .then((dataUrl) => setPreviewQrDataUrl(dataUrl))
      .catch(() => setPreviewQrDataUrl(''));
  }, [previewTxn]);

  const handleRecheck = async (txn: PayUTransactionRecord) => {
    if (!txn.txnid || recheckingTxnId) return;
    setRecheckingTxnId(txn.txnid);
    setActionMessage(null);
    try {
      const res = await fetch('/api/payu/recheck', {
        method: 'POST',
        headers: getAuthHeaders(true),
        body: JSON.stringify({
          txnid: txn.txnid,
          appId: txn.appId || txn.tokenId,
          applicationId: txn.appId || txn.tokenId,
        }),
      });
      const data = await res.json();
      if (!res.ok || !data?.success) {
        throw new Error(data?.error || 'Recheck failed');
      }
      setActionMessage({
        type: 'success',
        text: `Rechecked ${txn.txnid}: gateway reported "${data.status || data.verifiedStatus || 'checked'}"${
          data.remoteSyncWarning ? ' (local saved; remote sync warning raised)' : ''
        }.`,
      });
      await fetchTransactions(true);
    } catch (err: any) {
      setActionMessage({
        type: 'error',
        text: err?.message || `Failed to recheck ${txn.txnid}`,
      });
    } finally {
      setRecheckingTxnId(null);
    }
  };

  const handleExportLedgerCsv = () => {
    if (filteredTransactions.length === 0) return;
    const headers = [
      'Transaction ID',
      'Application ID',
      'Customer Name',
      'Phone',
      'Service',
      'Amount (INR)',
      'Normalized Status',
      'Raw Gateway Status',
      'PayU Reference',
      'Bank Ref',
      'Environment',
      'API Verified',
      'Live Captured',
      'Sync Warning',
      'Updated At (IST)',
    ];
    const rows = filteredTransactions.map((t) => [
      csvSafeCell(t.txnid),
      csvSafeCell(t.appId || t.tokenId || ''),
      csvSafeCell(t.customerName || ''),
      csvSafeCell(t.phone || ''),
      csvSafeCell(t.serviceName || ''),
      csvSafeCell(Number(t.totalAmount || 0).toFixed(2)),
      csvSafeCell(t.status || 'initiated'),
      csvSafeCell(t.rawGatewayStatus || ''),
      csvSafeCell(t.payuMihpayid || t.mihpayid || ''),
      csvSafeCell(t.bankRefNum || ''),
      csvSafeCell(t.payuEnv || ''),
      csvSafeCell(t.apiVerified ? 'Yes' : 'No'),
      csvSafeCell(t.liveCaptured ? 'Yes' : 'No'),
      csvSafeCell(t.remoteSyncWarning ? 'Yes' : 'No'),
      csvSafeCell(formatIst(t.updatedAt || t.createdAt)),
    ]);
    const csv = '\ufeff' + [headers.map(csvSafeCell).join(','), ...rows.map((r) => r.join(','))].join('\n');
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `CSC_PayU_Ledger_${new Date().toISOString().split('T')[0]}.csv`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
  };

  const handleExportReconciliationCsv = () => {
    if (!reconcileData?.anomalies?.length) return;
    const headers = ['Anomaly Type', 'Severity', 'Application ID', 'Transaction ID', 'Amount (INR)', 'Status', 'Detail'];
    const rows = reconcileData.anomalies.map((a) => [
      csvSafeCell(a.type),
      csvSafeCell(a.severity),
      csvSafeCell(a.appId),
      csvSafeCell(a.txnid),
      csvSafeCell(Number(a.amount || 0).toFixed(2)),
      csvSafeCell(a.status),
      csvSafeCell(a.detail),
    ]);
    const csv = '\ufeff' + [headers.map(csvSafeCell).join(','), ...rows.map((r) => r.join(','))].join('\n');
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `CSC_PayU_Reconciliation_Preview_${new Date().toISOString().split('T')[0]}.csv`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
  };

  const summary = useMemo(() => {
    const total = transactions.length;
    const livePaid = transactions.filter(
      (t) => t.status === 'paid' && t.apiVerified && t.liveCaptured
    ).length;
    const pendingCount = transactions.filter((t) =>
      ['', 'initiated', 'pending', 'authorized', 'verification_required'].includes(
        String(t.status || '').toLowerCase()
      )
    ).length;
    const flaggedCount = transactions.filter(
      (t) =>
        Boolean(t.remoteSyncWarning) ||
        ['failed', 'tampered', 'amount_mismatch', 'cancelled', 'refunded', 'partially_refunded', 'chargeback'].includes(
          String(t.status || '').toLowerCase()
        )
    ).length;
    return { total, livePaid, pendingCount, flaggedCount };
  }, [transactions]);

  const filteredTransactions = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return transactions.filter((t) => {
      const st = String(t.status || 'initiated').toLowerCase();
      if (statusFilter === 'paid' && st !== 'paid') return false;
      if (statusFilter === 'initiated' && st !== 'initiated') return false;
      if (statusFilter === 'pending' && st !== 'pending' && st !== 'verification_required') return false;
      if (statusFilter === 'authorized' && st !== 'authorized') return false;
      if (statusFilter === 'failed' && st !== 'failed') return false;
      if (statusFilter === 'cancelled' && st !== 'cancelled') return false;
      if (
        statusFilter === 'flagged' &&
        st !== 'tampered' &&
        st !== 'amount_mismatch' &&
        st !== 'verification_required'
      ) {
        return false;
      }
      if (
        statusFilter === 'refunded' &&
        st !== 'refunded' &&
        st !== 'partially_refunded' &&
        st !== 'chargeback'
      ) {
        return false;
      }
      if (statusFilter === 'sync_warning' && !t.remoteSyncWarning) return false;
      if (!q) return true;
      return [
        t.txnid,
        t.appId,
        t.tokenId,
        t.payuMihpayid,
        t.mihpayid,
        t.bankRefNum,
        t.phone,
        t.customerName,
        t.serviceName,
        t.offlineReceiptNo,
        t.rawGatewayStatus,
      ]
        .filter(Boolean)
        .some((v) => String(v).toLowerCase().includes(q));
    });
  }, [transactions, searchQuery, statusFilter]);

  const formatStatusBadge = (txn: PayUTransactionRecord) => {
    const st = String(txn.status || 'initiated').toLowerCase();
    const isCash = String(txn.txnid || '').startsWith('CASH_');
    const isLiveEligible = st === 'paid' && Boolean(txn.apiVerified) && Boolean(txn.liveCaptured);
    if (st === 'paid') {
      return {
        label: isLiveEligible
          ? 'Paid · Live Verified Capture'
          : isCash
          ? 'Paid · Counter Collection'
          : `Paid · ${txn.payuEnv === 'live' ? 'Unverified' : 'Test Capture'}`,
        cls: isLiveEligible ? 'bg-emerald-50 text-[#15803D] border-emerald-200' : 'bg-amber-50 text-[#B45309] border-amber-200',
      };
    }
    if (st === 'initiated') {
      return { label: 'Initiated', cls: 'bg-slate-100 text-[#475467] border-slate-200' };
    }
    if (st === 'authorized') {
      return { label: 'Authorized (Uncaptured)', cls: 'bg-blue-50 text-[#1D4ED8] border-blue-200' };
    }
    if (st === 'pending' || st === 'verification_required') {
      return {
        label: st === 'verification_required' ? 'Verification Required' : 'Pending',
        cls: 'bg-amber-50 text-[#B45309] border-amber-200',
      };
    }
    if (st === 'refunded' || st === 'partially_refunded') {
      return {
        label: st === 'partially_refunded' ? 'Partially Refunded' : 'Refunded',
        cls: 'bg-purple-50 text-purple-800 border-purple-200',
      };
    }
    if (st === 'chargeback') {
      return { label: 'Chargeback / Dispute', cls: 'bg-red-50 text-[#DC2626] border-red-200' };
    }
    if (st === 'cancelled') {
      return { label: 'Cancelled by User', cls: 'bg-slate-100 text-[#475467] border-slate-200' };
    }
    if (st === 'amount_mismatch' || st === 'tampered') {
      return {
        label: st === 'amount_mismatch' ? 'Amount Mismatch' : 'Tampered Signature',
        cls: 'bg-red-50 text-[#DC2626] border-red-200',
      };
    }
    return { label: 'Failed', cls: 'bg-red-50 text-[#DC2626] border-red-200' };
  };

  return (
    <div className="space-y-4">
      <div className="bg-white border border-[#E4E7EC] rounded-2xl p-4 sm:p-5 space-y-4">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3">
          <div>
            <h2 className="text-base font-bold text-[#101828] flex items-center gap-2">
              <ShieldCheck className="w-4 h-4 text-[#175CD3]" />
              <span>PayU Transaction &amp; Capture Ledger</span>
            </h2>
            <p className="text-xs text-[#475467] mt-0.5">
              Gateway capture confirms payment receipt only; bank settlement follows merchant schedule. Paid PDF receipts require verified live-mode capture.
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2 shrink-0">
            <span
              className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[11px] font-semibold border ${
                sseConnected
                  ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
                  : 'bg-slate-100 text-[#475467] border-[#E4E7EC]'
              }`}
            >
              <Radio className={`w-3 h-3 ${sseConnected ? 'text-emerald-600' : 'text-slate-400'}`} />
              <span>{sseConnected ? 'Live Stream Active' : 'Polling 15s Fallback'}</span>
            </span>
            {lastRefreshedAt && (
              <span className="text-[11px] font-mono tabular-nums text-[#475467]">
                Sync {lastRefreshedAt}
              </span>
            )}
            <button
              type="button"
              onClick={loadReconciliationPreview}
              disabled={reconcileLoading}
              className="inline-flex items-center gap-1.5 px-3 py-2 bg-[#F6F8FC] hover:bg-blue-50 text-[#101828] border border-[#E4E7EC] text-xs font-semibold rounded-xl transition-colors cursor-pointer whitespace-nowrap"
            >
              <FileSearch className="w-3.5 h-3.5 text-[#175CD3]" />
              <span>{reconcileLoading ? 'Scanning...' : 'Reconciliation Preview'}</span>
            </button>
            <button
              type="button"
              onClick={handleExportLedgerCsv}
              disabled={filteredTransactions.length === 0}
              className="inline-flex items-center gap-1.5 px-3 py-2 bg-[#F6F8FC] hover:bg-blue-50 text-[#101828] border border-[#E4E7EC] text-xs font-semibold rounded-xl transition-colors cursor-pointer whitespace-nowrap disabled:opacity-50"
            >
              <Download className="w-3.5 h-3.5 text-[#475467]" />
              <span>Export CSV</span>
            </button>
            <button
              type="button"
              onClick={() => fetchTransactions(false)}
              disabled={loading}
              className="inline-flex items-center gap-1.5 px-3 py-2 bg-[#175CD3] hover:bg-[#144CB3] text-white text-xs font-semibold rounded-xl transition-colors cursor-pointer whitespace-nowrap"
            >
              <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} />
              <span>Refresh</span>
            </button>
          </div>
        </div>

        {/* Summary KPI Strip */}
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
          <div className="p-3 rounded-xl border border-[#E4E7EC] bg-[#F6F8FC]">
            <span className="text-[11px] font-medium text-[#475467] block">Total Logged Attempts</span>
            <span className="text-lg font-bold font-mono tabular-nums text-[#101828] mt-1 block">
              {summary.total}
            </span>
          </div>
          <div className="p-3 rounded-xl border border-[#E4E7EC] bg-[#F6F8FC]">
            <span className="text-[11px] font-medium text-[#475467] block">Verified Live Captures</span>
            <span className="text-lg font-bold font-mono tabular-nums text-[#059669] mt-1 block">
              {summary.livePaid}
            </span>
          </div>
          <div className="p-3 rounded-xl border border-[#E4E7EC] bg-[#F6F8FC]">
            <span className="text-[11px] font-medium text-[#475467] block">Initiated / Pending / Auth</span>
            <span className="text-lg font-bold font-mono tabular-nums text-[#D97706] mt-1 block">
              {summary.pendingCount}
            </span>
          </div>
          <div className="p-3 rounded-xl border border-[#E4E7EC] bg-[#F6F8FC]">
            <span className="text-[11px] font-medium text-[#475467] block">Failed / Flagged / Sync Warn</span>
            <span
              className={`text-lg font-bold font-mono tabular-nums mt-1 block ${
                summary.flaggedCount > 0 ? 'text-[#DC2626]' : 'text-[#101828]'
              }`}
            >
              {summary.flaggedCount}
            </span>
          </div>
        </div>

        {/* Search & Extended Status Filters */}
        <div className="flex flex-col gap-3 pt-1">
          <div className="relative max-w-md">
            <Search className="w-4 h-4 text-[#475467] absolute left-3 top-2.5" />
            <input
              type="search"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search txnid, App ID, phone, mihpayid, bank ref, or customer..."
              className="w-full pl-9 pr-3 py-2 bg-[#F6F8FC] border border-[#E4E7EC] rounded-xl text-xs text-[#101828] focus:outline-none focus:border-[#175CD3]"
            />
          </div>
          <div className="flex flex-wrap items-center gap-1.5 p-1 bg-[#F6F8FC] border border-[#E4E7EC] rounded-xl">
            {(
              [
                { id: 'all', label: 'All' },
                { id: 'paid', label: 'Paid' },
                { id: 'initiated', label: 'Initiated' },
                { id: 'pending', label: 'Pending' },
                { id: 'authorized', label: 'Authorized' },
                { id: 'failed', label: 'Failed' },
                { id: 'cancelled', label: 'Cancelled' },
                { id: 'flagged', label: 'Mismatch / Review' },
                { id: 'refunded', label: 'Refunded / Dispute' },
                { id: 'sync_warning', label: 'Sync Warnings' },
              ] as const
            ).map((tab) => (
              <button
                key={tab.id}
                type="button"
                onClick={() => setStatusFilter(tab.id)}
                className={`px-2.5 py-1.5 rounded-lg text-xs font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  statusFilter === tab.id
                    ? 'bg-[#0B1F3A] text-white shadow-2xs'
                    : 'text-[#475467] hover:text-[#101828]'
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>
        </div>

        {actionMessage && (
          <div
            className={`p-3 rounded-xl border text-xs font-medium flex items-center gap-2 ${
              actionMessage.type === 'success'
                ? 'bg-emerald-50 border-emerald-200 text-[#15803D]'
                : 'bg-red-50 border-red-200 text-[#DC2626]'
            }`}
          >
            {actionMessage.type === 'success' ? (
              <CheckCircle2 className="w-4 h-4 shrink-0" />
            ) : (
              <AlertTriangle className="w-4 h-4 shrink-0" />
            )}
            <span>{actionMessage.text}</span>
          </div>
        )}

        {error && (
          <div className="p-3 rounded-xl border border-red-200 bg-red-50 text-xs text-[#DC2626] font-medium">
            {error}
          </div>
        )}
      </div>

      {/* Read-Only Historical Reconciliation Preview */}
      {showReconciliation && reconcileData && (
        <div className="bg-white border border-[#E4E7EC] rounded-2xl p-4 sm:p-5 space-y-3">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
            <div>
              <h3 className="text-sm font-bold text-[#101828]">
                Historical Reconciliation Preview (Read-Only)
              </h3>
              <p className="text-xs text-[#475467]">
                Scanned {reconcileData.totalTransactions} transactions and {reconcileData.totalAppointments} applications at{' '}
                {formatIst(reconcileData.generatedAt)}. No automatic mutations or refunds are performed.
              </p>
            </div>
            <div className="flex items-center gap-2 shrink-0">
              {reconcileData.anomalies.length > 0 && (
                <button
                  type="button"
                  onClick={handleExportReconciliationCsv}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-[#F6F8FC] hover:bg-blue-50 text-[#101828] border border-[#E4E7EC] rounded-lg text-xs font-semibold cursor-pointer"
                >
                  <Download className="w-3.5 h-3.5" />
                  <span>Export Anomalies CSV</span>
                </button>
              )}
              <button
                type="button"
                onClick={() => setShowReconciliation(false)}
                className="p-1.5 text-[#475467] hover:text-[#101828] rounded-lg cursor-pointer"
                aria-label="Close reconciliation preview"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
          </div>

          {reconcileData.anomalyCount === 0 ? (
            <div className="p-4 rounded-xl bg-emerald-50 border border-emerald-200 text-xs font-semibold text-emerald-800 flex items-center gap-2">
              <CheckCircle2 className="w-4 h-4 shrink-0" />
              <span>Zero discrepancies found across current payment and application records.</span>
            </div>
          ) : (
            <div className="overflow-x-auto border border-[#E4E7EC] rounded-xl">
              <table className="w-full text-left border-collapse text-xs">
                <thead>
                  <tr className="bg-[#F6F8FC] border-b border-[#E4E7EC] text-[#475467]">
                    <th className="py-2.5 px-3">Type</th>
                    <th className="py-2.5 px-3">App / Txn Ref</th>
                    <th className="py-2.5 px-3 text-right">Amount</th>
                    <th className="py-2.5 px-3">Finding &amp; Manual Review Note</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#E4E7EC]">
                  {reconcileData.anomalies.map((a, idx) => (
                    <tr key={`${a.type}-${a.appId}-${idx}`} className="hover:bg-[#F6F8FC]">
                      <td className="py-2.5 px-3 whitespace-nowrap">
                        <span
                          className={`px-2 py-0.5 rounded-full text-[11px] font-bold ${
                            a.severity === 'high'
                              ? 'bg-red-100 text-red-800'
                              : a.severity === 'medium'
                              ? 'bg-amber-100 text-amber-800'
                              : 'bg-slate-100 text-slate-700'
                          }`}
                        >
                          {a.type.replace(/_/g, ' ')}
                        </span>
                      </td>
                      <td className="py-2.5 px-3 font-mono">
                        <div className="font-semibold text-[#101828]">{a.appId}</div>
                        <div className="text-[11px] text-[#475467]">{a.txnid}</div>
                      </td>
                      <td className="py-2.5 px-3 text-right font-mono font-semibold tabular-nums">
                        ₹{Number(a.amount || 0).toFixed(2)}
                      </td>
                      <td className="py-2.5 px-3 text-[#475467]">{a.detail}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      )}

      {/* Ledger Table */}
      <div className="bg-white border border-[#E4E7EC] rounded-2xl overflow-hidden">
        {loading && transactions.length === 0 ? (
          <div className="p-8 text-center text-xs text-[#475467]">Loading PayU transaction ledger...</div>
        ) : filteredTransactions.length === 0 ? (
          <div className="p-8 text-center space-y-1">
            <p className="text-sm font-semibold text-[#101828]">No matching transactions</p>
            <p className="text-xs text-[#475467]">
              Transactions created during online PayU checkout attempts or counter reconciliations appear here automatically.
            </p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse text-xs">
              <thead>
                <tr className="border-b border-[#E4E7EC] bg-[#F6F8FC] text-[#475467] font-semibold">
                  <th className="py-3 px-4">Transaction / Ref</th>
                  <th className="py-3 px-4">Application &amp; Applicant</th>
                  <th className="py-3 px-4 text-right">Amount</th>
                  <th className="py-3 px-4">Capture &amp; Sync State</th>
                  <th className="py-3 px-4 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#E4E7EC]">
                {filteredTransactions.map((txn) => {
                  const st = String(txn.status || 'initiated').toLowerCase();
                  const isPaid = st === 'paid';
                  const isLiveEligible = isPaid && Boolean(txn.apiVerified) && Boolean(txn.liveCaptured);
                  const isCash = String(txn.txnid || '').startsWith('CASH_');
                  const badge = formatStatusBadge(txn);
                  const mihRef = txn.payuMihpayid || txn.mihpayid;

                  return (
                    <tr key={txn.txnid} className="hover:bg-[#F6F8FC] transition-colors align-top">
                      <td className="py-3 px-4 space-y-1">
                        <div className="font-mono font-bold text-[#101828] select-all">{txn.txnid}</div>
                        {mihRef && (
                          <div className="font-mono text-[11px] text-[#475467]">PayU ID: {mihRef}</div>
                        )}
                        {txn.bankRefNum && (
                          <div className="font-mono text-[11px] text-[#475467]">Bank Ref: {txn.bankRefNum}</div>
                        )}
                        {txn.offlineReceiptNo && (
                          <div className="font-mono text-[11px] text-[#475467]">
                            Counter Slip: {txn.offlineReceiptNo}
                          </div>
                        )}
                        <div className="text-[11px] text-[#475467] font-mono tabular-nums">
                          {formatIst(txn.paidAt || txn.updatedAt || txn.createdAt)}
                        </div>
                      </td>

                      <td className="py-3 px-4 space-y-0.5 max-w-xs">
                        <div className="font-mono font-semibold text-[#175CD3]">
                          {txn.appId || txn.tokenId || 'Unknown App'}
                        </div>
                        <div className="font-semibold text-[#101828] truncate">
                          {txn.customerName || 'Applicant'}
                          {txn.phone ? ` · ${txn.phone}` : ''}
                        </div>
                        <div className="text-[11px] text-[#475467] truncate">
                          {txn.serviceName || 'CSC Service'}
                        </div>
                      </td>

                      <td className="py-3 px-4 text-right font-mono tabular-nums font-bold text-[#101828] whitespace-nowrap">
                        ₹{Number(txn.totalAmount || 0).toLocaleString('en-IN')}
                      </td>

                      <td className="py-3 px-4 space-y-1">
                        <span
                          className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-[11px] font-semibold border ${badge.cls}`}
                        >
                          {badge.label}
                        </span>
                        <div className="text-[11px] text-[#475467]">
                          Env: {txn.payuEnv || (isCash ? 'counter' : 'unknown')} · API Verified:{' '}
                          {txn.apiVerified ? 'Yes' : 'No'}
                          {txn.rawGatewayStatus ? ` · Gateway: ${txn.rawGatewayStatus}` : ''}
                        </div>
                        {txn.remoteSyncWarning && (
                          <div className="text-[11px] font-semibold text-[#B45309]">
                            Sync Warning: {txn.remoteSyncError || 'remote Supabase write failed (saved locally)'}
                          </div>
                        )}
                        {txn.errorMessage && (
                          <div className="text-[11px] text-[#DC2626]">{txn.errorMessage}</div>
                        )}
                      </td>

                      <td className="py-3 px-4 text-right">
                        <div className="flex flex-wrap items-center justify-end gap-1.5">
                          <button
                            type="button"
                            onClick={() => setPreviewTxn(txn)}
                            className="inline-flex items-center gap-1 px-2.5 py-1.5 bg-white hover:bg-[#F6F8FC] text-[#101828] border border-[#E4E7EC] rounded-lg text-[11px] font-semibold cursor-pointer whitespace-nowrap"
                          >
                            <Printer className="w-3 h-3" />
                            <span>Receipt</span>
                          </button>

                          {!isCash && (
                            <button
                              type="button"
                              onClick={() => handleRecheck(txn)}
                              disabled={recheckingTxnId === txn.txnid}
                              className="inline-flex items-center gap-1 px-2.5 py-1.5 bg-white hover:bg-blue-50 text-[#175CD3] border border-blue-200 rounded-lg text-[11px] font-semibold cursor-pointer whitespace-nowrap disabled:opacity-50"
                            >
                              <RefreshCw
                                className={`w-3 h-3 ${recheckingTxnId === txn.txnid ? 'animate-spin' : ''}`}
                              />
                              <span>Recheck</span>
                            </button>
                          )}

                          {isLiveEligible && (
                            <a
                              href={`/api/payu/receipt/${encodeURIComponent(txn.txnid)}`}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="inline-flex items-center gap-1 px-2.5 py-1.5 bg-[#059669] hover:bg-[#047857] text-white rounded-lg text-[11px] font-semibold whitespace-nowrap"
                            >
                              <Download className="w-3 h-3" />
                              <span>PDF</span>
                            </a>
                          )}

                          {txn.qrToken && (
                            <a
                              href={`/verify-receipt/${encodeURIComponent(txn.qrToken)}`}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="inline-flex items-center gap-1 px-2.5 py-1.5 bg-white hover:bg-[#F6F8FC] text-[#475467] border border-[#E4E7EC] rounded-lg text-[11px] font-semibold whitespace-nowrap"
                            >
                              <ExternalLink className="w-3 h-3" />
                              <span>QR Verify</span>
                            </a>
                          )}
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* A4 Printable Receipt & Transaction Detail Modal */}
      {previewTxn && (
        <div className="fixed inset-0 z-50 bg-black/50 flex items-center justify-center p-4 overflow-y-auto">
          <div className="bg-white rounded-2xl border border-[#E4E7EC] max-w-xl w-full shadow-2xl overflow-hidden">
            <div className="bg-[#0B1F3A] text-white px-5 py-4 flex items-center justify-between">
              <div>
                <p className="text-[11px] uppercase tracking-wider text-blue-200 font-semibold">
                  CSC DOST · Transaction Record
                </p>
                <h3 className="text-base font-bold">{previewTxn.txnid}</h3>
              </div>
              <button
                type="button"
                onClick={() => setPreviewTxn(null)}
                className="p-1.5 rounded-lg text-white/80 hover:text-white hover:bg-white/10 cursor-pointer print:hidden"
                aria-label="Close receipt preview"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="p-5 sm:p-6 space-y-4">
              <div className="flex items-start justify-between gap-4 border-b border-[#E4E7EC] pb-4">
                <div className="space-y-1">
                  <div className="text-lg font-extrabold text-[#0B1F3A]">
                    CSC <span className="text-[#175CD3]">DOST</span>
                  </div>
                  <p className="text-xs text-[#475467]">
                    Sangran Qazigund, Anantnag, J&amp;K 192221 · VLE ID: 212515670018
                  </p>
                  <p className="text-xs font-semibold text-[#101828]">
                    Status: {formatStatusBadge(previewTxn).label}
                  </p>
                </div>
                {previewQrDataUrl && (
                  <div className="shrink-0 text-center">
                    <img
                      src={previewQrDataUrl}
                      alt="Verification QR Code"
                      className="w-24 h-24 border border-[#E4E7EC] rounded-lg p-1 bg-white"
                    />
                    <span className="text-[10px] font-mono text-[#475467]">Scan to Verify</span>
                  </div>
                )}
              </div>

              <dl className="divide-y divide-[#E4E7EC] text-xs">
                <div className="py-2 flex justify-between gap-2">
                  <dt className="text-[#475467]">Application ID</dt>
                  <dd className="font-mono font-bold text-[#101828]">
                    {previewTxn.appId || previewTxn.tokenId || 'N/A'}
                  </dd>
                </div>
                <div className="py-2 flex justify-between gap-2">
                  <dt className="text-[#475467]">Applicant</dt>
                  <dd className="font-semibold text-[#101828]">
                    {previewTxn.customerName || 'Applicant'}
                    {previewTxn.phone ? ` (${previewTxn.phone})` : ''}
                  </dd>
                </div>
                <div className="py-2 flex justify-between gap-2">
                  <dt className="text-[#475467]">Service</dt>
                  <dd className="font-semibold text-[#101828] text-right">
                    {previewTxn.serviceName || 'CSC Service'}
                  </dd>
                </div>
                <div className="py-2 flex justify-between gap-2">
                  <dt className="text-[#475467]">Amount</dt>
                  <dd className="font-mono font-bold text-sm text-[#101828]">
                    ₹{Number(previewTxn.totalAmount || 0).toFixed(2)}
                  </dd>
                </div>
                <div className="py-2 flex justify-between gap-2">
                  <dt className="text-[#475467]">Payment Mode</dt>
                  <dd className="font-medium text-[#101828]">
                    {previewTxn.paymentMode || previewTxn.paymentMethod || 'ONLINE'}
                  </dd>
                </div>
                {(previewTxn.payuMihpayid || previewTxn.mihpayid) && (
                  <div className="py-2 flex justify-between gap-2">
                    <dt className="text-[#475467]">PayU Reference (mihpayid)</dt>
                    <dd className="font-mono text-[#101828]">
                      {previewTxn.payuMihpayid || previewTxn.mihpayid}
                    </dd>
                  </div>
                )}
                {previewTxn.bankRefNum && (
                  <div className="py-2 flex justify-between gap-2">
                    <dt className="text-[#475467]">Bank Reference</dt>
                    <dd className="font-mono text-[#101828]">{previewTxn.bankRefNum}</dd>
                  </div>
                )}
                <div className="py-2 flex justify-between gap-2">
                  <dt className="text-[#475467]">Timestamp</dt>
                  <dd className="font-mono text-[#475467]">
                    {formatIst(previewTxn.paidAt || previewTxn.updatedAt || previewTxn.createdAt)}
                  </dd>
                </div>
              </dl>

              <p className="text-[11px] text-[#475467] bg-[#F6F8FC] border border-[#E4E7EC] rounded-xl p-3">
                Gateway capture confirms receipt by CSC DOST; bank settlement follows merchant schedule.
                Official downloadable PDF receipts require verified live-mode capture.
              </p>

              <div className="flex flex-wrap items-center justify-end gap-2 pt-1 print:hidden">
                <button
                  type="button"
                  onClick={() => window.print()}
                  className="inline-flex items-center gap-1.5 px-3.5 py-2 bg-[#F6F8FC] hover:bg-blue-50 text-[#101828] border border-[#E4E7EC] rounded-xl text-xs font-semibold cursor-pointer"
                >
                  <Printer className="w-3.5 h-3.5" />
                  <span>Print A4 Receipt</span>
                </button>
                {previewTxn.qrToken && (
                  <a
                    href={`/verify-receipt/${encodeURIComponent(previewTxn.qrToken)}`}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1.5 px-3.5 py-2 bg-white hover:bg-[#F6F8FC] text-[#175CD3] border border-blue-200 rounded-xl text-xs font-semibold"
                  >
                    <ExternalLink className="w-3.5 h-3.5" />
                    <span>Open Verification Page</span>
                  </a>
                )}
                {String(previewTxn.status || '').toLowerCase() === 'paid' &&
                  previewTxn.apiVerified &&
                  previewTxn.liveCaptured && (
                    <a
                      href={`/api/payu/receipt/${encodeURIComponent(previewTxn.txnid)}`}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1.5 px-3.5 py-2 bg-[#059669] hover:bg-[#047857] text-white rounded-xl text-xs font-bold"
                    >
                      <Download className="w-3.5 h-3.5" />
                      <span>Download Live PDF</span>
                    </a>
                  )}
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
