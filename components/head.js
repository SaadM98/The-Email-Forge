'use strict';
// The label and heading that open a section. Shared by the original blocks and the extra section types.
// The archetype decides how it looks: stacked (the original), ruled (a heavy rule above), or numbered ("01  Label").
// A centred archetype centres it. Stacked on the classic frame is byte-identical to the original markup.

const { esc } = require('./util');
const P = require('./primitives');
const { ruleRow } = require('./frames');

function head(theme, b) {
  const { A, C, SANS, state } = theme;
  let html;
  if (A.sectionHead === 'ruled') {
    html = `${ruleRow(C.ink, 2)}${P.gap(16)}${P.label(theme, b.label)}${P.heading(theme, b.title)}`;
  } else if (A.sectionHead === 'numbered') {
    state.section += 1;
    const n = String(state.section).padStart(2, '0');
    html = `<p style="margin:0 0 10px 0;font-family:${SANS};font-size:15px;line-height:21px;font-weight:600;letter-spacing:1px;text-transform:uppercase;color:${C.muted};"><span style="color:${C.ink};">${n}</span>&nbsp;&nbsp;${esc(b.label)}</p>${P.heading(theme, b.title)}`;
  } else {
    html = `${P.label(theme, b.label)}${P.heading(theme, b.title)}`;
  }
  return A.align === 'center' ? `<div style="text-align:center;">${html}</div>` : html;
}

module.exports = { head };
