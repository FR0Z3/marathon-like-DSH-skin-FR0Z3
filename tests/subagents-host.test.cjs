const test = require('node:test');
const assert = require('node:assert/strict');

const load = () => import('../src/subagents-host.js');

const child = (id, activity) => ({ kind: 'child', id, activity, mode: 'continuable', label: 'x', hasChildren: false, parentId: 'p', depth: 1 });

function mount(registry, subagents) {
  return load().then(({ installSubagentCountsHost }) => {
    let handler;
    const ctx = {
      get: name => ({ workspaceRegistry: registry, subagents })[name],
      connection: { fetch: { register: route => { handler = route.fetch; } } },
    };
    installSubagentCountsHost(ctx);
    return async payload => {
      const response = await handler(new Request('http://local/api/industrial-acid/subagents', {
        method: 'POST', headers: { 'content-type': 'application/json' },
        body: JSON.stringify({ type: 'client-request', rpcId: 'r1', method: 'industrial-acid/subagents', payload }),
      }));
      const text = await response.text();
      return { status: response.status, body: text.startsWith('{') ? JSON.parse(text) : text };
    };
  });
}

test('running children are counted per workspace and inactive or diagnostic rows are not', async () => {
  const registry = { list: () => [{ id: 'ws-a', sessionIds: ['s1', 's2'] }, { id: 'ws-b', sessionIds: ['s3'] }] };
  const subagents = { listDescendants: async id => {
    if (id === 's1') return [child('c1', 'running'), child('c2', 'running'), { kind: 'diagnostic', id: 'd', reason: 'corrupt' }];
    if (id === 's2') return [child('c3', 'inactive'), child('c4', 'running')];
    return [child('c5', 'inactive')];
  } };
  const call = await mount(registry, subagents);
  const result = await call({ workspaces: ['ws-a', 'ws-b'] });
  assert.equal(result.status, 200);
  assert.deepEqual(result.body.result.value, { 'ws-a': 3, 'ws-b': 0 });
});

test('counts fall back to zero for unreadable catalogs, missing services and unknown workspaces', async () => {
  const registry = { list: () => [] };
  const throwing = { listDescendants: async () => { throw new Error('unreadable'); } };
  let result = await (await mount(registry, throwing))({ workspaces: ['ws-a'] });
  assert.equal(result.status, 200);
  assert.equal(result.body.result.value['ws-a'], 0);
  const withSessions = { list: () => [{ id: 'ws-a', sessionIds: ['s1'] }] };
  result = await (await mount(withSessions, undefined))({ workspaces: ['ws-a'] });
  assert.equal(result.body.result.value['ws-a'], 0);
  result = await (await mount({ list: () => [{ id: 'ws-a', sessionIds: ['s1'] }] }, { listDescendants: async () => [] }))({ workspaces: ['ws-unknown'] });
  assert.equal(result.body.result.value['ws-unknown'], 0);
});

test('malformed envelopes and workspace lists are rejected without touching catalogs', async () => {
  let reads = 0;
  const subagents = { listDescendants: async () => { reads++; return []; } };
  const registry = { list: () => [{ id: 'ws-a', sessionIds: ['s1'] }] };
  const call = await mount(registry, subagents);
  for (const payload of [{ workspaces: [] }, { workspaces: 'ws-a' }, { workspaces: ['ws-a'], other: 1 },
    { workspaces: Array(7).fill('ws-x') }, { workspaces: [42] }, {}]) {
    const result = await call(payload);
    assert.equal(result.status, 400, JSON.stringify(payload));
  }
  assert.equal(reads, 0);
});

test('a workspace with more sessions than the cap is reported as truncated instead of silently counted', async () => {
  const sessions = Array.from({ length: 13 }, (_, i) => 's' + i);
  const registry = { list: () => [{ id: 'ws-a', sessionIds: sessions }] };
  const subagents = { listDescendants: async () => [{ kind: 'child', id: 'c', activity: 'running', mode: 'continuable', label: 'x', hasChildren: false, parentId: 'p', depth: 1 }] };
  const result = await (await mount(registry, subagents))({ workspaces: ['ws-a'], debug: true });
  assert.equal(result.status, 200);
  assert.equal(result.body.result.debug.workspaces[0].sessions, 13);
  assert.equal(result.body.result.debug.workspaces[0].truncated, true);
});

test('a scan that failed is not cached, so the next poll can recover', async () => {
  let fail = true;
  const registry = { list: () => [{ id: 'ws-a', sessionIds: ['s1'] }] };
  const subagents = { listDescendants: async () => {
    if (fail) throw new Error('temporarily unavailable');
    return [{ kind: 'child', id: 'c', activity: 'running', mode: 'continuable', label: 'x', hasChildren: false, parentId: 'p', depth: 1 }];
  } };
  const call = await mount(registry, subagents);
  let result = await call({ workspaces: ['ws-a'] });
  assert.equal(result.body.result.value['ws-a'], 0);
  fail = false;
  result = await call({ workspaces: ['ws-a'] });
  assert.equal(result.body.result.value['ws-a'], 1);
});
