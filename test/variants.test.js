'use strict';
// Design variants: the same words must be able to come out looking different, while any one design stays reproducible and passes every check.
const test = require('node:test');
const assert = require('node:assert');
const fs = require('fs');
const path = require('path');
const http = require('http');
const { execFileSync } = require('child_process');
const os = require('os');

const { buildEmail } = require('../scripts/build');
const { lintEmail } = require('../scripts/lint');
const { validateBrief } = require('../scripts/validate');
const { createServer } = require('../scripts/serve');
const { OPTIONS, CLASSIC, resolveDesign, validateDesign, applyDensity, newSeed } = require('../components/variants');

const read = (...parts) => JSON.parse(fs.readFileSync(path.join(__dirname, '..', 'examples', ...parts), 'utf8'));
const examples = [
  { name: 'pine-tea', brand: read('pine-tea', 'brand.json'), brief: read('pine-tea', 'welcome.brief.json') },
  { name: 'realtics showcase', brand: read('realtics', 'brand.json'), brief: read('realtics', 'showcase.brief.json') },
];
const SEEDS = Array.from({ length: 60 }, (_, i) => `seed-${i}`);

test('no seed gives the classic layout, so a plain build is reproducible', () => {
  const { brand, brief } = examples[0];
  const a = buildEmail(brand, brief);
  const b = buildEmail(brand, brief);
  assert.strictEqual(a.html, b.html);
  assert.deepStrictEqual({ ...a.meta.design }, { ...CLASSIC });
});

test('the same seed always gives the same email', () => {
  for (const { brand, brief } of examples) {
    assert.strictEqual(buildEmail(brand, brief, { seed: 'k7m2x9' }).html, buildEmail(brand, brief, { seed: 'k7m2x9' }).html);
  }
});

test('different seeds give visibly different emails from identical words', () => {
  for (const { name, brand, brief } of examples) {
    const builds = SEEDS.map((seed) => buildEmail(brand, brief, { seed }));
    const outputs = new Set(builds.map((b) => b.html));
    const signatures = new Set(builds.map((b) => JSON.stringify({ ...b.meta.design, seed: 0 })));
    assert.ok(outputs.size >= 58, `${name}: only ${outputs.size} distinct emails from 60 seeds`);
    assert.ok(signatures.size >= 45, `${name}: only ${signatures.size} distinct designs from 60 seeds`);
  }
});

test('every design option gets used across seeds, so none is dead code', () => {
  const seen = {};
  for (let i = 0; i < 400; i += 1) {
    const design = resolveDesign({ seed: `cover-${i}` });
    for (const key of Object.keys(OPTIONS)) (seen[key] = seen[key] || new Set()).add(design[key]);
  }
  for (const [key, values] of Object.entries(OPTIONS)) assert.strictEqual(seen[key].size, values.length, `${key} never produced every value`);
});

test('every seeded design builds without a single error and without cell-border warnings', () => {
  for (const { name, brand, brief } of examples) {
    for (const seed of SEEDS) {
      const { html, meta } = buildEmail(brand, brief, { seed });
      const bad = lintEmail({ html, subject: meta.subject, preheader: meta.preheader, brand }).filter((f) => f.level === 'error' || f.rule === 'cell-border');
      assert.deepStrictEqual(bad, [], `${name} seed ${seed}: ${JSON.stringify(bad)}`);
      assert.ok(Buffer.byteLength(html) < 60 * 1024, `${name} seed ${seed} is too large`);
    }
  }
});

test('every seeded design keeps the rules that broke real emails', () => {
  const { brand, brief } = examples[0];
  for (const seed of SEEDS) {
    const { html, paste } = buildEmail(brand, brief, { seed });
    assert.ok(html.includes('FOOTER:START') && html.includes('FOOTER:END'), `${seed}: footer markers missing`);
    assert.ok(html.includes('{{unsubscribe_link}}'), `${seed}: unsubscribe link missing`);
    assert.ok(!paste.includes('data-preheader'), `${seed}: paste version still has the hidden preview line`);
    assert.ok(!/<td[^>]*border:1px solid[^>]*border-radius:64px/.test(html), `${seed}: a button cell carries a border`);
  }
});

test('brief.design overrides the seeded pick, and a pinned seed beats the build seed', () => {
  const { brand, brief } = examples[0];
  const pinned = buildEmail(brand, { ...brief, design: { seed: 'pinned' } }, { seed: 'something-else' });
  assert.strictEqual(pinned.meta.design.seed, 'pinned');
  assert.strictEqual(pinned.html, buildEmail(brand, { ...brief, design: { seed: 'pinned' } }, { seed: 'another' }).html);
  const forced = buildEmail(brand, { ...brief, design: { hero: 'left', closing: 'band' } }, { seed: 'x1' });
  assert.strictEqual(forced.meta.design.hero, 'left');
  assert.strictEqual(forced.meta.design.closing, 'band');
});

test('"classic" as a seed means the original layout', () => {
  const { brand, brief } = examples[0];
  assert.strictEqual(buildEmail(brand, brief, { seed: 'classic' }).html, buildEmail(brand, brief).html);
});

