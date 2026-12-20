'use strict';
// Utility and transactional blocks: the things an email needs besides a story. An invoice or schedule (table), plans to compare
// (pricing), a sale clock (countdown), a video link (video), a one-time code (code), an alert (callout), small print (fineprint),
// a goal bar (progress) and a row of social links (social). Same rules as every block: plain text in, markup out, no cell borders
// on buttons, nothing invented.
//
// Two honest limits. The countdown is a picture of the numbers the brief gives, not a live clock (a live one needs a hosted GIF
// from the sender). The video block shows a thumbnail and a play bar, because an overlay on an image does not survive Outlook.

const { esc, attr, text, assetUrl } = require('./util');
const P = require('./primitives');
const { mix } = require('../scripts/extract/color');
const { fillOf, round, table, lines } = require('./sections');

const NOTICES = {};

/** An optional label and title above a block. Unlike the shared section head, a label is not required. */
function opening(theme, b, after) {
  if (!b.title && !b.label) return '';
  const label = b.label ? P.label(theme, b.label) : '';
  const title = b.title ? P.heading(theme, b.title) : '';
  const html = `${label}${title}${P.gap(after)}`;
  return theme.A.align === 'center' ? `<div style="text-align:center;">${html}</div>` : html;
}

/** A cell that looks like a number or an amount: right-aligned in a table so the figures line up. */
const NUMERIC = /^[\s$€£¥]*[-+]?\d[\d.,]*\s*(%|[a-zA-Z]{0,3})?$/;

/** A table: invoice lines, a class schedule, a menu, a comparison. Columns 2 to 4. Amounts line up on the right, and a total row closes it. */
NOTICES.table = (theme, _resolve, b) => {
  const { C, SANS, SERIF, S } = theme;
  const cols = b.columns;
  const numeric = cols.map((_, c) => c > 0 && b.rows.every((row) => NUMERIC.test(String(row[c]).trim())));
  const align = (c) => (numeric[c] ? 'right' : 'left');
  const pad = (c) => (c === 0 ? 0 : 14);
  const nowrap = (c) => (numeric[c] ? 'white-space:nowrap;' : '');
  const header = `<tr>${cols.map((name, c) => `<td align="${align(c)}" valign="bottom" style="padding:0 0 10px ${pad(c)}px;border-bottom:2px solid ${C.ink};${nowrap(c)}font-family:${SANS};font-size:12px;line-height:18px;font-weight:600;letter-spacing:1.2px;text-transform:uppercase;color:${C.muted};">${esc(name)}</td>`).join('')}</tr>`;
  const last = b.rows.length - 1;
  const body = b.rows.map((row, i) => `<tr>${row.map((cell, c) => `<td align="${align(c)}" valign="top" style="padding:14px 0 14px ${pad(c)}px;${i === last && b.total ? '' : `border-bottom:1px solid ${C.line};`}${nowrap(c)}font-family:${SANS};font-size:15px;line-height:22px;color:${c === 0 ? C.ink : C.text};">${text(theme, cell)}</td>`).join('')}</tr>`).join('');
  const total = b.total
    ? `<tr>${b.total.map((cell, c) => `<td align="${align(c)}" valign="top" style="padding:16px 0 0 ${pad(c)}px;border-top:2px solid ${C.ink};${nowrap(c)}font-family:${c === 0 ? SANS : SERIF};font-weight:${c === 0 ? 600 : S.headWeight};font-size:${c === 0 ? 15 : 22}px;line-height:28px;color:${C.ink};">${text(theme, cell)}</td>`).join('')}</tr>`
    : '';
  return P.section(`${opening(theme, b, 24)}${table(`${header}${body}${total}`)}`, b.top === undefined ? 40 : b.top);
};

