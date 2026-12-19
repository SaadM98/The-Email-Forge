# Email client rules learned the hard way

Most of these were hit in a real build: a four-email campaign pasted into a visual email editor. The Status column says what was
actually verified. "Chrome" means rendered in desktop Chrome, which is not an email client. Nothing here has been confirmed in
Outlook desktop, Gmail or Apple Mail yet.

| Rule | Why | Status |
|---|---|---|
| Put a button's fill, border and border-radius on the link itself, never a border on the table cell | A visual editor drew the cell border as a square around a round button | Reproduced in the author's editor and fixed. Verified in Chrome with a simulation that squares table cells. **Not re-confirmed in the real editor after the fix** |
| Leave the hidden preview-text block out of the copied email | Its invisible padding characters became a tall blank area when pasted into a visual editor | Reproduced in the author's editor. The Copy email button omits it. Clipboard contents inspected in Chrome |
| Leave Outlook-only conditional comments and head styles out of the copied email | A visual editor can show them as stray content or warp the buttons | Reproduced once. Omitted by Copy email |
| Host images on https, on the sender's own `www` host, as JPEG or PNG | The bare domain can redirect every path, image files included, to the home page. WebP and AVIF do not show in Outlook desktop | Redirect verified with live requests. WebP in Outlook is documented client behaviour, not tested here |
| Never embed images as base64 | Gmail and Outlook strip or block them, and they push the message past Gmail's roughly 102 KB clip limit | Documented client behaviour, not re-tested here |
| Keep each email under 102 KB | Gmail cuts longer messages off with "message clipped" | The linter measures it. Built emails are 15 to 20 KB |
| Give every web font a Georgia or system fallback | Gmail ignores web fonts | Documented client behaviour. Fallback observed in Chrome only |
| Declare `color-scheme: light only` | Some clients recolour emails in dark mode and can break contrast | Declared in the page head. Behaviour per client not tested |
| Use tables for layout, inline styles for everything | Outlook desktop uses Word's renderer, which ignores most modern CSS | How the components are written. Outlook not tested |
| Give Outlook a VML button | Outlook desktop ignores border-radius on links | Included in the full HTML. **Never seen in Outlook** |
| Read the sender's own merge-tag list before choosing tag names | An unknown tag goes out as raw text | Observed in a screenshot of the author's editor field list. The linter errors on undeclared tags |
| Do not add a second footer | Many senders append their own legal footer and unsubscribe. Two would show | The footer sits between `FOOTER:START` and `FOOTER:END` so it can be deleted |
| Test in real inboxes before the first send | Chrome is not an email client | **Not done yet.** First milestone on the roadmap |
