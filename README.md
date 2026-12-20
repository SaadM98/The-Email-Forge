<div align="center">

# The Email Forge

**Describe the email. Point at your website. Paste the result.**

A free, open-source skill for AI coding agents that designs finished, on-brand marketing emails.
It reads your real brand off your real site, writes the copy as structured blocks, builds email-client-safe HTML,
and opens a live preview with one **Copy email** button. It runs on your own agent. No server. No API key. No sign-up.

<img src="docs/images/preview.png" alt="The Email Forge preview page showing a welcome email with Copy subject and Copy email buttons" width="880">

</div>

---

## The problem

Asking an AI for "an email" gets you something that looks fine in a browser and falls apart in an inbox. It does not know your
colours or fonts. The HTML is different every run. Buttons turn into squares. Images 404. A hidden preview line
shows up as blank space when you paste into your email tool. Outlook ignores half of it. And once you start editing, each
round of tweaks makes the HTML a little worse.

Paid email builders solve this, but you have to leave your workflow, rebuild your brand by hand, and pay monthly to send a list a message.

## What this does

```
"Welcome email for new signups. Site is pine-tea.example. Offer free shipping on the first order."
        │
        ▼
 1. Measure the brand      real headless browser reads colours, fonts, corner shapes, main button, logo, navigation
 2. Write the brief        the agent writes plain-text blocks (hero, stats, steps, offer...), never HTML
 3. Build                  deterministic, tested components produce table-based, client-safe HTML in a fresh layout
 4. Check                  image links, merge tags, unsubscribe, postal address, Gmail's 102 KB limit, square buttons
 5. Preview and edit       live page: click into the email and type, shuffle the design, or edit the brief and watch it update
 6. Copy                   one button copies the rendered email. Paste it into any sender. Done.
```

**The model only writes words and picks blocks. Code writes every tag.** That one rule is why the output is the same quality
on a small model as on a large one, and why edits never corrupt the HTML.

## Every email looks different, and you can say how

An engine that always lays things out the same way makes every email feel mass-produced. The Email Forge changes the whole visual identity, not only the layout, and it lets you steer it in plain words.

**Say what you want.** "Make the product launch look like Apple." "Dark and spooky Halloween party invite." "A circus birthday." The agent picks a **look** (palette, fonts, corner shapes, heading and button style, an optional emoji ornament) that fits, or builds a custom one from three colours. Sixteen generic presets ship in the box: `product`, `midnight`, `editorial`, `bold`, `pastel`, `festive`, `spooky`, `party`, `luxe`, `nature`, `retro`, `tech`, and four named design languages, `fintech` ("like Stripe"), `mono` ("like Vercel"), `notebook` ("like Notion") and `warm`. Naming a company asks for its feel (type weight, corner size, colour restraint), never its logo or brand. None copies a real company's brand.

<p align="center"><img src="docs/images/looks.png" alt="The same Pine Tea Co. email in six different looks: clean product, midnight, spooky, festive, party and tech" width="100%"></p>

**Say nothing, and it still differs.** With no look set, every build picks a brand-true mood from a seed: the site's own colours and fonts, used differently each time (soft, crisp, paper, tint, loud, inverse). A seed also picks the layout: header, hero, stats, steps, offer, closing and spacing. A themed look still varies, because the same preset swaps in another accent and holds only some of its layout leanings.

- A new email gets a new random seed, printed as `Design seed: k7m2x9`. **Shuffle design** in the preview tries another composition, look and layout for the same words.
- The same seed always gives the same email, so editing a brief never reshuffles it under you. Keep one with `"design": { "seed": "k7m2x9" }` in the brief, or pass `--seed k7m2x9`.
- Set a look with `"look": "spooky"` in the brief or `--look spooky`. Pin any single layout choice with `"design": { "hero": "left" }`.
- `--seed classic` gives the original brand styling and centred layout.

**Or name a site.** "Make it look like Stripe." The agent runs `node scripts/extract-look.js https://stripe.com`, which measures that site's real page and text colours, corner sizes, headline weight and letter spacing and writes them as a look. The email is still yours: your name, logo, links, words and address, and by default your own button colour. Only the feel of the reference carries over, never its branding. A licensed typeface (Stripe's Söhne, say) cannot load in an email, so it falls back to a system font. Four ready-made design languages (`fintech`, `mono`, `notebook`, `warm`) cover the same ground when a site can't be measured.

