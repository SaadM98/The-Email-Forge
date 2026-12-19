'use strict';
// The block library. Each block takes (theme, resolve, spec) and returns one or more <tr> rows.
// A brief is an ordered list of these blocks; the model chooses and fills them, it never writes table HTML.

const { esc, attr, text, assetUrl, isDark } = require('./util');
const P = require('./primitives');

const BLOCKS = {};

/** Brand header: logo on the left, call-to-action pill on the right. Added automatically at the top. */
function header(theme, resolve) {
  const { C, SANS, R, brand } = theme;
  const cta = brand.headerCta;
  const logo = brand.logo || {};
  const logoWidth = logo.width || 109;
  // A dark brand needs the light logo in the header; otherwise use the logo made for light backgrounds.
  const logoSrc = isDark(C.bg) && logo.light ? logo.light : (logo.dark || logo.light);
  const mark = logoSrc
    ? `<img src="${attr(logoSrc)}" width="${logoWidth}" alt="${attr(brand.name)}" style="display:block;width:${logoWidth}px;height:auto;border:0;">`
    : `<span style="font-family:${theme.SERIF};font-size:26px;line-height:30px;letter-spacing:-0.5px;color:${C.ink};">${esc(brand.name)}</span>`;
  const button = cta
    ? `<td align="right"><table role="presentation" cellpadding="0" cellspacing="0" border="0" align="right"><tr><td align="center" bgcolor="${C.buttonBg}" style="border-radius:${R.button}px;background-color:${C.buttonBg};"><a href="${attr(resolve(cta.url, cta.campaign || 'header'))}" target="_blank" style="display:inline-block;padding:9px 18px;font-family:${SANS};font-size:15px;line-height:21px;color:${C.buttonText};text-decoration:none;background-color:${C.buttonBg};border-radius:${R.button}px;">${esc(cta.label)}</a></td></tr></table></td>`
    : '';
  return `<tr><td class="px" style="padding:24px 24px 0 24px;">
  <table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0"><tr>
    <td align="left"><a href="${attr(brand.url)}" target="_blank" style="text-decoration:none;">${mark}</a></td>
    ${button}
  </tr></table>
</td></tr>`;
}

BLOCKS.hero = (theme, resolve, b) => {
  const { C, SERIF, SANS } = theme;
  return `<tr><td class="px hero" align="center" style="padding:64px 24px 0 24px;text-align:center;">
  ${P.pill(theme, b.eyebrow)}
  <h1 class="h1" style="margin:22px 0 0 0;font-family:${SERIF};font-weight:400;font-size:42px;line-height:48px;letter-spacing:-0.84px;color:${C.ink};">${text(theme, b.title)}</h1>
  <p style="margin:20px auto 0 auto;max-width:440px;font-family:${SANS};font-size:16px;line-height:24px;color:${C.text};">${text(theme, b.sub)}</p>
  ${P.gap(32)}
  ${P.buttonRow(theme, resolve, b.secondary, b.primary)}
  ${b.note ? `<p style="margin:20px 0 0 0;font-family:${SANS};font-size:14px;line-height:21px;color:${C.muted};">${text(theme, b.note)}</p>` : ''}
</td></tr>`;
};

BLOCKS.image = (theme, resolve, b) => {
  const img = `<img class="fluid" src="${attr(assetUrl(theme.brand, b.src))}" width="552" alt="${attr(b.alt)}" style="display:block;width:100%;max-width:552px;height:auto;border:0;border-radius:${theme.R.image}px;">`;
  const inner = b.url ? `<a href="${attr(resolve(b.url))}" target="_blank">${img}</a>` : img;
  return `<tr><td class="px" style="padding:${b.top === undefined ? 44 : b.top}px 24px 0 24px;">
  ${inner}
</td></tr>`;
};

