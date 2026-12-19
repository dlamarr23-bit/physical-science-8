// Video Check live rooms (Donny, 2026-12-18: "I need to be able to play the video live and have 36
// students simultaneously receive the questions at the correct time").
//
// Before, every student's page asked the Video Check Google Sheet every 2 to 3 seconds whether a question was
// open. Google runs only about 30 of those at once, so with a full class some students got questions late, and
// the projector's video (which also came through the sheet) stalled. Now the projector's live lesson screen and
// every student's page hold a WebSocket to one room here, and the projector says each thing once:
//   soon   { q, inMs, question }  the video stops for question q in inMs (the page opens it then by its own clock)
//   cancel {}                      the video was paused or moved before that moment
//   open   { q, question }         question q is open now (the screen opened it, or the teacher jumped to it)
//   close  {}                      Continue: back to the video
//   end    {}                      the live lesson ended
// and the room passes it to every student at once. The sheet still saves and grades every answer, and still
// gets the same messages from the screen, so a page that can't reach the room works exactly as before.
//
// Each live lesson has its own room. The sheet makes the room's name and the screen's host key: the host
// key is secret (only the teacher's screen gets it) and the room name is the first 40 hex digits of its SHA-256,
// so the room can tell the host without storing anything, and a student who knows the room name can listen but
// never send. Students' pages only get the room name from the sheet while their period's lesson is live.
// Question text reaches the room only when the projector gets to it (never an answer key).
//
// A VideoRoom is a helper of LiveGame (index.js), like SurgeRoom: the site reaches a room through LIVE at
// idFromName('vc:' + room). Its state is the small 'vc' entry in that Durable Object's storage, deleted 2
// minutes after the lesson ends or 6 hours after the room was made.
const LIFE_MS = 6 * 60 * 60 * 1000;
const AFTER_END_MS = 2 * 60 * 1000;
const MAX_MSG = 60000;
const MAX_STUDENTS = 120;
const ROOM = /^[0-9a-f]{40}$/;

async function sha256hex(s) {
  const d = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(s));
  return [...new Uint8Array(d)].map((x) => x.toString(16).padStart(2, '0')).join('');
}
const qNum = (q) => (Number.isInteger(q) && q >= 0 && q < 500 ? q : -1);
// A question as the sheet sent it to the screen for students (no key). Kept as given, within a size limit.
const qObj = (x) => (x && typeof x === 'object' ? x : null);

export class VideoRoom {
  constructor(game) {
    this.game = game;
    this.ctx = game.ctx;
    this.st = undefined;
  }

  async state() {
    if (this.st === undefined) this.st = (await this.ctx.storage.get('vc')) || null;
    return this.st;
  }
  async save() {
    await this.ctx.storage.put('vc', this.st);
  }

  // What is true right now: a "soon" whose moment has come counts as open (like the sheet's applyNext_).
  now() {
    const st = this.st, t = Date.now();
    let q = st.q, question = st.question, soon = null;
    if (st.soon) {
      if (t >= st.soon.at) { if (q < 0) { q = st.soon.q; question = st.soon.question; } }
      else soon = { q: st.soon.q, inMs: st.soon.at - t, question: st.soon.question };
    }
    const opened = st.opened.slice();
    if (q >= 0 && opened.indexOf(q) === -1) opened.push(q);
    return { q, question: q >= 0 ? question : null, soon, opened };
  }
  hosts(except) { return this.ctx.getWebSockets('vchost').filter((w) => w !== except); }
  students(except) { return this.ctx.getWebSockets('vcstu').filter((w) => w !== except); }
  send(ws, m) { try { ws.send(typeof m === 'string' ? m : JSON.stringify(m)); } catch { /* gone */ } }
  toStudents(m) { const s = JSON.stringify(m); for (const ws of this.students()) this.send(ws, s); }
  toHosts(m, except) { const s = JSON.stringify(m); for (const ws of this.hosts(except)) this.send(ws, s); }
  count(except) { this.toHosts({ t: 'count', n: this.students(except).length }); }
  snapshot(host) {
    const n = this.now();
    return { t: 'state', room: this.st.room, lesson: this.st.lesson, q: n.q, question: n.question, soon: n.soon, opened: n.opened,
      ended: !!this.st.ended, host: host || this.hosts().length > 0, n: this.students().length, at: Date.now() };
  }

  /* ---------------- connections ---------------- */

