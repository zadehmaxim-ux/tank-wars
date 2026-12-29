// The site lets phones keep a page for ten minutes. A new version must still show up, on opening and while the page stays open.
import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import { launch, until } from './lib.mjs';
const root = new URL('..', import.meta.url).pathname;
let v = 500;
http
  .createServer((q, r) => {
    const f = path.join(root, q.url.split('?')[0].replace(/\/$/, '/index.html'));
    if (!fs.existsSync(f)) return r.writeHead(404).end();
    const type = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.mp3': 'audio/mpeg' }[path.extname(f)] || 'x';
    r.writeHead(200, { 'content-type': type, 'cache-control': 'max-age=600' });
    r.end(type === 'text/html' ? fs.readFileSync(f, 'utf8').replace(/\?v=\d+/g, '?v=' + v) : fs.readFileSync(f));
  })
  .listen(8081);
const b = await launch(),
  c = await b.newContext({ viewport: { width: 390, height: 780 }, hasTouch: true, isMobile: true });
let bad = 0;
const check = (n, ok, x = '') => (console.log(ok ? 'ok  ' : 'FAIL', n, ok ? '' : x), ok || bad++);
// no route() here: it would switch off the browser's store of old pages, which is what this is about
await c.addInitScript(() => {
  window.tankServers = ['ws://localhost:1'];
  Object.defineProperty(window, 'makeScene', { get() {}, set() {} });
});
const game = p => p.frames().find(f => f.parentFrame()),
  shown = p =>
    game(p)
      ?.evaluate(() => document.getElementById('ver').textContent)
      .catch(() => ''),
  is = (p, n) => until(async () => (await shown(p)) === 'Version ' + n, 12000);
let p = await c.newPage();
await p.goto('http://localhost:8081/');
check('first visit', await is(p, 500), await shown(p));
v = 501;
await p.close();
p = await c.newPage();
await p.goto('http://localhost:8081/');
check('opened again after an update', await is(p, 501), await shown(p));
v = 502;
await game(p).evaluate(() => ((askedNew = 0), newer()));
const offer = () => game(p).evaluate(() => document.getElementById('newv').checkVisibility());
check('stays open during an update: button appears', await until(offer, 8000));
check('and nothing reloads unasked', (await shown(p)) === 'Version 501');
if (process.argv[2]) await p.screenshot({ path: process.argv[2] });
await game(p).evaluate(() => document.getElementById('newgo').click());
check('the button brings the new version', await is(p, 502), await shown(p));
check('and the message is gone', !(await offer()));
v = 503;
await game(p).evaluate(() => (document.getElementById('start').click(), (askedNew = 0), newer()));
await p.waitForTimeout(1500);
check('never in the middle of a battle', (await shown(p)) === 'Version 502', await shown(p));
check('no button in a battle', !(await offer()));
await p.close();
p = await c.newPage();
await p.goto('http://localhost:8081/');
await is(p, 503);
await game(p).evaluate(() => document.getElementById('invite').click());
const link = await game(p).evaluate(() => document.getElementById('link').textContent);
check('the invitation link stays short', /^http:\/\/localhost:8081\/#[\w-]+$/.test(link), link);
console.log(bad ? 'newer BAD' : 'newer GOOD');
await b.close();
process.exit();
