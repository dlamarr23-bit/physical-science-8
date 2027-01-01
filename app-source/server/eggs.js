// The Easter eggs (Donny, 2026-12-31): moving pictures hidden behind spots on the site's pages. Design: the mockup he approved
// ("Easter egg ideas (2026.12.31)" on his Desktop).
//
// He keeps them on the site's /easter-eggs page (teacher only) and hides them right on a page (assets/eggs-hide.js).
//   GET  /api/eggs           anyone: only what the pages need (the eggs that are turned on and hidden somewhere, and their spots)
//   GET  /api/eggs/all       teacher: { cfg, saved }
//   GET  /api/eggs/earlier   teacher: the list as it was before today's first save
//   PUT  /api/eggs           teacher: the whole list each time, like the screens (base = the saved time it started from, 409, force)
// KV `easter-eggs` holds { cfg, saved }.
//   cfg.lib[key] = { n: name, src, still, r: width / height, on, hot: [{x, y, w, h, to}] }   (x y w h in percent of the picture)
//                  or { n, go, on } for an egg that only opens a page
//   cfg.spots    = [{ id, k: egg, p: page, sub: month of the calendar, a: the thing it sits on, x, y, w, h (percent of that thing), at: where, in words }]
// `a` is found by assets/eggs.js: a CSS path, or on the calendar ev:<event id>, day:<MM-DD>, num:<MM-DD> (so an egg moves with its event,
// and comes back every year).
const NAMES = { 'rock-on': 'Rock On', cake: 'Cake', 'neon-cheer': 'Neon Cheer', confetti: 'Confetti', 'shooting-stars': 'Shooting Stars', 'thumbs-up': 'Big Thumbs Up', 'high-five': 'High Five', 'aww-yeahh': 'Aww Yeahh',
  'super-awesome': 'Super Awesome', 'music-time': 'Music Time', 'laser-lights': 'Laser Lights', woohoo: 'WooHoo', party: 'Party', impressive: 'Impressive', 'flaming-pumpkins': 'Flaming Pumpkins',
  gingerbread: 'Gingerbread House', 'not-an-egg': 'This Is NOT an Easter Egg', 'fix-that-grade': 'Fix That Grade', 'check-classroom': 'Check Google Classroom' };
const TALL = ['not-an-egg', 'check-classroom'];

export function startEggs() {
  const lib = Object.fromEntries(Object.entries(NAMES).map(([k, n]) => [k, { n, src: '/assets/eggs/' + k + '.svg', still: '/assets/eggs/' + k + '.webp', r: TALL.includes(k) ? 1.778 : 2, on: 1, hot: [] }]));
  lib['fix-that-grade'].hot = [{ x: 0.5, y: 87, w: 99, h: 11.5, to: '/extra-credit' }];
  lib['check-classroom'].hot = [{ x: 50, y: 24, w: 49, h: 75, to: 'https://classroom.google.com/' }];
  return { v: 1, n: 100, lib, spots: [
    { id: 1, k: 'high-five', p: '/calendar', sub: 'cover', a: '.cal-cover svg', x: 79.6, y: 51.2, w: 4.4, h: 8.2, at: 'The cover, your eye' },
    { id: 2, k: 'shooting-stars', p: '/calendar', sub: 'aug', a: 'ev:s3', x: 39.5, y: 11, w: 15.5, h: 29, at: 'Lab Safety Test, the cap logo' },
    { id: 3, k: 'not-an-egg', p: '/calendar', sub: 'aug', a: 'ev:s5', x: 0, y: 0, w: 100, h: 100, at: 'Frame of Reference Quiz, the whole picture' },
    { id: 4, k: 'flaming-pumpkins', p: '/calendar', sub: 'oct', a: 'last:s24', x: 0, y: 0, w: 100, h: 100, at: 'Costume Contest, the last pumpkin' },
    { id: 5, k: 'gingerbread', p: '/calendar', sub: 'dec', a: 'num:12-25', x: 0, y: 0, w: 100, h: 100, at: 'December 25, the number' }
  ] };
}

