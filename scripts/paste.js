'use strict';
// Produces the "paste" version of an email: the rendered body only, as a visual email editor wants it.
// Strips everything that misbehaves when pasted into a rich-text editor:
//  - the <head> and its styles
//  - the hidden inbox preview line (its invisible padding shows up as a tall blank gap)
//  - Outlook conditional comments and VML buttons
//  - HTML comments

function toPaste(html) {
  const body = (html.match(/<body[^>]*>([\s\S]*)<\/body>/i) || [null, html])[1];
  return body
    .replace(/<div style="display:none;[^"]*mso-hide:all[^"]*">[\s\S]*?<\/div>/i, '')
    .replace(/<!--\[if mso\]>[\s\S]*?<!\[endif\]-->/gi, '')
    .replace(/<!--[\s\S]*?-->/g, '')
    .replace(/\n{2,}/g, '\n')
    .trim();
}

module.exports = { toPaste };
