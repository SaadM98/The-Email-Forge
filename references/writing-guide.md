# Writing guide for marketing emails

Read this before writing a brief. The builder makes the email look right. It cannot make the writing good.

## One email, one goal
Decide the one thing the reader should do. Every block serves it. The hero button and the closing button ask for the same action.
If you need two asks, send two emails.

## Choose the shape first
Before you write, decide what shape the email is. A thank-you is a few paragraphs and a name: no hero, no logo bar, no banner. A
lookbook is an image, a line and a button. An invitation is a headline and a ticket of facts. A report leads with a number. Run
`node scripts/design.js "<what the email is for>"` and follow its list of sections to reach for and sections to leave out. If every
email you write opens with a headline, three stats and a dark offer, you have written one email many times.

## The subject line
- 30 to 50 characters. Phones cut off at about 40.
- Say what is inside or what the reader gets. Specific beats clever: "Your audit package, built in one click" beats "Big news!".
- No ALL CAPS, no more than one exclamation mark, no "Re:" or "Fwd:" tricks. Those are deceptive and can be illegal.
- It must be true to the email. Do not promise what the email does not deliver.
- Write 3 options and tell the user which you would send and why.

## The preview text
The line shown after the subject in the inbox. 40 to 110 characters. Continue the subject, do not repeat it.

## The hero
- Title: the benefit, in under 10 words. "Audits stop being a scramble."
- Sub: one or two short sentences. Who it is for and what changes.
- One primary button with a verb: "Book a call", "See the Office", "Start free". Not "Click here" or "Learn more".

## The body
- Write to one person. Use "you". Short sentences. Plain words.
- Lead with the reader's problem, not the company's history.
- One idea per block. If a block needs two paragraphs, split it.
- Use numbers only when they are real and checkable. Do not invent statistics, customers, quotes or deadlines.
- A cold email is shorter than a customer email. Under 150 words of body copy is a good target.

## Voice
Match the site. Read the hero and about page before writing. If the brand is plain and direct, do not write "unlock", "supercharge",
"revolutionise" or "game-changing". If the sender is a person (a founder), write in the first person and sign off with their name.

## Merge tags
Only use tags the user's sender fills in, and put the exact list in `brand.mergeTags`. A tag the sender does not know goes out as
raw text: "Hi {{first_name}}". Ask which tags exist before writing the greeting. Greet by name only if a missing name will not
break the sentence.

## The footer is law, not decoration
Commercial email must carry the sender's real name and postal address and a working unsubscribe. The builder adds the unsubscribe
link as `{{unsubscribe_link}}`. If the sender adds its own unsubscribe link when it sends, set `footer.unsubscribe` to `false` in
`brand.json`. If it adds a whole legal footer, delete the block between `FOOTER:START` and `FOOTER:END`. Either way there should be
exactly one. The reason line says why the person is receiving the email, and it must be true.
This guide is not legal advice. Cold email rules differ by country (CASL in Canada, CAN-SPAM in the US, GDPR and PECR in Europe):
tell the user to check the rules for the places they send to.

## Do not sound like your last email

A list sends many emails. Readers notice when each one opens the same way. Change the angle, the subject pattern (a question, a
number, a plain statement), the length and the block order between emails. The look and layout already change on their own, but
copy and structure are yours to vary.

## Before you hand it over
1. The email has one goal and one primary action.
2. Every claim is true and every number is real.
3. Subject is under 50 characters and honest.
4. Merge tags match the sender's list.
5. Links go to the right pages and carry tracking tags.
6. The footer has the real legal address.
7. The build reports no errors, and you have looked at the preview on both desktop and phone widths.
