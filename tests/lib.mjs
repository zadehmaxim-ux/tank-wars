import { createRequire } from 'module';
const require = createRequire(import.meta.url);
const { chromium } = require('playwright');
import http from 'http';
import fs from 'fs';
import path from 'path';
import { WebSocketServer, createWebSocketStream } from 'ws';
import * as A from 'aedes';
export async function servers(root, port, wsPort) {
  const ae = A.Aedes.createBroker ? await A.Aedes.createBroker() : new A.Aedes();
  const hs = http.createServer();
  new WebSocketServer({ server: hs }).on('connection', (w, r) => ae.handle(createWebSocketStream(w), r));
  hs.listen(wsPort);
  http
    .createServer((q, r) => {
      const f = path.join(root, decodeURIComponent(q.url.split('?')[0]).replace(/\/$/, '/index.html'));
      if (!fs.existsSync(f)) {
        r.writeHead(404);
        r.end();
        return;
      }
      r.writeHead(200, {
        'content-type':
          { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.mp3': 'audio/mpeg' }[path.extname(f)] || 'x',
      });
      r.end(fs.readFileSync(f));
    })
    .listen(port);
}
export const launch = plain =>
  chromium.launch({
    args: plain
      ? ['--disable-gpu']
      : ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'],
  });
export async function phone(b, url, i, { flat = true, ws = 9001, vp = { width: 844, height: 390 }, speed = 6, fps = 0 } = {}) {
  const c = await b.newContext({ viewport: vp, hasTouch: true });
  const p = await c.newPage();
  p.errs = [];
  p.on('pageerror', e => p.errs.push(e.message + ' ' + (e.stack || '').split('\n')[1]));
  p.on('console', m => {
    if (m.type() === 'error' && !/Failed to load|ERR_/.test(m.text())) p.errs.push(m.text());
  });
  await c.route(/googleapis|gstatic/, r => r.abort());
  await p.addInitScript(
    ({ ws, flat, i, fps }) => {
      if (fps) window.requestAnimationFrame = f => setTimeout(() => f(performance.now()), 1000 / fps); // a slow phone
      window.tankServers = ['ws://localhost:' + ws];
      if (flat)
        Object.defineProperty(window, 'makeScene', {
          get() {
            return undefined;
          },
          set() {},
        });
      try {
        localStorage.setItem('tankname', ['Max', 'Lena', 'Tom', 'Sara', 'Fifth'][i]);
      } catch {}
    },
    { ws, flat, i, fps },
  );
  await p.goto(url.replace(/(\?in)?(#|$)/, '?in$2')); // the game itself, without the page that turns it
  if (speed > 1)
    await p.evaluate(
      s =>
        setInterval(() => {
          for (let i = 0; i < s; i++) tankGame.step(1 / 60);
        }, 16),
      speed,
    );
  return p;
}
/* a player that chooses a deck, shoots with some error and uses the laser */
export const robot = (p, err = 0.04) =>
  p.evaluate(err => {
    const g = tankGame;
    window.stat = { shots: 0, air: 0 };
    setInterval(() => {
      const S = g.S,
        n = g.net;
      if (!n || !n.id) return;
      if (S.phase === 'deck') document.getElementById('dgo').click();
      else if (!document.getElementById('guide').hidden) document.getElementById('gok').click();
      else if (!document.getElementById('up2').hidden) {
        stat.ups = (stat.ups || 0) + 1;
        const u = document.querySelectorAll('#upc button');
        u[(Math.random() * u.length) | 0].click();
      } else if (S.phase === 'roll' && S.T[n.me].hp > 0) {
        if (window.lastRoll !== S.n) {
          window.lastRoll = S.n;
          stat.rolls = (stat.rolls || 0) + 1;
          document.getElementById(Math.random() < 0.5 ? 'goL' : 'goR').dispatchEvent(new PointerEvent('pointerdown', { bubbles: true }));
        } else if (Math.random() < 0.15) document.getElementById('fire').dispatchEvent(new PointerEvent('pointerdown', { bubbles: true }));
      } else if (S.phase === 'aim' && S.turn === n.me && !n.hold) {
        // drive a little first, then shoot
        if (window.lastTurn !== S.n) {
          window.lastTurn = S.n;
          window.driveFor = (Math.random() * 6) | 0;
          window.fromX = S.T[n.me].x;
          document.getElementById(Math.random() < 0.5 ? 'goL' : 'goR').dispatchEvent(new PointerEvent('pointerdown', { bubbles: true }));
        }
        if (window.driveFor-- > 0) return;
        window.dispatchEvent(new PointerEvent('pointerup'));
        stat.drove = (stat.drove || 0) + Math.abs(S.T[n.me].x - window.fromX);
        const t = S.T[n.me],
          own = t.deck.filter(k => t.ammo[k] > 0);
        if (Math.random() < 0.5) {
          const f = g.foes(n.me);
          const j = f[(Math.random() * f.length) | 0];
          document.getElementById('s' + j).click();
        }
        t.gun = own[(Math.random() * own.length) | 0];
        const q = g.plan(n.me, t.gun);
        t.a = q[1];
        stat.shots++;
        g.fire(Math.max(0.05, Math.min(1, q[2] * (1 + (Math.random() - 0.5) * err * 2))));
      } else if (S.phase === 'fly' && g.guard() === n.me && Math.random() < 0.5) {
        const a = S.A[n.me].ammo;
        const q = g.aimed(n.me);
        if (q.l) S.A[n.me].ang = q.l.a;
        if (q.l) g.intercept();
        if (S.A[n.me].ammo < a) stat.air++;
      }
    }, 60);
  }, err);
export const state = p =>
  p.evaluate(() => {
    const S = tankGame.S,
      n = tankGame.net;
    return {
      ph: S.phase,
      n: S.n,
      turn: S.turn,
      hp: S.T.map(t => t.hp),
      x: S.T.map(t => +t.x.toFixed(2)),
      ah: S.A.map(a => a.hp),
      am: S.A.map(a => a.ammo),
      me: n && n.me,
      wins: S.wins,
      rs: S.rs,
      H: +S.H.reduce((a, b) => a + b, 0).toFixed(3),
      hold: n && n.hold,
      out: n && [...n.out],
      msg: document.getElementById('msg').textContent,
      res: document.getElementById('res').textContent,
      lv: S.T.map(t => t.lv.join('')).join(),
      stat: window.stat,
      net: document.getElementById('net').textContent,
    };
  });
export const until = async (f, ms, step = 250) => {
  const t = Date.now();
  while (Date.now() - t < ms) {
    const v = await f();
    if (v) return v;
    await new Promise(r => setTimeout(r, step));
  }
  return null;
};
