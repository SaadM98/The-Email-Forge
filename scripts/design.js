'use strict';
// The design brief. Run this BEFORE writing a brief.json: tell it what the email is for and it says which composition suits it,
// which look and sections to reach for, and which sections to avoid, so the email is built for its purpose instead of from the
// same sections every time.
//
//   node scripts/design.js "invite customers to a tasting evening" [--brand brand.json] [--brief brief.json] [--seed k7m2x9] [--json]
//
// With --brief it routes using the blocks already written. Without one it assumes every section is available.
// With --brand it also says how the site's own design (its colours, shapes and type) carries through.

const fs = require('fs');
const path = require('path');
const { ARCHETYPES, CATEGORIES, GENERAL_MENU, resolveArchetype, routeIntent } = require('../components/archetypes');
const { detectTheme } = require('../components/looks');
const { seeded, newSeed } = require('../components/variants');
const { BLOCK_TYPES } = require('../components/blocks');
const history = require('./history');

const flag = (args, name) => { const i = args.indexOf(name); return i === -1 ? null : args[i + 1]; };

/** Every section type, as if the email had them all, so routing is not limited by a brief that does not exist yet. */
const sample = { title: 'x', value: 'x', label: 'x', body: 'x' };
const everySection = () => BLOCK_TYPES.map((type) => ({ type, title: 'x', label: 'x', items: [sample, sample, sample], note: 'x' }));

/** What the site's own design means for the email, in words, from brand.json. Only what was measured is described. */
function describeBrand(brand) {
  const out = [];
  const r = (brand.radius || {}).button;
  if (r !== undefined) out.push(r >= 40 ? 'Its buttons are pills, so every button in the email is a pill.' : r <= 4 ? 'Its buttons are square-cornered, so the email stays sharp and architectural.' : 'Its buttons are gently rounded.');
  const heading = ((brand.fonts || {}).heading || {}).family;
  const body = ((brand.fonts || {}).body || {}).family;
  if (heading) out.push(`Headings use ${heading}${body && body !== heading ? `, body text ${body}` : ''}. Clients that block web fonts fall back, so check the fallback.`);
  const c = brand.colors || {};
  if (c.bg && c.ink) out.push(`Colours come from the site (page ${c.bg}, ink ${c.ink}${c.accent ? `, accent ${c.accent}` : ''}). A mood changes how they are used, never which brand they belong to.`);
  return out;
}

function design(args) {
  const intent = args.find((a, i) => !a.startsWith('--') && (i === 0 || !args[i - 1].startsWith('--'))) || '';
  const briefPath = flag(args, '--brief');
  const brandPath = flag(args, '--brand');
  const brief = briefPath ? JSON.parse(fs.readFileSync(path.resolve(briefPath), 'utf8')) : null;
  const blocks = brief ? brief.blocks : everySection();
  const avoid = briefPath ? history.recentArchetypes(briefPath) : [];
  const seed = flag(args, '--seed') || newSeed();
  const text = [intent, brief && brief.intent].filter(Boolean).join(' ');
  const routed = routeIntent({ intent: text, blocks, random: seeded(`${seed}:archetype`), avoid, anyBlocks: !brief });
  const chosen = resolveArchetype({ intent: text, blocks, seed, avoid, anyBlocks: !brief });
  const def = ARCHETYPES[chosen.name];
  const category = CATEGORIES.find((c) => c.id === routed.category);
  const theme = detectTheme(text);
  return {
    intent, seed,
    category: routed.category,
    archetype: { name: chosen.name, label: def.label, summary: def.summary, bestFor: def.best },
    alsoSuited: routed.pool.filter((n) => n !== chosen.name),
    avoidingRecent: avoid,
    look: theme ? { suggest: theme, why: 'the request names a feel' } : { suggest: null, why: "no theme was named, so the site's own design carries it" },
    moods: def.moods,
    sections: { recipe: def.recipe, use: category ? category.use : GENERAL_MENU.use, avoid: category ? category.avoid : GENERAL_MENU.avoid },
    brand: brandPath ? describeBrand(JSON.parse(fs.readFileSync(path.resolve(brandPath), 'utf8'))) : [],
  };
}

// Which compositions read better with a photo, and where it goes. The rest are text-led and stay that way.
const IMAGERY = {
  announcement: 'Give the hero a photo: "src": "@site-image" (or "@stock:<what it shows>") on the hero block. A media block lower down can carry a second one.',
  editorial: 'Give the hero a photo ("src": "@site-image") and use one media block for a second, so the page is not all text.',
  showcase: 'Give the hero a photo ("src": "@site-image") and put a photo on each feature (media blocks, "@site-image:2", "@stock:...").',
  split: 'Use one photo beside or under the lead ("src": "@site-image" on the hero), then keep the rest type.',
  invitation: 'A single photo under the headline ("@site-image" or "@stock:<the venue or the theme>") makes an invitation feel real.',
  poster: 'Photo optional. If the site has a strong one, set it on the hero; otherwise let the type carry it.',
  sequence: 'One photo on the hero is enough. The steps do the rest.',
  statlead: 'No photo: the numbers are the visual.',
  letter: 'No photo. A letter is words.',
  note: 'No photo. A note is words.',
  notice: 'No photo. A receipt, code or confirmation is read, not looked at.',
  component: 'No photo unless the component is a product shot.',
  digest: 'A small photo on one or two items (media blocks) at most.',
  postcard: 'The photo is the email. Use "image" or "media" first.',
};

function format(d) {
  const lines = [
    `Intent: ${d.intent || '(none given)'}`,
    `Reads as: ${d.category}`,
    '',
    `Composition: ${d.archetype.label} (${d.archetype.name}). ${d.archetype.summary}`,
    `  Best for: ${d.archetype.bestFor}`,
    d.alsoSuited.length ? `  Also suited: ${d.alsoSuited.join(', ')}` : null,
    d.avoidingRecent.length ? `  Steering away from your last emails: ${d.avoidingRecent.join(', ')}` : null,
    '',
    `Look: ${d.look.suggest ? `set "look": "${d.look.suggest}" (${d.look.why})` : `leave "look" unset (${d.look.why}). Moods that suit this composition: ${d.moods.join(', ')}.`}`,
    '',
    'Sections to write:',
    ...d.sections.recipe.map((r) => `  - ${r}`),
    `  Reach for: ${d.sections.use}`,
    `  Leave out: ${d.sections.avoid}`,
    `  Photos: ${IMAGERY[d.archetype.name] || 'Use one photo on the hero if it helps; skip it if the email is mostly words.'}`,
    ...(d.brand.length ? ['', 'From the site:', ...d.brand.map((b) => `  - ${b}`)] : []),
    '',
    `Next: add "intent" and "archetype": "${d.archetype.name}" to brief.json, write the sections above, then build with --seed ${d.seed}.`,
  ];
  return `${lines.filter((l) => l !== null).join('\n')}\n`;
}

module.exports = { design, format, describeBrand };

if (require.main === module) {
  const args = process.argv.slice(2);
  if (args.length === 0 || args.includes('--help')) {
    process.stderr.write('Usage: node scripts/design.js "<what the email is for>" [--brand brand.json] [--brief brief.json] [--seed <text>] [--json]\n');
    process.exit(2);
  }
  const result = design(args);
  process.stdout.write(args.includes('--json') ? `${JSON.stringify(result, null, 2)}\n` : format(result));
}
