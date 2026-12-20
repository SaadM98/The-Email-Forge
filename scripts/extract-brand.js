'use strict';
// Reads a website and writes a brand.json for the email builder.
//   node scripts/extract-brand.js https://example.com --out brand-out
//
// Writes brand.json, extract-report.json (what was measured, derived or is missing), site.png (what the page looked like)
// and assets/ (screenshots of logos that cannot be used directly). Needs a headless browser library (playwright, playwright-core,
// puppeteer or puppeteer-core) and a Chrome. Without them it falls back to reading the page source, which gives a much thinner result.

const fs = require('fs');
const path = require('path');
const { createRequire } = require('module');
const { execFileSync } = require('child_process');
const { probe } = require('./extract/probe');
const { derive } = require('./extract/derive');
const { verifyPhotos } = require('./extract/photos');

const NAV_TIMEOUT_MS = 25000;
const SETTLE_MS = 2500;
const CHROME_PATHS = [
  '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',
  '/Applications/Chromium.app/Contents/MacOS/Chromium',
  '/usr/bin/google-chrome', '/usr/bin/google-chrome-stable', '/usr/bin/chromium', '/usr/bin/chromium-browser',
  'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe',
];

const flag = (args, name, fallback = null) => { const i = args.indexOf(name); return i === -1 ? fallback : args[i + 1]; };
const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

function resolveRoots() {
  const roots = [process.cwd(), __dirname, ...(process.env.NODE_PATH || '').split(path.delimiter)].filter(Boolean);
  try { roots.push(execFileSync('npm', ['root', '-g'], { encoding: 'utf8', timeout: 5000 }).trim()); } catch (e) { /* npm not available */ }
  return roots;
}

/** Finds an installed browser automation library. Returns { name, lib } or null. */
function findBrowserLib() {
  for (const name of ['playwright', 'playwright-core', 'puppeteer', 'puppeteer-core']) {
    for (const root of resolveRoots()) {
      try { return { name, lib: createRequire(path.join(root, 'noop.js'))(name) }; } catch (e) { /* try the next place */ }
    }
  }
  return null;
}

const findChrome = () => process.env.CHROME_PATH || CHROME_PATHS.find((p) => fs.existsSync(p)) || null;

async function launch({ name, lib }) {
  const executablePath = findChrome() || undefined;
  if (name.startsWith('playwright')) {
    const browser = await lib.chromium.launch({ executablePath, headless: true });
    // Light scheme on purpose: many sites switch to a dark theme in a headless browser, and a marketing email should
    // be designed from the brand's light look unless the brand is dark in every setting.
    const page = await (await browser.newContext({ viewport: { width: 1440, height: 900 }, colorScheme: 'light' })).newPage();
    return { browser, page, waitUntil: 'domcontentloaded' };
  }
  const browser = await lib.launch({ executablePath, headless: true });
  const page = await browser.newPage();
  await page.setViewport({ width: 1440, height: 900 });
  await page.emulateMediaFeatures([{ name: 'prefers-color-scheme', value: 'light' }]);
  return { browser, page, waitUntil: 'domcontentloaded' };
}

/** Real-browser extraction. */
async function extractWithBrowser(url, outDir, found) {
  const { browser, page, waitUntil } = await launch(found);
  try {
    await page.goto(url, { waitUntil, timeout: NAV_TIMEOUT_MS });
    await sleep(SETTLE_MS);
    await page.evaluate(() => (document.fonts ? document.fonts.ready : null));
    // Scroll down once so images that load lazily are on the page when it is measured.
    await page.evaluate(async () => {
      for (let y = 0; y < Math.min(document.body.scrollHeight, 9000); y += 700) { window.scrollTo(0, y); await new Promise((r) => setTimeout(r, 120)); }
      window.scrollTo(0, 0);
    });
    await sleep(500);
    const measured = await page.evaluate(probe);
    measured.url = page.url();
    fs.mkdirSync(path.join(outDir, 'assets'), { recursive: true });
    await page.screenshot({ path: path.join(outDir, 'site.png') });
    const shots = {};
    for (const logo of (measured.logos || []).slice(0, 4)) {
      const raster = logo.kind === 'img' && logo.src && !/\.svg(\?|$)/i.test(logo.src) && !/^data:/.test(logo.src);
      if (raster) continue;
      try {
        const el = await page.$(`[data-forge-logo="${logo.tag}"]`);
        if (el) { const file = path.join(outDir, 'assets', `logo-${logo.tag}.png`); await el.screenshot({ path: file, omitBackground: true }); shots[logo.tag] = file; }
      } catch (e) { /* a logo that cannot be captured is reported as missing */ }
    }
    return { measured, shots };
  } finally {
    await browser.close();
  }
}

