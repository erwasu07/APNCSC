import crypto from 'crypto';
import fs from 'fs';
import http from 'http';
import https from 'https';
import net from 'net';
import tls from 'tls';

/**
 * Verified public Let's Encrypt Generation-Y cross-signed intermediate CA certificates.
 * Both are cryptographically verified at runtime against Node's built-in ISRG Root X1 / X2
 * in `tls.rootCertificates` before being included in the trusted CA bundle.
 *
 * Fixes incomplete-chain errors (UNABLE_TO_GET_ISSUER_CERT_LOCALLY) on Indian government
 * portals such as jkssb.nic.in that serve leaf -> YR1 without stapling the cross-signed Root YR.
 * Strict TLS verification (`rejectUnauthorized: true`) is ALWAYS enforced.
 */
const BUNDLED_VERIFIED_CROSS_CERT_PEMS: Array<{ label: string; pem: string }> = [
  {
    label: 'ISRG Root YR (cross-signed by ISRG Root X1, valid 2026-2032)',
    pem: `-----BEGIN CERTIFICATE-----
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
-----END CERTIFICATE-----`,
  },
  {
    label: 'ISRG Root YE (cross-signed by ISRG Root X2, valid 2026-2032)',
    pem: `-----BEGIN CERTIFICATE-----
MIICpjCCAiugAwIBAgIRAIchZfw0tuX7qK3Vs3BftTowCgYIKoZIzj0EAwMwTzEL
MAkGA1UEBhMCVVMxKTAnBgNVBAoTIEludGVybmV0IFNlY3VyaXR5IFJlc2VhcmNo
IEdyb3VwMRUwEwYDVQQDEwxJU1JHIFJvb3QgWDIwHhcNMjYwNTEzMDAwMDAwWhcN
MzIwOTAyMjM1OTU5WjAuMQswCQYDVQQGEwJVUzENMAsGA1UEChMESVNSRzEQMA4G
A1UEAxMHUm9vdCBZRTB2MBAGByqGSM49AgEGBSuBBAAiA2IABDwS/6vhrcVqcbBo
+wgdI3fwn9x7DNJJOY/lTOti0vkwuRN87RhEhTH17E7XyFjWsPYhIPt/wzOqxTd2
b+4ZJNy9ID04YywF9U5zasDVyGSNErVNtz8uSGh5izW87j77GaOB6zCB6DAOBgNV
HQ8BAf8EBAMCAQYwEwYDVR0lBAwwCgYIKwYBBQUHAwEwDwYDVR0TAQH/BAUwAwEB
/zAdBgNVHQ4EFgQUo8gmWo6hTNA1Y/ybI8g6rlbzT1YwHwYDVR0jBBgwFoAUfEKW
rt5LSDv6kviejM9ti6lyN5UwMgYIKwYBBQUHAQEEJjAkMCIGCCsGAQUFBzAChhZo
dHRwOi8veDIuaS5sZW5jci5vcmcvMBMGA1UdIAQMMAowCAYGZ4EMAQIBMCcGA1Ud
HwQgMB4wHKAaoBiGFmh0dHA6Ly94Mi5jLmxlbmNyLm9yZy8wCgYIKoZIzj0EAwMD
aQAwZgIxAMU19WCtmxVND8UHBZRoma49Z7jPs64Dma0eTu1OChVbB/2J7GV3nvYK
Ax54uk1G9QIxAO0miLVJu8PLNiXXXkiE/gsK3CTRTF/aeo4bMX42Zw40csRU6AC2
6hSW1/IWaas6dg==
-----END CERTIFICATE-----`,
  },
];

const ALLOWED_PUBLIC_AIA_CA_HOST_PATTERNS: RegExp[] = [
  /(?:^|\.)lencr\.org$/i,
  /(?:^|\.)digicert\.com$/i,
  /(?:^|\.)sectigo\.com$/i,
  /(?:^|\.)comodoca\.com$/i,
  /(?:^|\.)globalsign\.com$/i,
  /(?:^|\.)entrust\.net$/i,
  /(?:^|\.)pki\.goog$/i,
  /(?:^|\.)cca\.gov\.in$/i,
  /(?:^|\.)nic\.in$/i,
  /(?:^|\.)godaddy\.com$/i,
  /(?:^|\.)starfieldtech\.com$/i,
  /(?:^|\.)emudhra\.com$/i,
];

