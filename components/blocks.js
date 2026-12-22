'use strict';
// The block library. Each block takes (theme, resolve, spec) and returns one or more <tr> rows.
// A brief is an ordered list of these blocks; the model chooses and fills them, it never writes table HTML.

const { esc, attr, text, assetUrl, isDark } = require('./util');
const P = require('./primitives');
const HEROES = require('./heroes');
const F = require('./frames');
const { head } = require('./head');
const { SECTIONS } = require('./sections');
const { NOTICES } = require('./notices');

const { mix: mixHex } = require('../scripts/extract/color');

const BLOCKS = {};

/** Brand header: logo on the left, call-to-action pill on the right. Added automatically at the top. */
function header(theme, resolve) {
  const { C, SANS, R, brand } = theme;
  const cta = brand.headerCta;
  const logo = brand.logo || {};
  const logoWidth = logo.width || 109;
  // A dark brand needs the light logo in the header; otherwise use the logo made for light backgrounds.
  // A logo made for the other kind of background would vanish, so without a matching one the name is shown as text instead.
  const logoSrc = isDark(C.bg) ? logo.light : logo.dark;
  const mark = logoSrc
    ? `<img src="${attr(logoSrc)}" width="${logoWidth}" alt="${attr(brand.name)}" style="display:block;width:${logoWidth}px;height:auto;border:0;">`
    : `<span style="font-family:${theme.SERIF};font-size:26px;line-height:30px;${P.hx(theme, 26, '-0.5')}color:${C.ink};">${esc(brand.name)}</span>`;
  const button = cta
    ? `<td align="right"><table role="presentation" cellpadding="0" cellspacing="0" border="0" align="right"><tr><td align="center" bgcolor="${C.buttonBg}" style="border-radius:${R.button}px;background-color:${C.buttonBg};"><a href="${attr(resolve(cta.url, cta.campaign || 'header'))}" target="_blank" style="display:inline-block;padding:9px 18px;font-family:${SANS};font-size:15px;line-height:21px;color:${C.buttonText};text-decoration:none;background-color:${C.buttonBg};border-radius:${R.button}px;">${esc(cta.label)}</a></td></tr></table></td>`
    : '';
  if (theme.D.header === 'center') {
    return `<tr><td class="px" align="center" style="padding:30px 24px 0 24px;text-align:center;">
  <a href="${attr(brand.url)}" target="_blank" style="text-decoration:none;">${mark}</a>
</td></tr>`;
  }
  return `<tr><td class="px" style="padding:24px 24px 0 24px;">
  <table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0"><tr>
    <td align="left"><a href="${attr(brand.url)}" target="_blank" style="text-decoration:none;">${mark}</a></td>
    ${button}
  </tr></table>
</td></tr>`;
}

