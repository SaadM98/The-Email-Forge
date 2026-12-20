'use strict';
// "Make it look like Stripe": turn a site that was measured with scripts/extract-brand.js into a look.
//
// The look borrows the reference's FEEL: its page and ink colours, panels and borders, corner sizes, headline weight and letter
// spacing, and its font when that font is one an email can load. It never borrows the reference's name, logo, words, links or images,
// and by default it keeps the sender's own button colour ("keepBrandAccent"), so the email is the sender's brand dressed in the
// reference's restraint. Pass accent: 'reference' for "exactly like it", which also takes the reference's button colour.

const { validateLook } = require('./looks');

const NEUTRALS = ['bg', 'ink', 'text', 'muted', 'panel', 'border', 'line'];
const ACCENTS = ['accent', 'buttonBg', 'buttonText'];
const FONT_NAME = /^[A-Za-z0-9 ]{1,40}$/;

const hostOf = (reference) => {
  try { return new URL(reference.url).hostname.replace(/^www\./, ''); } catch (e) { return String(reference.name || 'reference'); }
};

/**
 * Returns { look, notes }. look is a valid look object for brief.look. notes say what was borrowed and what could not be,
 * so the agent can tell the user plainly. Throws if the reference has no usable colours (nothing was measured).
 */
function lookFromBrand(reference, { accent = 'keep', name } = {}) {
  const found = (reference && reference.colors) || {};
  if (!found.bg || !found.ink) throw new Error('The reference site gave no page or text colour to borrow. Pick a preset look instead (see references/looks.md).');

  const colors = {};
  for (const key of NEUTRALS) if (found[key]) colors[key] = found[key];
  if (accent === 'reference') for (const key of ACCENTS) if (found[key]) colors[key] = found[key];

  const look = { name: name || `like ${hostOf(reference)}`, colors };
  const notes = [];
  if (accent !== 'reference') {
    look.keepBrandAccent = true;
    notes.push({ level: 'info', message: "The sender's own button colour is kept. Use accent: 'reference' to take the reference's too." });
  }

  const fonts = reference.fonts || {};
  const family = (fonts.heading || {}).family;
  const fallback = (fonts.heading || {}).fallback;
  if (family && FONT_NAME.test(family) && fonts.googleCss) {
    const bodyFamily = (fonts.body || {}).family;
    look.fonts = {
      googleCss: fonts.googleCss,
      heading: { family, fallback },
      body: { family: bodyFamily && FONT_NAME.test(bodyFamily) ? bodyFamily : family, fallback: (fonts.body || {}).fallback || fallback },
    };
    notes.push({ level: 'info', message: `Headline font ${family} is loaded in Apple Mail and iOS Mail; Gmail and Outlook show the fallback.` });
  } else if (family) {
    if (fallback) look.fonts = { heading: { fallback }, body: { fallback: (fonts.body || {}).fallback || fallback } };
    notes.push({ level: 'warn', message: `The reference's font (${family}) cannot be loaded in an email, so the email uses a system font. The shape and weight carry over; the typeface does not.` });
  }

  if (reference.radius) look.radius = { card: reference.radius.card, image: reference.radius.image, button: reference.radius.button };
  if (reference.type) look.style = { headWeight: reference.type.headWeight, headTrack: reference.type.headTrack };
  else notes.push({ level: 'warn', message: 'The headline weight and letter spacing could not be measured, so the headline style is the default.' });

  const errors = validateLook(look);
  if (errors.length) throw new Error(`The measured look is not valid: ${errors.join(' ')}`);
  return { look, notes };
}

module.exports = { lookFromBrand };
