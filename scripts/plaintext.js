'use strict';
// The plain-text twin of an email. Most senders want one: it is what spam filters and some readers use,
// and a missing text version is a small deliverability penalty. Built from the brief, not scraped from the HTML.

const { linkResolver, assetUrl } = require('../components/util');

const clean = (s) => String(s).replace(/\*\*(.+?)\*\*/g, '$1');
const lines = (...parts) => parts.flat().filter((p) => p !== null && p !== undefined);
const button = (resolve, b) => (b ? `${b.label}: ${resolve(b.url)}` : null);
const rule = '------------------------------';

const TEXT_BLOCKS = {
  hero: (r, b) => lines(String(b.eyebrow).toUpperCase(), '', clean(b.title).toUpperCase(), '', clean(b.sub), '', button(r, b.primary), button(r, b.secondary), b.note ? `\n${clean(b.note)}` : null),
  image: () => [],
  divider: () => [],
  cards: (r, b) => lines(String(b.label).toUpperCase(), clean(b.title).replace(/\n/g, ' '), '', b.items.flatMap((i) => [`* ${clean(i.title)} (${i.label})`, `  ${clean(i.body)}`, ''])),
  grid: (r, b) => lines(String(b.label).toUpperCase(), clean(b.title).replace(/\n/g, ' '), '', b.items.flatMap((i) => [`* ${clean(i.title)}: ${clean(i.body)}`])),
  pair: (r, b) => b.items.flatMap((i) => [`${String(i.label).toUpperCase()}: ${clean(i.title)}`, clean(i.body), '']),
  feature: (r, b) => lines(String(b.label).toUpperCase(), clean(b.title).replace(/\n/g, ' '), clean(b.body)),
  paragraph: (r, b) => [clean(b.body)],
  timeline: (r, b) => lines(String(b.label).toUpperCase(), clean(b.title).replace(/\n/g, ' '), '', b.items.flatMap((i) => [`${i.tag}: ${clean(i.title)}`, `  ${clean(i.body)}`, ''])),
  spotlight: (r, b) => lines(String(b.label).toUpperCase(), clean(b.title), clean(b.body), `${b.linkLabel || 'Read more'}: ${r(b.url)}`),
  posts: (r, b) => lines(String(b.label).toUpperCase(), clean(b.title).replace(/\n/g, ' '), '', b.items.flatMap((i) => [clean(i.title), r(i.url), ''])),
  stats: (r, b) => b.items.map((i) => `${i.value}  ${clean(i.label)}`),
  quote: (r, b) => [`"${clean(b.quote)}"`, `- ${b.name}${b.role ? `, ${b.role}` : ''}`],
  steps: (r, b) => lines(String(b.label).toUpperCase(), clean(b.title).replace(/\n/g, ' '), '', b.items.flatMap((i, n) => [`${n + 1}. ${clean(i.title)}`, `   ${clean(i.body)}`])),
  offer: (r, b) => lines(clean(b.title).replace(/\n/g, ' '), b.body ? clean(b.body) : null, b.code ? `Code: ${b.code}` : null, button(r, b.primary)),
  button: (r, b) => lines(button(r, b.primary), button(r, b.secondary)),
  signoff: (r, b, brand) => lines(clean(b.body), '', (brand.signature || {}).name || null, (brand.signature || {}).title || null),
  closing: (r, b) => lines(clean(b.title).replace(/\n/g, ' '), clean(b.sub), '', button(r, b.primary), button(r, b.secondary)),
};

function toPlainText(brand, brief) {
  const resolve = linkResolver(brand, brief.campaign);
  const out = [brand.name.toUpperCase(), rule, ''];
  for (const block of brief.blocks) {
    const part = TEXT_BLOCKS[block.type](resolve, block, brand, assetUrl);
    if (part.length) out.push(...part, '', rule, '');
  }
  out.push(brand.footer.legal, clean(brief.reason), '', 'Unsubscribe: {{unsubscribe_link}}');
  return `${out.join('\n').replace(/\n{3,}/g, '\n\n').trim()}\n`;
}

module.exports = { toPlainText };