BLOCKS.hero = (theme, resolve, b) => {
  if (HEROES[theme.A.hero]) return HEROES[theme.A.hero](theme, resolve, b);
  const { C, SERIF, SANS, R, S } = theme;
  const D = ['left', 'block', 'panel', 'center'].includes(theme.A.hero) ? { ...theme.D, hero: theme.A.hero } : theme.D;
  const block = D.hero === 'block';
  const align = D.hero === 'left' ? 'left' : 'center';
  const size = Math.round(42 * D.scale * S.headScale);
  // On a colour block the text and buttons take colours that read on that fill.
  // In a card frame whose canvas is the accent colour (the "loud" look), a hero in that same colour would melt into the canvas and
  // the card would look cut off. Use a deeper shade of the accent for the block.
  const canvasIsAccent = S.frame === 'card' && C.page && String(C.page).toLowerCase() === String(C.accent).toLowerCase();
  const fill = block ? (canvasIsAccent ? mixHex(C.accent, '#000000', 0.22) : C.accent) : null;
  const on = block ? P.onColor(fill) : null;
  const ink = block ? on : C.ink;
  const body = block ? on : C.text;
  const muted = block ? on : C.muted;
  const bt = block ? { ...theme, C: { ...C, bg: on, ink: fill, ghostBg: fill, ghostFg: on } } : theme;
  const pillBg = block ? mixHex(fill, on, 0.18) : D.hero === 'panel' ? C.bg : undefined;
  const inner = `${P.pill(theme, b.eyebrow, pillBg, { ornament: true, fg: block ? on : undefined })}
  <h1 class="h1" style="margin:22px 0 0 0;font-family:${SERIF};font-weight:${S.headWeight};font-size:${size}px;line-height:${size + 6}px;${P.hx(theme, size, `-${(size * 0.02).toFixed(2)}`, true)}color:${ink};">${text(theme, b.title)}</h1>
  <p style="margin:20px ${align === 'left' ? '0' : 'auto'} 0 ${align === 'left' ? '0' : 'auto'};max-width:${align === 'left' ? 480 : 440}px;font-family:${SANS};font-size:16px;line-height:24px;color:${body};">${text(theme, b.sub)}</p>
  ${P.gap(32)}
  ${align === 'left' ? `<table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0"><tr><td align="left">${P.buttonRow(bt, resolve, b.secondary, b.primary, block, align)}</td></tr></table>` : P.buttonRow(bt, resolve, b.secondary, b.primary, block, align)}
  ${b.note ? `<p style="margin:20px 0 0 0;font-family:${SANS};font-size:14px;line-height:21px;color:${muted};">${text(theme, b.note)}</p>` : ''}`;
  if (block) {
    return `<tr><td class="hero" style="padding:28px 0 0 0;">
  <table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" bgcolor="${fill}" style="background-color:${fill};"><tr><td class="px" align="center" style="padding:60px 32px 64px 32px;text-align:center;">
  ${inner}
  </td></tr></table>
</td></tr>`;
  }
  if (D.hero === 'panel') {
    return `<tr><td class="px hero" style="padding:40px 24px 0 24px;">
  <table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" bgcolor="${C.panel}" style="background-color:${C.panel};border-radius:${R.image}px;"><tr><td align="center" style="padding:52px 28px 56px 28px;text-align:center;">
  ${inner}
  </td></tr></table>
</td></tr>`;
  }
  return `<tr><td class="px hero" align="${align}" style="padding:64px 24px 0 24px;text-align:${align};">
  ${inner}
</td></tr>`;
};

/** A short contents list. Added automatically by the digest archetype; also usable on its own. Items: { title }. */
BLOCKS.contents = (theme, _resolve, b) => {
  const { C, SANS, SERIF } = theme;
  const rows = b.items.map((item, i) => `<tr><td style="padding:14px 0;border-top:1px solid ${C.line};">
  <table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0"><tr>
    <td width="44" valign="top" style="font-family:${SERIF};font-size:20px;line-height:26px;color:${C.muted};">${String(i + 1).padStart(2, '0')}</td>
    <td valign="top" style="font-family:${SANS};font-size:17px;line-height:26px;color:${C.ink};">${text(theme, item.title)}</td>
  </tr></table></td></tr>`).join('');
  return P.section(`${P.label(theme, b.label || 'In this issue')}<table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0">${rows}</table>`, b.top === undefined ? 40 : b.top);
};

/** A quiet break between sections: the look's ornament repeated, or a hairline when it has none. */
BLOCKS.divider = (theme, _resolve, b) => {
  const { C, S } = theme;
  const mark = S.ornament
    ? `<p style="margin:0;font-size:18px;line-height:24px;letter-spacing:10px;color:${C.muted};">${esc(S.ornament)}\u2002${esc(S.ornament)}\u2002${esc(S.ornament)}</p>`
    : `<div style="height:1px;line-height:1px;font-size:1px;background-color:${C.line};">&nbsp;</div>`;
  return `<tr><td class="px" align="center" style="padding:${b.top === undefined ? 48 : b.top}px 24px 0 24px;text-align:center;">${mark}</td></tr>`;
};

BLOCKS.image = (theme, resolve, b) => {
  const img = `<img class="fluid" src="${attr(assetUrl(theme.brand, b.src))}" width="552" alt="${attr(b.alt)}" style="display:block;width:100%;max-width:552px;height:auto;border:0;border-radius:${theme.R.image}px;">`;
  const inner = b.url ? `<a href="${attr(resolve(b.url))}" target="_blank">${img}</a>` : img;
  return `<tr><td class="px" style="padding:${b.top === undefined ? 44 : b.top}px 24px 0 24px;">
  ${inner}
</td></tr>`;
};

