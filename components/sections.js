'use strict';
// Extra section types. The original blocks (cards, steps, timeline...) all share one anatomy: a label, a heading, then items.
// These do not. Each has its own structure, so two emails built from different sections are different emails, not the same
// email reordered: a ticket stub for an event, a before/after comparison, a tick list, questions and answers, a link list
// for a newsletter, an edge-to-edge statement band, an image beside its text, a postscript.
//
// Same rules as every block: the brief supplies plain text, this file supplies the markup, and nothing carries a cell border on a button.

const { esc, attr, text, assetUrl } = require('./util');
const P = require('./primitives');
const { head } = require('./head');
const { bleed } = require('./frames');
const { contrast } = require('../scripts/extract/color');

const SECTIONS = {};

/** The accent when white or near-black text reads on it, otherwise the ink. */
const fillOf = (C) => (C.accent && C.accent.toLowerCase() !== C.bg.toLowerCase() && contrast(P.onColor(C.accent), C.accent) >= 4.5 ? C.accent : C.ink);
const round = (theme, px) => (theme.R.card >= 8 || theme.R.button >= 24 ? px : 0);
const table = (inner, extra = '') => `<table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0"${extra}>${inner}</table>`;
const lines = (value) => String(value).split(/\r?\n/).map((l) => l.trim()).filter(Boolean);

/** A list with a mark beside each line: a tick in a circle, a small dot, or a number. Items: { title, body? }. */
SECTIONS.checklist = (theme, _resolve, b) => {
  const { C, SANS, SERIF, D } = theme;
  const fill = fillOf(C);
  const radius = round(theme, 24);
  const style = D.checklist || 'tick';
  const markWidth = style === 'dot' ? 26 : 44;
  const mark = (i) => {
    if (style === 'dot') return `<span style="display:inline-block;width:9px;height:9px;border-radius:${radius ? 9 : 0}px;background-color:${fill};"></span>`;
    if (style === 'number') return `<span style="font-family:${SERIF};font-size:20px;line-height:26px;color:${fill};">${String(i + 1).padStart(2, '0')}</span>`;
    return `<span style="display:inline-block;width:26px;height:26px;line-height:26px;border-radius:${radius}px;background-color:${fill};color:${P.onColor(fill)};text-align:center;font-family:${SANS};font-size:14px;font-weight:700;">&#10003;</span>`;
  };
  const rows = b.items.map((item, i) => {
    const pad = i === 0 ? 0 : 18;
    const dotPad = style === 'dot' ? pad + 9 : pad;
    return `<tr>
  <td width="${markWidth}" valign="top" style="padding:${dotPad}px 0 0 0;">${mark(i)}</td>
  <td valign="top" style="padding:${pad}px 0 0 0;"><p style="margin:0;font-family:${SANS};font-size:18px;line-height:26px;color:${C.ink};">${text(theme, item.title)}</p>${item.body ? `<p style="margin:3px 0 0 0;font-family:${SANS};font-size:15px;line-height:23px;color:${C.text};">${text(theme, item.body)}</p>` : ''}</td>
</tr>`;
  }).join('');
  return P.section(`${head(theme, b)}${P.gap(26)}${table(rows)}`, b.top);
};

