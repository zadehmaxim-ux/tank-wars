// the practice ground: every shell at every kind of target, let go in the green; then a whole round, the end screen and the way back.  node train.mjs <root> <0|1|round> [picsdir]
import { servers, launch, phone, until } from './lib.mjs';
const [root, part = '0', pics] = process.argv.slice(2),
  port = 8400 + (process.pid % 500),
  bad = [],
  check = (n, ok, x = '') => {
    console.log(ok ? 'ok  ' : 'FAIL', n, ok ? '' : JSON.stringify(x));
    if (!ok) bad.push(n);
  };
await servers(root, port, port + 1000);
const b = await launch(),
  p = await phone(b, `http://localhost:${port}/`, 0, { ws: port + 1000, speed: 1, flat: true }),
  before = await p.evaluate(() => JSON.stringify([S.mode, S.clk, S.mv]));
await p.evaluate(() => $('train').click());
check('starts without an enemy', await p.evaluate(() => S.phase === 'aim' && S.T.length === 1 && S.Q.length === FIELD.length));
if (part !== 'round') {
  const r = await p.evaluate(P => {
    const out = {},
      T0 = performance.now();
    window.requestAnimationFrame = () => 0;
    for (let rep = P; rep < 8; rep += 2)
      for (let g = 0; g < 15; g++)
        for (const k of ['board', 'barrel', 'cart', 'balloon', 'drone', 'star']) {
          if (performance.now() - T0 > 45000) continue;
          S.map = (rep * 2 + g) % 6;
          trainStart();
          S.Q = [];
          S.Q = [newMark(k)];
          pickMark(0);
          S.pt = Math.random() * 9;
          const t = S.T[0],
            o = (out[k] ??= { n: 0, green: 0, hit: 0, miss: [] });
          t.gun = g;
          let n = 0;
          do {
            seekGreen();
            tick(1 / 25);
            findZone();
          } while (n++ < 200 && (seek || zone[3]));
          o.n++;
          if (zone[3]) {
            o.miss.push(GUNS[g].k + ' none');
            continue;
          }
          o.green++;
          S.phase = 'charge';
          pow = 0;
          n = 0;
          while (n++ < 400) {
            if (n % 6 === 1) zoneView();
            if (pow >= zone[2] || pow >= 1) break;
            tick(1 / 60);
          }
          fire(sure2(pow));
          n = 0;
          while (S.phase === 'fly' && n++ < 3000) tick(1 / 60);
          if (S.tr.hits) o.hit++;
          else o.miss.push(GUNS[g].k);
        }
    return out;
  }, +part);
  for (const k in r) console.log(k.padEnd(8), r[k].n, 'green', r[k].green, 'hit', r[k].hit, r[k].miss.join(' '));
  const sum = f => Object.values(r).reduce((a, q) => a + q[f], 0);
  check('nearly always a green', sum('green') / sum('n') > 0.97, [sum('green'), sum('n')]);
  check('the green hits', sum('hit') / sum('green') > 0.95, [sum('hit'), sum('green')]);
  check('no errors', !p.errs.length, p.errs.slice(0, 3));
  console.log(bad.length ? 'BAD' : 'train GOOD');
  process.exit();
}
/* a whole round on a fresh page, in 3D when pictures are wanted */
const q = await phone(b, `http://localhost:${port}/`, 1, { ws: port + 1000, speed: pics ? 3 : 6, flat: !pics });
const shot = n => pics && q.screenshot({ path: `${pics}/train-${n}.png` });
if (pics) await q.waitForTimeout(1500);
await shot('menu');
await q.evaluate(() => $('train').click());
await q.waitForTimeout(2500);
await shot('field');
await q.evaluate(() => {
  const i = S.Q.findIndex(m => m.k === 'drone'),
    m = markPos(S.Q[i], S.pt),
    b = cv.getBoundingClientRect(),
    [x, y] = G ? G.project(m.x, m.y) : [ox + m.x * k, ch - m.y * k];
  cv.dispatchEvent(new PointerEvent('pointerdown', { clientX: b.left + x, clientY: b.top + y, buttons: 1, bubbles: true }));
  window.dispatchEvent(new PointerEvent('pointerup'));
  window.wanted = i;
});
check('a tap chooses a target', await q.evaluate(() => S.qi === wanted));
await q.evaluate(() => $('thelp').click());
check('green can be switched off', await q.evaluate(() => !S.tr.help && (zoneView(), $('pow').children[1].hidden)));
await q.evaluate(() => $('thelp').click());
/* what is hit stays away, and the last one ends the round */
const gone = await q.evaluate(() => {
  const id = S.Q[0].id,
    had = S.Q.length,
    ids = S.Q.map(m => m.id);
  S.Q[0].hp = 0;
  trainNext();
  const one = S.Q.length === had - 1 && !S.Q.some(m => m.id === id) && S.Q.every(m => ids.includes(m.id));
  S.Q.forEach(m => (m.hp = 0));
  trainNext();
  const end = S.phase === 'over' && S.tr.pts === 10 * S.tr.left && $('res').textContent;
  trainStart();
  return [one, end];
});
check('a target that was hit does not come back', gone[0]);
check('all hit ends the round', gone[1], gone);
let popped = false;
for (let i = 0; i < 12; i++) {
  if (pics && i === 3) await q.evaluate(() => (S.tr.left = 1)); // with pictures only the start and the end
  if (await q.evaluate(() => S.phase === 'over')) break;
  await until(() => q.evaluate(() => S.phase === 'aim' && !seek && !zone[3]), 9000, 60);
  await q.evaluate(g => {
    S.T[0].gun = g;
    zkey = '';
    findZone();
    if (!zone[3]) {
      S.phase = 'charge';
      pow = zone[2];
      fire(sure2(zone[2]));
    } else skip();
  }, [0, 2, 3, 10, 12, 9, 5, 8, 6, 11, 4, 7][i]);
  if (!popped) {
    popped = !!(await until(() => q.evaluate(() => texts.some(t => t.plus)), 5000, 40));
    if (popped) await shot('hit');
  }
  await until(() => q.evaluate(n => S.phase === 'over' || S.n > n, i), 15000, 100);
}
check(
  'all points arrive in the sum',
  !!(await until(() => q.evaluate(() => S.tr.sum + (marksLeft().length ? 0 : 10 * S.tr.left) === S.tr.pts), 4000)),
);
check(
  'ends when the shots or the targets are used up',
  await q.evaluate(() => S.phase === 'over' && (S.tr.left === 0 || !marksLeft().length)),
  await q.evaluate(() => [S.phase, S.n, S.tr && S.tr.left]),
);
await q.waitForTimeout(1800);
await shot('end');
const [res, tally, pts] = await q.evaluate(() => [$('res').textContent, $('tally').textContent, S.tr.pts]);
console.log(res, '|', tally);
check('points and record', res.includes(pts) && +(await q.evaluate(() => localStorage.getItem('tanktrain'))) === pts && pts > 0);
await q.evaluate(() => $('next').click());
check('again', await q.evaluate(() => S.phase === 'aim' && S.tr.pts === 0 && S.tr.left === 12));
await q.evaluate(() => ((menuOpen = true), (asking = 'quit'), view()));
await shot('quit');
await q.evaluate(() => giveUp());
check('finish early', await q.evaluate(() => S.phase === 'over'));
await q.evaluate(() => $('back').click());
check('back to the old settings', await q.evaluate(s => JSON.stringify([S.mode, S.clk, S.mv]) === s && !S.Q && S.T.length === 2, before));
await q.evaluate(() => $('start').click());
await until(() => q.evaluate(() => S.phase === 'deck'), 3000);
await q.evaluate(() => $('dgo').click());
check(
  'a normal battle afterwards',
  !!(await until(() => q.evaluate(() => (!$('guide').hidden && $('gok').click(), S.phase === 'aim' && S.T.length === 2 && !S.Q)), 8000)),
);
await q.evaluate(() => (exitNow(), $('train').click(), $('invite') && online()));
check('online ends the practice', await q.evaluate(() => S.phase === 'lobby' && !S.Q));
check('no errors', !q.errs.length && !(await q.evaluate(() => tankFaults.length)), [
  q.errs.slice(0, 3),
  await q.evaluate(() => tankFaults),
]);
console.log(bad.length ? 'BAD' : 'train GOOD');
process.exit();
