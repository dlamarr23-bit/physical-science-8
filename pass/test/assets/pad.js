/* Made by scripts/test-pad.js (npm run build). Never edit this file: change self-check/pad.js (the pad) or assessments/pad-adapter.js (this program's part). */
/* THE DRAWING PAD in the assignments program (Donny, 2026-12-22: "I would like the drawing pad to also carry over the same features").
   window.TEST_PAD(H) = the Self-Check pad for one open assignment. H is what self-check-test.js gives it:
     el, ask(action, data), modal, W(text)      the page's own helpers
     id(), att()                                the assignment; the student's attempt
     preview, embed                             the teacher's preview (nothing is saved); inside the editor's frame
     busy(), sending(on)                        the page saves one thing at a time: another save is running; this one starts or ends
     gone()                                     there is no question on the screen to save for (paused, or already submitted)
     closed()                                   the drawing on the screen can't be changed now
     saved(qid, link)                           a drawing reached the teacher's Drive
     paused()                                   the server says the student is paused
     over(el), zoom(), help()                   screen pixels el goes past the bottom of the screen; the zoom; the tool help bar
     canDownload()                              false = no Download button
   It gives back show, leave, waiting, has, saveAll, flush, reset, and the scratch pad's tools (scratchBar, scratchStroke, scratchInk).
   Each question has ONE pad, kept while the page is open (its strokes, undo and tools are there when the student comes back). */