/** A titled group of stacked text cards. */
BLOCKS.cards = (theme, _resolve, b) =>
  P.section(P.label(theme, b.label) + P.heading(theme, b.title) + P.gap(28) + b.items.map((i) => P.card(theme, i)).join(''), b.top);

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
  return P.section(P.label(theme, b.label) + P.heading(theme, b.title) + P.gap(28) + rows.join(P.gap(8)), b.top === undefined ? 64 : b.top);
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
    `${P.label(theme, b.label)}${P.heading(theme, b.title)}<p style="margin:14px 0 0 0;font-family:${SANS};font-size:16px;line-height:24px;color:${C.text};">${text(theme, b.body)}</p>`,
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
  return P.section(`${P.label(theme, b.label)}${P.heading(theme, b.title)}${P.gap(24)}<table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0">${rows}</table>`, b.top);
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
  return P.section(`${P.label(theme, b.label)}${P.heading(theme, b.title)}${P.gap(28)}<table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0">${rows}</table>`, b.top);
};

/** Two to four headline numbers side by side on a panel. */
BLOCKS.stats = (theme, _resolve, b) => {
  const { C, SERIF, SANS, R } = theme;
  const width = Math.floor(100 / b.items.length);
  const cells = b.items.map((item) => `<td class="stack" width="${width}%" valign="top" align="center" style="padding:6px 4px;">
    <p style="margin:0;font-family:${SERIF};font-size:40px;line-height:44px;letter-spacing:-0.8px;color:${C.ink};">${esc(item.value)}</p>
    <p style="margin:6px 0 0 0;font-family:${SANS};font-size:14px;line-height:21px;color:${C.muted};">${text(theme, item.label)}</p>
  </td>`).join('');
  return P.section(`<table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" bgcolor="${C.panel}" style="background-color:${C.panel};border-radius:${R.card}px;"><tr><td style="padding:28px 16px;">
  <table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0"><tr>${cells}</tr></table>
</td></tr></table>`, b.top === undefined ? 56 : b.top);
};

/** A customer quote on a panel. */
BLOCKS.quote = (theme, _resolve, b) => {
  const { C, SERIF, SANS, R } = theme;
  return P.section(`<table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" bgcolor="${C.panel}" style="background-color:${C.panel};border-radius:${R.card}px;"><tr><td style="padding:32px 32px 30px 32px;">
  <p style="margin:0;font-family:${SERIF};font-size:24px;line-height:33px;letter-spacing:-0.3px;color:${C.ink};">&ldquo;${text(theme, b.quote)}&rdquo;</p>
  <p style="margin:20px 0 0 0;font-family:${SANS};font-size:15px;line-height:21px;color:${C.ink};">${esc(b.name)}</p>
  ${b.role ? `<p style="margin:2px 0 0 0;font-family:${SANS};font-size:14px;line-height:21px;color:${C.muted};">${esc(b.role)}</p>` : ''}
</td></tr></table>`, b.top === undefined ? 56 : b.top);
};

/** A numbered list of steps. */
BLOCKS.steps = (theme, _resolve, b) => {
  const { C, SANS } = theme;
  const rows = b.items.map((item, index) => `<tr>
  <td width="52" valign="top" style="padding:14px 0;"><span style="display:inline-block;width:32px;height:32px;line-height:32px;border-radius:32px;background-color:${C.panel};color:${C.ink};text-align:center;font-family:${SANS};font-size:15px;font-weight:600;">${index + 1}</span></td>
  <td valign="top" style="padding:14px 0;"><p style="margin:0 0 4px 0;font-family:${SANS};font-size:19px;line-height:26px;color:${C.ink};">${text(theme, item.title)}</p><p style="margin:0;font-family:${SANS};font-size:15px;line-height:23px;color:${C.text};">${text(theme, item.body)}</p></td>
</tr>`).join('');
  return P.section(`${P.label(theme, b.label)}${P.heading(theme, b.title)}${P.gap(20)}<table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0">${rows}</table>`, b.top);
};