const PIC = /^(?:\/assets\/(?:eggs|screens)\/[a-z0-9-]{1,40}\.(?:svg|mp4|webp)|\/api\/images\/[0-9a-f]{64})$/, SLIDE = /^https:\/\/docs\.google\.com\/presentation\/d\/e\/[\w-]{20,200}\/embed$/;
const KEY = /^[a-z0-9-]{1,40}$/, PAGE = /^\/[a-z0-9/_-]{0,120}$/i, SITE = /^\/(?!\/)[\w/.?=&#-]{0,200}$/, WEB = /^https?:\/\/[^\s"'<>\\]{3,1500}$/i;
const own = (o, k) => Object.prototype.hasOwnProperty.call(o, k);
export function cleanEggs(c) {
  if (!c || typeof c !== 'object' || !c.lib || typeof c.lib !== 'object' || !Array.isArray(c.spots)) return null;
  const num = (v, lo, hi, d) => { const n = Number(v); return v !== null && v !== '' && Number.isFinite(n) ? Math.round(Math.max(lo, Math.min(hi, n)) * 100) / 100 : d; };
  const words = (v, max) => String(v || '').replace(/\s+/g, ' ').trim().slice(0, max);
  const place = (v) => typeof v === 'string' && (SITE.test(v) || WEB.test(v));
  const entries = Object.entries(c.lib).filter(([k, x]) => KEY.test(k) && x && typeof x === 'object').slice(0, 400), lib = {};
  for (const [k, x] of entries) {
    const o = { n: words(x.n, 60) || 'Easter egg' };
    if (typeof x.src === 'string' && (PIC.test(x.src) || SLIDE.test(x.src))) {
      o.src = x.src; o.r = num(x.r, 0.3, 4, 2);
      if (PIC.test(x.still) && !/\.mp4$/.test(x.still)) o.still = x.still;
      o.hot = (Array.isArray(x.hot) ? x.hot : []).slice(0, 12).filter((h) => h && (place(h.to) || (/^egg:/.test(h.to) && own(c.lib, h.to.slice(4)))))
        .map((h) => ({ x: num(h.x, 0, 100, 0), y: num(h.y, 0, 100, 0), w: num(h.w, 1, 100, 10), h: num(h.h, 1, 100, 10), to: h.to }));
    } else if (place(x.go)) o.go = x.go;
    else continue;
    o.on = x.on ? 1 : 0;
    lib[k] = o;
  }
  // a button to an egg that was deleted goes with it
  for (const o of Object.values(lib)) if (o.hot) o.hot = o.hot.filter((h) => !/^egg:/.test(h.to) || own(lib, h.to.slice(4)));
  let n = num(c.n, 100, 1e9, 100);
  const ids = new Set(), spots = [];
  for (const s of c.spots.slice(0, 1000)) {
    if (!s || !own(lib, s.k) || !PAGE.test(s.p) || typeof s.a !== 'string' || !s.a || s.a.length > 500 || /[<\\{}]/.test(s.a)) continue;
    let id = Math.round(num(s.id, 1, 1e9, 0));
    if (!id || ids.has(id)) id = ++n;
    ids.add(id);
    const o = { id, k: s.k, p: s.p, a: s.a, x: num(s.x, -5000, 5000, 0), y: num(s.y, -5000, 5000, 0), w: num(s.w, 0.1, 5000, 10), h: num(s.h, 0.1, 5000, 10), at: words(s.at, 110) };
    if (s.pt) o.pt = words(s.pt, 80);
    if (/^[a-z]{2,8}$/.test(s.sub || '')) o.sub = s.sub;
    spots.push(o);
  }
  return { v: 1, n: Math.max(n, ...ids) + 1, lib, spots };
}

// What a student's page gets
export function publicEggs(cfg) {
  const spots = cfg.spots.filter((s) => cfg.lib[s.k] && cfg.lib[s.k].on), lib = {};
  const take = (k) => { const e = cfg.lib[k]; if (!e || !e.on || lib[k]) return; const { n, on, ...rest } = e; lib[k] = rest; (e.hot || []).forEach((h) => /^egg:/.test(h.to) && take(h.to.slice(4))); };
  spots.forEach((s) => take(s.k));
  return { lib, spots: spots.map(({ at, pt, ...s }) => s) };
}

const say = (o, status = 200, cache = 'no-store') => new Response(JSON.stringify(o), { status, headers: { 'content-type': 'application/json; charset=utf-8', 'cache-control': cache } });
const day = (t) => new Date(t - 8 * 3600e3).toISOString().slice(0, 10);   // a California day, near enough

export async function eggsForPages(env) {
  const kept = env.FLASHCARDS ? await env.FLASHCARDS.get('easter-eggs', 'json') : null;
  return say(publicEggs(kept ? kept.cfg : startEggs()), 200, 'public, max-age=120');
}

// The teacher's side (worker.js has checked the password)
export async function eggsApi(request, env, b) {
  const kv = env.FLASHCARDS;
  if (request.method === 'GET') {
    const kept = await kv.get(b === 'earlier' ? 'easter-eggs-earlier' : 'easter-eggs', 'json');
    return say({ cfg: kept ? kept.cfg : b === 'earlier' ? null : startEggs(), saved: kept ? kept.saved : 0 });
  }
  if (request.method !== 'PUT' || b) return say({ error: 'Not found.' }, 404);
  const raw = await request.text();
  if (raw.length > 800000) return say({ error: 'The list is too big to save.' }, 413);
  let body = null;
  try { body = JSON.parse(raw); } catch { /* said below */ }
  const cfg = cleanEggs(body && body.cfg);
  if (!cfg) return say({ error: 'The Easter eggs could not be saved. Reload the page and try again.' }, 400);
  const now = await kv.get('easter-eggs', 'json');
  if (now && now.saved !== body.base && !body.force) return say({ error: 'The Easter eggs were changed on another device.' }, 409);
  const saved = Date.now();
  if (now ? day(now.saved) !== day(saved) : true) await kv.put('easter-eggs-earlier', JSON.stringify(now || { cfg: startEggs(), saved: 0 }));
  await kv.put('easter-eggs', JSON.stringify({ cfg, saved }));
  return say({ ok: true, saved, cfg });
}
