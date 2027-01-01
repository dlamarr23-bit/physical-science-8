/* The Easter eggs (Donny, 2026-12-31). On every page with the Class Pass menu (pass-menu.js loads this): the hidden spots for this page,
   and the egg that fills the screen when one is clicked. He hides them with "Hide an Easter egg here" in his menu (eggs-hide.js) and
   keeps them on /easter-eggs. Where they are kept: app-source/server/eggs.js.

   A spot is a rectangle measured in percent of something on the page (a picture, a heading, a paragraph), so it stays on it on a
   phone, a Chromebook and the projector. The mouse turns into the link hand over a spot (he asked for that, so students can find them).
   On the calendar a spot can sit on an event (ev:ID, or last:ID for its last emoji), so it moves with the event, or on a date
   (day:MM-DD, num:MM-DD for the number), so it comes back every year, on the nearest school day.

   window.PS8Eggs: hide(spot, egg), show(egg key, list), find(a), rect(a), use(list), page, sub() */
(function () {
"use strict";
if (window.PS8Eggs || window.top !== window) return;
var base = (document.currentScript && document.currentScript.src || "").replace(/eggs\.js.*$/, "") || "/assets/";
var page = location.pathname.replace(/\.html$/, "").replace(/\/index$/, "/").replace(/(.)\/$/, "$1") || "/";
var MINE = /^\/(easter-eggs|screens|lesson-plans|launchpad|feedback|site-check|class-videos)$/; // his own pages: nothing to find there
var lib = {}, spots = [], layer = null, timer = 0, frame = 0, hiding = false;
var $ = function (s) { try { return document.querySelector(s); } catch (e) { return null; } };
var coarse = window.matchMedia && matchMedia("(pointer:coarse)").matches;

var css = document.createElement("style");
css.textContent =
  ".egg-layer{position:absolute;left:0;top:0;width:0;height:0}" +
  ".egg-spot{position:absolute;z-index:45;margin:0;padding:0;border:0;background:none;cursor:pointer;-webkit-tap-highlight-color:transparent}" +
  ".egg-spot.up{z-index:55}.egg-spot:focus-visible{outline:3px dashed #ffb300;outline-offset:2px}" +
  ".cal-teacher .egg-spot{pointer-events:none;border:2px dashed #ffb300;border-radius:4px}" +   // his own calendar: he still clicks and drags the days
  ".pt-editing .egg-layer,.egg-hiding .egg-layer{display:none}@media print{.egg-layer{display:none}}" +
  ".egg-view{position:fixed;inset:0;width:100vw;height:100vh;height:100dvh;max-width:none;max-height:none;margin:0;padding:0;border:0;background:#000;overflow:hidden;cursor:pointer}" +
  ".egg-view[open]{display:flex;align-items:center;justify-content:center}.egg-view::backdrop{background:#000}" +
  ".egg-art{position:relative;background:#000 center/100% 100% no-repeat;cursor:default;flex:none}" +
  ".egg-art>img,.egg-art>video,.egg-art>iframe{display:block;width:100%;height:100%;border:0;object-fit:contain}" +
  ".egg-hot{position:absolute;margin:0;padding:0;border:0;background:none;cursor:pointer;border-radius:6px}.egg-hot:focus-visible{outline:4px solid #ffb300}" +
  ".egg-x{position:absolute;top:10px;right:10px;z-index:2;width:46px;height:46px;border-radius:50%;border:2px solid #fff;background:rgba(0,0,0,.72);color:#fff;font:700 24px/1 system-ui,sans-serif;cursor:pointer;padding:0}" +
  ".egg-x:hover{background:#b3261e}.egg-x:focus-visible{outline:3px solid #ffb300}";
document.head.appendChild(css);

/* ---------------- what a spot sits on ---------------- */
function sub() { // the calendar's open month
  if ($(".cal-cover")) return "cover";
  var t = $('.cal-tab[aria-current="true"]');
  return t ? t.textContent.trim().toLowerCase() : "";
}
function dayCell(md) {
  var best = null, gap = 3;
  document.querySelectorAll(".cal-day[data-d]").forEach(function (c) {
    var d = c.dataset.d, g = Math.abs(Date.parse(d + "T00:00:00Z") - Date.UTC(+d.slice(0, 4), +md.slice(0, 2) - 1, +md.slice(3))) / 864e5;
    if (g < gap) { gap = g; best = c; }
  });
  return best;
}
function find(a) {
  var m = /^(ev|last|day|num):([\w-]+)$/.exec(a), c;
  if (!m) return $(a);
  if (m[1] === "day") return dayCell(m[2]);
  if (m[1] === "num") { c = dayCell(m[2]); return c && c.querySelector(".cal-num"); }
  return (m[1] === "ev" && $('.cal-pic[data-id="' + m[2] + '"]')) || $('.cal-ev[data-id="' + m[2] + '"]');
}
function textRect(el, last) { // the words themselves, not the empty room beside them
  var r = document.createRange(), box;
  r.selectNodeContents(el);
  if (last) {
    var w = document.createTreeWalker(el, NodeFilter.SHOW_TEXT), n, hit = null, m;
    while ((n = w.nextNode())) { var re = /\p{Extended_Pictographic}\uFE0F?/gu; while ((m = re.exec(n.data))) hit = [n, m.index, m.index + m[0].length]; }
    if (hit) { r.setStart(hit[0], hit[1]); r.setEnd(hit[0], hit[2]); }
  }
  box = r.getBoundingClientRect();
  return box.width ? box : el.getBoundingClientRect();
}
function rect(a) { // where it is on the screen now, or null when it can't be seen (a closed section, another month)
  var el = find(a), r, p, o;
  if (!el) return null;
  r = /^(ev|last):/.test(a) && el.classList.contains("cal-ev") ? textRect(el, a[0] === "l") : el.getBoundingClientRect();
  if (!r.width || !r.height) return null;
  for (p = el.parentElement; p && p !== document.body; p = p.parentElement) {
    o = getComputedStyle(p);
    if (o.visibility === "hidden" || o.opacity === "0") return null;
    if (o.overflowX !== "visible" || o.overflowY !== "visible") { var q = p.getBoundingClientRect(); if (q.right <= r.left || q.left >= r.right || q.bottom <= r.top || q.top >= r.bottom) return null; }
  }
  return r;
}
function boxOf(s) {
  if (s.sub && !/^(ev|last|day|num):/.test(s.a) && s.sub !== sub()) return null;
  var r = rect(s.a);
  return r && {left: r.left + r.width * s.x / 100, top: r.top + r.height * s.y / 100, width: r.width * s.w / 100, height: r.height * s.h / 100};
}

/* ---------------- the spots on this page ---------------- */
function build() {
  if (layer) layer.remove();
  layer = null; clearInterval(timer);
  var mine = spots.filter(function (s) { return s.p === page && lib[s.k]; });
  if (!mine.length || !document.body) return;
  layer = document.createElement("div"); layer.className = "egg-layer";
  mine.forEach(function (s) {
    var b = document.createElement("button");
    b.type = "button"; b.className = "egg-spot"; b.hidden = true; b.setAttribute("aria-label", "Easter egg");
    b.addEventListener("pointerenter", function () { var e = lib[s.k]; if (e && e.src && !/\.mp4$|^https:/.test(e.src)) new Image().src = e.src; }, {once: true});
    b.addEventListener("click", function (ev) { ev.preventDefault(); ev.stopPropagation(); show(s.k); });
    b._s = s; layer.appendChild(b);
  });
  document.body.appendChild(layer);
  place();
  timer = setInterval(soon, 1000); // whatever else moves things: a font, a picture that loads late, a section that opens
}
function place() {
  frame = 0;
  if (!layer || hiding) return;
  var o = layer.getBoundingClientRect();
  for (var b = layer.firstChild; b; b = b.nextSibling) {
    var r = boxOf(b._s);
    b.hidden = !r;
    if (!r) continue;
    if (coarse) { var dw = Math.max(0, 26 - r.width), dh = Math.max(0, 26 - r.height); r = {left: r.left - dw / 2, top: r.top - dh / 2, width: r.width + dw, height: r.height + dh}; }
    var el = find(b._s.a), t = b.style;
    b.classList.toggle("up", Boolean(el && el.closest(".topbar")));
    t.left = (r.left - o.left) + "px"; t.top = (r.top - o.top) + "px"; t.width = r.width + "px"; t.height = r.height + "px";
  }
}
function soon() { if (layer && !frame) frame = requestAnimationFrame(place); }
addEventListener("scroll", soon, {passive: true, capture: true});
addEventListener("resize", soon); addEventListener("load", soon, true); addEventListener("transitionend", soon, true); document.addEventListener("click", soon);
new MutationObserver(function (l) { for (var i = 0; i < l.length; i++) if (layer && l[i].target !== layer && l[i].target !== document.body) return soon(); }).observe(document.documentElement, {childList: true, subtree: true});

/* ---------------- the egg, over the whole screen ---------------- */
function go(to) { window.open(to, "_blank", "noopener"); }
function show(key, from) {
  var all = from || lib, e = all[key];
  if (!e) return;
  if (e.go) return go(e.go);
  var d = document.createElement("dialog"), art = document.createElement("div"), x = document.createElement("button"), old = document.querySelector("dialog.egg-view");
  if (old) old.close();
  d.className = "egg-view"; d.setAttribute("aria-label", e.n || "Easter egg");
  art.className = "egg-art";
  art.style.width = "min(100vw, calc(100dvh * " + e.r + "))"; art.style.aspectRatio = String(e.r);
  if (e.still) art.style.backgroundImage = 'url("' + e.still + '")';
  var pic;
  if (/^https:/.test(e.src)) { pic = document.createElement("iframe"); pic.src = e.src + "?start=false&loop=false&rm=minimal"; pic.title = e.n || "Easter egg"; pic.allow = "autoplay; fullscreen"; }
  else if (/\.mp4$/.test(e.src)) { pic = document.createElement("video"); pic.muted = pic.loop = pic.autoplay = pic.playsInline = true; pic.src = e.src; }
  else { pic = document.createElement("img"); pic.alt = e.n || "You found an Easter egg!"; pic.src = e.src; }
  art.appendChild(pic);
  (e.hot || []).forEach(function (h) {
    var b = document.createElement("button"), inner = /^egg:(.+)/.exec(h.to);
    b.type = "button"; b.className = "egg-hot"; b.setAttribute("aria-label", inner ? "Another Easter egg" : "Open " + h.to.replace(/^https?:\/\//, ""));
    b.style.cssText = "left:" + h.x + "%;top:" + h.y + "%;width:" + h.w + "%;height:" + h.h + "%";
    b.onclick = function () { if (inner) show(inner[1], all); else go(h.to); };
    art.appendChild(b);
  });
  x.type = "button"; x.className = "egg-x"; x.textContent = "\u00d7"; x.setAttribute("aria-label", "Close"); x.onclick = function () { d.close(); };
  d.append(art, x);
  d.addEventListener("click", function (ev) { ev.stopPropagation(); if (ev.target === d) d.close(); });
  d.addEventListener("close", function () { d.remove(); });
  document.body.appendChild(d); d.showModal(); x.focus({preventScroll: true});
}

/* ---------------- hiding them (the teacher) ---------------- */
function script(f) {
  return new Promise(function (ok, no) { var s = document.createElement("script"); s.src = base + f; s.onload = ok; s.onerror = function () { s.remove(); no(new Error("The Easter egg tools did not load. Reload the page and try again.")); }; document.head.appendChild(s); });
}
var isTeacher = function () { return Boolean(window.PS8Pass && window.PS8Pass.view().teacher); };
function hide(spot, egg) {
  if (hiding || !isTeacher()) return;
  (window.PS8EggHide ? Promise.resolve() : script("eggs-hide.js")).then(function () { window.PS8EggHide.start(spot, egg); }, function (e) { alert(e.message); });
}
window.PS8Eggs = {
  page: page, sub: sub, find: find, rect: rect, boxOf: boxOf, show: show, hide: hide, base: base,
  hiding: function (on) { hiding = on; document.documentElement.classList.toggle("egg-hiding", on); if (!on) soon(); },
  use: function (cfg) { lib = {}; Object.keys(cfg.lib).forEach(function (k) { if (cfg.lib[k].on) lib[k] = cfg.lib[k]; }); spots = cfg.spots; build(); }
};
if (MINE.test(page)) return;
var fresh = isTeacher() || Boolean(window.PS8Pass && window.PS8Pass.studentView && window.PS8Pass.studentView()); // he sees what he just changed
fetch("/api/eggs", {credentials: "same-origin", cache: fresh ? "no-store" : "default"}).then(function (r) { return r.ok ? r.json() : null; }).then(function (d) {
  if (d && d.lib && d.spots && !hiding) { lib = d.lib; spots = d.spots; build(); }
}).catch(function () { /* no eggs today */ });

// Opened from the Easter Eggs page: ?egg=3 shows that spot, ?hide=cake puts that egg in his hand
var q = new URLSearchParams(location.search);
if (q.has("egg") || q.has("hide")) {
  var begun = false, begin = function () { if (!begun && isTeacher()) { begun = true; hide(+q.get("egg") || 0, q.get("hide") || ""); } };
  var wait = function () { if (!window.PS8Pass) return setTimeout(wait, 100); begin(); window.PS8Pass.onChange(begin); };
  wait();
}
})();
