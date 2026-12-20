# Block reference

An email is whatever sections its request needs. A `hero` is optional (a plain note has none), and some compositions drop the logo bar too.
The footer is always added for you, with the legal address and unsubscribe link. Run `node scripts/design.js "<what the email is for>"` to see which sections suit a request.
All text is plain text: `**bold**` for emphasis, `\n` for a line break. Never write HTML. Anything an agent writes is escaped.

Every block accepts an optional `top` (pixels of space above it) when the default spacing is wrong.

**Links** (anywhere a `url` is asked for):

| Write | Becomes |
| --- | --- |
| `@call` | `brand.links.call`, with the campaign's tracking tags added |
| `@site/pricing` | `brand.url` + `/pricing` |
| `https://…`, `mailto:…`, `tel:…` | used as written |
| `{{merge_tag}}` | left for your sender to fill in |

**Images** (`src`, `image`): a full `https://` address, or a file name that is joined to `brand.assetBase`. Images must be
hosted. Use JPG or PNG: WebP and AVIF do not show in Outlook desktop.

A button is `{ "label": "Book a call", "url": "@call" }`.

## Blocks

### `hero` (optional)
`eyebrow` (small pill), `title`, `sub`, `primary` (required button), `secondary` (optional button), `note` (small line under the buttons).
Keep the title under 10 words. One primary button.
Optional photo: `src` (`"@site-image"`, `"@stock:<what it shows>"` or a hosted https image) and `alt`. It leads the email, above the headline, at column width (with a colour block or band as the hero, it follows the block). Use it when the design brief's "Photos" line says so; a note, receipt or letter stays text-only.

### `image`
`src`, `alt` (required), `url` (optional link). Full width, rounded.

### `stats`
`items`: 2 to 4 of `{ "value": "5", "label": "banks supported" }`. Values are short ("98%", "3x", "$0"). Only use numbers you can stand behind.

### `steps`
`label`, `title`, `items`: of `{ "title", "body" }`. Numbered automatically. Best at 3 to 5 steps.

### `cards`
`label`, `title`, `items`: of `{ "label", "title", "body" }`. Stacked text cards, one point each.

### `grid`
`label`, `title`, `items`: of `{ "title", "body" }`. Two across on desktop, stacked on phones. Use an even number.

### `pair`
`items`: exactly two of `{ "label", "title", "body" }`. Two larger side-by-side cards.

### `feature`
`label`, `title`, `body`. One idea: a small label, a heading, one paragraph.

### `paragraph`
`body`. Plain body text. Use for the personal, plain-spoken part of an email.

### `timeline`
`label`, `title`, `items`: of `{ "tag", "title", "body" }`. `tag` is a date or "First". Good for changelogs.

### `spotlight`
`label`, `title`, `body`, `url`, `linkLabel` (optional, default "Read more"). One highlighted card with a text link.

### `posts`
`label`, `title`, `items`: of `{ "image", "title", "url", "alt", "tags": [], "linkLabel" }`. Article cards with a cover image.

### `quote`
`quote`, `name`, `role` (optional). A real quote from a real customer only.

### `offer`
`title`, `body`, `label`, `code` (shown as a dashed code chip), `primary` (required). A dark banner for a discount or deadline.

### `button`
`primary` (required), `secondary`. A standalone call to action between sections.

### `checklist`
`label`, `title`, `items` (each `title`, optional `body`). A tick, a dot or a number beside each line, by design setting.

### `faq`
`label`, `title`, `items` (each `title` is the question, `body` the answer). Plain type between hairlines, a "Q" mark, or panels.

### `compare`
`label`, `title`, `items`: exactly 2, each `title` and `body`. Each line of `body` becomes a bullet. The old way on the left, the new way highlighted on the right.

### `details`
`items` (each `label`, `value`), optional `label` and `title`. Date, time, place, price. A ticket stub, ruled rows or big type.

### `links`
`label`, `title`, `items` (each `title`, `url`, optional `body`). A reading list, with arrows, large numbers or underlined headlines.

### `columns`
`items`: 2 or 3, each `title` and `body`, optional `label` and `title`. Short text columns under a rule, in panels, or with a large number.

### `banner`
`title`, optional `body`, `label` and `primary`. An edge-to-edge statement band in the accent colour (or ink). Use it once.

### `gallery`
`items` (2 to 8): of `{ "src", "alt", "title", "body", "price", "url", "linkLabel" }`, optional `label`, `title` and `columns` (2 or 3, default 2). Photos in a grid: a shop catalogue, a lookbook, a team, a gallery. Each item is a picture, a title, and optionally a price, a line of text and a link. `src` can be `@site-image`, `@site-image:N`, `@stock:<what it shows>` or a hosted https image. Two across stays two across on a phone; three across stacks. The photos keep their own shape, so photos of one shape look best. Its style (a panel behind each item, or plain) comes from the design seed.

### `media`
`src`, `alt`, `title`, `body`, optional `label`, `side` (`left` or `right`), `url`, `linkLabel`. An image beside its text.

### `ps`
`body`. A postscript line.

### `divider`
No fields. A quiet break between sections: the look's emoji ornament three times, or a hairline when the look has none. Use it once, before the middle of a longer email.

### `signoff`
`body`. A lead line, then the sender's name and title from `brand.signature`.

### `closing`
`title`, `sub`, `primary`, `secondary`. The last call to action before the footer. Repeat the hero's goal, not a new one.

## Design settings (optional `design` object in the brief)

The brand is fixed. These change the layout. Leave `design` out and every build picks a new random one. Give `seed` to repeat one,
or name individual settings to pin them. Unnamed settings still vary.

