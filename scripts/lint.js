'use strict';
// Checks a built email against the rules in references/email-client-rules.md.
// lintEmail() is synchronous and offline. checkUrls() makes real requests and catches broken hosting.

const fs = require('fs');
const path = require('path');
const { esc } = require('../components/util');

const GMAIL_CLIP_BYTES = 102 * 1024;
const WARN_BYTES = 90 * 1024;
const FONT_GENERIC = /(serif|sans-serif|monospace)\s*$/i;

const find = (html, re) => Array.from(html.matchAll(re));

function lintEmail({ html, subject, preheader, brand }) {
  const findings = [];
  const add = (level, rule, message) => findings.push({ level, rule, message });
  const allowedTags = new Set(['unsubscribe_link', ...((brand && brand.mergeTags) || [])]);

  const bytes = Buffer.byteLength(html);
  if (bytes > GMAIL_CLIP_BYTES) add('error', 'size', `${bytes} bytes. Gmail clips messages over ${GMAIL_CLIP_BYTES} bytes and hides the unsubscribe link.`);
  else if (bytes > WARN_BYTES) add('warn', 'size', `${bytes} bytes is close to Gmail's ${GMAIL_CLIP_BYTES}-byte clip limit.`);

  for (const [tag] of find(html, /<img\b[^>]*>/gi)) {
    const src = (tag.match(/\bsrc="([^"]*)"/i) || [])[1] || '';
    if (/^data:/i.test(src)) add('error', 'image-inline', 'An image is embedded as data. Gmail and Outlook strip these. Host it and link to it.');
    else if (!/^https:\/\//i.test(src)) add('error', 'image-url', `Image "${src}" must be an absolute https:// URL.`);
    if (!/\balt=/i.test(tag)) add('warn', 'image-alt', `Image "${src}" has no alt attribute.`);
  }

  for (const [, href] of find(html, /<a\b[^>]*\bhref="([^"]*)"/gi)) {
    if (!/^(https:\/\/|mailto:|tel:|\{\{[a-z_]+\}\})/i.test(href)) add('error', 'link', `Link "${href || '(empty)'}" is not https, mailto, tel or a merge tag.`);
  }

  for (const [, name] of find(html, /\{\{\s*([a-zA-Z0-9_]+)\s*\}\}/g)) {
    if (!allowedTags.has(name)) add('error', 'merge-tag', `Unknown merge tag {{${name}}}. It would reach the reader as raw text. Allowed: ${[...allowedTags].join(', ')}.`);
  }

  if (brand && brand.footer && brand.footer.unsubscribe === false) {
    add('info', 'unsubscribe', 'No unsubscribe link in this email: brand.footer.unsubscribe is false, so the sender must add one when it sends.');
  } else if (!html.includes('{{unsubscribe_link}}')) {
    add('error', 'unsubscribe', 'No {{unsubscribe_link}} found. Commercial email needs a working unsubscribe.');
  }
  if (brand && brand.footer && brand.footer.legal && !html.includes(esc(brand.footer.legal))) add('error', 'address', 'The postal address from brand.footer.legal is missing from the footer.');

  for (const [cell] of find(html, /<td\b[^>]*style="[^"]*"/gi)) {
    if (/(^|[";\s])border:[^;"]+/.test(cell) && /border-radius/.test(cell)) {
      add('warn', 'cell-border', 'A table cell has both a border and a radius. Visual editors draw the border as a square. Put it on the link instead.');
      break;
    }
  }

  for (const [, value] of find(html, /font-family:([^;"]+)/gi)) {
    if (!FONT_GENERIC.test(value.trim())) { add('warn', 'font-fallback', `font-family "${value.trim()}" has no generic fallback. Gmail ignores web fonts.`); break; }
  }

  if (!/display:none;[^"]*mso-hide:all/.test(html)) add('warn', 'preheader', 'No hidden inbox preview line found.');
  if (subject && subject.length > 70) add('warn', 'subject-length', `Subject is ${subject.length} characters. Over about 60 gets cut off on phones.`);
  if (preheader && (preheader.length < 40 || preheader.length > 130)) add('warn', 'preheader-length', `Preview text is ${preheader.length} characters. Aim for 40 to 130.`);

  return findings;
}

/** Fetches every image URL. Catches 404s and hosts that redirect files to a web page (content-type text/html). */
async function checkUrls(html, timeoutMs = 10000) {
  const findings = [];
  const urls = [...new Set(find(html, /<img\b[^>]*\bsrc="(https:\/\/[^"]+)"/gi).map((m) => m[1]))];
  for (const url of urls) {
    try {
      const res = await fetch(url, { redirect: 'follow', signal: AbortSignal.timeout(timeoutMs) });
      const type = res.headers.get('content-type') || '';
      const length = Number(res.headers.get('content-length') || 0);
      if (res.body) await res.body.cancel();
      if (!res.ok) findings.push({ level: 'error', rule: 'image-live', message: `${url} returned ${res.status}.` });
      else if (!/^image\//i.test(type)) findings.push({ level: 'error', rule: 'image-live', message: `${url} returned "${type}" not an image${res.redirected ? ` after redirecting to ${res.url}` : ''}. Check the host (www vs bare domain).` });
      else if (length > 500000) findings.push({ level: 'warn', rule: 'image-weight', message: `${url} is ${Math.round(length / 1024)} KB. Large images load slowly on phones.` });
    } catch (error) {
      findings.push({ level: 'error', rule: 'image-live', message: `${url} could not be fetched: ${error.message}` });
    }
  }
  return findings;
}

function formatFindings(findings) {
  if (findings.length === 0) return 'Checks: all passed.';
  return findings.map((f) => `${f.level.toUpperCase().padEnd(5)} ${f.rule}: ${f.message}`).join('\n');
}

module.exports = { lintEmail, checkUrls, formatFindings };

if (require.main === module) {
  const args = process.argv.slice(2);
  const file = args.find((a) => !a.startsWith('--'));
  const brandPath = args.includes('--brand') ? args[args.indexOf('--brand') + 1] : null;
  if (!file) {
    process.stderr.write('Usage: node scripts/lint.js <email.html> [--brand brand.json] [--check-urls]\n');
    process.exit(2);
  }
  const html = fs.readFileSync(path.resolve(file), 'utf8');
  const brand = brandPath ? JSON.parse(fs.readFileSync(path.resolve(brandPath), 'utf8')) : null;
  (async () => {
    const findings = lintEmail({ html, brand });
    if (args.includes('--check-urls')) findings.push(...await checkUrls(html));
    process.stdout.write(`${formatFindings(findings)}\n`);
    process.exit(findings.some((f) => f.level === 'error') ? 1 : 0);
  })();
}
