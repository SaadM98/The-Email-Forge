# Block reference

An email is `hero`, then any content blocks, then `signoff` and/or `closing`. The header and footer are added for you.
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

### `hero` (required, first)
`eyebrow` (small pill), `title`, `sub`, `primary` (required button), `secondary` (optional button), `note` (small line under the buttons).
Keep the title under 10 words. One primary button.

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

### `signoff`
`body`. A lead line, then the sender's name and title from `brand.signature`.

### `closing`
`title`, `sub`, `primary`, `secondary`. The last call to action before the footer. Repeat the hero's goal, not a new one.

## Choosing blocks

| Goal | A good order |
| --- | --- |
| Cold outreach | hero, feature or paragraph, stats, button, signoff |
| Product update | hero, timeline, spotlight, closing |
| Welcome or onboarding | hero, steps, cards, signoff, closing |
| Promotion | hero, offer, grid, closing |
| Newsletter | hero, posts, spotlight, closing |
| Case study | hero, quote, stats, closing |

Six or fewer content blocks. If it does not fit one clear goal, it is two emails.