let cachedBaseCaBundle: string[] | null = null;
let cachedRootX509s: crypto.X509Certificate[] | null = null;
const verifiedDynamicIntermediates = new Map<string, string>(); // fingerprint256 -> PEM
const aiaCheckedHosts = new Map<string, { checkedAt: number; resolved: boolean; note: string }>();

function getRootX509Certificates(): crypto.X509Certificate[] {
  if (cachedRootX509s) return cachedRootX509s;
  const roots: crypto.X509Certificate[] = [];
  for (const pem of tls.rootCertificates) {
    try {
      roots.push(new crypto.X509Certificate(pem));
    } catch {}
  }
  // Also inspect OS CA store on Linux servers (Hostinger) if present
  for (const osPath of ['/etc/ssl/certs/ca-certificates.crt', '/etc/pki/tls/certs/ca-bundle.crt']) {
    try {
      if (fs.existsSync(osPath)) {
        const raw = fs.readFileSync(osPath, 'utf8');
        const pems = raw.match(/-----BEGIN CERTIFICATE-----[\s\S]*?-----END CERTIFICATE-----/g) || [];
        const seen = new Set(roots.map((r) => r.fingerprint256));
        for (const p of pems) {
          try {
            const x = new crypto.X509Certificate(p);
            if (!seen.has(x.fingerprint256)) {
              seen.add(x.fingerprint256);
              roots.push(x);
            }
          } catch {}
        }
        break;
      }
    } catch {}
  }
  cachedRootX509s = roots;
  return roots;
}

/**
 * Cryptographically verifies that a candidate CA intermediate certificate:
 * 1. Is a valid X.509 CA certificate (`ca === true`)
 * 2. Is currently within its validity window
 * 3. Chains cryptographically (`checkIssued` + `verify(parent.publicKey)`) to a trusted root
 *    already present in Node's `tls.rootCertificates` (or OS trust store).
 */
export function verifyIntermediateAgainstTrustedRoots(
  candidatePem: string,
  extraVerifiedParents: crypto.X509Certificate[] = []
): { valid: boolean; cert?: crypto.X509Certificate; parentSubject?: string; reason?: string } {
  try {
    const cert = new crypto.X509Certificate(candidatePem);
    if (!cert.ca) {
      return { valid: false, reason: 'Certificate is not a CA certificate' };
    }
    const nowMs = Date.now();
    const fromMs = Date.parse(cert.validFrom);
    const toMs = Date.parse(cert.validTo);
    if (Number.isFinite(fromMs) && nowMs < fromMs) {
      return { valid: false, reason: `Intermediate CA not valid until ${cert.validFrom}` };
    }
    if (Number.isFinite(toMs) && nowMs > toMs) {
      return { valid: false, reason: `Intermediate CA expired on ${cert.validTo}` };
    }

    const trustedParents = [...getRootX509Certificates(), ...extraVerifiedParents];
    for (const parent of trustedParents) {
      try {
        if (cert.checkIssued(parent) && cert.verify(parent.publicKey)) {
          return {
            valid: true,
            cert,
            parentSubject: parent.subject.replace(/\n/g, ', '),
          };
        }
      } catch {}
    }
    return { valid: false, cert, reason: 'Intermediate CA does not chain to a trusted root CA' };
  } catch (err: any) {
    return { valid: false, reason: err?.message || 'Invalid X.509 PEM certificate' };
  }
}

/**
 * Returns the complete verified CA trust bundle combining:
 * - Node's built-in `tls.rootCertificates`
 * - Linux OS CA bundle (if available on Hostinger)
 * - Cryptographically verified cross-signed public intermediates (ISRG Root YR / YE)
 * - Any runtime AIA intermediates verified cryptographically up to trusted roots
 */