/** Questions and answers. Between hairlines, with a "Q" mark, or each in a panel. Items: { title (the question), body (the answer) }. */
SECTIONS.faq = (theme, _resolve, b) => {
  const { C, SANS, SERIF, S, R, D } = theme;
  const fill = fillOf(C);
  const style = D.faq || 'lines';
  const rows = b.items.map((item, i) => {
    const q = text(theme, item.title);
    const a = text(theme, item.body);
    if (style === 'card') {
      return `<tr><td style="padding:0 0 12px 0;"><table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" bgcolor="${C.panel}" style="background-color:${C.panel};border-radius:${R.card}px;"><tr><td style="padding:22px 24px 24px 24px;">
  <p style="margin:0 0 8px 0;font-family:${SERIF};font-weight:${S.headWeight};font-size:20px;line-height:26px;color:${C.ink};">${q}</p>
  <p style="margin:0;font-family:${SANS};font-size:15px;line-height:24px;color:${C.text};">${a}</p>
</td></tr></table></td></tr>`;
    }
    if (style === 'q') {
      return `<tr><td style="padding:${i === 0 ? 0 : 26}px 0 0 0;"><table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0"><tr>
  <td width="40" valign="top" style="font-family:${SERIF};font-weight:${S.headWeight};font-size:34px;line-height:30px;color:${fill};">Q</td>
  <td valign="top"><p style="margin:0 0 6px 0;font-family:${SERIF};font-weight:${S.headWeight};font-size:21px;line-height:27px;color:${C.ink};">${q}</p><p style="margin:0;font-family:${SANS};font-size:15px;line-height:24px;color:${C.text};">${a}</p></td>
</tr></table></td></tr>`;
    }
    return `<tr><td style="padding:22px 0 24px 0;${i === 0 ? `border-top:1px solid ${C.line};` : ''}border-bottom:1px solid ${C.line};">
  <p style="margin:0 0 8px 0;font-family:${SERIF};font-weight:${S.headWeight};font-size:21px;line-height:27px;color:${C.ink};">${q}</p>
  <p style="margin:0;font-family:${SANS};font-size:15px;line-height:24px;color:${C.text};">${a}</p>
</td></tr>`;
  }).join('');
  return P.section(`${head(theme, b)}${P.gap(22)}${table(rows)}`, b.top);
};

/** Two columns set against each other: before and after, us and them, old and new. Items: exactly 2 of { title, body }, body lines become bullets. */
SECTIONS.compare = (theme, _resolve, b) => {
  const { C, SANS, SERIF, R, S, D } = theme;
  const fill = fillOf(C);
  const side = (item, strong) => {
    const bullets = lines(item.body).map((l) => `<tr><td width="20" valign="top" style="padding:7px 0 0 0;font-family:${SANS};font-size:15px;line-height:22px;color:${strong ? fill : C.muted};">${strong ? '&#10003;' : '&ndash;'}</td><td valign="top" style="padding:7px 0 0 0;font-family:${SANS};font-size:15px;line-height:22px;color:${strong ? C.text : C.muted};">${text(theme, l)}</td></tr>`).join('');
    // The accent bar is a short table inside the card, so the card itself needs no border and both cards stay the same height.
    const bar = strong ? `<table role="presentation" width="36" cellpadding="0" cellspacing="0" border="0"><tr><td height="4" bgcolor="${fill}" style="height:4px;width:36px;font-size:0;line-height:0;background-color:${fill};">&nbsp;</td></tr></table>${P.gap(16)}` : '';
    return `<td class="tile" width="49%" valign="top" bgcolor="${C.panel}" style="background-color:${C.panel};border-radius:${R.card}px;padding:26px 24px 28px 24px;">${bar}
  <p style="margin:0 0 8px 0;font-family:${SERIF};font-weight:${S.headWeight};font-size:22px;line-height:28px;color:${strong ? C.ink : C.muted};">${text(theme, item.title)}</p>${table(bullets)}
</td>`;
  };
  const bare = (item, strong) => {
    const bullets = lines(item.body).map((l) => `<tr><td width="20" valign="top" style="padding:7px 0 0 0;font-family:${SANS};font-size:15px;line-height:22px;color:${strong ? fill : C.muted};">${strong ? '&#10003;' : '&ndash;'}</td><td valign="top" style="padding:7px 0 0 0;font-family:${SANS};font-size:15px;line-height:23px;color:${strong ? C.ink : C.text};">${text(theme, l)}</td></tr>`).join('');
    return `<p style="margin:0 0 6px 0;font-family:${SERIF};font-weight:${S.headWeight};font-size:22px;line-height:28px;color:${strong ? C.ink : C.muted};">${text(theme, item.title)}</p>${table(bullets)}`;
  };
  const cols = D.compare === 'split'
    ? `<table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0"><tr>
  <td class="stack" width="50%" valign="top" style="padding:0 20px 8px 0;">${bare(b.items[0], false)}</td>
  <td class="stack" width="50%" valign="top" style="padding:0 0 8px 20px;border-left:1px solid ${C.line};">${bare(b.items[1], true)}</td>
</tr></table>`
    : `<table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0"><tr>${side(b.items[0], false)}${P.tileGap(2)}${side(b.items[1], true)}</tr></table>`;
  return P.section(`${head(theme, b)}${P.gap(26)}${cols}`, b.top === undefined ? 64 : b.top);
};

