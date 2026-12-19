# The Email Forge

**The lovable for emails.** Point your AI coding agent at your website, say what the email is for, and get back a finished, on-brand marketing email you can copy and paste into any sender.

> **Status: early development. Not usable yet.** The plan is in [docs/ROADMAP.md](docs/ROADMAP.md). Star or watch the repo to follow along.

## The idea

You tell your agent (Claude Code, Codex, Grok Build, or any agent that runs code):

> Use The Email Forge. I want an email announcing our new pricing to all my contacts. My site is https://example.com

and it:

1. **Reads your real brand** from the live site: colors, fonts, button style, logo, imagery.
2. **Writes the email** for the topic in your voice, with a subject line and preview text.
3. **Builds it from a fixed set of tested email sections**, so the result renders the same in Gmail, Apple Mail and Outlook instead of depending on the model's mood.
4. **Checks it** (images load, merge tags present, size under Gmail's clip limit, safe for visual editors) and renders desktop and phone previews.
5. **Gives you a preview page** with **Copy email**, **Copy HTML code** and **Copy subject** buttons.

No hosted service, no account, no API key. It runs on the AI you already use.

## How it is different

Plenty of email skills teach an agent about email. The Email Forge is meant to be a pipeline that runs: measure the brand, build from components, verify the render. It is a work in progress, so read the [prior art notes](docs/ROADMAP.md#prior-art) for what already exists and what we do and do not claim.

## License

MIT. See [LICENSE](LICENSE).
