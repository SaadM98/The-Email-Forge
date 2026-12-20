'use strict';
// A short memory of the last emails made from a project, so two emails in a row never share a composition.
// It is one small JSON file next to the brief. Delete it any time; nothing depends on it.

const fs = require('fs');
const path = require('path');

const FILE = '.email-forge-history.json';
const KEEP = 8;
const AVOID = 3;

const locate = (briefPath) => path.join(path.dirname(path.resolve(briefPath)), FILE);

function read(briefPath) {
  try {
    const parsed = JSON.parse(fs.readFileSync(locate(briefPath), 'utf8'));
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

/** Composition names used by the last few builds, newest first. */
function recentArchetypes(briefPath) {
  return read(briefPath).slice(0, AVOID).map((entry) => entry.archetype).filter(Boolean);
}

/** Remember a build. A failure to write is not worth failing a build over, so it is ignored. */
function record(briefPath, entry) {
  try {
    const next = [{ ...entry, at: new Date().toISOString() }, ...read(briefPath)].slice(0, KEEP);
    fs.writeFileSync(locate(briefPath), `${JSON.stringify(next, null, 2)}\n`);
  } catch {
    // read-only folder: carry on without memory
  }
}

module.exports = { recentArchetypes, record, FILE };