// A hero can carry a photo (src, alt). It leads the email, above the headline, at column width; with a colour block or band as the hero it follows the block.
const heroText = BLOCKS.hero;
BLOCKS.hero = (theme, resolve, b) => {
  const row = heroText(theme, resolve, b);
  if (!b.src) return row;
  // A photo leads the email. Under a flush colour band it would sit above the band's text, so there it follows the band instead.
  const onBand = row.startsWith('<!--BLEED:') || /^<tr><td class="hero"/.test(row);
  const photo = BLOCKS.image(theme, resolve, { src: b.src, alt: b.alt || b.title, top: onBand ? 28 : 20 });
  return onBand ? `${row}${photo}` : `${photo}${row}`;
};

/** A titled group of stacked text cards. */
BLOCKS.cards = (theme, _resolve, b) =>
  P.section(head(theme, b) + P.gap(28) + b.items.map((i) => P.card(theme, i)).join(''), b.top);

const twoUp = (a, b) => `<table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0"><tr>
  <td class="stack" width="50%" valign="top" style="padding:0 4px 0 0;">${a}</td>
  <td class="stack" width="50%" valign="top" style="padding:0 0 0 4px;">${b || ''}</td>
</tr></table>`;

function miniCard(theme, item) {
  const { C, SANS, R } = theme;
  return `<table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" bgcolor="${C.panel}" style="background-color:${C.panel};border-radius:${R.card}px;"><tr><td class="eq" valign="top" style="padding:24px 22px 26px 22px;height:126px;">
  <p style="margin:0 0 10px 0;font-family:${SANS};font-size:18px;line-height:24px;color:${C.ink};">${text(theme, item.title)}</p>
  <p style="margin:0;font-family:${SANS};font-size:14px;line-height:22px;color:${C.text};">${text(theme, item.body)}</p>
</td></tr></table>`;
}

/** A titled grid of small cards, two across, stacking on phones. */
BLOCKS.grid = (theme, _resolve, b) => {
  const rows = [];
  for (let i = 0; i < b.items.length; i += 2) {
    rows.push(twoUp(miniCard(theme, b.items[i]), b.items[i + 1] && miniCard(theme, b.items[i + 1])));
  }
  return P.section(head(theme, b) + P.gap(28) + rows.join(P.gap(8)), b.top === undefined ? 64 : b.top);
};

/** Two larger side-by-side cards, for a pair of asks or highlights. */
BLOCKS.pair = (theme, _resolve, b) => {
  const { C, SANS, R } = theme;
  const big = (item) => `<table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" bgcolor="${C.panel}" style="background-color:${C.panel};border-radius:${R.card}px;"><tr><td class="eq" valign="top" style="padding:28px 24px 30px 24px;height:165px;">
  <p style="margin:0 0 14px 0;font-family:${SANS};font-size:15px;line-height:21px;font-weight:600;color:${C.muted};">${esc(item.label)}</p>
  <p style="margin:0 0 10px 0;font-family:${SANS};font-size:21px;line-height:27px;color:${C.ink};">${text(theme, item.title)}</p>
  <p style="margin:0;font-family:${SANS};font-size:15px;line-height:23px;color:${C.text};">${text(theme, item.body)}</p>
</td></tr></table>`;
  return P.section(twoUp(big(b.items[0]), big(b.items[1])), b.top === undefined ? 8 : b.top);
};

/** A label, a heading and one paragraph of body copy. */
BLOCKS.feature = (theme, _resolve, b) => {
  const { C, SANS } = theme;
  return P.section(
    `${head(theme, b)}<p style="margin:14px 0 0 0;font-family:${SANS};font-size:16px;line-height:24px;color:${C.text};">${text(theme, b.body)}</p>`,
    b.top,
  );
};

BLOCKS.paragraph = (theme, _resolve, b) => {
  const { C, SANS } = theme;
  return `<tr><td class="px" style="padding:${b.top === undefined ? 36 : b.top}px 24px 0 24px;"><p style="margin:0;font-family:${SANS};font-size:16px;line-height:26px;color:${C.text};">${text(theme, b.body)}</p></td></tr>`;
};

