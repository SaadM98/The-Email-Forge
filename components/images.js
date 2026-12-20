'use strict';
// Images by request, not by address. A brief can say where a picture comes from instead of giving a URL:
//   "@site-image"      the best unused photo from the site itself (brand.images, found during extraction)
//   "@site-image:2"    the second photo in that list
//   "@stock:<words>"   a free stock photo of whatever the words describe, fetched before the build (scripts/stock.js)
// This file swaps those for real https addresses. It is pure: no network. The stock photos it needs come in as a map that the
// build step fetched ahead of time, so the same brief always builds the same email.

const SITE = /^@site-image(?::(\d+))?$/i;
const STOCK = /^@stock:\s*(.+)$/i;
const WITH_SRC = ['hero', 'image', 'media', 'video'];

/** Every place a brief can name an image: a block's src, or a posts item's image. */
function slots(brief) {
  const out = [];
  (brief.blocks || []).forEach((block, bi) => {
    if (block && WITH_SRC.includes(block.type) && typeof block.src === 'string') out.push({ bi, field: 'src', value: block.src });
    if (block && block.type === 'posts' && Array.isArray(block.items)) {
      block.items.forEach((item, ii) => { if (item && typeof item.image === 'string') out.push({ bi, ii, field: 'image', value: item.image }); });
    }
    if (block && block.type === 'gallery' && Array.isArray(block.items)) {
      block.items.forEach((item, ii) => { if (item && typeof item.src === 'string') out.push({ bi, ii, field: 'src', value: item.src }); });
    }
  });
  return out;
}

/** The distinct stock queries a brief asks for, so they can be fetched before the build. */
function stockQueries(brief) {
  const wanted = slots(brief).map((s) => (s.value.match(STOCK) || [])[1]).filter(Boolean).map((q) => q.trim());
  return [...new Set(wanted)];
}

const stockKey = (query) => query.trim().toLowerCase();

/**
 * Returns { brief, notes, errors }. The input brief is not changed.
 * stock: { "<query, lower case>": { src, alt, credit, license, provider } }
 */
