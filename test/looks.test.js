const test = require('node:test');
const assert = require('node:assert');
const fs = require('node:fs');
const path = require('node:path');
const { buildEmail } = require('../scripts/build');
const { resolveLook, validateLook, PRESET_NAMES, MOOD_NAMES } = require('../components/looks');
const { contrast } = require('../scripts/extract/color');

const dir = path.join(__dirname, '..', 'examples', 'pine-tea');
const brand = JSON.parse(fs.readFileSync(path.join(dir, 'brand.json'), 'utf8'));
const brief = JSON.parse(fs.readFileSync(path.join(dir, 'welcome.brief.json'), 'utf8'));
const themed = (name) => JSON.parse(fs.readFileSync(path.join(dir, 'looks', `${name}.brief.json`), 'utf8'));
const errors = (r) => r.findings.filter((f) => f.level === 'error');

test('no seed and no look is the untouched brand, so plain builds stay reproducible', () => {
  const a = buildEmail(brand, brief);
  assert.strictEqual(a.html, buildEmail(brand, brief).html);
  assert.strictEqual(a.meta.look.name, 'classic');
});

test('the same seed and look always give the same email', () => {
  for (const look of [undefined, 'spooky', 'midnight']) {
    assert.strictEqual(buildEmail(brand, brief, { seed: 'abc', look }).html, buildEmail(brand, brief, { seed: 'abc', look }).html);
  }
});

test('every preset builds with no errors, and its palette really changes the email', () => {
  const plain = buildEmail(brand, brief).html;
  for (const name of PRESET_NAMES) {
    const r = buildEmail(brand, brief, { seed: 'v1', look: name });
    assert.deepStrictEqual(errors(r), [], name);
    assert.notStrictEqual(r.html, plain, name);
    assert.ok(r.html.includes('{{unsubscribe_link}}') && r.html.includes('FOOTER:START'), `${name} keeps the footer`);
  }
});

test('different presets differ in colour, type and shape, not only in layout', () => {
  const colours = new Set(); const fonts = new Set();
  for (const name of PRESET_NAMES) {
    const { brand: b } = resolveLook({ brand, look: name, seed: null });
    colours.add(`${b.colors.bg}|${b.colors.ink}`);
    fonts.add(JSON.stringify(b.fonts.heading));
  }
  assert.ok(colours.size >= PRESET_NAMES.length - 1, `distinct palettes: ${colours.size}`);
  assert.ok(fonts.size >= 8, `distinct heading fonts: ${fonts.size}`);
});

test('text stays readable in every look: contrast is checked and repaired, never ignored', () => {
  const names = [...PRESET_NAMES, ...MOOD_NAMES];
  for (const name of names) {
    for (const seed of ['x', 'a', 'b', 'c', 'd', 'e', 'f', 'g']) {
      const { brand: b } = resolveLook({ brand, look: name, seed });
      const c = b.colors;
      assert.ok(contrast(c.ink, c.bg) >= 4.5, `${name}/${seed} ink on bg`);
      assert.ok(contrast(c.text, c.bg) >= 4.5, `${name}/${seed} text on bg`);
      assert.ok(contrast(c.buttonText, c.buttonBg) >= 4.5, `${name}/${seed} button`);
    }
  }
});

test('a custom look from three colours derives the rest and stays readable', () => {
  const r = resolveLook({ brand, look: { colors: { bg: '#000000', ink: '#FF8800', accent: '#7B2CBF' } }, seed: null });
  assert.ok(contrast(r.brand.colors.text, '#000000') >= 4.5);
  assert.ok(r.brand.colors.panel && r.brand.colors.border && r.brand.colors.footerBg);
  assert.strictEqual(r.brand.name, brand.name, 'the brand name and links survive a custom look');
});

test('a look keeps the brand identity: name, address, logo and links', () => {
  const r = buildEmail(brand, brief, { seed: 'k', look: 'party' });
  assert.ok(r.html.includes(brand.footer.legal.split(' · ')[0]));
  assert.ok(r.html.includes(brand.name));
});