export function getTrustedCaBundle(): string[] {
  if (!cachedBaseCaBundle) {
    const bundle: string[] = [...tls.rootCertificates];
    const seen = new Set<string>();
    for (const r of getRootX509Certificates()) {
      seen.add(r.fingerprint256);
    }

    // Add OS CA store certificates if present and not already in Node's bundle
    for (const osPath of ['/etc/ssl/certs/ca-certificates.crt', '/etc/pki/tls/certs/ca-bundle.crt']) {
      try {
        if (fs.existsSync(osPath)) {
          const raw = fs.readFileSync(osPath, 'utf8');
          const pems = raw.match(/-----BEGIN CERTIFICATE-----[\s\S]*?-----END CERTIFICATE-----/g) || [];
          for (const p of pems) {
            bundle.push(p);
          }
          break;
        }
      } catch {}
    }

    // Add bundled cross-signed intermediates ONLY after cryptographic verification against trusted roots
    for (const item of BUNDLED_VERIFIED_CROSS_CERT_PEMS) {
      const check = verifyIntermediateAgainstTrustedRoots(item.pem);
      if (check.valid && check.cert && !seen.has(check.cert.fingerprint256)) {
        seen.add(check.cert.fingerprint256);
        bundle.push(item.pem);
      }
    }

    cachedBaseCaBundle = bundle;
  }

  if (verifiedDynamicIntermediates.size === 0) {
    return cachedBaseCaBundle;
  }
  return [...cachedBaseCaBundle, ...Array.from(verifiedDynamicIntermediates.values())];
}

export function getTrustedTlsDiagnosticsSummary(): {
  nodeRootCount: number;
  verifiedTotalCaCount: number;
  dynamicAiaIntermediatesCount: number;
  serverUtcIso: string;
  serverClockHealthy: boolean;
} {
  const now = new Date();
  const year = now.getUTCFullYear();
  return {
    nodeRootCount: tls.rootCertificates.length,
    verifiedTotalCaCount: getTrustedCaBundle().length,
    dynamicAiaIntermediatesCount: verifiedDynamicIntermediates.size,
    serverUtcIso: now.toISOString(),
    serverClockHealthy: year >= 2025 && year <= 2032,
  };
}

function derOrPemToPem(buf: Buffer): string | null {
  const asText = buf.toString('utf8');
  if (asText.includes('-----BEGIN CERTIFICATE-----')) {
    const m = asText.match(/-----BEGIN CERTIFICATE-----[\s\S]*?-----END CERTIFICATE-----/);
    return m ? m[0] : null;
  }
  if (buf.length < 100 || buf.length > 16384 || buf[0] !== 0x30) {
    return null;
  }
  const b64 = buf.toString('base64').match(/.{1,64}/g)?.join('\n');
  return b64 ? `-----BEGIN CERTIFICATE-----\n${b64}\n-----END CERTIFICATE-----` : null;
}

function extractAiaCaIssuerUrls(infoAccess?: string): string[] {
  if (!infoAccess) return [];
  const matches = Array.from(infoAccess.matchAll(/CA Issuers\s*-\s*URI:(https?:\/\/[^\s\r\n]+)/gi));
  return matches.map((m) => m[1].trim()).filter((u) => {
    try {
      const parsed = new URL(u);
      return ALLOWED_PUBLIC_AIA_CA_HOST_PATTERNS.some((re) => re.test(parsed.hostname));
    } catch {
      return false;
    }
  });
}

/**
 * Inspects a remote server's TLS certificate chain ONLY for diagnostic & RFC 5280 AIA
 * intermediate resolution when a strict connection fails with UNABLE_TO_GET_ISSUER_CERT_LOCALLY.
 * Never transmits HTTP requests or reads application data over an unverified socket.
 * Any downloaded intermediate MUST cryptographically verify up to Node's built-in trusted roots.
 */