test('bad design settings are rejected with a plain sentence', () => {
  assert.deepStrictEqual(validateDesign(undefined), []);
  assert.match(validateDesign({ hero: 'giant' })[0], /design\.hero must be one of: center, left, panel/);
  assert.match(validateDesign({ colour: 'red' })[0], /not a design setting/);
  assert.match(validateDesign({ seed: '' })[0], /non-empty/);
  assert.match(validateDesign('x')[0], /must be an object/);
  const { brand, brief } = examples[0];
  assert.ok(validateBrief({ ...brief, design: { stats: 'huge' } }, brand).some((e) => /design\.stats/.test(e)));
});

test('seeded picks never stack two tinted panels back to back', () => {
  for (let i = 0; i < 500; i += 1) {
    const d = resolveDesign({ seed: `heavy-${i}` });
    assert.ok(!(d.hero === 'panel' && d.stats === 'panel'), `hero and stats panels together: heavy-${i}`);
    assert.ok(!(d.signoff === 'panel' && d.closing === 'panel'), `signoff and closing panels together: heavy-${i}`);
  }
});

test('density only changes the top spacing of sections and leaves density 1 alone', () => {
  const row = '<tr><td class="px" style="padding:72px 24px 0 24px;">x</td></tr><td style="padding:10px">y</td>';
  assert.strictEqual(applyDensity(row, 1), row);
  assert.ok(applyDensity(row, 1.2).includes('padding:86px 24px 0 24px'));
  assert.ok(applyDensity(row, 0.8).includes('padding:58px 24px 0 24px'));
  assert.ok(applyDensity(row, 0.8).includes('<td style="padding:10px">'));
});

test('new seeds are short, readable and different each time', () => {
  const seeds = new Set(Array.from({ length: 50 }, newSeed));
  assert.ok(seeds.size >= 49);
  for (const seed of seeds) assert.match(seed, /^[a-z0-9]{6}$/);
});

test('the build command picks a fresh design every run, and --seed repeats one', () => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'forge-seed-'));
  const cli = path.join(__dirname, '..', 'scripts', 'build.js');
  const ex = path.join(__dirname, '..', 'examples', 'pine-tea');
  const run = (out, extra = []) => {
    execFileSync('node', [cli, '--brand', path.join(ex, 'brand.json'), '--brief', path.join(ex, 'welcome.brief.json'), '--out', path.join(dir, out), ...extra]);
    return JSON.parse(fs.readFileSync(path.join(dir, out, 'email.json'), 'utf8'));
  };
  const first = run('a');
  const second = run('b');
  assert.notStrictEqual(first.design.seed, second.design.seed);
  const again = run('c', ['--seed', first.design.seed]);
  assert.strictEqual(fs.readFileSync(path.join(dir, 'c', 'email.html'), 'utf8'), fs.readFileSync(path.join(dir, 'a', 'email.html'), 'utf8'));
  assert.strictEqual(again.design.seed, first.design.seed);
});

function request(port, method, url, headers = {}) {
  return new Promise((resolve, reject) => {
    const req = http.request({ host: '127.0.0.1', port, method, path: url, headers }, (res) => {
      let body = '';
      res.on('data', (c) => { body += c; });
      res.on('end', () => resolve({ status: res.statusCode, body }));
    });
    req.on('error', reject);
    req.end();
  });
}

test('the live preview shuffles the design on request, and only from its own page', async () => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'forge-serve-'));
  const { brand, brief } = examples[0];
  const brandPath = path.join(dir, 'brand.json');
  const briefPath = path.join(dir, 'brief.json');
  fs.writeFileSync(brandPath, JSON.stringify(brand));
  fs.writeFileSync(briefPath, JSON.stringify(brief));
  const server = createServer({ brandPath, briefPath, seed: 'start1' });
  await new Promise((r) => server.listen(0, '127.0.0.1', r));
  const { port } = server.address();
  try {
    const before = JSON.parse((await request(port, 'GET', '/state.json')).body);
    assert.strictEqual(before.design.seed, 'start1');
    assert.strictEqual((await request(port, 'POST', '/shuffle')).status, 403, 'a request without the page header must be refused');
    const shuffled = await request(port, 'POST', '/shuffle', { 'X-Forge': '1' });
    assert.strictEqual(shuffled.status, 200);
    const after = JSON.parse((await request(port, 'GET', '/state.json')).body);
    assert.notStrictEqual(after.design.seed, 'start1');
    assert.strictEqual(after.design.seed, JSON.parse(shuffled.body).seed);
    assert.notStrictEqual(after.html, before.html);

    fs.writeFileSync(briefPath, JSON.stringify({ ...brief, design: { seed: 'locked' } }));
    await new Promise((r) => setTimeout(r, 900));
    const locked = await request(port, 'POST', '/shuffle', { 'X-Forge': '1' });
    assert.strictEqual(locked.status, 409);
    assert.match(JSON.parse(locked.body).error, /design\.seed/);
  } finally {
    server.close();
    fs.unwatchFile(brandPath);
    fs.unwatchFile(briefPath);
  }
});
