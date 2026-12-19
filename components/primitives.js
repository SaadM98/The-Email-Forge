'use strict';
// Small building pieces: buttons, pills, headings, cards. Everything takes the theme first.
// Rules baked in (see references/email-client-rules.md):
//  - A button's fill, border and radius sit on the <a> itself. The wrapper <td> never carries a border,
//    because visual editors draw a cell border as a square around a round button.
//  - Outlook gets a VML button inside a conditional comment.

const { esc, attr, text } = require('./util');

const gap = (px) => `<div style="height:${px}px;line-height:${px}px;font-size:1px;">&nbsp;</div>`;

function button(theme, label, href, kind) {
  const { C, SANS, R } = theme;
  const primary = kind === 'primary';
  const bg = primary ? C.buttonBg : C.bg;
  const fg = primary ? C.buttonText : C.ink;
  const border = primary ? C.buttonBg : kind === 'inverse' ? C.bg : C.border;
  const width = Math.round(label.length * 8.6 + 52);
  const safeLabel = esc(label);
  const url = attr(href);
  return `<td class="btn-cell" align="center" style="padding:0 3px;">
<table role="presentation" cellpadding="0" cellspacing="0" border="0" align="center"><tr><td align="center">
<!--[if mso]><v:roundrect xmlns:v="urn:schemas-microsoft-com:vml" xmlns:w="urn:schemas-microsoft-com:office:word" href="${url}" style="height:46px;v-text-anchor:middle;width:${width}px;" arcsize="50%" strokecolor="${border}" fillcolor="${bg}"><w:anchorlock/><center style="color:${fg};font-family:Arial,sans-serif;font-size:16px;">${safeLabel}</center></v:roundrect><![endif]-->
<!--[if !mso]><!--><a href="${url}" target="_blank" style="display:inline-block;padding:12px 24px;font-family:${SANS};font-size:16px;line-height:22px;font-weight:400;color:${fg};text-decoration:none;background-color:${bg};border:1px solid ${border};border-radius:${R.button}px;">${safeLabel}</a><!--<![endif]-->
</td></tr></table></td>`;
}

/** Outlined secondary button on the left, filled primary on the right. Either may be omitted. */
function buttonRow(theme, resolve, secondary, primary, inverse = false) {
  const cells = [];
  if (secondary) cells.push(button(theme, secondary.label, resolve(secondary.url), 'outline'));
  if (primary) cells.push(button(theme, primary.label, resolve(primary.url), inverse ? 'inverse' : 'primary'));
  return `<table role="presentation" cellpadding="0" cellspacing="0" border="0" align="center"><tr>${cells.join('')}</tr></table>`;
}

function pill(theme, label) {
  const { C, SANS } = theme;
  return `<span style="display:inline-block;background:${C.panel};border-radius:48px;padding:4px 12px;font-family:${SANS};font-size:13px;line-height:20px;font-weight:500;color:${C.muted};">${esc(label)}</span>`;
}

function label(theme, value) {
  const { C, SANS } = theme;
  return `<p style="margin:0 0 10px 0;font-family:${SANS};font-size:15px;line-height:21px;font-weight:600;color:${C.muted};">${esc(value)}</p>`;
}

function heading(theme, value, size = 30) {
  const { C, SERIF } = theme;
  return `<h2 style="margin:0;font-family:${SERIF};font-weight:400;font-size:${size}px;line-height:${size + 6}px;letter-spacing:-${(size * 0.02).toFixed(2)}px;color:${C.ink};">${text(theme, value)}</h2>`;
}

/** A full-width table row with the standard side padding. */
function section(inner, top = 72) {
  return `<tr><td class="px" style="padding:${top}px 24px 0 24px;">${inner}</td></tr>`;
}

/** The stacked text card: grey label, 21px title, 15px body on the panel colour. */
function card(theme, item) {
  const { C, SANS, R } = theme;
  return `<table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" bgcolor="${C.panel}" style="background-color:${C.panel};border-radius:${R.card}px;margin-bottom:8px;"><tr><td style="padding:28px 28px 30px 28px;">
  <p style="margin:0 0 14px 0;font-family:${SANS};font-size:15px;line-height:21px;font-weight:600;color:${C.muted};">${esc(item.label)}</p>
  <p style="margin:0 0 10px 0;font-family:${SANS};font-size:21px;line-height:27px;font-weight:400;color:${C.ink};">${text(theme, item.title)}</p>
  <p style="margin:0;font-family:${SANS};font-size:15px;line-height:23px;color:${C.text};">${text(theme, item.body)}</p>
</td></tr></table>`;
}

function textLink(theme, labelText, href) {
  const { C, SANS } = theme;
  return `<a href="${attr(href)}" target="_blank" style="font-family:${SANS};font-size:16px;line-height:22px;color:${C.ink};text-decoration:none;border-bottom:1px solid ${C.ink};padding-bottom:1px;">${esc(labelText)} &rarr;</a>`;
}

module.exports = { gap, button, buttonRow, pill, label, heading, section, card, textLink };
