// The screens that pop up after a student turns something in (Donny, 2026-12-31: "I would like to automate this process where one of these pops up
// automatically if their score meets the criteria"; before, he sent each one by hand with GoGuardian).
//
// He keeps them on the site's /screens page (teacher only): the pictures, the score ranges, and which assignment types each picture is for.
//   GET  /api/screens           teacher: { cfg, saved, start } (start = the 44 he began with, for the pictures he deleted)
//   PUT  /api/screens           teacher: the whole list each time, like the Extra Credit books (base = the saved time it started from, 409, force)
//   GET  /api/screens/earlier   teacher: the list as it was before today's first save
//   POST /api/screens/pick      a student's page, right after turning in: { k, a, t, p, w, f } -> { s: the picture, ec, again } or { none }
//                              (the teacher's own preview sends pv: 1 and no k: one is picked, nothing is remembered)
// KV `screens` holds the list. Who has seen what is NOT in KV (1,000 writes a day for the whole site): it is in one Durable Object of the game server
// ('scr:all', game-server/src/screens.js), which also picks. k is a code only Google can make for a student (scScrKey in class-tools): no name or email
// comes here. Nothing here is ever needed to see a score: when it doesn't answer, the student simply goes to the results.
export const TYPES = ['test', 'practice', 'classwork', 'escape', 'video'];
const PRAISE = 'goat,fire,park,dino,trex,eggs,elephant,bueno,breaking,great,otter,seal,turtle,leaf,boa,whale,soda,cookin,quality,stuff,fore,grayt,ewe,head,welldone,thumbs,flow,lockin'.split(',');
const NAMES = { flow: 'Flow State', hundred: '100% Well Done', breaking: 'Breaking News', bueno: 'Bueno', dino: 'Dino-mite', eggs: 'Eggs-cellent', elephant: 'Ele-phantastic', fire: 'That Test Score Is Fire', fix: 'Fix That Grade',
  goat: 'GOAT', fore: 'Good Fore You', stuff: 'Good Stuff', grayt: 'Grayt Job', improve: 'Huge Improvement', cow: 'Holy Cow', hoop: 'Hoop-Fully', cee: 'I Can "C" That You Tried', ewe: 'I\'m Proud of Ewe', koala: 'Koalaty Answers',
  lockin: 'Way to Lock In', cookin: 'Now You\'re Cookin', otter: 'Otter Feel Proud', pullup: 'Pull-Up Your Grade', purr: 'Purr-fect Score', quality: 'Quality Content', seal: 'Seal of Approval', soda: 'Soda Lighted', stepup: 'Way to Step It Up',
  trex: 'T-Rex-cellent', taco: 'Taco Bout a Great Job', testing: 'Testing (quiet, please)', thumbs: 'Thumbs Up', turtle: 'Turtle-ly Awesome', leaf: 'Unbe-Leaf-able', bee: 'Un"B"lievable Effort', boa: 'Un-Boa-lievable', head: 'Way to Use Your Head',
  welldone: 'Well Done', whale: 'Really Whale', agreat: 'You Did "A" Great Job', great: 'You Did a Great Job', everything: 'You Got Everything Right', park: 'Out of the Park', tried: 'I Can "C" You Tried' };
// Said about a test, or about a grade that Classwork lets them fix on the spot: these start with Tests (and Practice tests) only
const FOR = { fire: ['test'], fix: ['test'], testing: ['test'] };
for (const k of ['hoop', 'cee', 'tried', 'improve', 'stepup', 'pullup']) FOR[k] = ['test', 'practice'];

export function startScreens() {
  return {
    v: 1,
    lib: Object.fromEntries(Object.entries(NAMES).map(([k, n]) => [k, { n, src: '/assets/screens/' + k + (k === 'testing' ? '.webp' : '.mp4'), still: '/assets/screens/' + k + '.webp', for: FOR[k] || TYPES.slice() }])),
    rs: [
      { id: 1, lo: 100, hi: 100, ec: 0, s: ['hundred', 'everything', 'purr'] },
      { id: 2, lo: 90, hi: 99, ec: 0, s: ['agreat', 'cow', 'koala', ...PRAISE] },
      { id: 3, lo: 80, hi: 89, ec: 0, s: ['bee', 'taco', ...PRAISE] },
      { id: 4, lo: 70, hi: 79, ec: 0, s: ['cee', 'tried'] },
      { id: 5, lo: 0, hi: 69, ec: 1, s: ['fix', 'hoop'] }
    ],
    imp: { on: 1, up: 10, min: 70, s: ['improve', 'stepup', 'pullup'] },
    on: { test: 1, practice: 1, classwork: 1, escape: 1, video: 1 },
    n: 100
  };
}

