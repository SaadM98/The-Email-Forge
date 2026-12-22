'use strict';
// Looks: the whole visual identity of an email (palette, type, shape, mood), separate from its layout (components/variants.js).
//
// resolveLook() turns three inputs into the brand the components actually draw with:
//   brand  the site's real brand.json
//   look   brief.look: a name, or an object an agent wrote for the theme the user asked for, or nothing
//   seed   picks a mood when no look is given, so two emails from the same site do not share one
//
// Three regimes:
//   - a preset or a custom look    the look REPLACES the brand's palette and type ("make it look like a product launch", "Halloween party").
//                                  The brand's name, logo, links and postal address are always kept.
//   - a mood (or no look + a seed) the brand's own colours and fonts are KEPT; what changes is how they are used: shape, weight,
//                                  contrast, canvas, mood. Every email stays recognisably the company and still looks different.
//   - "classic" or no seed         the brand exactly as extracted, so plain builds are reproducible.
//
// Readability is not negotiable: whatever palette an agent writes, text colours are nudged until they meet WCAG contrast
// against what they sit on, and each nudge is reported.

const { mix, contrast, ensureContrast } = require('../scripts/extract/color');
const { isDark } = require('./util');
const { PRESETS, PRESET_NAMES } = require('./presets');
const { seeded } = require('./variants');

const HEX = /^#[0-9a-fA-F]{6}$/;
const GOOGLE_CSS = /^https:\/\/fonts\.googleapis\.com\//;
const GENERIC_FONT = /(serif|sans-serif|monospace)\s*$/i;

/** Style knobs. The classic values reproduce the original styling byte for byte. */
const CLASSIC_STYLE = Object.freeze({
  headCase: 'none', headWeight: 400, headTrack: -0.02, headScale: 1, labelCase: 'none', buttonCase: 'none', buttonWeight: 400, frame: 'open', ornament: '',
});

const STYLE_OPTIONS = {
  headCase: ['none', 'uppercase'],
  headWeight: [300, 400, 500, 600, 700, 800, 900],
  labelCase: ['none', 'uppercase'],
  buttonCase: ['none', 'uppercase'],
  buttonWeight: [400, 500, 600, 700],
  frame: ['open', 'card'],
};
const COLOR_KEYS = ['bg', 'page', 'ink', 'text', 'muted', 'panel', 'border', 'line', 'accent', 'buttonBg', 'buttonText', 'footerBg', 'footerText', 'footerMuted'];
const RADIUS_KEYS = ['card', 'image', 'button'];
const LOOK_KEYS = ['base', 'name', 'colors', 'fonts', 'radius', 'style', 'ornament', 'keepBrandAccent'];

// Moods: the brand's own colours and fonts, used differently.
const hasCustomFont = (brand) => Boolean(brand.fonts && brand.fonts.heading && brand.fonts.heading.family);
const accentOf = (brand) => brand.colors.accent || brand.colors.buttonBg || brand.colors.ink;

const MOODS = {
  soft: () => ({ radius: { card: 18, image: 28, button: 64 }, style: {}, hints: { eyebrow: 'pill', cards: 'filled', stats: 'tiles' } }),
  crisp: (brand) => ({
    radius: { card: 0, image: 0, button: 0 },
    style: hasCustomFont(brand) ? { headTrack: -0.03 } : { headWeight: 600, headTrack: -0.03 },
    hints: { cards: 'plain', stats: 'rule', hero: 'left', eyebrow: 'text' },
  }),
  paper: (brand) => ({
    radius: { card: 2, image: 2, button: 2 },
    style: { labelCase: 'uppercase', frame: 'card', headTrack: hasCustomFont(brand) ? -0.02 : -0.015 },
    colors: { page: brand.colors.panel },
    hints: { hero: 'left', eyebrow: 'text', steps: 'numerals', cards: 'plain', footer: 'plain', header: 'center' },
  }),
  tint: (brand) => ({
    radius: { card: 14, image: 22, button: 64 },
    style: {},
    colors: { bg: mix(brand.colors.panel, brand.colors.bg, 0.45), panel: brand.colors.bg, line: brand.colors.border },
    hints: { stats: 'panel', cards: 'filled', hero: 'center' },
  }),
  loud: (brand) => ({
    radius: { card: 10, image: 14, button: 10 },
    style: hasCustomFont(brand) ? { headTrack: -0.03, buttonWeight: 600, frame: 'card' } : { headWeight: 700, headTrack: -0.03, buttonWeight: 600, frame: 'card' },
    colors: { page: accentOf(brand) },
    hints: { hero: 'block', stats: 'tiles', closing: 'band', header: 'center' },
  }),
  inverse: (brand) => {
    const base = brand.colors;
    const bg = isDark(base.ink) ? base.ink : mix(base.ink, '#000000', 0.6);
    const ink = base.bg;
    const accent = accentOf(brand);
    const useAccent = contrast(accent, bg) >= 3;
    return {
      radius: {},
      style: {},
      colors: {
        bg, ink, text: mix(ink, bg, 0.2), muted: mix(ink, bg, 0.45), panel: mix(bg, ink, 0.1), border: mix(bg, ink, 0.2), line: mix(bg, ink, 0.14),
        accent: useAccent ? accent : ink, buttonBg: useAccent ? accent : ink, buttonText: useAccent ? base.bg : bg,
        footerBg: mix(bg, '#000000', 0.5), footerText: ink, footerMuted: mix(ink, bg, 0.45),
      },
      hints: { stats: 'tiles', cards: 'filled', offer: 'outline' },
    };
  },
};
const MOOD_NAMES = Object.keys(MOODS);

