// Fast answer checks (Donny, 2026-12-29: "I need the answer check for all assignment types to respond as quickly as possible").
//
// The assignments program (/pass/test/) runs on Google, which needs 2 to 3 seconds to answer anything at all. So a student's Check answer comes
// here first: this room grades it with the same code (check-grade.js, made from the program's own) and the color shows at once. The page tells
// Google with its next save, and Google grades it again itself: what is saved never comes from here.
//
//   POST /api/check/<room>  from Google, header X-Room-Key: { v, at, pack }   -> { ok }      the questions, with their key
//   POST /api/check/<room>  from a page: { t, q, answers, used } or { t, q, a, n }  -> { check, wins } | { result } | { error }
//
// One room for each assignment. Its name is the first 40 hex digits of the SHA-256 of its key, so only who knows the key (Google's server) can
// fill it. The questions stay in this Durable Object's own storage and are never sent to anybody. t is a ticket Google signed with the same key: who
// the student is (a code, no name), the checks used so far, and until when it is good. The room keeps count of the checks too, so a page that is
// opened again doesn't start over. Everything here is deleted 30 days after Google last filled the room.
import { GRADER, check, keep, join } from './check-grade.js';

const ROOM = /^[0-9a-f]{40}$/;
const KEEP_MS = 30 * 24 * 60 * 60 * 1000;
const MAX_PACK = 1600000, MAX_ASK = 400000, PIECE = 100000;   // PIECE: letters in one storage entry (128 KB each at most, some storage kinds)

const hex = (buf) => [...new Uint8Array(buf)].map((x) => x.toString(16).padStart(2, '0')).join('');
const text8 = (s) => new TextEncoder().encode(s);
const sha256hex = async (s) => hex(await crypto.subtle.digest('SHA-256', text8(s)));
const say = (o, status = 200) => new Response(JSON.stringify(o), { status, headers: { 'Content-Type': 'application/json', 'Cache-Control': 'no-store' } });
const same = (a, b) => { if (a.length !== b.length) return false; let d = 0; for (let i = 0; i < a.length; i++) d |= a.charCodeAt(i) ^ b.charCodeAt(i); return d === 0; };

export class CheckRoom {
  constructor(game) {
    this.ctx = game.ctx;
    this.pack = null;      // { at, v, key, p }: the questions, read once
    this.hmac = null;
    this.now = new Map();  // each student's checks as they are this moment (the storage has the same a little later)
  }

  async load() {
    const st = this.ctx.storage, head = await st.get('qc');
    if (!head) return null;
    if (this.pack && this.pack.at === head.at) return this.pack;
    const list = await st.list({ prefix: 'qcp:' + head.at + ':' });
    const whole = [...list.keys()].sort().map((k) => list.get(k)).join('');
    if (whole.length !== head.len) return null;
    this.hmac = await crypto.subtle.importKey('raw', text8(head.key), { name: 'HMAC', hash: 'SHA-256' }, false, ['sign']);
    this.pack = { at: head.at, v: head.v, p: JSON.parse(whole) };
    return this.pack;
  }

  async fetch(url, request) {
    const room = url.pathname.split('/')[3] || '';
    if (request.method !== 'POST' || !ROOM.test(room)) return say({ error: 'Not found.' }, 404);
    try {
      const key = request.headers.get('X-Room-Key');
      return key ? await this.fill(room, key, await request.text()) : await this.ask(await request.text());
    } catch (e) {
      console.error('check room: ' + (e && e.message));
      return say({ error: 'failed' });   // the page asks Google
    }
  }

  async fill(room, key, raw) {
    if (key.length > 200 || (await sha256hex(key)).slice(0, 40) !== room) return say({ error: 'Not allowed.' }, 403);
    if (raw.length > MAX_PACK) return say({ error: 'big' });
    const b = JSON.parse(raw), at = Number(b.at);
    if (!(at > 0) || !b.pack || !b.pack.q || !Array.isArray(b.pack.q.items)) return say({ error: 'bad' });
    if (b.v !== GRADER) return say({ error: 'old', v: GRADER });   // this server grades with other code than Google does
    const st = this.ctx.storage, had = await st.get('qc');
    if (had && had.at > at && had.v === GRADER) return say({ ok: true });   // a newer reading of the Sheet is here
    const whole = JSON.stringify(b.pack), put = {};
    for (let i = 0, n = 0; i < whole.length; i += PIECE, n++) put['qcp:' + at + ':' + String(n).padStart(4, '0')] = whole.slice(i, i + PIECE);
    const gone = [...(await st.list({ prefix: 'qcp:' })).keys()].filter((k) => !(k in put));
    // the pieces first: until the head changes, the old questions are what counts
    for (const k of Object.keys(put)) await st.put(k, put[k]);
    await st.put('qc', { at, v: b.v, key, len: whole.length });
    if (gone.length) for (let i = 0; i < gone.length; i += 100) await st.delete(gone.slice(i, i + 100));
    this.pack = null;
    await st.setAlarm(Date.now() + KEEP_MS);
    return say({ ok: true });
  }

  async ask(raw) {
    if (raw.length > MAX_ASK) return say({ error: 'big' });
    const r = JSON.parse(raw), pack = await this.load();
    if (!pack) return say({ error: 'gone' });
    if (pack.v !== GRADER) return say({ error: 'old' });
    const [body, sig] = String(r.t || '').split('.');
    if (!body || !sig || !same(sig, hex(await crypto.subtle.sign('HMAC', this.hmac, text8(body))))) return say({ error: 'ticket' });
    const t = JSON.parse(new TextDecoder().decode(Uint8Array.from(atob(body.replace(/-/g, '+').replace(/_/g, '/')), (c) => c.charCodeAt(0))));
    if (!(t.x > Date.now())) return say({ error: 'ticket' });
    if (t.no && t.no.includes(String(r.q))) return say({ error: 'google' });   // his own points or a dispute: only Google knows
    if (t.pv) return say(this.out(check(pack.p, t, {}, r)));
    const at = 'qcs:' + t.c, kept = this.now.get(at) || await this.ctx.storage.get(at);
    // From here to this.now.set nothing waits, so two checks at once count as two
    const had = this.now.get(at) || kept, st = join(had && had.e === t.e ? had.st : null, t.st || {});
    const out = check(pack.p, t, st, r);
    if (out.check || out.result) { const next = { e: t.e, st: keep(st) }; this.now.set(at, next); await this.ctx.storage.put(at, next); }
    return say(this.out(out));
  }
  out(o) {
    const x = {};
    for (const k of ['check', 'wins', 'result', 'error', 'message', 'left']) if (o[k] != null) x[k] = o[k];
    return x;
  }

  async alarm() {
    this.pack = null;
    this.now.clear();
    await this.ctx.storage.deleteAll();
  }
}
