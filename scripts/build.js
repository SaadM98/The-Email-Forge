'use strict';
// The build step. brand.json + brief.json in, finished email out.
//   node scripts/build.js --brand brand.json --brief brief.json --out out/my-email [--check-urls]
// Writes email.html (full document), paste.html (rendered body for visual editors) and email.json (subject, checks).
// Exits 1 if the inputs are invalid or any check is an error.

const fs = require('fs');
const path = require('path');
const { createTheme } = require('../components/theme');
const { resolveDesign, newSeed, applyDensity } = require('../components/variants');
const { resolveLook } = require('../components/looks');
const { linkResolver } = require('../components/util');
const { BLOCKS, header, footer } = require('../components/blocks');
const { page } = require('../components/layout');
const { validateBrand, validateBrief } = require('./validate');
const { toPaste } = require('./paste');
const { toPlainText } = require('./plaintext');
const { renderPreview } = require('./preview');
const { lintEmail, checkUrls, formatFindings } = require('./lint');

/**
 * Pure function: no files, no network. Used by the CLI, the tests and any front end.
 * options.seed picks the look (palette, type, shape, mood) and the layout design together. No seed (and no brief.design.seed) gives the
 * classic brand and layout, so the same input is always the same output. The CLI and live preview pick a fresh seed for every new email.
 * options.look overrides brief.look (a preset or mood name).
 */
function buildEmail(brand, brief, options = {}) {
  const problems = [...validateBrand(brand), ...validateBrief(brief, brand)];
  if (problems.length > 0) {
    const error = new Error(`Invalid input:\n- ${problems.join('\n- ')}`);
    error.problems = problems;
    throw error;
  }
  // One seed drives both the look (palette, type, shape, mood) and the layout design, so a seed names one whole email.
  const pinned = brief.design && brief.design.seed !== undefined && brief.design.seed !== '' ? brief.design.seed : null;
  const seed = pinned !== null ? pinned : (options.seed === undefined ? null : options.seed);
  const look = resolveLook({ brand, look: options.look !== undefined ? options.look : brief.look, seed });
  const design = resolveDesign({ seed, overrides: { ...look.hints, ...(brief.design || {}) } });
  const theme = createTheme(look.brand, brief.campaign, design, look.style);
  const resolve = linkResolver(brand, brief.campaign);
  const rows = [
    header(theme, resolve),
    ...brief.blocks.map((block) => applyDensity(BLOCKS[block.type](theme, resolve, block), design.density)),
    footer(theme, brief),
  ];
  const html = page(theme, { subject: brief.subject, preheader: brief.preheader, rows });
  const meta = { subject: brief.subject, preheader: brief.preheader, campaign: brief.campaign || null, design, look: { name: look.name, base: look.base, themed: look.themed } };
  const findings = [...lintEmail({ html, subject: meta.subject, preheader: meta.preheader, brand: look.brand }), ...look.notes];
  return { html, paste: toPaste(html), text: toPlainText(brand, brief), meta, findings };
}

function readJson(file, label) {
  try {
    return JSON.parse(fs.readFileSync(path.resolve(file), 'utf8'));
  } catch (error) {
    throw new Error(`Could not read ${label} at ${file}: ${error.message}`);
  }
}

function flag(args, name) {
  const i = args.indexOf(name);
  return i === -1 ? null : args[i + 1];
}

async function main(args) {
  const brandPath = flag(args, '--brand');
  const briefPath = flag(args, '--brief');
  const outDir = flag(args, '--out');
  if (!brandPath || !briefPath || !outDir) {
    process.stderr.write('Usage: node scripts/build.js --brand brand.json --brief brief.json --out <dir> [--seed <text>|classic] [--look <name>] [--check-urls]\n');
    return 2;
  }
  const brand = readJson(brandPath, 'brand');
  const brief = readJson(briefPath, 'brief');
  const seedFlag = flag(args, '--seed');
  const lookFlag = flag(args, '--look');
  const pinned = brief.design && brief.design.seed !== undefined && brief.design.seed !== '';
  const seed = seedFlag || (pinned ? null : newSeed());
  const { html, paste, text, meta, findings } = buildEmail(brand, brief, { seed, ...(lookFlag ? { look: lookFlag } : {}) });
  if (args.includes('--check-urls')) findings.push(...await checkUrls(html));
  const bytes = Buffer.byteLength(html);

  fs.mkdirSync(path.resolve(outDir), { recursive: true });
  fs.writeFileSync(path.join(outDir, 'email.html'), html);
  fs.writeFileSync(path.join(outDir, 'paste.html'), `${paste}\n`);
  fs.writeFileSync(path.join(outDir, 'email.txt'), text);
  fs.writeFileSync(path.join(outDir, 'preview.html'), renderPreview({ html, paste, text, meta, findings, brandName: brand.name }));
  fs.writeFileSync(path.join(outDir, 'email.json'), `${JSON.stringify({ ...meta, bytes, findings }, null, 2)}\n`);

  process.stdout.write(`Built ${path.join(outDir, 'email.html')} (${Math.round(bytes / 1024)} KB)\nSubject: ${meta.subject}\nLook: ${meta.look.name}. Design seed: ${meta.design.seed} (same seed, same email. Rebuild with --seed ${meta.design.seed}, or set design.seed in the brief, to keep it.)\n${formatFindings(findings)}\n`);
  return findings.some((f) => f.level === 'error') ? 1 : 0;
}

module.exports = { buildEmail };

if (require.main === module) {
  main(process.argv.slice(2)).then((code) => process.exit(code)).catch((error) => {
    process.stderr.write(`${error.message}\n`);
    process.exit(1);
  });
}
