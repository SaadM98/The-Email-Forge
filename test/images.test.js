'use strict';
// Automatic images: the site's own photos (ranked, made email-safe, checked to load) and free stock photos as a fallback.
// No network and no keys: every fetch here is a fake.

const test = require('node:test');
const assert = require('node:assert');
const fs = require('fs');
const os = require('os');
const path = require('path');
const { pickPhotos, verifyPhotos, addressesFor } = require('../scripts/extract/photos');
const { verifyImages } = require('../scripts/extract-brand');
const { resolveImages, stockQueries } = require('../components/images');
const { findPhoto, prefetchStock } = require('../scripts/stock');
const { buildEmail } = require('../scripts/build');
const { lintEmail } = require('../scripts/lint');

const photo = (over) => ({ kind: 'img', src: 'https://acme.example/a.jpg', alt: '', w: 900, h: 500, naturalW: 1800, naturalH: 1000, y: 300, inNav: false, inFooter: false, ...over });
const probe = (photos, extra = {}) => ({ photos, logos: [], ogImage: null, ...extra });

test('photos are ranked: big, near the top and landscape come first', () => {
  const picked = pickPhotos(probe([
    photo({ src: 'https://acme.example/small.jpg', w: 320, h: 200, y: 2400 }),
    photo({ src: 'https://acme.example/hero.jpg', w: 1200, h: 700, y: 100, alt: 'The team' }),
    photo({ src: 'https://acme.example/mid.jpg', w: 800, h: 500, y: 1200 }),
  ]));
  assert.deepStrictEqual(picked.map((p) => p.original), ['https://acme.example/hero.jpg', 'https://acme.example/mid.jpg', 'https://acme.example/small.jpg']);
  assert.strictEqual(picked[0].kind, 'hero');
  assert.strictEqual(picked[0].alt, 'The team');
});

test('logos, icons, nav and footer images, tiny images and odd shapes are not photos', () => {
  const picked = pickPhotos(probe([
    photo({ src: 'https://acme.example/logo.png' }),
    photo({ src: 'https://acme.example/icons/star.png' }),
    photo({ src: 'https://acme.example/nav.jpg', inNav: true }),
    photo({ src: 'https://acme.example/foot.jpg', inFooter: true }),
    photo({ src: 'https://acme.example/tiny.jpg', naturalW: 200 }),
    photo({ src: 'https://acme.example/banner-strip.jpg', w: 1200, h: 100 }),
    photo({ src: 'http://acme.example/insecure.jpg' }),
    photo({ src: 'https://acme.example/animation.gif' }),
    photo({ src: 'https://acme.example/ok.jpg' }),
  ], { logos: [{ src: 'https://acme.example/brand-mark.png' }] }));
  assert.deepStrictEqual(picked.map((p) => p.original), ['https://acme.example/ok.jpg']);
});

test('the same photo at two sizes (a Next.js address) is listed once', () => {
  const a = 'https://acme.example/_next/image?url=%2Fsite%2Fhero.webp&w=640&q=75';
  const b = 'https://acme.example/_next/image?url=%2Fsite%2Fhero.webp&w=1920&q=75';
  const picked = pickPhotos(probe([photo({ src: a }), photo({ src: b, y: 900 })]));
  assert.strictEqual(picked.length, 1);
  assert.match(picked[0].src, /w=1080&q=80/, 'asks for a width an email can use');
});

test('a WebP photo goes through the image proxy as a JPEG; with the proxy off it is dropped', () => {
  const webp = photo({ src: 'https://acme.example/site/hero.webp' });
  const on = pickPhotos(probe([webp]));
  assert.match(on[0].src, /^https:\/\/wsrv\.nl\/\?url=https%3A%2F%2Facme\.example%2Fsite%2Fhero\.webp&w=1200&output=jpg/);
  assert.deepStrictEqual(pickPhotos(probe([webp]), { proxy: false }), []);
  assert.deepStrictEqual(addressesFor('https://acme.example/a.jpg'), ['https://acme.example/a.jpg']);
});

test('the og:image counts as a photo and a duplicate of it is not listed twice', () => {
  const picked = pickPhotos(probe([photo({ src: 'https://acme.example/share.jpg', w: 700, h: 400, y: 1500 })], { ogImage: 'https://acme.example/share.jpg' }));
  assert.strictEqual(picked.length, 1);
});

const response = (type, ok = true, length = '5000') => ({ ok, status: ok ? 200 : 403, headers: { get: (h) => ({ 'content-type': type, 'content-length': length })[h.toLowerCase()] || null }, json: async () => ({}) });

