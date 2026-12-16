import React, { useEffect, useMemo, useState } from 'react';
import {
  AlertTriangle,
  CheckCircle2,
  Download,
  ExternalLink,
  RefreshCw,
  Search,
  ShieldCheck
} from 'lucide-react';

interface PayUTransactionRecord {
  txnid: string;
  tokenId?: string;
  appId?: string;
  customerName?: string;
  phone?: string;
  serviceName?: string;
  paymentMethod?: string;
  totalAmount?: number;
  status?: string;
  mihpayid?: string;
  payuEnv?: string;
  apiVerified?: boolean;
  liveCaptured?: boolean;
  qrToken?: string;
  remoteSyncWarning?: boolean;
  offlineReceiptNo?: string;
  offlineCollectedBy?: string;
  errorMessage?: string;
  createdAt?: string;
  updatedAt?: string;
  paidAt?: string;
}

interface AdminPayuTransactionsTabProps {
  adminToken?: string;
}

export default function AdminPayuTransactionsTab({ adminToken }: AdminPayuTransactionsTabProps) {
  const [transactions, setTransactions] = useState<PayUTransactionRecord[]>([]);
  const [loading, setLoading] = useState<boolean>(true);
  const [error, setError] = useState<string | null>(null);
  const [searchQuery, setSearchQuery] = useState<string>('');
  const [statusFilter, setStatusFilter] = useState<'all' | 'paid' | 'pending' | 'failed'>('all');
  const [recheckingTxnId, setRecheckingTxnId] = useState<string | null>(null);
  const [actionMessage, setActionMessage] = useState<{ type: 'success' | 'error'; text: string } | null>(null);
  const [lastRefreshedAt, setLastRefreshedAt] = useState<string>('');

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
        headers: getAuthHeaders()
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

  useEffect(() => {
    fetchTransactions(false);

    let sse: EventSource | null = null;
    try {
      const token = getToken();
      if (token) {
        sse = new EventSource(`/api/realtime/stream?adminToken=${encodeURIComponent(token)}`);
        sse.onmessage = (evt) => {
          try {
            const msg = JSON.parse(evt.data);
            if (msg?.type === 'PAYU_TRANSACTION_UPDATED' || msg?.type === 'APPOINTMENT_UPDATED') {
              fetchTransactions(true);
            }
          } catch {}
        };
      }
    } catch {}

    const pollTimer = setInterval(() => {
      fetchTransactions(true);
    }, 15000);

    return () => {
      if (sse) sse.close();
      clearInterval(pollTimer);
    };
  }, [adminToken]);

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
          applicationId: txn.appId || txn.tokenId
        })
      });
      const data = await res.json();
      if (!res.ok || !data?.success) {
        throw new Error(data?.error || 'Recheck failed');
      }
      setActionMessage({
        type: 'success',
        text: `Rechecked ${txn.txnid}: gateway reported "${data.status || data.verifiedStatus || 'checked'}"${
          data.remoteSyncWarning ? ' (local saved; remote sync warning raised)' : ''
        }.`
      });
      await fetchTransactions(true);
    } catch (err: any) {
      setActionMessage({
        type: 'error',
        text: err?.message || `Failed to recheck ${txn.txnid}`
      });
    } finally {
      setRecheckingTxnId(null);
    }
  };

  const summary = useMemo(() => {
    const total = transactions.length;
    const livePaid = transactions.filter(
      (t) => t.status === 'paid' && t.apiVerified && t.liveCaptured
    ).length;
    const pendingCount = transactions.filter(
      (t) => !t.status || t.status === 'initiated' || t.status === 'pending'
    ).length;
    const syncWarnings = transactions.filter((t) => Boolean(t.remoteSyncWarning)).length;
    return { total, livePaid, pendingCount, syncWarnings };
  }, [transactions]);

  const filteredTransactions = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return transactions.filter((t) => {
      const st = String(t.status || '').toLowerCase();
      if (statusFilter === 'paid' && st !== 'paid') return false;
      if (statusFilter === 'pending' && st !== 'initiated' && st !== 'pending') return false;
      if (statusFilter === 'failed' && st !== 'failed' && st !== 'tampered') return false;
      if (!q) return true;
      return [
        t.txnid,
        t.appId,
        t.tokenId,
        t.mihpayid,
        t.phone,
        t.customerName,
        t.serviceName,
        t.offlineReceiptNo
      ]
        .filter(Boolean)
        .some((v) => String(v).toLowerCase().includes(q));
    });
  }, [transactions, searchQuery, statusFilter]);

  return (
    <div className="space-y-4">
      <div className="bg-white border border-[#E2E8F0] rounded-2xl p-4 sm:p-5 space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <h2 className="text-base font-bold text-[#111827] flex items-center gap-2">
              <ShieldCheck className="w-4 h-4 text-[#2563EB]" />
              <span>PayU Transaction &amp; Capture Ledger</span>
            </h2>
            <p className="text-xs text-[#64748B] mt-0.5">
              Gateway capture confirms payment receipt only; bank settlement follows merchant schedule. Paid PDF receipts require verified live-mode capture.
            </p>
          </div>
          <div className="flex items-center gap-2 shrink-0">
            {lastRefreshedAt && (
              <span className="text-[11px] font-mono tabular-nums text-[#64748B]">
                Updated {lastRefreshedAt}
              </span>
            )}
            <button
              type="button"
              onClick={() => fetchTransactions(false)}
              disabled={loading}
              className="inline-flex items-center gap-1.5 px-3 py-2 bg-[#F8FAFC] hover:bg-[#EFF6FF] text-[#111827] border border-[#CBD5E1] text-xs font-semibold rounded-xl transition-colors cursor-pointer whitespace-nowrap"
            >
              <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} />
              <span>Refresh</span>
            </button>
          </div>
        </div>

        {/* Summary KPI Strip */}
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
          <div className="p-3 rounded-xl border border-[#E2E8F0] bg-[#F8FAFC]">
            <span className="text-[11px] font-medium text-[#64748B] block">Total Logged Attempts</span>
            <span className="text-lg font-bold font-mono tabular-nums text-[#111827] mt-1 block">
              {summary.total}
            </span>
          </div>
          <div className="p-3 rounded-xl border border-[#E2E8F0] bg-[#F8FAFC]">
            <span className="text-[11px] font-medium text-[#64748B] block">Verified Live Captures</span>
            <span className="text-lg font-bold font-mono tabular-nums text-[#16A34A] mt-1 block">
              {summary.livePaid}
            </span>
          </div>
          <div className="p-3 rounded-xl border border-[#E2E8F0] bg-[#F8FAFC]">
            <span className="text-[11px] font-medium text-[#64748B] block">Initiated / Pending</span>
            <span className="text-lg font-bold font-mono tabular-nums text-[#D97706] mt-1 block">
              {summary.pendingCount}
            </span>
          </div>
          <div className="p-3 rounded-xl border border-[#E2E8F0] bg-[#F8FAFC]">
            <span className="text-[11px] font-medium text-[#64748B] block">Remote Sync Warnings</span>
            <span
              className={`text-lg font-bold font-mono tabular-nums mt-1 block ${
                summary.syncWarnings > 0 ? 'text-[#DC2626]' : 'text-[#111827]'
              }`}
            >
              {summary.syncWarnings}
            </span>
          </div>
        </div>

        {/* Search & Filter Row */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pt-1">
          <div className="relative flex-1 max-w-md">
            <Search className="w-4 h-4 text-[#64748B] absolute left-3 top-2.5" />
            <input
              type="search"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search txnid, App ID, phone, mihpayid, or customer..."
              className="w-full pl-9 pr-3 py-2 bg-[#F8FAFC] border border-[#CBD5E1] rounded-xl text-xs text-[#111827] focus:outline-none focus:border-[#2563EB]"
            />
          </div>
          <div className="flex items-center gap-1.5 p-1 bg-[#F1F5F9] rounded-xl overflow-x-auto">
            {(
              [
                { id: 'all', label: 'All' },
                { id: 'paid', label: 'Paid' },
                { id: 'pending', label: 'Pending' },
                { id: 'failed', label: 'Failed / Flagged' }
              ] as const
            ).map((tab) => (
              <button
                key={tab.id}
                type="button"
                onClick={() => setStatusFilter(tab.id)}
                className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  statusFilter === tab.id
                    ? 'bg-white text-[#111827] shadow-2xs'
                    : 'text-[#64748B] hover:text-[#111827]'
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

      {/* Ledger Table */}
      <div className="bg-white border border-[#E2E8F0] rounded-2xl overflow-hidden">
        {loading && transactions.length === 0 ? (
          <div className="p-8 text-center text-xs text-[#64748B]">Loading PayU transaction ledger...</div>
        ) : filteredTransactions.length === 0 ? (
          <div className="p-8 text-center space-y-1">
            <p className="text-sm font-semibold text-[#111827]">No matching transactions</p>
            <p className="text-xs text-[#64748B]">
              Transactions created during online PayU checkout attempts or counter reconciliations appear here automatically.
            </p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse text-xs">
              <thead>
                <tr className="border-b border-[#E2E8F0] bg-[#F8FAFC] text-[#475569] font-semibold">
                  <th className="py-3 px-4">Transaction / Ref</th>
                  <th className="py-3 px-4">Application &amp; Applicant</th>
                  <th className="py-3 px-4 text-right">Amount</th>
                  <th className="py-3 px-4">Capture &amp; Sync State</th>
                  <th className="py-3 px-4 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#E2E8F0]">
                {filteredTransactions.map((txn) => {
                  const st = String(txn.status || 'initiated').toLowerCase();
                  const isPaid = st === 'paid';
                  const isLiveEligible = isPaid && Boolean(txn.apiVerified) && Boolean(txn.liveCaptured);
                  const isCash = String(txn.txnid || '').startsWith('CASH_');

                  return (
                    <tr key={txn.txnid} className="hover:bg-[#F8FAFC] transition-colors align-top">
                      <td className="py-3 px-4 space-y-1">
                        <div className="font-mono font-bold text-[#111827] select-all">{txn.txnid}</div>
                        {txn.mihpayid && (
                          <div className="font-mono text-[11px] text-[#475569]">
                            PayU ID: {txn.mihpayid}
                          </div>
                        )}
                        {txn.offlineReceiptNo && (
                          <div className="font-mono text-[11px] text-[#475569]">
                            Counter Slip: {txn.offlineReceiptNo}
                          </div>
                        )}
                        <div className="text-[11px] text-[#64748B] font-mono tabular-nums">
                          {txn.updatedAt || txn.createdAt
                            ? new Date(txn.updatedAt || txn.createdAt || '').toLocaleString('en-IN')
                            : 'Timestamp unavailable'}
                        </div>
                      </td>

                      <td className="py-3 px-4 space-y-0.5 max-w-xs">
                        <div className="font-mono font-semibold text-[#2563EB]">
                          {txn.appId || txn.tokenId || 'Unknown App'}
                        </div>
                        <div className="font-semibold text-[#111827] truncate">
                          {txn.customerName || 'Applicant'}
                          {txn.phone ? ` · ${txn.phone}` : ''}
                        </div>
                        <div className="text-[11px] text-[#64748B] truncate">
                          {txn.serviceName || 'CSC Service'}
                        </div>
                      </td>

                      <td className="py-3 px-4 text-right font-mono tabular-nums font-bold text-[#111827] whitespace-nowrap">
                        ₹{Number(txn.totalAmount || 0).toLocaleString('en-IN')}
                      </td>

                      <td className="py-3 px-4 space-y-1">
                        <div className="flex flex-wrap items-center gap-1.5 text-[11px] font-semibold">
                          <span
                            className={
                              isPaid
                                ? 'text-[#15803D]'
                                : st === 'failed' || st === 'tampered'
                                ? 'text-[#DC2626]'
                                : 'text-[#D97706]'
                            }
                          >
                            {isPaid
                              ? isLiveEligible
                                ? 'Paid · Live Verified Capture'
                                : isCash
                                ? 'Paid · Counter Collection'
                                : `Paid · ${txn.payuEnv === 'live' ? 'Unverified' : 'Test Capture'}`
                              : st === 'failed'
                              ? 'Failed'
                              : st === 'tampered'
                              ? 'Tampered Hash'
                              : 'Pending / Initiated'}
                          </span>
                        </div>
                        <div className="text-[11px] text-[#64748B]">
                          Env: {txn.payuEnv || (isCash ? 'counter' : 'unknown')} · API Verified:{' '}
                          {txn.apiVerified ? 'Yes' : 'No'}
                        </div>
                        {txn.remoteSyncWarning && (
                          <div className="text-[11px] font-semibold text-[#B45309]">
                            Sync Warning: remote Supabase write failed (saved locally)
                          </div>
                        )}
                        {txn.errorMessage && (
                          <div className="text-[11px] text-[#DC2626]">{txn.errorMessage}</div>
                        )}
                      </td>

                      <td className="py-3 px-4 text-right">
                        <div className="flex flex-wrap items-center justify-end gap-2">
                          {!isCash && (
                            <button
                              type="button"
                              onClick={() => handleRecheck(txn)}
                              disabled={recheckingTxnId === txn.txnid}
                              className="inline-flex items-center gap-1 px-2.5 py-1.5 bg-white hover:bg-[#EFF6FF] text-[#2563EB] border border-[#BFDBFE] rounded-lg text-[11px] font-semibold cursor-pointer whitespace-nowrap disabled:opacity-50"
                            >
                              <RefreshCw
                                className={`w-3 h-3 ${recheckingTxnId === txn.txnid ? 'animate-spin' : ''}`}
                              />
                              <span>Recheck PayU</span>
                            </button>
                          )}

                          {isLiveEligible ? (
                            <a
                              href={`/api/payu/receipt/${encodeURIComponent(txn.txnid)}`}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="inline-flex items-center gap-1 px-2.5 py-1.5 bg-[#16A34A] hover:bg-[#15803D] text-white rounded-lg text-[11px] font-semibold whitespace-nowrap"
                            >
                              <Download className="w-3 h-3" />
                              <span>Receipt PDF</span>
                            </a>
                          ) : (
                            <span
                              title="Receipt PDF requires verified live-mode capture"
                              className="text-[11px] text-[#94A3B8] whitespace-nowrap"
                            >
                              No Live PDF
                            </span>
                          )}

                          {txn.qrToken && (
                            <a
                              href={`/api/payu/qr/${encodeURIComponent(txn.qrToken)}`}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="inline-flex items-center gap-1 px-2.5 py-1.5 bg-white hover:bg-[#F8FAFC] text-[#475569] border border-[#CBD5E1] rounded-lg text-[11px] font-semibold whitespace-nowrap"
                            >
                              <ExternalLink className="w-3 h-3" />
                              <span>QR Ref</span>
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
    </div>
  );
}
