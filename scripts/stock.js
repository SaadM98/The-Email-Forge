'use strict';
// Free stock photos, fetched on their own when a brief asks for "@stock:<what the photo shows>".
//
// Sources, tried in this order:
//   1. Pexels    if PEXELS_API_KEY is set (a free key, instant sign-up). Best quality.
//   2. Unsplash  if UNSPLASH_ACCESS_KEY is set (a free key). Best quality.
//   3. Openverse no key needed. Only public-domain and CC0 photos, so no credit is required. Good enough, not great.
// Every photo is checked to load as a JPEG or PNG of a sensible size before it is used.
// The choice is saved next to the brief (.email-forge-images.json), so the same brief keeps the same photo.

const fs = require('fs');
const path = require('path');
const { stockQueries, stockKey } = require('../components/images');

const CACHE_FILE = '.email-forge-images.json';
const MAX_BYTES = 1500000;
const MIN_WIDTH = 900;
const TIMEOUT_MS = 15000;
// Openverse sources that tend to hold real photographs, best first. Wikimedia is last because it mixes in paintings and scans.
const OPENVERSE_PREFERRED = ['stocksnap', 'rawpixel', 'wordpress', 'flickr', 'wikimedia'];

const clean = (text) => String(text || '').replace(/<[^>]*>/g, ' ').replace(/\s+/g, ' ').trim();
const getJson = async (fetchFn, url, headers = {}) => {
  const response = await fetchFn(url, { headers: { Accept: 'application/json', ...headers }, signal: AbortSignal.timeout(TIMEOUT_MS) });
  if (!response.ok) throw new Error(`${new URL(url).hostname} answered ${response.status}`);
  return response.json();
};

/** True when the address answers 200 with a JPEG or PNG that is not too heavy for an email. */
async function loadsAsImage(url, fetchFn) {
  try {
    const response = await fetchFn(url, { method: 'GET', redirect: 'follow', signal: AbortSignal.timeout(TIMEOUT_MS), headers: { Accept: 'image/jpeg,image/png,image/*;q=0.8' } });
    const type = response.headers.get('content-type') || '';
    const length = Number(response.headers.get('content-length')) || 0;
    return response.ok && /^image\/(jpeg|jpg|png)/i.test(type) && (length === 0 || length <= MAX_BYTES);
  } catch (e) { return false; }
}

async function fromPexels(query, key, fetchFn) {
  const data = await getJson(fetchFn, `https://api.pexels.com/v1/search?query=${encodeURIComponent(query)}&orientation=landscape&size=large&per_page=15`, { Authorization: key });
  return (data.photos || []).filter((p) => p.width >= MIN_WIDTH && p.src && p.src.large2x).map((p) => ({
    src: p.src.large2x, alt: clean(p.alt) || query, width: p.width, height: p.height, provider: 'Pexels',
    credit: `Photo by ${p.photographer} on Pexels`, license: 'Pexels licence',
  }));
}

async function fromUnsplash(query, key, fetchFn) {
  const data = await getJson(fetchFn, `https://api.unsplash.com/search/photos?query=${encodeURIComponent(query)}&orientation=landscape&per_page=15`, { Authorization: `Client-ID ${key}` });
  return (data.results || []).filter((p) => p.width >= MIN_WIDTH && p.urls && p.urls.regular).map((p) => ({
    src: p.urls.regular, alt: clean(p.alt_description) || query, width: p.width, height: p.height, provider: 'Unsplash',
    credit: `Photo by ${(p.user || {}).name || 'an Unsplash photographer'} on Unsplash`, license: 'Unsplash licence', ping: (p.links || {}).download_location,
  }));
}