test('only photos that really load as an image are kept, and the first working address wins', async () => {
  const fetchFn = async (url) => (url.includes('blocked') ? response('text/html', false) : response('image/jpeg'));
  const { photos, dropped } = await verifyPhotos([
    { src: 'https://x.example/wide.jpg', tries: ['https://x.example/blocked.jpg', 'https://x.example/wide.jpg'], original: 'o1' },
    { src: 'https://x.example/blocked2.jpg', tries: ['https://x.example/blocked2.jpg'], original: 'o2' },
  ], fetchFn);
  assert.deepStrictEqual(photos.map((p) => p.src), ['https://x.example/wide.jpg']);
  assert.deepStrictEqual(dropped, ['o2']);
  assert.strictEqual(photos[0].tries, undefined);
});

test('extraction drops photos the email apps could not load and says so', async () => {
  const result = { brand: { images: [{ src: 'https://x.example/a.jpg', original: 'https://x.example/a.jpg' }] }, report: [{ field: 'images', status: 'measured', value: [], note: 'one photo' }] };
  await verifyImages(result, async () => response('text/html', false));
  assert.strictEqual(result.brand.images, undefined);
  assert.strictEqual(result.report[0].status, 'missing');
});

const brand = { images: [{ src: 'https://acme.example/one.jpg', alt: 'One', original: 'a' }, { src: 'https://wsrv.nl/?url=x&output=jpg', alt: '', original: 'b' }], name: 'Acme' };
const stock = { 'tea leaves': { src: 'https://cdn.example/tea.jpg', alt: 'Tea leaves', credit: 'Photo: Tea, Sam via stocksnap', license: 'CC0, no credit needed' } };

test('"@site-image" takes the next unused site photo; "@site-image:2" takes that one', () => {
  const out = resolveImages(brand, { blocks: [{ type: 'image', src: '@site-image' }, { type: 'image', src: '@site-image' }] });
  assert.deepStrictEqual(out.errors, []);
  assert.deepStrictEqual(out.brief.blocks.map((b) => b.src), ['https://acme.example/one.jpg', 'https://wsrv.nl/?url=x&output=jpg']);
  assert.strictEqual(out.brief.blocks[0].alt, 'One', 'the alt text comes from the photo');
  assert.strictEqual(out.brief.blocks[1].alt, 'Acme photo', 'a photo with no alt text gets a plain one');
  assert.strictEqual(resolveImages(brand, { blocks: [{ type: 'image', src: '@site-image:2', alt: 'Mine' }] }).brief.blocks[0].alt, 'Mine', 'an alt written in the brief is kept');
  assert.ok(out.notes.some((n) => n.rule === 'image-proxy'));
});

test('resolving images does not change the brief it was given', () => {
  const original = { blocks: [{ type: 'image', src: '@site-image' }] };
  resolveImages(brand, original);
  assert.strictEqual(original.blocks[0].src, '@site-image');
});

test('"@stock:..." uses the fetched photo and notes its credit; a missing one is an error that names it', () => {
  const ok = resolveImages(brand, { blocks: [{ type: 'media', src: '@stock:Tea Leaves', title: 't', body: 'b' }] }, stock);
  assert.strictEqual(ok.brief.blocks[0].src, 'https://cdn.example/tea.jpg');
  assert.ok(ok.notes.some((n) => n.rule === 'stock-photo' && /stocksnap/.test(n.message)));
  const missing = resolveImages(brand, { blocks: [{ type: 'image', src: '@stock:a mountain' }] }, stock);
  assert.match(missing.errors[0], /a mountain/);
});

test('with no site photos, "@site-image" is an error that points to stock photos', () => {
  const out = resolveImages({ name: 'Acme' }, { blocks: [{ type: 'image', src: '@site-image' }] });
  assert.match(out.errors[0], /@stock/);
});

test('posts items can use site and stock photos too, and stock queries are listed once', () => {
  const brief = { blocks: [{ type: 'posts', items: [{ title: 'A', url: '@call', image: '@site-image' }, { title: 'B', url: '@call', image: '@stock:Tea leaves' }] }, { type: 'image', src: '@stock:tea leaves ' }] };
  const out = resolveImages(brand, brief, stock);
  assert.deepStrictEqual(out.brief.blocks[0].items.map((i) => i.image), ['https://acme.example/one.jpg', 'https://cdn.example/tea.jpg']);
  assert.deepStrictEqual(stockQueries(brief), ['Tea leaves', 'tea leaves']);
});

