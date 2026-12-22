'use strict';
// Archetypes: the composition of a whole email. Looks (components/looks.js) change the paint and layout designs
// (components/variants.js) change small choices. An archetype changes the skeleton: how the email opens, how wide the
// column is, how sections are headed and separated, whether bands run edge to edge, and how it ends.
//
// Why this exists: with one skeleton, every email is the same email in different colours. Forge, the hosted app this
// project grew out of, solved that by routing the request to one of eight composition patterns and asking a model to
// write the HTML. Here the patterns are code, so they are tested, reproducible from a seed, and safe in email clients.
//
// An archetype never drops content. It decides presentation, and may hoist or reorder a little (for example the first
// stat becomes the headline number) so a different structure can be built from the same words.

const { seeded } = require('./variants');

/** The frame every email had before archetypes existed. No archetype, no seed: plain builds are byte-reproducible. */
const CLASSIC_FRAME = Object.freeze({
  name: 'classic', width: 600, pad: 24, masthead: null, footer: null, hero: null, sectionHead: 'stacked', rhythm: 'open', align: 'left',
});

const SECTION_TYPES = ['stats', 'steps', 'cards', 'grid', 'pair', 'feature', 'timeline', 'spotlight', 'posts', 'quote', 'offer', 'contents', 'checklist', 'faq', 'compare', 'details', 'links', 'columns', 'media', 'gallery'];
const LABELLED = ['cards', 'grid', 'feature', 'timeline', 'posts', 'steps', 'checklist', 'faq', 'compare', 'links', 'columns'];

const has = (blocks, ...wanted) => blocks.some((b) => wanted.includes(b.type));
const firstStats = (blocks) => blocks.find((b) => b.type === 'stats' && Array.isArray(b.items) && b.items.length >= 2);
const TEXTY = ['paragraph', 'signoff', 'ps', 'quote', 'checklist', 'button', 'closing', 'faq', 'columns', 'links', 'divider', 'image', 'feature'];
const bodyBlocks = (blocks) => blocks.filter((b) => !['hero', 'signoff', 'closing', 'divider'].includes(b.type));

/** Replace or remove one block by index, never mutating the input. */
const replaceAt = (blocks, index, block) => blocks.map((b, i) => (i === index ? block : b));
const withoutAt = (blocks, index) => blocks.filter((_b, i) => i !== index);