/** Facts: date, time, place, price, code. A ticket stub, plain rows between hairlines, or big centred type. Items: { label, value }. Optional title and label above it. */
SECTIONS.details = (theme, _resolve, b) => {
  const { C, SANS, SERIF, R, S, D } = theme;
  const style = D.details || 'stub';
  const labelCss = `font-family:${SANS};font-size:12px;line-height:20px;font-weight:600;letter-spacing:1.4px;text-transform:uppercase;color:${C.muted};`;
  const title = b.title ? `${b.label ? P.label(theme, b.label) : ''}${P.heading(theme, b.title)}${P.gap(24)}` : '';
  let body;
  if (style === 'big') {
    body = table(b.items.map((item, i) => `<tr><td align="center" style="padding:${i === 0 ? 0 : 22}px 0 ${i === b.items.length - 1 ? 0 : 22}px 0;${i === b.items.length - 1 ? '' : `border-bottom:1px solid ${C.line};`}text-align:center;">
  <p style="margin:0 0 4px 0;${labelCss}">${esc(item.label)}</p>
  <p style="margin:0;font-family:${SERIF};font-weight:${S.headWeight};font-size:28px;line-height:34px;color:${C.ink};">${text(theme, item.value)}</p>
</td></tr>`).join(''));
  } else if (style === 'rows') {
    body = table(b.items.map((item, i) => `<tr>
  <td width="34%" valign="top" style="padding:16px 0 16px 0;${i === 0 ? `border-top:1px solid ${C.ink};` : `border-top:1px solid ${C.line};`}${i === b.items.length - 1 ? `border-bottom:1px solid ${C.ink};` : ''}${labelCss}">${esc(item.label)}</td>
  <td valign="top" style="padding:13px 0 13px 8px;${i === 0 ? `border-top:1px solid ${C.ink};` : `border-top:1px solid ${C.line};`}${i === b.items.length - 1 ? `border-bottom:1px solid ${C.ink};` : ''}font-family:${SERIF};font-weight:${S.headWeight};font-size:21px;line-height:28px;color:${C.ink};">${text(theme, item.value)}</td>
</tr>`).join(''));
  } else {
    const rows = b.items.map((item, i) => `<tr>
  <td width="34%" valign="top" style="padding:16px 0 16px 22px;${i === 0 ? '' : `border-top:1px dashed ${C.border};`}${labelCss}">${esc(item.label)}</td>
  <td valign="top" style="padding:13px 22px 13px 8px;${i === 0 ? '' : `border-top:1px dashed ${C.border};`}font-family:${SERIF};font-weight:${S.headWeight};font-size:21px;line-height:28px;color:${C.ink};">${text(theme, item.value)}</td>
</tr>`).join('');
    body = `<table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="border:2px solid ${C.ink};border-radius:${R.card}px;">${rows}</table>`;
  }
  return P.section(`${title}${body}`, b.top === undefined ? 48 : b.top);
};