export async function attemptVerifiedAiaIntermediateResolution(
  hostname: string,
  port = 443,
  verifiedIpv4?: string
): Promise<{ resolved: boolean; note: string }> {
  const cacheKey = `${hostname.toLowerCase()}:${port}`;
  const cached = aiaCheckedHosts.get(cacheKey);
  if (cached && Date.now() - cached.checkedAt < 30 * 60 * 1000) {
    return { resolved: cached.resolved, note: cached.note };
  }

  // Step 1: Read peer certificate metadata ONLY (close socket immediately without transmitting data)
  const peerInfo = await new Promise<{
    aiaUrls: string[];
    subject?: string;
    issuer?: string;
    validTo?: string;
    expired?: boolean;
    notYetValid?: boolean;
    hostnameMismatch?: boolean;
  } | null>((resolve) => {
    let settled = false;
    const done = (val: any) => {
      if (settled) return;
      settled = true;
      resolve(val);
    };

    const socket = tls.connect(
      {
        host: verifiedIpv4 && net.isIPv4(verifiedIpv4) ? verifiedIpv4 : hostname,
        port,
        servername: hostname,
        // Read-only handshake solely to inspect X.509 AIA issuer URLs; zero HTTP traffic sent
        rejectUnauthorized: false,
        timeout: 8000,
      },
      () => {
        try {
          const peer = socket.getPeerCertificate(true);
          socket.destroy();
          if (!peer || !peer.raw) {
            done(null);
            return;
          }
          const leafX509 = new crypto.X509Certificate(peer.raw);
          const nowMs = Date.now();
          const expired = Number.isFinite(Date.parse(leafX509.validTo)) && nowMs > Date.parse(leafX509.validTo);
          const notYetValid = Number.isFinite(Date.parse(leafX509.validFrom)) && nowMs < Date.parse(leafX509.validFrom);
          const hostnameMatch = Boolean(leafX509.checkHost(hostname));

          const aiaUrls: string[] = [];
          let cur: any = peer;
          const seenRaw = new Set<string>();
          for (let depth = 0; depth < 5 && cur && cur.raw; depth++) {
            const fp = cur.fingerprint256 || String(depth);
            if (seenRaw.has(fp)) break;
            seenRaw.add(fp);
            try {
              const x = new crypto.X509Certificate(cur.raw);
              aiaUrls.push(...extractAiaCaIssuerUrls(x.infoAccess));
            } catch {}
            cur = cur.issuerCertificate;
          }

          done({
            aiaUrls: Array.from(new Set(aiaUrls)),
            subject: leafX509.subject.replace(/\n/g, ', '),
            issuer: leafX509.issuer.replace(/\n/g, ', '),
            validTo: leafX509.validTo,
            expired,
            notYetValid,
            hostnameMismatch: !hostnameMatch,
          });
        } catch {
          socket.destroy();
          done(null);
        }
      }
    );

    socket.on('timeout', () => {
      socket.destroy();
      done(null);
    });
    socket.on('error', () => {
      socket.destroy();
      done(null);
    });
  });

  if (!peerInfo) {
    const out = { resolved: false, note: 'Unable to inspect peer TLS certificate metadata' };
    aiaCheckedHosts.set(cacheKey, { checkedAt: Date.now(), ...out });
    return out;
  }

  if (peerInfo.expired) {
    const out = { resolved: false, note: `Leaf certificate expired on ${peerInfo.validTo}` };
    aiaCheckedHosts.set(cacheKey, { checkedAt: Date.now(), ...out });
    return out;
  }
  if (peerInfo.notYetValid) {
    const out = { resolved: false, note: 'Leaf certificate is not yet valid (check server clock)' };
    aiaCheckedHosts.set(cacheKey, { checkedAt: Date.now(), ...out });
    return out;
  }
  if (peerInfo.hostnameMismatch) {
    const out = { resolved: false, note: `Certificate SAN/CN does not match hostname ${hostname}` };
    aiaCheckedHosts.set(cacheKey, { checkedAt: Date.now(), ...out });
    return out;
  }

  if (peerInfo.aiaUrls.length === 0) {
    const out = { resolved: false, note: `No trusted public AIA CA issuer URL present (issuer: ${peerInfo.issuer || 'unknown'})` };
    aiaCheckedHosts.set(cacheKey, { checkedAt: Date.now(), ...out });
    return out;
  }

  // Step 2: Walk up to 3 AIA hops, collect intermediate PEMs, and verify chain up to trusted roots
  const fetchedPems: string[] = [];
  const queue = [...peerInfo.aiaUrls];
  const visited = new Set<string>();

  while (queue.length > 0 && fetchedPems.length < 3) {
    const aiaUrl = queue.shift()!;
    if (visited.has(aiaUrl)) continue;
    visited.add(aiaUrl);

    try {
      const ctrl = new AbortController();
      const t = setTimeout(() => ctrl.abort(), 6000);
      const res = await fetch(aiaUrl, { signal: ctrl.signal });
      clearTimeout(t);
      if (!res.ok) continue;
      const arr = await res.arrayBuffer();
      if (arr.byteLength > 16_384) continue;
      const pem = derOrPemToPem(Buffer.from(arr));
      if (!pem) continue;
      const cert = new crypto.X509Certificate(pem);
      if (!cert.ca) continue;
      fetchedPems.push(pem);
      const nextAias = extractAiaCaIssuerUrls(cert.infoAccess);
      for (const nxt of nextAias) {
        if (!visited.has(nxt)) queue.push(nxt);
      }
    } catch {}
  }

  // Step 3: Iteratively verify fetched intermediates starting from those directly signed by trusted roots
  const newlyVerified: crypto.X509Certificate[] = [];
  const remaining = [...fetchedPems];
  let progressed = true;
  while (progressed && remaining.length > 0) {
    progressed = false;
    for (let i = remaining.length - 1; i >= 0; i--) {
      const pem = remaining[i];
      const check = verifyIntermediateAgainstTrustedRoots(pem, newlyVerified);
      if (check.valid && check.cert) {
        verifiedDynamicIntermediates.set(check.cert.fingerprint256, pem);
        newlyVerified.push(check.cert);
        remaining.splice(i, 1);
        progressed = true;
      }
    }
  }

  const out =
    newlyVerified.length > 0
      ? {
          resolved: true,
          note: `Verified ${newlyVerified.length} missing public intermediate CA certificate(s) against trusted root CAs`,
        }
      : {
          resolved: false,
          note: `Fetched AIA certificates did not verify against trusted root CAs (issuer: ${peerInfo.issuer || 'unknown'})`,
        };

  aiaCheckedHosts.set(cacheKey, { checkedAt: Date.now(), ...out });
  return out;
}

