<div align="center">

# The Email Forge

**Describe the email. Point at your website. Paste the result.**

A free, open-source skill for AI coding agents that designs finished, on-brand marketing emails.
It reads your real brand off your real site, writes the copy as structured blocks, builds email-client-safe HTML,
and opens a live preview with one **Copy email** button. It runs on your own agent: no server, no API key, no sign-up.

<img src="docs/images/preview.png" alt="The Email Forge preview page showing an invitation email with Copy subject and Copy email buttons" width="880">

</div>

<p align="center"><img src="docs/images/gallery.png" alt="Eight different emails built by The Email Forge: a Halloween invitation, a winter sale, a tasting invitation, a product launch, a photo catalogue, a product page with a screenshot, a newsletter and an order receipt" width="100%"></p>
<p align="center"><sub>Eight requests, eight different designs. Each came from a short brief, none was hand-edited. Merge tags show a sample name.</sub></p>

---

## Why

Asking an AI for "an email" gets you something that looks fine in a browser and falls apart in an inbox. It does not know your colours or
fonts, the HTML changes every run, buttons turn into squares, images 404, and a hidden preview line shows up as blank space when you paste into
your email tool. Paid builders fix that, but you rebuild your brand by hand and pay monthly.

**The model only writes words and picks blocks. Code writes every tag.** That is why the output is the same quality on a small model as on a
large one, and why edits never corrupt the HTML.

## How it works

```
"Welcome email for new signups. Site is pine-tea.example. Offer free shipping on the first order."
        │
        ▼
 1. Measure the brand    a real headless browser reads colours, fonts, corner shapes, main button, logo and photos
 2. Design               the request picks a composition and a look, so each email gets its own shape
 3. Write the brief      plain-text blocks (hero, stats, steps, gallery, offer...), never HTML
 4. Build and check      tested components make table-based HTML; checks cover links, merge tags, unsubscribe, address, size
 5. Preview and edit     live page: edit the brief or click into the email and type
 6. Copy                 one button copies the rendered email. Paste it into any sender
```

## Quick start

**1. Install the skill.** In Claude Code:

```bash
git clone https://github.com/SaadM98/The-Email-Forge ~/.claude/skills/the-email-forge
```

