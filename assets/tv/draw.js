/* Class TV: how a slide is drawn (Donny, 2027-01-01). Used by the planner (class-tv.html), the TV itself (tv.html) and the importer.

   A slide = { id, n: name, c: kind ("ann" "unit" "clock" "joke"), bg: { c: color or gradient, m: picture, cr: cut off, b: [x y w h] when it is not the slide's own box, fh: flipped }, o: [pieces], sec: seconds on the TV }
   Every piece has x y w h (percent of the slide), and may have r (turned, degrees), fh fv (flipped), op (see-through, 0 to 1), an (animation).
     k "w"  words stretched to fill their box, like Google's Word Art
     k "t"  words at a set size: fs (points, on a slide 720 points wide), al (l c r), va (t m b), fit 1 = smaller when they would not fit the box
     k "r"  the rows of a schedule: one line under the other, all the same height, and every one from the left edge to the right edge (Donny, 2027-01-01);
            ju 0 = all the same stretch instead, lined up by al; gap (of a row's height)
     k "i"  a picture: m, cr [left top right bottom] cut off, percent
     k "b"  a box or a circle (el) or a shape (pg, its corners in percent): c, s, sw
     k "l"  a line from the top left corner of its box to the bottom right one: c, sw, a1 a2 = an arrow at its start, at its end
   Words: t (lines split by \n; {time} {date} {left} are live), f font, wt weight, c color, s outline color, sw outline width (points),
     sh [across, down, blur, color, strength] shadow, to = when {left} counts down to (2027-04-09T14:35)
   A color is "#rrggbb" or { a: angle, g: [[place 0 to 100, "#rrggbb"], ...] }.
   A picture (m) is "h:<name>" from assets/tv/m (the list is PS8TV.media), or an address on this site.
   an = { i: "fade" "right" "left" "up" "down" "pop" "show", d: starts after (ms), t: takes (ms), x: 1 = goes away instead of coming on }

   Letters are drawn as shapes from the font files (opentype.js), so they look the same on every computer, and the outline keeps its
   thickness when words are stretched. Two lines or more: Google spaces the lines 1.198 apart with .96 over the first one,
   whatever the font (measured 2027-01-01 against his slides), so this does too. */
