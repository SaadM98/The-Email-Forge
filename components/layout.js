'use strict';
// The page shell: doctype, head, responsive rules, hidden inbox preview text, the 600px centred column.

const { plain, attr } = require('./util');

const PREHEADER_PADDING = '&nbsp;&zwnj;'.repeat(60);

const BLEED = /<!--BLEED:(#[0-9A-Fa-f]{6})-->([\s\S]*?)<!--\/BLEED-->/g;

/** Splits rows into runs that share a full-bleed background colour (null = the plain column). Markers are removed. */
function segments(rows) {
  const out = [];
  const push = (color, html) => {
    if (!html.trim()) return;
    const last = out[out.length - 1];
    if (last && last.color === color) last.rows.push(html);
    else out.push({ color, rows: [html] });
  };
  rows.forEach((row) => {
    let i = 0;
    let m;
    BLEED.lastIndex = 0;
    while ((m = BLEED.exec(row))) { push(null, row.slice(i, m.index)); push(m[1], m[2]); i = m.index + m[0].length; }
    push(null, row.slice(i));
  });
  return out;
}

const stripBleed = (row) => row.replace(BLEED, '$2');

function page(theme, { subject, preheader, rows: allRows }) {
  const { C, S, R, brand } = theme;
  const width = (theme.A && theme.A.width) || 600;
  // A card frame puts the email on a coloured canvas. Otherwise the page and the email share one background.
  const card = S.frame === 'card';
  // Edge-to-edge bands need a wrapper per run of rows. A card frame cannot do that, so there the bands stay column-wide.
  const bleeding = !card && allRows.some((r) => r.includes('<!--BLEED:'));
  const rows = card ? allRows.map(stripBleed) : allRows;
  const canvas = card ? (C.page || C.bg) : C.bg;
  const track = (size) => (S.headTrack === -0.02 ? (size * -0.02).toFixed(2) : (size * S.headTrack).toFixed(2));
  const fontLink = brand.fonts && brand.fonts.googleCss
    ? `<link href="${attr(brand.fonts.googleCss)}" rel="stylesheet">\n`
    : '';
  return `<!DOCTYPE html>
<html lang="${attr(brand.lang || 'en')}" xmlns:v="urn:schemas-microsoft-com:vml" xmlns:o="urn:schemas-microsoft-com:office:office">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<meta name="x-apple-disable-message-reformatting">
<meta name="format-detection" content="telephone=no,address=no,email=no,date=no,url=no">
<meta name="color-scheme" content="light only">
<meta name="supported-color-schemes" content="light only">
<title>${plain(subject)}</title>
<!--[if mso]><xml><o:OfficeDocumentSettings><o:PixelsPerInch>96</o:PixelsPerInch></o:OfficeDocumentSettings></xml><![endif]-->
${fontLink}<style type="text/css">
  html,body{margin:0;padding:0;width:100%;}
  body{-webkit-text-size-adjust:100%;-ms-text-size-adjust:100%;}
  table,td{mso-table-lspace:0pt;mso-table-rspace:0pt;}
  img{border:0;outline:none;text-decoration:none;-ms-interpolation-mode:bicubic;}
  a{text-decoration:none;}
  @media only screen and (max-width:620px){
    .w{width:100%!important;max-width:100%!important;}
    .px{padding-left:16px!important;padding-right:16px!important;}
    .hero{padding-top:44px!important;}
    .h1{font-size:34px!important;line-height:40px!important;letter-spacing:${track(34)}px!important;}
    .h2c{font-size:32px!important;line-height:38px!important;letter-spacing:${track(32)}px!important;}
    .btn-cell{display:block!important;width:100%!important;padding:0 0 8px 0!important;}
    .stack{display:block!important;width:100%!important;padding:0 0 8px 0!important;}
    .tile{display:block!important;width:100%!important;box-sizing:border-box!important;}
    .gap{display:block!important;width:100%!important;height:8px!important;}
    .gfill{display:none!important;}
    .gwide{max-width:100%!important;width:100%!important;}
    .foot{padding-left:22px!important;padding-right:22px!important;}
    .eq{height:auto!important;}
    .date{display:block!important;width:100%!important;padding-bottom:4px!important;}
  }
</style>
</head>
<body style="margin:0;padding:0;background-color:${canvas};">
<div data-preheader="true" style="display:none;max-height:0;overflow:hidden;opacity:0;mso-hide:all;font-size:1px;line-height:1px;color:${canvas};">${plain(preheader)}${PREHEADER_PADDING}</div>
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" bgcolor="${canvas}" style="background-color:${canvas};">
${bleeding ? bleedBody(rows, width, canvas) : `<tr><td align="center"${card ? ' style="padding:28px 12px;"' : ''}>
<!--[if mso]><table role="presentation" width="${width}" align="center" cellpadding="0" cellspacing="0" border="0"><tr><td><![endif]-->
<table class="w" role="presentation" width="${width}" cellpadding="0" cellspacing="0" border="0"${card ? ` bgcolor="${C.bg}"` : ''} style="width:${width}px;max-width:${width}px;${card ? `background-color:${C.bg};border-radius:${R.image}px;` : ''}">
${rows.join('\n')}
</table>
<!--[if mso]></td></tr></table><![endif]-->
</td></tr>`}
</table>
</body>
</html>
`;
}

/** One full-width cell per run of rows, so a coloured band reaches both edges while its content stays in the centred column. */
function bleedBody(rows, width) {
  return segments(rows).map((seg) => `<tr><td align="center"${seg.color ? ` bgcolor="${seg.color}" style="background-color:${seg.color};"` : ''}>
<!--[if mso]><table role="presentation" width="${width}" align="center" cellpadding="0" cellspacing="0" border="0"><tr><td><![endif]-->
<table class="w" role="presentation" width="${width}" cellpadding="0" cellspacing="0" border="0" style="width:${width}px;max-width:${width}px;">
${seg.rows.join('\n')}
</table>
<!--[if mso]></td></tr></table><![endif]-->
</td></tr>`).join('\n');
}

module.exports = { page };
