'use strict';
const test = require('node:test');
const assert = require('node:assert');
const http = require('http');
const fs = require('fs');
const os = require('os');
const path = require('path');

const color = require('../scripts/extract/color');
const { derive, parseFont } = require('../scripts/extract/derive');
const { staticProbe, verifyGoogleCss, findBrowserLib, extractBrand } = require('../scripts/extract-brand');

test('colour helpers parse, mix and measure contrast', () => {
  assert.strictEqual(color.toHex('rgb(15, 15, 15)'), '#0F0F0F');
  assert.strictEqual(color.toHex('#abc'), '#AABBCC');
  assert.strictEqual(color.toHex('rgba(0, 0, 0, 0)'), null);
  assert.strictEqual(color.toHex('transparent'), null);
  assert.strictEqual(color.mix('#000000', '#FFFFFF', 0.5), '#808080');
  assert.ok(color.contrast('#000000', '#FFFFFF') > 20);
  assert.ok(color.contrast('#777777', '#808080') < 1.5);
  assert.ok(color.contrast(color.ensureContrast('#999999', '#FFFFFF', 4.5), '#FFFFFF') >= 4.5);
});

test('font stacks are cleaned, including hashed Next.js names', () => {
  assert.deepStrictEqual(parseFont('"Hedvig Letters Serif", Georgia, serif'), { family: 'Hedvig Letters Serif', kind: 'serif' });
  assert.deepStrictEqual(parseFont('__Instrument_Sans_a1b2c3d4, __Instrument_Sans_Fallback_a1b2c3d4, sans-serif'), { family: 'Instrument Sans', kind: 'sans-serif' });
  assert.strictEqual(parseFont('system-ui, -apple-system, sans-serif').family, null);
});

const probeFixture = (over = {}) => ({
  url: 'https://acme.example/', title: 'Acme | Plumbing software', lang: 'en-US', siteName: null, description: 'Software for plumbers.',
  bodyBg: 'rgb(255, 255, 255)', pageBg: 'rgb(255, 255, 255)',
  heading: { color: 'rgb(17, 24, 39)', fontFamily: '"Fraunces", Georgia, serif', fontSize: 56, text: 'Plumbing, sorted' },
  body: { color: 'rgb(75, 85, 99)', fontFamily: 'Inter, sans-serif', fontSize: 17 },
  textColors: [{ color: 'rgb(75, 85, 99)', chars: 4000 }, { color: 'rgb(156, 163, 175)', chars: 900 }],
  buttons: [
    { label: 'Book a demo', href: 'https://acme.example/demo', bg: 'rgb(37, 99, 235)', color: 'rgb(255, 255, 255)', radius: 8, borderWidth: 0, w: 140, h: 44, y: 400, inHeader: false, inFooter: false },
    { label: 'Accept all cookies', href: null, bg: 'rgb(0, 0, 0)', color: 'rgb(255, 255, 255)', radius: 4, borderWidth: 0, w: 120, h: 40, y: 880, inHeader: false, inFooter: false },
  ],
  cards: [{ bg: 'rgb(243, 244, 246)', radius: 12 }, { bg: 'rgb(243, 244, 246)', radius: 12 }, { bg: 'rgb(249, 250, 251)', radius: 12 }],
  borders: ['rgb(229, 231, 235)', 'rgb(229, 231, 235)'], loadedFonts: ['Fraunces', 'Inter'], googleFontLinks: [],
  logos: [{ kind: 'img', tag: 0, src: 'https://acme.example/logo.png', alt: 'Acme logo', w: 120, h: 32, inHeader: true, bg: 'rgb(255, 255, 255)' }],
  nav: [{ label: 'Pricing', url: 'https://acme.example/pricing' }, { label: 'Elsewhere', url: 'https://other.example/x' }],
  footerText: 'Acme Plumbing Inc. 12 Pipe St, Toronto', footerLinks: [{ label: 'Privacy', url: 'https://acme.example/privacy' }], footerBg: 'rgb(17, 24, 39)',
  headerBg: 'rgb(255, 255, 255)', images: [],
  ...over,
});

