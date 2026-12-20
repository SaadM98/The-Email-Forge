'use strict';
const test = require('node:test');
const assert = require('node:assert');
const fs = require('fs');
const path = require('path');

const { buildEmail } = require('../scripts/build');
const { lintEmail } = require('../scripts/lint');
const { validateBrief } = require('../scripts/validate');
const { toPlainText } = require('../scripts/plaintext');
const { BLOCK_TYPES } = require('../components/blocks');

const EXAMPLES = path.join(__dirname, '..', 'examples', 'realtics');
const brand = JSON.parse(fs.readFileSync(path.join(EXAMPLES, 'brand.json'), 'utf8'));
const showcase = JSON.parse(fs.readFileSync(path.join(EXAMPLES, 'showcase.brief.json'), 'utf8'));

const briefWith = (...blocks) => ({
  subject: 'Test subject',
  preheader: 'Test preview text.',
  reason: 'You are receiving this because you signed up.',
  campaign: 'test',
  blocks: [{ type: 'hero', eyebrow: 'Test', title: 'Headline', sub: 'Sub line.', primary: { label: 'Go', url: '@call' } }, ...blocks],
});

test('the showcase example uses the new blocks, builds and passes every check', () => {
  const { html, meta } = buildEmail(brand, showcase);
  assert.deepStrictEqual(lintEmail({ html, subject: meta.subject, preheader: meta.preheader, brand }).filter((f) => f.level === 'error'), []);
  for (const type of ['stats', 'steps', 'button']) assert.ok(showcase.blocks.some((b) => b.type === type), `showcase should use ${type}`);
});

test('every block type is covered by a plain-text version', () => {
  const blocks = [
    { type: 'stats', items: [{ value: '5', label: 'banks' }, { value: '6', label: 'steps' }] },
    { type: 'quote', quote: 'Great.', name: 'Jo', role: 'Broker' },
    { type: 'steps', label: 'Start', title: 'Four steps', items: [{ title: 'One', body: 'First.' }, { title: 'Two', body: 'Second.' }] },
    { type: 'offer', title: 'Save', body: 'Today only.', code: 'SAVE20', primary: { label: 'Claim', url: '@call' } },
    { type: 'button', primary: { label: 'Book', url: '@call' } },
  ];
  const text = toPlainText(brand, briefWith(...blocks));
  for (const word of ['banks', 'Great.', 'Four steps', 'SAVE20', 'Book']) assert.ok(text.includes(word), `plain text should include ${word}`);
  assert.ok(text.includes('{{unsubscribe_link}}'), 'plain text keeps the unsubscribe link');
});

test('stats needs two to four items', () => {
  const one = validateBrief(briefWith({ type: 'stats', items: [{ value: '1', label: 'a' }] }), brand);
  assert.ok(one.some((e) => /2 to 4/.test(e)));
  const five = validateBrief(briefWith({ type: 'stats', items: [1, 2, 3, 4, 5].map((n) => ({ value: String(n), label: 'x' })) }), brand);
  assert.ok(five.some((e) => /2 to 4/.test(e)));
});

test('offer and button blocks need a primary button', () => {
  assert.ok(validateBrief(briefWith({ type: 'offer', title: 'Save' }), brand).some((e) => /primary is required/.test(e)));
  assert.ok(validateBrief(briefWith({ type: 'button' }), brand).some((e) => /primary is required/.test(e)));
});

test('steps number their items and carry no cell borders', () => {
  const { html } = buildEmail(brand, briefWith({ type: 'steps', label: 'Start', title: 'Steps', items: [{ title: 'A', body: 'a' }, { title: 'B', body: 'b' }] }));
  assert.match(html, />1<\/span>/);
  assert.match(html, />2<\/span>/);
  assert.ok(!/<td[^>]*border:1px solid/i.test(html), 'a border on a table cell is drawn as a square by some editors');
});

