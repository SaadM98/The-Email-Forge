'use strict';
// Checks brand.json and brief.json before anything is rendered, with errors an agent can act on.
// Returns arrays of plain-English problems. Empty array means valid.

const { BLOCK_TYPES } = require('../components/blocks');

const HEX = /^#[0-9a-fA-F]{6}$/;
const HTTPS = /^https:\/\//i;

const BLOCK_FIELDS = {
  hero: ['eyebrow', 'title', 'sub'],
  image: ['src', 'alt'],
  cards: ['label', 'title', 'items'],
  grid: ['label', 'title', 'items'],
  pair: ['items'],
  feature: ['label', 'title', 'body'],
  paragraph: ['body'],
  timeline: ['label', 'title', 'items'],
  spotlight: ['label', 'title', 'body', 'url'],
  posts: ['label', 'title', 'items'],
  gallery: ['items'],
  stats: ['items'],
  quote: ['quote', 'name'],
  steps: ['label', 'title', 'items'],
  offer: ['title'],
  button: [],
  divider: [],
  contents: ['items'],
  checklist: ['label', 'title', 'items'],
  faq: ['label', 'title', 'items'],
  compare: ['label', 'title', 'items'],
  details: ['items'],
  links: ['label', 'title', 'items'],
  banner: ['title'],
  media: ['src', 'alt', 'title', 'body'],
  columns: ['items'],
  ps: ['body'],
  signoff: ['body'],
  closing: ['title', 'sub'],
  table: [],
  pricing: ['items'],
  countdown: ['items'],
  video: ['src', 'alt', 'url'],
  code: ['value'],
  callout: ['title', 'body'],
  fineprint: ['body'],
  progress: ['label'],
  social: ['items'],
};

const ITEM_FIELDS = {
  contents: ['title'],
  checklist: ['title'],
  faq: ['title', 'body'],
  compare: ['title', 'body'],
  details: ['label', 'value'],
  links: ['title', 'url'],
  columns: ['title', 'body'],
  stats: ['value', 'label'],
  steps: ['title', 'body'],
  cards: ['label', 'title', 'body'],
  grid: ['title', 'body'],
  pair: ['label', 'title', 'body'],
  timeline: ['tag', 'title', 'body'],
  posts: ['image', 'title', 'url'],
  gallery: ['src', 'title'],
  pricing: ['name', 'price'],
  countdown: ['value', 'label'],
  social: ['label', 'url'],
};

const isText = (v) => typeof v === 'string' && v.trim().length > 0;

function validateBrand(brand) {
  const errors = [];
  if (!brand || typeof brand !== 'object') return ['brand.json must be a JSON object.'];
  if (!isText(brand.name)) errors.push('brand.name is required.');
  if (!HTTPS.test(brand.url || '')) errors.push('brand.url must be the site address starting with https://.');
  // A logo is optional: without one the email shows the brand name as a wordmark. If given it must be a hosted https image.
  const logo = brand.logo || {};
  for (const key of ['dark', 'light']) {
    if (logo[key] && !HTTPS.test(logo[key])) errors.push(`brand.logo.${key} must be an https:// image URL. Email clients cannot show inline SVG, so host a PNG.`);
  }
  for (const key of ['bg', 'ink', 'text', 'muted', 'panel', 'border', 'line']) {
    if (!HEX.test((brand.colors || {})[key] || '')) errors.push(`brand.colors.${key} must be a 6-digit hex colour like #FFFFFF.`);
  }
  if (brand.images !== undefined) {
    if (!Array.isArray(brand.images)) errors.push('brand.images must be a list of photos.');
    else brand.images.forEach((img, i) => { if (!img || !HTTPS.test(img.src || '')) errors.push(`brand.images[${i}].src must be an https:// image URL.`); });
  }
  if (!brand.footer || !isText(brand.footer.legal)) errors.push('brand.footer.legal (company name and postal address) is required: commercial email must carry one.');
  if (brand.footer && brand.footer.image && !HTTPS.test(brand.footer.image) && !brand.assetBase) errors.push('brand.footer.image is relative, so brand.assetBase is required.');
  if (brand.footer && brand.footer.unsubscribe !== undefined && typeof brand.footer.unsubscribe !== 'boolean') errors.push('brand.footer.unsubscribe must be true or false.');
  return errors;
}