async function fromOpenverse(query, fetchFn) {
  const url = `https://api.openverse.org/v1/images/?q=${encodeURIComponent(query)}&license=cc0,pdm&mature=false&page_size=20&aspect_ratio=wide&size=large`;
  const data = await getJson(fetchFn, url);
  const rank = (p) => { const i = OPENVERSE_PREFERRED.indexOf(p.provider); return i === -1 ? OPENVERSE_PREFERRED.length : i; };
  return (data.results || [])
    .filter((p) => /^https:/i.test(p.url || '') && (p.width || 0) >= MIN_WIDTH && /^(jpe?g|png)$/i.test(p.filetype || ''))
    .sort((a, b) => rank(a) - rank(b))
    .map((p) => ({
      src: p.url, alt: clean(p.title) && !/[<>]/.test(p.title || '') ? clean(p.title).slice(0, 100) : query, width: p.width, height: p.height,
      provider: 'Openverse', credit: `Photo: ${clean(p.title).slice(0, 60) || 'untitled'}, ${p.creator || 'unknown'} via ${p.provider}`, license: p.license === 'cc0' ? 'CC0, no credit needed' : 'public domain',
    }));
}

/**
 * One photo for a query, or null. Uses the first source that has a key, then Openverse.
 * env and fetchFn are injectable so tests need no network and no keys.
 */
const FILLER = new Set(['a', 'an', 'the', 'of', 'on', 'in', 'with', 'and', 'for', 'to', 'at']);

/** The query, then simpler wordings of it ("loose leaf tea" tries "leaf tea", then "tea"), because free libraries match plain words best. */
function wordings(query) {
  const words = String(query).toLowerCase().split(/\s+/).filter((w) => w && !FILLER.has(w));
  const out = [String(query).trim()];
  for (let i = 1; i < words.length && out.length < 3; i += 1) out.push(words.slice(i).join(' '));
  return [...new Set(out.filter(Boolean))];
}

/** The first photo any source has for the query, trying simpler wordings when the exact one finds nothing. */
async function findPhoto(query, options = {}) {
  for (const wording of wordings(query)) {
    const photo = await findExact(wording, options);
    // The alt text stays what the writer asked for, even when a plainer wording found the photo.
    if (photo) return photo.alt === wording ? { ...photo, alt: String(query).trim() } : photo;
  }
  return null;
}

async function findExact(query, { env = process.env, fetchFn = fetch } = {}) {
  const sources = [];
  if (env.PEXELS_API_KEY) sources.push(() => fromPexels(query, env.PEXELS_API_KEY, fetchFn));
  if (env.UNSPLASH_ACCESS_KEY) sources.push(() => fromUnsplash(query, env.UNSPLASH_ACCESS_KEY, fetchFn));
  sources.push(() => fromOpenverse(query, fetchFn));
  for (const source of sources) {
    let candidates = [];
    try { candidates = await source(); } catch (e) { continue; }
    for (const photo of candidates.slice(0, 8)) {
      if (await loadsAsImage(photo.src, fetchFn)) {
        // Unsplash asks to be told when a photo is used. Best effort: a failure here never stops the email.
        if (photo.ping && env.UNSPLASH_ACCESS_KEY) fetchFn(photo.ping, { headers: { Authorization: `Client-ID ${env.UNSPLASH_ACCESS_KEY}` }, signal: AbortSignal.timeout(5000) }).catch(() => {});
        const { ping, ...rest } = photo;
        return rest;
      }
    }
  }
  return null;
}

const cachePath = (briefPath) => path.join(path.dirname(path.resolve(briefPath)), CACHE_FILE);
function readCache(file) {
  try { return JSON.parse(fs.readFileSync(file, 'utf8')); } catch (e) { return {}; }
}

/**
 * Fetches a stock photo for every "@stock:" in the brief that is not already saved, and returns the whole map { query: photo }.
 * Photos that could not be found are left out (the build then says which request failed).
 */
async function prefetchStock(brief, { briefPath, env = process.env, fetchFn = fetch } = {}) {
  const queries = stockQueries(brief);
  if (queries.length === 0) return {};
  const file = briefPath ? cachePath(briefPath) : null;
  const saved = file ? readCache(file) : {};
  const result = {};
  let changed = false;
  for (const query of queries) {
    const key = stockKey(query);
    if (saved[key] && saved[key].src) { result[key] = saved[key]; continue; }
    const photo = await findPhoto(query, { env, fetchFn });
    if (photo) { result[key] = photo; saved[key] = photo; changed = true; }
  }
  if (file && changed) fs.writeFileSync(file, `${JSON.stringify(saved, null, 2)}\n`);
  return result;
}

module.exports = { findPhoto, prefetchStock, loadsAsImage, CACHE_FILE };