/** A reading list: each row a headline and a line. With an arrow, a large number, or plain underlined headlines. Items: { title, body?, url }. */
SECTIONS.links = (theme, resolve, b) => {
  const { C, SANS, SERIF, S, D } = theme;
  const fill = fillOf(C);
  const style = D.links || 'arrows';
  const rows = b.items.map((item, i) => {
    const href = attr(resolve(item.url));
    const deco = style === 'plain' ? `text-decoration:underline;text-decoration-color:${fill};` : 'text-decoration:none;';
    const lead = style === 'numbered' ? `<td width="56" valign="top" style="font-family:${SERIF};font-weight:${S.headWeight};font-size:30px;line-height:30px;color:${fill};">${String(i + 1).padStart(2, '0')}</td>` : '';
    const tail = style === 'arrows' ? `<td width="36" valign="top" align="right" style="font-family:${SANS};font-size:22px;line-height:28px;color:${C.ink};"><a href="${href}" target="_blank" style="color:${C.ink};text-decoration:none;">&rarr;</a></td>` : '';
    return `<tr><td style="padding:20px 0 22px 0;${i === 0 ? `border-top:1px solid ${C.line};` : ''}border-bottom:1px solid ${C.line};">
  <table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0"><tr>${lead}
    <td valign="top"><a href="${href}" target="_blank" style="font-family:${SERIF};font-weight:${S.headWeight};font-size:22px;line-height:28px;color:${C.ink};${deco}">${text(theme, item.title)}</a>${item.body ? `<p style="margin:6px 0 0 0;font-family:${SANS};font-size:15px;line-height:23px;color:${C.text};">${text(theme, item.body)}</p>` : ''}</td>${tail}
  </tr></table></td></tr>`;
  }).join('');
  return P.section(`${head(theme, b)}${P.gap(22)}${table(rows)}`, b.top);
};

/** An edge-to-edge band with one statement and an optional button. Fields: title, body?, label?, primary?. */
SECTIONS.banner = (theme, resolve, b) => {
  const { C, SERIF, SANS, S, D } = theme;
  const band = fillOf(C);
  const on = P.onColor(band);
  const onTheme = { ...theme, C: { ...C, ink: on } };
  const bt = { ...theme, C: { ...C, bg: on, ink: band, ghostBg: band, ghostFg: on } };
  const size = Math.round(40 * D.scale * S.headScale);
  const gapPx = b.top === undefined ? 56 : b.top;
  const button = b.primary ? `${P.gap(26)}${P.buttonRow(bt, resolve, null, b.primary, true)}` : '';
  const spacer = `<tr><td style="height:${gapPx}px;line-height:${gapPx}px;font-size:1px;">&nbsp;</td></tr>`;
  return `${spacer}${bleed(band, `<tr><td class="px" align="center" bgcolor="${band}" style="background-color:${band};padding:60px 24px 64px 24px;text-align:center;">
  ${b.label ? `<p style="margin:0 0 16px 0;font-family:${SANS};font-size:13px;line-height:18px;font-weight:600;letter-spacing:1.6px;text-transform:uppercase;color:${on};">${esc(b.label)}</p>` : ''}
  <h2 class="h2c" style="margin:0 auto;max-width:460px;font-family:${SERIF};font-weight:${S.headWeight};font-size:${size}px;line-height:${size + 6}px;${P.hx(theme, size, `-${(size * 0.02).toFixed(2)}`, true)}color:${on};">${text(onTheme, b.title)}</h2>
  ${b.body ? `<p style="margin:16px auto 0 auto;max-width:420px;font-family:${SANS};font-size:16px;line-height:25px;color:${on};">${text(onTheme, b.body)}</p>` : ''}
  ${button}
</td></tr>`)}`;
};

