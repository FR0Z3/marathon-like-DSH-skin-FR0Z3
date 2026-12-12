// @fork subagent-per-workspace + live-roots + catalog-errors — OPS only reads catalogs. A running tree needs a live
// root, even when its creator is idle or an intermediate child has been unloaded.
// Never infer activity from residency: the catalog also covers external descendants.
export function installSubagentCountsHost(ctx) {
  const CACHE_MS = 4000;
  const cache = new Map(), pending = new Map();

  async function countSession(service, sessionId, signal, debug) {
    const saved = cache.get(sessionId);
    if (!debug && saved && Date.now() - saved.at < CACHE_MS) return saved;
    if (!debug && pending.has(sessionId)) return pending.get(sessionId);
    const read = async () => {
      const errors = [];
      let running = 0;
      try {
        for (const row of await service.listDescendants(sessionId, signal)) {
          if (row.kind === 'diagnostic') errors.push({ sessionId, error: row.reason });
          else if (row.kind === 'child' && row.activity === 'running') running++;
        }
      } catch (error) {
        errors.push({ sessionId, error: String(error?.message ?? error) });
      }
      signal?.throwIfAborted();
      const result = { running, errors, at: Date.now() };
      if (errors.length) cache.delete(sessionId);
      else if (!debug) cache.set(sessionId, result);
      return result;
    };
    if (debug) return read();
    const task = read().finally(() => pending.delete(sessionId));
    pending.set(sessionId, task);
    return task;
  }

  async function query(workspaces, signal, collect) {
    const registry = ctx.get?.('workspaceRegistry');
    const subagents = ctx.get?.('subagents');
    const byId = new Map((registry?.list?.() ?? []).map(workspace => [String(workspace.id), workspace]));
    const readable = typeof subagents?.listDescendants === 'function';
    // Filter before doing I/O, not by registry position. Older hosts without the live
    // registry still visit every root, with the same bounded workers and shared cache.
    const residents = ctx.get?.('agents')?.list?.();
    const live = residents && new Set(residents.map(agent => agent.id));
    for (const [id, entry] of cache) {
      if (Date.now() - entry.at >= CACHE_MS || (live && !live.has(id))) cache.delete(id);
    }
    const entries = [...new Set(workspaces)].map(id => {
      const sessions = byId.get(id)?.sessionIds ?? [];
      const roots = readable ? sessions.filter(key => !live || live.has(key)) : [];
      return { id, roots, sessions: sessions.length, running: 0, errors: [] };
    });
    const jobs = entries.flatMap(entry => entry.roots.map(sessionId => ({ entry, sessionId })));
    let cursor = 0;
    async function worker() {
      while (cursor < jobs.length) {
        signal?.throwIfAborted();
        const { entry, sessionId } = jobs[cursor++];
        const result = await countSession(subagents, sessionId, signal, collect);
        entry.running += result.running;
        for (const error of result.errors) entry.errors.push(error);
      }
    }
    await Promise.all([worker(), worker()]);
    const value = Object.fromEntries(entries.map(entry => [entry.id, entry.running]));
    const partial = entries.filter(entry => !registry || !readable || entry.errors.length).map(entry => entry.id);
    const debug = collect && { registry: !!registry, subagents: !!subagents,
      workspaces: entries.map(({ id, sessions, roots, errors }) => ({ id, sessions, read: roots.length, truncated: false, errors })) };
    return { value, partial, debug };
  }

  ctx.connection.fetch.register({ path: '/api/industrial-acid/subagents', methods: ['POST'], requestBody: 'buffered', async fetch(request) {
    let message;
    try { message = await request.json(); } catch { return new Response('Invalid JSON', { status: 400 }); }
    const payload = message?.payload;
    const valid = message?.type === 'client-request' && typeof message.rpcId === 'string' && message.rpcId.length <= 128
      && message.method === 'industrial-acid/subagents'
      && payload !== null && typeof payload === 'object' && !Array.isArray(payload)
      && Object.keys(payload).length >= 1 && Object.keys(payload).length <= 2
      && Object.keys(payload).every(key => key === 'workspaces' || key === 'debug')
      && (payload.debug === undefined || typeof payload.debug === 'boolean')
      && Array.isArray(payload.workspaces) && payload.workspaces.length >= 1 && payload.workspaces.length <= 6
      && payload.workspaces.every(id => typeof id === 'string' && id.length >= 1 && id.length <= 64);
    if (!valid) return new Response('Invalid request', { status: 400 });
    let result;
    try {
      const report = await query(payload.workspaces, request.signal, payload.debug === true);
      result = { ok: true, value: report.value, ...(report.partial.length ? { partial: report.partial } : {}), ...(report.debug ? { debug: report.debug } : {}) };
    }
    catch { result = { ok: false, error: { code: 'industrial-acid/unavailable', message: 'Subagent counts are unavailable.', details: {} } }; }
    return new Response(JSON.stringify({ type: 'server-response', rpcId: message.rpcId, result }), { headers: { 'Content-Type': 'application/json', 'Cache-Control': 'private, no-store' } });
  } });
}
// @endfork