test('derive builds a brand from measurements and never guesses a legal address', () => {
  const { brand, report, todo, ready, errors } = derive(probeFixture());
  assert.strictEqual(brand.name, 'Acme');
  assert.strictEqual(brand.lang, 'en');
  assert.strictEqual(brand.colors.ink, '#111827');
  assert.strictEqual(brand.colors.text, '#4B5563');
  assert.strictEqual(brand.colors.buttonBg, '#2563EB', 'the cookie button must not be picked as the main button');
  assert.deepStrictEqual(brand.radius, { card: 12, image: 24, button: 8 });
  assert.strictEqual(brand.fonts.heading.family, 'Fraunces');
  assert.match(brand.fonts.heading.fallback, /Georgia/);
  assert.deepStrictEqual(brand.logo, { dark: 'https://acme.example/logo.png', width: 120 });
  assert.deepStrictEqual(brand.nav.map((n) => n.label), ['Pricing'], 'links to other sites are dropped');
  assert.strictEqual(brand.footer.privacyUrl, 'https://acme.example/privacy');
  assert.strictEqual(brand.footer.legal, undefined);
  assert.strictEqual(ready, false);
  assert.ok(errors.some((e) => /footer\.legal/.test(e)));
  assert.ok(todo.some((t) => /footer\.legal/.test(t)));
  assert.strictEqual(report.find((r) => r.field === 'footer.legal').status, 'missing');
});

test('once the legal line is added the derived brand is valid', () => {
  const { brand } = derive(probeFixture());
  brand.footer.legal = 'Acme Plumbing Inc. · 12 Pipe St, Toronto';
  const { validateBrand } = require('../scripts/validate');
  assert.deepStrictEqual(validateBrand(brand), []);
});

test('text stays readable when the site is low contrast', () => {
  const { brand } = derive(probeFixture({ body: { color: 'rgb(200, 200, 200)', fontFamily: 'Inter, sans-serif', fontSize: 16 }, textColors: [{ color: 'rgb(200, 200, 200)', chars: 3000 }] }));
  assert.ok(color.contrast(brand.colors.text, brand.colors.bg) >= 4.5);
  assert.ok(color.contrast(brand.colors.muted, brand.colors.bg) >= 3);
});

test('a dark site gets the light logo and a flag to check dark-mode behaviour', () => {
  const { brand, report } = derive(probeFixture({
    pageBg: 'rgb(10, 10, 10)', bodyBg: 'rgb(10, 10, 10)', headerBg: 'rgb(10, 10, 10)',
    heading: { color: 'rgb(250, 250, 250)', fontFamily: 'Inter, sans-serif', fontSize: 56, text: 'Hi' },
    body: { color: 'rgb(200, 200, 200)', fontFamily: 'Inter, sans-serif', fontSize: 17 },
    logos: [{ kind: 'img', tag: 0, src: 'https://acme.example/logo-white.png', alt: 'Acme', w: 120, h: 30, inHeader: true, bg: 'rgb(10, 10, 10)' }],
  }));
  assert.deepStrictEqual(brand.logo, { light: 'https://acme.example/logo-white.png', lightWidth: 120 });
  assert.ok(report.some((r) => r.field === 'colors.bg' && r.status === 'needs-review'));
});

test('an inline SVG logo has no address and is left out; a hosted SVG logo is served as a PNG automatically', () => {
  const svg = derive(probeFixture({ logos: [{ kind: 'svg', tag: 0, src: null, alt: 'Acme', w: 120, h: 30, inHeader: true, bg: 'rgb(255, 255, 255)' }] }));
  assert.strictEqual(svg.brand.logo, undefined);
  assert.strictEqual(svg.report.find((r) => r.field === 'logo').status, 'missing');
  const logo = { kind: 'img', tag: 0, src: 'https://acme.example/logo.svg', alt: 'Acme', w: 120, h: 30, inHeader: true, bg: 'rgb(255, 255, 255)' };
  const file = derive(probeFixture({ logos: [logo] }));
  assert.match(file.brand.logo.dark, /^https:\/\/wsrv\.nl\/\?url=https%3A%2F%2Facme\.example%2Flogo\.svg&w=360&output=png/);
  assert.strictEqual(file.report.find((r) => r.field === 'logo').status, 'derived');
  assert.strictEqual(derive(probeFixture({ logos: [logo] }), { proxy: false }).brand.logo, undefined, 'with the proxy off an SVG logo is not used');
});

test('a Next.js image proxy address is unwrapped to the real file', () => {
  const { brand } = derive(probeFixture({ logos: [{ kind: 'img', tag: 0, src: 'https://acme.example/_next/image?url=%2Flogo.png&w=2048&q=75', alt: 'Acme logo', w: 120, h: 30, inHeader: true, bg: 'rgb(255, 255, 255)' }] }));
  assert.strictEqual(brand.logo.dark, 'https://acme.example/logo.png');
});

