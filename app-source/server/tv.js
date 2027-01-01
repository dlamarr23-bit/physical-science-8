// Class TV (Donny, 2027-01-01): the slideshow on his classroom TV. Before, he copied slides between six Google slideshows every day.
//
//   /class-tv   his planner (teacher only): the week, the slide editor, new slides, importing. Draws and saves with assets/class-tv.js.
//   /tv         what the TV itself shows. No sign-in: the TV has its own device. It is on no menu, and search engines skip it.
//   assets/tv/  library.json + m/ + fonts/ = the slides from his six slideshows, in pieces he can change; draw.js draws a slide, plan.js says what
//               shows on a day, pptx.js reads a PowerPoint file, tv.js is the TV's page. No photo of a student may ever go in there (ten old jokes had one).
//   GET  /api/tv        anyone (the TV): { rev, items }, everything he changed (slides, weeks, settings)
//   GET  /api/tv/ws     a WebSocket: his planner when signed in with the teacher password, a TV when not (or with ?tv)
//   PUT  /api/tv/<key>  teacher: { val, base, force } -> { v }, or 409 with the newer one. key = set, w-<a Monday>, s-<a slide>
// It is all kept in one Durable Object of the game server ('tv:all', game-server/src/tv.js), which sends each change to the TV at once.
const KEY = /^(?:set|w-\d{4}-\d\d-\d\d|s-[a-z][a-z0-9]{0,23})$/, PIC = /^(?:h:[0-9a-f]{10}|\/api\/images\/[0-9a-f]{64}|\/assets\/[\w/.-]{1,120})$/;
const ask = (env, body) => env.LIVE.get(env.LIVE.idFromName('tv:all')).fetch('https://live/tv', { method: 'POST', body: JSON.stringify(body) });

// A picture on a slide is always one of this site's own.
export function tvPics(v, deep = 0) {
  if (!v || typeof v !== 'object') return true;
  if (deep > 12) return false;
  if (typeof v.m === 'string' && v.m && !PIC.test(v.m)) return false;
  return Object.values(v).every((x) => tvPics(x, deep + 1));
}
export async function tvOpen(request, env, b) {   // before the sign-in check
  if (!env.LIVE) return json({ error: 'The live server is not switched on yet.' }, 503);
  if (!b) { const r = await ask(env, { op: 'all' }); return json(await r.json()); }
  if (request.headers.get('Upgrade') !== 'websocket') return json({ error: 'Not found.' }, 404);
  const headers = new Headers(request.headers);
  headers.set('X-TV-Role', !new URL(request.url).searchParams.has('tv') && await isEditor(request, env) ? 'host' : 'tv');   // ?tv: the TV itself, also when its browser is signed in
  return env.LIVE.get(env.LIVE.idFromName('tv:all')).fetch(new Request('https://live/tv/ws', { headers }));
}
export async function tvPut(request, env, key) {
  if (!env.LIVE) return json({ error: 'The live server is not switched on yet.' }, 503);
  if (!KEY.test(key)) return json({ error: 'Not found.' }, 404);
  const buf = await readLimited(request, 1500000); let d = null;
  try { d = buf && JSON.parse(new TextDecoder().decode(buf)); } catch { d = null; }
  if (!d) return json({ error: buf ? 'That could not be read.' : 'That slide is too big to save.' }, buf ? 400 : 413);
  if (d.val !== null && d.val !== 0 && (typeof d.val !== 'object' || Array.isArray(d.val) || !tvPics(d.val))) return json({ error: 'A picture on that slide is not on this site. Add it again with Upload.' }, 400);
  const r = await ask(env, { op: 'put', key, val: d.val, base: Number(d.base) || 0, force: d.force === true });
  const out = await r.json();
  return json(r.status === 413 ? { error: 'That slide is too big to save.' } : out, r.status);
}
