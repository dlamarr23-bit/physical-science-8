/* The Screens page (Donny, 2026-12-31): the pictures that pop up after a student turns something in, for the teacher only.
   Score ranges, which screens each range has, and which assignment types each screen is for. Everything saves by itself
   (/api/screens, app-source/server/screens.js, which also says how a student gets one). Design: the mockup he approved
   ("Test day screens ideas (2026.12.31)" on his Desktop). The pop-up in Try it is the students' own (test-screens.js).
   A range never overlaps another: changing one makes the ones beside it give way (carve). */
(function () {
"use strict";
const $ = (i) => document.getElementById(i), E = (s) => String(s).replace(/[&<>"']/g, (c) => "&#" + c.charCodeAt(0) + ";");
const TYPES = [["test", "Assessments"], ["practice", "Practice assessments"], ["classwork", "Classwork"], ["escape", "Escape rooms"], ["video", "Video Checks"]];
const SLIDE = /^https:\/\/docs\.google\.com\/presentation\/d\/e\/[\w-]{20,200}/, COL = ["#0b3b6f", "#155a97", "#1f77b8", "#2b6f86", "#5b5f86", "#7a4d78", "#8c4256"];
let S = null, base = 0, START = null, sel = 2, adding = null, old = "", pend = null;
const copy = (x) => JSON.parse(JSON.stringify(x));
const lab = (a, b) => a === b ? a + "%" : a === 0 ? "Below " + (b + 1) + "%" : b === 100 ? a + "% and up" : a + " to " + b + "%";
const num = (v, d) => { const n = Math.round(Number(v)); return v !== "" && Number.isFinite(n) ? Math.max(0, Math.min(100, n)) : d; };
const word = (n) => n + (n === 1 ? " screen" : " screens");
const sorted = () => S.rs.sort((a, b) => b.lo - a.lo);
const col = (r) => COL[Math.min(COL.length - 1, Math.round(sorted().indexOf(r) * (COL.length - 1) / Math.max(1, S.rs.length - 1)))];
const box = () => sel === "imp" ? S.imp : S.rs.find((r) => r.id === sel);
const typeWords = (k) => { const f = S.lib[k].for; return f.length === TYPES.length ? "Every type" : f.length ? TYPES.filter((t) => f.includes(t[0])).map((t) => t[1]).join(", ") : "No type: never shows"; };
const where = (k) => { const w = sorted().filter((r) => r.s.includes(k)).map((r) => lab(r.lo, r.hi)); if (S.imp.s.includes(k)) w.push("Big improvement"); return w.join(", ") || "Not in a range"; };

/* ---------------- saving ---------------- */
function api(method, path, body, type) {
  const headers = {"X-IS8-Editor": "1"};
  if (body !== undefined) headers["content-type"] = type || "application/json";
  return fetch("/api/" + path, {method, credentials: "same-origin", cache: "no-store", headers, body: body === undefined ? undefined : type ? body : JSON.stringify(body)})
    .then((r) => r.json().catch(() => ({})).then((d) => { if (!r.ok) { const e = new Error(d.error || "The site did not answer. Try again in a minute."); e.status = r.status; throw e; } return d; }));
}
let timer = 0, sending = false, dirty = false;
function stat(t, bad) { $("scrStat").textContent = t; $("scrStat").className = "scr-stat" + (bad ? " bad" : ""); }
function save() { dirty = true; stat("Saving..."); clearTimeout(timer); timer = setTimeout(send, 500); }
function send(force) {
  if (sending) return;
  clearTimeout(timer); sending = true; dirty = false;
  api("PUT", "screens", {cfg: S, base, force: force === true}).then((d) => { sending = false; base = d.saved; if (dirty) send(); else stat("Saved"); }, (err) => {
    sending = false; dirty = true; stat("Not saved", true);
    if (err.status === 409) return openDlg('<div class="scr-dh"><h2 id="scrDt">Changed on another computer</h2></div><div class="scr-pad"><p>Your screens were changed somewhere else after this page opened. Which ones do you want to keep?</p></div><div class="scr-df"><button class="scr-b alt" data-theirs>The other computer&rsquo;s</button><button class="scr-b" data-mine>The ones on this page</button></div>', "small");
    toast("Not saved: " + (err.status === 401 ? "you are signed out. Sign in with the teacher password." : err.message + " It tries again with your next change."));
    if (err.status === 401) window.PS8Pass.teacherSignIn(); else timer = setTimeout(send, 15000);
  });
}
window.addEventListener("beforeunload", (e) => { if (dirty || sending) { e.preventDefault(); e.returnValue = ""; } });
function change(msg, f) { old = JSON.stringify(S); f(); draw(); save(); if (msg) toast(msg, true); }
let tt = 0;
function toast(m, undo) {
  const t = $("scrToast"); t.textContent = m;
  // over an open box, so it is never behind it
  ($("scrDlg").open ? $("scrDlg") : $("scr")).append(t);
  if (undo) { const b = document.createElement("button"); b.type = "button"; b.textContent = "Undo"; b.onclick = () => { S = JSON.parse(old); if (typeof sel === "number" && !S.rs.some((r) => r.id === sel)) sel = sorted()[0].id; draw(); save(); t.hidden = true; }; t.append(b); }
  t.hidden = false; clearTimeout(tt); tt = setTimeout(() => { t.hidden = true; }, 9000);
}

/* ---------------- the small moving pictures ---------------- */
const own = (src) => /^\/assets\/screens\/[\w-]+\.mp4$/.test(src);
function art(k) {
  const x = S.lib[k];
  if (SLIDE.test(x.src)) return '<span class="scr-art"><iframe loading="lazy" tabindex="-1" title="' + E(x.n) + '" src="' + E(x.src) + '?start=false&amp;loop=false&amp;rm=minimal"></iframe></span>';
  if (own(x.src)) return '<span class="scr-art"><video muted loop playsinline preload="none" poster="' + E(x.src.replace(".mp4", "-small.webp")) + '" data-src="' + E(x.src.replace(".mp4", "-small.mp4")) + '"></video></span>';
  return '<span class="scr-art"><img loading="lazy" src="' + E(x.src) + '" alt=""></span>';
}
// Only the ones on the screen play
const calm = matchMedia("(prefers-reduced-motion: reduce)").matches;
const seer = new IntersectionObserver((l) => l.forEach((e) => { const v = e.target; if (e.isIntersecting && !calm) { if (!v.src) v.src = v.dataset.src; v.muted = true; v.play().catch(() => {}); } else v.pause(); }), {rootMargin: "80px"});
function play(root) { root.querySelectorAll("video[data-src]").forEach((v) => seer.observe(v)); }

/* ---------------- ranges ---------------- */
// Make room for a range: the ones beside it give way. Gives the new list, what changed, and where its scores came from.
function carve(lo, hi, skip) {
  const out = [], notes = []; let from = null, err = "";
  for (const r of sorted()) {
    if (r.id === skip || r.hi < lo || r.lo > hi) { out.push({...r}); continue; }
    from = from || r;
    if (r.lo >= lo && r.hi <= hi) { err = "That would cover all of " + lab(r.lo, r.hi) + ". Delete that range first, or pick other scores."; out.push({...r}); continue; }
    if (r.lo < lo && r.hi > hi) { out.push({...r, s: [...r.s], lo: hi + 1, id: ++S.n}, {...r, hi: lo - 1}); notes.push(lab(r.lo, r.hi) + " splits into " + lab(hi + 1, r.hi) + " and " + lab(r.lo, lo - 1) + "."); }
    else if (r.lo < lo) { out.push({...r, hi: lo - 1}); notes.push(lab(r.lo, r.hi) + " becomes " + lab(r.lo, lo - 1) + "."); }
    else { out.push({...r, lo: hi + 1}); notes.push(lab(r.lo, r.hi) + " becomes " + lab(hi + 1, r.hi) + "."); }
  }
  return {out, notes, from, err};
}
const row = (id, b, s, c) => '<button type="button" class="scr-r" data-sel="' + id + '" aria-pressed="' + (sel === id) + '"><i style="background:' + c + '"></i><span><b>' + b + "</b><small>" + s + "</small></span></button>";
function draw() {
  const rs = sorted();
  $("scrBar").innerHTML = rs.map((r) => { const w = r.hi - r.lo + 1; return '<button type="button" data-sel="' + r.id + '" aria-pressed="' + (sel === r.id) + '" title="' + lab(r.lo, r.hi) + '" aria-label="' + lab(r.lo, r.hi) + '" style="left:' + r.lo / 101 * 100 + "%;width:" + w / 101 * 100 + "%;background:" + col(r) + '">' + (w >= 8 ? lab(r.lo, r.hi) : "") + "</button>"; }).join("");
  $("scrTicks").innerHTML = [0, 10, 20, 30, 40, 50, 60, 70, 80, 90, 100].map((n) => '<i style="left:' + n + '%">' + n + "</i>").join("");
  let h = "", top = 100;
  const gap = (a, b) => '<div class="scr-gap">No screen for ' + lab(a, b) + '<button type="button" class="scr-b link" data-gap="' + a + "," + b + '">Add one</button></div>';
  for (const r of rs) { if (r.hi < top) h += gap(r.hi + 1, top); h += row(r.id, lab(r.lo, r.hi), word(r.s.length) + (r.ec ? ", Extra Credit button" : ""), col(r)); top = r.lo - 1; }
  if (top >= 0) h += gap(0, top);
  h += row("imp", "Big improvement", S.imp.on ? "Up " + S.imp.up + " points or more, " + word(S.imp.s.length) : "Turned off", "#1f6b45");
  h += row("all", "All screens", word(Object.keys(S.lib).length), "#6b7280");
  $("scrList").innerHTML = h;
  $("scrOn").innerHTML = TYPES.map((t) => '<label class="scr-chk"><input type="checkbox" data-on="' + t[0] + '"' + (S.on[t[0]] ? " checked" : "") + ">" + t[1] + "</label>").join("");
  drawAdd(); drawPanel();
}
function drawAdd() {
  const a = $("scrAdd");
  if (!adding) { a.innerHTML = '<button type="button" class="scr-b" id="aOpen" style="width:100%">+ Add a score range</button>'; return; }
  a.innerHTML = '<div class="scr-new"><h3>New score range</h3><div class="scr-row">From <input type="number" id="aLo" aria-label="Lowest score" min="0" max="100" value="' + E(adding.lo) + '"> to <input type="number" id="aHi" aria-label="Highest score" min="0" max="100" value="' + E(adding.hi) + '"> %</div><p class="scr-say" id="aSay" role="status"></p><label class="scr-chk"><input type="checkbox" id="aCopy"' + (adding.copy ? " checked" : "") + '><span id="aCopyT"></span></label><div class="scr-row"><button type="button" class="scr-b" id="aGo">Add range</button><button type="button" class="scr-b alt" id="aNo">Cancel</button></div></div>';
  sayAdd();
}
function sayAdd() {
  const a = num($("aLo").value, NaN), b = num($("aHi").value, NaN), s = $("aSay");
  let err = isNaN(a) || isNaN(b) ? "Type both scores." : a > b ? "The first score has to be the lower one." : "";
  const c = err ? null : carve(a, b); if (c && c.err) err = c.err;
  s.textContent = err || c.notes.join(" ") || "These scores have no screen yet."; s.className = "scr-say" + (err ? " bad" : "");
  $("aGo").disabled = !!err;
  $("aCopy").parentNode.hidden = !c || !c.from || !!err; if (c && c.from) $("aCopyT").textContent = "Start with the same screens as " + lab(c.from.lo, c.from.hi);
}

/* ---------------- the screens of one range ---------------- */
const card = (k, x) => '<div class="scr-s' + (S.lib[k].for.length ? "" : " off") + '"><button type="button" class="pic" data-edit="' + k + '">' + art(k) + '<span class="n">' + E(S.lib[k].n) + "<small>" + E(typeWords(k)) + "</small>" + (x ? "" : "<small>" + E(where(k)) + "</small>") + "</span></button>" + (x ? '<button type="button" class="x" data-off="' + k + '" aria-label="Take ' + E(S.lib[k].n) + ' out of this range" title="Take out of this range">&times;</button>' : "") + "</div>";
// How many screens each type has here. A type with none goes straight to the results.
function counts(r) {
  const on = TYPES.filter((t) => S.on[t[0]]), n = on.map((t) => r.s.filter((k) => S.lib[k].for.includes(t[0])).length), none = on.filter((t, i) => !n[i]).map((t) => t[1]), some = on.map((t, i) => [t[1], n[i]]).filter((x) => x[1]);
  if (!on.length) return "<b>Every type is turned off</b> in the rules at the bottom, so no screens show.";
  if (!r.s.length) return "<b>No screens yet.</b> " + (sel === "imp" ? "Students get the screen for their score." : "Students here go straight to their results.");
  const same = some.length && some.every((x) => x[1] === some[0][1]);
  return (some.length ? "<b>" + (same ? word(some[0][1]) + " for " + (some.length === TYPES.length ? "every type" : E(some.map((x) => x[0]).join(", "))) : E(some.map((x) => x[1] + " for " + x[0]).join(", "))) + ".</b> Nobody sees a repeat until they have seen them all." : "") +
    (none.length ? " " + E(none.join(", ")) + (none.length === 1 && !/s$/.test(none[0]) ? " has" : " have") + " no screen here, so those students " + (sel === "imp" ? "get the one for their score." : "go straight to their results.") : "");
}
function drawPanel() {
  const p = $("scrPanel"); let h;
  if (sel === "all") {
    const ks = Object.keys(S.lib), gone = START ? Object.keys(START.lib).filter((k) => !S.lib[k]) : [];
    h = '<div class="scr-ph"><h3>All screens</h3>' + (gone.length ? '<button type="button" class="scr-b alt" id="pBring">Bring back ' + word(gone.length) + " you deleted</button>" : "") + '<button type="button" class="scr-b" data-new="1">+ New screen</button></div><div class="scr-grid">' + ks.map((k) => card(k)).join("") + "</div>";
  } else {
    const r = box();
    if (sel === "imp") h = '<div class="scr-ph"><h3>Big improvement</h3><label class="scr-chk"><input type="checkbox" id="iOn"' + (r.on ? " checked" : "") + '>Turned on</label></div><div class="scr-ph"><span>Went up</span><input type="number" id="iUp" min="1" max="100" value="' + r.up + '" aria-label="Points they went up"><span>points or more since their last one of the same type, and scored at least</span><input type="number" id="iMin" min="0" max="100" value="' + r.min + '" aria-label="Lowest score"><span>%. They get one of these instead of the screen for their score. A 100% still gets its own.</span></div>';
    else h = '<div class="scr-ph"><h3>' + lab(r.lo, r.hi) + '</h3><div class="scr-row"><span>From</span><input type="number" id="pLo" min="0" max="100" value="' + r.lo + '" aria-label="Lowest score"><span>to</span><input type="number" id="pHi" min="0" max="100" value="' + r.hi + '" aria-label="Highest score"><span>%</span></div><button type="button" class="scr-b bad" id="pDel">Delete range</button></div><div class="scr-ph"><label class="scr-chk"><input type="checkbox" id="pEc"' + (r.ec ? " checked" : "") + ">Add a button that opens the Extra Credit page</label></div>";
    h += '<div class="scr-ph"><span class="grow">' + counts(r) + '</span><button type="button" class="scr-b" data-pick="1">+ Add screens</button></div><div class="scr-grid">' + r.s.map((k) => card(k, 1)).join("") + '<button type="button" class="scr-plus" data-new="1">+ New screen<small>A picture, a GIF or a Google Slide</small></button></div>';
  }
  p.innerHTML = h; play(p);
}

/* ---------------- boxes ---------------- */
function openDlg(h, cls) { const d = $("scrDlg"); d.className = "scr-dlg " + (cls || ""); d.innerHTML = h; if (!d.open) d.showModal(); d.scrollTop = 0; play(d); }
function picker() {
  const r = box();
  openDlg('<div class="scr-dh"><h2 id="scrDt">Pick screens for ' + (sel === "imp" ? "Big improvement" : lab(r.lo, r.hi)) + '</h2><button type="button" class="scr-b alt" data-close>Cancel</button></div><div class="scr-grid">' + Object.keys(S.lib).map((k) => '<label class="scr-s pick"><input type="checkbox" value="' + k + '"' + (r.s.includes(k) ? " checked" : "") + ">" + art(k) + '<span class="n">' + E(S.lib[k].n) + "<small>" + E(typeWords(k)) + "</small><small>" + E(where(k)) + "</small></span></label>").join("") + '</div><div class="scr-df"><span id="pkN"></span><button type="button" class="scr-b" id="pkGo">Save</button></div>', "wide");
  countPk();
}
const countPk = () => { $("pkN").textContent = word($("scrDlg").querySelectorAll(".pick input:checked").length) + " picked"; };
// k null = a new screen
function editor(k) {
  const L = k ? S.lib[k] : {n: "", src: "", still: "", for: TYPES.map((t) => t[0])}; pend = {k, src: L.src, still: L.still || ""};
  const on = (id) => k ? (id === "imp" ? S.imp : S.rs.find((r) => r.id === id)).s.includes(k) : id === sel;
  openDlg('<div class="scr-dh"><h2 id="scrDt">' + (k ? "Edit screen" : "New screen") + '</h2><button type="button" class="scr-b alt" data-close>Cancel</button></div><div class="scr-pad scr-ed"><div class="scr-form"><div id="edPic"></div><p class="scr-say" id="edSay" role="status" hidden></p>' +
    '<label class="wide"><b>Name</b> (only you see it)<input type="text" id="edN" maxlength="60" value="' + E(L.n) + '"></label></div>' +
    '<div class="scr-two"><fieldset><legend>Assignment types it is for</legend>' + TYPES.map((t) => '<label class="scr-chk"><input type="checkbox" class="edT" value="' + t[0] + '"' + (L.for.includes(t[0]) ? " checked" : "") + "><span>" + t[1] + (S.on[t[0]] ? "" : "<small>Turned off for now in the rules</small>") + "</span></label>").join("") + "</fieldset>" +
    "<fieldset><legend>Scores it is for</legend>" + sorted().map((r) => '<label class="scr-chk"><input type="checkbox" class="edR" value="' + r.id + '"' + (on(r.id) ? " checked" : "") + ">" + lab(r.lo, r.hi) + "</label>").join("") + '<label class="scr-chk"><input type="checkbox" class="edR" value="imp"' + (on("imp") ? " checked" : "") + ">Big improvement</label></fieldset></div></div>" +
    '<div class="scr-df">' + (k ? '<button type="button" class="scr-b bad" id="edDel">Delete screen</button>' : "<span></span>") + '<button type="button" class="scr-b" id="edGo">Save</button></div>', "wide");
  edPic(!k);
}
function edPic(choose) {
  const p = $("edPic"); if (!p) return;
  if (pend.src && !choose) { p.innerHTML = '<span class="scr-art"></span><div class="scr-row" style="justify-content:center;margin-top:10px"><button type="button" class="scr-b alt" id="edSwap">Change picture</button></div>'; p.firstChild.append(window.SCK_SCREENS ? window.SCK_SCREENS.art({n: "", src: pend.src, still: pend.still}) : ""); }
  else p.innerHTML = '<button type="button" class="scr-plus" id="edFile">Choose a picture or a GIF<small>Or drop one here, or paste one with Ctrl+V. GIFs keep moving.</small></button><label class="wide" style="margin-top:12px"><b>Or paste a Google Slides link</b><input type="text" id="edLink" placeholder="https://docs.google.com/presentation/d/e/..." spellcheck="false"></label><p style="font-size:13px;color:var(--ink-soft)">In Google Slides, click File &gt; Share &gt; Publish to web &gt; Publish, then copy that link. Anything that moves on the slide keeps moving.</p>' + (pend.src ? '<button type="button" class="scr-b link" id="edKeep">Keep the picture it has</button>' : "");
  $("edGo").disabled = !pend.src;
}
function edSay(t, bad) { const s = $("edSay"); if (!s) return; s.hidden = !t; s.textContent = t || ""; s.className = "scr-say" + (bad ? " bad" : ""); }
function link(v) {
  v = v.trim(); if (!v) return edSay("");
  const m = /^https:\/\/docs\.google\.com\/presentation\/d\/e\/[\w-]{20,200}/.exec(v);
  if (m) { pend.src = m[0] + "/embed"; pend.still = ""; edSay(""); edPic(); return; }
  edSay(/docs\.google\.com\/presentation\//.test(v) ? "That is the link for editing the slide. Students can't open it. In Google Slides, click File > Share > Publish to web > Publish, then copy the link it shows." : "That isn't a Google Slides link. To use a picture, save it to your computer and choose it above.", true);
}
// A big photo is made smaller first; a GIF or a moving WebP goes up as it is
async function ready(f) {
  if (!/^image\/(png|jpeg)$/.test(f.type) || f.size < 700000) return f;
  const b = await createImageBitmap(f), k = Math.min(1, 1600 / b.width), c = document.createElement("canvas");
  c.width = Math.round(b.width * k); c.height = Math.round(b.height * k); c.getContext("2d").drawImage(b, 0, 0, c.width, c.height);
  return new Promise((ok) => c.toBlob((x) => ok(x && x.size < f.size ? x : f), "image/webp", 0.88));
}
function take(f) {
  if (!f || !S) return;
  if (!/^image\//.test(f.type)) return toast("That file is not a picture or a GIF.");
  if (!$("edPic")) { if ($("scrDlg").open) return; editor(null); }
  const mine = pend; edSay("Adding your picture...");
  if (!$("edN").value && f.name && !/^image\.\w+$/.test(f.name)) $("edN").value = f.name.replace(/\.\w+$/, "").replace(/[_-]+/g, " ").slice(0, 60);
  ready(f).catch(() => f).then((x) => api("POST", "images", x, x.type)).then((d) => { if (mine !== pend || !$("edPic")) return; pend.src = d.url; pend.still = ""; edSay(""); edPic(); }, (e) => { if (mine === pend) edSay("Not added. " + e.message, true); });
}
$("scrFile").onchange = (e) => { take(e.target.files[0]); e.target.value = ""; };
addEventListener("paste", (e) => { const f = [...((e.clipboardData && e.clipboardData.files) || [])].find((x) => /^image/.test(x.type)); if (f && !$("scrApp").hidden) { e.preventDefault(); take(f); } });
addEventListener("dragover", (e) => { if ($("scrApp").hidden) return; e.preventDefault(); document.querySelectorAll(".scr-plus").forEach((x) => x.classList.add("over")); });
addEventListener("dragleave", (e) => { if (!e.relatedTarget) document.querySelectorAll(".scr-plus").forEach((x) => x.classList.remove("over")); });
addEventListener("drop", (e) => { if ($("scrApp").hidden) return; e.preventDefault(); document.querySelectorAll(".scr-plus").forEach((x) => x.classList.remove("over")); take(e.dataTransfer.files[0]); });

$("scrDlg").addEventListener("close", () => { $("scr").append($("scrToast")); $("scrDlg").innerHTML = ""; });
$("scrDlg").addEventListener("change", (e) => { if (e.target.closest(".pick")) countPk(); if (e.target.id === "edLink") link(e.target.value); });
$("scrDlg").addEventListener("input", (e) => { if (e.target.id === "edLink" && /^https:\/\/docs\.google\.com\/presentation\/.{20}/.test(e.target.value.trim())) link(e.target.value); });
$("scrDlg").addEventListener("click", (e) => {
  const d = $("scrDlg"), t = e.target;
  if (t === d || t.closest("[data-close]")) return d.close();
  if (t.closest("[data-mine]")) { d.close(); return send(true); }
  if (t.closest("[data-theirs]")) { d.close(); dirty = false; return load(); }
  if (t.id === "pkGo") { const s = [...d.querySelectorAll(".pick input:checked")].map((i) => i.value); d.close(); change("Screens saved.", () => { const r = box(); r.s = [...r.s.filter((k) => s.includes(k)), ...s.filter((k) => !r.s.includes(k))]; }); }
  if (t.closest("#edSwap")) edPic(true);
  if (t.closest("#edKeep")) { edSay(""); edPic(); }
  if (t.closest("#edFile")) $("scrFile").click();
  if (t.id === "edDel") { const k = pend.k, n = S.lib[k].n; d.close(); change(n + " is deleted.", () => { delete S.lib[k]; for (const r of [...S.rs, S.imp]) r.s = r.s.filter((x) => x !== k); }); }
  if (t.id === "edGo" && pend.src) {
    const n = $("edN").value.trim() || "New screen", on = [...d.querySelectorAll(".edR:checked")].map((i) => i.value), f = [...d.querySelectorAll(".edT:checked")].map((i) => i.value), p = pend; d.close();
    change(p.k ? n + " is saved." : n + " is added.", () => {
      const k = p.k || "u" + (++S.n) + Math.random().toString(36).slice(2, 6); S.lib[k] = {n, src: p.src, for: f}; if (p.still) S.lib[k].still = p.still;
      for (const r of [...S.rs, S.imp]) { const want = on.includes(String(r.id || "imp")), has = r.s.includes(k); if (want && !has) r.s.unshift(k); if (!want && has) r.s = r.s.filter((x) => x !== k); }
    });
  }
});

/* ---------------- clicks on the page ---------------- */
$("scrApp").addEventListener("click", (e) => {
  const t = e.target.closest("button"); if (!t) return; const D = t.dataset;
  if (D.sel) { sel = isNaN(D.sel) ? D.sel : +D.sel; draw(); if (innerWidth <= 900 && t.closest(".scr-cols")) $("scrPanel").scrollIntoView({block: "start"}); }
  else if (D.gap) { const [lo, hi] = D.gap.split(",").map(Number); adding = {lo, hi, copy: true}; drawAdd(); $("aLo").focus(); }
  else if (D.edit) editor(D.edit);
  else if (D.off) change(S.lib[D.off].n + " is out of this range.", () => { const r = box(); r.s = r.s.filter((k) => k !== D.off); });
  else if (D.pick) picker();
  else if (D.new) editor(null);
  else if (t.id === "aOpen") { adding = {lo: 95, hi: 99, copy: true}; drawAdd(); $("aLo").select(); }
  else if (t.id === "aNo") { adding = null; drawAdd(); }
  else if (t.id === "aGo") {
    const lo = num($("aLo").value, NaN), hi = num($("aHi").value, NaN), cp = $("aCopy").checked, before = JSON.stringify(S), c = carve(lo, hi); if (c.err || !(lo <= hi)) return; adding = null;
    change(lab(lo, hi) + " is added. " + c.notes.join(" "), () => { const id = ++S.n; S.rs = [...c.out, {id, lo, hi, ec: cp && c.from ? c.from.ec : 0, s: cp && c.from ? [...c.from.s] : []}]; sel = id; }); old = before;
  }
  else if (t.id === "pDel") { const r = box(); if (S.rs.length < 2) return toast("Keep at least one range."); change(lab(r.lo, r.hi) + " is deleted. Its screens are still in All screens.", () => { S.rs = S.rs.filter((x) => x !== r); sel = sorted()[0].id; }); }
  else if (t.id === "pBring") change("They are back in All screens, and in their ranges.", () => { for (const k of Object.keys(START.lib)) if (!S.lib[k]) { S.lib[k] = copy(START.lib[k]); for (const r of START.rs) if (r.s.includes(k)) for (const x of S.rs) if (x.lo <= r.hi && x.hi >= r.lo) x.s.push(k); if (START.imp.s.includes(k)) S.imp.s.push(k); } });
  else if (t.id === "scrBack") { t.disabled = true; api("GET", "screens/earlier").then((d) => { t.disabled = false; if (!d.cfg) return toast("There is nothing to go back to yet: you haven't changed anything."); change("This is how it was before today.", () => { S = d.cfg; sel = sorted()[0].id; }); }, (err) => { t.disabled = false; toast(err.message); }); }
  else if (t.id === "tryB") tryIt();
});
$("scrApp").addEventListener("input", (e) => { if (/^a(Lo|Hi|Copy)$/.test(e.target.id)) { adding = {lo: $("aLo").value, hi: $("aHi").value, copy: $("aCopy").checked}; sayAdd(); } });
$("scrApp").addEventListener("keydown", (e) => { if (e.key === "Enter") { if (/^a(Lo|Hi)$/.test(e.target.id) && !$("aGo").disabled) $("aGo").click(); if (e.target.id === "tryN") tryIt(); } });
$("scrApp").addEventListener("change", (e) => {
  const i = e.target.id, r = box();
  if (e.target.dataset.on) change("", () => { S.on[e.target.dataset.on] = e.target.checked ? 1 : 0; });
  if (i === "pLo" || i === "pHi") {
    const before = JSON.stringify(S), lo = num($("pLo").value, r.lo), hi = num($("pHi").value, r.hi); if (lo === r.lo && hi === r.hi) return drawPanel();
    const c = carve(lo, hi, r.id), err = lo > hi ? "The first score has to be the lower one." : c.err; if (err) { toast(err); return drawPanel(); }
    change("Now " + lab(lo, hi) + ". " + c.notes.join(" "), () => { S.rs = c.out.map((x) => x.id === r.id ? {...x, lo, hi} : x); }); old = before;
  }
  if (i === "pEc") change("", () => { r.ec = e.target.checked ? 1 : 0; });
  if (i === "iOn") change("", () => { r.on = e.target.checked ? 1 : 0; });
  if (i === "iUp") change("", () => { r.up = Math.max(1, num(e.target.value, 10)); });
  if (i === "iMin") change("", () => { r.min = num(e.target.value, 70); });
});

/* ---------------- Try it: the pop-up students get ---------------- */
let last = "";
function tryIt() {
  const p = num($("tryN").value, 85), t = $("tryT").value, r = S.rs.find((x) => p >= x.lo && p <= x.hi), name = TYPES.find((x) => x[0] === t)[1]; $("tryN").value = p;
  const pool = S.on[t] && r ? r.s.filter((k) => S.lib[k].for.includes(t)) : [];
  if (!pool.length) { $("trySay").textContent = !S.on[t] ? name + (/s$/.test(name) ? " are" : " is") + " turned off in the rules, so the student goes straight to the results." : "No screen for " + p + "% on " + name + ". The student goes straight to the results."; return; }
  $("trySay").textContent = "One of " + word(pool.length) + " for " + p + "% on " + name + ".";
  const left = pool.filter((k) => k !== last), k = last = (left.length ? left : pool)[Math.floor(Math.random() * (left.length || pool.length))], pts = Math.round(p * .4 * 10) / 10;
  if (!window.SCK_SCREENS) return toast("The pop-up didn't load. Reload the page and try again.");
  window.SCK_SCREENS.show({s: S.lib[k], ec: r.ec, score: pts + " / 40", pct: p, words: "Your " + (t === "test" || t === "practice" ? "test" : t === "video" ? "Video Check" : "classwork") + " is submitted."});
}

/* ---------------- who is looking, loading ---------------- */
function msg(t, bad) { const s = $("scrMsg"); s.textContent = t || ""; s.className = "cp-msg" + (bad ? " bad" : ""); s.hidden = !t; }
function locked() {
  const sv = Boolean(window.PS8Pass.studentView && window.PS8Pass.studentView());
  $("scrLockedText").textContent = sv ? "You are in student view, and students can't open this page." : "This page is only for Mr. LaMarr. Sign in with the teacher password to see your screens.";
  $("scrSignIn").textContent = sv ? "Leave student view" : "Teacher sign in";
  $("scrLocked").hidden = false; $("scrApp").hidden = true; msg(""); stat("");
}
let loading = false;
function load() {
  if (loading) return; loading = true;
  return api("GET", "screens").then((d) => {
    S = d.cfg; base = d.saved; START = d.start; if (!box() && sel !== "all") sel = (S.rs.find((r) => 85 >= r.lo && 85 <= r.hi) || sorted()[0]).id;
    msg(""); stat(""); $("scrLocked").hidden = true; $("scrApp").hidden = false; draw();
  }, (err) => { if (err.status === 401) return locked(); msg(err.message + " Reload the page to try again.", true); }).then(() => { loading = false; });
}
function look(v) {
  if (v && v.teacher) { if (!S) load(); else if (dirty && !sending) send(); else if ($("scrApp").hidden) { $("scrLocked").hidden = true; $("scrApp").hidden = false; } return; }
  if (v && v.checked === false) return;
  if (S && dirty) return;
  locked();
}
$("scrSignIn").onclick = () => { if (window.PS8Pass.studentView && window.PS8Pass.studentView()) window.PS8Pass.setStudentView(false); else window.PS8Pass.teacherSignIn(); };
$("tryT").innerHTML = TYPES.map((t) => '<option value="' + t[0] + '">' + t[1] + "</option>").join("");
function start() { window.PS8Pass.onChange(look); look(window.PS8Pass.view()); }
if (window.PS8Pass) start(); else document.addEventListener("DOMContentLoaded", start);
})();