**The structure changes too.** Emails are not a masthead, a hero, some sections and a footer every time. A request is routed to a **composition**: twelve of them, each a different skeleton. `note` is plain text with no logo bar and no hero, like a message from a person. `postcard` opens on an image, with a line and a button. `invitation` is a framed card, `poster` is one big sentence, `digest` numbers its sections, `statlead` leads with a number, `split` sets the headline beside its facts, and so on. A hero is optional, the logo bar is optional, and the sections themselves differ by request: an event gets a ticket-stub `details` block and a `faq`, a newsletter gets a reading list, a launch gets a `banner` and a `compare`.

```bash
node scripts/design.js "invite customers to a tasting evening" --brand brand-out/brand.json
```

That prints the composition, look, the sections to reach for and the ones to leave out, before the agent writes a word. Only the footer is fixed: the legal address, the reason line and `{{unsubscribe_link}}` are in every composition, and can shrink to one quiet line.

<p align="center"><img src="docs/images/compositions.png" alt="Eight different requests as eight different emails: an invitation, an announcement, a digest, a number-led report, a plain note, a postcard, a poster and a letter" width="100%"></p>

Those are eight different requests, not one email reflowed. The note has no logo bar and no hero. The postcard opens on its image. Each was built from its own brief, with its own sections.

Here is one set of words in six different layouts, with the brand held fixed:

<p align="center"><img src="docs/images/variants.png" alt="The same Pine Tea Co. email in six different layouts" width="100%"></p>

Every look passes the same checks. Text contrast is measured and repaired for every preset, mood and seed. Tests build the examples across many seeds and fail on any lint error, any square-button risk, a missing footer or unsubscribe link, or too many identical outputs. The fonts several looks use (Creepster, Fredoka and others) are web fonts, which only some clients load. Everywhere else the fallback shows, and I have only viewed the looks in Chrome.

## See it

Both emails below were built from a short `brief.json` and a `brand.json`. Neither was hand-edited.

<table>
<tr>
<td align="center" width="50%"><b>Pine Tea Co.</b> (fictional brand, no logo, serif headings)<br><br><img src="docs/images/pine-desktop.png" alt="Welcome email for a tea shop" width="420"></td>
<td align="center" width="50%"><b>Realtics</b> (a real brand, built from a measured <code>brand.json</code>)<br><br><img src="docs/images/realtics-desktop.png" alt="Product email for a software company" width="420"></td>
</tr>
</table>

On a phone the columns stack and the buttons stay tappable:

<p align="center"><img src="docs/images/pine-phone.png" alt="The tea email on a phone" width="260">&nbsp;&nbsp;&nbsp;<img src="docs/images/realtics-phone.png" alt="The software email on a phone" width="260"></p>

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

No browser library? It still works from the page source, but says the result is thin.

**3. Ask.**

> Use the email forge. Write a welcome email for new signups of https://pine-tea.example. Offer free shipping on the first order. My merge tag is `{{first_name}}`.

The agent asks for your postal address and the link the button should go to, builds the email, opens the preview, and tells you what it measured and what it filled in.

**4. Click Copy email, paste, send.** The tool never sends anything.

### Try it without an agent

```bash
git clone https://github.com/SaadM98/The-Email-Forge && cd The-Email-Forge
npm run dev          # opens the live preview for the Pine Tea example. No install needed.
npm test             # 131 tests
```

## The preview page

A single self-contained page. No framework, no server beyond a local one that watches your files.

- **Desktop and Phone** widths.
- **Shuffle design**: another layout for the same words. The design seed shows at the bottom, so a layout you like can be kept.
- **Edit text**: switch it on, click anywhere in the email and type. The preview is the editor.
- **Copy email** copies the *rendered* email, including anything you typed, as rich text. It leaves out the hidden preview line and Outlook-only code that show up as blank gaps and warped buttons when pasted into a visual editor.
- **Copy subject** and **Copy preview text**, both editable above the email, with character counts.
- **Copy HTML code** and **Copy plain text** for senders that take raw HTML or text.
- **Live reload**: when the agent changes the brief, the page updates without a refresh. If an edit makes the brief invalid, the last good version stays on screen with the error above it.
- **Checks** at the bottom: green when everything passes, with details when it does not.

