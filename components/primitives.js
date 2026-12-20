'use strict';
// Small building pieces: buttons, pills, headings, cards. Everything takes the theme first.
// Rules baked in (see references/email-client-rules.md):
//  - A button's fill, border and radius sit on the <a> itself. The wrapper <td> never carries a border,
//    because visual editors draw a cell border as a square around a round button.
//  - Outlook gets a VML button inside a conditional comment.

const { esc, attr, text } = require('./util');

/**
 * Heading typography for the active look, as the style pieces that vary. The classic look returns the original values exactly.
 *   classic         the original letter-spacing in px as written (for example '-0.8'), used when the look has the classic tracking
 *   weightIncluded  the call site already writes font-weight itself
 */
function hx(theme, size, classic, weightIncluded = false) {
  const { S } = theme;
  const track = S.headTrack === -0.02 ? `${classic}` : (size * S.headTrack).toFixed(2);
  const weight = !weightIncluded && S.headWeight !== 400 ? `font-weight:${S.headWeight};` : '';
  const caps = S.headCase === 'uppercase' ? 'text-transform:uppercase;' : '';
  return `${weight}letter-spacing:${track}px;${caps}`;
}

/** Small-label typography: spaced capitals when the look asks for them. */
const lc = (theme) => (theme.S.labelCase === 'uppercase' ? 'text-transform:uppercase;letter-spacing:1px;' : '');

/** A readable colour to put on top of a fill: white or near-black, whichever contrasts more. */
function onColor(hex) {
  const { contrast } = require('../scripts/extract/color');
  return contrast('#FFFFFF', hex) >= contrast('#111111', hex) ? '#FFFFFF' : '#111111';
}

const gap = (px) => `<div style="height:${px}px;line-height:${px}px;font-size:1px;">&nbsp;</div>`;

function button(theme, label, href, kind) {
  const { C, SANS, R, S } = theme;
  const primary = kind === 'primary';
  const ghost = kind === 'ghost';
  const bg = primary ? C.buttonBg : ghost ? C.ghostBg : C.bg;
  const fg = primary ? C.buttonText : ghost ? C.ghostFg : C.ink;
  const border = primary ? C.buttonBg : ghost ? C.ghostFg : kind === 'inverse' ? C.bg : C.border;
  const caps = S.buttonCase === 'uppercase';
  const width = Math.round(label.length * (caps ? 10.4 : 8.6) + 52);
  const arc = Math.min(50, Math.round((R.button / 46) * 100));
  const face = `font-weight:${S.buttonWeight};${caps ? 'text-transform:uppercase;letter-spacing:0.6px;' : ''}`;
  const safeLabel = esc(label);
  const url = attr(href);
  return `<td class="btn-cell" align="center" style="padding:0 3px;">
<table role="presentation" cellpadding="0" cellspacing="0" border="0" align="center"><tr><td align="center">
<!--[if mso]><v:roundrect xmlns:v="urn:schemas-microsoft-com:vml" xmlns:w="urn:schemas-microsoft-com:office:word" href="${url}" style="height:46px;v-text-anchor:middle;width:${width}px;" arcsize="${arc}%" strokecolor="${border}" fillcolor="${bg}"><w:anchorlock/><center style="color:${fg};font-family:Arial,sans-serif;font-size:16px;">${safeLabel}</center></v:roundrect><![endif]-->
<!--[if !mso]><!--><a href="${url}" target="_blank" style="display:inline-block;padding:12px 24px;font-family:${SANS};font-size:16px;line-height:22px;${face}color:${fg};text-decoration:none;background-color:${bg};border:1px solid ${border};border-radius:${R.button}px;">${safeLabel}</a><!--<![endif]-->
</td></tr></table></td>`;
}

/** Outlined secondary button on the left, filled primary on the right. Either may be omitted. */
function buttonRow(theme, resolve, secondary, primary, inverse = false, align = 'center') {
  const cells = [];
  if (secondary) cells.push(button(theme, secondary.label, resolve(secondary.url), theme.C.ghostBg ? 'ghost' : 'outline'));
  if (primary) cells.push(button(theme, primary.label, resolve(primary.url), inverse ? 'inverse' : 'primary'));
  return `<table role="presentation" cellpadding="0" cellspacing="0" border="0" align="${align}"><tr>${cells.join('')}</tr></table>`;
}

