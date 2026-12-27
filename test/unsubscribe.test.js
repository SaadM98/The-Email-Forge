'use strict';
// Some senders add their own unsubscribe link when they send. brand.footer.unsubscribe === false leaves ours out, so the reader
// never sees two. It is opt-in: without it the link is there and lint insists on it.
const test = require('node:test');
const assert = require('node:assert');
const fs = require('fs');
const path = require('path');

const { buildEmail } = require('../scripts/build');
const { validateBrand } = require('../scripts/validate');
const { ARCHETYPE_NAMES } = require('../components/archetypes');

const examples = path.join(__dirname, '..', 'examples');
const read = (...parts) => JSON.parse(fs.readFileSync(path.join(examples, ...parts), 'utf8'));
const brands = { 'pine-tea': read('pine-tea', 'brand.json'), realtics: read('realtics', 'brand.json') };
const briefs = { 'pine-tea': read('pine-tea', 'intents', 'note.brief.json'), realtics: read('realtics', 'new.brief.json') };
const senderAdds = (brand) => ({ ...brand, footer: { ...brand.footer, unsubscribe: false } });

test('a sender that adds its own unsubscribe gets no link from us, in any composition or footer style', () => {
  for (const [name, brand] of Object.entries(brands)) {
    for (const archetype of ARCHETYPE_NAMES) {
      for (const seed of ['a', 'b', 'c', 'd']) {
        const r = buildEmail(senderAdds(brand), { ...briefs[name], archetype }, { seed });
        const where = `${name} ${archetype} ${seed}`;
        for (const [kind, out] of [['html', r.html], ['paste', r.paste], ['text', r.text]]) {
          assert.ok(!/unsubscribe/i.test(out), `${where}: ${kind} still has an unsubscribe link`);
        }
        assert.ok(r.html.includes('FOOTER:START') && r.text.includes(brand.footer.legal), `${where}: the address is gone`);
        assert.deepStrictEqual(r.findings.filter((f) => f.level === 'error'), [], where);
      }
    }
  }
});

test('the build notes say the sender has to add the link', () => {
  const r = buildEmail(senderAdds(brands.realtics), briefs.realtics);
  const notes = r.findings.filter((f) => f.rule === 'unsubscribe');
  assert.deepStrictEqual(notes.map((f) => f.level), ['info']);
});

test('without the setting the link is there, and the setting must be true or false', () => {
  const r = buildEmail(brands.realtics, briefs.realtics);
  assert.ok(r.html.includes('{{unsubscribe_link}}') && r.text.includes('{{unsubscribe_link}}'));
  const bad = { ...brands.realtics, footer: { ...brands.realtics.footer, unsubscribe: 'no' } };
  assert.ok(validateBrand(bad).some((e) => e.includes('brand.footer.unsubscribe')));
});
