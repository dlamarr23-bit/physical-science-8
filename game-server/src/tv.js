// Class TV (Donny, 2027-01-01): the plan for his classroom TV, and the live line to the TV, so a change shows while the slideshow is running.
//
// The site's server (app-source/server/tv.js says the whole story) asks one Durable Object, named 'tv:all'. Everything he saves is here and not in
// KV, because a slide saves many times while he works on it (KV allows 1,000 writes a day for the whole site).
//   POST /tv  { op: 'all' }                          -> { rev, items: { <key>: { v, val } } }
//   POST /tv  { op: 'put', key, val, base, force }   -> { v } or 409 { v, val }   (val null = back to nothing)
//   GET  /tv/ws   a page's WebSocket: the TV itself (header X-TV-Role "tv", anyone may open it), or his planner ("host", checked by the site's server)
// Storage: 'tvrev' = a number that goes up with each change, 'tv:<key>' = { v: the number of its last change, val }.
// Messages to every page: { t: 'put', key, v, val }, { t: 'tvs', n: how many TVs are on, at }. From a TV: { t: 'at', id, n, of } (what is on now), passed to the planner.
// From the planner: { t: 'cmd', c: 'next' 'prev' 'hold' 'play' 'blank' 'go' 'reload', id }, passed to the TVs.
const CMDS = ['next', 'prev', 'hold', 'play', 'blank', 'go', 'reload'], MOST = 24, BIG = 1500000;
const cut = (v, n) => String(v == null ? '' : v).slice(0, n);
export const tvOf = (ws) => { try { const a = ws.deserializeAttachment(); return a && a.tv ? a : null; } catch { return null; } };

export class TvRoom {
  constructor(game) { this.ctx = game.ctx; this.line = Promise.resolve(); }
  async fetch(url, request) {
    if (request.headers.get('Upgrade') === 'websocket') return this.connect(request);
    const b = await request.json();
    if (b.op === 'all') {
      const items = {};
      for (const [k, x] of await this.ctx.storage.list({ prefix: 'tv:' })) items[k.slice(3)] = x;
      return Response.json({ rev: (await this.ctx.storage.get('tvrev')) || 0, items });
    }
    if (b.op !== 'put') return new Response('Not found', { status: 404 });
    const turn = this.line.then(() => this.put(b));
    this.line = turn.catch(() => {});
    return turn;
  }
  async put(b) {
    const at = 'tv:' + b.key, was = await this.ctx.storage.get(at), v0 = was ? was.v : 0;
    if (!b.force && v0 !== (b.base || 0)) return Response.json({ v: v0, val: was ? was.val : null }, { status: 409 });
    if (b.val !== null && JSON.stringify(b.val).length > BIG) return Response.json({ error: 'big' }, { status: 413 });
    const v = ((await this.ctx.storage.get('tvrev')) || 0) + 1;
    await this.ctx.storage.put({ tvrev: v, [at]: { v, val: b.val } });
    this.all({ t: 'put', key: b.key, v, val: b.val });
    return Response.json({ v });
  }
  sockets(host) { return this.ctx.getWebSockets(host === undefined ? undefined : host ? 'tvhost' : 'tvscreen').filter((w) => tvOf(w)); }
  all(msg, host) { const t = JSON.stringify(msg); for (const w of this.sockets(host)) { try { w.send(t); } catch { /* closed */ } } }
  tell(not) { const l = this.sockets(false).filter((w) => w !== not && w.readyState === 1), a = l.map(tvOf).filter((x) => x.at).sort((x, y) => y.when - x.when)[0]; this.all({ t: 'tvs', n: l.length, at: a ? a.at : null }, true); }
  async connect(request) {
    const host = request.headers.get('X-TV-Role') === 'host', { 0: client, 1: server } = new WebSocketPair(), l = this.sockets(false);
    if (!host && l.length >= MOST) { try { l[0].close(1000, 'Too many'); } catch { /* gone */ } }
    this.ctx.acceptWebSocket(server, [host ? 'tvhost' : 'tvscreen']);
    server.serializeAttachment({ tv: 1, host });
    server.send(JSON.stringify({ t: 'hi', rev: (await this.ctx.storage.get('tvrev')) || 0 }));
    this.tell();
    return new Response(null, { status: 101, webSocket: client });
  }
  message(ws, raw, a) {
    if (typeof raw !== 'string' || raw.length > 600) return;
    let m; try { m = JSON.parse(raw); } catch { return; }
    if (a.host) { if (m.t === 'cmd' && CMDS.includes(m.c)) this.all({ t: 'cmd', c: m.c, id: cut(m.id, 40) }, false); return; }
    if (m.t !== 'at') return;
    a.at = { id: cut(m.id, 40), n: Number(m.n) || 0, of: Number(m.of) || 0, hold: m.hold ? 1 : 0, blank: m.blank ? 1 : 0, day: cut(m.day, 10) }; a.when = Date.now();
    try { ws.serializeAttachment(a); } catch { return; }
    this.tell();
  }
  closed(ws, a) { if (!a.host) this.tell(ws); }
}
