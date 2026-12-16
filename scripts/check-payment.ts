/**
 * Payment Gateway, Staff Auth, SSE & Receipt PDF Verification Script
 * Runs against isolated temporary CSC_DATA_DIR with CSC_SKIP_AUTO_START=1 and
 * mocked external PayU Verify API fetch calls (no live funds or production DB touched).
 *
 * Run with: npx tsx scripts/check-payment.ts
 */

import assert from 'node:assert/strict';
import crypto from 'node:crypto';
import fs from 'node:fs';
import http from 'node:http';
import os from 'node:os';
import path from 'node:path';

let passed = 0;
async function check(name: string, fn: () => Promise<void> | void): Promise<void> {
  await fn();
  passed += 1;
  console.log(`  [PASS] ${name}`);
}

function buildPayUResponseHash(params: Record<string, string>, salt: string): string {
  const {
    key = '',
    txnid = '',
    amount = '',
    productinfo = '',
    firstname = '',
    email = '',
    status = '',
    udf1 = '',
    udf2 = '',
    udf3 = '',
    udf4 = '',
    udf5 = '',
  } = params;
  const seq = `${salt}|${status}||||||${udf5}|${udf4}|${udf3}|${udf2}|${udf1}|${email}|${firstname}|${productinfo}|${amount}|${txnid}|${key}`;
  return crypto.createHash('sha512').update(seq).digest('hex').toLowerCase();
}

