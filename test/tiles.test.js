'use strict';
// Side-by-side cards must be the same height, keep a gap, and a colour band must not clip the header above it.
// These were found by looking at renders, so they are pinned here as structure: what the markup has to look like.
const test = require('node:test');
const assert = require('node:assert');
const fs = require('fs');
const path = require('path');

const { buildEmail } = require('../scripts/build');

const PINE = path.join(__dirname, '..', 'examples', 'pine-tea');
const read = (rel) => JSON.parse(fs.readFileSync(path.join(PINE, rel), 'utf8'));
const brand = read('brand.json');
const build = (rel, seed) => buildEmail(brand, { ...read(rel), design: { seed } }, { history: false }).html;

test('stat tiles are cells with their own background, so every tile in a row is as tall as the tallest', () => {
  const html = build('looks/launch.brief.json', 'gal9');
  const tiles = html.match(/<td class="tile"[^>]*>/g) || [];
  assert.ok(tiles.length >= 3, 'the example has three stat tiles');
  for (const cell of tiles) assert.match(cell, /bgcolor="#[0-9A-Fa-f]{6}"/, 'each tile paints its own background');
});

test('tiles and their gaps add up to 100% so the browser cannot squeeze a gap to nothing', () => {
  const html = build('looks/launch.brief.json', 'gal9');
  const row = html.match(/<tr>(<td class="tile"[\s\S]*?)<\/tr>/);
  assert.ok(row, 'found a row of tiles');
  const widths = [...row[1].matchAll(/<td class="(?:tile|gap)" width="([\d.]+)%"/g)].map((m) => Number(m[1]));
  assert.ok(widths.length >= 5, 'three tiles and two gaps');
  const total = widths.reduce((a, b) => a + b, 0);
  assert.ok(total > 99.9 && total <= 100.05, `widths add up to 100%, got ${total}`);
});

test('compare cards are cells with a background, a gap between them, and stack on a phone', () => {
  const html = build('intents/results.brief.json', 'gal5');
  assert.match(html, /<td class="tile" width="49%"[^>]*bgcolor=/);
  assert.match(html, /<td class="gap" width="2%"/);
  assert.match(html, /\.tile\{display:block!important/);
  assert.match(html, /\.gap\{display:block!important/);
});

test('a colour band under a light header gets a spacer so the logo is not clipped', () => {
  const html = build('intents/sale.brief.json', 'gal3');
  assert.match(html, /height:24px;line-height:24px;font-size:1px;">&nbsp;<\/td><\/tr>\s*<tr><td class="px hero"[^>]*bgcolor=/);
});

test('a block hero never takes the colour of the canvas around its card', () => {
  const html = build('intents/sale.brief.json', 'gal3');
  const canvas = html.match(/<body[^>]*background-color:(#[0-9A-Fa-f]{6})/)[1].toLowerCase();
  const hero = html.match(/<td class="px hero"[^>]*bgcolor="(#[0-9A-Fa-f]{6})"/)[1].toLowerCase();
  assert.notStrictEqual(hero, canvas, 'the hero band is a different shade from the canvas');
});

test('the facts strip is a dark band of equal cells with thin dividers, followed by a spacer row', () => {
  const brief = { ...read('looks/launch.brief.json'), design: { seed: 'strip1', stats: 'strip' } };
  const html = buildEmail(brand, brief, { history: false }).html;
  const cells = html.match(/<td class="tile"[^>]*border-left:1px solid/g) || [];
  assert.strictEqual(cells.length, 2, 'dividers sit between the three figures, not before the first');
  assert.match(html, /font-size:11px;line-height:16px;letter-spacing:1\.4px;text-transform:uppercase/, 'labels are small uppercase text');
  assert.match(html, /<\/table><\/td><\/tr>\s*<tr><td style="height:24px;line-height:24px;font-size:1px;">&nbsp;<\/td><\/tr>/, 'a real spacer row follows the strip');
});
