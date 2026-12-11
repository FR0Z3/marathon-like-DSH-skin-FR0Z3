// Host half: how many subagents are running under the sessions of a workspace.
//
// Read-only on purpose: `listDescendants` lists catalogs and never loads or resumes an agent, and
// only a count leaves the process. The client sends the workspaces the OPS row is showing (the
// registry is the only place that knows which sessions belong to them), and an answer is cached
// for a few seconds so several windows share one scan.
//
// Two rules keep the numbers honest:
// - a scan that could not read everything (missing service, a rejecting catalog, a workspace with
//   more sessions than the cap) is never cached, so the next poll retries instead of freezing a
//   transient zero;
// - identical concurrent requests share one scan.
//
// `debug: true` answers with the diagnostics a 0 needs: whether the optional services were there,
// how many sessions each workspace contributed, and the per-session error that was otherwise
// swallowed.
const SESSION_CAP = 12;

export function installSubagentCountsHost(ctx) {
  const CACHE_MS = 8000;
  let cache = { key: '', at: 0, value: {} };
  let pending = null, pendingKey = '';

  async function survey(workspaces, signal, collect) {
    const registry = ctx.get?.('workspaceRegistry');
    const subagents = ctx.get?.('subagents');
    const byId = new Map((registry?.list?.() ?? []).map(workspace => [String(workspace.id), workspace]));
    const out = {};
    let complete = !!registry && !!subagents && typeof subagents.listDescendants === 'function';
    const detail = collect ? { registry: !!registry, subagents: !!subagents, workspaces: [] } : null;
    await Promise.all(workspaces.map(async id => {
      const workspace = byId.get(String(id));
      const sessions = Array.isArray(workspace?.sessionIds) ? [...workspace.sessionIds] : [];
      const truncated = sessions.length > SESSION_CAP;
      if (truncated) complete = false;
      // Completeness is per workspace: a truncated or unreadable workspace must not stop the scan
      // of the others. The old loop shared one global flag, so a single failure (or a workspace
      // with more sessions than the cap) cut the remaining sessions short and undercounted every
      // workspace after it — the OPS row showed fewer live subagents than were running.
      const readable = !!subagents && typeof subagents.listDescendants === 'function';
      let running = 0;
      const errors = [];
      for (const sessionId of sessions.slice(0, SESSION_CAP)) {
        if (!readable) break;
        try {
          const rows = await subagents.listDescendants(sessionId, signal);
          for (const row of rows) if (row.kind === 'child' && row.activity === 'running') running++;
        } catch (error) {
          // A catalog that cannot be read is a missing count, not a failed request: keep counting
          // the remaining sessions of this workspace, remember the reason for `debug`, and skip the
          // cache below so the next poll retries.
          complete = false;
          errors.push({ sessionId: String(sessionId), error: String(error?.message ?? error) });
        }
        signal?.throwIfAborted?.();
      }
      if (!readable) complete = false;
      out[String(id)] = running;
      if (detail) detail.workspaces.push({ id: String(id), sessions: sessions.length, read: Math.min(sessions.length, SESSION_CAP), truncated, errors });
    }));
    return { value: out, debug: detail, complete };
  }

  // One shared scan per key while it is in flight; the cache only ever holds complete answers.
  function query(workspaces, signal, collect) {
    const key = workspaces.join(',');
    if (collect) return survey(workspaces, signal, true);
    if (cache.key === key && Date.now() - cache.at < CACHE_MS) return Promise.resolve({ value: cache.value, debug: undefined, complete: true });
    if (pending && pendingKey === key) return pending;
    pendingKey = key;
    pending = survey(workspaces, signal, false).then(report => {
      if (report.complete) cache = { key, at: Date.now(), value: report.value };
      return report;
    }).finally(() => { if (pendingKey === key) { pending = null; pendingKey = ''; } });
    return pending;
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
      result = { ok: true, value: report.value, ...(report.debug ? { debug: report.debug } : {}) };
    }
    catch { result = { ok: false, error: { code: 'industrial-acid/unavailable', message: 'Subagent counts are unavailable.', details: {} } }; }
    return new Response(JSON.stringify({ type: 'server-response', rpcId: message.rpcId, result }), { headers: { 'Content-Type': 'application/json', 'Cache-Control': 'private, no-store' } });
  } });
}
