'use strict';
// Archetypes and sections: an email is composed for its purpose, so different intents give different emails built from different
// sections, not the same sections reordered. These tests guard that, and that every composition still passes every check.
const test = require('node:test');
const assert = require('node:assert');
const fs = require('fs');
const path = require('path');

const { buildEmail, freshSeed } = require('../scripts/build');
const { lintEmail } = require('../scripts/lint');
const { validateBrief } = require('../scripts/validate');
const { design } = require('../scripts/design');
const { ARCHETYPE_NAMES, CATEGORIES, resolveArchetype, routeIntent, validateArchetype } = require('../components/archetypes');
const { seeded } = require('../components/variants');

const examples = path.join(__dirname, '..', 'examples');
const read = (...parts) => JSON.parse(fs.readFileSync(path.join(examples, ...parts), 'utf8'));
const brand = read('pine-tea', 'brand.json');
const intentDir = path.join(examples, 'pine-tea', 'intents');
const intents = fs.readdirSync(intentDir).filter((f) => f.endsWith('.brief.json')).map((f) => ({ name: f.replace('.brief.json', ''), brief: read('pine-tea', 'intents', f) }));
const SEEDS = Array.from({ length: 40 }, (_, i) => `arch-${i}`);
const errors = (r) => r.findings.filter((f) => f.level === 'error');

test('no seed and no archetype gives the classic email, byte for byte reproducible', () => {
  const brief = read('pine-tea', 'welcome.brief.json');
  const a = buildEmail(brand, brief);
  assert.strictEqual(a.html, buildEmail(brand, brief).html);
  assert.strictEqual(a.meta.archetype.name, 'classic');
});

test('a seed names the whole email: the same seed rebuilds the same composition, look and layout', () => {
  for (const { brief } of intents) {
    assert.strictEqual(buildEmail(brand, brief, { seed: 'k7m2x9' }).html, buildEmail(brand, brief, { seed: 'k7m2x9' }).html);
  }
});

test('every composition builds clean, keeps the footer and unsubscribe, and has no cell-border risk', () => {
  for (const name of ARCHETYPE_NAMES) {
    for (const { brief } of intents) {
      for (const seed of ['a', 'b', 'c']) {
        const r = buildEmail(brand, { ...brief, archetype: name }, { seed });
        assert.deepStrictEqual(errors(r), [], `${name}: ${errors(r).map((e) => e.message)}`);
        assert.ok(r.html.includes('FOOTER:START') && r.html.includes('FOOTER:END'), `${name} lost the footer markers`);
        assert.ok(/unsubscribe/i.test(r.html), `${name} lost the unsubscribe link`);
        const bad = lintEmail({ html: r.html, subject: r.meta.subject, preheader: r.meta.preheader, brand }).filter((f) => f.rule === 'cell-border');
        assert.deepStrictEqual(bad, [], `${name} ${seed}: cell-border risk`);
      }
    }
  }
});

test('the intent decides the composition: events, sales, outreach and newsletters route differently', () => {
  const route = (intent) => routeIntent({ intent, blocks: [], random: seeded('r') });
  assert.strictEqual(route('invite people to our tasting evening').category, 'event');
  assert.strictEqual(route('last chance sale, 20% off').category, 'sale');
  assert.strictEqual(route('cold email to cafes about wholesale').category, 'outreach');
  assert.strictEqual(route('our monthly newsletter roundup').category, 'newsletter');
  assert.ok(route('invite people to our tasting evening').pool.includes('invitation'));
  assert.ok(route('cold email to cafes about wholesale').pool.includes('letter'));
});

