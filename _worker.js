// Built by app-source/build.mjs from app-source/server/pass-preview.js, cover.js, screens.js, eggs.js, tv.js, agenda.js and worker.js. Edit those, not this.

const { passPreview, testPreview } = (() => {
/* LINK PREVIEWS for Class Pass student links (Donny, 2026-11-13). Moved here from functions/pass/index.js on 2026-11-19, when
   the vocabulary site moved into this one: a site with a _worker.js runs no functions/ folder, so build.mjs puts this file
   in front of server/worker.js in /_worker.js, which sends /pass/ here (passPreview).
   Every student link is /pass/?app=<deployment ID>, the same page for every assignment, so the picture Google Classroom
   shows next to a link can't be written into pass/index.html. This Pages Function adds it on the way out:
   og:image (one of /assets/previews/<type>.jpg), og:title and the <title>, then serves the page as before.

   Tests have their own page (/pass/test/): testPreview below, 2026-12-23. Six more types and their pictures came then too
   (test, classwork, brainpop, live-lesson, game, other: drawn by app-source/type-pictures/build.mjs).

   Which picture: ?kind=sim on the link wins (sim, lab, reading, practice-set, self-check, review-game, escape-room,
   video-check, and those six). Otherwise the sheet is asked (classPass, the same question the page asks) and its title decides when it
   starts with a type ("Sim: Sled Collisions"), else the sheet's code kind (friction-sim-lab = Sim, ...). Self-Check otherwise.
   The answer is kept in Cloudflare's cache for 30 days, so the sheet is asked about once per assignment.
   Students never wait long for this: a link preview fetcher waits up to 8 s for the sheet, a person at most 1.5 s, and
   the page opens with the Self-Check picture if the sheet is slower (the answer is still saved for next time). */

const TYPES = ["sim", "lab", "reading", "practice-set", "self-check", "review-game", "escape-room", "video-check",
  "test", "classwork", "live-lesson", "brainpop", "game", "other"];
const WORDS = {
  "sim": "sim", "simulation": "sim", "lab": "lab", "reading": "reading", "article": "reading",
  "practice set": "practice-set", "practice": "practice-set", "self-check": "self-check", "self check": "self-check",
  "review game": "review-game", "review": "review-game", "game": "game",
  "escape room": "escape-room", "escape": "escape-room", "video check": "video-check", "video": "video-check",
  "test": "test", "quiz": "test", "classwork": "classwork", "live lesson": "live-lesson", "ll": "live-lesson", "brainpop": "brainpop", "brain pop": "brainpop",
};
const BY_CODE = {
  "friction-sim-lab": "sim", "friction-speed-lab": "lab", "friction-article": "reading", "reading-activity": "reading",
  "review-game": "review-game", "net-force-escape-room": "escape-room", "video-check": "video-check", "live-lesson": "live-lesson",
  "auto-grading-activity": "self-check",
};
const NAMES = {
  "sim": "Sim", "lab": "Lab", "reading": "Reading", "practice-set": "Practice Set", "self-check": "Self-Check",
  "review-game": "Review Game", "escape-room": "Escape Room", "video-check": "Video Check",
  "test": "Assessment", "classwork": "Classwork", "live-lesson": "Live Lesson", "brainpop": "BrainPOP", "game": "Game", "other": "Assignment",
};
// Link preview programs. Google's (Classroom's thumbnails included) say "Google" or "HeadlessChrome"; a student's Chrome or
// Chromebook never does.
const BOT = /google|headless|bot\b|bot\/|crawl|spider|preview|facebookexternalhit|slack|discord|embed|whatsapp|skype|teams/i;
const CACHE_DAYS = 30;

function typeOf(word) {
  const w = String(word || "").trim().toLowerCase().replace(/[_]+/g, " ");
  if (TYPES.includes(w.replace(/ /g, "-"))) return w.replace(/ /g, "-");
  return WORDS[w] || "";
}
function fromSheet(info) {
  // a colon, bar, dash or long dash after the type (the long dashes written as codes)
  const m = /^\s*([A-Za-z][A-Za-z -]{1,18}?)\s*[:|\u2013\u2014-]\s+/.exec(String(info.title || ""));
  return (m && typeOf(m[1])) || BY_CODE[String(info.kind || "")] || "";
}
function esc(s) {
  return String(s).replace(/&/g, "&amp;").replace(/"/g, "&quot;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
}

/** {title, kind} from the sheet, from the cache when it's there; null when the sheet doesn't answer. */
async function askSheet(app, origin, ctx) {
  const key = new Request(origin + "/__preview/" + app);
  const cache = caches.default;
  const hit = await cache.match(key);
  if (hit) return { cached: true, info: await hit.json() };
  const work = (async () => {
    const r = await fetch("https://script.google.com/macros/s/" + app + "/exec", {
      method: "POST", headers: { "Content-Type": "text/plain;charset=utf-8" },
      body: JSON.stringify({ fn: "classPass", args: [] }), redirect: "follow",
    });
    if (!r.ok) return null;
    let out = null;
    try { out = JSON.parse(await r.text()); } catch (e) { return null; }
    if (!out || !out.ok || !out.result) return null;
    const info = { title: String(out.result.title || "").slice(0, 200), kind: String(out.result.kind || "").slice(0, 60) };
    await cache.put(key, new Response(JSON.stringify(info), {
      headers: { "Content-Type": "application/json", "Cache-Control": "public, max-age=" + CACHE_DAYS * 86400 },
    }));
    return info;
  })().catch(() => null);
  ctx.waitUntil(work);
  return { cached: false, work };
}

/** The words a link preview program reads, for the page's head. */
function previewTags(origin, type, shown) {
  const image = origin + "/assets/previews/" + type + ".jpg";
  return `<meta property="og:type" content="website">` +
    `<meta property="og:site_name" content="Physical Science 8">` +
    `<meta property="og:title" content="${esc(shown)}">` +
    `<meta property="og:description" content="${esc(NAMES[type] + " · Physical Science 8")}">` +
    `<meta property="og:image" content="${esc(image)}">` +
    `<meta property="og:image:width" content="1200"><meta property="og:image:height" content="630">` +
    `<meta property="og:image:alt" content="${esc(NAMES[type])}">` +
    `<meta name="twitter:card" content="summary_large_image">` +
    `<meta name="twitter:image" content="${esc(image)}">`;
}

// Classroom makes its thumbnail from a picture of the page, not only from og:image. So a preview program (or ?preview=1,
// to see it) gets a page that is just the picture; students get the real page.
// The picture is <type>-card.jpg (type-pictures/cards.mjs: the drawing on white, since Classroom shows its 105 x 70 thumbnail in a white
// square, and a colored edge left white bars above and below it, 2026-12-23), put right in the page (2026-12-04): with
// only a link to it, Classroom's picture was taken before it loaded and showed a blank cream card.
async function picturePage(origin, env, type, shown) {
  let src = origin + "/assets/previews/" + type + "-card.jpg";
  try {
    const pic = await env.ASSETS.fetch(new Request(src));
    if (pic.ok) {
      const bytes = new Uint8Array(await pic.arrayBuffer());
      let bin = "";
      for (let i = 0; i < bytes.length; i += 0x8000) bin += String.fromCharCode.apply(null, bytes.subarray(i, i + 0x8000));
      src = "data:image/jpeg;base64," + btoa(bin);
    }
  } catch (e) { /* the link still works, it just loads a moment later */ }
  const html = `<!doctype html><html><head><meta charset="utf-8"><title>${esc(shown)}</title>` +
    `<meta name="viewport" content="width=device-width, initial-scale=1"><meta name="robots" content="noindex">${previewTags(origin, type, shown)}` +
    `<style>html,body{margin:0;height:100%;background:#fff;overflow:hidden}` +
    `img{display:block;width:100vw;height:100vh;object-fit:contain;object-position:center}</style>` +
    `</head><body><img src="${src}" alt="${esc(NAMES[type])}"></body></html>`;
  return new Response(html, { headers: {
    "Content-Type": "text/html; charset=utf-8", "Cache-Control": "no-store", "X-Frame-Options": "DENY",
    "Content-Security-Policy": "frame-ancestors 'none'", "Referrer-Policy": "strict-origin-when-cross-origin", "Vary": "User-Agent" } });
}

/** A test's or classwork's student page, /pass/test/?a=<id>&kind=<type>&t=<title> (2026-12-23). The link itself says the type and
    the title (scStudentLink in class-tools SelfCheck.gs), so nothing is asked and nothing about the test is shown. Only a link
    preview program (or ?preview=1) gets the picture page. Everybody else gets the page exactly as the site serves it, headers
    included, and so does a preview program when anything here fails. */
async function testPreview(request, env) {
  try {
    const url = new URL(request.url);
    if (request.method === "GET" && (BOT.test(request.headers.get("User-Agent") || "") || url.searchParams.get("preview") === "1")) {
      const type = typeOf(url.searchParams.get("kind")) || "test";
      const title = String(url.searchParams.get("t") || "").replace(/\s+/g, " ").trim().slice(0, 200);
      return await picturePage(url.origin, env, type, title || NAMES[type]);
    }
  } catch (e) { /* the page itself, below */ }
  return env.ASSETS.fetch(request);
}

async function passPreview(request, env, ctx) {
  const page = await env.ASSETS.fetch(request);
  if (request.method !== "GET") return page;
  const type0 = (page.headers.get("Content-Type") || "").includes("text/html");
  if (!type0 || page.status !== 200) return page;

  const url = new URL(request.url);
  const bot = BOT.test(request.headers.get("User-Agent") || "");
  const app = url.searchParams.get("app") || "";
  let type = typeOf(url.searchParams.get("kind"));
  let title = "";

  if (/^AKfycb[\w-]{20,120}$/.test(app)) {
    try {
      const got = await askSheet(app, url.origin, ctx);
      let info = got.info;
      if (!got.cached) {
        const wait = bot ? 8000 : 1500;
        info = await Promise.race([got.work, new Promise((r) => setTimeout(() => r(null), wait))]);
      }
      if (info) {
        title = info.title;
        type = type || fromSheet(info);
      }
    } catch (e) { /* the page still opens, with the default picture */ }
  }
  type = type || "self-check";

  const shown = title || NAMES[type];
  if (bot || url.searchParams.get("preview") === "1") return picturePage(url.origin, env, type, shown);
  const tags = previewTags(url.origin, type, shown);

  const out = new HTMLRewriter()
    .on("title", { element(el) { if (title) el.setInnerContent(title + " (Class Pass)"); } })
    .on("head", { element(el) { el.append(tags, { html: true }); } })
    .transform(page);

  // the same headers _headers gives /pass/* (kept here too, in case a Function's answer doesn't get them)
  const res = new Response(out.body, out);
  res.headers.set("X-Frame-Options", "DENY");
  res.headers.set("Content-Security-Policy", "frame-ancestors 'none'");
  res.headers.set("Referrer-Policy", "strict-origin-when-cross-origin");
  res.headers.set("Cache-Control", "no-store");
  return res;
}

return { passPreview, testPreview };
})();

const { coverApi, articleApi } = (() => {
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
function clean(c) {
  if (!c || c.none || !c.title || !c.test) return { none: true };
  const s = (v, n) => String(v == null ? '' : v).slice(0, n), num = (v) => Math.max(0, Number(v) || 0), t = c.test;
  return { title: s(c.title, 200), points: num(c.points), due: !!c.due, intro: s(c.intro, 6000), styles: c.styles !== false,
    test: { label: 'Classwork', type: s(t.type, 30), count: num(t.count), minutes: 0, attempts: num(t.attempts) || 1, tools: (Array.isArray(t.tools) ? t.tools : []).slice(0, 20).map((x) => s(x, 40)),
      calc: s(t.calc, 30), reference: t.reference ? 'y' : '', picture: /^(https:\/\/|\/[^/])/.test(String(t.picture)) ? s(t.picture, 500) : '', leave: s(t.leave, 20), leaveMax: num(t.leaveMax), noBack: !!t.noBack } };
}

async function coverApi(request, env, ctx, url, id) {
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
async function articleApi(request, env, ctx, url, id, v) {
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

return { coverApi, articleApi };
})();

const { screensApi, screensPick } = (() => {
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
const TYPES = ['test', 'practice', 'classwork', 'escape', 'video'];
const PRAISE = 'goat,fire,park,dino,trex,eggs,elephant,bueno,breaking,great,otter,seal,turtle,leaf,boa,whale,soda,cookin,quality,stuff,fore,grayt,ewe,head,welldone,thumbs,flow,lockin'.split(',');
const NAMES = { flow: 'Flow State', hundred: '100% Well Done', breaking: 'Breaking News', bueno: 'Bueno', dino: 'Dino-mite', eggs: 'Eggs-cellent', elephant: 'Ele-phantastic', fire: 'That Test Score Is Fire', fix: 'Fix That Grade',
  goat: 'GOAT', fore: 'Good Fore You', stuff: 'Good Stuff', grayt: 'Grayt Job', improve: 'Huge Improvement', cow: 'Holy Cow', hoop: 'Hoop-Fully', cee: 'I Can "C" That You Tried', ewe: 'I\'m Proud of Ewe', koala: 'Koalaty Answers',
  lockin: 'Way to Lock In', cookin: 'Now You\'re Cookin', otter: 'Otter Feel Proud', pullup: 'Pull-Up Your Grade', purr: 'Purr-fect Score', quality: 'Quality Content', seal: 'Seal of Approval', soda: 'Soda Lighted', stepup: 'Way to Step It Up',
  trex: 'T-Rex-cellent', taco: 'Taco Bout a Great Job', testing: 'Testing (quiet, please)', thumbs: 'Thumbs Up', turtle: 'Turtle-ly Awesome', leaf: 'Unbe-Leaf-able', bee: 'Un"B"lievable Effort', boa: 'Un-Boa-lievable', head: 'Way to Use Your Head',
  welldone: 'Well Done', whale: 'Really Whale', agreat: 'You Did "A" Great Job', great: 'You Did a Great Job', everything: 'You Got Everything Right', park: 'Out of the Park', tried: 'I Can "C" You Tried' };
// Said about a test, or about a grade that Classwork lets them fix on the spot: these start with Tests (and Practice tests) only
const FOR = { fire: ['test'], fix: ['test'], testing: ['test'] };
for (const k of ['hoop', 'cee', 'tried', 'improve', 'stepup', 'pullup']) FOR[k] = ['test', 'practice'];

function startScreens() {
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
function cleanScreens(c) {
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
async function screensApi(request, env, b) {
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
async function screensPick(request, env) {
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

return { screensApi, screensPick };
})();

const { eggsApi, eggsForPages } = (() => {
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

function startEggs() {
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
function cleanEggs(c) {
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
function publicEggs(cfg) {
  const spots = cfg.spots.filter((s) => cfg.lib[s.k] && cfg.lib[s.k].on), lib = {};
  const take = (k) => { const e = cfg.lib[k]; if (!e || !e.on || lib[k]) return; const { n, on, ...rest } = e; lib[k] = rest; (e.hot || []).forEach((h) => /^egg:/.test(h.to) && take(h.to.slice(4))); };
  spots.forEach((s) => take(s.k));
  return { lib, spots: spots.map(({ at, pt, ...s }) => s) };
}

const say = (o, status = 200, cache = 'no-store') => new Response(JSON.stringify(o), { status, headers: { 'content-type': 'application/json; charset=utf-8', 'cache-control': cache } });
const day = (t) => new Date(t - 8 * 3600e3).toISOString().slice(0, 10);   // a California day, near enough

async function eggsForPages(env) {
  const kept = env.FLASHCARDS ? await env.FLASHCARDS.get('easter-eggs', 'json') : null;
  return say(publicEggs(kept ? kept.cfg : startEggs()), 200, 'public, max-age=120');
}

// The teacher's side (worker.js has checked the password)
async function eggsApi(request, env, b) {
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

return { eggsApi, eggsForPages };
})();

const { tvOpen, tvPut } = (() => {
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
function tvPics(v, deep = 0) {
  if (!v || typeof v !== 'object') return true;
  if (deep > 12) return false;
  if (typeof v.m === 'string' && v.m && !PIC.test(v.m)) return false;
  return Object.values(v).every((x) => tvPics(x, deep + 1));
}
async function tvOpen(request, env, b) {   // before the sign-in check
  if (!env.LIVE) return json({ error: 'The live server is not switched on yet.' }, 503);
  if (!b) { const r = await ask(env, { op: 'all' }); return json(await r.json()); }
  if (request.headers.get('Upgrade') !== 'websocket') return json({ error: 'Not found.' }, 404);
  const headers = new Headers(request.headers);
  headers.set('X-TV-Role', !new URL(request.url).searchParams.has('tv') && await isEditor(request, env) ? 'host' : 'tv');   // ?tv: the TV itself, also when its browser is signed in
  return env.LIVE.get(env.LIVE.idFromName('tv:all')).fetch(new Request('https://live/tv/ws', { headers }));
}
async function tvPut(request, env, key) {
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

return { tvOpen, tvPut };
})();

const agendaRules = (() => {
// The daily agenda (Donny, 2026-12-31): /agenda for students, filled in from his Lesson Plans, and the preview of each
// day on /lesson-plans. These are the rules both use, so the preview is always what students get: build.mjs puts this
// file in the site's server (/api/agenda, worker.js) and in assets/agenda-rules.js (window.PS8Agenda).
//
// Nothing here has to be filled in by hand. Each link of a lesson day becomes a box: its name tidied up, a picture for
// its kind, and hidden when it looks like a teacher's copy (a Google file, a results page, a link with no name, a note,
// or something already listed that day). Each day has a learning objective and NGSS standards (agenda-days.json, by the
// lesson's id), or its topic's. What he changes in the preview is kept with the plan: on a link (ag: {t: words, s: small
// words, p: picture, u: link for students, on: shown or not}) and on a lesson (goal, std). Lessons are kept in
// school-day order and every school year uses the same list, so his changes are there again the next year.

const PE = 'https://www.nextgenscience.org/pe/';
const PRACTICES = 'https://www.nextgenscience.org/sites/default/files/resource/files/Appendix%20F%20%20Science%20and%20Engineering%20Practices%20in%20the%20NGSS%20-%20FINAL%20060513.pdf';
const MATTER = '-matter-and-its-interactions', MOTION = '-motion-and-stability-forces-and-interactions', ENERGY = '-energy',
  WAVES = '-waves-and-their-applications-technologies-information-transfer', CELLS = '-molecules-organisms-structures-and-processes',
  ECO = '-ecosystems-interactions-energy-and-dynamics', EARTH = '-earths-systems', DESIGN = '-engineering-design';

// code: [a short name, the standard's own words, the end of its address on nextgenscience.org]
const STANDARDS = Object.fromEntries(Object.entries({
  'MS-PS1-1': ['Atoms and molecules', 'Develop models to describe the atomic composition of simple molecules and extended structures.', MATTER],
  'MS-PS1-2': ['Signs of a chemical reaction', 'Analyze and interpret data on the properties of substances before and after the substances interact to determine if a chemical reaction has occurred.', MATTER],
  'MS-PS1-3': ['Synthetic materials', 'Gather and make sense of information to describe that synthetic materials come from natural resources and impact society.', MATTER],
  'MS-PS1-4': ['Particle motion and states of matter', 'Develop a model that predicts and describes changes in particle motion, temperature, and state of a pure substance when thermal energy is added or removed.', MATTER],
  'MS-PS1-5': ['Conservation of matter', 'Develop and use a model to describe how the total number of atoms does not change in a chemical reaction and thus mass is conserved.', MATTER],
  'MS-PS1-6': ['Heating and cooling with chemistry', 'Undertake a design project to construct, test, and modify a device that either releases or absorbs thermal energy by chemical processes.', MATTER],
  'MS-PS2-1': ["Newton's third law and collisions", "Apply Newton's Third Law to design a solution to a problem involving the motion of two colliding objects.", MOTION],
  'MS-PS2-2': ['Forces, mass, and motion', "Plan an investigation to provide evidence that the change in an object's motion depends on the sum of the forces on the object and the mass of the object.", MOTION],
  'MS-PS2-3': ['Electric and magnetic force strength', 'Ask questions about data to determine the factors that affect the strength of electric and magnetic forces.', MOTION],
  'MS-PS2-4': ['Gravity and mass', 'Construct and present arguments using evidence to support the claim that gravitational interactions are attractive and depend on the masses of interacting objects.', MOTION],
  'MS-PS2-5': ['Fields and forces at a distance', 'Conduct an investigation and evaluate the experimental design to provide evidence that fields exist between objects exerting forces on each other even though the objects are not in contact.', MOTION],
  'MS-PS3-1': ['Kinetic energy, mass, and speed', 'Construct and interpret graphical displays of data to describe the relationships of kinetic energy to the mass of an object and to the speed of an object.', ENERGY],
  'MS-PS3-2': ['Potential energy and position', 'Develop a model to describe that when the arrangement of objects interacting at a distance changes, different amounts of potential energy are stored in the system.', ENERGY],
  'MS-PS3-3': ['Controlling heat transfer', 'Apply scientific principles to design, construct, and test a device that either minimizes or maximizes thermal energy transfer.', ENERGY],
  'MS-PS3-4': ['Heat, matter, and temperature', 'Plan an investigation to determine the relationships among the energy transferred, the type of matter, the mass, and the change in the average kinetic energy of the particles as measured by the temperature of the sample.', ENERGY],
  'MS-PS3-5': ['Kinetic energy and energy transfer', 'Construct, use, and present arguments to support the claim that when the kinetic energy of an object changes, energy is transferred to or from the object.', ENERGY],
  'MS-PS4-1': ['Wave amplitude and energy', 'Use mathematical representations to describe a simple model for waves that includes how the amplitude of a wave is related to the energy in a wave.', WAVES],
  'MS-PS4-2': ['Waves and materials', 'Develop and use a model to describe that waves are reflected, absorbed, or transmitted through various materials.', WAVES],
  'MS-PS4-3': ['Digital and analog signals', 'Integrate qualitative scientific and technical information to support the claim that digitized signals are a more reliable way to encode and transmit information than analog signals.', WAVES],
  'MS-LS1-1': ['Living things are made of cells', 'Conduct an investigation to provide evidence that living things are made of cells; either one cell or many different numbers and types of cells.', CELLS],
  'MS-LS1-2': ['Parts of a cell', 'Develop and use a model to describe the function of a cell as a whole and ways the parts of cells contribute to the function.', CELLS],
  'MS-LS1-3': ['Body systems', 'Use argument supported by evidence for how the body is a system of interacting subsystems composed of groups of cells.', CELLS],
  'MS-LS1-6': ['Photosynthesis', 'Construct a scientific explanation based on evidence for the role of photosynthesis in the cycling of matter and flow of energy into and out of organisms.', CELLS],
  'MS-LS1-7': ['Energy from food', 'Develop a model to describe how food is rearranged through chemical reactions forming new molecules that support growth and/or release energy as this matter moves through an organism.', CELLS],
  'MS-LS2-2': ['Interactions in ecosystems', 'Construct an explanation that predicts patterns of interactions among organisms across multiple ecosystems.', ECO],
  'MS-LS2-3': ['Matter and energy in ecosystems', 'Develop a model to describe the cycling of matter and flow of energy among living and nonliving parts of an ecosystem.', ECO],
  'MS-ESS2-3': ['Plate motion', 'Analyze and interpret data on the distribution of fossils and rocks, continental shapes, and seafloor structures to provide evidence of the past plate motions.', EARTH],
  'MS-ESS2-4': ['The water cycle', "Develop a model to describe the cycling of water through Earth's systems driven by energy from the sun and the force of gravity.", EARTH],
  'MS-ESS3-3': ['Human impact on the environment', 'Apply scientific principles to design a method for monitoring and minimizing a human impact on the environment.', '-earth-and-human-activity'],
  'MS-ETS1-1': ['Defining a design problem', 'Define the criteria and constraints of a design problem with sufficient precision to ensure a successful solution, taking into account relevant scientific principles and potential impacts on people and the natural environment that may limit possible solutions.', DESIGN],
  'MS-ETS1-2': ['Comparing designs', 'Evaluate competing design solutions using a systematic process to determine how well they meet the criteria and constraints of the problem.', DESIGN],
  'MS-ETS1-4': ['Testing and improving a design', 'Develop a model to generate data for iterative testing and modification of a proposed object, tool, or process such that an optimal design can be achieved.', DESIGN],
  'Science Practice 3': ['Investigations', 'Planning and carrying out investigations.', ''],
  'Science Practice 4': ['Data', 'Analyzing and interpreting data.', ''],
  'Science Practice 5': ['Math', 'Using mathematics and computational thinking.', ''],
  'Science Practice 8': ['Information', 'Obtaining, evaluating, and communicating information.', '']
}).map(([c, [name, words, end]]) => [c, { name, words, url: end ? PE + c.toLowerCase() + end : PRACTICES }]));

// the pictures a box can have (assets/type-icons/<name>.png)
const PICTURES = ['classwork', 'reading', 'video-check', 'brainpop', 'lab', 'sim', 'practice-set', 'game', 'review-game', 'escape-room', 'live-lesson', 'self-check', 'test', 'other'];
const PICS = new Set(PICTURES);

// a topic's unit (its color on the site), chapter picture, objective and standards, from its name
const TOPICS = [
  [/safety|getting started/i, 'u0', '', 'I can work safely and follow directions in science class.', ['Science Practice 3']],
  [/cast|review|testing/i, 'u0', '', 'I can review what I have learned in science.', ['Science Practice 4']],
  [/frame/i, 'u1', 'u1-t1', 'I can use a reference point to describe motion.', ['MS-PS2-2']],
  [/speed.*graph|distance/i, 'u1', 'u1-t2', 'I can use distance and time to describe motion.', ['MS-PS2-2']],
  [/inertia|net force/i, 'u1', 'u1-t3', "I can explain how forces change an object's motion.", ['MS-PS2-2']],
  [/friction/i, 'u1', 'u1-t4', 'I can explain how friction transfers energy.', ['MS-PS2-2', 'MS-PS3-5']],
  [/mass|acceleration|collision/i, 'u1', 'u1-t5', "I can explain how mass and force affect an object's motion.", ['MS-PS2-1', 'MS-PS2-2']],
  [/kinetic/i, 'u1', 'u1-t5', 'I can explain how mass and speed affect kinetic energy.', ['MS-PS3-1']],
  [/gravity|potential/i, 'u2', 'u2-t1', 'I can explain how gravity and height affect energy.', ['MS-PS2-4', 'MS-PS3-2']],
  [/magnet|electric/i, 'u3', 'u3-t1', 'I can explain how electric and magnetic forces act at a distance.', ['MS-PS2-3', 'MS-PS2-5']],
  [/wave|light|sound/i, 'u4', 'u4-t1', 'I can describe the parts of a wave and the energy it carries.', ['MS-PS4-1']],
  [/phase/i, 'u5', 'u5-t3', 'I can explain what happens to particles during a phase change.', ['MS-PS1-4', 'MS-PS3-4']],
  [/molecular level/i, 'u5', 'u5-t2', 'I can explain how energy changes the way particles move.', ['MS-PS1-4']],
  [/heat|thermal|temperature/i, 'u5', 'u5-t1', 'I can explain how heat moves between objects.', ['MS-PS3-3', 'MS-PS3-4']],
  [/molecular comp|atom/i, 'u6', 'u6-t1', 'I can use models to describe atoms and molecules.', ['MS-PS1-1']],
  [/propert/i, 'u6', 'u6-t2', 'I can use properties to tell if a chemical reaction happened.', ['MS-PS1-2']],
  [/conservation|reaction/i, 'u6', 'u6-t3', 'I can explain why matter is conserved in a chemical reaction.', ['MS-PS1-5']],
  [/synthetic|natural/i, 'u6', 'u6-t4', 'I can explain how synthetic materials come from natural resources.', ['MS-PS1-3']]
];
function topicInfo(t) {
  const row = TOPICS.find((r) => r[0].test((t && t.name) || '')) || [null, 'u0', '', 'I can learn something new in science today.', []];
  const unit = t && /^u[0-6]$/.test(t.unit || '') ? t.unit : row[1];
  return { unit, art: unit === row[1] ? row[2] : '', goal: row[3], std: row[4] };
}

// lesson id: [objective, [standards], chapter picture]
const DAYS = {
"i55lkab1s": ["I can follow directions carefully and explain why that matters in science.",["Science Practice 8"]],
"i3ox51v1e": ["I can find my class links and explain what is expected of me in science.",["Science Practice 8"]],
"isnihq8m6": ["I can share about myself and get to know my science class.",["Science Practice 8"]],
"ixmx8v9rh": ["I can find what I need in our classroom and in Google Classroom.",["Science Practice 8"]],
"igzwewh60": ["I can explain how a growth mindset helps me learn hard things.",["Science Practice 8"]],
"iuythmpff": ["I can describe the lab safety rules and explain why each one matters.",["Science Practice 3"]],
"i2r9qr5o8": ["I can show that I am ready to work safely in the lab.",["Science Practice 3"]],
"ixaj31haz": ["I can tell if a source online is trustworthy and use it responsibly.",["Science Practice 8"]],
"iaqhaapms": ["I can identify the variables and the control in an experiment.",["Science Practice 3"]],
"in9y7wbrq": ["I can plan a fair test that answers a question.",["Science Practice 3"]],
"iqash9dvr": ["I can use a reference point to describe where something is.",[]],
"ifwv2057p": ["I can explain how motion depends on your frame of reference.",[]],
"iwgw7py4t": ["I can describe how an object's position changes compared to a reference point.",[]],
"imjc0y6jg": ["I can describe an object's position using distance, direction, and a reference point.",[]],
"i94n981rq": ["I can show what I know about position and frames of reference.",[]],
"i7n1gkixg": ["I can collect data to describe how an object moves.",["MS-PS2-2","Science Practice 4"]],
"ih9d3j4n2": ["I can use distance and time to describe an object's speed.",["MS-PS2-2","Science Practice 5"]],
"iyz3wcpy9": ["I can solve problems using distance, time, and speed.",["MS-PS2-2","Science Practice 5"]],
"ifbk1ukrv": ["I can make a distance vs. time graph from data.",["MS-PS2-2","Science Practice 4"]],
"ibdeo2sw4": ["I can use a distance vs. time graph to describe how something moved.",["MS-PS2-2","Science Practice 4"]],
"i51x188q1": ["I can read a distance vs. time graph and tell when an object is moving or stopped.",["MS-PS2-2","Science Practice 4"]],
"izw0l4goo": ["I can explain what the slope of a distance vs. time graph tells me.",["MS-PS2-2","Science Practice 4"]],
"ihgp1rt3y": ["I can match my own motion to a distance vs. time graph.",["MS-PS2-2","Science Practice 4"]],
"isyjb2tu7": ["I can calculate speed and compare speeds on a graph.",["MS-PS2-2","Science Practice 5"]],
"igjh1om7w": ["I can use a simulation to compare how fast different animals move.",["MS-PS2-2","Science Practice 4"]],
"ii821c7y8": ["I can calculate average speed and show it on a graph.",["MS-PS2-2","Science Practice 5"]],
"iv5ivn4kv": ["I can show what I know about speed and distance vs. time graphs.",["MS-PS2-2"]],
"i22np26nb": ["I can explain what inertia is and how it depends on mass.",[]],
"i15vphbnz": ["I can use Newton's laws of motion to explain how a ride works.",[]],
"i4hy2hhh8": ["I can use inertia to explain why objects keep doing what they are doing.",[]],
"iuhqnquxt": ["I can predict how an object will move when the forces on it are balanced or unbalanced.",[]],
"it2br61b0": ["I can use evidence from a lab to explain Newton's first law.",[]],
"i8b4q1066": ["I can calculate the net force on an object.",[]],
"iczxe5ajf": ["I can combine forces to find the net force and predict the motion.",[]],
"ije02o35d": ["I can make a model that shows how forces change an object's motion.",[]],
"i5vyfaqv0": ["I can use a video investigation to explain how forces and inertia affect motion.",[]],
"iwgrkzezx": ["I can show what I know about inertia and net forces.",[]],
"i5kvkb3z4": ["I can investigate how friction changes the net force on an object.",[]],
"itxrfk1rz": ["I can explain how friction changes motion energy into heat.",[]],
"ishc097bo": ["I can use data to explain how mass affects friction.",[]],
"ijeavgb8g": ["I can explain how friction can hold two objects together.",[]],
"if8n4lhda": ["I can describe the types of friction and where they happen.",[]],
"iodnhqo6w": ["I can explain how friction transfers energy between objects.",[]],
"id5b37vgh": ["I can explain how friction is used and controlled on a ride.",[]],
"i1o7cnxsd": ["I can use examples to explain when friction helps and when it gets in the way.",[]],
"i8tghle0v": ["I can plan and run a test of how friction affects speed.",[]],
"ifxxo9qtj": ["I can use my data to explain how friction affects speed.",[]],
"i7pty6g6o": ["I can show what I know about energy transfer via friction.",[]],
"iju0np4bj": ["I can investigate how an object's mass affects its motion after a collision.",["MS-PS2-2"]],
"iwj6kz4ov": ["I can explain how force, mass, and acceleration are related.",["MS-PS2-2"]],
"i1suut76p": ["I can use Newton's second law to explain how mass affects an object's motion.",["MS-PS2-2"]],
"iq5dq399s": ["I can explain how mass and speed affect an object's momentum.",["MS-PS2-2","MS-PS2-1"]],
"it148qdrt": ["I can solve problems with force, mass, and acceleration.",["MS-PS2-2","Science Practice 5"]],
"ibmngj5cm": ["I can identify the action and reaction forces when objects collide.",["MS-PS2-1"],"u1-t6"],
"i7g6pjqwy": ["I can use Newton's third law to predict the forces between two objects.",["MS-PS2-1"],"u1-t6"],
"iqv4bvhwm": ["I can use Newton's third law to explain how a rocket moves.",["MS-PS2-1"],"u1-t6"],
"ilvbsu45a": ["I can connect Newton's laws to the rockets in October Sky.",["MS-PS2-1","MS-ETS1-4"],"u1-t6"],
"i4jz665t7": ["I can explain how testing and changing a rocket design makes it better.",["MS-PS2-1","MS-ETS1-4"],"u1-t6"],
"i40rdehe6": ["I can explain action and reaction forces using a balloon.",["MS-PS2-1"],"u1-t6"],
"i634sif58": ["I can show what I know about mass, acceleration, and collisions.",["MS-PS2-1","MS-PS2-2"],"u1-t6"],
"i26dn0n9w": ["I can explain how speed affects an object's kinetic energy.",[]],
"ie2v4rvj2": ["I can investigate how mass and speed affect a collision.",["MS-PS3-1","MS-PS3-5"]],
"it1n3i1u8": ["I can use data to explain how mass affects kinetic energy.",[]],
"i0uzkefmm": ["I can calculate kinetic energy and explain why small changes in speed matter.",["MS-PS3-1","Science Practice 5"]],
"iosk5mnti": ["I can use tables and graphs to find patterns in kinetic energy.",[]],
"i3cayptpe": ["I can explain how kinetic energy changes when something speeds up, slows down, or crashes.",["MS-PS3-1","MS-PS3-5"]],
"i1udzm4nn": ["I can use kinetic energy to explain what happens in a car crash.",["MS-PS3-1","MS-PS3-5"]],
"ih6mucbd6": ["I can explain how car safety features protect people in a crash.",["MS-PS2-1","MS-PS3-5"],"u1-t6"],
"i9o52dnjn": ["I can design and test a bumper that protects a car in a crash.",["MS-PS2-1","MS-ETS1-4"],"u1-t6"],
"i30huvql3": ["I can show what I know about kinetic energy and speed.",[]],
"i6xqgd5bg": ["I can design, test, and improve a car that protects an egg in a crash.",["MS-PS2-1","MS-ETS1-2","MS-ETS1-4"],"u1-t6"],
"initjfv8z": ["I can follow directions and use evidence from a lab to explain my results.",["Science Practice 3"]],
"ilirk2bpv": ["I can describe how potential energy changes to kinetic energy on a roller coaster.",["MS-PS3-2","MS-PS3-5"],"u2-t3"],
"iohvyezja": ["I can explain what makes gravitational potential energy grow or shrink.",["MS-PS3-2","MS-PS3-5"],"u2-t3"],
"ia05280oq": ["I can use data from a bouncing ball to show how drop height affects its energy.",["MS-PS3-2","MS-PS3-5"],"u2-t1"],
"ilz9x3heo": ["I can use a model to track a skater's energy on a ramp.",["MS-PS3-2","MS-PS3-5"],"u2-t3"],
"i7cpn10wa": ["I can explain where a moving object's energy comes from and where it goes.",["MS-PS3-2","MS-PS3-5"],"u2-t3"],
"iupmltk86": ["I can explain how mass and height affect gravitational potential energy.",["MS-PS2-4","MS-PS3-2"],"u2-t1"],
"i9wjp63pl": ["I can investigate how the height of a hill affects a car's energy.",["MS-PS3-2","MS-PS3-5"],"u2-t3"],
"ili6u7ybz": ["I can use evidence to explain that gravity pulls objects toward each other.",["MS-PS2-4"],"u2-t2"],
"icr7jo2cl": ["I can use gravity and energy to explain how a ride works.",["MS-PS2-4","MS-PS3-5"],"u2-t3"],
"ip7jrv9wo": ["I can show what I know about gravity and potential energy.",["MS-PS2-4","MS-PS3-2"],"u2-t2"],
"il4tsngsk": ["I can explain how magnets push and pull without touching.",["MS-PS2-3","MS-PS2-5"]],
"irewj06kc": ["I can build a circuit and describe how electricity moves through it.",["MS-PS2-3"],"u3-t2"],
"i5xlt7y5c": ["I can explain how electric charges attract and repel each other.",["MS-PS2-3","MS-PS2-5"],"u3-t2"],
"in59j02y6": ["I can describe how electricity and magnetism are connected.",["MS-PS2-3","MS-PS2-5"],"u3-t2"],
"iqc6cx6u9": ["I can follow the lab safety rules and explain why each one matters.",["Science Practice 3"]],
"i5i1bmmm4": ["I can show that I am ready to work safely in the lab.",["Science Practice 3"]],
"i8r4sy6im": ["I can model how heat moves from a warmer object to a cooler one.",["MS-PS3-4"]],
"ift1f8rc2": ["I can plan a test to find out which factors affect heat transfer.",["MS-PS3-4"]],
"ih57gmsdl": ["I can use my lab data to explain which factors affect heat transfer.",["MS-PS3-4"]],
"img7lgzqo": ["I can predict which way heat will flow and when it will stop.",["MS-PS3-4"]],
"i7lp0u271": ["I can explain the difference between heat and temperature.",["MS-PS3-4"]],
"i8sgrw4t1": ["I can explain how heat moves by conduction, convection, and radiation.",[]],
"incposceq": ["I can describe examples of conduction, convection, and radiation.",[]],
"icauqx86m": ["I can compare the three ways that heat moves.",[]],
"isaq1nfxk": ["I can use evidence to explain how thermal energy moves between objects.",[]],
"ifrzeab70": ["I can explain why some materials transfer heat better than others.",[]],
"iupmdd9le": ["I can show what I know about energy transfer and temperature.",[]],
"i798e3esw": ["I can describe how particles move in a solid, a liquid, and a gas.",[]],
"i5wv9k2lb": ["I can measure mass and volume to find density.",["MS-PS1-4","Science Practice 5"]],
"iu9d39slh": ["I can use density to compare different materials.",["MS-PS1-4","Science Practice 5"]],
"ilpdmjx7a": ["I can sort matter by its state and describe the particles in each one.",[]],
"ih390fmmz": ["I can organize what I know about the states of matter.",[]],
"ibjx7ibke": ["I can explain how adding or removing heat changes the way particles move.",[]],
"icjkoyag1": ["I can explain how energy from the sun moves water through the water cycle.",["MS-PS1-4","MS-ESS2-4"]],
"isijwquum": ["I can use particle motion to explain why a solid melts.",[]],
"ikror96c8": ["I can use density to explain why objects sink or float.",["MS-PS1-4","Science Practice 5"]],
"i6q7337w1": ["I can show what I know about changes in energy at the molecular level.",[]],
"iceuh65bn": ["I can use a model to show what particles do during a phase change.",[]],
"inpsm5i2a": ["I can use temperature data to find the freezing point of a substance.",[]],
"ike7u52r4": ["I can describe the states of matter using pictures and examples.",[]],
"i5ubstlv2": ["I can explain evaporation and condensation using particle motion.",[]],
"ipg8tnkqr": ["I can explain how energy changes a substance from one state to another.",[]],
"i47anuqe3": ["I can use data to find the boiling point of water.",[]],
"i97fun7oe": ["I can read a phase change graph and explain why the temperature stays flat.",[]],
"izvaj1foz": ["I can use a simulation to explain how temperature, pressure, and volume of a gas are related.",[]],
"izz9jrbvf": ["I can show what I know about phase changes and energy transfer.",[]],
"iuu41w38z": ["I can use gas particles to explain what happens in a vacuum.",["MS-PS1-4"]],
"i96ers362": ["I can describe how the periodic table is organized.",[]],
"irjj1gmdo": ["I can build models of molecules from atoms.",[]],
"izzhrrysm": ["I can use models to tell atoms, molecules, and compounds apart.",[]],
"imh5c9vgq": ["I can count the atoms in a model of a molecule.",[]],
"i3tw1sfms": ["I can explain how scientists discovered the elements.",["MS-PS1-1","Science Practice 8"]],
"i42i45uba": ["I can describe how ideas about the elements changed with new evidence.",["MS-PS1-1","Science Practice 8"]],
"iu6hscgfa": ["I can model an atom using its protons, neutrons, and electrons.",[]],
"iv6wekyac": ["I can use a simulation to build molecules and describe their parts.",[]],
"i90cbka53": ["I can describe the parts of an atom and what each one does.",[]],
"iylhqtc6m": ["I can use the periodic table to find an atom's protons, neutrons, and electrons.",[]],
"igf1yy45t": ["I can explain how atoms join to make molecules.",[]],
"i8jrwomzl": ["I can show what I know about molecular composition.",[]],
"iohp8zrhd": ["I can use evidence to tell if a chemical reaction happened.",[]],
"ibwhlqbv1": ["I can show what I have learned this year on the benchmark test.",["Science Practice 4"]],
"i80m70era": ["I can test how temperature affects the speed of a chemical reaction.",["MS-PS1-2","MS-PS1-5"]],
"iv1556oeq": ["I can use the pH scale to tell acids and bases apart.",[]],
"iuyk2njlb": ["I can tell if a reaction gives off heat or takes it in.",["MS-PS1-6","MS-PS3-3"]],
"i2xev3o0f": ["I can use evidence from a demonstration to explain a chemical change.",[]],
"ikhqx473m": ["I can use data to compare reactions that heat up and cool down.",["MS-PS1-2","MS-PS1-6"]],
"ieuqmtvp2": ["I can use properties to identify a substance.",[]],
"ixnyhx05o": ["I can tell the difference between a physical change and a chemical change.",[]],
"idq7nwz73": ["I can describe the chemical properties of matter.",[]],
"idcd7x5z8": ["I can use evidence to decide if a change is physical or chemical.",[]],
"ipvq35i2m": ["I can show what I know about physical and chemical properties.",[]],
"iztm6fr6z": ["I can explain why mass stays the same in a chemical reaction.",[]],
"i77j2t518": ["I can describe what happens to atoms during a chemical reaction.",[]],
"izky27jby": ["I can count the number of atoms in a chemical formula.",[]],
"ixag73det": ["I can balance a chemical equation.",[]],
"i1e8yg6jy": ["I can use data to show that mass is conserved in a reaction.",[]],
"irf920bvg": ["I can explain what makes a chemical reaction speed up or slow down.",["MS-PS1-2","MS-PS1-5"]],
"i6znz486i": ["I can use models to show that atoms are conserved in a reaction.",[]],
"iy02hmz4p": ["I can use evidence from a demonstration to explain conservation of mass.",[]],
"its9vdj5i": ["I can balance chemical equations and explain why they must balance.",[]],
"ib105o7vv": ["I can use evidence from a flame test to identify an element.",["MS-PS1-2"]],
"i21vy5qmh": ["I can use chemistry to investigate what happened to the Hindenburg.",["MS-PS1-2","MS-PS1-5"]],
"ik4t9tjic": ["I can show what I know about conservation of matter.",[]],
"iiy76txo0": ["I can describe the parts of a cell and what each part does.",["MS-LS1-1","MS-LS1-2"]],
"ilf2ltk58": ["I can explain how photosynthesis and cellular respiration are connected.",["MS-LS1-6","MS-LS1-7"]],
"iuhkrywwv": ["I can describe how carbon and nitrogen cycle through an ecosystem.",["MS-LS2-3"]],
"igzxigssy": ["I can explain how energy moves through a food chain.",["MS-LS2-3","MS-ESS2-3"]],
"ixxb481ew": ["I can show what I know on the California Science Test.",["Science Practice 4"]],
"inyh60cv0": ["I can explain why fine dust can burn so quickly.",["MS-PS1-2"]],
"iea25jzs0": ["I can show what I know on the California Science Test.",["Science Practice 4"]],
"iz2kuibux": ["I can compare how alkali metals react with water.",["MS-PS1-2"]],
"i0m2u2dh6": ["I can describe how living things interact in an ecosystem.",["MS-LS2-2","MS-LS2-3"]],
"i2poplzqu": ["I can show what I know on the California Science Test.",["Science Practice 4"]],
"ix9pr3ibj": ["I can describe what a wave is and what it carries.",[]],
"i8mt2wv3i": ["I can explain how a wave's amplitude is related to its energy.",[]],
"iuvix0ou2": ["I can make waves and measure their parts.",[]],
"iih5mih5i": ["I can calculate the speed of a wave.",["MS-PS4-1","Science Practice 5"]],
"ilmryll66": ["I can use evidence to explain how a wave moves through a slinky.",[]],
"i47gnwxvy": ["I can model how light bends when it enters a new material.",["MS-PS4-2"],"u4-t2"],
"i7vtqnkzy": ["I can compare the waves in the electromagnetic spectrum.",["MS-PS4-1","MS-PS4-2"],"u4-t2"],
"i65qmtuys": ["I can show what I know about waves.",["MS-PS4-1","MS-PS4-2"]],
"ia38b5uw9": ["I can describe how plastic affects the ocean.",["MS-PS1-3","MS-ESS3-3"]],
"i3fjejg0l": ["I can explain how synthetic materials are made and used.",[]],
"ikykbvfhe": ["I can compare renewable and nonrenewable resources.",["MS-PS1-3","MS-ESS3-3"]],
"ivyxppneb": ["I can compare natural and synthetic materials.",[]],
"ircvli1ou": ["I can research a synthetic material and the natural resource it comes from.",["MS-PS1-3","Science Practice 8"]],
"ih7g28abk": ["I can use reliable sources to explain how a synthetic material affects people.",["MS-PS1-3","Science Practice 8"]],
"iabua8jvg": ["I can share what I learned about a synthetic material.",["MS-PS1-3","Science Practice 8"]],
"itqv0j4nm": ["I can look back on what I learned in science this year.",["Science Practice 8"]],
"iawhjskgk": ["I can finish the year strong and check my grades.",["Science Practice 8"]]
};

/* ---------- what he changed in the preview, each part checked ---------- */
const str = (v, max) => (typeof v === 'string' ? v.replace(/\s+/g, ' ').trim().slice(0, max) : '');
const link = (v) => { const u = typeof v === 'string' ? v.trim().slice(0, 2000) : ''; return /^https?:\/\/[^\s"'<>]+$/i.test(u) ? u : ''; };
function cleanAg(a) {
  if (!a || typeof a !== 'object') return null;
  const out = {};
  if (str(a.t, 160)) out.t = str(a.t, 160);
  if (str(a.s, 160)) out.s = str(a.s, 160);
  if (PICS.has(a.p)) out.p = a.p;
  if (link(a.u)) out.u = link(a.u);
  if (typeof a.on === 'boolean') out.on = a.on;
  return Object.keys(out).length ? out : null;
}
function cleanDay(l) { // the objective and standards he changed on a lesson
  const out = {};
  if (str(l && l.goal, 400)) out.goal = str(l.goal, 400);
  if (l && Array.isArray(l.std)) out.std = l.std.filter((c, i, all) => Object.hasOwn(STANDARDS, c) && all.indexOf(c) === i).slice(0, 6);
  return out;
}

/* ---------- a link as a box ---------- */
const BRANDS = [[/edpuzzle/i, 'Edpuzzle'], [/quizlet/i, 'Quizlet'], [/kahoot/i, 'Kahoot'], [/gimkit/i, 'Gimkit'], [/blooket/i, 'Blooket'], [/\bixl\b/i, 'IXL'], [/brain\s?pop/i, 'BrainPOP'], [/wayground|quizizz/i, 'Review']];
const hostOf = (u) => { const m = /^https?:\/\/([^/?#]+)/i.exec(u || ''); return m ? m[1].toLowerCase() : ''; };
const tidy = (s) => s.replace(/\(\s*\)/g, ' ').replace(/\s+/g, ' ').replace(/^[\s\-\u2013\u2014:|,]+|[\s\-\u2013\u2014:|,]+$/g, '').replace(/\s*\u2014\s*/g, ': ');
function boxName(it) {
  let s = tidy(String(it.t || '').replace(/[\p{Extended_Pictographic}\p{Emoji_Modifier}\uFE0F\u200D]/gu, ' ')
    .replace(/\.(mp4|mkv|mov|pdf)\b/gi, ' ').replace(/\|\s*\d+\w{0,2}( grade.*)?$/i, ' ').replace(/\bPear\s?(Assessment|Deck)\b/gi, ' '));
  const host = hostOf(it.u), brand = BRANDS.find((b) => b[0].test(host)) || BRANDS.find((b) => b[0].test(s));
  if (!brand || /youtu/.test(host)) return s;
  const rest = tidy(s.replace(new RegExp(brand[0].source, 'gi'), ' ')).replace(/^\((.*)\)$/, '$1');
  return !rest || rest.toLowerCase() === brand[1].toLowerCase() ? brand[1] : brand[1] + ': ' + rest.replace(/^review\s*[-:]\s*/i, '');
}
function pictureOf(it, name) {
  const host = hostOf(it.u), u = it.u || '';
  if (/youtu|edpuzzle/.test(host)) return 'video-check';
  if (/gimkit|blooket|kahoot/.test(host)) return 'game';
  if (/quizlet|ixl\.com|classroom\.google/.test(host) || /pages\.dev\/flashcards/.test(u)) return 'practice-set';
  if (/wayground|quizizz/.test(host)) return 'review-game';
  if (/brainpop/i.test(name) || /brainpop/.test(host)) return 'brainpop';
  if (/escape room/i.test(name)) return 'escape-room';
  if (/\b(test|benchmark)\b/i.test(name)) return 'test';
  if (/\blab\b/i.test(name)) return 'lab';
  if (/\bsim(ulation)?\b|phet|skate park/i.test(name) || /phet\.colorado|sites\.google/.test(host)) return 'sim';
  if (/article|reading/i.test(name)) return 'reading';
  const kind = (/[?&]kind=([a-z-]+)/.exec(u) || [])[1];
  if (PICS.has(kind)) return kind;
  return /peardeck|edulastic/.test(host) ? 'self-check' : 'other';
}
// Pages that only open for the teacher, or that would show the answers: the box has words, and no link, unless he adds one.
const teacherPage = (u) => /gimkit\.com\/(view|edit)|dashboard\.blooket\.com|create\.kahoot\.it|(peardeck|edulastic)\.com\/author|(wayground|quizizz)\.com\/(activity\/)?admin|classroom\.google\.com\/.*copy_preview/i.test(u);

// Every link of a lesson, in order: {id, t, s, p, u, on, why: the reason it starts hidden, auto: on before he changed it, own: the plain words}
function boxesOf(lesson) {
  const seen = new Set();
  return ((lesson && lesson.items) || []).map((it) => {
    const ag = cleanAg(it.ag) || {}, name = boxName(it), u = link(it.u);
    let why = '';
    if (!u) why = 'a note';
    else if (/(docs|drive|script)\.google\.com|forms\.gle|kami\.app/.test(hostOf(u))) why = 'Google file';
    else if (/pages\.dev\/(launchpad|lesson-plans|pass\/tests)/.test(u)) why = 'results page';
    else if (!String(it.t || '').trim() || !name || name === 'YouTube') why = 'no name';
    else if (seen.has(name.toLowerCase()) || seen.has(u)) why = 'already listed';
    const on = typeof ag.on === 'boolean' ? ag.on : !why;
    if (on) { seen.add(name.toLowerCase()); if (u) seen.add(u); }
    const own = name || 'Assignment';
    return { id: it.id, t: ag.t || own, s: ag.s || '', p: ag.p || pictureOf(it, name), u: ag.u || (teacherPage(u) ? '' : u), on, why, auto: !why, own, noLink: !ag.u && Boolean(u) && teacherPage(u) };
  });
}
function dayOf(plan, lesson) {
  const topic = (plan.topics || []).find((t) => t.id === lesson.topic), info = topicInfo(topic), own = cleanDay(lesson);
  const pre = Object.hasOwn(DAYS, lesson.id) ? DAYS[lesson.id] : null;
  const art = (pre && pre[2] && pre[2].startsWith(info.unit) && pre[2]) || info.art || (info.unit === 'u0' ? '' : info.unit);
  return { topic: topic ? topic.name : '', unit: info.unit, art, goal: own.goal || (pre && pre[0]) || info.goal, std: own.std || (pre && pre[1].length ? pre[1] : info.std),
    boxes: boxesOf(lesson), changed: Boolean(own.goal || own.std || ((lesson.items || []).some((it) => cleanAg(it.ag)))) };
}

/* ---------- which day is which ---------- */
const at = (d) => new Date(d + 'T00:00:00Z');
const next = (d) => new Date(at(d).getTime() + 864e5).toISOString().slice(0, 10);
// The dates of the first n school days of a school year: weekdays, without the days off, up to the last day of school.
function schoolDays(cal, n) {
  const out = [], off = (cal.off || []);
  for (let d = cal.first, g = 0; out.length < n && g < 500 && (!cal.last || d <= cal.last); d = next(d), g++) {
    const w = at(d).getUTCDay();
    if (w && w < 6 && !off.some((o) => o.a <= d && d <= o.b)) out.push(d);
  }
  return out;
}
// What a student's page is sent: this school year's days up to today and nothing later, and only the boxes that are on.
function agendaFor(plan, today) {
  const years = Object.keys(plan.cal).sort(), year = years.filter((y) => plan.cal[y].first <= today).pop() || years[0], cal = plan.cal[year];
  const dates = schoolDays(cal, plan.lessons.length);
  const days = dates.filter((d) => d <= today).map((d, i) => {
    const o = dayOf(plan, plan.lessons[i]);
    return { d, topic: o.topic, unit: o.unit, art: o.art, goal: o.goal, std: o.std,
      items: o.boxes.filter((b) => b.on).map((b) => { const x = { t: b.t, p: b.p }; if (b.s) x.s = b.s; if (b.u) x.u = b.u; return x; }) };
  });
  return { today, first: cal.first, last: cal.last || '', next: dates.find((d) => d > today) || '', off: (cal.off || []).map((o) => ({ a: o.a, b: o.b, t: o.t })), days };
}

return { STANDARDS, PICTURES, topicInfo, cleanAg, cleanDay, boxName, boxesOf, dayOf, schoolDays, agendaFor };
})();

// The server side of the review pages (flashcards, live games, Class Pass, the
// leaderboard). Since 2026-11-19 they are part of the physical science site
// (physical-science-8.pages.dev): their pages are in its app/ folder, and
// Cloudflare Pages runs this file ("advanced mode") because build.mjs copies it,
// with server/pass-preview.js in front, to /_worker.js at the top of that site.
// It only sees the requests listed in /_routes.json, which build.mjs writes:
// /api/*, the flashcard and Host a game pages under /app/, and the Class Pass
// page (/pass/, for its link preview). Every other page is served as a plain
// file. The pages under /app/ were the vocabulary site's
// (vocabulary-room901.pages.dev, which now only sends visitors here); this file
// reads their addresses without the /app (APP), so /app/flashcards/my/<id>/ is
// the set /flashcards/my/<id>/, as it is kept in KV.
//
// What it does:
//   - keeps each flashcard set a teacher saves, so students see it straight
//     away, and slips it into the flashcard page as it is served
//   - keeps every picture added to a set, including one copied from a web
//     address, and serves it from this site so nothing is hotlinked
//   - keeps the sets the teacher makes himself, served from one shell page at
//     /flashcards/my/<id>/, and the folders he sorts sets into, which the
//     Flashcards page shows at the top
//   - checks the teacher password before anything can be changed
//   - keeps the words the teacher changed on the physical science site's
//     pages (/api/book-text/<page>), which those pages ask for as they open
//   - keeps the teacher's Assignment Launchpad list for that site's
//     /launchpad page (/api/launchpad), which only the teacher can see
//   - keeps the teacher's day-by-day lesson plans for that site's
//     /lesson-plans page (/api/lesson-plans), which only the teacher can see,
//     and gives students each day's agenda from them (/api/agenda: today and
//     earlier only, and only what he shows; the rules are in agenda.js)
//   - keeps the Extra Credit book list for that site's /extra-credit page
//     (/api/extra-credit-books: anyone reads it, only the teacher changes it)
//   - keeps the class calendar for that site's /calendar page
//     (/api/calendar: anyone reads the school years he shows, only the teacher changes it)
//   - keeps the screens that pop up after a student turns something in, for that site's
//     /screens page (/api/screens, teacher only; /api/screens/pick for a student's page; screens.js)
//   - keeps the Easter eggs hidden on that site's pages (/api/eggs: anyone reads the hidden spots, only the teacher
//     changes them on the /easter-eggs page; eggs.js)
//   - takes the class list from the teacher's Class List Google Sheet
//     (/api/classlist/sync, with the Class list key; /api/classlist for the teacher)
//   - keeps the guest code that lets a teacher from another school into that
//     site without Class Pass (/api/guest, /api/guest/code for the teacher)
//   - keeps the viewing code that lets another teacher watch the videos on
//     that site's /class-videos page, and nothing else (/api/class-videos,
//     /api/class-videos/code for the teacher)
//   - takes that site's bug reports and ideas (/api/pass/feedback, anyone)
//     for the teacher's Feedback inbox there (/api/feedback, teacher only)
//   - shows the teacher the nightly check of that site's videos and links
//     (/api/links, teacher only; the check itself runs on the game server,
//     game-server/src/links.js), keeps the replacements he picks (KV
//     link-swaps), which every page of that site gets with its words
//     (/api/book-text/<page>), and hands the Class List sheet the weekly
//     report to email him (/api/classlist/links, with the Class list key)
//   - keeps the multiple choice question sets Battle Royale plays
//     (/api/qsets), which only the teacher can see
//
// It needs two settings on the integrated-science-8 Pages project, described
// in textbook/README.md: a KV namespace bound as FLASHCARDS, and a secret
// called EDIT_PASSWORD. Without them the flashcards still work, from the book's
// own cards, and the editor falls back to saving in the teacher's browser.
//
// Live games (a Quizlet Live style race) run in a separate Worker,
// textbook/live-worker, because a Pages site cannot hold a Durable Object
// itself. This file reaches it through a Durable Object binding called LIVE:
// it makes a game for a signed in teacher, and passes every game connection
// straight through to that game.

const MAX_IMAGE = 5 * 1024 * 1024;
// Animated GIFs are often bigger than photos, so they may be twice the size.
const MAX_ANIMATED = 10 * 1024 * 1024;
const MAX_SET = 1024 * 1024;
const IMAGE_TYPES = ['image/png', 'image/jpeg', 'image/gif', 'image/webp', 'image/svg+xml', 'image/avif'];
const COOKIE = 'is8edit';
const SAFE = {
  'X-Content-Type-Options': 'nosniff',
  'Referrer-Policy': 'no-referrer',
  'X-Robots-Tag': 'noindex, nofollow'
};
// Only this site may frame these pages (its Review, Join a game and Leaderboard pages show them under its own top
// bar). The same rule is in the site's _headers, for /app/*.
const FRAMING = "frame-ancestors 'self'";
// The folder the review pages are in. Set and page addresses kept in KV are written without it.
const APP = '/app';
// The source of this site (app-source/, game-server/) is in the repository, not for visitors.
const SOURCE = /^\/(?:app-source|game-server)(?:\/|$)/;

export default {
  async fetch(request, env, ctx) {
    const url = new URL(request.url);
    // The Class Pass page, with its link preview for Google Classroom (pass-preview.js).
    if (url.pathname === '/pass' || url.pathname === '/pass/') return passPreview(request, env, ctx);
    // A test's or classwork's student page: the same preview, from its own link (testPreview there).
    if (url.pathname === '/pass/test/') return testPreview(request, env);
    if (SOURCE.test(url.pathname)) return new Response('Not found', { status: 404, headers: { 'content-type': 'text/plain' } });
    if (!url.pathname.startsWith('/api/') && !url.pathname.startsWith(APP + '/')) return env.ASSETS.fetch(request);
    if (url.pathname.startsWith('/api/')) {
      try {
        const res = await api(request, env, url, ctx);
        // A game connection (WebSocket) is passed back exactly as it came.
        return res.webSocket ? res : finish(res);
      } catch (error) {
        return finish(json({ error: 'Something went wrong on the site. Try again.' }, 500));
      }
    }
    try {
      return finish(await page(request, env, url));
    } catch (error) {
      return env.ASSETS.fetch(request);
    }
  }
};

function finish(res) {
  const out = new Response(res.body, res);
  for (const [k, v] of Object.entries(SAFE)) out.headers.set(k, v);
  // Added to a policy the response already has (an uploaded picture's), not in place of it.
  const policy = out.headers.get('content-security-policy');
  if (!(policy || '').includes('frame-ancestors')) out.headers.set('content-security-policy', policy ? `${policy}; ${FRAMING}` : FRAMING);
  return out;
}

function json(body, status = 200, extra = {}) {
  return new Response(JSON.stringify(body), {
    status,
    headers: { 'content-type': 'application/json; charset=utf-8', 'cache-control': 'no-store', ...extra }
  });
}

const cloudReady = (env) => Boolean(env.FLASHCARDS && env.EDIT_PASSWORD);

// The sets that exist: the book's, written by build.mjs as
// [{ id, title, unit, chapter, path }], then the teacher's own
// [{ id, title, path, own: true }]. A book set taken off the Flashcards page
// is still here, so a game or Combine that uses it keeps working.
async function registry(env, url, lib) {
  const res = await env.ASSETS.fetch(new URL(APP + '/assets/flashcard-sets.json', url));
  const book = res.ok ? await res.json() : [];
  if (!env.FLASHCARDS) return book;
  lib = lib || await library(env, url);
  const current = new Map(lib.sets.map(s => [s.id, s]));
  return book.map(s => ({...s, ...current.get(s.id)})).concat(lib.sets.filter((s) => !s.book).map((s) => ({ id: s.id, title: s.title, path: s.path, own: true, count: s.count })));
}

/* ---------------- the library: every folder and set ---------------- */

// The Flashcards page is the teacher's own library (Gennaro, 2026-09-28),
// kept in one KV entry, "library":
//   v:       3
//   folders: [{ id, name, parent, icon?, accent? }]  parent is null or a
//            top folder, so folders go two deep at most; order is the order
//   sets:    [{ id, title, folder, path, count, terms, icon, book?, chapter? }]
//            icon: a picture from assets/icons.js ('' for the two cards)
//   removed: [ids of the starting sets taken off the page]
// Until he changes something it is the build's starting library
// (assets/flashcard-library.json: a folder per unit holding a set per
// chapter, empty where the book has no cards yet). A set he makes keeps its
// cards under "set:<id>", like a book set's saved edits.
const CHAPTER_ID = /^glossary-u\d+-t\d+$/;
const OWN_ID = /^my-[a-z0-9]{8}$/;
const COLOR = /^#[0-9a-fA-F]{6}$/;
const ICON_KEY = /^(?:[a-z0-9-]{1,40}|\/api\/images\/[0-9a-f]{64})$/;
const isPicture = (icon) => /^\/api\/images\/[0-9a-f]{64}$/.test(icon || '');
const FOLDER_ID = /^f-[a-z0-9-]{2,24}$/;
const ownPath = (id) => '/flashcards/my/' + id + '/';

// A set's address is its name (2026-10-13): "👓Frame of Reference👓" is /flashcards/frame-of-reference/,
// which sends the browser on to the set's own page. Two sets with the same name are -2, -3, in library
// order. A renamed set keeps answering to its old addresses (oldNames), and /flashcards/my/<id>/ still
// works, so links already given out keep working.
const slugOf = (title) => String(title || '').normalize('NFKD').toLowerCase().replace(/&/g, ' and ')
  .replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '').slice(0, 60).replace(/-+$/, '');
const NOT_NAMES = ['my', 'draw-test', 'questions']; // folders of the flashcard pages themselves
function setNames(lib) {
  const used = new Set(NOT_NAMES), names = new Map();
  for (const s of lib.sets) {
    const base = slugOf(s.title) || s.id;
    let name = base;
    for (let n = 2; used.has(name); n++) name = base + '-' + n;
    used.add(name);
    names.set(s.id, name);
  }
  return names;
}
function setByName(lib, name) {
  const names = setNames(lib);
  return lib.sets.find((s) => names.get(s.id) === name) || lib.sets.find((s) => (s.oldNames || []).includes(name)) || null;
}
// Called before a set's title changes, with the names from before the change.
function keepOldName(set, names, title) {
  const was = names.get(set.id);
  if (!was || title === set.title) return;
  set.oldNames = [was].concat((set.oldNames || []).filter((x) => x !== was)).slice(0, 20);
}
const nameMeta = (lib, set) => `<meta name="set-address" content="/flashcards/${escHTML(setNames(lib).get(set.id) || '')}/">`;
const rid = (n) => [...crypto.getRandomValues(new Uint8Array(n))].map((x) => 'abcdefghijklmnopqrstuvwxyz0123456789'[x % 36]).join('');
const cleanText = (v, max) => String(v == null ? '' : v).replace(/\s+/g, ' ').trim().slice(0, max);
const termsOf = (cards) => cards.map((c) => String(c.term || '').slice(0, 80)).filter(Boolean).slice(0, 400);

async function startingLibrary(env, url) {
  try {
    const res = await env.ASSETS.fetch(new URL(APP + '/assets/flashcard-library.json', url));
    if (res.ok) return await res.json();
  } catch { /* fall through */ }
  return { v: 2, folders: [], sets: [], removed: [] };
}

async function library(env, url) {
  const start = await startingLibrary(env, url);
  let lib = env.FLASHCARDS ? await env.FLASHCARDS.get('library', 'json') : null;
  if (lib && lib.v === 2) lib = withoutChapterFolders(lib, start);
  else if (!lib || lib.v !== 3) lib = fromFirstVersion(lib, start);
  lib.removed = Array.isArray(lib.removed) ? lib.removed : [];
  for (const folder of start.folders) {
    if (start.sets.some(s => s.folder === folder.id && !lib.removed.includes(s.id) && !lib.sets.some(x => x.id === s.id)) && !lib.folders.some(f => f.id === folder.id)) lib.folders.push({...folder});
  }
  // A chapter's set takes the chapter's picture until the teacher picks one.
  lib.sets.forEach((x) => {
    if (x.icon !== undefined) return;
    const was = start.sets.find((y) => y.id === x.id || (x.chapter && y.chapter === x.chapter));
    x.icon = (was && was.icon) || '';
  });
  for (const s of start.sets) {
    if (lib.sets.some((x) => x.id === s.id) || lib.removed.includes(s.id)) continue;
    // Cards the book gains later for a chapter take the place of its empty
    // set; if the teacher already filled that set, his stays and the book's
    // is left off.
    const mine = s.book && lib.sets.find((x) => x.chapter === s.chapter && !x.book);
    if (mine) {
      if (!mine.count) lib.sets[lib.sets.indexOf(mine)] = { ...s, title: mine.title, folder: mine.folder };
      continue;
    }
    lib.sets.push({ ...s, folder: lib.folders.some((f) => f.id === s.folder) ? s.folder : null });
  }
  return lib;
}

// The second version (also 2026-09-28) had a folder per chapter inside each
// unit. Gennaro asked for the chapters to be sets in the unit folder instead:
// what was in a chapter folder moves up into its unit, a chapter with no
// set gets its empty one, and the chapter folders go. Folders he made stay.
function withoutChapterFolders(lib, start) {
  const chapterFolder = {};
  start.sets.forEach((s) => { if (s.chapter) chapterFolder['f-' + s.chapter] = s; });
  const gone = (id) => Boolean(chapterFolder[id]) && lib.folders.some((f) => f.id === id);
  const folderOf = (id) => lib.folders.find((f) => f.id === id);
  const unitOf = (id) => { const f = folderOf(id); return (f && f.parent) || chapterFolder[id].folder; };
  lib.sets.forEach((s) => {
    const was = start.sets.find((x) => x.id === s.id);
    if (was && was.chapter) s.chapter = was.chapter;
    if (gone(s.folder)) { if (!s.chapter) s.fromChapter = chapterFolder[s.folder].chapter; s.folder = unitOf(s.folder); }
  });
  start.sets.forEach((s) => {
    if (s.book || lib.sets.some((x) => x.id === s.id || x.chapter === s.chapter)) return;
    lib.sets.push({ ...s, folder: gone('f-' + s.chapter) ? unitOf('f-' + s.chapter) : (folderOf(s.folder) ? s.folder : null) });
  });
  lib.folders = lib.folders.filter((f) => !chapterFolder[f.id]);
  // In each folder, the chapter sets first in chapter order, then the rest as they were.
  const rank = {};
  start.sets.forEach((s, i) => { rank[s.chapter] = i; });
  const byFolder = new Map();
  lib.sets.forEach((s) => {
    if (!byFolder.has(s.folder || '')) byFolder.set(s.folder || '', []);
    byFolder.get(s.folder || '').push(s);
  });
  lib.sets = [];
  for (const group of byFolder.values()) {
    const key = (s) => rank[s.chapter || s.fromChapter];
    const ch = group.filter((s) => key(s) !== undefined).sort((a, b) => key(a) - key(b));
    lib.sets.push(...ch, ...group.filter((s) => key(s) === undefined));
  }
  lib.sets.forEach((s) => { delete s.fromChapter; });
  lib.v = 3;
  return lib;
}

// The first version (2026-09-28, the same day) had flat folders and a list of
// own sets; they join the starting library as top folders and loose sets.
function fromFirstVersion(old, start) {
  const lib = JSON.parse(JSON.stringify(start));
  if (!old) return lib;
  const place = old.place || {};
  (old.folders || []).forEach((f) => lib.folders.push({ id: f.id, name: f.name, parent: null }));
  const has = (id) => lib.folders.some((f) => f.id === id);
  lib.sets.forEach((s) => { if (place[s.id] && has(place[s.id])) s.folder = place[s.id]; });
  (old.own || []).forEach((o) => lib.sets.push({ id: o.id, title: o.title, folder: has(place[o.id]) ? place[o.id] : null, path: ownPath(o.id), count: o.count || 0, terms: o.terms || [] }));
  return lib;
}

const saveLibrary = (env, lib) => env.FLASHCARDS.put('library', JSON.stringify(lib));

// What a student needs to draw the page.
function publicLibrary(lib) {
  return {
    folders: lib.folders,
    sets: lib.sets.map((s) => ({ id: s.id, title: s.title, folder: s.folder, path: s.path, count: s.count || 0, terms: s.terms || [], icon: s.icon || '' }))
  };
}

const folderOk = (lib, id) => lib.folders.some((f) => f.id === id);

async function createSet(request, env, url) {
  let body;
  try { body = await request.json(); } catch { body = null; }
  const title = cleanText(body && body.title, 80) || 'Untitled set';
  const lib = await library(env, url);
  if (lib.sets.length >= 400) return json({ error: 'There are 400 sets already. Delete one you do not need first.' }, 400);
  const id = 'my-' + rid(8);
  const saved = Date.now();
  await env.FLASHCARDS.put('set:' + id, JSON.stringify({ cards: [], base: '', title, saved }), { metadata: { saved, count: 0 } });
  const folder = String((body && body.folder) || '');
  lib.sets.push({ id, title, folder: folderOk(lib, folder) ? folder : null, path: ownPath(id), count: 0, terms: [], icon: '', saved });
  await saveLibrary(env, lib);
  return json({ id, path: ownPath(id) });
}

// A set the teacher made is deleted with its cards. A book set comes off the
// Flashcards page, and its saved edits go too.
async function removeSet(env, url, id) {
  const lib = await library(env, url);
  const s = lib.sets.find((x) => x.id === id);
  lib.sets = lib.sets.filter((x) => x.id !== id);
  if (s && (s.book || s.chapter) && !lib.removed.includes(id)) lib.removed.push(id);
  await saveLibrary(env, lib);
  await env.FLASHCARDS.delete('set:' + id);
  return json(lib);
}

// The folders, and the name, folder and order of each set, as the
// Flashcards page sends them. Counts and terms stay the server's own.
async function putLibrary(request, env, url) {
  let body;
  try { body = await request.json(); } catch { body = null; }
  const bad = (msg) => json({ error: msg || 'Those changes could not be saved. Reload the page and try again.' }, 400);
  if (!body || !Array.isArray(body.folders) || !Array.isArray(body.sets) || body.folders.length > 300) return bad();
  const lib = await library(env, url);
  const folders = [];
  for (const f of body.folders) {
    const id = String((f && f.id) || '');
    if (!FOLDER_ID.test(id) || folders.some((x) => x.id === id)) return bad();
    const old = lib.folders.find((x) => x.id === id) || {};
    const keep = { id, name: cleanText(f.name, 80) || 'Untitled folder', parent: f.parent ? String(f.parent) : null };
    // The folder's picture: one the teacher picked ('' for the plain folder), or the one it had.
    if (typeof f.icon === 'string' && (f.icon === '' || ICON_KEY.test(f.icon))) { if (f.icon) keep.icon = f.icon; }
    else if (old.icon) keep.icon = old.icon;
    // The folder's color: one the teacher picked, or the one it had.
    if (typeof f.accent === 'string' && COLOR.test(f.accent)) keep.accent = f.accent.toLowerCase();
    else if (f.accent === '') delete keep.accent;
    else if (old.accent) keep.accent = old.accent;
    folders.push(keep);
  }
  for (const f of folders) {
    if (!f.parent) continue;
    const p = folders.find((x) => x.id === f.parent);
    if (!p || p.id === f.id || p.parent) return bad('A folder can go inside a top folder only, not inside a folder that is already inside another.');
  }
  const sets = [], names = setNames(lib);
  for (const s of body.sets) {
    const cur = lib.sets.find((x) => x.id === String((s && s.id) || ''));
    if (!cur || sets.includes(cur)) continue;
    const title = cleanText(s.title, 80) || cur.title;
    keepOldName(cur, names, title);
    cur.title = title;
    if (typeof s.icon === 'string' && (s.icon === '' || ICON_KEY.test(s.icon))) cur.icon = s.icon;
    cur.folder = folders.some((f) => f.id === s.folder) ? s.folder : null;
    sets.push(cur);
  }
  lib.sets.forEach((cur) => { if (!sets.includes(cur)) { if (!folders.some((f) => f.id === cur.folder)) cur.folder = null; sets.push(cur); } });
  lib.folders = folders;
  lib.sets = sets;
  lib.v = 3;
  await saveLibrary(env, lib);
  return json(lib);
}

async function newFolder(request, env, url) {
  let body;
  try { body = await request.json(); } catch { body = null; }
  const lib = await library(env, url);
  if (lib.folders.length >= 300) return json({ error: 'There are 300 folders already.' }, 400);
  const parent = String((body && body.parent) || '');
  const p = lib.folders.find((f) => f.id === parent);
  if (parent && (!p || p.parent)) return json({ error: 'A folder can go inside a top folder only.' }, 400);
  lib.folders.push({ id: 'f-' + rid(8), name: cleanText(body && body.name, 80) || 'Untitled folder', parent: p ? p.id : null });
  lib.v = 3;
  await saveLibrary(env, lib);
  return json(lib);
}

// A set's page takes its folder's color (Gennaro, 2026-09-29), or the color
// of the folder that one is in: the page's accent, a darker one for text and
// links, and a light tint for backgrounds, as book.css has for each unit.
function folderColor(lib, set) {
  let f = lib.folders.find((x) => x.id === set.folder);
  while (f && !f.accent && f.parent) f = lib.folders.find((x) => x.id === f.parent);
  return f && COLOR.test(f.accent || '') ? f.accent : '';
}
function colorStyle(hex) {
  const n = parseInt(hex.slice(1), 16);
  const rgb = [(n >> 16) & 255, (n >> 8) & 255, n & 255];
  const mix = (to, t) => '#' + rgb.map((c) => Math.round(c + (to - c) * t).toString(16).padStart(2, '0')).join('');
  return `--accent:${hex};--accent-dark:${mix(0, 0.3)};--accent-tint:${mix(255, 0.9)};--unit:${hex}`;
}

// "Flashcards > Unit 1 > Chapter 1": the folders a set sits in, as links.
function crumbs(lib, set) {
  const trail = [];
  let f = lib.folders.find((x) => x.id === set.folder);
  while (f && trail.length < 3) { trail.unshift(f); f = lib.folders.find((x) => x.id === f.parent); }
  return `<a href="${APP}/flashcards/">Review</a>` + trail.map((x) => `<span aria-hidden="true">&rsaquo;</span><a href="${APP}/flashcards/#folder-${escHTML(x.id)}">${escHTML(x.name)}</a>`).join('');
}

/* ---------------- flashcard pages ---------------- */

// Serve the page as built, plus the saved set in a #fcCloud block right after
// the book's own #fcData block. The page script prefers the saved set.
async function page(request, env, url) {
  // Always fetch the whole page, never "unchanged since last time": a student
  // who opened the page before the teacher saved must get the new set.
  const headers = new Headers(request.headers);
  headers.delete('if-none-match');
  headers.delete('if-modified-since');
  // The address without /app (see APP): /flashcards/..., /live/
  const inner = url.pathname.startsWith(APP + '/') ? url.pathname.slice(APP.length) : url.pathname;
  const own = /^\/flashcards\/my\/([^/]+)(\/(?:index\.html)?)?$/.exec(inner);
  if (own) return ownPage(request, env, url, own);
  // A set's name (/flashcards/frame-of-reference/) goes on to the set; the #learn or #folder part comes along.
  const named = /^\/flashcards\/([a-z0-9-]+)\/?$/.exec(inner);
  if (named && env.FLASHCARDS && !NOT_NAMES.includes(named[1])) {
    const s = setByName(await library(env, url), named[1]);
    if (!s || !s.path) return gone();
    return Response.redirect(new URL(APP + s.path + url.search, url).toString(), 302);
  }
  const res = await env.ASSETS.fetch(new Request(request, { headers }));
  if (!env.FLASHCARDS || request.method !== 'GET' || res.status !== 200) return res;
  if (!(res.headers.get('content-type') || '').includes('text/html')) return res;
  const path = inner.replace(/index\.html$/, '');
  const lib = await library(env, url);
  if (path === '/flashcards/') return fresh(withLibrary(res, lib));
  if (path === '/live/') return fresh(withOwnSets(res, lib));
  const entry = (await registry(env, url, lib)).find((s) => s.path === path);
  if (!entry) return res;
  const saved = await env.FLASHCARDS.get('set:' + entry.id, 'json');
  const mine = lib.sets.find((s) => s.id === entry.id);
  let rw = new HTMLRewriter();
  if (saved) {
    const block = `<script type="application/json" id="fcCloud">${safeJSON(saved)}</script>`;
    rw = rw.on('script#fcData', { element(el) { el.after(block, { html: true }); } });
  }
  if (mine) {
    // The set's name and folders as the teacher has them now, and its address by name.
    rw = rw.on('head', { element(el) { el.append(nameMeta(lib, mine), { html: true }); } })
      .on('nav.fc-crumbs', { element(el) { el.setInnerContent(crumbs(lib, mine), { html: true }); } })
      .on('h1#fcTitle', { element(el) { el.setInnerContent(mine.title); } })
      .on('body', { element(el) { const c = folderColor(lib, mine); if (c) el.setAttribute('style', colorStyle(c)); } })
      .on('div.hero-icon', {
        element(el) {
          // The teacher's own picture, or one of the book's drawings (icons.js draws those).
          if (isPicture(mine.icon)) { el.removeAttribute('data-icon'); el.setInnerContent(`<img src="${mine.icon}" alt="">`, { html: true }); }
          else el.setAttribute('data-icon', mine.icon || 'set');
        }
      })
      .on('title', { element(el) { el.setInnerContent(mine.title + ' Flashcards' + " | Physical Science 8"); } });
  }
  return fresh(rw.transform(res));
}

const HTML_ESC = { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' };
const escHTML = (v) => String(v).replace(/[&<>"']/g, (ch) => HTML_ESC[ch]);
const safeJSON = (v) => JSON.stringify(v).replace(/</g, '\\u003c');

const gone = () => new Response('<!doctype html><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><title>Set not found</title><body style="font-family:system-ui,sans-serif;max-width:560px;margin:60px auto;padding:0 16px;line-height:1.5"><h1>That set is not here</h1><p>It may have been deleted, or the address is not quite right.</p><p><a href="' + APP + '/flashcards/">See every flashcard set</a></p>', { status: 404, headers: { 'content-type': 'text/html; charset=utf-8', 'cache-control': 'no-store' } });

// A set the teacher made: the shell page (flashcards/my/set/) with this set
// written into its __SET_...__ marks.
async function ownPage(request, env, url, m) {
  if (!env.FLASHCARDS || !(OWN_ID.test(m[1]) || CHAPTER_ID.test(m[1]))) return gone();
  // Picture and link paths on the page need the closing slash.
  if (!m[2]) return Response.redirect(new URL(url.pathname + '/' + url.search, url).toString(), 302);
  if (request.method !== 'GET' && request.method !== 'HEAD') return json({ error: 'Not found.' }, 404);
  const id = m[1];
  const [lib, saved] = await Promise.all([library(env, url), env.FLASHCARDS.get('set:' + id, 'json')]);
  const meta = lib.sets.find((s) => s.id === id);
  // A chapter's empty set has nothing saved until the teacher adds cards.
  if (!meta) return gone();
  const shell = await env.ASSETS.fetch(new URL(APP + '/flashcards/my/set/', url));
  if (!shell.ok) return shell;
  const cards = saved && Array.isArray(saved.cards) ? saved.cards : CHAPTER_ID.test(id) ? await chapterCards(env, url, id) : [];
  const title = meta.title;
  const slug = title.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '').slice(0, 40) || 'my-set';
  const data = { id, title, where: '', subject: '', own: OWN_ID.test(id), file: slug + '-flashcards', cards };
  const color = folderColor(lib, meta);
  const html = (await shell.text())
    .replace('</head>', nameMeta(lib, meta) + '</head>')
    .replace('<body>', color ? `<body style="${colorStyle(color)}">` : '<body>')
    .split('"__SET_DATA__"').join(safeJSON(data))
    .split('__SET_CRUMBS__').join(crumbs(lib, meta))
    .split('<div class="hero-icon" data-icon="__SET_ICON__"></div>').join(isPicture(meta.icon) ? `<div class="hero-icon"><img src="${meta.icon}" alt=""></div>` : '<div class="hero-icon" data-icon="__SET_ICON__"></div>')
    .split('__SET_ICON__').join(escHTML(meta.icon || 'set'))
    .split('__SET_ID__').join(id)
    .split('__SET_TITLE__').join(escHTML(title))
    .split('__SET_COUNT__ terms').join(cards.length + (cards.length === 1 ? ' term' : ' terms'))
    .split('__SET_COUNT__').join(String(cards.length));
  const headers = new Headers(shell.headers);
  headers.set('content-type', 'text/html; charset=utf-8');
  return fresh(new Response(html, { status: 200, headers }));
}

// The Flashcards page: the library goes in a #fxLibrary block, which
// flashcards.js draws in place of the build's starting one.
function withLibrary(res, lib) {
  const block = `<script type="application/json" id="fxLibrary">${safeJSON(publicLibrary(lib))}</script>`;
  return new HTMLRewriter().on('script#fxData', { element(el) { el.after(block, { html: true }); } }).transform(res);
}

// The host page: the teacher's own sets join the book's in the set menu.
function withOwnSets(res, lib) {
  const own = lib.sets.filter((s) => !s.book || CHAPTER_ID.test(s.id));
  if (!own.length) return res;
  const opts = own.map((s) => `<option value="${escHTML(s.id)}">${escHTML(s.title)} (${s.count || 0} ${s.count === 1 ? 'term' : 'terms'})</option>`).join('');
  let list = null;
  return new HTMLRewriter()
    .on('select#lvSet', { element(el) { el.append(`<optgroup label="Flashcard sets">${opts}</optgroup>`, { html: true }); } })
    .on('script#lvSets', {
      text(t) {
        // The block arrives in pieces; it is rewritten once it is whole.
        list = (list || '') + t.text;
        if (!t.lastInTextNode) { t.remove(); return; }
        let book = [];
        try { book = JSON.parse(list); } catch { book = []; }
        t.replace(safeJSON(book.concat(own.map((s) => ({ id: s.id, title: s.title, where: s.book ? 'Chapter glossary' : 'Your own set', count: s.count || 0, terms: s.terms })))), { html: true });
      }
    })
    .transform(res);
}

// No validator on a flashcard page, so the browser asks again every time.
function fresh(res) {
  const headers = new Headers(res.headers);
  headers.delete('etag');
  headers.delete('last-modified');
  headers.delete('content-length');
  headers.set('cache-control', 'no-cache');
  return new Response(res.body, { status: res.status, headers });
}

/* ---------------- the API ---------------- */

async function api(request, env, url, ctx) {
  const [a, b, c] = url.pathname.slice('/api/'.length).split('/');
  const method = request.method;

  if (a === 'session' && method === 'GET') {
    // storage and password say which of the two settings the site can see,
    // never what they hold, so a missing one is easy to spot.
    return json({ cloud: cloudReady(env), editor: await isEditor(request, env), storage: Boolean(env.FLASHCARDS), password: Boolean(env.EDIT_PASSWORD), live: Boolean(env.LIVE), draw: Boolean(env.AI), pass: Boolean(env.LIVE) });
  }
  // Joining a live game needs no sign in: the code is the way in. A student
  // signed in with Class Pass sends their sign-in key too (?pass=), and the
  // game is told who they are, so the result can go on the leaderboard.
  if (a === 'live' && b && c === 'ws' && method === 'GET') {
    if (!env.LIVE) return json({ error: 'Live games are not switched on yet.' }, 503);
    if (!/^[A-Z2-9]{6}$/.test(b.toUpperCase()) || request.headers.get('Upgrade') !== 'websocket') return json({ error: 'Not found.' }, 404);
    const headers = new Headers(request.headers);
    headers.delete('X-Pass-Student');
    const pass = url.searchParams.get('pass') || '';
    if (/^[0-9a-f]{64}$/.test(pass)) {
      const r = await board(env, 'check', { token: pass }).catch(() => null);
      const me = r && r.data && r.data.me;
      if (me) headers.set('X-Pass-Student', JSON.stringify({ email: me.email, name: me.name }));
    }
    return env.LIVE.get(env.LIVE.idFromName(b.toUpperCase())).fetch(new Request(request, { headers }));
  }
  // A Video Check live lesson room (game-server/src/vcroom.js, 2026-12-18): the projector's live lesson screen
  // (with its host key) and every student's page in that period hold a WebSocket to it, so a question reaches
  // the whole class at once. The room name comes from the Video Check sheet; the room checks the host key itself.
  if (a === 'vclive' && b && c === 'ws' && method === 'GET') {
    if (!env.LIVE) return json({ error: 'Live games are not switched on yet.' }, 503);
    if (!/^[0-9a-f]{40}$/.test(b) || request.headers.get('Upgrade') !== 'websocket') return json({ error: 'Not found.' }, 404);
    return env.LIVE.get(env.LIVE.idFromName('vc:' + b)).fetch(request);
  }
  // Check answer in the assignments program (game-server/src/checkroom.js, 2026-12-29). Google's server fills the room; a student's page asks it with
  // the signed ticket it got there. The room checks both itself. Kept near California: every student is there.
  if (a === 'check' && b && !c && method === 'POST') {
    if (!env.LIVE) return json({ error: 'off' }, 503);
    if (!/^[0-9a-f]{40}$/.test(b)) return json({ error: 'Not found.' }, 404);
    return env.LIVE.get(env.LIVE.idFromName('qc:' + b), { locationHint: 'wnam' }).fetch(request);
  }
  // The start screen of an assignment, before Google has answered (cover.js).
  if (a === 'cover' && b && !c) return coverApi(request, env, ctx, url, b);
  // The article beside its questions, for a page that has the article's own code (cover.js).
  if (a === 'article' && b && c) return articleApi(request, env, ctx, url, b, c);
  // The screen that pops up after a student turns something in (screens.js).
  if (a === 'screens' && b === 'pick' && !c && method === 'POST') return screensPick(request, env);
  // Class TV: what the TV reads, and its live line (tv.js).
  if (a === 'tv' && (!b || b === 'ws') && !c && method === 'GET') return tvOpen(request, env, b);
  // The Easter eggs hidden on the pages (eggs.js).
  if (a === 'eggs' && !b && method === 'GET') return eggsForPages(env);
  // Class Pass and the class leaderboard (no teacher password needed for these).
  if (a === 'pass') return passApi(request, env, url, b);
  if (a === 'board' && !b && method === 'GET') return boardsApi(request, env, url);
  if (a === 'images' && b && b !== 'search' && !c && method === 'GET') return getImage(env, b);
  // The words changed on a page of the physical science site: anyone may read them (that site asks).
  if (a === 'book-text' && b && !c && method === 'GET') return getBookText(env, b);
  // The Extra Credit book list: anyone may read it (only the teacher changes it, below).
  if (a === 'extra-credit-books' && !b && method === 'GET') return getExtraCreditBooks(env);
  // The class calendar: anyone may read the school years the teacher shows (only the teacher changes it, below).
  if (a === 'calendar' && !b && method === 'GET') return getCalendar(request, env);
  // The daily agenda, made from the teacher's Lesson Plans: today and the days before it, never a day that has not come yet.
  if (a === 'agenda' && !b && method === 'GET') return getAgenda(env);
  // A review game's Google Sheet sends its students' points (with the key from the teacher's Leaderboard page).
  if (a === 'review' && b === 'results' && !c && method === 'POST') return reviewResults(request, env);
  // The teacher's Class List Google Sheet sends the class list (with the Class list key from the Leaderboard page).
  if (a === 'classlist' && b === 'sync' && !c && method === 'POST') return classListSync(request, env);
  // ... and asks for the nightly link check's weekly report, to email it (the same key).
  if (a === 'classlist' && b === 'links' && !c && method === 'POST') return classListLinks(request, env);
  // ... and, for the Launchpad's completion numbers, which results sheets are on the saved Launchpad list (the same key; IDs only).
  if (a === 'classlist' && b === 'launchpad' && !c && method === 'POST') return classListLaunchpad(request, env);

  if (!cloudReady(env)) return json({ error: 'Saving to the site is not switched on yet.' }, 503);
  // A page on another site can post a form here but cannot add this header,
  // so nothing can be changed from outside the editor.
  if (method !== 'GET' && request.headers.get('X-IS8-Editor') !== '1') return json({ error: 'Not allowed.' }, 403);

  // A guest's way into the physical science site (the guest code; no teacher password needed).
  if (a === 'guest' && !b) return guestApi(request, env);
  // Another teacher's way into the Class videos page (the viewing code; it opens nothing else).
  if (a === 'class-videos' && !b) return classVideosApi(request, env);
  if (a === 'login' && method === 'POST') return login(request, env);
  if (a === 'logout' && method === 'POST') return signedCookies(json({ ok: true }), '', 0);
  if (!(await isEditor(request, env))) return json({ error: 'Sign in with the teacher password first.' }, 401);

  // Only the teacher hosts a game (Donny, 2026-10-14; students could before).
  if (a === 'live' && b === 'create' && method === 'POST') return liveCreate(request, env, url);
  // Mole Hunt's Teacher Remote (2026-11-15): the teacher's phone, signed in
  // with the teacher password, is given the game's host key.
  if (a === 'live' && b && c === 'remote' && method === 'GET') {
    if (!env.LIVE) return json({ error: 'Live games are not switched on yet.' }, 503);
    if (!/^[A-Z2-9]{6}$/.test(b.toUpperCase())) return json({ error: 'That is not a game code.' }, 404);
    const res = await env.LIVE.get(env.LIVE.idFromName(b.toUpperCase())).fetch('https://live/hostkey');
    const d = await res.json().catch(() => ({}));
    return res.ok ? json({ hostKey: d.hostKey, kind: d.kind }) : json({ error: d.error || 'There is no game with that code.' }, 404);
  }
  if (a === 'qsets' && !c) return qsetsApi(request, env, b);
  // Which Review folder a question set shows in (Donny, 2026-11-27: question sets in the folders, only for him).
  if (a === 'qsets' && b && c === 'folder' && method === 'PUT') return qsetFolder(request, env, b);

  if (a === 'book-text' && b && !c && method === 'PUT') return putBookText(request, env, b);
  if (a === 'launchpad' && !b && method === 'GET') return getLaunchpad(env);
  if (a === 'launchpad' && !b && method === 'PUT') return putLaunchpad(request, env);
  if (a === 'lesson-plans' && !b && method === 'GET') return getLessonPlans(env);
  if (a === 'lesson-plans' && !b && method === 'PUT') return putLessonPlans(request, env);
  if (a === 'lesson-plans' && b === 'earlier' && !c && method === 'GET') return getLessonPlansEarlier(env);
  if (a === 'extra-credit-books' && !b && method === 'PUT') return putExtraCreditBooks(request, env);
  if (a === 'extra-credit-books' && b === 'earlier' && !c && method === 'GET') return getExtraCreditBooksEarlier(env);
  if (a === 'calendar' && !b && method === 'PUT') return putCalendar(request, env);
  if (a === 'calendar' && b === 'earlier' && !c && method === 'GET') return getCalendarEarlier(env);
  if (a === 'screens' && !c && (!b || b === 'earlier')) return screensApi(request, env, b);
  if (a === 'eggs' && !c && (!b || b === 'all' || b === 'earlier')) return eggsApi(request, env, b);
  if (a === 'tv' && b && !c && method === 'PUT') return tvPut(request, env, b);
  if (a === 'guest' && b === 'code' && !c) return guestCodeApi(request, env, 'guest-pass');
  if (a === 'class-videos' && b === 'code' && !c) return guestCodeApi(request, env, 'video-guest');
  if (a === 'roster') return rosterApi(request, env, url, b);
  if (a === 'feedback' && !c) return feedbackApi(request, env, url, b);
  if (a === 'links' && !c) return linksApi(request, env, b);
  if (a === 'board' && b === 'unit' && !c && method === 'PUT') return putBoardUnit(request, env, url);
  if (a === 'review' && b === 'key' && !c && method === 'GET') return json({ key: await reviewKey(env) });
  if (a === 'review' && b === 'games' && !c && method === 'GET') return reviewGamesApi(env, url);
  if (a === 'review' && b === 'current' && !c && method === 'PUT') return putReviewCurrent(request, env);
  if (a === 'classlist' && !b && method === 'GET') return classListGet(env);
  if (a === 'suggest' && !b && method === 'GET') return suggest(env, url);
  if (a === 'images' && b === 'search' && !c && method === 'GET') return imageSearch(url, env);
  if (a === 'sets' && !b && method === 'GET') return listSets(env, url);
  if (a === 'sets' && !b && method === 'POST') return createSet(request, env, url);
  if (a === 'library' && !b && method === 'GET') return json(await library(env, url));
  if (a === 'library' && !b && method === 'PUT') return putLibrary(request, env, url);
  if (a === 'library' && b === 'folders' && !c && method === 'POST') return newFolder(request, env, url);
  if (a === 'sets' && b && !c) {
    if (method === 'GET' && isCombinedSelection(b)) {
      const deck = await combinedSet(env, url, b);
      return deck ? json(deck) : json({ error: 'Unknown flashcard selection.' }, 400);
    }
    if (!(await registry(env, url)).some((s) => s.id === b)) return json({ error: 'There is no set with that name.' }, 404);
    if (method === 'GET') return getSet(env, url, b);
    if (method === 'PUT') return putSet(request, env, b);
    if (method === 'DELETE') {
      // Delete: a set the teacher made is deleted, and ?remove takes a book
      // set off the Flashcards page. Otherwise a book set goes back to the
      // book's cards ("Undo all my changes").
      if (OWN_ID.test(b) || url.searchParams.has('remove')) return removeSet(env, url, b);
      await env.FLASHCARDS.delete('set:' + b);
      const [lib, start] = await Promise.all([library(env, url), startingLibrary(env, url)]);
      const now = lib.sets.find((s) => s.id === b), was = start.sets.find((s) => s.id === b);
      if (now && was) { Object.assign(now, { count: was.count, terms: was.terms }); await saveLibrary(env, lib); }
      return json({ ok: true });
    }
  }
  if (a === 'images' && !b && method === 'POST') {
    const buf = await readLimited(request, MAX_ANIMATED);
    if (!buf) return json({ error: 'That picture is bigger than 10 MB.' }, 413);
    return putImage(env, request.headers.get('content-type'), buf);
  }
  if (a === 'images' && b === 'from-url' && method === 'POST') return imageFromUrl(request, env);
  if (a === 'images' && b === 'draw' && method === 'POST') return drawImage(request, env);
  if (a === 'images' && b === 'scene' && method === 'POST') return drawScene(request, env);
  if (a === 'images' && b === 'try' && method === 'POST') return drawTry(request, env);
  return json({ error: 'Not found.' }, 404);
}

/* ---------------- the physical science site's own words ---------------- */

// The teacher can change the words on the physical science site's pages from that site (Donny,
// 2026-10-20). That site is plain files, so the changes are kept here, one KV entry per page
// (book-text:<page>, the page's address without .html), and each page asks for its own as it opens.
// A change is kept under the words it replaces (the kind of box and a short code made from its words,
// see page-text.js on that site), so it comes off by itself if that box's words change in the files.
// Its page puts the words in with only plain formatting (bold, italic, links, glossary terms).
const BOOK_SITE = 'https://physical-science-8.pages.dev';
const BOOK_PAGE = /^[a-z0-9][a-z0-9-]{0,79}$/;
const BOOK_BOX = /^[a-z][a-z0-9]{0,11}-[a-z0-9]{1,16}(?:-\d{1,4})?$/;
const MAX_BOOK_TEXT = 512 * 1024;

// The page also gets the replacements the teacher picked for videos and links that stopped working (links, from
// the nightly link check, KV link-swaps): { <the link as the page has it, or yt:<video id>>: { url, title, source } }.
async function getBookText(env, page) {
  const headers = { 'Access-Control-Allow-Origin': BOOK_SITE, Vary: 'Origin', 'cache-control': 'public, max-age=20' };
  if (!BOOK_PAGE.test(page)) return json({ error: 'There is no page with that name.' }, 404, headers);
  const [saved, links] = env.FLASHCARDS
    ? await Promise.all([env.FLASHCARDS.get('book-text:' + page, 'json'), env.FLASHCARDS.get('link-swaps', 'json')])
    : [null, null];
  return json({ edits: (saved && saved.edits) || {}, saved: (saved && saved.saved) || 0, links: (links && links.swaps) || {} }, 200, headers);
}

/* ---------------- the nightly link check (Donny, 2026-11-11) ---------------- */

// The physical science site's videos and web links are checked a few each night by the game server (Cron Trigger
// on the vocab-live Worker, game-server/src/links.js), which keeps everything with the class leaderboard. The
// teacher's Site check page there (site-check.html) comes here through the bridge:
//   GET  /api/links          everything (what is broken, the picks, the free limits)
//   POST /api/links/run      check some now (the same as a night's run)
//   POST /api/links/use      { key, url, own?, title? }  put a replacement in
//   POST /api/links/undo     { key }                     take it out again
//   POST /api/links/ok       { key, ok }                 it works after all (not listed as a problem)
//   POST /api/links/find     { key }                     look for replacements now (one Brave search)
//   POST /api/links/check    { key }                     check that one now
// Each answer carries the replacements in use (swaps); a copy is kept in KV link-swaps for the pages.
async function linksApi(request, env, b) {
  if (!env.LIVE) return needLive();
  const method = request.method;
  let body = {};
  if (method !== 'GET') { try { body = (await request.json()) || {}; } catch { body = {}; } }
  const key = String(body.key || '').slice(0, 1100);
  let r;
  if (!b && method === 'GET') r = await board(env, 'links-status', {});
  else if (b === 'run' && method === 'POST') r = await board(env, 'links-run', { manual: true });
  else if (b === 'use' && method === 'POST') {
    r = await board(env, 'links-use', { key, url: String(body.url || '').trim().slice(0, 1100), own: Boolean(body.own),
      title: String(body.title || '').slice(0, 200), source: String(body.source || '').slice(0, 120) });
  } else if (b === 'undo' && method === 'POST') r = await board(env, 'links-undo', { key });
  else if (b === 'ok' && method === 'POST') r = await board(env, 'links-ok', { key, ok: Boolean(body.ok) });
  else if (b === 'find' && method === 'POST') r = await board(env, 'links-find', { key });
  else if (b === 'check' && method === 'POST') r = await board(env, 'links-check', { key });
  else return json({ error: 'Not found.' }, 404);
  if (r.status === 200 && r.data && r.data.swaps && env.FLASHCARDS) await keepSwaps(env, r.data.swaps);
  return boardJSON(r);
}
// KV link-swaps follows the game server's list (written only when it changed).
async function keepSwaps(env, swaps) {
  const now = await env.FLASHCARDS.get('link-swaps', 'json');
  const same = JSON.stringify((now && now.swaps) || {}) === JSON.stringify(swaps);
  if (same) return;
  if (Object.keys(swaps).length) await env.FLASHCARDS.put('link-swaps', JSON.stringify({ swaps, saved: Date.now() }));
  else await env.FLASHCARDS.delete('link-swaps');
}

// The teacher sends every change on the page at once; the page's entry is replaced (or removed when
// nothing is changed any more).
async function putBookText(request, env, page) {
  if (!BOOK_PAGE.test(page)) return json({ error: 'There is no page with that name.' }, 404);
  const buf = await readLimited(request, MAX_BOOK_TEXT);
  if (!buf) return json({ error: 'That is too many changes for one page.' }, 413);
  let body;
  try { body = JSON.parse(new TextDecoder().decode(buf)); } catch { body = null; }
  const given = body && body.edits;
  if (!given || typeof given !== 'object' || Array.isArray(given)) return json({ error: 'Nothing to save.' }, 400);
  const edits = {};
  let count = 0;
  for (const [box, words] of Object.entries(given)) {
    if (!BOOK_BOX.test(box) || typeof words !== 'string' || words.length > 40000) return json({ error: 'One of the changes could not be saved.' }, 400);
    if (++count > 2000) return json({ error: 'That is too many changes for one page.' }, 413);
    edits[box] = words;
  }
  const saved = Date.now();
  if (count) await env.FLASHCARDS.put('book-text:' + page, JSON.stringify({ edits, saved }));
  else await env.FLASHCARDS.delete('book-text:' + page);
  return json({ ok: true, count, saved });
}

/* ---------------- the teacher's Assignment Launchpad ---------------- */

// The physical science site's /launchpad page (Donny, 2026-10-28): each assignment's student link and
// results sheet, for the teacher only. That site is plain files anyone can read, so the list is kept
// here (KV launchpad) and only goes to a browser signed in with the teacher password, through the bridge.
// The page sends the whole list each time; base is the saved time it started from, so a list changed
// on another device since is not overwritten.
const MAX_LAUNCHPAD = 256 * 1024;
const LP_ID = /^[a-z0-9]{6,20}$/;
const LP_LINK = /^https:\/\/[^\s"'<>]{1,1000}$/;
const LP_SHEET = /^[A-Za-z0-9_-]{20,100}$/;
const LP_DATE = /^\d{4}-\d{2}-\d{2}$/;
// A card may keep its sheet's Script ID (2026-11-10), for Update now on a sheet whose code is too old to say it.
const LP_SCRIPT = /^[\w-]{20,100}$/;
// Each type's badge on the Launchpad (2026-12-11, Donny: "I would like to be able to edit the buttons with the colors and
// abbreviations"): kinds = {type name: {abbr: 1 to 3 letters or digits, color: one of LP_COLORS,
// show: 'letters' (2026-12-23: a badge is the type's little picture unless it says letters)}}. Left out: the saved ones stay.
const LP_COLORS = ['blue', 'purple', 'green', 'orange', 'gold', 'pink', 'teal', 'red', 'gray'];
const LP_ABBR = /^[A-Za-z0-9]{1,3}$/;
function launchpadKinds(given) {
  if (!given || typeof given !== 'object' || Array.isArray(given)) return null;
  const out = {};
  const names = Object.keys(given);
  if (names.length > 60) return null;
  for (const name of names) {
    const k = name.trim().slice(0, 40), v = given[name];
    if (!k || !v || typeof v !== 'object') return null;
    const abbr = typeof v.abbr === 'string' ? v.abbr.trim() : '', color = typeof v.color === 'string' ? v.color : '';
    if ((abbr && !LP_ABBR.test(abbr)) || (color && !LP_COLORS.includes(color))) return null;
    const letters = v.show === 'letters';
    if (abbr || color || letters) out[k] = letters ? { abbr: abbr.toUpperCase(), color, show: 'letters' } : { abbr: abbr.toUpperCase(), color };
  }
  return out;
}

async function getLaunchpad(env) {
  const saved = await env.FLASHCARDS.get('launchpad', 'json');
  return json({ items: (saved && saved.items) || [], saved: (saved && saved.saved) || 0, kinds: (saved && saved.kinds) || {} });
}

async function putLaunchpad(request, env) {
  const buf = await readLimited(request, MAX_LAUNCHPAD);
  if (!buf) return json({ error: 'That list is too long to save.' }, 413);
  let body;
  try { body = JSON.parse(new TextDecoder().decode(buf)); } catch { body = null; }
  const given = body && body.items;
  if (!Array.isArray(given) || given.length > 1000) return json({ error: 'Nothing to save.' }, 400);
  const now = await env.FLASHCARDS.get('launchpad', 'json');
  if (now && now.saved && now.saved !== body.base) return json({ error: 'The list was changed on another device. Reload this page, then try again.' }, 409);
  const text = (v, max) => (typeof v === 'string' ? v.trim().slice(0, max) : '');
  const items = [];
  const ids = new Set();
  for (const g of given) {
    if (!g || typeof g !== 'object') return json({ error: 'One of the assignments could not be saved.' }, 400);
    const it = { id: text(g.id, 40), title: text(g.title, 200), kind: text(g.kind, 40), unit: text(g.unit, 60), link: text(g.link, 1100), sheet: text(g.sheet, 110), date: text(g.date, 12), script: text(g.script, 110) };
    if (!it.script) delete it.script;
    // Brought into the new format (2026-12-23): link = the new test, sheet = its old Google Sheet, old = its old student link.
    const old = text(g.old, 1100);
    if (old) it.old = old;
    if (typeof g.tt === 'string') it.tt = text(g.tt, 200);   // the test's own title, while the card keeps another one
    if (typeof g.tg === 'string') it.tg = text(g.tg, 60);   // a test's unit in the tests program when it and this card last agreed (2026-12-23)
    if (g.gm === 1) it.gm = 1;   // the tests program said it is a review game (2026-12-24): its type here follows that
    if (g.vd === 1) it.vd = 1;   // ... or a Video Check (2026-12-24), the same way
    if (g.ls === 1) it.ls = 1;   // ... or a Live Lesson (2026-12-29)
    if (g.es === 1) it.es = 1;   // ... or an Escape Room (2026-12-29)
    if (!LP_ID.test(it.id) || ids.has(it.id) || !it.title) return json({ error: 'One of the assignments could not be saved.' }, 400);
    if ((it.link && !LP_LINK.test(it.link)) || (it.old && !LP_LINK.test(it.old)) || (it.sheet && !LP_SHEET.test(it.sheet)) || (it.date && !LP_DATE.test(it.date)) || (it.script && !LP_SCRIPT.test(it.script))) {
      return json({ error: `"${it.title}" could not be saved. Check its links.` }, 400);
    }
    ids.add(it.id);
    items.push(it);
  }
  let kinds = (now && now.kinds) || {};
  if (body.kinds !== undefined) {
    kinds = launchpadKinds(body.kinds);
    if (!kinds) return json({ error: 'The type badges could not be saved.' }, 400);
  }
  const saved = Date.now();
  await env.FLASHCARDS.put('launchpad', JSON.stringify({ items, saved, kinds }));
  return json({ ok: true, count: items.length, saved });
}

/* ---------------- the teacher's Lesson Plans ---------------- */

// The physical science site's /lesson-plans page (Donny, 2026-11-25): his day-by-day lesson plans (the links and notes
// for each school day, by topic, plus each school year's calendar, which turns the days into dates), moved there from
// his LESSON PLANS Google Doc. Like the Launchpad, the plan is kept here (KV lesson-plans) and only goes to a browser
// signed in with the teacher password, through the bridge. The page sends the whole plan each time; base is the saved
// time it started from, so a plan changed on another device since is not overwritten (force says "keep mine anyway").
// The first save of each day also keeps the plan as it was (KV lesson-plans-earlier), for "Go back to the copy from
// before today". Every link must be http(s), so nothing saved here can run code on the page.
const MAX_LESSON_PLANS = 4 * 1024 * 1024;

async function getLessonPlans(env) {
  const saved = await env.FLASHCARDS.get('lesson-plans', 'json');
  return json({ plan: (saved && saved.plan) || null, saved: (saved && saved.saved) || 0 });
}

// The /agenda page (Donny, 2026-12-31): what students see of the plan. Anyone may read it, so agendaFor (agenda.js) leaves
// out every later day, his notes, and every link that is not switched on. "Today" is the day in California.
async function getAgenda(env) {
  const kept = env.FLASHCARDS ? await env.FLASHCARDS.get('lesson-plans', 'json') : null;
  const today = new Intl.DateTimeFormat('en-CA', { timeZone: 'America/Los_Angeles', year: 'numeric', month: '2-digit', day: '2-digit' }).format(new Date());
  if (!kept || !kept.plan) return json({ today, days: [], off: [], first: '', last: '', next: '' });
  return json(agendaRules.agendaFor(kept.plan, today));
}

async function getLessonPlansEarlier(env) {
  const saved = await env.FLASHCARDS.get('lesson-plans-earlier', 'json');
  return json({ plan: (saved && saved.plan) || null, saved: (saved && saved.saved) || 0 });
}

async function putLessonPlans(request, env) {
  const buf = await readLimited(request, MAX_LESSON_PLANS);
  if (!buf) return json({ error: 'The lesson plans are too big to save.' }, 413);
  let body;
  try { body = JSON.parse(new TextDecoder().decode(buf)); } catch { body = null; }
  const plan = cleanLessonPlan(body && body.plan);
  if (!plan) return json({ error: 'The lesson plans could not be saved. Reload the page and try again.' }, 400);
  const now = await env.FLASHCARDS.get('lesson-plans', 'json');
  if (now && now.saved && now.saved !== body.base && !body.force) {
    return json({ error: 'The lesson plans were changed on another device.' }, 409);
  }
  const saved = Date.now();
  const day = (t) => new Date(t - 8 * 3600e3).toISOString().slice(0, 10); // a California day, near enough
  if (now && now.plan && day(now.saved) !== day(saved)) await env.FLASHCARDS.put('lesson-plans-earlier', JSON.stringify(now));
  await env.FLASHCARDS.put('lesson-plans', JSON.stringify({ plan, saved }));
  return json({ ok: true, saved });
}

// Only the parts the page uses, each trimmed to a sensible size.
function cleanLessonPlan(p) {
  if (!p || typeof p !== 'object' || !Array.isArray(p.lessons) || !p.cal || typeof p.cal !== 'object') return null;
  const text = (v, max) => (typeof v === 'string' ? v.slice(0, max) : '');
  const id = (v) => (/^[A-Za-z0-9]{1,24}$/.test(String(v || '')) ? String(v) : '');
  const link = (v) => { const u = text(v, 2000).trim(); return /^https?:\/\/[^\s"'<>]+$/i.test(u) ? u : ''; };
  const date = (v) => (/^\d{4}-\d{2}-\d{2}$/.test(String(v || '')) ? String(v) : '');
  // h: the link's highlight (a color, or "none" to turn off a test's color), Donny 2026-11-25
  const color = (v) => (/^#[0-9a-f]{6}$/i.test(String(v || '')) ? String(v) : '');
  const highlight = (v) => (v === 'none' ? 'none' : color(v));
  const items = (a, max) => (Array.isArray(a) ? a.slice(0, max) : [])
    .map((x) => {
      if (!x || typeof x !== 'object') return null;
      const it = { id: id(x.id), t: text(x.t, 500).trim(), u: link(x.u) };
      if (highlight(x.h)) it.h = highlight(x.h);
      // ic: the icon he picked for it (an id from icons below); n: his note on it (Donny 2026-12-01)
      if (id(x.ic)) it.ic = id(x.ic);
      if (text(x.n, 1000).trim()) it.n = text(x.n, 1000).trim();
      // ag: what he changed on its box on the agenda (agenda.js)
      const ag = agendaRules.cleanAg(x.ag);
      if (ag) it.ag = ag;
      return it;
    })
    .filter((x) => x && x.id && (x.t || x.u));
  const topics = (Array.isArray(p.topics) ? p.topics.slice(0, 80) : [])
    .map((t) => (t && typeof t === 'object' ? { id: id(t.id), emoji: text(t.emoji, 16), name: text(t.name, 120).trim(), color: /^#[0-9a-f]{6}$/i.test(t.color) ? t.color : '#868e96', ...(/^u[0-6]$/.test(t.unit || '') ? { unit: t.unit } : {}) } : null))
    .filter((t) => t && t.id && t.name);
  const lessons = p.lessons.slice(0, 400).map((l) => (l && typeof l === 'object' ? { id: id(l.id), topic: id(l.topic), items: items(l.items, 120), ...agendaRules.cleanDay(l) } : null))
    .filter((l) => l && l.id);
  const cal = {};
  for (const [y, c] of Object.entries(p.cal).slice(0, 40)) {
    if (!/^\d{4}-\d{2}$/.test(y) || !c || typeof c !== 'object' || !date(c.first)) continue;
    const off = (Array.isArray(c.off) ? c.off.slice(0, 150) : [])
      .map((o) => (o && typeof o === 'object' ? { id: id(o.id), a: date(o.a), b: date(o.b) || date(o.a), t: text(o.t, 120).trim() || 'No School' } : null))
      .filter((o) => o && o.id && o.a && o.b >= o.a);
    const notes = (Array.isArray(c.notes) ? c.notes.slice(0, 400) : [])
      .map((n) => (n && typeof n === 'object' ? { id: id(n.id), d: date(n.d), t: text(n.t, 120).trim() } : null))
      .filter((n) => n && n.id && n.d && n.t);
    cal[y] = { first: date(c.first), last: date(c.last), est: Boolean(c.est), off, notes };
  }
  if (!Object.keys(cal).length) return null;
  const testColor = highlight(p.settings && p.settings.testColor) || '#ff922b';
  // his icon choices for the picker in front of each link: an emoji or a few letters, an optional box color, a label
  const icons = (Array.isArray(p.icons) ? p.icons.slice(0, 80) : [])
    .map((c) => (c && typeof c === 'object' ? { id: id(c.id), e: text(c.e, 8).trim(), bg: color(c.bg), n: text(c.n, 40).trim() } : null))
    .filter((c) => c && c.id && c.e);
  return { v: 1, settings: { testColor }, topics, icons, lessons, quick: items(p.quick, 400), tray: items(p.tray, 600), cal };
}

/* ---------------- the class calendar ---------------- */

// The physical science site's /calendar page (Donny, 2026-12-31): his class calendar, moved there from his Google Slides
// one. Each school year ("2026-27") is a list of events; a new year is made on the page from the one before it and stays
// hidden (show: false) until he shows it, so only a browser signed in with the teacher password is sent hidden years.
// Until the first save nothing is kept here and the page shows assets/calendar/start.json. Saving works like the Lesson
// Plans: the whole calendar each time; base is the saved time it started from (409 if another device saved since; force
// keeps his anyway); the first save of each day keeps the calendar as it was (KV class-calendar-earlier).
const MAX_CALENDAR = 2 * 1024 * 1024;

async function getCalendar(request, env) {
  const kept = env.FLASHCARDS ? await env.FLASHCARDS.get('class-calendar', 'json') : null;
  if (!kept || !kept.cal) return json({ cal: null, saved: 0 });
  if (await isEditor(request, env)) return json({ cal: kept.cal, saved: kept.saved || 0 });
  const years = Object.fromEntries(Object.entries(kept.cal.years || {}).filter(([, y]) => y && y.show));
  return json({ cal: { ...kept.cal, years }, saved: kept.saved || 0 });
}

async function getCalendarEarlier(env) {
  const kept = await env.FLASHCARDS.get('class-calendar-earlier', 'json');
  return json({ cal: (kept && kept.cal) || null, saved: (kept && kept.saved) || 0 });
}

async function putCalendar(request, env) {
  const buf = await readLimited(request, MAX_CALENDAR);
  if (!buf) return json({ error: 'The calendar is too big to save.' }, 413);
  let body;
  try { body = JSON.parse(new TextDecoder().decode(buf)); } catch { body = null; }
  const cal = cleanCalendar(body && body.cal);
  if (!cal) return json({ error: 'The calendar could not be saved. Reload the page and try again.' }, 400);
  const now = await env.FLASHCARDS.get('class-calendar', 'json');
  if (now && now.saved && now.saved !== body.base && !body.force) {
    return json({ error: 'The calendar was changed on another device.' }, 409);
  }
  const saved = Date.now();
  const day = (t) => new Date(t - 8 * 3600e3).toISOString().slice(0, 10); // a California day, near enough
  if (now && now.cal && day(now.saved) !== day(saved)) await env.FLASHCARDS.put('class-calendar-earlier', JSON.stringify(now));
  await env.FLASHCARDS.put('class-calendar', JSON.stringify({ cal, saved }));
  return json({ ok: true, saved });
}

// Only the parts the page uses, each trimmed to a sensible size. Links must be http(s), and a picture must be one on
// this site (assets/calendar/, or one he added, /api/images/...), so nothing saved here can run code on the page.
function cleanCalendar(c) {
  if (!c || typeof c !== 'object' || !c.years || typeof c.years !== 'object') return null;
  const text = (v, max) => (typeof v === 'string' ? v.replace(/\r/g, '').trim().slice(0, max) : '');
  const link = (v) => { const u = text(v, 2000); return /^https?:\/\/[^\s"'<>]+$/i.test(u) ? u : ''; };
  const date = (v) => (/^\d{4}-\d{2}-\d{2}$/.test(String(v || '')) ? String(v) : '');
  const picture = (v) => { const u = text(v, 200); return /^\/assets\/calendar\/[a-z0-9-]+\.webp$/.test(u) || /^\/api\/images\/[0-9a-f]{64}$/.test(u) ? u : ''; };
  const spot = (v) => (Number.isFinite(v) ? Math.min(100, Math.max(0, Math.round(v * 10) / 10)) : 50);
  const years = {};
  for (const [key, y] of Object.entries(c.years).slice(0, 30)) {
    const m = /^(\d{4})-(\d{2})$/.exec(key);
    if (!m || Number(m[2]) !== (Number(m[1]) + 1) % 100 || !y || !Array.isArray(y.events)) continue;
    const from = m[1] + '-07-01', to = (Number(m[1]) + 1) + '-06-30';
    const ids = new Set();
    const events = [];
    for (const x of y.events.slice(0, 1000)) {
      if (!x || typeof x !== 'object') continue;
      const d = date(x.d);
      if (!d || d < from || d > to) continue;
      const ev = { id: /^[A-Za-z0-9]{1,24}$/.test(String(x.id || '')) ? String(x.id) : '', d, t: text(x.t, 300) };
      if (!ev.id || ids.has(ev.id)) ev.id = 'e' + Math.random().toString(36).slice(2, 10);
      if (date(x.e) > d && date(x.e) <= to) ev.e = date(x.e);
      if (picture(x.img)) { ev.img = picture(x.img); ev.alt = text(x.alt, 150); }
      if (link(x.u)) {
        ev.u = link(x.u);
        if (x.hide) { ev.hide = true; ev.x = spot(x.x); ev.y = spot(x.y); }
      }
      if (x.off) ev.off = true;
      if (x.k === 'first' || x.k === 'last') ev.k = x.k;
      if (!ev.t && !ev.img && !ev.u) continue;
      ids.add(ev.id);
      events.push(ev);
    }
    years[key] = { show: Boolean(y.show), events };
  }
  if (!Object.keys(years).length) return null;
  const cv = c.cover && typeof c.cover === 'object' ? c.cover : {};
  return { v: 1, cover: { a: text(cv.a, 40) || 'Mr. LaMarr', b: text(cv.b, 40) || 'Science', u: link(cv.u) }, years };
}

/* ---------------- the Extra Credit book list ---------------- */

// The physical science site's /extra-credit page (Donny, 2026-12-01): the books students can read for extra credit,
// moved there from his "Science Extra Credit" Google Sheet, which he no longer wants to use. Anyone may read the list
// (students see it); only a browser signed in with the teacher password changes it, from the page itself (Edit books).
// Every cover is a picture on this site (assets/extra-credit/covers/, or one he added, /api/images/...), because the
// district blocks the picture sites the sheet's covers came from. Until the first save nothing is kept here and the
// page shows the copy written into it. Saving works like the Lesson Plans: the whole list each time; base is the saved
// time it started from (409 if another device saved since; force keeps his anyway); the first save of each day keeps
// the list as it was (KV extra-credit-books-earlier), for "Go back to the list from before today".
const MAX_EC_BOOKS = 2 * 1024 * 1024;

async function getExtraCreditBooks(env) {
  const saved = env.FLASHCARDS ? await env.FLASHCARDS.get('extra-credit-books', 'json') : null;
  return json({ books: (saved && saved.books) || null, saved: (saved && saved.saved) || 0 });
}

async function getExtraCreditBooksEarlier(env) {
  const saved = await env.FLASHCARDS.get('extra-credit-books-earlier', 'json');
  return json({ books: (saved && saved.books) || null, saved: (saved && saved.saved) || 0 });
}

async function putExtraCreditBooks(request, env) {
  const buf = await readLimited(request, MAX_EC_BOOKS);
  if (!buf) return json({ error: 'The book list is too big to save.' }, 413);
  let body;
  try { body = JSON.parse(new TextDecoder().decode(buf)); } catch { body = null; }
  const books = cleanEcBooks(body && body.books);
  if (!books) return json({ error: 'The book list could not be saved. Reload the page and try again.' }, 400);
  const now = await env.FLASHCARDS.get('extra-credit-books', 'json');
  if (now && now.saved && now.saved !== body.base && !body.force) {
    return json({ error: 'The book list was changed on another device.' }, 409);
  }
  const saved = Date.now();
  const day = (t) => new Date(t - 8 * 3600e3).toISOString().slice(0, 10); // a California day, near enough
  if (now && now.books && day(now.saved) !== day(saved)) await env.FLASHCARDS.put('extra-credit-books-earlier', JSON.stringify(now));
  await env.FLASHCARDS.put('extra-credit-books', JSON.stringify({ books, saved }));
  return json({ ok: true, saved });
}

// Only what the page shows, each trimmed to a sensible size. A cover must be a picture on this site.
function cleanEcBooks(list) {
  if (!Array.isArray(list)) return null;
  const text = (v, max) => (typeof v === 'string' ? v.replace(/\s+/g, ' ').trim().slice(0, max) : '');
  const para = (v, max) => (typeof v === 'string' ? v.replace(/[^\S\n]+/g, ' ').trim().slice(0, max) : '');
  const num = (v, lo, hi) => {
    const n = typeof v === 'number' ? v : parseFloat(v);
    return Number.isFinite(n) && n >= lo && n <= hi ? Math.round(n * 10) / 10 : null;
  };
  const cover = (v) => {
    const u = text(v, 300);
    return /^\.\/assets\/extra-credit\/covers\/[a-z0-9-]+\.(?:jpg|png|webp)$/.test(u) || /^\/api\/images\/[0-9a-f]{64}$/.test(u) ? u : '';
  };
  const out = [];
  const ids = new Set();
  for (const b of list.slice(0, 3000)) {
    if (!b || typeof b !== 'object') continue;
    const title = text(b.title, 200), author = text(b.author, 200), points = num(b.points, 0, 1000);
    if (!title || !author || points == null) continue;
    let id = /^[A-Za-z0-9]{1,24}$/.test(String(b.id || '')) ? String(b.id) : '';
    if (!id || ids.has(id)) id = 'b' + Math.random().toString(36).slice(2, 10);
    ids.add(id);
    out.push({
      id, title, author, points,
      pages: num(b.pages, 1, 5000),
      level: num(b.level, 0, 13),
      genre: /^non/i.test(text(b.genre, 20)) ? 'Non-fiction' : 'Fiction',
      img: cover(b.img),
      where: text(b.where, 300),
      summary: para(b.summary, 1000)
    });
  }
  return out;
}

/* ---------------- the guest code for the physical science site ---------------- */

// Students sign in with Class Pass to use the physical science site (Donny, 2026-11-03). A teacher from
// another school has no account on the class list, so Donny gives them a guest code: they type it once on
// that site's sign-in screen, and the key it gives is kept on their device by the bridge. The code and its
// key are kept here (KV guest-pass). A new code makes a new key, which signs out everyone who used the
// old one; no code saved means no guests.
const GUEST_CODE = /^[a-z0-9][a-z0-9 -]{6,38}[a-z0-9]$/;
const guestPlain = (s) => String(s || '').trim().toLowerCase().replace(/\s+/g, ' ');

async function guestApi(request, env) {
  const saved = await env.FLASHCARDS.get('guest-pass', 'json');
  // Still a guest? The bridge sends the key back in X-Guest each time a page opens.
  if (request.method === 'GET') {
    const key = String(request.headers.get('X-Guest') || '');
    return json({ guest: Boolean(saved && /^[0-9a-f]{64}$/.test(key) && same(key, saved.key)) });
  }
  return codeForKey(request, saved, 'That guest code is not right. Check it and try again.');
}

// The right code gives its key, which the device keeps.
async function codeForKey(request, saved, wrong) {
  if (request.method !== 'POST') return json({ error: 'Not found.' }, 404);
  let body;
  try { body = await request.json(); } catch { body = null; }
  const given = guestPlain(body && body.code);
  if (!saved || !given || !same(given, saved.code)) {
    await new Promise((r) => setTimeout(r, 700));
    return json({ error: wrong }, 401);
  }
  return json({ key: saved.key });
}

// The Class videos page for another teacher (Donny, 2026-12-30: view only). The viewing code (KV video-guest, made the
// same way as the guest code) gives a key that opens this list and nothing else. The list's private address is in KV
// (class-video-list), never in a file: it is the same one Pick a class video uses.
async function classVideosApi(request, env) {
  const saved = await env.FLASHCARDS.get('video-guest', 'json');
  if (request.method !== 'GET') return codeForKey(request, saved, 'That viewing code is not right. Check it and try again.');
  const key = String(request.headers.get('X-Video-Guest') || '');
  if (!saved || !/^[0-9a-f]{64}$/.test(key) || !same(key, saved.key)) return json({ error: 'That viewing code has been changed or turned off. Ask Mr. LaMarr for the new one.' }, 401);
  const late = () => json({ error: 'The list of videos did not load. Try again in a minute.' }, 502);
  const address = await env.FLASHCARDS.get('class-video-list');
  if (!address) return late();
  let list;
  try {
    const res = await fetch(address, { redirect: 'manual' });
    list = res.ok ? (await res.json()).videos : null;
  } catch { list = null; }
  if (!Array.isArray(list)) return late();
  // the same shape and order as checkClassVideos (class-tools SelfCheckVideo.gs)
  const videos = list.map((v) => ({
    t: String((v && v.title) || '').slice(0, 120) || 'Video', link: String((v && v.link) || ''),
    secs: Math.max(0, Math.round(Number(v && v.seconds) || 0)), cap: Boolean(v && v.captions === true), g: String((v && v.group) || '').slice(0, 60)
  })).filter((v) => /^https:\/\/[^\s"'<>\\]+\.(mp4|webm|m4v)$/i.test(v.link))
    .sort((x, y) => (x.t.toLowerCase() < y.t.toLowerCase() ? -1 : 1));
  return json({ videos });
}

// The teacher sees a code and changes it; an empty code turns its guests off. name: the KV entry, guest-pass or video-guest.
async function guestCodeApi(request, env, name) {
  if (request.method === 'GET') {
    const saved = await env.FLASHCARDS.get(name, 'json');
    return json({ code: (saved && saved.code) || '' });
  }
  if (request.method !== 'PUT') return json({ error: 'Not found.' }, 404);
  let body;
  try { body = await request.json(); } catch { body = null; }
  const code = guestPlain(body && body.code);
  if (!code) {
    await env.FLASHCARDS.delete(name);
    return json({ code: '' });
  }
  if (!GUEST_CODE.test(code)) return json({ error: 'Use 8 to 40 letters, numbers, spaces or dashes.' }, 400);
  // the same code saved again keeps its key, so its guests stay in
  const saved = await env.FLASHCARDS.get(name, 'json');
  if (saved && saved.code === code) return json({ code });
  await env.FLASHCARDS.put(name, JSON.stringify({ code, key: hex(crypto.getRandomValues(new Uint8Array(32))), saved: Date.now() }));
  return json({ code });
}

/* ---------------- signing in ---------------- */

const hex = (buf) => [...new Uint8Array(buf)].map((x) => x.toString(16).padStart(2, '0')).join('');

// The sign-in cookie holds a signature made with the password, never the
// password itself. Changing EDIT_PASSWORD signs everyone out.
async function token(password) {
  const key = await crypto.subtle.importKey('raw', new TextEncoder().encode(password), { name: 'HMAC', hash: 'SHA-256' }, false, ['sign']);
  return hex(await crypto.subtle.sign('HMAC', key, new TextEncoder().encode('is8-editor-v1')));
}

function same(a, b) {
  if (a.length !== b.length) return false;
  let diff = 0;
  for (let i = 0; i < a.length; i++) diff |= a.charCodeAt(i) ^ b.charCodeAt(i);
  return diff === 0;
}

const cookie = (value, maxAge) => `${COOKIE}=${value}; Path=/api; HttpOnly; Secure; SameSite=None; Partitioned; Max-Age=${maxAge}`;
function signedCookies(res, value, maxAge) {
  res.headers.append('Set-Cookie', cookie(value, maxAge));
  return res;
}

async function isEditor(request, env) {
  if (!env.EDIT_PASSWORD) return false;
  const m = new RegExp(`(?:^|;\\s*)${COOKIE}=([0-9a-f]{64})`).exec(request.headers.get('cookie') || '');
  return Boolean(m) && same(m[1], await token(env.EDIT_PASSWORD));
}

async function login(request, env) {
  let body;
  try { body = await request.json(); } catch { body = null; }
  const given = body && typeof body.password === 'string' ? body.password : '';
  const expected = await token(String(env.EDIT_PASSWORD).trim());
  if (!given || !same(await token(given.trim()), expected)) {
    await new Promise((r) => setTimeout(r, 700));
    return json({ error: 'That password is not right.' }, 401);
  }
  return signedCookies(json({ ok: true }), await token(String(env.EDIT_PASSWORD)), 60 * 60 * 24 * 60);
}

/* ---------------- sets ---------------- */

async function listSets(env, url) {
  const out = {};
  const list = await env.FLASHCARDS.list({ prefix: 'set:' });
  for (const k of list.keys) out[k.name.slice(4)] = k.metadata || {};
  // list: every set in the book, for the editor's Make a copy and Combine.
  return json({ sets: out, list: await registry(env, url) });
}

// One set's cards as students see them now (the teacher's saved version, or
// the book's), for Make a copy and Combine. Picture paths come back written
// for a set page, which always sits three folders deep.
async function getSet(env, url, id) {
  const entry = (await registry(env, url)).find((s) => s.id === id);
  const cards = await readSetCards(env, url, id);
  const base = new URL(entry.path, url);
  const out = (cards || []).map((c) => {
    let img = c.img ? new URL(c.img, base).pathname : '';
    if (img.startsWith('/assets/') && !isTextbookArt(img)) img = '../../..' + img;
    return { term: c.term || '', def: c.def || '', hint: c.hint || '', img, alt: img ? c.alt || '' : '', credit: img ? c.credit || '' : '' };
  });
  return json({ id, title: entry.title, cards: out });
}

const isTextbookArt = path => /^\/assets\/(?:glossary\/[\w-]+\.webp|figures\/u4-t2-spectrum\.jpg)$/.test(path);
const IMG_OK = /^(?:\/api\/images\/[0-9a-f]{64}|(?:\.\.\/)+assets\/flashcards\/[\w-]+\/[\w.-]+)?$/;

async function putSet(request, env, id) {
  const raw = await readLimited(request, MAX_SET);
  if (!raw) return json({ error: 'That set is too big to save.' }, 413);
  let body;
  try { body = JSON.parse(new TextDecoder().decode(raw)); } catch { body = null; }
  if (!body || !Array.isArray(body.cards) || body.cards.length > 400) return json({ error: 'That is not a flashcard set.' }, 400);
  const str = (v, max) => String(v == null ? '' : v).slice(0, max);
  const cards = [];
  for (const c of body.cards) {
    const img = str(c && c.img, 300);
    if (!IMG_OK.test(img) && !isTextbookArt(img)) return json({ error: 'A picture in the set has not been copied to the site yet. Add it again.' }, 400);
    cards.push({ term: str(c.term, 400), def: str(c.def, 4000), hint: str(c.hint, 400), img, alt: img ? str(c.alt, 600) : '', credit: img ? str(c.credit, 300) : '' });
  }
  const saved = Date.now();
  const set = { cards, base: str(body.base, 40), saved };
  // The Flashcards page keeps each set's count and terms for its search, and
  // a set the teacher made takes its name from the edit bar.
  const lib = await library(env, new URL(request.url));
  const meta = lib.sets.find((s) => s.id === id);
  if (meta) {
    if (OWN_ID.test(id)) {
      const title = cleanText(body.title, 80) || meta.title;
      keepOldName(meta, setNames(lib), title);
      meta.title = set.title = title;
    }
    Object.assign(meta, { count: cards.length, terms: termsOf(cards), saved });
    lib.v = 3;
    await saveLibrary(env, lib);
  }
  await env.FLASHCARDS.put('set:' + id, JSON.stringify(set), { metadata: { saved, count: cards.length } });
  return json({ saved, title: set.title });
}

/* ---------------- live games ---------------- */

// Letters that cannot be mistaken for each other on a projector: no I, O, 0 or 1.
const CODE_LETTERS = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
function joinCode() {
  const bytes = crypto.getRandomValues(new Uint8Array(6));
  return [...bytes].map((x) => CODE_LETTERS[x % CODE_LETTERS.length]).join('');
}

// The teacher picks a set and the options; the site gathers the cards the
// students see right now (the teacher's saved version, or the book's) and
// starts a game under a fresh code.
async function chapterCards(env, url, id) {
  const res = await env.ASSETS.fetch(new URL(APP + '/assets/flashcard-data/' + id + '.json', url));
  if (!res.ok) throw Error('Chapter cards unavailable');
  return (await res.json()).cards;
}

async function readSetCards(env, url, id) {
  const saved = await env.FLASHCARDS.get('set:' + id, 'json');
  if (Array.isArray(saved?.cards)) return saved.cards;
  const res = await env.ASSETS.fetch(new URL(APP + '/assets/flashcard-data/' + id + '.json', url));
  return res.ok ? (await res.json()).cards : [];
}

const CHAPTER_SELECTION = 'chapters-';
const SET_SELECTION = 'sets-';
const isCombinedSelection = id => id.startsWith(CHAPTER_SELECTION) || id.startsWith(SET_SELECTION);

// Combined selections are temporary. IDs must still exist in the flashcard library.
async function combinedSet(env, url, selection) {
  const chaptersOnly = selection.startsWith(CHAPTER_SELECTION);
  const ids = [...new Set(selection.slice((chaptersOnly ? CHAPTER_SELECTION : SET_SELECTION).length).split('_'))];
  if (ids.length > 21 || (chaptersOnly && !ids.every(id => CHAPTER_ID.test(id)))) return null;
  const registryById = new Map((await registry(env, url)).map(entry => [entry.id, entry]));
  const entries = ids.map(id => registryById.get(id));
  if (entries.some(entry => !entry)) return null;

  const decks = await Promise.all(entries.map(entry => readSetCards(env, url, entry.id)));
  const cards = new Map();
  for (const [index, deck] of decks.entries()) {
    const base = new URL(entries[index].path, url);
    for (const card of deck) {
      const key = String(card.term || '').trim().toLowerCase().replace(/\s+/g, ' ');
      if (!key || !card.def?.trim() || cards.has(key)) continue;
      let img = card.img ? new URL(card.img, base).pathname : '';
      if (img.startsWith('/assets/') && !isTextbookArt(img)) img = APP + img;
      cards.set(key, { ...card, img });
    }
  }
  const title = ids.length === 1 ? entries[0].title : ids.length + (chaptersOnly ? ' textbook chapters' : ' flashcard sets');
  return { title, cards: [...cards.values()] };
}

async function liveCreate(request, env, url) {
  if (!env.LIVE) return json({ error: 'Live games are not switched on yet. The steps are in the README, steps 4 and 5.' }, 503);
  let body;
  try { body = await request.json(); } catch { body = null; }
  const kind = String((body && body.kind) || 'volley');
  // Battle Royale and Surge Showdown (Donny, 2026-11-04: moved onto this site)
  // can play a multiple choice question set instead of flashcards. With a
  // flashcard set, the game server makes each card a multiple choice question.
  if ((kind === 'royale' || kind === 'surge' || kind === 'molehunt') && body && body.qsetId) {
    const qid = String(body.qsetId);
    const set = QSET_ID.test(qid) ? await env.FLASHCARDS.get('qset:' + qid, 'json') : null;
    if (!set) return json({ error: 'Pick a question set first.' }, 400);
    return startLive(env, { setId: '', title: set.title, questions: set.questions, kind, opts: body.opts || {} });
  }
  const setId = String((body && body.setId) || '');
  if (isCombinedSelection(setId)) {
    const deck = await combinedSet(env, url, setId);
    if (!deck?.cards.length) return json({ error: 'Choose flashcard sets with at least one term.' }, 400);
    if (deck.cards.length > 400) return json({ error: 'The selected sets have more than 400 unique terms. Choose fewer sets.' }, 400);
    return startLive(env, { setId, ...deck, kind, opts: body.opts || {} });
  }
  const entry = (await registry(env, url)).find((s) => s.id === setId);
  if (!entry) return json({ error: 'Pick a flashcard set first.' }, 400);
  // Pictures saved with a set are written relative to the set's own page.
  const base = new URL(entry.path, url);
  const cards = (await readSetCards(env, url, setId)).map((c) => ({
    term: c.term,
    def: c.def,
    img: c.img ? new URL(c.img, base).pathname : ''
  }));
  return startLive(env, { setId, title: entry.title, cards, kind, opts: (body && body.opts) || {} });
}

// Starts a game under a fresh code. Only the teacher gets here (see api), so
// the results count on the class leaderboard.
async function startLive(env, game) {
  const counts = true;
  const hostKey = [...crypto.getRandomValues(new Uint8Array(18))].map((x) => x.toString(16).padStart(2, '0')).join('');
  for (let tries = 0; tries < 8; tries++) {
    const code = joinCode();
    const res = await env.LIVE.get(env.LIVE.idFromName(code)).fetch('https://live/init', {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ code, hostKey, counts, ...game })
    });
    if (res.status === 409) continue;
    if (!res.ok) return json({ error: (await res.text()) || 'The game could not be made.' }, 400);
    return json({ code, hostKey });
  }
  return json({ error: 'Every code tried was in use. Try again.' }, 503);
}

/* ---------------- Battle Royale question sets ---------------- */

// Multiple choice sets for Battle Royale (Donny, 2026-10-29), kept apart from
// the flashcards and only for the teacher: 'qsets' lists them
// [{ id, title, count, saved }] and 'qset:<id>' holds each one
// { title, questions: [{ q, a, w: [wrong, ...], img }], saved }.
const QSET_ID = /^q[0-9a-f]{10}$/;
const MAX_QSET = 512 * 1024;

async function qsetIndex(env) {
  const list = await env.FLASHCARDS.get('qsets', 'json');
  return Array.isArray(list) ? list : [];
}

// Each question: q, its picture img, the right answer a with its picture ai,
// and up to 3 wrong answers w with their pictures wi. An answer may be words,
// a picture or both (Donny, 2026-10-30: pictures for answers).
function cleanQuestions(list) {
  const out = [];
  const pic = (v) => { const s = cleanText(v, 500); return /^(\/|https:\/\/)/.test(s) ? s : ''; };
  for (const x of Array.isArray(list) ? list.slice(0, 500) : []) {
    const q = cleanText(x && x.q, 600);
    const img = pic(x && x.img);
    const a = cleanText(x && x.a, 200);
    const ai = pic(x && x.ai);
    const pics = Array.isArray(x && x.wi) ? x.wi : [];
    const w = [];
    const wi = [];
    (Array.isArray(x && x.w) ? x.w : []).forEach((v, i) => {
      const t = cleanText(v, 200);
      const p = pic(pics[i]);
      if ((!t && !p) || w.length >= 3 || (t && t.toLowerCase() === a.toLowerCase())) return;
      w.push(t);
      wi.push(p);
    });
    if ((!q && !img) || (!a && !ai) || !w.length) continue;
    out.push({ q, a, w, img, ai, wi });
  }
  return out;
}

// Plain words from Wayground's HTML ("Energy&nbsp;" -> "Energy").
const quizText = (html) => String(html || '')
  .replace(/<br\s*\/?>/gi, ' ').replace(/<[^>]*>/g, '')
  .replace(/&nbsp;/g, ' ').replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&quot;/g, '"').replace(/&#39;|&apos;/g, "'")
  .replace(/&#(\d+);/g, (_, n) => String.fromCharCode(Number(n))).replace(/&amp;/g, '&')
  .replace(/\s+/g, ' ').trim();

// A question set from a link (Donny, 2026-10-29). A Wayground quiz: its
// public quiz data, made into questions here. A Google Sheet shared "Anyone
// with the link": sent back as CSV for the page to read. A sheet shared only
// inside the school comes back { private: true }, and the page reads it with
// the teacher's own Google sign-in instead.
async function qsetImport(request) {
  let body;
  try { body = await request.json(); } catch { body = null; }
  const link = String((body && body.url) || '').trim().slice(0, 2000);
  const sheet = link.match(/docs\.google\.com\/spreadsheets\/d\/(e\/)?([\w-]{20,})/);
  if (sheet) {
    const gid = (link.match(/[#&?]gid=(\d+)/) || [])[1];
    const src = sheet[1]
      ? `https://docs.google.com/spreadsheets/d/e/${sheet[2]}/pub?output=csv${gid ? `&single=true&gid=${gid}` : ''}`
      : `https://docs.google.com/spreadsheets/d/${sheet[2]}/export?format=csv${gid ? `&gid=${gid}` : ''}`;
    let res;
    try { res = await fetch(src, { redirect: 'follow' }); } catch { return json({ error: 'Could not reach Google Sheets. Try again in a minute.' }, 502); }
    if (!res.ok || !/csv|text\/plain/.test(res.headers.get('content-type') || '')) {
      return json({ private: true, error: 'That sheet is not shared with "Anyone with the link".' }, 400);
    }
    return json({ kind: 'sheet', text: (await res.text()).slice(0, 1000000) });
  }
  const quiz = link.match(/(?:wayground|quizizz)\.com\/\S*?([0-9a-f]{24})/i);
  if (quiz) {
    let data = null;
    try {
      const res = await fetch(`https://wayground.com/_quizserver/main/v2/quiz/${quiz[1]}`, { headers: { accept: 'application/json', 'user-agent': 'Mozilla/5.0' } });
      if (res.ok) data = await res.json();
    } catch { data = null; }
    const info = data && data.data && data.data.quiz && data.data.quiz.info;
    if (!info || !Array.isArray(info.questions)) {
      return json({ error: 'Wayground did not send that quiz. Check that the link opens the quiz, or copy its questions into a sheet and paste them.' }, 400);
    }
    const questions = [];
    let skipped = 0;
    for (const x of info.questions) {
      const s = (x && x.structure) || {};
      const picOf = (part) => (((part && part.media) || []).find((m) => m && m.type === 'image' && /^https:\/\//.test(m.url || '')) || {}).url || '';
      const options = Array.isArray(s.options) ? s.options : [];
      const opts = options.map((o) => quizText(o && o.text));
      const pics = options.map(picOf);
      const right = (Array.isArray(s.answer) ? s.answer : [s.answer]).filter((i) => Number.isInteger(i) && (opts[i] || pics[i]));
      const img = picOf(s.query);
      const q = quizText(s.query && s.query.text) || (img ? 'Look at the picture.' : '');
      // Multiple choice only; an answer may be words, a picture or both.
      const wrong = opts.map((t, i) => i).filter((i) => !right.includes(i) && (opts[i] || pics[i]));
      if (!['MCQ', 'MSQ'].includes(s.kind) || !q || !right.length || !wrong.length) { skipped += 1; continue; }
      questions.push({ q, a: opts[right[0]], ai: pics[right[0]], w: wrong.slice(0, 3).map((i) => opts[i]), wi: wrong.slice(0, 3).map((i) => pics[i]), img });
    }
    return json({ kind: 'quiz', title: quizText(info.name).slice(0, 120), questions: cleanQuestions(questions), skipped });
  }
  // Kahoot, Blooket and Gimkit (Donny, 2026-11-04): a public quiz, read the
  // way each site's own page for it reads it. Multiple choice only.
  const kahoot = link.match(/kahoot\.(?:it|com)\/\S*?([0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12})/i);
  const blooket = link.match(/blooket\.com\/\S*?([0-9a-f]{24})/i);
  const gimkit = link.match(/gimkit\.com\/\S*?([0-9a-f]{24})/i);
  if (kahoot || blooket || gimkit) {
    const site = kahoot ? 'Kahoot' : blooket ? 'Blooket' : 'Gimkit';
    let set = null;
    try {
      const res = await fetch(kahoot ? `https://create.kahoot.it/rest/kahoots/${kahoot[1]}/card/?includeKahoot=true`
        : blooket ? `https://dashboard.blooket.com/set/${blooket[1]}`
          : `https://www.gimkit.com/api/games/fetch/${gimkit[1]}`,
      { headers: { accept: blooket ? 'text/html' : 'application/json', 'user-agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/130.0 Safari/537.36' } });
      if (res.ok) set = kahoot ? kahootSet(await res.json()) : blooket ? blooketSet(await res.text()) : gimkitSet(await res.json());
    } catch { set = null; }
    if (!set) {
      const how = kahoot ? 'In Kahoot, the kahoot must be public (Visible to: Everyone).'
        : blooket ? 'In Blooket, the set must be public (not private).'
          : 'In Gimkit, the kit must be shareable (open it, then use its Share link).';
      return json({ error: `${site} did not send that ${kahoot ? 'kahoot' : blooket ? 'set' : 'kit'}. ${how} Or download its spreadsheet and open it with "Open a file".` }, 400);
    }
    return json({ kind: 'quiz', site, title: set.title.slice(0, 120), questions: cleanQuestions(set.questions), skipped: set.skipped });
  }
  return json({ error: 'Paste a link to a Wayground, Kahoot, Blooket or Gimkit quiz, or a Google Sheet.' }, 400);
}

// One multiple choice question from its answers [{ t, img, right }]: the
// first right one, and up to 3 wrong ones. null when it is not one.
const webPic = (u) => (/^https:\/\/[^\s"'<>]+$/.test(String(u || '')) ? String(u) : '');
function fromChoices(q, img, choices) {
  const right = choices.filter((c) => c.right && (c.t || c.img));
  const wrong = choices.filter((c) => !c.right && (c.t || c.img));
  q = q || (img ? 'Look at the picture.' : '');
  if (!q || !right.length || !wrong.length) return null;
  return { q, img, a: right[0].t, ai: right[0].img, w: wrong.slice(0, 3).map((c) => c.t), wi: wrong.slice(0, 3).map((c) => c.img) };
}
// A kahoot: { kahoot: { title, questions: [{ type, question, image, choices: [{ answer, correct, image }] }] } }.
function kahootSet(data) {
  const k = data && (data.kahoot || data);
  if (!k || !Array.isArray(k.questions)) return null;
  const pic = (x) => webPic(x && typeof x === 'object' ? (x.id ? 'https://media.kahoot.it/' + x.id : '') : x);
  const questions = [];
  let skipped = 0;
  for (const x of k.questions) {
    if (!x || !['quiz', 'multiple_select_quiz'].includes(x.type)) { skipped++; continue; }
    const img = webPic(x.image) || pic(x.imageMetadata);
    const one = fromChoices(quizText(x.question), img, (x.choices || []).map((c) => ({ t: quizText(c && c.answer), img: pic(c && c.image), right: !!(c && c.correct) })));
    if (one) questions.push(one); else skipped++;
  }
  return { title: quizText(k.title), questions, skipped };
}
// A Gimkit kit: { kit: { title, questions: [{ type: 'mc', text, image, answers: [{ text, correct }] }] } }.
function gimkitSet(data) {
  const k = data && (data.kit || data);
  if (!k || !Array.isArray(k.questions)) return null;
  const questions = [];
  let skipped = 0;
  for (const x of k.questions) {
    if (!x || x.isActive === false) continue;
    if (x.type !== 'mc') { skipped++; continue; }
    const one = fromChoices(quizText(x.text), webPic(x.image), (x.answers || []).map((c) => ({ t: quizText(c && c.text), img: '', right: !!(c && c.correct) })));
    if (one) questions.push(one); else skipped++;
  }
  return { title: quizText(k.title), questions, skipped };
}
// A Blooket set's page carries its questions in the data the page is drawn
// from (pieces of text in self.__next_f.push([1, "..."])): "questions":
// [{ question, image, answers: [...], correctAnswers: [...], answerTypes, qType }].
function blooketSet(html) {
  let text = '';
  for (const m of String(html).matchAll(/self\.__next_f\.push\(\[1,("(?:[^"\\]|\\.)*")\]\)/g)) { try { text += JSON.parse(m[1]); } catch { /* not text */ } }
  const at = text.indexOf('"questions":[');
  if (at < 0) return null;
  const list = jsonAt(text, at + '"questions":'.length);
  if (!Array.isArray(list)) return null;
  const titles = [...text.slice(0, at).matchAll(/"title":("(?:[^"\\]|\\.)*")/g)];
  let title = '';
  try { title = titles.length ? JSON.parse(titles[titles.length - 1][1]) : ''; } catch { title = ''; }
  const questions = [];
  let skipped = 0;
  for (const x of list) {
    if (!x || (x.qType && x.qType !== 'mc')) { skipped++; continue; }
    const right = (x.correctAnswers || []).map((t) => String(t));
    const types = Array.isArray(x.answerTypes) ? x.answerTypes : [];
    const one = fromChoices(quizText(x.question), webPic(x.image), (x.answers || []).map((t, i) => {
      const isPic = types[i] === 'image' || (/^https:\/\/\S+$/.test(String(t)) && /\.(png|jpe?g|gif|webp)|blooket|imgur|googleusercontent/i.test(String(t)));
      return { t: isPic ? '' : quizText(t), img: isPic ? webPic(t) : '', right: right.includes(String(t)) };
    }));
    if (one) questions.push(one); else skipped++;
  }
  return { title: quizText(title), questions, skipped };
}
// The JSON array or object that starts at text[at].
function jsonAt(text, at) {
  let depth = 0, inStr = false;
  for (let i = at; i < text.length; i++) {
    const ch = text[i];
    if (inStr) { if (ch === '\\') i++; else if (ch === '"') inStr = false; continue; }
    if (ch === '"') inStr = true;
    else if (ch === '[' || ch === '{') depth++;
    else if (ch === ']' || ch === '}') { depth--; if (!depth) { try { return JSON.parse(text.slice(at, i + 1)); } catch { return null; } } }
  }
  return null;
}

async function qsetsApi(request, env, id) {
  const method = request.method;
  if (id === 'import' && method === 'POST') return qsetImport(request);
  if (!id && method === 'GET') return json({ sets: await qsetIndex(env) });
  if (id && !QSET_ID.test(id)) return json({ error: 'There is no question set with that name.' }, 404);
  if (id && method === 'GET') {
    const set = await env.FLASHCARDS.get('qset:' + id, 'json');
    return set ? json({ id, title: set.title, questions: set.questions, saved: set.saved }) : json({ error: 'There is no question set with that name.' }, 404);
  }
  if (id && method === 'DELETE') {
    await env.FLASHCARDS.delete('qset:' + id);
    await env.FLASHCARDS.put('qsets', JSON.stringify((await qsetIndex(env)).filter((s) => s.id !== id)));
    return json({ ok: true });
  }
  if ((id && method === 'PUT') || (!id && method === 'POST')) {
    const buf = await readLimited(request, MAX_QSET);
    if (!buf) return json({ error: 'That set is too big to save. Split it into two sets.' }, 413);
    let body;
    try { body = JSON.parse(new TextDecoder().decode(buf)); } catch { body = null; }
    const title = cleanText(body && body.title, 120);
    const questions = cleanQuestions(body && body.questions);
    if (!title) return json({ error: 'Give the set a name.' }, 400);
    if (!questions.length) return json({ error: 'Add at least one question with a right answer and a wrong answer.' }, 400);
    const key = id || 'q' + [...crypto.getRandomValues(new Uint8Array(5))].map((x) => x.toString(16).padStart(2, '0')).join('');
    const saved = Date.now();
    await env.FLASHCARDS.put('qset:' + key, JSON.stringify({ title, questions, saved }));
    const all = await qsetIndex(env);
    const was = all.find((s) => s.id === key);
    // A set keeps its Review folder; a new one made inside a folder starts there.
    const folder = was ? was.folder || '' : qsetFolderId(body && body.folder);
    const list = all.filter((s) => s.id !== key);
    const entry = { id: key, title, count: questions.length, saved };
    if (folder) entry.folder = folder;
    list.unshift(entry);
    await env.FLASHCARDS.put('qsets', JSON.stringify(list));
    return json(entry);
  }
  return json({ error: 'Not found.' }, 404);
}

// A folder of the Review page (f-...), 'none' for a set the teacher took out
// of every folder (so it is not put back in one by its name), or '' for not yet.
function qsetFolderId(v) {
  const s = String(v || '');
  return /^(f-[a-z0-9-]{1,40}|none)$/.test(s) ? s : '';
}
async function qsetFolder(request, env, id) {
  if (!QSET_ID.test(id)) return json({ error: 'There is no question set with that name.' }, 404);
  let body;
  try { body = await request.json(); } catch { body = null; }
  const folder = qsetFolderId(body && body.folder);
  const list = await qsetIndex(env);
  const set = list.find((s) => s.id === id);
  if (!set) return json({ error: 'There is no question set with that name.' }, 404);
  if (folder) set.folder = folder; else delete set.folder;
  await env.FLASHCARDS.put('qsets', JSON.stringify(list));
  return json({ sets: list });
}

/* ---------------- Class Pass and the class leaderboard ---------------- */

// Students sign in with Class Pass: Google's own sign-in, with the client the
// physical science site's Class Pass uses (so it only takes school accounts),
// and they must be on the roster the teacher pastes on the Leaderboard page.
// The roster, the sign-ins and every result live in the game server's
// Leaderboard (game-server/src/board.js), reached through LIVE.
//
// Google only sends a sign-in back to an address added to the client in
// Google Cloud: https://<this site>/signin/ (README, step 8). PASS_CLIENT_ID
// (a variable on this Pages project) replaces the built-in client if needed.
const CLASS_PASS_CLIENT = '3149691222-tatln28vl1l2e57nprt4t4lco0d9q5p1.apps.googleusercontent.com';
const passClient = (env) => String(env.PASS_CLIENT_ID || CLASS_PASS_CLIENT).trim();

async function board(env, op, body) {
  if (!env.LIVE) throw new Error('no LIVE');
  const res = await env.LIVE.get(env.LIVE.idFromName('_board')).fetch('https://live/board/' + op, {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify(body || {})
  });
  let data;
  try { data = await res.json(); } catch { data = { error: 'The leaderboard did not answer. Try again.' }; }
  return { status: res.status, data };
}
const boardJSON = (r) => json(r.data, r.status);
const passToken = (request) => {
  const t = String(request.headers.get('X-Pass') || '');
  return /^[0-9a-f]{64}$/.test(t) ? t : '';
};
const needLive = () => json({ error: 'Class Pass needs the game server. The steps are in the README, steps 4 and 5.' }, 503);

async function passApi(request, env, url, b) {
  const method = request.method;
  if (b === 'config' && method === 'GET') return json({ client: passClient(env), ready: Boolean(env.LIVE) });
  if (!env.LIVE) return needLive();
  // Only this site's own pages send this header; another site cannot.
  if (method !== 'GET' && request.headers.get('X-Pass-Client') !== '1') return json({ error: 'Not allowed.' }, 403);
  let body = {};
  if (method === 'POST') { try { body = (await request.json()) || {}; } catch { body = {}; } }
  if (b === 'me' && method === 'GET') return boardJSON(await board(env, 'check', { token: passToken(request) }));
  // The current review game banner on the Review page (Donny, 2026-11-15): anyone, a signed-in student's own numbers too.
  if (b === 'current-review' && method === 'GET') return currentReview(request, env, url);
  if (b === 'google' && method === 'POST') return passGoogle(env, body);
  if (b === 'claim' && method === 'POST') return boardJSON(await board(env, 'claim', { nonce: String(body.nonce || '') }));
  if (b === 'signout' && method === 'POST') return boardJSON(await board(env, 'signout', { token: passToken(request) }));
  // A form the student hasn't finished on the physical science site (the Extra Credit book forms, Donny 2026-11-11),
  // kept with their Class Pass sign-in so they can finish it on another computer. Only the student who saved it can read it.
  //   GET  draft?form=book-fiction            { draft, picture, saved, doneId }
  //   POST draft      { form, id, data, picture? }   (picture left out = keep the saved one)
  //   POST draft-done { form, id }            turned in: the draft is forgotten
  if (b === 'draft' && method === 'GET') return boardJSON(await board(env, 'draft-get', { token: passToken(request), form: String(url.searchParams.get('form') || '') }));
  if (b === 'draft' && method === 'POST') {
    const out = { token: passToken(request), form: String(body.form || ''), id: String(body.id || ''), data: typeof body.data === 'string' ? body.data : '' };
    if (typeof body.picture === 'string') out.picture = body.picture;
    return boardJSON(await board(env, 'draft-put', out));
  }
  if (b === 'draft-done' && method === 'POST') return boardJSON(await board(env, 'draft-done', { token: passToken(request), form: String(body.form || ''), id: String(body.id || '') }));
  // Report bugs & feedback on the physical science site (Donny, 2026-11-11): anyone may send one, signed in or not.
  if (b === 'feedback' && method === 'POST') return passFeedback(request, env, body);
  if (b === 'report' && method === 'POST') {
    const setId = String(body.setId || '');
    const lib = await library(env, url);
    const meta = lib.sets.find((s) => s.id === setId);
    if (!meta) return json({ counted: false });
    return boardJSON(await board(env, 'report', { ...body, setId, cards: meta.count || 0, token: passToken(request) }));
  }
  return json({ error: 'Not found.' }, 404);
}

// A bug report or an idea from the physical science site's "Report bugs & feedback" panel, sent through the
// bridge. Who sent it comes from here, not the page: the student's Class Pass key (X-Pass), the teacher
// password's cookie, or the guest key (X-Guest). The teacher reads them on that site's Feedback inbox page
// (/api/feedback, teacher only).
async function passFeedback(request, env, body) {
  const teacher = await isEditor(request, env);
  let guest = false;
  const key = String(request.headers.get('X-Guest') || '');
  if (!teacher && /^[0-9a-f]{64}$/.test(key) && env.FLASHCARDS) {
    const saved = await env.FLASHCARDS.get('guest-pass', 'json');
    guest = Boolean(saved && same(key, saved.key));
  }
  const pick = (k) => (typeof body[k] === 'string' ? body[k] : '');
  return boardJSON(await board(env, 'feedback-put', {
    token: passToken(request), teacher, guest,
    kind: pick('kind'), task: pick('task'), finished: pick('finished'), text: pick('text'),
    page: pick('page'), title: pick('title'), browser: String(request.headers.get('user-agent') || '').slice(0, 300), screen: pick('screen'),
    picture: typeof body.picture === 'string' && body.picture ? body.picture : null
  }));
}

// The teacher's Feedback inbox: GET the list, GET picture?id=, POST done { id, done } or delete { id }.
async function feedbackApi(request, env, url, b) {
  if (!env.LIVE) return needLive();
  const method = request.method;
  let body = {};
  if (method !== 'GET') { try { body = (await request.json()) || {}; } catch { body = {}; } }
  if (!b && method === 'GET') return boardJSON(await board(env, 'feedback-list'));
  if (b === 'picture' && method === 'GET') return boardJSON(await board(env, 'feedback-picture', { id: Number(url.searchParams.get('id')) }));
  if (b === 'done' && method === 'POST') return boardJSON(await board(env, 'feedback-done', { id: Number(body.id), done: Boolean(body.done) }));
  if (b === 'delete' && method === 'POST') return boardJSON(await board(env, 'feedback-delete', { id: Number(body.id) }));
  return json({ error: 'Not found.' }, 404);
}

// The ID token Google sent back to /signin/: Google checks it is real and
// current; this checks it was made for this client, with a verified address.
async function passGoogle(env, body) {
  const idToken = String(body.idToken || '').trim();
  if (idToken.length > 8000 || !/^[\w-]+\.[\w-]+\.[\w-]+$/.test(idToken)) return json({ error: 'Google’s sign-in did not come through. Try again.' }, 400);
  let res;
  try {
    res = await fetch('https://oauth2.googleapis.com/tokeninfo', { method: 'POST', body: new URLSearchParams({ id_token: idToken }) });
  } catch {
    return json({ error: 'Could not reach Google to check the sign-in. Try again in a minute.' }, 502);
  }
  let c = null;
  try { c = await res.json(); } catch { c = null; }
  if (!res.ok || !c) return json({ error: 'That Google sign-in ran out or did not work. Press Sign in with Google again.' }, 401);
  const email = String(c.email || '').toLowerCase();
  const ok = c.aud === passClient(env) && (c.iss === 'accounts.google.com' || c.iss === 'https://accounts.google.com') &&
    Number(c.exp) * 1000 > Date.now() && String(c.email_verified) === 'true' && /^[^@\s]+@[^@\s]+$/.test(email);
  if (!ok) return json({ error: 'That Google sign-in cannot be used here. Sign in with your school account.' }, 401);
  const nonce = String(c.nonce || '');
  if (!/^[0-9a-f]{32,64}$/.test(nonce)) return json({ error: 'That Google sign-in did not start on this site. Try again.' }, 400);
  return boardJSON(await board(env, 'signin', { email, nonce }));
}

// The start of this school year (August 1, in California), as a time.
function schoolYear(now = Date.now()) {
  const la = new Date(now - 7 * 3600 * 1000);
  const y = la.getUTCMonth() >= 7 ? la.getUTCFullYear() : la.getUTCFullYear() - 1;
  return { start: Date.UTC(y, 7, 1, 7), label: y + '–' + String(y + 1).slice(2) };
}

// The leaderboards (fewer choices since 2026-11-10, Donny: "make it easier for an 8th grader"). A signed in
// student or the teacher can look.
//   ?span=unit       This topic: the current topic (a flashcard set the teacher picks; topicOf), this school year
//   ?span=year       everything this school year
//   ?span=all        everything ever, every class together, with past students (so later classes can beat them)
//   ?period=3        one class ('' = all of them together; not with span=all)
//   ?unit=<folder>   the teacher only: look at another unit than the current one
// KV "leaderboard-unit" keeps the current unit: { id, set } (the folder's id, and when it was picked).
async function boardsApi(request, env, url) {
  if (!env.LIVE) return needLive();
  const teacher = await isEditor(request, env);
  const lib = await library(env, url);
  const topic = topicOf(lib);
  const saved = env.FLASHCARDS ? await env.FLASHCARDS.get('leaderboard-unit', 'json') : null;
  const current = saved && topic(saved.id);
  const asked = teacher ? topic(String(url.searchParams.get('unit') || '')) : null;
  const unit = asked || current;
  let span = String(url.searchParams.get('span') || '');
  if (!['unit', 'year', 'all'].includes(span)) span = current ? 'unit' : 'year';
  if (span === 'unit' && !unit) span = 'year';
  let sets = null, picked = null;
  if (span === 'unit') {
    // Review games belong to the topic named in their title (Donny, 2026-10-27):
    // "Mass, Acceleration, and Collisions Review Game" goes with the set
    // called "🚗💥🚙Mass, Acceleration, and Collisions🚗💥🚙". The game server
    // matches each game's title against every folder and set name (the longest
    // name found wins) and counts the game only when its topic is the one shown.
    sets = unit.sets;
    picked = unit.names;
  }
  const year = schoolYear();
  const r = await board(env, 'boards', {
    teacher,
    token: passToken(request),
    period: span === 'all' ? '' : String(url.searchParams.get('period') || ''),
    since: span === 'all' ? 0 : year.start,
    past: span === 'all',
    sets,
    topicNames: lib.folders.map((x) => x.name).concat(lib.sets.map((x) => x.title)),
    picked
  });
  if (r.status !== 200) return boardJSON(r);
  const brief = (t) => t && { id: t.id, name: t.name };
  const out = { ...r.data, teacher, year: year.label, span, unit: brief(unit), current: brief(current) };
  // The teacher picks the current topic: one of the flashcard sets, in the Flashcards page's order
  // (folder by folder, a folder inside another right after it, then sets in no folder).
  if (teacher) {
    const order = [];
    const add = (fid) => lib.sets.forEach((s) => { if ((s.folder || null) === fid && !order.includes(s)) order.push(s); });
    lib.folders.filter((f) => !f.parent).forEach((f) => { add(f.id); lib.folders.filter((k) => k.parent === f.id).forEach((k) => add(k.id)); });
    add(null);
    lib.sets.forEach((s) => { if (!order.includes(s)) order.push(s); });
    out.units = order.map((s) => ({ id: s.id, name: s.title }));
  }
  return json(out);
}

// A topic for the leaderboard's This topic, by id: { id, name, sets (its set ids), names (what a review
// game's title must name) }. A topic is a flashcard set (Donny, 2026-11-11: his topics are the sets, like
// "👓Frame of Reference👓"). A folder (a textbook unit) still works, for one picked before that.
function topicOf(lib) {
  return (id) => {
    const s = lib.sets.find((x) => x.id === id);
    if (s) return { id: s.id, name: s.title, sets: [s.id], names: [s.title] };
    const f = lib.folders.find((x) => x.id === id);
    if (!f) return null;
    const inside = new Set([f.id, ...lib.folders.filter((x) => x.parent === f.id).map((x) => x.id)]);
    return {
      id: f.id,
      name: f.name,
      sets: lib.sets.filter((x) => inside.has(x.folder)).map((x) => x.id),
      names: lib.folders.filter((x) => inside.has(x.id)).map((x) => x.name).concat(lib.sets.filter((x) => inside.has(x.folder)).map((x) => x.title))
    };
  };
}

// The teacher picks the current topic (PUT { id }, a flashcard set's id, or '' for none).
async function putBoardUnit(request, env, url) {
  let body = {};
  try { body = (await request.json()) || {}; } catch { body = {}; }
  const id = String(body.id || '');
  if (!id) {
    await env.FLASHCARDS.delete('leaderboard-unit');
    return json({ ok: true, current: null });
  }
  const t = topicOf(await library(env, url))(id);
  if (!t) return json({ error: 'That set is not on the Flashcards page anymore. Reload the page.' }, 404);
  await env.FLASHCARDS.put('leaderboard-unit', JSON.stringify({ id: t.id, set: Date.now() }));
  return json({ ok: true, current: { id: t.id, name: t.name } });
}

// The roster (teacher only): GET it, PUT a pasted list, POST /edit, /remove or /reset one student.
async function rosterApi(request, env, url, b) {
  if (!env.LIVE) return needLive();
  const method = request.method;
  let body = {};
  if (method !== 'GET') { try { body = (await request.json()) || {}; } catch { body = {}; } }
  if (!b && method === 'GET') return boardJSON(await board(env, 'roster'));
  if (!b && method === 'PUT') return boardJSON(await board(env, 'roster-put', { students: body.students, mode: body.mode === 'add' ? 'add' : 'replace' }));
  if (b === 'edit' && method === 'POST') return boardJSON(await board(env, 'roster-edit', { email: body.email, student: body.student }));
  if (b === 'remove' && method === 'POST') return boardJSON(await board(env, 'roster-remove', { email: body.email }));
  if (b === 'reset' && method === 'POST') return boardJSON(await board(env, 'student-reset', { email: body.email }));
  return json({ error: 'Not found.' }, 404);
}

/* ---------------- review games (Donny, 2026-10-26) ---------------- */

// A review game is a Google Sheet (the physical science site's Self-Check
// "review-game"). Its script sends each student's top points and best try
// here, and they go on the class leaderboard (game-server/src/board.js,
// "Review games"). The sheet proves it is the teacher's with a key made from
// the teacher password, which the teacher copies from the Leaderboard page
// into the sheet's Settings tab. Changing EDIT_PASSWORD changes the key.
// A game made on the Launchpad (2026-12-24, class-tools assessments/) has no sheet of its own: the tests program sends the same
// thing for it, with the game's short id (GAME_ID) and its student link here, /pass/test/?a=<id>.
async function reviewKey(env) {
  const key = await crypto.subtle.importKey('raw', new TextEncoder().encode(String(env.EDIT_PASSWORD).trim()), { name: 'HMAC', hash: 'SHA-256' }, false, ['sign']);
  return hex(await crypto.subtle.sign('HMAC', key, new TextEncoder().encode('is8-review-game-v1')));
}

async function reviewResults(request, env) {
  if (!env.LIVE) return needLive();
  if (!env.EDIT_PASSWORD) return json({ error: 'This site has no teacher password yet (README, step 3).' }, 503);
  let body = null;
  try { body = await request.json(); } catch { body = null; }
  const given = String((body && body.key) || '').trim().toLowerCase();
  if (!/^[0-9a-f]{64}$/.test(given) || !same(given, await reviewKey(env))) {
    await new Promise((r) => setTimeout(r, 700));
    return json({ error: 'That review game key is not right. Copy it again from the Leaderboard page (Review game key).' }, 401);
  }
  const game = String((body.game && body.game.id) || '').replace(/[^A-Za-z0-9_-]/g, '').slice(0, 60);
  if (!game) return json({ error: 'The sheet did not say which game this is.' }, 400);
  const title = String((body.game && body.game.title) || '').slice(0, 200);
  // The student link and each period's Classroom due date (2026.11.15 sheets, every hour): the current review game banner.
  const g = body.game || {};
  const info = 'dues' in g || 'link' in g ? { link: String(g.link || '').slice(0, 2000), dues: g.dues && typeof g.dues === 'object' ? g.dues : {}, goal: g.goal && typeof g.goal === 'object' ? g.goal : null } : null;
  return boardJSON(await board(env, 'review', { game, title, info, rows: Array.isArray(body.rows) ? body.rows.slice(0, 500) : [] }));
}

/* ---------------- the current review game (Donny, 2026-11-15) ---------------- */

// The teacher picks a review game on the Review page; a banner above the folders shows it to every student with a countdown
// to their own period's due time (start of class on test day, from Classroom through the game's sheet), the period race, and
// their best try. The Play button is the sheet's own Class Pass link, the same one Classroom has, so a student's score lands in
// that sheet and on the leaderboard either way. KV review-current = { id: the game's Google Sheet id, on, saved }.
// A game made on the Launchpad (2026-12-24) is picked by its own short id, or by its student link on this site.
const GAME_ID = /^[a-z0-9]{4,20}$/;   // what the tests program takes as an assignment's id (it makes them "c" and 7 letters or digits)
// The id in such a link, '' for anything else. Only the id is kept, so the link's other parts (its type and title) don't matter.
function siteGameId(given, origin) {
  let u = null;
  try { u = new URL(given); } catch { return ''; }
  const a = u.searchParams.getAll('a');
  return (u.origin === origin || u.origin === BOOK_SITE) && /^\/pass\/test\/(?:game\/)?$/.test(u.pathname) && a.length === 1 && GAME_ID.test(a[0]) ? a[0] : '';
}

// Every folder and set name with the folder it is in, so a game's title finds its unit ("Review: Kinetic Energy and Speed" is
// in the set "Kinetic Energy and Speed", in the folder "Energy of Motion").
function reviewTopicList(lib) {
  const folders = new Map(lib.folders.map((f) => [f.id, f]));
  const top = (f) => { let x = f; for (let i = 0; x && x.parent && folders.has(x.parent) && i < 5; i += 1) x = folders.get(x.parent); return x; };
  return lib.folders.map((f) => ({ name: f.name, unit: (top(f) || f).name }))
    .concat(lib.sets.map((s) => ({ name: s.title, unit: folders.has(s.folder) ? top(folders.get(s.folder)).name : '' })));
}

// GET /api/pass/current-review (anyone; a signed-in student sends X-Pass): the banner, or { game: null }.
async function currentReview(request, env, url) {
  const pick = env.FLASHCARDS ? await env.FLASHCARDS.get('review-current', 'json') : null;
  if (!pick || !pick.id || !pick.on) return json({ game: null }, 200, { 'cache-control': 'no-store' });
  const lib = await library(env, url);
  const r = await board(env, 'review-current', { id: pick.id, token: passToken(request), topics: reviewTopicList(lib) });
  return json(r.data, r.status, { 'cache-control': 'no-store' });
}

// GET /api/review/games (teacher): the review games the site knows, the periods, and the current pick.
async function reviewGamesApi(env, url) {
  if (!env.LIVE) return needLive();
  const lib = await library(env, url);
  const [r, pick] = await Promise.all([board(env, 'review-games', { topics: reviewTopicList(lib) }), env.FLASHCARDS.get('review-current', 'json')]);
  if (r.status !== 200) return boardJSON(r);
  return json({ ...r.data, current: pick && pick.id ? { id: pick.id, on: Boolean(pick.on), saved: pick.saved || 0 } : null });
}

// PUT /api/review/current (teacher) { id, on }: id = a game's sheet id or its own short id, or a Google Sheet link or a student
// link on this site (the id is taken from it);
// '' takes the banner down for good. on: false hides it but keeps the pick.
async function putReviewCurrent(request, env) {
  let body = {};
  try { body = (await request.json()) || {}; } catch { body = {}; }
  const given = String(body.id || '').trim();
  if (!given) {
    await env.FLASHCARDS.delete('review-current');
    return json({ ok: true, current: null });
  }
  // one student's private pass is not the game's link
  if (/#share=/.test(given)) return json({ error: 'That link is for one student only. On the Launchpad, click Copy link in the game’s row and paste that one.' }, 400);
  const m = /\/spreadsheets\/(?:u\/\d+\/)?d\/([A-Za-z0-9_-]{20,60})/.exec(given);
  const id = m ? m[1] : siteGameId(given, new URL(request.url).origin) || given;
  if (!/^[A-Za-z0-9_-]{20,60}$/.test(id) && !(id !== given || await knownGame(env, id))) return json({ error: 'That is not a review game’s link. Paste the game’s student link (it has /pass/test/ in it), or the address of an older game’s Google Sheet (it has /spreadsheets/d/ in it).' }, 400);
  const pick = { id, on: body.on !== false, saved: Date.now() };
  await env.FLASHCARDS.put('review-current', JSON.stringify(pick));
  return json({ ok: true, current: pick });
}

// A short id by itself: one the tests program makes, or one of a game that has sent its points. Other words are a slip.
async function knownGame(env, id) {
  if (/^c[a-z0-9]{7}$/.test(id)) return true;
  if (!GAME_ID.test(id) || !env.LIVE) return false;
  const r = await board(env, 'review-games', { topics: [] });
  return r.status === 200 && (r.data.games || []).some((g) => g.id === id);
}

/* ---------------- the Class List sheet (Donny, 2026-11-10) ---------------- */

// The class list lives in a Google Sheet now (class-tools/class-list): its Classes tab picks which Google
// Classroom classes are on the site, and it sends the students here (replacing the roster pasted on the
// Leaderboard page) when it changes, at least once a day. It proves it is the teacher's with the Class list
// key (made from the teacher password, like the review game key), which the teacher copies from the
// Leaderboard page into the sheet's Settings tab. The sheet is also deployed as a web app, the Assignment
// Launchpad's helper (it updates assignment sheets' code), so it sends its address too. KV class-list
// keeps what the teacher pages show: the classes, how many students, when, and the helper's address.
// A list that would take more than half of a roster of 10 or more off the site needs force (the sheet asks first).
const CL_HELPER = /^https:\/\/script\.google\.com\/macros\/s\/AKfycb[\w-]{20,200}\/exec$/;
const CL_EMAIL = /^[^@\s]{1,80}@[^@\s]{1,80}$/;

async function classListKey(env) {
  const key = await crypto.subtle.importKey('raw', new TextEncoder().encode(String(env.EDIT_PASSWORD).trim()), { name: 'HMAC', hash: 'SHA-256' }, false, ['sign']);
  return hex(await crypto.subtle.sign('HMAC', key, new TextEncoder().encode('is8-class-list-v1')));
}

async function classListSync(request, env) {
  if (!env.LIVE) return needLive();
  if (!env.EDIT_PASSWORD || !env.FLASHCARDS) return json({ error: 'This site has no teacher password or storage yet (README, step 3).' }, 503);
  const buf = await readLimited(request, 1024 * 1024);
  if (!buf) return json({ error: 'That class list is too long.' }, 413);
  let body = null;
  try { body = JSON.parse(new TextDecoder().decode(buf)); } catch { body = null; }
  const given = String((body && body.key) || '').trim().toLowerCase();
  if (!/^[0-9a-f]{64}$/.test(given) || !same(given, await classListKey(env))) {
    await new Promise((r) => setTimeout(r, 700));
    return json({ error: 'That Site key is not right. Copy it again from the website’s Leaderboard page (Class list), into the sheet’s Settings tab.' }, 401);
  }
  const text = (v, max) => (typeof v === 'string' || typeof v === 'number' ? String(v).trim().slice(0, max) : '');
  const list = Array.isArray(body.students) ? body.students : [];
  if (list.length > 2000) return json({ error: 'That is more than 2,000 students.' }, 413);
  const rows = [], seen = new Set();
  for (const s of list) {
    const email = text(s && s.email, 120).toLowerCase();
    if (!CL_EMAIL.test(email) || seen.has(email)) continue;
    seen.add(email);
    rows.push({ email, first: text(s.first, 40), last: text(s.last, 60), period: text(s.period, 20) });
  }
  if (!rows.length) return json({ error: 'The class list has no students, so nothing was changed.' }, 400);
  const now = await board(env, 'roster');
  if (now.status !== 200) return boardJSON(now);
  const have = new Set((now.data.students || []).map((s) => s.email));
  const removed = [...have].filter((e) => !seen.has(e)).length, added = rows.filter((r) => !have.has(r.email)).length;
  if (!body.force && have.size >= 10 && removed > have.size / 2) {
    return json({ error: `This list would take ${removed} of the ${have.size} students on the site off it (they could not sign in; their results are kept).` }, 409);
  }
  const r = await board(env, 'roster-put', { students: rows, mode: 'replace' });
  if (r.status !== 200) return boardJSON(r);
  const classes = (Array.isArray(body.classes) ? body.classes : []).slice(0, 200).filter((c) => c && typeof c === 'object').map((c) => ({
    name: text(c.name, 120), showsAs: text(c.showsAs, 20), show: c.show === true, count: Math.max(0, Math.min(5000, Number(c.count) || 0))
  }));
  const h = body.helper && typeof body.helper === 'object' ? body.helper : {};
  const url = CL_HELPER.test(String(h.url || '')) ? String(h.url) : '';
  const version = /^\d{4}\.\d{2}\.\d{2}[a-z]?$/.test(String(h.version || '')) ? String(h.version) : '';
  await env.FLASHCARDS.put('class-list', JSON.stringify({ classes, students: rows.length, synced: Date.now(), url, version, added, removed }));
  return json({ ok: true, saved: r.data.saved, added, removed });
}

// The Class List sheet, once a day: the nightly link check's reports it has not emailed yet. It sends back the ids
// it emailed (sent), which are then marked. { key, sent: [ids] } -> { reports: [{ id, at, items }], page }
async function classListLinks(request, env) {
  if (!env.LIVE) return needLive();
  if (!env.EDIT_PASSWORD) return json({ error: 'This site has no teacher password yet (README, step 3).' }, 503);
  let body = null;
  try { body = await request.json(); } catch { body = null; }
  const given = String((body && body.key) || '').trim().toLowerCase();
  if (!/^[0-9a-f]{64}$/.test(given) || !same(given, await classListKey(env))) {
    await new Promise((r) => setTimeout(r, 700));
    return json({ error: 'That Site key is not right. Copy it again from the website’s Leaderboard page (Class list), into the sheet’s Settings tab.' }, 401);
  }
  const sent = (Array.isArray(body.sent) ? body.sent : []).slice(0, 50).map(Number).filter((n) => Number.isInteger(n) && n > 0);
  return boardJSON(await board(env, 'links-news', { sent }));
}

// The Class List sheet, for the Launchpad's completion numbers (Donny, 2026-12-08): the saved Launchpad list's results sheet IDs
// and student link app IDs, nothing else, so the sheet reads only results sheets that are on the list. { key } -> { items: [{ sheet, app }] }
async function classListLaunchpad(request, env) {
  if (!env.EDIT_PASSWORD || !env.FLASHCARDS) return json({ error: 'This site has no teacher password or storage yet (README, step 3).' }, 503);
  let body = null;
  try { body = await request.json(); } catch { body = null; }
  const given = String((body && body.key) || '').trim().toLowerCase();
  if (!/^[0-9a-f]{64}$/.test(given) || !same(given, await classListKey(env))) {
    await new Promise((r) => setTimeout(r, 700));
    return json({ error: 'That Site key is not right. Copy it again from the website’s Leaderboard page (Class list), into the sheet’s Settings tab.' }, 401);
  }
  const saved = await env.FLASHCARDS.get('launchpad', 'json');
  // A card brought into the new format keeps its old sheet and old student link, so the sheet's own numbers go on being counted.
  const APP = /[?&]app=(AKfycb[\w-]{20,200})/;
  const items = ((saved && saved.items) || []).filter((it) => it && LP_SHEET.test(String(it.sheet || ''))).map((it) => {
    const m = APP.exec(String(it.link || '')) || APP.exec(String(it.old || ''));
    return { sheet: String(it.sheet), app: m ? m[1] : '', date: LP_DATE.test(String(it.date || '')) ? String(it.date) : '' };   // date: the Class List sheet's hourly count skips past quarters
  });
  return json({ items });
}

// The teacher pages (Leaderboard, Launchpad): is a Class List sheet sending the list, and the key it needs.
async function classListGet(env) {
  if (!env.EDIT_PASSWORD) return json({ error: 'This site has no teacher password yet (README, step 3).' }, 503);
  const saved = await env.FLASHCARDS.get('class-list', 'json');
  return json({ connected: Boolean(saved && saved.synced), ...(saved || {}), key: await classListKey(env) });
}

/* ---------------- suggested definitions ---------------- */

// While the teacher types a term, the editor asks here for definitions to
// pick from, like Quizlet's suggestions: the book's own glossary first (its
// wording is written for Grade 8), then WordNet (Princeton's free dictionary,
// short definitions, knows two word science terms), then Wiktionary. (The
// Free Dictionary API was dropped on 2026-09-24: from Cloudflare it was too
// slow to answer, and it is built on Wiktionary anyway.) Only a signed in teacher can ask. Answers are cached for
// a day. "checked" says what each source did, so a source that stops
// answering is easy to spot (open /api/suggest?term=food while signed in).
async function suggest(env, url) {
  const term = String(url.searchParams.get('term') || '').trim().slice(0, 80);
  if (term.length < 2) return json({ suggestions: [] });
  const out = [];
  const seen = new Set();
  const checked = {};
  const add = (def, source) => {
    const d = String(def || '').replace(/\s+/g, ' ').trim();
    const k = d.toLowerCase().replace(/[^a-z0-9 ]/g, '');
    if (!d || d.length > 500 || seen.has(k)) return;
    seen.add(k);
    out.push({ def: d.charAt(0).toUpperCase() + d.slice(1) + (/[.!?]$/.test(d) ? '' : '.'), source });
  };
  try {
    const res = await env.ASSETS.fetch(new URL(APP + '/assets/glossary.json', url));
    if (res.ok) (await res.json()).filter((g) => g.term.toLowerCase() === term.toLowerCase()).forEach((g) => add(g.def, 'This book'));
  } catch { /* no glossary, carry on */ }
  const sources = [['wordnet', 'WordNet', wordnetDefs], ['wiktionary', 'Wiktionary', wiktionaryDefs]];
  const results = await Promise.allSettled(sources.map(([key, , get]) => cached(key, term, get)));
  results.forEach((r, i) => {
    const [key, label] = sources[i];
    if (r.status === 'fulfilled') {
      checked[key] = r.value.length ? 'found' : 'nothing';
      r.value.slice(0, 3).forEach((d) => add(d, label));
    } else {
      checked[key] = 'failed: ' + String((r.reason && r.reason.message) || r.reason).slice(0, 80);
    }
  });
  return json({ suggestions: out.slice(0, 5), checked }, 200, { 'cache-control': 'private, max-age=3600' });
}

// Keep each outside answer for a day, so a second look is instant. An empty
// answer is not kept, in case the source was only having a bad moment.
async function cached(source, term, get) {
  const key = new Request('https://suggest.cache/v2/' + source + '/' + encodeURIComponent(term.toLowerCase()));
  let cache = null;
  try { cache = caches.default; } catch { cache = null; }
  if (cache) {
    const hit = await cache.match(key).catch(() => null);
    if (hit) return hit.json();
  }
  const defs = await get(term);
  if (cache && defs.length) await cache.put(key, new Response(JSON.stringify(defs), { headers: { 'cache-control': 'public, max-age=86400' } })).catch(() => {});
  return defs;
}

// Wikimedia asks every program to say who it is.
const AGENT = 'ClassroomVocabulary/1.0 (classroom flashcard editor)';

async function lookup(address, ms = 2500) {
  const stop = new AbortController();
  const timer = setTimeout(() => stop.abort(), ms);
  try {
    return await fetch(address, { signal: stop.signal, headers: { accept: 'application/json', 'user-agent': AGENT } });
  } catch (err) {
    throw new Error(err && err.name === 'AbortError' ? 'too slow' : 'could not connect');
  } finally {
    clearTimeout(timer);
  }
}
// A source that answers "not found" has nothing; any other refusal is a failure.
async function lookupJSON(address, ms) {
  const res = await lookup(address, ms);
  if (res.status === 404) return null;
  if (!res.ok) throw new Error('answered ' + res.status);
  return res.json();
}

// WordNet through the free Datamuse API: [{ word, defs: ["n\tdefinition", ...] }].
async function wordnetDefs(term) {
  const words = await lookupJSON('https://api.datamuse.com/words?sp=' + encodeURIComponent(term.toLowerCase()) + '&md=d&max=3');
  const hit = (Array.isArray(words) ? words : []).find((w) => String(w.word || '').toLowerCase() === term.toLowerCase());
  return hit && Array.isArray(hit.defs) ? hit.defs.map((d) => String(d).replace(/^[a-z]+\t/, '')) : [];
}

// Wiktionary's own definitions, English only, with the links taken out.
async function wiktionaryDefs(term) {
  const data = await lookupJSON('https://en.wiktionary.org/api/rest_v1/page/definition/' + encodeURIComponent(term.toLowerCase().replace(/ /g, '_')));
  const defs = [];
  for (const part of (data && data.en) || []) {
    for (const d of part.definitions || []) {
      const text = String(d.definition || '').replace(/<[^>]*>/g, '').replace(/&nbsp;/g, ' ').replace(/&amp;/g, '&').replace(/&quot;/g, '"').replace(/&#39;/g, "'").trim();
      if (text) defs.push(text);
    }
  }
  return defs;
}

/* ---------------- drawing pictures ---------------- */

// "Draw it" in the editor: Cloudflare Workers AI draws a simple textbook style
// picture from the card's term and definition. Needs the Workers AI binding
// called AI on this Pages project (no key; it uses the account's free daily
// AI allowance, which the live game nickname check shares). FLUX.2 klein 9B
// is tried first (Gennaro picked it on 2026-09-30 from the drawing models
// test: the best pictures, about 7 a day on the free allowance), then klein
// 4B and FLUX.1 schnell if that fails. The picture is kept like an uploaded
// one, and the card's credit says it was drawn by AI.
const DRAW_MODELS = [
  ['@cf/black-forest-labs/flux-2-klein-9b', 'FLUX.2 klein 9B'],
  ['@cf/black-forest-labs/flux-2-klein-4b', 'FLUX.2 klein'],
  ['@cf/black-forest-labs/flux-1-schnell', 'FLUX.1 schnell']
];

const SCENE_RULES = `You plan pictures for middle school science flashcards. You get a vocabulary term and its definition. Reply with ONE sentence of at most 40 words describing a single simple, concrete scene that shows what the term means, using only things that can be drawn: organisms, objects, people, arrows, before and after panels. Scientifically accurate. Do not use the term itself or any word that gives it away, and never ask for writing, labels, letters, numbers or signs. Reply with the sentence only.`;

// A drawable scene for the term, or '' if the text AI is not available.
async function sceneFor(env, term, def) {
  try {
    const out = await env.AI.run('@cf/meta/llama-3.3-70b-instruct-fp8-fast', {
      messages: [{ role: 'system', content: SCENE_RULES }, { role: 'user', content: 'Term: ' + term + '\nDefinition: ' + (def || '(none given)') }],
      max_tokens: 90,
      temperature: 0.8
    });
    let text = String((out && out.response) || '').replace(/\s+/g, ' ').trim().replace(/^["']|["']$/g, '');
    // If the term slipped in anyway, leave it out.
    text = text.replace(new RegExp('\\b' + term.replace(/[.*+?^${}()|[\]\\]/g, '\\$&') + '\\b', 'gi'), '').replace(/\s+([,.])/g, '$1').replace(/\s{2,}/g, ' ').trim();
    return text.length > 10 ? text.slice(0, 400) : '';
  } catch {
    return '';
  }
}

async function drawImage(request, env) {
  if (!env.AI) return json({ error: 'Drawing is not switched on yet. It needs the Workers AI setting in Cloudflare (steps in the README, step 6).' }, 503);
  let body;
  try { body = await request.json(); } catch { body = null; }
  const term = String((body && body.term) || '').replace(/\s+/g, ' ').trim().slice(0, 120);
  const def = String((body && body.def) || '').replace(/\s+/g, ' ').trim().slice(0, 500);
  if (term.length < 2) return json({ error: 'Type the term first, so there is something to draw.' }, 400);
  // The term itself is never put in the drawing instructions: a picture AI
  // given a word tends to write it on the picture, which would give the
  // answer away. A text AI first turns the term and definition into a scene
  // made only of things that can be drawn.
  const scene = (await sceneFor(env, term, def)) || def || term;
  const prompt = 'Flat clip art illustration in the style of a middle school science textbook, clear simple shapes, ' +
    'bright friendly colors, plain white background. ' + scene + ' ' +
    'A wordless picture: no text, no letters, no numbers, no captions, no labels, no signs.';
  const seed = Math.floor(Math.random() * 1e9);
  let lastError = 'no answer';
  for (const [model, name] of DRAW_MODELS) {
    try {
      let out;
      if (model.includes('flux-2')) {
        const form = new FormData();
        // 9B costs the same for any size up to 1024 x 1024, so it draws that big.
        const size = model.includes('9b') ? '1024' : '768';
        form.append('prompt', prompt);
        form.append('width', size);
        form.append('height', size);
        form.append('seed', String(seed));
        const packed = new Response(form);
        out = await env.AI.run(model, { multipart: { body: packed.body, contentType: packed.headers.get('content-type') } });
      } else {
        // No seed on this one, so a small change in the framing gives a new picture each time.
        const framing = ['Centered view.', 'Side view.', 'Close-up view.', 'Wide view.', 'Slightly tilted view.', 'Front view.'][seed % 6];
        out = await env.AI.run(model, { prompt: prompt + ' ' + framing, steps: 6 });
      }
      const b64 = out && typeof out.image === 'string' ? out.image : '';
      if (!b64) throw new Error('no picture came back');
      const bin = atob(b64);
      const buf = new Uint8Array(bin.length);
      for (let i = 0; i < bin.length; i++) buf[i] = bin.charCodeAt(i);
      const saved = await putImage(env, 'image/jpeg', buf.buffer);
      if (!saved.ok) return saved;
      const info = await saved.json();
      return json({ ...info, credit: 'Drawn by AI (' + name + ') from this card', model: name });
    } catch (err) {
      lastError = String((err && err.message) || err).slice(0, 160);
    }
  }
  return json({ error: 'The AI could not draw a picture just now (' + lastError + '). Try again in a moment.' }, 502);
}

// The drawing models test page (/flashcards/draw-test/, teacher only): the
// same scene drawn by each of Cloudflare's own picture models, side by side,
// so Gennaro can pick the one Draw it should use. Nothing here is saved.
// All of these run on the free daily Workers AI allowance; the "Third-party"
// models in Cloudflare's list (OpenAI, Google) are not free, so none is here.
const TRY_MODELS = {
  'klein-4b': { id: '@cf/black-forest-labs/flux-2-klein-4b', form: true },
  'klein-9b': { id: '@cf/black-forest-labs/flux-2-klein-9b', form: true },
  'flux-2-dev': { id: '@cf/black-forest-labs/flux-2-dev', form: true },
  'lucid-origin': { id: '@cf/leonardo/lucid-origin' },
  'phoenix': { id: '@cf/leonardo/phoenix-1.0' },
  'schnell': { id: '@cf/black-forest-labs/flux-1-schnell', schnell: true }
};

function drawPrompt(scene) {
  return 'Flat clip art illustration in the style of a middle school science textbook, clear simple shapes, ' +
    'bright friendly colors, plain white background. ' + scene + ' ' +
    'A wordless picture: no text, no letters, no numbers, no captions, no labels, no signs.';
}

async function drawScene(request, env) {
  if (!env.AI) return json({ error: 'Drawing is not switched on yet.' }, 503);
  let body;
  try { body = await request.json(); } catch { body = null; }
  const term = String((body && body.term) || '').replace(/\s+/g, ' ').trim().slice(0, 120);
  const def = String((body && body.def) || '').replace(/\s+/g, ' ').trim().slice(0, 500);
  if (term.length < 2) return json({ error: 'Type the term first.' }, 400);
  const scene = (await sceneFor(env, term, def)) || def || term;
  return json({ scene, prompt: drawPrompt(scene) });
}

async function drawTry(request, env) {
  if (!env.AI) return json({ error: 'Drawing is not switched on yet.' }, 503);
  let body;
  try { body = await request.json(); } catch { body = null; }
  const m = TRY_MODELS[body && body.model];
  const prompt = String((body && body.prompt) || '').trim().slice(0, 1200);
  const seed = Math.abs(Math.floor(Number(body && body.seed))) % 1e9 || 12345;
  if (!m || prompt.length < 5) return json({ error: 'Pick a model and a prompt.' }, 400);
  const started = Date.now();
  try {
    let out;
    if (m.form) {
      const form = new FormData();
      form.append('prompt', prompt);
      form.append('width', '768');
      form.append('height', '768');
      form.append('seed', String(seed));
      const packed = new Response(form);
      out = env.AI.run(m.id, { multipart: { body: packed.body, contentType: packed.headers.get('content-type') } });
    } else if (m.schnell) {
      out = env.AI.run(m.id, { prompt, steps: 6, seed });
    } else {
      out = env.AI.run(m.id, { prompt, width: 768, height: 768, seed });
    }
    // A model that is busy or stuck is reported instead of waited on forever.
    let timer;
    out = await Promise.race([out, new Promise((_, no) => { timer = setTimeout(() => no(new Error('no picture after 60 seconds')), 60000); })]).finally(() => clearTimeout(timer));
    // Some models answer { image: base64 }, others with the picture's bytes.
    let b64 = out && typeof out.image === 'string' ? out.image : '';
    if (!b64) {
      const buf = new Uint8Array(await new Response(out).arrayBuffer());
      if (buf.length < 100) throw new Error('no picture came back');
      let bin = '';
      for (let i = 0; i < buf.length; i += 0x8000) bin += String.fromCharCode.apply(null, buf.subarray(i, i + 0x8000));
      b64 = btoa(bin);
    }
    const type = b64.startsWith('iVBOR') ? 'image/png' : b64.startsWith('UklG') ? 'image/webp' : 'image/jpeg';
    return json({ image: 'data:' + type + ';base64,' + b64, ms: Date.now() - started });
  } catch (err) {
    return json({ error: String((err && err.message) || err).slice(0, 200), ms: Date.now() - started }, 502);
  }
}

/* ---------------- finding pictures ---------------- */

// "Find pictures" in the editor: five free to use pictures for a term.
//   1. Wikipedia: the pictures in the encyclopedia article about the term and
//      the lead pictures of the next closest articles. For science words these
//      are the most on target (diagrams, organisms, real examples).
//   2. Pixabay: clean photos and illustrations, safe search on, free to use
//      without credit. Only when the site has a free Pixabay key (a Cloudflare
//      secret called PIXABAY_KEY; steps in textbook/README.md).
//   3. Wikimedia Commons file search, then Openverse, only to fill in.
// Results from the sources are taken in turn so the five are varied. Google's
// image search has no free way in and most of its pictures are not free to
// reuse. Small previews are fetched here and sent as data, so the teacher's
// browser never asks another site for anything. The picture picked is copied
// to the site with images/from-url, and its credit is kept with the card.
// "checked" says what each source did.
async function imageSearch(url, env) {
  const q = String(url.searchParams.get('q') || '').trim().slice(0, 100);
  const page = Math.min(10, Math.max(1, Number(url.searchParams.get('page')) || 1));
  if (q.length < 2) return json({ results: [] });
  const checked = {};
  const run = async (key, get) => {
    try {
      const list = await get(q, page, env);
      checked[key] = list.length ? 'found' : 'nothing';
      return list;
    } catch (err) {
      checked[key] = 'failed: ' + err.message;
      return [];
    }
  };
  const first = [run('wikipedia', wikipediaImages)];
  if (env.PIXABAY_KEY) first.push(run('pixabay', pixabayImages));
  const lists = await Promise.all(first);
  if (lists.flat().length < 8) lists.push(await run('commons', commonsImages));
  if (lists.flat().length < 8) lists.push(await run('openverse', openverseImages));
  // One from each source in turn.
  const found = [];
  const seen = new Set();
  for (let i = 0; found.length < 8 && lists.some((l) => l.length > i); i++) {
    for (const l of lists) {
      const r = l[i];
      if (r && !seen.has(r.urls[0]) && found.length < 8) { seen.add(r.urls[0]); found.push(r); }
    }
  }
  const results = [];
  for (const r of await Promise.all(found.map(withPreview))) {
    if (r && results.length < 5) results.push(r);
  }
  return json({ results, checked }, 200, { 'cache-control': 'private, max-age=3600' });
}

const WIKI = 'https://en.wikipedia.org/w/api.php?format=json&formatversion=2&action=query';
// Little pictures every article carries that are never what a card needs.
const WIKI_SKIP = /(?:icon|logo|symbol|flag|stub|question[_ ]book|edit-clear|padlock|commons-|wiktionary|wikiquote|wikisource|wikibooks|portal|disambig|ambox|crystal|nuvola|folder|increase|decrease|steady|blank|placeholder|signature|audio|speaker|loudspeaker|red_pog|location[_ ]map)/i;

async function wikipediaImages(q, page) {
  // The closest articles, each with its lead picture.
  const found = await lookupJSON(WIKI + '&generator=search&gsrsearch=' + encodeURIComponent(q) + '&gsrlimit=6&prop=pageimages&piprop=name', 4000);
  const articles = ((found && found.query && found.query.pages) || []).sort((x, y) => (x.index || 0) - (y.index || 0));
  if (!articles.length) return [];
  // Every picture in the two closest articles.
  const inTop = await lookupJSON(WIKI + '&titles=' + encodeURIComponent(articles.slice(0, 2).map((a) => a.title).join('|')) + '&prop=images&imlimit=60', 4000);
  const filesOf = new Map((((inTop && inTop.query && inTop.query.pages) || [])).map((p) => [p.title, (p.images || []).map((f) => f.title)]));
  // A picture whose file name shares words with the search is more likely
  // to show the idea itself than a map or a portrait further down the page.
  const words = q.toLowerCase().split(/[^a-z0-9]+/).filter((w) => w.length >= 3);
  const score = (n) => words.filter((w) => n.toLowerCase().includes(w)).length;
  const ranked = (list) => list.map((n, i) => [n, score(n), i]).sort((x, y) => y[1] - x[1] || x[2] - y[2]);
  const names = [];
  const addName = (n) => { n = String(n || '').replace(/_/g, ' '); if (n && !WIKI_SKIP.test(n) && !names.includes(n)) names.push(n); };
  const first = ranked(filesOf.get(articles[0].title) || []);
  // The closest article's lead picture, then its pictures that match the
  // search, then the other articles' lead pictures, then everything else.
  if (articles[0].pageimage) addName('File:' + articles[0].pageimage);
  first.filter((r) => r[1] > 0).forEach((r) => addName(r[0]));
  articles.slice(1).forEach((a) => { if (a.pageimage) addName('File:' + a.pageimage); });
  first.filter((r) => r[1] === 0).forEach((r) => addName(r[0]));
  if (articles[1]) ranked(filesOf.get(articles[1].title) || []).forEach((r) => addName(r[0]));
  const want = names.slice((page - 1) * 12, page * 12);
  if (!want.length) return [];
  const info = await lookupJSON(WIKI + '&titles=' + encodeURIComponent(want.join('|')) + '&prop=imageinfo&iiprop=url|mime|size|extmetadata&iiurlwidth=960&iiextmetadatafilter=Artist|LicenseShortName', 4000);
  const byName = new Map(((info && info.query && info.query.pages) || []).map((p) => [p.title, p]));
  return want
    .map((n) => byName.get(n))
    .filter(Boolean)
    .map((p) => ({ p, ii: (p.imageinfo || [])[0] }))
    // Diagrams drawn as SVG come back as a PNG picture, so they can be kept.
    .filter(({ ii }) => ii && ii.thumburl && /^image\/(?:jpeg|png|gif|webp|svg\+xml)$/.test(ii.mime || '') && (ii.width || 0) >= 200 && (ii.height || 0) >= 150)
    .map(({ p, ii }) => {
      const meta = ii.extmetadata || {};
      const title = String(p.title || '').replace(/^File:/, '').replace(/\.[a-z]+$/i, '').replace(/_/g, ' ');
      const artist = plainText(meta.Artist && meta.Artist.value);
      const license = plainText(meta.LicenseShortName && meta.LicenseShortName.value);
      const thumb = /\/960px-/.test(ii.thumburl) ? ii.thumburl : ii.url;
      return {
        title,
        credit: ['"' + title + '"', artist ? 'by ' + artist : '', license, '(Wikipedia)'].filter(Boolean).join(' '),
        preview: /\/960px-/.test(ii.thumburl) ? ii.thumburl.replace(/\/960px-/, '/250px-') : ii.thumburl,
        urls: [thumb]
      };
    });
}

// Pixabay: https://pixabay.com/api/docs/ (free key, pictures are free to use
// without credit; Pixabay asks that pictures are copied, never linked).
async function pixabayImages(q, page, env) {
  const data = await lookupJSON('https://pixabay.com/api/?key=' + encodeURIComponent(env.PIXABAY_KEY) + '&q=' + encodeURIComponent(q) +
    '&image_type=all&safesearch=true&per_page=10&page=' + page + '&lang=en', 4000);
  return ((data && data.hits) || [])
    .filter((h) => h.webformatURL && (h.largeImageURL || h.webformatURL))
    .map((h) => {
      const title = String(h.tags || q).split(',')[0].trim() || q;
      return {
        title,
        credit: ['"' + title + '"', h.user ? 'by ' + h.user : '', 'Pixabay License', '(Pixabay)'].filter(Boolean).join(' '),
        preview: h.webformatURL,
        urls: [h.largeImageURL, h.webformatURL].filter(Boolean)
      };
    });
}

const PICTURE = /^(?:jpe?g|png|gif|webp)$/i;
const plainText = (html) => String(html || '').replace(/<[^>]*>/g, '').replace(/&amp;/g, '&').replace(/&quot;/g, '"').replace(/&#39;/g, "'").replace(/\s+/g, ' ').trim();

async function openverseImages(q, page) {
  const data = await lookupJSON('https://api.openverse.org/v1/images/?q=' + encodeURIComponent(q) + '&page_size=10&page=' + page + '&mature=false', 4000);
  return ((data && data.results) || [])
    .filter((r) => r.url && r.thumbnail && (!r.filetype || PICTURE.test(r.filetype)))
    .map((r) => {
      const license = (String(r.license || '').toLowerCase() === 'pdm' ? 'public domain' : 'CC ' + String(r.license || '').toUpperCase() + (r.license_version ? ' ' + r.license_version : '')).trim();
      const small = r.filesize ? r.filesize < 4 * 1024 * 1024 : (r.width || 0) <= 3000;
      return {
        title: plainText(r.title) || q,
        credit: [plainText(r.title) ? '"' + plainText(r.title) + '"' : '', r.creator ? 'by ' + plainText(r.creator) : '', license, r.source ? '(' + r.source + ')' : ''].filter(Boolean).join(' '),
        preview: r.thumbnail,
        urls: small ? [r.url, r.thumbnail] : [r.thumbnail]
      };
    });
}

async function commonsImages(q, page) {
  const address = 'https://commons.wikimedia.org/w/api.php?action=query&format=json&generator=search&gsrnamespace=6' +
    '&gsrsearch=' + encodeURIComponent('filetype:bitmap ' + q) + '&gsrlimit=10&gsroffset=' + (page - 1) * 10 +
    '&prop=imageinfo&iiprop=url|mime|extmetadata&iiurlwidth=960&iiextmetadatafilter=Artist|LicenseShortName';
  const data = await lookupJSON(address, 4000);
  const pages = Object.values((data && data.query && data.query.pages) || {}).sort((x, y) => (x.index || 0) - (y.index || 0));
  return pages
    .map((p) => ({ p, info: (p.imageinfo || [])[0] }))
    .filter(({ info }) => info && info.thumburl && /^image\/(?:jpeg|png|gif|webp)$/.test(info.mime || ''))
    .map(({ p, info }) => {
      const meta = info.extmetadata || {};
      const title = String(p.title || '').replace(/^File:/, '').replace(/\.[a-z]+$/i, '');
      const artist = plainText(meta.Artist && meta.Artist.value);
      const license = plainText(meta.LicenseShortName && meta.LicenseShortName.value);
      return {
        title,
        credit: ['"' + title + '"', artist ? 'by ' + artist : '', license, '(Wikimedia Commons)'].filter(Boolean).join(' '),
        preview: info.thumburl.replace(/\/960px-/, '/250px-'),
        urls: [info.thumburl]
      };
    });
}

// The preview, fetched here and handed over as data. A picture whose preview
// will not load is left out.
async function withPreview(r) {
  try {
    const res = await fetch(r.preview, { headers: { accept: 'image/*', 'user-agent': AGENT } });
    if (!res.ok) return null;
    const buf = await res.arrayBuffer();
    const type = sniff(buf);
    if (!type || type === 'image/svg+xml' || buf.byteLength > 400000) return null;
    const bytes = new Uint8Array(buf);
    let bin = '';
    for (let i = 0; i < bytes.length; i += 0x8000) bin += String.fromCharCode(...bytes.subarray(i, i + 0x8000));
    return { title: r.title.slice(0, 200), credit: r.credit.slice(0, 300), preview: 'data:' + type + ';base64,' + btoa(bin), urls: r.urls };
  } catch {
    return null;
  }
}

/* ---------------- pictures ---------------- */

async function readLimited(request, max) {
  if (Number(request.headers.get('content-length') || 0) > max) return null;
  const buf = await request.arrayBuffer();
  return buf.byteLength > max ? null : buf;
}

// What a picture really is, from its first bytes, for sites that label every
// file "application/octet-stream".
function sniff(buf) {
  const b = new Uint8Array(buf.slice(0, 16));
  const s = String.fromCharCode(...b);
  if (b[0] === 0x89 && s.slice(1, 4) === 'PNG') return 'image/png';
  if (b[0] === 0xff && b[1] === 0xd8 && b[2] === 0xff) return 'image/jpeg';
  if (s.startsWith('GIF8')) return 'image/gif';
  if (s.startsWith('RIFF') && s.slice(8, 12) === 'WEBP') return 'image/webp';
  if (s.slice(4, 12) === 'ftypavif') return 'image/avif';
  const head = new TextDecoder().decode(buf.slice(0, 512)).trimStart().toLowerCase();
  if (head.startsWith('<svg') || (head.startsWith('<?xml') && head.includes('<svg'))) return 'image/svg+xml';
  return '';
}

// GIFs and animated WebPs are never shrunk in the browser, which would keep
// only the first frame, and may be up to 10 MB. (An animated WebP says so in
// its header; GIFs are simply all let through, since counting frames in a
// big one costs more time than the site has.)
function isAnimated(buf, type) {
  if (type === 'image/gif') return true;
  const b = new Uint8Array(buf.slice(0, 32));
  return type === 'image/webp' && b.length > 21 && String.fromCharCode(...b.subarray(12, 16)) === 'VP8X' && (b[20] & 0x02) !== 0;
}

async function putImage(env, declared, buf) {
  const type = sniff(buf) || String(declared || '').split(';')[0].trim().toLowerCase();
  if (!IMAGE_TYPES.includes(type)) return json({ error: 'That is not a picture the site can keep. Use a PNG, JPG, GIF, WebP or SVG.' }, 415);
  const animated = isAnimated(buf, type);
  if (!animated && buf.byteLength > MAX_IMAGE) return json({ error: 'That picture is bigger than 5 MB.' }, 413);
  const name = hex(await crypto.subtle.digest('SHA-256', buf));
  const key = 'img:' + name;
  // The same picture always gets the same name, so adding it twice costs nothing.
  const existing = await env.FLASHCARDS.get(key, 'stream');
  if (existing) await existing.cancel();
  else await env.FLASHCARDS.put(key, buf, { metadata: { type } });
  return json({ url: '/api/images/' + name, bytes: buf.byteLength, type, animated });
}

const privateHost = (u) => /^(?:localhost|127\.|10\.|192\.168\.|169\.254\.|\[)/.test(u.hostname);

async function imageFromUrl(request, env) {
  let body;
  try { body = await request.json(); } catch { body = null; }
  let target;
  try { target = new URL(String(body && body.url || '').trim()); } catch { target = null; }
  if (!target || !/^https?:$/.test(target.protocol) || privateHost(target)) {
    return json({ error: 'That does not look like a web address. It should start with https://' }, 400);
  }
  let got = await fetchPicture(target);
  // A GIF site's page (Giphy, Tenor and most others) names its picture in
  // the page's og:image tag, so a link to the page works as well.
  if (got.page) {
    const m = /<meta[^>]+(?:property|name)=["'](?:og:image|twitter:image)["'][^>]*content=["']([^"']+)["']/i.exec(got.page) ||
      /<meta[^>]+content=["']([^"']+)["'][^>]*(?:property|name)=["'](?:og:image|twitter:image)["']/i.exec(got.page);
    let pic = null;
    try { pic = m ? new URL(m[1].replace(/&amp;/g, '&'), target) : null; } catch { pic = null; }
    if (!pic || !/^https:$/.test(pic.protocol) || privateHost(pic)) return json({ error: 'That address is a web page, not a picture. Right-click the picture itself and choose "Copy image address".' }, 415);
    // Giphy's page picture is a still; its animated GIF sits next to it.
    if (/(^|\.)giphy\.com$/.test(pic.hostname)) pic = new URL(pic.pathname.replace(/\/[^/]*$/, '/giphy.gif'), pic);
    got = await fetchPicture(pic);
    if (got.page) return json({ error: 'That address is a web page, not a picture. Right-click the picture itself and choose "Copy image address".' }, 415);
  }
  // Giphy keeps a smaller copy of every GIF, for the ones over 10 MB.
  if (got.tooBig && /(^|\.)giphy\.com$/.test(got.url.hostname) && /\/giphy\.gif$/.test(got.url.pathname)) {
    got = await fetchPicture(new URL(got.url.pathname.replace(/giphy\.gif$/, 'giphy-downsized.gif'), got.url));
  }
  if (got.error) return got.error;
  if (got.tooBig) return json({ error: 'That picture is bigger than 10 MB.' }, 413);
  return putImage(env, got.type, got.buf);
}

// { buf, type } for a picture, { page } for a web page, or { error }.
async function fetchPicture(url) {
  let res;
  try {
    res = await fetch(url.toString(), { redirect: 'follow', headers: { accept: 'image/avif,image/webp,image/*;q=0.9,text/html;q=0.5', 'user-agent': 'Mozilla/5.0 (compatible; ClassroomVocabulary flashcards)' } });
  } catch {
    return { url, error: json({ error: 'That website could not be reached.' }, 400) };
  }
  if (!res.ok) return { url, error: json({ error: `That website would not send the picture (it answered ${res.status}).` }, 400) };
  if (Number(res.headers.get('content-length') || 0) > MAX_ANIMATED) { await res.body?.cancel(); return { url, tooBig: true }; }
  const buf = await res.arrayBuffer();
  if (buf.byteLength > MAX_ANIMATED) return { url, tooBig: true };
  if ((res.headers.get('content-type') || '').includes('text/html') && !sniff(buf)) return { url, page: new TextDecoder().decode(buf.slice(0, 300000)) };
  return { url, buf, type: res.headers.get('content-type') };
}

async function getImage(env, name) {
  if (!env.FLASHCARDS || !/^[0-9a-f]{64}$/.test(name)) return json({ error: 'Not found.' }, 404);
  const { value, metadata } = await env.FLASHCARDS.getWithMetadata('img:' + name, { type: 'arrayBuffer', cacheTtl: 86400 });
  if (!value) return json({ error: 'Not found.' }, 404);
  return new Response(value, {
    headers: {
      'content-type': (metadata && metadata.type) || 'application/octet-stream',
      'cache-control': 'public, max-age=31536000, immutable',
      // An SVG opened on its own could carry a script. This stops it running.
      'content-security-policy': "default-src 'none'; style-src 'unsafe-inline'; sandbox"
    }
  });
}
