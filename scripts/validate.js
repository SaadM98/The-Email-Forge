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
  stats: ['items'],
  quote: ['quote', 'name'],
  steps: ['label', 'title', 'items'],
  offer: ['title'],
  button: [],
  divider: [],
  signoff: ['body'],
  closing: ['title', 'sub'],
};

const ITEM_FIELDS = {
  stats: ['value', 'label'],
  steps: ['title', 'body'],
  cards: ['label', 'title', 'body'],
  grid: ['title', 'body'],
  pair: ['label', 'title', 'body'],
  timeline: ['tag', 'title', 'body'],
  posts: ['image', 'title', 'url'],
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
  if (!brand.footer || !isText(brand.footer.legal)) errors.push('brand.footer.legal (company name and postal address) is required: commercial email must carry one.');
  if (brand.footer && brand.footer.image && !HTTPS.test(brand.footer.image) && !brand.assetBase) errors.push('brand.footer.image is relative, so brand.assetBase is required.');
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
      if (block.type === 'posts') checkLink(`${where}.items[${i}].url`, (item || {}).url, errors);
    });
  }
  if (block.type === 'pair' && Array.isArray(block.items) && block.items.length !== 2) errors.push(`${where} (pair) needs exactly 2 items.`);
  if (block.type === 'image' && isText(block.src) && !HTTPS.test(block.src) && !brand.assetBase) errors.push(`${where}.src is relative, so brand.assetBase is required.`);
  if (block.type === 'image' && block.url) checkLink(`${where}.url`, block.url, errors);
  if (block.type === 'spotlight') checkLink(`${where}.url`, block.url, errors);
  if (block.type === 'stats' && Array.isArray(block.items) && (block.items.length < 2 || block.items.length > 4)) errors.push(`${where} (stats) needs 2 to 4 items.`);
  if (['hero', 'closing', 'offer', 'button'].includes(block.type)) {
    checkButton(`${where}.primary`, block.primary, errors);
    checkButton(`${where}.secondary`, block.secondary, errors);
    if (['hero', 'offer', 'button'].includes(block.type) && !block.primary) errors.push(`${where} (${block.type}).primary is required: an email needs one clear call to action.`);
  }
}

const { validateDesign } = require('../components/variants');
const { validateLook } = require('../components/looks');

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
  brief.blocks.forEach((block, i) => checkBlock(brand, block, i, errors));
  if (!brief.blocks.some((b) => b && b.type === 'hero')) errors.push('brief needs one hero block.');
  return errors;
}

module.exports = { validateBrand, validateBrief };
