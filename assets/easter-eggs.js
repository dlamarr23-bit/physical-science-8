/* The Easter Eggs page (Donny, 2026-12-31; teacher only): every egg, where each one is hidden, and adding more. Hiding happens on the
   pages themselves (eggs-hide.js); this page opens them with ?egg= or ?hide=. Everything saves by itself (PS8EggStore in eggs-hide.js,
   /api/eggs, app-source/server/eggs.js). Design: the mockup he approved ("Easter egg ideas (2026.12.31)" on his Desktop). */
(function () {
"use strict";
const $ = (i) => document.getElementById(i), E = (s) => String(s == null ? "" : s).replace(/[&<>"']/g, (c) => "&#" + c.charCodeAt(0) + ";");
const T = window.PS8EggStore, H = window.PS8EggHide, SLIDE = /^https:\/\/docs\.google\.com\/presentation\/d\/e\/[\w-]{20,200}/;
let view = "egg", filter = "all", sel = "", loaded = false, EV = null, pend = null, hot = null;
const S = () => T.cfg, eggs = () => Object.keys(S().lib), spotsOf = (k) => S().spots.filter((s) => s.k === k);

/* ---------------- the site's pages, from this page's own menus ---------------- */
const PAGES = [], NAMES = {};
function addPage(p, n, g) { p = p.replace(/\.html$/, "").replace(/^\/index$/, "/"); if (NAMES[p]) return; NAMES[p] = n; PAGES.push({p, n, g}); }
document.querySelectorAll(".topbar .inline-links a").forEach((a) => addPage(a.getAttribute("href"), a.textContent.trim(), "Main pages"));
[["/join", "Join a game"], ["/chromebook-help", "Chromebook Help"], ["/extra-credit-fiction", "Fiction Book Form"], ["/extra-credit-nonfiction", "Nonfiction Book Form"]].forEach((x) => addPage(x[0], x[1], "Main pages"));
document.querySelectorAll(".drawer .unit-block").forEach((u) => { const g = u.querySelector(".unit-title").textContent.trim(); u.querySelectorAll("a").forEach((a) => addPage(a.getAttribute("href"), a.textContent.trim(), g)); });
const pageName = (s) => NAMES[s.p] || s.pt || s.p;
const pageOptions = (now, first) => (first ? '<option value="">' + first + "</option>" : "") + [...new Set(PAGES.map((x) => x.g))].map((g) => '<optgroup label="' + E(g) + '">' + PAGES.filter((x) => x.g === g).map((x) => '<option value="' + x.p + '"' + (x.p === now ? " selected" : "") + ">" + E(x.n) + "</option>").join("") + "</optgroup>").join("");

/* ---------------- where a spot is ---------------- */
const MON = ["jan", "feb", "mar", "apr", "may", "jun", "jul", "aug", "sep", "oct", "nov", "dec"];
const dayWords = (d) => new Date(d + "T00:00:00Z").toLocaleDateString("en-US", {timeZone: "UTC", month: "long", day: "numeric"});
function whereIs(s) { // an egg on a calendar event goes wherever he drags the event
  const m = /^(ev|last|day|num):([\w-]+)$/.exec(s.a);
  if (s.p !== "/calendar") return {t: s.at};
  if (!m) return {t: s.at, hash: s.sub};
  if (m[1] === "day" || m[1] === "num") return {t: s.at, hash: MON[+m[2].slice(0, 2) - 1]};
  if (!EV) return {t: s.at, hash: s.sub};
  const e = EV[m[2]];
  if (!e) return {t: s.at, gone: true};
  return {t: s.at.replace(/, (January|February|March|April|May|June|August|September|October|November|December) \d+$/, "") + ", " + dayWords(e.d), hash: MON[+e.d.slice(5, 7) - 1]};
}
const open = (p, q, hash) => { const go = () => { location.href = p + "?" + q + (hash ? "#" + hash : ""); }; if (!T.dirty && !T.sending) return go(); if (!T.sending) T.send(); let n = 0; const w = setInterval(() => { if (!T.dirty && !T.sending) { clearInterval(w); go(); } else if (++n > 80) clearInterval(w); }, 100); };
function spotRow(s, withEgg) {
  const w = whereIs(s), e = S().lib[s.k];
  return '<li class="ege-spot">' + (withEgg ? '<button type="button" class="ege-mini" data-sel="' + s.k + '" aria-label="' + E(e.n) + '">' + H.thumb(e) + "</button>" : "") + "<div><b>" + E(withEgg ? e.n + (e.on ? "" : " (turned off)") : pageName(s)) + "</b><span>" + E(w.t) + "</span>" +
    (w.gone ? '<span class="ege-gone">That is not on the calendar anymore, so nobody can find this one.</span>' : "") + '<div class="ege-acts">' + (w.gone ? "" : '<button type="button" class="scr-b alt" data-show="' + s.id + '">Show or move</button>') + '<button type="button" class="scr-b bad" data-gone="' + s.id + '">Remove</button></div></div></li>';
}

/* ---------------- drawing ---------------- */
const FILTERS = {all: ["All", () => true], hid: ["Hidden", (k) => spotsOf(k).length], not: ["Not hidden yet", (k) => !spotsOf(k).length], hot: ["With buttons", (k) => (S().lib[k].hot || []).length], off: ["Turned off", (k) => !S().lib[k].on]};
function draw() {
  if (!S()) return;
  if (!S().lib[sel]) sel = eggs()[0] || "";
  document.querySelectorAll("[data-view]").forEach((b) => b.setAttribute("aria-pressed", b.dataset.view === view));
  const n = (f) => eggs().filter(FILTERS[f][1]).length;
  if (filter === "off" && !n("off")) filter = "all";
  $("egChips").innerHTML = view === "page" ? "" : Object.keys(FILTERS).filter((f) => f !== "off" || n("off")).map((f) => '<button type="button" data-filter="' + f + '" aria-pressed="' + (f === filter) + '">' + FILTERS[f][0] + " <b>" + n(f) + "</b></button>").join("");
  if (view === "egg") {
    const ks = eggs().filter(FILTERS[filter][1]);
    $("egList").innerHTML = '<div class="ege-grid">' + ks.map((k) => { const e = S().lib[k], h = (e.hot || []).length; return '<button type="button" class="ege-card' + (e.on ? "" : " off") + '" data-sel="' + k + '" aria-pressed="' + (k === sel) + '">' + H.thumb(e) + "<b>" + E(e.n) + "</b><small>" + H.places(k) + (e.on ? "" : ", turned off") + (h ? ", " + h + (h === 1 ? " button" : " buttons") : "") + "</small></button>"; }).join("") + "</div>" + (ks.length ? "" : '<p class="ege-none">' + (filter === "not" ? "Every egg is hidden somewhere." : "None.") + "</p>");
  } else {
    const ps = [...new Set(S().spots.map((s) => s.p))].sort((a, b) => { const i = (p) => { const n = PAGES.findIndex((x) => x.p === p); return n < 0 ? 999 : n; }; return i(a) - i(b); });
    $("egList").innerHTML = '<div class="ege-add"><label>Hide an egg on <select id="egPage">' + pageOptions("", "Choose a page") + "</select></label></div>" +
      (ps.map((p) => { const l = S().spots.filter((s) => s.p === p); return '<section class="scr-box"><h2>' + E(pageName(l[0])) + " <small>" + l.length + (l.length === 1 ? " egg" : " eggs") + '</small></h2><ul class="ege-spots two">' + l.map((s) => spotRow(s, true)).join("") + "</ul></section>"; }).join("") || '<p class="ege-none">Nothing is hidden yet.</p>');
  }
  side();
}
function side() {
  const e = S().lib[sel], p = $("egSide");
  if (!e) { p.innerHTML = '<p class="scr-pad">Add an egg to start.</p>'; return; }
  const l = spotsOf(sel), hots = e.hot || [];
  p.innerHTML = '<button type="button" class="ege-big" data-try="1" title="Try it">' + (e.src && !/^https:|\.mp4$/.test(e.src) ? '<span class="eh-pic" style="aspect-ratio:' + e.r + ";background-image:url('" + E(e.still || "") + "')\"><img src=\"" + E(e.src) + '" alt=""></span>' : H.thumb(e)) + "</button>" +
    '<div class="ege-body"><div class="ege-line"><input type="text" id="egName" maxlength="60" aria-label="Name of this egg (only you see it)" value="' + E(e.n) + '"><button type="button" class="scr-b" data-try="1">Try it</button></div>' +
    '<label class="scr-chk"><input type="checkbox" id="egOn"' + (e.on ? " checked" : "") + "><span>Turned on" + (e.on ? "" : "<small>Students can't find it while it is off.</small>") + "</span></label>" +
    "<h3>Where it is hidden</h3>" + (l.length ? '<ul class="ege-spots">' + l.map((s) => spotRow(s)).join("") + "</ul>" : "<p>Nowhere yet.</p>") +
    '<label class="ege-hide">Hide it on <select id="egHide">' + pageOptions("", "Choose a page") + "</select></label>" +
    (e.go ? "<h3>What it opens</h3><p class=\"ege-url\">" + E(NAMES[e.go] || e.go) + "</p>" : "<h3>Buttons inside it</h3>" + (hots.length ? "<ul class=\"ege-hots\">" + hots.map((h) => "<li>Opens " + E(toWords(h.to)) + "</li>").join("") + "</ul>" : "<p>None. Clicking the egg does nothing.</p>") + '<button type="button" class="scr-b alt" data-hot="1">' + (hots.length ? "Change the buttons" : "Add a button") + "</button>") +
    '<button type="button" class="scr-b link" data-del="1">Delete this egg</button></div>';
}
const toWords = (to) => /^egg:/.test(to) ? "the egg " + ((S().lib[to.slice(4)] || {}).n || "") : NAMES[to] ? NAMES[to] : to.replace(/^https?:\/\//, "").replace(/\/$/, "");

/* ---------------- changes, and Undo ---------------- */
let tt = 0;
function toast(m, undo) {
  const t = $("egToast"); t.textContent = m; ($("egDlg").open ? $("egDlg") : $("ege")).append(t);
  if (undo) { const b = document.createElement("button"); b.type = "button"; b.textContent = "Undo"; b.onclick = () => { T.back(); t.hidden = true; }; t.append(b); }
  t.hidden = false; clearTimeout(tt); tt = setTimeout(() => { t.hidden = true; }, 9000);
}
const change = (m, f) => { T.change(f); if (m) toast(m, true); };
T.onchange = draw;
T.onstat = (t, bad) => { $("egStat").textContent = t; $("egStat").className = "scr-stat" + (bad ? " bad" : ""); };

/* ---------------- adding an egg ---------------- */
function openDlg(h, cls) { const d = $("egDlg"); d.className = "scr-dlg " + (cls || ""); d.innerHTML = h; if (!d.open) d.showModal(); d.scrollTop = 0; }
const KINDS = [["pic", "A picture or GIF"], ["slide", "A Google Slide"], ["screen", "One of my Screens"], ["go", "Open a page"]];
function adder() {
  pend = {kind: "pic", src: "", still: "", r: 2, go: ""};
  openDlg('<div class="scr-dh"><h2 id="egDt">Add an egg</h2><button type="button" class="scr-b alt" data-close>Cancel</button></div><div class="scr-pad ege-form"><div class="ege-seg" role="group" aria-label="What kind">' + KINDS.map((k) => '<button type="button" data-kind="' + k[0] + '">' + k[1] + "</button>").join("") + '</div><div id="adBody"></div><p class="scr-say bad" id="adSay" role="status" hidden></p>' +
    '<label class="wide"><b>Name</b> (only you see it)<input type="text" id="adName" maxlength="60"></label></div><div class="scr-df"><span></span><button type="button" class="scr-b" id="adGo">Add it</button></div>', "ege-dlg");
  adBody();
}
function adSay(t) { const s = $("adSay"); if (s) { s.hidden = !t; s.textContent = t || ""; } }
function adBody() {
  const b = $("adBody"), k = pend.kind; if (!b) return; adSay("");
  document.querySelectorAll("[data-kind]").forEach((x) => x.setAttribute("aria-pressed", x.dataset.kind === k));
  if (k === "go") b.innerHTML = '<p>This one does not show a picture. Clicking its spot opens a page in a new tab.</p><label class="wide"><b>A page on this site</b><select id="adPage">' + pageOptions(pend.go, "Choose a page") + '</select></label><label class="wide"><b>Or paste a web address</b><input type="text" id="adUrl" placeholder="https://" spellcheck="false" value="' + E(/^http/.test(pend.go) ? pend.go : "") + '"></label>';
  else if (pend.src) b.innerHTML = '<div class="ege-got">' + H.thumb(pend) + '</div><button type="button" class="scr-b alt" id="adSwap">Choose a different one</button>';
  else if (k === "pic") b.innerHTML = '<button type="button" class="scr-plus" id="adFile">Choose a picture or a GIF<small>Or drop one here, or paste one with Ctrl+V. GIFs keep moving.</small></button>';
  else if (k === "slide") b.innerHTML = '<label class="wide"><b>Paste the published link</b><input type="text" id="adLink" placeholder="https://docs.google.com/presentation/d/e/..." spellcheck="false"></label><p>To get it: 1. Open the slide in Google Slides. 2. Click File > Share > Publish to web. 3. Click Publish and copy the link. Links inside your slide keep working.</p>';
  else { b.innerHTML = "<p>Opening your screens...</p>"; T.api("GET", "screens").then((d) => { if (!$("adBody") || pend.kind !== "screen" || pend.src) return; pend.list = d.cfg.lib; $("adBody").innerHTML = '<div class="ege-grid small">' + Object.keys(d.cfg.lib).map((x) => '<button type="button" class="ege-card" data-screen="' + x + '">' + H.thumb({src: d.cfg.lib[x].src, still: d.cfg.lib[x].still || d.cfg.lib[x].src.replace(/\.mp4$/, "-small.webp")}) + "<b>" + E(d.cfg.lib[x].n) + "</b></button>").join("") + "</div>"; }, (e) => adSay(e.message)); }
  $("adGo").disabled = k === "go" ? !pend.go : !pend.src;
}
const ratioOf = (src) => new Promise((ok) => { const v = /\.mp4$/.test(src), x = document.createElement(v ? "video" : "img"); const done = () => { const w = x.videoWidth || x.naturalWidth, h = x.videoHeight || x.naturalHeight; ok(w && h ? Math.round(w / h * 1000) / 1000 : 1.778); }; x[v ? "onloadedmetadata" : "onload"] = done; x.onerror = () => ok(1.778); x.src = src; });
async function ready(f) { // a big photo is made smaller first; a GIF or a moving WebP goes up as it is
  if (!/^image\/(png|jpeg)$/.test(f.type) || f.size < 700000) return f;
  const b = await createImageBitmap(f), k = Math.min(1, 1600 / b.width), c = document.createElement("canvas");
  c.width = Math.round(b.width * k); c.height = Math.round(b.height * k); c.getContext("2d").drawImage(b, 0, 0, c.width, c.height);
  return new Promise((ok) => c.toBlob((x) => ok(x && x.size < f.size ? x : f), "image/webp", 0.88));
}
function take(f) {
  if (!f || !S()) return;
  if (!/^image\//.test(f.type)) return toast("That file is not a picture or a GIF.");
  if (!$("adBody")) { if ($("egDlg").open) return; adder(); }
  pend.kind = "pic"; pend.src = ""; adBody(); const mine = pend; $("adBody").innerHTML = "<p>Adding your picture...</p>";
  if (!$("adName").value && f.name && !/^image\.\w+$/.test(f.name)) $("adName").value = f.name.replace(/\.\w+$/, "").replace(/[_-]+/g, " ").slice(0, 60);
  ready(f).catch(() => f).then((x) => T.api("POST", "images", x, x.type)).then((d) => ratioOf(d.url).then((r) => { if (mine !== pend || !$("adBody")) return; pend.src = d.url; pend.still = ""; pend.r = r; adBody(); }), (e) => { if (mine === pend && $("adBody")) { adBody(); adSay("Not added. " + e.message); } });
}
$("egFile").onchange = (e) => { take(e.target.files[0]); e.target.value = ""; };
addEventListener("paste", (e) => { const f = [...((e.clipboardData && e.clipboardData.files) || [])].find((x) => /^image/.test(x.type)); if (f && !$("egApp").hidden && !$("hotArt")) { e.preventDefault(); take(f); } });
addEventListener("dragover", (e) => { if (!$("egApp").hidden) e.preventDefault(); });
addEventListener("drop", (e) => { if ($("egApp").hidden) return; e.preventDefault(); if (!$("hotArt")) take(e.dataTransfer.files[0]); });
function webAddress(v) { v = v.trim(); if (!v) return ""; if (!/^https?:\/\//i.test(v)) v = "https://" + v; return /^https?:\/\/[^\s"'<>\\]+\.[^\s"'<>\\]+$/i.test(v) ? v : null; }

/* ---------------- the buttons inside an egg ---------------- */
function buttons() {
  const e = S().lib[sel]; hot = {k: sel, list: JSON.parse(JSON.stringify(e.hot || [])).map((h, i) => Object.assign(h, {id: i + 1})), n: 100};
  openDlg('<div class="scr-dh"><h2 id="egDt">Buttons in ' + E(e.n) + '</h2><div class="scr-row"><button type="button" class="scr-b alt" data-close>Cancel</button><button type="button" class="scr-b" id="hotSave">Save</button></div></div><div class="ege-hoted"><div class="ege-art" id="hotArt" style="aspect-ratio:' + e.r + '">' + (/^https:/.test(e.src) ? H.thumb(e) : '<img alt="" src="' + E(e.still || e.src) + '">') + '</div><div id="hotSide"></div></div>', "wide");
  const A = $("hotArt"), px = (h) => { const r = A.getBoundingClientRect(); return {x: h.x * r.width / 100, y: h.y * r.height / 100, w: h.w * r.width / 100, h: h.h * r.height / 100}; };
  const pc = (b) => { const r = A.getBoundingClientRect(), R = (n) => Math.round(n * 100) / 100, x = Math.max(0, b.x / r.width * 100), y = Math.max(0, b.y / r.height * 100); return {x: R(Math.min(99, x)), y: R(Math.min(99, y)), w: R(Math.min(100 - x, b.w / r.width * 100)), h: R(Math.min(100 - y, b.h / r.height * 100))}; };
  hot.tool = window.PS8EggBoxes(A, {
    items: () => hot.list.map((h) => Object.assign({id: h.id, label: h.to ? toWords(h.to).slice(0, 40) : "Pick what it opens", off: !h.to}, px(h))),
    draw: (b) => { const h = Object.assign({id: ++hot.n, to: ""}, pc(b)); hot.list.push(h); setTimeout(hotSide); return h.id; },
    move: (id, b) => Object.assign(hot.list.find((h) => h.id === id), pc(b)), pick: () => setTimeout(hotSide)
  });
  hot.tool.select(hot.list.length ? 1 : null); hotSide(); setTimeout(() => hot && hot.tool.draw(), 60);
}
function hotSide() {
  const h = hot && hot.list.find((x) => x.id === hot.tool.sel), b = $("hotSide"); if (!b) return;
  if (!h) { b.innerHTML = "<p><b>Drag on the picture</b> to draw a button. Then pick what it opens.</p>" + (hot.list.length ? "<p>Click a button on the picture to change it.</p>" : ""); return; }
  const kind = h.kind || (/^egg:/.test(h.to) ? "egg" : /^http/.test(h.to) ? "web" : "page");
  b.innerHTML = '<h3>This button opens</h3><div class="ege-kinds">' + [["page", "A page on this site"], ["web", "A web address"], ["egg", "Another egg"]].map((k) => '<label class="scr-chk"><input type="radio" name="hk" value="' + k[0] + '"' + (k[0] === kind ? " checked" : "") + ">" + k[1] + "</label>").join("") + "</div>" +
    (kind === "page" ? '<select id="hkPage" aria-label="Page">' + pageOptions(h.to, "Choose a page") + "</select>" : kind === "web" ? '<input type="text" id="hkWeb" aria-label="Web address" placeholder="https://" spellcheck="false" value="' + E(/^http/.test(h.to) ? h.to : "") + '">' :
      '<select id="hkEgg" aria-label="Egg"><option value="">Choose an egg</option>' + eggs().filter((k) => k !== hot.k && !S().lib[k].go).map((k) => '<option value="egg:' + k + '"' + ("egg:" + k === h.to ? " selected" : "") + ">" + E(S().lib[k].n) + "</option>").join("") + "</select>") +
    '<p class="scr-say bad" id="hkSay" hidden></p><button type="button" class="scr-b bad" id="hkGone">Remove this button</button>';
}

/* ---------------- clicks ---------------- */
const dlg = $("egDlg");
dlg.addEventListener("close", () => { $("ege").append($("egToast")); dlg.innerHTML = ""; hot = null; });
dlg.addEventListener("click", (e) => {
  const t = e.target.closest("button"), D = t ? t.dataset : {};
  if (e.target === dlg && !hot || "close" in D) return dlg.close();
  if (!t) return;
  if (D.kind) { pend.kind = D.kind; pend.src = ""; adBody(); }
  else if (D.screen) { const x = pend.list[D.screen], mine = pend; if (!$("adName").value) $("adName").value = x.n; ratioOf(x.src).then((r) => { if (mine !== pend) return; pend.src = x.src; pend.still = x.still || x.src.replace(/\.mp4$/, ".webp"); if (!/^\//.test(pend.still)) pend.still = ""; pend.r = SLIDE.test(x.src) ? 1.778 : r; adBody(); }); }
  else if (t.id === "adSwap") { pend.src = ""; adBody(); }
  else if (t.id === "adFile") $("egFile").click();
  else if (t.id === "adGo") {
    const n = $("adName").value.trim() || "New egg", p = pend, k = "u" + Date.now().toString(36) + Math.random().toString(36).slice(2, 5), x = p.kind === "go" ? {n, go: p.go, on: 1} : Object.assign({n, src: p.src, r: p.r, on: 1, hot: []}, p.still ? {still: p.still} : {});
    dlg.close(); sel = k; filter = "all"; view = "egg"; change(n + " is added. Now hide it on a page.", (c) => { c.lib = Object.assign({[k]: x}, c.lib); }); scrollTo(0, 0);
  }
  else if (t.id === "hkGone") { hot.list = hot.list.filter((h) => h.id !== hot.tool.sel); hot.tool.select(null); hotSide(); }
  else if (t.id === "hotSave") {
    const bad = hot.list.find((h) => !h.to); if (bad) { hot.tool.select(bad.id); hotSide(); const s = $("hkSay"); s.hidden = false; s.textContent = "Pick what this button opens, or remove it."; return; }
    const h = hot, n = S().lib[h.k].n; dlg.close(); change("The buttons in " + n + " are saved.", (c) => { c.lib[h.k].hot = h.list.map((x) => ({x: x.x, y: x.y, w: x.w, h: x.h, to: x.to})); });
  }
});
function typed(e) {
  const t = e.target;
  if (t.id === "adLink") { const v = t.value.trim(), m = SLIDE.exec(v); if (m) { pend.src = m[0] + "/embed"; pend.still = ""; pend.r = 1.778; adBody(); } else if (e.type === "change" && v) adSay(/docs\.google\.com\/presentation\//.test(v) ? "That is the link for editing the slide, and students can't open it. Follow the three steps to get the published one." : "That isn't a Google Slides link."); }
  if (t.id === "adUrl") { const u = webAddress(t.value); pend.go = u || ""; if (u) $("adPage").value = ""; if (e.type === "change") adSay(u === null ? "That does not look like a web address." : ""); $("adGo").disabled = !pend.go; }
  if (t.id === "adPage") { pend.go = t.value; if (t.value) $("adUrl").value = ""; $("adGo").disabled = !pend.go; }
  if (!hot) return;
  const h = hot.list.find((x) => x.id === hot.tool.sel); if (!h) return;
  if (t.name === "hk") { h.kind = t.value; h.to = ""; hotSide(); }
  if (t.id === "hkPage" || t.id === "hkEgg") h.to = t.value;
  if (t.id === "hkWeb") { const u = webAddress(t.value); h.to = u || ""; h.kind = "web"; const s = $("hkSay"); s.hidden = !(e.type === "change" && u === null); s.textContent = "That does not look like a web address."; }
  hot.tool.draw();
}
dlg.addEventListener("input", typed); dlg.addEventListener("change", typed);
$("egApp").addEventListener("click", (e) => {
  const t = e.target.closest("button"); if (!t) return; const D = t.dataset;
  if (D.view) { view = D.view; draw(); }
  else if (D.filter) { filter = D.filter; draw(); }
  else if (D.sel) { sel = D.sel; if (view === "egg") { document.querySelectorAll(".ege-card").forEach((c) => c.setAttribute("aria-pressed", c.dataset.sel === sel)); side(); } else side(); if (innerWidth <= 900) $("egSide").scrollIntoView({block: "start"}); }
  else if (D.try) window.PS8Eggs.show(sel, S().lib);
  else if (D.show) { const s = S().spots.find((x) => x.id === +D.show); open(s.p, "egg=" + s.id, whereIs(s).hash); }
  else if (D.gone) { const s = S().spots.find((x) => x.id === +D.gone); change(S().lib[s.k].n + " is gone from " + pageName(s) + ".", (c) => { c.spots = c.spots.filter((x) => x.id !== s.id); }); }
  else if (D.hot) buttons();
  else if (D.del) { const k = sel, n = S().lib[k].n, c0 = spotsOf(k).length; change(n + " is deleted" + (c0 ? ", and gone from the " + (c0 === 1 ? "place" : c0 + " places") + " it was hidden." : "."), (c) => { delete c.lib[k]; c.spots = c.spots.filter((s) => s.k !== k); Object.values(c.lib).forEach((x) => { if (x.hot) x.hot = x.hot.filter((h) => h.to !== "egg:" + k); }); }); }
  else if (t.id === "egAdd") adder();
  else if (t.id === "egBack") { t.disabled = true; T.api("GET", "eggs/earlier").then((d) => { t.disabled = false; if (!d.cfg) return toast("There is nothing to go back to yet: you haven't changed anything."); change("This is how your eggs were before the last day you changed them.", (c) => { const n = Math.max(c.n, d.cfg.n); Object.keys(c).forEach((k) => delete c[k]); Object.assign(c, d.cfg, {n}); }); }, (err) => { t.disabled = false; toast(err.message); }); }
});
$("egApp").addEventListener("change", (e) => {
  const t = e.target;
  if (t.id === "egName") { const v = t.value.trim(); if (v) change("", (c) => { c.lib[sel].n = v; }); else t.value = S().lib[sel].n; }
  if (t.id === "egOn") change(t.checked ? "It is on. Students can find it." : "It is off. Its hiding places are kept.", (c) => { c.lib[sel].on = t.checked ? 1 : 0; });
  if (t.id === "egHide" && t.value) open(t.value, "hide=" + sel);
  if (t.id === "egPage" && t.value) open(t.value, "hide=" + sel);
});
$("egApp").addEventListener("keydown", (e) => { if (e.key === "Enter" && e.target.id === "egName") e.target.blur(); });
addEventListener("resize", () => { if (hot) hot.tool.draw(); });

/* ---------------- who is looking, loading ---------------- */
function msg(t, bad) { const s = $("egMsg"); s.textContent = t || ""; s.className = "cp-msg" + (bad ? " bad" : ""); s.hidden = !t; }
function locked() {
  const sv = Boolean(window.PS8Pass.studentView && window.PS8Pass.studentView());
  $("egLockedText").textContent = sv ? "You are in student view, and students can't open this page." : "This page is only for Mr. LaMarr. Sign in with the teacher password to see your Easter eggs.";
  $("egSignIn").textContent = sv ? "Leave student view" : "Teacher sign in";
  $("egLocked").hidden = false; $("egApp").hidden = true; msg("");
}
let loading = false;
function load() {
  if (loading) return; loading = true;
  T.api("GET", "calendar").then((d) => { const m = {}; if (d.cal) Object.keys(d.cal.years).sort().reverse().forEach((y) => d.cal.years[y].events.forEach((e) => { const now = new Date().toISOString().slice(0, 10), from = y.slice(0, 4) + "-07-01"; if (!m[e.id] || from <= now) m[e.id] = m[e.id] && m[e.id].from <= now && m[e.id].from > from ? m[e.id] : {d: e.d, from}; })); if (d.cal) EV = m; if (S()) draw(); }, () => {});
  return T.load().then(() => { loaded = true; msg(""); $("egLocked").hidden = true; $("egApp").hidden = false; draw(); }, (err) => { if (err.status === 401) return locked(); msg(err.message + " Reload the page to try again.", true); }).then(() => { loading = false; });
}
function look(v) {
  if (v && v.teacher) { if (!loaded) load(); else if (T.dirty && !T.sending) T.send(); else if ($("egApp").hidden) { $("egLocked").hidden = true; $("egApp").hidden = false; } return; }
  if (v && v.checked === false) return;
  if (loaded && T.dirty) return;
  locked();
}
$("egSignIn").onclick = () => { if (window.PS8Pass.studentView && window.PS8Pass.studentView()) window.PS8Pass.setStudentView(false); else window.PS8Pass.teacherSignIn(); };
function start() { window.PS8Pass.onChange(look); look(window.PS8Pass.view()); }
addEventListener("pageshow", (e) => { if (e.persisted) location.reload(); });
if (window.PS8Pass) start(); else document.addEventListener("DOMContentLoaded", start);
})();