const KNOWN = ['classic', 'brand', 'random', ...MOOD_NAMES, ...PRESET_NAMES];

/** Problems with brief.look, as plain sentences. */
function validateLook(look) {
  if (look === undefined) return [];
  if (typeof look === 'string') return KNOWN.includes(look) ? [] : [`look "${look}" is not a known look. Use one of: ${KNOWN.join(', ')}, or write a look object.`];
  if (!look || typeof look !== 'object' || Array.isArray(look)) return ['look must be a name or an object.'];
  const errors = [];
  for (const key of Object.keys(look)) if (!LOOK_KEYS.includes(key)) errors.push(`look.${key} is not a look setting. Known: ${LOOK_KEYS.join(', ')}.`);
  if (look.base !== undefined && !KNOWN.includes(look.base)) errors.push(`look.base "${look.base}" is not a known look. Use one of: ${KNOWN.join(', ')}.`);
  for (const [key, value] of Object.entries(look.colors || {})) {
    if (!COLOR_KEYS.includes(key)) errors.push(`look.colors.${key} is not a colour role. Known: ${COLOR_KEYS.join(', ')}.`);
    else if (!HEX.test(value)) errors.push(`look.colors.${key} must be a 6-digit hex colour like #FF7A18.`);
  }
  const fonts = look.fonts || {};
  for (const key of Object.keys(fonts)) {
    if (!['heading', 'body', 'googleCss'].includes(key)) { errors.push(`look.fonts.${key} is not a font setting. Known: heading, body, googleCss.`); continue; }
    if (key === 'googleCss') { if (!GOOGLE_CSS.test(fonts.googleCss)) errors.push('look.fonts.googleCss must be a https://fonts.googleapis.com/ address.'); continue; }
    const font = fonts[key];
    if (!font || typeof font.fallback !== 'string' || !GENERIC_FONT.test(font.fallback.trim())) errors.push(`look.fonts.${key}.fallback is required and must end with serif, sans-serif or monospace. Gmail ignores web fonts, so the fallback has to look right alone.`);
    if (font && font.family !== undefined && !/^[A-Za-z0-9 ]{1,40}$/.test(font.family)) errors.push(`look.fonts.${key}.family may only contain letters, numbers and spaces.`);
  }
  for (const [key, value] of Object.entries(look.radius || {})) {
    if (!RADIUS_KEYS.includes(key)) errors.push(`look.radius.${key} is not a shape. Known: ${RADIUS_KEYS.join(', ')}.`);
    else if (!Number.isFinite(value) || value < 0 || value > 999) errors.push(`look.radius.${key} must be a number from 0 to 999.`);
  }
  for (const [key, value] of Object.entries(look.style || {})) {
    if (key === 'headTrack') { if (!Number.isFinite(value) || value < -0.06 || value > 0.2) errors.push('look.style.headTrack must be a number from -0.06 to 0.2 (em).'); continue; }
    if (key === 'headScale') { if (!Number.isFinite(value) || value < 0.6 || value > 1.3) errors.push('look.style.headScale must be a number from 0.6 to 1.3.'); continue; }
    if (key === 'ornament') continue;
    if (!STYLE_OPTIONS[key]) errors.push(`look.style.${key} is not a style setting. Known: headCase, headWeight, headTrack, headScale, labelCase, buttonCase, buttonWeight, frame.`);
    else if (!STYLE_OPTIONS[key].includes(value)) errors.push(`look.style.${key} must be one of: ${STYLE_OPTIONS[key].join(', ')}.`);
  }
  if (look.keepBrandAccent !== undefined && typeof look.keepBrandAccent !== 'boolean') errors.push('look.keepBrandAccent must be true or false.');
  if (look.ornament !== undefined && (typeof look.ornament !== 'string' || look.ornament.length > 8)) errors.push('look.ornament must be a short string such as an emoji or a symbol.');
  return errors;
}

