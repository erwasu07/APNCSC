import assert from 'node:assert/strict';
import dns from 'node:dns/promises';
import sharp from 'sharp';
import { noticeDates } from '../src/server/noticeDates';
import { regional, report, context, scans } from '../src/server/scanDiagnostics';
import { preparePage, readPages } from '../src/server/pageOcr';
import { classifySarkariNotice } from '../src/utils/noticeClassification';
import { RRB_REGIONAL_SOURCES } from '../src/server/portalSources';
import { safeFetchOfficialResource } from '../src/server/dailyAutoUpdater';
import { PDFDocument, StandardFonts } from 'pdf-lib';
import { extractTextAndHashFromPdfBuffer } from '../src/server/pdfExtractor';

async function main() {
  const classify = (title: string) =>
    classifySarkariNotice({ title, org: 'SSC NWR', defaultCategory: 'ssc_jobs' });
  assert.equal(
    classify(
      'Annual Departmental Typing (English/Hindi) & Stenographer Skill Test Examination, 2026 is to be held in March 2027',
    ).canonicalType,
    'typing_skill_test',
  );
  assert.equal(
    classify('SSC Stenographer recruitment skill test schedule').canonicalType,
    'typing_skill_test',
  );
  assert.equal(
    classify('Instructions for candidates appearing in the OMR examination for recruitment').canonicalType,
    'exam_instructions',
  );
  assert.equal(
    classify('Updated Final Vacancy for Multi-Tasking (Non-Technical) and Havaldar Examination 2025').stage,
    'rc_update',
  );
  assert.equal(
    classify('Final Answer Key of SSC Stenographer Skill Test Examination 2026').canonicalType,
    'answer_key',
  );
  const day = new Date('2026-12-21');
  const date = noticeDates('Last date for online submission: 28 December 2026. Exam date: 2027-01-17', day);
  assert.equal(date.deadline, '2026-12-28');
  assert.equal(date.evidence[1].kind, 'exam');
  for (const raw of ['31/02/2027', '19/12/2026', '2026-13-01'])
    assert.equal(noticeDates('Last date ' + raw, day).deadline, null);
  assert.equal(noticeDates('Last date 30/12/2026', day, 73).deadline, null);
  assert.equal(noticeDates('Exam date 30/12/2026', day).deadline, null);
  console.log('PASS classification and deadline evidence');
  const img = await sharp({ create: { width: 120, height: 150, channels: 3, background: 'white' } })
    .png()
    .toBuffer();
  const bin = await preparePage(img, true);
  assert.ok((await sharp(bin).metadata()).width! >= 2400);
  let trial = 0;
  const result = await readPages(
    [img, img, img],
    async () => {
      trial++;
      if (trial === 1 || trial === 3 || trial === 4) throw Error('Timeout');
      return { text: 'verified text', confidence: 92 };
    },
    async (b) => Buffer.from(b),
  );
  assert.equal(result.metrics.pagesRead, 2);
  assert.equal(result.metrics.pagesProcessed, 3);
  assert.equal(result.confidence, 0);
  assert.equal(result.metrics.pages[0].attempts[1].psm, '11');
  const doc = await PDFDocument.create();
  const font = await doc.embedFont(StandardFonts.Helvetica);
  for (const word of ['first', 'second', 'excluded'])
    doc.addPage().drawText('Official notice application details and dates for public recruitment ' + word, {
      font,
      size: 10,
    });
  // Use a valid xref by padding a PDF string in the document instead of shifting offsets.
  doc.setTitle('Z'.repeat(6 * 1024 * 1024));
  const valid = Buffer.from(await doc.save({ useObjectStreams: false }));
  assert.ok(valid.length > 10485760);
  const preview = await extractTextAndHashFromPdfBuffer(valid, 2);
  assert.match(preview.text, /second/);
  assert.doesNotMatch(preview.text, /excluded/);
  console.log('PASS preprocessing, timeout fallback, partial hold and oversized PDF page limit');
  const html =
    '<table><tr><td>20/12/2026</td><td>CEN 03/2026 Document verification <a href="/dv.pdf">PDF</a></td></tr></table>' +
    '<li>Result panel CEN 02/2026 <button onclick="window.open(\'/res.pdf\')">Go</button></li>' +
    '<article><a href="/c.pdf">Exam schedule for CEN 12/2026</a></article><nav><a href="/x.pdf">Recruitment 2026</a></nav>';
  for (const src of RRB_REGIONAL_SOURCES) assert.equal(regional(html, src.url, src).length, 3);
  const issue = { sourceId: 'indian-army', lastStatus: 'failing', lastHttpStatus: 503 };
  const base = {
    brokenLinks: [],
    sizeIssues: [],
    ocrIssues: [
      { sourceId: 'ku', errorCategory: 'ocr_failed', error: 'OCR (73%)', url: 'https://ku.test/a' },
    ],
  };
  const coverage = report(
    [
      {
        group: 'rrb_regional',
        sourceId: 'rrb-test',
        lastStatus: 'extracted',
        v7: {
          links: [
            { url: 'local', title: 'Local DV', central: false },
            { url: 'copy', title: 'Shared CEN', central: false },
          ],
        },
      },
      {
        sourceId: 'rrb-apply',
        lastStatus: 'extracted',
        v7: { links: [{ url: 'central', title: 'Shared CEN', central: true }] },
      },
    ],
    base,
  );
  assert.deepEqual(
    coverage.regionalSources[0].regionalOnlyCandidates.map((l: any) => l.title),
    ['Local DV'],
  );
  const first = report([issue], base);
  assert.equal(report([issue], base, first.active).suppressedAlertCount, 2);
  base.ocrIssues[0].error = 'OCR (53%)';
  const next = report([{ ...issue, lastStatus: 'extracted' }], base, first.active);
  assert.match(next.changes.join(), /Worse/);
  assert.match(next.changes.join(), /Recovered/);
  console.log('PASS 21 regional configurations on layout fixtures and alert transitions');
  const original = dns.lookup;
  try {
    dns.lookup = (async () => [{ address: '93.184.216.34', family: 4 }]) as any;
    const ctx = context('indian-army');
    let calls = 0;
    const opts = {
      url: 'https://joinindianarmy.nic.in/',
      allowedHosts: new Set(['joinindianarmy.nic.in']),
      maxAttempts: 2,
      maxBytes: 10240,
    };
    const r = await scans.run(ctx, () =>
      safeFetchOfficialResource({
        ...opts,
        fetchImpl: async (input, init) => {
          if (String(input).includes('robots.txt')) return new Response('User-agent: *\nAllow: /\n');
          calls++;
          if (calls === 1) return new Response('', { status: 503 });
          if (calls === 2)
            return new Response('', {
              status: 302,
              headers: { location: '/', 'set-cookie': 'session=secret; Secure; HttpOnly; Path=/' },
            });
          assert.equal(new Headers(init?.headers).get('cookie'), 'session=secret');
          return new Response('ok');
        },
      }),
    );
    assert.equal(r.ok, true, r.error);
    assert.equal(calls, 3);
    assert.doesNotMatch(JSON.stringify(ctx.trace), /secret/);
    assert.deepEqual(
      ctx.trace.map((h: any) => h.status),
      [503, 302, 200],
    );
    const loop = await scans.run(context('indian-army'), () =>
      safeFetchOfficialResource({
        ...opts,
        fetchImpl: async () => new Response(null, { status: 302, headers: { location: '/' } }),
      }),
    );
    assert.match(loop.error || '', /loop/);
    console.log('PASS Army mocked 503 retry, cookie redirect, redaction and loop');
  } finally {
    dns.lookup = original;
  }
}
main().catch((e) => {
  console.error(e);
  process.exitCode = 1;
});