/**
 * Executes an HTTP/HTTPS request using Node's native http/https module with:
 * - Verified trusted CA bundle (Node roots + OS CA store + cryptographically verified public intermediates)
 * - Strict TLS verification (`rejectUnauthorized: true`) ALWAYS enabled
 * - Proper SNI (`servername`)
 * - Optional pinned verified public IPv4 address (never private/loopback/metadata IPs)
 * - Support for GET and POST requests (for permitted official public AJAX partial endpoints)
 * - Configurable timeout and hard response byte safety cap
 */
export async function fetchWithTrustedTls(params: {
  targetUrl: URL;
  method?: 'GET' | 'POST';
  headers?: Record<string, string>;
  body?: string;
  verifiedIpv4?: string;
  maxBytes: number;
  expectBinary?: boolean;
  timeoutMs: number;
  userAgent: string;
}): Promise<{
  status: number;
  headers: Record<string, string | undefined>;
  buffer: Buffer;
}> {
  if (params.verifiedIpv4 && !net.isIPv4(params.verifiedIpv4)) {
    throw new Error('Invalid IPv4 address for trusted fetch');
  }

  return new Promise((resolve, reject) => {
    const isHttps = params.targetUrl.protocol === 'https:';
    const mod = isHttps ? https : http;
    let settled = false;
    const finish = (err: any, value?: any) => {
      if (settled) return;
      settled = true;
      if (err) reject(err);
      else resolve(value);
    };

    const reqHeaders: Record<string, string> = {
      Host: params.targetUrl.host,
      'User-Agent': params.userAgent,
      Accept: params.expectBinary
        ? 'application/pdf,application/octet-stream,*/*;q=0.8'
        : 'text/html,application/xhtml+xml,application/json,application/xml;q=0.9,*/*;q=0.8',
      'Accept-Language': 'en-IN,en;q=0.9',
      Connection: 'close',
      ...(params.headers || {}),
    };

    const bodyBuf = params.body ? Buffer.from(params.body, 'utf8') : undefined;
    if (bodyBuf && !reqHeaders['Content-Length'] && !reqHeaders['content-length']) {
      reqHeaders['Content-Length'] = String(bodyBuf.byteLength);
    }

    const reqOptions: https.RequestOptions = {
      protocol: params.targetUrl.protocol,
      hostname: params.targetUrl.hostname,
      port: params.targetUrl.port || (isHttps ? 443 : 80),
      path: `${params.targetUrl.pathname || '/'}${params.targetUrl.search || ''}`,
      method: params.method || 'GET',
      headers: reqHeaders,
      ...(params.verifiedIpv4
        ? {
            family: 4,
            lookup: ((_host: string, _opts: any, cb: any) => {
              cb(null, params.verifiedIpv4, 4);
            }) as any,
          }
        : {}),
      ...(isHttps
        ? {
            servername: params.targetUrl.hostname,
            rejectUnauthorized: true,
            ca: getTrustedCaBundle(),
          }
        : {}),
    };

    const req = mod.request(reqOptions, (res) => {
      const status = res.statusCode || 0;
      const headers: Record<string, string | undefined> = {
        location: typeof res.headers.location === 'string' ? res.headers.location : undefined,
        'content-type': typeof res.headers['content-type'] === 'string' ? res.headers['content-type'] : undefined,
        'content-length': typeof res.headers['content-length'] === 'string' ? res.headers['content-length'] : undefined,
        'last-modified': typeof res.headers['last-modified'] === 'string' ? res.headers['last-modified'] : undefined,
      };

      const cl = Number(headers['content-length'] || '0');
      if (cl > params.maxBytes) {
        res.destroy();
        const capErr: any = new Error(
          `PDF/payload size (${Math.round(cl / 1024)} KB) exceeds ${Math.round(params.maxBytes / 1024)} KB safety limit`
        );
        capErr.code = 'ERR_PAYLOAD_TOO_LARGE';
        capErr.__cscCapExceeded = true;
        capErr.__cscStatus = status || 200;
        finish(capErr);
        return;
      }

      const chunks: Buffer[] = [];
      let total = 0;
      res.on('data', (chunk: Buffer) => {
        total += chunk.length;
        if (total > params.maxBytes) {
          res.destroy();
          const capErr: any = new Error(
            `Downloaded PDF/payload (${Math.round(total / 1024)} KB+) exceeded ${Math.round(params.maxBytes / 1024)} KB safety limit`
          );
          capErr.code = 'ERR_PAYLOAD_TOO_LARGE';
          capErr.__cscCapExceeded = true;
          capErr.__cscStatus = status || 200;
          finish(capErr);
          return;
        }
        chunks.push(chunk);
      });
      res.on('end', () => {
        finish(null, { status, headers, buffer: Buffer.concat(chunks) });
      });
      res.on('error', (e) => finish(e));
    });

    req.setTimeout(params.timeoutMs, () => {
      const timeoutErr: any = new Error(`Connection timed out after ${params.timeoutMs}ms`);
      timeoutErr.code = 'ETIMEDOUT';
      req.destroy(timeoutErr);
      finish(timeoutErr);
    });
    req.on('error', (e) => finish(e));
    if (bodyBuf) {
      req.write(bodyBuf);
    }
    req.end();
  });
}
