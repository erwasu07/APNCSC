import crypto from 'crypto';
import type { Request } from 'express';
import { assertSafeExternalHttpUrl } from '../staffAuth';
import {
  decryptSocialToken,
  encryptSocialToken,
  redactSensitiveText,
} from './crypto';
import {
  getSocialAccountById,
  recordSocialAuditLog,
  updateSocialSettings,
  upsertSocialAccount,
} from './store';
import type {
  SocialAccountRecord,
  SocialAnalyticsRecord,
  SocialErrorClassification,
  SocialPublishFormat,
} from './types';

export const SOCIAL_OAUTH_STATE_COOKIE = 'social_oauth_state_nonce';
const OAUTH_STATE_TTL_MS = 10 * 60 * 1000;
const PAGE_SELECTION_TTL_MS = 10 * 60 * 1000;
const GRAPH_TIMEOUT_MS = 18_000;

export const DEFAULT_FACEBOOK_SCOPES = [
  'pages_show_list',
  'pages_manage_posts',
  'pages_read_engagement',
] as const;

export const OPTIONAL_ANALYTICS_SCOPE = 'read_insights' as const;

export interface PendingOAuthStateEntry {
  nonceHash: string;
  actor: string;
  includeInsights: boolean;
  redirectUri: string;
  expectedOrigin: string;
  expiresAt: number;
}

export interface PendingCandidatePage {
  id: string;
  name: string;
  categoryLabel?: string;
  link?: string;
  pictureUrl?: string;
  tasks: string[];
  supportsPublishing: boolean;
  accessToken: string; // Stored strictly in server RAM until selection completes
}

export interface PendingPageSelectionSession {
  selectionId: string;
  actor: string;
  grantedScopes: string[];
  pages: PendingCandidatePage[];
  expiresAt: number;
}

export interface MetaGraphTransportResponse {
  ok: boolean;
  status: number;
  headers: Record<string, string>;
  bodyText: string;
  timedOut?: boolean;
  networkAmbiguous?: boolean;
}

export type MetaGraphTransport = (
  url: string,
  init: { method: 'GET' | 'POST'; headers?: Record<string, string>; body?: string; timeoutMs?: number }
) => Promise<MetaGraphTransportResponse>;

const gStore = globalThis as typeof globalThis & {
  __cscSocialPendingOAuthStates?: Map<string, PendingOAuthStateEntry>;
  __cscSocialPendingPageSelections?: Map<string, PendingPageSelectionSession>;
  __cscMetaGraphTransportOverride?: MetaGraphTransport | null;
};

const pendingOAuthStates = (gStore.__cscSocialPendingOAuthStates ??= new Map());
const pendingPageSelections = (gStore.__cscSocialPendingPageSelections ??= new Map());

export function setMetaGraphTransportForTests(transport: MetaGraphTransport | null) {
  gStore.__cscMetaGraphTransportOverride = transport;
}

async function executeMetaFetch(
  url: string,
  init: { method: 'GET' | 'POST'; headers?: Record<string, string>; body?: string; timeoutMs?: number }
): Promise<MetaGraphTransportResponse> {
  if (gStore.__cscMetaGraphTransportOverride) {
    return gStore.__cscMetaGraphTransportOverride(url, init);
  }
  const timeoutMs = init.timeoutMs ?? GRAPH_TIMEOUT_MS;
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  try {
    const resp = await fetch(url, {
      method: init.method,
      headers: init.headers,
      body: init.body,
      signal: controller.signal,
    });
    const headersObj: Record<string, string> = {};
    resp.headers.forEach((v, k) => {
      headersObj[k.toLowerCase()] = v;
    });
    const bodyText = await resp.text();
    return {
      ok: resp.ok,
      status: resp.status,
      headers: headersObj,
      bodyText,
    };
  } catch (err: any) {
    const isAbort = err?.name === 'AbortError' || /abort|timeout|econnreset|socket/i.test(String(err?.message || ''));
    return {
      ok: false,
      status: 0,
      headers: {},
      bodyText: JSON.stringify({ error: { message: err?.message || 'Network failure communicating with Meta Graph API' } }),
      timedOut: isAbort,
      networkAmbiguous: isAbort,
    };
  } finally {
    clearTimeout(timer);
  }
}

export function getMetaGraphVersion(): string {
  const raw = (process.env.META_GRAPH_API_VERSION || 'v21.0').trim();
  if (!raw) return 'v21.0';
  return raw.startsWith('v') ? raw : `v${raw}`;
}

export function getMetaAppCredentials(): {
  appId: string;
  appSecret: string;
  configured: boolean;
  missing: string[];
} {
  const appId = (process.env.META_APP_ID || '').trim();
  const appSecret = (process.env.META_APP_SECRET || '').trim();
  const missing: string[] = [];
  if (!appId) missing.push('META_APP_ID');
  if (!appSecret) missing.push('META_APP_SECRET');
  return {
    appId,
    appSecret,
    configured: missing.length === 0,
    missing,
  };
}

