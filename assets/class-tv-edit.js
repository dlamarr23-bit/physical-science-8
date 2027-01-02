/* Class TV: the slide editor, new slides, the background and picture pickers, and importing (class-tv.html, Donny 2027-01-01).
   Loaded after class-tv.js and shares window.CTV with it. A slide is a list of pieces (assets/tv/draw.js says what each one can have). Nothing goes to
   the site or the TV until he clicks Save. Google's rule for stretched words is kept: the letters fill their box, so a longer sentence makes the box
   longer, never the letters thinner. Pictures only get bigger or smaller from a corner, so they are never squashed. */
(function () {
"use strict";
const D = PS8Draw, P = PS8Plan, C = window.CTV, A = C.A, E = C.E, $ = C.$, copy = C.copy, W = 960, H = 540, n2 = (v) => Math.round(v * 100) / 100, lim = (v, a, b) => Math.max(a, Math.min(b, v));
const id36 = (c) => c + Date.now().toString(36) + Math.floor(Math.random() * 36).toString(36);
let ed = null;   // { id, s: the slide, was: how it began, sel: the piece he clicked (-1 none), hist, fut, tab, made: a new slide }
C.dirty = () => !!ed && JSON.stringify(ed.s) !== ed.was;

/* ---------------- files ---------------- */
const MB = 1024 * 1024;
const files = (accept, many, f) => { const i = $("ctvFile"); i.accept = accept; i.multiple = !!many; i.value = ""; i.onchange = () => { const l = [...i.files]; if (l.length) f(l); }; i.click(); };
async function moves(file) {   // does this GIF or WebP move?
  const b = new Uint8Array(await file.arrayBuffer()); if (/gif/.test(file.type)) { let n = 0; for (let i = 0; i < b.length - 3; i++) if (b[i] === 0x21 && b[i + 1] === 0xf9 && b[i + 2] === 4 && ++n > 1) return true; return false; }
  return /webp/.test(file.type) && b[12] === 0x56 && b[13] === 0x50 && b[14] === 0x38 && b[15] === 0x58 && !!(b[20] & 2);
}
const asImage = (blob) => new Promise((r, j) => { const u = URL.createObjectURL(blob), i = new Image(); i.onload = () => r(i); i.onerror = () => { URL.revokeObjectURL(u); j(new Error("That file is not a picture this page can open.")); }; i.src = u; });
const redraw = (im, most, q) => new Promise((r) => { const k = Math.min(1, most / Math.max(im.naturalWidth || 1, im.naturalHeight || 1)), c = document.createElement("canvas"); c.width = Math.max(1, Math.round((im.naturalWidth || 800) * k)); c.height = Math.max(1, Math.round((im.naturalHeight || 800) * k)); const x = c.getContext("2d"); x.imageSmoothingQuality = "high"; x.drawImage(im, 0, 0, c.width, c.height); c.toBlob(r, "image/webp", q); });
// A picture or GIF from his computer, onto the site: { m: its address, w, h }. Full quality, unless a still is over 5 MB. A little copy is kept for the lists.
const upload = C.upload = async function (file) {
  if (!/^image\//.test(file.type)) throw new Error("That is not a picture or a GIF.");
  const mv = await moves(file); if (mv && file.size > 10 * MB) throw new Error("That GIF is " + (file.size / MB).toFixed(1) + " MB, and the most is 10 MB. Try a shorter or smaller one.");
  const im = await asImage(file); let f = file; if (!mv && (file.size > 5 * MB || !/^image\/(png|jpeg|webp|gif)$/.test(file.type))) { f = await redraw(im, 3200, 0.95); if (f.size > 5 * MB) f = await redraw(im, 2200, 0.9); }
  const d = await C.api("POST", "images", f, f.type); let t = null; if (f.size > 150000) { try { t = (await C.api("POST", "images", await redraw(im, 480, 0.82), "image/webp")).url; } catch (e) { /* the full one will do in the lists */ } }
  const o = { m: d.url, w: im.naturalWidth || 800, h: im.naturalHeight || 800 }; URL.revokeObjectURL(im.src); if (t) o.t = t; return o;
};
// keeps what was added with his other backgrounds ("backs") or pictures ("pics")
const keep = (where, list) => { const S = P.st.set, still = { ...(S.still || {}) }, size = { ...(S.size || {}) }; for (const o of list) { if (o.t) still[o.m] = o.t; size[o.m] = [o.w, o.h]; } C.setTo("", { [where]: [...new Set([...list.map((o) => o.m), ...(S[where] || [])])], still, size }); };
const sizeOf = async (m) => { if (m.startsWith("h:")) { const x = D.media[m.slice(2)] || {}; return [x.w || 800, x.h || 800]; } const s = (P.st.set.size || {})[m]; if (s) return s; const r = await fetch(m); const i = await asImage(await r.blob()); return [i.naturalWidth || 800, i.naturalHeight || 800]; };

/* ---------------- colors ---------------- */
const SOLID = ["#ffffff", "#000000", "#eeeeee", "#7a7a7a", "#ff0000", "#ff6d00", "#ffc233", "#fbeb27", "#93c47d", "#2e9e3f", "#00b8a9", "#4285f4", "#1D6EA5", "#123C5E", "#8f49dd", "#ff4fa3", "#ffb6f7", "#7a3b12"];
const GR = [["#ffe259", "#ff8a00"], ["#ff512f", "#dd2476"], ["#00c6ff", "#0052d4"], ["#a8ff78", "#1f9e5a"], ["#f953c6", "#6a11cb"], ["#ffffff", "#7fb2d9"], ["#8fbbd9", "#123C5E"], ["#fff3b0", "#d4a017", "#fff3b0"], ["#fafafa", "#8a8a8a", "#fafafa"], ["#ff0000", "#ff9900", "#ffee00", "#22bb33", "#3366ff", "#9933ff"], ["#ffb6c1", "#ff4fa3"], ["#5b6b7a", "#0b1722"]];
const grad = (l, a) => ({ a: a === undefined ? 90 : a, g: l.map((c, i) => [Math.round(i / (l.length - 1) * 100), c]) }), isG = (c) => c && typeof c === "object", sw = (c, attr, on, name) => '<button type="button" class="ed-sw' + (on ? " on" : "") + '" ' + attr + ' style="background:' + E(D.css(c)) + '" aria-label="' + E(name) + '" title="' + E(name) + '"></button>';
function colors(key, label, v, opt) {
  const one = isG(v) ? v.g[0][1] : v || "#ffffff", J = JSON.stringify, o = opt || {};
  return '<fieldset class="ed-col" data-key="' + key + '"><legend>' + label + '</legend><div class="ed-sws">' + (o.none ? '<button type="button" class="ed-sw none' + (v ? "" : " on") + '" data-col="" aria-label="No ' + label.toLowerCase() + '" title="None"></button>' : "") + SOLID.map((c) => sw(c, 'data-col="' + c + '"', v === c, c)).join("") + '<label class="ed-any" title="Any color"><input type="color" data-any value="' + (/^#[0-9a-f]{6}$/i.test(one) ? one : "#ffffff") + '" aria-label="Any color for the ' + label.toLowerCase() + '">Any color</label>' + (window.EyeDropper ? '<button type="button" class="ctv-a" data-drop title="Click a color anywhere on the screen">Copy a color</button>' : "") + "</div>" +
    (o.grad ? '<div class="ed-sws">' + GR.map((l, i) => sw(grad(l, 0), 'data-gr="' + i + '"', isG(v) && J(v.g) === J(grad(l).g), "Gradient " + (i + 1))).join("") + "</div>" + (isG(v) ? '<div class="ed-sws ed-mk"><span>Your own:</span>' + v.g.map((s, i) => '<input type="color" data-stop="' + i + '" value="' + s[1] + '" aria-label="Gradient color ' + (i + 1) + '">').join("") + '<button type="button" class="ctv-a" data-more>' + (v.g.length < 6 ? "+ Color" : "") + "</button>" + (v.g.length > 2 ? '<button type="button" class="ctv-a" data-less>Fewer</button>' : "") + '<span>Goes</span>' + [[90, "&#8595;", "down"], [0, "&#8594;", "across"], [45, "&#8600;", "down to the right"], [135, "&#8601;", "down to the left"]].map((x) => '<button type="button" class="ctv-sq" data-ang="' + x[0] + '" aria-label="' + x[2] + '" aria-pressed="' + (v.a === x[0]) + '">' + x[1] + "</button>").join("") + "</div>" : "") : "") + "</fieldset>";
}
// a click or a change inside one of those: gives the new color to f(color, still choosing)
async function colorAct(box, t, cur, f) {
  const at = (q) => t.closest(q); let x;
  if ((x = at("[data-col]"))) f(x.dataset.col || ""); else if ((x = at("[data-gr]"))) f(grad(GR[x.dataset.gr], isG(cur) ? cur.a : 90)); else if ((x = at("[data-ang]"))) f({ ...cur, a: +x.dataset.ang });
  else if (at("[data-more]")) f(grad([...cur.g.map((s) => s[1]), "#ffffff"], cur.a)); else if (at("[data-less]")) f(grad(cur.g.slice(0, -1).map((s) => s[1]), cur.a));
  else if (at("[data-drop]")) { try { f((await new window.EyeDropper().open()).sRGBHex); } catch (e) { /* he pressed Esc */ } }
}
const colorIn = (t, cur, f) => { if (t.dataset.any !== undefined) f(t.value); else if (t.dataset.stop !== undefined) f({ ...cur, g: cur.g.map((s, i) => i === +t.dataset.stop ? [s[0], t.value] : s) }); };

/* ---------------- a box over the box: backgrounds, pictures, fonts ---------------- */
let pk = null;
function over(title, body, cls, f, extra) {
  const d = $("ctvPick"); d.className = "ctv-dlg " + (cls || "wide"); C.toMain(d); d.innerHTML = '<div class="ctv-dh"><h2 id="ctvPt">' + title + "</h2>" + (extra || "") + '<button type="button" class="ctv-x" data-x aria-label="Close">&times;</button></div>' + body; d.onclick = (e) => { if (e.target.closest("[data-x]")) return shut(); f(e); }; if (!d.open) d.showModal(); C.fill(d);
}
const shut = () => { const d = $("ctvPick"); C.toMain(); d.close(); d.innerHTML = ""; d.onclick = null; pk = null; };
$("ctvPick").addEventListener("cancel", () => { C.toMain(); $("ctvPick").innerHTML = ""; $("ctvPick").onclick = null; pk = null; });
const one = (m) => C.pic({ id: "", bg: D.backOf(m), o: [] }), asPic = (m) => { const x = m.startsWith("h:") ? D.media[m.slice(2)] || {} : {}, s = (P.st.set.size || {})[m] || [x.w || 1, x.h || 1], r = s[0] / s[1], w = Math.min(100, r / (16 / 9) * 100), h = Math.min(100, (16 / 9) / r * 100); return C.pic({ id: "", bg: { c: "#cfe1ef" }, o: [{ k: "i", m, x: (100 - w) / 2, y: (100 - h) / 2, w, h }] }); };
const isMv = (m) => typeof m === "string" && m.startsWith("h:") && (D.media[m.slice(2)] || {}).mv;
/* kind "backs" or "pics"; done(m) when he clicks one; on = the ones that have a check mark (then the box stays open) */
function gallery(kind, title, done, on, note) {
  pk = { kind, title, done, on, note, show: pk && pk.kind === kind ? pk.show : "all" }; const mine = P.st.set[kind] || [], all = [...mine, ...P.lib[kind]], l = pk.show === "mine" ? mine : pk.show === "mv" ? all.filter((m) => isMv(m)) : pk.show === "still" ? all.filter((m) => !isMv(m)) : all, back = kind === "backs", J = JSON.stringify;
  over(E(title), (note ? '<p class="ctv-tip">' + note + "</p>" : "") + '<div class="ctv-up" id="galUp"><button type="button" class="btn" data-up>+ Add a ' + (back ? "picture or GIF as a background" : "picture or GIF") + "</button><span>or drag files here, or press Ctrl+V to paste a picture. GIFs can be 10 MB.</span><b id=\"galSay\" role=\"status\"></b></div>" + (back && !on ? '<div class="ctv-cols2">' + colors("bg", "A plain color or a gradient", null, { grad: true }) + "</div>" : "") +
    '<div class="ctv-gal">' + l.map((m) => '<div class="ctv-gi"><button type="button" class="ctv-s" data-m="' + E(m) + '" data-mv' + (on ? ' aria-pressed="' + on.some((x) => J(x) === J(m)) + '"' : "") + ' aria-label="Use this ' + (back ? "background" : "picture") + '">' + (back ? one(m) : asPic(m)) + (isMv(m) ? '<i>Moves</i>' : "") + "</button>" + (mine.includes(m) ? '<button type="button" class="ctv-a bad" data-rm="' + E(m) + '">Take off this list</button>' : "") + "</div>").join("") + (l.length ? "" : '<p class="ctv-tip">Nothing here yet.</p>') + "</div>", "wide", galClick,
    '<span class="ctv-tabs">' + [["all", "All"], ["mv", "Moving"], ["still", "Still"], ["mine", "Added by you"]].filter((x) => back || x[0] !== "mv" && x[0] !== "still").map((x) => '<button type="button" data-show="' + x[0] + '" aria-pressed="' + (pk.show === x[0]) + '">' + x[1] + "</button>").join("") + "</span>");
}
const galAgain = () => { const t = $("ctvPick").scrollTop; gallery(pk.kind, pk.title, pk.done, pk.on, pk.note); $("ctvPick").scrollTop = t; };
async function galAdd(l) {
  const mine = pk, say = (t) => { if ($("galSay")) $("galSay").textContent = t; }, got = [], bad = [];
  for (const f of l) { say("Adding " + (got.length + bad.length + 1) + " of " + l.length + "..."); try { got.push(await upload(f)); } catch (e) { bad.push(e.message); } }
  if (got.length) keep(mine.kind, got); if (pk !== mine) return; if (bad.length) C.toast("Not added. " + bad[0]);
  if (got.length === 1 && !mine.on) { const f = mine.done; shut(); f(got[0].m); } else { if (mine.on) for (const g of got) mine.done(g.m); galAgain(); say(got.length ? "Added." : ""); }
}
function galClick(e) {
  const t = e.target, b = (q) => t.closest(q); let x;
  if (b("[data-up]")) return files("image/*", true, galAdd); if ((x = b("[data-show]"))) { pk.show = x.dataset.show; return galAgain(); }
  if ((x = b("[data-rm]"))) { C.setTo("It is off the list. Slides that use it still have it.", { [pk.kind]: (P.st.set[pk.kind] || []).filter((m) => m !== x.dataset.rm) }); return galAgain(); }
  if ((x = b("[data-m]"))) { const f = pk.done, m = x.dataset.m; if (pk.on) { f(m); x.setAttribute("aria-pressed", pk.on.includes(m)); return; } shut(); return f(m); }
  if (b(".ed-col")) colorAct(b(".ed-col"), t, pk.g || null, (c) => { if (isG(c)) { pk.g = c; } const f = pk.done; shut(); f(c || "#ffffff"); });
}
$("ctvPick").addEventListener("change", (e) => { if (pk && e.target.dataset.any !== undefined) { const f = pk.done; shut(); f(e.target.value); } });
for (const t of ["dragover", "drop"]) $("ctvPick").addEventListener(t, (e) => { if (!pk || !e.dataTransfer.types.includes("Files")) return; e.preventDefault(); if (t === "drop") galAdd([...e.dataTransfer.files]); });
document.addEventListener("paste", (e) => { const l = [...(e.clipboardData ? e.clipboardData.files : [])].filter((f) => /^image\//.test(f.type)); if (!l.length) return; if (pk && pk.kind) { e.preventDefault(); galAdd(l); } else if (ed && $("ctvEd").open && !$("ctvPick").open) { e.preventDefault(); addFiles(l); } });
// the backgrounds his jokes take turns with
A.jbg = () => { const l = () => P.st.set.jbg || [], on = l().slice(); gallery("backs", "Backgrounds for the jokes", (m) => { const i = on.indexOf(m); if (i < 0) on.push(m); else on.splice(i, 1); C.setTo("", { jbg: on.slice() }); C.back(); }, on, "Click as many as you like: the jokes take turns with them. Click one again to take it out. With none picked, each joke keeps the background it was made with."); };

/* ---------------- fonts ---------------- */
const shown = new Set(), FAM = (id) => "tvf-" + id; let fo = null;
const fsee = new IntersectionObserver((l) => l.forEach((x) => { if (!x.isIntersecting) return; fsee.unobserve(x.target); const id = x.target.dataset.fid; if (shown.has(id)) return; shown.add(id); const f = new FontFace(FAM(id), "url(" + D.base + "fonts/" + id + ".ttf)"); f.load().then((y) => document.fonts.add(y)).catch(() => shown.delete(id)); }), { rootMargin: "200px" });
const fam = (f, wt) => { const id = D.pick(f, wt || 400); return { id, css: "font-family:'" + FAM(id) + "',Poppins,sans-serif" }; };
function fonts(now, text, done) {
  const use = {}; for (const i in P.lib.slides) for (const p of P.lib.slides[i].o) if (p.f && D.fonts[p.f]) use[p.f] = (use[p.f] || 0) + 1; const l = Object.keys(D.fonts).sort((a, b) => (use[b] || 0) - (use[a] || 0) || a.localeCompare(b)), t = (text || "").replace(/\{[a-z]+\}/gi, "12:45").replace(/\s+/g, " ").trim().slice(0, 22) || "Class TV";
  fo = done; over("Fonts", '<p class="ctv-tip">The ones your slides use most are first.</p><div class="ed-fonts">' + l.map((f) => { const x = fam(f, 700); return '<button type="button" data-f="' + E(f) + '" data-fid="' + x.id + '" aria-pressed="' + (f === now) + '"><span style="' + x.css + '">' + E(t) + "</span><small>" + E(f) + "</small></button>"; }).join("") + "</div>", "wide", (e) => { const b = e.target.closest("[data-f]"); if (b) { const g = fo; shut(); g(b.dataset.f); } });
  $("ctvPick").querySelectorAll("[data-fid]").forEach((x) => fsee.observe(x));
}

/* ---------------- the editor ---------------- */
const TITLE = { ann: "Announcement", unit: "Unit", clock: "Clock", joke: "Joke", look: "Schedule look" }, cur = () => ed && ed.sel >= 0 ? ed.s.o[ed.sel] : null, view = () => ed.s.c === "look" ? C.sample(ed.s) : ed.s;
const edit = C.edit = function (id, s, o) {
  const x = copy(s || P.slide(id)); delete x.id; ed = { id, s: x, was: s ? "" : JSON.stringify(x), sel: -1, hist: [], fut: [], tab: "a", made: !!s, done: (o || {}).done, drawn: [] };
  const d = $("ctvEd"); d.innerHTML = '<div class="ctv-dh ed-h"><label class="ed-name"><span>' + TITLE[x.c] + '</span><input type="text" id="edN" maxlength="70" value="' + E(x.n || "") + '" aria-label="Name of this slide"></label><button type="button" class="ctv-sq wide" data-e="undo" id="edU">Undo</button><button type="button" class="ctv-sq wide" data-e="redo" id="edR">Redo</button><button type="button" class="ctv-sq wide" data-e="play" id="edPl">Play it</button><span class="ed-gap"></span>' + (P.changed(id) ? '<button type="button" class="ctv-b link" data-e="orig">Back to your original</button>' : "") + (s ? "" : '<button type="button" class="ctv-b link" data-e="dupe">Make a copy</button><button type="button" class="ctv-b link bad" data-e="kill">Delete slide</button>') + '<button type="button" class="ctv-b alt" data-e="leave">Cancel</button><button type="button" class="btn" data-e="save">Save</button></div><div class="ed-m"><div class="ed-l"><div class="ed-add"><button type="button" class="btn" data-e="words">+ Words</button><button type="button" class="btn" data-e="pic">+ Picture or GIF</button><button type="button" class="btn" data-e="time">+ Clock</button><button type="button" class="btn" data-e="date">+ Date</button><button type="button" class="btn" data-e="count">+ Countdown</button><button type="button" class="btn" data-e="back">Background</button></div><div class="ed-st" id="edSt"><div id="edCv"></div><div id="edOv"></div></div><p class="ed-tip" id="edTip">Click something on the slide to change it. Drag to move it. Click the same spot again to get what is behind it.</p></div><div class="ed-p" id="edP"></div></div>';
  if (!d.open) d.showModal(); d.focus(); draw(true); panel(); D.need([x]).then(() => { if (ed && ed.s === x) { if ((o || {}).ready) { o.ready(x); ed.was = s ? "" : ed.was; } draw(true); panel(); } });
};
function draw(all) {   // only what changed is drawn again, so moving backgrounds keep moving
  if (!ed) return; const v = view(), cv = $("edCv"), sig = [JSON.stringify(v.bg), ...v.o.map((p) => JSON.stringify(p))];
  if (all || ed.playing || sig.length !== ed.drawn.length || sig[0] !== ed.drawn[0]) { cv.innerHTML = D.draw({ ...v, id: "ed" }, "edit"); ed.playing = false; $("edPl").textContent = "Play it"; }
  else v.o.forEach((p, i) => { if (sig[i + 1] === ed.drawn[i + 1]) return; const e = cv.querySelector('.tv-p[data-i="' + i + '"]'), was = JSON.parse(ed.drawn[i + 1]); e.style.cssText = D.box(p); e.toggleAttribute("data-tick", D.live(p.t)); delete e.dataset.was; if (p.k !== "i" || was.m !== p.m || JSON.stringify(was.cr) !== JSON.stringify(p.cr)) e.firstChild.innerHTML = D.inner(p, "", new Date()); });
  ed.drawn = sig; handles(); $("edP").querySelectorAll("[data-sel]").forEach((b) => { const p = ed.s.o[b.dataset.sel]; if (p) b.textContent = LABEL(p); }); $("edU").disabled = !ed.hist.length; $("edR").disabled = !ed.fut.length;
}
// change(what, { key: the same slider or box again = one step of Undo, stay: 1 = the buttons at the side stay as they are })
function change(f, o) {
  const t = Date.now(), k = (o || {}).key || ""; if (!k || k !== ed.key || t - ed.at > 1500) { ed.hist.push(JSON.stringify(ed.s)); if (ed.hist.length > 120) ed.hist.shift(); ed.fut = []; } ed.key = k; ed.at = t;
  f(ed.s, cur()); draw(); if (!(o || {}).stay) panel(); D.need([ed.s]).then((n) => { if (n && ed) { draw(true); if (!(o || {}).stay) panel(); } });
}
const back = (a, b) => { if (!a.length) return; b.push(JSON.stringify(ed.s)); ed.s = JSON.parse(a.pop()); ed.key = ""; if (ed.sel >= ed.s.o.length) ed.sel = -1; $("edN").value = ed.s.n || ""; D.need([ed.s]).then(() => draw(true)); draw(true); panel(); };
const pickOne = (i, tab) => { ed.sel = i; ed.key = ""; ed.rg = null; if (tab) ed.tab = tab; handles(); panel(); };
setInterval(() => { if (ed && $("edCv")) D.tick($("edCv"), () => view()); }, 500);

/* the frame around the piece he clicked */
function handles() {
  const p = cur(), o = $("edOv"); if (!p || ed.playing) { o.innerHTML = ""; return; } const all = p.k === "i" || p.k === "t" ? [[-1, -1], [1, -1], [1, 1], [-1, 1]] : p.k === "l" ? [[-1, -1], [1, 1]] : [[-1, -1], [0, -1], [1, -1], [1, 0], [1, 1], [0, 1], [-1, 1], [-1, 0]];
  o.innerHTML = '<div class="ed-fr" style="left:' + p.x + "%;top:" + p.y + "%;width:" + p.w + "%;height:" + p.h + "%;transform:rotate(" + (p.r || 0) + 'deg)">' + all.map((h) => '<i data-h="' + h + '" style="left:' + (h[0] + 1) * 50 + "%;top:" + (h[1] + 1) * 50 + "%;cursor:" + (h[0] * h[1] > 0 ? "nwse" : h[0] * h[1] < 0 ? "nesw" : h[0] ? "ew" : "ns") + '-resize"></i>').join("") + '<i class="rot" data-h="rot" title="Drag to turn it"></i></div>' + (p.an && !p.an.x ? '<span class="ed-note" style="left:' + lim(p.x, 0, 80) + "%;top:" + lim(p.y, 2, 94) + '%">Comes on ' + (p.an.d ? "after " + p.an.d / 1000 + " s" : "first") + "</span>" : "") + (ed.guide || "");
}
const spot = (e) => { const r = $("edSt").getBoundingClientRect(); return [(e.clientX - r.left) / r.width * W, (e.clientY - r.top) / r.height * H]; };
function under(x, y) {   // the pieces at a spot, the front one first
  const l = []; ed.s.o.forEach((p, i) => { const w = p.w / 100 * W, h = p.h / 100 * H, cx = p.x / 100 * W + w / 2, cy = p.y / 100 * H + h / 2, a = -(p.r || 0) * Math.PI / 180, dx = x - cx, dy = y - cy, u = dx * Math.cos(a) - dy * Math.sin(a), v = dx * Math.sin(a) + dy * Math.cos(a), m = p.k === "l" ? 12 : 3; if (Math.abs(u) <= w / 2 + m && Math.abs(v) <= h / 2 + m && !(p.g && ed.sel !== i) && !(p.k === "b" && p.w > 97 && p.h > 97)) l.unshift(i); }); return l;
}
let dg = null, tapped = 0;
$("ctvEd").addEventListener("pointerdown", (e) => {
  if (!ed || e.button || !e.target.closest("#edSt")) return; e.preventDefault(); if (document.activeElement && document.activeElement !== document.body) document.activeElement.blur(); if (ed.playing) { draw(true); return; }
  const [x, y] = spot(e), h = e.target.dataset.h; $("edSt").setPointerCapture(e.pointerId);
  if (!h) { const l = under(x, y), had = l.includes(ed.sel); if (!l.length) { if (ed.sel >= 0) pickOne(-1); return; } dg = { list: l, had, x, y }; if (!had) pickOne(l[0]); } else dg = { h, x, y };
  dg.p = copy(cur()); dg.moved = false; dg.before = JSON.stringify(ed.s);
});
$("ctvEd").addEventListener("pointermove", (e) => {
  if (!dg || !cur()) return; const [x, y] = spot(e), dx = x - dg.x, dy = y - dg.y, p = cur(), q = dg.p; if (!dg.moved && Math.hypot(dx, dy) < 4) return; dg.moved = true;
  const w = q.w / 100 * W, h = q.h / 100 * H, cx = q.x / 100 * W + w / 2, cy = q.y / 100 * H + h / 2, a = (q.r || 0) * Math.PI / 180; ed.guide = "";
  if (dg.h === "rot") { let r = Math.atan2(y - cy, x - cx) * 180 / Math.PI + 90; r = Math.round(r); for (const s of [0, 45, 90, 135, 180, 225, 270, -45, -90]) if (Math.abs(r - s) < 4) r = s; p.r = r % 360; if (!p.r) delete p.r; }
  else if (dg.h) {
    const [hx, hy] = dg.h.split(",").map(Number), u = dx * Math.cos(-a) - dy * Math.sin(-a), v = dx * Math.sin(-a) + dy * Math.cos(-a); let nw = Math.max(p.k === "l" ? 0 : 12, w + hx * u), nh = Math.max(p.k === "l" ? 0 : 8, h + hy * v);
    if (hx && hy && p.k !== "l" && p.k !== "b" && (!e.shiftKey || p.k === "i")) { const k = Math.max(0.03, ((w + hx * u) / w + (h + hy * v) / h) / 2); nw = w * k; nh = h * k; if (p.k === "t") p.fs = n2(q.fs * k); }
    const mx = hx * (nw - w) / 2, my = hy * (nh - h) / 2, X = cx + mx * Math.cos(a) - my * Math.sin(a), Y = cy + mx * Math.sin(a) + my * Math.cos(a); p.w = n2(nw / W * 100); p.h = n2(nh / H * 100); p.x = n2((X - nw / 2) / W * 100); p.y = n2((Y - nh / 2) / H * 100);
  } else {
    let X = q.x + dx / W * 100, Y = q.y + dy / H * 100; const g = []; if (!e.shiftKey) { if (Math.abs(X + q.w / 2 - 50) < 0.9) { X = 50 - q.w / 2; g.push('<b class="ed-g v" style="left:50%"></b>'); } else if (Math.abs(X) < 0.8) X = 0; else if (Math.abs(X + q.w - 100) < 0.8) X = 100 - q.w; if (Math.abs(Y + q.h / 2 - 50) < 1.4) { Y = 50 - q.h / 2; g.push('<b class="ed-g h" style="top:50%"></b>'); } else if (Math.abs(Y) < 1.2) Y = 0; else if (Math.abs(Y + q.h - 100) < 1.2) Y = 100 - q.h; }
    p.x = n2(X); p.y = n2(Y); ed.guide = g.join("");
  }
  delete p.rg; draw();
});
const up = () => {
  if (!dg) return; const d = dg; dg = null; ed.guide = ""; if (d.moved) { ed.hist.push(d.before); ed.fut = []; ed.key = ""; ed.rg = null; draw(); panel(); return; }
  handles(); const t = Date.now(), two = t - tapped < 450; tapped = t; if (d.h) return; if (two) { ed.tab = "a"; panel(); const b = $("edT"); if (b) { b.focus(); b.select(); } } else if (d.had && d.list.length > 1) pickOne(d.list[(d.list.indexOf(ed.sel) + 1) % d.list.length]);
};
$("ctvEd").addEventListener("pointerup", up); $("ctvEd").addEventListener("pointercancel", up);
$("ctvEd").addEventListener("keydown", (e) => {
  if (!ed || $("ctvPick").open) return; const typing = /INPUT|TEXTAREA|SELECT/.test(e.target.tagName) && !/range|color|checkbox/.test(e.target.type), k = e.key.toLowerCase(), p = cur();
  if ((e.ctrlKey || e.metaKey) && !typing && (k === "z" || k === "y")) { e.preventDefault(); if (k === "y" || e.shiftKey) back(ed.fut, ed.hist); else back(ed.hist, ed.fut); return; }
  if ((e.ctrlKey || e.metaKey) && k === "s") { e.preventDefault(); return save(); } if (typing || !p) return;
  if ((e.ctrlKey || e.metaKey) && k === "d") { e.preventDefault(); X.copy(); } else if (k === "delete" || k === "backspace") { e.preventDefault(); X.del(); }
  else if (/^arrow/.test(k) && e.target.type !== "range") { e.preventDefault(); const s = e.shiftKey ? 2 : 0.3; change((_, q) => { q.x = n2(q.x + (k === "arrowright" ? s : k === "arrowleft" ? -s : 0)); q.y = n2(q.y + (k === "arrowdown" ? s : k === "arrowup" ? -s : 0) * 16 / 9); }, { key: "nudge", stay: 1 }); }
});
$("ctvEd").addEventListener("cancel", (e) => { e.preventDefault(); if (ed && ed.sel >= 0) pickOne(-1); else leave(); });
for (const t of ["dragover", "drop"]) $("ctvEd").addEventListener(t, (e) => { if (!ed || !e.dataTransfer.types.includes("Files")) return; e.preventDefault(); if (t === "drop") addFiles([...e.dataTransfer.files]); });

/* ---------------- the buttons at the side ---------------- */
const LABEL = (p) => p.k === "i" ? p.g ? "Background picture" : "Picture" : p.k === "b" ? "Shape" : p.k === "l" ? "Line" : p.k === "r" ? "The day's periods and times" : /\{time\}/.test(p.t) ? "Clock" : /\{(left|days|hms)\}/.test(p.t) ? "Countdown" : /\{date\}/.test(p.t) ? "Today's date" : /\{day\}/i.test(p.t) ? "The day and date" : p.t.replace(/\s+/g, " ").slice(0, 40) || "Words";
const secs = (n) => n + (n === 1 ? " second" : " seconds"), step = (k, v, lo, hi, by, unit, label) => '<div class="ctv-sl"><span>' + label + '</span><span class="ctv-num"><button type="button" class="ctv-sq" data-n="' + k + '" data-v="' + n2(Math.max(lo, v - by)) + '" aria-label="' + label + ': less">&minus;</button><b>' + v + (unit ? " " + unit : "") + '</b><button type="button" class="ctv-sq" data-n="' + k + '" data-v="' + n2(Math.min(hi, v + by)) + '" aria-label="' + label + ': more">+</button></span></div>';
const range = (k, v, lo, hi, by, label) => '<label class="ctv-sl"><span>' + label + '</span><input type="range" data-g="' + k + '" min="' + lo + '" max="' + hi + '" step="' + by + '" value="' + v + '"></label>';
const roles = () => { if (ed.s.c !== "joke") return null; const o = ed.s.o, w = (p) => p.k === "w" || p.k === "t", q = o.filter((p) => w(p) && !(p.an && !p.an.x) && !/JOKE\s+OF\s+THE\s+DAY/i.test(p.t)), a = o.filter((p) => w(p) && p.an && !p.an.x); return q.length === 1 && a.length === 1 ? { q: o.indexOf(q[0]), a: o.indexOf(a[0]) } : null; };
const AN = [["", "Right away"], ["show", "Appears"], ["fade", "Fades in"], ["right", "Slides in from the right"], ["left", "Slides in from the left"], ["up", "Comes up from the bottom"], ["down", "Drops from the top"], ["pop", "Pops in"]];
function panel() {
  if (!ed) return; const p = cur(), S = ed.s, el = $("edP"), top = el.scrollTop; let h = "";
  if (!p) {
    const r = roles(); h = "<h3>This slide</h3>"; if (S.c === "look") h += '<p class="ctv-tip">The day, the date, the periods and the times fill in by themselves. Click them to change their color, font, size or place.</p>';
    if (r) h += '<label class="ed-f">The joke<textarea id="edQ" rows="3">' + E(S.o[r.q].ln ? S.o[r.q].t : S.o[r.q].t.replace(/\n/g, " ")) + '</textarea></label><label class="ed-f">The answer<textarea id="edA" rows="2">' + E(S.o[r.a].ln ? S.o[r.a].t : S.o[r.a].t.replace(/\n/g, " ")) + "</textarea></label><p class=\"ctv-tip\">The answer waits " + secs(P.st.set.jd === undefined ? 3 : P.st.set.jd) + ", then comes on. Click it on the slide to change how.</p>";
    h += '<div class="ed-bk"><button type="button" class="ctv-s" data-e="back" data-mv aria-label="Change the background">' + C.pic({ id: "", bg: S.bg, o: S.o.filter((x) => x.g) }) + '</button><button type="button" class="ctv-b alt" data-e="back">Change the background</button></div>' + '<div class="ctv-sl"><span>Time on the TV</span><span class="ctv-tabs"><button type="button" data-e="secu" aria-pressed="' + !S.sec + '">Usual</button><button type="button" data-e="seco" aria-pressed="' + !!S.sec + '">Its own</button></span></div>' + (S.sec ? step("sec", S.sec, 4, 120, 1, "seconds", "How long") : "") +
      '<h3>On this slide, front to back</h3><div class="ed-li">' + S.o.map((x, i) => '<button type="button" data-sel="' + i + '">' + E(LABEL(x)) + "</button>").reverse().join("") + "</div>";
  } else {
    const wd = D.isWords(p), tabs = wd ? [["a", "Words"], ["b", "Colors"], ["c", "Comes on"], ["d", "Place"]] : p.k === "i" ? [["a", "Picture"], ["c", "Comes on"], ["d", "Place"]] : [["b", "Colors"], ["c", "Comes on"], ["d", "Place"]]; if (!tabs.some((t) => t[0] === ed.tab)) ed.tab = tabs[0][0];
    h = '<div class="ed-ph"><b>' + E(LABEL(p)) + '</b><button type="button" class="ctv-a bad" data-e="del">Delete</button></div><div class="ctv-tabs">' + tabs.map((t) => '<button type="button" data-tab="' + t[0] + '" aria-pressed="' + (ed.tab === t[0]) + '">' + t[1] + "</button>").join("") + "</div>";
    if (ed.tab === "a" && wd) {
      const live = D.live(p.t), cnt = /\{(left|days|hms)\}/.test(p.t), f = fam(p.f, p.wt);
      if (p.k === "r") h += '<p class="ctv-tip">These come from the schedule of the day.</p><div class="ctv-sl"><span>Line up</span><span class="ctv-tabs">' + [["j", "Both sides"], ["l", "Left"], ["c", "Middle"], ["r", "Right"]].map((x) => '<button type="button" data-ral="' + x[0] + '" aria-pressed="' + ((p.ju === 0 ? p.al || "l" : "j") === x[0]) + '">' + x[1] + "</button>").join("") + "</span></div>" + range("gap", p.gap === undefined ? 0.28 : p.gap, 0, 1, 0.02, "Space between rows");
      else if (/\{day\}/i.test(p.t)) h += '<div class="ctv-tabs"><button type="button" data-day="{day}" aria-pressed="' + (p.t === "{day}") + '">Monday, 1/11</button><button type="button" data-day="{DAY}" aria-pressed="' + (p.t === "{DAY}") + '">MONDAY, 1/11</button></div>';
      else if (cnt) { const every = /^\d\d:\d\d$/.test(p.to || ""), dt = every ? "" : (p.to || "").slice(0, 10), tm = every ? p.to : (p.to || "T14:35").slice(11, 16); h += '<div class="ctv-tabs"><button type="button" data-ev="0" aria-pressed="' + !every + '">Until a date</button><button type="button" data-ev="1" aria-pressed="' + every + '">Every day, to a time</button></div>' + (every ? "" : '<label class="ctv-sl"><span>The day</span><input type="date" id="edD" value="' + dt + '"></label>') + '<label class="ctv-sl"><span>The time</span><input type="time" id="edH" value="' + tm + '"></label><div class="ctv-tabs"><button type="button" data-lay="2" aria-pressed="' + /\n/.test(p.t) + '">Two lines</button><button type="button" data-lay="1" aria-pressed="' + !/\n/.test(p.t) + '">One line</button></div><p class="ctv-tip">' + (D.until(p, new Date()) ? "It counts down by itself. When it is over, the slide stops playing" + (every ? " down and starts again the next day." : ".") : "Pick the day it counts down to.") + "</p>"; }
      else if (live) h += /\{date\}/.test(p.t) ? '<p class="ctv-tip">Today&#39;s date. It changes by itself.</p><div class="ctv-tabs">' + [["s"], ["m"], ["l"]].map((x) => '<button type="button" data-df="' + x[0] + '" aria-pressed="' + ((p.df || "m") === x[0]) + '">' + D.date(new Date(), x[0]) + "</button>").join("") + "</div>" : '<p class="ctv-tip">The real time. It keeps itself right, with no Chrome extension.</p>';
      else h += '<label class="ed-f">The words<textarea id="edT" rows="4">' + E(p.rg && !p.ln ? p.t.replace(/\n/g, " ") : p.t) + '</textarea></label><p class="ctv-tip">' + (p.rg ? "The lines break by themselves. Press Enter to break them yourself." : "Press Enter for a new line.") + "</p>";
      h += '<button type="button" class="ed-font" data-e="font"><span style="' + f.css + '" data-fid="' + f.id + '">' + E(p.f) + '</span><small>Change the font</small></button><label class="ctv-chk"><input type="checkbox" id="edB"' + (p.wt >= 600 ? " checked" : "") + '> Thicker letters</label><div class="ctv-line"><button type="button" class="ctv-b alt" data-e="allf">Same font on all the words</button><button type="button" class="ctv-b alt" data-e="alll">Same font and colors on all</button></div>' + '<div class="ctv-sl"><span>Size</span><span class="ctv-num"><button type="button" class="ctv-sq" data-sz="0.93" aria-label="Smaller">&minus;</button><button type="button" class="ctv-sq" data-sz="1.075" aria-label="Bigger">+</button></span></div>' + (p.k === "w" ? '<button type="button" class="ctv-b alt" data-e="nat">Unstretch the letters</button>' : "");
    }
    if (ed.tab === "a" && p.k === "i") { const c = p.cr || [0, 0, 0, 0]; h += '<div class="ctv-line"><button type="button" class="ctv-b alt" data-e="swap">Use another picture</button><button type="button" class="ctv-b alt" data-e="asback">Make it the background</button><button type="button" class="ctv-b alt" data-e="flip">Flip it</button></div>' + range("op", p.op === undefined ? 1 : p.op, 0.1, 1, 0.05, "See-through") + "<h3>Cut off the edges</h3>" + range("cr0", c[0], 0, 90, 1, "Left") + range("cr2", c[2], 0, 90, 1, "Right") + range("cr1", c[1], 0, 90, 1, "Top") + range("cr3", c[3], 0, 90, 1, "Bottom"); }
    if (ed.tab === "b") {
      if (p.k === "l") h += colors("c", "Color", D.flat(p.c)) + range("sw", p.sw || 2, 1, 20, 0.5, "Thickness"); else {
        h += colors("c", "Main color", p.c, { grad: true, none: !wd }) + colors("s", "Outline", p.sw ? p.s : "", { grad: wd, none: true }) + (p.s && p.sw ? range("sw", p.sw, 0.5, 14, 0.5, "How thick") : "");
        if (wd) h += colors("sh", "Shadow", p.sh ? p.sh[3] : "", { none: true }) + (p.sh ? range("sh0", p.sh[0], -24, 24, 1, "Left or right") + range("sh1", p.sh[1], -24, 24, 1, "Up or down") + range("sh2", p.sh[2] || 0, 0, 30, 1, "Soft edge") + range("sh4", p.sh[4] === undefined ? 1 : p.sh[4], 0.1, 1, 0.05, "Strength") : "");
      }
    }
    if (ed.tab === "c") { const a = p.an || {}; h += '<label class="ed-f">How it comes on<select id="edAn">' + AN.map((x) => '<option value="' + x[0] + '"' + ((a.x ? "" : a.i || "") === x[0] ? " selected" : "") + ">" + x[1] + "</option>").join("") + '<option value="x"' + (a.x ? " selected" : "") + ">Goes away</option></select></label>" + (p.an ? step("and", (a.d || 0) / 1000, 0, 120, 0.5, "s", a.x ? "Goes away after" : "Waits") + (a.i === "show" || a.x ? "" : step("ant", (a.t || 0) / 1000, 0.25, 15, a.t > 1000 ? 0.5 : 0.25, "s", "Takes")) : "") + (ed.s.c === "joke" && p.an && !p.an.x ? '<p class="ctv-tip">This is the punchline, so it also waits the ' + secs(P.st.set.jd === undefined ? 3 : P.st.set.jd) + " set in Settings.</p>" : "") + '<button type="button" class="ctv-b alt" data-e="play">Play it</button>'; }
    if (ed.tab === "d") h += '<div class="ctv-line"><button type="button" class="ctv-b alt" data-e="midx">Center across</button><button type="button" class="ctv-b alt" data-e="midy">Center up and down</button></div><div class="ctv-line"><button type="button" class="ctv-b alt" data-e="front">Bring to the front</button><button type="button" class="ctv-b alt" data-e="rear">Send to the back</button></div><div class="ctv-line"><button type="button" class="ctv-b alt" data-e="copy">Make another one</button></div>' + range("r", ((p.r || 0) + 540) % 360 - 180, -180, 180, 1, "Turn");
    h += '<button type="button" class="ctv-b link" data-e="none">Done with this piece</button>';
  }
  el.innerHTML = h; el.scrollTop = top; C.fill(el); el.querySelectorAll("[data-fid]").forEach((x) => fsee.observe(x));
}
// New words in a stretched box: the letters keep their shape and the box grows, like Google's; when it would leave the slide, all of it gets smaller
function words(p, t) {
  if (p.rg) { const own = /\n/.test(t.trim()), f = D.fitInto({ ...p, t }, p.rg, own ? 0 : 4); if (f) Object.assign(p, f); if (own) p.ln = 1; else delete p.ln; return; } if (p.k !== "w") { p.t = t; return; }
  const k = ed.sel + "|" + p.f; if (!ed.rg || ed.rg.k !== k) ed.rg = { k, n: D.nat(p), x: p.x, y: p.y, w: p.w, h: p.h }; const b = ed.rg; p.t = t; const n = D.nat(p); if (!n || !b.n || !t.trim()) return; let w = b.w * n.w / b.n.w, h = b.h * n.h / b.n.h; const s = Math.min(1, 98 / w, 98 / h); w *= s; h *= s;
  p.w = n2(w); p.h = n2(h); p.x = n2(lim(b.x + (b.w - w) / 2, Math.min(1, b.x), Math.max(99 - w, b.x + b.w - w))); p.y = n2(lim(b.y + (b.h - h) / 2, Math.min(1, b.y), Math.max(99 - h, b.y + b.h - h)));
}
const size = (p, k) => { const w = p.w * k, h = p.h * k; p.x = n2(p.x + (p.w - w) / 2); p.y = n2(p.y + (p.h - h) / 2); p.w = n2(w); p.h = n2(h); if (p.k === "t") p.fs = n2(p.fs * k); delete p.rg; ed.rg = null; };
const put = (p) => { const i = ed.s.o.length; change((s) => { s.o.push(p); ed.sel = i; ed.tab = "a"; }); };
// a place for something new: the one that covers the least of what is there
const free = (w, h, want) => { const o = ed.s.o.filter((p) => !p.g && !(p.w > 97 && p.h > 97)), xs = [(100 - w) / 2, 2, 98 - w], ys = [want, (100 - h) / 2, 98 - h, 2, 26]; let best = null; ys.forEach((y, j) => xs.forEach((x, i) => { const hit = o.reduce((n, p) => n + Math.max(0, Math.min(x + w, p.x + p.w) - Math.max(x, p.x)) * Math.max(0, Math.min(y + h, p.y + p.h) - Math.max(y, p.y)) * (D.isWords(p) ? 1 : 0.4), 0) + i * 30 + j * 20; if (!best || hit < best.hit) best = { hit, x: n2(x), y: n2(y) }; })); return { x: best.x, y: best.y, w, h }; };
const some = (p, l, want) => put({ ...p, ...l.map(([w, h]) => free(w, h, want)).reduce((a, b) => { const hits = (q) => ed.s.o.some((x) => D.isWords(x) && q.x < x.x + x.w && q.x + q.w > x.x && q.y < x.y + x.h && q.y + q.h > x.y); return a && !hits(a) ? a : b; }, null) });   // the biggest size that covers no words
const STYLE = () => { const l = ed.s.o.filter((p) => D.isWords(p) && p.f), b = l[l.length - 1]; return b ? { f: b.f, wt: b.wt, c: copy(b.c), ...(b.sw ? { s: copy(b.s), sw: b.sw } : {}), ...(b.sh ? { sh: copy(b.sh) } : {}) } : { f: "Luckiest Guy", wt: 400, c: "#ffffff", s: "#000000", sw: 3, sh: [3, 8, 0, "#000000"] }; };
async function addPic(m) { const [w, h] = await sizeOf(m), k = Math.min(45 / 100 * W / w, 70 / 100 * H / h), pw = w * k / W * 100, ph = h * k / H * 100; put({ k: "i", m, x: n2(50 - pw / 2), y: n2(50 - ph / 2), w: n2(pw), h: n2(ph) }); }
async function addFiles(l) { for (const f of l) { C.toast("Adding the picture..."); try { const o = await upload(f); keep("pics", [o]); await addPic(o.m); C.toast("Added."); } catch (e) { C.toast("Not added. " + e.message); } } }
const setBack = (m) => change((s) => { s.bg = D.backOf(m); s.o = s.o.filter((p) => !p.g); ed.sel = -1; if (s.c === "joke") s.own = 1; });
const X = {
  undo: () => back(ed.hist, ed.fut), redo: () => back(ed.fut, ed.hist), none: () => pickOne(-1), leave: () => leave(), save: () => save(),
  play: () => { if (ed.playing) return draw(true); const v = view(), w = ed.s.c === "joke" ? (P.st.set.jd === undefined ? 3 : P.st.set.jd) * 1000 : 0; ed.playing = true; $("edOv").innerHTML = ""; $("edCv").innerHTML = D.draw({ ...v, id: "ed", o: v.o.map((p) => p.an && !p.an.x ? { ...p, an: { ...p.an, d: p.an.d + w } } : p) }, "move"); $("edPl").textContent = "Stop"; },
  words: () => D.need([{ o: [STYLE2()] }]).then(() => { const p = STYLE2(), f = D.fitInto(p, [20, 38, 60, 24], 1); put({ ...p, ...f }); const b = $("edT"); if (b) { b.focus(); b.select(); } }),
  pic: () => gallery("pics", "Add a picture or GIF", addPic), back: () => gallery("backs", "Backgrounds", setBack), swap: () => gallery("pics", "Use another picture", async (m) => { const [w, h] = await sizeOf(m); change((_, p) => { const pw = p.w / 100 * W, ph = p.h / 100 * H, k = Math.min(pw / w, ph / h), a = w * k / W * 100, b = h * k / H * 100; p.x = n2(p.x + (p.w - a) / 2); p.y = n2(p.y + p.h - b); p.w = n2(a); p.h = n2(b); p.m = m; delete p.cr; }); }),
  asback: () => { const p = cur(); setBack(p.m); change((s) => { s.o = s.o.filter((x) => JSON.stringify(x) !== JSON.stringify(p)); ed.sel = -1; }, { key: "asback" }); },
  time: () => some({ k: "t", t: "{time}", fs: 110, al: "c", va: "m", fit: 1, ...STYLE() }, [[80, 26], [60, 22], [44, 15]], 72), date: () => some({ k: "t", t: "{date}", fs: 100, al: "c", va: "m", fit: 1, ...STYLE() }, [[88, 22], [60, 18], [44, 13]], 4), count: () => some({ k: "t", t: "{days}\n{hms}", fs: 90, al: "c", va: "m", fit: 1, to: P.add(C.today(), 14) + "T14:35", ...STYLE() }, [[70, 46], [54, 38], [44, 28]], 30),
  del: () => change((s) => { s.o.splice(ed.sel, 1); ed.sel = -1; }), copy: () => { const p = copy(cur()); delete p.rg; p.x = n2(p.x + 3); p.y = n2(p.y + 4); put(p); }, flip: () => change((_, p) => { if (p.fh) delete p.fh; else p.fh = 1; }),
  front: () => change((s) => { s.o.push(s.o.splice(ed.sel, 1)[0]); ed.sel = s.o.length - 1; }), rear: () => change((s) => { const n = s.o.filter((p) => p.g).length, p = s.o.splice(ed.sel, 1)[0]; s.o.splice(Math.min(n, ed.sel), 0, p); ed.sel = Math.min(n, ed.sel); }), midx: () => change((_, p) => { p.x = n2(50 - p.w / 2); }), midy: () => change((_, p) => { p.y = n2(50 - p.h / 2); }),
  font: () => { const p = cur(); fonts(p.f, p.k === "r" ? "Per. 1 - 8:10" : p.t, (f) => D.need([{ o: [{ k: "w", f, wt: p.wt }] }]).then(() => change((_, q) => refont(q, { f })))); },
  allf: () => { const p = cur(); change((s) => s.o.forEach((q) => { if (D.isWords(q)) refont(q, { f: p.f, wt: p.wt }); })); C.toast("All the words have this font now."); }, alll: () => { const p = cur(); change((s) => s.o.forEach((q) => { if (D.isWords(q) && q !== p) { refont(q, { f: p.f, wt: p.wt }); q.c = copy(p.c); for (const k of ["s", "sw", "sh"]) if (p[k] === undefined) delete q[k]; else q[k] = copy(p[k]); } })); C.toast("All the words match now."); },
  nat: () => change((_, p) => { const n = D.nat(p); if (!n) return; const pw = p.w / 100 * W, ph = p.h / 100 * H, k = Math.min(pw / n.w, ph / n.h), w = n.w * k / W * 100, h = n.h * k / H * 100; p.x = n2(p.x + (p.w - w) / 2); p.y = n2(p.y + (p.h - h) / 2); p.w = n2(w); p.h = n2(h); delete p.rg; ed.rg = null; }),
  secu: () => change((s) => { delete s.sec; }), seco: () => change((s) => { s.sec = s.sec || P.st.set.secs || 12; }),
  orig: () => C.ask("Back to your original?", "<p>This slide goes back to how it was in your Google Slides. Your changes to it are gone when you click Save.</p>", [["Cancel", null, "alt"], ["Use the original", () => { const o = copy(P.lib.slides[ed.id]); delete o.id; change((s) => { for (const k in s) delete s[k]; Object.assign(s, o); ed.sel = -1; }); $("edN").value = ed.s.n; }]]),
  dupe: () => { const s = copy(ed.s), f = () => edit(id36(s.c[0]), { ...s, n: (s.n || "Slide") + " (copy)", old: undefined }, { done: ed && ed.done }); if (C.dirty()) { C.ask("Save your changes first?", "<p>You changed this slide. The copy has your changes either way.</p>", [["Don't save this one", f, "alt"], ["Save, then copy", () => { save(true); f(); }]]); } else f(); },
  kill: () => C.ask("Delete this slide?", "<p>" + E(ed.s.n) + " leaves your slides and the TV. You can bring it back later from + New slide.</p>", [["Cancel", null, "alt"], ["Delete it", () => { const id = ed.id; quit(); C.change("Deleted.", { ["s-" + id]: P.lib.slides[id] ? 0 : null, ...(P.lib.slides[id] ? {} : { set: { ...copy(P.st.set), bin: [{ id, s: copy(P.slide(id)) }, ...(P.st.set.bin || [])].slice(0, 12).map((x) => (delete x.s.id, x)) } }) }); C.back(); }]])
};
const STYLE2 = () => ({ k: "w", t: "NEW WORDS", ...STYLE() });
const refont = (p, o) => { if (p.k === "w" && !p.rg) { const a = D.nat(p); Object.assign(p, o); const b = D.nat(p); if (a && b) { const w = Math.min(98, p.w * lim(b.w / a.w, 0.6, 1.6)); p.x = n2(lim(p.x + (p.w - w) / 2, 0, 100 - w)); p.w = n2(w); } } else { Object.assign(p, o); if (p.rg) words(p, p.t); } ed.rg = null; };
$("ctvEd").addEventListener("click", (e) => {
  if (!ed) return; const t = e.target, at = (q) => t.closest(q); let x;
  if ((x = at("[data-e]"))) return X[x.dataset.e](); if ((x = at("[data-tab]"))) { ed.tab = x.dataset.tab; $("edP").scrollTop = 0; return panel(); } if ((x = at("[data-sel]"))) return pickOne(+x.dataset.sel, "a");
  if ((x = at("[data-ral]"))) return change((_, p) => { if (x.dataset.ral === "j") delete p.ju; else { p.ju = 0; p.al = x.dataset.ral; } });
  if ((x = at("[data-al]"))) return change((_, p) => { p.al = x.dataset.al; }); if ((x = at("[data-day]"))) return change((_, p) => { p.t = x.dataset.day; }); if ((x = at("[data-df]"))) return change((_, p) => { p.df = x.dataset.df; }); if ((x = at("[data-sz]"))) return change((_, p) => size(p, +x.dataset.sz), { key: "size", stay: 1 });
  if ((x = at("[data-ev]"))) return change((_, p) => { const tm = (p.to || "T14:35").slice(-5); p.to = x.dataset.ev === "1" ? tm : P.add(C.today(), 14) + "T" + tm; }); if ((x = at("[data-lay]"))) return change((_, p) => { p.t = x.dataset.lay === "2" ? "{days}\n{hms}" : "{left}"; });
  if ((x = at("[data-n]"))) { const k = x.dataset.n, v = +x.dataset.v; return change((s, p) => { if (k === "sec") s.sec = v; if (k === "and") p.an.d = v * 1000; if (k === "ant") p.an.t = v * 1000; }, { key: k }); }
  if ((x = at(".ed-col"))) { const k = x.dataset.key, p = cur(); colorAct(x, t, k === "sh" ? "" : p[k], (c) => change((_, q) => setCol(q, k, c))); }
});
function setCol(p, k, c) {
  if (k === "c") { if (c) p.c = c; else delete p.c; } if (k === "s") { if (c) { p.s = c; p.sw = p.sw || 3; } else { delete p.s; delete p.sw; } } if (k === "sh") { if (c) p.sh = [...(p.sh || [3, 8, 0]).slice(0, 3), c, ...(p.sh && p.sh[4] !== undefined ? [p.sh[4]] : [])]; else delete p.sh; }
}
$("ctvEd").addEventListener("input", (e) => {
  if (!ed) return; const t = e.target, k = t.dataset.g;
  if (t.id === "edN") { ed.s.n = t.value; return; } if (t.id === "edT") return change((_, p) => words(p, t.value), { key: "text", stay: 1 });
  if (t.id === "edQ" || t.id === "edA") { const r = roles(), i = r && r[t.id === "edQ" ? "q" : "a"]; if (i === null || i === undefined) return; return change((s) => { const p = s.o[i]; if (!p.rg) p.rg = [p.x, p.y, p.w, p.h]; if (p.k === "t") p.t = t.value; else words(p, t.value); }, { key: t.id, stay: 1 }); }
  if (k) { const v = +t.value; return change((_, p) => { if (/^cr/.test(k)) crop(p, +k[2], v); else if (/^sh/.test(k)) { p.sh = p.sh.slice(); p.sh[+k[2]] = v; if (p.sh[2] === null) p.sh[2] = 0; } else if (k === "r") { p.r = v; if (!v) delete p.r; } else if (k === "op") { p.op = v; if (v >= 1) delete p.op; } else p[k] = v; }, { key: k, stay: 1 }); }
  const c = t.closest(".ed-col"); if (c) { const q = c.dataset.key, p = cur(); colorIn(t, p[q], (v) => change((_, x) => setCol(x, q, v), { key: "col" + q, stay: 1 })); }
});
// cutting an edge off makes the box smaller too, so the rest of the picture stays as it was
function crop(p, i, v) { const c = (p.cr || [0, 0, 0, 0]).slice(), fw = p.w / (100 - c[0] - c[2]) * 100, fh = p.h / (100 - c[1] - c[3]) * 100, X0 = p.x - c[0] * fw / 100, Y0 = p.y - c[1] * fh / 100; c[i] = Math.min(v, 95 - c[(i + 2) % 4]); p.cr = c; p.x = n2(X0 + c[0] * fw / 100); p.y = n2(Y0 + c[1] * fh / 100); p.w = n2(fw * (100 - c[0] - c[2]) / 100); p.h = n2(fh * (100 - c[1] - c[3]) / 100); if (!c.some(Boolean)) delete p.cr; }
$("ctvEd").addEventListener("change", (e) => {
  if (!ed) return; const t = e.target;
  if (t.id === "edB") return change((_, p) => refont(p, { wt: t.checked ? Math.max(700, p.wt || 0) : 400 })); if (t.id === "edAn") return change((_, p) => { const a = p.an || { d: 0, t: 1000 }; if (!t.value) delete p.an; else if (t.value === "x") p.an = { i: "show", d: a.d || 5000, t: 1, x: 1 }; else p.an = { i: t.value, d: a.d || 0, t: t.value === "show" ? 1 : a.t > 1 ? a.t : 1000 }; });
  if (t.id === "edD" && t.value) return change((_, p) => { p.to = t.value + "T" + ((p.to || "").slice(11, 16) || "14:35"); }); if (t.id === "edH" && t.value) return change((_, p) => { p.to = /^\d\d:\d\d$/.test(p.to || "") ? t.value : ((p.to || "").slice(0, 10) || P.add(C.today(), 14)) + "T" + t.value; });
  if (t.closest(".ed-col") && (t.dataset.any !== undefined || t.dataset.stop !== undefined)) panel();
});

/* ---------------- saving a slide, leaving ---------------- */
const quit = () => { const d = $("ctvEd"); ed = null; C.toMain(); d.close(); d.innerHTML = ""; };
function save(stay) {
  const s = copy(ed.s), id = ed.id, made = ed.made && !P.st.s[id], done = ed.done; s.n = (s.n || "").replace(/\s+/g, " ").trim() || (s.o.filter((p) => p.t && !D.live(p.t)).map((p) => p.t.replace(/\s+/g, " ")).join(" ") || TITLE[s.c]).slice(0, 60); if (s.c === "joke") { const r = roles(); if (r && ed.made && made) s.n = (s.o[r.q].t + " / " + s.o[r.a].t).replace(/\s+/g, " "); }
  const o = P.lib.slides[id], same = o && JSON.stringify({ ...o, id: 0 }) === JSON.stringify({ ...s, id: 0 }); if (!stay) quit();
  C.change(made ? "Added to your slides." : "Saved. If it is on the TV now, it changes there too.", { ["s-" + id]: same ? null : s }); if (stay) return; if (done) done(id); else C.back(); if (made && !done && (s.c === "ann" || s.c === "unit" || s.c === "clock")) A.pick({ dataset: { c: s.c } });
}
const leave = () => { if (!C.dirty()) return quit(); C.ask("Save your changes?", "<p>" + (ed.made ? "This new slide is not saved yet." : "You changed this slide.") + "</p>", [["Keep editing", null, "alt"], ["Don't save", quit, "alt"], ["Save", () => save()]]); };
A.edit = (b) => edit(b.dataset.id);

/* ---------------- a new slide ---------------- */
const WT = { f: "Luckiest Guy", wt: 400, c: "#ffffff", s: "#000000", sw: 3, sh: [2.6, 9.7, 0, "#000000"] }, LV = { fs: 110, al: "c", va: "m", fit: 1 };
const fresh = {
  ann: { n: "Announcement", s: () => ({ n: "", c: "ann", bg: D.backOf(P.lib.backs[2]), o: [{ k: "w", t: "YOUR TITLE", ...WT, rgn: [6, 6, 88, 26] }, { k: "w", t: "What they need to know goes here", ...WT, sh: [2, 5, 0, "#000000"], rgn: [10, 40, 80, 48] }] }) },
  pic: { n: "A picture with a title", s: () => ({ n: "", c: "ann", bg: D.backOf(P.lib.backs[1]), o: [{ k: "w", t: "YOUR TITLE", ...WT, rgn: [40, 8, 56, 30] }, { k: "w", t: "More words", ...WT, rgn: [42, 46, 52, 40] }, { k: "i", m: P.lib.pics[1], x: 2, y: 12, w: 36, h: 80, nat: 1 }] }) },
  time: { n: "A clock", s: () => ({ n: "Clock", c: "clock", bg: D.backOf(P.lib.backs[3]), o: [{ k: "t", t: "{date}", x: 5, y: 8, w: 90, h: 30, ...LV, ...WT }, { k: "t", t: "{time}", x: 5, y: 46, w: 90, h: 38, ...LV, ...WT, fs: 130 }] }) },
  count: { n: "A countdown", s: () => ({ n: "Countdown", c: "clock", bg: D.backOf(P.lib.backs[0]), o: [{ k: "w", t: "COUNTDOWN", ...WT, rgn: [5, 4, 90, 20] }, { k: "w", t: "TO SOMETHING FUN", ...WT, rgn: [10, 25, 80, 15] }, { k: "t", t: "{days}\n{hms}", x: 12, y: 44, w: 76, h: 50, ...LV, ...WT, to: P.add(C.today(), 14) + "T14:35" }] }) },
  both: { n: "A countdown and a clock", s: () => ({ n: "Countdown and clock", c: "clock", bg: D.backOf(P.lib.backs[0]), o: [{ k: "w", t: "COUNTDOWN TO SOMETHING FUN", ...WT, rgn: [5, 4, 90, 14] }, { k: "t", t: "{days}\n{hms}", x: 12, y: 21, w: 76, h: 46, ...LV, ...WT, to: P.add(C.today(), 14) + "T14:35" }, { k: "t", t: "{time}", x: 20, y: 73, w: 60, h: 22, ...LV, ...WT }] }) },
  joke: { n: "A joke", s: () => ({ n: "", c: "joke", bg: D.backOf(P.lib.backs[0]), o: [{ k: "b", x: 0, y: 0, w: 100, h: 16.77, c: "#000000" }, { k: "w", t: "JOKE OF THE DAY", x: 4.28, y: 1.9, w: 91.44, h: 12.4, f: "Baloo", wt: 400, c: "#000000", s: "#fbeb27", sw: 3, sh: [2.6, 6, 0, "#ffffff"] }, { k: "i", m: P.lib.pics[0], x: 1, y: 56, w: 34, h: 43, nat: 1 }, { k: "w", t: "Type the joke at the side", ...WT, rgn: [6, 20, 88, 36] }, { k: "w", t: "And the answer", ...WT, rgn: [38, 62, 58, 32], an: { i: "right", d: 0, t: 5000 } }] }) },
  look: { n: "A schedule look", s: () => ({ n: "New look", c: "look", bg: D.backOf(P.lib.backs[1]), o: [{ k: "w", t: "{day}", x: 4, y: 2, w: 92, h: 11, ...WT, sh: undefined }, { k: "r", t: "", x: 3, y: 17, w: 62, h: 79, f: "Poppins", wt: 800, c: "#ffffff", s: "#000000", sw: 2.3, al: "l" }] }) },
  unit: { n: "A unit slide", s: () => ({ n: "", c: "unit", bg: D.backOf(P.lib.backs[1]), o: [{ k: "w", t: "UNIT NAME", ...WT, rgn: [6, 28, 88, 40] }] }) }
};
function settle(s) { s.o = s.o.map((p) => { const q = { ...p }; if (q.rgn) { Object.assign(q, D.fitInto(q, q.rgn) || { x: q.rgn[0], y: q.rgn[1], w: q.rgn[2], h: q.rgn[3] }); q.rg = q.rgn; delete q.rgn; } if (q.nat) { const m = D.media[q.m.slice(2)] || { w: 1, h: 1 }, k = Math.min(q.w / 100 * W / m.w, q.h / 100 * H / m.h), w = m.w * k / W * 100, h = m.h * k / H * 100; q.x = n2(q.x + (q.w - w) / 2); q.y = n2(q.y + q.h - h); q.w = n2(w); q.h = n2(h); delete q.nat; } for (const k in q) if (q[k] === undefined) delete q[k]; return q; }); return s; }
const start = (k, o) => { const s = fresh[k].s(); D.need([s]).then(() => { edit(id36(s.c[0]), settle(s), o); if (k === "joke") { const q = $("edQ"); if (q) { q.focus(); q.select(); } } }); };
let nt = "ann";
function make(keep) {
  const top = keep ? $("ctvDlg").scrollTop : 0, gone = Object.keys(P.st.s).filter((i) => P.st.s[i] === 0), bin = P.st.set.bin || []; const all = Object.keys(fresh).map((k) => [k, fresh[k].s()]);
  D.need(all.map((x) => x[1])).then(() => { C.open(C.head("New slide") + '<div class="ctv-pad"><h3>Start fresh</h3></div><div class="ctv-gal">' + all.map(([k, s]) => '<div class="ctv-gi"><button type="button" class="ctv-s" data-a="fresh" data-k="' + k + '" data-mv>' + C.pic(k === "look" ? C.sample(settle(s)) : settle(s)) + "</button><b>" + fresh[k].n + '</b></div>').join("") + '</div><div class="ctv-pad ctv-line"><h3>Or start with a copy of one of yours</h3><span class="ctv-tabs">' + Object.keys(C.KINDN).map((k) => '<button type="button" data-a="newtab" data-c="' + k + '" aria-pressed="' + (nt === k) + '">' + C.KINDN[k] + "</button>").join("") + "</span>" + (gone.length + bin.length ? '<button type="button" class="ctv-b alt" data-a="bring">Bring back ' + (gone.length + bin.length) + " you deleted</button>" : "") + '</div><div class="ctv-gal">' + P.list(nt).map((id) => '<div class="ctv-gi"><button type="button" class="ctv-s" data-a="copyof" data-id="' + id + '" data-mv aria-label="Copy ' + E(P.slide(id).n) + '">' + C.pic(nt === "look" ? C.sample(P.slide(id)) : P.slide(id)) + "</button><small>" + E(P.slide(id).n) + "</small></div>").join("") + "</div>", "wide", () => make(true)); $("ctvDlg").scrollTop = top; });
}
A.new = () => make(); A.newtab = (b) => { nt = b.dataset.c; make(true); }; A.fresh = (b) => { C.close(); start(b.dataset.k); }; A.newjoke = () => start("joke"); A.newlook = () => start("look");
A.copyof = (b) => { const s = copy(P.slide(b.dataset.id)); delete s.id; delete s.old; s.n = s.c === "joke" ? "" : (s.n || "") + " (copy)"; C.close(); edit(id36(s.c[0]), s); };
A.bring = () => { const l = {}, set = copy(P.st.set); for (const i in P.st.s) if (P.st.s[i] === 0) l["s-" + i] = null; for (const x of set.bin || []) l["s-" + x.id] = x.s; if (set.bin) { delete set.bin; l.set = set; } C.change("They are back.", l); make(true); };

/* ---------------- importing ---------------- */
let im = null, imN = 0;
function importer() { im = null; C.open(C.head("Import slides") + '<div class="ctv-pad ctv-imp"><section><h3>From Google Slides</h3><ol class="ctv-ol"><li>Paste the link of your slideshow: <input type="url" id="imU" placeholder="https://docs.google.com/presentation/..." aria-label="Google Slides link"></li><li><button type="button" class="btn" data-a="imget">Download it</button> Google makes a PowerPoint copy. Your slideshow does not change.</li><li>Drop that file here, or <button type="button" class="ctv-b alt" data-a="imfile">Choose the file</button></li></ol></section><section><h3>From a picture or GIF</h3><p>Each one becomes a slide that fills the screen.</p><button type="button" class="btn" data-a="impic">Choose pictures</button></section></div><p class="ctv-tip" id="imSay" role="status">A PowerPoint file (.pptx) works too. The words, pictures, moving GIFs and animations come over as pieces you can change.</p>', "wide imp"); }
const say = (t) => { const e = $("imSay"); if (e) e.textContent = t; };
A.import = importer; A.imfile = () => files(".pptx,application/vnd.openxmlformats-officedocument.presentationml.presentation", false, (l) => take(l[0]));
A.imget = () => { const m = /presentation\/d\/([\w-]{20,})/.exec($("imU").value); if (!m) return C.toast("Paste the link of the slideshow first."); window.open("https://docs.google.com/presentation/d/" + m[1] + "/export/pptx", "_blank", "noopener"); say("The download is in your Downloads folder when it is done. Then drop it here or click Choose the file."); };
A.impic = () => files("image/*", true, async (l) => { const got = [], list = {}; let bad = ""; for (const f of l) { say("Adding " + (got.length + 1) + " of " + l.length + "..."); try { const o = await upload(f); got.push(o); list["s-" + id36("a") + got.length] = { n: f.name.replace(/\.\w+$/, "").slice(0, 60), c: "ann", ...full(o) }; } catch (e) { bad = e.message; } } if (!got.length) return say("Not added. " + bad); keep("backs", got); C.change("Added to your announcements." + (bad ? " One was left out: " + bad : ""), list); A.pick({ dataset: { c: "ann" } }); });
// a picture fills the slide without being squashed: its edges are black when it has another shape
const full = (o) => { const r = o.w / o.h, R = 16 / 9; if (Math.abs(r / R - 1) < 0.02) return { bg: { m: o.m }, o: [] }; const w = r > R ? 100 : r / R * 100, h = r > R ? R / r * 100 : 100; return { bg: { c: "#000000" }, o: [{ k: "i", m: o.m, x: n2((100 - w) / 2), y: n2((100 - h) / 2), w: n2(w), h: n2(h) }] }; };
for (const t of ["dragover", "drop"]) $("ctvDlg").addEventListener(t, (e) => { if (!$("imSay") || !e.dataTransfer.types.includes("Files")) return; e.preventDefault(); if (t === "drop") take(e.dataTransfer.files[0]); });
async function take(file) {
  if (!file) return; if (/^image\//.test(file.type)) return C.toast("Use Choose pictures for that one."); if (!/\.pptx$/i.test(file.name)) return say("That is not a PowerPoint file (.pptx).");
  try {
    say("Opening " + file.name + "..."); const zip = await PS8Pptx.unzip(await file.arrayBuffer()), raw = await PS8Pptx.read(zip), pre = "imp" + (++imN) + "/", ms = new Set(); raw.forEach((s) => { if (s.bg.m) ms.add(s.bg.m); s.o.forEach((p) => p.m && ms.add(p.m)); });
    const blobs = {}, clear = {}, TY = { png: "image/png", jpg: "image/jpeg", jpeg: "image/jpeg", gif: "image/gif", webp: "image/webp", svg: "image/svg+xml", bmp: "image/bmp" }; let n = 0;
    for (const m of ms) { say("Reading the pictures: " + (++n) + " of " + ms.size); const b = await zip.bytes(m), e = m.split(".").pop().toLowerCase(); if (!b) continue; blobs[m] = new File([b], m.split("/").pop(), { type: TY[e] || "image/png" }); clear[m] = e !== "jpg" && e !== "jpeg" && await seeThrough(blobs[m]); D.kept[pre + m] = URL.createObjectURL(blobs[m]); }
    const missing = new Set(), l = raw.map((s, i) => { const t = PS8Pptx.tidy(s, (m) => !!clear[m], ""); if (t.bg.m) t.bg.m = pre + t.bg.m; t.o.forEach((p) => { if (p.m) p.m = pre + p.m; if (p.f && !D.fonts[p.f] && !["Impact", "Arial", "Helvetica", "Calibri", "Poppins ExtraBold", "Poppins Black", "Baloo 2"].includes(p.f)) missing.add(p.f); }); const w = t.o.filter((p) => p.t && !D.live(p.t)).map((p) => p.t.replace(/\s+/g, " ")).join(" "); t.n = (w || "Slide " + (i + 1)).slice(0, 60); t.c = /JOKE OF THE DAY/i.test(w) ? "joke" : t.o.some((p) => D.live(p.t)) ? "clock" : "ann"; return t; });
    im = { l, pre, blobs, on: new Set(), missing: [...missing] }; chooser();
  } catch (e) { say("That file could not be opened. " + (e && e.message ? e.message : "")); }
}
async function seeThrough(f) { try { const i = await asImage(f), c = document.createElement("canvas"); c.width = c.height = 48; const x = c.getContext("2d", { willReadFrequently: true }); x.drawImage(i, 0, 0, 48, 48); URL.revokeObjectURL(i.src); const d = x.getImageData(0, 0, 48, 48).data; for (let k = 3; k < d.length; k += 4) if (d[k] < 250) return true; return false; } catch (e) { return true; } }
function chooser() { const top = $("ctvDlg").scrollTop; C.open(C.head("Pick the slides to bring over", '<button type="button" class="ctv-b alt" data-a="imall">' + (im.on.size === im.l.length ? "None" : "All " + im.l.length) + '</button><button type="button" class="btn" data-a="imgo"' + (im.on.size ? "" : " disabled") + ">Add " + (im.on.size || "") + (im.on.size === 1 ? " slide" : " slides") + "</button>") + '<p class="ctv-tip" id="imSay" role="status">Click the slides you want. A schedule or a slide with a typed date stays as it is: the planner makes its own.' + (im.missing.length ? " These fonts are not on the site, so Poppins is used for them: " + E(im.missing.join(", ")) + "." : "") + '</p><div class="ctv-gal">' + im.l.map((s, i) => '<div class="ctv-gi"><button type="button" class="ctv-s" data-a="imtick" data-i="' + i + '" data-mv aria-pressed="' + im.on.has(i) + '" aria-label="Slide ' + (i + 1) + '">' + C.pic(s) + '</button><select data-imc="' + i + '" aria-label="Where slide ' + (i + 1) + ' goes">' + ["ann", "unit", "clock", "joke"].map((c) => '<option value="' + c + '"' + (s.c === c ? " selected" : "") + ">" + C.KINDN[c] + "</option>").join("") + "</select></div>").join("") + "</div>", "wide", null); $("ctvDlg").scrollTop = top; }
A.imtick = (b) => { const i = +b.dataset.i; if (im.on.has(i)) im.on.delete(i); else im.on.add(i); b.setAttribute("aria-pressed", im.on.has(i)); const g = $("ctvDlg").querySelector('[data-a="imgo"]'); g.disabled = !im.on.size; g.textContent = "Add " + (im.on.size || "") + (im.on.size === 1 ? " slide" : " slides"); };
A.imall = () => { if (im.on.size === im.l.length) im.on.clear(); else im.l.forEach((_, i) => im.on.add(i)); chooser(); };
$("ctvDlg").addEventListener("change", (e) => { if (e.target.dataset.imc !== undefined) im.l[e.target.dataset.imc].c = e.target.value; });
A.imgo = async (b) => {
  b.disabled = true; const mine = im, want = [...mine.on].sort((x, y) => x - y).map((i) => copy(mine.l[i])), ms = new Set(), got = {}, list = {}, left = []; want.forEach((s) => { if (s.bg.m) ms.add(s.bg.m); s.o.forEach((p) => p.m && ms.add(p.m)); }); let n = 0; const still = { ...(P.st.set.still || {}) }, size = { ...(P.st.set.size || {}) };
  for (const m of ms) { say("Saving the pictures: " + (++n) + " of " + ms.size + ". Keep this box open."); try { const o = await upload(mine.blobs[m.slice(mine.pre.length)]); got[m] = o.m; if (o.t) still[o.m] = o.t; size[o.m] = [o.w, o.h]; } catch (e) { if (e.status === 401) { say(""); C.toast("You are signed out. Sign in with the teacher password, then click Add again."); window.PS8Pass.teacherSignIn(); b.disabled = false; return; } left.push(e.message); } }
  want.forEach((s, i) => { if (s.bg.m) { if (got[s.bg.m]) s.bg.m = got[s.bg.m]; else s.bg = { c: "#123C5E" }; } s.o = s.o.filter((p) => !p.m || got[p.m]).map((p) => p.m ? { ...p, m: got[p.m] } : p); list["s-" + id36(s.c[0]) + i.toString(36)] = s; });
  list.set = { ...copy(P.st.set), still, size }; const c = want[0].c; C.change(want.length + (want.length === 1 ? " slide is" : " slides are") + " with your others now." + (left.length ? " " + left.length + " of the pictures did not come: " + left[0] : ""), list); im = null; if (c === "joke") C.close(); else A.pick({ dataset: { c } });
};
})();
