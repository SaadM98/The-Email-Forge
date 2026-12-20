'use strict';
// Hero compositions. The classic hero (centred, left, on a panel, on a colour block) lives in blocks.js. These are the
// openings an archetype can choose instead: a personal letter, a magazine headline, an edge-to-edge banner, a giant number,
// a two-column split, a framed invitation and a poster. Same fields, a different way of opening the email.

const { esc, text } = require('./util');
const P = require('./primitives');
const { bleed, ruleRow } = require('./frames');
const { mix, contrast } = require('../scripts/extract/color');

function h1(theme, value, size, { color, align = 'left', margin = '22px 0 0 0', cls = 'h1' } = {}) {
  const { C, SERIF, S } = theme;
  return `<h1 class="${cls}" style="margin:${margin};font-family:${SERIF};font-weight:${S.headWeight};font-size:${size}px;line-height:${size + 6}px;${P.hx(theme, size, `-${(size * 0.02).toFixed(2)}`, true)}text-align:${align};color:${color || C.ink};">${text(theme, value)}</h1>`;
}

function lead(theme, value, { size = 16, line = 24, color, align = 'left', max = 480, top = 20 } = {}) {
  const side = align === 'center' ? 'auto' : '0';
  return `<p style="margin:${top}px ${side} 0 ${side};max-width:${max}px;font-family:${theme.SANS};font-size:${size}px;line-height:${line}px;text-align:${align};color:${color || theme.C.text};">${text(theme, value)}</p>`;
}

const note = (theme, b, color, align = 'left') => (b.note
  ? `<p style="margin:20px 0 0 0;font-family:${theme.SANS};font-size:14px;line-height:21px;text-align:${align};color:${color || theme.C.muted};">${text(theme, b.note)}</p>`
  : '');

/** A small uppercase line above the headline. */
function kicker(theme, value, { color, align = 'left', top = 0 } = {}) {
  if (!value) return '';
  const { C, SANS, S } = theme;
  const shown = S.ornament ? `${S.ornament}\u2002${value}` : value;
  return `<p style="margin:${top}px 0 0 0;font-family:${SANS};font-size:13px;line-height:18px;font-weight:600;letter-spacing:1.4px;text-transform:uppercase;text-align:${align};color:${color || C.muted};">${esc(shown)}</p>`;
}

/** A button row inside its own full-width cell, so a left-aligned row cannot float beside the text that follows it. */
const buttons = (theme, resolve, b, { inverse = false, align = 'left', secondary = true } = {}) => `<table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0"><tr><td align="${align}">${P.buttonRow(theme, resolve, secondary ? b.secondary : null, b.primary, inverse, align)}</td></tr></table>`;

const readable = (fg, bg, ratio = 3) => contrast(fg, bg) >= ratio;
/** The accent when it reads on this background, otherwise the ink. */
const accentOn = (theme, bg) => (theme.C.accent && readable(theme.C.accent, bg, 4.5) ? theme.C.accent : theme.C.ink);

/** A personal letter: a modest headline, a lead paragraph, one quiet button. No pill, no banner. */
function letter(theme, resolve, b) {
  const size = Math.round(30 * theme.D.scale * theme.S.headScale);
  return `<tr><td class="px hero" style="padding:48px 24px 0 24px;">
  ${kicker(theme, b.eyebrow)}
  ${h1(theme, b.title, size, { margin: b.eyebrow ? '14px 0 0 0' : '0' })}
  ${lead(theme, b.sub, { size: 17, line: 28, max: 520 })}
  ${P.gap(28)}
  ${buttons(theme, resolve, b)}
  ${note(theme, b)}
</td></tr>`;
}