export function resolvePublicSiteBaseUrl(): string {
  const raw = (
    process.env.PUBLIC_SITE_URL ||
    process.env.APP_BASE_URL ||
    'https://www.cscdost.com'
  )
    .trim()
    .replace(/\/+$/, '');
  return /^https?:\/\//i.test(raw) ? raw : 'https://www.cscdost.com';
}

export function resolveRuntimeAppUrl(req?: Request): string {
  const envAppUrl = (process.env.APP_URL || '').trim().replace(/\/+$/, '');
  if (envAppUrl && envAppUrl !== 'MY_APP_URL' && /^https?:\/\//i.test(envAppUrl)) {
    return envAppUrl;
  }
  if (req) {
    const rawHost = (req.get('x-forwarded-host') || req.get('host') || '').split(',')[0].trim();
    const proto = (req.get('x-forwarded-proto') || req.protocol || 'https').split(',')[0].trim();
    if (rawHost) {
      return `${proto}://${rawHost}`.replace(/\/+$/, '');
    }
  }
  return resolvePublicSiteBaseUrl();
}

export function getMetaOAuthRedirectUri(req?: Request): string {
  const explicit = (process.env.META_REDIRECT_URI || '').trim().replace(/\/+$/, '');
  if (explicit && /^https?:\/\//i.test(explicit)) {
    return explicit;
  }
  return `${resolveRuntimeAppUrl(req)}/api/social/facebook/callback`;
}

export function parseCookiesHeader(cookieHeader?: string): Record<string, string> {
  const out: Record<string, string> = {};
  if (!cookieHeader) return out;
  const parts = String(cookieHeader).split(';');
  for (const part of parts) {
    const idx = part.indexOf('=');
    if (idx <= 0) continue;
    const key = part.slice(0, idx).trim();
    const val = part.slice(idx + 1).trim();
    try {
      out[key] = decodeURIComponent(val);
    } catch {
      out[key] = val;
    }
  }
  return out;
}

function sha256Hex(val: string): string {
  return crypto.createHash('sha256').update(val, 'utf8').digest('hex');
}

export function computeAppSecretProof(accessToken: string, appSecret: string): string | undefined {
  if (!accessToken || !appSecret) return undefined;
  return crypto.createHmac('sha256', appSecret).update(accessToken, 'utf8').digest('hex');
}

function buildGraphUrl(pathWithLeadingSlash: string, params: Record<string, string | undefined>, accessToken?: string): string {
  const ver = getMetaGraphVersion();
  const base = `https://graph.facebook.com/${ver}${pathWithLeadingSlash}`;
  const qs = new URLSearchParams();
  for (const [k, v] of Object.entries(params)) {
    if (v !== undefined && v !== '') qs.set(k, v);
  }
  if (accessToken) {
    qs.set('access_token', accessToken);
    const { appSecret } = getMetaAppCredentials();
    const proof = computeAppSecretProof(accessToken, appSecret);
    if (proof) qs.set('appsecret_proof', proof);
  }
  const query = qs.toString();
  return query ? `${base}?${query}` : base;
}

export function createFacebookOAuthStart(
  req: Request,
  options: { actor: string; includeInsights?: boolean }
): {
  authorizeUrl: string;
  redirectUri: string;
  scopes: string[];
  stateNonceCookie: string;
  cookieHeaderValue: string;
} {
  const { appId, configured, missing } = getMetaAppCredentials();
  if (!configured) {
    throw new Error(`Meta OAuth not configured on server (${missing.join(', ')} missing).`);
  }

  const now = Date.now();
  for (const [k, v] of pendingOAuthStates.entries()) {
    if (v.expiresAt <= now) pendingOAuthStates.delete(k);
  }
  while (pendingOAuthStates.size >= 500) {
    const oldest = pendingOAuthStates.keys().next().value;
    if (!oldest) break;
    pendingOAuthStates.delete(oldest);
  }

  const state = crypto.randomBytes(32).toString('hex');
  const nonce = crypto.randomBytes(32).toString('hex');
  const redirectUri = getMetaOAuthRedirectUri(req);
  const expectedOrigin = new URL(resolveRuntimeAppUrl(req)).origin;

  pendingOAuthStates.set(state, {
    nonceHash: sha256Hex(nonce),
    actor: options.actor,
    includeInsights: Boolean(options.includeInsights),
    redirectUri,
    expectedOrigin,
    expiresAt: now + OAUTH_STATE_TTL_MS,
  });

  const scopes: string[] = [...DEFAULT_FACEBOOK_SCOPES];
  if (options.includeInsights) {
    scopes.push(OPTIONAL_ANALYTICS_SCOPE);
  }

  const ver = getMetaGraphVersion();
  const authUrl = new URL(`https://www.facebook.com/${ver}/dialog/oauth`);
  authUrl.searchParams.set('client_id', appId);
  authUrl.searchParams.set('redirect_uri', redirectUri);
  authUrl.searchParams.set('state', state);
  authUrl.searchParams.set('response_type', 'code');
  authUrl.searchParams.set('scope', scopes.join(','));
  authUrl.searchParams.set('auth_type', 'rerequest');

  const cookieHeaderValue = `${SOCIAL_OAUTH_STATE_COOKIE}=${encodeURIComponent(nonce)}; Max-Age=600; Path=/api/social/facebook/callback; HttpOnly; Secure; SameSite=None`;

  return {
    authorizeUrl: authUrl.toString(),
    redirectUri,
    scopes,
    stateNonceCookie: nonce,
    cookieHeaderValue,
  };
}