function checkLink(path, url, errors) {
  if (!isText(url)) { errors.push(`${path}: a link is required.`); return; }
  if (!/^(@|https:\/\/|mailto:|tel:|\{\{)/i.test(url)) errors.push(`${path}: "${url}" must start with @, https://, mailto:, tel: or a {{merge_tag}}.`);
}

function checkButton(path, button, errors) {
  if (!button) return;
  if (!isText(button.label)) errors.push(`${path}.label is required.`);
  checkLink(`${path}.url`, button.url, errors);
}

/** Checks for the utility blocks: their shapes are stricter than a list of items. */
function checkNotice(brand, block, where, errors) {
  const count = (min, max) => Array.isArray(block.items) && (block.items.length < min || block.items.length > max) && errors.push(`${where} (${block.type}) needs ${min} to ${max} items.`);
  if (block.type === 'table') {
    const cols = block.columns;
    if (!Array.isArray(cols) || cols.length < 2 || cols.length > 4 || !cols.every(isText)) { errors.push(`${where} (table).columns must be 2 to 4 text headings.`); return; }
    if (!Array.isArray(block.rows) || block.rows.length === 0) { errors.push(`${where} (table).rows is required.`); return; }
    block.rows.forEach((row, i) => { if (!Array.isArray(row) || row.length !== cols.length || !row.every((c) => isText(String(c)))) errors.push(`${where}.rows[${i}] must have ${cols.length} text cells, one per column.`); });
    if (block.total !== undefined && (!Array.isArray(block.total) || block.total.length !== cols.length)) errors.push(`${where} (table).total must have ${cols.length} cells, one per column.`);
  }
  if (block.type === 'pricing') {
    count(2, 3);
    (block.items || []).forEach((item, i) => {
      if (item && item.highlight !== undefined && typeof item.highlight !== 'boolean') errors.push(`${where}.items[${i}].highlight must be true or false.`);
      if (item && item.primary) checkButton(`${where}.items[${i}].primary`, item.primary, errors);
    });
  }
  if (block.type === 'countdown') count(2, 4);
  if (block.type === 'social') count(2, 6);
  if (block.type === 'callout') {
    if (block.tone !== undefined && !['info', 'warning', 'success'].includes(block.tone)) errors.push(`${where} (callout).tone must be "info", "warning" or "success".`);
    checkButton(`${where}.primary`, block.primary, errors);
  }
  if (block.type === 'progress' && !(typeof block.percent === 'number' && block.percent >= 0 && block.percent <= 100)) errors.push(`${where} (progress).percent must be a number from 0 to 100.`);
  if (block.type === 'video') {
    checkLink(`${where}.url`, block.url, errors);
    if (isText(block.src) && !HTTPS.test(block.src) && !brand.assetBase) errors.push(`${where}.src is relative, so brand.assetBase is required.`);
  }
  if (block.type === 'quote' && block.rating !== undefined && !(typeof block.rating === 'number' && block.rating >= 1 && block.rating <= 5)) errors.push(`${where} (quote).rating must be a number from 1 to 5.`);
}

function checkBlock(brand, block, index, errors) {
  const where = `blocks[${index}]`;
  if (!block || typeof block !== 'object' || !BLOCK_TYPES.includes(block.type)) {
    errors.push(`${where}.type must be one of: ${BLOCK_TYPES.join(', ')}.`);
    return;
  }
  for (const field of BLOCK_FIELDS[block.type]) {
    const value = block[field];
    if (field === 'items' ? !Array.isArray(value) || value.length === 0 : !isText(value)) errors.push(`${where} (${block.type}).${field} is required.`);
  }
  const itemFields = ITEM_FIELDS[block.type];
  if (itemFields && Array.isArray(block.items)) {
    block.items.forEach((item, i) => {
      for (const field of itemFields) if (!isText((item || {})[field])) errors.push(`${where}.items[${i}].${field} is required.`);
      if (['posts', 'links', 'social'].includes(block.type)) checkLink(`${where}.items[${i}].url`, (item || {}).url, errors);
    });
  }
  if (block.type === 'compare' && Array.isArray(block.items) && block.items.length !== 2) errors.push(`${where} (compare) needs exactly 2 items: the old way and the new way.`);
  if (block.type === 'gallery' && Array.isArray(block.items)) {
    if (block.items.length < 2 || block.items.length > 8) errors.push(`${where} (gallery) needs 2 to 8 items.`);
    if (block.columns !== undefined && ![2, 3].includes(block.columns)) errors.push(`${where} (gallery).columns must be 2 or 3.`);
    block.items.forEach((item, i) => {
      if (item && isText(item.src) && !HTTPS.test(item.src) && !/^@(site-image|stock:)/i.test(item.src) && !brand.assetBase) errors.push(`${where}.items[${i}].src is relative, so brand.assetBase is required.`);
      if (item && item.url) checkLink(`${where}.items[${i}].url`, item.url, errors);
    });
  }
  if (block.type === 'columns' && Array.isArray(block.items) && (block.items.length < 2 || block.items.length > 3)) errors.push(`${where} (columns) needs 2 or 3 items.`);
  if (block.type === 'media' && block.side !== undefined && !['left', 'right'].includes(block.side)) errors.push(`${where} (media).side must be "left" or "right".`);
  if (block.type === 'banner') checkButton(`${where}.primary`, block.primary, errors);
  if (block.type === 'pair' && Array.isArray(block.items) && block.items.length !== 2) errors.push(`${where} (pair) needs exactly 2 items.`);
  if (['image', 'media', 'hero'].includes(block.type) && isText(block.src) && !HTTPS.test(block.src) && !brand.assetBase) errors.push(`${where}.src is relative, so brand.assetBase is required.`);
  if (['image', 'media'].includes(block.type) && block.url) checkLink(`${where}.url`, block.url, errors);
  if (block.type === 'spotlight') checkLink(`${where}.url`, block.url, errors);
  checkNotice(brand, block, where, errors);
  if (block.type === 'stats' && Array.isArray(block.items) && (block.items.length < 2 || block.items.length > 4)) errors.push(`${where} (stats) needs 2 to 4 items.`);
  if (['hero', 'closing', 'offer', 'button'].includes(block.type)) {
    checkButton(`${where}.primary`, block.primary, errors);
    checkButton(`${where}.secondary`, block.secondary, errors);
    if (['hero', 'offer', 'button'].includes(block.type) && !block.primary) errors.push(`${where} (${block.type}).primary is required: an email needs one clear call to action.`);
  }
}

const { validateDesign } = require('../components/variants');
const { validateLook } = require('../components/looks');
const { validateArchetype } = require('../components/archetypes');

function validateBrief(brief, brand) {
  const errors = [];
  if (!brief || typeof brief !== 'object') return ['brief.json must be a JSON object.'];
  for (const field of ['subject', 'preheader', 'reason']) if (!isText(brief[field])) errors.push(`brief.${field} is required.`);
  if (!Array.isArray(brief.blocks) || brief.blocks.length === 0) {
    errors.push('brief.blocks must be a non-empty list.');
    return errors;
  }
  errors.push(...validateDesign(brief.design));
  errors.push(...validateLook(brief.look));
  errors.push(...validateArchetype(brief.archetype));
  if (brief.intent !== undefined && (typeof brief.intent !== 'string' || brief.intent.length > 200)) errors.push('brief.intent must be a short text (200 characters or fewer): what the email is for, in plain words.');
  if (brief.issue !== undefined && (typeof brief.issue !== 'string' || brief.issue.length > 60)) errors.push('brief.issue must be a short text (60 characters or fewer), for example "Issue 12 · March".');
  brief.blocks.forEach((block, i) => checkBlock(brand, block, i, errors));
  return errors;
}

module.exports = { validateBrand, validateBrief };