/** A dated or stepped list: left column is the tag (a date, "First"), right is a title and body. */
BLOCKS.timeline = (theme, _resolve, b) => {
  const { C, SANS } = theme;
  const rows = b.items.map((item, index) => `<tr><td style="padding:22px 0;${index === 0 ? `border-top:1px solid ${C.line};` : ''}border-bottom:1px solid ${C.line};">
  <table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0"><tr>
    <td class="date" width="72" valign="top" style="font-family:${SANS};font-size:14px;line-height:26px;color:${C.muted};">${esc(item.tag)}</td>
    <td valign="top"><p style="margin:0 0 6px 0;font-family:${SANS};font-size:19px;line-height:26px;color:${C.ink};">${text(theme, item.title)}</p><p style="margin:0;font-family:${SANS};font-size:15px;line-height:23px;color:${C.text};">${text(theme, item.body)}</p></td>
  </tr></table></td></tr>`).join('');
  return P.section(`${head(theme, b)}${P.gap(24)}<table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0">${rows}</table>`, b.top);
};

/** One highlighted card with a text link underneath. */
BLOCKS.spotlight = (theme, resolve, b) =>
  P.section(`${P.card(theme, b)}<p style="margin:14px 0 0 0;">${P.textLink(theme, b.linkLabel || 'Read more', resolve(b.url))}</p>`, b.top === undefined ? 56 : b.top);

/** Article cards with a cover image, topic pills, a title and a read-more link. */
BLOCKS.posts = (theme, resolve, b) => {
  const { SANS, C, R } = theme;
  const rows = b.items.map((item, index) => {
    const url = attr(resolve(item.url));
    return `<tr><td style="padding:${index === 0 ? '0' : '44px'} 0 0 0;">
  <a href="${url}" target="_blank"><img class="fluid" src="${attr(assetUrl(theme.brand, item.image))}" width="552" alt="${attr(item.alt || '')}" style="display:block;width:100%;max-width:552px;height:auto;border:0;border-radius:${R.card}px;"></a>
  <div style="padding-top:18px;">${(item.tags || []).map((tag) => P.pill(theme, tag)).join('&nbsp;')}</div>
  <p style="margin:14px 0 14px 0;"><a href="${url}" target="_blank" style="font-family:${SANS};font-size:24px;line-height:29px;font-weight:400;color:${C.ink};text-decoration:none;">${text(theme, item.title)}</a></p>
  ${P.textLink(theme, item.linkLabel || 'Read more', resolve(item.url))}
</td></tr>`;
  }).join('');
  return P.section(`${head(theme, b)}${P.gap(28)}<table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0">${rows}</table>`, b.top);
};

/** Two to four headline numbers side by side: on a panel, between two rules, or as separate tiles. */
BLOCKS.stats = (theme, _resolve, b) => {
  const { C, SERIF, SANS, R, D } = theme;
  const width = Math.floor(100 / b.items.length);
  const gapPct = 2;
  const tileWidth = ((100 - gapPct * (b.items.length - 1)) / b.items.length).toFixed(2);
  const figure = (item) => `<p style="margin:0;font-family:${SERIF};font-size:40px;line-height:44px;${P.hx(theme, 40, '-0.8')}color:${C.ink};">${esc(item.value)}</p>
    <p style="margin:6px 0 0 0;font-family:${SANS};font-size:14px;line-height:21px;color:${C.muted};">${text(theme, item.label)}</p>`;
  const top = b.top === undefined ? 56 : b.top;
  if (D.stats === 'tiles') {
    // Each tile is a cell with its own background, so every tile in the row is as tall as the tallest.
    const cells = b.items.map((item) => `<td class="tile" width="${tileWidth}%" align="center" valign="top" bgcolor="${C.panel}" style="background-color:${C.panel};border-radius:${R.card}px;padding:26px 12px 28px 12px;text-align:center;">${figure(item)}</td>`).join(P.tileGap(gapPct));
    return P.section(`<table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0"><tr>${cells}</tr></table>`, top);
  }
  if (D.stats === 'strip') {
    // A dark band of facts: big figure, small uppercase label, thin dividers. Reads like the spec line of a listing or a product sheet.
    const bg = C.ink, fg = P.onColor(bg), div = mixHex(bg, fg, 0.22), soft = mixHex(bg, fg, 0.62);
    const last = b.items.length - 1;
    const cells = b.items.map((item, i) => `<td class="tile" width="${width}%" align="center" valign="top" bgcolor="${bg}" style="background-color:${bg};${i === 0 ? '' : `border-left:1px solid ${div};`}padding:24px 8px 24px 8px;text-align:center;">
    <p style="margin:0;font-family:${SERIF};font-size:30px;line-height:34px;${P.hx(theme, 30, '-0.5')}color:${fg};">${esc(item.value)}</p>
    <p style="margin:6px 0 0 0;font-family:${SANS};font-size:11px;line-height:16px;letter-spacing:1.4px;text-transform:uppercase;color:${soft};">${esc(item.label)}</p>
  </td>`).join('');
    return P.section(`<table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" bgcolor="${bg}" style="background-color:${bg};border-radius:${R.card}px;"><tr>${cells}</tr></table>`, top) + `<tr><td style="height:24px;line-height:24px;font-size:1px;">&nbsp;</td></tr>`;
  }
  const cells = b.items.map((item) => `<td class="stack" width="${width}%" valign="top" align="center" style="padding:6px 4px;">
    ${figure(item)}
  </td>`).join('');
  const row = `<table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0"><tr>${cells}</tr></table>`;
  if (D.stats === 'rule') {
    return P.section(`<table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0"><tr><td style="padding:30px 0;border-top:1px solid ${C.line};border-bottom:1px solid ${C.line};">${row}</td></tr></table>`, top);
  }
  return P.section(`<table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" bgcolor="${C.panel}" style="background-color:${C.panel};border-radius:${R.card}px;"><tr><td style="padding:28px 16px;">
  ${row}
</td></tr></table>`, top);
};

