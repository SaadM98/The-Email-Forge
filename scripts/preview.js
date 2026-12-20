'use strict';
// Builds the preview page: one self-contained HTML file, no framework.
//
//   - See the email at desktop or phone width.
//   - Click "Edit text", click anywhere in the email and type. The preview is the editor.
//   - "Copy email" copies the rendered email (with your edits) as rich text. Paste it straight into a visual editor.
//   - "Copy subject" copies the subject line (editable above the preview).
//   - When opened through `npm run dev`, the page updates by itself whenever the brief changes.

const { plain } = require('../components/util');

const json = (value) => JSON.stringify(value).replace(/</g, '\\u003c').replace(/\u2028/g, '\\u2028').replace(/\u2029/g, '\\u2029');

const STYLE = `
  :root{--ink:#0b0b0b;--muted:#77736f;--line:#e7e4e0;--bg:#f5f3f0;--card:#fff;--ok:#18794e;--warn:#a15c00;--err:#b42318}
  *{box-sizing:border-box}
  html,body{margin:0}
  body{background:var(--bg);color:var(--ink);font:15px/1.5 -apple-system,BlinkMacSystemFont,"Segoe UI",Roboto,Helvetica,Arial,sans-serif;-webkit-font-smoothing:antialiased}
  button,input{font:inherit;color:inherit}
  header{position:sticky;top:0;z-index:10;background:rgba(255,255,255,.88);backdrop-filter:saturate(1.4) blur(12px);-webkit-backdrop-filter:saturate(1.4) blur(12px);border-bottom:1px solid var(--line)}
  .bar{max-width:1100px;margin:0 auto;padding:12px 24px;display:flex;align-items:center;gap:12px}
  .mark{font-family:Georgia,"Times New Roman",serif;font-size:19px;letter-spacing:-.02em;margin-right:auto;white-space:nowrap}
  .mark span{font-family:-apple-system,BlinkMacSystemFont,"Segoe UI",sans-serif;font-size:13px;color:var(--muted);letter-spacing:0;margin-left:10px}
  .btn{border:1px solid var(--line);background:var(--card);border-radius:999px;padding:9px 18px;cursor:pointer;white-space:nowrap;transition:border-color .15s,background .15s}
  .btn:hover{border-color:#bdb8b2}
  .btn.dark{background:var(--ink);border-color:var(--ink);color:#fff}
  .btn.dark:hover{background:#2a2a2a}
  .seed{color:var(--muted);font-size:13px}
  .seg{display:inline-flex;background:#ebe8e4;border-radius:999px;padding:3px}
  .seg button{border:0;background:transparent;border-radius:999px;padding:6px 14px;cursor:pointer;color:var(--muted)}
  .seg button[aria-pressed=true]{background:var(--card);color:var(--ink);box-shadow:0 1px 2px rgba(0,0,0,.08)}
  .switch{display:inline-flex;align-items:center;gap:8px;cursor:pointer;color:var(--muted);user-select:none}
  .switch input{appearance:none;width:34px;height:20px;border-radius:999px;background:#d6d2cd;position:relative;cursor:pointer;transition:background .15s;margin:0}
  .switch input::after{content:"";position:absolute;top:2px;left:2px;width:16px;height:16px;border-radius:50%;background:#fff;transition:transform .15s;box-shadow:0 1px 2px rgba(0,0,0,.2)}
  .switch input:checked{background:var(--ink)}.switch input:checked::after{transform:translateX(14px)}
  .wrap{max-width:760px;margin:0 auto;padding:28px 24px 96px}
  .fields{background:var(--card);border:1px solid var(--line);border-radius:14px;padding:6px 18px;margin-bottom:18px}
  .row{display:flex;align-items:center;gap:12px;padding:10px 0}
  .row+.row{border-top:1px solid var(--line)}
  .row label{width:92px;flex:none;color:var(--muted);font-size:13px}
  .row input{flex:1;min-width:0;border:0;outline:0;background:transparent;padding:2px 0}
  .row .count{color:var(--muted);font-size:12px;flex:none}
  .row .mini{border:0;background:none;color:var(--muted);cursor:pointer;padding:4px 8px;border-radius:6px;font-size:13px}
  .row .mini:hover{background:#f0ede9;color:var(--ink)}
  .hint{display:none;margin:0 0 12px;padding:10px 14px;border-radius:10px;background:#fff7e0;color:#6b4e00;font-size:13px;align-items:center;gap:12px}
  .hint.on{display:flex}.hint .grow{flex:1}.hint button{border:0;background:none;color:inherit;text-decoration:underline;cursor:pointer;padding:0}
  .banner{display:none;margin:0 0 14px;padding:12px 16px;border-radius:10px;background:#fdecea;color:#8a1c12;font-size:13px;white-space:pre-wrap}
  .banner.on{display:block}
  .stage{display:flex;justify-content:center;background:var(--card);border:1px solid var(--line);border-radius:14px;padding:20px 12px;overflow:auto}
  iframe{border:0;background:#fdfcfc;width:640px;max-width:100%;min-height:600px;display:block;transition:width .18s ease}
  iframe.phone{width:390px}
  .foot{position:fixed;left:0;right:0;bottom:16px;display:flex;justify-content:center;pointer-events:none}
  .chip{pointer-events:auto;display:flex;gap:10px;align-items:center;background:var(--card);border:1px solid var(--line);border-radius:999px;padding:8px 8px 8px 16px;box-shadow:0 6px 24px rgba(0,0,0,.08);max-width:min(680px,calc(100vw - 32px))}
  .chip .state{font-size:13px;white-space:nowrap}.ok{color:var(--ok)}.warn{color:var(--warn)}.err{color:var(--err)}
  .chip .more{display:flex;gap:6px}
  .chip .more button{border:0;background:#f3f1ee;border-radius:999px;padding:6px 12px;cursor:pointer;font-size:13px}
  .chip .more button:hover{background:#e8e5e0}
  #list{display:none;position:fixed;left:50%;bottom:70px;transform:translateX(-50%);width:min(640px,calc(100vw - 32px));max-height:50vh;overflow:auto;background:var(--card);border:1px solid var(--line);border-radius:14px;padding:6px 16px;box-shadow:0 12px 36px rgba(0,0,0,.12);font-size:13px}
  #list.on{display:block}#list div{padding:10px 0;border-top:1px solid var(--line)}#list div:first-child{border-top:0}
  .tag{display:inline-block;font-size:11px;font-weight:600;border-radius:4px;padding:1px 6px;margin-right:8px;color:#fff;background:var(--warn)}.tag.error{background:var(--err)}.tag.info{background:#6b7280}
  #toast{position:fixed;top:72px;left:50%;transform:translate(-50%,-8px);background:var(--ink);color:#fff;padding:10px 18px;border-radius:999px;opacity:0;transition:opacity .2s,transform .2s;pointer-events:none;z-index:20;font-size:14px}
  #toast.on{opacity:1;transform:translate(-50%,0)}
  @media(max-width:700px){.bar{flex-wrap:wrap}.mark{width:100%}.row label{width:70px}}
`;