/** A magazine opening: a large left-aligned headline and a generous lead. */
function editorial(theme, resolve, b) {
  const size = Math.round(46 * theme.D.scale * theme.S.headScale);
  return `<tr><td class="px hero" style="padding:48px 24px 0 24px;">
  ${kicker(theme, b.eyebrow, { color: accentOn(theme, theme.C.bg) })}
  ${h1(theme, b.title, size, { margin: b.eyebrow ? '16px 0 0 0' : '0' })}
  ${lead(theme, b.sub, { size: 19, line: 30, max: 520, top: 22 })}
  ${P.gap(32)}
  ${buttons(theme, resolve, b)}
  ${note(theme, b)}
</td></tr>`;
}

/** One very large centred headline, one sentence, one button, a lot of space. */
function poster(theme, resolve, b) {
  const size = Math.round(62 * theme.D.scale * theme.S.headScale);
  return `<tr><td class="px hero" align="center" style="padding:72px 24px 0 24px;text-align:center;">
  ${kicker(theme, b.eyebrow, { align: 'center' })}
  ${h1(theme, b.title, size, { align: 'center', margin: b.eyebrow ? '22px 0 0 0' : '0' })}
  ${lead(theme, b.sub, { size: 18, line: 28, align: 'center', max: 400, top: 24 })}
  ${P.gap(40)}
  ${P.buttonRow(theme, resolve, b.secondary, b.primary)}
  ${note(theme, b, undefined, 'center')}
</td></tr>`;
}

/** The headline set inside a full-width colour band, edge to edge. */
function banner(theme, resolve, b) {
  const { C, A } = theme;
  const wanted = C.accent && C.accent !== C.ink && readable(P.onColor(C.accent), C.accent, 4.5) ? C.accent : C.ink;
  // In a card frame whose canvas is the same colour as the band (the "loud" look), the band would melt into the canvas and the
  // card would look cut off. Use a deeper shade of it.
  const sameAsCanvas = theme.S.frame === 'card' && C.page && String(C.page).toLowerCase() === String(wanted).toLowerCase();
  const band = sameAsCanvas ? mix(wanted, '#000000', 0.22) : wanted;
  const on = P.onColor(band);
  const align = A.align === 'center' ? 'center' : 'left';
  const bt = { ...theme, C: { ...C, bg: on, ink: band, ghostBg: band, ghostFg: on } };
  const size = Math.round(48 * theme.D.scale * theme.S.headScale);
  return bleed(band, `<tr><td class="px hero" align="${align}" bgcolor="${band}" style="background-color:${band};padding:56px 24px 60px 24px;text-align:${align};">
  ${b.eyebrow ? P.pill(theme, b.eyebrow, mix(band, on, 0.18), { ornament: true, fg: on }) : ''}
  ${h1(theme, b.title, size, { color: on, align, margin: '22px 0 0 0' })}
  ${lead(theme, b.sub, { size: 17, line: 26, color: on, align, max: 460 })}
  ${P.gap(32)}
  ${buttons(bt, resolve, b, { inverse: true, align })}
  ${note(theme, b, on, align)}
</td></tr>`);
}

/** Opens on one huge number. The archetype hoists the stat out of the stats block, so no new brief field is needed. */
function stat(theme, resolve, b) {
  if (!b._stat) return editorial(theme, resolve, b);
  const { C, SERIF, SANS, S } = theme;
  const size = Math.round(88 * theme.D.scale);
  return `<tr><td class="px hero" style="padding:56px 24px 0 24px;">
  ${kicker(theme, b.eyebrow)}
  <p class="fig" style="margin:${b.eyebrow ? 18 : 0}px 0 0 0;font-family:${SERIF};font-weight:${S.headWeight};font-size:${size}px;line-height:${size}px;${P.hx(theme, size, '-3.5', true)}color:${accentOn(theme, C.bg)};">${esc(b._stat.value)}</p>
  <p style="margin:12px 0 0 0;font-family:${SANS};font-size:18px;line-height:26px;color:${C.muted};">${text(theme, b._stat.label)}</p>
  <div style="height:28px;line-height:28px;font-size:1px;">&nbsp;</div>
  ${ruleRow(C.line)}
  ${h1(theme, b.title, Math.round(30 * S.headScale), { margin: '28px 0 0 0' })}
  ${lead(theme, b.sub, { size: 16, line: 25, max: 500, top: 16 })}
  ${P.gap(28)}
  ${buttons(theme, resolve, b)}
  ${note(theme, b)}
</td></tr>`;
}

