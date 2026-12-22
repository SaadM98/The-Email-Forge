'use strict';
// The build step. brand.json + brief.json in, finished email out.
//   node scripts/build.js --brand brand.json --brief brief.json --out out/my-email [--check-urls]
// Writes email.html (full document), paste.html (rendered body for visual editors) and email.json (subject, checks).
// Exits 1 if the inputs are invalid or any check is an error.

const fs = require('fs');
const path = require('path');
const { createTheme } = require('../components/theme');
const { resolveDesign, newSeed, applyDensity } = require('../components/variants');
const { resolveLook, detectTheme } = require('../components/looks');
const { resolveArchetype, keepFooterArt } = require('../components/archetypes');
const F = require('../components/frames');
const { linkResolver } = require('../components/util');
const { BLOCKS, header, footer } = require('../components/blocks');
const { page } = require('../components/layout');
const { validateBrand, validateBrief } = require('./validate');
const { toPaste } = require('./paste');
const { toPlainText } = require('./plaintext');
const { renderPreview } = require('./preview');
const { lintEmail, checkUrls, formatFindings } = require('./lint');
const history = require('./history');
const { resolveImages, stockQueries, autoHeroPhoto } = require('../components/images');
const { prefetchStock } = require('./stock');

/** What the email is for, in words, for routing it to a composition. brief.intent when the agent set one. */
const intentOf = (brief) => brief.intent || [brief.campaign, brief.subject].filter(Boolean).join(' ');

/**
 * A new seed whose composition is not one of the recent ones. The avoidance happens while choosing the seed, so the seed alone still
 * names the whole email: rebuilding with it later gives the same email whatever the history says. Gives up after a few tries
 * (some briefs only fit one or two compositions) and returns the last seed.
 */
function freshSeed(brief, avoid = []) {
  let seed = newSeed();
  if (avoid.length === 0 || brief.archetype) return seed;
  for (let i = 0; i < 40; i += 1) {
    const { name } = resolveArchetype({ archetype: brief.archetype, intent: intentOf(brief), blocks: brief.blocks, seed });
    if (!avoid.includes(name)) break;
    seed = newSeed();
  }
  return seed;
}

/**
 * Pure function: no files, no network. Used by the CLI, the tests and any front end.
 * options.seed picks the look (palette, type, shape, mood) and the layout design together. No seed (and no brief.design.seed) gives the
 * classic brand and layout, so the same input is always the same output. The CLI and live preview pick a fresh seed for every new email.
 * options.look overrides brief.look (a preset or mood name).
 */
/** Things a block cannot do, said at build time so nobody finds out after sending. */
function staticNotes(brief) {
  return (brief.blocks || []).some((b) => b.type === 'countdown')
    ? [{ level: 'warn', rule: 'static-countdown', message: 'The countdown is a picture of the numbers in the brief, not a live clock. Update the numbers before each send, or use a hosted countdown image.' }]
    : [];
}

