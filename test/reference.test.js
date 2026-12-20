'use strict';
// "Make it look like <a site>": a measured reference site becomes a look, and the email stays the sender's.

const test = require('node:test');
const assert = require('node:assert');
const fs = require('fs');
const path = require('path');
const { headingType } = require('../scripts/extract/derive');
const { lookFromBrand } = require('../components/reference');
const { validateLook, resolveLook } = require('../components/looks');
const { buildEmail } = require('../scripts/build');
const { lintEmail } = require('../scripts/lint');

const SANS = "-apple-system,BlinkMacSystemFont,'Helvetica Neue',Arial,sans-serif";
// Synthetic measurements of a made-up reference site.
const reference = {
  name: 'Reference Co',
  url: 'https://www.reference.example/',
  colors: { bg: '#FFFFFF', ink: '#061B31', text: '#64748D', muted: '#8B95A3', panel: '#E5EDF5', border: '#E5EDF5', line: '#EBEDEF', accent: '#533AFD', buttonBg: '#533AFD', buttonText: '#FFFFFF' },
  fonts: { heading: { family: 'sohne-var', fallback: SANS }, body: { family: 'sohne-var', fallback: SANS } },
  radius: { card: 6, image: 12, button: 4 },
  type: { headWeight: 300, headTrack: -0.025 },
};
const pine = JSON.parse(fs.readFileSync(path.join(__dirname, '..', 'examples', 'pine-tea', 'brand.json'), 'utf8'));
const welcome = JSON.parse(fs.readFileSync(path.join(__dirname, '..', 'examples', 'pine-tea', 'welcome.brief.json'), 'utf8'));

test('headline weight snaps to a weight a look allows, and spacing is measured in em', () => {
  assert.deepStrictEqual(headingType({ fontWeight: '300', fontSize: 56, letterSpacing: '-1.4px' }), { headWeight: 300, headTrack: -0.025 });
  assert.deepStrictEqual(headingType({ fontWeight: 'normal', fontSize: 40, letterSpacing: 'normal' }), { headWeight: 400, headTrack: 0 });
  assert.strictEqual(headingType({ fontWeight: 'bold', fontSize: 40, letterSpacing: 'normal' }).headWeight, 700);
  assert.strictEqual(headingType({ fontWeight: '200', fontSize: 40, letterSpacing: '0px' }).headWeight, 300, 'lighter than any allowed weight snaps to the lightest');
  assert.strictEqual(headingType({ fontWeight: '700', fontSize: 40, letterSpacing: '-10px' }).headTrack, -0.06, 'absurd spacing is clamped');
  assert.strictEqual(headingType(null), null);
  assert.strictEqual(headingType({ fontSize: 40 }), null, 'no weight, nothing to measure');
});

test('a measured site becomes a valid look that keeps the sender\'s own button colour', () => {
  const { look, notes } = lookFromBrand(reference);
  assert.deepStrictEqual(validateLook(look), []);
  assert.strictEqual(look.name, 'like reference.example');
  assert.strictEqual(look.keepBrandAccent, true);
  assert.deepStrictEqual(Object.keys(look.colors).sort(), ['bg', 'border', 'ink', 'line', 'muted', 'panel', 'text']);
  assert.deepStrictEqual(look.radius, { card: 6, image: 12, button: 4 });
  assert.deepStrictEqual(look.style, { headWeight: 300, headTrack: -0.025 });
  assert.ok(notes.some((n) => n.level === 'warn' && /sohne-var/.test(n.message)), 'a font an email cannot load is called out');
  assert.strictEqual(look.fonts.heading.family, undefined, 'an unloadable font name is not written into the email');
});

test('"exactly like it" also takes the reference\'s button colour', () => {
  const { look } = lookFromBrand(reference, { accent: 'reference', name: 'Reference style' });
  assert.strictEqual(look.keepBrandAccent, undefined);
  assert.strictEqual(look.colors.buttonBg, '#533AFD');
  assert.strictEqual(look.name, 'Reference style');
  assert.deepStrictEqual(validateLook(look), []);
});

test('a font that Google Fonts serves is kept, with its stylesheet', () => {
  const inter = { ...reference, fonts: { googleCss: 'https://fonts.googleapis.com/css2?family=Inter&display=swap', heading: { family: 'Inter', fallback: SANS }, body: { family: 'Inter', fallback: SANS } } };
  const { look } = lookFromBrand(inter);
  assert.strictEqual(look.fonts.heading.family, 'Inter');
  assert.match(look.fonts.googleCss, /fonts\.googleapis\.com/);
  assert.deepStrictEqual(validateLook(look), []);
});

test('a site with nothing measured gives a clear error, and a missing headline measurement is a warning', () => {
  assert.throws(() => lookFromBrand({ url: 'https://x.example', colors: {} }), /Pick a preset look/);
  const { notes } = lookFromBrand({ ...reference, type: undefined });
  assert.ok(notes.some((n) => /weight and letter spacing/.test(n.message)));
});

test('keepBrandAccent: the reference sets the feel, the sender keeps their button; without it the button follows the ink', () => {
  const kept = resolveLook({ brand: pine, look: { colors: { bg: '#FFFFFF', ink: '#061B31' }, keepBrandAccent: true } });
  assert.strictEqual(kept.brand.colors.buttonBg, pine.colors.buttonBg);
  assert.strictEqual(kept.brand.colors.ink, '#061B31');
  const plain = resolveLook({ brand: pine, look: { colors: { bg: '#FFFFFF', ink: '#061B31' } } });
  assert.strictEqual(plain.brand.colors.buttonBg, '#061B31');
  const own = resolveLook({ brand: pine, look: { colors: { bg: '#FFFFFF', ink: '#061B31', accent: '#CC3300' }, keepBrandAccent: true } });
  assert.strictEqual(own.brand.colors.buttonBg, '#CC3300', 'an accent written in the look wins');
  assert.deepStrictEqual(validateLook({ keepBrandAccent: 'yes' }), ['look.keepBrandAccent must be true or false.']);
});

test('an email built with a borrowed look is the sender\'s brand in the reference\'s feel, and passes every check', () => {
  const { look } = lookFromBrand(reference);
  const { html, meta } = buildEmail(pine, { ...welcome, design: undefined, look }, { seed: 'ref1' });
  assert.ok(html.includes(pine.colors.buttonBg), "the sender's button colour is in the email");
  assert.ok(html.includes('#061B31'), "the reference's ink colour is in the email");
  assert.match(html, /font-weight:\s*300/, 'headlines use the reference\'s light weight');
  assert.ok(!/reference\.example|Reference Co/i.test(html), 'nothing of the reference\'s identity is in the email');
  assert.ok(html.includes(pine.name), "the sender's name is");
  assert.deepStrictEqual(lintEmail({ html, subject: meta.subject, preheader: meta.preheader, brand: pine }).filter((f) => f.level === 'error'), []);
});