/** A high-contrast offer banner: headline, optional code, one button. */
BLOCKS.offer = (theme, resolve, b) => {
  const { C, SERIF, SANS, R } = theme;
  const code = b.code
    ? `<p style="margin:22px 0 0 0;"><span style="display:inline-block;border:1px dashed ${C.bg};border-radius:8px;padding:8px 16px;font-family:'Courier New',monospace;font-size:18px;line-height:24px;letter-spacing:2px;color:${C.bg};">${esc(b.code)}</span></p>`
    : '';
  return P.section(`<table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" bgcolor="${C.ink}" style="background-color:${C.ink};border-radius:${R.image}px;"><tr><td align="center" style="padding:44px 28px 44px 28px;text-align:center;">
  ${b.label ? `<p style="margin:0 0 14px 0;font-family:${SANS};font-size:14px;line-height:21px;font-weight:600;letter-spacing:1px;text-transform:uppercase;color:${C.bg};">${esc(b.label)}</p>` : ''}
  <h2 style="margin:0;font-family:${SERIF};font-weight:400;font-size:34px;line-height:40px;letter-spacing:-0.68px;color:${C.bg};">${text(theme, b.title)}</h2>
  ${b.body ? `<p style="margin:14px auto 0 auto;max-width:420px;font-family:${SANS};font-size:16px;line-height:24px;color:${C.bg};">${text(theme, b.body)}</p>` : ''}
  ${code}
  ${P.gap(26)}
  ${P.buttonRow(theme, resolve, null, b.primary, true)}
</td></tr></table>`, b.top === undefined ? 56 : b.top);
};

/** A standalone call to action. */
BLOCKS.button = (theme, resolve, b) =>
  `<tr><td class="px" align="center" style="padding:${b.top === undefined ? 40 : b.top}px 24px 0 24px;text-align:center;">${P.buttonRow(theme, resolve, b.secondary, b.primary)}</td></tr>`;

/** The sign-off: a lead line, then the sender's name and title in the heading font. */
BLOCKS.signoff = (theme, _resolve, b) => {
  const { C, SERIF, SANS, brand } = theme;
  const who = brand.signature || {};
  return `<tr><td class="px" style="padding:56px 24px 0 24px;">
  <p style="margin:0 0 26px 0;font-family:${SANS};font-size:16px;line-height:26px;color:${C.text};">${text(theme, b.body)}</p>
  <p style="margin:0;font-family:${SERIF};font-size:28px;line-height:32px;letter-spacing:-0.4px;color:${C.ink};">${esc(who.name || '')}</p>
  <p style="margin:6px 0 0 0;font-family:${SANS};font-size:14px;line-height:21px;color:${C.muted};">${esc(who.title || '')}</p>
</td></tr>`;
};

/** The closing call to action. Goes last; the footer is added after it automatically. */
BLOCKS.closing = (theme, resolve, b) => {
  const { C, SERIF, SANS } = theme;
  return `<tr><td class="px" align="center" style="padding:88px 24px 0 24px;text-align:center;">
  <h2 class="h2c" style="margin:0;font-family:${SERIF};font-weight:400;font-size:38px;line-height:44px;letter-spacing:-0.76px;color:${C.ink};">${text(theme, b.title)}</h2>
  <p style="margin:16px auto 0 auto;max-width:420px;font-family:${SANS};font-size:16px;line-height:24px;color:${C.text};">${text(theme, b.sub)}</p>
  ${P.gap(30)}
  ${P.buttonRow(theme, resolve, b.secondary, b.primary)}
</td></tr>`;
};

/** The dark footer card: optional image, logo, navigation, legal address, reason line and unsubscribe. */
function footer(theme, brief) {
  const { C, SANS, R, brand } = theme;
  const f = brand.footer;
  const link = (l) => `<a href="${attr(l.url)}" target="_blank" style="color:${C.footerText};text-decoration:none;">${esc(l.label)}</a>`;
  const image = f.image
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
  return `<tr><td class="px" style="padding:72px 24px 24px 24px;">
  <table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" bgcolor="${C.footerBg}" style="background-color:${C.footerBg};border-radius:${R.image}px;">
    ${image}
    <tr><td class="foot" style="padding:${f.image ? 6 : 34}px 32px 34px 32px;">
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

const BLOCK_TYPES = Object.keys(BLOCKS);

module.exports = { BLOCKS, BLOCK_TYPES, header, footer };
