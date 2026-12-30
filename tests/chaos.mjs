// players who pause, sleep, lose their line and leave: the others must never be stuck.  node chaos.mjs <root> <players> <way to leave: quit|close|sleep> [seconds]
import { servers, launch, phone, robot, state, until } from './lib.mjs';
const [root, N0, way = 'quit', SEC = '45'] = process.argv.slice(2),
  N = +N0,
  port = 8200 + (process.pid % 700),
  bad = [];
await servers(root, port, port + 1000);
const b = await launch(),
  o = { ws: port + 1000, speed: 2 },
  U = `http://localhost:${port}/`,
  h = await phone(b, U, 0, o),
  ps = [h];
const wire = p =>
  p.evaluate(() => {
    const W0 = WebSocket;
    window.lines = [];
    window.cut = false;
    window.WebSocket = class extends W0 {
      constructor(...a) {
        super(...(window.cut ? ['ws://localhost:1'] : a));
        lines.push(this);
      }
    };
    /* longest time in which nothing went on */
    window.calm2 = { key: '', at: Date.now(), max: 0, what: '' };
    window.busy = 0;
    setInterval(() => {
      const S = tankGame.S,
        c = calm2,
        k = [S.phase, S.n, S.turn].join(),
        now = Date.now();
      if (k !== c.key || S.phase === 'over' || S.phase === 'lobby' || now < busy) {
        c.key = k;
        c.at = now;
      } else if (now - c.at > c.max) {
        c.max = now - c.at;
        c.what = k + ' hold:' + (tankGame.net && tankGame.net.hold);
      }
    }, 100);
  });
await wire(h);
await h.evaluate(() => document.getElementById('invite').click());
const link = await h.textContent('#link');
for (let i = 1; i < N; i++) {
  const p = await phone(b, U, i, o);
  await wire(p);
  await p.evaluate(l => online(l.split('#')[1]), link);
  ps.push(p);
}
await until(
  () => h.evaluate(n => document.querySelectorAll('.seat:not(.free)').length === n && !document.getElementById('lgo').disabled, N),
  15000,
);
await h.evaluate(() => document.getElementById('lgo').click());
for (const p of ps) await robot(p, 0.6);
await until(async () => (await state(h)).ph === 'aim', 20000);
const T = Date.now(),
  did = [];
while (Date.now() - T < +SEC * 1000) {
  const i = (Math.random() * N) | 0,
    p = ps[i],
    what = ['menu', 'sound', 'nap', 'cut', 'face'][(Math.random() * 5) | 0],
    ms = 800 + Math.random() * (what === 'cut' ? 6000 : 4500);
  did.push(i + what + (ms | 0));
  if (what === 'nap')
    p.evaluate(ms => {
      busy = Date.now() + ms + 3000;
      setTimeout(() => {
        const t = Date.now();
        while (Date.now() - t < ms);
      });
    }, ms);
  else if (what === 'cut')
    await p.evaluate(ms => {
      busy = Date.now() + ms + 9000;
      cut = true;
      for (const l of lines) l.close();
      setTimeout(() => (cut = false), ms);
    }, ms);
  else if (what === 'face') await p.evaluate(() => net && net.id && emoShow(net.me, 4));
  else
    await p.evaluate(
      ([w, ms]) => {
        w === 'menu' ? (menuOpen = true) : (soundOpen = true);
        view();
        setTimeout(() => {
          menuOpen = soundOpen = false;
          view();
        }, ms);
      },
      [what, ms],
    );
  await new Promise(r => setTimeout(r, ms * 0.6 + 700));
}
await new Promise(r => setTimeout(r, 5000));
const st = await Promise.all(ps.map(state));
/* the first one, who is also the host, leaves for good */
const rest = ps.slice(1);
if (way === 'quit') await h.evaluate(() => (netQuit(), setTimeout(() => net && leave(), 500)));
else if (way === 'close') await h.context().close();
else {
  h.evaluate(() => {
    for (;;);
  }).catch(() => {});
}
const at = Math.max(...st.map(s => s.n)),
  t1 = Date.now(),
  ok = await until(async () => (await Promise.all(rest.map(state))).every(s => s.ph === 'over' || (N > 2 && s.n >= at + 4)), 45000);
if (!ok)
  bad.push(
    'stuck after leaving ' + JSON.stringify((await Promise.all(rest.map(state))).map(s => [s.ph, s.n, s.turn, s.me, s.hold, s.msg])),
  );
for (const p of rest) {
  const [m, f] = await p.evaluate(() => [calm2, window.tankFaults]);
  console.log('longest rest', (m.max / 1000).toFixed(1) + 's', m.what, f.length ? f : '');
  if (m.max > 17000) bad.push('long rest');
  p.errs = p.errs.filter(e => !/CLOSING or CLOSED/.test(e)); // the test itself cuts the line
  if (p.errs.length || f.some(x => !/^unstick/.test(x))) bad.push(p.errs.slice(0, 2).join() + f.join());
}
console.log(did.join(' '), '| turns', at, '| after leaving', ((Date.now() - t1) / 1000).toFixed(0) + 's');
console.log(bad.length ? 'BAD ' + bad.join(' ; ') : 'chaos GOOD');
process.exit();
