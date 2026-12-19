---
name: the-email-forge
description: Design a finished, on-brand marketing email from a website URL and a one-line goal, for copy-paste into any email sender. Draft, not yet functional.
---

# The Email Forge (draft)

Status: skeleton only. The workflow below is the target design; nothing here runs yet.

## Target workflow
1. Ask for: the website URL, the goal of the email, the audience, and which merge tags the sender supports (for example first name).
2. Measure the brand from the live site (colors, fonts, radius, button style, logo, imagery) into `brand.json`.
3. Write the email content as `brief.json` (subject, preview text, sections, copy). Never write raw table HTML.
4. Build the HTML from the component library, run the checks, render desktop and phone previews.
5. Produce the preview page with Copy email, Copy HTML code and Copy subject.
6. Nothing is ever sent. The user copies the result into their own sender.

See `references/email-client-rules.md` for the rules the builder must follow.