const SCRIPT = `
(function () {
  var data = JSON.parse(document.getElementById('data').textContent);
  var $ = function (id) { return document.getElementById(id); };
  var frame = $('frame'), toast = $('toast'), dirty = false, timer;

  function say(msg) { toast.textContent = msg; toast.className = 'on'; clearTimeout(timer); timer = setTimeout(function () { toast.className = ''; }, 2000); }
  function resize() { try { var d = frame.contentDocument; frame.style.height = Math.max(600, d.documentElement.scrollHeight) + 'px'; } catch (e) {} }

  function paintChecks() {
    var list = $('list'), state = $('state'), errors = 0, warns = 0;
    list.innerHTML = '';
    data.findings.forEach(function (f) {
      if (f.level === 'error') errors++; else if (f.level === 'warn') warns++;
      var row = document.createElement('div');
      row.innerHTML = '<span class="tag ' + f.level + '">' + f.level.toUpperCase() + '</span>';
      row.appendChild(document.createTextNode(f.message)); list.appendChild(row);
    });
    if (data.error) { state.className = 'state err'; state.textContent = 'The brief has a problem. Showing the last good version.'; }
    else if (!errors && !warns) { state.className = 'state ok'; state.textContent = 'All checks passed'; list.className = ''; }
    else if (errors) { state.className = 'state err'; state.textContent = errors + ' problem' + (errors > 1 ? 's' : '') + ' to fix'; }
    else { state.className = 'state warn'; state.textContent = warns + ' suggestion' + (warns > 1 ? 's' : ''); }
    $('toggle-list').style.display = data.findings.length ? '' : 'none';
    var seedEl = $('seed'); if (seedEl) seedEl.textContent = data.design ? (data.archetype ? data.archetype.name + ' \u00b7 ' : '') + (data.look ? data.look.name + ' \u00b7 ' : '') + 'Design ' + data.design.seed : '';
  }

  function load(next) {
    data = next; dirty = false; $('reset').parentNode.className = 'hint' + ($('edit').checked ? ' on' : '');
    $('subject').value = data.subject; $('pre').value = data.preheader; counts();
    frame.srcdoc = data.html;
    var banner = $('error'); banner.className = 'banner' + (data.error ? ' on' : ''); banner.textContent = data.error || '';
    paintChecks();
  }
  frame.addEventListener('load', function () {
    resize(); var d = frame.contentDocument;
    d.designMode = $('edit').checked ? 'on' : 'off';
    d.addEventListener('input', function () { dirty = true; resize(); });
  });

  function counts() { $('subject-n').textContent = $('subject').value.length; $('pre-n').textContent = $('pre').value.length; }
  $('subject').addEventListener('input', counts); $('pre').addEventListener('input', counts);

  function copyText(text, done) {
    if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard.writeText(text).then(function () { say(done); }, function () { say('Copy failed. Click the page and try again.'); });
    } else { say('Copy is not available in this browser.'); }
  }

  // The rendered email exactly as it looks now, including any typed edits, without the parts that misbehave when pasted
  // into a visual editor (hidden preview line, Outlook comments).
  function renderedBody() {
    var body = frame.contentDocument.body.cloneNode(true);
    var pre = body.querySelector('[data-preheader]'); if (pre) pre.parentNode.removeChild(pre);
    var walker = frame.contentDocument.createTreeWalker(body, 128), found = [];
    while (walker.nextNode()) found.push(walker.currentNode);
    found.forEach(function (n) { n.parentNode.removeChild(n); });
    return body.innerHTML;
  }

  function copyEmail() {
    var html = dirty ? renderedBody() : data.paste;
    if (navigator.clipboard && window.ClipboardItem) {
      navigator.clipboard.write([new ClipboardItem({
        'text/html': new Blob([html], { type: 'text/html' }),
        'text/plain': new Blob([data.text], { type: 'text/plain' })
      })]).then(function () { say('Email copied. Paste it into your editor.'); }, fallback);
    } else { fallback(); }
    function fallback() {
      var box = document.createElement('div');
      box.contentEditable = 'true'; box.style.cssText = 'position:fixed;left:-9999px;top:0;'; box.innerHTML = html;
      document.body.appendChild(box);
      var range = document.createRange(); range.selectNodeContents(box);
      var sel = window.getSelection(); sel.removeAllRanges(); sel.addRange(range);
      var ok = document.execCommand('copy'); sel.removeAllRanges(); document.body.removeChild(box);
      say(ok ? 'Email copied. Paste it into your editor.' : 'Copy failed. Click the page and try again.');
    }
  }

  $('c-email').onclick = copyEmail;
  $('c-subject').onclick = function () { copyText($('subject').value, 'Subject copied.'); };
  $('c-subject-2').onclick = $('c-subject').onclick;
  $('c-pre').onclick = function () { copyText($('pre').value, 'Preview text copied.'); };
  $('c-html').onclick = function () {
    copyText(dirty ? '<!DOCTYPE html>\\n' + frame.contentDocument.documentElement.outerHTML : data.html, 'HTML code copied.');
  };
  $('c-text').onclick = function () { copyText(data.text, 'Plain text copied.'); };
  $('toggle-list').onclick = function () { $('list').classList.toggle('on'); };

  function mode(phone) {
    frame.className = phone ? 'phone' : '';
    $('desk').setAttribute('aria-pressed', String(!phone)); $('phone').setAttribute('aria-pressed', String(phone));
    setTimeout(resize, 220);
  }
  $('desk').onclick = function () { mode(false); }; $('phone').onclick = function () { mode(true); };

  $('edit').onchange = function () {
    try { frame.contentDocument.designMode = this.checked ? 'on' : 'off'; } catch (e) {}
    $('reset').parentNode.className = 'hint' + (this.checked ? ' on' : '');
    if (this.checked) say('Click the email and type.');
  };
  $('reset').onclick = function () { load(data); say('Edits cleared.'); };

  var shuffleBtn = $('shuffle');
  if (!data.live) shuffleBtn.style.display = 'none';
  shuffleBtn.onclick = function () {
    fetch('/shuffle', { method: 'POST', headers: { 'X-Forge': '1' } }).then(function (r) { return r.json().then(function (j) { return { ok: r.ok, body: j }; }); }).then(function (res) {
      if (!res.ok) { say(res.body.error || 'Could not shuffle.'); return; }
      say('New design ' + res.body.seed + '.');
    }, function () { say('Could not reach the preview server.'); });
  };

  load(data);

  if (data.live && window.EventSource) {
    new EventSource('/events').onmessage = function () {
      fetch('/state.json').then(function (r) { return r.json(); }).then(function (next) {
        if (dirty && !next.error) { $('newer').className = 'hint on'; $('newer').next = next; return; }
        var y = window.scrollY; load(next); window.scrollTo(0, y); if (!next.error) say('Preview updated.');
      });
    };
    $('newer-load').onclick = function () { var n = $('newer').next; $('newer').className = 'hint'; load(n); };
  }
})();
`;

