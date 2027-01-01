/* Class TV: reads a PowerPoint file (Google Slides: File > Download > Microsoft PowerPoint) into slides of pieces he can change (draw.js says what a
   piece is). Words, fonts, colors, outlines, shadows, gradients, cropped and turned pictures, backgrounds and animations come along.
   Used by Import slides on class-tv.html, and it read his six slideshows once (2027-01-01).
     PS8Pptx.read(zip) -> [{ n, hidden, bg, o, tx: 1 = has words }]     zip = { names: [...], text(name), bytes(name) }, from PS8Pptx.unzip(ArrayBuffer)
   A picture's m is its path in the file ("ppt/media/image1.gif"); whoever calls this keeps the picture and puts the address there.
   Google leaves the shadow of Word Art out of the PowerPoint file, so those come in without one. */
(function (root, make) { if (typeof module === "object" && module.exports) module.exports = make(); else root.PS8Pptx = make(); })(typeof self !== "undefined" ? self : this, function () {
"use strict";
/* ---------------- a small XML reader ---------------- */
const un = (s) => s.replace(/&lt;/g, "<").replace(/&gt;/g, ">").replace(/&quot;/g, '"').replace(/&apos;/g, "'").replace(/&#x([0-9a-f]+);/gi, (_, d) => String.fromCodePoint(parseInt(d, 16))).replace(/&#(\d+);/g, (_, d) => String.fromCodePoint(+d)).replace(/&amp;/g, "&");
function parse(x) {
  const top = { n: "#", a: {}, c: [] }, st = [top], re = /<(\/?)([\w:.-]+)((?:\s+[\w:.-]+\s*=\s*(?:"[^"]*"|'[^']*'))*)\s*(\/?)>|([^<]+)|<[?!][^>]*>/g; let m;
  while ((m = re.exec(x))) {
    const t = st[st.length - 1];
    if (m[5] !== undefined) { t.t = (t.t || "") + un(m[5]); continue; }
    if (!m[2]) continue;
    if (m[1]) { if (st.length > 1) st.pop(); continue; }
    const e = { n: m[2].replace(/^.*:/, ""), a: {}, c: [] };
    for (const q of m[3].matchAll(/([\w:.-]+)\s*=\s*(?:"([^"]*)"|'([^']*)')/g)) e.a[q[1]] = un(q[2] === undefined ? q[3] : q[2]);
    t.c.push(e); if (!m[4]) st.push(e);
  }
  return top.c[0] || top;
}
const at = (e, p) => { for (const k of p.split("/")) { if (!e) return null; e = e.c.find((x) => x.n === k); } return e || null; };
const all = (e, k, o = []) => { if (e) for (const x of e.c) { if (x.n === k) o.push(x); all(x, k, o); } return o; };

/* ---------------- a zip file ---------------- */
async function unzip(buf) {
  const v = new DataView(buf), u = new Uint8Array(buf), dec = new TextDecoder(); let e = buf.byteLength - 22;
  while (e >= 0 && v.getUint32(e, true) !== 0x06054b50) e--;
  if (e < 0) throw new Error("That is not a PowerPoint file.");
  let p = v.getUint32(e + 16, true); const n = v.getUint16(e + 10, true), list = {};
  for (let i = 0; i < n && v.getUint32(p, true) === 0x02014b50; i++) {
    const nl = v.getUint16(p + 28, true), xl = v.getUint16(p + 30, true), cl = v.getUint16(p + 32, true);
    list[dec.decode(u.subarray(p + 46, p + 46 + nl))] = { how: v.getUint16(p + 10, true), size: v.getUint32(p + 20, true), at: v.getUint32(p + 42, true) };
    p += 46 + nl + xl + cl;
  }
  const bytes = async (name) => {
    const f = list[name]; if (!f) return null;
    const s = f.at + 30 + v.getUint16(f.at + 26, true) + v.getUint16(f.at + 28, true), raw = u.subarray(s, s + f.size);
    if (!f.how) return raw;
    return new Uint8Array(await new Response(new Blob([raw]).stream().pipeThrough(new DecompressionStream("deflate-raw"))).arrayBuffer());
  };
  return { names: Object.keys(list), bytes, text: async (name) => { const b = await bytes(name); return b ? dec.decode(b) : ""; } };
}

/* ---------------- colors ---------------- */
const BASIC = { dk1: "#000000", lt1: "#ffffff", dk2: "#595959", lt2: "#eeeeee" }, NAMED = { black: "#000000", white: "#ffffff", red: "#ff0000", blue: "#0000ff", green: "#008000", yellow: "#ffff00" };
function color(e, th) {   // solidFill / gs: { c, a }
  const k = e && e.c.find((x) => /Clr$/.test(x.n)); if (!k) return null;
  let c = k.n === "srgbClr" ? "#" + k.a.val.toLowerCase() : k.n === "schemeClr" ? th[{ tx1: "dk1", bg1: "lt1", tx2: "dk2", bg2: "lt2" }[k.a.val] || k.a.val] || BASIC[k.a.val] || "#000000" : k.n === "sysClr" ? "#" + (k.a.lastClr || "000000") : NAMED[k.a.val] || "#000000";
  const mod = at(k, "lumMod"), off = at(k, "lumOff"), al = at(k, "alpha");
  if (mod || off) { const m = mod ? mod.a.val / 1e5 : 1, o = off ? off.a.val / 1e5 * 255 : 0; c = "#" + [1, 3, 5].map((i) => Math.max(0, Math.min(255, Math.round(parseInt(c.slice(i, i + 2), 16) * m + o))).toString(16).padStart(2, "0")).join(""); }
  return { c, a: al ? al.a.val / 1e5 : 1 };
}
function fill(e, th) {   // the fill inside spPr, rPr or ln: a color, a gradient, or null for none
  if (!e) return undefined;
  for (const x of e.c) {
    if (x.n === "noFill") return null;
    if (x.n === "solidFill") return color(x, th);
    if (x.n === "gradFill") {
      const l = at(x, "lin"), g = all(x, "gs").map((s) => [Math.round(s.a.pos / 1000), (color(s, th) || { c: "#000000" }).c]).sort((a, b) => a[0] - b[0]);
      return g.length ? { c: { a: l ? Math.round(l.a.ang / 60000) : 0, g }, a: 1 } : null;
    }
  }
  return undefined;
}
function shadow(e) {
  const s = all(e, "outerShdw")[0]; if (!s) return null;
  const k = color(s, {}) || { c: "#000000", a: 1 }, dist = (s.a.dist || 0) / 9525, dir = (s.a.dir || 0) / 60000 * Math.PI / 180;
  return [Math.round(dist * Math.cos(dir) * 100) / 100, Math.round(dist * Math.sin(dir) * 100) / 100, Math.round((s.a.blurRad || 0) / 9525 / 2 * 10) / 10, k.c, k.a];
}

/* ---------------- reading ---------------- */
const R = (v, d = 1000) => Math.round(v * d) / d;
async function read(zip, only) {
  const rels = async (f) => { const t = await zip.text(f.replace(/([^/]+)$/, "_rels/$1.rels")), o = {}; if (t) for (const r of parse(t).c) o[r.a.Id] = { type: (r.a.Type || "").replace(/.*\//, ""), to: r.a.TargetMode === "External" ? r.a.Target : f.replace(/[^/]+$/, "").split("/").concat(r.a.Target.split("/")).reduce((a, x) => (x === ".." ? a.slice(0, -1) : x && x !== "." ? a.concat(x) : a), []).join("/") }; return o; };
  const pres = parse(await zip.text("ppt/presentation.xml")), prel = await rels("ppt/presentation.xml"), size = at(pres, "sldSz"), SW = size ? +size.a.cx : 9144000, SH = size ? +size.a.cy : 5143500;
  const files = all(at(pres, "sldIdLst"), "sldId").map((s) => prel[s.a["r:id"]]).filter(Boolean).map((r) => r.to);
  const cache = {}, part = async (f) => { if (!cache[f]) { const x = parse(await zip.text(f)), r = await rels(f); cache[f] = { x, r }; } return cache[f]; };
  const out = [];
  for (let n = 0; n < files.length; n++) {
    if (only && !only(n)) { out.push(null); continue; }
    const { x: S, r: srel } = await part(files[n]);
    const lf = Object.values(srel).find((r) => r.type === "slideLayout"), L = lf ? await part(lf.to) : null, mf = L && Object.values(L.r).find((r) => r.type === "slideMaster"), M = mf ? await part(mf.to) : null, tf = M && Object.values(M.r).find((r) => r.type === "theme"), T = tf ? await part(tf.to) : null;
    const th = {}; if (T) for (const c of (all(T.x, "clrScheme")[0] || { c: [] }).c) { const k = color(c, {}); if (k) th[c.n] = k.c; }
    const ph = (sp) => { const p = all(at(sp, "nvSpPr") || at(sp, "nvPicPr"), "ph")[0]; return p ? p.a : null; };
    const like = (a) => { const o = []; for (const q of [L, M]) if (q && a) { const t = (v) => ({ ctrTitle: "title", subTitle: "body" }[v] || v || "body"), c = all(at(q.x, "cSld/spTree"), "sp"); const hit = c.find((s) => { const b = ph(s); return b && (q === L && a.idx !== undefined ? b.idx === a.idx : t(b.type) === t(a.type)); }) || c.find((s) => { const b = ph(s); return b && t(b.type) === t(a.type); }); if (hit) o.push(hit); } return o; };
    const sl = { n: "", hidden: S.a.show === "0", bg: {}, o: [], file: files[n] }, ids = {};
    // the background, or the layout's, or the master's
    for (const q of [{ x: S, r: srel }, L, M]) {
      const b = q && at(q.x, "cSld/bg"); if (!b) continue;
      const pr = at(b, "bgPr"), bl = pr && at(pr, "blipFill");
      if (bl) { const im = at(bl, "blip"), cut = at(bl, "srcRect"); sl.bg = { m: (q.r[im && im.a["r:embed"]] || {}).to }; if (cut && Object.keys(cut.a).length) sl.bg.cr = ["l", "t", "r", "b"].map((k) => R((cut.a[k] || 0) / 1000)); }
      else { const c = pr ? fill(pr, th) : color(at(b, "bgRef"), th); if (c) sl.bg = { c: c.c }; }
      break;
    }
    const walk = (e, g) => {
      if (e.n === "grpSp") {
        const q = at(e, "grpSpPr/xfrm"), o = q && at(q, "off"), x = q && at(q, "ext"), co = q && at(q, "chOff"), cx = q && at(q, "chExt");
        const k = q && cx && +cx.a.cx && +cx.a.cy ? { sx: x.a.cx / cx.a.cx * g.sx, sy: x.a.cy / cx.a.cy * g.sy } : { sx: g.sx, sy: g.sy };
        const h = q ? { ...k, x: g.x + (o.a.x - 0) * g.sx - co.a.x * k.sx, y: g.y + (o.a.y - 0) * g.sy - co.a.y * k.sy } : g;
        const from = sl.o.length; e.c.forEach((c) => walk(c, h)); const id = at(e, "nvGrpSpPr/cNvPr"); if (id) ids[id.a.id] = sl.o.slice(from); return;
      }
      if (e.n !== "sp" && e.n !== "pic" && e.n !== "cxnSp") return;
      const pr = at(e, "spPr") || { c: [], a: {} }, a = ph(e), up = like(a), xf = at(pr, "xfrm") || up.map((u) => at(u, "spPr/xfrm")).find(Boolean); if (!xf) return;
      const o = at(xf, "off").a, x = at(xf, "ext").a, box = { x: R((g.x + o.x * g.sx) / SW * 100), y: R((g.y + o.y * g.sy) / SH * 100), w: R(x.cx * g.sx / SW * 100), h: R(x.cy * g.sy / SH * 100) };
      if (xf.a.rot && +xf.a.rot % 21600000) box.r = R(xf.a.rot / 60000, 10); if (xf.a.flipH === "1") box.fh = 1; if (xf.a.flipV === "1") box.fv = 1;
      const mine = [], add = (p) => { sl.o.push(p); mine.push(p); }, sh = shadow(pr), cust = at(pr, "custGeom/pathLst/path"), geom = cust ? "custom" : (at(pr, "prstGeom") || { a: {} }).a.prst;
      const corners = cust ? cust.c.filter((q) => q.c.length).map((q) => { const t = all(q, "pt").pop().a; return [R(t.x / (cust.a.w || 1) * 100, 10), R(t.y / (cust.a.h || 1) * 100, 10)]; }) : { flowChartInputOutput: [[20, 0], [100, 0], [80, 100], [0, 100]], parallelogram: [[25, 0], [100, 0], [75, 100], [0, 100]], triangle: [[50, 0], [100, 100], [0, 100]], diamond: [[50, 0], [100, 50], [50, 100], [0, 50]] }[geom];
      if (e.n === "pic") {
        const bl = at(e, "blipFill"), im = bl && at(bl, "blip"), cut = bl && at(bl, "srcRect"), am = im && at(im, "alphaModFix"), to = im && (srel[im.a["r:embed"]] || {}).to; if (!to) return;
        const p = { k: "i", m: to, ...box }; if (cut) { const c = ["l", "t", "r", "b"].map((k) => R((cut.a[k] || 0) / 1000)); if (c.some(Boolean)) p.cr = c; } if (am && am.a.amt) p.op = R(am.a.amt / 1e5, 100); if (sh) p.sh = sh;
        const ln = at(pr, "ln"), lc = ln && fill(ln, th); if (lc) { p.bo = [lc.c, R((ln.a.w || 9525) / 12700, 10)]; }
        add(p);
      } else if (e.n === "cxnSp") {
        const ln = at(pr, "ln"), c = ln && fill(ln, th); if (c) { const tip = (k) => { const q = at(ln, k); return q && q.a.type && q.a.type !== "none" ? 1 : 0; }, l = { k: "l", ...box, c: c.c, sw: R((ln.a.w || 9525) / 12700, 10) }; if (tip("headEnd")) l.a1 = 1; if (tip("tailEnd")) l.a2 = 1; add(l); }
      } else {
        const tb = at(e, "txBody"), warp = tb && at(tb, "bodyPr/prstTxWarp"), ps = tb ? tb.c.filter((c) => c.n === "p") : [];
        const runs = [], lines = ps.map((p) => p.c.map((c) => { if (c.n === "r" || c.n === "fld") { const t = (at(c, "t") || {}).t || ""; if (t) runs.push(at(c, "rPr") || { a: {}, c: [] }); return t; } return c.n === "br" ? "\n" : ""; }).join(""));
        const text = lines.join("\n").replace(/\u000b/g, "\n").replace(/^\n+|\s+$/g, ""), ln = at(pr, "ln"), f = fill(pr, th) || null, lc = ln ? fill(ln, th) : null;
        if (!warp && (f || lc) && geom) { const b = { k: "b", ...box }; if (f) b.c = f.c; if (f && f.a < 1) b.op = f.a; if (lc) { b.s = lc.c; b.sw = R((ln.a.w || 9525) / 12700, 10); } if (geom === "ellipse") b.el = 1; if (corners) b.pg = corners; if (sh && !text) b.sh = sh; add(b); }
        if (text) {
          // what the letters look like: the run, then what the layout says for this kind of box
          const lst = up.map((u) => at(u, "txBody/lstStyle/lvl1pPr/defRPr")).filter(Boolean), from = [runs[0], ...lst].filter(Boolean), get = (fn) => { for (const q of from) { const v = fn(q); if (v !== undefined && v !== null) return v; } };
          let face = get((q) => (at(q, "latin") || { a: {} }).a.typeface) || "Arial", wt = 0; const fm = /^(.*?);(\d+)$/.exec(face); if (fm) { face = fm[1]; wt = +fm[2]; } if (/^\+/.test(face)) face = "Arial";
          const bold = get((q) => q.a.b) === "1", c = (() => { for (const q of from) { const v = fill(q, th); if (v !== undefined) return v; } })(), rl = runs[0] && at(runs[0], "ln"), os = rl && fill(rl, th);
          const p = { k: warp ? "w" : "t", t: text, ...box, f: face, wt: wt || (bold ? 700 : 400), c: c ? c.c : c === null ? "" : "#000000" };
          if (c && c.a < 1) p.op = c.a;
          if (os) { p.s = os.c; p.sw = R((rl.a.w || 9525) / 12700, 10); }
          if (!warp) {
            const bp = [at(tb, "bodyPr"), ...up.map((u) => at(u, "txBody/bodyPr"))].filter(Boolean), anc = (bp.find((q) => q.a.anchor) || { a: {} }).a.anchor, p1 = ps.find((q) => q.c.some((z) => z.n === "r")), al = (p1 && at(p1, "pPr") || { a: {} }).a.algn || (up.map((u) => at(u, "txBody/lstStyle/lvl1pPr")).find((q) => q && q.a.algn) || { a: {} }).a.algn;
            p.fs = (get((q) => q.a.sz) || 1400) / 100; p.al = al === "ctr" ? "c" : al === "r" ? "r" : "l"; p.va = anc === "ctr" ? "m" : anc === "b" ? "b" : "t";
            const sp = p1 && at(p1, "pPr/lnSpc/spcPct"); if (sp) p.lh = R(sp.a.val / 1e5, 100) * 1; else p.lh = 1;
          }
          if (sh) p.sh = sh;
          add(p); sl.tx = 1;
        }
      }
      const id = e.c[0] && at(e.c[0], "cNvPr"); if (id && mine.length) ids[id.a.id] = mine;
    };
    const tree = at(S, "cSld/spTree"); if (tree) tree.c.forEach((e) => walk(e, { x: 0, y: 0, sx: 1, sy: 1 }));
    timing(S, ids);
    out.push(sl);
  }
  return out;
}
// The animations, one after another as in the slideshow: each starts with the one before it, or after it has ended
const SIDE = { 1: "down", 2: "right", 4: "up", 8: "left" };
function timing(S, ids) {
  let start = 0, end = 0;
  for (const c of all(at(S, "timing"), "cTn")) {
    if (!c.a.presetID) continue;
    const t = all(c, "spTgt")[0], who = t && ids[t.a.spid]; if (!who) continue;
    const dur = Math.max(1, ...all(c, "cTn").map((q) => (/^\d+$/.test(q.a.dur || "") ? +q.a.dur : 0))), wait = all(at(c, "stCondLst"), "cond").map((q) => +q.a.delay || 0)[0] || 0;
    if (c.a.nodeType !== "withEffect") start = end; const d = start + wait; end = Math.max(end, d + dur);
    const i = { 1: "show", 2: SIDE[c.a.presetSubtype] || "right", 10: "fade", 23: "pop", 53: "pop" }[c.a.presetID] || "fade";
    who.forEach((p) => { const a = { i, d, t: dur, ...(c.a.presetClass === "exit" ? { x: 1 } : {}) }; if (!p.an) p.an = a; else if (a.x && !p.an.x) p.an2 = a; });
  }
}
/* Ready for the TV: a picture that covers the slide becomes its background, and the words of the "Slides Timer" extension become real ones
   (<<time>>, <<date>>, <<55:30:00>>; two copies on top of each other for a shadow become one with a shadow). alpha(m) = is it see-through? */
function tidy(s, alpha, to) {
  let i = -1; s.o.forEach((p, k) => { if (p.k === "i" && !p.r && !p.fh && !p.an && !(p.op < 1) && p.x <= 1.5 && p.y <= 1.5 && p.x + p.w >= 98.5 && p.y + p.h >= 98.5 && !alpha(p.m) && s.o.slice(0, k).every((q) => q.k === "i" || q.k === "b")) i = k; });
  if (i >= 0) { const p = s.o[i]; s.bg = { m: p.m, ...(p.cr ? { cr: p.cr } : {}), b: [p.x, p.y, p.w, p.h] }; s.o = s.o.slice(i + 1); }
  if (!s.bg.m && !s.bg.c) s.bg.c = "#ffffff";
  const L = (p) => p.k === "t" && /^<<.*>>$/.test(p.t.trim());
  s.o = s.o.filter((p, k) => { if (!L(p)) return true; const up = s.o.find((q, j) => j > k && L(q) && q.t === p.t); if (!up) return true; up.sh = [R((p.x - up.x) * 9.6, 100), R((p.y - up.y) * 5.4, 100), 0, typeof p.c === "string" ? p.c : "#000000"]; return false; });
  s.o.forEach((p) => { if (!L(p)) return; const c = p.x + p.w / 2, half = Math.max(5, Math.min(c - 0.8, 99.2 - c)); p.x = R(c - half, 100); p.w = R(half * 2, 100); p.fit = 1; p.al = "c"; p.va = "m"; p.t = /date/i.test(p.t) ? "{date}" : /time/i.test(p.t) ? "{time}" : "{days}\n{hms}"; if (/hms/.test(p.t)) p.to = to || ""; });
  s.o.forEach((p, k) => { if (p.k === "i" && !alpha(p.m) && p.w * p.h >= 4200 && !s.o.slice(0, k).some((q) => q.k === "w" || q.k === "t")) p.g = 1; if (p.k === "w") p.t = p.t.split("\n").map((l) => l.trim()).join("\n"); if (p.lh === 1) delete p.lh; delete p.an2; });
  return s;
}
return { read, unzip, tidy, parse, at, all };
});
