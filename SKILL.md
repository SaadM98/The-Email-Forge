---
name: the-email-forge
description: Design a finished, on-brand marketing email from a website and a request, ready to copy and paste into any email sender. Use when the user wants to write, design or draft a marketing, cold, announcement, welcome, newsletter or promotional email, or mentions emailing their contacts or customers. Measures the real brand (colours, fonts, shapes, logo) from the site, writes the copy as plain-text blocks, builds client-safe HTML, and opens a live preview with Copy email and Copy subject buttons. Never sends.
---

# The Email Forge

Turn "an email about X, my site is Y" into a finished email the user pastes into their own sender.

**You write the words and choose the blocks. The code writes all HTML.** Never write email HTML by hand: the builder carries
every email-client fix (Outlook, Gmail, Apple Mail, visual editors). Never send anything.

## 1. Ask (one message, only what you cannot find out)
- What is the email for, and what is the one thing the reader should do?
- Who receives it? A cold list, customers, a trial, an event?
- The website address.
- Which merge tags does their sender fill in (for example `{{first_name}}`)? A tag the sender does not know goes out as raw text.
- The company name and postal address for the footer. Never guess this.
- Where should the button go? A booking link, a pricing page, a signup page.
- The sender's name and title, if the email is from a person.

## 2. Get the brand from the site
```bash
node scripts/extract-brand.js https://their-site.com --out brand-out
```
This opens the site in a real headless browser and measures it: colours, fonts, corner shapes, the main button, the logo and the
navigation. It writes `brand-out/brand.json`, `extract-report.json` (every field marked measured, derived or missing) and `site.png`.

- It needs `playwright`, `playwright-core`, `puppeteer` or `puppeteer-core`, and Chrome or Chromium. If none is installed it
  reads the page source only, says so, and gives a much thinner result. Offer to install one (`npm i -D playwright-core`) or
  continue with the thin result.
- Look at `site.png` and compare the colours and fonts to the report. Say what you changed.
- Fill what it cannot know: `footer.legal` (required), `signature`, `links.call` (the booking link, if any), and `mergeTags`.
- Logos: a hosted SVG or WebP logo is turned into a PNG automatically (through the free wsrv.nl image proxy). A logo drawn inline on the
  page has no address, so the email shows the brand name as text. That is fine; do not ask the user to export one.
- **Images are automatic. Never ask the user to download, convert or host a picture.** Extraction lists the site's own photos in
  `brand.images` (ranked, checked to load, WebP already converted). In a brief, set a block's `src` to:
  - `"@site-image"` for the best unused photo from the site (`"@site-image:2"` for the second), or
  - `"@stock:<what the photo shows>"` for a free stock photo, for example `"@stock:team meeting in a bright office"`. Use this when the
    site has no photo that fits the email, or the email is about something the site does not show. Describe the subject, not the mood.
  The build fills in the address and the alt text, and notes the photo credit. A stock photo is saved next to the brief, so the same
  brief keeps the same photo. Stock photos come from Pexels or Unsplash if the user has set `PEXELS_API_KEY` or `UNSPLASH_ACCESS_KEY`
  (free keys, better photos), otherwise from Openverse (no key, public-domain only). Use a full https address only when the user gives one.

## 3. Design the email, then write the brief
**Design first.** Decide what shape this email should have before you write a word. Run:
```bash
node scripts/design.js "<what the email is for, in the user's words>" --brand brand-out/brand.json
```
It prints the composition that suits the request (a framed invitation, a plain note, a postcard that is only an image, a poster, a
digest, a number-led report, ...), the look to set, the sections to reach for and the sections to leave out. Read
`references/design-system.md`. **The structure is not fixed.** A hero is optional and the logo bar is optional, and many emails
should have neither: a thank-you is a few paragraphs of text, a lookbook is an image and a button, a sale is one big sentence.
Only the footer (legal address, reason line, unsubscribe link) is always there, and it can be one quiet line. Put `"intent"` in
the brief (what the email is for, in plain words) so the build routes to the same composition you designed.
When the site has photos of its own, the builder also puts the best one on the hero by itself for photo-friendly compositions (showcase, editorial, announcement, split, invitation, sequence) if the email has no photo yet. It says so in the build notes; set `"photo": false` in the brief to leave it out, or give the hero its own `"src"`. It only ever uses the site's own photos, never a guessed stock photo.

The design brief also has a **Photos** line: where a photo belongs for that composition (usually `"src": "@site-image"` on the hero), or that the email should stay text-only. Follow it. An email with no photo at all looks plain next to a designed one, so when the line says to use one, use one.

Then read `references/writing-guide.md`, pick sections from `references/blocks.md`, and create `brief.json`:

```json
{
  "subject": "Your audit package, built in one click",
  "preheader": "Trade records, trust ledger and compliance in one place.",
  "reason": "You're receiving this because you're on our contact list.",
  "campaign": "audit-readiness",
  "blocks": [
    { "type": "hero", "eyebrow": "For brokerages", "title": "Audits stop being a scramble", "sub": "…",
      "primary": { "label": "Book a call", "url": "@call" } },
    { "type": "stats", "items": [ { "value": "1", "label": "click to the audit package" }, { "value": "0", "label": "files to chase" } ] },
    { "type": "closing", "title": "…", "sub": "…", "primary": { "label": "Book a call", "url": "@call" } }
  ]
}
```
Plain text only. `**bold**` and `\n` are the only formatting. One goal, one primary action, six or fewer content blocks, no invented facts.
Give the user three subject lines and say which you would send.

