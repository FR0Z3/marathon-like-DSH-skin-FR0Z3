// Verify that every fork-only feature is still present, and that every @fork block is closed.
//
// `node tools/verify-fork.cjs --history` also checks recovery commits; `node tools/verify-fork.cjs --json` is for tooling.
// It exits non-zero when a marker is missing, which is what makes a silent merge loss loud.
const fs = require('node:fs');
const path = require('node:path');
const { FORK_FEATURES, FORK_MARKER_FILES } = require('./fork-features.cjs');

const root = path.join(__dirname, '..');
const json = process.argv.includes('--json');
const read = file => fs.readFileSync(path.join(root, file), 'utf8');

const { execFileSync } = require('node:child_process');
const git = (...args) => execFileSync('git', args, {
  cwd: root, encoding: 'utf8', windowsHide: true, timeout: 10000, stdio: ['ignore','pipe','pipe']
}).trimEnd();

// Source conventions: each directive occupies a comment line. Blocks can be
// nested or shared ("@fork name + other-name"). Never count a comment as code.
function inspectFile(file, text, features) {
  const stack = [], problems = [], hits = new Map(features.map(f => [f.id, []]));
  let comment = false;
  for (const [index, raw] of text.split(/\r?\n/).entries()) {
    const line = index + 1;
    const tag = !comment && raw.match(/^\s*(?:\/\/|\/\*)\s*@(fork|endfork)\b(.*)$/);
    if (tag) {
      if (tag[1] === 'endfork') {
        if (!stack.pop()) problems.push({file,line,reason:'unexpected @endfork'});
      } else {
        const names = tag[2].trim().match(/^[\w-]+(?:\s*\+\s*[\w-]+)*/)?.[0].split(/\s*\+\s*/) ?? [];
        if (!names.length || names.some(id => !hits.has(id))) problems.push({file,line,reason:`unknown @fork ${names.join(' + ')}`});
        stack.push({names,line});
      }
    }
    // Deliberately line-oriented: all markers are single-line code fragments.
    let code = raw;
    if (comment) {
      if (!code.includes('*/')) continue;
      code = code.slice(code.indexOf('*/') + 2); comment = false;
    }
    code = code.split('//', 1)[0].replace(/\/\*.*?\*\//g, '');
    if (code.includes('/*')) { comment = true; code = code.split('/*', 1)[0]; }
    if (!code.trim()) continue;
    for (const {id,marker} of features) {
      if (!marker || !code.includes(marker)) continue;
      const matches = hits.get(id);
      const inside = stack.some(block => block.names.includes(id));
      const count = code.split(marker).length - 1;
      for (let i=0; i<count; i++) matches.push({line,inside});
    }
  }
  for (const {line} of stack) problems.push({file,line,reason:'unclosed @fork'});
  return {hits,problems};
}

function verifySources() {
  const markerProblems = [], status = new Map();
  for (const file of FORK_MARKER_FILES) {
    const features = FORK_FEATURES.filter(f => f.file === file);
    try {
      const {hits,problems} = inspectFile(file, read(file), features);
      markerProblems.push(...problems);
      for (const [id, lines] of hits) status.set(id, lines.length === 1 && lines[0].inside);
    } catch (error) { markerProblems.push({file,reason:error.message}); }
  }
  const results = FORK_FEATURES.map(feature => ({...feature, present: status.get(feature.id) === true}));
  return {results, markerProblems, missing: results.filter(f => !f.present)};
}

function fullHistory() {
  return fs.existsSync(path.join(root,'.git')) && git('rev-parse','--is-shallow-repository') === 'false';
}

function verifyHistory(features = FORK_FEATURES) {
  const problems = [], versions = new Map(), ancestors = new Set();
  for (const feature of features) {
    const {id,restore,file} = feature, key = `${restore}:${file}`;
    try {
      if (!/^[0-9a-f]{7,40}$/.test(restore)) throw Error('invalid commit');
      if (!ancestors.has(restore)) {
        git('merge-base','--is-ancestor',restore,'HEAD');
        ancestors.add(restore);
      }
      if (!versions.has(key)) versions.set(key, git('show',key));
      // Old restore points may predate the tags, but not the code.
      const {hits} = inspectFile(file, versions.get(key), [feature]);
      if (!hits.get(id).length) throw Error('no matching code');
    } catch (error) { problems.push(`${id}: ${key}: ${error.message}`); }
  }
  return problems;
}

module.exports = {inspectFile, verifySources, fullHistory, verifyHistory};
if (require.main !== module) return;
const {results, markerProblems, missing} = verifySources();
const historyProblems = !process.argv.includes('--history') ? [] : fullHistory()
  ? verifyHistory() : ['--history requires a full Git checkout'];

if (json) {
  console.log(JSON.stringify({ total: results.length, missing: missing.map(f => f.id), markerProblems, historyProblems, results }, null, 1));
} else {
  for (const feature of results) {
    const status = feature.present ? 'OK  ' : 'MISS';
    const where = `${feature.file}`.padEnd(26);
    console.log(`${status} ${where} ${feature.id.padEnd(24)} ${feature.summary}`);
  }
  for (const problem of markerProblems) console.log(`WARN ${problem.file}:${problem.line ?? '-'}: ${problem.reason}`);
  for (const problem of historyProblems) console.log(`BAD RESTORE ${problem}`);
  if (process.argv.includes('--history') && !historyProblems.length) console.log(`${results.length} recovery pointers verified`);
  console.log(`\n${results.length - missing.length}/${results.length} fork features present`);
  if (missing.length) {
    console.log('\nmissing — recover with `git show <restore>:<file>`:');
    for (const feature of missing) console.log(`  ${feature.id}: git show ${feature.restore}:${feature.file}`);
  }
}

if (missing.length || markerProblems.length || historyProblems.length) process.exitCode = 1;