/** Plans side by side. Two or three items: { name, price, period?, body? (one feature per line), badge?, highlight?, primary? }. */
NOTICES.pricing = (theme, resolve, b) => {
  const { C, SANS, SERIF, R, S } = theme;
  const fill = fillOf(C);
  const n = b.items.length;
  const plan = (item) => {
    const hot = item.highlight === true;
    const features = lines(item.body || '').map((l) => `<tr><td width="22" valign="top" style="padding:6px 0 0 0;font-family:${SANS};font-size:15px;line-height:22px;color:${hot ? fill : C.muted};">&#10003;</td><td valign="top" style="padding:6px 0 0 0;font-family:${SANS};font-size:15px;line-height:22px;color:${C.text};">${text(theme, l)}</td></tr>`).join('');
    const badge = item.badge ? `<p style="margin:0 0 10px 0;font-family:${SANS};font-size:12px;line-height:16px;font-weight:600;letter-spacing:1.2px;text-transform:uppercase;color:${fill};">${esc(item.badge)}</p>` : '';
    const box = hot
      ? `bgcolor="${C.panel}" style="background-color:${C.panel};border-top:4px solid ${fill};border-radius:${R.card}px;"`
      : `style="border:1px solid ${C.line};border-radius:${R.card}px;"`;
    const action = item.primary ? `${P.gap(18)}${P.buttonRow(theme, resolve, null, item.primary, false, 'left')}` : '';
    return `<table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" ${box}><tr><td style="padding:24px 20px 26px 20px;">
  ${badge}<p style="margin:0;font-family:${SANS};font-size:16px;line-height:22px;font-weight:600;color:${C.ink};">${text(theme, item.name)}</p>
  <p style="margin:8px 0 0 0;font-family:${SERIF};font-weight:${S.headWeight};font-size:34px;line-height:40px;color:${C.ink};">${text(theme, item.price)}${item.period ? `<span style="font-family:${SANS};font-weight:400;font-size:14px;color:${C.muted};"> ${esc(item.period)}</span>` : ''}</p>
  ${features ? `${P.gap(12)}${table(features)}` : ''}${action}
</td></tr></table>`;
  };
  const cells = b.items.map((item, i) => `<td class="stack" width="${Math.floor(100 / n)}%" valign="top" style="padding:0 ${i === n - 1 ? 0 : 6}px 12px ${i === 0 ? 0 : 6}px;">${plan(item)}</td>`).join('');
  return P.section(`${opening(theme, b, 26)}<table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0"><tr>${cells}</tr></table>`, b.top === undefined ? 56 : b.top);
};

/** A countdown as tiles: days, hours, minutes. A picture of the numbers written in the brief, not a live clock. Items: { value, label }, 2 to 4. */
NOTICES.countdown = (theme, _resolve, b) => {
  const { C, SANS, SERIF, R, S } = theme;
  const n = b.items.length;
  const tiles = b.items.map((item, i) => `<td width="${Math.floor(100 / n)}%" align="center" valign="top" style="padding:0 ${i === n - 1 ? 0 : 5}px 0 ${i === 0 ? 0 : 5}px;">
  <table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" bgcolor="${C.panel}" style="background-color:${C.panel};border-radius:${round(theme, R.card)}px;"><tr><td align="center" style="padding:20px 4px 18px 4px;">
    <p style="margin:0;font-family:${SERIF};font-weight:${S.headWeight};font-size:38px;line-height:42px;color:${C.ink};">${esc(item.value)}</p>
    <p style="margin:6px 0 0 0;font-family:${SANS};font-size:11px;line-height:16px;font-weight:600;letter-spacing:1.4px;text-transform:uppercase;color:${C.muted};">${esc(item.label)}</p>
  </td></tr></table></td>`).join('');
  return P.section(`${opening(theme, b, 24)}<table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0"><tr>${tiles}</tr></table>`, b.top === undefined ? 40 : b.top);
};

/** A video link: the thumbnail with a play bar attached under it. Fields: src, alt, url, label?, duration?. */
NOTICES.video = (theme, resolve, b) => {
  const { C, SANS, R, brand } = theme;
  const ink = C.ink;
  const on = P.onColor(ink);
  const href = attr(resolve(b.url));
  const radius = R.image;
  const img = `<a href="${href}" target="_blank"><img class="fluid" src="${attr(assetUrl(brand, b.src))}" width="552" alt="${attr(b.alt)}" style="display:block;width:100%;max-width:552px;height:auto;border:0;border-radius:${radius}px ${radius}px 0 0;"></a>`;
  const bar = table(`<tr><td bgcolor="${ink}" style="background-color:${ink};border-radius:0 0 ${radius}px ${radius}px;padding:15px 20px;"><a href="${href}" target="_blank" style="font-family:${SANS};font-size:15px;line-height:22px;font-weight:600;color:${on};text-decoration:none;">&#9654;&nbsp; ${esc(b.label || 'Watch the video')}${b.duration ? `<span style="font-weight:400;"> &nbsp;·&nbsp; ${esc(b.duration)}</span>` : ''}</a></td></tr>`);
  return P.section(`${img}${bar}`, b.top === undefined ? 44 : b.top);
};

/** A one-time or reference code in a large monospace box: sign-in codes, confirmation numbers. Fields: value, label?, note?. */
NOTICES.code = (theme, _resolve, b) => {
  const { C, SANS, R } = theme;
  return P.section(table(`<tr><td style="padding:0;"><div style="padding:26px 20px;border:2px dashed ${C.border};border-radius:${R.card}px;text-align:center;">
  ${b.label ? `<p style="margin:0 0 8px 0;font-family:${SANS};font-size:12px;line-height:18px;font-weight:600;letter-spacing:1.4px;text-transform:uppercase;color:${C.muted};">${esc(b.label)}</p>` : ''}
  <p style="margin:0;font-family:'SFMono-Regular',Menlo,Consolas,'Courier New',monospace;font-size:32px;line-height:40px;letter-spacing:6px;font-weight:700;color:${C.ink};">${esc(b.value)}</p>
  ${b.note ? `<p style="margin:10px 0 0 0;font-family:${SANS};font-size:14px;line-height:21px;color:${C.text};">${text(theme, b.note)}</p>` : ''}
</div></td></tr>`), b.top === undefined ? 32 : b.top);
};