test('different intents are built from different sections, not the same sections reordered', () => {
  const sequences = intents.map(({ brief }) => brief.blocks.map((b) => b.type).join('>'));
  assert.strictEqual(new Set(sequences).size, intents.length, 'two intents share an identical section sequence');
  const types = new Set(intents.flatMap(({ brief }) => brief.blocks.map((b) => b.type)));
  assert.ok(types.size >= 14, `the intent examples use only ${types.size} section types`);
  const typesOf = (name) => intents.find((i) => i.name === name).brief.blocks.map((b) => b.type);
  assert.ok(typesOf('event').includes('details') && !typesOf('outreach').includes('details'));
  assert.ok(typesOf('launch').includes('compare') && !typesOf('sale').includes('compare'));
});

test('the same words give a different email each time: distinct emails, compositions and looks across seeds', () => {
  for (const { name, brief } of intents) {
    const builds = SEEDS.map((seed) => buildEmail(brand, brief, { seed }));
    assert.ok(new Set(builds.map((b) => b.html)).size >= 36, `${name}: too few distinct emails from ${SEEDS.length} seeds`);
    const combos = new Set(builds.map((b) => `${b.meta.archetype.name}/${b.meta.look.name}`));
    assert.ok(combos.size >= 4, `${name}: only ${combos.size} composition and look combinations`);
    assert.deepStrictEqual(builds.flatMap(errors), [], `${name} produced an error`);
  }
});

test('section styles vary with the seed too, so the sections themselves differ and not only the frame', () => {
  const event = intents.find((i) => i.name === 'event').brief;
  const html = (details) => buildEmail(brand, { ...event, design: { details } }, { seed: 'x' }).html;
  assert.notStrictEqual(html('stub'), html('rows'));
  assert.notStrictEqual(html('rows'), html('big'));
  const seen = new Set(SEEDS.map((seed) => buildEmail(brand, event, { seed }).meta.design.details));
  assert.strictEqual(seen.size, 3, `details styles seen: ${[...seen]}`);
});

test('a fresh seed steers away from the compositions used recently', () => {
  const { brief } = intents.find((i) => i.name === 'event');
  const chosen = (seed) => resolveArchetype({ intent: brief.intent, blocks: brief.blocks, seed }).name;
  for (let i = 0; i < 20; i += 1) assert.notStrictEqual(chosen(freshSeed(brief, ['invitation'])), 'invitation');
});

test('the design brief names the composition, the sections to reach for and the sections to leave out', () => {
  const d = design(['invite customers to a tasting evening', '--seed', 't1']);
  assert.strictEqual(d.category, 'event');
  assert.ok(d.sections.use.includes('details'));
  assert.ok(d.sections.avoid.length > 0);
  assert.ok(d.archetype.name && d.archetype.summary);
  assert.strictEqual(design(['a spooky halloween party', '--seed', 't2']).look.suggest, 'spooky');
});

test('every category has a section menu, so the agent is told what to use and what to avoid', () => {
  for (const category of CATEGORIES) {
    assert.ok(category.use && category.avoid, `${category.id} has no section menu`);
  }
});

test('the new section types are validated', () => {
  const base = { subject: 'A subject line', preheader: 'A preview line that is long enough to pass.', reason: 'You asked for this.', blocks: [] };
  const check = (block) => validateBrief({ ...base, blocks: [block] }, brand);
  assert.ok(check({ type: 'compare', label: 'a', title: 'b', items: [{ title: 'x', body: 'y' }] }).some((e) => /compare/.test(e)), 'compare needs two items');
  assert.ok(check({ type: 'columns', items: [{ title: 'x', body: 'y' }] }).some((e) => /columns/.test(e)), 'columns needs two or three items');
  assert.ok(check({ type: 'media', src: 'https://x.example/a.png', alt: 'a', title: 'b', body: 'c', side: 'up' }).some((e) => /side/.test(e)));
  assert.ok(check({ type: 'faq', label: 'a', title: 'b', items: [{ title: 'only a question' }] }).length > 0);
  assert.deepStrictEqual(check({ type: 'ps', body: 'A postscript.' }), []);
});

