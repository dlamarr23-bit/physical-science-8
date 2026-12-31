// The start screen of an assignment, kept here so students see it at once (Donny, 2026-12-31: "try to speed up opening of assignment").
//
// The assignments program (/pass/test/) runs on Google, which needs 3 to 5 seconds to open one. The words on its start screen are the same for everybody:
// the title, the directions, the picture, how many questions and points. GET /api/cover/<id> gives the copy kept here, and the page draws it while Google
// is still working. What Google says then takes its place.
//   Google is asked with no sign-in ({ action: 'cover', id }, SelfCheckCover.gs in class-tools), so it only ever tells what anybody may read: never a
// question, an answer, a name or a class. { none: true } = no cover (a Test, a game, a video, closed work): the page waits for Google as before.
//   KV `cover:<id>` = { at, c }. Older than FRESH_MS = Google is asked again behind the answer, at most once in ASK_SECS in one place; a page never waits for that.
const GOOGLE = 'https://script.google.com/macros/s/AKfycbzZoYmGMZj8R0lxgKIRu7s6ZRm6HwIEyBooypwKMv2fWu5RMAECRm5Xyqj544X2Xpg3gQ/exec';
const ID = /^[a-z0-9]{8}$/, FRESH_MS = 5 * 60 * 1000, ASK_SECS = 240, KEEP_SECS = 60 * 24 * 60 * 60, WRITE_MS = 7 * 24 * 60 * 60 * 1000, MAX = 12000;

const say = (o, status = 200) => new Response(JSON.stringify(o), { status, headers: { 'content-type': 'application/json; charset=utf-8', 'cache-control': 'no-store' } });
// Only what the page draws, whatever Google sends
export function clean(c) {
  if (!c || c.none || !c.title || !c.test) return { none: true };
  const s = (v, n) => String(v == null ? '' : v).slice(0, n), num = (v) => Math.max(0, Number(v) || 0), t = c.test;
  return { title: s(c.title, 200), points: num(c.points), due: !!c.due, intro: s(c.intro, 6000), styles: c.styles !== false,
    test: { label: 'Classwork', type: s(t.type, 30), count: num(t.count), minutes: 0, attempts: num(t.attempts) || 1, tools: (Array.isArray(t.tools) ? t.tools : []).slice(0, 20).map((x) => s(x, 40)),
      calc: s(t.calc, 30), reference: t.reference ? 'y' : '', picture: /^(https:\/\/|\/[^/])/.test(String(t.picture)) ? s(t.picture, 500) : '', leave: s(t.leave, 20), leaveMax: num(t.leaveMax), noBack: !!t.noBack } };
}

export async function coverApi(request, env, ctx, url, id) {
  if (request.method !== 'GET' || !ID.test(id)) return say({ error: 'Not found.' }, 404);
  if (!env.FLASHCARDS) return say({ none: true });
  let had = null;
  try { had = await env.FLASHCARDS.get('cover:' + id, 'json'); } catch (e) { /* asked again */ }
  if (!had || Date.now() - had.at > FRESH_MS) ctx.waitUntil(renew(env, url.origin, id, had).catch(() => {}));
  return say(had && had.c || { none: true });
}

// THE ARTICLE beside the questions (Donny, 2026-12-31: "the article is loading extremely slow"). GET /api/article/<id>/<code>. The code is 20 random characters that
// only come with the questions, and a new one is made whenever the article changes: so a copy is right for good, and nobody without the code gets one.
//   KV `article:<id>:<code>`, and in front of it the copy in Cloudflare's own cache nearby. Not here = Google is asked while the page waits ({ action: 'articleCopy', id, v },
// SelfCheckArticle.gs, Classwork only), once for each version. 404 = the page asks Google itself, as it always did.
const CODE = /^[0-9a-f]{20}$/, NEAR_SECS = 24 * 60 * 60, ARTICLE_MAX = 1400000;
export async function articleApi(request, env, ctx, url, id, v) {
  if (request.method !== 'GET' || !ID.test(id) || !CODE.test(v)) return say({ error: 'Not found.' }, 404);
  const near = caches.default, key = new Request(url.origin + '/__article/' + id + '/' + v), kv = 'article:' + id + ':' + v;
  const out = (body) => new Response(body, { headers: { 'content-type': 'application/json; charset=utf-8', 'cache-control': 'private, max-age=604800, immutable', 'x-robots-tag': 'noindex' } });
  const keepNear = (body) => ctx.waitUntil(near.put(key, new Response(body, { headers: { 'cache-control': 'public, max-age=' + NEAR_SECS } })).catch(() => {}));
  const hit = await near.match(key);
  if (hit) return out(await hit.text());
  let body = null;
  try { body = env.FLASHCARDS ? await env.FLASHCARDS.get(kv) : null; } catch (e) { /* asked again */ }
  if (body) { keepNear(body); return out(body); }
  let r = null;
  try {
    const res = await fetch(env.COVER_FROM || GOOGLE, { method: 'POST', headers: { 'content-type': 'text/plain;charset=utf-8' }, body: JSON.stringify({ action: 'articleCopy', id, v }), redirect: 'follow' });
    r = res.ok ? JSON.parse(await res.text()) : null;
  } catch (e) { r = null; }
  if (!r || !r.ok || r.v !== v || typeof r.html !== 'string' || !r.html || r.html.length > ARTICLE_MAX) return say({ none: true }, 404);
  body = JSON.stringify({ v, html: r.html });
  keepNear(body);
  if (env.FLASHCARDS) ctx.waitUntil(env.FLASHCARDS.put(kv, body, { expirationTtl: KEEP_SECS }).catch(() => {}));
  return out(body);
}

async function renew(env, origin, id, had) {
  const cache = caches.default, key = new Request(origin + '/__cover/' + id);
  if (await cache.match(key)) return;
  await cache.put(key, new Response('1', { headers: { 'cache-control': 'public, max-age=' + ASK_SECS } }));
  const res = await fetch(env.COVER_FROM || GOOGLE, { method: 'POST', headers: { 'content-type': 'text/plain;charset=utf-8' }, body: JSON.stringify({ action: 'cover', id }), redirect: 'follow' });
  if (!res.ok) return;
  let c = null;
  try { c = JSON.parse(await res.text()); } catch (e) { return; }
  if (!c || c.error) return;
  c = clean(c);
  if (JSON.stringify(c).length > MAX) c = { none: true };
  // Written only when it changed, or once a week so it doesn't run out: a free account has 1,000 writes a day for the whole site
  if (!had && c.none) return;
  if (had && JSON.stringify(had.c) === JSON.stringify(c) && Date.now() - had.at < WRITE_MS) return;
  await env.FLASHCARDS.put('cover:' + id, JSON.stringify({ at: Date.now(), c }), { expirationTtl: KEEP_SECS });
}