test('the offer banner uses an inverse button that stays readable on the dark card', () => {
  const { html } = buildEmail(brand, briefWith({ type: 'offer', title: 'Save', code: 'SAVE20', primary: { label: 'Claim', url: '@call' } }));
  assert.ok(html.includes('SAVE20'));
  assert.match(html, /background-color:#000000;border-radius:16px/);
});

test('merge tags and bold survive in new blocks, and angle brackets are escaped', () => {
  const { html } = buildEmail(brand, briefWith({ type: 'quote', quote: 'Hi {{broker_name}}, **great** <script>', name: 'Jo' }));
  assert.ok(html.includes('{{broker_name}}'));
  assert.match(html, /<strong[^>]*>great<\/strong>/);
  assert.ok(!html.includes('<script>'));
});

test('a light footer shows the dark logo and a dark footer shows the light logo', () => {
  const lightFooter = { ...brand, colors: { ...brand.colors, footerBg: '#FFFFFF', footerText: '#000000', footerMuted: '#555555' } };
  const dark = buildEmail(brand, briefWith()).html;
  const light = buildEmail(lightFooter, briefWith()).html;
  const footerOf = (html) => html.slice(html.indexOf('FOOTER:START') - 1200, html.indexOf('FOOTER:START'));
  assert.ok(footerOf(dark).includes(brand.logo.light));
  assert.ok(footerOf(light).includes(brand.logo.dark));
});

test('block list is the documented list', () => {
  assert.deepStrictEqual([...BLOCK_TYPES].sort(), ['banner', 'button', 'cards', 'checklist', 'closing', 'columns', 'compare', 'contents', 'details', 'divider', 'faq', 'links', 'media', 'ps', 'feature', 'grid', 'hero', 'image', 'offer', 'pair', 'paragraph', 'posts', 'quote', 'signoff', 'spotlight', 'stats', 'steps', 'timeline', 'table', 'pricing', 'countdown', 'video', 'code', 'callout', 'fineprint', 'progress', 'social', 'gallery'].sort());
});

test('the Pine Tea example (no logo, own fonts and colours) builds and passes every check', () => {
  const dir = path.join(__dirname, '..', 'examples', 'pine-tea');
  const pineBrand = JSON.parse(fs.readFileSync(path.join(dir, 'brand.json'), 'utf8'));
  const pineBrief = JSON.parse(fs.readFileSync(path.join(dir, 'welcome.brief.json'), 'utf8'));
  const { html, meta } = buildEmail(pineBrand, pineBrief);
  assert.deepStrictEqual(lintEmail({ html, subject: meta.subject, preheader: meta.preheader, brand: pineBrand }).filter((f) => f.level === 'error'), []);
  assert.ok(html.includes('Pine Tea Co.'), 'with no logo the header shows the brand name as a wordmark');
  assert.ok(!/<img[^>]+logo/i.test(html), 'no logo image is rendered');
});

test('a hero can carry a photo that leads the email, above the headline', () => {
  const brief = { subject: 'A photo hero', preheader: 'Pre', campaign: 'photo-hero', reason: 'you signed up', blocks: [
    { type: 'hero', eyebrow: 'New', title: 'Hello', sub: 'World.', primary: { label: 'Go', url: '@call' }, src: 'https://www.example.com/hero.jpg', alt: 'The office' },
    { type: 'closing', title: 'Bye', sub: 'Thanks.', primary: { label: 'Go', url: '@call' } },
  ] };
  const html = buildEmail(brand, brief, { history: false }).html;
  assert.match(html, /<img class="fluid" src="https:\/\/www\.example\.com\/hero\.jpg"[^>]*alt="The office"/);
  assert.ok(html.indexOf('hero.jpg') < html.indexOf('>Hello<'), 'the photo comes before the headline');
});

test('the design brief says where a photo belongs, and that a note stays text-only', () => {
  const { design, format } = require('../scripts/design');
  for (const seed of ['p1', 'p2', 'p3', 'p4']) assert.match(format(design(['launch a new smoked oolong tea', '--seed', seed])), /\n  Photos: \S/, 'every design brief has a Photos line');
  const outputs = ['p1', 'p2', 'p3', 'p4', 'p5', 'p6', 'p7', 'p8', 'p9', 'p10'].map((seed) => format(design(['a personal thank-you note to my best customers', '--seed', seed])));
  const notes = outputs.filter((o) => /^Composition: Note \(note\)/m.test(o));
  assert.ok(notes.length >= 2, 'a thank-you note reaches the note composition even before any blocks are written');
  for (const o of notes) assert.match(o, /Photos: No photo/, 'a note stays text-only');
});

// ---- gallery: photos in a grid (a shop catalogue, a lookbook, a team)
const galleryBrand = JSON.parse(fs.readFileSync(path.join(__dirname, '..', 'examples', 'pine-tea', 'brand.json'), 'utf8'));
const shot = (n) => `https://img.example/${n}.jpg`;
const galleryItems = (n) => Array.from({ length: n }, (_, i) => ({ src: shot(i), alt: `Photo ${i}`, title: `Blend ${i}`, price: `$${10 + i}`, url: '@site/shop', linkLabel: 'Shop now' }));
const galleryEmail = (gallery, design = {}) => buildEmail(galleryBrand, {
  subject: 'S', preheader: 'A preview line that is long enough to be sensible here.', reason: 'You are receiving this because you signed up.',
  blocks: [{ type: 'hero', eyebrow: 'New', title: 'T', sub: 'A short line under the headline.', primary: { label: 'Go', url: '@call' } }, { type: 'gallery', ...gallery }],
  design: { seed: 'gl1', ...design },
}, { history: false });

test('a gallery puts the pictures, titles, prices and links in a grid', () => {
  const html = galleryEmail({ title: 'Fresh in', items: galleryItems(4) }).html;
  for (let i = 0; i < 4; i += 1) assert.ok(html.includes(shot(i)), `photo ${i} is in the email`);
  assert.match(html, /Blend 2/);
  assert.match(html, /\$12/);
  assert.match(html, /Shop now/);
});

test('two across stays two across on a phone, and three across stacks and fills the width', () => {
  const two = galleryEmail({ items: galleryItems(4) }).html;
  const three = galleryEmail({ columns: 3, items: galleryItems(3) }).html;
  assert.match(two, /<td class="g2" width="48\.50%"/, 'two across keeps its cells beside each other on a phone');
  assert.ok(!/<td class="tile" width="48/.test(two));
  assert.match(three, /<td class="tile" width="32\.00%"/, 'three across uses the cells a phone stacks');
  assert.match(three, /<img class="fluid gwide"/, 'stacked photos may fill the width');
});

test('a short last row keeps the column width with empty cells a phone hides', () => {
  const html = galleryEmail({ items: galleryItems(3) }).html;
  assert.match(html, /<td class="gfill"/);
  assert.match(html, /\.gfill\{display:none!important;\}/);
});

test('a gallery card style puts each item on a panel of its own, and the plain style does not', () => {
  const card = galleryEmail({ items: galleryItems(2) }, { gallery: 'card' }).html;
  const plain = galleryEmail({ items: galleryItems(2) }, { gallery: 'plain' }).html;
  assert.match(card, /<td class="g2"[^>]*bgcolor="#[0-9A-Fa-f]{6}"/);
  assert.ok(!/<td class="g2"[^>]*bgcolor/.test(plain));
});

test('a gallery needs 2 to 8 items, 2 or 3 columns, and each item a picture and a title', () => {
  const problems = (gallery) => { try { galleryEmail(gallery); return []; } catch (e) { return e.problems || [e.message]; } };
  assert.ok(problems({ items: galleryItems(1) }).some((p) => /gallery\) needs 2 to 8 items/.test(p)));
  assert.ok(problems({ items: galleryItems(9) }).some((p) => /gallery\) needs 2 to 8 items/.test(p)));
  assert.ok(problems({ columns: 4, items: galleryItems(4) }).some((p) => /columns must be 2 or 3/.test(p)));
  assert.ok(problems({ items: [{ src: shot(1) }, { src: shot(2), title: 'B' }] }).some((p) => /items\[0\]\.title is required/.test(p)));
  assert.deepStrictEqual(problems({ items: galleryItems(2) }), []);
});

test('a gallery is in the plain-text version too, with prices and links', () => {
  const txt = galleryEmail({ title: 'Fresh in', items: galleryItems(2) }).text;
  assert.match(txt, /Blend 0 \(\$10\)/);
  assert.match(txt, /Blend 1 \(\$11\)/);
});
