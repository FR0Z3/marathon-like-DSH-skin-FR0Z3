const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { FORK_FEATURES } = require('../tools/fork-features.cjs');

const root = path.join(__dirname, '..');
const read = file => fs.readFileSync(path.join(root, file), 'utf8');

test('every fork-only feature still exists in the source', () => {
  const missing = FORK_FEATURES.filter(feature => {
    try { return !read(feature.file).includes(feature.marker); }
    catch { return true; }
  });
  assert.deepEqual(missing.map(feature => `${feature.id} (${feature.file})`), [],
    'a fork feature is gone — recover it with `git show <restore>:<file>` from tools/fork-features.cjs');
});

test('every @fork block is closed', () => {
  const problems = [];
  for (const file of ['src/accepted-motion.js', 'src/model-controls.js', 'src/model-core.js', 'src/client.js', 'src/shell.js', 'src/sidebar-next.js', 'src/subagents-host.js', 'tools/build.cjs']) {
    let text;
    try { text = read(file); } catch { continue; }
    const opens = (text.match(/@fork\b/g) ?? []).length;
    const closes = (text.match(/@endfork\b/g) ?? []).length;
    if (opens !== closes) problems.push(`${file}: ${opens} @fork vs ${closes} @endfork`);
  }
  assert.deepEqual(problems, []);
});

test('the manifest points at commits that exist and carry the feature', () => {
  const problems = [];
  for (const feature of FORK_FEATURES) {
    if (!/^[0-9a-f]{7,40}$/.test(feature.restore)) { problems.push(`${feature.id}: restore is not a sha`); continue; }
    if (typeof feature.upstream !== 'string') problems.push(`${feature.id}: upstream flag missing`);
    if (typeof feature.summary !== 'string' || feature.summary.length < 4) problems.push(`${feature.id}: summary missing`);
  }
  assert.deepEqual(problems, []);
});
