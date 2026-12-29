// Players who drop out, and people who watch. node tests/watch.mjs <drop|watch>
import { servers, launch, phone, robot, state, until } from './lib.mjs';
const part = process.argv[2],
  N = { drop: 8031, watch: 8032 }[part];
await servers(new URL('..', import.meta.url).pathname, N, N + 1000);
const b = await launch(),
  U = 'http://localhost:' + N + '/';
let bad = 0;
const check = (n, v, x = '') => {
  console.log(v ? 'ok  ' : 'FAIL', n, v ? '' : JSON.stringify(x));
  if (!v) bad++;
};
const all = [];
const open = async i => {
  const p = await phone(b, U, i, { ws: N + 1000, speed: 1, flat: true });
  all.push(p);
  return p;
};
const id = p => p.evaluate(() => hall.id);
const text = (p, s) => p.evaluate(s => document.querySelector(s).textContent, s);
const shown = (p, s) => p.evaluate(s => !document.querySelector(s).hidden && document.querySelector(s).offsetHeight > 0, s);
const sees = (p, i) => until(() => p.evaluate(i => !!online2(i), i), 15000, 200);
/* the phone goes to another app: no pictures are drawn any more, the page counts as hidden */
const sleep = (p, v) =>
  p.evaluate(v => {
    if (!window.raf0) {
      window.raf0 = window.requestAnimationFrame;
      window.kept = [];
      window.requestAnimationFrame = f => (document.hidden ? (window.kept.push(f), 0) : window.raf0(f));
    }
    Object.defineProperty(document, 'hidden', { configurable: true, get: () => v });
    document.dispatchEvent(new Event('visibilitychange'));
    if (!v) for (const f of window.kept.splice(0)) window.raf0(f);
  }, v);
const duel = async (ps, err = 0.5) => {
  await ps[0].click('#invite');
  const code = await ps[0].evaluate(() => net.code);
  const host = await id(ps[0]);
  for (const p of ps.slice(1)) await p.evaluate(([i, c]) => joinRoom(i, c), [host, code]);
  await until(() => ps[0].evaluate(n => crew().length === n && !document.getElementById('lgo').disabled, ps.length), 12000);
  await ps[0].click('#lgo');
  for (const p of ps) await robot(p, err);
  return until(async () => (await Promise.all(ps.map(state))).every(s => s.n >= 1 && s.ph !== 'deck'), 60000);
};
const tough = p => p.evaluate(() => S.T.forEach(t => (t.hp = t.max = 100000)));