const TONES = { warning: '#B45309', success: '#15803D' };

/** A message that must be seen: an outage, a policy change, a security note. Fields: title, body, tone ("info", "warning" or "success"), primary?. */
NOTICES.callout = (theme, resolve, b) => {
  const { C, SANS, SERIF, R, S } = theme;
  const color = TONES[b.tone] || fillOf(C);
  const wash = mix(C.bg, color, 0.1);
  const radius = round(theme, R.card);
  const action = b.primary ? `<tr><td style="padding:0 22px 22px 18px;">${P.buttonRow(theme, resolve, null, b.primary, false, 'left')}</td></tr>` : '';
  return P.section(`<table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" bgcolor="${wash}" style="background-color:${wash};border-radius:${radius}px;"><tr>
  <td rowspan="2" width="5" bgcolor="${color}" style="width:5px;background-color:${color};border-radius:${radius}px 0 0 ${radius}px;font-size:1px;line-height:1px;">&nbsp;</td>
  <td style="padding:22px 22px ${b.primary ? 14 : 22}px 18px;">
    <p style="margin:0 0 6px 0;font-family:${SERIF};font-weight:${S.headWeight};font-size:21px;line-height:27px;color:${C.ink};">${text(theme, b.title)}</p>
    <p style="margin:0;font-family:${SANS};font-size:15px;line-height:24px;color:${C.text};">${text(theme, b.body)}</p>
  </td></tr>${action}</table>`, b.top === undefined ? 36 : b.top);
};

/** Small print: terms, a disclaimer, why you got this. Centred, small, muted. Field: body. */
NOTICES.fineprint = (theme, _resolve, b) => {
  const { C, SANS } = theme;
  return `<tr><td class="px" align="center" style="padding:${b.top === undefined ? 40 : b.top}px 24px 0 24px;text-align:center;"><p style="margin:0;font-family:${SANS};font-size:12px;line-height:19px;color:${C.muted};">${text(theme, b.body)}</p></td></tr>`;
};

/** A progress bar toward a goal. Fields: label, percent (0 to 100), caption?, title?. The numbers come from the brief and are not computed. */
NOTICES.progress = (theme, _resolve, b) => {
  const { C, SANS, SERIF, S } = theme;
  const fill = fillOf(C);
  const pct = Math.max(0, Math.min(100, Number(b.percent)));
  const radius = round(theme, 12);
  const cell = (width, bg, corners) => `<td${width ? ` width="${width}%"` : ''} height="12" bgcolor="${bg}" style="height:12px;line-height:12px;font-size:1px;background-color:${bg};border-radius:${corners};">&nbsp;</td>`;
  const bar = pct >= 100
    ? cell(0, fill, `${radius}px`)
    : pct <= 0
      ? cell(0, C.line, `${radius}px`)
      : `${cell(pct, fill, `${radius}px 0 0 ${radius}px`)}${cell(100 - pct, C.line, `0 ${radius}px ${radius}px 0`)}`;
  return P.section(`${b.title ? `${P.heading(theme, b.title)}${P.gap(20)}` : ''}<p style="margin:0 0 10px 0;font-family:${SANS};font-size:15px;line-height:22px;font-weight:600;color:${C.ink};">${text(theme, b.label)}<span style="float:right;font-family:${SERIF};font-weight:${S.headWeight};">${pct}%</span></p>
${table(`<tr>${bar}</tr>`)}
${b.caption ? `<p style="margin:10px 0 0 0;font-family:${SANS};font-size:14px;line-height:21px;color:${C.muted};">${text(theme, b.caption)}</p>` : ''}`, b.top === undefined ? 40 : b.top);
};

/** A centred row of text links to social profiles or other places. Items: { label, url }, 2 to 6. Text only: icons would need hosted images. */
NOTICES.social = (theme, resolve, b) => {
  const { C, SANS, R } = theme;
  const links = b.items.map((item) => `<a href="${attr(resolve(item.url))}" target="_blank" style="display:inline-block;margin:0 4px 8px 4px;padding:9px 16px;border:1px solid ${C.border};border-radius:${R.button >= 24 ? 40 : R.button}px;font-family:${SANS};font-size:14px;line-height:20px;color:${C.ink};text-decoration:none;">${esc(item.label)}</a>`).join('');
  return `<tr><td class="px" align="center" style="padding:${b.top === undefined ? 40 : b.top}px 24px 0 24px;text-align:center;">${links}</td></tr>`;
};

module.exports = { NOTICES };
