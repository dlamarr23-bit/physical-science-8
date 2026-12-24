// The link previews in the built /_worker.js (app-source/server/pass-preview.js), with this folder as the site:
//   node app-source/scripts/check-previews.mjs
// A preview program gets the picture page for /pass/test/ and /pass/; a student gets the very answer the site gives, also when something fails.
import { readFileSync, writeFileSync, mkdtempSync, existsSync, rmSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { tmpdir } from 'node:os';
import { fileURLToPath, pathToFileURL } from 'node:url';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..', '..'), dir = mkdtempSync(join(tmpdir(), 'previews-'));
writeFileSync(join(dir, 'worker.mjs'), readFileSync(join(ROOT, '_worker.js')));
const worker = (await import(pathToFileURL(join(dir, 'worker.mjs')).href)).default;
let bad = 0, n = 0;
const ok = (c, m, x) => { n++; if (!c) { bad++; console.log('FAIL ' + m + '  ' + String(JSON.stringify(x)).slice(0, 400)); } };
const page = () => new Response('<!doctype html><title>Test</title>', { headers: { 'Content-Type': 'text/html; charset=utf-8', 'X-Frame-Options': 'SAMEORIGIN', 'Content-Security-Policy': "frame-ancestors 'self'", ETag: '"abc"', 'Cache-Control': 'public, max-age=0, must-revalidate' } });
let served = null, noPictures = false;
const env = { ASSETS: { fetch: async (r) => {
  const p = new URL(r.url).pathname;
  if (p.startsWith('/assets/')) { if (noPictures) throw new Error('no pictures'); return existsSync(join(ROOT, p)) ? new Response(readFileSync(join(ROOT, p))) : new Response('', { status: 404 }); }
  return (served = page());
} } };
const get = (path, ua, how = {}) => { served = null; return worker.fetch(new Request('https://site.test' + path, { headers: { 'User-Agent': ua }, ...how }), env, { waitUntil() {} }); };
const KID = 'Mozilla/5.0 (X11; CrOS x86_64 14541.0.0) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/140.0.0.0 Safari/537.36', BOT = 'Mozilla/5.0 (compatible; Google-Read-Aloud; HeadlessChrome/120)';
const link = '/pass/test/?a=c1234567&kind=brainpop&t=' + encodeURIComponent('Heat <b>& "Cold"</b>');

for (const [what, r] of [['a student', await get(link, KID)], ['no browser name', await worker.fetch(new Request('https://site.test' + link), env, {})], ['a POST from a preview program', await get(link, BOT, { method: 'POST' })]])
  ok(r === served || r.headers.get('ETag') === '"abc"' && r.headers.get('X-Frame-Options') === 'SAMEORIGIN', what + ' gets the page as it is, headers included', [...r.headers]);
let r = await get(link, KID); ok(r === served, 'the same answer, not a copy');
r = await get(link, BOT); let t = await r.text();
ok(t.includes('<title>Heat &lt;b&gt;&amp; &quot;Cold&quot;&lt;/b&gt;</title>') && !t.includes('<b>'), 'the title from the link, made safe', t.slice(0, 200));
ok(t.includes('/assets/previews/brainpop.jpg"') && /<img src="data:image\/jpeg;base64,\/9j\//.test(t) && r.headers.get('Vary') === 'User-Agent' && r.headers.get('Cache-Control') === 'no-store', 'its picture is in the page', [...r.headers]);
r = await get(link + '&preview=1', KID); ok((await r.text()).includes('data:image/jpeg'), '?preview=1 shows it to anyone');
r = await get('/pass/test/?a=c1234567', BOT); t = await r.text(); ok(t.includes('<title>Test</title>') && t.includes('previews/test.jpg'), 'no type and no title: Test');
r = await get('/pass/test/?a=c1&kind=../../x&t=%20', BOT); t = await r.text(); ok(t.includes('previews/test.jpg') && !t.includes('../'), 'an unknown type: Test');
noPictures = true; r = await get(link, BOT); t = await r.text(); ok(t.includes('src="https://site.test/assets/previews/brainpop-card.jpg"'), 'the picture can\'t be read: a link to it'); noPictures = false;
{ const keep = globalThis.Response; globalThis.Response = class extends keep { constructor(b, o) { super(b, o); if (String(b).includes('og:title')) throw new Error('broken'); } };
  r = await get(link, BOT); globalThis.Response = keep; ok(r === served, 'the preview fails: the page itself'); }
for (const k of ['self-check', 'reading', 'lab', 'video-check', 'review-game', 'escape-room', 'test', 'classwork', 'live-lesson', 'brainpop', 'practice-set', 'sim', 'game', 'other']) {
  for (const p of ['/pass/test/', '/pass/']) { r = await get(p + '?kind=' + k, BOT); t = await r.text(); ok(t.includes(`previews/${k}.jpg`) && t.includes('src="data:image'), p + ' ' + k); }
  ok(existsSync(join(ROOT, 'assets/type-icons', k + '.png')) && existsSync(join(ROOT, 'assets/previews', k + '.jpg')) && existsSync(join(ROOT, 'assets/previews', k + '-card.jpg')), 'the files for ' + k);
}
r = await get('/pass/', BOT); ok((await r.text()).includes('previews/self-check.jpg'), 'a Self-Check link with no type: Self-Check, as before');
const routes = JSON.parse(readFileSync(join(ROOT, '_routes.json'), 'utf8')).include;
ok(routes.includes('/pass/test/') && !routes.some((x) => /^\/pass\/(test\/)?\*/.test(x) || x === '/*'), 'only the page itself goes through the worker, not its files', routes);
rmSync(dir, { recursive: true, force: true });
console.log(bad ? bad + ' of ' + n + ' FAILED' : 'ALL ' + n + ' PASSED');
process.exit(bad ? 1 : 0);
