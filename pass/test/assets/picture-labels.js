/* PICTURE LABELS (2026-12-22): a picture with label boxes on it, on the student page (Drag labels, Label a picture) and in the
   teacher's editor. Every picture gets a real size (a small one, or an SVG that has none, is drawn big enough to work on), and
   every box fits its words: the longest word on one line, never cut, centered on its spot, inside the picture, and not on top of
   another box when there is room.
     PIC_LABELS({ wrap, img, holder, nodes, boxes, reserve | maxH, minW, minH, cells }) -> refit()
       wrap    the box around the picture (position: relative), holder  what its width comes from (else wrap's parent)
       nodes   one element per box: a button, words, or one with a textarea to type in
       boxes   [{ x, y, w, h }] in % of the picture (left out: read from each node's own left, top, width, height)
       reserve how much of the screen's height other things need; or maxH, the most the picture may take
       cells   true for a table to fill in: the picture stays big enough for its rows, and the words get small enough that a
               box stays in its own cell (it still grows for a long answer), so the headings are never covered
   wrap.plMost(h) = the picture at most h px high from now on (0 = as above): the student page's way to make the question fit.
   refit() after the words in a box change (typing is noticed by itself). */
(function () {
  var WORK = 640, GAP = 3, ROW = 20;   // ROW: the lowest a box of a table gets, in px; a picture smaller than WORK px wide is drawn up to that wide
  function px(v) { return parseFloat(v) || 0; }
  function clamp(v, a, b) { return Math.max(a, Math.min(b, v)); }

  function labels(o) {
    var wrap = o.wrap, img = o.img, holder = o.holder || wrap.parentNode, nodes = o.nodes || [], mirror = null, seen = '', most = 0;
    var boxes = o.boxes || nodes.map(function (n) { return { x: px(n.style.left), y: px(n.style.top), w: px(n.style.width), h: px(n.style.height) }; });
    wrap.classList.add('pl-wrap');

    // The size of what is in one box: need(w) = its height when it is w wide, most = all on one line, least = its longest word
    function sizer(node) {
      var type = node.matches('textarea,input') ? node : node.querySelector('textarea,input'), n = node, more = 0;
      if (type) {
        type.style.paddingTop = '';
        if (!mirror) { mirror = document.createElement('div'); mirror.className = 'pl-mirror'; mirror.setAttribute('aria-hidden', 'true'); wrap.appendChild(mirror); }
        var a = getComputedStyle(node), t = getComputedStyle(type);
        ['fontFamily', 'fontSize', 'fontWeight', 'letterSpacing', 'lineHeight'].forEach(function (k) { mirror.style[k] = t[k]; });
        ['Top', 'Right', 'Bottom', 'Left'].forEach(function (k) { mirror.style['padding' + k] = a['padding' + k]; mirror.style['border' + k + 'Width'] = a['border' + k + 'Width']; });
        mirror.textContent = type.value || type.placeholder || ' ';
        n = mirror; more = 3;   // room for the cursor
      }
      var wide = function (w) { n.style.width = w; return Math.ceil(n.offsetWidth) + more; };
      n.style.height = 'auto'; n.style.minWidth = '0'; n.style.maxWidth = 'none';
      return { type: type, most: wide('max-content'), least: wide('min-content'), need: function (w) { n.style.width = w - more + 'px'; n.style.height = 'auto'; return Math.ceil(n.offsetHeight); } };
    }

    function fit() {
      if (!wrap.isConnected || !holder) return;
      var hs = getComputedStyle(holder), room = holder.clientWidth - px(hs.paddingLeft) - px(hs.paddingRight);
      if (room < 20) return;
      var zoom = wrap.offsetWidth ? wrap.getBoundingClientRect().width / wrap.offsetWidth || 1 : 1;
      var nw = img.naturalWidth, nh = img.naturalHeight, tall = o.maxH || Math.max(180, window.innerHeight / zoom - (o.reserve || 280));
      if (most) tall = Math.min(tall, most);
      if (o.cells) tall = Math.max(tall, ROW * 100 / boxes.reduce(function (m, b) { return Math.min(m, b.h || 10); }, 100));
      if (!nw || !nh) { nw = 480; nh = 270; }   // still loading, or it can't be shown: the boxes still work
      var W = Math.floor(Math.min(room, tall * nw / nh, Math.max(nw, WORK))), H = Math.round(W * nh / nw);
      wrap.style.width = W + 'px'; img.style.width = W + 'px'; img.style.height = H + 'px';
      var all = nodes.map(function (node, k) {
        var b = boxes[k];
        if (o.cells) { node.style.minHeight = '0'; node.style.padding = '0 4px'; node.style.lineHeight = '1.2'; node.style.fontSize = clamp(((b.h || 10) * H / 100 - 5) / 1.2, 11.5, 14.7) + 'px'; }
        var s = sizer(node), w0 = Math.max(o.cells ? 0 : o.minW || 0, b.w * W / 100);
        if (o.cells && s.most > w0) { node.style.fontSize = Math.max(9.5, parseFloat(node.style.fontSize) * (w0 - 16) / Math.max(1, s.most - 15)) + 'px'; s = sizer(node); }   // a long name: smaller first
        var h0 = Math.max(o.cells ? 0 : o.minH || 0, (b.h || 10) * H / 100), r = { cx: (Number(b.x) + b.w / 2) * W / 100, cy: (Number(b.y) + (b.h || 10) / 2) * H / 100 };
        r.size = function (wish) { r.w = Math.min(W - 2, Math.max(w0, s.least, Math.min(s.most, wish))); var tall1 = s.need(r.w); r.h = Math.min(H - 2, Math.max(h0, tall1)); r.gap = Math.max(0, (r.h - tall1) / 2); };
        r.type = s.type;
        r.slim = function () { var w = r.w; r.size(0); return r.w < w; };
        r.put = function (x, y) { r.x = clamp(x, 1, Math.max(1, W - r.w - 1)); r.y = clamp(y, 1, Math.max(1, H - r.h - 1)); };
        r.home = function () { r.put(r.cx - r.w / 2, r.cy - r.h / 2); };
        r.size(W * 0.34); r.home();
        return r;
      });
      // two boxes on top of each other: first narrower (words on two lines), then moved apart as little as it takes
      var hits = function (fn) {
        var n = 0;
        for (var i = 0; i < all.length; i++) for (var j = i + 1; j < all.length; j++) {
          var a = all[i], b = all[j], ox = Math.min(a.x + a.w, b.x + b.w) - Math.max(a.x, b.x) + GAP, oy = Math.min(a.y + a.h, b.y + b.h) - Math.max(a.y, b.y) + GAP;
          if (ox > 0.5 && oy > 0.5) { n++; fn(a, b, ox, oy); }
        }
        return n;
      };
      hits(function (a, b) { [a, b].forEach(function (r) { if (r.slim()) r.home(); }); });
      for (var turn = 0; turn < 160; turn++) {
        var side = turn % 80 >= 40;   // stuck against the edge of the picture: try the other way
        if (!hits(function (a, b, ox, oy) {
          var flat = (ox < oy) !== side;
          if (flat) { var dx = a.x + a.w / 2 <= b.x + b.w / 2 ? 1 : -1; a.put(a.x - dx * ox / 2, a.y); b.put(b.x + dx * ox / 2, b.y); }
          else { var dy = a.y + a.h / 2 <= b.y + b.h / 2 ? 1 : -1; a.put(a.x, a.y - dy * oy / 2); b.put(b.x, b.y + dy * oy / 2); }
        })) break;
      }
      all.forEach(function (r, k) {
        var s = nodes[k].style;
        s.minWidth = '0'; s.maxWidth = 'none'; s.transform = 'none';
        s.left = r.x + 'px'; s.top = r.y + 'px'; s.width = r.w + 'px'; s.height = r.h + 'px';
        if (r.type && r.gap) r.type.style.paddingTop = px(getComputedStyle(r.type).paddingTop) + Math.floor(r.gap) + 'px';   // typed words sit in the middle too
      });
      seen = holder.clientWidth + '|' + window.innerHeight + '|' + zoom;
    }

    wrap.plMost = function (h) { if (h !== most) { most = h; fit(); } };
    // a picture on a label (or the picture itself) loads late, so it is measured again then
    wrap.addEventListener('load', fit, true);
    wrap.addEventListener('error', fit, true);
    wrap.addEventListener('input', fit);
    if (window.ResizeObserver) new ResizeObserver(function () {
      var z = wrap.offsetWidth ? wrap.getBoundingClientRect().width / wrap.offsetWidth || 1 : 1;
      if (seen !== holder.clientWidth + '|' + window.innerHeight + '|' + z) fit();
    }).observe(holder);
    var turned = function () { if (wrap.isConnected) fit(); else if (seen) window.removeEventListener('resize', turned); };
    window.addEventListener('resize', turned);
    if (document.fonts && document.fonts.ready) document.fonts.ready.then(fit);
    fit();
    return fit;
  }
  window.PIC_LABELS = labels;
})();