export function verifyAndConsumeOAuthState(
  incomingState: string | undefined,
  cookieNonce: string | undefined
): PendingOAuthStateEntry | null {
  if (!incomingState || !cookieNonce) return null;
  const entry = pendingOAuthStates.get(incomingState);
  if (!entry) return null;
  pendingOAuthStates.delete(incomingState); // Strictly single-use
  if (entry.expiresAt <= Date.now()) return null;

  const expectedBuf = Buffer.from(entry.nonceHash, 'utf8');
  const actualBuf = Buffer.from(sha256Hex(cookieNonce), 'utf8');
  if (expectedBuf.length !== actualBuf.length) return null;
  if (!crypto.timingSafeEqual(expectedBuf, actualBuf)) return null;
  return entry;
}

export function renderFacebookOAuthCallbackHtml(payload: {
  success: boolean;
  selectionId?: string;
  error?: string;
}): string {
  const safeObj = payload.success
    ? { type: 'OAUTH_AUTH_SUCCESS', selectionId: payload.selectionId }
    : { type: 'OAUTH_AUTH_ERROR', error: payload.error || 'Facebook authorization failed' };
  const safeJson = JSON.stringify(safeObj).replace(/</g, '\\u003c');
  const messageText = payload.success
    ? 'Facebook authorization complete. Returning to CSC Dost Staff Console...'
    : `Authorization was not completed (${String(payload.error || 'Cancelled').replace(/[<>]/g, '')}). You may close this window.`;

  return `<!doctype html>
<html lang="en">
  <head>
    <meta charset="utf-8" />
    <title>CSC Dost — Facebook Page Connection</title>
    <style>
      body { font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif; background: #f8fafc; color: #0f172a; display: flex; align-items: center; justify-content: center; min-height: 100vh; margin: 0; padding: 24px; }
      .card { background: #fff; border: 1px solid #e2e8f0; border-radius: 16px; padding: 28px; max-width: 420px; text-align: center; box-shadow: 0 4px 20px rgba(15,23,42,0.06); }
      h1 { font-size: 16px; margin: 0 0 8px; }
      p { font-size: 13px; color: #475569; line-height: 1.5; margin: 0; }
    </style>
  </head>
  <body>
    <div class="card">
      <h1>${payload.success ? 'Facebook Connected' : 'Authorization Cancelled or Failed'}</h1>
      <p>${messageText}</p>
    </div>
    <script>
      (function () {
        var msg = ${safeJson};
        try {
          if (window.opener && !window.opener.closed) {
            window.opener.postMessage(msg, window.location.origin);
            window.close();
            return;
          }
        } catch (e) {}
      })();
    </script>
  </body>
</html>`;
}