/** Fill the roles an agent did not write from the few it did (bg, ink and an accent are enough). */
function derivePalette(core) {
  const bg = core.bg;
  const ink = core.ink;
  const dark = isDark(bg);
  const accent = core.accent || ink;
  const buttonBg = core.buttonBg || accent;
  const onButton = contrast('#FFFFFF', buttonBg) >= contrast(bg, buttonBg) ? '#FFFFFF' : bg;
  const footerBg = core.footerBg || (dark ? mix(bg, '#000000', 0.5) : ink);
  return {
    bg, ink, accent, buttonBg,
    text: mix(ink, bg, 0.22),
    muted: mix(ink, bg, 0.45),
    panel: mix(bg, ink, dark ? 0.1 : 0.05),
    border: mix(bg, ink, 0.2),
    line: mix(bg, ink, 0.14),
    buttonText: onButton,
    footerBg,
    footerText: contrast(bg, footerBg) >= 4.5 ? bg : ensureContrast(ink, footerBg, 7),
    footerMuted: mix(isDark(footerBg) ? '#FFFFFF' : '#000000', footerBg, 0.4),
  };
}

/** Make every text colour readable on what it sits on. Returns the fixed palette and a note for each change. */
function repairContrast(colors) {
  const notes = [];
  const out = { ...colors };
  const fix = (role, against, min, label) => {
    const fixed = ensureContrast(out[role], out[against], min);
    if (fixed !== out[role]) {
      notes.push({ level: 'warn', rule: 'contrast', message: `${label} (${out[role]}) was too hard to read on ${out[against]}, so it was adjusted to ${fixed}.` });
      out[role] = fixed;
    }
  };
  fix('ink', 'bg', 4.5, 'Heading colour');
  fix('text', 'bg', 4.5, 'Body text colour');
  fix('muted', 'bg', 3.5, 'Secondary text colour');
  fix('ink', 'panel', 4.5, 'Heading colour on panels');
  fix('text', 'panel', 4.5, 'Body text colour on panels');
  fix('buttonText', 'buttonBg', 4.5, 'Button label colour');
  fix('footerText', 'footerBg', 4.5, 'Footer text colour');
  fix('footerMuted', 'footerBg', 3.5, 'Footer secondary text colour');
  return { colors: out, notes };
}

function pickFrom(list, random) { return list[Math.floor(random() * list.length)]; }

/**
 * brand -> the brand the components draw with, plus style knobs, layout hints and notes.
 * Pure: same inputs, same output.
 */
