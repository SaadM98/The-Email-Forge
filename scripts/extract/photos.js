'use strict';
// The site's own photos, chosen and made safe for email without any manual step.
//
// probe.js lists every sizeable image on the page. This file ranks them (big, near the top, landscape, not a logo or an icon),
// removes duplicates, and gives each one an address email apps can show:
//   - a Next.js image address already serves JPEG to clients that cannot show WebP, so it is kept (at a safe width);
//   - a WebP or AVIF file goes through wsrv.nl, a free open image proxy, which hands back a JPEG;
//   - anything else is used as it is, because it is already hosted on the site's own https address.
// verifyPhotos() then fetches each address and keeps only those that really load as an image, so a site that blocks
// hotlinking or a dead address never reaches an email.

const PROXY = 'https://wsrv.nl/';
const SKIP_NAME = /(icon|sprite|avatar|logo|favicon|badge|flag|pixel|tracking|spacer|blank|placeholder|loading|emoji|arrow|rating|headshot|thumb(nail)?[-_]?\d)/i;
const MAX_PHOTOS = 8;
const MIN_NATURAL_WIDTH = 500;
const MIN_RENDERED_WIDTH = 300;
const MIN_RENDERED_HEIGHT = 120;
const MAX_BYTES = 2500000;

const isHttps = (url) => /^https:\/\//i.test(url || '');
const extension = (url) => (((String(url).split('?')[0].match(/\.([a-z0-9]+)$/i)) || [])[1] || '').toLowerCase();
const isNextImage = (url) => { try { return /\/_next\/image$/.test(new URL(url).pathname); } catch (e) { return false; } };

/** What identifies a photo. A Next.js address wraps the real file in ?url= and differs only by size, so compare the real file. */
function identity(src) {
  try {
    const u = new URL(src);
    const inner = u.searchParams.get('url');
    if (isNextImage(src) && inner) return new URL(inner, u.origin).href;
    return `${u.origin}${u.pathname}`;
  } catch (e) { return src; }
}

/** The proxy address that turns any image (WebP, AVIF, SVG) into a JPEG or PNG of a sensible size. */
function proxied(src, { width = 1200, output = 'jpg' } = {}) {
  return `${PROXY}?url=${encodeURIComponent(src)}&w=${width}&output=${output}&q=82`;
}

/**
 * Addresses to try for one photo, best first. verifyPhotos keeps the first that loads.
 * proxy: false never sends an address to wsrv.nl; a WebP or AVIF photo is then dropped, because Outlook desktop cannot show it.
 */
function addressesFor(src, { proxy = true } = {}) {
  if (!isHttps(src)) return [];
  if (isNextImage(src)) {
    const u = new URL(src);
    const wide = new URL(src);
    wide.searchParams.set('w', '1080');
    wide.searchParams.set('q', '80');
    return [...new Set([wide.href, u.href])];
  }
  if (['webp', 'avif'].includes(extension(src))) return proxy ? [proxied(src)] : [];
  if (extension(src) === 'gif') return [];
  return [src];
}

/** A logo or icon file name, or a path that suggests one. */
const looksLikeLogo = (src, logos) => SKIP_NAME.test(String(src).split('?')[0]) || (logos || []).some((l) => l.src && identity(l.src) === identity(src));

/** Rank the page's images. Pure: the probe's JSON in, a list of photos out. */
function pickPhotos(probe, { proxy = true } = {}) {
  const found = [];
  for (const p of probe.photos || []) {
    if (!isHttps(p.src) || p.inNav || p.inFooter) continue;
    if (looksLikeLogo(p.src, probe.logos)) continue;
    if ((p.naturalW || 0) > 0 && p.naturalW < MIN_NATURAL_WIDTH) continue;
    if (p.w < MIN_RENDERED_WIDTH || p.h < MIN_RENDERED_HEIGHT) continue;
    const aspect = p.w / p.h;
    if (aspect < 0.5 || aspect > 3.6) continue;
    found.push({ ...p, aspect });
  }
  if (isHttps(probe.ogImage) && !looksLikeLogo(probe.ogImage, probe.logos)) {
    found.push({ kind: 'og', src: probe.ogImage, alt: '', w: 1200, h: 630, naturalW: 1200, naturalH: 630, y: 0, aspect: 1.9 });
  }
  const scored = found.map((p) => {
    const area = Math.min(p.w * p.h, 1200 * 800) / (1200 * 800);
    const landscape = p.aspect >= 1.2 && p.aspect <= 2.4 ? 1 : p.aspect >= 0.9 && p.aspect < 1.2 ? 0.5 : 0.2;
    const top = p.y < 900 ? 1.5 : p.y < 1800 ? 0.5 : 0;
    return { ...p, score: area * 4 + landscape + top + (p.kind === 'og' ? 1.5 : 0) + (p.alt ? 0.5 : 0) };
  }).sort((a, b) => b.score - a.score);

  const seen = new Set();
  const photos = [];
  for (const p of scored) {
    const id = identity(p.src);
    if (seen.has(id)) continue;
    const tries = addressesFor(p.src, { proxy });
    if (tries.length === 0) continue;
    seen.add(id);
    photos.push({
      src: tries[0], tries, original: p.src, alt: p.alt || '',
      width: p.naturalW || p.w, height: p.naturalH || p.h,
      kind: photos.length === 0 && p.aspect >= 1.2 ? 'hero' : 'photo',
    });
    if (photos.length >= MAX_PHOTOS) break;
  }
  return photos;
}

/**
 * Fetch each photo's addresses and keep the first one that loads as an image under a size limit. Photos with none are dropped.
 * Returns { photos, dropped }. fetchFn is injectable so tests need no network.
 */
async function verifyPhotos(photos, fetchFn = fetch) {
  const kept = [];
  const dropped = [];
  for (const photo of photos) {
    let working = null;
    for (const url of photo.tries || [photo.src]) {
      try {
        const response = await fetchFn(url, { method: 'GET', redirect: 'follow', signal: AbortSignal.timeout(12000), headers: { Accept: 'image/jpeg,image/png,image/*;q=0.8' } });
        const type = response.headers.get('content-type') || '';
        const length = Number(response.headers.get('content-length')) || 0;
        if (response.ok && /^image\/(jpeg|jpg|png)/i.test(type) && (length === 0 || length <= MAX_BYTES)) { working = url; break; }
      } catch (e) { /* try the next address */ }
    }
    if (working) { const { tries, ...rest } = photo; kept.push({ ...rest, src: working }); } else dropped.push(photo.original);
  }
  return { photos: kept, dropped };
}

module.exports = { pickPhotos, verifyPhotos, addressesFor, proxied, identity, PROXY };
