'use strict';
// Design variants. The brand (colours, fonts, shapes) stays fixed, so every email still looks like the brand. What changes
// between emails is the layout language: how the hero is set, whether stats sit on a panel or between rules, how steps are
// numbered, how the email closes, how tight the spacing is.
//
// A design is a small object. It is picked from a seed, so the same seed always gives the same design (edit a brief
// without the layout shuffling under you) and a new seed gives a different one. Anything in brief.design overrides the pick.

const OPTIONS = {
  header: ['split', 'center'],
  hero: ['center', 'left', 'panel', 'block'],
  eyebrow: ['pill', 'text'],
  stats: ['panel', 'rule', 'tiles', 'strip'],
  steps: ['circles', 'numerals', 'rule'],
  cards: ['filled', 'plain'],
  offer: ['ink', 'panel', 'outline'],
  closing: ['center', 'panel', 'band'],
  signoff: ['plain', 'panel'],
  footer: ['card', 'plain'],
  density: [0.8, 1, 1.2],
  scale: [0.9, 1, 1.1],
  // Added after the original options, so a seed that gave one design before still gives the same one.
  details: ['stub', 'rows', 'big'],
  columns: ['rule', 'card', 'number'],
  faq: ['lines', 'q', 'card'],
  checklist: ['tick', 'dot', 'number'],
  links: ['arrows', 'numbered', 'plain'],
  compare: ['panel', 'split'],
  gallery: ['plain', 'card'],
};

/**
 * Values an archetype (components/archetypes.js) or a brief can set but the random seeded pick never chooses. Keeping them out of
 * OPTIONS means a seed that gave one design before still gives the same design.
 */
const EXTRA = {
  steps: ['rail'],
  cards: ['topbar'],
  closing: ['left'],
  quote: ['panel', 'rule', 'big'],
};
const allowed = (key) => [...(OPTIONS[key] || []), ...(EXTRA[key] || [])];

/** The look every email had before variants existed. Used when no seed is given, so builds are reproducible by default in code. */
const CLASSIC = Object.freeze({
  seed: 'classic', header: 'split', hero: 'center', eyebrow: 'pill', offer: 'ink', stats: 'panel', steps: 'circles', cards: 'filled', closing: 'center', signoff: 'plain', footer: 'card', density: 1, scale: 1,
  details: 'stub', columns: 'rule', faq: 'lines', checklist: 'tick', links: 'arrows', compare: 'panel',
});

/** Small, fast, well-distributed seeded random numbers (mulberry32) from any string or number. */
function seeded(seed) {
  let h = 1779033703 ^ String(seed).length;
  for (const ch of String(seed)) { h = Math.imul(h ^ ch.charCodeAt(0), 3432918353); h = (h << 13) | (h >>> 19); }
  let a = h >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** A short readable seed such as "k7m2x9". */
const newSeed = () => Math.random().toString(36).slice(2, 8).padEnd(6, '0');

/**
 * The design for one email.
 *   seed      explicit seed, or null. With no seed anywhere the classic design is used.
 *   overrides brief.design, whose keys win over the seeded pick.
 */
function resolveDesign({ seed = null, overrides = {} } = {}) {
  const chosen = overrides.seed !== undefined && overrides.seed !== null && overrides.seed !== '' ? overrides.seed : seed;
  let base;
  if (chosen === null || chosen === undefined || String(chosen) === 'classic') {
    base = { ...CLASSIC };
  } else {
    const random = seeded(chosen);
    base = { seed: String(chosen) };
    for (const [key, values] of Object.entries(OPTIONS)) base[key] = values[Math.floor(random() * values.length)];
  }
  // Two tinted panels back to back look heavy, so a seeded pick avoids them. Explicit overrides are never changed.
  if (base.hero === 'panel' && base.stats === 'panel') base.stats = 'rule';
  if (base.signoff === 'panel' && base.closing === 'panel') base.signoff = 'plain';
  const design = { ...base };
  for (const key of new Set([...Object.keys(OPTIONS), ...Object.keys(EXTRA)])) if (overrides[key] !== undefined) design[key] = overrides[key];
  return design;
}

/** Problems with a brief.design object, as plain sentences. */
function validateDesign(design) {
  if (design === undefined) return [];
  if (!design || typeof design !== 'object' || Array.isArray(design)) return ['design must be an object, for example { "seed": "k7m2x9" }.'];
  const errors = [];
  for (const [key, value] of Object.entries(design)) {
    if (key === 'seed') {
      if (!['string', 'number'].includes(typeof value) || String(value).trim() === '') errors.push('design.seed must be a non-empty string or number.');
      continue;
    }
    if (allowed(key).length === 0) errors.push(`design.${key} is not a design setting. Known: seed, ${[...new Set([...Object.keys(OPTIONS), ...Object.keys(EXTRA)])].join(', ')}.`);
    else if (!allowed(key).includes(value)) errors.push(`design.${key} must be one of: ${allowed(key).join(', ')}.`);
  }
  return errors;
}

/** Scales the top spacing of every section row. At density 1 the html is returned untouched. */
function applyDensity(html, density) {
  if (!density || density === 1) return html;
  return html.replace(/(<td class="px"[^>]*style="padding:)(\d+)px/g, (_m, head, top) => `${head}${Math.round(Number(top) * density)}px`);
}

module.exports = { applyDensity, OPTIONS, CLASSIC, resolveDesign, validateDesign, newSeed, seeded };
