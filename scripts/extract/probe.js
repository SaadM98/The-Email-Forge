'use strict';
// The measuring step. probe() runs INSIDE the browser page (page.evaluate), so it must be fully self-contained:
// no requires, no outside variables. It returns plain JSON that derive.js turns into a brand.json.
// It only reads computed styles and the DOM. It never clicks, submits or changes anything on the site.

function probe() {
  const cs = (el) => getComputedStyle(el);
  const px = (v) => parseFloat(v) || 0;
  const clip = (s, n) => String(s || '').replace(/\s+/g, ' ').trim().slice(0, n);
  const abs = (u) => { try { return new URL(u, location.href).href; } catch (e) { return null; } };
  const solid = (c) => c && c !== 'transparent' && !/rgba\(\s*\d+\s*,\s*\d+\s*,\s*\d+\s*,\s*0(\.0+)?\s*\)/.test(c);
  const visible = (el) => {
    const r = el.getBoundingClientRect(); const s = cs(el);
    return r.width > 4 && r.height > 4 && s.visibility !== 'hidden' && s.display !== 'none' && s.opacity !== '0';
  };
  const bgOf = (el) => { for (let n = el; n; n = n.parentElement) { const c = cs(n).backgroundColor; if (solid(c)) return c; } return 'rgb(255, 255, 255)'; };
  const meta = (sel, attr) => { const el = document.querySelector(sel); return el ? el.getAttribute(attr || 'content') : null; };
  const one = (list) => list.find(visible) || null;

  const out = { url: location.href, title: document.title, lang: document.documentElement.lang || null };
  out.siteName = meta('meta[property="og:site_name"]');
  out.description = meta('meta[name="description"]') || meta('meta[property="og:description"]');
  out.themeColor = meta('meta[name="theme-color"]');
  out.ogImage = abs(meta('meta[property="og:image"]'));
  out.bodyBg = bgOf(document.body);
  // The real page background: many sites paint it on a wrapper, not on body or html, so sample what is drawn on screen.
  const sampled = [[0.5, 0.5], [0.08, 0.5], [0.92, 0.5], [0.5, 0.85]].map(([x, y]) => {
    const el = document.elementFromPoint(Math.round(innerWidth * x), Math.round(innerHeight * y));
    return el ? bgOf(el) : null;
  }).filter(Boolean);
  const tallyBg = new Map(); sampled.forEach((c) => tallyBg.set(c, (tallyBg.get(c) || 0) + 1));
  const topBg = Array.from(tallyBg.entries()).sort((a, b) => b[1] - a[1])[0];
  out.pageBg = topBg ? topBg[0] : (solid(cs(document.documentElement).backgroundColor) ? cs(document.documentElement).backgroundColor : out.bodyBg);

  const style = (el) => { const s = cs(el); return { color: s.color, fontFamily: s.fontFamily, fontWeight: s.fontWeight, fontSize: px(s.fontSize), letterSpacing: s.letterSpacing }; };
  const h1 = one(Array.from(document.querySelectorAll('h1')));
  const h2 = one(Array.from(document.querySelectorAll('h2')));
  out.heading = h1 ? Object.assign(style(h1), { text: clip(h1.innerText, 120) }) : (h2 ? Object.assign(style(h2), { text: clip(h2.innerText, 120) }) : null);
  const para = Array.from(document.querySelectorAll('p')).find((p) => visible(p) && clip(p.innerText, 200).length > 50);
  out.body = para ? style(para) : style(document.body);

  // Every visible heading's colour, weighted by how much text it holds. The first h1 can be an animated or gradient duplicate.
  out.headingColors = Array.from(document.querySelectorAll('h1, h2, h3')).filter(visible).slice(0, 60).map((h) => ({ color: cs(h).color, size: px(cs(h).fontSize), chars: clip(h.innerText, 200).length })).filter((h) => h.size >= 18 && h.chars >= 3);

  // Text colours by amount of text, to find the body colour and a muted grey.
  const tally = new Map();
  Array.from(document.querySelectorAll('p, li, span, small, label, a, td')).slice(0, 1500).forEach((el) => {
    if (!visible(el) || el.children.length > 2) return;
    const n = clip(el.innerText, 300).length; if (n < 8) return;
    const c = cs(el).color; tally.set(c, (tally.get(c) || 0) + n);
  });
  out.textColors = Array.from(tally.entries()).sort((a, b) => b[1] - a[1]).slice(0, 8).map(([color, chars]) => ({ color, chars }));

  // Buttons: links and buttons with a filled or outlined shape.
  const header = document.querySelector('header, [role="banner"], nav');
  const footer = document.querySelector('footer, [role="contentinfo"]');
  out.buttons = Array.from(document.querySelectorAll('a, button, [role="button"]')).filter(visible).slice(0, 400).map((el) => {
    const s = cs(el); const r = el.getBoundingClientRect(); const label = clip(el.innerText, 60);
    return {
      label, href: el.tagName === 'A' ? abs(el.getAttribute('href')) : null,
      bg: s.backgroundColor, color: s.color, radius: px(s.borderTopLeftRadius),
      borderColor: s.borderTopColor, borderWidth: px(s.borderTopWidth),
      w: Math.round(r.width), h: Math.round(r.height), y: Math.round(r.top + window.scrollY),
      inHeader: !!(header && header.contains(el)), inFooter: !!(footer && footer.contains(el)),
    };
  }).filter((b) => b.label.length >= 2 && b.label.length <= 40 && b.h >= 26 && b.h <= 90 && (solid(b.bg) || b.borderWidth > 0)).slice(0, 60);

  // Cards: boxed areas whose background differs from the page. Used for the panel colour and corner radius.
  out.cards = Array.from(document.querySelectorAll('div, section, article, li')).slice(0, 2500).filter((el) => {
    const s = cs(el); const r = el.getBoundingClientRect();
    return solid(s.backgroundColor) && s.backgroundColor !== out.bodyBg && r.width >= 180 && r.width <= 760 && r.height >= 70 && r.height <= 600 && px(s.borderTopLeftRadius) > 0 && visible(el);
  }).slice(0, 60).map((el) => ({ bg: cs(el).backgroundColor, radius: px(cs(el).borderTopLeftRadius) }));

  // Border colours on cards, inputs and rules.
  out.borders = Array.from(document.querySelectorAll('input, textarea, hr, [class*="card" i], [class*="border" i], li, section')).slice(0, 300)
    .filter((el) => visible(el) && px(cs(el).borderTopWidth) > 0 && solid(cs(el).borderTopColor)).slice(0, 30).map((el) => cs(el).borderTopColor);

  // Fonts that actually loaded, and any Google Fonts stylesheet links.
  out.loadedFonts = Array.from(new Set(Array.from(document.fonts || []).filter((f) => f.status === 'loaded').map((f) => String(f.family).replace(/["']/g, ''))));
  out.googleFontLinks = Array.from(document.querySelectorAll('link[href*="fonts.googleapis.com/css"]')).map((l) => l.href);

  // Logo candidates: images and inline SVG in the header or marked as a logo. Inline SVG gets a tag so it can be screenshotted.
  const sel = 'header img, nav img, a[href="/"] img, img[class*="logo" i], img[alt*="logo" i], img[src*="logo" i], [class*="logo" i] img, [id*="logo" i] img';
  const svgSel = 'header svg, nav svg, a[href="/"] svg, [class*="logo" i] svg, [id*="logo" i] svg, svg[class*="logo" i], svg[aria-label*="logo" i]';
  let tag = 0;
  const logos = [];
  // A site's own logo links back to its home page. A customer logo in a carousel does not.
  const linksHome = (el) => { const a = el.closest('a'); if (!a) return false; try { const u = new URL(a.href, location.href); return u.origin === location.origin && (u.pathname === '/' || u.pathname === ''); } catch (e) { return false; } };
  Array.from(document.querySelectorAll(sel)).filter(visible).slice(0, 12).forEach((el) => {
    const r = el.getBoundingClientRect(); if (r.width < 24 || r.height < 10 || r.width > 500) return;
    const src = abs(el.currentSrc || el.getAttribute('src'));
    el.setAttribute('data-forge-logo', String(tag));
    logos.push({ kind: 'img', tag: tag++, src, alt: clip(el.getAttribute('alt'), 60), w: Math.round(r.width), h: Math.round(r.height), naturalW: el.naturalWidth, inHeader: !!(header && header.contains(el)), linksHome: linksHome(el), y: Math.round(r.top + window.scrollY), bg: bgOf(el) });
  });
  Array.from(document.querySelectorAll(svgSel)).filter(visible).slice(0, 12).forEach((el) => {
    const r = el.getBoundingClientRect(); if (r.width < 40 || r.height < 12 || r.width > 420 || r.height > 140) return;
    el.setAttribute('data-forge-logo', String(tag));
    logos.push({ kind: 'svg', tag: tag++, src: null, alt: clip(el.getAttribute('aria-label') || (el.querySelector('title') || {}).textContent, 60), w: Math.round(r.width), h: Math.round(r.height), inHeader: !!(header && header.contains(el)), linksHome: linksHome(el), y: Math.round(r.top + window.scrollY), bg: bgOf(el) });
  });
  out.logos = logos;
  out.headerBg = header ? bgOf(header) : out.bodyBg;
  out.footerBg = footer ? bgOf(footer) : null;

  out.nav = (() => {
    const seen = new Set(); const items = [];
    Array.from(document.querySelectorAll('header a, nav a')).filter(visible).forEach((a) => {
      const label = clip(a.innerText, 30); const href = abs(a.getAttribute('href'));
      if (label.length < 2 || !href || /^(mailto|tel|javascript)/i.test(href) || seen.has(label.toLowerCase())) return;
      seen.add(label.toLowerCase()); items.push({ label, url: href });
    });
    return items.slice(0, 8);
  })();

  out.footerText = footer ? clip(footer.innerText, 1800) : '';
  out.footerLinks = footer ? Array.from(footer.querySelectorAll('a')).slice(0, 60).map((a) => ({ label: clip(a.innerText, 40), url: abs(a.getAttribute('href')) })).filter((l) => l.label && l.url) : [];

  out.images = Array.from(document.querySelectorAll('img')).filter(visible).map((el) => { const r = el.getBoundingClientRect(); return { src: abs(el.currentSrc || el.getAttribute('src')), alt: clip(el.getAttribute('alt'), 80), w: Math.round(r.width), h: Math.round(r.height), y: Math.round(r.top + window.scrollY) }; })
    .filter((i) => i.src && i.w >= 420 && i.y < 1800 && !/^data:/.test(i.src)).slice(0, 5);

  // Every sizeable photo on the page, for the email to reuse: <img> elements and large CSS backgrounds. photos.js ranks them.
  const photos = [];
  const where = (el) => ({ inNav: !!el.closest('nav'), inFooter: !!(footer && footer.contains(el)) });
  Array.from(document.querySelectorAll('img')).forEach((el) => {
    const r = el.getBoundingClientRect();
    if (r.width < 200 || r.height < 100 || cs(el).visibility === 'hidden' || cs(el).display === 'none') return;
    const src = abs(el.currentSrc || el.getAttribute('src'));
    if (!src || /^data:/.test(src)) return;
    photos.push(Object.assign({ kind: 'img', src, alt: clip(el.getAttribute('alt'), 120), w: Math.round(r.width), h: Math.round(r.height), naturalW: el.naturalWidth, naturalH: el.naturalHeight, y: Math.round(r.top + window.scrollY) }, where(el)));
  });
  Array.from(document.querySelectorAll('section, div, header, main, a, figure')).slice(0, 1800).forEach((el) => {
    const m = cs(el).backgroundImage.match(/url\(["']?([^"')]+)["']?\)/);
    if (!m || /^data:/.test(m[1])) return;
    const r = el.getBoundingClientRect();
    if (r.width < 300 || r.height < 150 || !visible(el)) return;
    photos.push(Object.assign({ kind: 'bg', src: abs(m[1]), alt: '', w: Math.round(r.width), h: Math.round(r.height), naturalW: 0, naturalH: 0, y: Math.round(r.top + window.scrollY) }, where(el)));
  });
  out.photos = photos.filter((p) => p.src).slice(0, 80);
  return out;
}

module.exports = { probe };