test('an unknown archetype or an over-long intent is rejected', () => {
  assert.ok(validateArchetype('nope').length > 0);
  const { brief } = intents[0];
  assert.ok(validateBrief({ ...brief, archetype: 'nope' }, brand).some((e) => /archetype/.test(e)));
  assert.ok(validateBrief({ ...brief, intent: 'x'.repeat(300) }, brand).some((e) => /intent/.test(e)));
});

test('a hero is optional and the logo bar is optional: a note has neither, a postcard opens on its image', () => {
  const note = intents.find((i) => i.name === 'note').brief;
  assert.ok(!note.blocks.some((b) => b.type === 'hero'), 'the note example must have no hero');
  assert.deepStrictEqual(validateBrief(note, brand), []);
  const n = buildEmail(brand, { ...note, archetype: 'note' }, { seed: 'a' });
  assert.strictEqual(n.meta.archetype.name, 'note');
  assert.deepStrictEqual(errors(n), []);
  assert.ok(!/<h1/i.test(n.html), 'a note has no hero headline');
  assert.ok(n.html.indexOf('Hello,') < n.html.indexOf('Pine Tea Co.'), 'the note opens on its first line, before any brand mark');

  const postcard = read('realtics', 'postcard.brief.json');
  const realtics = read('realtics', 'brand.json');
  const p = buildEmail(realtics, postcard, { seed: 'a' });
  assert.strictEqual(p.meta.archetype.name, 'postcard');
  assert.deepStrictEqual(errors(p), []);
  // The paste version has no hidden preview line, which repeats the words, so it shows the visible order.
  assert.ok(p.paste.indexOf('email-hero-office-sky.jpg') < p.paste.indexOf('Deals, trust accounting'), 'the image comes before the words');
});

test('whatever the structure, the legal footer and the unsubscribe link are always there', () => {
  const note = intents.find((i) => i.name === 'note').brief;
  for (const name of ARCHETYPE_NAMES) {
    for (const seed of ['a', 'b', 'c', 'd']) {
      const r = buildEmail(brand, { ...note, archetype: name }, { seed });
      assert.ok(r.html.includes('FOOTER:START') && r.html.includes('{{unsubscribe_link}}'), `${name} ${seed}: footer or unsubscribe missing`);
      assert.ok(r.html.includes(brand.footer.legal.split('\u00b7').pop().trim()), `${name} ${seed}: the postal address is missing`);
    }
  }
});

test('requests for something to look at route to the postcard, and a hero-less text brief leans to the note', () => {
  const img = [{ type: 'image' }, { type: 'paragraph' }, { type: 'button' }];
  const route = (intent, blocks) => routeIntent({ intent, blocks, random: seeded('v'), avoid: [] });
  assert.strictEqual(route('a photo lookbook for spring', img).category, 'visual');
  assert.ok(route('a photo lookbook for spring', img).pool.includes('postcard'));
  const richer = [...img, { type: 'faq' }];
  assert.deepStrictEqual(route('a photo lookbook for spring', richer).pool, ['postcard'], 'a clearly visual request stands alone rather than mixing in general compositions');
  assert.ok(route('a thank you note to a customer', [{ type: 'paragraph' }, { type: 'signoff' }]).pool.includes('note'));
  assert.ok(!route('a thank you note to a customer', [{ type: 'hero' }, { type: 'paragraph' }]).pool.includes('note'), 'a note has no hero, so it does not fit a brief that has one');
});

test('the shape of the email varies: some seeds have a logo bar and a hero, others have neither', () => {
  const note = intents.find((i) => i.name === 'note').brief;
  const shapes = new Set(SEEDS.map((seed) => {
    const r = buildEmail(brand, note, { seed });
    return `${r.meta.archetype.name}:${/<h1/i.test(r.html) ? 'hero' : 'nohero'}`;
  }));
  assert.ok(shapes.size >= 3, `only ${shapes.size} shapes from ${SEEDS.length} seeds: ${[...shapes]}`);
});
