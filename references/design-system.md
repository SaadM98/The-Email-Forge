# Design system

The request decides what the email looks like. Not just its colours: its skeleton, its sections, its feel. Two requests should
not produce two versions of one template. A thank-you note, a product launch, a Halloween invitation and a photo lookbook are four
different kinds of email, and they should look like it.

Only one thing is fixed in every email: the **footer**. It carries the sender's legal address, the reason line and
`{{unsubscribe_link}}`, and it can be as small as one quiet line. Everything else is chosen. If the brand has footer art, an
email that shows pictures ends on the dark footer card that draws it. The plain footer never draws it.

## Three layers

| Layer | What it is | Who decides |
| --- | --- | --- |
| **Brand** | Colours, fonts, corner shapes, button style, logo. Measured from the site. | The site. Never invented. |
| **Composition** | The skeleton: whether there is a logo bar, a hero, bands, a frame, how sections are headed, how it ends. | The request (`intent`), the blocks, and a seed. |
| **Look** | The mood or theme laid over the brand: soft, crisp, paper, inverse, or a themed preset like spooky or festive. | The words the user used, or a seed. |

Sections (the blocks inside) then take a style from the seed too, so a `details` block is a ticket stub in one email and ruled rows in
the next.

## Start with the design brief

```bash
node scripts/design.js "invite customers to a tasting evening" --brand brand-out/brand.json
```

It prints the composition for the request, the look to set (when the request names a feel), the sections to reach for and the
sections to leave out, and what the site's own design means for the email. Then write `brief.json` with an `intent` so the build
routes the same way.

## The twelve compositions

| Composition | Shape | Best for |
| --- | --- | --- |
| `letter` | Small plain name, modest headline, narrow column, one quiet button | Personal notes, thank-yous, check-ins |
| `note` | **No logo bar, no hero.** Opens on the first line, like a message from a person | Plain notes, outreach that should not look like marketing |
| `postcard` | **No logo bar, no hero.** The image first, one line, one button | Lookbooks, new arrivals, anything to be seen, not read |
| `editorial` | Letterhead with a rule, ruled section heads, a story headline | Stories, point-of-view announcements |
| `announcement` | Edge-to-edge colour: banner masthead, headline on a block, dark footer band | Launches, releases, promotions |
| `statlead` | A giant number leads, the rest follows | Results, reports, case studies |
| `showcase` | Bar, left hero, cards or media, hairline rhythm | Product updates, features |
| `split` | Headline beside its facts, tinted bands between sections | Updates with a few key numbers |
| `sequence` | Numbered section heads, steps or a timeline | Onboarding, how-tos, step-by-step |
| `invitation` | A framed centred card with an ornament | Events, parties, webinars |
| `poster` | One huge centred sentence, one button, lots of space | Reminders, last chance, a single offer |
| `digest` | A contents list, numbered sections | Newsletters, roundups, changelogs |

A hero is optional in every composition, and `note` and `postcard` have no logo bar at all. `poster` and `invitation` may drop it
too. `--archetype <name>` or `"archetype": "..."` in the brief pins one; otherwise the request picks it, and recent choices for the
same brief are steered away from.

## The sections to reach for

The router also tells the agent which sections suit a request and which to leave out:

| The request reads as | Reach for | Leave out |
| --- | --- | --- |
| Event | `details`, `columns`, `checklist`, `faq`, `ps` | stats, steps, timeline |
| Newsletter | `links`, `feature`, `columns`, `media`, `quote` | offer, cards, stats |
| Sale | `hero`, `offer`, `banner`, `ps` (three sections at most) | feature, cards, grid, timeline |
| Launch | `banner`, `compare`, `checklist`, `media`, `offer`, `columns` | steps, timeline, posts |
| Welcome or onboarding | `steps`, `checklist`, `columns`, `ps`, `offer` | stats, compare, posts |
| Results | `stats`, `compare`, `quote`, `faq`, `columns` | offer, steps, checklist |
| Outreach | `paragraph`, `checklist`, `quote`, `ps` | grid, cards, stats, offer, banner |
| Personal | `paragraph`, `ps` | everything else |
| Something to look at | `image` or `media` first, one caption, one button | everything text-heavy |
| Product | `columns`, `media`, `compare`, `cards`, `faq`, or a `gallery` for a catalogue, lookbook or team | timeline, posts, stats unless real |

## Reading a style request

Users name feels in loose words. Map them to parameters, never to a real company's tokens. Nothing here copies or claims a brand.

| They say | Do this |
| --- | --- |
| "Like Apple", "clean", "minimal" | `"look": "product"`, `letter`, `poster` or `statlead`; big quiet type, one accent, few sections |
| "Dark", "moody", "premium" | `"look": "midnight"` or `luxe`; `inverse` mood; `announcement` or `poster` |
| "Halloween", "spooky" | `"look": "spooky"`; `invitation` or `poster` |
| "Christmas", "festive", "holiday" | `"look": "festive"`; `invitation` or `announcement` |
| "Playful", "party", "birthday", "circus" | `"look": "party"`; `invitation` |
| "Editorial", "magazine" | `"look": "editorial"`; `editorial` or `digest` |
| "Like a personal email" | `note` (no hero, no logo bar) |
| "Just a photo", "lookbook" | `postcard` with an `image` first |

Say nothing about feel and the site's own design carries it: its colours and fonts, used in one of six moods, in a composition the
request picked.

## Anti-patterns

The reasons emails look machine-made:

- The same skeleton every time: logo bar, centred headline, three feature cards, dark banner, footer.
- A hero on everything, including a thank-you note.
- A pill button, a tinted card and a three-column row in every email.
- Sections that all share one anatomy: a small label, a heading, then items.
- The same section order for different requests.

Choose the shape for the request. If the email you just wrote could carry any other request's words, rewrite it.

## What to check

- `node scripts/design.js` before writing, and the preview's bottom line (`invitation · spooky · Design k7m2x9`) after.
- Click **Shuffle design** to see other compositions for the same words. The same seed always gives the same email.
- Phone width, and the footer: the legal address and unsubscribe link must be present in every composition (the lint errors if the unsubscribe link is missing).
- Everything is checked in Chrome only. Web fonts used by some looks do not load in Gmail or Outlook, which fall back.
