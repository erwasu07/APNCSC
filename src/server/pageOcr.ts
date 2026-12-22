import { promisify } from 'node:util';
import { execFile } from 'node:child_process';
import { setting } from './scanDiagnostics';
import fs from 'node:fs';
import path from 'node:path';
const exec = promisify(execFile);

export async function preparePage(input: Buffer, binary: boolean) {
  const sharp = (await import('sharp')).default;
  const gray = sharp(input, { limitInputPixels: 22000000 })
    .rotate()
    .resize({ width: 2480, height: 3508, fit: 'inside' })
    .greyscale()
    .normalize();
  // Maximize the concentration of dark pixels on horizontal baselines.
  const { data, info } = await gray.clone().resize(520).raw().toBuffer({ resolveWithObject: true });
  let best = 0,
    angle = 0;
  for (let i = -8; i <= 8; i++) {
    const bins = new Uint32Array(info.height + 100);
    const slope = Math.tan((i * Math.PI) / 360);
    for (let j = 0; j < data.length; j++)
      if (data[j] < 112) bins[50 + Math.floor(j / info.width) + Math.round((j % info.width) * slope)]++;
    const score = bins.reduce((a, b) => a + b * b, 0);
    if (score > best) {
      best = score;
      angle = i / 2;
    }
  }
  const img = sharp(await gray.png().toBuffer())
    .rotate(angle, { background: 'white' })
    .greyscale();
  if (!binary) return img.png().toBuffer();
  const frame = await img.raw().toBuffer({ resolveWithObject: true });
  const raw = { width: frame.info.width, height: frame.info.height, channels: 1 as const };
  const mean = await sharp(frame.data, { raw }).greyscale().blur(15).raw().toBuffer();
  for (let i = 0; i < mean.length; i++) frame.data[i] = frame.data[i] < mean[i] - 10 ? 0 : 255;
  return sharp(frame.data, { raw }).png().toBuffer();
}

type Read = (img: Buffer, psm: '6' | '11' | '3', timeout: number) => Promise<{ text: string; confidence: number }>;
export function reader(dir: string, langs: string[], local: () => { dir: string; langs: string[] }): Read {
  return async (img, psm, timeout) => {
    if (langs.length) {
      const file = path.join(dir, 'page-in.png');
      fs.writeFileSync(file, img);
      const { stdout } = await exec(
        'tesseract',
        [file, 'stdout', '-l', langs.join('+'), '--psm', psm, 'tsv'],
        { timeout, killSignal: 'SIGKILL' },
      );
      const rows = stdout
        .split('\n')
        .map((l) => l.split('\t'))
        .filter((r) => r[0] === '5' && Number(r[10]) >= 0 && r[11]?.trim());
      return {
        text: rows.map((r) => r[11]).join(' '),
        confidence: Math.round(rows.reduce((a, r) => a + Number(r[10]), 0) / Math.max(1, rows.length)),
      };
    }
    const { createWorker } = await import('tesseract.js');
    const data = local();
    if (!data.langs.length) throw Error('Missing OCR packs');
    let timer: NodeJS.Timeout | undefined,
      expired = false;
    const worker = createWorker(data.langs, 1, { langPath: data.dir, cacheMethod: 'none', logger: () => {} });
    try {
      return await Promise.race([
        worker.then(async (w) => {
          if (expired) throw Error('Timeout');
          await w.setParameters({ tessedit_pageseg_mode: psm as any, preserve_interword_spaces: '1' });
          const { data } = await w.recognize(img);
          return { text: data.text, confidence: data.confidence };
        }),
        new Promise<never>((_, reject) => {
          timer = setTimeout(() => reject(Error('Timeout')), timeout);
        }),
      ]);
    } finally {
      expired = true;
      clearTimeout(timer);
      void worker.then((w) => w.terminate()).catch(() => {});
    }
  };
}
export async function readPages(images: Buffer[], read: Read, prepare = preparePage) {
  const started = Date.now();
  const timeout = setting('CSC_OCR_PAGE_MS', 60000, 2000, 120000);
  const pages = [];
  for (const [i, img] of images.entries()) {
    const start = Date.now();
    let best = { text: '', confidence: 0 };
    const attempts = [];
    // Automatic layout analysis can recover multi-column notices. Keep one shared page budget.
    for (const psm of ['6', '11', '3'] as const) {
      if (psm === '3' && (!best.text || best.confidence >= 85)) break;
      try {
        const prepared = psm === '3' ? img : await prepare(img, psm === '11').catch(() => img);
        const remaining = timeout - (Date.now() - start);
        if (remaining <= 0) throw Error('Timeout');
        const r = await read(
          prepared,
          psm,
          Math.min(remaining, Math.floor(timeout * (psm==='6' ? 0.55 : psm==='11' ? 0.35 : 1))),
        );
        attempts.push({ psm, confidence: r.confidence });
        if (
          r.text.trim() &&
          r.confidence > best.confidence &&
          r.confidence <= 100 &&
          r.text.trim().length >= best.text.trim().length * 0.9
        )
          best = r;
        // Retry sparse or borderline reads with the second segmentation mode.
        if (best.confidence >= 90 && best.text.trim().length >= 80) break;
      } catch (e: any) {
        attempts.push({ psm, error: e.killed || /timeout/i.test(e.message) ? 'timeout' : 'ocr_error' });
      }
    }
    pages.push({ ...best, page: i + 1, elapsedMs: Date.now() - start, attempts });
  }
  const confidence = pages.length ? Math.min(...pages.map((p) => p.confidence), 100) : 0;
  return {
    text: pages
      .map((p) => p.text)
      .join('\n')
      .slice(0, 25000),
    confidence,
    metrics: {
      elapsedMs: Date.now() - started,
      pagesProcessed: pages.length,
      pagesRead: pages.filter((p) => p.text).length,
      pages: pages.map(({ text, ...rest }) => rest),
    },
  };
}
