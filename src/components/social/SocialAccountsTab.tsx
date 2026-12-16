import React, { useEffect, useState } from 'react';
import {
  CheckCircle2,
  ExternalLink,
  Link2,
  Loader2,
  RefreshCw,
  Send,
  ShieldAlert,
  ShieldCheck,
  Sparkles,
  Trash2,
  Unlink,
  XCircle,
} from 'lucide-react';
import {
  formatIstDateTime,
  PendingFacebookPageCandidate,
  PublicSocialAccount,
  SocialPlatformMeta,
  SocialReadinessDto,
  socialApiRequest,
} from './socialTypes';

interface Props {
  adminToken: string;
  accounts: PublicSocialAccount[];
  platforms: SocialPlatformMeta[];
  readiness: SocialReadinessDto | null;
  dryRunMode: boolean;
  onRefresh: () => Promise<void>;
  onNavigateSettings: () => void;
}

export default function SocialAccountsTab({
  adminToken,
  accounts,
  platforms,
  readiness,
  dryRunMode,
  onRefresh,
  onNavigateSettings,
}: Props) {
  const [includeInsights, setIncludeInsights] = useState(false);
  const [connecting, setConnecting] = useState(false);
  const [statusMessage, setStatusMessage] = useState<{ type: 'success' | 'error'; text: string } | null>(null);
  const [pendingSelectionId, setPendingSelectionId] = useState<string | null>(null);
  const [pendingPages, setPendingPages] = useState<PendingFacebookPageCandidate[]>([]);
  const [selectedPageId, setSelectedPageId] = useState<string>('');
  const [selectingPage, setSelectingPage] = useState(false);

  const [busyAccountId, setBusyAccountId] = useState<string | null>(null);
  const [testPostModalAccount, setTestPostModalAccount] = useState<PublicSocialAccount | null>(null);
  const [testPostMessage, setTestPostMessage] = useState(
    'CSC DOST Facebook Page automation connection check from cscdost.com (controlled admin test).'
  );
  const [disconnectModalAccount, setDisconnectModalAccount] = useState<PublicSocialAccount | null>(null);

  useEffect(() => {
    const onMessage = async (event: MessageEvent) => {
      if (event.origin !== window.location.origin) return;
      const data = event.data;
      if (!data || typeof data !== 'object') return;

      if (data.type === 'OAUTH_AUTH_ERROR') {
        setConnecting(false);
        setStatusMessage({
          type: 'error',
          text: String(data.error || 'Facebook connection was cancelled or declined.'),
        });
        return;
      }

      if (data.type === 'OAUTH_AUTH_SUCCESS' && data.selectionId) {
        setConnecting(false);
        try {
          const res = await socialApiRequest<{
            success: boolean;
            selectionId: string;
            pages: PendingFacebookPageCandidate[];
          }>(adminToken, `/facebook/pending-selection/${encodeURIComponent(String(data.selectionId))}`);
          const candidates = res.pages || [];
          setPendingSelectionId(res.selectionId);
          setPendingPages(candidates);
          setSelectedPageId(
            candidates.find((p) => p.supportsPublishing)?.id || candidates[0]?.id || ''
          );
          setStatusMessage(null);
        } catch (err: any) {
          setStatusMessage({
            type: 'error',
            text: err?.message || 'Could not load authorized Facebook Pages.',
          });
        }
      }
    };

    window.addEventListener('message', onMessage);
    return () => window.removeEventListener('message', onMessage);
  }, [adminToken]);

  const handleStartFacebookOAuth = async () => {
    setConnecting(true);
    setStatusMessage(null);
    try {
      const res = await socialApiRequest<{
        success: boolean;
        authorizeUrl: string;
        redirectUri: string;
        scopes: string[];
      }>(adminToken, '/facebook/oauth/start', {
        method: 'POST',
        body: { includeInsights },
      });

      const w = 620;
      const h = 700;
      const left = Math.max(0, Math.round(window.screenX + (window.outerWidth - w) / 2));
      const top = Math.max(0, Math.round(window.screenY + (window.outerHeight - h) / 2));
      const popup = window.open(
        res.authorizeUrl,
        'cscdost_meta_oauth',
        `width=${w},height=${h},left=${left},top=${top},resizable=yes,scrollbars=yes`
      );

      if (!popup) {
        setConnecting(false);
        setStatusMessage({
          type: 'error',
          text: 'Popup was blocked by your browser. Please allow popups for this site and try again.',
        });
      }
    } catch (err: any) {
      setConnecting(false);
      setStatusMessage({
        type: 'error',
        text: err?.message || 'Unable to start Facebook OAuth.',
      });
    }
  };

  const handleConfirmPageSelection = async () => {
    if (!pendingSelectionId || !selectedPageId) return;
    setSelectingPage(true);
    try {
      const res = await socialApiRequest<{ success: boolean; account: PublicSocialAccount }>(
        adminToken,
        '/facebook/select-page',
        {
          method: 'POST',
          body: { selectionId: pendingSelectionId, pageId: selectedPageId },
        }
      );
      setPendingSelectionId(null);
      setPendingPages([]);
      setSelectedPageId('');
      setStatusMessage({
        type: 'success',
        text: `Connected Facebook Page "${res.account.accountName}" securely. Automation remains OFF until you enable it in Auto Publishing.`,
      });
      await onRefresh();
    } catch (err: any) {
      setStatusMessage({
        type: 'error',
        text: err?.message || 'Failed to save selected Facebook Page.',
      });
    } finally {
      setSelectingPage(false);
    }
  };

  const handleTestConnection = async (acct: PublicSocialAccount) => {
    setBusyAccountId(acct.id);
    setStatusMessage(null);
    try {
      const res = await socialApiRequest<{ ok: boolean; error?: string; account: PublicSocialAccount }>(
        adminToken,
        `/accounts/${encodeURIComponent(acct.id)}/test-connection`,
        { method: 'POST', body: {} }
      );
      if (res.ok) {
        setStatusMessage({
          type: 'success',
          text: `Verified live Graph API connection for "${res.account.accountName}".`,
        });
      } else {
        setStatusMessage({
          type: 'error',
          text: res.error || 'Facebook Page token validation failed.',
        });
      }
      await onRefresh();
    } catch (err: any) {
      setStatusMessage({ type: 'error', text: err?.message || 'Connection test failed.' });
    } finally {
      setBusyAccountId(null);
    }
  };

  const handleConfirmTestPost = async () => {
    if (!testPostModalAccount) return;
    setBusyAccountId(testPostModalAccount.id);
    setStatusMessage(null);
    try {
      const res = await socialApiRequest<{
        ok: boolean;
        externalPostId?: string;
        externalPermalink?: string;
        error?: string;
      }>(adminToken, `/accounts/${encodeURIComponent(testPostModalAccount.id)}/test-post`, {
        method: 'POST',
        body: {
          confirmTestPost: true,
          message: testPostMessage.trim(),
          linkUrl: 'https://www.cscdost.com',
        },
      });
      setTestPostModalAccount(null);
      const isDry = dryRunMode || String(res.externalPostId || '').startsWith('dryrun_');
      setStatusMessage({
        type: res.ok ? 'success' : 'error',
        text: res.ok
          ? isDry
            ? `Dry-run test post simulated (${res.externalPostId}). Live Facebook Page was NOT touched.`
            : `Test post published to Facebook Page (${res.externalPostId}).`
          : res.error || 'Test post failed.',
      });
      await onRefresh();
    } catch (err: any) {
      setStatusMessage({ type: 'error', text: err?.message || 'Test post failed.' });
    } finally {
      setBusyAccountId(null);
    }
  };

  const handleConfirmDisconnect = async () => {
    if (!disconnectModalAccount) return;
    setBusyAccountId(disconnectModalAccount.id);
    try {
      await socialApiRequest(adminToken, `/accounts/${encodeURIComponent(disconnectModalAccount.id)}`, {
        method: 'DELETE',
      });
      setStatusMessage({
        type: 'success',
        text: `Disconnected "${disconnectModalAccount.accountName}" and wiped stored encrypted tokens.`,
      });
      setDisconnectModalAccount(null);
      await onRefresh();
    } catch (err: any) {
      setStatusMessage({ type: 'error', text: err?.message || 'Disconnect failed.' });
    } finally {
      setBusyAccountId(null);
    }
  };

  const metaConfigured = readiness?.metaAppConfigured ?? false;

  return (
    <div className="space-y-6">
      {!metaConfigured && (
        <div className="bg-amber-50 border border-amber-200 rounded-2xl p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="flex items-start gap-3">
            <ShieldAlert className="w-5 h-5 text-amber-600 shrink-0 mt-0.5" />
            <div className="space-y-1">
              <p className="text-xs font-bold text-amber-900">
                Meta App Credentials Pending Configuration
              </p>
              <p className="text-xs text-amber-800 leading-relaxed">
                Missing server environment variables:{' '}
                <span className="font-mono font-semibold">
                  {readiness?.metaMissing && readiness.metaMissing.length > 0
                    ? readiness.metaMissing.join(', ')
                    : 'Server Meta Credentials'}
                </span>
                . Add them in your server environment (AI Studio Secrets / Hostinger Node.js Env) before connecting your Facebook Page.
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onNavigateSettings}
            className="px-3.5 py-2 bg-amber-900 hover:bg-amber-950 text-white text-xs font-semibold rounded-xl shrink-0 cursor-pointer transition-colors"
          >
            View Setup Checklist
          </button>
        </div>
      )}

      {statusMessage && (
        <div
          className={`p-3.5 rounded-2xl border text-xs font-medium flex items-center justify-between gap-3 ${
            statusMessage.type === 'success'
              ? 'bg-emerald-50 border-emerald-200 text-emerald-900'
              : 'bg-red-50 border-red-200 text-red-800'
          }`}
        >
          <div className="flex items-center gap-2.5">
            {statusMessage.type === 'success' ? (
              <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
            ) : (
              <XCircle className="w-4 h-4 text-red-600 shrink-0" />
            )}
            <span>{statusMessage.text}</span>
          </div>
          <button
            type="button"
            onClick={() => setStatusMessage(null)}
            className="text-[11px] font-semibold underline cursor-pointer shrink-0"
          >
            Dismiss
          </button>
        </div>
      )}

      {/* Connect Facebook Page Action Panel */}
      <div className="bg-white border border-[#E2E8F0] rounded-2xl p-5 flex flex-col lg:flex-row lg:items-center justify-between gap-5">
        <div className="space-y-2 max-w-2xl">
          <div className="flex items-center gap-2.5">
            <span className="w-9 h-9 rounded-xl bg-[#2563EB]/10 text-[#2563EB] flex items-center justify-center font-bold text-sm">
              f
            </span>
            <div>
              <h3 className="text-sm font-bold text-[#111827]">Official Facebook Page Connection (Meta OAuth 2.0)</h3>
              <p className="text-xs text-[#64748B]">
                Tokens are stored encrypted (AES-256-GCM) strictly on the server and never exposed to the browser.
              </p>
            </div>
          </div>

          <label className="inline-flex items-start gap-2.5 pt-1 cursor-pointer select-none">
            <input
              type="checkbox"
              checked={includeInsights}
              onChange={(e) => setIncludeInsights(e.target.checked)}
              className="mt-0.5 rounded border-[#CBD5E1] text-[#2563EB] focus:ring-[#2563EB]"
            />
            <span className="text-xs text-[#475569]">
              <strong className="text-[#111827]">Include <code className="text-[11px]">read_insights</code> Analytics scope</strong>{' '}
              (optional — default requests publishing scopes <code className="text-[11px]">pages_show_list</code>,{' '}
              <code className="text-[11px]">pages_manage_posts</code>, <code className="text-[11px]">pages_read_engagement</code>;
              enable only if your Meta App has <code className="text-[11px]">read_insights</code> approved)
            </span>
          </label>
        </div>

        <div className="flex items-center gap-3 shrink-0">
          <button
            type="button"
            onClick={handleStartFacebookOAuth}
            disabled={connecting || !metaConfigured}
            className="px-4 py-2.5 bg-[#2563EB] hover:bg-blue-700 disabled:bg-slate-300 disabled:cursor-not-allowed text-white text-xs font-semibold rounded-xl shadow-xs transition-all flex items-center gap-2 cursor-pointer"
          >
            {connecting ? <Loader2 className="w-4 h-4 animate-spin" /> : <Link2 className="w-4 h-4" />}
            <span>{connecting ? 'Waiting for Facebook...' : 'Connect Facebook Page'}</span>
          </button>
        </div>
      </div>

      {/* Connected Accounts List */}
      <div className="space-y-3">
        <h4 className="text-xs font-bold uppercase tracking-wider text-[#64748B]">
          Connected Facebook Pages ({accounts.length})
        </h4>

        {accounts.length === 0 ? (
          <div className="bg-white border border-dashed border-[#CBD5E1] rounded-2xl p-8 text-center space-y-2">
            <p className="text-sm font-semibold text-[#111827]">No Facebook Page Connected Yet</p>
            <p className="text-xs text-[#64748B] max-w-md mx-auto">
              Connect your official CSC DOST Facebook Page using Meta OAuth 2.0 above. No historical articles will ever be backfilled automatically upon connection.
            </p>
          </div>
        ) : (
          <div className="grid grid-cols-1 gap-4">
            {accounts.map((acct) => {
              const isBusy = busyAccountId === acct.id;
              const isActive = acct.status === 'active';
              const statusColors =
                acct.status === 'active'
                  ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
                  : acct.status === 'reauth_required'
                  ? 'bg-red-50 text-red-700 border-red-200'
                  : 'bg-amber-50 text-amber-800 border-amber-200';
              const resolvedPageUrl = acct.accountUrl || `https://www.facebook.com/${acct.externalAccountId}`;

              return (
                <div
                  key={acct.id}
                  className="bg-white border border-[#E2E8F0] rounded-2xl p-5 flex flex-col lg:flex-row lg:items-center justify-between gap-5"
                >
                  <div className="flex items-start gap-4 min-w-0">
                    {acct.pictureUrl ? (
                      <img
                        src={acct.pictureUrl}
                        alt={acct.accountName}
                        className="w-12 h-12 rounded-xl object-cover border border-[#E2E8F0] shrink-0"
                      />
                    ) : (
                      <div className="w-12 h-12 rounded-xl bg-[#0B1F3A] text-white flex items-center justify-center font-bold text-base shrink-0">
                        {acct.accountName.slice(0, 2).toUpperCase()}
                      </div>
                    )}

                    <div className="space-y-1.5 min-w-0">
                      <div className="flex flex-wrap items-center gap-2">
                        <h5 className="text-sm font-bold text-[#111827] truncate">{acct.accountName}</h5>
                        <span
                          className={`px-2 py-0.5 text-[10px] font-bold uppercase tracking-wider rounded-md border ${statusColors}`}
                        >
                          {acct.status.replace('_', ' ')}
                        </span>
                        <span className="px-2 py-0.5 text-[10px] font-semibold bg-slate-100 text-slate-700 rounded-md">
                          {acct.insightsPermitted ? 'Insights Enabled' : 'Standard Publishing Scopes'}
                        </span>
                      </div>

                      <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-[#64748B]">
                        <span>
                          Page ID: <code className="font-mono text-[#111827]">{acct.externalAccountId}</code>
                        </span>
                        <a
                          href={resolvedPageUrl}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="inline-flex items-center gap-1 text-[#2563EB] hover:underline font-medium"
                        >
                          <span>Open Facebook Page</span>
                          <ExternalLink className="w-3 h-3" />
                        </a>
                        <span>
                          Token Checksum: <code className="font-mono text-[#111827]">{acct.tokenFingerprint}</code>
                        </span>
                      </div>

                      <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-[11px] text-[#64748B]">
                        <span>Token Expires: {acct.tokenExpiresAt ? formatIstDateTime(acct.tokenExpiresAt) : 'Long-Lived / Page Token'}</span>
                        <span>Last Health Check: {formatIstDateTime(acct.lastConnectionCheckAt)}</span>
                        <span>Last Publish: {formatIstDateTime(acct.lastSuccessfulPublishAt)}</span>
                      </div>

                      {acct.grantedScopes.length > 0 && (
                        <p className="text-[11px] text-[#64748B]">
                          Granted Scopes:{' '}
                          <span className="font-mono text-[#334155]">{acct.grantedScopes.join(', ')}</span>
                        </p>
                      )}

                      {acct.pauseReason && (
                        <div className="mt-1.5 px-3 py-1.5 bg-red-50 border border-red-200 rounded-lg text-[11px] text-red-700 font-medium">
                          Attention: {acct.pauseReason}
                        </div>
                      )}
                    </div>
                  </div>

                  <div className="flex flex-wrap items-center gap-2 shrink-0">
                    <button
                      type="button"
                      disabled={isBusy}
                      onClick={() => handleTestConnection(acct)}
                      className="px-3 py-2 bg-slate-100 hover:bg-slate-200 text-[#111827] text-xs font-semibold rounded-xl flex items-center gap-1.5 cursor-pointer disabled:opacity-50"
                    >
                      {isBusy ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <ShieldCheck className="w-3.5 h-3.5 text-[#2563EB]" />}
                      <span>Test Connection</span>
                    </button>

                    <button
                      type="button"
                      disabled={isBusy || !isActive}
                      onClick={() => setTestPostModalAccount(acct)}
                      className="px-3 py-2 bg-[#2563EB]/10 hover:bg-[#2563EB]/20 text-[#2563EB] text-xs font-semibold rounded-xl flex items-center gap-1.5 cursor-pointer disabled:opacity-50"
                    >
                      <Send className="w-3.5 h-3.5" />
                      <span>Send Test Post</span>
                    </button>

                    <button
                      type="button"
                      disabled={connecting || !metaConfigured}
                      onClick={handleStartFacebookOAuth}
                      className="px-3 py-2 bg-slate-100 hover:bg-slate-200 text-[#111827] text-xs font-semibold rounded-xl flex items-center gap-1.5 cursor-pointer disabled:opacity-50"
                    >
                      <RefreshCw className="w-3.5 h-3.5" />
                      <span>Reconnect</span>
                    </button>

                    <button
                      type="button"
                      disabled={isBusy}
                      onClick={() => setDisconnectModalAccount(acct)}
                      className="px-3 py-2 bg-red-50 hover:bg-red-100 text-red-700 text-xs font-semibold rounded-xl flex items-center gap-1.5 cursor-pointer disabled:opacity-50"
                    >
                      <Unlink className="w-3.5 h-3.5" />
                      <span>Disconnect</span>
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>

      {/* Future Extensible Platforms */}
      <div className="space-y-3 pt-2">
        <h4 className="text-xs font-bold uppercase tracking-wider text-[#64748B]">
          Additional Channels Architecture (Future-Ready)
        </h4>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
          {platforms
            .filter((p) => p.status !== 'active')
            .map((p) => (
              <div
                key={p.id}
                className="bg-white/70 border border-[#E2E8F0] rounded-2xl p-4 flex items-start justify-between gap-3 opacity-85"
              >
                <div className="space-y-1">
                  <div className="flex items-center gap-2">
                    <Sparkles className="w-3.5 h-3.5 text-[#64748B]" />
                    <span className="text-xs font-bold text-[#111827]">{p.name}</span>
                  </div>
                  <p className="text-[11px] text-[#64748B] leading-relaxed">{p.description}</p>
                </div>
                <span className="px-2 py-0.5 bg-slate-100 border border-slate-200 text-slate-600 text-[10px] font-bold uppercase rounded-md shrink-0">
                  Coming Soon
                </span>
              </div>
            ))}
        </div>
      </div>

      {/* Page Selection Modal after OAuth */}
      {pendingSelectionId && (
        <div className="fixed inset-0 z-50 bg-slate-950/60 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white border border-[#E2E8F0] rounded-2xl max-w-lg w-full p-6 space-y-5 shadow-xl">
            <div className="space-y-1">
              <h3 className="text-base font-bold text-[#111827]">Select Facebook Page to Connect</h3>
              <p className="text-xs text-[#64748B]">
                Choose the official CSC DOST Page that will receive approved and scheduled posts.
              </p>
            </div>

            <div className="space-y-2.5 max-h-72 overflow-y-auto pr-1">
              {pendingPages.map((page) => (
                <label
                  key={page.id}
                  className={`flex items-center gap-3 p-3 rounded-xl border transition-all ${
                    !page.supportsPublishing
                      ? 'opacity-50 cursor-not-allowed border-slate-200 bg-slate-50'
                      : selectedPageId === page.id
                      ? 'border-[#2563EB] bg-blue-50/50 cursor-pointer'
                      : 'border-[#E2E8F0] hover:bg-slate-50 cursor-pointer'
                  }`}
                >
                  <input
                    type="radio"
                    name="fb_page_choice"
                    disabled={!page.supportsPublishing}
                    checked={selectedPageId === page.id}
                    onChange={() => setSelectedPageId(page.id)}
                    className="text-[#2563EB] focus:ring-[#2563EB]"
                  />
                  {page.pictureUrl ? (
                    <img src={page.pictureUrl} alt={page.name} className="w-10 h-10 rounded-lg object-cover" />
                  ) : (
                    <div className="w-10 h-10 rounded-lg bg-[#0B1F3A] text-white flex items-center justify-center font-bold text-xs">
                      FB
                    </div>
                  )}
                  <div className="min-w-0 flex-1">
                    <p className="text-xs font-bold text-[#111827] truncate">{page.name}</p>
                    <p className="text-[11px] text-[#64748B] truncate">
                      ID: {page.id} {page.categoryLabel ? `• ${page.categoryLabel}` : ''}{' '}
                      {!page.supportsPublishing ? '• Missing CREATE_CONTENT role' : ''}
                    </p>
                  </div>
                </label>
              ))}
            </div>

            <div className="flex items-center justify-end gap-2.5 pt-2">
              <button
                type="button"
                onClick={() => {
                  setPendingSelectionId(null);
                  setPendingPages([]);
                }}
                className="px-4 py-2 text-xs font-semibold text-[#64748B] hover:text-[#111827] cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="button"
                disabled={!selectedPageId || selectingPage}
                onClick={handleConfirmPageSelection}
                className="px-4 py-2 bg-[#2563EB] hover:bg-blue-700 text-white text-xs font-semibold rounded-xl flex items-center gap-2 cursor-pointer disabled:opacity-50"
              >
                {selectingPage && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
                <span>Connect Selected Page</span>
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Controlled Test Post Confirmation Modal */}
      {testPostModalAccount && (
        <div className="fixed inset-0 z-50 bg-slate-950/60 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white border border-[#E2E8F0] rounded-2xl max-w-md w-full p-6 space-y-4 shadow-xl">
            <div className="space-y-1">
              <h3 className="text-base font-bold text-[#111827]">Confirm Controlled Test Post</h3>
              <p className="text-xs text-[#64748B]">
                {dryRunMode
                  ? 'Dry-Run Mode is ON — this will simulate the Facebook API call locally without publishing publicly.'
                  : `This will publish a live verification post to "${testPostModalAccount.accountName}" referencing cscdost.com.`}
              </p>
            </div>
            <div>
              <label className="block text-xs font-semibold text-[#111827] mb-1">Test Post Message</label>
              <textarea
                rows={3}
                value={testPostMessage}
                onChange={(e) => setTestPostMessage(e.target.value)}
                className="w-full p-3 bg-[#F6F8FC] border border-[#E2E8F0] rounded-xl text-xs text-[#111827] focus:outline-none focus:border-[#2563EB]"
              />
            </div>
            <div className="flex items-center justify-end gap-2.5">
              <button
                type="button"
                onClick={() => setTestPostModalAccount(null)}
                className="px-4 py-2 text-xs font-semibold text-[#64748B] cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="button"
                disabled={busyAccountId === testPostModalAccount.id}
                onClick={handleConfirmTestPost}
                className="px-4 py-2 bg-[#2563EB] hover:bg-blue-700 text-white text-xs font-semibold rounded-xl flex items-center gap-2 cursor-pointer"
              >
                {busyAccountId === testPostModalAccount.id ? (
                  <Loader2 className="w-3.5 h-3.5 animate-spin" />
                ) : (
                  <Send className="w-3.5 h-3.5" />
                )}
                <span>{dryRunMode ? 'Simulate Test Post' : 'Confirm & Send Test Post'}</span>
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Disconnect Confirmation Modal */}
      {disconnectModalAccount && (
        <div className="fixed inset-0 z-50 bg-slate-950/60 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white border border-[#E2E8F0] rounded-2xl max-w-md w-full p-6 space-y-4 shadow-xl">
            <div className="flex items-start gap-3">
              <Trash2 className="w-5 h-5 text-red-600 shrink-0 mt-0.5" />
              <div className="space-y-1">
                <h3 className="text-base font-bold text-[#111827]">Disconnect Facebook Page?</h3>
                <p className="text-xs text-[#64748B] leading-relaxed">
                  Disconnecting <strong>{disconnectModalAccount.accountName}</strong> permanently deletes its encrypted Page access token from the server and pauses future automated posts. Publishing history and analytics remain preserved.
                </p>
              </div>
            </div>
            <div className="flex items-center justify-end gap-2.5">
              <button
                type="button"
                onClick={() => setDisconnectModalAccount(null)}
                className="px-4 py-2 text-xs font-semibold text-[#64748B] cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="button"
                disabled={busyAccountId === disconnectModalAccount.id}
                onClick={handleConfirmDisconnect}
                className="px-4 py-2 bg-red-600 hover:bg-red-700 text-white text-xs font-semibold rounded-xl cursor-pointer"
              >
                Disconnect Page
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