async function main() {
  const tmpDataDir = fs.mkdtempSync(path.join(os.tmpdir(), 'csc-pay-check-'));
  process.env.CSC_SKIP_AUTO_START = '1';
  process.env.CSC_DATA_DIR = tmpDataDir;
  process.env.APP_BASE_URL = 'http://127.0.0.1:3000';

  // Ensure initial clean test state without admin/PayU keys
  delete process.env.ADMIN_USER;
  delete process.env.ADMIN_PASS;
  delete process.env.ADMIN_TOKEN;
  delete process.env.PAYU_MERCHANT_KEY;
  delete process.env.PAYU_KEY;
  delete process.env.PAYU_MERCHANT_SALT;
  delete process.env.PAYU_SALT;
  process.env.PAYU_ENV = 'test';

  const [{ default: app }, { addAppointment }, { SERVICES_LIST }] = await Promise.all([
    import('../server'),
    import('../src/dbServer'),
    import('../src/servicesData'),
  ]);

  const eligibleService =
    SERVICES_LIST.find(
      (s) => !s.checkoutBlocked && !s.complianceReviewRequired && !s.officialVerificationPending
    ) || SERVICES_LIST[0];

  const server = http.createServer(app);
  await new Promise<void>((resolve) => server.listen(0, '127.0.0.1', () => resolve()));
  const addr = server.address();
  const port = typeof addr === 'object' && addr ? addr.port : 3999;
  const baseUrl = `http://127.0.0.1:${port}`;
  const originalFetch = globalThis.fetch;

  try {
    console.log('Running CSC Dost auth & PayU verification suite...');

    await check('1. Privileged routes and SSE stream reject anonymous requests with HTTP 401', async () => {
      const protectedRequests: Array<{ method: string; path: string; body?: any }> = [
        { method: 'GET', path: '/api/realtime/stream' },
        { method: 'GET', path: '/api/appointments' },
        { method: 'POST', path: '/api/posts', body: { title: 'Test' } },
        { method: 'GET', path: '/api/payu/transactions' },
        { method: 'GET', path: '/api/payu/reconciliation-preview' },
        { method: 'GET', path: '/api/staff/adsense-seo' },
        { method: 'POST', path: '/api/staff/adsense-seo/page-control', body: { id: 'any', excludeAds: true } },
        { method: 'GET', path: '/api/staff/overview-summary' },
        { method: 'GET', path: '/api/staff/system-health' },
        { method: 'POST', path: '/api/staff/system-health/cleanup', body: { confirmText: 'CONFIRM CLEANUP' } },
        { method: 'POST', path: '/api/admin/fetch-official-source', body: { url: 'https://ssc.gov.in' } },
      ];
      for (const reqSpec of protectedRequests) {
        const res = await originalFetch(`${baseUrl}${reqSpec.path}`, {
          method: reqSpec.method,
          headers: reqSpec.body ? { 'Content-Type': 'application/json' } : undefined,
          body: reqSpec.body ? JSON.stringify(reqSpec.body) : undefined,
        });
        assert.equal(res.status, 401, `Expected 401 on ${reqSpec.method} ${reqSpec.path}, got ${res.status}`);
      }
    });

    await check('2. Staff login rejects with 503 when ADMIN_USER/ADMIN_PASS/ADMIN_TOKEN are missing or short', async () => {
      const r1 = await originalFetch(`${baseUrl}/api/admin/login`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ username: 'admin', password: 'password' }),
      });
      assert.equal(r1.status, 503);

      // Short signing secret (< 32 chars) must still be rejected
      process.env.ADMIN_USER = 'staff-lead';
      process.env.ADMIN_PASS = 'Str0ng#TestPass2026!';
      process.env.ADMIN_TOKEN = 'too-short-secret';
      const r2 = await originalFetch(`${baseUrl}/api/admin/login`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ username: 'staff-lead', password: 'Str0ng#TestPass2026!' }),
      });
      assert.equal(r2.status, 503);
    });

    let staffToken = '';
    await check('3. Configured strict env credentials mint 8h HMAC session token and unlock SSE & Operations APIs', async () => {
      process.env.ADMIN_USER = 'staff-lead';
      process.env.ADMIN_PASS = 'Str0ng#TestPass2026!';
      process.env.ADMIN_TOKEN = 'test-signing-secret-must-be-at-least-32-characters-long';

      // Wrong password returns 401
      const badRes = await originalFetch(`${baseUrl}/api/admin/login`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ username: 'staff-lead', password: 'wrong-password' }),
      });
      assert.equal(badRes.status, 401);

      const okRes = await originalFetch(`${baseUrl}/api/admin/login`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ username: 'staff-lead', password: 'Str0ng#TestPass2026!' }),
      });
      assert.equal(okRes.status, 200);
      const okJson: any = await okRes.json();
      assert.equal(okJson.success, true);
      assert.ok(typeof okJson.token === 'string' && okJson.token.includes('.'));
      assert.ok(typeof okJson.expiresAt === 'number' && okJson.expiresAt > Date.now());
      staffToken = okJson.token;

      // AdSense/SEO screening route accessible with token and includes score + technicalSeo
      const seoRes = await originalFetch(`${baseUrl}/api/staff/adsense-seo`, {
        headers: { 'x-admin-token': staffToken },
      });
      assert.equal(seoRes.status, 200);
      const seoJson: any = await seoRes.json();
      assert.equal(seoJson.success, true);
      assert.ok(Array.isArray(seoJson.items) && seoJson.items.length > 0);
      assert.equal(typeof seoJson.readiness?.score, 'number');
      assert.ok(String(seoJson.readiness?.disclaimer || '').includes('Does not guarantee'));
      assert.equal(typeof seoJson.technicalSeo?.indexableCount, 'number');

      // Persist AdSense page control (excludeAds & reviewed) on first catalog item
      const targetPostId = seoJson.items[0].id;
      const ctrlRes = await originalFetch(`${baseUrl}/api/staff/adsense-seo/page-control`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'x-admin-token': staffToken,
        },
        body: JSON.stringify({ id: targetPostId, excludeAds: true, reviewed: true }),
      });
      assert.equal(ctrlRes.status, 200);
      const ctrlJson: any = await ctrlRes.json();
      assert.equal(ctrlJson.success, true);
      assert.equal(ctrlJson.control?.excludeAds, true);
      assert.equal(ctrlJson.control?.reviewed, true);

      // Overview summary, reconciliation preview, and system health + safe cleanup confirmation guard
      const ovRes = await originalFetch(`${baseUrl}/api/staff/overview-summary`, {
        headers: { 'x-admin-token': staffToken },
      });
      assert.equal(ovRes.status, 200);
      const ovJson: any = await ovRes.json();
      assert.equal(ovJson.success, true);
      assert.ok(ovJson.publishedArticles >= 1);

      const recRes = await originalFetch(`${baseUrl}/api/payu/reconciliation-preview`, {
        headers: { 'x-admin-token': staffToken },
      });
      assert.equal(recRes.status, 200);

      const sysRes = await originalFetch(`${baseUrl}/api/staff/system-health`, {
        headers: { 'x-admin-token': staffToken },
      });
      assert.equal(sysRes.status, 200);
      const sysJson: any = await sysRes.json();
      assert.equal(sysJson.success, true);
      assert.equal(sysJson.envChecklist?.adminTokenValid, true);
      assert.ok(Array.isArray(sysJson.folders));

      const badCleanupRes = await originalFetch(`${baseUrl}/api/staff/system-health/cleanup`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'x-admin-token': staffToken,
        },
        body: JSON.stringify({ confirmText: 'wrong' }),
      });
      assert.equal(badCleanupRes.status, 400);

      const goodCleanupRes = await originalFetch(`${baseUrl}/api/staff/system-health/cleanup`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'x-admin-token': staffToken,
        },
        body: JSON.stringify({ confirmText: 'CONFIRM CLEANUP' }),
      });
      assert.equal(goodCleanupRes.status, 200);

      // Authenticated SSE stream responds with CONNECTED event
      const controller = new AbortController();
      const sseRes = await originalFetch(`${baseUrl}/api/realtime/stream?adminToken=${encodeURIComponent(staffToken)}`, {
        signal: controller.signal,
      });
      assert.equal(sseRes.status, 200);
      const reader = sseRes.body?.getReader();
      const chunk = reader ? await reader.read() : undefined;
      controller.abort();
      const decoded = chunk?.value ? new TextDecoder().decode(chunk.value) : '';
      assert.ok(decoded.includes('CONNECTED'), 'Expected SSE CONNECTED handshake event');
    });

    await check('4. Legacy /api/payu/mock-gateway route is removed (404)', async () => {
      const res = await originalFetch(`${baseUrl}/api/payu/mock-gateway`, { method: 'POST' });
      assert.equal(res.status, 404);
    });

    await check('5. Missing PayU credentials disable checkout in /api/payu/config and return 503 on initiate', async () => {
      const cfgRes = await originalFetch(`${baseUrl}/api/payu/config`);
      assert.equal(cfgRes.status, 200);
      const cfg: any = await cfgRes.json();
      assert.equal(cfg.configured, false);
      assert.equal(cfg.checkoutEnabled, false);
      assert.equal(cfg.merchantKey, '');

      const initRes = await originalFetch(`${baseUrl}/api/payu/initiate`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          appId: 'CSC21251567001',
          customerName: 'Ayaan Bhat',
          phone: '9876543210',
          serviceName: eligibleService.name,
        }),
      });
      assert.equal(initRes.status, 503);
    });

    // Enable PayU TEST mode keys for flow checks
    const TEST_KEY = 'gtKFFx';
    const TEST_SALT = 'eCwWELxi';
    process.env.PAYU_MERCHANT_KEY = TEST_KEY;
    process.env.PAYU_MERCHANT_SALT = TEST_SALT;
    process.env.PAYU_ENV = 'test';

    addAppointment({
      appId: 'CSC21251567901',
      id: 'CSC21251567901',
      name: 'Zoya Khan',
      phone: '9876543210',
      email: 'zoya@example.com',
      service: eligibleService.name,
      appointmentDate: '2026-12-15',
      appointmentTime: '10:30 AM',
      message: 'Test booking',
      status: 'Pending',
      paymentMode: 'online_payu',
      totalAmount: 100,
    });

    addAppointment({
      appId: 'CSC21251567902',
      id: 'CSC21251567902',
      name: 'Faisal Mir',
      phone: '9906123456',
      email: 'faisal@example.com',
      service: eligibleService.name,
      appointmentDate: '2026-12-15',
      appointmentTime: '11:00 AM',
      message: 'Live booking',
      status: 'Pending',
      paymentMode: 'online_payu',
      totalAmount: 100,
    });

    await check('6. Checkout rejects unknown appId (404) and mismatched registered phone (403)', async () => {
      const unknownRes = await originalFetch(`${baseUrl}/api/payu/initiate`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          appId: 'CSC_DOES_NOT_EXIST',
          customerName: 'Unknown',
          phone: '9876543210',
          serviceName: eligibleService.name,
        }),
      });
      assert.equal(unknownRes.status, 404);

      const mismatchPhoneRes = await originalFetch(`${baseUrl}/api/payu/initiate`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          appId: 'CSC21251567901',
          customerName: 'Zoya Khan',
          phone: '9111111111',
          serviceName: eligibleService.name,
        }),
      });
      assert.equal(mismatchPhoneRes.status, 403);
    });

    let testTxnId = '';
    let testQrToken = '';
    let testParams: Record<string, string> = {};

    await check('7. Checkout initiate accepts applicationId alias, returns opaque qrToken, and refuses pending receipt (403)', async () => {
      const res = await originalFetch(`${baseUrl}/api/payu/initiate`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          applicationId: 'CSC21251567901',
          customerName: 'Zoya Khan',
          phone: '9876543210',
          serviceName: eligibleService.name,
        }),
      });
      assert.equal(res.status, 200);
      const data: any = await res.json();
      assert.equal(data.success, true);
      assert.ok(data.actionUrl.includes('test.payu.in'));
      assert.ok(data.txnid && data.params?.hash);
      assert.ok(data.qrToken && data.qrToken.length >= 16);
      testTxnId = data.txnid;
      testQrToken = data.qrToken;
      testParams = data.params;

      // Pending transaction must refuse receipt PDF
      const pendingReceipt = await originalFetch(`${baseUrl}/api/payu/receipt/${encodeURIComponent(testTxnId)}`);
      assert.equal(pendingReceipt.status, 403);
    });

    await check('8. Tampered callback signature redirects to payment=tampered', async () => {
      const form = new URLSearchParams({
        key: TEST_KEY,
        txnid: testTxnId,
        amount: testParams.amount,
        productinfo: testParams.productinfo,
        firstname: testParams.firstname,
        email: testParams.email,
        status: 'success',
        udf1: 'CSC21251567901',
        udf2: testParams.udf2 || '',
        udf3: testParams.udf3 || '',
        udf4: '',
        udf5: '',
        hash: 'bad-signature-0000',
      });
      const res = await originalFetch(`${baseUrl}/api/payu/response`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
        body: form.toString(),
        redirect: 'manual',
      });
      assert.equal(res.status, 303);
      const location = res.headers.get('location') || '';
      assert.ok(location.includes('payment=tampered'), `Expected payment=tampered, got ${location}`);
    });

    await check('9. Test-mode capture verifies status via PayU API, serves QR without PII, and refuses PDF receipt (403)', async () => {
      // Mock PayU verify_payment API response
      globalThis.fetch = (async (input: any, init?: any) => {
        const urlStr = typeof input === 'string' ? input : input?.url || '';
        if (urlStr.includes('payu.in/merchant/postservice')) {
          return new Response(
            JSON.stringify({
              status: 1,
              transaction_details: {
                [testTxnId]: {
                  status: 'success',
                  mihpayid: 'TEST_MIH_1001',
                  bank_ref_num: 'TEST_BANK_1001',
                  amt: testParams.amount,
                  mode: 'UPI',
                },
              },
            }),
            { status: 200, headers: { 'Content-Type': 'application/json' } }
          );
        }
        return originalFetch(input, init);
      }) as typeof fetch;

      const cbFields: Record<string, string> = {
        key: TEST_KEY,
        txnid: testTxnId,
        amount: testParams.amount,
        productinfo: testParams.productinfo,
        firstname: testParams.firstname,
        email: testParams.email,
        status: 'success',
        mihpayid: 'TEST_MIH_1001',
        bank_ref_num: 'TEST_BANK_1001',
        mode: 'UPI',
        udf1: 'CSC21251567901',
        udf2: testParams.udf2 || '',
        udf3: testParams.udf3 || '',
        udf4: '',
        udf5: '',
      };
      cbFields.hash = buildPayUResponseHash(cbFields, TEST_SALT);

      const cbRes = await originalFetch(`${baseUrl}/api/payu/response`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
        body: new URLSearchParams(cbFields).toString(),
        redirect: 'manual',
      });
      assert.equal(cbRes.status, 303);
      const loc = cbRes.headers.get('location') || '';
      assert.ok(loc.includes('payment=success'), `Expected payment=success, got ${loc}`);

      // Test-mode receipt MUST still be refused (403)
      const receiptRes = await originalFetch(`${baseUrl}/api/payu/receipt/${encodeURIComponent(testTxnId)}`);
      assert.equal(receiptRes.status, 403);

      // Opaque QR token works and does not leak raw customer phone/email
      const qrRes = await originalFetch(`${baseUrl}/api/payu/qr/${encodeURIComponent(testQrToken)}`);
      assert.equal(qrRes.status, 200);
      const qrJson: any = await qrRes.json();
      assert.equal(qrJson.valid, true);
      assert.equal(qrJson.status, 'paid');
      assert.equal(qrJson.liveCaptured, false);
      assert.equal('customerPhone' in qrJson, false);
      assert.equal('customerEmail' in qrJson, false);
      assert.equal('phone' in qrJson, false);
    });

    await check('10. Live-mode capture, repeat PayU recheck, opaque QR lookup, and verified PDF receipt bytes work end-to-end', async () => {
      process.env.PAYU_ENV = 'live';

      const initRes = await originalFetch(`${baseUrl}/api/payu/initiate`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          appId: 'CSC21251567902',
          customerName: 'Faisal Mir',
          phone: '9906123456',
          serviceName: eligibleService.name,
        }),
      });
      assert.equal(initRes.status, 200);
      const initJson: any = await initRes.json();
      assert.ok(initJson.actionUrl.includes('secure.payu.in'));
      const liveTxnId: string = initJson.txnid;
      const liveQrToken: string = initJson.qrToken;
      const liveParams: Record<string, string> = initJson.params;

      globalThis.fetch = (async (input: any, init?: any) => {
        const urlStr = typeof input === 'string' ? input : input?.url || '';
        if (urlStr.includes('info.payu.in/merchant/postservice')) {
          return new Response(
            JSON.stringify({
              status: 1,
              transaction_details: {
                [liveTxnId]: {
                  status: 'success',
                  mihpayid: 'LIVE_MIH_9002',
                  bank_ref_num: 'LIVE_UTR_9002',
                  amt: liveParams.amount,
                  mode: 'NB',
                },
              },
            }),
            { status: 200, headers: { 'Content-Type': 'application/json' } }
          );
        }
        return originalFetch(input, init);
      }) as typeof fetch;

      // Signed webhook/callback
      const liveCb: Record<string, string> = {
        key: TEST_KEY,
        txnid: liveTxnId,
        amount: liveParams.amount,
        productinfo: liveParams.productinfo,
        firstname: liveParams.firstname,
        email: liveParams.email,
        status: 'success',
        mihpayid: 'LIVE_MIH_9002',
        bank_ref_num: 'LIVE_UTR_9002',
        mode: 'NB',
        udf1: 'CSC21251567902',
        udf2: liveParams.udf2 || '',
        udf3: liveParams.udf3 || '',
        udf4: '',
        udf5: '',
      };
      liveCb.hash = buildPayUResponseHash(liveCb, TEST_SALT);

      const whRes = await originalFetch(`${baseUrl}/api/payu/webhook`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(liveCb),
      });
      assert.equal(whRes.status, 200);
      const whJson: any = await whRes.json();
      assert.equal(whJson.success, true);
      assert.equal(whJson.status, 'paid');

      // Authenticated repeat verification via /api/payu/recheck
      const recheckRes = await originalFetch(`${baseUrl}/api/payu/recheck`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'x-admin-token': staffToken,
        },
        body: JSON.stringify({ txnid: liveTxnId }),
      });
      assert.equal(recheckRes.status, 200);
      const recheckJson: any = await recheckRes.json();
      assert.equal(recheckJson.status, 'paid');
      assert.equal(recheckJson.liveCaptured, true);

      // Opaque QR lookup reflects live capture (JSON) and redirects browsers (Accept: text/html)
      const qrRes = await originalFetch(`${baseUrl}/api/payu/qr/${encodeURIComponent(liveQrToken)}`);
      assert.equal(qrRes.status, 200);
      const qrJson: any = await qrRes.json();
      assert.equal(qrJson.valid, true);
      assert.equal(qrJson.liveCaptured, true);
      assert.equal(qrJson.apiVerified, true);

      const qrHtmlRes = await originalFetch(`${baseUrl}/api/payu/qr/${encodeURIComponent(liveQrToken)}`, {
        headers: { Accept: 'text/html,application/xhtml+xml' },
        redirect: 'manual',
      });
      assert.equal(qrHtmlRes.status, 302);
      assert.ok((qrHtmlRes.headers.get('location') || '').includes(`/verify-receipt/${liveQrToken}`));

      // Live-captured receipt PDF downloads valid %PDF bytes
      const pdfRes = await originalFetch(`${baseUrl}/api/payu/receipt/${encodeURIComponent(liveTxnId)}`);
      assert.equal(pdfRes.status, 200);
      assert.ok((pdfRes.headers.get('content-type') || '').includes('application/pdf'));
      const pdfBuf = Buffer.from(await pdfRes.arrayBuffer());
      assert.ok(pdfBuf.subarray(0, 5).toString('utf8') === '%PDF-', 'Receipt must start with %PDF- signature');
      assert.ok(pdfBuf.length > 800, 'Receipt PDF buffer unexpectedly small');
    });

    console.log(`Payment & security verification passed (${passed}/${passed} checks).`);
  } finally {
    globalThis.fetch = originalFetch;
    try {
      server.closeAllConnections?.();
    } catch {}
    await new Promise<void>((resolve) => {
      const t = setTimeout(() => resolve(), 500).unref();
      server.close(() => {
        clearTimeout(t);
        resolve();
      });
    });
    try {
      fs.rmSync(tmpDataDir, { recursive: true, force: true });
    } catch {}
  }
}

main()
  .then(() => process.exit(process.exitCode || 0))
  .catch((err) => {
    console.error('❌ Payment/Auth verification failed:', err);
    process.exit(1);
  });
