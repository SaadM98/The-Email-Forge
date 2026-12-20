# The Email Forge: instructions for coding agents

This repository turns a website and a request ("a welcome email for new signups") into a finished, on-brand marketing email
the user can copy and paste into their email sender. You are the writer and the operator. The code does all HTML.

The full workflow is in [SKILL.md](SKILL.md). Follow it. In short:

1. Ask what the email is for, who gets it, the website, which merge tags their sender supports, their company name and postal address,
   and the link the button should go to.
2. `node scripts/extract-brand.js <site> --out brand-out` measures the site's real colours, fonts, shapes and logo.
   Read `brand-out/extract-report.json` and `site.png`. Fix what it flags.
3. Design first: `node scripts/design.js "<what the email is for>" --brand brand-out/brand.json` names the composition, the sections to
   use and the ones to leave out ([references/design-system.md](references/design-system.md)). The structure is not fixed: a hero and a
   logo bar are optional, and a note or a postcard may have neither. Then write `brief.json` using the blocks in
   [references/blocks.md](references/blocks.md) and the advice in [references/writing-guide.md](references/writing-guide.md).
   Plain text only, never HTML.
4. `node scripts/serve.js --brand brand-out/brand.json --brief brief.json --open` opens a live preview. Edit the brief and it updates.
   Every email gets a fresh seed that sets its composition, look (palette, type, shapes) and layout, shown in the preview. Set `look` in the brief from the feel
   the user asks for (read [references/looks.md](references/looks.md)). "Shuffle design" tries another; `design.seed` keeps one.
   If the user names a company or site as the style ("like Stripe"), run `node scripts/extract-look.js <that site> --out reference-out`
   and paste `reference-out/look.json` into the brief as `look`. It measures the reference; the email stays the sender's brand.
   Also choose different sections for different requests, so two emails do not share a skeleton.
   The user can also click into the email and type.
5. Fix every ERROR the build reports. Tell the user about warnings.
6. The user clicks **Copy email** and pastes into their sender. Never send anything yourself.

## Rules
- Never write HTML. Write `brief.json`. The builder is the only thing that produces markup, because it carries the email-client fixes.
- Never invent facts: statistics, customers, quotes, prices, dates, or a postal address. Ask.
- Never guess `footer.legal`. It must be the sender's real company name and postal address.
- Images are automatic: use `@site-image` (the site's own photos) or `@stock:<what it shows>` (a free stock photo) as a block's `src`. Never ask the user to host or convert a picture, and never embed base64.
- Tell the user honestly what was measured from the site and what was derived or left blank. The report says which.

## Commands
```bash
npm test                      # unit tests, snapshot tests and a real-browser extraction test
node scripts/extract-brand.js https://example.com --out brand-out
node scripts/build.js --brand brand-out/brand.json --brief brief.json --out out/email --check-urls
node scripts/serve.js --brand brand-out/brand.json --brief brief.json --open
node scripts/extract-look.js https://stripe.com --out reference-out   # "make it look like Stripe": measure a site's feel as a look
```

No dependencies are needed to build. Brand extraction needs a headless browser library (`playwright`, `playwright-core`,
`puppeteer` or `puppeteer-core`) and Google Chrome or Chromium installed. Without one it falls back to reading the page source and says so.

## Working on this repo
- Components live in `components/`, scripts in `scripts/`, examples in `examples/`, tests in `test/`.
- `npm run snapshots` regenerates the example snapshots. Only do that when an HTML change is intended, and read the diff.
- Email HTML is table-based on purpose. Read `references/email-client-rules.md` before changing any component. The rules there
  exist because each one broke a real email.