test('seeds give different looks from identical words', () => {
  const seen = new Set();
  for (let i = 0; i < 40; i += 1) seen.add(buildEmail(brand, brief, { seed: `s${i}` }).html);
  assert.ok(seen.size >= 38, `distinct emails: ${seen.size}`);
  const names = new Set();
  for (let i = 0; i < 40; i += 1) names.add(buildEmail(brand, brief, { seed: `s${i}` }).meta.look.name);
  assert.ok(names.size >= 4, `distinct looks: ${[...names]}`);
});

test('a themed brief stays in its theme but still varies between seeds', () => {
  const b = themed('halloween');
  const seen = new Set();
  for (let i = 0; i < 30; i += 1) {
    const r = buildEmail(brand, b, { seed: `h${i}` });
    assert.strictEqual(r.meta.look.name, 'spooky');
    assert.deepStrictEqual(errors(r), []);
    seen.add(r.html);
  }
  assert.ok(seen.size >= 28, `distinct halloween emails: ${seen.size}`);
});

test('the themed example briefs build and pass every check across seeds', () => {
  for (const name of ['halloween', 'launch', 'holiday', 'circus']) {
    for (const seed of ['a', 'b', 'c', 'd']) {
      const r = buildEmail(brand, themed(name), { seed });
      assert.deepStrictEqual(errors(r), [], `${name} ${seed}: ${errors(r).map((e) => e.message)}`);
    }
  }
});

test('every themed layout keeps the rules that broke real emails', () => {
  for (const name of PRESET_NAMES) {
    const { html } = buildEmail(brand, brief, { seed: 'r', look: name });
    assert.ok(!/<td[^>]*border:1px solid[^>]*border-radius:64px/.test(html), `${name}: no bordered cell around a pill button`);
    assert.ok(!/<img[^>]*src="data:/.test(html), `${name}: no base64 images`);
  }
});

test('brief.design still wins over a look\'s layout leanings', () => {
  const r = buildEmail(brand, { ...brief, look: 'spooky', design: { header: 'split', hero: 'left' } }, { seed: 'q' });
  assert.strictEqual(r.meta.design.header, 'split');
  assert.strictEqual(r.meta.design.hero, 'left');
});

test('validateLook explains what is wrong in plain sentences', () => {
  assert.deepStrictEqual(validateLook(undefined), []);
  assert.deepStrictEqual(validateLook('spooky'), []);
  assert.ok(validateLook('nope')[0].includes('nope'));
  assert.ok(validateLook({ colors: { bg: 'red' } }).length > 0);
  assert.ok(validateLook({ fonts: { heading: { family: 'Foo' } } }).length > 0);
  assert.ok(validateLook({ style: { headWeight: 5000 } }).length > 0);
  assert.ok(validateLook({ colors: { bg: '#000000', ink: '#FFFFFF' }, fonts: { heading: { family: 'Foo', fallback: 'Georgia, serif' } } }).length === 0);
});

test('an invalid look in a brief stops the build with a clear message', () => {
  assert.throws(() => buildEmail(brand, { ...brief, look: 'not-a-look' }), /not-a-look/);
});

test('named design languages are recognised, and ordinary words do not trigger them', () => {
  const { detectTheme } = require('../components/looks');
  assert.strictEqual(detectTheme('a launch email that feels like stripe'), 'fintech');
  assert.strictEqual(detectTheme('vercel-style black and white update'), 'mono');
  assert.strictEqual(detectTheme('make it feel like notion'), 'notebook');
  assert.strictEqual(detectTheme('a cozy thank you note'), 'warm');
  assert.strictEqual(detectTheme('a payment receipt for order 123'), null, 'a receipt is not a request for a payments look');
  assert.strictEqual(detectTheme('a white paper download'), null);
  assert.strictEqual(detectTheme('halloween party'), 'spooky', 'existing themes still win when no style is named');
});