/** A customer quote on a panel. */
BLOCKS.quote = (theme, _resolve, b) => {
  const { C, SERIF, SANS, R, D } = theme;
  const by = `<p style="margin:20px 0 0 0;font-family:${SANS};font-size:15px;line-height:21px;color:${C.ink};">${esc(b.name)}</p>${b.role ? `<p style="margin:2px 0 0 0;font-family:${SANS};font-size:14px;line-height:21px;color:${C.muted};">${esc(b.role)}</p>` : ''}`;
  if (D.quote === 'rule') {
    return P.section(`<table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0"><tr><td style="padding:4px 0 4px 24px;border-left:4px solid ${C.accent || C.ink};">
  <p style="margin:0;font-family:${SERIF};font-size:26px;line-height:35px;${P.hx(theme, 26, '-0.4')}color:${C.ink};">&ldquo;${text(theme, b.quote)}&rdquo;</p>${by}
</td></tr></table>`, b.top === undefined ? 56 : b.top);
  }
  if (D.quote === 'big') {
    return P.section(`<div style="text-align:center;"><p style="margin:0;font-family:${SERIF};font-size:34px;line-height:42px;${P.hx(theme, 34, '-0.6')}color:${C.ink};">&ldquo;${text(theme, b.quote)}&rdquo;</p>${by}</div>`, b.top === undefined ? 64 : b.top);
  }
  return P.section(`<table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" bgcolor="${C.panel}" style="background-color:${C.panel};border-radius:${R.card}px;"><tr><td style="padding:32px 32px 30px 32px;">
  <p style="margin:0;font-family:${SERIF};font-size:24px;line-height:33px;${P.hx(theme, 24, '-0.3')}color:${C.ink};">&ldquo;${text(theme, b.quote)}&rdquo;</p>
  <p style="margin:20px 0 0 0;font-family:${SANS};font-size:15px;line-height:21px;color:${C.ink};">${esc(b.name)}</p>
  ${b.role ? `<p style="margin:2px 0 0 0;font-family:${SANS};font-size:14px;line-height:21px;color:${C.muted};">${esc(b.role)}</p>` : ''}
</td></tr></table>`, b.top === undefined ? 56 : b.top);
};

