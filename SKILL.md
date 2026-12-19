---
name: the-email-forge
description: Design a finished, on-brand marketing email from a brand file and a brief, for copy-paste into any email sender. Partly working: the build and checks run; brand extraction from a URL and the preview page are not built yet.
---

# The Email Forge (partly working)

## Works today
1. Ask for: the goal of the email, the audience, and which merge tags the sender supports.
2. Get or write `brand.json` (see `examples/realtics/brand.json`). Extracting it from a live URL is NOT built yet: fill it by hand from the site and show the user the values for approval.
3. Write `brief.json`: subject, preheader, reason line, campaign name and an ordered list of blocks. Plain text only. Use `**bold**` and `\n` for a line break. Never write HTML.
4. Run `node scripts/build.js --brand brand.json --brief brief.json --out out/<name> --check-urls`.
5. Fix every ERROR it prints and rebuild. Report warnings to the user.
6. Give the user `out/<name>/paste.html` (rendered body for visual editors) or `email.html` (full document), and the subject from `email.json`.
7. Nothing is ever sent. The user copies the result into their own sender.

## Block types
`hero`, `image`, `cards`, `grid`, `pair`, `feature`, `paragraph`, `timeline`, `spotlight`, `posts`, `signoff`, `closing`. Required fields per block are enforced by `scripts/validate.js`, which prints what is missing.

Links: `@call` and other names from `brand.links` (campaign tags are added), `@site/path` for the brand's own site, or a full https, mailto or tel address.

## Not built yet
Brand extraction from a URL, the preview page with copy buttons, and testing in real inboxes.

See `references/email-client-rules.md` for the rules the builder must follow.