export async function handleFacebookOAuthCodeExchange(options: {
  code: string;
  redirectUri: string;
  actor: string;
}): Promise<{ selectionId: string; pages: Omit<PendingCandidatePage, 'accessToken'>[]; grantedScopes: string[] }> {
  const { appId, appSecret, configured } = getMetaAppCredentials();
  if (!configured) {
    throw new Error('META_APP_ID / META_APP_SECRET are not configured.');
  }

  // 1. Exchange code for short-lived User access token
  const tokenUrl = buildGraphUrl('/oauth/access_token', {
    client_id: appId,
    redirect_uri: options.redirectUri,
    client_secret: appSecret,
    code: options.code,
  });
  const tokenResp = await executeMetaFetch(tokenUrl, { method: 'GET' });
  const tokenData = safeJsonParse(tokenResp.bodyText);
  if (!tokenResp.ok || !tokenData?.access_token) {
    const errMsg = tokenData?.error?.message || 'Failed to exchange Meta OAuth authorization code.';
    throw new Error(redactSensitiveText(errMsg));
  }

  let userAccessToken = String(tokenData.access_token);

  // 2. Exchange for Long-Lived User Token (~60 days)
  try {
    const longUrl = buildGraphUrl('/oauth/access_token', {
      grant_type: 'fb_exchange_token',
      client_id: appId,
      client_secret: appSecret,
      fb_exchange_token: userAccessToken,
    });
    const longResp = await executeMetaFetch(longUrl, { method: 'GET' });
    const longData = safeJsonParse(longResp.bodyText);
    if (longResp.ok && longData?.access_token) {
      userAccessToken = String(longData.access_token);
    }
  } catch {
    // Non-fatal fallback: continue with short-lived token
  }

  // 3. Inspect actually granted permissions
  const grantedScopes: string[] = [];
  try {
    const permUrl = buildGraphUrl('/me/permissions', {}, userAccessToken);
    const permResp = await executeMetaFetch(permUrl, { method: 'GET' });
    const permData = safeJsonParse(permResp.bodyText);
    if (permResp.ok && Array.isArray(permData?.data)) {
      for (const row of permData.data) {
        if (row?.status === 'granted' && typeof row?.permission === 'string') {
          grantedScopes.push(row.permission);
        }
      }
    }
  } catch {}

  // 4. Retrieve managed Facebook Pages (/me/accounts)
  const pagesUrl = buildGraphUrl(
    '/me/accounts',
    { fields: 'id,name,category,link,picture{url},tasks,access_token', limit: '100' },
    userAccessToken
  );
  const pagesResp = await executeMetaFetch(pagesUrl, { method: 'GET' });
  const pagesData = safeJsonParse(pagesResp.bodyText);
  if (!pagesResp.ok || !Array.isArray(pagesData?.data)) {
    const msg = pagesData?.error?.message || 'Could not retrieve Facebook Pages managed by this account.';
    throw new Error(redactSensitiveText(msg));
  }

  const candidatePages: PendingCandidatePage[] = [];
  for (const p of pagesData.data) {
    if (!p?.id || !p?.name || !p?.access_token) continue;
    const tasks: string[] = Array.isArray(p.tasks) ? p.tasks.map(String) : [];
    const supportsPublishing =
      tasks.length === 0 ||
      tasks.includes('CREATE_CONTENT') ||
      tasks.includes('MANAGE');
    candidatePages.push({
      id: String(p.id),
      name: String(p.name),
      categoryLabel: p.category ? String(p.category) : undefined,
      link: p.link ? String(p.link) : `https://www.facebook.com/${p.id}`,
      pictureUrl: p.picture?.data?.url ? String(p.picture.data.url) : undefined,
      tasks,
      supportsPublishing,
      accessToken: String(p.access_token),
    });
  }

  if (candidatePages.length === 0) {
    throw new Error(
      'No Facebook Pages with Page access were returned. Ensure your Facebook account manages at least one Facebook Page and granted pages_show_list.'
    );
  }

  const now = Date.now();
  for (const [k, v] of pendingPageSelections.entries()) {
    if (v.expiresAt <= now) pendingPageSelections.delete(k);
  }

  const selectionId = `fbsel_${crypto.randomBytes(16).toString('hex')}`;
  pendingPageSelections.set(selectionId, {
    selectionId,
    actor: options.actor,
    grantedScopes,
    pages: candidatePages,
    expiresAt: now + PAGE_SELECTION_TTL_MS,
  });

  return {
    selectionId,
    grantedScopes,
    pages: candidatePages.map(({ accessToken: _omit, ...safe }) => safe),
  };
}

export function getPendingPageSelection(selectionId: string): {
  selectionId: string;
  grantedScopes: string[];
  pages: Omit<PendingCandidatePage, 'accessToken'>[];
} | null {
  const entry = pendingPageSelections.get(selectionId);
  if (!entry || entry.expiresAt <= Date.now()) {
    if (entry) pendingPageSelections.delete(selectionId);
    return null;
  }
  return {
    selectionId: entry.selectionId,
    grantedScopes: entry.grantedScopes,
    pages: entry.pages.map(({ accessToken: _omit, ...safe }) => safe),
  };
}

export async function finalizeFacebookPageSelection(options: {
  selectionId: string;
  pageId: string;
  actor: string;
}): Promise<SocialAccountRecord> {
  const session = pendingPageSelections.get(options.selectionId);
  if (!session || session.expiresAt <= Date.now()) {
    throw new Error('Page selection session expired. Please click Connect Facebook Page again.');
  }

  const chosen = session.pages.find((p) => p.id === options.pageId);
  if (!chosen) {
    throw new Error('Selected Facebook Page was not found in authorized session.');
  }
  if (!chosen.supportsPublishing) {
    throw new Error(`Selected Page "${chosen.name}" lacks CREATE_CONTENT or MANAGE publishing permissions.`);
  }

  // Verify live Page token works and read canonical metadata
  const verifyUrl = buildGraphUrl(
    `/${encodeURIComponent(chosen.id)}`,
    { fields: 'id,name,link,category,picture{url}' },
    chosen.accessToken
  );
  const verifyResp = await executeMetaFetch(verifyUrl, { method: 'GET' });
  const verifyData = safeJsonParse(verifyResp.bodyText);
  if (!verifyResp.ok || !verifyData?.id) {
    const errMsg = verifyData?.error?.message || 'Failed to verify Page publishing access token with Meta Graph API.';
    throw new Error(redactSensitiveText(errMsg));
  }

  // Optionally inspect token expiry via /debug_token
  let tokenExpiresAt: string | null = null;
  try {
    const { appId, appSecret } = getMetaAppCredentials();
    if (appId && appSecret) {
      const dbgUrl = buildGraphUrl('/debug_token', {
        input_token: chosen.accessToken,
        access_token: `${appId}|${appSecret}`,
      });
      const dbgResp = await executeMetaFetch(dbgUrl, { method: 'GET' });
      const dbgData = safeJsonParse(dbgResp.bodyText);
      const exp = Number(dbgData?.data?.expires_at || 0);
      if (exp > 0) {
        tokenExpiresAt = new Date(exp * 1000).toISOString();
      }
    }
  } catch {}

  const nowIso = new Date().toISOString();
  const encrypted = encryptSocialToken(chosen.accessToken);
  const record: SocialAccountRecord = {
    id: `fb_${chosen.id}`,
    platform: 'facebook',
    externalAccountId: chosen.id,
    accountName: String(verifyData.name || chosen.name),
    accountUrl: String(verifyData.link || chosen.link || `https://www.facebook.com/${chosen.id}`),
    pictureUrl: String(verifyData.picture?.data?.url || chosen.pictureUrl || '') || undefined,
    categoryLabel: String(verifyData.category || chosen.categoryLabel || '') || undefined,
    grantedScopes: session.grantedScopes,
    pageTasks: chosen.tasks,
    supportsPublishing: chosen.supportsPublishing,
    status: 'active',
    pauseReason: undefined,
    tokenPayload: encrypted,
    tokenExpiresAt,
    tokenLastVerifiedAt: nowIso,
    lastConnectionCheckAt: nowIso,
    lastSuccessfulPublishAt: null,
    connectedBy: options.actor,
    connectedAt: nowIso,
    updatedAt: nowIso,
    deletedAt: null,
  };

  await upsertSocialAccount(record);
  pendingPageSelections.delete(options.selectionId); // Wipe ephemeral unencrypted tokens

  await recordSocialAuditLog({
    action: 'facebook_page_connected',
    actor: options.actor,
    platform: 'facebook',
    targetId: record.id,
    details: {
      pageId: record.externalAccountId,
      pageName: record.accountName,
      scopes: record.grantedScopes,
      note: 'Historical posts were NOT auto-queued (strict opt-in forward-only invariant).',
    },
  });

  return record;
}

