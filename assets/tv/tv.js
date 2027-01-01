/* The Class TV page (tv.html, Donny 2027-01-01): plays today's slides over and over on the classroom TV, which has its own device.
   No sign-in. It reads what he planned (/api/tv), draws each slide fresh, and listens for changes while it plays: a slide he changes is redrawn in
   place, a new one joins the loop, and a new day starts by itself at midnight. Pictures are kept on this device (Cache Storage), so the show goes on
   when the internet drops. ?day=2027-01-11 plays another day (Play this day on the planner), ?at=<slide> starts there. */
(function () {
"use strict";
const D = PS8Draw, P = PS8Plan, $ = (i) => document.getElementById(i), Q = new URLSearchParams(location.search), DAY = /^\d{4}-\d\d-\d\d$/.test(Q.get("day") || "") ? Q.get("day") : "";
const today = () => DAY || P.iso(new Date()), clock = () => { const d = new Date(); return DAY ? new Date(DAY + "T" + d.toTimeString().slice(0, 8)) : d; };
let show = [], at = -1, lay = null, cur = null, day = "", timer = 0, held = false, dark = false, rev = 0, V = {}, ws = null, ready = false, began = 0, left = 0;
const get = (u) => fetch(u, { cache: "no-store" }).then((r) => { if (!r.ok) throw new Error(r.status); return r.json(); });
// the last good copy of everything, for a morning with no internet
const keep = (k, v) => { try { localStorage.setItem("tv-" + k, JSON.stringify(v)); } catch (e) { /* full: the next load needs the internet */ } }, kept = (k) => { try { return JSON.parse(localStorage.getItem("tv-" + k)); } catch (e) { return null; } };
const ask = (u, k) => get(u).then((d) => { keep(k, d); return d; }).catch((e) => { const d = kept(k); if (d) return d; throw e; });

/* ---------------- what he saved ---------------- */
function put(key, v, val) {
  if (V[key] && V[key] >= v) return false; V[key] = v; rev = Math.max(rev, v); const m = /^(w|s)-(.+)$/.exec(key);
  if (key === "set") P.st.set = val || {}; else if (m && val === null) delete P.st[m[1]][m[2]]; else if (m) P.st[m[1]][m[2]] = val;
  return true;
}
function takeAll(d) { let n = 0; for (const k in d.items || {}) if (put(k, d.items[k].v, d.items[k].val)) n++; return n; }
const load = () => ask("/api/tv", "state").then(takeAll);
const around = () => Promise.all([ask("/api/calendar", "cal").then((d) => P.setCal((d.cal || d).years)).catch(() => {}), ask("/api/agenda", "agenda").then((d) => { P.topics = Object.fromEntries((d.days || []).map((x) => [x.d, x.topic])); }).then(ahead1).catch(() => {})]);
// Play on the planner, for a day that has not come yet: the public agenda stops at today, so the topic comes from his Lesson Plans (he is signed in there)
const ahead1 = () => !DAY ? 0 : get("/api/lesson-plans").then((d) => new Promise((r) => { const s = document.createElement("script"); s.src = "/assets/agenda-rules.js"; s.onload = () => { P.topics = Object.fromEntries(window.PS8Agenda.agendaFor(d.plan, DAY).days.map((x) => [x.d, x.topic])); r(); }; s.onerror = r; document.head.append(s); })).catch(() => {});

/* ---------------- pictures, kept on this device ---------------- */
const box = "caches" in window ? caches.open("class-tv").catch(() => null) : Promise.resolve(null);
async function grab(u) {
  if (D.kept[u]) return; const c = await box; let r = c && await c.match(u);
  if (!r) { r = await fetch(u); if (!r.ok) throw new Error(u); if (c) await c.put(u, r.clone()).catch(() => {}); }
  D.kept[u] = URL.createObjectURL(await r.blob());
}
const files = (s) => [s.bg && s.bg.m, ...s.o.map((p) => p.m)].filter(Boolean).map((m) => { const k = D.kept; D.kept = {}; const u = D.src(m).u; D.kept = k; return u; });
const have = (s) => Promise.all([D.need([s]), ...files(s).map((u) => grab(u).catch(() => {}))]);
async function ahead() {   // the rest of the day's slides, one after another, then let go of the ones no slide uses
  const want = new Set(show.flatMap((x) => files(x.s))); for (const x of show.slice()) await have(x.s);
  for (const u in D.kept) if (!want.has(u) && !(cur && files(cur.s).includes(u))) { URL.revokeObjectURL(D.kept[u]); delete D.kept[u]; }
}

/* ---------------- playing ---------------- */
const sig = (x) => JSON.stringify([x.s.bg, x.s.o]);
function make(x, cls) { const e = document.createElement("div"); e.className = "lay " + cls; e.innerHTML = D.draw(x.s, "move", clock()); return e; }
const waitFor = (e) => Promise.race([Promise.all([...e.querySelectorAll("video,img")].map((v) => v.tagName === "IMG" ? v.decode().catch(() => {}) : v.readyState >= 2 ? 0 : new Promise((r) => { v.onloadeddata = r; v.onerror = r; }))), new Promise((r) => setTimeout(r, 4000))]);
const playAll = (e) => e.querySelectorAll("video").forEach((v) => { v.muted = true; v.play().catch(() => {}); });
let turn = 0;
async function go(n) {
  if (!show.length) return; const t = ++turn; clearTimeout(timer); at = ((n % show.length) + show.length) % show.length; const x = show[at];
  await Promise.race([have(x.s), new Promise((r) => setTimeout(r, 15000))]); if (t !== turn) return;
  const e = make(x, "wait"); $("stage").append(e); await waitFor(e); if (t !== turn) { e.remove(); return; }
  // start the moving backgrounds and the animations together, when it can be seen
  const how = lay ? P.st.set.tr || "fade" : "none", old = lay; e.querySelectorAll("video").forEach((v) => { v.currentTime = 0; });
  $("stage").classList.toggle("cube", how === "cube"); e.className = "lay" + (how === "none" ? "" : " in-" + how); if (old && how === "cube") old.classList.add("out-cube");
  playAll(e); lay = e; cur = x; $("note").hidden = true;
  if (old) setTimeout(() => old.remove(), how === "none" ? 60 : 1000);
  setTimeout(() => { e.classList.remove("in-fade", "in-cube"); if (lay === e) $("stage").classList.remove("cube"); }, 1000);
  left = x.sec * 1000; run(); tell(); window.TV.now = x.id;
}
function run() { clearTimeout(timer); began = Date.now(); if (!held && !dark) timer = setTimeout(() => { if (show.length > 1 || sigNow() !== sig(cur)) go(at + 1); else { left = show[0].sec * 1000; run(); } }, left); }
const sigNow = () => show[at] ? sig(show[at]) : "";
// The plan changed (or a new day began): keep the slide that is on, redraw it when it is different, and go on from there
async function again(first) {
  const now = clock(); day = today(); const next = P.show(day, now); show = next; if (!show.length) { $("note").textContent = "There are no slides for today yet."; $("note").hidden = false; return; }
  if (first || !cur) { const k = show.findIndex((x) => x.id === Q.get("at")); await go(k < 0 ? 0 : k); ahead(); return; }
  const k = show.findIndex((x) => x.id === cur.id);
  if (k < 0) { at = Math.min(at, show.length) - 1; if (!held) { left = Math.min(Math.max(0, left - (Date.now() - began)), 1500); run(); } else go(at + 1); }
  else {
    at = k; const x = show[k], was = sig(cur);
    if (sig(x) !== was) { const t = ++turn; await have(x.s); if (t !== turn) return; const e = make(x, "wait same"); $("stage").append(e); await waitFor(e); if (t !== turn) { e.remove(); return; } const old = lay; sync(old, e); e.className = "lay same"; playAll(e); lay = e; setTimeout(() => old && old.remove(), 80); cur = x; if (!held && left - (Date.now() - began) < 4000) { left = 4000; run(); } else if (!held) { left = left - (Date.now() - began); run(); } }
    else cur = x;
  }
  tell(); ahead();
}
// the moving background goes on from the same spot
function sync(a, b) { if (!a) return; const l = [...a.querySelectorAll("video")]; b.querySelectorAll("video").forEach((v) => { const o = l.find((q) => q.src === v.src); if (o) v.currentTime = o.currentTime; }); }
let soon = 0; const later = () => { clearTimeout(soon); soon = setTimeout(() => again(), 150); };

/* ---------------- the clocks, and midnight ---------------- */
function beat() {
  const d = clock(); D.tick($("stage"), (id) => { const x = [cur, ...show].find((q) => q && q.s.id === id); return x && x.s; }, d); if (ready && day && day !== today()) { around().then(() => again()); day = today(); }
  setTimeout(beat, 1000 - (Date.now() % 1000) + 5);
}

/* ---------------- the live line to his planner ---------------- */
function tell() { if (ws && ws.readyState === 1 && cur) ws.send(JSON.stringify({ t: "at", id: cur.id, n: at + 1, of: show.length, hold: held, blank: dark, day })); bar(); }
const DO = {
  next: () => go(at + 1), prev: () => go(at - 1),
  hold: () => { if (held) return; held = true; left = Math.max(1000, left - (Date.now() - began)); clearTimeout(timer); tell(); }, play: () => { held = false; dark = false; $("dark").hidden = true; run(); tell(); },
  blank: () => { dark = !dark; $("dark").hidden = !dark; if (!dark) run(); else clearTimeout(timer); tell(); }, go: (id) => { const k = show.findIndex((x) => x.id === id); if (k >= 0) { dark = false; $("dark").hidden = true; go(k); } }, reload: () => location.reload()
};
let tries = 0, pinger = 0;
function listen() {
  clearInterval(pinger); try { ws = new WebSocket(location.origin.replace(/^http/, "ws") + "/api/tv/ws?tv=1"); } catch (e) { ws = null; return setTimeout(listen, 30000); }
  let pong = Date.now();
  ws.onopen = () => { tries = 0; pong = Date.now(); load().then((n) => { if (n && ready) later(); }).catch(() => {}); tell(); pinger = setInterval(() => { if (Date.now() - pong > 70000) { ws.close(); return; } try { ws.send("ping"); } catch (e) { /* closing */ } }, 25000); };
  ws.onmessage = (e) => { pong = Date.now(); if (e.data === "pong") return; let m; try { m = JSON.parse(e.data); } catch (x) { return; } if (m.t === "put" && put(m.key, m.v, m.val)) { if (ready) later(); } if (m.t === "cmd" && DO[m.c] && !DAY) DO[m.c](m.id); };
  ws.onclose = () => { clearInterval(pinger); setTimeout(listen, Math.min(30000, 1500 * ++tries)); };
}
setInterval(() => load().then((n) => { if (n && ready) later(); }).catch(() => {}), 3e5);   // in case the line is down
setInterval(() => around().then(() => { if (ready) later(); }), 36e5);

/* ---------------- the screen ---------------- */
function bar() { $("hold").textContent = held || dark ? "Play" : "Pause"; $("where").textContent = show.length ? "Slide " + (at + 1) + " of " + show.length : ""; }
const full = () => { const r = document.documentElement.requestFullscreen && document.documentElement.requestFullscreen({ navigationUI: "hide" }); if (r) r.catch(() => {}); };
$("start").onclick = () => { $("start").hidden = true; full(); awake(); };
setTimeout(() => { $("start").hidden = true; }, 20000);   // nobody there (the page opened by itself in the morning): the slides are what matters. A click still fills the screen.
$("stage").onclick = () => { if (!document.fullscreenElement) full(); awake(); };
$("bar").onclick = (e) => { const b = e.target.closest("button"); if (!b) return; const c = b.dataset.c; if (c === "full") { if (document.fullscreenElement) document.exitFullscreen(); else full(); } else if (c === "hold" && (held || dark)) DO.play(); else DO[c](); };
document.addEventListener("keydown", (e) => { const c = { ArrowRight: "next", ArrowLeft: "prev", b: "blank", B: "blank" }[e.key]; if (c) DO[c](); else if (e.key === " " && !/BUTTON/.test(e.target.tagName)) { e.preventDefault(); if (held) DO.play(); else DO.hold(); } else if (e.key === "f" || e.key === "F") { $("start").hidden = true; full(); } });
let qt = 0; const seen = () => { document.body.classList.remove("quiet"); if ($("start").hidden) $("bar").hidden = false; clearTimeout(qt); qt = setTimeout(() => { document.body.classList.add("quiet"); $("bar").hidden = true; }, 3000); };
document.addEventListener("mousemove", seen); document.addEventListener("fullscreenchange", () => { if (document.fullscreenElement) { $("start").hidden = true; awake(); } }); seen();
if (matchMedia("(display-mode: fullscreen), (display-mode: standalone)").matches || innerHeight >= screen.height || DAY) $("start").hidden = true;   // already the whole screen (an installed app, or F11)
addEventListener("resize", () => { if (innerHeight >= screen.height) $("start").hidden = true; });
let lock = null; async function awake() { try { if (!lock && navigator.wakeLock) { lock = await navigator.wakeLock.request("screen"); lock.onrelease = () => { lock = null; }; } } catch (e) { /* not allowed here: the device's own settings decide */ } }
document.addEventListener("visibilitychange", () => { if (!document.hidden) { awake(); if (lay) playAll(lay); } }); awake();

window.TV = { now: "", list: () => show.map((x) => x.id), do: DO };
(async () => {
  for (let n = 0; ; n++) {
    try { const l = await ask("/assets/tv/library.json", "lib"); P.lib = l; D.media = l.media; D.fonts = l.fonts; await Promise.all([load(), around()]); break; }
    catch (e) { $("note").textContent = "Waiting for the internet..."; $("note").hidden = false; await new Promise((r) => setTimeout(r, 5000)); }
  }
  listen(); beat(); await again(true); ready = true; later();
})();
})();