const meta = (html, re) => { const m = html.match(re); return m ? m[1].replace(/&amp;/g, '&').trim() : null; };

/** Reads only the page source. Thin by design: colours, fonts and shapes cannot be measured without rendering. */
function staticProbe(html, url) {
  const abs = (u) => { try { return new URL(u, url).href; } catch (e) { return null; } };
  const tag = (name, key) => meta(html, new RegExp(`<meta[^>]+(?:${key})=["']${name}["'][^>]*content=["']([^"']*)["']`, 'i')) || meta(html, new RegExp(`<meta[^>]+content=["']([^"']*)["'][^>]*(?:${key})=["']${name}["']`, 'i'));
  const logos = [];
  const imgs = html.match(/<img\b[^>]*>/gi) || [];
  imgs.filter((t) => /logo/i.test(t)).slice(0, 4).forEach((t, i) => {
    const src = meta(t, /\bsrc=["']([^"']+)["']/i);
    if (src) logos.push({ kind: 'img', tag: i, src: abs(src), alt: meta(t, /\balt=["']([^"']*)["']/i) || '', w: 110, h: 30, inHeader: true, bg: '#FFFFFF' });
  });
  return {
    url,
    title: meta(html, /<title[^>]*>([^<]*)<\/title>/i) || '',
    lang: meta(html, /<html[^>]+lang=["']([^"']+)["']/i),
    siteName: tag('og:site_name', 'property'),
    description: tag('description', 'name') || tag('og:description', 'property'),
    themeColor: tag('theme-color', 'name'),
    ogImage: abs(tag('og:image', 'property') || ''),
    bodyBg: '#FFFFFF', pageBg: '#FFFFFF',
    photos: (html.match(/<img\b[^>]*>/gi) || []).slice(0, 40).map((t, i) => ({ kind: 'img', src: abs(meta(t, /\bsrc=["']([^"']+)["']/i) || ''), alt: meta(t, /\balt=["']([^"']*)["']/i) || '', w: 600, h: 400, naturalW: 0, naturalH: 0, y: 900 + i * 400, inNav: false, inFooter: false })).filter((p) => p.src),
    heading: null, body: null, textColors: [], buttons: [], cards: [], borders: [], loadedFonts: [],
    googleFontLinks: (html.match(/https:\/\/fonts\.googleapis\.com\/css[^"']+/gi) || []).map((l) => l.replace(/&amp;/g, '&')),
    logos, nav: [], footerText: '', footerLinks: [], images: [], headerBg: '#FFFFFF', footerBg: null,
  };
}

async function extractStatic(url) {
  const response = await fetch(url, { redirect: 'follow', headers: { 'User-Agent': 'the-email-forge (brand extraction)' }, signal: AbortSignal.timeout(NAV_TIMEOUT_MS) });
  if (!response.ok) throw new Error(`The site answered ${response.status}.`);
  return { measured: staticProbe(await response.text(), response.url), shots: {} };
}

/** A guessed Google Fonts link is kept only if Google actually serves it. */
async function verifyGoogleCss(result, fetchFn = fetch) {
  const row = result.report.find((r) => r.field === 'fonts.googleCss' && r.status === 'needs-review');
  if (!row) return result;
  try {
    const response = await fetchFn(result.brand.fonts.googleCss, { signal: AbortSignal.timeout(6000) });
    if (response.ok) { row.status = 'measured'; row.note = 'verified: Google Fonts serves this font'; return result; }
  } catch (e) { /* treated as not available */ }
  delete result.brand.fonts.googleCss;
  row.status = 'missing';
  row.value = null;
  row.note = 'The font is not on Google Fonts, so no web font link is used. Email apps use the fallback font.';
  return result;
}

/** Keeps only the site photos that really load as an image, and says so for any that were dropped. */
async function verifyImages(result, fetchFn = fetch) {
  const photos = result.brand.images;
  if (!photos || photos.length === 0) return result;
  const { photos: kept, dropped } = await verifyPhotos(photos.map((p) => ({ ...p, tries: p.tries || [p.src] })), fetchFn);
  const row = result.report.find((r) => r.field === 'images');
  if (kept.length) result.brand.images = kept; else delete result.brand.images;
  if (row) {
    row.value = kept.map((p) => p.original).slice(0, 3);
    if (kept.length === 0) { row.status = 'missing'; row.note = 'The site has photos, but none could be loaded by an email app (hotlinking blocked or an unusable format). Use "@stock:<what the photo shows>" in a brief instead.'; }
    else if (dropped.length) row.note += ` ${dropped.length} more could not be loaded and were skipped.`;
  }
  return result;
}

async function extractBrand(url, { outDir, noBrowser = false, imageProxy = true } = {}) {
  if (!/^https?:\/\//i.test(url)) throw new Error('Give the full site address, starting with https://');
  fs.mkdirSync(outDir, { recursive: true });
  const found = noBrowser ? null : findBrowserLib();
  let raw;
  let mode = 'browser';
  if (found) {
    try { raw = await extractWithBrowser(url, outDir, found); }
    catch (error) { process.stderr.write(`Browser extraction failed (${error.message.split('\n')[0]}). Falling back to page source.\n`); }
  }
  if (!raw) { mode = 'static'; raw = await extractStatic(url); }
  const result = derive(raw.measured, { proxy: imageProxy });
  if (mode === 'static') {
    result.report.unshift({ field: 'mode', status: 'needs-review', value: 'static', note: 'No browser was available, so colours, fonts and shapes are defaults. Install playwright or puppeteer and run again for a real measurement.' });
  }
  Object.entries(raw.shots).forEach(([tag, file]) => result.report.push({ field: `logo.screenshot.${tag}`, status: 'needs-review', value: file, note: 'Screenshot of a logo the email cannot use directly. Host a PNG version and put its https address in brand.logo.' }));
  await verifyGoogleCss(result);
  await verifyImages(result);
  fs.writeFileSync(path.join(outDir, 'brand.json'), `${JSON.stringify(result.brand, null, 2)}\n`);
  fs.writeFileSync(path.join(outDir, 'extract-report.json'), `${JSON.stringify({ url, mode, ready: result.ready, errors: result.errors, todo: result.todo, report: result.report, candidates: result.candidates }, null, 2)}\n`);
  return { ...result, mode };
}

const ICON = { measured: 'measured    ', derived: 'derived     ', 'needs-review': 'check       ', missing: 'MISSING     ' };

function summary(result, outDir) {
  const lines = [`Read the site (${result.mode === 'browser' ? 'rendered in a real browser' : 'page source only, low confidence'}).`, ''];
  result.report.filter((r) => r.field !== 'mode').forEach((r) => {
    const value = typeof r.value === 'object' && r.value !== null ? JSON.stringify(r.value) : r.value;
    lines.push(`  ${ICON[r.status] || r.status}  ${r.field}${value ? `: ${String(value).slice(0, 70)}` : ''}`);
  });
  lines.push('', `Wrote ${path.join(outDir, 'brand.json')}`);
  if (result.errors.length) lines.push('', 'Before it can build an email:', ...result.errors.map((e) => `  - ${e}`));
  if (result.todo.length) lines.push('', 'Still needed from you:', ...result.todo.map((t) => `  - ${t}`));
  return lines.join('\n');
}

module.exports = { extractBrand, staticProbe, verifyGoogleCss, verifyImages, findBrowserLib, summary };

if (require.main === module) {
  const args = process.argv.slice(2);
  const url = args.find((a) => /^https?:\/\//i.test(a));
  const outDir = path.resolve(flag(args, '--out', 'brand-out'));
  if (!url) {
    process.stderr.write('Usage: node scripts/extract-brand.js https://example.com [--out brand-out] [--no-browser] [--no-image-proxy]\n');
    process.exit(2);
  }
  extractBrand(url, { outDir, noBrowser: args.includes('--no-browser'), imageProxy: !args.includes('--no-image-proxy') })
    .then((result) => process.stdout.write(`${summary(result, outDir)}\n`))
    .catch((error) => { process.stderr.write(`Could not read ${url}: ${error.message}\n`); process.exit(1); });
}
