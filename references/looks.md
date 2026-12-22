# Looks: the whole visual identity of an email

A **look** is the visual identity of one email: the palette, the fonts, the corner shapes, the heading style, the button style and an optional emoji ornament.
It sits on top of the layout design (which blocks sit where) and below the brand's name, logo, links and address, which never change.

You choose a look from what the user says about the feel. Write it as `"look"` in `brief.json`.

## Which look

| The user says | Use |
|---|---|
| nothing about style | leave `look` out. Each build picks a brand-true mood from the seed. |
| "match my site" / "on brand" | `"look": "brand"` (the brand's own colours and type, nothing replaced) |
| "clean", "Apple-like", "minimal product launch" | `"product"` |
| "dark", "premium tech", "sleek" | `"midnight"` |
| "newsletter", "magazine", "serious" | `"editorial"` |
| "loud", "sale", "streetwear", "punchy" | `"bold"` |
| "soft", "friendly", "gentle" | `"pastel"` |
| "Christmas", "holiday", "winter" | `"festive"` |
| "Halloween", "spooky", "dark and playful" | `"spooky"` |
| "party", "birthday", "celebration" | `"party"` |
| "luxury", "gold", "high end" | `"luxe"` |
| "natural", "organic", "wellness" | `"nature"` |
| "vintage", "warm", "70s" | `"retro"` |
| "developer", "technical", "terminal" | `"tech"` |
| "like Stripe", "fintech", "payments", "bank-grade" | `"fintech"` (light headlines, deep navy, one indigo button) |
| "like Vercel or Resend", "black and white", "monochrome" | `"mono"` |
| "like Notion", "calm", "docs-style" | `"notebook"` |
| "cozy", "warm and human", "friendly founder note" | `"warm"` |
| anything else (clowns, circus, Diwali, a team's colours) | a **custom look** below |
| "surprise me" | `"random"` |

Brand-true moods, chosen from the seed when there is no `look`: `soft`, `crisp`, `paper`, `tint`, `loud`, `inverse`. They keep the brand's colours and fonts and use them differently. A mood picked from the seed also keeps the corner shapes measured from the site, so buttons stay the way they are there. Naming a mood in the brief (`"look": "crisp"`) applies its shapes too.

Presets are generic styles. None of them copies a real company's brand. "Like Apple" means clean, spacious and quiet, which is `product`. "Like Stripe", "like Vercel" and "like Notion" are asking for a design language, not a logo: use `fintech`, `mono` or `notebook`, which borrow the feel (type weight, corner size, colour restraint) and none of the branding.

## "Like Stripe": borrow a real site's feel

Presets are hand-made. When the user names a real company or site as the style, measure it instead of guessing:

```bash
node scripts/extract-look.js https://stripe.com --out reference-out          # keep the sender's own button colour (default)
node scripts/extract-look.js https://stripe.com --out reference-out --accent reference   # "exactly like it": its button colour too
```

It writes `reference-out/look.json`. Paste the object into the brief as `"look"`. What carries over: the page and text colours, panel and
border colours, corner sizes, headline weight and letter spacing, and the font if Google Fonts serves it. What never does: the reference's
name, logo, words, links and images. `"keepBrandAccent": true` in a look means the sender's own button colour stays; the command sets it
unless you pass `--accent reference`.

Limits: a licensed font (Stripe's Söhne, for example) cannot load in an email, so the email uses a system font and only the weight and
spacing carry over. A site that blocks automated browsers, or that draws its look with images and gradients, measures roughly; the command says
when it read only the page source. The reference's grey text is often too pale to read on white, so the build darkens it and says so.

## A custom look

Three colours are enough. The builder derives text, muted text, panels, borders, the button and the footer, and repairs any text that would be hard to read.

```json
"look": {
  "name": "Circus",
  "colors": { "bg": "#FFF9E8", "ink": "#1A1A40", "accent": "#C8102E", "page": "#C8102E" },
  "fonts": {
    "googleCss": "https://fonts.googleapis.com/css2?family=Chewy&display=swap",
    "heading": { "family": "Chewy", "fallback": "'Trebuchet MS','Arial Black',Arial,sans-serif" },
    "body": { "fallback": "'Trebuchet MS','Helvetica Neue',Arial,sans-serif" }
  },
  "radius": { "card": 20, "image": 26, "button": 64 },
  "style": { "frame": "card", "headWeight": 800 },
  "ornament": "🎪"
}
```

- `colors`: `bg`, `ink` and `accent` are the three that matter. Add `page` for a coloured canvas around the email (use with `"frame": "card"`). Any other colour role can be set to override the derived one.
- `fonts`: a font must always have a generic `fallback`, because Gmail ignores web fonts and shows the fallback. Choose a fallback that looks right on its own. `googleCss` must be a `fonts.googleapis.com` stylesheet.
- `radius`: `card`, `image` and `button`, in pixels. 0 is square, 64 is a pill.
- `style`: `headCase` (`none` or `uppercase`), `headWeight`, `headTrack`, `headScale`, `labelCase`, `buttonCase`, `buttonWeight`, `frame` (`open` or `card`).
- `ornament`: one emoji used in the eyebrow and in the `divider` block.
- Start from a preset and change it: `"look": { "base": "spooky", "colors": { "accent": "#22C55E" } }`.

## Rules

- Never invent a look that makes text hard to read. The builder checks contrast and reports every repair as a warning. Fix the colours when it warns.
- Do not mix two themes in one email. One look per email.
- A themed look still varies from seed to seed: the same preset gets a different accent and a different layout each time. Keep one with `"design": { "seed": "…" }`.
- Web fonts show only in Apple Mail, iOS Mail and a few others. Everywhere else the fallback shows, so write fallbacks like you mean them.
- Emoji ornaments are plain text. They show in every client, though their look varies by platform.