const ARCHETYPES = {
  letter: {
    label: 'Letter',
    best: 'personal notes, cold outreach, thank-yous, follow-ups, check-ins',
    summary: 'Reads like a message from a person. A small plain name instead of a logo bar, a modest headline, a narrow column, one quiet button, a one-line footer.',
    frame: { width: [540, 560], pad: [28, 32], masthead: ['plain', 'bar'], footer: ['minimal', 'plain'], hero: 'letter', sectionHead: 'stacked', rhythm: 'open', align: 'left' },
    design: { stats: ['rule'], steps: ['numerals', 'rule'], cards: ['plain'], offer: ['outline', 'panel'], closing: ['left'], signoff: ['plain', 'panel'], quote: ['rule', 'panel'], eyebrow: ['text'] },
    moods: ['paper', 'soft', 'crisp', 'tint'],
    eligible: () => true,
    recipe: ['hero (title, sub, one button)', 'paragraph, one to three', 'optional: checklist, quote or ps', 'signoff'],
  },
  editorial: {
    label: 'Editorial',
    best: 'stories, thought leadership, product narratives, announcements with a point of view',
    summary: 'A magazine page. Letterhead with a heavy rule, a large left-aligned headline, ruled section heads, pull quotes with an accent edge, a two-column footer.',
    frame: { width: [600, 620], pad: [28, 32], masthead: ['letterhead', 'bar'], footer: ['columns', 'plain'], hero: ['editorial', 'left'], sectionHead: 'ruled', rhythm: 'open', align: 'left' },
    design: { stats: ['rule', 'panel'], steps: ['numerals', 'rail'], cards: ['plain'], offer: ['outline', 'panel'], closing: ['left', 'center'], signoff: ['plain'], quote: ['rule', 'big'], eyebrow: ['text'] },
    moods: ['paper', 'tint', 'crisp', 'soft'],
    eligible: () => true,
    recipe: ['hero (title, sub)', 'feature or media, one to three', 'quote or columns', 'faq or compare', 'signoff', 'closing'],
  },
  announcement: {
    label: 'Announcement',
    best: 'launches, releases, sales, promotions, news that needs attention',
    summary: 'Edge-to-edge colour. A dark masthead band, the headline set inside a full-width colour block, a short body, a bold offer, a dark footer band.',
    frame: { width: [600, 640], pad: [24, 28], masthead: ['banner', 'center'], footer: ['band', 'card'], hero: ['banner', 'block'], sectionHead: 'stacked', rhythm: 'open', align: ['left', 'center'] },
    design: { stats: ['tiles', 'panel'], steps: ['circles', 'numerals'], cards: ['topbar', 'filled'], offer: ['ink', 'panel'], closing: ['band', 'center'], signoff: ['plain'], quote: ['panel'], eyebrow: ['pill'] },
    moods: ['loud', 'inverse', 'tint', 'crisp'],
    eligible: () => true,
    recipe: ['hero (short title, two sentences, one button)', 'banner (one bold statement)', 'compare or checklist', 'offer', 'closing'],
  },
  statlead: {
    label: 'Stat lead',
    best: 'results, metrics, reports, case studies, anything with a number worth leading with',
    summary: 'Opens on one huge number. The first stat becomes the headline figure, the hero title becomes its context, the rest follows in ruled sections.',
    frame: { width: [600, 620], pad: [28, 32], masthead: ['center', 'bar', 'letterhead'], footer: ['plain', 'columns'], hero: 'stat', sectionHead: 'ruled', rhythm: 'open', align: 'left' },
    design: { stats: ['rule'], steps: ['numerals', 'rail'], cards: ['plain'], offer: ['panel', 'outline'], closing: ['left', 'center'], signoff: ['plain'], quote: ['rule'], eyebrow: ['text'] },
    moods: ['crisp', 'inverse', 'paper', 'tint'],
    eligible: (blocks) => Boolean(firstStats(blocks)),
    compose(blocks) {
      const stats = firstStats(blocks);
      const index = blocks.indexOf(stats);
      const [lead, ...rest] = stats.items;
      const heroIndex = blocks.findIndex((b) => b.type === 'hero');
      let next = replaceAt(blocks, heroIndex, { ...blocks[heroIndex], _stat: lead });
      next = rest.length >= 2 ? replaceAt(next, index, { ...stats, items: rest }) : withoutAt(next, index);
      return next;
    },
    recipe: ['stats (the first item becomes the big number, so lead with the strongest)', 'hero (the title explains the number)', 'feature or steps', 'quote', 'closing'],
  },
  showcase: {
    label: 'Showcase',
    best: 'features, product updates, what is new, several parallel points of equal weight',
    summary: 'A short intro, then equal cards. Each card has an accent bar on top, sections are separated by hairlines, the footer is a card.',
    frame: { width: [600, 640], pad: [24, 28], masthead: ['bar', 'plain'], footer: ['card', 'plain', 'columns'], hero: ['left', 'panel', 'center'], sectionHead: ['stacked', 'ruled'], rhythm: ['rules', 'open'], align: 'left' },
    design: { stats: ['tiles'], steps: ['circles', 'numerals'], cards: ['topbar'], offer: ['panel', 'ink'], closing: ['panel', 'center'], signoff: ['plain'], quote: ['panel'], eyebrow: ['pill'] },
    moods: ['soft', 'tint', 'loud', 'paper'],
    eligible: (blocks) => has(blocks, 'cards', 'grid', 'pair', 'posts', 'spotlight', 'columns', 'media', 'compare', 'gallery'),
    recipe: ['hero (title, one sentence, one button)', 'columns, media, cards, grid or pair', 'optional: compare or faq', 'closing'],
  },
  split: {
    label: 'Split',
    best: 'proposals, partnerships, B2B pitches, demos, anything that needs proof beside the pitch',
    summary: 'Two columns at the top: the pitch on the left, the proof on a tinted panel on the right. Sections alternate between open and tinted full-width bands.',
    frame: { width: [600, 640], pad: [24, 28], masthead: ['bar', 'letterhead'], footer: ['columns', 'plain'], hero: 'split', sectionHead: ['stacked', 'ruled'], rhythm: ['bands', 'open'], align: 'left' },
    design: { stats: ['rule', 'panel'], steps: ['circles', 'rail'], cards: ['plain', 'filled'], offer: ['ink', 'outline'], closing: ['panel', 'left'], signoff: ['plain'], quote: ['panel', 'rule'], eyebrow: ['text'] },
    moods: ['crisp', 'tint', 'soft', 'paper'],
    eligible: (blocks) => Boolean(firstStats(blocks)) || blocks.some((b) => b.type === 'hero' && b.note),
    compose(blocks) {
      const stats = firstStats(blocks);
      if (!stats) return blocks;
      const heroIndex = blocks.findIndex((b) => b.type === 'hero');
      const next = replaceAt(blocks, heroIndex, { ...blocks[heroIndex], _aside: stats.items });
      return withoutAt(next, next.indexOf(stats));
    },
    recipe: ['hero (title, sub, button) with a stats block right after it for the proof column', 'features or steps', 'quote', 'offer or closing'],
  },
  sequence: {
    label: 'Sequence',
    best: 'welcome emails, onboarding, how-tos, setup guides, anything that is a series of steps',
    summary: 'The steps are the design: a vertical rail with large numerals, a compact left-aligned opening, and the call to action at the end of the path.',
    frame: { width: [600, 560], pad: [28, 32], masthead: ['bar', 'plain'], footer: ['plain', 'minimal'], hero: ['left', 'panel', 'letter'], sectionHead: ['numbered', 'stacked'], rhythm: 'open', align: 'left' },
    design: { stats: ['rule', 'panel'], steps: ['rail'], cards: ['plain'], offer: ['panel', 'outline'], closing: ['left', 'center'], signoff: ['plain'], quote: ['rule'], eyebrow: ['text', 'pill'] },
    moods: ['soft', 'paper', 'tint', 'crisp'],
    eligible: (blocks) => has(blocks, 'steps', 'timeline'),
    recipe: ['hero (title, one sentence, one button)', 'steps or timeline (three to five)', 'optional: feature', 'signoff', 'closing'],
  },
  invitation: {
    label: 'Invitation',
    best: 'events, parties, webinars, open houses, launches with a date',
    summary: 'A framed, centred card with a double border and an ornament. Date, time and place in a ruled row, narrow column, a quiet footer.',
    frame: { width: [540, 560], pad: [28, 32], masthead: ['center', 'plain', 'none'], footer: ['minimal', 'plain'], hero: 'framed', sectionHead: 'stacked', rhythm: 'open', align: 'center' },
    design: { stats: ['rule'], steps: ['numerals'], cards: ['plain'], offer: ['outline'], closing: ['center'], signoff: ['plain'], quote: ['big'], eyebrow: ['text'] },
    moods: ['paper', 'inverse', 'soft', 'loud', 'tint'],
    eligible: () => true,
    recipe: ['hero (event title, one line, RSVP button)', 'details (date, time, place, price)', 'columns or checklist (what to expect)', 'optional: faq', 'ps'],
  },
  note: {
    label: 'Note',
    best: 'a plain message from a person: check-ins, thank-yous, cold outreach that should not look like marketing',
    summary: 'No logo bar and no hero. It opens on the first line of the message, set in a narrow column like a personal email, with a signature and a one-line footer.',
    frame: { width: [500, 520, 540], pad: [24, 28, 32], masthead: 'none', footer: 'minimal', hero: 'letter', sectionHead: ['stacked', 'ruled'], rhythm: 'open', align: 'left' },
    design: { stats: ['rule'], steps: ['numerals', 'rule'], cards: ['plain'], offer: ['outline'], closing: ['left'], signoff: ['plain', 'panel'], quote: ['rule', 'panel'], eyebrow: ['text'] },
    moods: ['paper', 'soft', 'crisp', 'tint'],
    eligible: (blocks) => blocks.length > 0 && !has(blocks, 'hero') && blocks.every((b) => TEXTY.includes(b.type)),
    recipe: ['paragraph, two to four, as if typed by a person', 'optional: checklist, quote or one link', 'ps', 'signoff (no hero, no banner, no stats)'],
  },
  notice: {
    label: 'Notice',
    best: 'something the reader needs to know or keep: receipts, bookings, reminders, sign-in codes, outages, policy changes, renewals',
    summary: 'A calm, narrow column that puts the facts first: a short heading, the details or table, one clear action and small print. No hero art, no selling.',
    frame: { width: [520, 540, 560], pad: [24, 28, 32], masthead: ['plain', 'letterhead', 'center', 'banner'], footer: ['minimal', 'columns'], hero: 'letter', sectionHead: ['stacked', 'ruled'], rhythm: 'open', align: ['left', 'left', 'center'] },
    design: { stats: ['rule'], steps: ['rail', 'numerals'], cards: ['plain'], offer: ['outline', 'panel'], closing: ['left', 'center'], signoff: ['plain', 'panel'], quote: ['rule', 'panel'], eyebrow: ['text'], details: ['rows', 'stub'], checklist: ['dot', 'tick'] },
    moods: ['paper', 'crisp', 'soft', 'tint'],
    eligible: (blocks) => blocks.length > 0,
    recipe: ['callout or a short paragraph that says what happened', 'table, details or code: the facts the reader came for', 'one button (track, view, sign in, manage)', 'fineprint (what to do if this was not you, who to ask)'],
  },
  component: {
    label: 'Component',
    best: 'one piece on its own: a pricing table, a countdown, a video block, a review block, a signature, a social bar',
    summary: 'No logo bar, no hero, one or two blocks and a one-line footer. The piece is the email, so it can be dropped into something else.',
    frame: { width: [540, 560, 600], pad: [20, 24, 28], masthead: 'none', footer: 'minimal', hero: 'letter', sectionHead: ['stacked', 'ruled'], rhythm: 'open', align: ['left', 'center'] },
    design: { stats: ['rule'], steps: ['numerals'], cards: ['plain'], offer: ['outline', 'panel'], closing: ['left', 'center'], signoff: ['plain', 'panel'], quote: ['big', 'rule', 'panel'], eyebrow: ['text'] },
    moods: ['paper', 'soft', 'crisp', 'tint', 'inverse'],
    eligible: (blocks) => blocks.length > 0 && blocks.length <= 2,
    recipe: ['the one block asked for (pricing, countdown, video, quote with rating, social, fineprint, steps)', 'optionally one button or paragraph beside it'],
  },
  postcard: {
    label: 'Postcard',
    best: 'a photo or artwork with one line and one button: lookbooks, new arrivals, galleries, anything that should be seen, not read',
    summary: 'No logo bar and no hero. The image comes first and does the talking, with a short caption, one button and a one-line footer.',
    frame: { width: [540, 560, 600], pad: [20, 24, 28], masthead: ['none', 'none', 'plain', 'center'], footer: ['minimal', 'columns'], hero: 'letter', sectionHead: ['stacked', 'ruled'], rhythm: 'open', align: ['left', 'center'] },
    design: { stats: ['rule'], steps: ['numerals'], cards: ['plain'], offer: ['outline', 'panel'], closing: ['left', 'center'], signoff: ['plain', 'panel'], quote: ['big', 'rule'], eyebrow: ['text'] },
    moods: ['paper', 'soft', 'crisp', 'inverse', 'tint'],
    eligible: (blocks) => blocks.length > 0 && ['image', 'media'].includes(blocks[0].type),
    recipe: ['image or media first (a hosted https image)', 'one short paragraph or a banner', 'button', 'optional: ps'],
  },
  poster: {
    label: 'Poster',
    best: 'one big message with one action: reminders, last chance, a single promotion',
    summary: 'Almost nothing. A very large centred headline, one sentence, one button, lots of space, a one-line footer.',
    frame: { width: [540, 560, 600], pad: [28, 32], masthead: ['center', 'plain', 'none'], footer: ['minimal', 'plain'], hero: 'poster', sectionHead: 'stacked', rhythm: 'open', align: 'center' },
    design: { stats: ['rule'], steps: ['numerals'], cards: ['plain'], offer: ['outline', 'panel'], closing: ['center'], signoff: ['plain'], quote: ['big'], eyebrow: ['text'] },
    moods: ['inverse', 'loud', 'crisp', 'tint', 'paper'],
    eligible: (blocks) => bodyBlocks(blocks).length <= 3,
    recipe: ['hero (a short title, one sentence, one button)', 'at most one: offer, stats or feature'],
  },
  digest: {
    label: 'Digest',
    best: 'newsletters, weekly or monthly updates, roundups, changelogs',
    summary: 'A letterhead with an issue line, an automatic contents list, numbered sections separated by hairlines, a two-column footer.',
    frame: { width: [600, 620], pad: [28, 32], masthead: ['letterhead', 'bar'], footer: ['columns', 'minimal'], hero: ['editorial', 'left'], sectionHead: 'numbered', rhythm: ['rules', 'open'], align: 'left' },
    design: { stats: ['rule'], steps: ['numerals', 'rule'], cards: ['plain'], offer: ['outline', 'panel'], closing: ['left'], signoff: ['plain'], quote: ['rule'], eyebrow: ['text'] },
    moods: ['paper', 'soft', 'tint', 'crisp'],
    eligible: (blocks) => blocks.filter((b) => LABELLED.includes(b.type) && b.title).length >= 3,
    compose(blocks) {
      const heroIndex = blocks.findIndex((b) => b.type === 'hero');
      const items = blocks.filter((b) => LABELLED.includes(b.type) && b.title).map((b) => ({ title: b.title.replace(/\n/g, ' ') }));
      if (items.length < 3) return blocks;
      return [...blocks.slice(0, heroIndex + 1), { type: 'contents', label: 'In this issue', items }, ...blocks.slice(heroIndex + 1)];
    },
    recipe: ['hero (the issue headline, one line)', 'three to five sections (links, feature, columns, media, quote), each titled', 'signoff'],
  },
};