function resolveImages(brand, brief, stock = {}) {
  const found = slots(brief);
  if (found.length === 0 || !found.some((s) => SITE.test(s.value) || STOCK.test(s.value))) return { brief, notes: [], errors: [] };

  const site = brand.images || [];
  const used = new Set();
  const notes = [];
  const errors = [];
  const alts = new Map();
  const chosen = new Map();
  const dropped = new Set();

  for (const slot of found) {
    const where = slot.ii === undefined ? `blocks[${slot.bi}].${slot.field}` : `blocks[${slot.bi}].items[${slot.ii}].${slot.field}`;
    const siteMatch = slot.value.match(SITE);
    const stockMatch = slot.value.match(STOCK);
    const key = `${slot.bi}:${slot.ii === undefined ? '' : slot.ii}`;
    if (siteMatch) {
      const index = siteMatch[1] ? Number(siteMatch[1]) - 1 : site.findIndex((_p, i) => !used.has(i));
      const photo = site[index];
      if (!photo) { errors.push(`${where}: "${slot.value}" needs a photo from the site, but ${site.length === 0 ? 'none were found on it' : 'there is no such photo'}. Use "@stock:<what the photo shows>" for a free stock photo, or an https address.`); continue; }
      used.add(index);
      chosen.set(key, photo.src);
      alts.set(key, photo.alt || '');
      if (photo.src.startsWith('https://wsrv.nl/')) notes.push({ level: 'info', rule: 'image-proxy', message: 'A site photo is a WebP file, so it is shown as a JPEG through wsrv.nl, a free image proxy. To avoid the proxy, put a JPG of it on your site.' });
    } else if (stockMatch) {
      const photo = stock[stockKey(stockMatch[1])];
      if (!photo) {
        // A hero's photo is a bonus, so without one the email still builds, text-led. Any other block is the photo itself, so that is an error.
        if ((brief.blocks[slot.bi] || {}).type === 'hero') {
          dropped.add(key);
          notes.push({ level: 'warn', rule: 'stock-photo', message: `${where}: no free stock photo was found for "${stockMatch[1].trim()}", so the hero has no photo. Try plainer words ("tea", not "loose leaf tea on a table"), or use "@site-image".` });
          continue;
        }
        errors.push(`${where}: no stock photo was fetched for "${stockMatch[1].trim()}". Build with scripts/build.js or scripts/serve.js (they fetch stock photos), and check the network. Plainer words ("tea", not "loose leaf tea on a table") find more.`);
        continue;
      }
      chosen.set(key, photo.src);
      alts.set(key, photo.alt || stockMatch[1].trim());
      if (photo.credit) notes.push({ level: 'info', rule: 'stock-photo', message: `${photo.credit}${photo.license ? ` (${photo.license})` : ''}. Free to use; credit is optional unless the licence says otherwise.` });
    }
  }
  if (errors.length) return { brief, notes, errors };

  const blocks = (brief.blocks || []).map((block, bi) => {
    const at = (ii) => `${bi}:${ii === undefined ? '' : ii}`;
    if (block && block.type === 'hero' && dropped.has(at())) {
      const { src, alt, ...rest } = block;
      return rest;
    }
    if (block && WITH_SRC.includes(block.type) && chosen.has(at())) {
      return { ...block, src: chosen.get(at()), alt: block.alt || alts.get(at()) || `${brand.name} photo` };
    }
    if (block && block.type === 'posts' && Array.isArray(block.items)) {
      return { ...block, items: block.items.map((item, ii) => (chosen.has(at(ii)) ? { ...item, image: chosen.get(at(ii)) } : item)) };
    }
    if (block && block.type === 'gallery' && Array.isArray(block.items)) {
      return { ...block, items: block.items.map((item, ii) => (chosen.has(at(ii)) ? { ...item, src: chosen.get(at(ii)), alt: item.alt || alts.get(at(ii)) || item.title } : item)) };
    }
    return block;
  });
  return { brief: { ...brief, blocks }, notes, errors };
}

// Compositions that read better with a photo on the hero. The rest (letters, notes, receipts, stat-led pages) stay as they are.
const PHOTO_FRIENDLY = ['announcement', 'editorial', 'showcase', 'split', 'invitation', 'sequence'];

/**
 * When the email has a hero but no photo anywhere, and the site has photos of its own, put the best unused one on the hero.
 * Site photos only, never a guessed stock photo: a picture from the sender's own site is always theirs and always on-topic enough.
 * Returns { src, alt, note } or null. brief.photo === false turns it off.
 */
function autoHeroPhoto(brand, brief, composition) {
  if (!PHOTO_FRIENDLY.includes(composition) || brief.photo === false) return null;
  const blocks = brief.blocks || [];
  const hero = blocks.find((b) => b && b.type === 'hero');
  if (!hero || hero.src) return null;
  const hasPhoto = blocks.some((b) => b && ['image', 'media', 'video'].includes(b.type) && b.src)
    || blocks.some((b) => b && b.type === 'posts' && (b.items || []).some((i) => i && i.image))
    || blocks.some((b) => b && b.type === 'gallery' && (b.items || []).some((i) => i && i.src));
  const site = (brand.images || []).filter((p) => p && typeof p.src === 'string');
  if (hasPhoto || site.length === 0) return null;
  const photo = site[0];
  return {
    src: photo.src,
    alt: photo.alt || `${brand.name} photo`,
    note: { level: 'info', rule: 'auto-photo', message: `The site's best photo was added to the hero, because a ${composition} email reads better with one. Set "photo": false in the brief to leave it out, or set the hero's "src" to choose another.` },
  };
}

module.exports = { resolveImages, stockQueries, stockKey, autoHeroPhoto, PHOTO_FRIENDLY, SITE, STOCK };
