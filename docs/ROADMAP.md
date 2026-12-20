# Roadmap

## Goal
One command from "website + what the email is for" to a finished, on-brand, paste-ready marketing email, using the user's own AI agent. No server, no API key.

## Principles
- The model writes copy and chooses sections. Code does everything deterministic: measure, build, check, render.
- A structured `brief.json` is the source of truth. Edits change the brief, not the HTML.
- Never claim a client works until it has been seen in that client.

## Phases
0. Repo, MIT licence, README, rules file (done).
1. Component library and builder: `brand.json` + `brief.json` -> email HTML (evaluate MJML as the compile target). Rebuild a real four-email campaign from briefs as the first regression examples.
2. Brand extraction from a live site (headless browser): colors, fonts, radius, button style, logo, imagery. Test on 8 to 10 very different sites. **Kill test: if it fails on more than half, stop.**
3. Checks and preview page: image/link/merge-tag checks, size limit, desktop and phone renders, copy buttons.
4. Skill packaging for Claude Code first; verify Codex and Grok Build separately before claiming support. Evaluation: 20 prompts, compared with a plain agent and no skill, scored on a written checklist plus blind-rated screenshots.
5. Launch: README before/after, short demo.

## Prior art
Read on 2026-12-19; read means skimmed the README and, where noted, one reference file.
- [CosmoBlk/email-marketing-bible](https://github.com/CosmoBlk/email-marketing-bible) (MIT): broad email marketing skill. Its design guidance says to emit MJML, React Email or Maizzle instead of raw HTML, gather brand inputs from the user, and run a critic loop on screenshots. It is guidance for the agent; I did not see a script that measures a site's brand automatically.
- [framix-team/skill-email-html-mjml](https://github.com/framix-team/skill-email-html-mjml): compiles MJML for cross-client output (Outlook, Gmail clip limit, dark mode). The part read does not pull a brand from a website.
- [irinabuht12-oss/email-campaigns-claude](https://github.com/irinabuht12-oss/email-campaigns-claude): design blocks, asset hosting and Resend sending, with one worked example.

Not read yet: other skills may already do part of this. Re-check before launch.

## Status (2026-12-19)
- Phase 1 done: builder, 27 blocks, checks, plain-text output. MJML not evaluated; the components are hand-written tables.
- Phase 2 done: extractor built. Kill test run on 10 public sites: 9 of 10 met the four fixed criteria (real browser, heading font, filled main button, readable text). Colours were also compared with screenshots on several sites, which found and fixed four real errors. 9 of 10 sites had an inline-SVG logo that email cannot use, so the builder falls back to the brand name as text.
- Phase 3 done: live-edit preview page with rendered copy, subject copy, live reload.
- Phase 4 partly done: `SKILL.md` and `AGENTS.md` written, used only in Claude Code. Evaluation set against a plain agent not run. Codex and Grok Build not tested.
- Phase 5 not started: real-inbox screenshots (Gmail, Apple Mail, Outlook), launch post.

## Update (2026-12-19, later still): looks
- A look is the whole visual identity: palette, fonts, radii, heading and button style, frame and an ornament. Twelve generic presets, six brand-true moods, and custom looks derived from three colours. Contrast is measured and repaired. `look` in the brief or `--look` sets one; a seed picks one when none is set; a themed look still varies by accent and layout.
- Not done: more presets, image-led looks, and testing the web fonts in real clients. Looks were viewed in Chrome only.

## Update (2026-12-19, later): layout designs
- Every build now picks a seeded layout design (header, hero, eyebrow, stats, steps, cards, offer, signoff, closing, footer, spacing, headline scale) over a fixed brand, so repeated emails no longer share one skeleton. `--seed` and `brief.design` repeat or pin a design; the live preview has Shuffle design.
- Not done: more block types, image-led variants, and a design review by someone other than the author. Variants were viewed in Chrome only.

## Update (2026-12-19, latest): compositions
- A composition is the whole skeleton of an email. Twelve of them (letter, note, postcard, editorial, announcement, statlead, showcase, split, sequence, invitation, poster, digest), routed from what the email is for and what blocks it has, with an anti-repeat history per brief. A hero is optional and the logo bar is optional; only the footer is fixed, and it can shrink to one line.
- Nine new section types (checklist, faq, compare, details, links, columns, banner, media, ps) with seeded styles, so sections differ and not only the frame. `scripts/design.js` prints the composition, look and section menu for a request.
- Not done: more compositions (receipt, changelog, survey), image-led looks, real-client rendering, and a human design review. All viewed in Chrome only.

Update: nine utility blocks added (table, pricing, countdown, video, code, callout, fineprint, progress, social) plus an optional star rating on quote, for 36 blocks. The router now scores a request against every category instead of taking the first match, and has notice, cause and component categories and two new compositions (notice, component). Aimed at matching the range of emails Forge's own use-case list covers. Still open: a coverage test over that list, example briefs reviewed against more seeds, and rendering checks in real mail clients.

Update: images are automatic. Extraction ranks the site's own photos into `brand.images` (checked to load, WebP converted to JPEG, SVG and WebP logos converted to PNG, via the free wsrv.nl proxy unless `--no-image-proxy`). Briefs use `@site-image` or `@stock:<subject>` (Pexels or Unsplash with a free key, otherwise Openverse). Not verified: the Pexels and Unsplash paths against the real APIs (no key was available; they are tested with fakes), and how images look in Outlook desktop.

Update: "make it look like Stripe" measures the named site. `scripts/extract-look.js <url>` reads a reference site in a real browser and writes its colours, corner sizes, headline weight and letter spacing as a look (the sender's own button colour is kept unless `--accent reference`). Not verified: how well it measures sites that block headless browsers or draw their look with images and gradients, and the look in Gmail and Outlook, where licensed web fonts fall back.
