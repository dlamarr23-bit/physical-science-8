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
