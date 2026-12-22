const test = require('node:test');
const assert = require('node:assert');
const fs = require('node:fs');
const path = require('node:path');
const { buildEmail } = require('../scripts/build');
const { resolveLook, MOOD_NAMES } = require('../components/looks');

const brand = JSON.parse(fs.readFileSync(path.join(__dirname, '..', 'examples', 'realtics', 'brand.json'), 'utf8'));
const SEEDS = Array.from({ length: 80 }, (_, i) => `shape-${i}`);
const base = { subject: 'A test subject', preheader: 'A test preheader', reason: 'You are on our list.' };
const withPicture = {
  ...base,
  blocks: [
    { type: 'hero', eyebrow: 'For brokerages', title: 'Bring your office over', sub: 'We help you move.', primary: { label: 'Book a call', url: '@call' } },
    { type: 'image', src: 'email-hero-office.jpg', alt: 'The office' },
    { type: 'signoff', body: 'Reply any time.' },
  ],
};
const textOnly = {
  ...base,
  archetype: 'note',
  blocks: [{ type: 'paragraph', body: 'A short note.' }, { type: 'signoff', body: 'Reply any time.' }],
};
const buttonCorners = (html) => [...html.matchAll(/<a [^>]*style="([^"]*)"/g)]
  .map((m) => m[1])
  .filter((style) => /padding:/.test(style))
  .map((style) => (style.match(/border-radius:([^;"]+)/) || [])[1]);

test('a mood the seed picks keeps the corner shapes measured from the site', () => {
  for (const seed of SEEDS) {
    assert.deepStrictEqual(resolveLook({ brand, seed }).brand.radius, brand.radius, seed);
  }
});

test('a mood the brief asks for by name may reshape, and a brand with no measured shapes takes the mood\'s', () => {
  assert.strictEqual(resolveLook({ brand, look: 'crisp', seed: 'a' }).brand.radius.button, 0);
  const bare = { ...brand, radius: undefined };
  for (const name of MOOD_NAMES.filter((n) => n !== 'inverse')) {
    assert.ok(Number.isFinite(resolveLook({ brand: bare, seed: 'a', pool: [name] }).brand.radius.button), name);
  }
});

test('every random design keeps the site\'s button shape and, when the email shows pictures, its footer art', () => {
  for (const seed of SEEDS) {
    const { html } = buildEmail(brand, withPicture, { seed });
    const corners = buttonCorners(html);
    assert.ok(corners.length > 0, `${seed} has buttons`);
    assert.deepStrictEqual([...new Set(corners)], [`${brand.radius.button}px`], seed);
    assert.ok(html.includes(brand.footer.image), `${seed} keeps the footer art`);
  }
});

test('the footer art only ever sits on the dark card it fades into', () => {
  for (const seed of SEEDS.slice(0, 20)) {
    assert.strictEqual(buildEmail(brand, withPicture, { seed }).meta.design.footer, 'card', seed);
    const plain = buildEmail(brand, { ...withPicture, archetype: 'classic', design: { footer: 'plain' } }, { seed });
    assert.ok(!plain.html.includes(brand.footer.image), `${seed}: a plain footer pinned in the brief has no art`);
  }
});

test('a text-only note keeps its quiet footer', () => {
  for (const seed of SEEDS.slice(0, 20)) {
    assert.ok(!buildEmail(brand, textOnly, { seed }).html.includes(brand.footer.image), seed);
  }
});