/** A numbered list of steps: circled numbers, large numerals, or ruled rows. */
BLOCKS.steps = (theme, _resolve, b) => {
  const { C, SERIF, SANS, D } = theme;
  const body = (item) => `<p style="margin:0 0 4px 0;font-family:${SANS};font-size:19px;line-height:26px;color:${C.ink};">${text(theme, item.title)}</p><p style="margin:0;font-family:${SANS};font-size:15px;line-height:23px;color:${C.text};">${text(theme, item.body)}</p>`;
  const rows = b.items.map((item, index) => {
    if (D.steps === 'rail') {
      const last = index === b.items.length - 1;
      return `<tr><td valign="top" style="padding:0 0 ${last ? 0 : 26}px 22px;border-left:2px solid ${last ? C.ink : C.line};">
  <p style="margin:0 0 6px 0;font-family:${SERIF};font-size:30px;line-height:32px;${P.hx(theme, 30, '-0.6')}color:${C.ink};">${String(index + 1).padStart(2, '0')}</p>${body(item)}
</td></tr>`;
    }
    if (D.steps === 'numerals') {
      return `<tr>
  <td width="64" valign="top" style="padding:14px 0;"><p style="margin:0;font-family:${SERIF};font-size:38px;line-height:40px;${P.hx(theme, 38, '-0.8')}color:${C.muted};">${String(index + 1).padStart(2, '0')}</p></td>
  <td valign="top" style="padding:16px 0 14px 0;">${body(item)}</td>
</tr>`;
    }
    if (D.steps === 'rule') {
      return `<tr><td style="padding:20px 0 22px 0;border-top:1px solid ${C.line};">
  <p style="margin:0 0 8px 0;font-family:${SANS};font-size:13px;line-height:18px;font-weight:600;letter-spacing:1px;text-transform:uppercase;color:${C.muted};">Step ${index + 1}</p>${body(item)}
</td></tr>`;
    }
    return `<tr>
  <td width="52" valign="top" style="padding:14px 0;"><span style="display:inline-block;width:32px;height:32px;line-height:32px;border-radius:32px;background-color:${C.panel};color:${C.ink};text-align:center;font-family:${SANS};font-size:15px;font-weight:600;">${index + 1}</span></td>
  <td valign="top" style="padding:14px 0;">${body(item)}</td>
</tr>`;
  }).join('');
  return P.section(`${head(theme, b)}${P.gap(20)}<table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0">${rows}</table>`, b.top);
};

/** A high-contrast offer banner: headline, optional code, one button. */
BLOCKS.offer = (theme, resolve, b) => {
  const { C, SERIF, SANS, R, D } = theme;
  const ink = D.offer === 'ink';
  const fill = ink ? C.ink : D.offer === 'panel' ? C.panel : C.bg;
  const edge = D.offer === 'outline' ? `border:1px solid ${C.ink};` : '';
  const on = ink ? C.bg : C.ink;
  const onText = ink ? C.bg : C.text;
  const code = b.code
    ? `<p style="margin:22px 0 0 0;"><span style="display:inline-block;border:1px dashed ${on};border-radius:8px;padding:8px 16px;font-family:'Courier New',monospace;font-size:18px;line-height:24px;letter-spacing:2px;color:${on};">${esc(b.code)}</span></p>`
    : '';
  const size = Math.round(34 * D.scale * theme.S.headScale);
  return P.section(`<table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" bgcolor="${fill}" style="background-color:${fill};border-radius:${R.image}px;${edge}"><tr><td align="center" style="padding:44px 28px 44px 28px;text-align:center;">
  ${b.label ? `<p style="margin:0 0 14px 0;font-family:${SANS};font-size:14px;line-height:21px;font-weight:600;letter-spacing:1px;text-transform:uppercase;color:${ink ? C.bg : C.muted};">${esc(b.label)}</p>` : ''}
  <h2 style="margin:0;font-family:${SERIF};font-weight:${theme.S.headWeight};font-size:${size}px;line-height:${size + 6}px;${P.hx(theme, size, `-${(size * 0.02).toFixed(2)}`, true)}color:${on};">${text(theme, b.title)}</h2>
  ${b.body ? `<p style="margin:14px auto 0 auto;max-width:420px;font-family:${SANS};font-size:16px;line-height:24px;color:${onText};">${text(theme, b.body)}</p>` : ''}
  ${code}
  ${P.gap(26)}
  ${P.buttonRow(theme, resolve, null, b.primary, ink)}
</td></tr></table>`, b.top === undefined ? 56 : b.top);
};

/** A standalone call to action. */
BLOCKS.button = (theme, resolve, b) =>
  `<tr><td class="px" align="center" style="padding:${b.top === undefined ? 40 : b.top}px 24px 0 24px;text-align:center;">${P.buttonRow(theme, resolve, b.secondary, b.primary)}</td></tr>`;