const ARCHETYPE_NAMES = Object.keys(ARCHETYPES);

/**
 * What the request is about, mapped to a pool of archetypes that suit it. A pool is wider than
 * one so that asking for the same kind of email twice does not give the same composition twice.
 */
const CATEGORIES = [
  { id: 'component', use: 'only the one block asked for (pricing, countdown, video, quote with rating, social, fineprint, steps), at most one other', avoid: 'every other section: this is one piece, not a whole email', test: /\b(hero header|email header|pricing table|price table|pricing component|email footer|signature|review block|testimonial block|video (link|thumbnail|component)|countdown (timer|block|section)|social (media )?(links? )?(bar|links)|disclaimer block|(steps|how it works)['"’]? section|component)\b/, pool: ['component'], keep: true, weight: 3, maxWords: 34 },
  { id: 'notice', use: 'callout, table, details, code, button, fineprint', avoid: 'hero, banner, stats, cards, offer, anything that sells', test: /\b(confirm|receipt|invoice|bill(ing)?\b|booking|reservation|appointment|ticket|magic link|sign.?in|log.?in|password|verif|security|outage|maintenance|downtime|policy|terms|closure|renewal|renew|delivered|delivery|shipped|tracking|your order|order #|statement|account (alert|notice|update)|notification|cancellation|cancelled|refund|payment|\balert\b|status update|reminder|expir\w*|\btrial\b|ending soon|\bwarning\b|ends? in (\d+|a|one|two|three|four|five|seven|ten) (days?|hours?|weeks?))/, pool: ['notice', 'letter', 'editorial'], lead: 5 },
  { id: 'cause', use: 'stats or progress, quote, feature, button (one donate or sign button), ps', avoid: 'offer, compare, grid, anything salesy', test: /\b(donat|fundrais|charity|nonprofit|non-profit|volunteer|petition|advocacy|impact|community|cause|pledge|campaign for|drive\b)/, pool: ['editorial', 'letter', 'statlead', 'poster'] },
  { id: 'event', use: 'details, columns, checklist, faq, ps', avoid: 'stats, steps, timeline (unless the event really has a schedule)', test: /\b(event|invit|party|webinar|workshop|summit|meetup|open house|rsvp|birthday party|gala|celebrat|reception|concert|conference|festival|class\b|tour\b|ceremony|screening|parent.?teacher|picnic|potluck|gathering|retreat)/, pool: ['invitation', 'poster', 'editorial', 'showcase'] },
  { id: 'newsletter', use: 'links, feature, columns, media, quote', avoid: 'offer, cards, stats', test: /\b(newsletter|digest|weekly|monthly|roundup|edition|issue|changelog|what.s new|recap|podcast|episode|dispatch|market update|bulletin|class schedule|schedule of|agenda|this week|latest news)/, pool: ['digest', 'editorial', 'showcase', 'sequence'] },
  { id: 'sale', use: 'hero, offer, banner, ps (three sections at most)', avoid: 'feature, cards, grid, timeline', test: /\b(sale|discount|offer|promo|deal|limited time|flash|black friday|cyber monday|coupon|% off|loyalty|reward|points|clearance|bogo|early.?bird|getaway|mega|abandoned cart|back in stock|free shipping|membership|price drop|spa promotion|promotion|package deal)/, pool: ['announcement', 'poster', 'showcase', 'statlead'] },
  { id: 'launch', use: 'banner, compare, checklist, media, offer, columns', avoid: 'steps, timeline, posts', test: /\b(launch|release|introduc|announc|now live|just shipped|new feature|unveil|rolling out|coming soon|teaser|sneak peek|just listed|new listing|listing\b|just sold|sold\b|pre.?order|waitlist|grand opening|now open|(collection|product) drop|new collection)/, pool: ['announcement', 'poster', 'showcase', 'statlead', 'editorial'] },
  { id: 'welcome', use: 'steps, checklist, columns, ps, offer', avoid: 'stats, compare, posts', test: /\b(welcome|onboard|getting started|get started|set ?up|how.?to|(user|setup|set-up|quick.?start|beginner.s) guide|tutorial|walkthrough|first week|sign(ed)? up|download|resource|ebook|e-book|checklist)/, pool: ['sequence', 'letter', 'showcase', 'split'] },
  { id: 'results', use: 'stats, compare, quote, faq, columns', avoid: 'offer, steps, checklist', test: /\b(result|metric|report|stats?\b|performance|analytics|numbers|case study|roi\b|growth|benchmark|quarterly|annual|year in review|wrapped|scorecard|portfolio|summary|market (report|snapshot))/, pool: ['statlead', 'editorial', 'split', 'showcase'] },
  { id: 'outreach', use: 'paragraph, checklist, quote, ps', avoid: 'grid, cards, stats, offer, banner', test: /\b(cold|outreach|intro(duction)?|reach(ing)? out|partner|proposal|pitch|demo|book a call|meeting|collaborat|brokerage|prospect|referral|recruit|hiring|job offer|sponsor)/, pool: ['note', 'letter', 'split', 'editorial', 'statlead'], lead: 4 },
  { id: 'personal', use: 'paragraph, ps', avoid: 'everything else: keep it a note from a person', test: /\b(thank|appreciat|follow.?up|check.?in|checking in|personal|apolog|feedback|survey|review request|anniversary|congrat|season.s greetings|happy holidays|miss you|win.?back|we miss|happy birthday|birthday (email|wish|discount)|new year|resolution)/, pool: ['note', 'letter', 'poster', 'editorial'], lead: 4 },
  { id: 'visual', use: 'image or media first, then one caption and one button', avoid: 'everything text-heavy: stats, steps, faq, compare, columns', test: /\b(lookbook|gallery|postcard|artwork|illustration|flyer|mood ?board|campaign shots?|new arrivals|photo (email|drop|post)|just (a|one) (photo|image|picture))/, pool: ['postcard', 'poster', 'showcase'], keep: true },
  { id: 'product', use: 'gallery (photos in a grid) for a catalogue, lookbook or team, columns, media, compare, cards, faq', avoid: 'timeline, posts, stats unless real', test: /\b(feature|product update|capabilit|benefit|highlight|showcase|improv|upgrade|recipe|certificate|guide to|neighbou?rhood|spotlight|gift guide|destination guide|menu|catalogue|catalog|lookbook|new arrivals|meet the team|our team|portfolio|gallery)/, pool: ['showcase', 'split', 'editorial', 'sequence', 'statlead'] },
];
const GENERAL_POOL = ['editorial', 'letter', 'showcase', 'split', 'announcement', 'sequence', 'statlead'];
const GENERAL_MENU = { use: 'feature, columns, checklist, media, ps', avoid: 'the same three sections you used in your last email' };

const pick = (list, random) => list[Math.floor(random() * list.length)];

/**
 * The category a request is mostly about. Each category counts the words in the request that belong to it (times its weight), and the
 * highest count wins. A tie goes to the category whose word comes first in the request. A request with no matching word returns null (the general pool).
 */
function bestCategory(text) {
  const words = text.split(/\s+/).filter(Boolean).length;
  let best = null;
  let bestScore = 0;
  let bestAt = Infinity;
  for (const c of CATEGORIES) {
    if (c.maxWords && words > c.maxWords) continue;
    const matches = [...text.matchAll(new RegExp(c.test.source, 'g'))];
    const score = matches.length * (c.weight || 1);
    if (score === 0) continue;
    const at = matches[0].index;
    // The most matching words wins. On a tie, the word that comes first in the request decides what the email is about.
    if (score > bestScore || (score === bestScore && at < bestAt)) { best = c; bestScore = score; bestAt = at; }
  }
  return best;
}

/** Chooses the archetype for a request. Pure: same inputs, same answer. */
function routeIntent({ intent = '', blocks, random, avoid = [], anyBlocks = false }) {
  const text = String(intent).toLowerCase();
  const category = bestCategory(text);
  // With no blocks written yet (the design step runs first), every composition is possible: the request alone decides.
  const fits = (names) => (anyBlocks ? names : names.filter((n) => ARCHETYPES[n].eligible(blocks)));
  let pool = fits(category ? category.pool : GENERAL_POOL);
  // Fewer than two fits means little to choose from, so general compositions join in. A category marked keep is specific enough to stand alone.
  if (pool.length < 2 && !(category && category.keep && pool.length === 1)) pool = [...new Set([...pool, ...fits(GENERAL_POOL)])];
  if (pool.length === 0) pool = ['editorial'];
  const fresh = pool.filter((n) => !avoid.includes(n));
  const choices = fresh.length > 0 ? fresh : pool;
  // The first archetype in a category's list is the best fit, so it is drawn more often than the others (twice, or category.lead times).
  const lead = category && choices.includes(category.pool[0]) ? Array((category.lead || 2) - 1).fill(category.pool[0]) : [];
  const weighted = [...lead, ...choices];
  const menu = category ? { use: category.use, avoid: category.avoid } : GENERAL_MENU;
  return { name: pick(weighted, random), category: category ? category.id : 'general', pool, menu };
}

/** The frame and design for a named archetype, with each list-valued setting picked from the seed. */
function realise(name, random) {
  const a = ARCHETYPES[name];
  const frame = { name };
  for (const [key, value] of Object.entries(a.frame)) frame[key] = Array.isArray(value) ? pick(value, random) : value;
  const design = {};
  for (const [key, value] of Object.entries(a.design)) design[key] = Array.isArray(value) ? pick(value, random) : value;
  return { frame, design };
}

// Footer styles that do not draw the brand's footer picture.
const FOOTERS_WITHOUT_ART = ['band', 'minimal', 'columns'];
const showsPictures = (blocks) => blocks.some((b) => b && (b.src || (Array.isArray(b.items) && b.items.some((item) => item && item.src))));

/**
 * The footer picture is part of the brand. An email that already shows pictures ends on the footer card, which draws it; a
 * text-only email keeps whatever footer its composition picks. Returns the frame, and the design setting to lay over the seeded one.
 */
function keepFooterArt(frame, blocks, brand) {
  if (!(brand.footer && brand.footer.image && showsPictures(blocks))) return { frame, design: {} };
  return { frame: FOOTERS_WITHOUT_ART.includes(frame.footer) ? { ...frame, footer: 'card' } : frame, design: { footer: 'card' } };
}

function describeNeeds(name) {
  return ({
    statlead: 'a stats block to lead with', showcase: 'cards, a grid, a pair or posts', split: 'a stats block or a note on the hero', sequence: 'a steps or timeline block',
    digest: 'at least three labelled sections', poster: 'three body blocks or fewer',
  })[name] || 'more content';
}

/**
 * The composition for one email.
 *   archetype  brief.archetype: a name, "classic", or nothing
 *   intent     the request in a few words, so the router can pick a pool
 *   blocks     the brief's blocks, so only archetypes that fit them are considered
 *   seed       null gives the classic frame (reproducible plain builds); otherwise the seed decides
 *   avoid      archetype names to steer away from (the last few emails made in this project)
 * Returns { frame, design, moods, blocks, name, why, notes }.
 */
function resolveArchetype({ archetype, intent = '', blocks, seed = null, avoid = [], anyBlocks = false }) {
  const classic = { frame: { ...CLASSIC_FRAME }, design: {}, moods: null, blocks, name: 'classic', why: 'classic composition', notes: [] };
  if (archetype === 'classic') return classic;
  if (!archetype && (seed === null || seed === undefined || String(seed) === 'classic')) return classic;
  const random = seeded(`${seed === null || seed === undefined ? 'forge' : seed}:archetype`);
  const routed = archetype ? { name: archetype, category: 'pinned', pool: [archetype] } : routeIntent({ intent, blocks, random, avoid, anyBlocks });
  const { frame, design } = realise(routed.name, random);
  const def = ARCHETYPES[routed.name];
  const fits = def.eligible(blocks);
  const notes = fits ? [] : [{ level: 'warn', rule: 'archetype', message: `The "${routed.name}" composition works best when the email has ${describeNeeds(routed.name)}, so some of it falls back to a plainer version here.` }];
  const composed = def.compose && fits ? def.compose(blocks) : blocks;
  return { frame, design, moods: def.moods, blocks: composed, name: routed.name, why: routed.category === 'pinned' ? 'pinned in the brief' : `request reads as "${routed.category}"`, notes };
}

/** Problems with brief.archetype, as plain sentences. */
function validateArchetype(value) {
  if (value === undefined) return [];
  if (value === 'classic' || ARCHETYPE_NAMES.includes(value)) return [];
  return [`brief.archetype "${value}" is not one of: classic, ${ARCHETYPE_NAMES.join(', ')}.`];
}

module.exports = { GENERAL_MENU, ARCHETYPES, ARCHETYPE_NAMES, CATEGORIES, CLASSIC_FRAME, SECTION_TYPES, LABELLED, resolveArchetype, routeIntent, realise, validateArchetype, keepFooterArt };