// Only the parts that are used, each in its limits. A picture is one of this site's own, or a published Google Slide.
const OWN = /^(?:\/assets\/screens\/[a-z0-9-]{1,40}\.(?:mp4|webp)|\/api\/images\/[0-9a-f]{64})$/, SLIDE = /^https:\/\/docs\.google\.com\/presentation\/d\/e\/[\w-]{20,200}\/embed$/, KEY = /^[a-z0-9]{1,24}$/;
export function cleanScreens(c) {
  if (!c || typeof c !== 'object' || !c.lib || typeof c.lib !== 'object' || !Array.isArray(c.rs) || !c.rs.length) return null;
  const whole = (v, lo, hi, d) => { const n = Math.round(Number(v)); return Number.isFinite(n) ? Math.max(lo, Math.min(hi, n)) : d; };
  const lib = {};
  for (const [k, x] of Object.entries(c.lib).slice(0, 500)) {
    if (!KEY.test(k) || !x || !(OWN.test(x.src) || SLIDE.test(x.src))) continue;
    const o = { n: String(x.n || '').replace(/\s+/g, ' ').trim().slice(0, 60) || 'Screen', src: x.src, for: TYPES.filter((t) => Array.isArray(x.for) && x.for.includes(t)) };
    if (OWN.test(x.still) && !/\.mp4$/.test(x.still)) o.still = x.still;
    lib[k] = o;
  }
  const keys = (s) => [...new Set(Array.isArray(s) ? s : [])].filter((k) => typeof k === 'string' && Object.hasOwn(lib, k));
  const rs = [], ids = new Set();
  let n = whole(c.n, 100, 1e9, 100);
  for (const r of c.rs.slice(0, 101).filter((x) => x && typeof x === 'object').sort((a, b) => b.lo - a.lo)) {
    const lo = whole(r.lo, 0, 100, -1), hi = whole(r.hi, 0, 100, -1);
    if (lo < 0 || hi < lo || rs.some((o) => lo <= o.hi && hi >= o.lo)) return null;   // two ranges for one score: refused, not guessed
    let id = whole(r.id, 1, 1e9, 0);
    if (!id || ids.has(id)) id = ++n;
    ids.add(id);
    rs.push({ id, lo, hi, ec: r.ec ? 1 : 0, s: keys(r.s) });
  }
  const i = c.imp || {}, on = c.on || {};
  return { v: 1, lib, rs, imp: { on: i.on ? 1 : 0, up: whole(i.up, 1, 100, 10), min: whole(i.min, 0, 100, 70), s: keys(i.s) }, on: Object.fromEntries(TYPES.map((t) => [t, on[t] ? 1 : 0])), n: Math.max(n, ...ids) + 1 };
}

const say = (o, status = 200) => new Response(JSON.stringify(o), { status, headers: { 'content-type': 'application/json; charset=utf-8', 'cache-control': 'no-store' } });
const day = (t) => new Date(t - 8 * 3600e3).toISOString().slice(0, 10);   // a California day, near enough

// The teacher's side (worker.js has checked the password)
export async function screensApi(request, env, b) {
  const kv = env.FLASHCARDS;
  if (request.method === 'GET') {
    const kept = await kv.get(b === 'earlier' ? 'screens-earlier' : 'screens', 'json');
    return say({ cfg: kept ? kept.cfg : b ? null : startScreens(), saved: kept ? kept.saved : 0, start: b ? undefined : startScreens() });
  }
  if (request.method !== 'PUT' || b) return say({ error: 'Not found.' }, 404);
  const raw = await request.text();
  if (raw.length > 400000) return say({ error: 'The list is too big to save.' }, 413);
  let body = null;
  try { body = JSON.parse(raw); } catch { /* said below */ }
  const cfg = cleanScreens(body && body.cfg);
  if (!cfg) return say({ error: 'The screens could not be saved. Reload the page and try again.' }, 400);
  const now = await kv.get('screens', 'json');
  if (now && now.saved !== body.base && !body.force) return say({ error: 'The screens were changed on another device.' }, 409);
  const saved = Date.now();
  if (now ? day(now.saved) !== day(saved) : true) await kv.put('screens-earlier', JSON.stringify(now || { cfg: startScreens(), saved: 0 }));
  await kv.put('screens', JSON.stringify({ cfg, saved }));
  return say({ ok: true, saved });
}

// A student's page. The game server's room picks and remembers; this only hands it the list.
export async function screensPick(request, env) {
  if (!env.LIVE) return say({ none: true });
  const raw = await request.text();
  if (raw.length > 1000) return say({ none: true }, 413);
  let r = null;
  try { r = JSON.parse(raw); } catch { return say({ none: true }, 400); }
  if (!r || (r.pv !== 1 && !/^[0-9a-f]{40}$/.test(r.k)) || !/^[a-z0-9]{1,24}(?:#\d{1,3})?$/.test(r.a) || !TYPES.includes(r.t) || !(r.w === 1 || (Number.isInteger(r.p) && r.p >= 0 && r.p <= 100))) return say({ none: true }, 400);
  const kept = env.FLASHCARDS ? await env.FLASHCARDS.get('screens', { type: 'json', cacheTtl: 60 }) : null, cfg = kept ? kept.cfg : startScreens();
  const res = await env.LIVE.get(env.LIVE.idFromName('scr:all'), { locationHint: 'wnam' })
    .fetch('https://live/screens', { method: 'POST', body: JSON.stringify({ r: { k: r.pv ? '' : r.k, a: r.a, t: r.t, p: r.p, w: r.w ? 1 : 0, f: r.f ? 1 : 0 }, cfg }) });
  return say(res.ok ? await res.json() : { none: true });
}