/** The sign-off: a lead line, then the sender's name and title in the heading font. Plain, or on a panel. */
BLOCKS.signoff = (theme, _resolve, b) => {
  const { C, SERIF, SANS, R, D, brand } = theme;
  const who = brand.signature || {};
  const inner = `<p style="margin:0 0 26px 0;font-family:${SANS};font-size:16px;line-height:26px;color:${C.text};">${text(theme, b.body)}</p>
  <p style="margin:0;font-family:${SERIF};font-size:28px;line-height:32px;${P.hx(theme, 28, '-0.4')}color:${C.ink};">${esc(who.name || '')}</p>
  <p style="margin:6px 0 0 0;font-family:${SANS};font-size:14px;line-height:21px;color:${C.muted};">${esc(who.title || '')}</p>`;
  if (D.signoff === 'panel') {
    return `<tr><td class="px" style="padding:56px 24px 0 24px;">
  <table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" bgcolor="${C.panel}" style="background-color:${C.panel};border-radius:${R.card}px;"><tr><td style="padding:32px 32px 34px 32px;">
  ${inner}
  </td></tr></table>
</td></tr>`;
  }
  return `<tr><td class="px" style="padding:56px 24px 0 24px;">
  ${inner}
</td></tr>`;
};

/** The closing call to action. Goes last; the footer is added after it automatically. Open, on a panel, or as a dark band. */
BLOCKS.closing = (theme, resolve, b) => {
  const { C, SERIF, SANS, R, D } = theme;
  const size = Math.round(38 * D.scale * theme.S.headScale);
  const band = D.closing === 'band';
  const left = D.closing === 'left';
  const headColor = band ? C.bg : C.ink;
  const textColor = band ? C.bg : C.text;
  const inner = `<h2 class="h2c" style="margin:0;font-family:${SERIF};font-weight:${theme.S.headWeight};font-size:${size}px;line-height:${size + 6}px;${P.hx(theme, size, `-${(size * 0.02).toFixed(2)}`, true)}color:${headColor};">${text(theme, b.title)}</h2>
  <p style="margin:16px ${left ? '0' : 'auto'} 0 ${left ? '0' : 'auto'};max-width:${left ? 480 : 420}px;font-family:${SANS};font-size:16px;line-height:24px;color:${textColor};">${text(theme, b.sub)}</p>
  ${P.gap(30)}
  ${band ? P.buttonRow(theme, resolve, null, b.primary, true) : P.buttonRow(theme, resolve, b.secondary, b.primary, false, left ? 'left' : 'center')}`;
  if (D.closing === 'panel' || band) {
    const fill = band ? C.ink : C.panel;
    return `<tr><td class="px" style="padding:72px 24px 0 24px;">
  <table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" bgcolor="${fill}" style="background-color:${fill};border-radius:${R.image}px;"><tr><td align="center" style="padding:52px 28px 56px 28px;text-align:center;">
  ${inner}
  </td></tr></table>
</td></tr>`;
  }
  return `<tr><td class="px" align="${left ? 'left' : 'center'}" style="padding:${left ? 72 : 88}px 24px 0 24px;text-align:${left ? 'left' : 'center'};">
  ${inner}
</td></tr>`;
};

