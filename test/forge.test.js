'use strict';
const test = require('node:test');
const assert = require('node:assert');
const fs = require('fs');
const path = require('path');

const { buildEmail } = require('../scripts/build');
const { lintEmail } = require('../scripts/lint');
const { validateBrand, validateBrief } = require('../scripts/validate');
const { toPaste } = require('../scripts/paste');
const { esc, text, linkResolver } = require('../components/util');
const { createTheme } = require('../components/theme');

const EXAMPLES = path.join(__dirname, '..', 'examples', 'realtics');
const read = (name) => JSON.parse(fs.readFileSync(path.join(EXAMPLES, name), 'utf8'));
const brand = read('brand.json');
const BRIEFS = ['new', 'audit', 'welcome', 'weekly'];

// Examples: each brief must build, pass every check, and match its saved snapshot.
for (const name of BRIEFS) {
  test(`example "${name}" builds, passes checks and matches its snapshot`, () => {
    const brief = read(`${name}.brief.json`);
    const { html, meta } = buildEmail(brand, brief);
    const findings = lintEmail({ html, subject: meta.subject, preheader: meta.preheader, brand });
    assert.deepStrictEqual(findings.filter((f) => f.level === 'error'), []);

    const snapshot = path.join(EXAMPLES, 'expected', `${name}.html`);
    if (process.env.UPDATE_SNAPSHOTS) {
      fs.mkdirSync(path.dirname(snapshot), { recursive: true });
      fs.writeFileSync(snapshot, html);
    }
    assert.strictEqual(html, fs.readFileSync(snapshot, 'utf8'));
  });
}

test('paste version has no head, hidden preview line, conditional comments or comments', () => {
  const { html, paste } = buildEmail(brand, read('new.brief.json'));
  assert.ok(html.includes('mso-hide:all'), 'full email keeps the hidden preview line');
  for (const forbidden of ['<head', 'mso-hide', '<!--', 'v:roundrect', '<style']) {
    assert.ok(!paste.includes(forbidden), `paste must not contain ${forbidden}`);
  }
  assert.ok(paste.includes('{{unsubscribe_link}}'));
});

test('buttons carry fill, border and radius on the link, never on the wrapper cell', () => {
  const { html } = buildEmail(brand, read('new.brief.json'));
  assert.deepStrictEqual(lintEmail({ html, brand }).filter((f) => f.rule === 'cell-border'), []);
});

test('text from a brief is escaped, never trusted as HTML', () => {
  const theme = createTheme(brand);
  assert.strictEqual(esc('<script>alert(1)</script>'), '&lt;script&gt;alert(1)&lt;/script&gt;');
  assert.strictEqual(text(theme, 'a **b**\nc'), 'a <strong style="font-weight:600;color:#000000;">b</strong><br>c');
  assert.strictEqual(esc("It's"), 'It&rsquo;s');
});

test('links: @call gets campaign tags, @site expands, plain links pass through', () => {
  const resolve = linkResolver(brand, 'spring');
  assert.strictEqual(resolve('@call'), 'https://calendly.com/saad-realtics/30min?utm_source=email&utm_medium=crm&utm_campaign=spring');
  assert.strictEqual(resolve('@site/product'), 'https://www.realtics.ca/product');
  assert.strictEqual(resolve('mailto:a@b.co'), 'mailto:a@b.co');
  assert.throws(() => resolve('@nope'), /Unknown link/);
});

test('validation rejects a bad brief with messages an agent can act on', () => {
  const bad = { subject: 'x', preheader: 'y', reason: 'z', blocks: [{ type: 'carousel' }, { type: 'image', src: 'a.jpg', alt: 'a' }] };
  const noAssets = { ...brand, assetBase: undefined };
  const errors = validateBrief(bad, noAssets);
  assert.ok(errors.some((e) => /blocks\[0\]\.type must be one of/.test(e)));
  assert.ok(errors.some((e) => /assetBase is required/.test(e)));
  // A hero is optional: an email is whatever sections its request needs, so a brief with none is valid.
  assert.ok(!errors.some((e) => /needs one hero/.test(e)));
  assert.throws(() => buildEmail(brand, bad), /Invalid input/);
});

test('validation rejects a brand without an address or a valid colour', () => {
  const errors = validateBrand({ ...brand, footer: {}, colors: { ...brand.colors, bg: 'white' } });
  assert.ok(errors.some((e) => /footer\.legal/.test(e)));
  assert.ok(errors.some((e) => /colors\.bg/.test(e)));
});

test('lint catches inline images, unknown merge tags, missing unsubscribe and oversized emails', () => {
  const rules = (html) => lintEmail({ html, brand }).map((f) => f.rule);
  assert.ok(rules('<img src="data:image/png;base64,AAAA" alt="">').includes('image-inline'));
  assert.ok(rules('<p>Hi {{company_name}}</p>').includes('merge-tag'));
  assert.ok(rules('<p>Hello</p>').includes('unsubscribe'));
  assert.ok(rules(`<p>${'x'.repeat(103 * 1024)}</p>`).includes('size'));
  assert.ok(rules('<td style="border:1px solid #000;border-radius:64px;">x</td>').includes('cell-border'));
});

test('toPaste leaves ordinary markup alone', () => {
  assert.strictEqual(toPaste('<html><body><p>Hi</p></body></html>'), '<p>Hi</p>');
});