test('a booking link on the site becomes links.call, and only then', () => {
  assert.strictEqual(derive(probeFixture()).brand.links, undefined);
  const found = derive(probeFixture({ footerLinks: [{ label: 'Book', url: 'https://calendly.com/acme/demo' }] }));
  assert.strictEqual(found.brand.links.call, 'https://calendly.com/acme/demo');
});

test('a customer logo in a carousel is not mistaken for the site logo', () => {
  const customer = { kind: 'img', tag: 1, src: 'https://acme.example/img/customer-logo.png', alt: 'Big Customer logo', w: 100, h: 30, inHeader: false, linksHome: false, y: 2400, bg: 'rgb(255, 255, 255)' };
  const own = { kind: 'img', tag: 0, src: 'https://acme.example/logo.png', alt: 'Acme', w: 120, h: 32, inHeader: true, linksHome: true, y: 20, bg: 'rgb(255, 255, 255)' };
  assert.strictEqual(derive(probeFixture({ logos: [customer, own] })).brand.logo.dark, 'https://acme.example/logo.png');
  assert.strictEqual(derive(probeFixture({ logos: [customer] })).brand.logo, undefined);
});

test('the brand name is the short part of a long page title', () => {
  assert.strictEqual(derive(probeFixture({ title: 'Buffer: All-you-need social media toolkit for small businesses' })).brand.name, 'Buffer');
  assert.strictEqual(derive(probeFixture({ title: 'Acme - Plumbing software for busy teams' })).brand.name, 'Acme');
  assert.strictEqual(derive(probeFixture({ siteName: 'Buffer: All-you-need social media toolkit for small businesses' })).brand.name, 'Buffer');
  assert.strictEqual(derive(probeFixture({ siteName: 'Realtics' })).brand.name, 'Realtics');
});

test('a dark page never gets a light footer card', () => {
  const dark = derive(probeFixture({ pageBg: 'rgb(8, 9, 10)', bodyBg: 'rgb(8, 9, 10)', footerBg: 'rgb(255, 255, 255)', heading: { color: 'rgb(247, 248, 248)', fontFamily: 'Inter', fontSize: 40, text: 'Hi' }, headingColors: [{ color: 'rgb(247, 248, 248)', size: 40, chars: 20 }], body: { color: 'rgb(200, 200, 200)', fontFamily: 'Inter', fontSize: 16 } }));
  assert.ok(color.contrast(dark.brand.colors.footerBg, '#000000') < 3, 'footer stays dark');
  assert.ok(color.contrast(dark.brand.colors.footerText, dark.brand.colors.footerBg) >= 4.5, 'footer text is readable');
});

test('headings that sit on a photo do not decide the ink colour', () => {
  const { brand } = derive(probeFixture({
    pageBg: 'rgb(236, 233, 226)', bodyBg: 'rgb(236, 233, 226)', heading: { color: 'rgb(255, 255, 255)', fontFamily: 'Geograph', fontSize: 48, text: 'Gifts' },
    headingColors: [{ color: 'rgb(255, 255, 255)', size: 48, chars: 28 }], body: { color: 'rgb(102, 102, 102)', fontFamily: 'Geograph', fontSize: 16 },
    textColors: [{ color: 'rgb(33, 33, 33)', chars: 5000 }, { color: 'rgb(102, 102, 102)', chars: 900 }],
  }));
  assert.strictEqual(brand.colors.ink, '#212121');
});

test('static fallback reads what page source can give and is clearly thin', () => {
  const html = '<html lang="fr"><head><title>Maison | Cafe</title><meta property="og:site_name" content="Maison"><meta name="theme-color" content="#123456"><link href="https://fonts.googleapis.com/css2?family=Lora&amp;display=swap" rel="stylesheet"></head><body><img class="site-logo" src="/img/logo.png" alt="Maison"></body></html>';
  const probe = staticProbe(html, 'https://maison.example/');
  assert.strictEqual(probe.siteName, 'Maison');
  assert.strictEqual(probe.lang, 'fr');
  assert.strictEqual(probe.logos[0].src, 'https://maison.example/img/logo.png');
  assert.strictEqual(probe.googleFontLinks[0], 'https://fonts.googleapis.com/css2?family=Lora&display=swap');
  assert.strictEqual(derive(probe).brand.name, 'Maison');
});