export function classifyMetaGraphError(resp: MetaGraphTransportResponse): {
  classification: SocialErrorClassification;
  errorCode: string;
  errorSubcode?: string;
  message: string;
  retryAfterSeconds?: number;
  recommendedFix: string;
  shouldPauseAccount: boolean;
} {
  const parsed = safeJsonParse(resp.bodyText);
  const errObj = parsed?.error || {};
  const code = String(errObj.code ?? resp.status ?? 'NETWORK_ERR');
  const subcode = errObj.error_subcode !== undefined ? String(errObj.error_subcode) : undefined;
  const rawMessage = redactSensitiveText(
    errObj.error_user_msg || errObj.message || `HTTP ${resp.status} communicating with Meta Graph API`
  );

  const retryAfterHeader = Number(resp.headers?.['retry-after'] || 0);
  const retryAfterSeconds = Number.isFinite(retryAfterHeader) && retryAfterHeader > 0 ? retryAfterHeader : undefined;

  if (resp.networkAmbiguous || resp.timedOut || resp.status === 502 || resp.status === 503 || resp.status === 504) {
    return {
      classification: 'ambiguous_timeout',
      errorCode: resp.timedOut ? 'TIMEOUT_AMBIGUOUS' : `HTTP_${resp.status || 'NET'}`,
      errorSubcode: subcode,
      message: `${rawMessage} — Response ambiguous; remote Page check required before retry.`,
      recommendedFix: 'Run Reconciliation check to inspect recent Facebook Page posts before retrying so no duplicate post is created.',
      shouldPauseAccount: false,
    };
  }

  // Token expired, invalidated, password changed, or permissions revoked
  if (
    code === '190' ||
    code === '102' ||
    subcode === '458' ||
    subcode === '459' ||
    subcode === '460' ||
    subcode === '463' ||
    subcode === '467' ||
    code === '10' ||
    code === '200' ||
    code === '230' ||
    resp.status === 401
  ) {
    return {
      classification: 'permanent_auth',
      errorCode: code,
      errorSubcode: subcode,
      message: rawMessage,
      recommendedFix: 'Facebook authorization expired or permissions were revoked. Click Reconnect to reauthorize Page access.',
      shouldPauseAccount: true,
    };
  }

  // Rate limiting or transient platform errors
  if (
    resp.status === 429 ||
    resp.status >= 500 ||
    code === '1' ||
    code === '2' ||
    code === '4' ||
    code === '17' ||
    code === '32' ||
    code === '341' ||
    code === '613'
  ) {
    return {
      classification: 'transient',
      errorCode: code,
      errorSubcode: subcode,
      message: rawMessage,
      retryAfterSeconds,
      recommendedFix: 'Temporary Meta API rate limit or server blip. Automatic retry will back off cleanly.',
      shouldPauseAccount: false,
    };
  }

  // Policy, spam, duplicate post text, or invalid content/image
  if (code === '368' || code === '506' || code === '100' || resp.status === 400 || resp.status === 403) {
    return {
      classification: 'policy_content',
      errorCode: code,
      errorSubcode: subcode,
      message: rawMessage,
      recommendedFix:
        code === '506'
          ? 'Facebook rejected this because identical content was recently posted. Edit the caption or cancel.'
          : 'Check caption wording, Open Graph URL accessibility, or image format before manually retrying.',
      shouldPauseAccount: false,
    };
  }

  return {
    classification: 'transient',
    errorCode: code,
    errorSubcode: subcode,
    message: rawMessage,
    retryAfterSeconds,
    recommendedFix: 'Verify Meta Graph API status and Page connection health, then retry.',
    shouldPauseAccount: false,
  };
}