  async connect(url, request) {
    const parts = url.pathname.split('/');   // /api/vclive/<room>/ws
    const room = parts[3] || '';
    const pair = new WebSocketPair();
    const [client, server] = Object.values(pair);
    const refuse = (code, msg) => {
      server.accept();
      server.send(JSON.stringify({ t: 'error', code, msg }));
      server.close(1000, code);
      return new Response(null, { status: 101, webSocket: client });
    };
    if (!ROOM.test(room)) return refuse('noroom', 'That is not a live lesson room.');
    const key = url.searchParams.get('host') || '';
    const isHost = !!key && (await sha256hex(key)).slice(0, 40) === room;
    if (key && !isHost) return refuse('nohost', 'This screen is not the host of that live lesson.');
    let st = await this.state();
    if (st && st.room !== room) st = this.st = null;
    if (!st) {
      // Whoever comes first makes the empty room (a student can arrive before the projector's screen).
      st = this.st = { room, lesson: String(url.searchParams.get('lesson') || '').slice(0, 40), made: Date.now(), q: -1, question: null, soon: null, opened: [], ended: false };
      await this.save();
      await this.ctx.storage.setAlarm(st.made + LIFE_MS);
    }
    if (!isHost && this.students().length >= MAX_STUDENTS) return refuse('full', 'This live lesson room is full.');
    this.ctx.acceptWebSocket(server, [isHost ? 'vchost' : 'vcstu']);
    server.serializeAttachment({ vc: 1, host: isHost });
    server.send(JSON.stringify(this.snapshot(isHost)));
    if (isHost) {
      if (this.hosts(server).length === 0) this.toStudents({ t: 'host', on: true });
      this.send(server, { t: 'count', n: this.students().length });
    } else {
      this.count();
    }
    return new Response(null, { status: 101, webSocket: client });
  }

  /* ---------------- messages ---------------- */

  async message(ws, raw, a) {
    if (!a.host) return;   // students only listen (their pings are answered without waking the room)
    if (typeof raw !== 'string' || raw.length > MAX_MSG) return;
    let m;
    try { m = JSON.parse(raw); } catch { return; }
    const st = await this.state();
    if (!st) return;
    const t = Date.now();
    if (m.t === 'ping') return this.send(ws, { t: 'pong', at: t, id: m.id });
    if (m.t === 'soon') {
      const q = qNum(m.q);
      if (q < 0) return;
      const inMs = Math.min(20000, Math.max(0, Number(m.inMs) || 0));
      st.soon = { q, at: t + inMs, question: qObj(m.question) };
      await this.save();
      this.toStudents({ t: 'soon', q, inMs, question: st.soon.question });
      return;
    }
    if (m.t === 'cancel') {
      // A moment that has already come stays: students have the question (the screen opens it too).
      if (!st.soon || t >= st.soon.at) return;
      st.soon = null;
      await this.save();
      this.toStudents({ t: 'cancel' });
      return;
    }
    if (m.t === 'open') {
      const q = qNum(m.q);
      if (q < 0) return;
      st.q = q;
      st.question = qObj(m.question);
      st.soon = null;
      if (st.opened.indexOf(q) === -1) st.opened.push(q);
      await this.save();
      this.toStudents({ t: 'open', q, question: st.question, opened: st.opened });
      return;
    }
    if (m.t === 'close') {
      const n = this.now();
      if (n.q >= 0 && st.opened.indexOf(n.q) === -1) st.opened.push(n.q);
      st.q = -1;
      st.question = null;
      if (st.soon && (t >= st.soon.at || st.soon.q === n.q)) st.soon = null;   // used up (a later one stays)
      await this.save();
      this.toStudents({ t: 'close', opened: st.opened });
      return;
    }
    if (m.t === 'end') {
      st.ended = true;
      st.soon = null;
      await this.save();
      this.toStudents({ t: 'end' });
      await this.ctx.storage.setAlarm(t + AFTER_END_MS);
      return;
    }
  }

  async closed(ws, a) {
    const st = await this.state();
    if (!st) return;
    if (a.host) {
      if (this.hosts(ws).length === 0) this.toStudents({ t: 'host', on: false });
    } else {
      this.count(ws);
    }
  }

  async alarm() {
    const st = await this.state();
    if (!st) return;
    if (!st.ended && Date.now() < st.made + LIFE_MS - 1000) {
      await this.ctx.storage.setAlarm(st.made + LIFE_MS);
      return;
    }
    for (const ws of this.ctx.getWebSockets()) {
      try { ws.send(JSON.stringify({ t: 'end' })); ws.close(1000, 'Lesson over'); } catch { /* gone */ }
    }
    this.st = null;
    await this.ctx.storage.deleteAll();
  }
}
