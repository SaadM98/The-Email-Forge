'use strict';
// Coverage: the kinds of email people actually ask for, each routed to a sensible category. The wording is written for this
// project (short, the way a person types a request), not copied from anywhere. If a new kind of request starts landing in
// "general" or the wrong category, add it here with the category it should get.

const test = require('node:test');
const assert = require('node:assert');
const { routeIntent, ARCHETYPES } = require('../components/archetypes');

const route = (intent, blocks = [{ type: 'paragraph' }]) => routeIntent({ intent, blocks, random: () => 0.5 });

const CASES = [
  // real estate
  ['New listing email for a four bedroom house, three key features, button to book a viewing', 'launch'],
  ['Open house invitation for Saturday, date, time and address', 'event'],
  ['Price drop alert, old price crossed out, new price highlighted, urgent', 'sale'],
  ['Monthly market update for our neighbourhood with the numbers', 'newsletter'],
  ['Sold announcement for the house on Maple Street', 'launch'],
  ['Coming soon teaser for a new building', 'launch'],
  ['Neighbourhood guide with the best cafes and parks', 'product'],
  ['Home anniversary note to a past client', 'personal'],
  ['Mortgage rate alert, rates just dropped', 'notice'],
  // retail and e-commerce
  ['Flash sale, 30% off everything, ends tonight', 'sale'],
  ['Abandoned cart reminder with a discount code', 'sale'],
  ['Back in stock notice for the blue jacket', 'sale'],
  ['Loyalty rewards points update', 'sale'],
  ['Black Friday offer with early access for subscribers', 'sale'],
  ['Holiday gift guide with picks under fifty dollars', 'product'],
  ['New collection drop for spring', 'launch'],
  ['Product spotlight for our noise cancelling headphones', 'product'],
  ['Customer birthday email with a discount code', 'personal'],
  // lifecycle and SaaS
  ['Welcome email for new sign-ups with three first steps', 'welcome'],
  ['Onboarding email, getting started in five minutes', 'welcome'],
  ['Free trial ends in three days, upgrade to keep your features', 'notice'],
  ['New feature announcement: dark mode is here', 'launch'],
  ['Weekly analytics digest with the key numbers', 'newsletter'],
  ['Quarterly report with the headline metrics', 'results'],
  ['Case study showing how a customer doubled signups', 'results'],
  ['Review request after a purchase', 'personal'],
  ['Subscription renewal warning, your plan renews in a week', 'notice'],
  // transactional
  ['Order confirmation with a receipt and tracking link', 'notice'],
  ['Hotel booking confirmation with check-in details', 'notice'],
  ['Appointment reminder for tomorrow at ten', 'notice'],
  ['Magic link sign-in code that expires in ten minutes', 'notice'],
  ['Service outage and maintenance notice', 'notice'],
  ['Privacy policy update, what changed', 'notice'],
  ['Invoice for last month with line items and a total', 'notice'],
  ['School closure alert for Monday', 'notice'],
  // events and community
  ['Webinar invitation with a time, a speaker and a register button', 'event'],
  ['Team event invite for the Friday lunch', 'event'],
  ['Community picnic invitation, bring a dish', 'event'],
  ['Alumni networking evening, RSVP', 'event'],
  ['Annual fundraising appeal with a donate button', 'cause'],
  ['Volunteer recruitment email listing open roles', 'cause'],
  ['Petition email asking people to sign', 'cause'],
  // newsletters and content
  ['Weekly newsletter with three stories and a link to the podcast', 'newsletter'],
  ['Podcast new episode announcement', 'newsletter'],
  ['Employee newsletter for the whole company', 'newsletter'],
  // outreach and personal
  ['Cold email to brokerages introducing our product, book a call', 'outreach'],
  ['Project proposal email with a link to past work', 'outreach'],
  ['Thank you note to a client after the project', 'personal'],
  ['New Year email, motivational, minimal', 'personal'],
  // visual
  ['Mood board share with a feedback button', 'visual'],
  ['A lookbook email for the new season, photos first', 'visual'],
  // single components
  ['Create just a hero header section with a dark background', 'component'],
  ['Generate a three column pricing table component, highlight the middle plan', 'component'],
  ['Design a professional email footer with two columns', 'component'],
  ['Create a testimonial block with five stars', 'component'],
  ['Create a countdown timer section for a sale', 'component'],
  ['Create a centered social media bar', 'component'],
  ['Create a small disclaimer block for legal terms', 'component'],
];

test('every common kind of request routes to a category (none fall to general)', () => {
  const general = CASES.filter(([intent]) => route(intent).category === 'general').map(([intent]) => intent);
  assert.deepStrictEqual(general, []);
});

test('each kind of request gets the category a person would expect', () => {
  const wrong = CASES.map(([intent, want]) => ({ intent, want, got: route(intent).category })).filter((r) => r.want !== r.got);
  assert.deepStrictEqual(wrong, []);
});

test('a long request is not mistaken for a single component', () => {
  const long = 'Launch email for our new workshop series. Include a pricing table component, a countdown timer section, an agenda, a speaker bio, a FAQ, a testimonial block and a big register button at the bottom of the page.';
  assert.notStrictEqual(route(long).category, 'component');
});

test('notices and components get their own compositions', () => {
  assert.ok(route('Order confirmation with a receipt', [{ type: 'callout' }, { type: 'table' }]).pool.includes('notice'));
  assert.ok(route('Create a testimonial block with five stars', [{ type: 'quote' }]).pool.includes('component'));
  assert.ok(ARCHETYPES.notice.eligible([{ type: 'table' }]));
  assert.ok(!ARCHETYPES.component.eligible([{ type: 'hero' }, { type: 'feature' }, { type: 'steps' }]));
});