export async function testFacebookAccountConnection(
  accountId: string,
  actor: string
): Promise<{
  ok: boolean;
  account: SocialAccountRecord;
  error?: string;
  tokenExpiresAt?: string | null;
}> {
  const acct = await getSocialAccountById(accountId);
  if (!acct) {
    throw new Error('Connected social account not found.');
  }

  let rawToken = '';
  try {
    rawToken = decryptSocialToken(acct.tokenPayload);
  } catch (err: any) {
    const paused: SocialAccountRecord = {
      ...acct,
      status: 'reauth_required',
      pauseReason: 'Stored Page access token could not be decrypted. Reauthorization required.',
      lastConnectionCheckAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    };
    await upsertSocialAccount(paused);
    return { ok: false, account: paused, error: paused.pauseReason };
  }

  const nowIso = new Date().toISOString();
  const checkUrl = buildGraphUrl(
    `/${encodeURIComponent(acct.externalAccountId)}`,
    { fields: 'id,name,link,picture{url},category' },
    rawToken
  );
  const resp = await executeMetaFetch(checkUrl, { method: 'GET' });
  const parsed = safeJsonParse(resp.bodyText);

  if (!resp.ok || !parsed?.id) {
    const diag = classifyMetaGraphError(resp);
    const updated: SocialAccountRecord = {
      ...acct,
      status: diag.shouldPauseAccount ? 'reauth_required' : acct.status,
      pauseReason: diag.shouldPauseAccount ? diag.message : acct.pauseReason,
      lastConnectionCheckAt: nowIso,
      updatedAt: nowIso,
    };
    await upsertSocialAccount(updated);
    if (diag.shouldPauseAccount) {
      await updateSocialSettings({ facebookAutoPublishEnabled: false }, 'System (Auto-Paused Expired Token)').catch(() => {});
    }
    await recordSocialAuditLog({
      action: 'facebook_connection_check_failed',
      actor,
      targetId: acct.id,
      details: { errorCode: diag.errorCode, classification: diag.classification, message: diag.message },
    });
    return { ok: false, account: updated, error: diag.message };
  }

  // Refresh granted permissions via /me/permissions if available
  const updated: SocialAccountRecord = {
    ...acct,
    accountName: String(parsed.name || acct.accountName),
    accountUrl: String(parsed.link || acct.accountUrl || `https://www.facebook.com/${acct.externalAccountId}`),
    pictureUrl: String(parsed.picture?.data?.url || acct.pictureUrl || '') || undefined,
    status: 'active',
    pauseReason: undefined,
    tokenLastVerifiedAt: nowIso,
    lastConnectionCheckAt: nowIso,
    updatedAt: nowIso,
  };
  await upsertSocialAccount(updated);
  await recordSocialAuditLog({
    action: 'facebook_connection_verified',
    actor,
    targetId: acct.id,
    details: { pageId: acct.externalAccountId, pageName: updated.accountName },
  });

  return { ok: true, account: updated, tokenExpiresAt: updated.tokenExpiresAt };
}

export async function disconnectFacebookAccount(accountId: string, actor: string): Promise<SocialAccountRecord> {
  const acct = await getSocialAccountById(accountId);
  if (!acct) {
    throw new Error('Connected account not found.');
  }
  const nowIso = new Date().toISOString();
  const cleared: SocialAccountRecord = {
    ...acct,
    status: 'disconnected',
    pauseReason: 'Disconnected by administrator.',
    supportsPublishing: false,
    tokenPayload: {
      ciphertext: '',
      iv: '',
      authTag: '',
      keyVersion: 'revoked',
      fingerprint: 'revoked',
    },
    updatedAt: nowIso,
  };
  await upsertSocialAccount(cleared);
  await recordSocialAuditLog({
    action: 'facebook_account_disconnected',
    actor,
    targetId: acct.id,
    details: { pageId: acct.externalAccountId, pageName: acct.accountName },
  });
  return cleared;
}

