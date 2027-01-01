/* Hiding an Easter egg right on a page (Donny, 2026-12-31; teacher only, loaded by eggs.js when he picks "Hide an Easter egg here",
   and by the /easter-eggs page for its saving and its boxes). He drags on the page to draw a rectangle, drags it to move it, and pulls
   its sides and corners to stretch it. Everything saves by itself.
   window.PS8EggStore: the list and its saving. window.PS8EggBoxes: rectangles to draw, move and stretch on an area.
   window.PS8EggHide: start(spot id, egg key). */
(function () {
"use strict";
if (window.PS8EggHide) return;
var E = function (s) { return String(s == null ? "" : s).replace(/[&<>"']/g, function (c) { return "&#" + c.charCodeAt(0) + ";"; }); };
var copy = function (v) { return JSON.parse(JSON.stringify(v)); };
var r2 = function (n) { return Math.round(n * 100) / 100; };

/* ---------------- the list, and saving it ---------------- */
function api(method, path, body, type) {
  var headers = {"X-IS8-Editor": "1"};
  if (body !== undefined) headers["content-type"] = type || "application/json";
  return fetch("/api/" + path, {method: method, credentials: "same-origin", cache: "no-store", headers: headers, body: body === undefined ? undefined : type ? body : JSON.stringify(body)})
    .then(function (r) { return r.json().catch(function () { return {}; }).then(function (d) { if (!r.ok) { var e = new Error(d.error || "The site did not answer. Try again in a minute."); e.status = r.status; throw e; } return d; }); });
}
var store = {
  api: api, cfg: null, base: 0, undo: [], dirty: false, sending: false, timer: 0, stat: "", bad: false, onchange: function () {}, onstat: function () {},
  say: function (t, bad) { store.stat = t; store.bad = Boolean(bad); store.onstat(t, bad); },
  load: function () { return api("GET", "eggs/all").then(function (d) { store.cfg = d.cfg; store.base = d.saved; store.undo = []; store.dirty = false; store.say(""); return d.cfg; }); },
  change: function (f) { var was = JSON.stringify(store.cfg); f(store.cfg); if (JSON.stringify(store.cfg) === was) return; store.undo.push(was); if (store.undo.length > 60) store.undo.shift(); store.save(); store.onchange(); },
  back: function () { if (!store.undo.length) return; store.cfg = JSON.parse(store.undo.pop()); store.save(); store.onchange(); },
  id: function () { return store.cfg.n++; },
  save: function () { store.dirty = true; store.say("Saving..."); clearTimeout(store.timer); store.timer = setTimeout(store.send, 400); },
  send: function (force) {
    if (store.sending) return; clearTimeout(store.timer); store.sending = true; store.dirty = false;
    return api("PUT", "eggs", {cfg: store.cfg, base: store.base, force: force === true}).then(function (d) {
      store.sending = false; store.base = d.saved;
      if (store.dirty) return store.send(); store.say("Saved");
    }, function (e) {
      store.sending = false; store.dirty = true; store.say("Not saved", true);
      if (e.status === 409) {
        if (confirm("Your Easter eggs were changed on another computer after this page opened.\n\nOK = keep what is on THIS page.\nCancel = use the other computer's.")) return store.send(true);
        return store.load().then(store.onchange);
      }
      if (e.status === 401) { store.say("Not saved: you are signed out", true); window.PS8Pass.teacherSignIn(); } else { store.say("Not saved. It tries again by itself.", true); store.timer = setTimeout(store.send, 10000); }
    });
  }
};
addEventListener("beforeunload", function (e) { if (store.dirty || store.sending) { e.preventDefault(); e.returnValue = ""; } });

/* ---------------- rectangles on an area ----------------
   o.items(): [{id, x, y, w, h, label, off}] in pixels of the area; o.draw(rect) a new one; o.move(id, rect, done); o.pick(id or null, x, y) */
var SIDES = ["nw", "n", "ne", "e", "se", "s", "sw", "w"];
function boxes(area, o) {
  var sel = null, act = null, ghost = null, MIN = 12;
  area.classList.add("eh-area");
  function draw() {
    area.querySelectorAll(".eh-box").forEach(function (b) { b.remove(); });
    o.items().concat(ghost ? [ghost] : []).forEach(function (i) {
      var b = document.createElement("div"); b.className = "eh-box" + (i.id === sel ? " on" : "") + (i.off ? " off" : ""); b.dataset.box = i.id;
      b.style.cssText = "left:" + i.x + "px;top:" + i.y + "px;width:" + i.w + "px;height:" + i.h + "px";
      b.innerHTML = (i.label ? '<span class="eh-tag">' + E(i.label) + "</span>" : "") + (i.id === sel ? SIDES.map(function (s) { return '<i class="eh-h ' + s + '" data-side="' + s + '"></i>'; }).join("") : "");
      area.appendChild(b);
    });
  }
  function at(e) { var r = area.getBoundingClientRect(); return [e.clientX - r.left, e.clientY - r.top]; }
  function shape(p) {
    var a = act, dx = p[0] - a.p[0], dy = p[1] - a.p[1], r = Object.assign({}, a.r), x2, y2;
    if (a.side === "new") return {x: Math.min(p[0], a.p[0]), y: Math.min(p[1], a.p[1]), w: Math.abs(dx), h: Math.abs(dy)};
    if (a.side === "move") { r.x += dx; r.y += dy; return r; }
    x2 = r.x + r.w; y2 = r.y + r.h;
    if (/w/.test(a.side)) { r.x = Math.min(r.x + dx, x2 - MIN); r.w = x2 - r.x; }
    if (/e/.test(a.side)) r.w = Math.max(MIN, r.w + dx);
    if (/n/.test(a.side)) { r.y = Math.min(r.y + dy, y2 - MIN); r.h = y2 - r.y; }
    if (/s/.test(a.side)) r.h = Math.max(MIN, r.h + dy);
    return r;
  }
  area.addEventListener("pointerdown", function (e) {
    if (e.button || e.target.closest("button,a,input,select")) return;
    var b = e.target.closest(".eh-box"), h = e.target.closest(".eh-h"), i = b && o.items().find(function (x) { return String(x.id) === b.dataset.box; });
    e.preventDefault(); area.setPointerCapture(e.pointerId);
    act = {p: at(e), side: h ? h.dataset.side : i ? "move" : "new", id: i ? i.id : null, r: i && {x: i.x, y: i.y, w: i.w, h: i.h}, far: false};
    if (i && sel !== i.id) { sel = i.id; draw(); }
  });
  area.addEventListener("pointermove", function (e) {
    if (!act) return;
    var p = at(e); if (!act.far && Math.hypot(p[0] - act.p[0], p[1] - act.p[1]) < 4) return;
    act.far = true; act.now = shape(p); o.busy && o.busy();
    if (act.side === "new") { ghost = Object.assign({id: "new"}, act.now); sel = "new"; } else o.move(act.id, act.now, false);
    draw();
  });
  function up(e) {
    if (!act) return; var a = act; act = null; ghost = null;
    if (!a.far) { if (a.side === "new") { sel = null; o.pick(null, e.clientX, e.clientY); } else o.pick(a.id); }
    else if (a.side === "new") { if (a.now.w >= 8 && a.now.h >= 8) sel = o.draw(a.now); else sel = null; }
    else o.move(a.id, a.now, true);
    draw();
  }
  area.addEventListener("pointerup", up); area.addEventListener("pointercancel", function () { act = null; ghost = null; draw(); });
  return {draw: draw, select: function (id) { sel = id; draw(); }, get sel() { return sel; }, get busy() { return Boolean(act); }};
}

/* ---------------- small pictures of the eggs ---------------- */
function thumb(e) {
  if (e.go) return '<span class="eh-pic go">Opens a page</span>';
  if (e.still || !/^https:|\.mp4$/.test(e.src)) return '<span class="eh-pic"><img loading="lazy" alt="" src="' + E(e.still || e.src) + '"></span>';
  if (/\.mp4$/.test(e.src)) return '<span class="eh-pic"><video muted playsinline preload="metadata" src="' + E(e.src) + '"></video></span>';
  return '<span class="eh-pic"><iframe loading="lazy" tabindex="-1" title="" src="' + E(e.src) + '?start=false&amp;loop=false&amp;rm=minimal"></iframe></span>';
}
function places(k) { var n = store.cfg.spots.filter(function (s) { return s.k === k; }).length; return n ? "Hidden in " + n + (n === 1 ? " place" : " places") : "Not hidden yet"; }

/* ---------------- on the page ---------------- */
var P, paper, bar, pop, tool, brush = "", using = false, moving = null, tick = 0, cameFrom = false;
var here = function () { return store.cfg.spots.filter(function (s) { return s.p === P.page; }); };
function items() {
  return here().map(function (s) { var b = moving && moving.id === s.id ? moving.r : P.boxOf(s); return b && {id: s.id, x: b.left == null ? b.x : b.left, y: b.top == null ? b.y : b.top, w: b.width || b.w, h: b.height || b.h, label: store.cfg.lib[s.k].n + (store.cfg.lib[s.k].on ? "" : " (turned off)"), off: !store.cfg.lib[s.k].on}; }).filter(Boolean);
}
var OURS = ".eh-paper,.eh-bar,.eh-pop,.egg-layer,.eh-dlg";
function under(x, y) { // what is on the page there, without our own things
  x = Math.max(1, Math.min(innerWidth - 2, x)); y = Math.max(1, Math.min(innerHeight - 2, y));
  return document.elementsFromPoint(x, y).filter(function (e) { return !e.closest(OURS); });
}
// a CSS path that finds the same thing next time
function pathOf(e) {
  var parts = [], one = function (s) { try { return document.querySelectorAll(s).length === 1; } catch (x) { return false; } };
  for (; e && e !== document.documentElement; e = e.parentElement) {
    if (e.id && /^[a-z][\w-]{1,40}$/i.test(e.id) && !/\d{4}/.test(e.id) && one("#" + e.id)) { parts.unshift("#" + e.id); break; }
    if (e === document.body) { parts.unshift("body"); break; }
    var c = Array.from(e.classList).find(function (k) { return /^[a-z][a-z-]{2,30}$/i.test(k) && !/open|active|show|hid|current|today|drag|select|load|done/i.test(k) && one("." + k); });
    if (c) { parts.unshift("." + c); break; }
    var n = 1, t = e.tagName; for (var q = e.previousElementSibling; q; q = q.previousElementSibling) if (q.tagName === t) n++;
    parts.unshift(t.toLowerCase() + ":nth-of-type(" + n + ")");
  }
  return parts.join(" > ");
}
var short = function (t, n) { t = String(t || "").replace(/\s+/g, " ").trim(); return t.length > n ? t.slice(0, n).replace(/\s+\S*$/, "") + "..." : t; };
var dayWords = function (d) { return new Date(d + "T00:00:00Z").toLocaleDateString("en-US", {timeZone: "UTC", month: "long", day: "numeric"}); };
function anchor(b) { // b: {x, y, w, h} on the screen. What the spot belongs to, and where, in words
  var cx = b.x + b.w / 2, cy = b.y + b.h / 2, e = under(cx, cy)[0] || document.body, cell = e.closest(".cal-day[data-d]");
  if (cell) {
    var ev = e.closest(".cal-pic[data-id],.cal-ev[data-id]"), d = cell.dataset.d, num = e.closest(".cal-num");
    if (!ev) ev = Array.from(cell.querySelectorAll(".cal-ev[data-id]")).find(function (x) { var r = P.rect("ev:" + x.dataset.id); return r && cx >= r.left && cx <= r.right && cy >= r.top && cy <= r.bottom; });
    if (num) return {a: "num:" + d.slice(5), at: dayWords(d) + ", the number"};
    if (ev) { var im = ev.querySelector("img"); return {a: "ev:" + ev.dataset.id, at: (short(im ? im.alt : ev.textContent, 50) || "A picture") + ", " + dayWords(d)}; }
    return {a: "day:" + d.slice(5), at: dayWords(d)};
  }
  if (e.ownerSVGElement) { e = e.ownerSVGElement; while (e.ownerSVGElement) e = e.ownerSVGElement; }
  while (e.parentElement && e !== document.body && !/^(IMG|SVG|VIDEO|IFRAME|CANVAS|BUTTON)$/i.test(e.tagName) && /^inline$|^contents$/.test(getComputedStyle(e).display)) e = e.parentElement;
  // in the empty room of something big: the closest thing in it, so the spot stays beside that
  for (var deep = 0; deep < 8 && !/^(IMG|SVG|VIDEO|IFRAME|CANVAS|TABLE)$/i.test(e.tagName); deep++) {
    var r = e.getBoundingClientRect(); if (r.width * r.height < 6 * b.w * b.h && e !== document.body) break;
    var best = null, gap = 1e9;
    Array.from(e.children).forEach(function (k) {
      if (k.matches(OURS + ",script,style,dialog,br") || getComputedStyle(k).position === "fixed") return;
      var q = k.getBoundingClientRect(); if (!q.width || !q.height) return;
      var g = Math.hypot(Math.max(q.left - cx, 0, cx - q.right), Math.max(q.top - cy, 0, cy - q.bottom)); if (g < gap) { gap = g; best = k; }
    });
    if (!best || /^inline$/.test(getComputedStyle(best).display) && !/^(IMG|SVG)$/i.test(best.tagName)) break;
    e = best;
  }
  var pic = /^(IMG|SVG|VIDEO)$/i.test(e.tagName) ? e : null, head = null;
  if (!pic && /^(FIGURE|PICTURE)$/.test(e.tagName)) pic = e.querySelector("img,svg,video");
  for (var h = document.querySelectorAll("h1,h2,h3"), i = 0; i < h.length; i++) if (!h[i].closest(".drawer,.topbar") && h[i].offsetWidth && (h[i] === e || h[i].compareDocumentPosition(e) & 4)) head = h[i];
  var name = e.closest(".topbar") ? "The bar at the top" : pic ? "Picture: " + (short(pic.alt || pic.getAttribute("aria-label") || (pic.querySelector && pic.querySelector("title") || {}).textContent, 46) || "no name") : short(e.textContent, 46) ? "\u201c" + short(e.textContent, 46) + "\u201d" : "An empty part";
  if (head && !head.contains(e) && !e.contains(head) && !e.closest(".topbar")) name += ", under " + short(head.textContent, 30);
  return {a: pathOf(e), at: name};
}
function pin(s, b) { // keep the box b in percent of what it is on
  var g = anchor(b), r = P.rect(g.a);
  if (!r) { g = {a: "body", at: "On the page"}; r = document.body.getBoundingClientRect(); }
  s.a = g.a; s.at = g.at; s.x = r2((b.x - r.left) / r.width * 100); s.y = r2((b.y - r.top) / r.height * 100); s.w = r2(b.w / r.width * 100); s.h = r2(b.h / r.height * 100);
  s.pt = document.title.replace(/ \u00b7 .*/, "").replace(/^\w+ Calendar$/, "Calendar");
  var m = P.sub(); if (m) s.sub = m; else delete s.sub;
}
function overLink(b) {
  for (var i = 1; i < 6; i++) for (var j = 1; j < 6; j++) {
    var e = under(b.x + b.w * i / 6, b.y + b.h * j / 6)[0], l = e && e.closest("a[href],button,input,select,textarea,label,summary,video,iframe");
    if (l && !l.closest(".cal-cover")) return true;
  }
  return false;
}
function firstFree() { var ks = Object.keys(store.cfg.lib), on = ks.filter(function (k) { return store.cfg.lib[k].on; }); return on.find(function (k) { return !store.cfg.spots.some(function (s) { return s.k === k; }); }) || on[0] || ks[0]; }

function drawBar() {
  var e = store.cfg.lib[brush] || store.cfg.lib[brush = firstFree()], lost = here().filter(function (s) { return !/^(ev|last|day|num):/.test(s.a) && !s.sub && !P.find(s.a); });
  bar.innerHTML = e ? '<button type="button" class="eh-pickb" data-h="brush" title="Choose another egg">' + thumb(e) + "<span><small>Next egg</small>" + E(e.n) + "</span></button>" +
    '<p class="eh-say">' + (using ? "You can click and scroll the page. Press <b>Draw spots</b> to go back." : "<b>Drag on the page</b> to draw a spot. Pull its sides to stretch it.") + "</p>" +
    (lost.length ? '<button type="button" class="eh-b" data-h="lost">' + lost.length + " lost " + (lost.length === 1 ? "its" : "their") + " place</button>" : "") +
    '<span class="eh-stat' + (store.bad ? " bad" : "") + '" role="status">' + E(store.stat) + "</span>" +
    '<button type="button" class="eh-b" data-h="use" aria-pressed="' + using + '">' + (using ? "Draw spots" : "Use the page") + "</button>" +
    '<button type="button" class="eh-b" data-h="undo"' + (store.undo.length ? "" : " disabled") + ">Undo</button>" +
    '<button type="button" class="eh-b go" data-h="done">Done</button>' : "<p class=\"eh-say\">You have no Easter eggs yet. Add one on the Easter Eggs page.</p><button type=\"button\" class=\"eh-b go\" data-h=\"done\">Done</button>";
}
function drawPop() {
  var s = here().find(function (x) { return x.id === tool.sel; }), b = s && items().find(function (x) { return x.id === s.id; });
  if (!s || !b || using || tool.busy) { pop.hidden = true; return; }
  var e = store.cfg.lib[s.k];
  pop.innerHTML = '<button type="button" class="eh-big" data-h="swap" title="Choose another egg">' + thumb(e) + '</button><b>' + E(e.n) + "</b><small>" + E(s.at) + "</small>" +
    (overLink(b) ? '<p class="eh-warn">There is a link or button under this spot. A click here opens the egg instead.</p>' : "") + (e.on ? "" : '<p class="eh-warn">This egg is turned off, so students do not get it.</p>') +
    '<div><button type="button" class="eh-b go" data-h="swap">Change egg</button><button type="button" class="eh-b" data-h="try">Try it</button><button type="button" class="eh-b bad" data-h="gone">Remove</button></div>';
  pop.hidden = false;
  var w = pop.offsetWidth, h = pop.offsetHeight, low = innerHeight - bar.offsetHeight - 24, x = b.x + b.w + 16;
  if (x + w > innerWidth - 8) x = b.x - w - 16;
  if (x < 8) x = Math.max(8, Math.min(innerWidth - w - 8, b.x + b.w / 2 - w / 2));
  pop.style.left = x + "px"; pop.style.top = Math.max(8, Math.min(low - h, b.y + b.h / 2 - h / 2)) + "px";
}
function redraw() { if (!paper) return; if (!tool.busy) tool.draw(); drawBar(); drawPop(); }
function follow() { if (paper && !tool.busy) { tool.draw(); drawPop(); } }
function chooser(title, now, done) {
  var d = document.createElement("dialog"); d.className = "eh-dlg";
  d.innerHTML = '<div class="eh-dh"><h2>' + title + '</h2><button type="button" class="eh-b" data-x>Cancel</button></div><div class="eh-grid">' + Object.keys(store.cfg.lib).map(function (k) {
    var e = store.cfg.lib[k]; return '<button type="button" data-k="' + k + '" aria-pressed="' + (k === now) + '">' + thumb(e) + "<b>" + E(e.n) + "</b><small>" + places(k) + (e.on ? "" : ", turned off") + "</small></button>"; }).join("") + "</div>";
  d.onclick = function (e) { var k = e.target.closest("[data-k]"); e.stopPropagation(); if (k || e.target === d || e.target.closest("[data-x]")) d.close(); if (k) done(k.dataset.k); };
  d.onclose = function () { d.remove(); };
  document.body.appendChild(d); d.showModal();
  var p = d.querySelector('[aria-pressed="true"]'); if (p) p.scrollIntoView({block: "center"});
}
var cur = function () { return store.cfg.spots.find(function (s) { return s.id === tool.sel; }); };
var ACT = {
  brush: function () { chooser("Which egg goes in the next spot?", brush, function (k) { brush = k; redraw(); }); },
  swap: function () { var s = cur(); chooser("Which egg goes here?", s.k, function (k) { store.change(function () { cur().k = k; }); }); },
  "try": function () { P.show(cur().k, store.cfg.lib); },
  gone: function () { var id = tool.sel; store.change(function (c) { c.spots = c.spots.filter(function (s) { return s.id !== id; }); }); tool.select(null); redraw(); },
  undo: function () { store.back(); },
  use: function () { using = !using; paper.classList.toggle("off", using); tool.select(null); redraw(); },
  lost: function () {
    var s = here().find(function (x) { return !/^(ev|last|day|num):/.test(x.a) && !x.sub && !P.find(x.a); });
    store.change(function () { pin(s, {x: innerWidth / 2 - 70, y: innerHeight / 2 - 60, w: 140, h: 90}); }); tool.select(s.id); redraw();
  },
  done: function () { if (!store.dirty && !store.sending) return stop(); clearTimeout(store.timer); var s = store.sending ? null : store.send(); var n = 0, w = setInterval(function () { if (!store.dirty && !store.sending) { clearInterval(w); stop(); } else if (++n > 100) clearInterval(w); }, 100); return s; }
};
function onClick(e) { var b = e.target.closest("[data-h]"); e.stopPropagation(); if (b) ACT[b.dataset.h](); }
function onKey(e) {
  if (!paper || document.querySelector("dialog[open]") || /^(INPUT|TEXTAREA|SELECT)$/.test(e.target.tagName)) return;
  var s = tool.sel != null && cur(), d = {ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1]}[e.key];
  if (!s || using) return;
  if (d) { var b = items().find(function (x) { return x.id === s.id; }), n = e.shiftKey ? 10 : 1; if (b) store.change(function () { pin(cur(), {x: b.x + d[0] * n, y: b.y + d[1] * n, w: b.w, h: b.h}); }); }
  else if (e.key === "Delete" || e.key === "Backspace") ACT.gone();
  else if (e.key === "Escape") { tool.select(null); redraw(); }
  else return;
  e.preventDefault(); e.stopPropagation();
}
function start(spot, egg) {
  if (paper) return;
  P = window.PS8Eggs; cameFrom = Boolean(spot || egg);
  css().then(function () { return store.cfg ? store.cfg : store.load(); }).then(function () {
    if (paper) return;
    P.hiding(true); using = false; brush = egg && store.cfg.lib[egg] ? egg : firstFree();
    paper = document.createElement("div"); paper.className = "eh-paper";
    bar = document.createElement("div"); bar.className = "eh-bar"; bar.setAttribute("role", "region"); bar.setAttribute("aria-label", "Hide an Easter egg");
    pop = document.createElement("div"); pop.className = "eh-pop"; pop.hidden = true;
    document.body.append(paper, pop, bar); bar.onclick = pop.onclick = onClick;
    tool = boxes(paper, {
      items: items, busy: function () { pop.hidden = true; },
      draw: function (r) { var id = store.id(); store.change(function (c) { var s = {id: id, k: brush, p: P.page}; pin(s, r); c.spots.push(s); }); brush = firstFree(); setTimeout(redraw); return id; },
      move: function (id, r, done) { moving = done ? null : {id: id, r: r}; if (done) { store.change(function (c) { pin(c.spots.find(function (s) { return s.id === id; }), r); }); setTimeout(redraw); } },
      pick: function (id, x, y) {
        if (id == null) { var t = under(x, y)[0], go = t && t.closest(".cal-tab,.cal-home"); if (go) go.click(); } // the calendar's months still turn
        setTimeout(redraw);
      }
    });
    store.onchange = redraw; store.onstat = function () { var s = bar && bar.querySelector(".eh-stat"); if (s) { s.textContent = store.stat; s.classList.toggle("bad", store.bad); } };
    addEventListener("scroll", follow, true); addEventListener("resize", follow); addEventListener("keydown", onKey, true); tick = setInterval(follow, 700);
    redraw();
    if (spot) goTo(spot, 0);
  }, function (e) { if (e.status === 401) window.PS8Pass.teacherSignIn(); else alert(e.message); });
}
function goTo(id, n) { // the page may still be drawing (the calendar loads its days)
  var s = here().find(function (x) { return x.id === id; }), b = s && P.boxOf(s);
  if (!s) return;
  if (!b) { if (n < 30) setTimeout(function () { goTo(id, n + 1); }, 200); return; }
  if (b.top < 80 || b.top + b.height > innerHeight - 110) { var el = P.find(s.a); scrollBy({top: b.top + b.height / 2 - innerHeight / 2, behavior: "instant"}); if (!el) return; }
  tool.select(id); redraw();
}
function stop() {
  removeEventListener("scroll", follow, true); removeEventListener("resize", follow); removeEventListener("keydown", onKey, true); clearInterval(tick);
  [paper, bar, pop].forEach(function (x) { x.remove(); }); paper = null; store.onchange = store.onstat = function () {};
  if (cameFrom) { location.href = "/easter-eggs"; return; }
  P.hiding(false); P.use(copy(store.cfg)); store.cfg = null;
}
function css() {
  if (document.querySelector("link[data-eh]")) return Promise.resolve();
  return new Promise(function (ok) { var l = document.createElement("link"); l.rel = "stylesheet"; l.dataset.eh = "1"; l.href = (window.PS8Eggs ? window.PS8Eggs.base : "/assets/") + "eggs-hide.css"; l.onload = l.onerror = ok; document.head.appendChild(l); });
}
window.PS8EggStore = store; window.PS8EggBoxes = boxes; window.PS8EggHide = {start: start, thumb: thumb, places: places};
})();