const openverse = (results) => async (url) => {
  if (url.startsWith('https://api.openverse.org')) return { ok: true, status: 200, headers: { get: () => null }, json: async () => ({ results }) };
  return url.includes('broken') ? response('text/html', false) : response('image/jpeg');
};
const ov = (over) => ({ url: 'https://cdn.stocksnap.io/a.jpg', width: 3000, height: 2000, filetype: 'jpg', provider: 'stocksnap', title: 'Team Meeting', creator: 'Sam', license: 'cc0', ...over });

test('without keys, Openverse is used: real photo sources first, small or odd files skipped, a broken link passed over', async () => {
  const found = await findPhoto('team meeting', {
    env: {},
    fetchFn: openverse([
      ov({ provider: 'wikimedia', url: 'https://upload.wikimedia.org/painting.jpg', title: "<div class='fn'>Old painting</div>" }),
      ov({ url: 'https://cdn.stocksnap.io/small.jpg', width: 500 }),
      ov({ url: 'https://cdn.stocksnap.io/animated.gif', filetype: 'gif' }),
      ov({ url: 'https://cdn.stocksnap.io/broken.jpg' }),
      ov({ url: 'https://images.rawpixel.com/good.jpg', provider: 'rawpixel', title: 'Office team' }),
    ]),
  });
  assert.strictEqual(found.src, 'https://images.rawpixel.com/good.jpg');
  assert.strictEqual(found.provider, 'Openverse');
  assert.match(found.license, /CC0/);
});

test('a title full of markup is not used as alt text', async () => {
  const found = await findPhoto('cup of tea', { env: {}, fetchFn: openverse([ov({ title: "<div class='fn'>The Cup of Tea</div>" })]) });
  assert.strictEqual(found.alt, 'cup of tea');
});

test('with a Pexels key, Pexels is tried first and credited', async () => {
  const calls = [];
  const fetchFn = async (url, options) => {
    calls.push(url);
    if (url.startsWith('https://api.pexels.com')) {
      assert.strictEqual(options.headers.Authorization, 'KEY');
      return { ok: true, status: 200, headers: { get: () => null }, json: async () => ({ photos: [{ width: 4000, height: 2000, alt: 'A desk', photographer: 'Ana', src: { large2x: 'https://images.pexels.com/p.jpeg' } }] }) };
    }
    return response('image/jpeg');
  };
  const found = await findPhoto('desk', { env: { PEXELS_API_KEY: 'KEY' }, fetchFn });
  assert.strictEqual(found.src, 'https://images.pexels.com/p.jpeg');
  assert.match(found.credit, /Ana on Pexels/);
  assert.ok(!calls.some((u) => u.includes('openverse')), 'Openverse is not needed when Pexels answers');
});

test('if a keyed source fails, Openverse still answers; if nothing is found the answer is null', async () => {
  const fetchFn = async (url) => (url.startsWith('https://api.pexels.com') ? { ok: false, status: 429, headers: { get: () => null }, json: async () => ({}) } : openverse([ov({})])(url));
  assert.ok((await findPhoto('x', { env: { PEXELS_API_KEY: 'K' }, fetchFn })).src);
  assert.strictEqual(await findPhoto('x', { env: {}, fetchFn: openverse([]) }), null);
});

test('stock photos are saved next to the brief, so the same brief keeps the same photo', async () => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'forge-stock-'));
  const briefPath = path.join(dir, 'brief.json');
  const brief = { blocks: [{ type: 'image', src: '@stock:team meeting' }] };
  let hits = 0;
  const fetchFn = async (url) => { if (url.startsWith('https://api.openverse.org')) hits += 1; return openverse([ov({})])(url); };
  const first = await prefetchStock(brief, { briefPath, env: {}, fetchFn });
  const second = await prefetchStock(brief, { briefPath, env: {}, fetchFn });
  assert.strictEqual(hits, 1);
  assert.deepStrictEqual(first, second);
  assert.ok(fs.existsSync(path.join(dir, '.email-forge-images.json')));
  fs.rmSync(dir, { recursive: true, force: true });
});

