// Review games on the site: an older one (its own Google Sheet) and one made on the Launchpad (a short id, 2026-12-24). The built /_worker.js
// and the real game-server/src/board.js on a database in memory: points sent in, the leaderboard's topic, and the current review game banner.
//   node app-source/scripts/check-review-games.mjs
// OLD=<folder with an older board.js and links.js> also sends every link through that one: what it took, this one takes the same way.
import { DatabaseSync } from 'node:sqlite';
import { readFileSync, writeFileSync, mkdtempSync, rmSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { tmpdir } from 'node:os';
import { fileURLToPath, pathToFileURL } from 'node:url';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..', '..'), dir = mkdtempSync(join(tmpdir(), 'review-games-'));
const put = (name, text) => { writeFileSync(join(dir, name), text); return pathToFileURL(join(dir, name)).href; };
const worker = (await import(put('worker.mjs', readFileSync(join(ROOT, '_worker.js'))))).default;
put('cf.mjs', 'export class DurableObject { constructor(ctx, env) { this.ctx = ctx; this.env = env; } }');
async function boardOf(folder, tag) {
  put('links' + tag + '.mjs', readFileSync(join(folder, 'links.js')));
  const { Leaderboard } = await import(put('board' + tag + '.mjs', readFileSync(join(folder, 'board.js'), 'utf8').replace("'cloudflare:workers'", "'./cf.mjs'").replace("'./links.js'", "'./links" + tag + ".mjs'")));
  const db = new DatabaseSync(':memory:');
  const exec = (q, ...args) => { const s = db.prepare(q), rows = s.columns().length ? s.all(...args) : (s.run(...args), []); return { toArray: () => rows, [Symbol.iterator]: () => rows[Symbol.iterator]() }; };
  return new Leaderboard({ storage: { sql: { exec }, transactionSync: (f) => f() } }, {});
}
const lb = await boardOf(join(ROOT, 'game-server/src'), 'new'), older = process.env.OLD ? await boardOf(process.env.OLD, 'old') : null;
let bad = 0, n = 0;
const ok = (c, m, x) => { n++; if (!c) { bad++; console.log('FAIL ' + m + '  ' + String(JSON.stringify(x)).slice(0, 700)); } else if (process.env.SAY) console.log('ok   ' + m); };

/* the site */
const kv = {}, SITE = 'https://physical-science-8.pages.dev';
const env = { EDIT_PASSWORD: 'practice', LIVE: { idFromName: (x) => x, get: () => ({ fetch: (u, o) => lb.fetch(new Request(u, o)) }) },
  FLASHCARDS: { get: async (k) => (k in kv ? JSON.parse(kv[k]) : null), put: async (k, v) => { kv[k] = v; }, delete: async (k) => { delete kv[k]; }, list: async () => ({ keys: [] }) },
  ASSETS: { fetch: async (r) => { const p = new URL(r.url || r).pathname; try { return new Response(readFileSync(join(ROOT, p))); } catch { return new Response('', { status: 404 }); } } } };
let cookie = '';
async function ask(path, { method = 'GET', body, head = {}, host = SITE } = {}) {
  const r = await worker.fetch(new Request(host + '/api/' + path, { method, headers: { 'content-type': 'application/json', 'X-IS8-Editor': '1', cookie, ...head }, body: body ? JSON.stringify(body) : undefined }), env, { waitUntil() {} });
  return { status: r.status, set: r.headers.get('set-cookie'), ...(await r.json()) };
}
cookie = (await ask('login', { method: 'POST', body: { password: 'practice' } })).set.split(';')[0];
const key = (await ask('review/key')).key;
const send = (game, rows = [], more = {}) => ask('review/results', { method: 'POST', body: { key, game, rows, ...more } });
const kid = (i, p) => ({ email: 's' + i + '@example.test', first: 'Kid' + i, last: 'Last' + i, period: p });
await lb.rosterPut({ students: [kid(1, '1'), kid(2, '1'), kid(3, '2')], mode: 'replace' });
const pass = (await lb.signIn({ email: 's1@example.test' })).token;
const row = (i, points, right = 8, passed = true) => ({ email: 's' + i + '@example.test', points, right, total: 10, passed });
const pick = (id, how) => ask('review/current', { method: 'PUT', body: { id }, ...how });
const banner = (head = {}) => ask('pass/current-review', { head });

try {
  const lib = await ask('library'), topic = lib.sets.find((s) => s.title.length > 12 && !lib.sets.some((o) => o !== s && o.title.includes(s.title))), other = lib.sets.find((s) => s !== topic && !topic.title.includes(s.title) && !s.title.includes(topic.title));
  const NEW = 'c1a2b3c4', OLD = '1' + 'aB_-'.repeat(10) + 'xyz', APP = SITE + '/pass/?app=AKfycb' + 'z'.repeat(30);
  const LINK = SITE + '/pass/test/?a=' + NEW + '&kind=review-game&t=Newton%27s%20Laws%20%F0%9F%9A%97%20%28Review%29';
  const dues = { 1: Date.now() + 86400000 * 3, 2: Date.now() + 86400000 * 4 };

  /* points sent in, and the topic they count for */
  let r = await send({ id: NEW, title: topic.title + ' Review Game', link: LINK, dues, goal: { pct: 70, points: 10 } }, [row(1, 5200), row(2, 900, 3, false), row(9, 5000)]);
  ok(r.status === 200 && r.saved === 2, 'a new game\'s points are saved, only for students on the roster', r);
  r = await send({ id: OLD, title: topic.title + ' Review Game', link: APP, dues, goal: { pct: 70, points: 10 } }, [row(1, 1000)]);
  ok(r.saved === 1, 'an older game\'s as before', r);
  const points = async (q) => (await ask('board?' + q)).boards.find((b) => b.id === 'reviewPoints').rows.map((x) => x.email[1] + ':' + x.value).join();
  ok(await points('span=unit&unit=' + topic.id) === '1:6200,2:900', 'both count for the topic their title names', await points('span=unit&unit=' + topic.id));
  ok(await points('span=unit&unit=' + other.id) === '' && await points('span=year') === '1:6200,2:900', 'not for another topic, and once this year');
  await send({ id: NEW, title: topic.title + ' Review Game' }, [row(1, 6000)]);
  ok(await points('span=year') === '1:7000,2:900', 'sent again: replaced, never added');
  r = await ask('review/results', { method: 'POST', body: { key: 'f'.repeat(64), game: { id: NEW, title: 'x' }, rows: [row(1, 1)] } });
  ok(r.status === 401, 'a wrong key is refused', r);

  /* the teacher's list */
  r = await ask('review/games'); const g = r.games.find((x) => x.id === NEW), o = r.games.find((x) => x.id === OLD);
  ok(g && g.link === LINK && g.dues[1] === dues[1] && g.sent && g.played === 2 && g.passed === 1 && o.link === APP && r.current === null, 'the list has both, each with its link and due times (a send with no link keeps the one there)', r);

  /* the pick: what is taken, and what isn't */
  const good = [[NEW, NEW], [LINK, NEW], [SITE + '/pass/test/?a=' + NEW, NEW], [' ' + SITE + '/pass/test/?kind=review-game&a=' + NEW + ' ', NEW], [SITE + '/pass/test/game/?a=' + NEW, NEW],
    [OLD, OLD], ['https://docs.google.com/spreadsheets/d/' + OLD + '/edit#gid=0', OLD], ['https://docs.google.com/spreadsheets/u/1/d/' + OLD + '/edit', OLD]];
  for (const [given, id] of good) { r = await pick(given); ok(r.ok && r.current.id === id && r.current.on === true && JSON.parse(kv['review-current']).id === id, 'taken: ' + given, r); }
  r = await pick('https://try.example.test/pass/test/?a=' + NEW, { host: 'https://try.example.test' }); ok(r.ok && r.current.id === NEW, 'on another address of this site, that address', r);
  delete kv['review-current'];
  for (const given of ['hello', 'abc', 'C1A2B3C4', 'c1a2b3c4!', 'https://evil.test/pass/test/?a=' + NEW, SITE + '.evil.test/pass/test/?a=' + NEW, SITE + '@evil.test/pass/test/?a=' + NEW, 'http://physical-science-8.pages.dev/pass/test/?a=' + NEW,
    'javascript:alert(1)//pass/test/?a=' + NEW, SITE + '/pass/test/?a=' + NEW + '#share=' + 'a'.repeat(30), SITE + '/pass/tests/?a=' + NEW, SITE + '/pass/?a=' + NEW, SITE + '/pass/test/?a=abc', SITE + '/pass/test/?a=' + NEW + '&a=c9999999', APP]) {
    r = await pick(given); ok(r.status === 400 && r.error && !('review-current' in kv), 'refused: ' + given, r);
  }
  ok(/one student only/.test((await pick(LINK + '#share=' + 'a'.repeat(30))).error), 'a private pass says why');
  ok((await ask('review/current', { method: 'PUT', body: { id: NEW }, head: { cookie: '' } })).status === 401, 'only the teacher picks');
  await send({ id: 'heat2', title: 'Heat Review Game' }); r = await pick('heat2'); ok(r.ok && r.current.id === 'heat2', 'an id of another length, once that game has sent something', r);

  /* the banner */
  await pick(NEW); r = await banner({ 'X-Pass': pass });
  ok(r.game.id === NEW && r.game.link === LINK && r.game.title === topic.title + ' Review Game' && r.game.goal.pct === 70 && r.game.dues[2] === dues[2] && r.game.unit, 'the banner has the new game: title, link, due times, unit', r);
  ok(r.me.played && r.me.points === 6000 && r.me.place === 1 && r.me.pct === 80 && r.race.map((x) => x.passed + '/' + x.students).join() === '1/2,0/1', 'and the student\'s best try, place and the period race', r);
  r = await banner(); ok(r.game && r.me === null, 'also for somebody not signed in', r);
  await pick(OLD); r = await banner({ 'X-Pass': pass }); ok(r.game.link === APP && r.me.points === 1000, 'an older game\'s banner as before', r);
  await pick('c7777777'); r = await banner(); ok(r.game === null, 'a game that has sent nothing shows nothing to students', r);
  await pick(''); r = await banner(); ok(r.game === null && (await ask('review/games')).current === null, 'taken down', r);

  /* the link in what a game sends: its own, on this site */
  const linkOf = async (id, link, b = lb) => { await b.review({ game: id, title: 'Link check', info: { link, dues: {}, goal: null } }); return b.all('SELECT link FROM review_games WHERE id = ?', id)[0].link; };
  const LONG = SITE + '/pass/test/?a=' + NEW + '&kind=review-game&t=' + encodeURIComponent('🚗'.repeat(60));
  await send({ id: NEW, title: 'x', link: LONG }); ok(lb.all('SELECT link FROM review_games WHERE id = ?', NEW)[0].link === LONG, 'a long title full of pictures keeps its link');
  for (const link of [SITE + '/pass/test/?a=' + NEW, LINK, LONG, SITE + '/pass/test/?a=' + NEW + '&t=']) ok(await linkOf(NEW, link) === link, 'kept: ' + link.slice(0, 90));
  for (const link of [SITE + '/pass/test/?a=c9999999', LINK + '#share=' + 'a'.repeat(30), LINK + '#x', LINK + '&go=x', LINK + '"><script>', 'https://evil.test/pass/test/?a=' + NEW, SITE + '.evil.test/pass/test/?a=' + NEW, SITE + '@evil.test/pass/test/?a=' + NEW,
    'http://physical-science-8.pages.dev/pass/test/?a=' + NEW, 'javascript:location="' + LINK + '"', LINK + '\njavascript:1', SITE + '/pass/tests/?a=' + NEW, LINK.slice(0, 300) + '%E']) ok(await linkOf(NEW, link) === '', 'dropped: ' + link.slice(0, 90), await linkOf(NEW, link));
  ok(await linkOf(OLD, LINK) === '', 'an older game can\'t send a new game\'s link');
  const olds = [APP, SITE + '/pass/review/?app=AKfycb' + 'z'.repeat(30), 'https://script.google.com/macros/s/AKfycb' + 'z'.repeat(30) + '/exec', APP + '&x=1', APP + '#share=1', 'https://evil.test/?app=' + 'z'.repeat(20), '', 'x', SITE + '/pass/?app=short'];
  const was = [...olds.slice(0, 3), ...olds.slice(3).map(() => '')];
  for (const [i, link] of olds.entries()) { const now = await linkOf(OLD, link); ok(now === was[i] && (!older || now === await linkOf(OLD, link, older)), 'an older game\'s link as before: ' + link.slice(0, 80), now); }
} catch (e) { bad++; console.log('FAIL stopped: ' + (e && e.stack || e)); }
rmSync(dir, { recursive: true, force: true });
console.log(bad ? bad + ' FAILED of ' + n : 'ALL ' + n + ' PASSED' + (older ? ' (with the older board too)' : ''));
process.exit(bad ? 1 : 0);
