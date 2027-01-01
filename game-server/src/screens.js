// Which screen pops up after a student turns something in, and which ones that student has seen (Donny, 2026-12-31).
//
// The site's server (app-source/server/screens.js says the whole story) asks one Durable Object, 'scr:all', with the teacher's list and:
//   r.k  the student (a code only Google can make; no name)   r.a  the assignment, with #2 for a second attempt   r.t  its type   r.p  the percent
//   r.w  1 = turned in, but the score doesn't show yet        r.f  1 = just turned in (0 = opened again)
// One entry for each student, 'scr:<k>' = { s: { <screen>: 1 } seen, x: the last one, l: { <type>: { a, p, b } } the last percent and the one before it,
//   d: { <assignment>: { r: the range, k: the screen, p } or { w: 1 } } }.
// The rules: nobody gets a screen twice until every other one in that range is used up; the same work never pops up twice, unless fixing it moved the
// score to another range; work that was turned in before there were screens stays quiet when it is opened again.
const KEEP = 150;

// Pure, so it can be checked without a server: changes me, gives back what the page needs. rnd() is 0 to 1.
export function pick(cfg, me, r, rnd = Math.random) {
  me.s = me.s || {}; me.l = me.l || {}; me.d = me.d || {};
  const had = me.d[r.a];
  if (r.w) { if (!had && r.f) { me.d[r.a] = { w: 1 }; return { none: true, keep: true }; } return { none: true }; }
  if (!had && !r.f) return { none: true };
  const ends = had && !had.w ? (had.p === r.p ? 'same' : '') : '';
  const give = (k, ec, again) => (k && cfg.lib[k] ? { s: { n: cfg.lib[k].n, src: cfg.lib[k].src, still: cfg.lib[k].still || '' }, ec: ec ? 1 : 0, again } : { none: true });
  const range = cfg.rs.find((x) => r.p >= x.lo && r.p <= x.hi);
  if (ends === 'same') return give(had.k, range && range.ec, 1);
  // the last percent on this type, before this assignment
  const l = me.l[r.t], before = !l ? null : l.a === r.a ? l.b : l.p;
  me.l[r.t] = { a: r.a, p: r.p, b: before };
  const mine = (s) => s.filter((k) => cfg.lib[k] && cfg.lib[k].for.includes(r.t));
  const up = cfg.imp.on && r.p < 100 && before != null && r.p - before >= cfg.imp.up && r.p >= cfg.imp.min ? mine(cfg.imp.s) : [];
  const pool = !cfg.on[r.t] ? [] : up.length ? up : range ? mine(range.s) : [], id = up.length ? 'imp' : range ? range.id : 0;
  if (had && !had.w && had.r === id) { had.p = r.p; return { ...give(had.k, range && range.ec, 1), keep: true }; }
  let left = pool.filter((k) => !me.s[k]);
  if (!left.length && pool.length) {
    for (const k of pool) delete me.s[k];
    left = pool.filter((k) => k !== me.x || pool.length === 1);
  }
  const k = left[Math.min(left.length - 1, Math.floor(rnd() * left.length))] || '';
  if (k) { me.s[k] = 1; me.x = k; }
  delete me.d[r.a];
  me.d[r.a] = { r: id, k, p: r.p };
  const all = Object.keys(me.d);
  for (const a of all.slice(0, Math.max(0, all.length - KEEP))) delete me.d[a];
  for (const s of Object.keys(me.s)) if (!cfg.lib[s]) delete me.s[s];   // a screen he deleted
  return { ...give(k, range && range.ec, 0), keep: true };
}

export class ScreenRoom {
  constructor(game) { this.ctx = game.ctx; this.line = Promise.resolve(); }
  async fetch(request) {
    const { r, cfg } = await request.json(), at = 'scr:' + r.k;
    if (!r.k) { const out = pick(cfg, {}, r); delete out.keep; return Response.json(out); }   // the teacher's preview
    // one at a time, so the same turn-in asked twice at once is one screen
    const turn = this.line.then(async () => {
      const me = (await this.ctx.storage.get(at)) || {}, out = pick(cfg, me, r);
      if (out.keep) await this.ctx.storage.put(at, me);
      delete out.keep;
      return out;
    });
    this.line = turn.catch(() => {});
    return Response.json(await turn);
  }
}
