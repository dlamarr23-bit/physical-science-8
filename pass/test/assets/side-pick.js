/* BESIDE THE QUESTIONS, THE TEACHER'S SIDE (2026-12-23): Settings > Article and simulations beside the questions. The article is a Google Doc: paste its link and it
   is read right away; after a change in the Doc, Refresh the article. The server's side is SelfCheckArticle.gs, the student's is test-side.js.

   SIDE_PICK.card(o) -> the card's HTML     o = { id, sv(key), textIn(key, label, placeholder, small), esc, dep, ask(action, data), set(values, words), render() }
   SIDE_PICK.press(what)                    a button of the card (data-act="sidepick" data-v="refresh | preview | sim1 | sim2 | off1 | off2") */
(function () {
  // his sims by unit: a new one goes here (its folder name in the sim library)
  var SIMS = [
    ['Unit 1: Energy of Motion', [['Position Time Graphs', 'position-time-graphs'], ['Animal Motion', 'animal-motion'], ['Constant Velocity Car', 'constant-velocity-car'], ['Net Forces', 'net-forces'], ['Egg Drop Inertia', 'egg-drop-inertia'], ['How Friction Affects Speed', 'how-friction-affects-speed'], ['Does Friction Create Heat', 'does-friction-create-heat'], ['Determining How Mass Affects Friction', 'determining-how-mass-affects-friction-lab'], ['Kinetic Energy and Stopping Distance', 'kinetic-energy-and-stopping-distance'], ['Acceleration', 'acceleration'], ['Acceleration on a Ramp', 'acceleration-on-a-ramp'], ['Poker Chip Inertia', 'poker-chip-inertia'], ['Balloon Rocket', 'balloon-rocket'], ['Bouncing Ball', 'bouncing-ball'], ['Ramp Collision Lab', 'receiver-object-mass-and-motion'], ['Inertia and Collisions', 'inertia-and-collisions'], ['Crumple Zone Lab', 'crumple-zone-lab'], ['Newton\'s 3rd Law: Spring Scale Pull', 'newtons-third-law-spring-scales']]],
    ['Unit 2: Gravity & Energy Related to Position', [['Hot Wheels Potential Energy', 'hot-wheels-potential-energy'], ['Roller Coaster Physics', 'roller-coaster-physics'], ['Coaster Creator', 'coaster-creator'], ['Sled Energy and Collisions', 'sled-energy-and-collisions']]],
    ['Unit 3: Electricity & Magnetism', [['Circuit Builder', 'circuit-builder']]],
    ['Unit 5: Thermal Energy & Heat Flow', [['Heat Conduction Lab', 'heat-conduction-lab'], ['Heating Water', 'heating-water'], ['Hot vs Cold Diffusion Lab', 'temperature-and-diffusion'], ['States of Matter', 'states-of-matter'], ['Matter Drop (game)', 'matter-drop'], ['Freezing Point of Stearic Acid', 'freezing-point-of-stearic-acid'], ['Phase Changes', 'phase-changes'], ['Pressure and Phase Changes', 'pressure-and-phase-changes']]],
    ['Unit 6: Chemical Energy & Reactions', [['Molecular Model Kit', 'molecular-model-kit'], ['Density Block Lab', 'density-block-lab'], ['Flame Test Demo', 'flame-test-demo'], ['Rates of Chemical Reactions', 'rates-of-chemical-reactions'], ['pH / Endo-Exo Reactions', 'ph-endo-exo'], ['Chemical Changes Lab', 'chemical-changes'], ['Atom Challenge', 'atom-challenge'], ['Equation Balancer', 'equation-balancer']]]
  ];
  var SITE = 'https://physical-science-8.pages.dev/sims/', cur = null, state = {};
  function el(tag, cls, text) { var n = document.createElement(tag); if (cls) n.className = cls; if (text != null) n.textContent = text; return n; }
  function docId(v) { v = String(v || '').trim(); if (!/^https:\/\/(docs|drive)\.google\.com\//i.test(v) || /\/d\/e\/|\/(folders|spreadsheets|presentation|forms)\//.test(v)) return ''; var m = /\/d\/([-\w]{10,})/.exec(v) || /[?&]id=([-\w]{10,})/.exec(v); return m ? m[1] : ''; }
  function simOk(v) { v = String(v || '').trim(); return /^(?:(?:https?:\/\/)?physical-science-8\.pages\.dev)?\/?sims\/[a-z0-9][a-z0-9-]*\/?(?:index\.html)?(?:[?#].*)?$/i.test(v) || /^https:\/\/[^\s"'<>\\]+$/i.test(v); }
  // the page that lists every simulation, not one of them
  function simList(v) { return /^(?:(?:https?:\/\/)?physical-science-8\.pages\.dev)?\/?sims(?:\.html)?\/?(?:[?#](?!(?:.*&)?sim=[\w-]).*)?$/i.test(String(v || '').trim()) || /^https?:\/\/sim-library-87y\.pages\.dev\/?(?:index\.html)?(?:[?#].*)?$/i.test(String(v || '').trim()); }
  function when(t) { return new Date(t).toLocaleString([], { month: 'short', day: 'numeric', hour: 'numeric', minute: '2-digit' }); }
  function many(n, one) { return n + ' ' + one + (n === 1 ? '' : 's'); }
  function flat(t) { return String(t).toLowerCase().replace(/[^a-z0-9]+/g, ' ').trim(); }

  function run(o, action, data) {
    var s = state[o.id];
    s.busy = action; s.bad = '';
    o.ask(action, data).then(function (r) {
      s.busy = '';
      if (r && r.ok) { s.loaded = true; s.article = r.article; s.changed = !!r.changed; s.gone = !!r.gone; if (r.html) s.html = r.html; }
      else { s.loaded = true; s.bad = r && r.message || 'That didn\'t work. Try again in a minute.'; }
      if (action === 'checkArticleRefresh' && r && r.ok) { s.fresh = true; if (r.v && !/^(localhost|127\.)/.test(location.hostname)) fetch('/api/article/' + o.id + '/' + r.v).catch(function () { /* only a head start */ }); }
      draw(o);
    }, function () { s.busy = ''; s.loaded = true; s.bad = 'No answer. Check the internet and try again.'; draw(o); });
  }
  function draw(o) { if (cur && cur.id === o.id) cur.render(); }
  function refresh(o, link) { var s = state[o.id]; s.tried = link; s.fresh = false; run(o, 'checkArticleRefresh', { id: o.id, link: link }); }

  function card(o) {
    cur = o;
    var esc = o.esc, link = String(o.sv('tsArticle') || '').trim(), id = docId(link), s = state[o.id] = state[o.id] || {}, h = '';
    if (link && !s.loaded && !s.busy) run(o, 'checkArticleGet', { id: o.id });
    var mine = s.article && s.article.doc === id ? s.article : null;
    h += '<p class="why">Whatever you put here stays on the left while students work through the questions on the right. With more than one, each gets its own tab.</p>';
    h += o.textIn('tsArticle', 'Article or lab directions (a Google Doc link)', 'https://docs.google.com/document/d/...', 'Open the Doc and copy the address at the top of the page. Students never open the Doc itself, so you don\'t have to share it. Comments in the Doc are left out.');
    if (link) {
      var line = '', bad = false;
      if (s.busy) line = s.busy === 'checkArticleGet' ? 'Looking...' : 'Reading the Doc. A long one with many pictures can take a minute...';
      else if (s.bad) { line = s.bad; bad = true; }
      else if (!id) { line = 'That is not a link to a Google Doc.'; bad = true; }
      else if (!mine) { line = 'Not read yet, so students don\'t see it. Press Refresh the article.'; bad = true; }
      else line = (s.fresh ? '\u2713 Ready. ' : '') + '"' + mine.name + '": ' + many(mine.words, 'word') + ', ' + many(mine.pics, 'picture') + '. Read ' + when(mine.at) + '.';
      h += '<div class="spk-box"><p class="' + (bad ? 'spk-bad' : 'spk-say') + '" role="status">' + esc(line) + '</p>';
      if (mine && !s.busy) {
        if (s.changed) h += '<p class="spk-bad">You changed the Doc after that. Press Refresh the article so students get the change.</p>';
        if (s.gone) h += '<p class="spk-bad">The Doc doesn\'t open any more. Students still have the article as it was.</p>';
        (mine.notes || []).forEach(function (n) { h += '<p class="spk-bad">' + esc(n) + '</p>'; });
      }
      h += '<div class="spk-row"><button type="button" class="b' + (mine && !s.changed ? '' : ' main') + '" data-act="sidepick" data-v="refresh" data-fk="spk-r"' + (s.busy || !id ? ' disabled' : '') + '>Refresh the article</button>' +
        (mine ? '<button type="button" class="b" data-act="sidepick" data-v="preview" data-fk="spk-p"' + (s.busy ? ' disabled' : '') + '>See what students see</button>' : '') +
        (id ? '<a class="b" href="https://docs.google.com/document/d/' + esc(id) + '/edit" target="_blank" rel="noopener">Open the Doc</a>' : '') + '</div></div>';
      h += o.textIn('tsArticleName', 'Name on its tab', 'Article', 'Like: Directions');
    }
    [['tsSim', 'tsSimName', 'Simulation', '1'], ['tsSim2', 'tsSim2Name', 'Second simulation', '2']].forEach(function (x) {
      var v = String(o.sv(x[0]) || '').trim();
      if (x[3] === '2' && !v && !String(o.sv('tsSim') || '').trim()) return;
      h += '<div class="spk-sim">' + o.textIn(x[0], x[2], 'a /sims/ link or another https link', x[3] === '1' ? 'Your own simulations match the page\'s light or dark look and keep their place while students change questions. A PhET link works too.' : '');
      if (v && simList(v)) h += '<p class="spk-bad" role="status">This link opens your list of simulations, not one simulation. Press Pick one of my simulations below and choose the one students need.</p>';
      else if (v && !simOk(v)) h += '<p class="spk-bad">The link must start with https:// or /sims/, so it doesn\'t show for now.</p>';
      h += '<div class="spk-row"><button type="button" class="b sm" data-act="sidepick" data-v="sim' + x[3] + '" data-fk="spk-s' + x[3] + '">Pick one of my simulations</button>' + (v ? '<button type="button" class="b sm" data-act="sidepick" data-v="off' + x[3] + '" data-fk="spk-o' + x[3] + '">Take it out</button>' : '') + '</div>';
      if (v) h += o.textIn(x[1], 'Name on its tab', x[3] === '1' ? 'Simulation' : 'Simulation 2', '');
      h += '</div>';
    });
    return h;
  }

  function press(what) {
    var o = cur, s = o && state[o.id], v = {};
    if (!o) return;
    if (what === 'refresh') { refresh(o, String(o.sv('tsArticle') || '').trim()); o.render(); return; }
    if (what === 'preview') { preview(o); return; }
    var n = what.slice(-1) === '2' ? '2' : '';
    if (/^off/.test(what)) { v['tsSim' + n] = ''; v['tsSim' + n + 'Name'] = ''; o.set(v, 'Took the simulation out.'); o.render(); return; }
    pick(String(o.sv('tsSim' + n) || ''), function (name, folder) { v['tsSim' + n] = SITE + folder; v['tsSim' + n + 'Name'] = name; o.set(v, 'Simulation: ' + name); o.render(); });
  }
  // A link pasted over the old one is read right away. (The page saves the setting itself on every key.)
  document.addEventListener('change', function (e) {
    var t = e.target, o = cur;
    if (!o || !t.dataset || !/^ts(Article|Sim2?)$/.test(t.dataset.sset || '')) return;
    var link = t.value.trim(), s = state[o.id];
    if (t.dataset.sset === 'tsArticle') { s.bad = ''; if (docId(link) && link !== s.tried && !(s.article && s.article.doc === docId(link)) && !s.busy) refresh(o, link); }
    setTimeout(function () { draw(o); }, 0);
  });

  function dialog(title, cls) {
    var back = document.activeElement, fk = back && back.dataset ? back.dataset.fk : '', box = el('dialog', 'spk ' + (cls || '')), head = el('div', 'spk-head'), body = el('div', 'spk-body'), h = el('h2', null, title), x = el('button', 'b', 'Close');
    h.id = 'spkH'; box.setAttribute('aria-labelledby', 'spkH'); x.type = 'button';
    x.addEventListener('click', function () { box.close(); });
    head.appendChild(h); head.appendChild(x); box.appendChild(head); box.appendChild(body);
    box.addEventListener('close', function () { box.remove(); var b = back && back.isConnected ? back : fk && document.querySelector('[data-fk="' + fk + '"]'); if (b) b.focus(); });
    box.addEventListener('click', function (e) { if (e.target === box) box.close(); });
    ['keydown', 'input', 'change'].forEach(function (n) { box.addEventListener(n, function (e) { e.stopPropagation(); }); });
    document.body.appendChild(box);
    box.showModal();
    return { box: box, body: body, bad: function (t) { body.innerHTML = ''; body.appendChild(el('p', 'spk-bad', t)); } };
  }
  function preview(o) {
    var s = state[o.id], d = dialog('What students see on the left', 'art');
    var put = function (html) { d.body.innerHTML = ''; var hold = el('div', 'tsd'); hold.appendChild(SCK_SIDE.article(html)); d.body.appendChild(hold); d.body.scrollTop = 0; };
    if (s.html) { put(s.html); return; }
    d.body.appendChild(el('p', 'spk-say', 'Getting the article...'));
    o.ask('checkArticleGet', { id: o.id, html: true }).then(function (r) { if (r && r.ok && r.html) { s.html = r.html; put(r.html); } else d.bad(r && r.message || 'The article didn\'t load. Try again in a minute.'); }, function () { d.bad('No answer. Check the internet and try again.'); });
  }
  function pick(now, then) {
    var d = dialog('Pick a simulation'), inp = el('input'), list = el('div', 'spk-list'), none = el('p', 'spk-say');
    inp.type = 'search'; inp.placeholder = 'Type to find a simulation'; inp.setAttribute('aria-label', 'Find a simulation'); inp.autocomplete = 'off'; none.setAttribute('role', 'status');
    SIMS.forEach(function (u) {
      var g = el('div', 'spk-unit'); g.appendChild(el('h3', null, u[0]));
      u[1].forEach(function (x) {
        var on = now.replace(/\/+$/, '').slice(-x[1].length - 1) === '/' + x[1], b = el('button', 'spk-v' + (on ? ' on' : ''), x[0]); b.type = 'button'; b._t = flat(x[0] + ' ' + u[0]);
        if (on) b.appendChild(el('span', null, 'Picked now'));
        b.addEventListener('click', function () { d.box.close(); then(x[0], x[1]); });
        g.appendChild(b);
      });
      list.appendChild(g);
    });
    inp.addEventListener('input', function () {
      var w = flat(inp.value).split(' ').filter(String), n = 0;
      Array.prototype.forEach.call(list.children, function (g) { var some = false; Array.prototype.forEach.call(g.querySelectorAll('button'), function (b) { var hit = w.every(function (y) { return b._t.indexOf(y) !== -1; }); b.hidden = !hit; if (hit) { some = true; n++; } }); g.hidden = !some; });
      none.textContent = n ? '' : 'No simulation with those words.';
    });
    d.body.appendChild(inp); d.body.appendChild(none); d.body.appendChild(list);
    inp.focus();
  }
  window.SIDE_PICK = { card: card, press: press };
}());