(function () {
window.TEST_PAD = function (H) {
  var el = H.el;
  /* ---------- the names the Self-Check pad uses ---------- */
  var S = { questions: {}, qNum: {}, get locked() { return !!H.closed(); } };
  var uploading = {}, saving = {}, saved = {}, draftSaved = {};
  var keys = {}, spots = {}, nextKey = 1;     // question id -> the pad's number; the pad's number -> { it, zone, say, stop, maybe, over }
  function cpImgUrl(src) { try { var u = new URL(src, location.href); return /^https?:$/.test(u.protocol) ? u.href : ''; } catch (e) { return ''; } }
  function cpPicture(im, src) { im.src = src; }
  function askConfirm(text, yes, yesWord, noWord) {
    var cut = text.indexOf('?') + 1;
    H.modal(text.slice(0, cut), text.slice(cut).replace(/[()]/g, '').trim() || null, [{ label: noWord }, { label: yesWord, cls: 'go', go: yes }], { alert: true });
  }
  function stamp() { return new Date().toLocaleTimeString([], { hour: 'numeric', minute: '2-digit' }); }
  var TONES = { '#38761d': 'ok', '#cc0000': 'bad', '#b45f06': 'wait' };
  function setMeta(i, text, color) {
    var s = spots[i];
    if (!s) return;
    if (s.stop && /^Not saved: this assignment is closed/.test(text)) text = 'Not saved. ' + s.stop;
    if (pads[i] && !pads[i].ink) {   // an empty pad: never told that a drawing is saved, or isn't
      if (/^Your drawing isn't saved yet/.test(text)) { if (blankGoes(i)) text = 'Your empty pad isn\'t saved yet. It keeps trying by itself, so keep this page open.'; else { text = ''; color = ''; } }
      else if (/^Drawing saved/.test(text)) text = 'Your pad is empty, and that is what your teacher sees.';
    }
    if (H.preview && text && !/^Loading/.test(text)) { text = 'This is a preview, so the drawing isn\'t saved.'; color = ''; }
    s.say.textContent = text || '';
    s.say.className = 'sck-ts-dstate' + (TONES[color] ? ' ' + TONES[color] : '');
  }
  function paint(i) { if (saved[i] && saved[i] !== 'drawn' && spots[i]) H.saved(spots[i].it.id, saved[i]); }
  function updateProgress() {}
  function updateReminders() {}
  function cpIsSignInError() { return false; }   // signed out: it keeps trying, like every other save here
  function signedOutMidway() {}
  // What went wrong, as the pad understands it: { code, message }. A code in STOP will never work by trying again.
  var STOP = /^(closed|done|missing|changed|upload|Not found\.)$/;
  function problem(r) { return { code: String(r && r.error || 'network'), message: String(r && r.message || '') }; }
  function isRetryable(err) { return !STOP.test(err.code); }
  function closedMidway(err) { return /^(closed|done|missing)$/.test(err.code); }
  function withRetry(run, ok, fail, n, slow) {
    run(ok, function (err) {
      if (n >= 3 || !isRetryable(err)) { fail(err); return; }
      if (slow) slow();
      setTimeout(function () { withRetry(run, ok, fail, n + 1, slow); }, 1500 * (n + 1));
    });
  }
  function picture(data, done) { var im = new Image(); im.onload = function () { done(im); }; im.onerror = function () { done(null); }; im.src = data; }
  var api = {
    // the question's own picture, when it is in Google Drive (a page can't put a Drive picture on a pad by itself)
    run: function (fn, args, ok, fail) {
      var i = args[0];
      withRetry(function (ok2, fail2) {
        H.ask('checkUpPicture', { id: H.id(), q: spots[i].it.id }).then(function (r) { if (r && r.ok) ok2(r); else fail2(problem(r)); }, function () { fail2(problem()); });
      }, ok, fail, 0);
    },
    // the student's saved drawing. Drawings saved before 2026-12-22 have another shape (900 wide): the paper takes the drawing's shape.
    myUpload: function (i, ok, fail) {
      H.ask('checkMyUpload', { id: H.id(), q: spots[i].it.id }).then(function (r) {
        var P = pads[i];
        if (!r || !r.ok) { fail(problem(r)); return; }
        if (!r.data) { P.loading = false; padCover(i, null); padButtons(i); setMeta(i, ''); return; }   // nothing saved after all: clean paper
        picture('data:' + r.mime + ';base64,' + r.data, function (im) {
          if (!im || !im.naturalWidth) { ok(r); return; }
          var w = im.naturalWidth, h = im.naturalHeight, same = Math.abs(w / h / (P.w / P.h) - 1) < 0.02;
          if (!same && !P.bg) { paper(P, PAD_W, Math.max(100, Math.round(PAD_W * h / w))); fit(i); }
          else if (!same && !(w === 900 && h === 1100)) {   // the teacher changed the picture since (900 x 1100: a tall picture the old pad squeezed)
            var c = document.createElement('canvas'), g = c.getContext('2d'), k = Math.min(P.w / w, P.h / h);
            c.width = P.w; c.height = P.h;
            g.fillStyle = '#fff'; g.fillRect(0, 0, P.w, P.h); g.drawImage(im, (P.w - w * k) / 2, (P.h - h * k) / 2, w * k, h * k);
            r = { mime: 'image/png', data: c.toDataURL('image/png').split(',')[1] };
          }
          ok(r);
        });
      }, function () { fail(problem()); });
    },
    // one drawing to the teacher's Drive, in line with the page's other saves
    upload: function (i, data, mime, ok, fail) {
      if (H.preview) { ok({ url: '' }); return; }
      var s = spots[i], att = H.att();
      s.stop = '';
      (function turn() {
        if (s.over) return;   // a new try started: the last try's drawing never goes into it
        if (H.busy() || H.gone()) { setTimeout(turn, 500); return; }
        H.sending(true);
        H.ask('checkUpload', { id: H.id(), q: s.it.id, mime: mime, data: data, att: att }).then(function (r) {
          H.sending(false);
          if (s.over) return;
          if (r && r.ok) { ok({ url: r.answer || '' }); return; }
          var err = problem(r);
          if (STOP.test(err.code)) s.stop = err.message || 'Reload the page and try again.';
          fail(err);
          if (err.code === 'paused') H.paused();
        }, function () { H.sending(false); if (s.over) return; s.maybe = true; fail(problem()); });   // no answer: it may have arrived
      })();
    }
  };
  function paper(P, w, h) {
    P.w = P.cv.width = w; P.h = P.cv.height = h; P.cv.style.aspectRatio = w + ' / ' + h;
    P.cx.fillStyle = '#fff'; P.cx.fillRect(0, 0, w, h);
  }

/* ============================== DRAWING PAD (@@PAD-BEGIN) ==============================
   THE SAME BLOCK is in the one-column page (self-check/Index.html) and the two-column page (self-check/custom/reading-activity/Index.html):
   change it only in self-check/pad.js (and its CSS in self-check/pad.css), then run npm run build, which copies it into both pages. */
/* ---------- drawing pad questions (Answer type "draw" in the Questions tab) ----------
   Pen, marker, spray, eraser, fill, line, arrow, rectangle, oval and text labels, with colors (18 swatches, Any color and
   the last 3 colors picked with it), a size slider, undo, redo, clear and download. The drawing saves itself (as a PNG,
   through the same uploadPicture call as a picture upload) PAD_SAVE_MS after the student stops drawing, and comes back
   on the pad when the page is opened again.
   WHEN IT SAVES (2026.11.18): students at home said their drawings stopped saving. The pad saved after every 2.5 s pause, even in the
   middle of the next stroke, and the sheet takes only so many saves per student per hour (40 until 2026.11.18), so a student drawing
   slow strokes (a trackpad) used it up in minutes and nothing saved for the rest of the hour (Sim: Sled Collisions, 2026-11-13 and 11-18).
   Now a pad never saves in the middle of a stroke, saves at most once every PAD_SAVE_GAP_MS, saves at once when the student leaves the
   tab or presses I'm finished, and a save that fails keeps trying by itself (padSaveLater) instead of waiting for more drawing. */
/** A drawing question's background picture, as an image the pad can save (never a cross-site one, which would block saving).
    A Drive picture comes through the sheet (getPicture); another https picture only if its site allows it. done(img or null). */
function padBackground(i, src, done) {
  function fromData(mime, data) { var im = new Image(); im.onload = function () { done(im); }; im.onerror = function () { done(null); }; im.src = "data:" + mime + ";base64," + data; }
  if (/^https:\/\/drive\.google\.com\/thumbnail\?/.test(String(src))) {
    if (!api.run) return done(null);
    api.run("getPicture", [i], function (r) {
      if (r && /^image\/(png|jpeg|gif|webp|bmp)$/.test(String(r.mime)) && typeof r.data === "string") fromData(r.mime, r.data); else done(null);
    }, function () { done(null); });
    return;
  }
  var u = cpImgUrl(src);
  if (!u || /^blob:/.test(u)) return done(null);
  var im = new Image(); im.crossOrigin = "anonymous"; im.onload = function () { done(im); }; im.onerror = function () { done(null); }; im.src = u;
}
function padMeta(i, t, c) { if (document.getElementById("m" + i)) setMeta(i, t, c); }   // the pad is built before its status line
var PAD_BG_W = 1380;   // a pad with a background picture is this many pixels wide (its height follows the picture)
var PAD_W = 1000, PAD_H = 650, PAD_UNDO = 15, PAD_SAVE_MS = 2500, PAD_SAVE_GAP_MS = 20000, pads = {};
var PAD_QUICK_RETRY = [1500, 4000, 9000], PAD_RETRY_MS = 15000;   // a busy moment: try again this soon (not when the sheet says this hour's saves are used up)
var PAD_COLORS = ["#1f2430", "#ffffff", "#8a8f98", "#e03131", "#f76707", "#fcc419", "#94d82d", "#2f9e44", "#15aabf",
                  "#1c7ed6", "#4263eb", "#7048e8", "#ae3ec9", "#f06595", "#8b5a2b", "#e0b07a", "#ffd8a8", "#a5d8ff"];
/* The toolbar icons (2026.11.12: one set, 24 x 24, stroke 2, round ends, drawn in currentColor so the blue "on" state and dark mode color them). */
var PAD_TOOLS = [
  ["pen", "Pen", '<path d="M15.5 4.5a2.12 2.12 0 0 1 3 3L8 18l-4 1 1-4z"/><path d="M13.5 6.5l3 3"/>'],
  ["marker", "Highlighter", '<path d="M14.5 4.5l5 5-6 6-5-5z"/><path d="M8.5 10.5L6 16l2 2 5.5-2.5"/><path d="M3 21h9"/>'],
  ["spray", "Spray", '<path d="M5 12a3 3 0 0 1 3-3h3a3 3 0 0 1 3 3v8a1 1 0 0 1-1 1H6a1 1 0 0 1-1-1z"/><path d="M7.5 9V5.5h4V9"/><path d="M5 14h9"/>' +
                     '<path d="M15.5 5.5h.01M18.5 3.5h.01M18.5 7.5h.01M21.5 2h.01M21.5 5.5h.01M21.5 9h.01"/>'],
  ["eraser", "Eraser", '<path d="M8 20l-4.3-4.3a1.5 1.5 0 0 1 0-2.1l9.9-9.9a1.5 1.5 0 0 1 2.1 0l4.6 4.6a1.5 1.5 0 0 1 0 2.1L12 20z"/><path d="M8.5 9.5l6 6"/><path d="M12 20h8"/>'],
  ["fill", "Fill", '<path d="M11 4l8 8-7 7a2 2 0 0 1-2.8 0L4 13.8a2 2 0 0 1 0-2.8z"/><path d="M4 12h15"/><path d="M7 2l4 4"/><path d="M20 15c1.3 1.8 2 3 2 4a2 2 0 0 1-4 0c0-1 .7-2.2 2-4z"/>'],
  ["line", "Line", '<path d="M5 19L19 5"/>'],
  ["arrow", "Arrow (forces)", '<path d="M5 19L19 5"/><path d="M10 5h9v9"/>'],
  ["rect", "Rectangle", '<rect x="3" y="5" width="18" height="14" rx="2"/>'],
  ["oval", "Oval", '<ellipse cx="12" cy="12" rx="9" ry="6.5"/>'],
  ["text", "Label (type words)", '<path d="M5 7V5h14v2"/><path d="M12 5v14"/><path d="M9 19h6"/>']
];
var PAD_ICONS = {
  undo: '<path d="M9 14L4 9l5-5"/><path d="M4 9h10.5a5.5 5.5 0 0 1 0 11H11"/>',
  redo: '<path d="M15 14l5-5-5-5"/><path d="M20 9H9.5a5.5 5.5 0 0 0 0 11H13"/>',
  clear: '<path d="M3 6h18"/><path d="M8 6V4h8v2"/><path d="M5 6l1 14a1 1 0 0 0 1 1h10a1 1 0 0 0 1-1l1-14"/><path d="M10 11v6"/><path d="M14 11v6"/>',
  download: '<path d="M12 3v12"/><path d="M7 10l5 5 5-5"/><path d="M5 21h14"/>'
};
/* Recent colors (2026.11.12): the last PAD_RECENT_MAX colors a student picked with Any color, newest first, in the slots after it.
   Kept in localStorage (PAD_RECENT_KEY), so they are the same on every assignment on this site and after a reload; when the browser
   blocks storage they last only while the page is open. A pick that is one of the PAD_COLORS swatches isn't kept. */
var PAD_RECENT_KEY = "selfcheck-pad-colors", PAD_RECENT_MAX = 3, padRecent = null;
function padRecentClean(list) {
  var out = [];
  (Array.isArray(list) ? list : []).forEach(function (c) {
    if (typeof c !== "string" || !/^#[0-9a-f]{6}$/i.test(c)) return;
    c = c.toLowerCase();
    if (out.indexOf(c) < 0 && out.length < PAD_RECENT_MAX) out.push(c);
  });
  return out;
}
/** The list in storage, or null when storage can't be read. */
function padRecentLoad() {
  try { var raw = window.localStorage.getItem(PAD_RECENT_KEY); return padRecentClean(raw ? JSON.parse(raw) : []); } catch (e) { return null; }
}
function padRecentColors() { if (!padRecent) padRecent = padRecentLoad() || []; return padRecent; }
/** A color picked with Any color: it goes first (moved there if it was already a recent color), and every pad on the page shows the new list. */
function padRecentAdd(c) {
  c = String(c || "").toLowerCase();
  if (!/^#[0-9a-f]{6}$/.test(c) || PAD_COLORS.indexOf(c) >= 0) return false;
  padRecent = [c].concat(padRecentColors().filter(function (x) { return x !== c; })).slice(0, PAD_RECENT_MAX);
  try { window.localStorage.setItem(PAD_RECENT_KEY, JSON.stringify(padRecent)); } catch (e) {}
  padRecentShowAll();
  return true;
}
function padRecentShowAll() { Object.keys(pads).forEach(function (k) { if (pads[k].showRecent) pads[k].showRecent(); }); }
try {
  window.addEventListener("storage", function (e) {   // a color picked in another tab
    if (e.key !== PAD_RECENT_KEY && e.key !== null) return;
    var list = padRecentLoad();
    if (list) { padRecent = list; padRecentShowAll(); }
  });
} catch (e) {}
/** Saves a copy of the drawing on this computer as a PNG. */
function padDownload(i) {
  var P = pads[i];
  if (!P || P.loading || P.bgWait) return;
  commitText(i);
  var n = (S && S.qNum && S.qNum[i]) || (i + 1);
  function go(href) {
    var a = document.createElement("a");
    a.href = href; a.download = "my-drawing-question-" + n + ".png"; a.target = "_self";   // the page's <base target="_blank"> would open a tab
    document.body.appendChild(a); a.click(); a.remove();
  }
  try {
    if (P.cv.toBlob && window.URL && URL.createObjectURL) {
      P.cv.toBlob(function (blob) {
        if (!blob) return;
        var u = URL.createObjectURL(blob);
        go(u);
        setTimeout(function () { URL.revokeObjectURL(u); }, 60000);
      }, "image/png");
    } else go(P.cv.toDataURL("image/png"));
  } catch (e) {}
}
function padIcon(svg) { return '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' + svg + '</svg>'; }
function padBtn(title, svg, onClick) {
  var b = el("button", "padbtn"); b.type = "button"; b.title = title; b.setAttribute("aria-label", title);
  b.innerHTML = padIcon(svg);
  b.addEventListener("click", onClick);
  return b;
}
function drawBox(i) {
  var zone = el("div", "drawpad"); zone.id = "a" + i;
  var P = pads[i] = { w: PAD_W, h: PAD_H, bg: null, bgPat: null, bgWait: false, loadAfter: false, tool: "pen", color: PAD_COLORS[0], colorFrom: "swatch", size: 6, undo: [], redo: [], ink: false, dirty: false, timer: 0, shot: null, start: null, last: null, spray: 0,
                   lastSave: 0, waitN: 0, saveNext: false };   // when this pad last started a save; failed saves in a row; save again right after this one
  var bar = el("div", "padbar"), tools = el("div", "padgroup");
  PAD_TOOLS.forEach(function (t) {
    var b = padBtn(t[1], t[2], function () { P.tool = t[0]; tools.querySelectorAll(".padbtn").forEach(function (x) { x.classList.toggle("on", x === b); }); commitText(i); });
    b.setAttribute("data-tool", t[0]); if (t[0] === "pen") b.classList.add("on");
    tools.appendChild(b);
  });
  var size = el("input", "padsize"); size.type = "range"; size.min = 2; size.max = 40; size.value = P.size; size.setAttribute("aria-label", "Size");
  size.addEventListener("input", function () { P.size = Number(size.value); });
  var sizeWrap = el("label", "padgroup padsizewrap"); sizeWrap.appendChild(el("span", "padsizelab", "Size")); sizeWrap.appendChild(size);
  var acts = el("div", "padgroup");
  P.undoBtn = padBtn("Undo", PAD_ICONS.undo, function () { padUndo(i); });
  P.redoBtn = padBtn("Redo", PAD_ICONS.redo, function () { padRedo(i); });
  var clr = padBtn("Clear the whole drawing", PAD_ICONS.clear, function () {
    if (S.locked || !P.ink) return;
    askConfirm("Clear your whole drawing? (Undo brings it back.)", function () { padClear(i); }, "Clear", "Cancel");
  });
  var dl = padBtn("Download my drawing", PAD_ICONS.download, function () { padDownload(i); });
  acts.appendChild(P.undoBtn); acts.appendChild(P.redoBtn); acts.appendChild(clr); acts.appendChild(dl);
  bar.appendChild(tools); bar.appendChild(sizeWrap); bar.appendChild(acts);
  var colors = el("div", "padcolors");
  function useColor(c, from, b) {   // b = the swatch, slot or Any color that gets the ring
    P.color = c; P.colorFrom = from;
    colors.querySelectorAll(".padcolor, .padpickwrap").forEach(function (x) { x.classList.toggle("on", x === b); });
  }
  PAD_COLORS.forEach(function (c, k) {
    var b = el("button", "padcolor" + (k === 0 ? " on" : "")); b.type = "button"; b.style.background = c; b.title = "Color " + (k + 1); b.setAttribute("aria-label", "Color " + c);
    b.addEventListener("click", function () { useColor(c, "swatch", b); });
    colors.appendChild(b);
  });
  var pickWrap = el("label", "padpickwrap"), ring = el("span", "padpickring"), dot = el("span", "padpickdot");
  var pick = el("input", "padpick"); pick.type = "color"; pick.value = "#1f2430"; pick.title = "Pick any color"; pick.setAttribute("aria-label", "Pick any color");
  pick.addEventListener("input", function () {   // while the picker is open: draw in the color under the pointer
    dot.style.background = pick.value;
    useColor(pick.value, "pick", pickWrap);
    pickWrap.classList.add("picked");
  });
  pick.addEventListener("change", function () { padRecentAdd(pick.value); });   // the color the student settled on
  ring.appendChild(dot); pickWrap.appendChild(ring); pickWrap.appendChild(document.createTextNode("Any color")); pickWrap.appendChild(pick);
  pickWrap.title = "Pick any color";
  colors.appendChild(pickWrap);
  var recents = el("span", "padrecents"), slots = [];
  recents.setAttribute("role", "group"); recents.setAttribute("aria-label", "Recent colors");
  for (var r = 0; r < PAD_RECENT_MAX; r++) {
    (function (b) {
      b.type = "button";
      b.addEventListener("click", function () { var c = b.getAttribute("data-color"); if (c && !S.locked) useColor(c, "recent", b); });
      slots.push(b); recents.appendChild(b);
    })(el("button", "padcolor padrecent"));
  }
  colors.appendChild(recents);
  P.showRecent = function () {   // an empty slot is a dashed circle that can't be clicked
    var list = padRecentColors();
    slots.forEach(function (b, k) {
      var c = list[k] || "";
      b.classList.toggle("empty", !c);
      b.style.background = c;
      b.disabled = !c || !!S.locked;
      if (c) { b.setAttribute("data-color", c); b.setAttribute("aria-label", "Recent color " + c); b.title = "Recent color"; b.removeAttribute("aria-hidden"); }
      else { b.removeAttribute("data-color"); b.setAttribute("aria-label", "Empty recent color"); b.title = ""; b.setAttribute("aria-hidden", "true"); }
      b.classList.toggle("on", !!c && P.colorFrom === "recent" && P.color === c);
    });
  };
  P.showRecent();
  var wrap = el("div", "padwrap"), cv = el("canvas", "padcanvas"); cv.width = P.w; cv.height = P.h;
  cv.setAttribute("aria-label", "Drawing area for question " + (i + 1)); cv.setAttribute("role", "img");
  wrap.appendChild(cv);
  zone.appendChild(bar); zone.appendChild(colors); zone.appendChild(wrap);
  P.cv = cv; P.cx = cv.getContext("2d", { willReadFrequently: true }); P.wrap = wrap;
  P.cx.fillStyle = "#fff"; P.cx.fillRect(0, 0, P.w, P.h);
  var bgSrc = S.questions[i].img;
  if (bgSrc) {   // the question's picture (Questions tab: Picture) is the paper students draw on
    P.bgWait = true;
    padMeta(i, "Loading the picture to draw on…", "#666");
    padBackground(i, bgSrc, function (im) {
      P.bgWait = false;
      if (im && im.naturalWidth) {
        var w = PAD_BG_W, h = Math.max(100, Math.round(PAD_BG_W * im.naturalHeight / im.naturalWidth));
        P.w = cv.width = w; P.h = cv.height = h; cv.style.aspectRatio = w + " / " + h;
        P.cx.fillStyle = "#fff"; P.cx.fillRect(0, 0, w, h); P.cx.drawImage(im, 0, 0, w, h);
        var bc = document.createElement("canvas"); bc.width = w; bc.height = h; bc.getContext("2d").drawImage(cv, 0, 0);
        P.bg = bc; P.bgPat = P.cx.createPattern(bc, "no-repeat");   // the eraser paints the picture back, not white
        P.undo = []; P.redo = []; padButtons(i);
        padMeta(i, "", "");
      } else {   // couldn't put it on the pad: show it above the pad instead
        var fig = el("figure", "qimg"), pim = el("img"); pim.alt = "Picture for question " + (i + 1);
        cpPicture(pim, bgSrc, i); fig.appendChild(pim); zone.insertBefore(fig, wrap);
        padMeta(i, "", "");
      }
      if (P.loadAfter) { P.loadAfter = false; loadDrawing(i); }
    });
  }
  padButtons(i);
  function pt(e) { var r = cv.getBoundingClientRect(); return { x: (e.clientX - r.left) * P.w / r.width, y: (e.clientY - r.top) * P.h / r.height }; }
  cv.addEventListener("pointerdown", function (e) {
    if (S.locked || e.button > 0 || P.bgWait || P.loading) return;
    e.preventDefault();
    if (P.tool === "text") return;   // labels start on click (below), after the pointer is let go
    clearTimeout(P.timer);   // never save in the middle of a stroke: it saves after this one ends
    var p = pt(e);
    commitText(i);
    padPush(i);
    if (P.tool === "fill") { padFill(P, p); padChanged(i); return; }
    try { cv.setPointerCapture(e.pointerId); } catch (err) {}
    P.down = true; P.start = P.last = p; P.points = [p];
    P.shot = P.cx.getImageData(0, 0, P.w, P.h);
    if (P.tool === "spray") { padSpray(P, p); P.spray = setInterval(function () { padSpray(P, P.last); }, 30); }
    else padStroke(P, p);
  });
  cv.addEventListener("pointermove", function (e) {
    if (!P.down) return;
    var p = pt(e); P.last = p;
    if (P.tool === "spray") return;
    P.points.push(p); padStroke(P, p);
  });
  function up() {
    if (!P.down) return;
    P.down = false; clearInterval(P.spray); P.shot = null;
    padChanged(i);
  }
  cv.addEventListener("click", function (e) {
    if (S.locked || P.loading || P.tool !== "text") return;
    var had = !!P.text;
    commitText(i);
    if (!had) startText(i, pt(e));   // a click while a label is open just finishes that label
  });
  cv.addEventListener("pointerup", up); cv.addEventListener("pointercancel", up); cv.addEventListener("lostpointercapture", up);
  return zone;
}
/** Draws the current stroke or shape from the picture taken when it started, so shapes stretch and the highlighter stays even. */
function padStroke(P, p) {
  var g = P.cx, t = P.tool, s = P.start;
  g.putImageData(P.shot, 0, 0);
  g.save();
  g.lineCap = "round"; g.lineJoin = "round"; g.lineWidth = P.size;
  g.strokeStyle = g.fillStyle = t === "eraser" ? (P.bgPat || "#ffffff") : P.color;
  if (t === "marker") { g.globalAlpha = 0.35; g.lineWidth = P.size * 3; g.lineCap = "butt"; }
  if (t === "eraser") g.lineWidth = P.size * 3;
  if (t === "pen" || t === "marker" || t === "eraser") {
    var pts = P.points;
    g.beginPath(); g.moveTo(pts[0].x, pts[0].y);
    if (pts.length === 1) g.lineTo(pts[0].x + 0.01, pts[0].y);
    for (var k = 1; k < pts.length; k++) g.lineTo(pts[k].x, pts[k].y);
    g.stroke();
  } else if (t === "line" || t === "arrow") {
    g.beginPath(); g.moveTo(s.x, s.y); g.lineTo(p.x, p.y); g.stroke();
    if (t === "arrow") {
      var a = Math.atan2(p.y - s.y, p.x - s.x), h = Math.max(14, P.size * 3.2);
      g.beginPath(); g.moveTo(p.x, p.y);
      g.lineTo(p.x - h * Math.cos(a - 0.45), p.y - h * Math.sin(a - 0.45));
      g.lineTo(p.x - h * Math.cos(a + 0.45), p.y - h * Math.sin(a + 0.45));
      g.closePath(); g.fill();
    }
  } else if (t === "rect") {
    g.strokeRect(Math.min(s.x, p.x), Math.min(s.y, p.y), Math.abs(p.x - s.x), Math.abs(p.y - s.y));
  } else if (t === "oval") {
    g.beginPath();
    g.ellipse((s.x + p.x) / 2, (s.y + p.y) / 2, Math.abs(p.x - s.x) / 2 + 0.5, Math.abs(p.y - s.y) / 2 + 0.5, 0, 0, Math.PI * 2);
    g.stroke();
  }
  g.restore();
}
function padSpray(P, p) {
  var g = P.cx, r = P.size * 2.5;
  P.shot = null;   // spray adds dots; nothing to redraw
  g.fillStyle = P.color;
  for (var k = 0; k < 18; k++) {
    var a = Math.random() * Math.PI * 2, d = Math.sqrt(Math.random()) * r;
    g.fillRect(p.x + Math.cos(a) * d, p.y + Math.sin(a) * d, 1.6, 1.6);
  }
}
/** Paint bucket: fills the touching area of about the same color. */
function padFill(P, p) {
  var x0 = Math.floor(p.x), y0 = Math.floor(p.y);
  if (x0 < 0 || y0 < 0 || x0 >= P.w || y0 >= P.h) return;
  var img = P.cx.getImageData(0, 0, P.w, P.h), d = img.data, at = (y0 * P.w + x0) * 4;
  var r0 = d[at], g0 = d[at + 1], b0 = d[at + 2];
  var c = P.color.replace("#", ""), fr = parseInt(c.substr(0, 2), 16), fg = parseInt(c.substr(2, 2), 16), fb = parseInt(c.substr(4, 2), 16);
  if (Math.abs(fr - r0) + Math.abs(fg - g0) + Math.abs(fb - b0) < 8) return;
  var tol = 90, seen = new Uint8Array(P.w * P.h), stack = [x0, y0];
  function same(k) { return Math.abs(d[k] - r0) + Math.abs(d[k + 1] - g0) + Math.abs(d[k + 2] - b0) <= tol; }
  while (stack.length) {
    var y = stack.pop(), x = stack.pop(), n = y * P.w + x;
    while (x > 0 && !seen[n - 1] && same((n - 1) * 4)) { x--; n--; }
    var upOpen = false, downOpen = false;
    while (x < P.w && !seen[n] && same(n * 4)) {
      seen[n] = 1; d[n * 4] = fr; d[n * 4 + 1] = fg; d[n * 4 + 2] = fb; d[n * 4 + 3] = 255;
      if (y > 0) { var u = n - P.w; if (!seen[u] && same(u * 4)) { if (!upOpen) { stack.push(x, y - 1); upOpen = true; } } else upOpen = false; }
      if (y < P.h - 1) { var w = n + P.w; if (!seen[w] && same(w * 4)) { if (!downOpen) { stack.push(x, y + 1); downOpen = true; } } else downOpen = false; }
      x++; n++;
    }
  }
  P.cx.putImageData(img, 0, 0);
}
/* Labels: click the pad with the Label tool, type, then press Enter (or click somewhere else). */
function startText(i, p) {
  var P = pads[i], box = el("input", "padtext"); box.type = "text"; box.maxLength = 60; box.placeholder = "Type a label, then Enter";
  var fs = Math.round(14 + P.size * 1.4);
  box.style.left = (100 * p.x / P.w) + "%"; box.style.top = (100 * p.y / P.h) + "%";
  box.style.color = P.color === "#ffffff" ? "#1f2430" : P.color;
  P.text = { box: box, p: p, fs: fs, color: P.color };
  P.wrap.appendChild(box);
  var made = Date.now();
  box.focus();
  box.addEventListener("keydown", function (e) { if (e.key === "Enter") { e.preventDefault(); commitText(i); } if (e.key === "Escape") { box.value = ""; commitText(i); } });
  box.addEventListener("blur", function () {
    if (Date.now() - made < 400) { setTimeout(function () { if (P.text && P.text.box === box) box.focus(); }, 0); return; }   // the click that opened it
    setTimeout(function () { if (P.text && P.text.box === box) commitText(i); }, 0);
  });
}
function commitText(i) {
  var P = pads[i];
  if (!P || !P.text) return;
  var t = P.text, words = t.box.value.trim();
  P.text = null; t.box.remove();
  if (!words) return;
  padPush(i);
  var g = P.cx;
  g.save(); g.fillStyle = t.color; g.textBaseline = "top";
  g.font = "600 " + t.fs + "px Poppins, Arial, sans-serif";
  g.fillText(words, t.p.x, t.p.y - t.fs * 0.15);
  g.restore();
  padChanged(i);
}
function padPush(i) {
  var P = pads[i];
  P.undo.push({ img: P.cx.getImageData(0, 0, P.w, P.h), ink: P.ink });
  if (P.undo.length > PAD_UNDO) P.undo.shift();
  P.redo = [];
  padButtons(i);
}
function padUndo(i) {
  var P = pads[i];
  if (S.locked || !P.undo.length) return;
  commitText(i);
  P.redo.push({ img: P.cx.getImageData(0, 0, P.w, P.h), ink: P.ink });
  var h = P.undo.pop(); P.cx.putImageData(h.img, 0, 0); P.ink = h.ink;
  padChanged(i, true);
}
function padRedo(i) {
  var P = pads[i];
  if (S.locked || !P.redo.length) return;
  P.undo.push({ img: P.cx.getImageData(0, 0, P.w, P.h), ink: P.ink });
  var h = P.redo.pop(); P.cx.putImageData(h.img, 0, 0); P.ink = h.ink;
  padChanged(i, true);
}
function padClear(i) {
  var P = pads[i];
  padPush(i);
  P.cx.fillStyle = "#fff"; P.cx.fillRect(0, 0, P.w, P.h);
  if (P.bg) P.cx.drawImage(P.bg, 0, 0);   // back to the blank picture
  P.ink = false;
  padChanged(i, true);
}
function padButtons(i) { var P = pads[i]; if (!P.undoBtn) return; P.undoBtn.disabled = S.locked || P.loading || !P.undo.length; P.redoBtn.disabled = S.locked || P.loading || !P.redo.length; }
/** Something changed on the pad: save it a moment after the student stops. */
function padChanged(i, keepInk) {
  var P = pads[i];
  if (!keepInk) P.ink = true;
  P.dirty = true;
  padButtons(i);
  clearTimeout(P.timer);
  if (!P.ink) { setMeta(i, saved[i] ? "Your pad is empty. Your last saved drawing stays until you draw something new." : "", "#b45f06"); P.dirty = false; return; }
  setMeta(i, "Not saved yet. It saves by itself in a moment.", "#b45f06");
  P.timer = setTimeout(function () { saveDrawing(i); }, padSaveDelay(P));
  updateReminders();
}
/** How long until this pad saves: PAD_SAVE_MS after the student stops, and never sooner than PAD_SAVE_GAP_MS after its last save. */
function padSaveDelay(P) { return Math.max(PAD_SAVE_MS, P.lastSave + PAD_SAVE_GAP_MS - Date.now()); }
/** Saves the drawing (see WHEN IT SAVES). now = right away: the student is leaving the tab or pressed I'm finished. */
function saveDrawing(i, now) {
  var P = pads[i];
  if (!P) return;
  clearTimeout(P.timer); P.timer = 0;
  if (S.locked || P.loading || !P.ink || !P.dirty) return;   // P.loading: the saved drawing isn't back on the pad yet
  if (uploading[i]) { if (now) P.saveNext = true; return; }   // when this save ends, the next one is set up (padSaveMore)
  if (!now && P.down) { P.timer = setTimeout(function () { saveDrawing(i); }, PAD_SAVE_MS); return; }
  if (!now && Date.now() - P.lastSave < PAD_SAVE_GAP_MS) { P.timer = setTimeout(function () { saveDrawing(i); }, padSaveDelay(P)); return; }
  var url = P.cv.toDataURL("image/png"), mime = "image/png";
  if (url.length > 2500000) { url = P.cv.toDataURL("image/jpeg", 0.9); mime = "image/jpeg"; }
  P.dirty = false; P.saveNext = false; P.lastSave = Date.now();
  uploading[i] = true; saving["u" + i] = true;
  setMeta(i, "Saving your drawing…", "#666");
  padUpload(i, url.split(",")[1], mime, 0, function (resp) {
    uploading[i] = false; saving["u" + i] = false; P.waitN = 0;
    saved[i] = draftSaved[i] = resp.url || "drawn";
    paint(i, resp.result);
    if (typeof resp.grade === "number") S.grade = resp.grade;
    updateProgress(); updateReminders();
    if (!P.dirty) setMeta(i, "Drawing saved " + stamp() + ".", "#38761d");
    padSaveMore(i);
  }, function (err) {
    uploading[i] = false; saving["u" + i] = false; P.dirty = true;
    if (closedMidway(err)) { P.saveNext = false; setMeta(i, "Not saved: this assignment is closed.", "#cc0000"); return; }
    if (cpIsSignInError(err)) { signedOutMidway(); setMeta(i, "Not saved: sign in again, and your drawing saves by itself.", "#cc0000"); padSaveLater(i); return; }
    if (!isRetryable(err)) { P.saveNext = false; setMeta(i, String((err && err.message) || err || "").replace(/^(UPLOAD|BUSY|NETWORK): /, "") || "Your drawing didn't save.", "#cc0000"); return; }
    setMeta(i, "Your drawing isn't saved yet. It keeps trying by itself, so keep this page open.", "#cc0000");
    padSaveLater(i);
  });
}
/** One save, tried again quickly a few times when the sheet is busy. Not when it says this hour's saves are used up (padTooMany):
    trying again in a second can't help then, so padSaveLater waits longer. */
function padUpload(i, data, mime, n, ok, fail) {
  api.upload(i, data, mime, ok, function (err) {
    if (n < PAD_QUICK_RETRY.length && isRetryable(err) && !padTooMany(err)) {
      setMeta(i, "Saving your drawing… (lots of students saving, so hang on)", "#666");
      setTimeout(function () { padUpload(i, data, mime, n + 1, ok, fail); }, PAD_QUICK_RETRY[n] + Math.floor(Math.random() * PAD_QUICK_RETRY[n] / 2));
    } else fail(err);
  });
}
/** The sheet refused the save because this student already saved a lot this hour (Code.gs UPLOAD_LIMIT_NOTE, or an older sheet's message). */
function padTooMany(err) { return /\ba lot\b/i.test(String((err && err.message) || err || "")); }
/** A save just ended: save again at once if the student is leaving (saveNext), or soon if they drew more meanwhile. */
function padSaveMore(i) {
  var P = pads[i];
  if (P.saveNext) saveDrawing(i, true);
  else if (P.dirty) { clearTimeout(P.timer); P.timer = setTimeout(function () { saveDrawing(i); }, padSaveDelay(P)); }
}
/** A save that failed tries again by itself: in about 15 s (PAD_RETRY_MS), then 30, 45, and every minute after that (more drawing tries sooner). */
function padSaveLater(i) {
  var P = pads[i], n = P.waitN = (P.waitN || 0) + 1;
  P.saveNext = false;
  clearTimeout(P.timer);
  P.timer = setTimeout(function () { saveDrawing(i); }, Math.min(4 * PAD_RETRY_MS, PAD_RETRY_MS * n) + Math.floor(Math.random() * PAD_RETRY_MS / 3));
}
/** After a reload: put the saved drawing back on the pad so the student can keep working on it.
    Until it's back the pad is covered and takes no drawing (2026.11.05c): before, the pad was blank and open for a few seconds,
    and a student who drew in that time started a new drawing that saved over the old one. If it can't be shown, the saved
    drawing stays saved and the cover offers Try again, or Draw a new one (which replaces it once the new one saves). */
function loadDrawing(i) {
  var P = pads[i];
  if (!api.myUpload || !P) return;
  P.loading = true; padButtons(i);
  padCover(i, "Loading your saved drawing…");
  if (P.bgWait) { P.loadAfter = true; return; }   // after the picture is on the pad
  setMeta(i, "Loading your drawing…", "#666");
  withRetry(function (ok, fail) { api.myUpload(i, ok, fail); }, function (r) {
    if (!r || !/^image\/(png|jpeg|gif|webp)$/.test(String(r.mime)) || typeof r.data !== "string") { padLoadFailed(i, "Your saved drawing couldn't be found."); return; }
    var img = new Image();
    img.onload = function () {
      P.cx.drawImage(img, 0, 0, P.w, P.h); P.ink = true; P.dirty = false;
      P.loading = false; P.undo = []; P.redo = []; padButtons(i); padCover(i, null);
      setMeta(i, "Your drawing is saved. Keep drawing to change it.", "#38761d");
    };
    img.onerror = function () { padLoadFailed(i, "Your saved drawing couldn't be shown."); };
    img.src = "data:" + r.mime + ";base64," + r.data;
  }, function (err) {
    if (cpIsSignInError(err)) signedOutMidway();
    padLoadFailed(i, "Your saved drawing didn't load.");
  }, 0, function () { padCover(i, "Still loading your saved drawing (lots of students right now)…"); });
}
/** The cover over a pad: text while the saved drawing loads, text + buttons when it didn't (failed), null = take it away. */
function padCover(i, text, failed) {
  var P = pads[i];
  if (!P.cover) { P.cover = el("div", "padcover"); P.cover.setAttribute("role", "status"); P.wrap.appendChild(P.cover); }
  P.cover.hidden = text == null;
  P.cover.textContent = "";
  if (text == null) return;
  P.cover.appendChild(el("div", null, text));
  if (!failed) return;
  var row = el("div", "padcoverbtns"), again = el("button", null, "Try again");
  again.type = "button";
  again.addEventListener("click", function () { loadDrawing(i); });
  row.appendChild(again);
  if (!S.locked) {
    var fresh = el("button", "secondary", "Draw a new one");
    fresh.type = "button";
    fresh.addEventListener("click", function () {
      askConfirm("Start a new drawing? Once it saves, it takes the place of the drawing you saved before.", function () {
        P.loading = false; padButtons(i); padCover(i, null);
        setMeta(i, "Your saved drawing stays until you draw something new.", "#b45f06");
      }, "Draw a new one", "Cancel");
    });
    row.appendChild(fresh);
  }
  P.cover.appendChild(row);
}
/** The saved drawing couldn't be put back on the pad: it is still saved, and nothing replaces it unless the student chooses to. */
function padLoadFailed(i, why) {
  padCover(i, why + " It is still saved.", true);
  setMeta(i, why + " Press Try again.", "#cc0000");
}
/** I'm finished, or the student leaves the tab: save any drawing that hasn't been saved yet, right away. */
function flushDrawings() { Object.keys(pads).forEach(function (k) { if (pads[k].dirty) saveDrawing(Number(k), true); }); }
/** Another tab, the laptop lid, the app switcher, closing the page: drawings that haven't saved save now (see WHEN IT SAVES). */
function padLeaving() { if (S && !S.locked && document.visibilityState === "hidden") flushDrawings(); }
document.addEventListener("visibilitychange", padLeaving);
window.addEventListener("pagehide", function () { if (S && !S.locked) flushDrawings(); });
/* ============================== (@@PAD-END) ============================== */

  /* ---------- this program's part ---------- */
  // UNDO on a Chromebook: every step is a whole picture in memory, so a pad on a big picture keeps fewer (3 at least, about 40 MB in
  // all), and a pad that is not on the screen keeps its last 3.
  var UNDO_BYTES = 40 * 1024 * 1024, UNDO_AWAY = 3;
  padPush = (function (push) {
    return function (i) {
      push(i);
      var P = pads[i], most = Math.max(UNDO_AWAY, Math.floor(UNDO_BYTES / (P.w * P.h * 4)));
      while (P.undo.length > most) P.undo.shift();
    };
  })(padPush);
  // The paper is covered while the question's picture comes, like it is for a saved drawing.
  padBackground = (function (get) {
    return function (i, src, done) {
      get(i, src, function (im) { done(im); if (!pads[i].loading) padCover(i, null); fit(i); });
    };
  })(padBackground);

  // AN EMPTY PAD (Clear, or Undo back to nothing). When the teacher may already have a drawing, the empty paper is saved over it, so a
  // student can take a drawing back (this page always worked that way). When nothing was ever saved there is nothing to do.
  function blankGoes(i) { return !!saved[i] || !!uploading[i] || !!spots[i].maybe; }
  padChanged = (function (change) {
    return function (i, keepInk) {
      change(i, keepInk);
      var P = pads[i];
      if (P.ink || !blankGoes(i)) return;
      P.dirty = true;
      setMeta(i, 'Your pad is empty. It saves that way in a moment. Undo brings your drawing back.', '#b45f06');
      P.timer = setTimeout(function () { saveDrawing(i); }, padSaveDelay(P));
    };
  })(padChanged);
  saveDrawing = (function (save) {
    return function (i, now) {
      var P = pads[i];
      if (!P || P.ink || !P.dirty) { save(i, now); return; }
      if (!blankGoes(i)) { clearTimeout(P.timer); P.timer = 0; P.dirty = false; setMeta(i, ''); return; }
      P.ink = true;   // the pad saves only when there is ink
      try { save(i, now); } finally { P.ink = false; }
    };
  })(saveDrawing);

  // A LABEL stays whole: near the right or bottom edge the typing box and then the words move back onto the paper, and words wider than
  // the paper get smaller.
  startText = (function (start) {
    return function (i, p) {
      start(i, p);
      var P = pads[i], box = P.text.box, w = P.wrap.clientWidth, h = P.wrap.clientHeight;
      box.style.maxWidth = '100%';
      if (box.offsetLeft + box.offsetWidth > w) box.style.left = Math.max(0, w - box.offsetWidth) + 'px';
      if (box.offsetTop + box.offsetHeight > h) box.style.top = Math.max(0, h - box.offsetHeight) + 'px';
    };
  })(startText);
  commitText = (function (commit) {
    return function (i) {
      var P = pads[i], t = P && P.text, words = t ? t.box.value.trim() : '';
      if (words) {
        var g = P.cx, wide = function () { g.font = '600 ' + t.fs + 'px Poppins, Arial, sans-serif'; return g.measureText(words).width + 6; }, w;
        g.save();
        while ((w = wide()) > P.w && t.fs > 8) t.fs--;
        g.restore();
        t.p = { x: Math.max(0, Math.min(t.p.x, P.w - w)), y: Math.max(0, Math.min(t.p.y, P.h - t.fs * 1.2)) };
      }
      commit(i);
    };
  })(commitText);

  function make(it) {
    var i = nextKey++, say = el('p', 'sck-ts-dstate'), s = spots[i] = { it: it, say: say, stop: '', maybe: false, over: false, zone: null };
    keys[it.id] = i;
    S.questions[i] = { img: it.img || '' };
    say.setAttribute('aria-live', 'polite');
    s.zone = drawBox(i);
    s.zone.id = 'sckPad' + i;
    var P = pads[i], cv = P.cv;
    if (P.bgWait) padCover(i, 'Getting the picture to draw on...');
    s.zone.appendChild(say);
    var tools = s.zone.querySelector('.padbar');
    tools.setAttribute('role', 'toolbar'); tools.setAttribute('aria-label', 'Drawing tools');
    if (!H.canDownload()) { var dl = s.zone.querySelector('[title="Download my drawing"]'); if (dl) dl.remove(); }
    // which tool and color are picked, for a screen reader too
    var pressed = function () { s.zone.querySelectorAll('.padbtn[data-tool], .padcolor').forEach(function (b) { b.setAttribute('aria-pressed', b.classList.contains('on') ? 'true' : 'false'); }); };
    s.zone.addEventListener('click', function () {
      pressed();
      var label = s.zone.querySelector('input.padtext');
      if (label && !label.spellcheck) return;
      if (label) { label.spellcheck = false; label.autocomplete = 'off'; label.setAttribute('aria-label', 'Type a label for your drawing, then press Enter'); }
    });
    pressed();
    keyboard(i, cv, s.zone);
    return i;
  }
  // KEYBOARD: Ctrl+Z and Ctrl+Y anywhere on the pad. On the paper the arrow keys move a ring (Shift = bigger steps) and Space or Enter
  // starts and stops drawing with the picked tool; with the Label tool it opens a label there.
  function keyboard(i, cv, zone) {
    var P = pads[i], at = null, ring = el('span', 'sck-ts-dring'), tip = el('span', 'sck-ts-dtip', 'Arrow keys move. Space starts and stops drawing.');
    ring.hidden = tip.hidden = true;
    P.wrap.appendChild(ring); P.wrap.appendChild(tip);
    cv.tabIndex = 0;
    var send = function (type) {
      var r = cv.getBoundingClientRect(), Ev = type === 'click' ? MouseEvent : window.PointerEvent;
      cv.dispatchEvent(new Ev(type, { bubbles: true, cancelable: true, button: 0, clientX: r.left + at.x * r.width / P.w, clientY: r.top + at.y * r.height / P.h }));
    };
    var place = function () { ring.style.left = 100 * at.x / P.w + '%'; ring.style.top = 100 * at.y / P.h + '%'; ring.classList.toggle('down', !!P.down); };
    cv.addEventListener('focus', function () { if (!cv.matches(':focus-visible')) return; at = at || { x: P.w / 2, y: P.h / 2 }; ring.hidden = tip.hidden = false; place(); });
    cv.addEventListener('blur', function () { ring.hidden = tip.hidden = true; if (P.down) cv.dispatchEvent(new Event('pointerup')); });
    cv.addEventListener('pointerdown', function (e) { if (e.isTrusted) { ring.hidden = tip.hidden = true; if (P.tool !== 'text') cv.focus({ preventScroll: true, focusVisible: false }); } });
    zone.addEventListener('keydown', function (e) {
      if (e.target.classList.contains('padtext')) return;
      var k = e.key.toLowerCase();
      if ((e.ctrlKey || e.metaKey) && (k === 'z' || k === 'y')) { e.preventDefault(); if (P.down) return; if (k === 'y' || e.shiftKey) padRedo(i); else padUndo(i); return; }
      if (e.target !== cv || e.ctrlKey || e.metaKey || e.altKey) return;
      var step = e.shiftKey ? 50 : 10, d = { arrowleft: [-step, 0], arrowright: [step, 0], arrowup: [0, -step], arrowdown: [0, step] }[k];
      if (!d && k !== ' ' && k !== 'enter') return;
      e.preventDefault();
      at = at || { x: P.w / 2, y: P.h / 2 };
      ring.hidden = tip.hidden = false;
      if (d) { at.x = Math.max(0, Math.min(P.w - 1, at.x + d[0])); at.y = Math.max(0, Math.min(P.h - 1, at.y + d[1])); if (P.down) send('pointermove'); }
      else if (!e.repeat) { if (P.tool === 'text') send('click'); else send(P.down ? 'pointerup' : 'pointerdown'); }
      place();
    });
  }
  // The paper is as big as fits above the bottom bar, so nothing scrolls on a Chromebook (assessments/pad-adapter.css puts the
  // tools beside it when there is room).
  var LEAST = 220, EMBED_H = 400;
  function fit(i) {
    var P = pads[i], s = spots[i];
    if (!s || !s.zone || !s.zone.isConnected || !P.wrap.clientWidth) return;
    P.wrap.style.maxWidth = '';
    var tall = P.wrap.clientWidth * P.h / P.w, most = tall;
    if (H.embed) most = EMBED_H;   // the editor's frame grows with the question: a set size
    else { var over = H.over(s.zone); if (over > 0) most = Math.max(LEAST, tall - over / H.zoom()); }
    if (most < tall) P.wrap.style.maxWidth = Math.floor(most * P.w / P.h) + 'px';
  }
  function fitShown() { Object.keys(spots).forEach(function (i) { fit(i); }); }
  window.addEventListener('resize', fitShown);
  // a style or the dark page was picked: its bars and edges can be taller or shorter
  if (window.MutationObserver) new MutationObserver(function () { requestAnimationFrame(fitShown); }).observe(document.documentElement, { attributes: true, attributeFilter: ['data-style', 'data-theme', 'class'] });
  var watch = window.ResizeObserver ? new ResizeObserver(fitShown) : null;   // the help bar opening above the question

  function rest(i) {   // off the screen: finish the stroke and the label, keep a short undo
    var P = pads[i];
    if (P.down) P.cv.dispatchEvent(new Event('pointerup'));
    commitText(i);
    P.undo = P.undo.slice(-UNDO_AWAY); P.redo = P.redo.slice(-UNDO_AWAY);
    padButtons(i);
  }
  function unsaved(i) { return pads[i].dirty && (pads[i].ink || blankGoes(i)) || !!uploading[i] || !!(pads[i].text && pads[i].text.box.value.trim()); }
  function each(fn) { Object.keys(keys).forEach(function (id) { fn(keys[id]); }); }

  return {
    // The question's pad, in area. answer = the link of the drawing saved before ('' = none)
    show: function (it, area, answer, qNo) {
      var i = keys[it.id], fresh = !i, box = el('div', 'sck-ts-draw');
      if (fresh) i = make(it);
      S.qNum[i] = qNo;
      each(function (k) { if (k !== i) rest(k); });
      box.appendChild(spots[i].zone);
      area.appendChild(box);
      pads[i].cv.setAttribute('aria-label', 'Drawing area for question ' + qNo + '. Draw with a mouse, a finger or a pen, or with the arrow keys and Space.');
      if (fresh && answer && !H.preview) { saved[i] = draftSaved[i] = answer; loadDrawing(i); }
      spots[i].zone.classList.toggle('viewonly', !!H.closed());
      padButtons(i); pads[i].showRecent();
      if (watch) { watch.disconnect(); if (H.help()) watch.observe(H.help()); }
      return { fit: function () { fit(i); } };
    },
    leave: function (it) { var i = keys[it.id]; if (i) { rest(i); saveDrawing(i); } },
    has: function (it) { var i = keys[it.id]; return !!i && pads[i].ink; },
    waiting: function () { var n = false; if (!H.preview) each(function (i) { if (unsaved(i) && !spots[i].stop) n = true; }); return n; },
    saveAll: function () { each(function (i) { commitText(i); if (pads[i].dirty) saveDrawing(i, true); }); },
    // Before submitting: every drawing saved, then done(true), or done(false) when one still isn't after ms. The paper takes no more
    // strokes meanwhile.
    flush: function (ms, done) {
      var end = Date.now() + ms, asked = 0, still = function (on) { each(function (i) { spots[i].zone.inert = on; }); };
      if (H.preview) { done(true); return; }
      each(rest);
      still(true);
      (function look() {
        var left = false;
        each(function (i) { if (unsaved(i) && !spots[i].stop) left = true; });
        if (!left || Date.now() >= end) { still(false); done(!left); return; }
        if (Date.now() - asked > 3000) { asked = Date.now(); each(function (i) { if (pads[i].dirty && !uploading[i] && !spots[i].stop) saveDrawing(i, true); }); }
        setTimeout(look, 150);
      })();
    },
    // A new try with blank answers: every pad starts over, and a drawing still waiting to be saved is dropped
    reset: function () {
      each(function (i) { clearTimeout(pads[i].timer); pads[i] = { dirty: false, undo: [], redo: [] }; S.questions[i] = null; spots[i].over = true; spots[i].zone = null; });
      keys = {};
    },

    /* The scratch pad (drawing on the page itself): the same tools where they make sense on see-through paper. Strokes are kept as
       points, so they stay with the question when the window changes size. */
    scratchBar: function (mine) {
      var bar = el('div', 'sck-ts-scratch'), T = SCRATCH, tools = el('span', 'padgroup'), colors = el('span', 'padgroup'), acts = el('span', 'padgroup');
      var show = function () {
        tools.querySelectorAll('button').forEach(function (b) { var on = b.getAttribute('data-tool') === T.tool; b.classList.toggle('on', on); b.setAttribute('aria-pressed', on ? 'true' : 'false'); });
        colors.querySelectorAll('button').forEach(function (b) { var on = b.getAttribute('data-color') === T.color; b.classList.toggle('on', on); b.setAttribute('aria-pressed', on ? 'true' : 'false'); });
      };
      PAD_TOOLS.forEach(function (t) {
        if (/^(spray|fill|text)$/.test(t[0])) return;
        var b = padBtn(t[1], t[2], function () { T.tool = t[0]; show(); });
        b.setAttribute('data-tool', t[0]); tools.appendChild(b);
      });
      PAD_COLORS.forEach(function (c) {
        var b = el('button', 'padcolor'); b.type = 'button'; b.style.background = c; b.setAttribute('data-color', c); b.setAttribute('aria-label', 'Color ' + c);
        b.addEventListener('click', function () { T.color = c; if (T.tool === 'eraser') T.tool = 'pen'; show(); });
        colors.appendChild(b);
      });
      var size = el('input', 'padsize'); size.type = 'range'; size.min = 2; size.max = 24; size.value = T.size; size.setAttribute('aria-label', 'Size');
      size.addEventListener('input', function () { T.size = Number(size.value); });
      [['Undo', 'undo', function (p) { if (p.strokes.length) p.undone.push(p.strokes.pop()); else if (p.wiped) { p.strokes = p.wiped; p.wiped = null; } }],
        ['Redo', 'redo', function (p) { if (p.undone.length) p.strokes.push(p.undone.pop()); }],
        ['Clear the drawing', 'clear', function (p) { if (p.strokes.length) { p.wiped = p.strokes; p.strokes = []; p.undone = []; } }]].forEach(function (a) {
        acts.appendChild(padBtn(a[0], PAD_ICONS[a[1]], function () { var p = mine(); if (!p) return; p.undone = p.undone || []; a[2](p); p.draw(); }));
      });
      [tools, size, colors, acts].forEach(function (x) { bar.appendChild(x); });
      show();
      return bar;
    },
    scratchStroke: function (p, pt) { var s = { tool: SCRATCH.tool, color: SCRATCH.color, size: SCRATCH.size, pts: [pt] }; p.strokes.push(s); p.undone = []; p.wiped = null; return s; },
    // every stroke again, on a cleared context whose middle is mid
    scratchInk: function (ctx, strokes, mid) {
      strokes.forEach(function (s) {
        var pts = s.pts.map(function (q) { return { x: q[0] + mid, y: q[1] }; });
        ctx.save();
        if (s.tool === 'eraser') ctx.globalCompositeOperation = 'destination-out';
        padStroke({ cx: ctx, tool: s.tool, color: s.color, size: s.size, start: pts[0], points: pts, shot: null }, pts[pts.length - 1]);
        ctx.restore();
      });
    },
    // padStroke puts the picture from before the stroke back first; the scratch pad draws every stroke again instead
    scratchReady: function (ctx) { ctx.putImageData = function () {}; }
  };
};
var SCRATCH = { tool: 'pen', color: '#e03131', size: 3 };
})();
