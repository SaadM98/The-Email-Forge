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
  contents: () => [],
  checklist: (r, b) => lines(String(b.label).toUpperCase(), clean(b.title).replace(/\n/g, ' '), '', b.items.flatMap((i) => [`[x] ${clean(i.title)}${i.body ? `: ${clean(i.body)}` : ''}`])),
  faq: (r, b) => lines(String(b.label).toUpperCase(), clean(b.title).replace(/\n/g, ' '), '', b.items.flatMap((i) => [clean(i.title), clean(i.body), ''])),
  compare: (r, b) => lines(String(b.label).toUpperCase(), clean(b.title).replace(/\n/g, ' '), '', b.items.flatMap((i) => [clean(i.title), ...String(i.body).split(/\r?\n/).map((l) => `- ${clean(l)}`), ''])),
  details: (r, b) => lines(b.title ? clean(b.title).replace(/\n/g, ' ') : null, b.items.map((i) => `${i.label}: ${clean(i.value)}`)),
  links: (r, b) => lines(String(b.label).toUpperCase(), clean(b.title).replace(/\n/g, ' '), '', b.items.flatMap((i) => [clean(i.title), i.body ? clean(i.body) : null, r(i.url), ''])),
  banner: (r, b) => lines(b.label ? String(b.label).toUpperCase() : null, clean(b.title).replace(/\n/g, ' '), b.body ? clean(b.body) : null, button(r, b.primary)),
  media: (r, b) => lines(b.label ? String(b.label).toUpperCase() : null, clean(b.title).replace(/\n/g, ' '), clean(b.body), b.url ? `${b.linkLabel || 'Read more'}: ${r(b.url)}` : null),
  columns: (r, b) => lines(b.title ? clean(b.title).replace(/\n/g, ' ') : null, b.items.flatMap((i) => [`${clean(i.title)}: ${clean(i.body)}`])),
  ps: (r, b) => [`P.S. ${clean(b.body)}`],
  table: (r, b) => lines(b.title ? clean(b.title).replace(/\n/g, ' ') : null, b.columns.join(' | '), b.rows.map((row) => row.map(clean).join(' | ')), b.total ? b.total.map(clean).join(' | ') : null),
  pricing: (r, b) => lines(b.title ? clean(b.title).replace(/\n/g, ' ') : null, '', b.items.flatMap((i) => [`${clean(i.name)}: ${clean(i.price)}${i.period ? ` ${i.period}` : ''}`, ...(i.body ? String(i.body).split(/\r?\n/).map((l) => `- ${clean(l)}`) : []), i.primary ? button(r, i.primary) : null, ''])),
  countdown: (r, b) => lines(b.title ? clean(b.title).replace(/\n/g, ' ') : null, b.items.map((i) => `${i.value} ${i.label}`).join('  ')),
  video: (r, b) => lines(`${b.label || 'Watch the video'}${b.duration ? ` (${b.duration})` : ''}: ${r(b.url)}`),
  code: (r, b) => lines(b.label ? String(b.label).toUpperCase() : null, b.value, b.note ? clean(b.note) : null),
  callout: (r, b) => lines(clean(b.title).replace(/\n/g, ' '), clean(b.body), button(r, b.primary)),
  fineprint: (r, b) => [clean(b.body)],
  progress: (r, b) => lines(b.title ? clean(b.title).replace(/\n/g, ' ') : null, `${clean(b.label)}: ${b.percent}%`, b.caption ? clean(b.caption) : null),
  social: (r, b) => b.items.map((i) => `${i.label}: ${r(i.url)}`),
  cards: (r, b) => lines(String(b.label).toUpperCase(), clean(b.title).replace(/\n/g, ' '), '', b.items.flatMap((i) => [`* ${clean(i.title)} (${i.label})`, `  ${clean(i.body)}`, ''])),
  grid: (r, b) => lines(String(b.label).toUpperCase(), clean(b.title).replace(/\n/g, ' '), '', b.items.flatMap((i) => [`* ${clean(i.title)}: ${clean(i.body)}`])),
  pair: (r, b) => b.items.flatMap((i) => [`${String(i.label).toUpperCase()}: ${clean(i.title)}`, clean(i.body), '']),
  feature: (r, b) => lines(String(b.label).toUpperCase(), clean(b.title).replace(/\n/g, ' '), clean(b.body)),
  paragraph: (r, b) => [clean(b.body)],
  timeline: (r, b) => lines(String(b.label).toUpperCase(), clean(b.title).replace(/\n/g, ' '), '', b.items.flatMap((i) => [`${i.tag}: ${clean(i.title)}`, `  ${clean(i.body)}`, ''])),
  spotlight: (r, b) => lines(String(b.label).toUpperCase(), clean(b.title), clean(b.body), `${b.linkLabel || 'Read more'}: ${r(b.url)}`),
  posts: (r, b) => lines(String(b.label).toUpperCase(), clean(b.title).replace(/\n/g, ' '), '', b.items.flatMap((i) => [clean(i.title), r(i.url), ''])),
  gallery: (r, b) => lines(b.label ? String(b.label).toUpperCase() : null, b.title ? clean(b.title).replace(/\n/g, ' ') : null, '', b.items.flatMap((i) => [`${clean(i.title)}${i.price ? ` (${i.price})` : ''}`, ...(i.body ? [`  ${clean(i.body)}`] : []), ...(i.url ? [`  ${r(i.url)}`] : []), ''])),
  stats: (r, b) => b.items.map((i) => `${i.value}  ${clean(i.label)}`),
  quote: (r, b) => lines(b.rating ? `${'*'.repeat(Math.round(b.rating))} (${Math.round(b.rating)}/5)` : null, `"${clean(b.quote)}"`, `- ${b.name}${b.role ? `, ${b.role}` : ''}`),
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
  out.push(brand.footer.legal, clean(brief.reason));
  if (brand.footer.unsubscribe !== false) out.push('', 'Unsubscribe: {{unsubscribe_link}}');
  return `${out.join('\n').replace(/\n{3,}/g, '\n\n').trim()}\n`;
}

module.exports = { toPlainText };