export async function publishToFacebookPage(params: {
  account: SocialAccountRecord;
  format: SocialPublishFormat;
  caption: string;
  shareUrl: string;
  imageUrl?: string;
  dryRun?: boolean;
}): Promise<{
  ok: boolean;
  externalPostId?: string;
  externalPermalink?: string;
  httpStatus: number;
  errorClassification: SocialErrorClassification;
  errorCode?: string;
  errorSubcode?: string;
  errorMessage?: string;
  retryAfterSeconds?: number;
  recommendedFix?: string;
  shouldPauseAccount?: boolean;
}> {
  const { account, format, caption, shareUrl, imageUrl, dryRun } = params;

  if (account.status !== 'active' || !account.supportsPublishing) {
    return {
      ok: false,
      httpStatus: 403,
      errorClassification: 'permanent_auth',
      errorCode: 'ACCOUNT_NOT_ACTIVE',
      errorMessage: `Account "${account.accountName}" is currently "${account.status}" and cannot publish.`,
      recommendedFix: 'Verify or reconnect your Facebook Page before publishing.',
      shouldPauseAccount: false,
    };
  }

  // Validate outbound URLs for SSRF / protocol safety
  try {
    await assertSafeExternalHttpUrl(shareUrl);
    if (format === 'image' && imageUrl) {
      await assertSafeExternalHttpUrl(imageUrl);
    }
  } catch (urlErr: any) {
    return {
      ok: false,
      httpStatus: 400,
      errorClassification: 'validation',
      errorCode: 'UNSAFE_URL',
      errorMessage: urlErr?.message || 'Blocked invalid or internal target URL.',
      recommendedFix: 'Ensure canonical article URL and featured image use public HTTPS URLs.',
    };
  }

  if (dryRun) {
    const fakeId = `dryrun_${account.externalAccountId}_${Date.now()}`;
    return {
      ok: true,
      externalPostId: fakeId,
      externalPermalink: `https://www.facebook.com/${account.externalAccountId}`,
      httpStatus: 200,
      errorClassification: 'success',
    };
  }

  let pageToken = '';
  try {
    pageToken = decryptSocialToken(account.tokenPayload);
  } catch {
    return {
      ok: false,
      httpStatus: 401,
      errorClassification: 'permanent_auth',
      errorCode: 'TOKEN_DECRYPT_ERROR',
      errorMessage: 'Stored Page access token could not be decrypted.',
      recommendedFix: 'Reconnect Facebook Page to issue a fresh encrypted Page token.',
      shouldPauseAccount: true,
    };
  }

  let endpointUrl = '';
  const bodyParams = new URLSearchParams();

  if (format === 'image' && imageUrl) {
    endpointUrl = buildGraphUrl(`/${encodeURIComponent(account.externalAccountId)}/photos`, {}, pageToken);
    const fullCaption = caption.includes(shareUrl) ? caption : `${caption}\n\n🔗 ${shareUrl}`;
    bodyParams.set('url', imageUrl);
    bodyParams.set('caption', fullCaption);
    bodyParams.set('published', 'true');
  } else {
    endpointUrl = buildGraphUrl(`/${encodeURIComponent(account.externalAccountId)}/feed`, {}, pageToken);
    bodyParams.set('message', caption);
    bodyParams.set('link', shareUrl);
  }

  const resp = await executeMetaFetch(endpointUrl, {
    method: 'POST',
    headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
    body: bodyParams.toString(),
  });

  const parsed = safeJsonParse(resp.bodyText);
  const returnedId = parsed?.post_id || parsed?.id;
  if (resp.ok && returnedId) {
    const externalPostId = String(returnedId);
    const permalink = externalPostId.includes('_')
      ? `https://www.facebook.com/${externalPostId.replace('_', '/posts/')}`
      : `https://www.facebook.com/${account.externalAccountId}/posts/${externalPostId}`;

    return {
      ok: true,
      externalPostId,
      externalPermalink: permalink,
      httpStatus: resp.status,
      errorClassification: 'success',
    };
  }

  const diag = classifyMetaGraphError(resp);
  return {
    ok: false,
    httpStatus: resp.status,
    errorClassification: diag.classification,
    errorCode: diag.errorCode,
    errorSubcode: diag.errorSubcode,
    errorMessage: diag.message,
    retryAfterSeconds: diag.retryAfterSeconds,
    recommendedFix: diag.recommendedFix,
    shouldPauseAccount: diag.shouldPauseAccount,
  };
}

/**
 * Checks recent published posts on the connected Facebook Page to resolve
 * RECONCILIATION REQUIRED jobs without blindly double-posting.
 */
export async function reconcileFacebookPagePost(params: {
  account: SocialAccountRecord;
  canonicalUrl: string;
  shareUrl: string;
  articleTitle: string;
}): Promise<{
  found: boolean;
  externalPostId?: string;
  externalPermalink?: string;
  error?: string;
}> {
  let pageToken = '';
  try {
    pageToken = decryptSocialToken(params.account.tokenPayload);
  } catch {
    return { found: false, error: 'Page token missing or unrecoverable.' };
  }

  const url = buildGraphUrl(
    `/${encodeURIComponent(params.account.externalAccountId)}/published_posts`,
    { fields: 'id,message,link,permalink_url,created_time,attachments{url,unshimmed_url}', limit: '25' },
    pageToken
  );

  const resp = await executeMetaFetch(url, { method: 'GET' });
  const parsed = safeJsonParse(resp.bodyText);
  if (!resp.ok || !Array.isArray(parsed?.data)) {
    return {
      found: false,
      error: redactSensitiveText(parsed?.error?.message || 'Unable to inspect Page published_posts.'),
    };
  }

  const cleanCanon = params.canonicalUrl.replace(/\/+$/, '').toLowerCase();
  const cleanShare = params.shareUrl.replace(/\/+$/, '').toLowerCase();
  const titleNorm = params.articleTitle.trim().toLowerCase().slice(0, 60);

  for (const post of parsed.data) {
    const msg = String(post.message || '').toLowerCase();
    const attUrls = [
      ...(post.link ? [String(post.link)] : []),
      ...(Array.isArray(post?.attachments?.data)
        ? post.attachments.data.flatMap((a: any) => [a?.url, a?.unshimmed_url]).filter(Boolean)
        : []),
    ].map((u: string) => String(u).toLowerCase());

    const urlMatched =
      msg.includes(cleanCanon) ||
      msg.includes(cleanShare) ||
      attUrls.some((u: string) => u.includes(cleanCanon) || u.includes(cleanShare));

    const titleMatched = titleNorm.length >= 16 && msg.includes(titleNorm);

    if (urlMatched || titleMatched) {
      return {
        found: true,
        externalPostId: String(post.id),
        externalPermalink: String(post.permalink_url || `https://www.facebook.com/${post.id}`),
      };
    }
  }

  return { found: false };
}

