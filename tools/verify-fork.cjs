// Verify that every fork-only feature is still present, and that every @fork block is closed.
//
// `node tools/verify-fork.cjs` prints a table; `node tools/verify-fork.cjs --json` is for tooling.
// It exits non-zero when a marker is missing, which is what makes a silent merge loss loud.
const fs = require('node:fs');
const path = require('node:path');
const { FORK_FEATURES } = require('./fork-features.cjs');

const root = path.join(__dirname, '..');
const json = process.argv.includes('--json');
const read = file => fs.readFileSync(path.join(root, file), 'utf8');

const missing = [];
const results = FORK_FEATURES.map(feature => {
  let present = false;
  try { present = read(feature.file).includes(feature.marker); }
  catch { present = false; }
  if (!present) missing.push(feature);
  return { ...feature, present };
});

// Unbalanced @fork markers are a merge smell too: they mean a block was cut in half.
const markerProblems = [];
for (const file of ['src/accepted-motion.js', 'src/model-controls.js', 'src/model-core.js', 'src/client.js', 'src/shell.js', 'src/sidebar-next.js', 'src/subagents-host.js', 'tools/build.cjs']) {
  let text;
  try { text = read(file); } catch { continue; }
  const opens = (text.match(/@fork\b/g) ?? []).length;
  const closes = (text.match(/@endfork\b/g) ?? []).length;
  if (opens !== closes) markerProblems.push({ file, opens, closes });
}

if (json) {
  console.log(JSON.stringify({ total: results.length, missing: missing.map(f => f.id), markerProblems, results }, null, 1));
} else {
  for (const feature of results) {
    const status = feature.present ? 'OK  ' : 'MISS';
    const where = `${feature.file}`.padEnd(26);
    console.log(`${status} ${where} ${feature.id.padEnd(24)} ${feature.summary}`);
  }
  for (const problem of markerProblems) console.log(`WARN ${problem.file}: ${problem.opens} @fork vs ${problem.closes} @endfork`);
  console.log(`\n${results.length - missing.length}/${results.length} fork features present`);
  if (missing.length) {
    console.log('\nmissing — recover with `git show <restore>:<file>`:');
    for (const feature of missing) console.log(`  ${feature.id}: git show ${feature.restore}:${feature.file}`);
  }
}

if (missing.length || markerProblems.length) process.exitCode = 1;