function pill(theme, label, background, options = {}) {
  const { C, SANS, D, S } = theme;
  const fg = options.fg || C.muted;
  const shown = options.ornament && S.ornament ? `${S.ornament}\u2002${label}` : label;
  if (D && D.eyebrow === 'text') return `<span style="display:inline-block;font-family:${SANS};font-size:13px;line-height:20px;font-weight:600;letter-spacing:1.4px;text-transform:uppercase;color:${fg};">${esc(shown)}</span>`;
  return `<span style="display:inline-block;background:${background || C.panel};border-radius:48px;padding:4px 12px;font-family:${SANS};font-size:13px;line-height:20px;font-weight:500;${lc(theme)}color:${fg};">${esc(shown)}</span>`;
}

function label(theme, value) {
  const { C, SANS } = theme;
  return `<p style="margin:0 0 10px 0;font-family:${SANS};font-size:15px;line-height:21px;font-weight:600;${lc(theme)}color:${C.muted};">${esc(value)}</p>`;
}

function heading(theme, value, base = 30) {
  const { C, SERIF, S } = theme;
  const size = Math.round(base * S.headScale);
  return `<h2 style="margin:0;font-family:${SERIF};font-weight:${S.headWeight};font-size:${size}px;line-height:${size + 6}px;letter-spacing:${S.headTrack === -0.02 ? `-${(size * 0.02).toFixed(2)}` : (size * S.headTrack).toFixed(2)}px;${S.headCase === 'uppercase' ? 'text-transform:uppercase;' : ''}color:${C.ink};">${text(theme, value)}</h2>`;
}

/** A full-width table row with the standard side padding. */
function section(inner, top = 72) {
  return `<tr><td class="px" style="padding:${top}px 24px 0 24px;">${inner}</td></tr>`;
}

/** The stacked text card: grey label, 21px title, 15px body. Filled on the panel colour, or plain between hairlines. */
function card(theme, item) {
  const { C, SANS, R, D } = theme;
  const inner = `<p style="margin:0 0 14px 0;font-family:${SANS};font-size:15px;line-height:21px;font-weight:600;color:${C.muted};">${esc(item.label)}</p>
  <p style="margin:0 0 10px 0;font-family:${SANS};font-size:21px;line-height:27px;font-weight:400;color:${C.ink};">${text(theme, item.title)}</p>
  <p style="margin:0;font-family:${SANS};font-size:15px;line-height:23px;color:${C.text};">${text(theme, item.body)}</p>`;
  if (D.cards === 'plain') {
    return `<table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0"><tr><td style="padding:26px 0 28px 0;border-top:1px solid ${C.line};">
  ${inner}
</td></tr></table>`;
  }
  if (D.cards === 'topbar') {
    return `<table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" bgcolor="${C.panel}" style="background-color:${C.panel};border-top:4px solid ${C.accent || C.ink};margin-bottom:10px;"><tr><td style="padding:26px 28px 30px 28px;">
  ${inner}
</td></tr></table>`;
  }
  return `<table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" bgcolor="${C.panel}" style="background-color:${C.panel};border-radius:${R.card}px;margin-bottom:8px;"><tr><td style="padding:28px 28px 30px 28px;">
  ${inner}
</td></tr></table>`;
}

function textLink(theme, labelText, href) {
  const { C, SANS } = theme;
  return `<a href="${attr(href)}" target="_blank" style="font-family:${SANS};font-size:16px;line-height:22px;color:${C.ink};text-decoration:none;border-bottom:1px solid ${C.ink};padding-bottom:1px;">${esc(labelText)} &rarr;</a>`;
}

/**
 * The space between cells that sit side by side. On a desktop it is an empty cell a few percent wide; on a phone, where the cells stack, it becomes
 * a short empty row. Cells separated this way can carry their own background, so every cell in a row is the same height.
 */
const tileGap = (percent) => `<td class="gap" width="${percent}%" style="width:${percent}%;font-size:0;line-height:0;">&nbsp;</td>`;

module.exports = { hx, lc, onColor, gap, tileGap, button, buttonRow, pill, label, heading, section, card, textLink };
