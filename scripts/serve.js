'use strict';
// Live preview. Serves the preview page on localhost and rebuilds whenever brand.json or brief.json changes,
// so an agent (or you) can edit the brief and watch the email update without reloading.
//   node scripts/serve.js --brand brand.json --brief brief.json [--port 4173] [--open]
// Only listens on 127.0.0.1. If an edit makes the brief invalid, the last good email stays on screen with the error above it.

const fs = require('fs');
const http = require('http');
const path = require('path');
const { execFile } = require('child_process');
const { buildEmail, freshSeed } = require('./build');
const { prefetchStock } = require('./stock');
const { stockQueries } = require('../components/images');
const { newSeed } = require('../components/variants');
const { renderPreview, previewData } = require('./preview');

const POLL_MS = 300;

function flag(args, name, fallback = null) {
  const i = args.indexOf(name);
  return i === -1 ? fallback : args[i + 1];
}

function createServer({ brandPath, briefPath, seed = null }) {
  const clients = new Set();
  let designSeed = seed || newSeed();
  let pinned = false;
  let lastGood = null;
  let current = null;
  let lastArchetype = null;

  // Rebuilds run one after another, so a stock photo being fetched is never overtaken by a later edit.
  let queue = Promise.resolve();
  function rebuild() {
    queue = queue.then(() => build());
    return queue;
  }

  function show(error) {
    const placeholder = {
      html: '<p style="font-family:sans-serif;padding:24px">Fix the problem shown above and this will appear.</p>',
      paste: '', text: '', meta: { subject: '', preheader: '' }, findings: [], brandName: 'The Email Forge',
    };
    current = error ? { ...(lastGood || placeholder), error: error.message } : { ...lastGood, error: null };
    for (const res of clients) res.write('data: update\n\n');
  }

  function finish(brand, brief, stock) {
    pinned = Boolean(brief.design && brief.design.seed !== undefined && brief.design.seed !== '');
    lastGood = { ...buildEmail(brand, brief, { seed: designSeed, stock }), brandName: brand.name };
    lastArchetype = lastGood.meta.archetype ? lastGood.meta.archetype.name : null;
    show(null);
  }

  // A brief with no stock photos builds at once (no waiting); one that asks for stock photos fetches them first.
  function build() {
    try {
      const brand = JSON.parse(fs.readFileSync(brandPath, 'utf8'));
      const brief = JSON.parse(fs.readFileSync(briefPath, 'utf8'));
      if (stockQueries(brief).length === 0) { finish(brand, brief, {}); return null; }
      return prefetchStock(brief, { briefPath }).then((stock) => finish(brand, brief, stock)).catch(show);
    } catch (error) {
      show(error);
      return null;
    }
  }

  const server = http.createServer(async (req, res) => {
    if (req.method === 'POST' && req.url === '/shuffle') {
      // A custom header makes browsers preflight a cross-site request, which this server never answers, so only this page can shuffle.
      if (req.headers['x-forge'] !== '1') { res.writeHead(403).end(); return; }
      res.setHeader('Content-Type', 'application/json');
      if (pinned) { res.writeHead(409).end(JSON.stringify({ error: 'This brief pins design.seed. Remove it from the brief to shuffle.' })); return; }
      // Shuffle steers away from the composition on screen, so it is a different email, not a recolour of the same one.
      let seedBrief = null;
      try { seedBrief = JSON.parse(fs.readFileSync(briefPath, 'utf8')); } catch { /* an invalid brief still gets a plain new seed */ }
      designSeed = seedBrief ? freshSeed(seedBrief, lastArchetype ? [lastArchetype] : []) : newSeed();
      await rebuild();
      res.writeHead(current && current.error ? 409 : 200).end(JSON.stringify({ seed: designSeed, error: current && current.error }));
      return;
    }
    if (req.method !== 'GET') { res.writeHead(405).end(); return; }
    if (req.url === '/events') {
      res.writeHead(200, { 'Content-Type': 'text/event-stream', 'Cache-Control': 'no-cache', Connection: 'keep-alive' });
      res.write('retry: 1000\n\n');
      clients.add(res);
      req.on('close', () => clients.delete(res));
      return;
    }
    if (req.url === '/state.json') {
      res.writeHead(200, { 'Content-Type': 'application/json', 'Cache-Control': 'no-store' });
      res.end(JSON.stringify(previewData({ ...current, live: true })));
      return;
    }
    if (req.url === '/' || req.url.startsWith('/?')) {
      res.writeHead(200, { 'Content-Type': 'text/html; charset=utf-8', 'Cache-Control': 'no-store' });
      res.end(renderPreview({ ...current, live: true }));
      return;
    }
    if (req.url === '/favicon.ico') { res.writeHead(204).end(); return; }
    res.writeHead(404).end('Not found');
  });

  build();
  fs.watchFile(brandPath, { interval: POLL_MS }, rebuild);
  fs.watchFile(briefPath, { interval: POLL_MS }, rebuild);
  server.on('close', () => { fs.unwatchFile(brandPath); fs.unwatchFile(briefPath); });
  return server;
}

function openBrowser(url) {
  const [cmd, args] = process.platform === 'darwin' ? ['open', [url]] : process.platform === 'win32' ? ['cmd', ['/c', 'start', '', url]] : ['xdg-open', [url]];
  execFile(cmd, args, () => {});
}

module.exports = { createServer };

if (require.main === module) {
  const args = process.argv.slice(2);
  const brandPath = flag(args, '--brand');
  const briefPath = flag(args, '--brief');
  const port = Number(flag(args, '--port', 4173));
  if (!brandPath || !briefPath) {
    process.stderr.write('Usage: node scripts/serve.js --brand brand.json --brief brief.json [--port 4173] [--open]\n');
    process.exit(2);
  }
  const server = createServer({ brandPath: path.resolve(brandPath), briefPath: path.resolve(briefPath), seed: flag(args, '--seed') });
  server.listen(port, '127.0.0.1', () => {
    const url = `http://127.0.0.1:${port}/`;
    process.stdout.write(`Live preview: ${url}\nWatching ${briefPath} and ${brandPath}. Press Ctrl+C to stop.\n`);
    if (args.includes('--open')) openBrowser(url);
  });
}