(function (root, make) { if (typeof module === "object" && module.exports) module.exports = make(); else root.PS8Draw = make(); })(typeof self !== "undefined" ? self : this, function () {
"use strict";
const W = 960, H = 540, PT = W / 720, PITCH = 1.198, TOP = 0.96;
const esc = (s) => String(s).replace(/[&<>"']/g, (c) => "&#" + c.charCodeAt(0) + ";");
const n2 = (v) => Math.round(v * 100) / 100;
const D = { media: {}, fonts: {}, base: "/assets/tv/", W, H };
let uid = 0;

/* ---------------- fonts ---------------- */
// D.fonts = { "Luckiest Guy": { "400": "luckiest-guy-400" }, ... }; ALIAS = the names Google Slides uses for the same thing
const ALIAS = { "Impact": ["Anton", 400], "Arial": ["Arimo", 0], "Poppins ExtraBold": ["Poppins", 800], "Poppins Black": ["Poppins", 900], "Baloo 2": ["Baloo", 400], "Helvetica": ["Arimo", 0], "Calibri": ["Arimo", 0] };
const loaded = {}, waiting = {};
D.pick = function (f, wt) {   // the file for a font and a weight: the nearest weight there is
  const a = ALIAS[f]; if (a) { f = a[0]; wt = a[1] || wt; }
  const set = D.fonts[f] || D.fonts.Poppins; if (!set) return null;
  const k = Object.keys(set).sort((p, q) => Math.abs(p - (wt || 400)) - Math.abs(q - (wt || 400)))[0];
  return set[k];
};
D.addFont = (id, font) => { loaded[id] = font; };
D.font = (f, wt) => loaded[D.pick(f, wt)] || null;
// loads the font files these slides need; true when something new came in
D.need = function (slides) {
  const ids = new Set();
  for (const s of slides) for (const p of (s && s.o) || []) if (isW(p)) { const id = D.pick(p.f, p.wt); if (id && !loaded[id]) ids.add(id); }
  if (!ids.size) return Promise.resolve(false);
  return Promise.all([...ids].map((id) => waiting[id] = waiting[id] || fetch(D.base + "fonts/" + id + ".ttf").then((r) => { if (!r.ok) throw new Error(r.status); return r.arrayBuffer(); })
    .then((b) => { loaded[id] = opentype.parse(b); }).catch(() => { delete waiting[id]; }))).then(() => true);
};

/* ---------------- live words ---------------- */
const two = (n) => String(n).padStart(2, "0");
D.live = (t) => /\{(time|date|left|days|hms)\}/.test(t || "");
const WD = ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"];
D.date = (d, how) => how === "s" ? (d.getMonth() + 1) + "/" + d.getDate() + "/" + d.getFullYear() : how === "l" ? d.toLocaleDateString("en-US", { weekday: "long", month: "long", day: "numeric" }) : d.toLocaleDateString("en-US", { weekday: "short", month: "short", day: "numeric" });
D.until = function (p, d) {   // when a countdown ends: a date and a time, or only a time ("09:55", every day)
  if (!p.to) return null; const m = /^(\d\d):(\d\d)$/.exec(p.to); if (m) return new Date(d.getFullYear(), d.getMonth(), d.getDate(), +m[1], +m[2]);
  const t = new Date(p.to); return isNaN(t) ? null : t;
};
// {time} {date} (df: "s" 12/17/2026, "m" Thu, Dec 17, "l" Thursday, December 17) {left} = {days} {hms}, until p.to
D.fill = function (p, now, size) {   // size: the widest it gets, so the words never change size while they tick
  let t = p.t || ""; if (!D.live(t)) return t;
  const d = now || new Date();
  t = t.replace(/\{time\}/g, () => size ? "12:58:58 PM" : d.toLocaleTimeString("en-US", { hour: "numeric", minute: "2-digit", second: "2-digit" })).replace(/\{date\}/g, () => D.date(d, p.df));
  if (/\{(left|days|hms)\}/.test(t)) {
    const to = D.until(p, d); let s = to ? Math.max(0, Math.ceil((to - d) / 1000)) : 0; const n = Math.floor(s / 86400); s %= 86400;
    const h = Math.floor(s / 3600), days = n ? n + (n === 1 ? " DAY" : " DAYS") : "", hms = (n || h ? (n ? two(h) : h) + ":" : "") + two(Math.floor(s / 60) % 60) + ":" + two(s % 60);
    t = t.replace(/\{left\}/g, (days ? days + " " : "") + hms).replace(/\{days\}/g, days).replace(/\{hms\}/g, hms).split("\n").filter((l) => l.trim()).join("\n");
  }
  return t;
};
// The schedule of one day on a look: {day} "Monday, 12/14" ({DAY} in capitals), and the rows ("r") get that day's lines
D.forDay = function (look, iso, rows, id) {
  const d = new Date(iso + "T12:00"), day = WD[d.getDay()] + ", " + (d.getMonth() + 1) + "/" + d.getDate();
  return { ...look, id: id || look.id, o: look.o.map((p) => p.k === "r" ? { ...p, t: rows.join("\n") } : p.t && /\{day\}/i.test(p.t) ? { ...p, t: p.t.replace(/\{day\}/g, day).replace(/\{DAY\}/g, day.toUpperCase()) } : p) };
};
const isW = (p) => p.k === "w" || p.k === "t" || p.k === "r";
D.isWords = isW;

/* ---------------- letters as shapes ---------------- */
// Bold in a font that has no bold: Google makes the letters thicker by 1/32 of their size (FreeType's rule), so this does the same
const THICK = new Map();
function thick(g, e, id) {
  const key = id + "|" + g.index; let r = THICK.get(key); if (r) return r;
  const src = g.path.commands, out = src.map((c) => ({ ...c })), rings = []; let ring = null;
  out.forEach((c) => {
    if (c.type === "M") rings.push(ring = []);
    if (c.type === "Z" || !ring) return;
    if (c.x1 !== undefined) ring.push({ c, x: "x1", y: "y1", px: c.x1, py: c.y1 });
    if (c.x2 !== undefined) ring.push({ c, x: "x2", y: "y2", px: c.x2, py: c.y2 });
    ring.push({ c, x: "x", y: "y", px: c.x, py: c.y });
  });
  let area = 0; for (const q of rings) q.forEach((p, i) => { const n = q[(i + 1) % q.length]; area += p.px * n.py - n.px * p.py; });
  const tt = area < 0, h = e / 2;   // which way round the outside goes
  for (const q of rings) {
    const un = []; q.forEach((p) => { const l = un[un.length - 1]; if (l && l[0].px === p.px && l[0].py === p.py) l.push(p); else un.push([p]); });
    if (un.length > 1 && un[0][0].px === un[un.length - 1][0].px && un[0][0].py === un[un.length - 1][0].py) un[0].push(...un.pop());
    const n = un.length, mv = un.map((g0, i) => {
      const p = g0[0], a = un[(i + n - 1) % n][0], b = un[(i + 1) % n][0]; let ix = p.px - a.px, iy = p.py - a.py, ox = b.px - p.px, oy = b.py - p.py; const li = Math.hypot(ix, iy) || 1, lo = Math.hypot(ox, oy) || 1;
      ix /= li; iy /= li; ox /= lo; oy /= lo; let d = ix * ox + iy * oy, sx = 0, sy = 0;
      if (d > -0.9375) { d += 1; sx = iy + oy; sy = ix + ox; let k = ox * iy - oy * ix; if (tt) { sx = -sx; k = -k; } else sy = -sy; const l = Math.min(li, lo), m = h * k <= l * d ? h / d : l / k; sx *= m; sy *= m; }
      return [h + sx, h + sy];
    });
    un.forEach((g0, i) => g0.forEach((p) => { p.c[p.x] = p.px + mv[i][0]; p.c[p.y] = p.py + mv[i][1]; }));
  }
  let x1 = 1e9, x2 = -1e9, y1 = 1e9, y2 = -1e9; const b = g.getBoundingBox(); x1 = b.x1; y1 = b.y1; x2 = b.x2 + e; y2 = b.y2 + e;
  r = { P: out, b: { x1, y1, x2, y2 } }; if (THICK.size > 4000) THICK.clear(); THICK.set(key, r); return r;
}
D.faux = (p) => { const id = D.pick(p.f, p.wt); return !!id && p.wt >= 600 && +(/(\d+)$/.exec(id) || [0, 400])[1] < 600; };
// One line: its shapes at 1 unit per font unit, and the ink around them. mono = every digit as wide as the widest (a ticking clock must not shake).
const LINES = new Map(), em0 = (f) => f.unitsPerEm || 1000;
function line(font, id, text, mono, bold) {
  const key = id + (mono ? "|m" : "|") + (bold ? "b|" : "|") + text, e = bold ? (font.unitsPerEm || 1000) / 32 : 0; let r = LINES.get(key); if (r) return r;
  const cps = Array.from(text), odd = cps.some((c) => !font.charToGlyphIndex(c)), un = em0(font), em = [];
  const gs = odd ? cps.filter((c) => c !== "\ufe0f" && c !== "\u200d").map((c) => (font.charToGlyphIndex(c) ? font.charToGlyph(c) : { emoji: c, advanceWidth: un * 1.25 })) : font.stringToGlyphs(text); let x = 0, x1 = 1e9, x2 = -1e9, y1 = 1e9, y2 = -1e9; const cmd = [];
  const dig = mono ? Math.max(...[..."0123456789"].map((c) => font.charToGlyph(c).advanceWidth || 0)) : 0;
  gs.forEach((g, i) => {
    const isD = mono && g.unicode >= 48 && g.unicode <= 57, adv = (isD ? dig : g.advanceWidth || 0) + e, shift = isD ? (dig - (g.advanceWidth || 0)) / 2 : 0;
    if (g.emoji) { em.push([g.emoji, x]); x1 = Math.min(x1, x); x2 = Math.max(x2, x + un * 1.2); y1 = Math.min(y1, -un * 0.9); y2 = Math.max(y2, un * 0.2); x += adv; return; }
    let P = g.path && g.path.commands ? g.path.commands : [];
    if (P.length) {
      let b = g.getBoundingBox(); if (e) { const k = thick(g, e, id); P = k.P; b = k.b; }
      if (b.x2 > b.x1 || b.y2 > b.y1) { x1 = Math.min(x1, x + shift + b.x1); x2 = Math.max(x2, x + shift + b.x2); y1 = Math.min(y1, -b.y2); y2 = Math.max(y2, -b.y1); }
      for (const c of P) cmd.push([c.type, c.x === undefined ? 0 : c.x + x + shift, c.y === undefined ? 0 : -c.y, c.x1 === undefined ? 0 : c.x1 + x + shift, c.y1 === undefined ? 0 : -c.y1, c.x2 === undefined ? 0 : c.x2 + x + shift, c.y2 === undefined ? 0 : -c.y2]);
    }
    x += adv;
    if (!mono && gs[i + 1] && !gs[i + 1].emoji) { try { x += font.getKerningValue(g, gs[i + 1]) || 0; } catch (e) { /* a font with no kerning */ } }
  });
  if (x1 > x2) { x1 = 0; x2 = x; y1 = 0; y2 = 0; }
  r = { cmd, x1, x2, y1, y2, adv: x, em };
  if (LINES.size > 1500) LINES.clear();
  LINES.set(key, r); return r;
}
let extra = "";   // the emoji of the words being drawn
function put(l, ox, oy, sx, sy, un) {   // the shapes of a line, moved and stretched
  let d = ""; for (const e of l.em) extra += '<text transform="translate(' + n2(ox + e[1] * sx) + " " + n2(oy) + ") scale(" + n2(sx * un / 100 * 1000) / 1000 + " " + n2(sy * un / 100 * 1000) / 1000 + ')" font-size="100" font-family="Apple Color Emoji,Segoe UI Emoji,Noto Color Emoji,sans-serif">' + esc(e[0]) + "</text>"; const X = (v) => n2(ox + v * sx), Y = (v) => n2(oy + v * sy);
  for (const c of l.cmd) d += c[0] === "M" ? "M" + X(c[1]) + " " + Y(c[2]) : c[0] === "L" ? "L" + X(c[1]) + " " + Y(c[2]) : c[0] === "Q" ? "Q" + X(c[3]) + " " + Y(c[4]) + " " + X(c[1]) + " " + Y(c[2]) :
    c[0] === "C" ? "C" + X(c[3]) + " " + Y(c[4]) + " " + X(c[5]) + " " + Y(c[6]) + " " + X(c[1]) + " " + Y(c[2]) : "Z";
  return d;
}
// One row of a schedule, exactly T wide. The longest row has letters sx wide; a shorter one has to grow by f: its letters take most of that, the spaces the rest.
function even(font, id, text, bo, l, sp, T, sx, y, sy, em) {
  const ink = l.x2 - l.x1; if (!(ink > 0)) return ""; const words = text.split(/ +/), n = words.length - 1, f = T / (ink * sx); if (!n || f < 1.001) return put(l, -l.x1 * T / ink, y, T / ink, sy, em);
  const ws = words.map((w) => line(font, id, w, false, bo)), all = ws.reduce((a, w) => a + w.adv, 0) - ws[0].x1 - (ws[n].adv - ws[n].x2); let s = sx * Math.pow(f, 0.65), g = (T - all * s) / n;
  if (g > sp * s * 2.2) { s = T / (all + n * sp * 2.2); g = sp * s * 2.2; }   // never holes between the words: then the letters take more
  let x = -ws[0].x1 * s, d = ""; for (const w of ws) { d += put(w, x, y, s, sy, em); x += w.adv * s + g; } return d;
}
// The path of a piece's words, in a box w by h (slide units)
D.path = function (p, w, h, now) {
  const id = D.pick(p.f, p.wt), font = loaded[id]; if (!font) return "";
  const em = font.unitsPerEm || 1000, live = D.live(p.t), bo = D.faux(p), lines = D.fill(p, now).split("\n"), ls = lines.map((t) => line(font, id, t.trim(), live, bo));
  if (p.k === "r") {   // every row as tall as the others, and as wide: short rows get wider letters, and a little more room between the words
    const n = Math.max(ls.length, 1), gap = p.gap === undefined ? 0.28 : p.gap, rh = Math.min(h / (n + gap * (n - 1)), h * 0.15), base = line(font, id, "0P", false, bo), up = -base.y1 || em * 0.7, sy = rh / up, wide = Math.max(1, ...ls.map((l) => l.x2 - l.x1)), sx = Math.min(w / wide, sy * 2), step = n > 1 ? Math.min((h - rh) / (n - 1), rh * (1 + gap) * 1.25) : 0, y0 = (h - rh - step * (n - 1)) / 2;
    if (p.ju !== 0) { const T = wide * sx, sp = line(font, id, " ", false, bo).adv; return ls.map((l, i) => even(font, id, lines[i].trim(), bo, l, sp, T, sx, y0 + i * step + rh, sy, em)).join(""); }
    return ls.map((l, i) => { const lw = (l.x2 - l.x1) * sx, x = p.al === "r" ? w - lw : p.al === "c" ? (w - lw) / 2 : 0; return put(l, x - l.x1 * sx, y0 + i * step + rh, sx, sy, em); }).join("");
  }
  if (p.k === "t") {
    let big = 1; if (p.fit) { const most = D.fill(p, now, true).split("\n").map((t) => line(font, id, t, live, bo).adv), tall = most.length * PITCH * (p.fs || 24) * PT; big = Math.min(1, w / (Math.max(1, ...most) / em * (p.fs || 24) * PT), h * 1.12 / tall); }
    const fs = (p.fs || 24) * PT * big, s = fs / em, lh = fs * PITCH * (p.lh || 1);
    const pad = p.fit ? 0 : 9.6, rows = [], sp = (font.charToGlyph(" ").advanceWidth || em * 0.25);
    for (const t of lines) {   // wrap to the box
      let cur = "", cw = 0;
      for (const word of t.split(" ")) { const a = line(font, id, word, live, bo).adv; if (cur && !p.fit && (cw + sp + a) * s > w - pad * 2 + 0.5 && !live) { rows.push(cur); cur = word; cw = a; } else { cw += (cur ? sp : 0) + a; cur = cur ? cur + " " + word : word; } }
      rows.push(cur);
    }
    const tall = rows.length * lh, y0 = p.va === "t" ? pad : p.va === "b" ? h - pad - tall : (h - tall) / 2; let d = "";
    rows.forEach((t, i) => { const l = line(font, id, t, live, bo), lw = l.adv * s, x = p.al === "l" ? pad : p.al === "r" ? w - pad - lw : (w - lw) / 2; d += put(l, x, y0 + i * lh + TOP * fs * (p.lh || 1), s, s, em); });
    return d;
  }
  // stretched: the ink of all the lines fills the box
  const wide = live ? D.fill(p, now, true).split("\n").map((t) => line(font, id, t.trim(), true, bo)) : ls;
  let x1 = 1e9, x2 = -1e9, y1 = 1e9, y2 = -1e9;
  wide.forEach((l, i) => { const c = (l.x1 + l.x2) / 2; x1 = Math.min(x1, l.x1 - c); x2 = Math.max(x2, l.x2 - c); y1 = Math.min(y1, i * PITCH * em + l.y1); y2 = Math.max(y2, i * PITCH * em + l.y2); });
  if (wide.length > 1) y1 = Math.min(y1, -TOP * em);
  if (!(x2 > x1) || !(y2 > y1)) return "";
  const sx = w / (x2 - x1), sy = h / (y2 - y1); let d = "";
  ls.forEach((l, i) => { const c = (l.x1 + l.x2) / 2; d += put(l, (-c - x1) * sx, (i * PITCH * em - y1) * sy, sx, sy, em); });
  return d;
};

// How big the words of a stretched piece want to be, in ems: letters keep their shape when w / h of the box is the same as w / h here
D.nat = function (p) {
  const id = D.pick(p.f, p.wt), font = loaded[id]; if (!font) return null; const em = em0(font), bo = D.faux(p), ls = D.fill(p, null, true).split("\n").map((t) => line(font, id, t.trim(), D.live(p.t), bo)), n = ls.length;
  return { w: Math.max(0.1, ...ls.map((l) => l.x2 - l.x1)) / em, h: Math.max(0.1, n > 1 ? (TOP + (n - 1) * PITCH) * em + ls[n - 1].y2 : ls[0].y2 - ls[0].y1) / em };
};
// Words into a part of the slide (percent): the number of lines that keeps the letters' shape best, as big as fits. Gives { t, x, y, w, h }.
D.fitInto = function (p, rg, most) {   // most 0 = keep his own lines
  const words = most === 0 ? p.t.trim() : p.t.replace(/\s+/g, " ").trim(); if (!words) return { t: "", x: rg[0], y: rg[1], w: rg[2], h: rg[3] };
  const W0 = rg[2] / 100 * W, H0 = rg[3] / 100 * H; let best = null;
  for (let n = 1; n <= (most === 0 ? 1 : most || 4); n++) {
    const t = most === 0 ? words : D.lines(words, n), q = D.nat({ ...p, t }); if (!q) return null; const lines = t.split("\n").length; if (lines < n && n > 1) break;
    const s = Math.min(W0 / (q.w * 0.95), H0 / q.h), sx = Math.min(W0 / q.w, s * 1.25), sy = Math.min(H0 / q.h, s * 1.25), size = Math.min(sx, sy) * (1 - Math.abs(Math.log(sx / sy)) * 0.3); if (!best || size > best.size * 1.04) best = { size, t, w: q.w * sx, h: q.h * sy };
  }
  const w = best.w / W * 100, h = best.h / H * 100; return { t: best.t, x: n2(rg[0] + (rg[2] - w) / 2), y: n2(rg[1] + (rg[3] - h) / 2), w: n2(w), h: n2(h) };
};
D.lines = function (words, n) {   // n lines, about as long as each other
  const ws = words.split(" "); if (n <= 1 || ws.length < 2) return words; let lo = Math.max(...ws.map((w) => w.length)), hi = words.length;
  const cut = (m) => { const o = []; let l = ""; for (const w of ws) { if (l && l.length + 1 + w.length > m) { o.push(l); l = w; } else l = l ? l + " " + w : w; } o.push(l); return o; };
  while (lo < hi) { const m = (lo + hi) >> 1; if (cut(m).length <= n) hi = m; else lo = m + 1; } return cut(lo).join("\n");
};

/* ---------------- colors ---------------- */
D.css = (c) => !c ? "transparent" : typeof c === "string" ? c : "linear-gradient(" + ((c.a || 0) + 90) + "deg," + c.g.map((s) => s[1] + " " + s[0] + "%").join(",") + ")";
function grad(c, id, w, h) {   // the angle is clockwise from left-to-right, like Google's
  const a = (c.a || 0) * Math.PI / 180, dx = Math.cos(a), dy = Math.sin(a), half = (Math.abs(w * dx) + Math.abs(h * dy)) / 2, x = w / 2, y = h / 2;
  return '<linearGradient id="' + id + '" gradientUnits="userSpaceOnUse" x1="' + n2(x - dx * half) + '" y1="' + n2(y - dy * half) + '" x2="' + n2(x + dx * half) + '" y2="' + n2(y + dy * half) + '">' +
    c.g.map((s) => '<stop offset="' + s[0] + '%" stop-color="' + esc(s[1]) + '"/>').join("") + "</linearGradient>";
}

/* ---------------- pieces ---------------- */
D.kept = {};   // files the TV already has in its memory: address -> blob address
D.still = {};  // a little copy of each picture he added, for the lists: address -> address
D.src = function (m, small) {   // { u: address, v: 1 = a video, p: its still }
  if (!m) return { u: "" };
  if (m.startsWith("h:")) { const k = m.slice(2), x = D.media[k] || {}, b = D.base + "m/"; if (small) return { u: b + "t-" + k + ".webp" }; const f = (q) => D.kept[q] || q; return x.e === "mp4" ? { u: f(b + k + ".mp4"), v: 1, p: b + "t-" + k + ".webp" } : { u: f(b + k + ".webp") }; }
  if (small && D.still[m]) return { u: D.still[m] };
  return { u: D.kept[m] || m, v: /\.mp4$/.test(m) ? 1 : 0 };
};
const rgba = (c, a) => a === undefined || a >= 1 ? c : c + two(Math.round(a * 255).toString(16));
D.words = function (p, now) {   // the words of a piece as one picture
  const w = p.w / 100 * W, h = p.h / 100 * H; extra = ""; const d = D.path(p, w, h, now), em = extra; if (!d && !em) return "";
  const g = typeof p.c === "object" && p.c, gs = typeof p.s === "object" && p.s, a = "g" + (++uid), b = "s" + uid, st = p.s && p.sw ? ' stroke="' + (gs ? "url(#" + b + ")" : esc(p.s)) + '" stroke-width="' + n2(p.sw * PT) + '" stroke-linejoin="round"' : "";
  const sh = p.sh, flat = sh && !sh[2], me = '<use href="#w' + uid + '"';   // the shapes once, used for the shadow, the color and the outline
  // a shadow with no blur is the same shapes again, moved (quicker than a filter)
  const back = flat && d ? me + ' transform="translate(' + sh[0] + " " + sh[1] + ')" fill="' + (p.c ? esc(sh[3]) : "none") + '"' + (st ? ' stroke="' + esc(sh[3]) + '" stroke-width="' + n2(p.sw * PT) + '" stroke-linejoin="round"' : "") + (sh[4] < 1 ? ' opacity="' + sh[4] + '"' : "") + "/>" : "";
  return '<svg viewBox="0 0 ' + n2(w) + " " + n2(h) + '" preserveAspectRatio="none" aria-hidden="true"' + (sh && !flat ? ' style="filter:' + esc(shadowPx(sh)) + '"' : "") + '><defs><path id="w' + uid + '" d="' + d + '"/>' + (g ? grad(g, a, w, h) : "") + (gs ? grad(gs, b, w, h) : "") + "</defs>" + back +
    me + ' fill="' + (g ? "url(#" + a + ")" : p.c ? esc(p.c) : "none") + '"/>' + (st ? me + ' fill="none"' + st + "/>" : "") + em + "</svg>";
};
// inside a slide, one slide unit = 1/9.6 of cqw (the slide is a size container)
const shadowPx = (s) => "drop-shadow(" + n2(s[0] / 9.6) + "cqw " + n2(s[1] / 9.6) + "cqw " + n2((s[2] || 0) / 9.6) + "cqw " + rgba(s[3], s[4]) + ")";
function pic(p, still, cls) {
  const s = D.src(p.m, still === "small"), c = p.cr || [0, 0, 0, 0], w = 100 / (100 - c[0] - c[2]) * 100, h = 100 / (100 - c[1] - c[3]) * 100;
  const st = "width:" + n2(w) + "%;height:" + n2(h) + "%;left:" + n2(-c[0] * w / 100) + "%;top:" + n2(-c[1] * h / 100) + "%";
  return '<span class="tv-cut">' + (s.v && !still ? '<video muted loop playsinline autoplay preload="auto" poster="' + esc(s.p || "") + '" src="' + esc(s.u) + '" style="' + st + '"></video>' : '<img alt="" draggable="false" decoding="async" src="' + esc(s.v ? s.p : s.u) + '" style="' + st + '">') + "</span>";
}
D.line = function (p) {
  const w = p.w / 100 * W, h = p.h / 100 * H, sw = (p.sw || 2) * PT, n = Math.hypot(w, h) || 1, ux = w / n, uy = h / n, a = Math.max(sw * 6, 10), tip = (x, y, k) => "M" + n2(x) + " " + n2(y) + "L" + n2(x - k * ux * a - uy * a / 2) + " " + n2(y - k * uy * a + ux * a / 2) + "L" + n2(x - k * ux * a + uy * a / 2) + " " + n2(y - k * uy * a - ux * a / 2) + "Z";
  const b = p.a1 ? a * 0.8 : 0, e = p.a2 ? a * 0.8 : 0;
  return '<svg viewBox="0 0 ' + n2(w || 1) + " " + n2(h || 1) + '" preserveAspectRatio="none" aria-hidden="true"><path d="M' + n2(ux * b) + " " + n2(uy * b) + "L" + n2(w - ux * e) + " " + n2(h - uy * e) + '" stroke="' + esc(D.flat(p.c)) + '" stroke-width="' + n2(sw) + '" fill="none"/>' + (p.a1 || p.a2 ? '<path d="' + (p.a1 ? tip(0, 0, -1) : "") + (p.a2 ? tip(w, h, 1) : "") + '" fill="' + esc(D.flat(p.c)) + '"/>' : "") + "</svg>";
};
D.flat = (c) => !c ? "" : typeof c === "string" ? c : c.g[0][1];   // one color, when a gradient will not do
D.inner = (p, still, now) => p.k === "l" ? D.line(p) : p.k === "i" ? pic(p, still) : p.k === "b" ? "" : D.words(p, now);
D.box = function (p) {   // the place of a piece
  let t = ""; if (p.r) t += "rotate(" + p.r + "deg)"; if (p.fh) t += " scaleX(-1)"; if (p.fv) t += " scaleY(-1)";
  return "left:" + n2(p.x) + "%;top:" + n2(p.y) + "%;width:" + n2(p.w) + "%;height:" + n2(p.h) + "%" + (t ? ";transform:" + t : "") + (p.op !== undefined && p.op < 1 ? ";opacity:" + p.op : "") +
    (p.k === "b" ? ";background:" + D.css(p.c) + (p.s && p.sw ? ";box-shadow:inset 0 0 0 " + n2(p.sw * PT / 9.6) + "cqw " + esc(p.s) : "") + (p.el ? ";border-radius:50%" : "") + (p.pg ? ";clip-path:polygon(" + p.pg.map((q) => q[0] + "% " + q[1] + "%").join(",") + ")" : "") : "") +
    (p.bo ? ";outline:" + n2(p.bo[1] * PT / 9.6) + "cqw solid " + esc(p.bo[0]) : "") + (p.sh && !isW(p) ? ";filter:" + shadowPx(p.sh) : "");
};
/* draw(slide, how)   how = "move" (the TV: videos play and animations run), "edit" (videos play, no animations), "still" (full pictures, nothing moves), "small" (little pictures) */
D.draw = function (s, how, now) {
  const mv = how === "move", still = mv || how === "edit" ? "" : how || "small", bg = (s && s.bg) || {};
  let h = '<div class="tv-bg' + (bg.fh ? " fh" : "") + '" style="background:' + esc(D.css(bg.c) || "#000") + '">' + (bg.m ? (bg.b ? '<span class="tv-cut" style="inset:auto;left:' + bg.b[0] + "%;top:" + bg.b[1] + "%;width:" + bg.b[2] + "%;height:" + bg.b[3] + '%">' : "") + pic({ m: bg.m, cr: bg.cr }, still) + (bg.b ? "</span>" : "") : "") + "</div>";
  ((s && s.o) || []).forEach((p, i) => {
    const a = mv && p.an ? ' data-an="' + esc(p.an.i) + (p.an.x ? " out" : "") + '"' : "", v = a ? ";--d:" + (p.an.d || 0) + "ms;--t:" + Math.max(1, p.an.t || 1) + "ms" : "";
    h += '<div class="tv-p" data-i="' + i + '"' + (D.live(p.t) ? " data-tick" : "") + ' style="' + D.box(p) + '"><div class="tv-a"' + a + ' style="' + v.slice(1) + '">' + D.inner(p, still, now) + "</div></div>";
  });
  return '<div class="tv-s" data-s="' + esc((s && s.id) || "") + '">' + h + "</div>";
};
// the clocks: once a second, in every slide on the page. find(id) gives the slide.
D.tick = function (rootEl, find, now) {
  rootEl.querySelectorAll(".tv-p[data-tick]").forEach((e) => { const s = find(e.closest(".tv-s").dataset.s), p = s && s.o[e.dataset.i]; if (p) { const t = D.fill(p, now); if (e.dataset.was !== t) { e.dataset.was = t; e.firstChild.innerHTML = D.words(p, now); } } });
};
return D;
});