## Brand extraction

```bash
node scripts/extract-brand.js https://your-site.com --out brand-out
```

Opens your site in a real headless browser (forced to the light colour scheme) and measures what is on screen:

| Measured | How |
| --- | --- |
| Colours: background, headings, body, muted, panel, border | Computed styles, weighted by how much text uses each. Headings that sit on a photo are ignored |
| Main button and its colours, shape | The most prominent filled button outside the footer, never a cookie banner |
| Fonts | The families the page loaded, with Next.js hashed names cleaned, a matching fallback stack, and a Google Fonts link only if Google serves the font |
| Corner radius for cards, images and buttons | Median over real cards |
| Logo | The image that links home from the header. Customer logos in carousels are rejected |
| Navigation and booking link | Header links on the same site; Calendly, Cal.com, HubSpot meetings and similar |

It writes `brand.json`, a report that marks **every field measured, derived or missing**, and `site.png` so the agent can compare against what the site looks like.
What it cannot know, it asks for: the **postal address for the footer is never guessed**.

**How well does it work?** On 10 very different public sites (a payments company, an issue tracker, a shoe brand, a dark-mode
developer tool, an email platform and more), the extractor produced a brand that met four fixed criteria on 9 of 10:
rendered in a real browser, found the heading font, found a filled main button, and text readable on the background.
Basecamp has no filled button, so it fell back to its heading colour. I also checked the colours against screenshots for several
sites and fixed four real errors that way (a gradient headline, a hero text on a photo, a dark page read as white, a customer logo
taken for the site's logo). Honest limits: most modern sites use an inline SVG logo, which email apps cannot show, so those emails
show the brand name as text until you host a PNG. That affected 9 of the 10 sites. Treat extraction as a strong first draft that an agent
checks, not as ground truth.

## Blocks

Thirty-seven blocks you can write, all plain-text fields. Full reference in [references/blocks.md](references/blocks.md).

| Block | For |
| --- | --- |
| `hero` | Eyebrow, headline, subtext, one or two buttons |
| `stats` | 2 to 4 headline numbers |
| `steps` | A numbered how-to |
| `cards` `grid` `pair` | Points and features, stacked, two-up or side by side |
| `feature` `paragraph` | One idea; plain personal text |
| `timeline` | Dated or ordered updates (changelog) |
| `spotlight` `posts` | One highlighted card; article cards with covers |
| `quote` | A customer quote |
| `offer` | A dark banner with a code and a button |
| `button` `image` | A standalone call to action; a full-width image |
| `signoff` `closing` | The sender's name and title; the final call to action |
| `checklist` `faq` | A ticked list; questions and answers as plain type, a "Q" mark or panels |
| `compare` | Two columns set against each other: old way and new way |
| `details` | Date, time, place, price as a ticket stub, ruled rows or big type |
| `links` `columns` | A reading list with arrows or numbers; two or three short columns |
| `banner` `media` `ps` | An edge-to-edge statement band; an image beside its text; a postscript |
| `gallery` | Photos in a grid with titles, prices and links: a shop catalogue, a lookbook, a team |

The footer is always added: it carries the legal address, the reason line and `{{unsubscribe_link}}`. The header is added unless the composition drops it, and a hero is optional. A digest also adds its own `contents` list.

## The brief

This is everything an agent writes. No HTML anywhere:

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

Optional: `"design": { "seed": "k7m2x9" }` keeps a layout; leave it out and each build is different.

Links can be `@call` (your booking link, with tracking tags added), `@site/path` (a page on your own site), or any full address or merge tag.
Bold is `**like this**`, a line break is `\n`. Anything else is escaped, so a model cannot inject markup by accident.

## Why the output survives real email clients

Every rule here exists because a real email broke. They are written up, with what was and was not verified, in
[references/email-client-rules.md](references/email-client-rules.md). A few:

- **Buttons are drawn on the link, never on a table cell.** Visual editors draw a cell border as a square around a round button.
- **The hidden preview line is left out of the copy.** Pasted into a visual editor it becomes a blank gap at the top.
- **Images are automatic.** The skill uses your site's own photos (`@site-image`) or a free stock photo (`@stock:...`); you never download or host anything. Otherwise images are hosted https addresses on your own `www` host. A bare domain often redirects every path to the home page, so the image never loads. Base64 images are stripped by Gmail and Outlook. If the site has photos and the email has none, the best one goes on the hero by itself for compositions that suit a photo (turn off with `"photo": false`). A hero can lead with a photo (`"src": "@site-image"` on the hero block), and the design brief says for each composition whether a photo belongs or the email should stay text. If the free stock library has nothing for your words, the skill tries plainer ones, and a hero simply goes without (with a warning) instead of failing the build.
- **JPG and PNG only.** WebP does not show in Outlook desktop.
- **Under 102 KB.** Gmail cuts longer emails off with "message clipped". These come out at 15 to 20 KB.
- **Merge tags must match your sender.** A tag it does not know is sent as raw text. The checks flag tags you did not declare.
- **Light colour scheme declared**, and a font fallback for every web font, because Gmail ignores web fonts.

## What is verified, and what is not

| | |
| --- | --- |
| Builds, checks, the 37 blocks, the compositions, the layout designs and the looks | 131 automated tests, including snapshot tests of the example emails, every seeded design and every look, and a contrast check across presets, moods and seeds |
| Brand extraction | A real-browser test against a local page, plus the 10-site run above |
| Copy email | Clipboard contents captured and inspected in Chrome: rendered rich text, edits included, no preview line, no comments |
| Layout | Rendered in Chrome at desktop and phone widths |
| **Real inboxes: Gmail, Apple Mail, Outlook** | **Not tested yet.** This is the next milestone. Send a test to yourself before every real send |
| Other agents (Codex, Grok Build, ...) | **Not tested.** Only Claude Code has been used. `AGENTS.md` follows the common convention |
| Paste into specific email tools | Tried once in one visual editor, where it exposed the two fixes above. Others untested |

## Other agents

[AGENTS.md](AGENTS.md) holds the same workflow in the common `AGENTS.md` format, which several coding agents read from the project folder.
Open the cloned repo as your project and ask for an email. I have not verified each agent's loading rules, so if one does not pick it up, tell it to read `SKILL.md`.

## How it compares

There are other email skills, and some are good. I read three: [email-marketing-bible](https://github.com/CosmoBlk/email-marketing-bible)
(broad email strategy, copy and compliance guidance), [skill-email-html-mjml](https://github.com/framix-team/skill-email-html-mjml)
(cross-client rendering through MJML) and [email-campaigns-claude](https://github.com/irinabuht12-oss/email-campaigns-claude)
(design blocks and sending through Resend). From what I read, none measures a site's brand with a script and builds from tested
blocks with a copy-ready preview. That is the gap this fills. If you only need rendering fixes, MJML is a fine tool, and it is on the
roadmap as a possible build target here.

## Project layout

```
SKILL.md                 the workflow an agent follows
AGENTS.md                the same, for agents that read AGENTS.md
components/              the blocks, compositions (archetypes, frames, heroes), theme and layout. The only code that writes HTML
scripts/extract-brand.js measure a site into brand.json (+ extract/ for the probe, deriving and colour maths)
scripts/build.js         brand.json + brief.json -> email.html, paste.html, email.txt, preview.html (new design each run, --seed to repeat one)
scripts/serve.js         live preview on localhost
scripts/design.js        the design brief: composition, look and sections for a request, before the brief is written
scripts/lint.js          the checks
examples/                a real brand (Realtics) and a fictional one (Pine Tea Co.)
references/              block reference, writing guide, email-client rules
test/                    unit, snapshot and real-browser tests
```

## Roadmap

- [x] Brand and brief to client-safe HTML, with checks
- [x] Live-edit preview with rendered copy
- [x] Brand extraction from a URL
- [ ] Test in real Gmail, Apple Mail and Outlook, and publish the screenshots
- [ ] Verify Codex and Grok Build skill loading
- [ ] An evaluation set: 20 prompts, scored against a plain agent with no skill
- [x] Images are automatic: the site's own photos, or free stock photos from Pexels, Unsplash or Openverse
- [x] Photo-first heroes, a dark facts strip for stats, and a design brief that says where photos belong
- [ ] MJML as an optional build target
- [ ] A static, client-only web preview for sharing

See [docs/ROADMAP.md](docs/ROADMAP.md).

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
