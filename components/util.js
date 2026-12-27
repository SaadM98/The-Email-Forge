'use strict';
// Text and URL helpers shared by every component.
// Rule of the project: the model supplies plain text, never HTML. This file is where plain text becomes safe email HTML.

const ENTITIES = {
  '\u2019': '&rsquo;', '\u2018': '&lsquo;', '\u201C': '&ldquo;', '\u201D': '&rdquo;',
  '\u2014': '&mdash;', '\u2013': '&ndash;', '\u00B7': '&middot;', '\u2192': '&rarr;', '\u2026': '&hellip;',
};

/** Escape plain text for HTML. Straight apostrophes become typographic. Entities are NOT passed through. */
function esc(value) {
  return String(value)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '\u2019')
    .replace(/[\u2018\u2019\u201C\u201D\u2014\u2013\u00B7\u2192\u2026]/g, (ch) => ENTITIES[ch]);
}

/** Escape a value for use inside a double-quoted HTML attribute (URLs, alt text). */
function attr(value) {
  return String(value).replace(/&/g, '&amp;').replace(/"/g, '&quot;').replace(/</g, '&lt;');
}

/** Plain text to inline HTML: escapes, turns **bold** into a strong tag and newlines into line breaks. */
function text(theme, value) {
  return esc(value)
    .replace(/\*\*(.+?)\*\*/g, (_m, inner) => `<strong style="font-weight:600;color:${theme.C.ink};">${inner}</strong>`)
    .replace(/\r?\n/g, '<br>');
}

/** Same as text() but with no formatting, for places like <title>. */
function plain(value) {
  return esc(value).replace(/\r?\n/g, ' ');
}

/** Resolve an image path against the brand's assetBase. Absolute URLs are returned untouched. */
function assetUrl(brand, src) {
  if (/^https?:\/\//i.test(src)) return src;
  const base = (brand.assetBase || '').replace(/\/+$/, '');
  return base ? `${base}/${String(src).replace(/^\/+/, '')}` : src;
}

/**
 * Resolve a link from a brief.
 *   "@call"          -> brand.links.call, with UTM tags for the brief's campaign
 *   "@site/product"  -> brand.url + "/product"
 *   anything else    -> used as written (https, mailto, tel or a {{merge_tag}})
 */
function linkResolver(brand, campaign) {
  const utm = brand.utm || {};
  const withUtm = (url, name) => {
    if (!name || !/^https?:\/\//i.test(url) || /[?&]utm_/.test(url)) return url;
    const params = [];
    if (utm.source) params.push(`utm_source=${encodeURIComponent(utm.source)}`);
    if (utm.medium) params.push(`utm_medium=${encodeURIComponent(utm.medium)}`);
    params.push(`utm_campaign=${encodeURIComponent(name)}`);
    return `${url}${url.includes('?') ? '&' : '?'}${params.join('&')}`;
  };
  return function resolve(href, campaignOverride) {
    const name = campaignOverride || campaign;
    if (href.startsWith('@site')) return `${brand.url.replace(/\/+$/, '')}${href.slice(5)}`;
    if (href.startsWith('@')) {
      const target = (brand.links || {})[href.slice(1)];
      if (!target) throw new Error(`Unknown link "${href}". Add it to brand.links.`);
      return withUtm(target, name);
    }
    return href;
  };
}

/** Relative luminance of a #RRGGBB colour, 0 (black) to 1 (white). */
function luminance(hex) {
  const channel = (i) => {
    const v = parseInt(hex.slice(1 + i * 2, 3 + i * 2), 16) / 255;
    return v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4;
  };
  return 0.2126 * channel(0) + 0.7152 * channel(1) + 0.0722 * channel(2);
}

/** True when text on this background needs to be light. */
const isDark = (hex) => luminance(hex) < 0.18;

/**
 * The footer's link line: unsubscribe and privacy policy. footer.unsubscribe === false means the sender adds its own
 * unsubscribe link when it sends, so ours is left out and the reader does not see two. Empty when there is nothing to link.
 */
function footerLinks(footer, style, color) {
  const link = (href, label) => `<a href="${href}" target="_blank" style="color:${color};text-decoration:underline;">${label}</a>`;
  const links = [
    footer.unsubscribe === false ? '' : link('{{unsubscribe_link}}', 'Unsubscribe'),
    footer.privacyUrl ? link(attr(footer.privacyUrl), 'Privacy Policy') : '',
  ].filter(Boolean);
  return links.length ? `<p style="${style}">${links.join(' &nbsp;&nbsp; ')}</p>` : '';
}

module.exports = { esc, attr, text, plain, assetUrl, linkResolver, luminance, isDark, footerLinks };