function buildEmail(brand, input, options = {}) {
  // "@site-image" and "@stock:..." in the brief become real https addresses first. options.stock holds the stock photos already fetched.
  const imaged = resolveImages(brand, input, options.stock);
  const brief = imaged.brief;
  const problems = [...validateBrand(brand), ...imaged.errors, ...validateBrief(brief, brand)];
  if (problems.length > 0) {
    const error = new Error(`Invalid input:\n- ${problems.join('\n- ')}`);
    error.problems = problems;
    throw error;
  }
  // One seed drives both the look (palette, type, shape, mood) and the layout design, so a seed names one whole email.
  const pinned = brief.design && brief.design.seed !== undefined && brief.design.seed !== '' ? brief.design.seed : null;
  const seed = pinned !== null ? pinned : (options.seed === undefined ? null : options.seed);
  // The composition (archetype) is chosen first, from what the email is for and which blocks it has. It decides the skeleton and
  // which brand-true moods suit it. A theme named in the request ("Halloween", "dark") applies only when no look is set.
  const arch = resolveArchetype({ archetype: brief.archetype, intent: intentOf(brief), blocks: brief.blocks, seed });
  // A hero with no photo anywhere in the email gets the site's best one when the composition suits it (opt out with "photo": false).
  const auto = autoHeroPhoto(brand, { ...brief, blocks: arch.blocks }, arch.name);
  if (auto) arch.blocks = arch.blocks.map((b) => (b && b.type === 'hero' ? { ...b, src: auto.src, alt: auto.alt } : b));
  const lookRequest = options.look !== undefined ? options.look : brief.look;
  const lookChoice = lookRequest !== undefined ? lookRequest : (brief.intent ? detectTheme(brief.intent) || undefined : undefined);
  const look = resolveLook({ brand, look: lookChoice, seed, pool: arch.moods });
  const footerArt = keepFooterArt(arch.frame, arch.blocks, brand);
  const design = resolveDesign({ seed, overrides: { ...arch.design, ...look.hints, ...footerArt.design, ...(brief.design || {}) } });
  const theme = createTheme(look.brand, brief.campaign, design, look.style, footerArt.frame);
  const resolve = linkResolver(brand, brief.campaign);
  const composed = arch.name !== 'classic';
  const body = composed
    ? F.renderBody(theme, resolve, arch.blocks, BLOCKS, design.density)
    : arch.blocks.map((block) => applyDensity(BLOCKS[block.type](theme, resolve, block), design.density));
  const top = composed ? F.masthead(theme, resolve, brief) : null;
  const head = top === '' ? [] : [top || header(theme, resolve)];
  // A light header row has no bottom padding, so a colour band that starts right under it would clip the logo. Leave a little air.
  // A dark masthead band is its own block and needs none.
  const flushBand = head.length && !String(head[0]).startsWith('<!--BLEED:') && body.length
    && /^(<!--BLEED:#[0-9A-Fa-f]{6}-->)?<tr><td class="px hero"[^>]*bgcolor=/.test(String(body[0]));
  const rows = [
    ...head,
    ...(flushBand ? [`<tr><td style="height:24px;line-height:24px;font-size:1px;">&nbsp;</td></tr>`] : []),
    ...body,
    (composed && F.footer(theme, brief)) || footer(theme, brief),
  ].map((row) => (composed ? F.applyFrame(row, theme) : row));
  const html = page(theme, { subject: brief.subject, preheader: brief.preheader, rows });
  const meta = {
    subject: brief.subject, preheader: brief.preheader, campaign: brief.campaign || null, design,
    look: { name: look.name, base: look.base, themed: look.themed },
    archetype: { name: arch.name, why: arch.why },
  };
  const findings = [...lintEmail({ html, subject: meta.subject, preheader: meta.preheader, brand: look.brand }), ...arch.notes, ...look.notes, ...imaged.notes, ...(auto ? [auto.note] : []), ...staticNotes(brief)];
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
    process.stderr.write('Usage: node scripts/build.js --brand brand.json --brief brief.json --out <dir> [--seed <text>|classic] [--look <name>] [--archetype <name>] [--check-urls] [--no-history]\n');
    return 2;
  }
  const brand = readJson(brandPath, 'brand');
  const brief = readJson(briefPath, 'brief');
  const seedFlag = flag(args, '--seed');
  const lookFlag = flag(args, '--look');
  const pinned = brief.design && brief.design.seed !== undefined && brief.design.seed !== '';
  const archetypeFlag = flag(args, '--archetype');
  if (archetypeFlag) brief.archetype = archetypeFlag;
  const seed = seedFlag || (pinned ? null : freshSeed(brief, history.recentArchetypes(briefPath)));
  const stock = await prefetchStock(brief, { briefPath });
  const { html, paste, text, meta, findings } = buildEmail(brand, brief, { seed, stock, ...(lookFlag ? { look: lookFlag } : {}) });
  if (!args.includes('--no-history')) history.record(briefPath, { archetype: meta.archetype.name, look: meta.look.name });
  if (args.includes('--check-urls')) findings.push(...await checkUrls(html));
  const bytes = Buffer.byteLength(html);

  fs.mkdirSync(path.resolve(outDir), { recursive: true });
  fs.writeFileSync(path.join(outDir, 'email.html'), html);
  fs.writeFileSync(path.join(outDir, 'paste.html'), `${paste}\n`);
  fs.writeFileSync(path.join(outDir, 'email.txt'), text);
  fs.writeFileSync(path.join(outDir, 'preview.html'), renderPreview({ html, paste, text, meta, findings, brandName: brand.name }));
  fs.writeFileSync(path.join(outDir, 'email.json'), `${JSON.stringify({ ...meta, bytes, findings }, null, 2)}\n`);

  process.stdout.write(`Built ${path.join(outDir, 'email.html')} (${Math.round(bytes / 1024)} KB)\nSubject: ${meta.subject}\nComposition: ${meta.archetype.name} (${meta.archetype.why}). Look: ${meta.look.name}. Design seed: ${meta.design.seed} (same seed, same email. Rebuild with --seed ${meta.design.seed}, or set design.seed in the brief, to keep it.)\n${formatFindings(findings)}\n`);
  return findings.some((f) => f.level === 'error') ? 1 : 0;
}

module.exports = { buildEmail, freshSeed, intentOf };

if (require.main === module) {
  main(process.argv.slice(2)).then((code) => process.exit(code)).catch((error) => {
    process.stderr.write(`${error.message}\n`);
    process.exit(1);
  });
}
