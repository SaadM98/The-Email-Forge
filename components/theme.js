'use strict';
// Turns a brand.json into the tokens the components draw with.

function stack(font, fallback) {
  return font && font.family ? `'${font.family}',${font.fallback || fallback}` : (font && font.fallback) || fallback;
}

const SERIF_FALLBACK = "Georgia,'Times New Roman',serif";
const SANS_FALLBACK = "-apple-system,BlinkMacSystemFont,'Helvetica Neue',Arial,sans-serif";

const { CLASSIC } = require('./variants');
const { CLASSIC_STYLE } = require('./looks');
const { CLASSIC_FRAME } = require('./archetypes');

function createTheme(brand, campaign, design = CLASSIC, style = CLASSIC_STYLE, frame = CLASSIC_FRAME) {
  const colors = brand.colors;
  const fonts = brand.fonts || {};
  const radius = Object.assign({ card: 8, image: 16, button: 64 }, brand.radius);
  return {
    brand,
    campaign,
    D: design,
    S: style,
    A: frame,
    state: { section: 0 },
    C: Object.assign(
      { buttonBg: colors.ink, buttonText: colors.bg, footerBg: '#000000', footerText: colors.bg, footerMuted: colors.muted },
      colors,
    ),
    SERIF: stack(fonts.heading, SERIF_FALLBACK),
    SANS: stack(fonts.body, SANS_FALLBACK),
    R: radius,
  };
}

module.exports = { createTheme };
