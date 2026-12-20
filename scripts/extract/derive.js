'use strict';
// Turns what probe.js measured into a brand.json, plus a report that says for every field whether it was
// measured on the site, derived from other values, or is missing and needs a human. Pure: no network, no browser.
//
// Fields that cannot be measured safely are left out on purpose and listed under report.todo:
//   - footer.legal (a legal postal address must come from the sender, never be guessed),
//   - the signature, and the booking link unless the site links to a known booking tool,
//   - a logo that is not a hostable raster image (inline SVG, or a file email clients cannot show).

const { toHex, mix, contrast, distance, saturation, ensureContrast } = require('./color');
const { isDark } = require('../../components/util');
const { validateBrand } = require('../validate');
const { pickPhotos, proxied } = require('./photos');

const GENERIC = new Set(['serif', 'sans-serif', 'monospace', 'cursive', 'fantasy', 'system-ui', 'ui-serif', 'ui-sans-serif', 'ui-monospace', 'ui-rounded', 'emoji', 'math', 'fangsong', '-apple-system', 'blinkmacsystemfont', 'inherit', 'initial']);
const COOKIE_LABEL = /accept|reject|decline|cookie|consent|agree|got it|allow|dismiss|close|preferences/i;
const BOOKING_HOST = /calendly\.com|cal\.com|savvycal\.com|tidycal\.com|meetings\.hubspot\.com|chilipiper\.com|zcal\.co|usemotion\.com/i;
const SERIF_HINT = /serif(?!.*sans)|georgia|times|garamond|playfair|merriweather|lora|baskerville|didot|cormorant/i;

const round = (n) => Math.round(n);
const median = (list) => { const s = [...list].sort((a, b) => a - b); return s.length ? s[Math.floor(s.length / 2)] : null; };
function mode(list) {
  const counts = new Map();
  list.forEach((v) => counts.set(v, (counts.get(v) || 0) + 1));
  return [...counts.entries()].sort((a, b) => b[1] - a[1])[0]?.[0] ?? null;
}