/** What the page needs to draw itself. Also served as /state.json for live updates. */
function previewData({ html, paste, text, meta, findings, live = false, error = null }) {
  return {
    design: meta.design || null,
    look: meta.look || null,
    archetype: meta.archetype || null,
    html,
    paste,
    text,
    subject: plain(meta.subject).replace(/&rsquo;/g, '\u2019'),
    preheader: plain(meta.preheader).replace(/&rsquo;/g, '\u2019'),
    findings,
    live,
    error,
  };
}

function renderPreview({ brandName, ...rest }) {
  const data = previewData(rest);
  return `<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<title>${plain(brandName)} email preview</title>
<style>${STYLE}</style>
</head>
<body>
<header><div class="bar">
  <div class="mark">The Email Forge<span>${plain(brandName)}</span></div>
  <div class="seg"><button id="desk" aria-pressed="true">Desktop</button><button id="phone" aria-pressed="false">Phone</button></div>
  <label class="switch"><input type="checkbox" id="edit"> Edit text</label>
  <button class="btn" id="shuffle" title="Try a different composition, look and layout for the same words">Shuffle design</button>
  <button class="btn" id="c-subject">Copy subject</button>
  <button class="btn dark" id="c-email">Copy email</button>
</div></header>
<div class="wrap">
  <div class="banner" id="error"></div>
  <div class="fields">
    <div class="row"><label for="subject">Subject</label><input id="subject" autocomplete="off"><span class="count" id="subject-n"></span><button class="mini" id="c-subject-2">Copy</button></div>
    <div class="row"><label for="pre">Preview text</label><input id="pre" autocomplete="off"><span class="count" id="pre-n"></span><button class="mini" id="c-pre">Copy</button></div>
  </div>
  <div class="hint" id="edit-hint"><span class="grow">Click anywhere in the email and type. Copy email copies your changes.</span><button id="reset">Clear edits</button></div>
  <div class="hint" id="newer"><span class="grow">A newer version is ready.</span><button id="newer-load">Load it (replaces your typed edits)</button></div>
  <div class="stage"><iframe id="frame" title="Email preview" sandbox="allow-same-origin allow-popups allow-popups-to-escape-sandbox"></iframe></div>
</div>
<div id="list"></div>
<div class="foot"><div class="chip">
  <span class="state" id="state"></span>
  <span class="seed" id="seed" title="Put the seed in brief.design.seed to keep this exact email"></span>
  <button class="mini btn" id="toggle-list" style="padding:4px 10px">Details</button>
  <span class="more"><button id="c-html">Copy HTML code</button><button id="c-text">Copy plain text</button></span>
</div></div>
<div id="toast"></div>
<script id="data" type="application/json">${json(data)}</script>
<script>${SCRIPT}</script>
</body>
</html>
`;
}

module.exports = { renderPreview, previewData };