/**
 * Fetches verified engagement & insights ONLY when granted by Meta permissions.
 * Returns null metrics + explicit `unavailableReason` rather than fabricating zero/mock values.
 */
export async function fetchFacebookPostAnalytics(params: {
  account: SocialAccountRecord;
  publicationId: string;
  externalPostId: string;
}): Promise<SocialAnalyticsRecord> {
  const nowIso = new Date().toISOString();
  const hasInsightsScope = (params.account.grantedScopes || []).includes(OPTIONAL_ANALYTICS_SCOPE);

  if (!params.externalPostId || params.externalPostId.startsWith('dryrun_')) {
    return {
      publicationId: params.publicationId,
      externalPostId: params.externalPostId,
      insightsAvailable: false,
      unavailableReason: 'Dry-run or missing live Facebook Post ID.',
      reach: null,
      impressions: null,
      engagement: null,
      reactions: null,
      comments: null,
      shares: null,
      linkClicks: null,
      lastSyncedAt: nowIso,
    };
  }

  let pageToken = '';
  try {
    pageToken = decryptSocialToken(params.account.tokenPayload);
  } catch {
    return {
      publicationId: params.publicationId,
      externalPostId: params.externalPostId,
      insightsAvailable: false,
      unavailableReason: 'Account token requires reauthorization.',
      reach: null,
      impressions: null,
      engagement: null,
      reactions: null,
      comments: null,
      shares: null,
      linkClicks: null,
      lastSyncedAt: nowIso,
    };
  }

  // Step 1: Post-level public engagement summary (reactions, comments, shares via pages_read_engagement)
  let reactions: number | null = null;
  let comments: number | null = null;
  let shares: number | null = null;

  const postUrl = buildGraphUrl(
    `/${encodeURIComponent(params.externalPostId)}`,
    { fields: 'shares,reactions.summary(total_count),comments.summary(total_count)' },
    pageToken
  );
  const postResp = await executeMetaFetch(postUrl, { method: 'GET' });
  const postData = safeJsonParse(postResp.bodyText);
  if (postResp.ok && postData) {
    if (typeof postData?.reactions?.summary?.total_count === 'number') {
      reactions = postData.reactions.summary.total_count;
    }
    if (typeof postData?.comments?.summary?.total_count === 'number') {
      comments = postData.comments.summary.total_count;
    }
    if (typeof postData?.shares?.count === 'number') {
      shares = postData.shares.count;
    }
  }

  // Step 2: Reach, Impressions, Link Clicks ONLY if read_insights is granted
  let reach: number | null = null;
  let impressions: number | null = null;
  let linkClicks: number | null = null;
  let engagement: number | null = null;
  let unavailableReason: string | undefined;

  if (!hasInsightsScope) {
    unavailableReason = 'read_insights permission was not granted during Page connection.';
  } else {
    const insUrl = buildGraphUrl(
      `/${encodeURIComponent(params.externalPostId)}/insights`,
      { metric: 'post_impressions_unique,post_impressions,post_clicks' },
      pageToken
    );
    const insResp = await executeMetaFetch(insUrl, { method: 'GET' });
    const insData = safeJsonParse(insResp.bodyText);
    if (insResp.ok && Array.isArray(insData?.data)) {
      for (const m of insData.data) {
        const val = Number(m?.values?.[0]?.value ?? NaN);
        if (Number.isNaN(val)) continue;
        if (m.name === 'post_impressions_unique') reach = val;
        if (m.name === 'post_impressions') impressions = val;
        if (m.name === 'post_clicks') linkClicks = val;
      }
    } else {
      unavailableReason = redactSensitiveText(
        insData?.error?.message || 'Page Insights unavailable (requires Meta read_insights approval).'
      );
    }
  }

  if (reactions !== null || comments !== null || shares !== null) {
    engagement = (reactions ?? 0) + (comments ?? 0) + (shares ?? 0);
  }

  const insightsAvailable =
    reach !== null || impressions !== null || engagement !== null || linkClicks !== null;

  return {
    publicationId: params.publicationId,
    externalPostId: params.externalPostId,
    insightsAvailable,
    unavailableReason,
    reach,
    impressions,
    engagement,
    reactions,
    comments,
    shares,
    linkClicks,
    lastSyncedAt: nowIso,
  };
}

function safeJsonParse(raw: string): any {
  try {
    return JSON.parse(raw);
  } catch {
    return null;
  }
}
