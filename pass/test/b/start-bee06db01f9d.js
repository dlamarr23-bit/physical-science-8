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

  var CSS = '#sckLoad{position:fixed;inset:0;z-index:9000;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:6px;padding:16px;background:#fff;color:' + INK + ';font-family:Poppins,Arial,sans-serif;text-align:center;overflow:hidden}' +
    '#sckLoad.off{opacity:0;pointer-events:none;transition:opacity .22s}#sckLoad *{box-sizing:border-box}#sckLoad svg{overflow:visible;max-width:100%;height:auto}#sckLoad .ld-art{position:relative;display:flex;flex-direction:column;align-items:center;max-width:100%}' +
    '#sckLoad .ld-say{font-size:24px;font-weight:700;line-height:1.3;margin-top:14px}#sckLoad .ld-dots3 i{display:inline-block;width:6px;height:6px;margin-left:5px;border-radius:50%;background:' + INK + ';animation:ldDot 1.2s infinite}#sckLoad .ld-dots3 i:nth-child(2){animation-delay:.2s}#sckLoad .ld-dots3 i:nth-child(3){animation-delay:.4s}' +
    '#sckLoad .ld-note{font-size:15px;color:#4a5063;min-height:24px}#sckLoad .ld-again{font:700 16px Poppins,Arial,sans-serif;color:#fff;background:#123c5e;border:0;border-radius:10px;padding:11px 24px;margin-top:4px;cursor:pointer}#sckLoad .ld-again:focus-visible{outline:3px solid ' + C.gold + ';outline-offset:3px}#sckLoad [hidden]{display:none}' +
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
  var box = null, now = 'files', shown = 0, from = 0, at = Date.now(), t0 = at, timer = 0, over = false, BACK = false;
  // Google's sign-in leaves the page and comes back: the bar goes on from where it was
  try { var was = JSON.parse(sessionStorage.getItem(KEY) || 'null'); if (was && was.w === location.pathname + location.search && Date.now() - was.at < 20000) { shown = from = Math.min(0.6, was.p); t0 = was.t0; BACK = true; } } catch (e) { /* starts at the beginning */ }
  function mk(tag, cls, text) { var n = document.createElement(tag); if (cls) n.className = cls; if (text) n.textContent = text; return n; }
  // One of the five by chance, never the one from last time (Donny, 2026-12-31: "can you use all five and randomize the loading screen students see?").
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
    var st = mk('style'); st.id = 'sckLoadCss'; st.textContent = CSS;
    if (!document.getElementById('sckLoadCss')) document.head.appendChild(st);
    box = mk('div'); box.id = 'sckLoad';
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
    document.body.appendChild(box);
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
  // The work is on the page: the picture finishes while it fades, and nobody waits for it
  function done() {
    if (over) return;
    end();
    if (!box) return;
    now = 'ready'; shown = 1; words(); draw();
    box.className = 'off';
    var old = box;
    setTimeout(function () { if (old.parentNode) old.parentNode.removeChild(old); if (box === old) box = null; }, 260);   // (a new one may be up by then: again)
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