| Setting | Values | What it changes |
| --- | --- | --- |
| `seed` | any text | Repeats a whole design. Printed after every build |
| `header` | `split`, `center` | Logo left with the header button, or centred alone |
| `hero` | `center`, `left`, `panel`, `block` | Headline open and centred, left-aligned, on a tinted card, or on a full-width band in the accent colour (falls back to a card when the look has no accent that text can sit on) |
| `eyebrow` | `pill`, `text` | Small label above the headline as a pill or spaced capitals |
| `stats` | `panel`, `rule`, `tiles` | Numbers on one panel, between two rules, or as separate tiles |
| `steps` | `circles`, `numerals`, `rule` | Circled numbers, large numerals, or ruled rows |
| `cards` | `filled`, `plain` | Cards on a tint, or text between hairlines |
| `offer` | `ink`, `panel`, `outline` | Dark banner, tinted card, or outline |
| `signoff` | `plain`, `panel` | Name and line open, or on a tinted card |
| `closing` | `center`, `panel`, `band` | Open, tinted card, or dark band |
| `footer` | `card`, `plain` | Dark card, or plain under a hairline |
| `density` | `0.8`, `1`, `1.2` | Spacing between sections |
| `scale` | `0.9`, `1`, `1.1` | Headline size |
| `details` | `stub`, `rows`, `big` | The facts block as a ticket stub, ruled rows or big centred type |
| `columns` | `rule`, `card`, `number` | Columns under a rule, in panels, or with large numbers |
| `faq` | `lines`, `q`, `card` | Questions between hairlines, with a "Q" mark, or in panels |
| `checklist` | `tick`, `dot`, `number` | The mark beside each line |
| `links` | `arrows`, `numbered`, `plain` | The reading list marker |
| `compare` | `panel`, `split` | Two boxes, or two columns split by a line |

`"seed": "classic"` is the original centred layout. A seeded pick never puts two tinted panels back to back; an explicit setting is never changed.

## Utility blocks: receipts, plans, codes, alerts

These cover transactional and one-piece emails. Plain-text fields like every other block.

| Block | Fields | Notes |
| --- | --- | --- |
| `table` | `columns` (2 to 4 headings), `rows` (arrays, one cell per column), `total`? (one cell per column), `title`?, `label`? | Amount columns right-align on their own. |
| `pricing` | `items` (2 or 3): `name`, `price`, `period`?, `body`? (one feature per line), `badge`?, `highlight`?, `primary`?. `title`?, `label`? | One item can be `highlight: true`. |
| `countdown` | `items` (2 to 4): `value`, `label`. `title`? | A picture of the numbers you write, not a live clock. The build warns about this. |
| `video` | `src`, `alt`, `url`, `label`?, `duration`? | A thumbnail with a play bar under it. `src` can be `@site-image` or `@stock:...`. |
| `code` | `value`, `label`?, `note`? | Sign-in codes, confirmation numbers, discount codes. |
| `callout` | `title`, `body`, `tone`? (`info`, `warning`, `success`), `primary`? | Outages, policy changes, security notes. |
| `fineprint` | `body` | Small centred disclaimer. |
| `progress` | `label`, `percent` (0 to 100), `caption`?, `title`? | The percent is yours; nothing is computed. |
| `social` | `items` (2 to 6): `label`, `url` | Text pills, no icons (icons would need hosted images). |

`quote` also takes `rating` (1 to 5) for a row of stars above it. A QR code needs a hosted image: add it as an `image` block.

## Images: `@site-image` and `@stock:...`

Any block that takes a picture (`image`, `media`, `video`, each `posts` item's `image` and each `gallery` item's `src`) accepts these instead of an address:

| `src` | What you get |
| --- | --- |
| `"@site-image"` | The best unused photo from the site (found during extraction, checked to load, WebP converted to JPEG). |
| `"@site-image:2"` | The second photo in `brand.images`. |
| `"@stock:team meeting in a bright office"` | A free stock photo of that subject. Pexels or Unsplash if `PEXELS_API_KEY` or `UNSPLASH_ACCESS_KEY` is set, otherwise Openverse (public domain, no key). |

`alt` is filled in from the photo if you leave it out. The choice of stock photo is saved in `.email-forge-images.json` next to the brief, so rebuilds keep it. Delete that file to draw a new one.
Site photos that are WebP are served as JPEG through wsrv.nl, a free image proxy; run extraction with `--no-image-proxy` to never use it (WebP photos and SVG logos are then skipped).

## Choosing blocks

| Goal | A good order |
| --- | --- |
| Cold outreach | hero, feature or paragraph, stats, button, signoff |
| Product update | hero, timeline, spotlight, closing |
| Welcome or onboarding | hero, steps, cards, signoff, closing |
| Promotion | hero, offer, grid, closing |
| Newsletter | hero, posts, spotlight, closing |
| Case study | hero, quote, stats, closing |
| Event invitation | hero, details, columns, faq, ps |
| Launch | hero, banner, compare, checklist, offer |
| Personal note | paragraph, paragraph, ps, signoff (no hero) |
| Photo or lookbook | image, paragraph, button (no hero), or a gallery for several photos |
| Shop catalogue or team | hero, gallery, button |
| Receipt or booking | callout, table, details, button, fineprint |
| Sign-in code | paragraph, code, button, fineprint |
| Pricing or class launch | hero, countdown, pricing, progress, social |
| Newsletter (digest) | hero, links, feature, columns, quote, signoff |

Six or fewer content blocks. If it does not fit one clear goal, it is two emails.

These orders are starting points, not a template. Swap a block, drop one, or start with a `quote` or `offer` so a run of emails does not share one skeleton.