**Choose the look.** A *look* is the whole visual identity of the email: palette, type, shapes, heading and button style.
Ask what feel the user wants ("like Apple", "dark and spooky", "festive", "a clown birthday party") and set `"look"` in the
brief. Read `references/looks.md` for the presets, the words that map to each, and how to write a custom look from three colours.
**When they name a company or site as the style** ("like Stripe", "in the style of linear.app", "feels like Notion"), do not guess it from
memory. Measure it: `node scripts/extract-look.js https://<that company's site> --out reference-out`. It reads the real page and writes
`reference-out/look.json`: that site's page and text colours, corner sizes, headline weight and letter spacing. Paste that object into the
brief as `"look"`. The email stays the sender's: their name, logo, links, words, images and address. By default the sender's own button
colour is kept; add `--accent reference` only when they want it "exactly like" the reference. Tell the user what carried over, and that the
reference's own typeface usually cannot load in an email (the command says so). Never copy the reference's logo, wording or images. If the
command fails or no browser is installed, fall back to the nearest preset (`fintech`, `mono`, `notebook`, `product`; see `references/looks.md`).
Leave `look` out when they say nothing: each build then gets a different brand-true mood. Use `"look": "brand"` only when they
want the site's exact styling. A look never changes the brand name, logo, links or address.

**Make it different from the last one.** Every build already gets a fresh composition, look and layout (see step 4), but emails still
feel alike when the sections repeat. Choose sections for the request, not out of habit: an event wants `details` and `faq`, a
newsletter wants `links` and `columns`, a launch wants a `banner` and a `compare`, outreach wants plain `paragraph`s and a `ps`.
`design.js` lists what to reach for and what to leave out. Do not open every email with the same hero, stats and offer. If you
built an earlier email in this session, change the shape, not just the words.

## 4. Preview and edit
```bash
node scripts/serve.js --brand brand-out/brand.json --brief brief.json --open
```
Opens a live preview. Each run picks a fresh seed, which sets the composition, look and layout together. The bottom of the page shows
them, for example `invitation · spooky · Design k7m2x9`. When you edit `brief.json` the page updates by itself and the design does not
change. **Shuffle design** tries another composition, look and layout for the same words. A look you set in the brief stays in its theme but
varies its accent and layout. To keep one exact email, put `"design": { "seed": "k7m2x9" }` in the brief. Never tell the user two emails will match, and never pin a seed unless they like it. The user can also switch on **Edit text** and click
into the email to type, and the page shows the result. If the brief has an error the last good version stays on screen with the
problem shown above it.

**When the user asks for a change, edit the brief; do not start again.** "Make the headline shorter", "swap the second section for a quote",
"add a price to each item", "warmer tone": change only those fields in `brief.json` and leave everything else as it is. The preview
updates in place and the design stays. Start over (a new brief, a new design) only when they ask for a different email. When they say
they like the design, pin it with `design.seed` so later edits cannot reshuffle it. If a request does not fit any block, say so and use
the closest one (a photo catalogue, lookbook or team is a `gallery`; a receipt is a `table`) instead of writing HTML.

For files instead: `node scripts/build.js --brand … --brief … --out out/email --check-urls` (add `--seed <text>` to repeat an email, `--look <name>` to try a look) writes `email.html`, `paste.html`,
`email.txt`, `email.json` and a standalone `preview.html`.

## 5. Fix and check
The build prints ERRORS and warnings. Fix every error and rebuild. Report each warning to the user in plain words. Open the preview at
both Desktop and Phone widths and look at it before you say it is done. `--check-urls` fetches every image and flags broken or redirecting ones.

## 6. Hand over
Tell the user exactly this:
1. In the preview click **Copy email** and paste into the sender's editor. It copies the rendered email, so it looks the same when pasted.
2. Click **Copy subject** and paste it into the subject field. Set the preview text too if the sender has a field for it.
3. If the sender adds its own unsubscribe link when it sends, set `"unsubscribe": false` under `footer` in `brand.json` and rebuild, so the reader
   does not see two. Only do this when the user says so. The address stays. If the sender adds a whole legal footer (address too), delete the block
   between `FOOTER:START` and `FOOTER:END` (in the HTML code).
4. Send a test to themselves first, and open it on a phone.
5. Say what was measured from the site, what you filled in by hand, and what is untested. The tool has been checked in Chrome, not in a real
   Gmail, Apple Mail or Outlook inbox.

## Rules that do not bend
- No HTML in the brief. No invented statistics, customers, quotes or deadlines. No guessed postal address.
- Never send, schedule or upload anything. Hand the user the copy buttons and stop.
- Images are `@site-image`, `@stock:...` or hosted https URLs. Never base64.
- If something is missing or uncertain, say so. The extraction report exists so you can.

See `references/email-client-rules.md` for why the builder does what it does.
