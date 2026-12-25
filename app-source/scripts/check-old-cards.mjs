// Old assignments on the Launchpad (2026-12-23): the Edit / Results buttons of the ones that keep their own Google Sheet, the cards brought into
// the new format (LP_SWAP, "Old version" numbers, Go back to the old version, Delete) and the disputed answers' links. The real launchpad.html,
// with a pretend sign-in, the site's own list keeper (server/worker.js, storage in memory), a pretend Class List sheet and class-tools' pretend
// tests backend. Based on class-tools assessments/dev/launchpad-check.mjs. And a review game and a Video Check made here (2026-12-24): their cards, and + New.
//   node app-source/scripts/check-old-cards.mjs         (Chrome or Edge with no window; about half a minute)
// CT=<class-tools folder> (else the one beside this repository). SHOTS=<folder> saves pictures. SAY=1 lists every check. PORT=<number>: it and the next two are used.
import http from 'node:http';
import vm from 'node:vm';
import { spawn } from 'node:child_process';
import { existsSync, mkdtempSync, readFileSync, rmSync, statSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { extname, join, normalize } from 'node:path';
import { fileURLToPath } from 'node:url';

const SITE = fileURLToPath(new URL('../../', import.meta.url));
const CT = [process.env.CT, join(SITE, '../class-tools'), join(SITE, '../../class-tools')].find((p) => p && existsSync(join(p, 'assessments/dev/local-backend.mjs')));
if (!CT) { console.log('The class-tools folder was not found (set CT=<folder>), so nothing was checked.'); process.exit(1); }
const WEB = join(CT, 'assessments/web/'), PAGES = Number(process.env.PORT) || 9351, BACK = PAGES + 1, DEV = PAGES + 2;
let bad = 0, count = 0;
const ok = (c, m, x) => { count++; if (!c) { bad++; console.log('FAIL ' + m + '   ' + String(JSON.stringify(x)).slice(0, 900)); } else if (process.env.SAY) console.log('ok   ' + m); };
const wait = (ms) => new Promise((r) => setTimeout(r, ms));

/* ---------------- the pretend site ---------------- */
const worker = readFileSync(join(SITE, 'app-source/server/worker.js'), 'utf8').replace(/\r/g, '');
const from = (a, b) => worker.slice(worker.indexOf(a), worker.indexOf(b));
const keeper = vm.runInNewContext(from('const MAX_LAUNCHPAD', "/* ---------------- the teacher's Lesson Plans") + from('async function classListLaunchpad', '// The teacher pages (Leaderboard, Launchpad)') +
  '\n;({ getLaunchpad, putLaunchpad, classListLaunchpad })', { TextDecoder, Date, JSON, Object, Array, Set, String, setTimeout, json: (o, status) => ({ o, status: status || 200 }), readLimited: async (r) => r, same: (a, b) => a === b, classListKey: async () => 'a'.repeat(64) });
const kv = {}, env = { EDIT_PASSWORD: 'x', FLASHCARDS: { get: async (k) => (kv[k] ? JSON.parse(kv[k]) : null), put: async (k, v) => { kv[k] = v; } } };
const lp = () => JSON.parse(kv.launchpad), cardIn = (id) => lp().items.find((i) => i.id === id);
let saving = 0, savedWait = 0, quarters = [], many = false;   // the pretend Class List sheet: slow on purpose, quarter ends, disputes everywhere
const APP = (n) => 'https://physical-science-8.pages.dev/pass/?app=AKfycb' + 'z'.repeat(20) + n, SHEET = (n) => '1' + 'A'.repeat(30) + n;
const period = (p, o) => ({ period: p, status: 'ok', assigned: 20, completed: 15, started: 18, graded: 15, scoreSum: 1200, ...o });
const numbers = (o = {}, extra = {}) => ({ schemaVersion: 1, assignment: { completion: { status: 'ok', scores: 'live_results_grade', periods: [period('1', o), period('2', o)] }, ...extra } });
const saved = () => Object.fromEntries(lp().items.filter((i) => i.sheet).map((i) => [i.sheet, { at: Date.now() - 3600000, result: numbers({}, { disputes: many || i.id === 'plain001' || i.id === 'game0001' ? { open: 2, total: 3 } : { open: 0, total: 0 } }) }]));
const STUB = `(function(){ function post(m){ return fetch('/__lp', { method: 'POST', body: JSON.stringify(m) }).then(function(r){ return r.json(); }).then(function(d){ if(d.error){ var e = new Error(d.error); e.status = d.status; throw e; } return d; }); }
  window.PS8Pass = { ask: function(m){ return m.type === 'classList' ? Promise.resolve({ connected: true, url: location.origin + '/__sheet', key: 'k', students: 40, classes: [{ show: true, showsAs: '1' }, { show: true, showsAs: '2' }] }) : post(m); },
    view: function(){ return { teacher: true }; }, onChange: function(){}, teacherSignIn: function(){}, studentView: function(){ return false; }, setStudentView: function(){}, theme: function(){ return 'light'; } }; })();`;
// what the tests say about a test, when a check wants something else than the pretend backend's own answer: window.$fake = {test ID: its card}
const FAKE = `;(function(){ var CP = window.IS8ClassPass, send = CP && CP.send; if (!send) return; CP.send = function(a, d){ return send.apply(CP, arguments).then(function(r){ var f = JSON.parse(localStorage.getItem('fake') || '{}'); if (a === 'checkLaunchpad' && f.down) return { error: 'x', message: 'The tests are resting.' }; if (f.games) (r.list || Object.keys(r.cards || {}).map(function(k){ return r.cards[k]; })).forEach(function(t){ if (!t.missing) t.game = f.games.indexOf(t.id) !== -1 || undefined; }); if (f.videos) (r.list || Object.keys(r.cards || {}).map(function(k){ return r.cards[k]; })).forEach(function(t){ if (!t.missing) t.watch = f.videos.indexOf(t.id) !== -1 || undefined; }); if (a === 'checkLaunchpad' && r.cards) Object.keys(f).forEach(function(k){ if (r.cards[k]) r.cards[k] = Object.assign({}, r.cards[k], f[k]); }); return r; }); }; })();`;
const TYPES = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.png': 'image/png', '.jpg': 'image/jpeg', '.svg': 'image/svg+xml', '.woff2': 'font/woff2' };
const pages = http.createServer(async (rq, rs) => {
  let p = decodeURIComponent(new URL(rq.url, 'http://x').pathname), body = '';
  const send = (b, t) => { rs.writeHead(200, { 'Content-Type': t, 'Cache-Control': 'no-store' }); rs.end(b); };
  if (p === '/__sheet') { for await (const c of rq) body += c; const m = JSON.parse(body), s = saved(); if (m.fn === 'launchpadSaved') await wait(savedWait); return send(JSON.stringify({ ok: true, result: m.fn === 'launchpadSaved' ? { quarters, saved: s } : { version: '2026.12.19' } }), 'application/json'); }
  if (p === '/__lp') {
    for await (const c of rq) body += c;
    const m = JSON.parse(body); if (m.type === 'saveLaunchpad') saving++;
    const r = m.type === 'launchpad' ? await keeper.getLaunchpad(env) : await keeper.putLaunchpad(new TextEncoder().encode(JSON.stringify(m)), env);
    return send(JSON.stringify(r.o.error ? { ...r.o, status: r.status } : r.o), 'application/json');
  }
  if (p === '/assets/pass-menu.js') return send(STUB, 'text/javascript');
  if (p === '/launchpad') p = '/launchpad.html';
  const test = /^\/pass\/tests?\//.test(p), dir = test ? WEB : SITE;
  if (test) p = p.slice(5);
  if (p.endsWith('/')) p += 'index.html';
  const f = normalize(join(dir, p));
  if (!f.startsWith(normalize(dir)) || !existsSync(f) || statSync(f).isDirectory()) { rs.writeHead(404); rs.end(); return; }
  let b = readFileSync(f);
  if (/test-pass\.js$/.test(f)) b = b.toString('utf8').replace('localhost:8797', 'localhost:' + BACK) + FAKE;
  if (test && /tests[\\/]index\.html$/.test(f)) b = b.toString('utf8').replace('<head>', '<head><script>window.PS8_LAUNCHPAD = true;</script>');
  send(b, TYPES[extname(f)] || 'application/octet-stream');
}).listen(PAGES);
const back = spawn(process.execPath, [join(CT, 'assessments/dev/local-backend.mjs')], { env: { ...process.env, PORT: String(BACK) }, stdio: ['ignore', 'pipe', 'inherit'] });
let said = '';
back.stdout.on('data', (d) => (said += d));
for (let k = 0; k < 150 && !/Pretend backend on/.test(said); k++) await wait(100);
const ask = async (action, data = {}) => (await fetch('http://localhost:' + BACK + '/', { method: 'POST', body: JSON.stringify({ pass: 'local:teacher', action, v: 'x', ...data }) })).json();
await ask('checkDelete', { ids: (await ask('checkList')).list.map((t) => t.id) });
const made = [];
for (const title of ['Gravity Reading (copy)', 'Waves Lab', 'Plain New Test']) made.push((await ask('checkMake', { title, kind: 'Assessment', group: 'Somewhere else', periods: '1' })).id);
await ask('checkEdit', { ids: made, set: { open: false } });
const linkOf = Object.fromEntries((await ask('checkList')).list.map((t) => [t.id, t.link])), [A, B, C] = made;
const old = (id, title, kind, n, unit) => ({ id, title, kind, unit: unit || 'Unit 1: Forces', link: APP(n), sheet: SHEET(n), date: '2026-10-0' + (n % 9 + 1) });
kv.launchpad = JSON.stringify({ saved: Date.now(), kinds: {}, items: [
  old('game0001', 'Waves Review Game', 'Review Game', 101), old('video001', 'Video Check: MythBusters', 'Video Check', 102), old('lesson01', 'Live Lesson: Safety Rules', 'LL', 103), old('escape01', 'Net Force Escape Room', 'Escape Room', 104),
  old('plain001', 'Gravity Reading', 'Self-Check', 105, 'Unit 2: Gravity'), old('plain002', 'Waves Lab', 'Lab', 106, 'Unit 2: Gravity'), old('plain003', 'Magnets', 'Self-Check', 107, 'Unit 2: Gravity'),
  { ...old('nosheet1', 'Game with no sheet', 'Review Game', 108), sheet: '' },
  { id: 'test0001', title: 'Plain New Test', kind: 'Test', unit: 'Unit 2: Gravity', link: linkOf[C], sheet: '', date: '2026-12-01' }] });

/* ---------------- the browser ---------------- */
const exe = [process.env.CHROME, 'C:/Program Files/Google/Chrome/Application/chrome.exe', 'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe'].find((p) => p && existsSync(p));
if (!exe) { console.log('No Chrome or Edge here, so the page was NOT checked.'); back.kill(); process.exit(1); }
const profile = mkdtempSync(join(tmpdir(), 'old-cards-'));
const chrome = spawn(exe, ['--headless=new', '--remote-debugging-port=' + DEV, '--user-data-dir=' + profile, '--no-first-run', '--disable-gpu', '--window-size=1366,657', 'about:blank'], { stdio: 'ignore' });
async function finish(code) {
  clearTimeout(limit);
  try { await cdp('Browser.close'); } catch { /* gone */ }
  chrome.kill(); back.kill(); pages.close(); await wait(400);
  try { rmSync(profile, { recursive: true, force: true }); } catch { /* the temp folder is cleaned later */ }
  process.exit(code);
}
const limit = setTimeout(() => { console.log('FAIL took too long'); finish(1); }, 240000);
let ws, n = 0, dialogs = 0; const waiting = {}, errors = [];
function cdp(method, params = {}) { return new Promise((res, rej) => { const id = ++n; waiting[id] = [res, rej]; ws.send(JSON.stringify({ id, method, params })); setTimeout(() => rej(new Error(method + ' took too long')), 25000); }); }
async function js(text) {
  const r = await cdp('Runtime.evaluate', { expression: '(async()=>{' + text + '})()', awaitPromise: true, returnByValue: true, userGesture: true });
  if (r.exceptionDetails) throw new Error((r.exceptionDetails.exception || {}).description + '\n  in: ' + text.slice(0, 400));
  return r.result.value;
}
const shot = async (name) => { if (process.env.SHOTS) { await wait(250); writeFileSync(join(process.env.SHOTS, name + '.png'), Buffer.from((await cdp('Page.captureScreenshot')).data, 'base64')); } };
const HELP = `window.$t = (ms) => new Promise((r) => setTimeout(r, ms));
window.$ = (s, d) => (d || document).querySelector(s); window.$$ = (s, d) => [...(d || document).querySelectorAll(s)];
window.$b = (t, s, d) => $$(s || 'button', d).filter((b) => b.getClientRects().length && (typeof t === 'string' ? b.textContent.trim() === t : t.test(b.textContent))).pop();
window.$until = async (f, ms) => { const end = Date.now() + (ms || 10000); let v, e; while (Date.now() < end) { try { v = f(); } catch (x) { v = 0; e = x; } if (v) return v; await $t(40); } throw new Error('never happened: ' + f + (e ? ' ' + e : '')); };
window.$row = (t) => $$('.lp-table-row').find((r) => $('.lp-title-btn', r).textContent === t);
window.$menu = (t) => { $('.lp-more', $row(t)).click(); return $$('.lp-popmenu button').map((b) => b.textContent); };
window.$view = () => $('.lp-tests'); window.$fw = () => ($('.lp-tests-frame') || {}).contentWindow; window.$bar = () => ($('.lp-undo') || {}).innerText || '';
if (window.top === window) { window.$opened = []; window.open = (u) => { $opened.push(u); return null; }; }`;
for (let k = 0, tabs = []; k < 300 && !ws; k++) { await wait(100); try { tabs = (await (await fetch('http://127.0.0.1:' + DEV + '/json')).json()).filter((t) => t.type === 'page'); } catch { /* starting */ } if (tabs.length) ws = new WebSocket(tabs[0].webSocketDebuggerUrl); }
if (!ws) { console.log('FAIL Chrome did not start in time (is another check running?). Run it again.'); await finish(1); }
await new Promise((r) => (ws.onopen = r));
ws.onmessage = (e) => {
  const m = JSON.parse(e.data);
  if (m.id && waiting[m.id]) { const [res, rej] = waiting[m.id]; delete waiting[m.id]; if (m.error) rej(new Error(m.error.message)); else res(m.result); }
  if (m.method === 'Page.javascriptDialogOpening') { if (m.params.type !== 'beforeunload') dialogs++; cdp('Page.handleJavaScriptDialog', { accept: true }).catch(() => {}); }
  if (m.method === 'Runtime.exceptionThrown') { const x = m.params.exceptionDetails; errors.push((x.exception || {}).description || x.text); }
};
await cdp('Page.enable'); await cdp('Runtime.enable'); await cdp('Network.enable');
await cdp('Network.setBlockedURLs', { urls: ['*google*', '*youtube*'] });
await cdp('Emulation.setDeviceMetricsOverride', { width: 1366, height: 657, deviceScaleFactor: 1, mobile: false });
await cdp('Page.addScriptToEvaluateOnNewDocument', { source: HELP });
const go = async (path) => { await cdp('Page.navigate', { url: 'about:blank' }); for (let k = 0; k < 100 && (await js('return location.href').catch(() => '')) !== 'about:blank'; k++) await wait(50); await cdp('Page.navigate', { url: 'http://localhost:' + PAGES + path }); await wait(150); };
const READY = `await $until(() => $$('.lp-table-row').length && $$('.lp-ov').length > 3 && !$$('.lp-skel').length);`;
const fake = (o) => js(`localStorage.setItem('fake', ${JSON.stringify(JSON.stringify(o))})`);
try {
  let r, c;
  await go('/launchpad'); await js(`localStorage.setItem('ps8-tests-pass-v1', JSON.stringify({ pass: 'local:teacher', user: { teacher: true }, at: Date.now() }))`); await go('/launchpad');
  // ---- 1. Edit and Results on the old assignments that keep their own sheet
  r = await js(`${READY} await $until(() => $$('.lp-pill').length === 1); const of = (t) => $$('.lp-lesson-btns .lp-btn', $row(t)).map((b) => b.textContent); const e = $b(/Edit/, 'a', $row('Waves Review Game')), s = $b(/Results/, 'a', $row('Waves Review Game'));
    return { game: of('Waves Review Game'), video: of('Video Check: MythBusters'), lesson: of('Live Lesson: Safety Rules'), escape: of('Net Force Escape Room'), plain: of('Gravity Reading'), none: of('Game with no sheet'), test: of('Plain New Test'), e: e.getAttribute('href'), s: s.href, t: s.target, wide: document.documentElement.scrollWidth <= innerWidth };`);
  const two = '\u270E Edit,\u2630 Results';
  ok(String(r.game) === two && String(r.escape) === two && String(r.video) === two + ',Assign,\u25B6 Live lesson' && String(r.lesson) === two + ',Assign,\u25B6 Projector,\u2630 Remote', 'Review Game, Video Check, Live Lesson and Escape Room rows have Edit and Results, and keep their lesson buttons', r);
  ok(!r.plain.length && !r.none.length && r.test.length === 3 && r.wide, 'a plain Self-Check and one with no sheet have none, a test keeps its own three', r);
  ok(r.e === '#sheet/game0001' && r.s.includes(SHEET(101)) && r.t === '_blank', 'Edit is an address on the Launchpad, Results its Google Sheet', r);
  await js('scrollTo({ top: $(".lp-table").getBoundingClientRect().top + scrollY - 70, behavior: "instant" })'); await shot('1-rows');
  r = await js(`$b(/Edit/, 'a', $row('Waves Review Game')).click(); await $until(() => !$view().hidden && $fw() && window.$fw().document.readyState === 'complete' && $('.lp-tests-wait').hidden); const f = $fw().location, i = LP_TESTS.sheetInfo('${SHEET(101)}');
    return { hash: location.hash, f: f.pathname + f.search + f.hash, title: document.title, cls: $view().className, i, none: LP_TESTS.sheetInfo('nope') };`);
  ok(r.hash === '#sheet/game0001' && r.f === '/pass/tests/?in=launchpad#sheet/' + SHEET(101) && r.title === 'Waves Review Game · Launchpad' && / page/.test(r.cls), 'Edit opens the view with the frame at #sheet/<its Google Sheet>', r);
  ok(r.i.title === 'Waves Review Game' && r.i.kind === 'Review Game' && r.i.link === APP(101) && r.none === null, 'sheetInfo gives the editor its title, type and student link', r.i);
  r = await js(`LP_TESTS.at('', '', false); LP_TESTS.at('', '', true); const kept = $view().className; LP_TESTS.at('sheet/${SHEET(101)}', '', false); const h1 = location.hash; history.back(); await $until(() => $view().hidden); const h2 = location.hash; history.forward(); await $until(() => !$view().hidden); const h3 = location.hash + ' ' + $fw().location.hash; LP_TESTS.at('', 'push', false); return { kept, h1, h2, h3, shut: $view().hidden, h4: location.hash };`);
  ok(/ page/.test(r.kept) && r.h1 === '#sheet/game0001' && r.h2 === '' && r.h3 === '#sheet/game0001 #sheet/' + SHEET(101) && r.shut && r.h4 === '', 'Back, Forward and the editor\'s own way back work', r);
  r = await js(`location.hash = '#test/${C}/questions'; await $until(() => !$view().hidden && $('.ap-tab.on', $fw().document)); location.hash = '#sheet/escape01'; await $until(() => $fw().location.hash === '#sheet/${SHEET(104)}'); return document.title;`);
  ok(r === 'Net Force Escape Room · Launchpad', 'from a test to an old assignment in the same frame', r);
  await go('/launchpad#sheet/video001');
  r = await js(`await $until(() => $view() && !$view().hidden && $fw() && $fw().location.hash === '#sheet/${SHEET(102)}'); return [location.hash, document.title];`);
  ok(r[0] === '#sheet/video001' && /^Video Check/.test(r[1]), 'a reload opens the same one, once the list is read', r);
  await go('/launchpad#sheet/notthere99');
  r = await js(`${READY} await $until(() => /isn't on this list/.test($bar())); return [location.hash, !$view() || $view().hidden];`);
  ok(r[0] === '' && r[1], 'one that is gone says so and stays on the list', r);
  // ---- 3. disputes, before the move: the sheets
  r = await js(`const f = $('.lp-dispute', $row('Gravity Reading')); const al = $('#lpDisputes b'), m = $$('.lp-dsp-list a').map((b) => b.innerText); return { t: f.textContent, h: f.href, al: al.textContent, m, o: $b(/Waves Review Game/, '.lp-dsp-list a').href };`);
  ok(/2 disputed answers/.test(r.t) && r.h.includes(SHEET(105)) && /4 disputed answers are waiting/.test(r.al) && r.m.length === 2 && r.o.includes(SHEET(101)), 'an old assignment\'s disputes open its Google Sheet, also from the total', r);
  // ---- 2. brought into the new format
  // the new test already has a card of its own (made by itself), which goes
  await js(`localStorage.setItem('ps8-lp-made', JSON.stringify(['${A}']));`); await go('/launchpad'); await js(`${READY} await $until(() => $row('Gravity Reading (copy)'));`);
  const s0 = saving;
  r = await js(`return await LP_SWAP([{ card: 'plain001', test: '${A}', link: '${linkOf[A]}' }, { card: 'plain002', test: '${B}', link: '${linkOf[B]}' }, { card: 'test0001', test: '${B}', link: '${linkOf[B]}' }, { card: 'plain003', test: '${A}', link: '${linkOf[A]}' }, { card: 'plain003', test: 'zzzz9', link: '${linkOf[C]}' }, { card: 'nope', test: '${A}', link: '${linkOf[A]}' }]);`);
  ok(r.done.map((d) => d.card).join() === 'plain001,plain002' && r.refused.length === 4 && /already a test/.test(r.refused[0].why) && r.removed.length === 1, 'LP_SWAP moves two, refuses a test, a used test, a wrong link and no card, and says so', r);
  await js(`await $t(1200)`);
  c = cardIn('plain001');
  ok(c.link === linkOf[A] && c.old === APP(105) && c.sheet === SHEET(105) && c.title === 'Gravity Reading' && c.kind === 'Self-Check' && c.unit === 'Unit 2: Gravity' && c.date === '2026-10-07', 'link, old link and sheet are right; title, type, unit and date stay (the new copy has another name and unit)', c);
  ok(lp().items.map((i) => i.id).join() === 'game0001,video001,lesson01,escape01,nosheet1,plain001,plain002,plain003,test0001' && saving - s0 <= 3, 'every card keeps its place, in one save (and the page\'s own follow-up)', [lp().items.map((i) => i.id), saving - s0]);
  r = await js(`${READY} const w = $row('Gravity Reading'); return { btns: $$('.lp-lesson-btns .lp-btn', w).map((b) => b.textContent), label: $('.lp-overall', w).innerText, tip: $('.lp-ov', w).dataset.tip, chip: $('.lp-period .lp-pct', w).dataset.tip, dup: $$('.lp-flag').map((f) => f.textContent), disp: !!$('.lp-dispute', w), send: !!$('.lp-tosend', w), sheet: $$('.lp-table-actions a', w).length, dot: $('.lp-dot', w).className, miss: $('#lpMissing').hidden, unit: w.closest('tbody').innerText.split('\\n')[1] || '' };`);
  ok(r.btns.length === 3 && /old version/i.test(r.label) && /75%/.test(r.label) && /from the old version/.test(r.tip) && /old version/.test(r.chip), 'the row is a test\'s, with the old sheet\'s numbers marked Old version', r);
  ok(!r.dup.some((x) => /Duplicate/.test(x)) && !r.disp && !r.send && r.sheet === 1 && /ok/.test(r.dot) && r.miss, 'no duplicate flag, no old disputes or grades to send, no results sheet button, no "isn\'t on this list"', r);
  await js('scrollTo({ top: $row("Gravity Reading").getBoundingClientRect().top + scrollY - 200, behavior: "instant" })'); await wait(300); await shot('2-swapped');
  r = (await keeper.classListLaunchpad({ json: async () => ({ key: 'a'.repeat(64) }) }, env)).o.items;
  ok(r.length === 7 && r.find((i) => i.sheet === SHEET(105)).app === APP(105).split('app=')[1] && r.find((i) => i.sheet === SHEET(101)).app === APP(101).split('app=')[1], 'the Class List sheet still gets the old sheet with the old link\'s app', r);
  // the menu, the panel, the form, Delete
  r = await js(`const m = $menu('Gravity Reading'); return m;`); await shot('3-menu');
  ok(r.includes('Old version (Google Sheet)') && r.includes('Go back to the old version') && !r.includes('Code and updates'), 'the menu has the old version and the way back', r);
  r = await js(`$b('Old version (Google Sheet)', '.lp-popmenu button').click(); const o = $opened.pop(); $('.lp-dot', $row('Gravity Reading')).click(); await $until(() => !$('#lpPanel').hidden); await $t(200); const p = $('#lpPanel').innerText; return { o, p, u: !!$b(/Update now/, '#lpPanel button'), ref: !!$b(/Refresh this assignment/, '#lpPanel button') };`); await shot('4-panel');
  ok(r.o.includes(SHEET(105)) && /numbers are from the old version/i.test(r.p) && /2 disputed answers left in the old Google Sheet/.test(r.p) && !r.u && !r.ref, 'the panel says whose numbers they are and never offers the old sheet\'s controls', r);
  r = await js(`$('.lp-p-x').click(); $menu('Gravity Reading'); $b('Delete', '.lp-popmenu button').click(); const t = $('.lp-dlg').innerText; $b('Cancel', '.lp-dlg button').click(); $menu('Gravity Reading'); $b('Edit card', '.lp-popmenu button').click(); const l = $('.lp-dlg').innerText; const d = $('#lpFDate'); d.value = '2026-10-20'; d.dispatchEvent(new Event('change')); $b('Save changes', '.lp-dlg button').click(); await $until(() => !$('.lp-dlg')); return [t, l];`);
  c = cardIn('plain001');
  ok((r[0].match(/Its old Google Sheet \(the old version\) stays in your Drive/g) || []).length === 2 && /Old version's Google Sheet/.test(r[1]), 'Delete says the old Google Sheet stays, both ways', r);
  ok(c.date === '2026-10-20' && c.old === APP(105) && c.sheet === SHEET(105) && c.link === linkOf[A], 'Edit card keeps the old version', c);
  // adding the old one again, and Change order
  r = await js(`location.hash = '#add=' + encodeURIComponent('${APP(105)}') + '&title=x&kind=Self-Check'; await $until(() => /already on the Launchpad/.test($('#lpStatus').innerText)); $('#lpOrder').click(); $$('.lp-move .lp-arrow').find((b) => b.getAttribute('aria-label') === 'Move Gravity Reading later').click(); $('#lpOrderSave').click(); await $until(() => $('#lpArrange').hidden); return $('.lp-dlg') ? 'form' : '';`);
  c = cardIn('plain001');
  ok(r === '' && c.old === APP(105) && lp().items[5].id === 'plain002', 'its old link can\'t be added again; Change order keeps the old version', [r, c]);
  // ---- the new one is started: its own numbers, and its disputes on its own page
  const own = numbers({ completed: 1, started: 2, graded: 1, scoreSum: 90 }, { disputes: { open: 2, total: 5 } });
  await fake({ [A]: own, [B]: numbers({ completed: 0, started: 0, graded: 0, scoreSum: 0 }) }); await go('/launchpad');
  r = await js(`${READY} await $until(() => $('.lp-dispute', $row('Gravity Reading'))); const w = $row('Gravity Reading'), f = $('.lp-dispute', w), al = $('#lpDisputes b'), m = $$('.lp-dsp-list a').map((b) => b.innerText);
    return { l: $('.lp-overall', w).innerText, l2: $('.lp-overall', $row('Waves Lab')).innerText, t: f.textContent, tag: f.tagName, h: f.getAttribute('href'), al: al.textContent, m };`); await shot('5-disputes');
  ok(!/old version/i.test(r.l) && /2\/40/.test(r.l) && /old version/i.test(r.l2) && /30\/40/.test(r.l2), 'started: its own numbers. Counted but never started: still the old version\'s', r);
  ok(r.tag === 'A' && /2 disputed answers/.test(r.t) && r.h === `#test/${A}/results/disputes`, 'a test\'s disputed answers open its Results > Disputes', r);
  r = await js(`$b(/Gravity Reading/, '.lp-dsp-list a').click(); await $until(() => $view() && !$view().hidden && $fw() && $('.ap-tab.on', $fw().document) && $('#asgDisputes', $fw().document)); return [location.hash, $opened.length, $('.ap-tab.on', $fw().document).innerText];`); await shot('6-disputes-page');
  ok(r[0].startsWith(`#test/${A}/results`) && r[1] === 0 && /Results/.test(r[2]), 'the total at the top opens the same place, never a sheet', r);
  kv.launchpad = JSON.stringify({ ...lp(), items: lp().items.filter((i) => i.id !== 'game0001') }); await go('/launchpad');
  r = await js(`${READY} await $until(() => !$('#lpDisputes').hidden && $$('.lp-dsp-list a').length === 1); const al = $('.lp-dsp-list a'); return [al.tagName, al.getAttribute('href'), $('#lpDisputes b').textContent];`);
  ok(r[0] === 'A' && r[1] === `#test/${A}/results/disputes` && /2 disputed answers are waiting/.test(r[2]), 'with one assignment the total is a plain link to it', r);
  // ---- back to the old version, and Undo
  await fake({});
  r = await js(`$menu('Gravity Reading'); $b('Go back to the old version', '.lp-popmenu button').click(); await $until(() => /is its old version again/.test($bar())); await $t(300); const w = $row('Gravity Reading'); return { test: !!$('.lp-pill', w), l: $('.lp-overall', w).innerText, sheets: $$('.lp-table-actions a', w).length, miss: $('#lpMissing').hidden, foot: $('#lpNoCard').innerText };`); await shot('7-back');
  c = cardIn('plain001');
  ok(c.link === APP(105) && !('old' in c) && !('tt' in c) && !('tg' in c) && c.sheet === SHEET(105) && c.title === 'Gravity Reading', 'Go back puts the old link back', c);
  ok(!r.test && /30\/40/.test(r.l) && !/old version/i.test(r.l) && r.sheets === 2 && r.miss && /Add 1 test/.test(r.foot), 'its row is an old assignment\'s again, and the copy isn\'t pushed at him', r);
  await js(`$b('Undo', '.lp-undo button').click(); await $until(() => /It's back/.test($bar())); await $t(500);`);
  c = cardIn('plain001');
  ok(c.link === linkOf[A] && c.old === APP(105) && c.sheet === SHEET(105) && c.title === 'Gravity Reading', 'Undo brings the new one back', c);
  // the tests don't answer: the old numbers stay, and it says the new one's couldn't be read
  await fake({ down: 1 }); await go('/launchpad');
  r = await js(`${READY} const w = await $until(() => /not read/i.test($('.lp-overall', $row('Gravity Reading')).innerText) && $row('Gravity Reading')); return [$('.lp-overall', w).innerText, $('.lp-ov', w).dataset.tip];`); await shot('8-not-read');
  ok(/old version/i.test(r[0]) && /30\/40/.test(r[0]) && /couldn't be read: The tests are resting/.test(r[1]) && !/as soon as a student/.test(r[1]), 'when the tests can\'t be read, the old numbers say the new one\'s are missing', r);
  await fake({}); await go('/launchpad'); await js(READY);
  // a later rename in the tests program is followed
  await ask('checkEdit', { ids: [A], set: { title: 'Gravity Reading 2' } }); await go('/launchpad');
  await js(`await $until(() => $row('Gravity Reading 2')); await $t(300);`); c = cardIn('plain001');
  ok(c.title === 'Gravity Reading 2' && !('tt' in c), 'a test renamed later renames its card', c);
  r = await js(`location.hash = '#sheet/plain001'; await $until(() => location.hash === '#test/${A}/questions'); return location.hash;`);
  ok(/questions$/.test(r), 'a kept address of its old editor opens the new test', r);
  // moved while Refresh metrics waits for the Class List sheet: the late answer is not the new test's numbers
  const D = (await ask('checkMake', { title: 'Magnets copy', kind: 'Assessment', group: '', periods: '1' })).id, linkD = (await ask('checkList')).list.find((t) => t.id === D).link;
  quarters = [{ name: 'Quarter 1', end: '2026-10-31' }]; await go('/launchpad'); await js(READY); savedWait = 2500;
  r = await js(`$b('Refresh metrics').click(); await $t(200); const s = await LP_SWAP([{ card: 'plain003', test: '${D}', link: '${linkD}' }, { card: 'nosheet1', test: '${D}', link: '${linkD}' }]); await $t(3200); await $until(() => !$$('.lp-skel').length); const w = $row('Magnets'); return { s, l: $('.lp-overall', w).innerText, sheets: $$('.lp-table-actions a', w).length };`);
  ok(r.s.done.length === 1 && r.s.refused.length === 1 && /old version/i.test(r.l) && /30\/40/.test(r.l) && !/saved/i.test(r.l), 'a card moved during Refresh metrics keeps its numbers marked Old version', r);
  savedWait = 0; quarters = [];
  // two cards with no sheet and no link can't both take one test
  const E = (await ask('checkMake', { title: 'Two of them', kind: 'Assessment', group: '', periods: '1' })).id, linkE = (await ask('checkList')).list.find((t) => t.id === E).link;
  await wait(900);
  const bare = (k) => ({ id: 'bare000' + k, title: 'Bare ' + k, kind: '', unit: '', link: '', sheet: '', date: '' });
  kv.launchpad = JSON.stringify({ ...lp(), items: [...lp().items, bare(1), bare(2)] }); await go('/launchpad');
  r = await js(`${READY} return await LP_SWAP(['bare0001', 'bare0002'].map((c) => ({ card: c, test: '${E}', link: '${linkE}' })));`);
  ok(r.done.length === 1 && r.refused.length === 1 && !r.removed.length && cardIn('bare0001') && cardIn('bare0002'), 'one test named twice moves one card and takes none away', r);
  // disputes in many assignments: the menu stays on the screen
  await wait(900);   // the page's own follow-up save first
  many = true; kv.launchpad = JSON.stringify({ ...lp(), items: [...lp().items, ...Array.from({ length: 15 }, (_, k) => old('extra' + (100 + k), 'Extra Review Game ' + k, 'Review Game', 200 + k))] }); await go('/launchpad');
  r = await js(`${READY} const m = await $until(() => $$('.lp-dsp-list a').length > 15 && $('.lp-dsp-list')), l = $$('a', m); return { n: l.length, wide: document.documentElement.scrollWidth <= innerWidth, seen: l.every((x) => x.getClientRects().length) };`); await shot('9-many');
  ok(r.n > 15 && r.wide && r.seen, 'a long list of disputed answers fits the page', r);
  // ---- a review game made here: the tests program says game: true for it (faked: { games: [ids] })
  await wait(900); many = false;
  const G = (await ask('checkMake', { title: 'Heat and Light', kind: 'Assessment', type: 'Classwork', group: 'Unit 1: Forces', periods: '1' })).id, H = (await ask('checkMake', { title: 'Plain Classwork', kind: 'Assessment', type: 'Classwork', group: 'Unit 1: Forces', periods: '1' })).id;
  const cardOfTest = (id) => lp().items.find((i) => i.link.includes('a=' + id));
  await js(`localStorage.setItem('ps8-lp-made', JSON.stringify(['${G}', '${H}']));`); await fake({ games: [G] }); await go('/launchpad');
  const see = `const look = (t) => { const w = $row(t), b = $('.lp-kind', w); return { pic: ($('img', b) || {}).src, tip: b.dataset.tip, btns: $$('.lp-lesson-btns a.lp-btn', w).map((x) => x.textContent + ' ' + x.getAttribute('href')), live: ($$('.lp-lesson-btns a.lp-btn', w)[1] || { dataset: {} }).dataset.tip, pill: ($('.lp-pill', w) || {}).textContent }; };`;
  r = await js(`${READY} ${see} await $until(() => $row('Heat and Light') && $('.lp-pill', $row('Heat and Light'))); const chips = $$('#lpChips .lp-chip').map((c) => c.textContent); $$('#lpChips .lp-chip').find((c) => c.textContent === 'Review Game').click(); const shown = $$('.lp-title-btn').map((x) => x.textContent); $$('#lpChips .lp-chip')[0].click(); return { g: look('Heat and Light'), h: look('Plain Classwork'), chips, shown };`); await wait(300);
  await js('scrollTo({ top: $row("Heat and Light").getBoundingClientRect().top + scrollY - 200, behavior: "instant" })'); await shot('9-game');
  c = cardOfTest(G);
  ok(c.kind === 'Review Game' && c.gm === 1 && c.sheet === '' && /review-game\.png$/.test(r.g.pic) && /^Review Game/.test(r.g.tip) && r.shown.includes('Heat and Light') && !r.shown.includes('Plain Classwork'), 'a new game\'s card is a Review Game: picture, badge, chip, and saved so', [r, c]);
  ok(cardOfTest(H).kind === 'Classwork' && !('gm' in cardOfTest(H)) && /classwork\.png$/.test(r.h.pic) && /time left/.test(r.h.live), 'plain Classwork stays what it was', [r.h, cardOfTest(H)]);
  ok(r.g.btns.join() === `\u270E Edit #test/${G}/questions,\u25B6 Live #test/${G}/results/live,\u2630 Results #test/${G}/results` && /their points/.test(r.g.live) && r.g.pill === 'Open', 'its row has the buttons of a test, not of an old game\'s sheet', r.g);
  r = await js(`$('.lp-title-btn', $row('Heat and Light')).click(); await $until(() => $view() && !$view().hidden && $fw() && $('.ap-tab.on', $fw().document) && location.hash === '#test/${G}/questions'); history.back(); await $until(() => $view().hidden); $('.lp-pill', $row('Heat and Light')).click(); await $until(() => /Closed Heat and Light/.test($bar()) && $('.lp-pill', $row('Heat and Light')).textContent === 'Closed'); return $menu('Heat and Light');`);
  ok(r.includes('Assign and Classroom') && !r.includes('Code and updates') && (await ask('checkList')).list.find((t) => t.id === G).open === false, 'it opens, closes, and has a test\'s menu', r);
  r = await js(`$b('Edit card', '.lp-popmenu button').click(); const was = $('#lpFKind').value; $('#lpFTitle').value = 'Heat Two'; $b('Save changes', '.lp-dlg button').click(); await $until(() => !$('.lp-dlg')); $menu('Heat Two'); $b('Edit card', '.lp-popmenu button').click(); $('#lpFKind').value = 'Classwork'; $b('Save changes', '.lp-dlg button').click(); await $until(() => /review game/.test($('.lp-dlg .cp-msg').innerText)); const m = $('.lp-dlg .cp-msg').innerText; $('.cp-dlg-x').click(); $menu('Heat Two'); $b('Delete', '.lp-popmenu button').click(); const d = $('.lp-dlg').innerText; $b('Cancel', '.lp-dlg button').click(); return { was, m, d };`);
  ok(r.was === 'Review Game' && cardOfTest(G).title === 'Heat Two' && cardOfTest(G).gm === 1 && /Not saved: this is a review game.*turn off Play it as a review game/.test(r.m) && /Delete the review game/.test(r.d), 'Edit card renames it and says how to make it plain classwork; its Delete box calls it a review game', [r, cardOfTest(G)]);
  r = await js(`const pickOf = (t) => $('.lp-tick', $row(t)); pickOf('Heat Two').click(); pickOf('Plain Classwork').click(); await $until(() => !$('#lpBulk').hidden); $b('Test', '#lpBulk button').click(); await $t(300); const a = $bar(); pickOf('Heat Two').click(); await $t(100); $b('Test', '#lpBulk button').click(); await $until(() => /labeled Test/.test($bar())); $b('Clear', '#lpBulk button').click(); return a;`); await wait(300);
  { const l = (await ask('checkList')).list, t = (id) => l.find((x) => x.id === id).type; ok(/keeps its label/.test(r) && t(G) === 'Classwork' && t(H) !== 'Classwork', 'the Label buttons never end a game by accident', [r, t(G), t(H)]); }
  // the switch is turned off in its Settings, or the tests program doesn't say: its label again. Then on again
  await fake({ games: [] }); await go('/launchpad'); await js(`${READY} ${see} await $until(() => /classwork\\.png$/.test(look('Heat Two').pic)); await $t(500);`); c = cardOfTest(G);
  ok(c.kind === 'Classwork' && !('gm' in c), 'no game any more: Classwork again', c);
  await fake({ games: [G] }); await go('/launchpad'); await js(`${READY} ${see} await $until(() => /review-game\\.png$/.test(look('Heat Two').pic)); await $t(500);`);
  ok(cardOfTest(G).gm === 1, 'and a game again', cardOfTest(G));
  // a type he picked himself is left alone
  { const l = lp(); kv.launchpad = JSON.stringify({ ...l, items: l.items.map((i) => (i.link.includes('a=' + G) ? { ...i, kind: 'Quizlet', gm: undefined } : i.link.includes('a=' + H) ? { ...i, kind: 'Review Game' } : i)) }); }
  await go('/launchpad'); await js(`${READY} await $t(900);`);
  ok(cardOfTest(G).kind === 'Quizlet' && cardOfTest(H).kind === 'Review Game' && !('gm' in cardOfTest(H)), 'a type he gave a card himself stays', [cardOfTest(G), cardOfTest(H)]);
  r = await js(`$('#lpAdd').click(); const m = $$('.lp-popmenu button').map((b) => b.firstChild.textContent); $('#lpAdd').click(); return m;`);
  ok(r.slice(0, 4).join() === 'New test,New classwork,New review game,New Video Check', '+ New has it beside the others', r);
  await go('/launchpad#new/game');
  r = await js(`await $until(() => window.LP_TESTS); const real = LP_TESTS.ready, got = []; LP_TESTS.ready = (a) => { const run = a.run; a.run = (w) => { got.push(w); run(w); }; real(a); }; await $until(() => got.length); await $t(500); return { got, box: !$view().hidden && !!$fw().document.querySelector('.dlg'), h: location.hash };`); await shot('10-new-game');
  ok(r.got.join() === 'game', 'New review game reaches the tests page as "game" (also as the address #new/game)', r);
  if (!r.box) console.log('note: the tests page in ' + CT + ' opens no box for "game" yet');
  // ---- a Video Check made here: the tests program says watch: true for it (faked: { videos: [ids] }), beside an old one that keeps its Google Sheet
  await wait(900);
  const V = (await ask('checkMake', { title: 'Seat Belts', kind: 'Assessment', type: 'Classwork', group: 'Unit 1: Forces', periods: '1' })).id, linkV = (await ask('checkList')).list.find((t) => t.id === V).link, LIVE = 'http://localhost:' + PAGES + '/pass/test/video/?a=' + V + '&mode=live';
  await js(`localStorage.setItem('ps8-lp-made', JSON.stringify(['${V}']));`); await fake({ games: [G], videos: [V] }); await go('/launchpad');
  const lookV = see + ` const all = (t) => $$('.lp-lesson-btns .lp-btn', $row(t)).map((b) => b.tagName + ' ' + b.textContent);`;
  r = await js(`${READY} ${lookV} await $until(() => $row('Seat Belts') && $('.lp-pill', $row('Seat Belts'))); await $t(500); const b = $b(/Live lesson/, 'a', $row('Seat Belts')); $$('#lpChips .lp-chip').find((c) => c.textContent === 'Video Check').click(); const shown = $$('.lp-title-btn').map((x) => x.textContent); $$('#lpChips .lp-chip')[0].click();
    return { v: look('Seat Belts'), all: all('Seat Belts'), old: all('Video Check: MythBusters'), shown, plain: all('Plain Classwork'), href: b.href, target: b.target, rel: b.rel, tip: b.dataset.tip, wide: document.documentElement.scrollWidth <= innerWidth, h: $$('.lp-lesson-btns', $row('Seat Belts'))[0].getBoundingClientRect().height };`);
  await js('scrollTo({ top: $row("Seat Belts").getBoundingClientRect().top + scrollY - 200, behavior: "instant" })'); await shot('11-video');
  c = cardOfTest(V);
  ok(c.kind === 'Video Check' && c.vd === 1 && !('gm' in c) && c.sheet === '' && /video-check\.png$/.test(r.v.pic) && /^Video Check/.test(r.v.tip) && r.shown.join() === ['Seat Belts', 'Video Check: MythBusters'].join(), 'a new Video Check\'s card: picture, badge, chip (with the old ones), and saved so', [r, c]);
  ok(r.all.join() === 'A \u270E Edit,A Live now,A \u2630 Results,A \u25B6 Live lesson' && r.href === LIVE && r.target === '_blank' && r.rel === 'noopener' && /projector/.test(r.tip) && r.v.pill === 'Open' && /who is watching/.test(r.v.live) && r.wide && r.h < 40, 'its row: a test\'s buttons and Live lesson, which opens the live screen in its own tab, in one line', r);
  ok(r.old.join() === 'A \u270E Edit,A \u2630 Results,BUTTON Assign,BUTTON \u25B6 Live lesson' && r.plain.length === 3, 'an old Video Check\'s row is as it was (Live lesson asks its sheet), and a plain one has no Live lesson', r);
  r = await js(`$('.lp-dot', $row('Seat Belts')).click(); await $until(() => !$('#lpPanel').hidden); await $t(200); const p = $('#lpPanel'), a = $b('Live lesson', '#lpPanel a'); const out = { h: $$('h3', p).map((x) => x.textContent), href: a && a.href, target: a && a.target }; $('.lp-p-x').click(); const m = $menu('Seat Belts'); $b('Delete', '.lp-popmenu button').click(); out.d = $('.lp-dlg').innerText; $b('Cancel', '.lp-dlg button').click(); $menu('Seat Belts'); $b('Edit card', '.lp-popmenu button').click(); out.was = $('#lpFKind').value; $('#lpFKind').value = 'Classwork'; $b('Save changes', '.lp-dlg button').click(); await $until(() => /Video Check/.test($('.lp-dlg .cp-msg').innerText)); out.m = $('.lp-dlg .cp-msg').innerText; $('.cp-dlg-x').click(); out.menu = m; $('.lp-tick', $row('Seat Belts')).click(); await $until(() => !$('#lpBulk').hidden); $b('Test', '#lpBulk button').click(); await $t(300); out.bar = $bar(); $b('Clear', '#lpBulk button').click(); return out;`);
  ok(r.h.includes('Video Check') && r.href === LIVE && r.target === '_blank' && r.menu.includes('Assign and Classroom') && !r.menu.includes('Code and updates'), 'its panel says Video Check and has Live lesson too; its menu is a test\'s', r);
  ok(/Delete the Video Check/.test(r.d) && r.was === 'Video Check' && /Not saved: this is a Video Check.*turn off Stop a video for questions/.test(r.m) && /A Video Check keeps its label/.test(r.bar) && (await ask('checkList')).list.find((t) => t.id === V).type === 'Classwork', 'Delete, Edit card and the Label buttons know what it is', r);
  // turned off, on again, made a review game (that wins), and back
  const follows = async (o, pic) => { await fake(o); await go('/launchpad'); await js(`${READY} ${see} await $until(() => new RegExp('/${pic}\\\\.png$').test(look('Seat Belts').pic)); await $t(500);`); return cardOfTest(V); };
  c = await follows({ games: [G], videos: [] }, 'classwork'); ok(c.kind === 'Classwork' && !('vd' in c), 'turned off: Classwork again', c);
  c = await follows({ games: [G], videos: [V] }, 'video-check'); ok(c.kind === 'Video Check' && c.vd === 1, 'on again', c);
  c = await follows({ games: [G, V], videos: [V] }, 'review-game'); ok(c.kind === 'Review Game' && c.gm === 1 && !('vd' in c), 'both: it is a review game', c);
  ok(await js(`return !$b(/Live lesson/, 'a', $row('Seat Belts'));`), 'with no Live lesson button');
  c = await follows({ games: [G], videos: [V] }, 'video-check'); ok(c.kind === 'Video Check' && c.vd === 1 && !('gm' in c), 'and a Video Check again', c);
  // an old Video Check's card gets its copy, goes back, and Undo. A type he gave a card himself stays
  { const l = lp(); kv.launchpad = JSON.stringify({ ...l, items: l.items.map((i) => (i.link.includes('a=' + H) ? { ...i, kind: 'Video Check' } : i)) }); }
  await go('/launchpad'); const was = cardIn('video001');
  r = await js(`${READY} ${lookV} const s = await LP_SWAP([{ card: 'video001', test: '${V}', link: '${linkV}' }]); await $until(() => $row('Video Check: MythBusters') && !$row('Seat Belts') && $b(/Live lesson/, 'a', $row('Video Check: MythBusters'))); await $t(900); return { s, all: all('Video Check: MythBusters'), href: $b(/Live lesson/, 'a', $row('Video Check: MythBusters')).href, l: $('.lp-overall', $row('Video Check: MythBusters')).innerText, dup: $$('.lp-flag').map((f) => f.textContent) };`); await shot('12-video-swapped');
  c = cardIn('video001');
  ok(r.s.done.length === 1 && r.s.removed.length === 1 && c.link === linkV && c.old === was.link && c.sheet === was.sheet && c.kind === 'Video Check' && c.vd === 1 && r.all.length === 4 && r.href === LIVE && /old version/i.test(r.l) && !r.dup.some((x) => /Duplicate/.test(x)), 'an old Video Check\'s card takes its copy: the new buttons, the old numbers marked, the old link kept', [r, c]);
  r = await js(`${lookV} $menu('Video Check: MythBusters'); $b('Go back to the old version', '.lp-popmenu button').click(); await $until(() => /is its old version again/.test($bar())); await $t(500); return all('Video Check: MythBusters');`);
  c = cardIn('video001'); ok(JSON.stringify(c) === JSON.stringify(was) && r.join() === 'A \u270E Edit,A \u2630 Results,BUTTON Assign,BUTTON \u25B6 Live lesson', 'Go back: the card is exactly what it was', [c, was, r]);
  await js(`$b('Undo', '.lp-undo button').click(); await $until(() => /It's back/.test($bar())); await $t(700);`); c = cardIn('video001');
  ok(c.link === linkV && c.old === was.link && c.vd === 1 && c.kind === 'Video Check', 'Undo brings the new one back', c);
  ok(cardOfTest(H).kind === 'Video Check' && !('vd' in cardOfTest(H)) && await js(`return !$b(/Live lesson/, 'a', $row('Plain Classwork'));`), 'a card he typed Video Check himself keeps that and gets no Live lesson', cardOfTest(H));
  // the tests program says nothing about videos (an older one): nothing is one
  c = await (async () => { await fake({ games: [G] }); await go('/launchpad'); await js(`${READY} await $until(() => $row('Video Check: MythBusters') && !$b(/Live lesson/, 'a', $row('Video Check: MythBusters'))); await $t(500);`); return cardIn('video001'); })();
  ok(!('vd' in c) && c.link === linkV, 'no word about watch: as before', c);
  // + New, the menu on the screen, and what reaches the tests page
  r = await js(`$('#lpAdd').click(); const b = $('.lp-popmenu').getBoundingClientRect(); return [b.top >= 0 && b.bottom <= innerHeight && b.right <= innerWidth, b.height];`); await shot('13-new-menu'); await js(`$('#lpAdd').click();`);
  ok(r[0], 'the + New menu fits the screen', r);
  await go('/launchpad#new/video');
  r = await js(`await $until(() => window.LP_TESTS); const real = LP_TESTS.ready, got = []; LP_TESTS.ready = (a) => { const run = a.run; a.run = (w) => { got.push(w); run(w); }; real(a); }; await $until(() => got.length); await $t(500); return { got, box: !$view().hidden && !!$fw().document.querySelector('.dlg'), h: location.hash };`); await shot('14-new-video');
  ok(r.got.join() === 'video', 'New Video Check reaches the tests page as "video" (also as the address #new/video)', r);
  if (!r.box) console.log('note: the tests page in ' + CT + ' opens no box for "video" yet');
  r = await keeper.putLaunchpad(new TextEncoder().encode(JSON.stringify({ base: lp().saved, items: [{ id: 'abcdef1', title: 'x', link: linkOf[A], old: 'javascript:1' }] })), env);
  ok(r.status === 400, 'the server refuses an old link that is not a web address', r);
  ok(!dialogs && !errors.length, 'no pop-ups and no errors', [dialogs, errors.slice(0, 4)]);
} catch (e) { bad++; console.log('FAIL stopped: ' + (e && e.stack || e)); await shot('stopped').catch(() => {}); if (errors.length) console.log('page errors: ' + errors.slice(0, 5).join('\n')); }
console.log(bad ? bad + ' failed of ' + count : 'ALL PASSED (' + count + ')');
finish(bad ? 1 : 0);