/** Two columns: the pitch on the left and its proof (the stats the archetype moved up) on a tinted panel on the right. */
function split(theme, resolve, b) {
  const { C, SERIF, SANS, R, S } = theme;
  const aside = b._aside || (b.note ? [{ value: '', label: b.note }] : null);
  if (!aside) return editorial(theme, resolve, b);
  const size = Math.round(38 * theme.D.scale * S.headScale);
  const items = aside.map((item, i) => `<tr><td style="padding:${i === 0 ? 0 : 18}px 0 ${i === aside.length - 1 ? 0 : 18}px 0;${i === 0 ? '' : `border-top:1px solid ${C.border};`}">
    ${item.value ? `<p style="margin:0;font-family:${SERIF};font-weight:${S.headWeight};font-size:34px;line-height:38px;${P.hx(theme, 34, '-0.7', true)}color:${C.ink};">${esc(item.value)}</p>` : ''}
    <p style="margin:${item.value ? 4 : 0}px 0 0 0;font-family:${item.value ? SANS : SERIF};font-size:${item.value ? 14 : 19}px;line-height:${item.value ? 21 : 28}px;color:${item.value ? C.muted : C.ink};">${text(theme, item.label)}</p>
  </td></tr>`).join('');
  const fill = C.panel;
  return `<tr><td class="px hero" style="padding:48px 24px 0 24px;">
  <table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0"><tr>
    <td class="stack" width="58%" valign="top" style="padding:0 22px 20px 0;">
      ${b.eyebrow ? P.pill(theme, b.eyebrow, undefined, { ornament: true }) : ''}
      ${h1(theme, b.title, size, { margin: '20px 0 0 0' })}
      ${lead(theme, b.sub, { size: 16, line: 25, max: 360, top: 18 })}
      ${P.gap(26)}
      ${buttons(theme, resolve, { primary: b.primary })}${b.secondary ? `${P.gap(10)}${buttons(theme, resolve, { secondary: b.secondary })}` : ''}
    </td>
    <td class="stack" width="42%" valign="top">
      <table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" bgcolor="${fill}" style="background-color:${fill};border-radius:${R.card}px;"><tr><td style="padding:28px 24px 30px 24px;"><table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0">${items}</table></td></tr></table>
    </td>
  </tr></table>
</td></tr>`;
}

/** An invitation: a double-ruled frame, centred, with a short accent rule above the headline. */
function framed(theme, resolve, b) {
  const { C } = theme;
  const size = Math.round(40 * theme.D.scale * theme.S.headScale);
  const accent = accentOn(theme, C.bg);
  return `<tr><td class="px hero" style="padding:44px 24px 0 24px;">
  <table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0"><tr><td style="border:2px solid ${C.ink};padding:6px;">
    <table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0"><tr><td align="center" style="border:1px solid ${C.ink};padding:46px 28px 50px 28px;text-align:center;">
      <table role="presentation" width="44" align="center" cellpadding="0" cellspacing="0" border="0"><tr><td height="3" style="height:3px;line-height:3px;font-size:3px;background-color:${accent};">&nbsp;</td></tr></table>
      ${kicker(theme, b.eyebrow, { align: 'center', top: 20 })}
      ${h1(theme, b.title, size, { align: 'center', margin: '18px 0 0 0' })}
      ${lead(theme, b.sub, { size: 17, line: 27, align: 'center', max: 400, top: 18 })}
      ${P.gap(30)}
      ${P.buttonRow(theme, resolve, b.secondary, b.primary)}
      ${note(theme, b, undefined, 'center')}
    </td></tr></table>
  </td></tr></table>
</td></tr>`;
}

module.exports = { letter, editorial, poster, banner, stat, split, framed };