/** The dark footer card: optional image, logo, navigation, legal address, reason line and unsubscribe. */
function footer(theme, brief) {
  const { SANS, brand } = theme;
  // A plain footer has no card: it sits on the page background under a hairline, in the page's own text colours.
  const plain = theme.D.footer === 'plain';
  const C = plain ? { ...theme.C, footerBg: theme.C.bg, footerText: theme.C.ink, footerMuted: theme.C.muted } : theme.C;
  const R = plain ? { ...theme.R, image: 0 } : theme.R;
  const f = brand.footer;
  const link = (l) => `<a href="${attr(l.url)}" target="_blank" style="color:${C.footerText};text-decoration:none;">${esc(l.label)}</a>`;
  // The footer picture is made to fade into the dark card. On the page background its fade would stop dead, so plain leaves it out.
  const image = f.image && !plain
    ? `<tr><td style="font-size:0;line-height:0;border-radius:${R.image}px ${R.image}px 0 0;"><a href="${attr(brand.url)}" target="_blank"><img class="fluid" src="${attr(assetUrl(brand, f.image))}" width="552" alt="" style="display:block;width:100%;max-width:552px;height:auto;border:0;border-radius:${R.image}px ${R.image}px 0 0;"></a></td></tr>`
    : '';
  // A dark footer needs the light logo and a light footer needs the dark one. With no matching logo, use the brand name as text
  // rather than a logo that cannot be seen.
  const footerLogos = brand.logo || {};
  const footerLogo = isDark(C.footerBg) ? footerLogos.light : footerLogos.dark;
  const footerLogoWidth = isDark(C.footerBg) ? (footerLogos.lightWidth || 110) : (footerLogos.width || 109);
  const logo = footerLogo
    ? `<a href="${attr(brand.url)}" target="_blank"><img src="${attr(footerLogo)}" width="${footerLogoWidth}" alt="${attr(brand.name)}" style="display:block;width:${footerLogoWidth}px;height:auto;border:0;"></a>`
    : `<p style="margin:0;font-family:${theme.SERIF};font-size:24px;line-height:28px;color:${C.footerText};">${esc(brand.name)}</p>`;
  const nav = (brand.nav || []).length
    ? `<p style="margin:22px 0 0 0;font-family:${SANS};font-size:14px;line-height:26px;color:${C.footerText};">${brand.nav.map(link).join(' &nbsp;&nbsp; ')}</p>`
    : '';
  const rule = plain ? `<tr><td style="height:1px;line-height:1px;font-size:1px;background-color:${C.line};">&nbsp;</td></tr>` : '';
  return `<tr><td class="px" style="padding:${plain ? 56 : 72}px 24px 24px 24px;">
  <table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" bgcolor="${C.footerBg}" style="background-color:${C.footerBg};border-radius:${R.image}px;">
    ${rule}${image}
    <tr><td class="foot" style="padding:${image ? 6 : 34}px 32px 34px 32px;">
      ${logo}
      ${nav}
      <!-- FOOTER:START (if your sender appends its own legal footer, delete this block) -->
      <p style="margin:26px 0 0 0;font-family:${SANS};font-size:14px;line-height:22px;color:${C.footerMuted};">${esc(f.legal)}</p>
      <p style="margin:6px 0 0 0;font-family:${SANS};font-size:14px;line-height:22px;color:${C.footerMuted};">${text(theme, brief.reason)}</p>
      <p style="margin:14px 0 0 0;font-family:${SANS};font-size:14px;line-height:22px;color:${C.footerText};"><a href="{{unsubscribe_link}}" target="_blank" style="color:${C.footerText};text-decoration:underline;">Unsubscribe</a>${f.privacyUrl ? ` &nbsp;&nbsp; <a href="${attr(f.privacyUrl)}" target="_blank" style="color:${C.footerText};text-decoration:underline;">Privacy Policy</a>` : ''}</p>
      <!-- FOOTER:END -->
    </td></tr>
  </table>
</td></tr>`;
}

Object.assign(BLOCKS, SECTIONS, NOTICES);

/** A quote may carry a star rating (1 to 5): a row of stars above it. Stars are text characters, so they survive every client. */
const plainQuote = BLOCKS.quote;
BLOCKS.quote = (theme, resolve, b) => {
  if (!b.rating) return plainQuote(theme, resolve, b);
  const { C, SANS } = theme;
  const n = Math.max(1, Math.min(5, Math.round(Number(b.rating))));
  const top = b.top === undefined ? (theme.D.quote === 'big' ? 64 : 56) : b.top;
  const color = C.accent && C.accent.toLowerCase() !== C.bg.toLowerCase() ? C.accent : C.ink;
  const align = theme.D.quote === 'big' ? 'center' : 'left';
  const stars = `<tr><td class="px" align="${align}" style="padding:${top}px 24px 0 24px;text-align:${align};"><p style="margin:0;font-family:${SANS};font-size:22px;line-height:26px;letter-spacing:3px;color:${color};" aria-label="${n} out of 5 stars">${'&#9733;'.repeat(n)}<span style="color:${C.line};">${'&#9733;'.repeat(5 - n)}</span></p></td></tr>`;
  return `${stars}${plainQuote(theme, resolve, Object.assign({}, b, { top: 14 }))}`;
};

const BLOCK_TYPES = Object.keys(BLOCKS);

module.exports = { BLOCKS, BLOCK_TYPES, header, footer };