/** An image beside its text, either side. Fields: src, alt, title, body, label?, side ("left" or "right"), url?, linkLabel?. */
SECTIONS.media = (theme, resolve, b) => {
  const { C, SANS, SERIF, R, S, brand } = theme;
  const img = `<img class="fluid" src="${attr(assetUrl(brand, b.src))}" width="260" alt="${attr(b.alt)}" style="display:block;width:100%;max-width:260px;height:auto;border:0;border-radius:${R.image}px;">`;
  const pic = b.url ? `<a href="${attr(resolve(b.url))}" target="_blank">${img}</a>` : img;
  const size = Math.round(26 * S.headScale);
  const copy = `${b.label ? P.label(theme, b.label) : ''}<h2 style="margin:0;font-family:${SERIF};font-weight:${S.headWeight};font-size:${size}px;line-height:${size + 6}px;${P.hx(theme, size, '-0.5', true)}color:${C.ink};">${text(theme, b.title)}</h2>
  <p style="margin:12px 0 0 0;font-family:${SANS};font-size:16px;line-height:25px;color:${C.text};">${text(theme, b.body)}</p>${b.url ? `<p style="margin:16px 0 0 0;">${P.textLink(theme, b.linkLabel || 'Read more', resolve(b.url))}</p>` : ''}`;
  const left = b.side !== 'right';
  const cellPic = `<td class="stack" width="46%" valign="top" style="padding:0 ${left ? 20 : 0}px 16px ${left ? 0 : 20}px;">${pic}</td>`;
  const cellCopy = `<td class="stack" width="54%" valign="middle">${copy}</td>`;
  return P.section(`<table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0"><tr>${left ? cellPic + cellCopy : cellCopy + cellPic}</tr></table>`, b.top === undefined ? 56 : b.top);
};

/** Short columns of text. Each under a thick accent rule, in a panel, or with a large number. Two or three items: { title, body }. Optional label and title above. */
SECTIONS.columns = (theme, _resolve, b) => {
  const { C, SANS, SERIF, S, R, D } = theme;
  const fill = fillOf(C);
  const style = D.columns || 'rule';
  const n = b.items.length;
  const inner = (item, i) => {
    const t = `<p style="margin:${style === 'rule' ? 16 : 0}px 0 8px 0;font-family:${SERIF};font-weight:${S.headWeight};font-size:21px;line-height:27px;color:${C.ink};">${text(theme, item.title)}</p>
  <p style="margin:0;font-family:${SANS};font-size:15px;line-height:23px;color:${C.text};">${text(theme, item.body)}</p>`;
    if (style === 'number') return `<p style="margin:0 0 10px 0;font-family:${SERIF};font-weight:${S.headWeight};font-size:42px;line-height:42px;color:${fill};">${String(i + 1).padStart(2, '0')}</p>${t}`;
    if (style === 'card') return `<table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" bgcolor="${C.panel}" style="background-color:${C.panel};border-radius:${R.card}px;"><tr><td style="padding:22px 20px 24px 20px;">${t}</td></tr></table>`;
    return `<table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0"><tr><td height="4" style="height:4px;line-height:4px;font-size:4px;background-color:${fill};">&nbsp;</td></tr></table>${t}`;
  };
  const cells = b.items.map((item, i) => `<td class="stack" width="${Math.floor(100 / n)}%" valign="top" style="padding:0 ${i === n - 1 ? 0 : 7}px 18px ${i === 0 ? 0 : 7}px;">${inner(item, i)}</td>`).join('');
  const top = b.title ? `${head(theme, b)}${P.gap(26)}` : '';
  return P.section(`${top}<table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0"><tr>${cells}</tr></table>`, b.top === undefined ? 56 : b.top);
};

/**
 * Photos in a grid: a shop catalogue, a lookbook, a team, a gallery, a logo wall. Two or three across.
 * Items: { src, alt?, title, body?, price?, url?, linkLabel? }. The pictures keep their own shape, so photos of one shape look best.
 * Two across stays two across on a phone; three across stacks. Each item is a cell, so a row of cards is the height of its tallest.
 */