function resolveLook({ brand, look, seed: rawSeed = null, pool = null }) {
  const seed = String(rawSeed) === 'classic' ? null : rawSeed;
  const random = seeded(`${seed === null ? 'forge' : seed}:look`);
  let spec = typeof look === 'string' ? { base: look } : { ...(look || {}) };
  if (look === undefined || look === null) spec = { base: seed === null || seed === undefined ? 'classic' : pickFrom(pool && pool.length ? pool : MOOD_NAMES, random) };
  if (spec.base === 'random') spec.base = pickFrom(PRESET_NAMES, random);
  const base = spec.base || 'classic';

  let colors = { ...brand.colors };
  let fonts = { ...(brand.fonts || {}) };
  let radius = { ...(brand.radius || {}) };
  let style = { ...CLASSIC_STYLE };
  let hints = {};
  let themed = false;

  if (PRESETS[base]) {
    const preset = PRESETS[base];
    themed = true;
    colors = { ...preset.colors };
    fonts = { ...preset.fonts };
    radius = { ...preset.radius };
    style = { ...style, ...preset.style };
    hints = { ...preset.hints };
    if (seed !== null && preset.accents && !(spec.colors && (spec.colors.accent || spec.colors.buttonBg))) {
      // The same theme in a different accent, so a second "Halloween" email is not a copy of the first.
      const accent = pickFrom(preset.accents, random);
      colors.accent = accent;
      colors.buttonBg = accent;
      colors.buttonText = contrast('#FFFFFF', accent) >= contrast('#111111', accent) ? '#FFFFFF' : '#111111';
    }
  } else if (MOODS[base]) {
    const mood = MOODS[base](brand);
    colors = { ...colors, ...(mood.colors || {}) };
    // Corner shapes are part of the brand, measured from its site. A mood the seed picked on its own may restyle colour, type and
    // layout, but it does not reshape the site's buttons, cards or images. A mood the brief asks for by name does.
    const pickedBySeed = look === undefined || look === null;
    radius = pickedBySeed ? { ...mood.radius, ...radius } : { ...radius, ...mood.radius };
    style = { ...style, ...mood.style };
    hints = { ...mood.hints };
  }

  const own = spec.colors || {};
  if (own.bg || own.ink) {
    // A new page or ink colour changes what everything else must be, so derive the dependents from it. Explicit roles still win.
    const core = { bg: own.bg || colors.bg, ink: own.ink || colors.ink, accent: own.accent, buttonBg: own.buttonBg, footerBg: own.footerBg };
    colors = { ...colors, ...derivePalette(core), ...own };
    themed = true;
  } else {
    colors = { ...colors, ...own };
    if (own.accent && !own.buttonBg) colors.buttonBg = own.accent;
    if (Object.keys(own).length) themed = true;
  }
  if (spec.fonts) {
    fonts = { ...fonts, ...spec.fonts };
    themed = true;
  }
  if (spec.radius) radius = { ...radius, ...spec.radius };
  if (spec.style) style = { ...style, ...spec.style };
  if (spec.ornament !== undefined) style.ornament = spec.ornament;
  // A look's layout leanings are soft: with a seed each one holds about two times in three, so the theme stays recognisable
  // while the layout still differs from email to email. Without a seed they all hold, which keeps plain builds reproducible.
  if (seed !== null) hints = Object.fromEntries(Object.entries(hints).filter(() => random() < 0.66));

  // A look borrowed from another site ("like Stripe") keeps the sender's own button colour: the feel comes from the reference,
  // the brand stays the sender's. An accent written in the look itself still wins.
  if (spec.keepBrandAccent && brand.colors && brand.colors.buttonBg && !own.accent && !own.buttonBg) {
    colors = { ...colors, accent: brand.colors.accent || brand.colors.buttonBg, buttonBg: brand.colors.buttonBg, buttonText: brand.colors.buttonText || colors.buttonText };
  }

  // The same defaults the theme applies, filled in first so every role exists before contrast is checked.
  colors = { buttonBg: colors.ink, buttonText: colors.bg, footerBg: '#000000', footerText: colors.bg, footerMuted: colors.muted, ...colors };
  if (!colors.accent) colors.accent = colors.buttonBg;

  // The brand exactly as extracted is never touched. Anything else (a mood, preset or custom palette) has to be readable.
  const repaired = themed || (MOODS[base] && MOODS[base](brand).colors) ? repairContrast(colors) : { colors, notes: [] };
  const effective = { ...brand, colors: repaired.colors, fonts, radius };
  return { brand: effective, style, hints, notes: repaired.notes, name: spec.name || base, base, themed };
}

/**
 * A theme named in the request ("a Halloween party", "dark and moody", "like Apple") as a preset name, or null. Used only when the
 * brief sets no look, so the brand stays recognisable unless the person asked for a feel. Order matters: the first match wins.
 */
const THEME_WORDS = [
  // Named design languages first, so a style the user names beats a general feel word in the same request.
  ['fintech', /\b(stripe|fintech|bank.grade|financial services)\b/],
  ['mono', /\b(vercel|resend|monochrome|black.and.white|mono.?chrome)\b/],
  ['notebook', /\b(notion|docs.style|notebook style|wiki style)\b/],
  ['warm', /\b(cozy|lovable|warm and (friendly|human|inviting)|human and warm)\b/],
  ['spooky', /\b(hallo?ween|spooky|haunt|ghost|scary|witch|zombie|trick.or.treat)/],
  ['festive', /\b(christmas|xmas|holiday|festive|winter|new year|hanukkah|santa|snow|seasonal greetings)/],
  ['party', /\b(birthday|party|circus|carnival|clown|confetti|celebrat|fiesta|kids?)\b/],
  ['luxe', /\b(luxur|premium|exclusive|gold|black.tie|couture|bespoke|high.end)/],
  ['tech', /\b(neon|cyber|hacker|developer|terminal|futur|sci.?fi|gaming)/],
  ['retro', /\b(retro|vintage|nostalg|70s|80s|90s|throwback|old.school)/],
  ['nature', /\b(organic|wellness|botanical|garden|eco\b|sustainab|earthy|natural|green)/],
  ['pastel', /\b(pastel|dreamy|soft and|gentle|baby|cute)/],
  ['editorial', /\b(editorial|magazine|longform|essay|journal)/],
  ['midnight', /\b(dark|midnight|moody|noir|night)/],
  ['bold', /\b(bold|loud|punchy|brutal|high.energy)/],
  ['product', /\b(minimal|clean|apple|sleek|simple and|quiet)/],
];
function detectTheme(text) {
  const t = String(text || '').toLowerCase();
  const hit = THEME_WORDS.find(([, re]) => re.test(t));
  return hit ? hit[0] : null;
}

module.exports = { detectTheme, resolveLook, validateLook, derivePalette, repairContrast, CLASSIC_STYLE, MOOD_NAMES, PRESET_NAMES, KNOWN, PRESETS };
