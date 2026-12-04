// Host half: how many subagents are running under the sessions of a workspace.
//
// Read-only on purpose: `listDescendants` lists catalogs and never loads or resumes an agent, and
// only a count leaves the process. The client asks for the few workspaces the OPS row is showing,
// and a short cache keeps several windows from re-reading the same catalogs.
export function installSubagentCountsHost(ctx) {
  const CACHE_MS = 8000;
  let cache = { key: '', at: 0, value: {} };

  async function counts(workspaces, signal) {
    const key = workspaces.join(',');
    if (key === cache.key && Date.now() - cache.at < CACHE_MS) return cache.value;
    const registry = ctx.get?.('workspaceRegistry');
    const subagents = ctx.get?.('subagents');
    const byId = new Map((registry?.list?.() ?? []).map(workspace => [String(workspace.id), workspace]));
    const out = {};
    await Promise.all(workspaces.map(async id => {
      const workspace = byId.get(String(id));
      const sessions = Array.isArray(workspace?.sessionIds) ? workspace.sessionIds : [];
      let running = 0;
      for (const sessionId of sessions.slice(0, 4)) {
        if (!subagents || typeof subagents.listDescendants !== 'function') break;
        try {
          const rows = await subagents.listDescendants(sessionId, signal);
          for (const row of rows) if (row.kind === 'child' && row.activity === 'running') running++;
        } catch {
          // A catalog that cannot be read is a missing count, not a failed request.
        }
        signal?.throwIfAborted?.();
      }
      out[String(id)] = running;
    }));
    cache = { key, at: Date.now(), value: out };
    return out;
  }

  ctx.connection.fetch.register({ path: '/api/industrial-acid/subagents', methods: ['POST'], requestBody: 'buffered', async fetch(request) {
    let message;
    try { message = await request.json(); } catch { return new Response('Invalid JSON', { status: 400 }); }
    const payload = message?.payload;
    const valid = message?.type === 'client-request' && typeof message.rpcId === 'string' && message.rpcId.length <= 128
      && message.method === 'industrial-acid/subagents'
      && payload !== null && typeof payload === 'object' && !Array.isArray(payload)
      && Object.keys(payload).length === 1 && Array.isArray(payload.workspaces) && payload.workspaces.length >= 1 && payload.workspaces.length <= 6
      && payload.workspaces.every(id => typeof id === 'string' && id.length >= 1 && id.length <= 64);
    if (!valid) return new Response('Invalid request', { status: 400 });
    let result;
    try { result = { ok: true, value: await counts(payload.workspaces, request.signal) }; }
    catch { result = { ok: false, error: { code: 'industrial-acid/unavailable', message: 'Subagent counts are unavailable.', details: {} } }; }
    return new Response(JSON.stringify({ type: 'server-response', rpcId: message.rpcId, result }), { headers: { 'Content-Type': 'application/json', 'Cache-Control': 'private, no-store' } });
  } });
}