test('a guessed Google Fonts link is dropped when Google does not serve the font', async () => {
  const guessed = () => ({ brand: { fonts: { googleCss: 'https://fonts.googleapis.com/css2?family=Nope&display=swap' } }, report: [{ field: 'fonts.googleCss', status: 'needs-review', value: 'x', note: '' }] });
  const missing = await verifyGoogleCss(guessed(), async () => ({ ok: false }));
  assert.strictEqual(missing.brand.fonts.googleCss, undefined);
  assert.strictEqual(missing.report[0].status, 'missing');
  const served = await verifyGoogleCss(guessed(), async () => ({ ok: true }));
  assert.ok(served.brand.fonts.googleCss);
  assert.strictEqual(served.report[0].status, 'measured');
});

// A real browser run against a local page. Skipped when no browser library or Chrome is installed.
const PAGE = `<!doctype html><html lang="en"><head><title>Pine | Tea shop</title><style>
  body{margin:0;background:#FBF7F0;font-family:Georgia,serif;color:#4A3F35}
  header{display:flex;gap:16px;align-items:center;padding:16px 32px;background:#FBF7F0}
  header img{width:120px;height:30px;background:#2F5D50;display:block}
  h1{font-size:56px;color:#1F3A32;margin:60px 32px 12px}
  p{font-size:18px;margin:0 32px 24px;max-width:640px}
  a.cta{display:inline-block;margin:0 32px;padding:14px 26px;background:#2F5D50;color:#fff;border-radius:999px;text-decoration:none}
  .card{margin:40px 32px;padding:28px;background:#EFE6D6;border-radius:14px;width:420px;height:120px}
  footer{margin-top:80px;padding:40px 32px;background:#1F3A32;color:#FBF7F0}
</style></head><body>
<header><a href="/"><img alt="Pine logo" src="/logo.png"></a><nav><a href="/shop">Shop</a> <a href="/about">About</a></nav></header>
<h1>Tea, slowly</h1><p>Small-batch loose leaf tea, shipped fresh from the farm to your cup. Every blend is tasted by us before it ships to you, and we only buy from growers we have met in person.</p>
<a class="cta" href="/shop">Shop the blends</a><div class="card">Free shipping over $40</div>
<footer>Pine Tea Co. 5 Leaf Lane <a href="/privacy" style="color:#FBF7F0">Privacy</a></footer></body></html>`;

test('extracting from a real page measures its actual colours, fonts and shapes', async (t) => {
  const found = findBrowserLib();
  if (!found) return t.skip('no browser library installed');
  const server = http.createServer((req, res) => {
    if (req.url === '/logo.png') { res.writeHead(200, { 'Content-Type': 'image/png' }); res.end(Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mNkYAAAAAYAAjCB0C8AAAAASUVORK5CYII=', 'base64')); return; }
    res.writeHead(200, { 'Content-Type': 'text/html' }); res.end(PAGE);
  });
  await new Promise((resolve) => server.listen(0, '127.0.0.1', resolve));
  const outDir = fs.mkdtempSync(path.join(os.tmpdir(), 'forge-extract-'));
  try {
    const result = await extractBrand(`http://127.0.0.1:${server.address().port}/`, { outDir });
    if (result.mode !== 'browser') return t.skip('browser could not start');
    assert.strictEqual(result.brand.colors.bg, '#FBF7F0');
    assert.strictEqual(result.brand.colors.ink, '#1F3A32');
    assert.strictEqual(result.brand.colors.buttonBg, '#2F5D50');
    assert.strictEqual(result.brand.colors.panel, '#EFE6D6');
    assert.strictEqual(result.brand.radius.card, 14);
    assert.strictEqual(result.brand.radius.button, 64);
    assert.match(result.brand.fonts.heading.fallback, /Georgia/);
    assert.ok(result.brand.type && [300, 400, 500, 600, 700, 800, 900].includes(result.brand.type.headWeight), 'the headline weight is measured from the page');
    assert.ok(Number.isFinite(result.brand.type.headTrack), 'and its letter spacing');
    assert.ok(result.report.some((r) => r.field === 'type.heading' && r.status === 'measured'));
    const logoRow = result.report.find((r) => r.field === 'logo');
    assert.ok(logoRow.value && /\/logo\.png$/.test(logoRow.value.src), 'the logo image was found in the page header');
    assert.match(logoRow.note, /https/, 'an http logo is refused with a reason, because email apps need https');
    assert.ok(fs.existsSync(path.join(outDir, 'site.png')));
    assert.ok(fs.existsSync(path.join(outDir, 'brand.json')));
    assert.ok(JSON.parse(fs.readFileSync(path.join(outDir, 'extract-report.json'), 'utf8')).todo.length > 0);
  } finally {
    server.close();
    fs.rmSync(outDir, { recursive: true, force: true });
  }
});