SECTIONS.gallery = (theme, resolve, b) => {
  const { C, SANS, SERIF, R, S, D, brand } = theme;
  const n = b.items.length;
  const cols = b.columns === 3 && n >= 3 ? 3 : 2;
  const card = (D.gallery || 'plain') === 'card';
  const pad = card ? 14 : 0;
  const imgPx = (cols === 3 ? 177 : 267) - pad * 2;
  const gapPct = cols === 3 ? 2 : 3;
  const cellPct = ((100 - gapPct * (cols - 1)) / cols).toFixed(2);
  const klass = cols === 3 ? 'tile' : 'g2';
  const titleSize = cols === 3 ? 17 : 19;
  const link = (item, inner) => (item.url ? `<a href="${attr(resolve(item.url))}" target="_blank" style="text-decoration:none;color:${C.ink};">${inner}</a>` : inner);
  const cell = (item) => {
    const img = `<img class="fluid${cols === 3 ? ' gwide' : ''}" src="${attr(assetUrl(brand, item.src))}" width="${imgPx}" alt="${attr(item.alt || item.title)}" style="display:block;width:100%;max-width:${imgPx}px;height:auto;border:0;border-radius:${R.image}px;">`;
    const inner = `${link(item, img)}<p style="margin:14px 0 0 0;font-family:${SERIF};font-weight:${S.headWeight};font-size:${titleSize}px;line-height:${titleSize + 6}px;color:${C.ink};">${link(item, text(theme, item.title))}</p>`
      + (item.price ? `<p style="margin:6px 0 0 0;font-family:${SANS};font-size:15px;line-height:22px;font-weight:600;color:${C.ink};">${esc(item.price)}</p>` : '')
      + (item.body ? `<p style="margin:6px 0 0 0;font-family:${SANS};font-size:14px;line-height:21px;color:${C.text};">${text(theme, item.body)}</p>` : '')
      + (item.url && item.linkLabel ? `<p style="margin:10px 0 0 0;">${P.textLink(theme, item.linkLabel, resolve(item.url))}</p>` : '');
    const look = card ? `background-color:${C.panel};border-radius:${R.card}px;padding:${pad}px;` : '';
    return `<td class="${klass}" width="${cellPct}%" valign="top"${card ? ` bgcolor="${C.panel}"` : ''} style="width:${cellPct}%;${look}">${inner}</td>`;
  };
  const between = () => (cols === 3 ? P.tileGap(gapPct) : `<td width="${gapPct}%" style="width:${gapPct}%;font-size:0;line-height:0;">&nbsp;</td>`);
  // A short last row keeps the same column widths, with empty cells that a phone hides, so its items are not stretched.
  const filler = () => `<td class="gfill" width="${gapPct}%" style="width:${gapPct}%;font-size:0;line-height:0;">&nbsp;</td><td class="gfill" width="${cellPct}%" style="width:${cellPct}%;font-size:0;line-height:0;">&nbsp;</td>`;
  const rows = [];
  for (let i = 0; i < n; i += cols) rows.push(b.items.slice(i, i + cols));
  const body = rows.map((row, r) => {
    const cells = row.map(cell).join(between()) + filler().repeat(cols - row.length);
    return `<tr><td style="padding:${r === 0 ? 0 : 20}px 0 0 0;"><table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0"><tr>${cells}</tr></table></td></tr>`;
  }).join('');
  const heading = b.title || b.label ? `${head(theme, { label: b.label || '', title: b.title || '' })}${P.gap(28)}` : '';
  return P.section(`${heading}${table(body)}`, b.top === undefined ? 56 : b.top);
};

/** A postscript line. The most-read part of many emails, so it gets its own place. */
SECTIONS.ps = (theme, _resolve, b) => {
  const { C, SANS } = theme;
  return `<tr><td class="px" style="padding:${b.top === undefined ? 32 : b.top}px 24px 0 24px;"><p style="margin:0;font-family:${SANS};font-size:15px;line-height:24px;color:${C.text};"><strong style="color:${C.ink};">P.S.</strong>&nbsp; ${text(theme, b.body)}</p></td></tr>`;
};

module.exports = { SECTIONS, fillOf, round, table, lines };
