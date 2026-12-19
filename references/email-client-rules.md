# Email client rules learned the hard way

Each rule below was hit in a real build (a four-email campaign pasted into a visual editor). Status says whether it was verified.

| Rule | Why | Status |
|---|---|---|
| Put a button's fill, border and border-radius on the link itself, never a border on the table cell | A visual editor drew the cell border as a square around a round button | Reproduced and fixed in Chrome plus an editor simulation; real editor confirmed by the user |
| Do not rely on a hidden preview-text block when the email is pasted into a visual editor | The block's invisible padding characters became a tall blank area | Reproduced; fixed by copying only the rendered body |
| Host images on the sender's own domain with the `www` host, as JPEG or PNG | The bare domain can redirect every path (including image files) to the home page | Verified with live requests |
| Never embed images as base64 | Gmail and Outlook strip or block them and they push the message past Gmail's roughly 102 KB clip limit | Documented client behaviour, not re-tested here |
| Always give headings a Georgia or system fallback | Gmail ignores web fonts | Documented client behaviour; observed fallback in Chrome only |
| Read the sender's own merge-tag list before choosing tag names | An unknown tag goes out as raw text | Observed in a screenshot of the editor's field list |
| Test in real inboxes before the first send | Chrome is not an email client | Not done yet for Outlook |