test('an email built with site and stock photos has real https images and passes every check', () => {
  const pine = JSON.parse(fs.readFileSync(path.join(__dirname, '..', 'examples', 'pine-tea', 'brand.json'), 'utf8'));
  const withPhotos = { ...pine, images: [{ src: 'https://pine-tea.example/hero.jpg', alt: 'Pine forest', original: 'x' }] };
  const brief = {
    subject: 'Spring blends are here', preheader: 'Three new teas for the season, picked this week.', reason: "You're receiving this because you signed up.",
    campaign: 'spring', blocks: [{ type: 'image', src: '@site-image' }, { type: 'paragraph', body: 'Three new blends.' }, { type: 'media', src: '@stock:tea leaves', title: 'Fresh leaves', body: 'Picked this week.' }, { type: 'button', primary: { label: 'Shop', url: '@call' } }],
  };
  const { html, meta, findings } = buildEmail(withPhotos, brief, { seed: 'img', stock });
  assert.ok(html.includes('src="https://pine-tea.example/hero.jpg"'));
  assert.ok(html.includes('src="https://cdn.example/tea.jpg"'));
  assert.ok(findings.some((f) => f.rule === 'stock-photo'));
  assert.deepStrictEqual(lintEmail({ html, subject: meta.subject, preheader: meta.preheader, brand: withPhotos }).filter((f) => f.level === 'error'), []);
  assert.throws(() => buildEmail(withPhotos, brief, { seed: 'img' }), /tea leaves/, 'a stock photo that was not fetched stops the build and names it');
});

test('when the exact words find nothing, plainer wording is tried, and the alt text stays as written', async () => {
  const asked = [];
  const fetchFn = async (url) => {
    if (url.startsWith('https://api.openverse.org')) {
      const q = decodeURIComponent(new URL(url).searchParams.get('q') || '');
      asked.push(q);
      return { ok: true, status: 200, headers: { get: () => null }, json: async () => ({ results: q === 'tea' ? [ov({ title: 'Tea' })] : [] }) };
    }
    return response('image/jpeg');
  };
  const found = await findPhoto('loose leaf tea', { env: {}, fetchFn });
  assert.ok(found, 'a photo was found');
  assert.deepStrictEqual(asked, ['loose leaf tea', 'leaf tea', 'tea']);
});

test('a hero whose stock photo cannot be found loses the photo with a warning instead of failing the build', () => {
  const out = resolveImages(brand, { blocks: [{ type: 'hero', title: 'T', src: '@stock:nothing found here' }, { type: 'paragraph', body: 'x' }] }, {});
  assert.deepStrictEqual(out.errors, []);
  assert.strictEqual(out.brief.blocks[0].src, undefined);
  assert.ok(out.notes.some((n) => n.level === 'warn' && n.rule === 'stock-photo'));
});

test('an image block whose stock photo cannot be found is still an error, because the photo is the block', () => {
  const out = resolveImages(brand, { blocks: [{ type: 'image', src: '@stock:nothing found here' }] }, {});
  assert.strictEqual(out.errors.length, 1);
});

const { autoHeroPhoto } = require('../components/images');
const siteBrand = { name: 'Pine Tea Co.', images: [{ src: 'https://site.example/a.jpg', alt: 'The tea shop' }, { src: 'https://site.example/b.jpg' }] };
const heroOnly = { blocks: [{ type: 'hero', title: 'T' }, { type: 'paragraph', body: 'x' }] };

test('a photo-friendly composition with no photo gets the site\'s best photo on the hero', () => {
  const got = autoHeroPhoto(siteBrand, heroOnly, 'showcase');
  assert.strictEqual(got.src, 'https://site.example/a.jpg');
  assert.strictEqual(got.alt, 'The tea shop');
  assert.strictEqual(got.note.rule, 'auto-photo');
});

test('text-led compositions, an opt-out, an existing photo or a site with no photos get nothing added', () => {
  assert.strictEqual(autoHeroPhoto(siteBrand, heroOnly, 'note'), null, 'a note stays text');
  assert.strictEqual(autoHeroPhoto(siteBrand, heroOnly, 'notice'), null, 'a receipt stays text');
  assert.strictEqual(autoHeroPhoto(siteBrand, { ...heroOnly, photo: false }, 'showcase'), null, 'photo:false opts out');
  assert.strictEqual(autoHeroPhoto(siteBrand, { blocks: [{ type: 'hero', title: 'T', src: 'https://x.example/own.jpg' }] }, 'showcase'), null, 'a hero photo already chosen is kept');
  assert.strictEqual(autoHeroPhoto(siteBrand, { blocks: [{ type: 'hero', title: 'T' }, { type: 'media', src: 'https://x.example/m.jpg', alt: 'm', title: 't', body: 'b' }] }, 'showcase'), null, 'an email that already has a photo is left alone');
  assert.strictEqual(autoHeroPhoto({ name: 'X', images: [] }, heroOnly, 'showcase'), null, 'no site photos, nothing to add');
  assert.strictEqual(autoHeroPhoto(siteBrand, { blocks: [{ type: 'paragraph', body: 'x' }] }, 'showcase'), null, 'no hero, nowhere to put it');
});
