'use strict';
// Frames: the parts of an email that are not content blocks. Mastheads and footers beyond the classic two, full-bleed bands,
// the rhythm between sections (hairlines, alternating tinted bands) and the post-processing that applies an archetype's
// column width and side padding to rows that blocks wrote with the standard 24px.
//
// The classic header and footer stay in blocks.js and are untouched, so an email with no archetype is byte-identical to before.

const { esc, attr, text, isDark } = require('./util');
const P = require('./primitives');
const { SECTION_TYPES } = require('./archetypes');
const { applyDensity } = require('./variants');

/**
 * Wrap rows so the page paints their background edge to edge, outside the centred column.
 * A bleed run is the colour plus rows that already paint their own background, so in clients or frames that ignore the
 * wrapper (the card frame) they still look right as a column-wide band.
 */
const bleed = (color, rows) => `<!--BLEED:${color}-->${rows}<!--/BLEED-->`;

const spacer = (px) => `<tr><td style="height:${px}px;line-height:${px}px;font-size:1px;">&nbsp;</td></tr>`;

/** The brand's logo for the given kind of background, or its name set as text when no matching logo exists. */
function brandMark(theme, { onDark, size = 24, center = false, color } = {}) {
  const { C, brand } = theme;
  const logo = brand.logo || {};
  const src = onDark ? logo.light : logo.dark;
  const width = onDark ? (logo.lightWidth || 110) : (logo.width || 109);
  if (src) {
    return `<img src="${attr(src)}" width="${width}" alt="${attr(brand.name)}" style="display:block;${center ? 'margin:0 auto;' : ''}width:${width}px;height:auto;border:0;">`;
  }
  const fg = color || (onDark ? '#FFFFFF' : C.ink);
  return `<span style="font-family:${theme.SERIF};font-size:${size}px;line-height:${size + 4}px;${P.hx(theme, size, '-0.5')}color:${fg};">${esc(brand.name)}</span>`;
}

const homeLink = (theme, inner) => `<a href="${attr(theme.brand.url)}" target="_blank" style="text-decoration:none;">${inner}</a>`;

/** A horizontal rule as a table, which every client draws the same. */
const ruleRow = (color, thickness = 1) => `<table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0"><tr><td height="${thickness}" style="height:${thickness}px;line-height:${thickness}px;font-size:${thickness}px;background-color:${color};">&nbsp;</td></tr></table>`;

// ── Mastheads ───────────────────────────────────────────────────────────────

function masthead(theme, _resolve, brief) {
  const { C, SANS, A, brand } = theme;
  // No masthead at all: the email opens straight on its first block and the brand shows in the footer. Returns '' so the builder adds no header row.
  if (A.masthead === 'none') return '';
  if (A.masthead === 'plain') {
    // The brand's own logo when it has one that suits this background; otherwise its name set in the look's heading type, not a tiny label.
    return `<tr><td class="px" style="padding:36px 24px 0 24px;">${homeLink(theme, brandMark(theme, { onDark: isDark(C.bg), size: 22 }))}</td></tr>`;
  }
  if (A.masthead === 'letterhead') {
    const issue = brief && brief.issue
      ? `<td align="right" valign="bottom" style="font-family:${SANS};font-size:13px;line-height:18px;letter-spacing:1px;text-transform:uppercase;color:${C.muted};">${esc(brief.issue)}</td>`
      : '';
    return `<tr><td class="px" style="padding:36px 24px 0 24px;">
  <table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0"><tr>
    <td align="left" valign="bottom">${homeLink(theme, brandMark(theme, { onDark: isDark(C.bg), size: 26 }))}</td>
    ${issue}
  </tr></table>
  <div style="height:16px;line-height:16px;font-size:1px;">&nbsp;</div>
  ${ruleRow(C.ink, 3)}
</td></tr>`;
  }
  if (A.masthead === 'banner') {
    const bg = C.ink;
    const dark = isDark(bg);
    return bleed(bg, `<tr><td class="px" align="center" bgcolor="${bg}" style="background-color:${bg};padding:24px 24px 24px 24px;text-align:center;">${homeLink(theme, brandMark(theme, { onDark: dark, size: 26, center: true, color: dark ? '#FFFFFF' : '#111111' }))}</td></tr>`);
  }
  return null;
}

// ── Footers ─────────────────────────────────────────────────────────────────

function footerParts(theme, brief, { fg, muted, onDark, center }) {
  const { SANS, brand } = theme;
  const f = brand.footer;
  const align = center ? 'text-align:center;' : '';
  const link = (l) => `<a href="${attr(l.url)}" target="_blank" style="color:${fg};text-decoration:none;">${esc(l.label)}</a>`;
  return {
    mark: homeLink(theme, brandMark(theme, { onDark, size: 24, center, color: fg })),
    nav: (brand.nav || []).length ? `<p style="margin:18px 0 0 0;${align}font-family:${SANS};font-size:14px;line-height:26px;color:${fg};">${brand.nav.map(link).join(' &nbsp;&nbsp; ')}</p>` : '',
    navStacked: (brand.nav || []).map((l) => `<p style="margin:0 0 6px 0;font-family:${SANS};font-size:14px;line-height:22px;color:${fg};">${link(l)}</p>`).join(''),
    legal: `<p style="margin:22px 0 0 0;${align}font-family:${SANS};font-size:13px;line-height:20px;color:${muted};">${esc(f.legal)}</p>`,
    reason: `<p style="margin:6px 0 0 0;${align}font-family:${SANS};font-size:13px;line-height:20px;color:${muted};">${text(theme, brief.reason)}</p>`,
    unsub: `<p style="margin:12px 0 0 0;${align}font-family:${SANS};font-size:13px;line-height:20px;color:${fg};"><a href="{{unsubscribe_link}}" target="_blank" style="color:${fg};text-decoration:underline;">Unsubscribe</a>${f.privacyUrl ? ` &nbsp;&nbsp; <a href="${attr(f.privacyUrl)}" target="_blank" style="color:${fg};text-decoration:underline;">Privacy Policy</a>` : ''}</p>`,
  };
}

