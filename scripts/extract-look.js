#!/usr/bin/env node
'use strict';
// "Make it look like Stripe": measure a reference site and write its feel as a look.
//
//   node scripts/extract-look.js https://stripe.com [--out reference-out] [--accent keep|reference] [--no-browser]
//
// Writes <out>/look.json. Paste its contents into brief.json as "look". The email is still the sender's: their name, logo, links,
// words, images and address. Only the reference's colours, corner sizes, headline weight and spacing carry over.
// By default the sender's own button colour is kept; --accent reference takes the reference's button colour as well.

const fs = require('fs');
const path = require('path');
const { extractBrand } = require('./extract-brand');
const { lookFromBrand } = require('../components/reference');

const flag = (args, name, fallback) => {
  const i = args.indexOf(name);
  return i !== -1 && args[i + 1] && !args[i + 1].startsWith('--') ? args[i + 1] : fallback;
};

async function main(args) {
  const url = args.find((a) => /^https?:\/\//i.test(a));
  if (!url) {
    process.stderr.write('Usage: node scripts/extract-look.js https://stripe.com [--out reference-out] [--accent keep|reference] [--no-browser]\n');
    return 2;
  }
  const accent = flag(args, '--accent', 'keep');
  if (!['keep', 'reference'].includes(accent)) { process.stderr.write('--accent must be keep or reference.\n'); return 2; }
  const outDir = path.resolve(flag(args, '--out', 'reference-out'));

  const result = await extractBrand(url, { outDir, noBrowser: args.includes('--no-browser') });
  const { look, notes } = lookFromBrand(result.brand, { accent });
  fs.writeFileSync(path.join(outDir, 'look.json'), `${JSON.stringify(look, null, 2)}\n`);

  const lines = [`Read ${url} (${result.mode === 'browser' ? 'measured in a real browser' : 'from the page source only: colours and shapes are rougher'}).`, '', `Look "${look.name}":`, JSON.stringify(look, null, 2), ''];
  for (const note of notes) lines.push(`${note.level === 'warn' ? 'WARN' : 'INFO'}  ${note.message}`);
  if (result.mode !== 'browser') lines.push('WARN  No browser library was found, so this is a rough read. Check it against a screenshot, or use a preset look.');
  lines.push('', `Wrote ${path.join(outDir, 'look.json')}. Paste it into brief.json as "look". Keep the sender's own brand.json for the name, logo, links and address.`);
  process.stdout.write(`${lines.join('\n')}\n`);
  return 0;
}

module.exports = { main };

if (require.main === module) {
  main(process.argv.slice(2)).then((code) => process.exit(code)).catch((error) => {
    process.stderr.write(`Could not make a look from that site: ${error.message}\n`);
    process.exit(1);
  });
}
