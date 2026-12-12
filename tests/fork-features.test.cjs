const test = require('node:test');
const assert = require('node:assert/strict');
const { FORK_FEATURES } = require('../tools/fork-features.cjs');
const { inspectFile, verifySources, fullHistory, verifyHistory } = require('../tools/verify-fork.cjs');

test('each fork marker is unique code inside its named source block', () => {
  const {markerProblems,missing} = verifySources();
  assert.deepEqual(markerProblems, []);
  assert.deepEqual(missing.map(f=>`${f.id}: git show ${f.restore}:${f.file}`), []);
});

test('a stray close, wrong block, duplicated line or commented-out implementation cannot pass', () => {
  const feature = {id:'demo',marker:'run();'};
  const check = text => inspectFile('demo.js',text,[feature]);
  const wrap = text => `// @fork demo\n${text}\n// @endfork`;
  assert.deepEqual(check(wrap('run();')).hits.get('demo'), [{line:2,inside:true}]);
  assert.equal(check(wrap('run(); run();')).hits.get('demo').length,2);
  assert.equal(check(wrap('// run();\n/* run(); */\n/*\nrun();\n*/')).hits.get('demo').length,0);
  assert.equal(check(wrap('other();')+'\nrun();').hits.get('demo')[0].inside,false);
  assert.equal(check('// @endfork\n// @fork demo').problems.length,2);
  assert.equal(check(wrap('run();').replace('demo','unknown')).problems.length,1);
});

test('the manifest has unique IDs, summaries and well-formed restoration data', () => {
  assert.ok(FORK_FEATURES.length);
  assert.equal(new Set(FORK_FEATURES.map(f=>f.id)).size,FORK_FEATURES.length);
  for (const {id,restore,upstream,summary,marker} of FORK_FEATURES) {
    assert.match(restore,/^[0-9a-f]{7,40}$/,id);
    assert.ok(['no','partial'].includes(upstream),id);
    assert.ok(summary?.length>=4 && marker?.trim(),id);
  }
});

test('each recovery commit is reachable from HEAD and contains the code at the recorded path',
  {skip:fullHistory()?false:'restore checks require full Git history'},()=>{
    assert.deepEqual(verifyHistory(),[]);
    const feature=FORK_FEATURES.find(f=>f.id==='provider-list-write');
    assert.equal(verifyHistory([{...feature,restore:'e51b9ef'}]).length,1,'the old pointer must fail');
  });