const FOOTER_START = '<!-- FOOTER:START (if your sender appends its own legal footer, delete this block) -->';
const FOOTER_END = '<!-- FOOTER:END -->';

function footer(theme, brief) {
  const { C, A } = theme;
  if (A.footer === 'band') {
    const bg = C.footerBg;
    const p = footerParts(theme, brief, { fg: C.footerText, muted: C.footerMuted, onDark: isDark(bg), center: true });
    return `${spacer(72)}${bleed(bg, `<tr><td class="px" align="center" bgcolor="${bg}" style="background-color:${bg};padding:52px 24px 44px 24px;text-align:center;">
  ${p.mark}
  ${p.nav}
  ${FOOTER_START}
  ${p.legal}
  ${p.reason}
  ${p.unsub}
  ${FOOTER_END}
</td></tr>`)}`;
  }
  const bgDark = isDark(C.bg);
  if (A.footer === 'minimal') {
    const p = footerParts(theme, brief, { fg: C.ink, muted: C.muted, onDark: bgDark, center: true });
    return `<tr><td class="px" align="center" style="padding:72px 24px 40px 24px;text-align:center;">
  ${ruleRow(C.line)}
  <div style="height:28px;line-height:28px;font-size:1px;">&nbsp;</div>
  <p style="margin:0;font-family:${theme.SANS};font-size:14px;line-height:20px;font-weight:600;color:${C.ink};">${homeLink(theme, `<span style="color:${C.ink};">${esc(theme.brand.name)}</span>`)}</p>
  ${FOOTER_START}
  ${p.legal.replace('margin:22px 0 0 0', 'margin:10px 0 0 0')}
  ${p.reason}
  ${p.unsub}
  ${FOOTER_END}
</td></tr>`;
  }
  if (A.footer === 'columns') {
    const p = footerParts(theme, brief, { fg: C.ink, muted: C.muted, onDark: bgDark, center: false });
    return `<tr><td class="px" style="padding:72px 24px 40px 24px;">
  ${FOOTER_START}
  ${ruleRow(C.line)}
  <table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0"><tr>
    <td class="stack" width="58%" valign="top" style="padding:30px 20px 0 0;">${p.mark}${p.legal.replace('margin:22px 0 0 0', 'margin:16px 0 0 0')}${p.reason}</td>
    <td class="stack" width="42%" valign="top" style="padding:30px 0 0 0;">${p.navStacked}${p.unsub.replace('margin:12px 0 0 0', 'margin:14px 0 0 0')}</td>
  </tr></table>
  ${FOOTER_END}
</td></tr>`;
  }
  return null;
}

// ── Rhythm and frame ────────────────────────────────────────────────────────

/** Replace the top padding of a section row. */
const setTop = (html, px) => html.replace(/(<td class="px"[^>]*style="[^"]*?padding:)\d+px/, `$1${px}px`);

const hairline = (theme, top) => `<tr><td class="px" style="padding:${top}px 24px 0 24px;">${ruleRow(theme.C.line)}</td></tr>`;

/** A section row painted as a tinted band running edge to edge. Returns null if the row is not a standard section row. */
function asBand(html, color) {
  const match = html.match(/^<tr><td class="px" style="padding:\d+px (\d+)px 0 (\d+)px;">/);
  if (!match) return null;
  const padded = html.replace(match[0], `<tr><td class="px" bgcolor="${color}" style="background-color:${color};padding:48px ${match[1]}px 52px ${match[2]}px;">`);
  return bleed(color, padded);
}

/**
 * Render the content blocks with the archetype's rhythm applied between them:
 *   open   nothing added
 *   rules  a hairline above each section after the first one
 *   bands  every second section sits on a full-width tinted band, with its own panels turned white so they still show
 */
function renderBody(theme, resolve, blocks, BLOCKS, density) {
  const { A, C } = theme;
  const rows = [];
  let sections = 0;
  blocks.forEach((block) => {
    const isSection = SECTION_TYPES.includes(block.type);
    if (isSection) sections += 1;
    const banded = isSection && A.rhythm === 'bands' && sections % 2 === 0 && C.panel.toLowerCase() !== C.bg.toLowerCase();
    const t = banded ? { ...theme, C: { ...C, panel: C.bg } } : theme;
    let html = applyDensity(BLOCKS[block.type](t, resolve, block), density);
    if (banded) {
      const band = asBand(html, C.panel);
      if (band) html = band;
    } else if (isSection && A.rhythm === 'rules' && rows.length > 1) {
      rows.push(hairline(theme, 48));
      html = setTop(html, 40);
    }
    rows.push(html);
  });
  return rows;
}

/** Apply an archetype's side padding and column width to rows written for the standard 24px and 600px. Classic is untouched. */
function applyFrame(html, theme) {
  const { pad, width } = theme.A;
  let out = html;
  if (pad !== 24) out = out.replace(/(padding:\d+px) 24px (\d+(?:px)?) 24px/g, `$1 ${pad}px $2 ${pad}px`);
  if (width !== 600 || pad !== 24) {
    const inner = width - 2 * pad;
    out = out.replace(/width="552"/g, `width="${inner}"`).replace(/max-width:552px/g, `max-width:${inner}px`);
  }
  return out;
}

module.exports = { bleed, spacer, brandMark, homeLink, ruleRow, masthead, footer, renderBody, applyFrame, setTop };
