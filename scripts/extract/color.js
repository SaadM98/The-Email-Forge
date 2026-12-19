'use strict';
// Colour helpers for brand extraction. Everything works in #RRGGBB.

const { luminance } = require('../../components/util');

/** Parse rgb(), rgba(), #rgb or #rrggbb into {r,g,b,a}. Returns null for anything else, including "transparent". */
function parse(value) {
  if (!value || typeof value !== 'string') return null;
  const v = value.trim().toLowerCase();
  let m = v.match(/^rgba?\(\s*(\d+)[\s,]+(\d+)[\s,]+(\d+)(?:[\s,/]+([\d.]+%?))?\s*\)$/);
  if (m) {
    const a = m[4] === undefined ? 1 : m[4].endsWith('%') ? parseFloat(m[4]) / 100 : parseFloat(m[4]);
    return { r: +m[1], g: +m[2], b: +m[3], a };
  }
  m = v.match(/^#([0-9a-f]{3})$/);
  if (m) return { r: parseInt(m[1][0] + m[1][0], 16), g: parseInt(m[1][1] + m[1][1], 16), b: parseInt(m[1][2] + m[1][2], 16), a: 1 };
  m = v.match(/^#([0-9a-f]{6})$/);
  if (m) return { r: parseInt(m[1].slice(0, 2), 16), g: parseInt(m[1].slice(2, 4), 16), b: parseInt(m[1].slice(4, 6), 16), a: 1 };
  return null;
}

const hex2 = (n) => Math.max(0, Math.min(255, Math.round(n))).toString(16).padStart(2, '0');

/** Any CSS colour string to uppercase #RRGGBB, or null. Colours that are mostly transparent return null. */
function toHex(value, minAlpha = 0.5) {
  const c = parse(value);
  if (!c || c.a < minAlpha) return null;
  return `#${hex2(c.r)}${hex2(c.g)}${hex2(c.b)}`.toUpperCase();
}

const channels = (hex) => [parseInt(hex.slice(1, 3), 16), parseInt(hex.slice(3, 5), 16), parseInt(hex.slice(5, 7), 16)];

/** Mix two hex colours. t = 0 returns a, t = 1 returns b. */
function mix(a, b, t) {
  const [ar, ag, ab] = channels(a);
  const [br, bg, bb] = channels(b);
  return `#${hex2(ar + (br - ar) * t)}${hex2(ag + (bg - ag) * t)}${hex2(ab + (bb - ab) * t)}`.toUpperCase();
}

/** WCAG contrast ratio, 1 to 21. */
function contrast(a, b) {
  const [hi, lo] = [luminance(a), luminance(b)].sort((x, y) => y - x);
  return (hi + 0.05) / (lo + 0.05);
}

/** Straight-line distance in RGB, 0 to about 441. Good enough to tell "same colour" from "different colour". */
function distance(a, b) {
  const [ar, ag, ab] = channels(a);
  const [br, bg, bb] = channels(b);
  return Math.hypot(ar - br, ag - bg, ab - bb);
}

/** 0 for greys, up to 1 for pure colours. */
function saturation(hex) {
  const [r, g, b] = channels(hex);
  const max = Math.max(r, g, b);
  return max === 0 ? 0 : (max - Math.min(r, g, b)) / max;
}

/** Nudge a text colour toward black or white until it reads on the background. */
function ensureContrast(fg, bg, min) {
  if (contrast(fg, bg) >= min) return fg;
  const target = luminance(bg) > 0.4 ? '#000000' : '#FFFFFF';
  let out = fg;
  for (let t = 0.1; t <= 1.001; t += 0.1) {
    out = mix(fg, target, t);
    if (contrast(out, bg) >= min) return out;
  }
  return out;
}

module.exports = { parse, toHex, mix, contrast, distance, saturation, ensureContrast };