/** Font names from a computed font-family stack, with Next.js style hashed names cleaned up. */
function fontNames(stack) {
  return String(stack || '').split(',').map((s) => s.trim().replace(/^["']|["']$/g, '')).filter(Boolean).map((name) => {
    if (/fallback/i.test(name)) return null;
    if (name.startsWith('__')) return name.replace(/^__/, '').replace(/_[0-9a-f]{6,}$/i, '').replace(/_/g, ' ');
    return name;
  }).filter(Boolean);
}

function parseFont(stack) {
  const names = fontNames(stack);
  const family = names.find((n) => !GENERIC.has(n.toLowerCase())) || null;
  const generic = [...names].reverse().find((n) => ['serif', 'sans-serif', 'monospace'].includes(n.toLowerCase()));
  const kind = generic ? generic.toLowerCase() : (family && SERIF_HINT.test(family) ? 'serif' : 'sans-serif');
  return { family, kind };
}

const FALLBACKS = {
  serif: "Georgia,'Times New Roman',serif",
  'sans-serif': "-apple-system,BlinkMacSystemFont,'Helvetica Neue',Arial,sans-serif",
  monospace: "'Courier New',monospace",
};

const SPLIT_TITLE = /\s*[|\u2013\u2014\u00b7]\s*|\s+-\s+|:\s+/;
const shortestPart = (value) => String(value || '').split(SPLIT_TITLE).map((s) => s.trim()).filter(Boolean).sort((a, b) => a.length - b.length)[0];

function siteName(probe, origin) {
  // Some sites put a whole tagline in og:site_name, so a long one is cut down to its short part.
  if (probe.siteName) return probe.siteName.trim().length > 24 ? (shortestPart(probe.siteName) || probe.siteName.trim()) : probe.siteName.trim();
  const part = shortestPart(probe.title);
  if (part && part.length <= 40) return part;
  const host = new URL(origin).hostname.replace(/^www\./, '').split('.')[0];
  return host.charAt(0).toUpperCase() + host.slice(1);
}

/** Next.js serves images through /_next/image?url=<real file>&w=... which returns WebP to browsers. Use the real file. */
function unwrapImageProxy(src) {
  if (!src) return src;
  try {
    const u = new URL(src);
    const real = u.pathname === '/_next/image' ? u.searchParams.get('url') : null;
    return real ? new URL(real, u.origin).href : src;
  } catch (e) { return src; }
}

function pickLogo(probe) {
  // Only the site's own logo counts: it sits in the header or links back to the home page. Customer and partner
  // logos in carousels often have "logo" in their file names too, so the name alone is not enough.
  const scored = (probe.logos || []).filter((l) => l.inHeader || l.linksHome).map((l) => ({
    ...l,
    src: unwrapImageProxy(l.src),
    score: (l.inHeader ? 2 : 0) + (l.linksHome ? 3 : 0) + ((l.y === undefined || l.y < 160) ? 1 : 0) + (/logo/i.test(`${l.alt} ${l.src || ''}`) ? 1 : 0) + (l.kind === 'img' ? 1 : 0),
  })).sort((a, b) => b.score - a.score || a.w - b.w);
  return scored[0] || null;
}

function pickPrimaryButton(probe) {
  const bodyBg = toHex(probe.pageBg) || toHex(probe.bodyBg) || '#FFFFFF';
  return (probe.buttons || [])
    .filter((b) => !b.inFooter && !COOKIE_LABEL.test(b.label) && toHex(b.bg) && distance(toHex(b.bg), bodyBg) > 40 && b.h >= 30 && b.h <= 72)
    .map((b) => ({ ...b, score: (b.y < 900 ? 2 : 0) + (b.inHeader ? 0 : 1) + (b.href ? 1 : 0) + (contrast(toHex(b.bg), bodyBg) >= 3 ? 2 : 0) }))
    .sort((a, b) => b.score - a.score || a.y - b.y)[0] || null;
}

const HEAD_WEIGHTS = [300, 400, 500, 600, 700, 800, 900];
/**
 * The headline's weight and letter spacing as a look understands them: the nearest allowed weight, and the spacing in em
 * (a headline set at -1.4px on 56px is -0.025em). Null when the page gave nothing to measure.
 */
function headingType(heading) {
  if (!heading) return null;
  const raw = String(heading.fontWeight || '').toLowerCase();
  const weight = Number(raw === 'bold' ? 700 : raw === 'normal' ? 400 : raw);
  if (!Number.isFinite(weight) || weight <= 0) return null;
  const nearest = HEAD_WEIGHTS.reduce((best, w) => (Math.abs(w - weight) < Math.abs(best - weight) ? w : best), HEAD_WEIGHTS[0]);
  const size = Number(heading.fontSize);
  const spacing = String(heading.letterSpacing || 'normal');
  const px = spacing === 'normal' ? 0 : parseFloat(spacing);
  const track = Number.isFinite(px) && Number.isFinite(size) && size > 0 ? Math.max(-0.06, Math.min(0.2, Math.round((px / size) * 1000) / 1000)) : 0;
  return { headWeight: nearest, headTrack: track };
}

function derive(probe, { proxy = true } = {}) {
  const report = [];
  const todo = [];
  const note = (field, status, value, why) => report.push({ field, status, value: value === undefined ? null : value, note: why || '' });
  const origin = new URL(probe.url).origin.replace(/^http:/, 'https:');
  const host = new URL(origin).hostname;
  const brand = { name: siteName(probe, origin), url: origin, lang: (probe.lang || 'en').split('-')[0] };
  note('name', probe.siteName ? 'measured' : 'derived', brand.name, probe.siteName ? 'og:site_name' : 'from the page title');

  // Colours
  const bg = toHex(probe.pageBg) || toHex(probe.bodyBg) || '#FFFFFF';
  const heading = probe.heading || {};
  const textColors = (probe.textColors || []).map((t) => ({ hex: toHex(t.color), chars: t.chars })).filter((t) => t.hex);
  const bodyText = toHex((probe.body || {}).color) || (textColors[0] && textColors[0].hex);
  // Heading colour: the most common fully opaque colour across all visible headings. Fall back to the first heading,
  // then to the strongest text colour that carries a real share of the page text.
  const headingWeights = new Map();
  // A heading that cannot be read on the page background is text sitting on a photo or video, so it says nothing about the brand's ink.
  (probe.headingColors || []).forEach((h) => { const hex = toHex(h.color, 0.9); if (hex && contrast(hex, bg) >= 3) headingWeights.set(hex, (headingWeights.get(hex) || 0) + h.chars); });
  const headingPick = [...headingWeights.entries()].sort((a, b) => b[1] - a[1])[0];
  const totalChars = textColors.reduce((sum, t) => sum + t.chars, 0);
  const strongText = textColors.filter((t) => t.chars >= totalChars * 0.08).sort((a, b) => contrast(b.hex, bg) - contrast(a.hex, bg))[0];
  const firstHeading = toHex(heading.color, 0.9);
  const inkPick = (headingPick && headingPick[0]) || (firstHeading && contrast(firstHeading, bg) >= 3 ? firstHeading : null) || (strongText && strongText.hex) || bodyText;
  let ink = inkPick || (isDark(bg) ? '#FFFFFF' : '#000000');
  ink = ensureContrast(ink, bg, 4.5);
  // The colour of a real paragraph is the best guide to body text. Fall back to the most common text colour.
  let text = ensureContrast(bodyText || (textColors[0] && textColors[0].hex) || mix(ink, bg, 0.3), bg, 4.5);
  const mutedPick = textColors.find((t) => contrast(t.hex, bg) >= 3 && contrast(t.hex, bg) < contrast(text, bg) - 0.4 && distance(t.hex, text) > 25);
  const muted = mutedPick ? mutedPick.hex : ensureContrast(mix(text, bg, 0.35), bg, 3);
  const panelPick = mode((probe.cards || []).map((c) => toHex(c.bg)).filter((h) => h && distance(h, bg) > 6 && distance(h, bg) < 120));
  const panel = panelPick || mix(bg, ink, isDark(bg) ? 0.1 : 0.04);
  const borderPick = mode((probe.borders || []).map((c) => toHex(c, 0.3)).filter((h) => h && saturation(h) < 0.3 && distance(h, bg) > 6));
  const border = borderPick || mix(bg, ink, 0.12);
  brand.colors = { bg, ink, text, muted, panel, border, line: mix(bg, ink, 0.08) };
  note('colors.bg', toHex(probe.pageBg) ? 'measured' : 'derived', bg, 'page background');
  note('colors.ink', inkPick ? 'measured' : 'derived', ink, 'heading colour');
  note('colors.text', textColors.length ? 'measured' : 'derived', text, 'most common body text colour, adjusted to read on the background');
  note('colors.muted', mutedPick ? 'measured' : 'derived', muted, 'secondary text');
  note('colors.panel', panelPick ? 'measured' : 'derived', panel, panelPick ? 'most common card background' : 'a tint between background and heading colour');
  note('colors.border', borderPick ? 'measured' : 'derived', border, 'card and rule colour');
  if (isDark(bg)) note('colors.bg', 'needs-review', bg, 'The site is dark. The email keeps a dark background, and some email apps adjust dark emails on their own. Check it in Gmail and Apple Mail.');

  // Buttons
  const primary = pickPrimaryButton(probe);
  if (primary) {
    const buttonBg = toHex(primary.bg);
    brand.colors.buttonBg = buttonBg;
    brand.colors.buttonText = ensureContrast(toHex(primary.color) || (isDark(buttonBg) ? '#FFFFFF' : '#000000'), buttonBg, 4.5);
    note('colors.buttonBg', 'measured', buttonBg, `main button "${primary.label}"`);
  } else {
    note('colors.buttonBg', 'derived', ink, 'no filled button found, so buttons use the heading colour');
  }

  // Shape
  const cardRadius = median((probe.cards || []).map((c) => c.radius));
  const card = cardRadius === null ? 8 : Math.max(0, Math.min(24, round(cardRadius)));
  const button = primary ? (primary.radius >= primary.h / 2 - 1 ? 64 : Math.min(32, round(primary.radius))) : 64;
  brand.radius = { card, image: Math.min(32, Math.max(card, card * 2)), button };
  note('radius', cardRadius === null || !primary ? 'derived' : 'measured', brand.radius, 'corner rounding of cards, images and buttons');

  // Fonts
  const head = parseFont(heading.fontFamily);
  const body = parseFont((probe.body || {}).fontFamily);
  const loaded = new Set((probe.loadedFonts || []).map((f) => f.toLowerCase()));
  const links = probe.googleFontLinks || [];
  const linkFor = (family) => (family ? links.find((l) => decodeURIComponent(l).replace(/\+/g, ' ').toLowerCase().includes(family.toLowerCase())) : null);
  brand.fonts = {
    heading: { family: head.family || undefined, fallback: FALLBACKS[head.kind] },
    body: { family: body.family || undefined, fallback: FALLBACKS[body.kind] },
  };
  const googleCss = linkFor(head.family) || linkFor(body.family);
  const wanted = [head.family, body.family].filter((f, i, a) => f && a.indexOf(f) === i);
  if (googleCss) brand.fonts.googleCss = googleCss;
  else if (wanted.length) brand.fonts.googleCss = `https://fonts.googleapis.com/css2?${wanted.map((f) => `family=${f.replace(/ /g, '+')}`).join('&')}&display=swap`;
  note('fonts.heading', head.family ? (loaded.has((head.family || '').toLowerCase()) ? 'measured' : 'derived') : 'missing', head.family || FALLBACKS[head.kind], 'heading font');
  note('fonts.body', body.family ? 'measured' : 'missing', body.family || FALLBACKS[body.kind], 'body font');
  if (wanted.length) note('fonts.googleCss', googleCss ? 'measured' : 'needs-review', brand.fonts.googleCss, googleCss ? 'the site loads this font stylesheet' : 'guessed Google Fonts link. It is removed if Google does not have the font. Gmail ignores web fonts anyway and uses the fallback.');

  const type = headingType(heading);
  if (type) { brand.type = type; note('type.heading', 'measured', type, 'headline weight and letter spacing'); }

  // Logo
  const logo = pickLogo(probe);
  const headerDark = logo ? isDark(toHex(logo.bg) || bg) : isDark(bg);
  const hosted = logo && logo.kind === 'img' && logo.src && /^https:/i.test(logo.src) && !/^data:/i.test(logo.src);
  // An SVG or WebP logo cannot be shown by every email app, so it is turned into a PNG by the free wsrv.nl image proxy.
  const convert = hosted && /\.(svg|webp|avif)(\?|$)/i.test(logo.src);
  const logoSrc = hosted ? (convert ? (proxy ? proxied(logo.src, { width: 360, output: 'png' }) : null) : logo.src) : null;
  if (logoSrc) {
    const width = Math.max(60, Math.min(180, logo.w));
    brand.logo = headerDark ? { light: logoSrc, lightWidth: width } : { dark: logoSrc, width };
    note('logo', convert ? 'derived' : 'measured', logoSrc, convert ? 'The logo file is SVG or WebP, which some email apps cannot show, so it is served as a PNG through wsrv.nl, a free image proxy.' : `logo read from the page header (${headerDark ? 'light version for a dark header' : 'for a light background'})`);
  } else {
    const insecure = logo && logo.kind === 'img' && logo.src && !/^https:/i.test(logo.src) && !/\.svg(\?|$)/i.test(logo.src);
    const why = !logo ? 'No logo found.' : insecure ? 'The logo address is not https, and email apps need https images.' : 'The logo is drawn inline on the page, so it has no image address. The email shows the brand name as a text wordmark.';
    note('logo', 'missing', logo ? { kind: logo.kind, src: logo.src } : null, why);
    todo.push('Optional: set brand.logo.dark (or .light) to a hosted PNG of the logo. Until then the email shows the brand name as a text wordmark.');
  }

  // Links and navigation
  const sameSite = (u) => { try { return new URL(u).hostname.replace(/^www\./, '') === host.replace(/^www\./, ''); } catch (e) { return false; } };
  brand.nav = (probe.nav || []).filter((n) => /^https:/i.test(n.url) && sameSite(n.url)).slice(0, 4);
  if (brand.nav.length) note('nav', 'measured', brand.nav.map((n) => n.label), 'first links in the site header, used in the email footer');
  const booking = [...(probe.buttons || []), ...(probe.nav || []), ...(probe.footerLinks || [])].map((l) => l.href || l.url).find((u) => u && BOOKING_HOST.test(u));
  if (booking) { brand.links = { call: booking }; note('links.call', 'measured', booking, 'booking link found on the site'); }
  else todo.push('Ask for a booking link if the email should use @call (links.call). Otherwise use a full https link in each button.');
  const headerButton = (probe.buttons || []).find((b) => b.inHeader && toHex(b.bg) && b.href && /^https:/i.test(b.href) && b.label.length <= 24 && !COOKIE_LABEL.test(b.label));
  if (headerButton) brand.headerCta = { label: headerButton.label, url: headerButton.href, campaign: 'header' };
  brand.utm = { source: 'email', medium: 'email' };
  brand.mergeTags = [];

  // Footer and signature
  brand.footer = { privacyUrl: ((probe.footerLinks || []).find((l) => /privacy/i.test(l.label)) || {}).url || undefined };
  const footerBg = toHex(probe.footerBg);
  // A light footer card at the bottom of a dark email looks like a mistake, so a dark page keeps a dark footer.
  if (footerBg && distance(footerBg, bg) > 20 && !(isDark(bg) && !isDark(footerBg))) {
    const textOn = contrast(bg, footerBg) >= contrast(ink, footerBg) ? bg : ink;
    brand.colors.footerBg = footerBg;
    brand.colors.footerText = textOn;
    brand.colors.footerMuted = ensureContrast(mix(textOn, footerBg, 0.45), footerBg, 3);
    note('colors.footerBg', 'measured', footerBg, 'site footer background');
  } else {
    // On a light page the footer uses the heading colour. On a dark page that colour is light, so use the panel colour.
    const base = isDark(bg) ? panel : ink;
    brand.colors.footerBg = base;
    brand.colors.footerText = contrast(bg, base) >= 4.5 ? bg : (isDark(base) ? '#FFFFFF' : '#000000');
    brand.colors.footerMuted = ensureContrast(mix(brand.colors.footerText, base, 0.45), base, 3);
    note('colors.footerBg', 'derived', base, 'the site footer matches the page, or would clash with it, so the email footer uses a colour from the brand palette');
  }
  const legal = ((probe.footerText || '').match(/(?:©|\(c\))[^|\n]{0,160}|[A-Z][\w&.,' -]{2,60}\b(?:Inc|LLC|Ltd|Corp|Limited|GmbH|Pty|Co)\b\.?[^|\n]{0,140}/) || [])[0];
  note('footer.legal', 'missing', null, 'A commercial email must carry the sender\'s company name and postal address. This is never guessed.');
  todo.push('Ask for footer.legal: the company name and postal address that goes in the email footer. Required by anti-spam laws.');
  todo.push('Ask for the sender signature (name and title) if the email has a sign-off.');
  brand.assetBase = `${origin}/email-assets`;
  note('assetBase', 'needs-review', brand.assetBase, 'Email images must be hosted on https. Upload the images the email uses to this folder, or change this address to where you host them.');

  // The site's own photos, ready to use in an email with "@site-image" (no download, no hosting step).
  const photos = pickPhotos(probe, { proxy });
  if (photos.length) {
    brand.images = photos;
    note('images', 'measured', photos.map((p) => p.original).slice(0, 3), `${photos.length} photo${photos.length === 1 ? '' : 's'} found on the site. Use "@site-image" in a brief to place the best unused one.${photos.some((p) => p.src.startsWith('https://wsrv.nl/')) ? ' WebP photos are served as JPEG through wsrv.nl, a free image proxy.' : ''}`);
  } else {
    note('images', 'missing', null, 'No usable photos were found on the site. Use "@stock:<what the photo shows>" in a brief to get a free stock photo.');
  }

  const errors = validateBrand(brand);
  const candidates = {
    legalGuess: legal ? legal.replace(/\s+/g, ' ').trim() : null,
    primaryCta: primary ? { label: primary.label, url: primary.href } : null,
    images: (probe.images || []).map((i) => ({ src: i.src, alt: i.alt, width: i.w })),
    description: probe.description || null,
    heroHeadline: heading.text || null,
  };
  return { brand, report, todo, errors, ready: errors.length === 0, candidates };
}

module.exports = { derive, parseFont, fontNames, headingType };