Other agents that read an `AGENTS.md` file (Codex and others) can open the cloned folder as the project. See [Other agents](#other-agents).

**2. Give it a browser** (once, so it can measure your site):

```bash
cd ~/.claude/skills/the-email-forge && npm i -D playwright-core   # uses your installed Chrome
```

Without a browser library it still works from the page source, but says the result is thin.

**3. Ask.**

> Use the email forge. Write a welcome email for new signups of https://pine-tea.example. Offer free shipping on the first order. My merge tag is `{{first_name}}`.

The agent asks for your postal address and the button link, builds the email, opens the preview, and tells you what it measured and what it filled in.

**4. Click Copy email, paste, send.** The tool never sends anything.

No agent? `git clone` the repo and run `npm run dev` to open the live preview for the Pine Tea example. No install needed.

## Say it your way

| You say | What happens |
| --- | --- |
| "A welcome email for new signups" | A brand-true design picked from a seed. Ask again and you get a different one |
| "Make the launch look like Apple" | A matching look: palette, fonts, corner shapes, heading and button style |
| "Dark and spooky Halloween invite" | A themed look with its own type and an ornament, still your name, links and address |
| "Make it look like Stripe" | The agent measures stripe.com and borrows only its feel: type weight, corners, colour restraint. Never its logo or words |
| "Our autumn shelf, with prices" | A `gallery`: photos in a grid with titles, prices and links |
| "A thank-you note from me" | A plain, personal `note`: no logo bar, no hero |

When you ask for a change, the agent edits the brief instead of starting over, so the design stays put.

## Every email is different

An engine that lays everything out the same way makes every email feel mass-produced, so the whole identity changes, not only the order of sections.

- **Looks.** Sixteen presets, six brand-true moods, or a custom one from three colours. Four are named design languages: `fintech` ("like Stripe"), `mono` ("like Vercel"), `notebook` ("like Notion") and `warm`. None copies a real company's brand.
- **Compositions.** Fourteen skeletons, picked from what the email is for: a `note` has no hero, a `postcard` opens on an image, an `invitation` is a framed card, a `poster` is one big sentence, a `digest` numbers its sections, and so on.
- **Sections.** An event gets a ticket-stub `details` block and a `faq`; a newsletter gets a reading list; a launch gets a `banner` and a `compare`.
- **Seeds.** Every build prints `Design seed: k7m2x9`. The same seed gives the same email, a new one gives a new email, and **Shuffle design** in the preview tries another. Keep one with `"design": { "seed": "k7m2x9" }`.
- **Photos are automatic.** The skill uses your site's own photos (`@site-image`) or a free stock photo (`@stock:...`). If your site has photos and the email has none, the best one goes on the hero for compositions that suit it. You never download, convert or host anything.

Only the footer is fixed: the legal address, the reason line and `{{unsubscribe_link}}` are in every email, and can shrink to one quiet line.

```bash
node scripts/design.js "invite customers to a tasting evening" --brand brand-out/brand.json
```

That prints the composition, look, the sections to use and the ones to leave out, before the agent writes a word.

<details>
<summary><b>The preview page</b></summary>

<br>

A single self-contained page. No framework, and the only server is a local one that watches your files.

- **Desktop and Phone** widths, and **Shuffle design** for another layout of the same words.
- **Edit text**: switch it on, click anywhere in the email and type.
- **Copy email** copies the *rendered* email, your typed changes included. It leaves out the hidden preview line and Outlook-only code that show up as blank gaps and warped buttons in a visual editor.
- **Copy subject** and **Copy preview text**, both editable, with character counts. **Copy HTML code** and **Copy plain text** for senders that take raw HTML or text.
- **Live reload**: when the brief changes the page updates. If an edit makes it invalid, the last good version stays on screen with the error above it.

</details>

<details>
<summary><b>Brand extraction</b></summary>

<br>

```bash
node scripts/extract-brand.js https://your-site.com --out brand-out
```

It opens your site in a real headless browser, forced to the light colour scheme, and measures what is on screen:

| Measured | How |
| --- | --- |
| Colours: background, headings, body, muted, panel, border | Computed styles, weighted by how much text uses each. Headings on a photo are ignored |
| Main button and its shape | The most prominent filled button outside the footer, never a cookie banner |
| Fonts | The families the page loaded, with a matching fallback stack and a Google Fonts link only if Google serves the font |
| Corner radius for cards, images and buttons | Median over real cards |
| Logo | The image that links home from the header. Customer logos in carousels are rejected |
| Photos | The site's own pictures, ranked by size and position, each checked to load. WebP and SVG are converted to JPEG and PNG |
| Navigation and booking link | Header links on the same site; Calendly, Cal.com, HubSpot meetings and similar |

It writes `brand.json`, a report that marks **every field measured, derived or missing**, and `site.png` to compare against. What it cannot know, it asks for: the **postal address is never guessed**.

**How well does it work?** On 10 very different public sites it produced a brand that met four fixed criteria on 9 of 10: rendered in a real browser, found the heading font, found a filled main button, and readable text on the background. Basecamp has no filled button, so it fell back to its heading colour. Checking against screenshots found and fixed four real errors. Most modern sites use an inline SVG logo that email apps cannot show, so those emails show the brand name as text until you host a PNG (9 of the 10 sites). Treat extraction as a strong first draft that an agent checks, not as ground truth.

</details>

<details>
<summary><b>The 37 blocks</b></summary>

<br>

All plain-text fields. Full reference in [references/blocks.md](references/blocks.md).

| Block | For |
| --- | --- |
| `hero` | Eyebrow, headline, subtext, buttons, and an optional photo |
| `stats` | 2 to 4 headline numbers, as a panel, rules, tiles or a dark facts strip |
| `steps` `timeline` | A numbered how-to; dated or ordered updates |
| `cards` `grid` `pair` `columns` | Points and features, stacked, two-up, side by side or in short columns |
| `feature` `paragraph` `ps` | One idea; plain personal text; a postscript |
| `gallery` | Photos in a grid with titles, prices and links: a catalogue, a lookbook, a team |
| `media` `image` `video` | An image beside its text; a full-width image; a thumbnail with a play bar |
| `spotlight` `posts` `links` | One highlighted card; article cards with covers; a reading list |
| `quote` | A customer quote, with optional stars |
| `offer` `button` `banner` | A code and button; a standalone call to action; an edge-to-edge statement band |
| `checklist` `faq` `compare` | A ticked list; questions and answers; old way against new way |
| `details` | Date, time, place and price as a ticket stub, ruled rows or big type |
| `table` `pricing` `code` `callout` `countdown` `progress` `fineprint` `social` | Receipts, plans, one-time codes, alerts, countdowns, progress bars, small print, link pills |
| `signoff` `closing` `divider` | The sender's name; the final call to action; an ornament |

The footer is always added. The header is added unless the composition drops it, and a hero is optional.

</details>

<details>
<summary><b>The brief: everything an agent writes</b></summary>

<br>

No HTML anywhere:

```json
{
  "subject": "Welcome. Here is how to brew your first pot",
  "preheader": "Three small steps, and a little something for your first order.",
  "reason": "You're receiving this because you signed up at pine-tea.example.",
  "campaign": "welcome",
  "blocks": [
    { "type": "hero", "eyebrow": "Welcome", "title": "Tea, slowly.\nStarting now.",
      "sub": "Hi {{first_name}}, thank you for joining.",
      "primary": { "label": "Shop the blends", "url": "@call" } },
    { "type": "stats", "items": [ { "value": "14", "label": "growers we have\nvisited in person" },
                                  { "value": "48h", "label": "from packing\nto your door" } ] },
    { "type": "offer", "title": "Free shipping on your first box", "code": "FIRSTPOT",
      "primary": { "label": "Pick a blend", "url": "@call" } }
  ]
}
```

Links can be `@call` (your booking link, with tracking tags added), `@site/path` (a page on your own site), or any full address or merge tag.
Bold is `**like this**` and a line break is `\n`. Anything else is escaped, so a model cannot inject markup by accident.

</details>

## Built for real inboxes

Every rule exists because a real email broke. They are written up, with what was and was not verified, in [references/email-client-rules.md](references/email-client-rules.md). A few:

- **Buttons are drawn on the link, never on a table cell.** Visual editors draw a cell border as a square around a round button.
- **The hidden preview line is left out of the copy.** Pasted into a visual editor it becomes a blank gap at the top.
- **Images are hosted https addresses on your own `www` host.** A bare domain often redirects every path to the home page, and Gmail and Outlook strip base64 images. JPG and PNG only: WebP does not show in Outlook desktop.
- **Under 102 KB.** Gmail cuts longer emails off with "message clipped". These come out at 15 to 20 KB.
- **Merge tags must match your sender.** A tag it does not know is sent as raw text, so the checks flag tags you did not declare.
- **Light colour scheme declared**, and a font fallback for every web font, because Gmail ignores web fonts.

## What is verified, and what is not

| | |
| --- | --- |
| Builds, checks, the 37 blocks, the compositions, the layout designs and the looks | 131 automated tests, including snapshot tests of the example emails, every seeded design and every look, and a contrast check across presets, moods and seeds |
| Brand extraction | A real-browser test against a local page, plus the 10-site run above |
| Copy email | Clipboard contents captured and inspected in Chrome: rendered rich text, edits included, no preview line, no comments |
| Layout | Rendered in Chrome at desktop and phone widths |
| Free stock photos | Without a free Pexels or Unsplash key, the keyless Openverse library is hit-or-miss (it found nothing for "tea"). The Pexels and Unsplash paths are tested with stand-in responses, not real keys |
| **Real inboxes: Gmail, Apple Mail, Outlook** | **Not tested yet.** This is the next milestone. Send a test to yourself before every real send |
| Other agents (Codex, Grok Build, ...) | **Not tested.** Only Claude Code has been used. `AGENTS.md` follows the common convention |
| Paste into specific email tools | Tried once in one visual editor, where it exposed the two fixes above. Others untested |

Several looks use web fonts (Creepster, Fredoka and others) that only some clients load. Everywhere else the fallback shows.

## Other agents

[AGENTS.md](AGENTS.md) holds the same workflow in the common `AGENTS.md` format, which several coding agents read from the project folder.
Open the cloned repo as your project and ask for an email. I have not verified each agent's loading rules, so if one does not pick it up, tell it to read `SKILL.md`.

## How it compares

There are other email skills, and some are good. I read three: [email-marketing-bible](https://github.com/CosmoBlk/email-marketing-bible) (broad email strategy, copy and compliance guidance), [skill-email-html-mjml](https://github.com/framix-team/skill-email-html-mjml) (cross-client rendering through MJML) and [email-campaigns-claude](https://github.com/irinabuht12-oss/email-campaigns-claude) (design blocks and sending through Resend). From what I read, none measures a site's brand with a script and builds from tested blocks with a copy-ready preview, which is the gap this fills. If you only need rendering fixes, MJML is a fine tool, and it is on the roadmap as a possible build target here.

## Roadmap

- [x] Brand and brief to client-safe HTML, with checks
- [x] Live-edit preview with rendered copy
- [x] Brand extraction from a URL, and "look like this site" from a named reference
- [x] Automatic images: the site's own photos, or free stock photos
- [x] Unique looks, compositions and sections for every request
- [ ] Test in real Gmail, Apple Mail and Outlook, and publish the screenshots
- [ ] Verify Codex and Grok Build skill loading
- [ ] An evaluation set: 20 prompts, scored against a plain agent with no skill
- [ ] MJML as an optional build target
- [ ] A static, client-only web preview for sharing

See [docs/ROADMAP.md](docs/ROADMAP.md).

<details>
<summary><b>Project layout</b></summary>

```
SKILL.md                 the workflow an agent follows
AGENTS.md                the same, for agents that read AGENTS.md
components/              the blocks, compositions, looks, theme and layout. The only code that writes HTML
scripts/extract-brand.js measure a site into brand.json (+ extract/ for the probe, deriving and colour maths)
scripts/extract-look.js  measure a named site's feel as a look
scripts/build.js         brand.json + brief.json -> email.html, paste.html, email.txt, preview.html
scripts/serve.js         live preview on localhost
scripts/design.js        the design brief for a request, before the brief is written
scripts/lint.js          the checks
examples/                a real brand (Realtics) and a fictional one (Pine Tea Co.)
references/              block reference, writing guide, looks, design system, email-client rules
test/                    unit, snapshot and real-browser tests
```

</details>

## Contributing

Issues and pull requests are welcome, especially: a site the extractor gets wrong (include the URL and what it measured), a block you
need, and anything you see in a real inbox that looks different from the preview. Run `npm test` first. If you change email HTML,
regenerate snapshots with `npm run snapshots` and read the diff. Please read
[references/email-client-rules.md](references/email-client-rules.md) before changing a component.

## Not legal advice

Commercial email is regulated: CASL in Canada, CAN-SPAM in the US, GDPR and PECR in Europe, and more. The tool adds an unsubscribe
link and a place for your postal address and checks they are there. It does not make a campaign compliant. You are the sender.
Check the rules for where you send.

## Licence

MIT. Built by [Saad Mansoor](https://github.com/SaadM98). The Realtics example is the author's own company. Pine Tea Co. is fictional.