if (part === 'drop') {
  const [A, B] = [await open(0), await open(1)];
  check('duel runs', await duel([A, B]));
  await Promise.all([A, B].map(tough));
  // B switches to another app
  await sleep(B, true);
  const n0 = (await state(A)).n,
    t0 = Date.now();
  check('the battle goes on without the sleeper', await until(async () => (await state(A)).n >= n0 + 3, 45000), await state(A));
  console.log('     three more turns in', ((Date.now() - t0) / 1000).toFixed(0), 's');
  await sleep(B, false);
  check(
    'the sleeper catches up',
    await until(async () => {
      const [x, y] = await Promise.all([A, B].map(state));
      return x.n === y.n && x.ph === 'aim' && y.ph === 'aim' && JSON.stringify([x.hp, x.H, x.rs]) === JSON.stringify([y.hp, y.H, y.rs]);
    }, 60000),
    await Promise.all([A, B].map(state)),
  );
  // the same with the host
  await sleep(A, true);
  const n1 = (await state(B)).n;
  check('it also goes on without the host', await until(async () => (await state(B)).n >= n1 + 3, 45000), await state(B));
  await sleep(A, false);
  check(
    'the host catches up',
    await until(async () => {
      const [x, y] = await Promise.all([A, B].map(state));
      return x.n === y.n && x.ph === 'aim' && y.ph === 'aim' && JSON.stringify([x.hp, x.H, x.rs]) === JSON.stringify([y.hp, y.H, y.rs]);
    }, 60000),
    await Promise.all([A, B].map(state)),
  );
  // B closes the page in the middle of the battle
  const t1 = Date.now();
  await B.goto('about:blank');
  check('closing the page ends the duel at once', await until(async () => (await state(A)).ph === 'over', 8000), await state(A));
  check('and the one who stayed wins', /You win/.test((await state(A)).res), await state(A));
  console.log('     after', ((Date.now() - t1) / 1000).toFixed(1), 's');
}
if (part === 'watch') {
  const [A, B, C, D] = [await open(0), await open(1), await open(2), await open(3)];
  const [a, bi] = await Promise.all([A, B].map(id));
  await C.evaluate(i => ((hall.fr[i] = { nm: 'Max', ch: 0 }), keepHall()), a);
  await A.evaluate(i => ((hall.fr[i] = { nm: 'Tom', ch: 0 }), keepHall()), await id(C));
  check('duel runs', await duel([A, B], 0.12));
  await C.click('#nav [data-t="friends"]');
  await sees(C, a);
  const w = `#plist [data-a="look"][data-p="${a}"]`;
  check('friend is shown in a battle with Watch', await until(async () => (await C.$(w)) && (await text(C, w)) === 'Watch', 9000));
  await C.click(w);
  check('the battle opens', await until(async () => (await state(C)).n >= 1 && (await shown(C, '#seeing')), 40000), await state(C));
  check('players see that somebody watches', await until(async () => /1/.test(await text(A, '#eyes')), 5000));
  check('no controls for the viewer', !(await shown(C, '#play')) && !(await shown(C, '#guard')));
  // everything the viewer sees must be equal
  const log = {};
  let diff = 0,
    same = 0;
  const cmp = setInterval(async () => {
    try {
      const s = await Promise.all([A, B, C].map(state));
      s.forEach((q, i) => {
        if (q.ph !== 'aim') return;
        const v = JSON.stringify([q.turn, q.hp, q.ah, q.am, q.H, q.rs, q.lv]);
        if (log[q.n] && log[q.n] !== v) {
          if (!diff++) console.log('DIFF', q.n, log[q.n], v);
        } else if (log[q.n] && i === 2) same++;
        log[q.n] = v;
      });
    } catch {}
  }, 120);
  const n0 = (await state(C)).n;
  await until(async () => (await state(C)).n >= n0 + 2 || (await state(C)).ph === 'over', 50000);
  // a second viewer in the middle of it
  await D.evaluate(i => spyOn(i), bi);
  check('a stranger can watch too', await until(async () => (await state(D)).n >= 1, 40000), await state(D));
  check(
    'the battle ends for the viewers too',
    await until(async () => (await Promise.all([A, B, C, D].map(state))).every(s => s.ph === 'over'), 150000),
    await Promise.all([A, B, C, D].map(state)),
  );
  clearInterval(cmp);
  check('viewer saw the same battle', same > 3 && !diff, [same, diff]);
  console.log((await Promise.all([A, C, D].map(state))).map(s => s.res));
  // the next battle starts while they are still there
  const lead = (await A.evaluate(() => leading())) ? A : B;
  await lead.click('#next');
  check(
    'viewers come along to the next battle',
    await until(async () => (await Promise.all([C, D].map(state))).every(s => s.ph !== 'over' && s.n >= 1), 60000),
    await Promise.all([C, D].map(state)),
  );
  await C.click('#unsee');
  check('Stop leads back to the menu', (await state(C)).ph === 'menu');
  await D.evaluate(() => 0);
  const n1 = (await state(A)).n;
  check('players go on undisturbed', await until(async () => (await state(A)).n > n1 || (await state(A)).ph === 'over', 40000));
  await Promise.all([A, B].map(p => p.evaluate(() => leave())));
  check('without players the viewer goes home', await until(async () => (await state(D)).ph === 'menu', 30000), await state(D));
}
for (const p of all) if (p.errs.length) check('errors', false, p.errs.slice(0, 2));
console.log(part, bad ? 'FAILED' : 'GOOD');
await b.close();
process.exit(bad ? 1 : 0);
