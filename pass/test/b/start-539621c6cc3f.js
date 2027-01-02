/* assets/test-loading.js */
/* THE LOADING SCREEN (Donny, 2026-12-31: "add some kind of loading progress when signing into assignments so that students know the screen is
   not frozen"). It is up before anything else on the student page (first script in the head), follows what is really going on, and goes away the
   moment the assignment is drawn. window.SCK_LOAD:
     step('files' | 'sign' | 'open' | 'ready')   where it is now; the bar never goes back, not even over the trip to Google and back
     done()    the page is there    problem()    something else (a message, the sign-in card) takes its place
   The bar is honest about not knowing: inside a step it slows down as it goes and never reaches the end before the assignment does. After 8 seconds it
   says that it is still working, after 25 there is a Try again button. Pictures: assets/loading/. No words here name a test or a student. */
(function () {
  'use strict';
  var IMG = window.SCK_LOAD_IMG || '/pass/test/assets/loading/', LOOK = window.SCK_LOAD_LOOK || '', KEY = 'ps8-loading';
  // each step: what it says, where the bar starts, where it slows down to, and about how long it takes (ms)
  var STEPS = { files: ['Getting the page', 0, 0.16, 500], sign: ['Signing you in', 0.16, 0.52, 1800], open: ['Opening your assignment', 0.36, 0.94, 1900], ready: ['Here it is!', 1, 1, 1] };
  var ORDER = ['files', 'sign', 'open', 'ready'];
  var INK = '#1b2433', C = { sage: '#8d9f6b', gold: '#e3a93f', coral: '#d0694b', blue: '#56799b', cream: '#f8ecd3', plum: '#8d6a93', soil: '#7d5d47' };

  /* ---------------- the looks: html, and move(box, p 0..1, is the sign-in done) ---------------- */
  function img(name, w, h, cls) { return '<img class="' + cls + '" src="' + IMG + name + '" width="' + w + '" height="' + h + '" alt="">'; }
  function bar() { return '<div class="ld-bar"><i></i></div>'; }
  function moveBar(b, p) { b.querySelector('.ld-bar i').style.width = (p * 100).toFixed(1) + '%'; }
  function sparks(x, y) { return '<g stroke="' + INK + '" stroke-width="4" stroke-linecap="round"><path d="M' + (x - 22) + ' ' + (y + 6) + 'l-9 -8"/><path d="M' + x + ' ' + y + 'v-14"/><path d="M' + (x + 22) + ' ' + (y + 6) + 'l9 -8"/></g>'; }
  var TUBES = [C.blue, C.sage, C.gold, C.coral, C.plum];
  var LOOKS = {
    // 1. Mr. LaMarr heats a sample while five test tubes fill
    burner: {
      html: function () {
        var t = TUBES.map(function (c, i) {
          var x = 26 + i * 62, tube = 'M' + x + ' 14h34v74a17 17 0 0 1 -34 0z';
          return '<clipPath id="ldT' + i + '"><path d="' + tube + '"/></clipPath><path d="' + tube + '" fill="#fff"/><g clip-path="url(#ldT' + i + ')"><g class="ld-liq"><path d="M' + (x - 6) + ' 6q11.500 -6 23 0t23 0v110h-46z" fill="' + c + '"/>' +
            '<circle class="ld-bub b1" cx="' + (x + 11) + '" cy="84" r="3"/><circle class="ld-bub b2" cx="' + (x + 23) + '" cy="88" r="2.200"/></g></g><path d="' + tube + '" fill="none" stroke="' + INK + '" stroke-width="4"/><path d="M' + (x - 5) + ' 14h44" stroke="' + INK + '" stroke-width="5" stroke-linecap="round"/><path d="M' + (x + 8) + ' 26v36" stroke="#fff" stroke-opacity=".6" stroke-width="4" stroke-linecap="round"/>';
        }).join('');
        return '<div class="ld-guy">' + '<span class="ld-glow"></span>' + img('lamarr.png', 278, 230, 'ld-lamarr') + '<span class="ld-puff p1"></span><span class="ld-puff p2"></span><span class="ld-puff p3"></span></div>' +
          '<svg class="ld-tubes" viewBox="0 0 336 128" width="336" height="128" aria-hidden="true">' + t + '<rect x="6" y="52" width="324" height="13" rx="5" fill="#c79a63" fill-opacity=".92" stroke="' + INK + '" stroke-width="4"/><path d="M12 118h312" stroke="' + INK + '" stroke-width="6" stroke-linecap="round"/><path d="M12 54v62M324 54v62" stroke="' + INK + '" stroke-width="5"/></svg>';
      },
      move: function (b, p) { Array.prototype.forEach.call(b.querySelectorAll('.ld-liq'), function (g, i) { var f = Math.max(0, Math.min(1, p * 5 - i)); g.style.transform = 'translateY(' + (100 - f * 74).toFixed(1) + 'px)'; }); }
    },
    // 2. A flask that fills to three marks: sign in, assignment, questions
    flask: {
      html: function () {
        var f = 'M112 24v78L44 226q-12 26 18 28h148q30 -2 18 -28L160 102V24z';
        var marks = [['Sign in', 208], ['Assignment', 160], ['Questions', 112]].map(function (m, i) {
          return '<g class="ld-mark" data-i="' + i + '"><path d="M' + (226 - i * 26) + ' ' + m[1] + 'H290" stroke="' + INK + '" stroke-width="3" stroke-dasharray="2 8" stroke-linecap="round"/><circle cx="308" cy="' + m[1] + '" r="15" fill="#fff" stroke="' + INK + '" stroke-width="4"/><path class="ld-tick" d="M301 ' + m[1] + 'l5 6 10 -12" fill="none" stroke="#fff" stroke-width="4.500" stroke-linecap="round" stroke-linejoin="round"/><text x="334" y="' + (m[1] + 7) + '">' + m[0] + '</text></g>';
        }).join('');
        return '<svg class="ld-flask" viewBox="0 0 480 280" width="480" height="280" aria-hidden="true"><clipPath id="ldF"><path d="' + f + '"/></clipPath><path d="' + f + '" fill="' + C.cream + '" fill-opacity=".55"/><g clip-path="url(#ldF)"><g class="ld-liq"><path class="ld-wave" d="M-120 8q20 -10 40 0t40 0 40 0 40 0 40 0 40 0 40 0 40 0 40 0 40 0V300H-120z" fill="' + C.gold + '"/><path class="ld-wave w2" d="M-120 16q20 -10 40 0t40 0 40 0 40 0 40 0 40 0 40 0 40 0 40 0 40 0V300H-120z" fill="' + C.coral + '"/></g>' +
          '<circle class="ld-bub b1" cx="104" cy="240" r="7"/><circle class="ld-bub b2" cx="146" cy="244" r="5"/><circle class="ld-bub b3" cx="176" cy="238" r="8"/></g><path d="' + f + '" fill="none" stroke="' + INK + '" stroke-width="6" stroke-linejoin="round"/><path d="M100 24h72" stroke="' + INK + '" stroke-width="9" stroke-linecap="round"/><path d="M126 42v54L88 170" fill="none" stroke="#fff" stroke-opacity=".75" stroke-width="7" stroke-linecap="round" stroke-linejoin="round"/>' + marks + '</svg>';
      },
      move: function (b, p, signed) { b.querySelector('.ld-liq').style.transform = 'translateY(' + (252 - p * 172).toFixed(1) + 'px)'; Array.prototype.forEach.call(b.querySelectorAll('.ld-mark'), function (m, i) { m.classList.toggle('on', signed && p >= [0.3, 0.6, 0.999][i]); }); }
    },
    // 3. The rocket flies from Earth to the star
    rocket: {
      html: function () {
        var way = 'M96 222C190 232 250 170 330 150S480 128 540 66';
        return '<div class="ld-sky"><svg viewBox="0 0 640 280" width="640" height="280" aria-hidden="true"><g fill="' + C.blue + '" class="ld-dots"><circle cx="150" cy="60" r="4"/><circle cx="250" cy="34" r="3"/><circle cx="392" cy="56" r="4"/><circle cx="470" cy="210" r="4"/><circle cx="350" cy="236" r="3"/><circle cx="596" cy="170" r="3"/><circle cx="60" cy="110" r="3"/></g>' +
          '<path d="' + way + '" fill="none" stroke="#c9d2dc" stroke-width="8" stroke-linecap="round" stroke-dasharray="1 17"/><path class="ld-way" d="' + way + '" fill="none" stroke="' + C.gold + '" stroke-width="10" stroke-linecap="round"/>' +
          '<circle cx="66" cy="226" r="42" fill="' + C.blue + '" stroke="' + INK + '" stroke-width="5"/><path d="M36 206q14 -18 30 -14t10 18 -14 14 -26 -18zM74 246q8 -14 22 -8t-4 20 -18 -12z" fill="' + C.sage + '" stroke="' + INK + '" stroke-width="3"/>' +
          '<path d="M566 14l13 27 30 4 -22 21 5 30 -26 -14 -26 14 5 -30 -22 -21 30 -4z" fill="' + C.gold + '" stroke="' + INK + '" stroke-width="5" stroke-linejoin="round"/></svg>' + '<span class="ld-ship">' + img('rocket.webp', 92, 100, 'ld-rocket') + '</span></div>';
      },
      move: function (b, p) {
        var w = b.querySelector('.ld-way'), s = b.querySelector('.ld-ship');
        if (!w.getTotalLength) return;
        var n = w.getTotalLength(), k = Math.min(p, 0.985), at = w.getPointAtLength(n * k), on = w.getPointAtLength(Math.min(n, n * k + 4)), back = w.getPointAtLength(Math.max(0, n * k - 4));
        w.style.strokeDasharray = n; w.style.strokeDashoffset = n * (1 - k);
        s.style.transform = 'translate(' + (at.x - 46).toFixed(1) + 'px,' + (at.y - 50).toFixed(1) + 'px) rotate(' + (Math.atan2(on.y - back.y, on.x - back.x) * 57.3 + 56).toFixed(1) + 'deg)';
      }
    },
    // 4. The Mole Hunt mole digs its way to the assignment
    mole: {
      html: function () {
        var hills = '';
        for (var i = 0; i < 10; i++) hills += '<path class="ld-hill" d="M' + (28 + i * 46) + ' 172q6 -30 27 -' + (28 + i % 3 * 4) + 't27 ' + (28 + i % 3 * 4) + 'z" fill="' + (i % 2 ? '#8b6950' : C.soil) + '" stroke="' + INK + '" stroke-width="4" stroke-linejoin="round"/>';
        return '<div class="ld-yard"><svg viewBox="0 0 640 220" width="640" height="220" aria-hidden="true">' + hills + '<g class="ld-goal"><rect x="548" y="66" width="66" height="84" rx="6" fill="#fff" stroke="' + INK + '" stroke-width="5" transform="rotate(5 581 108)"/><path d="M562 88l38 3M561 104l38 3M560 120l24 2" stroke="' + INK + '" stroke-width="4" stroke-linecap="round"/><circle cx="606" cy="140" r="16" fill="' + C.sage + '" stroke="' + INK + '" stroke-width="4"/><path d="M599 140l5 6 9 -11" fill="none" stroke="' + INK + '" stroke-width="4" stroke-linecap="round" stroke-linejoin="round"/>' + sparks(580, 48) + '</g>' +
          '<path d="M8 172q26 -7 52 0t52 0 52 0 52 0 52 0 52 0 52 0 52 0 52 0 52 0 52 0 52 0v40H8z" fill="' + C.soil + '" stroke="' + INK + '" stroke-width="5" stroke-linejoin="round"/><path d="M10 174q26 -7 52 0t52 0 52 0 52 0 52 0 52 0 52 0 52 0 52 0 52 0 52 0 48 0" fill="none" stroke="' + C.sage + '" stroke-width="9" stroke-linecap="round"/><g fill="#5f4535"><circle cx="70" cy="196" r="5"/><circle cx="176" cy="200" r="4"/><circle cx="290" cy="194" r="5"/><circle cx="402" cy="200" r="4"/><circle cx="520" cy="195" r="5"/></g></svg>' +
          '<span class="ld-dig"><i class="ld-dirt d1"></i><i class="ld-dirt d2"></i><i class="ld-dirt d3"></i>' + img('mole.webp', 138, 118, 'ld-mole') + '</span></div>';
      },
      move: function (b, p) {
        var x = 8 + p * 402;
        b.querySelector('.ld-dig').style.transform = 'translateX(' + x.toFixed(1) + 'px)';
        Array.prototype.forEach.call(b.querySelectorAll('.ld-hill'), function (h, i) { h.classList.toggle('up', x > 28 + i * 46 + 20); });
      }
    },
    // 5. A lab checklist: each step gets its check mark
    list: {
      html: function () {
        return '<div class="ld-board"><span class="ld-clip"></span>' + ['Sign in', 'Open your assignment', 'Get the questions ready'].map(function (t) { return '<div class="ld-row"><span class="ld-box"><svg viewBox="0 0 40 40" aria-hidden="true"><path d="M9 21l8 9 15 -20" pathLength="1"/></svg></span><span>' + t + '</span><span class="ld-wait"><i></i><i></i><i></i></span></div>'; }).join('') + bar() + '</div>' + img('folder.webp', 150, 114, 'ld-folder') + img('cards.webp', 120, 93, 'ld-cards');
      },
      move: function (b, p, signed) {
        moveBar(b, p);
        var n = !signed ? 0 : p >= 0.999 ? 3 : p >= 0.62 ? 2 : 1;
        Array.prototype.forEach.call(b.querySelectorAll('.ld-row'), function (r, i) { r.classList.toggle('on', i < n); r.classList.toggle('now', i === n); });
      }
    }
  };

  /* ---------------- ten more (Donny, 2027-01-02: "make 10 more loading screens with themes from the website"): ten styles of the Style menu, each
     with its own page color (bg), words (ink, soft) and CSS. Everything is drawn here: no picture to wait for, no font of the style. Only year-round
     styles: a holiday one would come up in May. Each picture is one drawing 640 wide that gets smaller with the screen. ---------------- */
  function pic(h, inner) { return '<svg class="ld-pic" viewBox="0 0 640 ' + h + '" aria-hidden="true">' + inner + '</svg>'; }
  function each(b, sel, fn) { Array.prototype.forEach.call(b.querySelectorAll(sel), fn); }
  function part(p, n, i) { return Math.max(0, Math.min(1, p * n - i)); }   // how far the piece i of n is
  function along(b, p, way, thing, turn) {   // thing goes along the line way, which is colored behind it
    var w = b.querySelector(way), n = w.getTotalLength ? w.getTotalLength() : 0;
    if (!n) return;
    var at = w.getPointAtLength(n * p), on = w.getPointAtLength(Math.min(n, n * p + 2)), back = w.getPointAtLength(Math.max(0, n * p - 2));
    w.style.strokeDasharray = n + ' ' + n; w.style.strokeDashoffset = n * (1 - p); w.style.opacity = p > 0.004 ? 1 : 0;
    b.querySelector(thing).setAttribute('transform', 'translate(' + at.x.toFixed(1) + ' ' + at.y.toFixed(1) + ')' + (turn ? ' rotate(' + (Math.atan2(on.y - back.y, on.x - back.x) * 57.3).toFixed(1) + ')' : ''));
    return at;
  }
  function dots(rows, s, colors) {   // pixel art: a letter for each square
    return rows.map(function (r, y) { return r.replace(/([a-z])\1*/g, function (run, c, x) { return '<rect x="' + x * s + '" y="' + y * s + '" width="' + run.length * s + '" height="' + s + '" fill="' + colors[c] + '"/>'; }).replace(/\./g, ''); }).join('');
  }
  function word(x, y, size, text, fill, more) { return '<text x="' + x + '" y="' + y + '" font-size="' + size + '" fill="' + fill + '" ' + (more || '') + '>' + text + '</text>'; }

  // 6. Pixel Dungeon: a pixel scientist picks up eight coins on the way to the chest
  LOOKS.pixel = {
    ink: '#173f35', soft: '#173f35', bg: 'linear-gradient(90deg,rgba(23,63,53,.08) 50%,transparent 50%) 0 0/48px 48px,linear-gradient(rgba(23,63,53,.08) 50%,transparent 50%) 0 0/48px 48px,#80e35c',
    html: function () {
      var K = { h: '#173f35', s: '#c98a5b', g: '#3377e8', c: '#dceaff', w: '#ffffff', t: '#d0694b', p: '#2d6e3c', y: '#f9d45c', o: '#c98f1f', b: '#8a5a2b' }, i, out = '';
      var coin = ['.hhhh.', 'hyyyyh', 'hywoyh', 'hywoyh', 'hyyyyh', '.hhhh.'];
      for (i = 0; i < 8; i++) out += '<g transform="translate(' + (176 + i * 37) + ' 12)"><g class="ld-slot">' + dots(coin.map(function (r) { return r.replace(/[ywo]/g, '.'); }), 4, K) + '</g><g class="ld-got">' + dots(coin, 4, K) + '</g></g>';
      for (i = 0; i < 8; i++) out += '<g class="ld-coin" transform="translate(' + (106 + i * 53) + ' 138)"><g class="ld-hop">' + dots(coin, 5, K) + '</g></g>';
      for (i = 0; i < 16; i++) out += '<rect x="' + i * 40 + '" y="196" width="40" height="40" fill="#173f35"/><rect x="' + (i * 40 + 4) + '" y="200" width="32" height="' + (i % 3 ? 14 : 32) + '" fill="#2d6e3c"/>' + (i % 3 ? '<rect x="' + (i * 40 + 4) + '" y="218" width="14" height="14" fill="#2d6e3c"/><rect x="' + (i * 40 + 22) + '" y="218" width="14" height="14" fill="#2d6e3c"/>' : '');
      out += '<g transform="translate(548 136)"><g class="ld-shut">' + dots(['.hhhhhhhhhhhh.', 'hbbbbbbbbbbbbh', 'hbbbbbbbbbbbbh', 'hhhhhhhhhhhhhh'], 6, K) + '</g><g class="ld-open">' + dots(['....y....y....', '.y....yy....y.', 'hhhhhhhhhhhhhh', 'hyyyywyyyywyyh'], 6, K) + '</g><g transform="translate(0 24)">' + dots(['hbbbbbyybbbbbh', 'hbbbbbyybbbbbh', 'hbbbbbbbbbbbbh', 'hbbbbbbbbbbbbh', 'hbbbbbbbbbbbbh', 'hhhhhhhhhhhhhh'], 6, K) + '</g></g>';
      return pic(240, '<g shape-rendering="crispEdges">' + out + '<g class="ld-hero"><g>' + dots(['...hhhhhh...', '..hhhhhhhh..', '..hssssssh..', '..hhhhhhhh..', '..hgcggcgh..', '..ssssssss..', '...ssssss...', '..wwwwwwww..', '.wwwwttwwww.', '.wwwwttwwww.', '.swwwttwwws.', '..wwwwwwww..'], 6, K) + '</g><g transform="translate(0 72)"><g class="ld-la">' + dots(['..pp....pp..', '..hhh...hhh.'], 6, K) + '</g><g class="ld-lb">' + dots(['....pppp....', '....hhhhh...'], 6, K) + '</g></g></g></g>');
    },
    css: '.ld-slot{opacity:.45}.ld-got,.ld-open,.ld-lb{opacity:0}.ld-got.on,.ld-open.on{opacity:1}.ld-coin.on,.ld-shut.on{opacity:0}.ld-hop{animation:ldHop .7s infinite steps(2)}.ld-la{animation:ldOn .36s infinite steps(1)}.ld-lb{animation:ldOff .36s infinite steps(1)}@keyframes ldHop{to{transform:translateY(-8px)}}@keyframes ldOn{0%{opacity:1}50%{opacity:0}}@keyframes ldOff{0%{opacity:0}50%{opacity:1}}',
    move: function (b, p) {
      var x = Math.round((6 + p * 462) / 3) * 3, n = 0;
      b.querySelector('.ld-hero').setAttribute('transform', 'translate(' + x + ' 112)');
      each(b, '.ld-coin', function (c, i) { var got = x + 62 > 106 + i * 53; if (got) n++; c.classList.toggle('on', got); });
      each(b, '.ld-got', function (c, i) { c.classList.toggle('on', i < n); });
      b.querySelector('.ld-open').classList.toggle('on', p >= 0.999); b.querySelector('.ld-shut').classList.toggle('on', p >= 0.999);
    }
  };
  // 7. Cosmic Mission: the stars join up into a flask
  LOOKS.stars = {
    ink: '#dceaff', soft: '#b9cdf0', bg: 'radial-gradient(circle at 12% 20%,#fff 0 1.6px,transparent 2.2px) 0 0/310px 270px,radial-gradient(circle at 70% 34%,#9cc0f5 0 1.2px,transparent 1.8px) 40px 20px/190px 340px,radial-gradient(circle at 40% 80%,#ffdca3 0 1.4px,transparent 2px) 90px 0/430px 230px,radial-gradient(circle at 85% 60%,#dceaff 0 1px,transparent 1.6px) 0 60px/270px 190px,#102448',
    P: [[284, 34], [284, 112], [212, 232], [240, 262], [400, 262], [428, 232], [356, 112], [356, 34], [284, 34], [245, 178], [395, 178]],
    html: function () {
      var P = this.P, lines = '', stars = '', i;
      for (i = 0; i < 10; i++) if (i !== 8) lines += '<path d="M' + P[i].join(' ') + 'L' + P[i + 1].join(' ') + '" stroke="#9cc0f5" stroke-opacity=".28" stroke-width="3" stroke-dasharray="2 9"/><path class="ld-join" pathLength="1" d="M' + P[i].join(' ') + 'L' + P[i + 1].join(' ') + '" stroke="#ffb547" stroke-width="5"/>';
      P.forEach(function (q, k) { if (k !== 8) stars += '<g class="ld-star" data-i="' + k + '" transform="translate(' + q.join(' ') + ')"><circle r="17" fill="#ffb547" class="ld-halo"/><path class="ld-point" d="M0 -12l3.500 8.500L12 0l-8.500 3.500L0 12l-3.500 -8.500L-12 0l8.500 -3.500z"/></g>'; });
      return pic(290, '<g class="ld-float"><circle cx="540" cy="82" r="38" fill="#3377e8"/><path d="M506 66q34 12 70 2M504 92q36 14 72 0" stroke="#9cc0f5" stroke-width="6" fill="none" stroke-linecap="round"/><ellipse cx="540" cy="82" rx="64" ry="15" fill="none" stroke="#ffb547" stroke-width="6" transform="rotate(-16 540 82)" pathLength="100" stroke-dasharray="56 44" stroke-dashoffset="3"/></g>' +
        '<circle cx="92" cy="206" r="29" fill="#dceaff"/><circle cx="82" cy="198" r="7" fill="#b3c8ea"/><circle cx="102" cy="216" r="9" fill="#b3c8ea"/><circle cx="104" cy="192" r="4" fill="#b3c8ea"/><path class="ld-shoot" d="M40 30l58 26" stroke="#fff" stroke-width="4" stroke-linecap="round"/>' +
        '<g fill="none" stroke-linecap="round">' + lines + '</g><g class="ld-fizz" fill="#43d9f5"><circle cx="290" cy="238" r="7"/><circle cx="332" cy="222" r="5"/><circle cx="360" cy="240" r="8"/></g>' + stars);
    },
    css: '.ld-join{stroke-dasharray:1 1;opacity:0}.ld-halo{opacity:0;transition:opacity .25s}.ld-point{fill:#9cc0f5}.ld-star.on .ld-halo{opacity:.35}.ld-star.on .ld-point{fill:#fff}.ld-fizz{opacity:0;transition:opacity .4s}.ld-fizz.on{opacity:1}.ld-float{animation:ldFloat 2.2s infinite alternate ease-in-out}.ld-shoot{opacity:0;animation:ldShoot 2.8s infinite ease-in}@keyframes ldFloat{to{transform:translateY(-10px)}}@keyframes ldShoot{0%,55%{transform:translate(-40px,-18px);opacity:0}65%{opacity:1}90%,100%{transform:translate(150px,67px);opacity:0}}',
    move: function (b, p) {
      each(b, '.ld-join', function (l, i) { var f = part(p, 9, i); l.style.strokeDashoffset = 1 - f; l.style.opacity = f > 0.01 ? 1 : 0; });
      each(b, '.ld-star', function (s, k) { var i = k < 8 ? k : k + 1; s.classList.toggle('on', i < 8 ? p * 9 >= i : p * 9 >= i - 1); });
      b.querySelector('.ld-fizz').classList.toggle('on', p > 0.985);
    }
  };
  // 8. Music Studio: the record plays and the sound bars light up
  LOOKS.music = {
    ink: '#f8f2ff', soft: '#d9c9ef', bg: 'radial-gradient(ellipse 60% 30% at 80% 0%,rgba(231,72,145,.35),transparent 70%),radial-gradient(ellipse 50% 30% at 0% 100%,rgba(81,213,221,.22),transparent 70%),#29163f',
    html: function () {
      var bars = '', H = [3, 5, 7, 4, 6, 9, 7, 5, 8, 10, 6, 8], i, k, x, dim, lit;
      for (i = 0; i < 12; i++) { x = 304 + i * 27.5; dim = lit = ''; for (k = 0; k < H[i]; k++) { var at = '<rect x="' + x + '" y="' + (222 - k * 21) + '" width="21" height="15" rx="4" fill="'; dim += at + '#fff" fill-opacity=".13"/>'; lit += at + (k < 4 ? '#51d5dd' : k < 7 ? '#b98cf5' : '#ff5fa5') + '"/>'; } bars += dim + '<g class="ld-eq" style="animation-duration:' + (0.5 + i * 7 % 5 * 0.09).toFixed(2) + 's">' + lit + '</g>'; }
      return pic(260, '<g class="ld-spin"><circle cx="140" cy="132" r="112" fill="#0f0718" stroke="#51d5dd" stroke-width="5"/><g fill="none" stroke="#4b3a66" stroke-width="2.500"><circle cx="140" cy="132" r="94"/><circle cx="140" cy="132" r="79"/><circle cx="140" cy="132" r="64"/></g><path d="M140 132L82 46A104 104 0 0 1 128 29zM140 132L198 218A104 104 0 0 1 152 235z" fill="#fff" fill-opacity=".13"/><circle cx="140" cy="132" r="42" fill="#e74891"/><path d="M131 150v-32l24 -6v31" fill="none" stroke="#fff" stroke-width="5" stroke-linejoin="round"/><ellipse cx="125" cy="151" rx="8" ry="6" fill="#fff"/><ellipse cx="149" cy="144" rx="8" ry="6" fill="#fff"/></g>' +
        '<g class="ld-arm"><path d="M262 28L246 118L204 158" fill="none" stroke="#d9c9ef" stroke-width="8" stroke-linecap="round" stroke-linejoin="round"/><path d="M212 142l-18 18 10 10 18 -18z" fill="#51d5dd"/><circle cx="262" cy="28" r="15" fill="#d9c9ef"/><circle cx="262" cy="28" r="6" fill="#29163f"/></g>' + bars);
    },
    css: '.ld-spin{transform-origin:140px 132px;animation:ldSpin 2.4s infinite linear}.ld-eq{opacity:0;transform-origin:0 237px;transition:opacity .15s}.ld-eq.on{opacity:1;animation:ldEq .6s infinite alternate ease-in-out}@keyframes ldSpin{to{transform:rotate(360deg)}}@keyframes ldEq{from{transform:scaleY(.55)}to{transform:scaleY(1)}}',
    move: function (b, p) { each(b, '.ld-eq', function (g, i) { g.classList.toggle('on', p * 12 > i + 0.3); }); }
  };
  // 9. Ocean Explorer: the submarine dives to the treasure
  LOOKS.ocean = {
    ink: '#ffffff', soft: '#e8fbf8', bg: 'linear-gradient(#19a3b8,#0a6e9e 42%,#06415f)',
    html: function () {
      var way = 'M64 62C190 60 190 128 300 138S400 190 452 194';
      function fish(x, y, c, cls) { return '<g class="' + cls + '"><g transform="translate(' + x + ' ' + y + ')"><path d="M0 0q16 -15 34 0q-18 15 -34 0zM32 0l15 -11v22z" fill="' + c + '"/><circle cx="9" cy="-2" r="2.600" fill="#0b3b57"/></g></g>'; }
      return pic(300, '<linearGradient id="ldLight"><stop offset="0" stop-color="#fff6c2" stop-opacity=".6"/><stop offset="1" stop-color="#fff6c2" stop-opacity="0"/></linearGradient>' + fish(560, 66, '#ff805b', 'ld-swim') + fish(520, 104, '#ffd166', 'ld-swim s2') + fish(150, 218, '#a7e3de', 'ld-swim s3') +
        '<path d="M4 292q22 -36 106 -30t150 -4 150 2 140 -6q72 -2 88 38z" fill="#f2d9a0"/><path d="M60 274q60 -10 110 -4M300 272q60 -8 120 0" stroke="#d9b873" stroke-width="5" fill="none" stroke-linecap="round"/>' +
        '<g class="ld-weed" fill="none" stroke-linecap="round" stroke-width="9"><path d="M112 268q-14 -18 0 -34t0 -36" stroke="#2fb58c"/><path d="M134 268q12 -14 0 -28t2 -26" stroke="#57cf9f"/></g><path d="M252 268v-40M252 250q-20 -2 -20 -22M252 244q20 -2 20 -26" stroke="#ff805b" stroke-width="10" fill="none" stroke-linecap="round"/>' +
        '<g stroke="#0b3b57" stroke-width="5" stroke-linejoin="round"><path d="M548 226q0 -28 38 -28t38 28z" fill="#b9723a"/><path d="M556 226q6 -12 14 -4 8 -14 18 -2 10 -10 18 6z" fill="#ffd166"/><rect x="548" y="226" width="76" height="42" rx="5" fill="#b9723a"/><rect x="579" y="220" width="14" height="19" rx="3" fill="#ffd166"/></g><path class="ld-shine" d="M586 168v-20M552 180l-12 -14M620 180l12 -14" stroke="#ffd166" stroke-width="5" stroke-linecap="round"/>' +
        '<path d="' + way + '" fill="none" stroke="#fff" stroke-opacity=".45" stroke-width="5" stroke-linecap="round" stroke-dasharray="1 15"/><path class="ld-way" d="' + way + '" fill="none" stroke="#fff" stroke-opacity=".55" stroke-width="5" stroke-linecap="round"/>' +
        '<g class="ld-sub"><path d="M40 -8L138 -34V40L40 10z" fill="url(#ldLight)"/><g class="ld-sway"><g class="ld-prop"><path d="M-62 -18v36" stroke="#ff805b" stroke-width="9" stroke-linecap="round"/></g><path d="M-58 0h14" stroke="#0b3b57" stroke-width="7"/><path d="M-10 -24v-20h24M14 -44h12" stroke="#0b3b57" stroke-width="6" fill="none" stroke-linecap="round"/><g stroke="#0b3b57" stroke-width="5" stroke-linejoin="round"><path d="M-20 -24q0 -14 12 -14h16q12 0 12 14z" fill="#ff805b"/><path d="M-50 0q0 -29 46 -29h10q42 0 42 29t-42 29h-10q-46 0 -46 -29z" fill="#ffc847"/><circle cx="20" cy="-2" r="13" fill="#dbf5f0"/><circle cx="-14" cy="-2" r="9" fill="#dbf5f0"/></g><path d="M13 -5q3 -6 9 -5" stroke="#fff" stroke-width="4" fill="none" stroke-linecap="round"/></g>' +
        '<circle class="ld-bub b1" cx="-72" cy="-4" r="6"/><circle class="ld-bub b2" cx="-84" cy="8" r="4"/><circle class="ld-bub b3" cx="-64" cy="-14" r="4"/></g>');
    },
    css: '.ld-prop{transform-box:fill-box;transform-origin:center;animation:ldProp .22s infinite alternate linear}.ld-sway{animation:ldSway 1.3s infinite alternate ease-in-out}.ld-swim{animation:ldSwim 5s infinite alternate ease-in-out}.s2{animation-duration:6.5s}.s3{animation-duration:7.5s}.ld-weed{transform-origin:122px 268px;animation:ldWeed 1.9s infinite alternate ease-in-out}.ld-shine{opacity:.25}.ld-shine.on{opacity:1}@keyframes ldProp{to{transform:scaleY(.2)}}@keyframes ldSway{from{transform:translateY(-3px) rotate(-2deg)}to{transform:translateY(3px) rotate(3deg)}}@keyframes ldSwim{to{transform:translateX(-70px)}}@keyframes ldWeed{from{transform:skewX(-6deg)}to{transform:skewX(6deg)}}',
    move: function (b, p) { along(b, p, '.ld-way', '.ld-sub'); b.querySelector('.ld-shine').classList.toggle('on', p > 0.9); }
  };
  // 10. Neon Arcade: a neon atom lights up, one orbit after the other
  LOOKS.neon = {
    ink: '#e8e2ff', soft: '#cfc5f5', bg: 'linear-gradient(rgba(130,63,255,.22) 1px,transparent 1px) 0 0/40px 40px,linear-gradient(90deg,rgba(130,63,255,.22) 1px,transparent 1px) 0 0/40px 40px,#1e1838',
    html: function () {
      var C3 = ['#43f5cf', '#ff5fb0', '#b48cff'], rings = '', cells = '', i;
      for (i = 0; i < 3; i++) rings += '<g transform="translate(320 134) rotate(' + [0, 60, 120][i] + ')" fill="none"><ellipse rx="146" ry="50" stroke="#fff" stroke-opacity=".13" stroke-width="5"/><g class="ld-ring"><ellipse pathLength="1" rx="146" ry="50" stroke="' + C3[i] + '" stroke-opacity=".28" stroke-width="17"/><ellipse pathLength="1" rx="146" ry="50" stroke="' + C3[i] + '" stroke-width="5"/></g><g class="ld-el e' + i + '"><circle r="15" fill="' + C3[i] + '" fill-opacity=".35"/><circle r="8" fill="#fff"/></g></g>';
      for (i = 0; i < 14; i++) cells += '<rect class="ld-cell" x="' + (163 + i * 22.6) + '" y="285" width="18" height="16"/>';
      return pic(310, rings + '<g class="ld-core"><circle cx="320" cy="134" r="34" fill="#43f5cf" fill-opacity=".18"/><g stroke="#1e1838" stroke-width="3"><circle cx="311" cy="128" r="13" fill="#ff5fb0"/><circle cx="330" cy="130" r="13" fill="#43f5cf"/><circle cx="319" cy="144" r="13" fill="#b48cff"/></g></g><path d="M152 279v28h336v-28" fill="none" stroke="#43f5cf" stroke-width="3"/>' + cells);
    },
    css: '.ld-ring{opacity:0}.ld-ring ellipse{stroke-dasharray:1 1}.ld-el{opacity:0;offset-path:path("M-146 0A146 50 0 1 1 146 0A146 50 0 1 1 -146 0");offset-rotate:0deg;animation:ldGo 1.9s infinite linear}.ld-el.on{opacity:1}.e1{animation-duration:2.3s}.e2{animation-duration:1.6s}.ld-core{transform-origin:320px 134px;animation:ldPulse .8s infinite alternate ease-in-out}.ld-cell{fill:#fff;fill-opacity:.1}.ld-cell.on{fill:#43f5cf;fill-opacity:1}@keyframes ldGo{from{offset-distance:0%}to{offset-distance:100%}}@keyframes ldPulse{to{transform:scale(1.13)}}',
    move: function (b, p) {
      each(b, '.ld-ring', function (r, i) { var f = part(p, 3, i); r.style.opacity = f > 0.005 ? 1 : 0; each(r, 'ellipse', function (e) { e.style.strokeDashoffset = 1 - f; }); });
      each(b, '.ld-el', function (e, i) { e.classList.toggle('on', part(p, 3, i) > 0.6); });
      each(b, '.ld-cell', function (c, i) { c.classList.toggle('on', p * 14 >= i + 0.5); });
    }
  };
  // 11. Comic Panel: three panels pop open
  LOOKS.comic = {
    ink: '#1e1c1a', soft: '#4a453e', bg: 'radial-gradient(#e2d7be 2px,transparent 2.2px) 0 0/16px 16px,#f2ebda',
    html: function () {
      var rays = '', i, a, K = '#1e1c1a', X = [8, 221, 434], big = 'font-weight="700" stroke="' + K + '" stroke-width="9" stroke-linejoin="round" paint-order="stroke" text-anchor="middle"';
      for (i = 0; i < 18; i++) { a = i * Math.PI / 9; rays += 'M98 104L' + (98 + 240 * Math.cos(a)).toFixed(0) + ' ' + (104 + 240 * Math.sin(a)).toFixed(0) + 'L' + (98 + 240 * Math.cos(a + 0.17)).toFixed(0) + ' ' + (104 + 240 * Math.sin(a + 0.17)).toFixed(0) + 'z'; }
      var inside = [
        '<rect width="198" height="196" fill="#5d93b8"/><path d="' + rays + '" fill="#fff" fill-opacity=".16"/><g stroke="' + K + '" stroke-width="5" stroke-linejoin="round"><rect x="40" y="76" width="118" height="78" rx="8" fill="#fffbf0"/><path d="M24 154h150l10 18H14z" fill="#e2b340"/><rect x="62" y="98" width="74" height="26" rx="8" fill="#6e8b4e"/><path class="ld-tap" d="M104 112l34 15 -14 5 10 17 -10 6 -10 -17 -10 10z" fill="#fff"/></g>' + word(99, 56, 44, 'TAP!', '#fff', big + ' transform="rotate(-6 99 50)"'),
        '<rect width="198" height="196" fill="#c2493a"/><path d="M-4 60h74M-4 96h46M-4 132h84M-4 168h52M140 176h62M150 72h50" stroke="#f8d9b0" stroke-width="7" stroke-linecap="round" class="ld-rush"/><g class="ld-sway2" stroke="' + K + '" stroke-width="5" stroke-linejoin="round"><path d="M46 118L164 72L120 158L98 130z" fill="#fffbf0"/><path d="M98 130L164 72L86 124L88 152z" fill="#d8d0bd"/></g>' + word(99, 56, 42, 'ZOOM!', '#e2b340', big + ' transform="rotate(-5 99 50)"'),
        '<rect width="198" height="196" fill="#e2b340"/><path d="' + rays + '" fill="#fffbf0" fill-opacity=".7"/><g stroke="' + K + '" stroke-width="5" stroke-linejoin="round"><path d="M84 84h30v26l30 50q5 12 -8 12H62q-13 0 -8 -12l30 -50z" fill="#fffbf0"/><path d="M68 138h62l13 22q5 12 -8 12H62q-13 0 -8 -12z" fill="#6e8b4e"/><path d="M78 84h42" stroke-width="8" stroke-linecap="round"/></g><circle cx="88" cy="154" r="6" fill="#fff"/><circle cx="108" cy="148" r="4" fill="#fff"/><path d="M36 92l5 12 12 5 -12 5 -5 12 -5 -12 -12 -5 12 -5zM162 84l4 10 10 4 -10 4 -4 10 -4 -10 -10 -4 10 -4z" fill="#fff" stroke="' + K + '" stroke-width="3"/>' + word(99, 56, 38, 'READY!', '#c2493a', big.replace(K, '#fffbf0') + ' transform="rotate(-5 99 50)"')];
      return pic(262, '<clipPath id="ldP"><rect width="198" height="196"/></clipPath>' + inside.map(function (t, k) { return '<g transform="translate(' + X[k] + ' 6)"><rect x="7" y="7" width="198" height="196" fill="' + K + '"/><rect width="198" height="196" fill="#fffbf0"/>' + word(99, 134, 96, '?', '#dccfb2', 'font-weight="700" text-anchor="middle"') + '<g class="ld-panel"><g clip-path="url(#ldP)">' + t + '</g></g><rect width="198" height="196" fill="none" stroke="' + K + '" stroke-width="6"/></g>'; }).join('') +
        '<rect x="8" y="226" width="624" height="26" fill="#fffbf0" stroke="' + K + '" stroke-width="5"/><rect class="ld-fill" x="11" y="229" width="618" height="20" fill="#c2493a"/>');
    },
    css: '.ld-panel{opacity:0;transform:scale(.3) rotate(-8deg);transform-origin:99px 98px;transition:transform .32s cubic-bezier(.3,1.7,.5,1),opacity .1s}.ld-panel.on{opacity:1;transform:none}.ld-fill{transform-origin:11px 0;transform:scaleX(0)}.ld-tap{animation:ldTap .7s infinite alternate ease-in-out}.ld-rush{animation:ldRush .5s infinite linear}.ld-sway2{animation:ldFloat2 .6s infinite alternate ease-in-out}@keyframes ldTap{from{transform:translate(8px,10px)}}@keyframes ldRush{from{transform:translateX(14px)}to{transform:translateX(-14px)}}@keyframes ldFloat2{from{transform:translate(-4px,4px)}to{transform:translate(5px,-4px)}}',
    move: function (b, p) { each(b, '.ld-panel', function (g, i) { g.classList.toggle('on', p >= [0.02, 0.4, 0.8][i]); }); b.querySelector('.ld-fill').style.transform = 'scaleX(' + p.toFixed(4) + ')'; }
  };
  // 12. Field Notebook: a pencil draws a distance and time graph
  LOOKS.graph = {
    ink: '#2e2b27', soft: '#5b4a2e', bg: 'linear-gradient(#dbe6ef 1px,transparent 1px) 0 0/26px 26px,linear-gradient(90deg,#dbe6ef 1px,transparent 1px) 0 0/26px 26px,#faf7f0',
    html: function () {
      var K = '#2e2b27', way = 'M90 236L266 166L392 166L532 52';
      return pic(290, '<g fill="none" stroke="' + K + '" stroke-width="5" stroke-linecap="round" stroke-linejoin="round"><path d="M90 236V26M80 40l10 -15 10 15"/><path d="M90 236H596M582 226l15 10 -15 10"/><path d="M178 229v14M266 229v14M392 229v14M462 229v14M532 229v14M83 166h14M83 110h14M83 52h14" stroke-width="4"/></g>' +
        word(343, 276, 20, 'Time', K, 'font-weight="600" text-anchor="middle"') + word(0, 0, 20, 'Distance', K, 'font-weight="600" text-anchor="middle" transform="translate(58 136) rotate(-90)"') +
        '<path d="' + way + '" fill="none" stroke="#b9c6d4" stroke-width="4" stroke-linecap="round" stroke-dasharray="2 12"/><path class="ld-way" d="' + way + '" fill="none" stroke="#c2493a" stroke-width="7" stroke-linecap="round" stroke-linejoin="round"/>' +
        [[158, 168, 'moving', '#fff3b8'], [329, 136, 'stopped', '#d5e6f5'], [518, 138, 'faster!', '#dcebc9']].map(function (t) { return '<g transform="translate(' + t[0] + ' ' + t[1] + ')"><g class="ld-tag"><rect x="-48" y="-21" width="96" height="31" rx="4" fill="' + t[3] + '" stroke="' + K + '" stroke-width="2.500"/>' + word(0, 1, 17, t[2], K, 'font-weight="600" text-anchor="middle"') + '</g></g>'; }).join('') +
        '<g class="ld-pen"><g class="ld-scrib"><g transform="rotate(38)" stroke="' + K + '" stroke-width="4" stroke-linejoin="round"><path d="M0 0L-10 -24H10z" fill="#f4d9b0"/><path d="M0 0l-4 -9h8z" fill="' + K + '"/><rect x="-10" y="-92" width="20" height="68" fill="#f2c46b"/><rect x="-10" y="-104" width="20" height="12" fill="#c9d2dc"/><path d="M-10 -104v-8q0 -8 10 -8t10 8v8z" fill="#e8909a"/></g></g></g>');
    },
    css: '.ld-tag{opacity:0;transform:scale(.4) rotate(-10deg);transition:transform .3s cubic-bezier(.3,1.7,.5,1),opacity .12s}.ld-tag.on{opacity:1;transform:rotate(-2deg)}.ld-scrib{animation:ldScrib .24s infinite alternate ease-in-out}@keyframes ldScrib{from{transform:rotate(-4deg)}to{transform:rotate(5deg)}}',
    move: function (b, p) { along(b, p, '.ld-way', '.ld-pen'); each(b, '.ld-tag', function (t, i) { t.classList.toggle('on', p >= [0.2, 0.52, 0.88][i]); }); }
  };
  // 13. Trail Map: up the mountain to the flag
  LOOKS.trail = {
    ink: '#2a2a24', soft: '#4a4a3e', bg: 'repeating-radial-gradient(circle at 18% 30%,transparent 0 26px,rgba(92,127,149,.16) 26px 28px),repeating-radial-gradient(circle at 82% 78%,transparent 0 30px,rgba(63,90,69,.14) 30px 32px),#ece5d0',
    html: function () {
      var K = '#2a2a24', way = 'M60 274C170 288 250 270 310 252S456 222 360 196S250 166 330 142S424 116 372 82';
      function tree(x, y, s) { return '<g transform="translate(' + x + ' ' + y + ') scale(' + s + ')" stroke="' + K + '" stroke-width="4" stroke-linejoin="round"><path d="M0 0v12" stroke-width="7"/><path d="M0 -50L20 -18H11L24 2H-24L-11 -18H-20z" fill="#3f5a45"/></g>'; }
      function camp(x, y) { return '<g class="ld-camp" transform="translate(' + x + ' ' + y + ')"><circle r="10" stroke="' + K + '" stroke-width="4"/></g>'; }
      return pic(306, '<circle cx="118" cy="66" r="30" fill="#e3a93f" stroke="' + K + '" stroke-width="5"/><g class="ld-cloud" fill="#f7f2e2" stroke="' + K + '" stroke-width="4" stroke-linejoin="round"><path d="M506 72q-16 0 -16 -13t16 -12q4 -16 21 -14t19 14q18 -2 18 12t-18 13z"/></g>' +
        '<g stroke="' + K + '" stroke-width="5" stroke-linejoin="round"><path d="M330 290L492 116L626 290z" fill="#8fa7b3"/><path d="M70 290L380 54L590 290z" fill="#8a9f72"/><path d="M380 54L318 101l18 12 20 -12 20 18 22 -16 16 10 12 -13z" fill="#fffaf0"/></g><g fill="none" stroke="' + K + '" stroke-opacity=".16" stroke-width="3"><path d="M176 226q100 -26 190 -6t166 20M238 176q70 -18 130 -4t120 16"/></g>' +
        '<path d="' + way + '" fill="none" stroke="#f7f2e2" stroke-width="7" stroke-linecap="round" stroke-dasharray="1 13"/><path class="ld-way" d="' + way + '" fill="none" stroke="#b8532a" stroke-width="7" stroke-linecap="round"/>' +
        '<path d="M24 290h592" stroke="' + K + '" stroke-width="6" stroke-linecap="round"/>' + tree(110, 280, 0.9) + tree(516, 280, 1) + tree(562, 280, 0.75) + tree(152, 282, 0.6) + camp(310, 252) + camp(360, 196) + camp(330, 142) +
        '<path d="M380 54V8" stroke="' + K + '" stroke-width="5" stroke-linecap="round"/><path class="ld-flag" d="M382 9h40l-11 12 11 12h-40z" fill="#b8532a" stroke="' + K + '" stroke-width="4" stroke-linejoin="round"/>' +
        '<g class="ld-pin"><ellipse rx="11" ry="4" fill="' + K + '" fill-opacity=".35"/><g class="ld-jump"><path d="M0 0C-7 -14 -20 -22 -20 -37a20 20 0 0 1 40 0C20 -22 7 -14 0 0z" fill="#3e7ca6" stroke="' + K + '" stroke-width="4.500" stroke-linejoin="round"/><circle cy="-37" r="8" fill="#fff"/></g></g>');
    },
    css: '.ld-camp circle{fill:#f7f2e2}.ld-camp.on circle{fill:#e3a93f}.ld-jump{animation:ldJump .45s infinite alternate ease-out}.ld-cloud{animation:ldCloud 4s infinite alternate ease-in-out}.ld-flag{transform-origin:382px 21px;animation:ldFlag .6s infinite alternate ease-in-out}@keyframes ldJump{to{transform:translateY(-8px)}}@keyframes ldCloud{to{transform:translateX(-34px)}}@keyframes ldFlag{to{transform:skewY(-7deg) scaleX(.92)}}',
    move: function (b, p) { along(b, p, '.ld-way', '.ld-pin'); each(b, '.ld-camp', function (c, i) { c.classList.toggle('on', p >= [0.37, 0.61, 0.8][i]); }); }
  };
  // 14. 90s Memphis: five shapes drop into their places
  LOOKS.shapes = {
    ink: '#1d1b3a', soft: '#1d1b3a', bg: 'linear-gradient(rgba(20,33,61,.16) 2px,transparent 2px) 0 0/44px 44px,linear-gradient(90deg,rgba(20,33,61,.16) 2px,transparent 2px) 0 0/44px 44px,#2cd5df',
    html: function () {
      var K = '#14213d', S = [['<circle r="47"/>', '#ff6fb5'], ['<path d="M0 -50L54 44H-54z"/>', '#f2e14c'], ['<rect x="-45" y="-45" width="90" height="90"/>', '#7b2ff7'], ['<path d="M-56 26l28 -56 28 42 28 -42 28 56 -14 18 -16 -32 -26 40 -26 -40 -16 32z"/>', '#ff7a3d'], ['<path d="M-54 24a54 54 0 0 1 108 0z"/>', '#b79cff']];
      var deco = ['<circle cx="-14" cy="-12" r="6" fill="#fff"/><circle cx="16" cy="6" r="6" fill="#fff"/><circle cx="-10" cy="20" r="6" fill="#fff"/>', '<path d="M-26 30h52M-16 12h32" stroke="' + K + '" stroke-width="6" stroke-linecap="round"/>', '<path d="M-28 -14l14 14 14 -14 14 14 14 -14M-28 12l14 14 14 -14 14 14 14 -14" fill="none" stroke="#f2e14c" stroke-width="6" stroke-linecap="round" stroke-linejoin="round"/>', '', '<path d="M-26 24a26 26 0 0 1 52 0" fill="none" stroke="' + K + '" stroke-width="6"/>'];
      var h = function (x, y) { return '<rect x="' + (x - 7) + '" y="' + (y - 7) + '" width="14" height="14" fill="#fff" stroke="' + K + '" stroke-width="4"/>'; };
      return pic(262, S.map(function (s, i) { return '<g transform="translate(' + (68 + i * 126) + ' 86)"><g fill="#fff" fill-opacity=".3" stroke="' + K + '" stroke-width="4" stroke-dasharray="9 8" stroke-linejoin="round">' + s[0] + '</g><g class="ld-drop"><g transform="translate(7 7)" fill="' + K + '">' + s[0] + '</g><g fill="' + s[1] + '" stroke="' + K + '" stroke-width="5" stroke-linejoin="round">' + s[0] + '</g>' + deco[i] + '</g></g>'; }).join('') +
        '<path class="ld-wig" d="M252 178q11 -16 22 0t22 0 22 0 22 0 22 0 22 0" fill="none" stroke="#7b2ff7" stroke-width="7" stroke-linecap="round"/><path d="M36 168l18 18M54 168l-18 18M586 168l18 18M604 168l-18 18" stroke="' + K + '" stroke-width="6" stroke-linecap="round"/>' +
        '<rect x="28" y="218" width="584" height="32" fill="#b79cff"/><rect x="20" y="208" width="600" height="34" fill="#fff" stroke="' + K + '" stroke-width="5"/><rect class="ld-fill" x="22.500" y="210.500" width="595" height="29" fill="#f2e14c"/>' + h(20, 208) + h(620, 208) + h(20, 242) + h(620, 242));
    },
    css: '.ld-drop{opacity:0;transform:translateY(-130px) rotate(-120deg);transition:transform .5s cubic-bezier(.3,1.5,.5,1),opacity .15s}.ld-drop.on{opacity:1;transform:none}.ld-fill{transform-origin:22.500px 0;transform:scaleX(0)}.ld-wig{animation:ldWig .8s infinite alternate ease-in-out}@keyframes ldWig{from{transform:translateX(-9px)}to{transform:translateX(9px)}}',
    move: function (b, p) { each(b, '.ld-drop', function (d, i) { d.classList.toggle('on', p >= [0.04, 0.26, 0.48, 0.7, 0.9][i]); }); b.querySelector('.ld-fill').style.transform = 'scaleX(' + p.toFixed(4) + ')'; }
  };
  // 15. Ink Sketch: the roller coaster goes up, around the loop and into the station
  LOOKS.coaster = {
    ink: '#111111', soft: '#444444', bg: 'repeating-conic-gradient(from 0deg at 0 100%,rgba(0,0,0,.05) 0 2deg,transparent 2deg 6deg),#fff',
    html: function () {
      var K = '#111', way = 'M24 150H70C120 150 120 62 170 62C225 62 225 232 300 232H350A64 64 0 0 0 350 104A64 64 0 0 0 350 232H400C470 232 460 132 520 132H556', posts = [[40, 150], [120, 106], [170, 62], [228, 147], [300, 232], [400, 232], [464, 182], [530, 132], [600, 132]].map(function (q) { return 'M' + q[0] + ' ' + q[1] + 'V266'; }).join('');
      function kid(x, hair) { return '<path d="M' + (x - 7) + ' -36l-7 -16M' + (x + 7) + ' -36l7 -16" stroke-width="4"/><circle cx="' + x + '" cy="-42" r="9" fill="#fff"/><path d="' + hair.replace(/X/g, x) + '" stroke-width="4"/><path d="M' + (x - 3) + ' -40q3 5 7 0" stroke-width="2.500"/>'; }
      return pic(284, '<g fill="none" stroke="' + K + '" stroke-linecap="round" stroke-linejoin="round"><path d="' + posts + '" stroke-width="3" stroke="#8a8a8a"/><path d="M120 106L170 160 228 147M170 62L120 160M464 182L530 200 600 150M530 132L600 220" stroke-width="2" stroke="#b5b5b5"/><path d="M14 266h612" stroke-width="5"/><path d="M60 274l-8 8M140 274l-8 8M250 274l-8 8M360 274l-8 8M470 274l-8 8M580 274l-8 8" stroke-width="3"/>' +
        '<path d="M238 58q-15 0 -15 -12t16 -11q5 -15 20 -12t17 13q16 -1 16 11t-16 11zM468 72q-12 0 -12 -10t13 -9q4 -12 17 -10t13 11q13 -1 13 9t-13 9z" fill="#fff" stroke-width="4"/>' +
        '<path d="' + way + 'H618" stroke="#9a9a9a" stroke-width="17" stroke-linecap="butt" stroke-dasharray="3 12"/><path d="' + way + 'H618" stroke="#c4c4c4" stroke-width="6"/><path class="ld-way" d="' + way + '" stroke-width="7"/>' +
        '<path d="M612 132V40" stroke-width="5"/><path class="ld-flag" d="M610 42h-44l11 12 -11 12h44z" fill="' + K + '" stroke-width="4"/>' +
        '<g class="ld-cart"><path class="ld-rush" d="M-44 -12h-20M-42 -24h-32M-44 -2h-14" stroke-width="4"/><g class="ld-rattle" stroke-width="4">' + kid(-12, 'MX -51l-5 -5M X -51l1 -7M X -51l6 -4'.replace(/M X/g, 'MX')) + kid(13, 'MX -51q-11 -2 -11 9M X -51q11 -2 11 9'.replace(/M X/g, 'MX')) + '<path d="M-31 -32H31q5 0 4 6l-3 16q-1 5 -6 5H-26q-5 0 -6 -5l-3 -16q-1 -6 4 -6z" fill="' + K + '"/><path d="M-22 -19h44" stroke="#fff" stroke-width="5"/><circle cx="-17" cy="-4" r="7" fill="#fff"/><circle cx="17" cy="-4" r="7" fill="#fff"/></g></g></g>');
    },
    css: '.ld-rattle{animation:ldShake .16s infinite alternate}.ld-rush{animation:ldRush .4s infinite linear}.ld-flag{transform-origin:610px 54px;animation:ldFlag .6s infinite alternate ease-in-out}@keyframes ldRush{from{transform:translateX(5px)}to{transform:translateX(-8px)}}@keyframes ldFlag{to{transform:skewY(-7deg) scaleX(.92)}}',
    move: function (b, p) { along(b, p, '.ld-way', '.ld-cart', true); }
  };

  /* ---------------- and ten on the topics of the physical science book (Donny, 2027-01-02: "create 10 more using different themes ... incorporate topics
     from the physical science book"): every unit has one or two. The science in them has to be right: see the line above each. ---------------- */
  function chip(x, y, text, fill, ink, edge) { var w = Math.round(text.length * 9.6 + 30); return '<g transform="translate(' + x + ' ' + y + ')"><rect x="' + -w / 2 + '" y="-17" width="' + w + '" height="34" rx="17" fill="' + fill + '" stroke="' + (edge || ink) + '" stroke-width="3"/>' + word(0, 6, 17, text, ink, 'font-weight="700" text-anchor="middle"') + '</g>'; }
  function ease(f) { f = Math.max(0, Math.min(1, f)); return f * f * (3 - 2 * f); }
  function put(b, sel, x, y, more) { b.querySelector(sel).setAttribute('transform', 'translate(' + x.toFixed(1) + ' ' + y.toFixed(1) + ')' + (more || '')); }
  function on(b, sel, yes) { b.querySelector(sel).classList.toggle('on', yes); }

  // 16. Varsity. Unit 1, net forces: 300 N against 200 N is a net force of 100 N to the right, and that is the way it goes
  LOOKS.tug = {
    ink: '#1f241f', soft: '#3f4a40', bg: 'repeating-linear-gradient(90deg,rgba(47,74,58,.07) 0 60px,transparent 60px 120px),#eee6d2',
    html: function () {
      var K = '#1f241f', RED = '#7a2e2e', GRN = '#2f6a4a';
      function kid(x, left, c, skin) {
        var body = 'M-16 62L4 46L12 24L24 -2M10 62L14 44L12 24', arm = 'M23 2L8 12L-8 6';
        return '<g transform="translate(' + x + ' 150)' + (left ? ' scale(-1 1)' : '') + '"><g class="ld-heave" fill="none" stroke-linecap="round" stroke-linejoin="round"><path d="' + body + '" stroke="' + K + '" stroke-width="17"/><path d="' + arm + '" stroke="' + K + '" stroke-width="14"/><path d="M-16 62L4 46L12 24M10 62L14 44L12 24" stroke="#e8dcc0" stroke-width="9"/><path d="M12 24L24 -2" stroke="' + c + '" stroke-width="11"/><path d="' + arm + '" stroke="' + skin + '" stroke-width="7"/><circle cx="33" cy="-20" r="12" fill="' + skin + '" stroke="' + K + '" stroke-width="4"/><path d="M22 -22q2 -13 14 -12t9 12" fill="' + c + '" stroke="' + K + '" stroke-width="4"/></g></g>';
      }
      function arrow(x, y, n, c, text) { var d = n < 0 ? -1 : 1, e = x + n; return '<path d="M' + x + ' ' + (y - 9) + 'H' + (e - d * 20) + 'v-10l' + d * 24 + ' 19 ' + -d * 24 + ' 19v-10H' + x + 'z" fill="' + c + '" stroke="' + K + '" stroke-width="3.500" stroke-linejoin="round"/>' + word(x + n / 2 - d * 6, y + 6, 15, text, '#fff', 'font-weight="700" text-anchor="middle"'); }
      return pic(280, chip(320, 22, 'Net force: 100 N to the right', '#c9a04a', K) + arrow(306, 74, -100, RED, '200 N') + arrow(334, 74, 150, GRN, '300 N') +
        '<path d="M20 214h600v34H20z" fill="#7fa06a" stroke="' + K + '" stroke-width="5" stroke-linejoin="round"/><path d="M300 216v30" stroke="#f7f2e6" stroke-width="6"/><path d="M395 216v30" stroke="#c9a04a" stroke-width="8"/><path d="M395 214v-26" stroke="' + K + '" stroke-width="4"/><path d="M397 188h22l-6 7 6 7h-22z" fill="#c9a04a" stroke="' + K + '" stroke-width="3"/>' +
        '<g class="ld-team"><path d="M-182 156H236" stroke="' + K + '" stroke-width="10" stroke-linecap="round"/><path d="M-182 156H236" stroke="#d8b878" stroke-width="5" stroke-linecap="round" stroke-dasharray="9 5"/><path d="M0 156v24l-9 -5 9 22 9 -22 -9 5" fill="#c0392b" stroke="' + K + '" stroke-width="4" stroke-linejoin="round"/>' + kid(-152, true, RED, '#c98a5b') + kid(-96, true, RED, '#f0c8a0') + kid(92, false, GRN, '#8d5a3a') + kid(146, false, GRN, '#f0c8a0') + kid(200, false, GRN, '#c98a5b') + '</g>');
    },
    css: '.ld-heave{transform-origin:0 62px;animation:ldHeave .5s infinite alternate ease-in-out}@keyframes ldHeave{from{transform:rotate(-3deg)}to{transform:rotate(7deg)}}',
    move: function (b, p) { put(b, '.ld-team', 300 + p * 95, 0); }
  };
  // 17. Manga Quest. Unit 1, collisions: two carts of the same mass; the moving one stops and the other one goes on with its energy
  LOOKS.carts = {
    ink: '#21264d', soft: '#4a4f78', bg: 'radial-gradient(rgba(255,100,117,.35) 1.6px,transparent 2px) 0 0/14px 14px,#fff6db',
    html: function () {
      var K = '#21264d', burst = '', i, a, r;
      for (i = 0; i < 24; i++) { a = i * Math.PI / 12; r = i % 2 ? 38 : 62 - i % 3 * 6; burst += (i ? 'L' : 'M') + (r * 1.25 * Math.cos(a)).toFixed(0) + ' ' + (r * Math.sin(a)).toFixed(0); }
      function cart(cls, c, face) { return '<g class="' + cls + '"><g class="ld-zip" stroke="' + K + '" stroke-width="5" stroke-linecap="round"><path d="M-64 -56h-34M-62 -36h-52M-64 -16h-28"/></g><path d="M46 -34h10M-46 -34h-8" stroke="' + K + '" stroke-width="7"/><path d="M56 -46v24" stroke="' + K + '" stroke-width="8" stroke-linecap="round"/><rect x="-47" y="-62" width="94" height="48" rx="9" fill="' + c + '" stroke="' + K + '" stroke-width="5"/><rect x="-28" y="-50" width="56" height="25" rx="5" fill="#fffdf4" stroke="' + K + '" stroke-width="3"/>' + word(0, -31, 17, '1 kg', K, 'font-weight="700" text-anchor="middle"') + '<g fill="#fffdf4" stroke="' + K + '" stroke-width="5"><circle cx="-26" cy="-10" r="11"/><circle cx="26" cy="-10" r="11"/></g></g>'; }
      return pic(262, chip(96, 30, 'Collisions', '#d8f0fb', K) + '<path d="M16 212h608" stroke="' + K + '" stroke-width="7" stroke-linecap="round"/><path d="M40 226h560" stroke="' + K + '" stroke-opacity=".35" stroke-width="4" stroke-dasharray="3 17" stroke-linecap="round"/>' +
        '<path d="M618 210V120" stroke="' + K + '" stroke-width="5" stroke-linecap="round"/><path d="M616 122h-40l10 12 -10 12h40z" fill="#ff6475" stroke="' + K + '" stroke-width="4" stroke-linejoin="round"/>' + cart('ld-a', '#ff6475') + cart('ld-b', '#43bce9') +
        '<g transform="translate(314 80)"><g class="ld-boom"><path d="' + burst + 'z" fill="#ffe14d" stroke="' + K + '" stroke-width="5" stroke-linejoin="round"/>' + word(0, 9, 25, 'BUMP!', '#ff4a5f', 'font-weight="700" stroke="#fff" stroke-width="6" paint-order="stroke" stroke-linejoin="round" text-anchor="middle"') + '</g></g>' +
        '<g class="ld-ke"><path d="M0 26l-9 -13h18z" fill="' + K + '"/><rect x="-62" y="-18" width="124" height="33" rx="8" fill="#ffe14d" stroke="' + K + '" stroke-width="4"/>' + word(0, 5, 15, 'kinetic energy', K, 'font-weight="700" text-anchor="middle"') + '</g>');
    },
    css: '.ld-ke.on,.ld-zip{opacity:0}.ld-a.on .ld-zip,.ld-b.on .ld-zip{opacity:1;animation:ldZip .35s infinite linear}.ld-boom{opacity:0;transform:scale(.2);transition:transform .25s cubic-bezier(.3,1.7,.5,1),opacity .2s}.ld-boom.on{opacity:1;transform:none}@keyframes ldZip{from{transform:translateX(7px)}to{transform:translateX(-9px)}}',
    move: function (b, p) {
      var f = Math.min(1, p / 0.45), g = Math.max(0, (p - 0.45) / 0.55), ax = 92 + f * 164, bx = 368 + g * 142;
      put(b, '.ld-a', ax, 208); put(b, '.ld-b', bx, 208); on(b, '.ld-a', p > 0.01 && p < 0.45); on(b, '.ld-b', p > 0.45 && p < 0.999); on(b, '.ld-boom', p >= 0.45 && p < 0.72);
      put(b, '.ld-ke', g > 0 ? bx : ax, 114); on(b, '.ld-ke', p >= 0.43 && p < 0.72);
    }
  };
  // 18. Skate Zine. Unit 2, potential to kinetic energy: the two bars always add up to the same, all GPE on top and all KE at the bottom
  LOOKS.skate = {
    ink: '#151515', soft: '#4a4740', bg: 'repeating-linear-gradient(115deg,rgba(0,0,0,.035) 0 2px,transparent 2px 7px),#e6e2d8',
    html: function () {
      var K = '#151515', u = 'M70 66C84 176 150 236 250 236S416 176 430 66';
      function meter(x, cls, c, text) { return '<rect x="' + x + '" y="60" width="46" height="176" fill="#f6f4ee" stroke="' + K + '" stroke-width="5"/><rect class="' + cls + '" x="' + (x + 3) + '" y="63" width="40" height="170" fill="' + c + '"/>' + word(x + 23, 262, 18, text, K, 'font-weight="700" text-anchor="middle"'); }
      return pic(276, '<path d="M30 66H70C84 176 150 236 250 236S416 176 430 66H470V262H30z" fill="#4f8a86" stroke="' + K + '" stroke-width="5" stroke-linejoin="round"/><path d="M62 212l14 -20 10 14 14 -24M392 228l20 -12 -4 18 22 -10" fill="none" stroke="#f6f4ee" stroke-opacity=".8" stroke-width="5" stroke-linecap="round" stroke-linejoin="round"/>' + word(250, 257, 13, 'KEEP ROLLING', '#f6f4ee', 'font-weight="700" letter-spacing="3" text-anchor="middle"') +
        '<path d="' + u + '" fill="none" stroke="#f6f4ee" stroke-width="5"/><path class="ld-way" d="' + u + '" fill="none" stroke="#f0a060" stroke-width="7" stroke-linecap="round"/>' +
        '<g class="ld-sk"><g fill="none" stroke-linecap="round" stroke-linejoin="round"><path d="M-30 -15q4 5 10 5h40q6 0 10 -5" stroke="' + K + '" stroke-width="7"/><g fill="#f6f4ee" stroke="' + K + '" stroke-width="3.500"><circle cx="-16" cy="-4" r="5"/><circle cx="16" cy="-4" r="5"/></g><path d="M-13 -13L-14 -30L-1 -38L12 -28L13 -13" stroke="' + K + '" stroke-width="13"/><path d="M-13 -13L-14 -30L-1 -38L12 -28L13 -13" stroke="#6f8faf" stroke-width="6"/><path d="M-1 -38L6 -60" stroke="' + K + '" stroke-width="18"/><path d="M-1 -38L6 -60" stroke="#c0632f" stroke-width="11"/><path d="M5 -57L-18 -50M5 -57L26 -46" stroke="' + K + '" stroke-width="10"/><path d="M5 -57L-18 -50M5 -57L26 -46" stroke="#e0a77c" stroke-width="4"/><circle cx="11" cy="-74" r="11" fill="#e0a77c" stroke="' + K + '" stroke-width="4"/><path d="M-1 -75q1 -14 13 -13t11 12z" fill="#e9b949" stroke="' + K + '" stroke-width="4"/></g></g>' +
        meter(508, 'ld-gpe', '#d9874f', 'GPE') + meter(570, 'ld-kin', '#4f8a86', 'KE') + chip(562, 30, 'Energy', '#e9b949', K));
    },
    css: '.ld-gpe,.ld-kin{transform-origin:0 233px}',
    move: function (b, p) { var at = along(b, p, '.ld-way', '.ld-sk', true), h = at ? Math.max(0, Math.min(1, (236 - at.y) / 170)) : 1; b.querySelector('.ld-gpe').style.transform = 'scaleY(' + h.toFixed(3) + ')'; b.querySelector('.ld-kin').style.transform = 'scaleY(' + (1 - h).toFixed(3) + ')'; }
  };
  // 19. Plum Punch. Unit 3, circuits: the bulb lights only when the loop is closed
  LOOKS.circuit = {
    ink: '#f4e6f0', soft: '#e3c6da', bg: 'radial-gradient(circle at 85% 8%,rgba(214,51,127,.45),transparent 30%),radial-gradient(circle at 10% 95%,rgba(159,242,208,.22),transparent 35%),#4b1d3f',
    html: function () {
      var way = 'M262 240H116V104H524V240H382', i, rays = '';
      for (i = 0; i < 9; i++) { var a = Math.PI + i * Math.PI / 8; rays += 'M' + (320 + 52 * Math.cos(a)).toFixed(0) + ' ' + (50 + 52 * Math.sin(a)).toFixed(0) + 'L' + (320 + 72 * Math.cos(a)).toFixed(0) + ' ' + (50 + 72 * Math.sin(a)).toFixed(0); }
      return pic(290, '<path d="' + way + '" fill="none" stroke="#f4e6f0" stroke-opacity=".3" stroke-width="5" stroke-dasharray="3 13" stroke-linecap="round"/><path class="ld-way" d="' + way + '" fill="none" stroke="#9ff2d0" stroke-width="9" stroke-linejoin="round" stroke-linecap="round"/><path class="ld-flow" d="' + way + '" fill="none" stroke="#2a0f24" stroke-width="5" stroke-dasharray="1 21" stroke-linecap="round"/>' +
        '<path class="ld-rays" d="' + rays + '" stroke="#ffe066" stroke-width="6" stroke-linecap="round"/><g stroke="#2a0f24" stroke-width="5" stroke-linejoin="round"><path class="ld-glass" d="M302 88q0 -11 -9 -20a36 36 0 1 1 54 0q-9 9 -9 20z"/><path d="M309 84V58l7 9 4 -9 4 9 7 -9v26" fill="none" stroke-width="3.500" stroke-linecap="round"/><rect x="301" y="88" width="38" height="25" rx="5" fill="#d9c9d4"/><path d="M302 100h36" stroke-width="3"/></g>' +
        '<g stroke="#2a0f24" stroke-width="5" stroke-linejoin="round"><rect x="262" y="214" width="110" height="52" rx="8" fill="#d6337f"/><path d="M334 214h30q8 0 8 8v36q0 8 -8 8h-30z" fill="#ffe066"/><rect x="372" y="229" width="11" height="22" rx="3" fill="#d9c9d4"/></g><path d="M282 240h18M344 240h16M352 232v16" stroke="#fff" stroke-width="5" stroke-linecap="round"/><path d="M344 240h16M352 232v16" stroke="#2a0f24" stroke-width="5" stroke-linecap="round"/>' +
        '<g class="ld-open1">' + chip(320, 166, 'open circuit', '#4b1d3f', '#f4e6f0') + '</g><g class="ld-shut1">' + chip(320, 166, 'closed circuit', '#9ff2d0', '#2a0f24') + '</g><g class="ld-tip"><circle class="ld-halo" r="17" fill="#ffe066" fill-opacity=".4"/><circle r="8" fill="#fff"/></g>');
    },
    css: '.ld-glass{fill:#7a5570}.ld-glass.on{fill:#ffe066}.ld-rays,.ld-shut1,.ld-flow{opacity:0}.ld-rays.on,.ld-shut1.on,.ld-flow.on{opacity:1}.ld-open1.on,.ld-tip.on{opacity:0}.ld-halo{animation:ldHalo .5s infinite alternate}.ld-flow.on{animation:ldFlow .5s infinite linear}@keyframes ldHalo{to{transform:scale(1.35)}}@keyframes ldFlow{to{stroke-dashoffset:-22}}',
    move: function (b, p) { along(b, p, '.ld-way', '.ld-tip'); ['.ld-glass', '.ld-rays', '.ld-open1', '.ld-shut1', '.ld-tip', '.ld-flow'].forEach(function (s) { on(b, s, p >= 0.999); }); }
  };
  // 20. Cherry Diner. Unit 3, magnetism: the magnet pulls the steel paper clips up without touching them
  LOOKS.magnet = {
    ink: '#ffffff', soft: '#ffffff', bg: 'radial-gradient(rgba(255,255,255,.12) 2px,transparent 2.5px) 0 0/22px 22px,#c41e35',
    html: function () {
      var K = '#1b1b1b', clips = '', tiles = '', i;
      for (i = 0; i < 8; i++) clips += '<g class="ld-clip8"><path d="M-7 -6V9a7 7 0 0 0 14 0V-11a5 5 0 0 0 -10 0V6" fill="none" stroke="' + K + '" stroke-width="7.500" stroke-linecap="round"/><path d="M-7 -6V9a7 7 0 0 0 14 0V-11a5 5 0 0 0 -10 0V6" fill="none" stroke="#fff" stroke-width="3.500" stroke-linecap="round"/></g>';
      for (i = 0; i < 20; i++) tiles += '<rect x="' + (20 + i * 30) + '" y="' + (i % 2 ? 262 : 248) + '" width="30" height="14" fill="' + K + '"/>';
      return pic(286, chip(320, 14, 'Magnetic force', '#ffd84d', K) + '<rect x="20" y="248" width="600" height="28" fill="#fff"/>' + tiles + '<rect x="12" y="238" width="616" height="12" rx="4" fill="#5ed3c3" stroke="' + K + '" stroke-width="4"/>' +
        '<g class="ld-mag"><g class="ld-pull" fill="none" stroke="#ffd84d" stroke-width="4" stroke-linecap="round"><path d="M-52 158q-4 20 -18 30M-24 158q0 14 24 14t24 -14M52 158q4 20 18 30"/></g><g stroke="' + K + '" stroke-width="5" stroke-linejoin="round"><path d="M-58 142V104a58 58 0 0 1 116 0v38H20V104a20 20 0 0 0 -40 0v38z" fill="#5ed3c3"/><path d="M-58 118h38v24h-38zM20 118h38v24H20z" fill="#fff"/></g>' + word(-39, 137, 18, 'N', K, 'font-weight="700" text-anchor="middle"') + word(39, 137, 18, 'S', K, 'font-weight="700" text-anchor="middle"') + '</g>' + clips);
    },
    css: '.ld-pull{animation:ldPull .5s infinite alternate}@keyframes ldPull{from{opacity:.25}}',
    move: function (b, p) {
      var x = 76 + p * 488, AT = [[-46, 158], [-32, 158], [32, 158], [46, 158], [-46, 188], [32, 188], [-32, 188], [46, 188]];
      put(b, '.ld-mag', x, 0);
      each(b, '.ld-clip8', function (c, i) { var home = 92 + i * 63, f = ease((p - (home - 76 - 14) / 488) / 0.05), q = AT[i]; c.setAttribute('transform', 'translate(' + (home + (x + q[0] - home) * f).toFixed(1) + ' ' + (228 + (q[1] - 228) * f).toFixed(1) + ') rotate(' + (90 * (1 - f)).toFixed(0) + ')'); });
    }
  };
  // 21. Magazine. Unit 4, waves: crest to crest is the wavelength, the resting line to a crest or trough is the amplitude
  LOOKS.wave = {
    ink: '#161513', soft: '#4e4a43', bg: 'linear-gradient(90deg,transparent 49.95%,rgba(22,21,19,.07) 49.95% 50.05%,transparent 50.05%),#f7f3ea',
    html: function () {
      var K = '#161513', way = '', x;
      for (x = 60; x <= 580; x += 5) way += (x > 60 ? 'L' : 'M') + x + ' ' + (160 - 70 * Math.sin((x - 60) / 260 * 2 * Math.PI)).toFixed(1);
      function say(cls, tx, ty, t, c) { return '<g class="ld-tag ' + cls + '">' + word(tx, ty, 18, t, c || K, 'font-weight="700" text-anchor="middle"'); }
      return pic(276, '<path d="M30 160H610" stroke="' + K + '" stroke-opacity=".45" stroke-width="3" stroke-dasharray="9 9"/><path d="' + way + '" fill="none" stroke="#1c2b44" stroke-opacity=".2" stroke-width="5" stroke-dasharray="1 11" stroke-linecap="round"/><path class="ld-way" d="' + way + '" fill="none" stroke="#b43a26" stroke-width="8" stroke-linecap="round" stroke-linejoin="round"/>' +
        say('t0', 125, 80, 'crest') + '</g>' + say('t1', 255, 260, 'trough') + '</g>' + say('t2', 255, 32, 'wavelength', '#1c4d8c') + '<path d="M129 46H381M125 38v16M385 38v16M141 39l-12 7 12 7M369 39l12 7 -12 7" fill="none" stroke="#1c4d8c" stroke-width="4" stroke-linecap="round" stroke-linejoin="round"/></g>' + say('t3', 500, 148, 'amplitude', '#1c4d8c') + '<path d="M515 166V222M508 175l7 -11 7 11M508 213l7 11 7 -11" fill="none" stroke="#1c4d8c" stroke-width="4" stroke-linecap="round" stroke-linejoin="round"/></g>' +
        '<g class="ld-dot"><circle class="ld-halo" r="19" fill="#b43a26" fill-opacity=".25"/><circle r="10" fill="#b43a26" stroke="' + K + '" stroke-width="4"/></g>');
    },
    css: '.ld-tag{opacity:0;transform:translateY(8px);transition:transform .25s ease-out,opacity .2s}.ld-tag.on{opacity:1;transform:none}.ld-halo{animation:ldHalo .6s infinite alternate}@keyframes ldHalo{to{transform:scale(1.3)}}',
    move: function (b, p) { along(b, p, '.ld-way', '.ld-dot'); ['.t0', '.t1', '.t2', '.t3'].forEach(function (s, i) { on(b, s, p >= [0.14, 0.4, 0.64, 0.9][i]); }); }
  };
  // 22. Pop Collage. Unit 4, light: a prism bends violet the most and red the least
  LOOKS.prism = {
    ink: '#ffffff', soft: '#ffffff', bg: 'radial-gradient(rgba(17,17,17,.3) 2.4px,transparent 3px) 0 0/20px 20px,#2a60da',
    html: function () {
      var bands = ['#ff3b4e', '#ff9a2e', '#ffe14d', '#3ecf6b', '#3aa0ff', '#a05cff'].map(function (c) { return '<polygon class="ld-band" fill="' + c + '"/>'; }).join('');
      return pic(282, '<rect x="28" y="22" width="604" height="250" fill="#f79bda"/><rect x="14" y="8" width="604" height="250" fill="#111" stroke="#fff" stroke-width="4"/><path class="ld-in" pathLength="1" d="M18 178L247 125" stroke="#fff" stroke-width="10"/>' + '<polygon class="ld-mid" points="247,121 329,112 339,136 247,130" fill="#fff" fill-opacity=".45"/>' + bands + '<path d="M290 44L374 196H206z" fill="#cfe4ff" fill-opacity=".2" stroke="#fff" stroke-width="6" stroke-linejoin="round"/><path d="M286 66L232 166" stroke="#fff" stroke-opacity=".5" stroke-width="5" stroke-linecap="round"/>' +
        word(112, 128, 18, 'white light', '#fff', 'font-weight="700" text-anchor="middle" transform="rotate(-13 112 128)"') + '<g class="ld-spec" transform="rotate(-4 520 46)"><rect x="452" y="26" width="136" height="38" fill="#ffe14d"/>' + word(520, 52, 20, 'SPECTRUM', '#111', 'font-weight="700" text-anchor="middle"') + '</g>');
    },
    css: '.ld-in{stroke-dasharray:1 1}.ld-spec{opacity:0;transition:opacity .2s}.ld-spec.on{opacity:1}.ld-mid{opacity:0;transition:opacity .15s}.ld-mid.on{opacity:1}',
    move: function (b, p) {
      var i = b.querySelector('.ld-in'), f = Math.min(1, p / 0.3); i.style.strokeDashoffset = 1 - f; i.style.opacity = f > 0.01 ? 1 : 0; on(b, '.ld-mid', p >= 0.3); on(b, '.ld-spec', p > 0.42);
      each(b, '.ld-band', function (g, k) {
        var e = ease(part((p - 0.32) / 0.68, 6, k)), A = [329 + k * 1.9, 112 + k * 4], B = [331 + k * 1.9, 116 + k * 4], Y = 78 + k * 27;
        g.setAttribute('points', e <= 0 ? '' : A.join() + ' ' + (A[0] + (614 - A[0]) * e).toFixed(1) + ',' + (A[1] + (Y - A[1]) * e).toFixed(1) + ' ' + (B[0] + (614 - B[0]) * e).toFixed(1) + ',' + (B[1] + (Y + 27.5 - B[1]) * e).toFixed(1) + ' ' + B.join());
      });
    }
  };
  // 23. Citrus Splash. Unit 5, states of matter: the same twelve particles, packed, then sliding past each other, then flying apart as they get hotter
  LOOKS.states = {
    ink: '#14245e', soft: '#14245e', bg: 'radial-gradient(rgba(255,255,255,.22) 3px,transparent 3.5px) 0 0/26px 26px,#ff9a3d',
    S: [0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11].map(function (i) { return [275 + i % 4 * 30, 216 - Math.floor(i / 4) * 30]; }),
    L: [[229, 217], [262, 214], [294, 218], [326, 213], [360, 217], [396, 214], [243, 187], [279, 184], [312, 188], [345, 184], [379, 187], [411, 189]],
    G: [[236, 206], [300, 176], [352, 212], [408, 190], [244, 122], [312, 104], [372, 142], [412, 96], [230, 76], [284, 64], [344, 72], [398, 210]],
    html: function () {
      var K = '#14245e', dots12 = '', i;
      for (i = 0; i < 12; i++) dots12 += '<g class="ld-part"><g class="ld-jig" style="animation-delay:-' + (i * 0.137).toFixed(2) + 's"><circle r="14" fill="#1f4fe0" stroke="' + K + '" stroke-width="4"/><path d="M-6 -4q2 -5 7 -5" stroke="#fff" stroke-width="3.500" stroke-linecap="round" fill="none"/></g></g>';
      function state(k, y, t) { return '<g class="ld-st s' + k + '" transform="translate(528 ' + y + ')"><rect x="-58" y="-22" width="116" height="44" rx="22" stroke="' + K + '" stroke-width="4"/>' + word(0, 7, 20, t, K, 'font-weight="700" text-anchor="middle"') + '</g>'; }
      return pic(290, '<g stroke="' + K + '" stroke-width="5" stroke-linejoin="round"><path d="M118 196V60a17 17 0 0 1 34 0v136a30 30 0 1 1 -34 0z" fill="#fff"/></g><rect class="ld-merc" x="128" y="64" width="14" height="150" fill="#e8302f"/><circle cx="135" cy="221" r="19" fill="#e8302f"/><path d="M160 74h14M160 106h14M160 138h14M160 170h14" stroke="' + K + '" stroke-width="4" stroke-linecap="round"/>' +
        '<path d="M204 42h232v186q0 10 -10 10H214q-10 0 -10 -10z" fill="#fff" fill-opacity=".8" stroke="' + K + '" stroke-width="6" stroke-linejoin="round"/><rect x="194" y="24" width="252" height="20" rx="6" fill="#c6f432" stroke="' + K + '" stroke-width="5"/>' + dots12 +
        '<g class="ld-fire"><path d="M244 284q-15 -16 0 -34 15 18 0 34zM294 284q-19 -20 0 -38 19 18 0 38zM346 284q-19 -20 0 -38 19 18 0 38zM396 284q-15 -16 0 -34 15 18 0 34z" fill="#ffe066" stroke="#e8302f" stroke-width="4" stroke-linejoin="round"/></g>' + state(2, 70, 'gas') + state(1, 138, 'liquid') + state(0, 206, 'solid'));
    },
    css: '.ld-st rect{fill:#fff;fill-opacity:.4}.ld-st.on rect{fill:#c6f432;fill-opacity:1}.ld-merc{transform-origin:0 214px}.ld-jig{animation:ldJig .34s infinite alternate ease-in-out}.ld-hot .ld-jig{animation-duration:.2s;animation-name:ldJig2}.ld-fire{transform-origin:0 284px;animation:ldFire .25s infinite alternate}@keyframes ldJig{from{transform:translate(-1.2px,1px)}to{transform:translate(1.2px,-1px)}}@keyframes ldJig2{from{transform:translate(-4px,3px)}to{transform:translate(4px,-4px)}}@keyframes ldFire{from{transform:scaleY(.8)}}',
    move: function (b, p) {
      var a = ease((p - 0.28) / 0.16), g = ease((p - 0.66) / 0.2), me = this;
      each(b, '.ld-part', function (c, i) { var s = me.S[i], l = me.L[i], q = me.G[i], x = s[0] + (l[0] - s[0]) * a, y = s[1] + (l[1] - s[1]) * a; c.setAttribute('transform', 'translate(' + (x + (q[0] - x) * g).toFixed(1) + ' ' + (y + (q[1] - y) * g).toFixed(1) + ')'); });
      b.querySelector('.ld-merc').style.transform = 'scaleY(' + (0.15 + p * 0.85).toFixed(3) + ')'; b.firstChild.classList.toggle('ld-hot', p > 0.7);
      on(b, '.s0', p < 0.36); on(b, '.s1', p >= 0.36 && p < 0.76); on(b, '.s2', p >= 0.76);
    }
  };
  // 24. Bold Sticker. Unit 6, conservation of matter: 2 H2 + O2 becomes 2 H2O, with the same four H and two O atoms
  LOOKS.atoms = {
    ink: '#231f1c', soft: '#4a3f33', bg: 'radial-gradient(#e3cfa6 1.5px,transparent 1.6px) 0 0/18px 18px,#f6e7c8',
    //  letter, where it is before, where it is after (the two waters one after the other)
    A: [['O', 148, 116, 452, 92], ['H', 70, 72, 424, 119], ['H', 100, 72, 480, 119], ['O', 188, 116, 552, 138], ['H', 70, 164, 524, 165], ['H', 100, 164, 580, 165]],
    html: function () {
      var K = '#231f1c';
      function formula(x, parts) { return '<text x="' + x + '" y="226" font-size="24" font-weight="700" fill="' + K + '" text-anchor="middle">' + parts + '</text>'; }
      function two(t) { return '<tspan font-size="15" dy="6">2</tspan><tspan dy="-6">' + (t || '&#8203;') + '</tspan>'; }
      function card(x, w, c) { return '<rect x="' + (x + 7) + '" y="27" width="' + w + '" height="172" rx="20" fill="' + K + '"/><rect x="' + x + '" y="20" width="' + w + '" height="172" rx="20" fill="' + c + '" stroke="' + K + '" stroke-width="5"/>'; }
      return pic(276, card(22, 222, '#dfe9f2') + card(386, 226, '#e4edda') + '<path d="M268 94h56v-18l38 30 -38 30v-18h-56z" fill="#e9b949" stroke="' + K + '" stroke-width="5" stroke-linejoin="round"/>' + formula(133, '2H' + two(' + O') + two()) + formula(499, '2H' + two('O')) + word(133, 256, 16, '4 H and 2 O atoms', K, 'font-weight="600" text-anchor="middle"') + word(499, 256, 16, '4 H and 2 O atoms', K, 'font-weight="600" text-anchor="middle"') + word(316, 228, 30, '=', K, 'font-weight="700" text-anchor="middle"') +
        this.A.map(function (q) { var r = q[0] === 'O' ? 27 : 19; return '<g class="ld-atom"><circle r="' + (r + 4) + '" fill="#fff" stroke="none"/><circle r="' + r + '" fill="' + (q[0] === 'O' ? '#e0654a' : '#fffdf8') + '" stroke="' + K + '" stroke-width="4"/>' + word(0, 7, 20, q[0], q[0] === 'O' ? '#fff' : K, 'font-weight="700" text-anchor="middle"') + '</g>'; }).join(''));
    },
    css: '',
    move: function (b, p) { var A = this.A; each(b, '.ld-atom', function (g, i) { var q = A[i], e = ease((p - 0.04 - i * 0.14) / 0.24); g.setAttribute('transform', 'translate(' + (q[1] + (q[3] - q[1]) * e).toFixed(1) + ' ' + (q[2] + (q[4] - q[2]) * e - Math.sin(Math.PI * e) * 46).toFixed(1) + ')'); }); }
  };
  // 25. Mesa Sunset. Unit 5, convection: the air in the balloon is heated, gets less dense and rises
  LOOKS.balloon = {
    ink: '#fff1e4', soft: '#ffe3cc', bg: 'repeating-linear-gradient(0deg,rgba(43,29,20,.07) 0 3px,transparent 3px 26px),#a8452e',
    html: function () {
      var K = '#2b1d14', way = 'M118 252C160 236 190 214 236 196S356 176 404 138S486 104 540 118';
      return pic(300, '<circle cx="300" cy="120" r="62" fill="#f4b942"/><g class="ld-air" fill="#ffe3cc"><path d="M52 92q-12 0 -12 -10t13 -9q4 -13 18 -10t14 11q14 -1 14 9t-14 9zM424 52q-11 0 -11 -9t12 -8q4 -12 16 -9t13 10q12 -1 12 8t-12 8z"/></g>' +
        '<path d="M10 284l34 -66h70l22 40h86l20 -28h74l26 42h70l30 12z" fill="#7a2a1a"/><path d="M478 286l14 -76 10 -92h94l10 84 22 84z" fill="#d9774a" stroke="' + K + '" stroke-width="5" stroke-linejoin="round"/><path d="M500 142h98M495 190h108M488 238h128" stroke="#8a3320" stroke-width="6" stroke-linecap="round"/><path d="M10 284h620" stroke="' + K + '" stroke-width="7" stroke-linecap="round"/>' +
        '<g fill="none" stroke="#18706a" stroke-width="11" stroke-linecap="round" stroke-linejoin="round"><path d="M62 280v-44M62 262h-15v-16M62 268h15v-20"/></g><path d="M582 116V70" stroke="' + K + '" stroke-width="5" stroke-linecap="round"/><path class="ld-flag" d="M584 71h32l-9 10 9 10h-32z" fill="#9fd8c8" stroke="' + K + '" stroke-width="4" stroke-linejoin="round"/>' +
        '<path d="' + way + '" fill="none" stroke="#fff1e4" stroke-opacity=".6" stroke-width="5" stroke-dasharray="1 14" stroke-linecap="round"/><path class="ld-way" d="' + way + '" fill="none" stroke="#fff1e4" stroke-width="5" stroke-linecap="round"/>' +
        '<g class="ld-bal"><g class="ld-sway3" stroke="' + K + '" stroke-width="4" stroke-linejoin="round"><path d="M-9 -22L-19 -44M9 -22L19 -44"/><path d="M-21 -44Q-46 -66 -46 -92a46 42 0 0 1 92 0Q46 -66 21 -44z" fill="#18706a"/><path d="M-9 -44Q-20 -70 -20 -94Q-18 -126 0 -134Q18 -126 20 -94Q20 -70 9 -44z" fill="#f4b942"/><path class="ld-burn" d="M0 -24q-9 -9 0 -23 9 14 0 23z" fill="#ffe066" stroke="#e8302f" stroke-width="3"/><rect x="-12" y="-23" width="24" height="21" rx="4" fill="#c98a4b"/><g class="ld-up" fill="none" stroke="#c0392b" stroke-width="5" stroke-linecap="round"><path d="M0 -66v-38M-9 -95l9 -11 9 11"/></g></g></g>' +
        chip(150, 24, 'Convection: warm air rises', '#f4b942', K));
    },
    css: '.ld-sway3{animation:ldSway3 1.4s infinite alternate ease-in-out}.ld-burn{transform-origin:0 -24px;animation:ldBurn .16s infinite alternate}.ld-up{animation:ldUp .8s infinite ease-out}.ld-air{animation:ldAir 5s infinite alternate ease-in-out}.ld-flag{transform-origin:584px 81px;animation:ldFlag .6s infinite alternate ease-in-out}@keyframes ldSway3{from{transform:rotate(-3deg)}to{transform:rotate(3deg)}}@keyframes ldBurn{from{transform:scaleY(.6)}to{transform:scaleY(1.25)}}@keyframes ldUp{0%{transform:translateY(9px);opacity:.2}50%{opacity:1}100%{transform:translateY(-9px);opacity:.2}}@keyframes ldAir{to{transform:translateX(34px)}}@keyframes ldFlag{to{transform:skewY(-7deg) scaleX(.92)}}',
    move: function (b, p) { along(b, p, '.ld-way', '.ld-bal'); }
  };

  // the twenty: one drawing, as wide as there is room for (no shrinking by hand as the five need on a phone)
  var OWN = '#sckLoad.ld-own .ld-art{transform:none;margin:0}#sckLoad .ld-pic{display:block;width:min(640px,92vw);height:auto;max-height:62vh;font-family:Poppins,Arial,sans-serif}#sckLoad.ld-own .ld-note{font-weight:600}#sckLoad.ld-own .ld-again{border:2px solid #fff}';
  var CSS = '#sckLoad{position:fixed;inset:0;z-index:9000;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:6px;padding:16px;background:#fff;color:var(--ld-ink,' + INK + ');font-family:Poppins,Arial,sans-serif;text-align:center;overflow:hidden}' +
    '#sckLoad.off{opacity:0;pointer-events:none;transition:opacity .22s}#sckLoad *{box-sizing:border-box}#sckLoad svg{overflow:visible;max-width:100%;height:auto}#sckLoad .ld-art{position:relative;display:flex;flex-direction:column;align-items:center;max-width:100%}' +
    '#sckLoad .ld-say{font-size:24px;font-weight:700;line-height:1.3;margin-top:14px}#sckLoad .ld-dots3 i{display:inline-block;width:6px;height:6px;margin-left:5px;border-radius:50%;background:currentColor;animation:ldDot 1.2s infinite}#sckLoad .ld-dots3 i:nth-child(2){animation-delay:.2s}#sckLoad .ld-dots3 i:nth-child(3){animation-delay:.4s}' +
    '#sckLoad .ld-note{font-size:15px;color:var(--ld-soft,#4a5063);min-height:24px}#sckLoad .ld-again{font:700 16px Poppins,Arial,sans-serif;color:#fff;background:#123c5e;border:0;border-radius:10px;padding:11px 24px;margin-top:4px;cursor:pointer}#sckLoad .ld-again:focus-visible{outline:3px solid ' + C.gold + ';outline-offset:3px}#sckLoad [hidden]{display:none}' +
    '#sckLoad .ld-bub{fill:#fff;fill-opacity:.7;animation:ldBub 1.8s infinite ease-in}#sckLoad .b2{animation-delay:.6s}#sckLoad .b3{animation-delay:1.1s}' +
    // the painted bar, like the headings on the class website
    '#sckLoad .ld-bar{height:22px;border:3px solid ' + INK + ';border-radius:12px;background:' + C.cream + ';overflow:hidden}#sckLoad .ld-bar i{display:block;height:100%;width:0;background:' + C.blue + ' url(/assets/paper-grain.png) 0 0/512px 256px}' +
    '#sckLoad .ld-guy{position:relative;width:278px;height:230px}#sckLoad .ld-lamarr{position:relative;display:block}#sckLoad .ld-glow{position:absolute;left:6px;top:62px;width:112px;height:112px;border-radius:50%;background:radial-gradient(circle,rgba(227,169,63,.75),rgba(227,169,63,0) 68%);animation:ldGlow .9s infinite alternate ease-in-out}#sckLoad .ld-puff{position:absolute;left:50px;top:92px;width:13px;height:13px;border:3px solid ' + INK + ';border-radius:50%;background:' + C.cream + ';opacity:0;animation:ldPuff 2.4s infinite ease-out}#sckLoad .p2{left:36px;animation-delay:.8s}#sckLoad .p3{left:62px;animation-delay:1.6s}#sckLoad .ld-tubes{margin-top:10px}' +
    '#sckLoad .ld-flask text{font:600 19px Poppins,Arial,sans-serif;fill:#6b7280}#sckLoad .ld-mark.on text{fill:' + INK + ';font-weight:700}#sckLoad .ld-mark circle{transition:fill .25s}#sckLoad .ld-mark.on circle{fill:' + C.sage + '}#sckLoad .ld-tick{opacity:0}#sckLoad .ld-mark.on .ld-tick{opacity:1}#sckLoad .ld-wave{animation:ldWave 2.4s infinite linear}#sckLoad .w2{animation-duration:3.4s;animation-direction:reverse}' +
    '#sckLoad .ld-sky,#sckLoad .ld-yard{position:relative;width:640px}#sckLoad .ld-ship{position:absolute;left:0;top:0;width:92px;height:100px}#sckLoad .ld-rocket{display:block;animation:ldShake .28s infinite alternate}#sckLoad .ld-dots circle{animation:ldTwinkle 1.6s infinite alternate}#sckLoad .ld-dots circle:nth-child(even){animation-delay:.8s}' +
    '#sckLoad .ld-dig{position:absolute;left:0;top:66px;width:138px;height:118px}#sckLoad .ld-mole{position:relative;display:block;animation:ldBob .5s infinite alternate ease-in-out;transform-origin:50% 100%}#sckLoad .ld-hill{transform:translateY(36px);transition:transform .35s cubic-bezier(.3,1.6,.6,1)}#sckLoad .ld-hill.up{transform:none}#sckLoad .ld-dirt{position:absolute;right:4px;bottom:14px;width:11px;height:11px;border-radius:50%;border:2px solid ' + INK + ';background:' + C.soil + ';animation:ldDirt .9s infinite ease-out}#sckLoad .d2{animation-delay:.3s;width:8px;height:8px}#sckLoad .d3{animation-delay:.6s}#sckLoad .ld-goal{animation:ldGoal 1.4s infinite alternate ease-in-out}' +
    '#sckLoad .ld-board{position:relative;width:430px;max-width:88vw;padding:38px 28px 24px;background:' + C.cream + ';border:5px solid ' + INK + ';border-radius:16px;text-align:left;z-index:1}#sckLoad .ld-clip{position:absolute;left:50%;top:-20px;width:124px;height:36px;margin-left:-62px;background:' + C.blue + ';border:5px solid ' + INK + ';border-radius:12px}#sckLoad .ld-row{display:flex;align-items:center;gap:14px;font-size:19px;font-weight:600;color:#6b6456;height:52px}#sckLoad .ld-row.on,#sckLoad .ld-row.now{color:' + INK + '}#sckLoad .ld-box{width:34px;height:34px;flex:none;border:4px solid ' + INK + ';border-radius:8px;background:#fff}#sckLoad .ld-box svg{display:block;width:38px;height:38px;margin:-9px 0 0 -4px}#sckLoad .ld-box path{fill:none;stroke:#5d7a3a;stroke-width:7;stroke-linecap:round;stroke-linejoin:round;stroke-dasharray:1;stroke-dashoffset:1;opacity:0;transition:stroke-dashoffset .35s}#sckLoad .on .ld-box path{stroke-dashoffset:0;opacity:1}#sckLoad .ld-wait{margin-left:auto;opacity:0}#sckLoad .now .ld-wait{opacity:1}#sckLoad .ld-wait i{display:inline-block;width:8px;height:8px;margin-left:5px;border-radius:50%;background:' + C.coral + ';animation:ldDot 1.2s infinite}#sckLoad .ld-wait i:nth-child(2){animation-delay:.2s}#sckLoad .ld-wait i:nth-child(3){animation-delay:.4s}#sckLoad .ld-board .ld-bar{margin-top:12px}#sckLoad .ld-folder{position:absolute;left:-92px;bottom:-14px;transform:rotate(-7deg)}#sckLoad .ld-cards{position:absolute;right:-74px;top:-24px;transform:rotate(8deg)}' +
    '@keyframes ldDot{0%,60%,100%{opacity:.2}30%{opacity:1}}@keyframes ldBub{0%{transform:translateY(0);opacity:0}25%{opacity:1}100%{transform:translateY(-48px);opacity:0}}@keyframes ldGlow{to{transform:scale(1.25);opacity:.6}}@keyframes ldPuff{0%{transform:scale(.4);opacity:0}20%{opacity:.95}100%{transform:translate(-8px,-84px) scale(1.5);opacity:0}}@keyframes ldWave{to{transform:translateX(80px)}}@keyframes ldShake{from{transform:translate(-1px,1px)}to{transform:translate(1px,-1px)}}@keyframes ldTwinkle{from{opacity:.25}}@keyframes ldBob{from{transform:scaleY(.95)}to{transform:scaleY(1.03)}}@keyframes ldDirt{0%{transform:none;opacity:1}100%{transform:translate(30px,-46px);opacity:0}}@keyframes ldGoal{from{transform:translateY(3px)}to{transform:translateY(-3px)}}' +
    '@media (max-width:700px){#sckLoad .ld-art{transform:scale(.56);margin:-60px -160px}#sckLoad .ld-say{font-size:20px}}@media (max-height:480px){#sckLoad .ld-art{transform:scale(.7);margin:-50px 0}}' +
    '@media (prefers-reduced-motion:reduce){#sckLoad *{animation:none!important;transition:none!important}#sckLoad .ld-puff,#sckLoad .ld-dirt{display:none}}';

  /* ---------------- where it is ---------------- */
  var box = null, now = 'files', shown = 0, from = 0, at = Date.now(), t0 = at, timer = 0, up = 0, over = false, BACK = false;
  // Google's sign-in leaves the page and comes back: the bar goes on from where it was
  try { var was = JSON.parse(sessionStorage.getItem(KEY) || 'null'); if (was && was.w === location.pathname + location.search && Date.now() - was.at < 20000) { shown = from = Math.min(0.6, was.p); t0 = was.t0; BACK = true; } } catch (e) { /* starts at the beginning */ }
  function mk(tag, cls, text) { var n = document.createElement(tag); if (cls) n.className = cls; if (text) n.textContent = text; return n; }
  // One of the twenty-five by chance, never the one from last time (Donny, 2026-12-31: "can you use all five and randomize the loading screen students see?").
  // Back from Google's sign-in it is the same one: to the student that is still the same wait.
  function choose() {
    var all = Object.keys(LOOKS), last = '';
    try { last = localStorage.getItem('ps8-loading-look') || ''; } catch (e) { /* any of them */ }
    if (LOOKS[last] && (BACK || /[#&]id_token=/.test(location.hash))) return last;
    var rest = all.filter(function (k) { return k !== last; }), k = rest[Math.floor(Math.random() * rest.length)];
    try { localStorage.setItem('ps8-loading-look', k); } catch (e) { /* the next one may be the same */ }
    return k;
  }
  if (!LOOKS[LOOK]) LOOK = choose();
  function look() { return LOOKS[LOOK]; }
  function build() {
    if (box || over || !document.body) return;
    var st = document.getElementById('sckLoadCss') || mk('style'); st.id = 'sckLoadCss'; st.textContent = CSS + (look().bg ? OWN + look().css.replace(/(^|\})(?=\.)/g, '$1#sckLoad ') : '');
    if (!st.parentNode) document.head.appendChild(st);
    box = mk('div'); box.id = 'sckLoad';
    if (look().bg) {
      box.className = 'ld-own'; box.style.background = look().bg; box.style.setProperty('--ld-ink', look().ink); box.style.setProperty('--ld-soft', look().soft);
    }
    var art = mk('div', 'ld-art'), say = mk('div', 'ld-say'), note = mk('div', 'ld-note'), again = mk('button', 'ld-again', 'Try again');
    art.setAttribute('aria-hidden', 'true');
    art.innerHTML = look().html();
    var pics = Array.prototype.filter.call(art.querySelectorAll('img'), function (x) { return !x.complete; }), left = pics.length;   // the whole drawing at once, not half of it (the words are there already)
    function came() { if (!--left) art.style.opacity = ''; }
    if (left) { art.style.opacity = '0'; pics.forEach(function (x) { x.addEventListener('load', came); x.addEventListener('error', came); }); }
    say.setAttribute('role', 'status'); note.setAttribute('role', 'status');
    again.type = 'button'; again.hidden = true;
    again.addEventListener('click', function () { location.reload(); });
    [art, say, note, again].forEach(function (x) { box.appendChild(x); });
    document.body.appendChild(box); up = Date.now();
    words(); draw();
    timer = setInterval(tick, 60);
  }
  function words() {
    var s = box.querySelector('.ld-say'), d = mk('span', 'ld-dots3');
    s.textContent = STEPS[now][0];
    if (now !== 'ready') { d.innerHTML = '<i></i><i></i><i></i>'; s.appendChild(d); }
  }
  function draw() { look().move(box.querySelector('.ld-art'), shown, now === 'open' || now === 'ready'); }
  function tick() {
    var s = STEPS[now], t = Date.now(), goal = Math.max(from, s[1]) + (s[2] - Math.max(from, s[1])) * (1 - Math.exp(-(t - at) / s[3]));
    if (now === 'ready') goal = 1;
    goal = Math.max(shown, goal);
    if (goal - shown > 0.0005) { shown += Math.min(goal - shown, now === 'ready' ? 0.12 : 0.03); draw(); }
    try { sessionStorage.setItem(KEY, JSON.stringify({ w: location.pathname + location.search, at: t, p: shown, t0: t0 })); } catch (e) { /* only for the trip to Google */ }
    var note = box.querySelector('.ld-note'), again = box.querySelector('.ld-again'), text = t - t0 > 25000 ? 'This is taking longer than usual.' : t - t0 > 8000 ? 'Still working. Your screen is not frozen.' : '';
    if (now !== 'ready' && note.textContent !== text) note.textContent = text;
    again.hidden = !(t - t0 > 25000) || now === 'ready';
  }
  function step(name) {
    if (over || !STEPS[name] || ORDER.indexOf(name) <= ORDER.indexOf(now)) return;
    from = shown; at = Date.now(); now = name;
    if (box) words();
  }
  function gone() { if (box && box.parentNode) box.parentNode.removeChild(box); box = null; }
  function end() { over = true; clearInterval(timer); try { sessionStorage.removeItem(KEY); } catch (e) { /* fine */ } }
  // The work is on the page. The picture gets to its end first (Donny, 2027-01-02: "all the animations are getting cut off right before they are
  // finished"): FINISH ms for what is left of it, HOLD ms to see the end (the bulb on, the flag reached), then it fades. About a second in all. A click or a
  // key goes on at once. One that was up for less than QUICK ms only fades: there was no time to see what it was, and a second more would be the longer wait.
  var FINISH = 650, HOLD = 450, QUICK = 400;
  function done() {
    if (over) return;
    end();
    if (!box) return;
    now = 'ready'; words();
    var old = box, art = box.querySelector('.ld-art'), a = shown, t1 = Date.now(), ms = 250 + (FINISH - 250) * (1 - a), run = 0;
    function away(e) {
      if (e && (e.key === 'Enter' || e.key === ' ')) { e.preventDefault(); e.stopPropagation(); }   // not a press of the Start button nobody sees yet
      if (!old) return;
      var x = old; old = null;
      clearInterval(run); document.removeEventListener('keydown', away, true);
      look().move(art, 1, true); x.classList.add('off');
      setTimeout(function () { if (x.parentNode) x.parentNode.removeChild(x); if (box === x) box = null; }, 260);   // (a new one may be up by then: again)
    }
    if (t1 - up < QUICK) return away();
    box.classList.add('end');
    box.addEventListener('click', away); document.addEventListener('keydown', away, true);
    run = setInterval(function () {
      var f = Math.min(1, (Date.now() - t1) / ms);
      if (!old || !old.parentNode) return away();
      look().move(art, a + (1 - a) * f * (2 - f), true);
      if (Date.now() - t1 > ms + HOLD) away();
    }, 30);
  }
  window.SCK_LOAD = { step: step, done: done, problem: function () { if (!over) { end(); gone(); } }, looks: Object.keys(LOOKS), on: function () { return !over; },
    // the screen again, for a wait later on (Start on a Test)
    again: function (name) { if (!over) return; over = false; now = name || 'open'; shown = from = 0; at = t0 = Date.now(); gone(); build(); } };
  if (window.SCK_LOAD_WAIT) return;   // the ideas page shows it by itself
  if (document.body) build(); else { var seen = new MutationObserver(function () { if (document.body) { seen.disconnect(); build(); } }); seen.observe(document.documentElement, { childList: true }); }
})();

;
/* assets/test-pass.js */
/* CLASS PASS FOR TESTS (2026-12-19). Donny: "have it function with class pass". The test pages (/pass/test/?a=<id> for
   students, /pass/tests/ for the teacher) sign in the way every other Class Pass page on the class website does:
   - Google is asked quietly first (prompt=none) for the school account this device used before (localStorage
     "classpass-me", the same note Self-Check and Video Check keep), so a school Chromebook shows no box at all;
   - otherwise a card with Sign in with Google, where the student picks their school account;
   - Google answers to /pass/ (the one address registered on Class Pass's client), and the Class Pass page hands
     the answer straight back here (the forwarder at the top of class-pass/pass.html).
   The Assessments web app (one Apps Script project for every test) checks Google's answer itself (signIn in
   Leaderboard.gs) and hands back a signed pass, kept here under "ps8-tests-pass-v1" for 180 days. The pass holds a
   random code, never a name or an email. Every request is a POST of plain-text JSON to the web app (no preflight).

   window.IS8ClassPass (the name the kit's pages use): ready(fn), send(action, data), signInButton(spot, msg, done),
   signOut(), who(). On localhost a pretend class stands in for Google (assessments/dev/local-backend.mjs). */
(function () {
  'use strict';

  // KIT SETUP: the Assessments web app address (Deploy > Web app, ends in /exec). Empty = the pages say tests aren't set up.
  var APP_URL = 'https://script.google.com/macros/s/AKfycbzZoYmGMZj8R0lxgKIRu7s6ZRm6HwIEyBooypwKMv2fWu5RMAECRm5Xyqj544X2Xpg3gQ/exec';   // Donny's "Assessments (tests)" project, deployment "Tests web app" (2026-12-19)
  // Class Pass's own Google client (Cloud project "Video Check sign-in", Audience Internal): the same one every sheet uses.
  var CLIENT_ID = '3149691222-tatln28vl1l2e57nprt4t4lco0d9q5p1.apps.googleusercontent.com';
  var LOCAL = /^(localhost|127\.0\.0\.1)$/.test(location.hostname);
  if (LOCAL) APP_URL = 'http://localhost:8797';
  var LOCAL_PEOPLE = [['teacher', 'Teacher'], ['s101', 'Ava M. (period 1)'], ['s102', 'Ben T. (period 1)'], ['s103', 'Cora L. (period 1)'], ['s201', 'Finn W. (period 2)'], ['s401', 'Iris N. (period 4)']];

  var KEY = 'ps8-tests-pass-v1';         // { pass, user, at }
  var GOOGLE = 'ps8-tests-google';       // sessionStorage: { n: nonce, back: this page's address, h: its place after the #, s: quiet try }
  var QUIET = 'ps8-tests-quiet';         // sessionStorage: when this tab last asked Google quietly
  var DAYS = 180;

  // The Launchpad and what it shows in its frame never go to Google by themselves: the Launchpad has a button for it (2026-12-23)
  var CALM = /^\/launchpad(\.html)?\/?$/.test(location.pathname) || /[?&]in=launchpad(&|$)/.test(location.search);
  // where on the page to come back to: an open assignment, a box, or the window Copy from Pear talks to. Never a #share= pass.
  function place(h) { return /^#(pear|new\/[a-z]+|(test|assignments)(\/[\w%.~-]+)*)$/.test(String(h || '')) ? h : ''; }

  function get(k) { try { return localStorage.getItem(k); } catch (e) { return null; } }
  function put(k, v) { try { if (v == null) localStorage.removeItem(k); else localStorage.setItem(k, v); } catch (e) { /* private window */ } }
  function json(k) { try { return JSON.parse(get(k) || 'null'); } catch (e) { return null; } }
  function el(tag, cls, text) { var n = document.createElement(tag); if (cls) n.className = cls; if (text != null) n.textContent = text; return n; }

  // A one-person link from the teacher page (Copy link for one student): /pass/test/?a=ID#share=PASS. That pass opens this
  // one test as that student, on this page only: it is never kept, so the device's own sign-in stays as it was. (A review game's page is
  // /pass/test/game/, a Video Check's /pass/test/video/, a Live Lesson's /pass/test/lesson/: self-check.js goes on to it with the same link.)
  var SHARE = /^\/pass\/test\/?((game|video|lesson)\/)?$/.test(location.pathname) && /[?&]a=[a-z0-9]{4,20}\b/.test(location.search)
    ? ((/^#share=([A-Za-z0-9_.-]{20,600})$/.exec(location.hash || '') || [])[1] || '') : '';
  function stored() {
    if (SHARE) return { pass: SHARE, user: {}, at: Date.now() };
    var s = json(KEY); return s && s.pass && Date.now() - (Number(s.at) || 0) < DAYS * 86400000 ? s : null;
  }
  function keep(s) { if (!SHARE) put(KEY, s ? JSON.stringify(s) : null); }
  // The school account this device signed in with last (any Class Pass page): { e, g, at }. Kept 14 days, like Class Pass.
  function me() { var m = json('classpass-me'); return m && m.e && Date.now() - (Number(m.at) || 0) < 14 * 86400000 ? m : null; }
  function remember(email) {
    if (!/^[^@\s"<>]+@[^@\s"<>]+\.[a-z]{2,}$/i.test(String(email || ''))) return;
    put('classpass-me', JSON.stringify({ e: String(email).toLowerCase(), g: true, at: Date.now() }));
    put('classpass-out', null);
  }
  // A Video Check with more questions after its video (SelfCheckPart2.gs): which part this page is. Every request says so.
  var PART = /^\/pass\/test\/video\/?$/.test(location.pathname) ? 1 : Number((/[?&]part=([12])\b/.exec(location.search) || [])[1]) || 0;
  function state(s) {
    s = s || stored();
    var u = (s && s.user) || {};
    return { signedIn: !!s, teacher: !!u.teacher, guest: false, user: u, setUp: !!APP_URL };
  }

  /* ---------- one request ----------
     Apps Script runs about 30 requests at a time for the teacher's account: a busy moment (a class starting
     together) is tried again a little later, three times. */
  function api(body, tries) {
    tries = tries || 0;
    if (!APP_URL) return Promise.resolve({ error: 'setup', message: 'Assignments are not set up on this website yet. Tell your teacher.' });
    return fetch(APP_URL, { method: 'POST', body: JSON.stringify(body), credentials: 'omit', redirect: 'follow' })
      .then(function (res) { return res.json(); })
      .then(function (r) {
        if (r && r.error === 'busy' && tries < 3) return later(body, tries);
        return r;
      }, function (err) {
        if (tries >= 3) throw err;
        return later(body, tries);
      });
  }
  function later(body, tries) {
    return new Promise(function (r) { setTimeout(r, 1000 * Math.pow(2, tries) + Math.random() * 1000); }).then(function () { return api(body, tries + 1); });
  }
  /* ---------- the assignment is asked for right away (2026-12-31) ----------
     Donny: "the start up for assignments is slower than I would like". Google needs 2 to 4 seconds for any answer, so the student page asks for its
     assignment the moment this file is here, while the rest of the page is still loading, and a sign-in brings the assignment along (route in
     Leaderboard.gs). The page's own checkOpen then gets that answer (self-check.js, openOne). Not for the teacher's one-question frames, and
     not right after a video (ps8-second), where Start is asked instead. */
  var FIRST = (function () {
    if (!/^\/pass\/test\/?$/.test(location.pathname) || /[?&](embed|live|preview)=1\b/.test(location.search)) return '';
    try { if (sessionStorage.getItem('ps8-second')) return ''; } catch (e) { /* no session storage */ }
    return (/[?&]a=([a-z0-9]{4,20})\b/.exec(location.search) || [])[1] || '';
  })();
  var early = null;   // { at, who, p }: its answer, or the wait for it, and whose sign-in asked. Used once.
  function whose() { var s = stored(); return s ? s.pass : ''; }
  // Its start screen from the class website, asked for at the same moment (test-cover.js): { id, p }, or null when Google will be asked to sign in first
  var coverP = null;
  function askCover() {
    if (!FIRST || PART || coverP) return;
    coverP = { id: FIRST, p: fetch('/api/cover/' + FIRST, { credentials: 'omit' }).then(function (r) { return r.ok ? r.json() : null; }).catch(function () { return null; }) };
  }
  function step(name) { if (window.SCK_LOAD) window.SCK_LOAD.step(name); }   // test-loading.js

  // once: not tried again here, the page sends a newer one itself (video-host.js: the live lesson)
  function send(action, data, once) {
    if (early && action === 'checkOpen' && data && data.id === FIRST && Object.keys(data).length === 1) {
      var had = early;
      early = null;
      if (Date.now() - had.at < 60000 && had.who === whose()) return had.p;   // (another student can have signed in on another tab)
    }
    var s = stored();
    var body = { action: action, pass: s ? s.pass : '' };
    if (PART) body.part = PART;
    Object.keys(data || {}).forEach(function (k) { body[k] = data[k]; });
    // sent again when the answer got lost: the server must know it is the same one (scSameAsk in SelfCheck.gs)
    if (action === 'checkMake' || action === 'checkQuestionAddMany') body.once = hex(12);
    return api(body, once ? 3 : 0).then(function (r) {
      if (r && r.error === 'signin') keep(null);   // the next page load signs in again (quietly where it can)
      return r;
    });
  }

  // The page is being closed (video-host.js): one request that the browser still sends. No second try and no answer to wait for; what it carries is
  // also kept on the device.
  function leave(action, data) {
    var s = stored();
    if (!s || !APP_URL) return;
    try { fetch(APP_URL, { method: 'POST', keepalive: true, credentials: 'omit', body: JSON.stringify(Object.assign({ action: action, pass: s.pass }, PART ? { part: PART } : {}, data)) }).catch(function () {}); } catch (e) { /* too long to send this way */ }
  }

  /* ---------- Google ---------- */
  function hex(n) {
    var a = new Uint8Array(n);
    crypto.getRandomValues(a);
    return Array.prototype.map.call(a, function (b) { return ('0' + b.toString(16)).slice(-2); }).join('');
  }
  // silent: no box (Google answers at once, or says it needs the student). hint: the account to ask for.
  function google(opt) {
    opt = opt || {};
    var nonce = '';
    try {
      nonce = hex(16) + '.tests';
      sessionStorage.setItem(GOOGLE, JSON.stringify({ n: nonce, back: location.pathname.replace(/^\/pass\/test\/(game|video|lesson|lesson\/teacher)\/$/, '/pass/test/') + location.search, h: place(location.hash), s: !!opt.silent }));
    } catch (e) { nonce = ''; }
    if (!nonce) return false;
    var p = { client_id: CLIENT_ID, redirect_uri: location.origin + '/pass/', response_type: 'id_token', scope: 'openid email',
              nonce: nonce, state: 'tests', hd: '*' };
    if (opt.silent) p.prompt = 'none';
    else if (!opt.hint) p.prompt = 'select_account';
    if (opt.hint) p.login_hint = opt.hint;
    location.assign('https://accounts.google.com/o/oauth2/v2/auth?' + new URLSearchParams(p).toString());
    return true;
  }
  // Back from Google (the Class Pass page sent Google's answer on, after the #)? Takes it out of the address bar.
  function takeBack() {
    var h = location.hash.length > 1 ? new URLSearchParams(location.hash.slice(1)) : null;
    if (!h || h.get('state') !== 'tests' || !(h.get('id_token') || h.get('error'))) return null;
    var want = null;
    try { want = JSON.parse(sessionStorage.getItem(GOOGLE) || 'null'); sessionStorage.removeItem(GOOGLE); } catch (e) { want = null; }
    try { history.replaceState(null, '', location.pathname + location.search + place(want && want.h)); } catch (e) { /* fine */ }
    return { token: h.get('id_token') || '', error: h.get('error') || '', want: want || {} };
  }
  function claims(t) {
    try {
      var p = String(t).split('.')[1].replace(/-/g, '+').replace(/_/g, '/');
      while (p.length % 4) p += '=';
      return JSON.parse(decodeURIComponent(escape(atob(p))));
    } catch (e) { return null; }
  }
  // At most one quiet try a minute in a tab, so a refusal can never loop.
  function mayTryQuietly() {
    try {
      if (Date.now() - (Number(sessionStorage.getItem(QUIET)) || 0) < 60000) return false;
      sessionStorage.setItem(QUIET, String(Date.now()));
      return true;
    } catch (e) { return false; }
  }

  var note = '';   // why the last sign-in didn't work, for the card
  function finish(credential) {
    step('sign');
    askCover();
    return api({ action: 'signin', credential: credential, open: FIRST || undefined, part: FIRST && PART || undefined }).then(function (r) {
      if (!r || !r.pass) { note = (r && (r.message || r.error)) || 'Sign-in did not work. Try again.'; return null; }
      var s = { pass: r.pass, user: r.user || {}, at: Date.now() };
      keep(s);
      var c = claims(credential);
      if (c && c.email) remember(c.email);
      if (r.opened && (!r.opened.error || r.opened.error === 'missing')) early = { at: Date.now(), who: r.pass, p: Promise.resolve(r.opened) };
      return s;
    }, function () { note = 'The assignments did not answer. Check the internet connection and try again.'; return null; });
  }

  /* ---------- ready ---------- */
  var readyP = null;
  function boot() {
    var back = takeBack();
    if (back) {
      if (back.error) {
        // A quiet try that needs the student: Google's own page once (consent), else the card.
        if (back.want.s && back.error === 'consent_required' && me()) { google({ hint: me().e }); return new Promise(function () {}); }
        if (!back.want.s) note = back.error === 'access_denied' ? 'Google sign-in was canceled. Press Sign in with Google to try again.' : 'Google sign-in did not work here (' + back.error + '). Try again.';
        return Promise.resolve(state(null));
      }
      var c = claims(back.token);
      if (!c || !back.want.n || c.nonce !== back.want.n) { note = 'That Google sign-in did not start on this page. Press Sign in with Google again.'; return Promise.resolve(state(null)); }
      return finish(back.token).then(function (s) { return state(s); });
    }
    var s = stored();
    if (s || LOCAL || CALM || !APP_URL) return Promise.resolve(state(s));
    // Nobody signed in on this page yet: ask Google quietly, unless someone pressed Sign out on this device.
    var m = me();
    if ((m || !get('classpass-out')) && mayTryQuietly() && google({ silent: true, hint: m ? m.e : '' })) return new Promise(function () {});
    return Promise.resolve(state(null));
  }
  if (FIRST) {
    if (stored()) askCover();
    readyP = boot();
    readyP.then(function (s) { if (s.signedIn && !early) { step('open'); early = { at: Date.now(), who: whose(), p: send('checkOpen', { id: FIRST }) }; early.p.catch(function () {}); } });
  }
  function ready(fn) {
    if (!readyP) readyP = new Promise(function (r) { if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', r); else r(); }).then(boot);
    readyP.then(fn);
  }

  /* ---------- the sign-in button ---------- */
  function signInButton(spot, msg, after) {
    spot.textContent = '';
    if (note && msg) { msg.className = 'cp-msg bad'; msg.textContent = note; }
    if (LOCAL) {
      spot.appendChild(el('p', 'cp-msg', 'Local test copy. Sign in as:'));
      LOCAL_PEOPLE.forEach(function (p) {
        var b = el('button', 'sck-btn secondary tp-local', p[1]);
        b.type = 'button';
        b.setAttribute('data-local-signin', p[0]);
        b.addEventListener('click', function () {
          if (msg) { msg.className = 'cp-msg'; msg.textContent = 'Signing in...'; }
          finish('local:' + p[0]).then(function (s) {
            if (!s) { if (msg) { msg.className = 'cp-msg bad'; msg.textContent = note; } return; }
            if (after) after(state(s));
          });
        });
        spot.appendChild(b);
      });
      return;
    }
    var b = el('button', 'sck-btn tp-google');
    b.type = 'button';
    b.appendChild(el('span', 'tp-g', 'G'));
    b.appendChild(document.createTextNode(' Sign in with Google'));
    b.addEventListener('click', function () {
      if (!google({})) { if (msg) { msg.className = 'cp-msg bad'; msg.textContent = 'This browser blocks a step Google sign-in needs (a private window can do that). Try a regular window.'; } }
    });
    spot.appendChild(b);
    spot.appendChild(el('p', 'cp-msg', 'Use your school Google account.'));
  }

  function signOut() {
    keep(null);
    put('classpass-me', null);
    put('classpass-out', '1');
    return Promise.resolve(state(null));
  }

  window.IS8ClassPass = { ready: ready, send: send, signInButton: signInButton, signOut: signOut, who: function () { return state(); },
    mark: function () { var s = stored(); return s ? String(s.pass).slice(-12) : ''; },   // tells two sign-ins apart (game-host.js, video-host.js), says nothing about who
    leave: leave, cover: function () { return coverP; },
    part: function (n) { if (n != null) PART = n; return PART; },
    oneLink: !!SHARE, teacher: send, isTeacher: function () { return state().teacher; } };
})();

;