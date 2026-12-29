import { servers, launch, phone, robot, state, until } from './lib.mjs';
const part = process.argv[2],
  P = { quit: [8011, 9011], sleep: [8012, 9012], late: [8013, 9013], solo: [8014, 9014] }[part];
await servers(new URL('..', import.meta.url).pathname, P[0], P[1]);
const b = await launch(),
  U = 'http://localhost:' + P[0] + '/',
  o = { ws: P[1] };
let bad = 0;
const check = (n, v, x = '') => {
  console.log(v ? 'ok  ' : 'FAIL', n, v ? '' : JSON.stringify(x));
  if (!v) bad++;
};
const room = async n => {
  const h = await phone(b, U, 0, o);
  await h.click('#invite');
  const link = await h.textContent('#link'),
    ps = [h];
  for (let i = 1; i < n; i++) ps.push(await phone(b, link, i, o));
  await until(() => h.evaluate(n => document.querySelectorAll('.seat:not(.free)').length === n, n), 15000);
  return { h, ps, link };
};
const start = async (h, ps) => {
  await until(() => h.evaluate(() => !document.getElementById('lgo').disabled), 5000);
  await h.click('#lgo');
  for (const p of ps) await robot(p, 0.3);
};
const all = ps => Promise.all(ps.map(state)),
  turnN = (ps, n) => until(async () => (await all(ps)).every(s => s.n >= n && s.ph !== 'deck'), 50000);
if (part === 'quit') {
  const { h, ps } = await room(3);
  await start(h, ps);
  check('battle runs', await turnN(ps, 3));
  await h.evaluate(() => {
    document.getElementById('snd').click();
    document.getElementById('pexit').click();
    document.getElementById('pyes').click();
  });
  const rest = ps.slice(1);
  const at = (await state(rest[0])).n;
  check(
    'goes on after the host left',
    await until(async () => (await all(rest)).every(s => s.ph === 'over' || s.n >= at + 4), 40000),
    await all(rest),
  );
  await rest[0].evaluate(() => {
    document.getElementById('snd').click();
    document.getElementById('pquit').click();
    document.getElementById('pyes').click();
  });
  check('last one wins', await until(async () => (await all(rest)).every(s => s.ph === 'over'), 20000), await all(rest));
  console.log((await all(rest)).map(s => s.res));
  const lead = await until(async () => {
    for (const p of rest) if (!(await p.evaluate(() => document.getElementById('next').disabled))) return p;
  }, 8000);
  check('someone else can start the next battle', lead);
  if (lead) {
    await lead.click('#next');
    check('next battle runs', await turnN(rest, 2), await all(rest));
  }
  ps.forEach(p => {
    if (p.errs.length) check('errors', false, p.errs.slice(0, 2));
  });
}
if (part === 'sleep') {
  const { h, ps } = await room(4);
  await start(h, ps);
  await turnN(ps, 2);
  ps[2].evaluate(() => {
    const t = Date.now();
    while (Date.now() - t < 15000);
  });
  await new Promise(r => setTimeout(r, 13500));
  const mid = await Promise.all([0, 1, 3].map(i => state(ps[i])));
  console.log(
    'while asleep',
    mid.map(s => s.n + ' ' + s.ph + ' ' + s.msg),
  );
  const n = Math.max(...mid.map(s => s.n)) + 3;
  check(
    'sleeper caught up',
    await until(async () => (await all(ps)).every(s => s.n >= n || s.ph === 'over'), 45000),
    (await all(ps)).map(s => [s.n, s.ph, s.msg, s.turn, s.me]),
  );
  const seen = {};
  let diff = 0;
  for (let i = 0; i < 60; i++) {
    (await all(ps)).forEach(q => {
      if (q.ph === 'aim') {
        const v = JSON.stringify([q.hp, q.H, q.x.filter((_, i) => i !== q.turn), q.am, q.lv]);
        if (seen[q.n] && seen[q.n] !== v) {
          diff++;
          console.log(seen[q.n], v);
        }
        seen[q.n] = v;
      }
    });
    await new Promise(r => setTimeout(r, 100));
  }
  check('all equal afterwards', !diff);
  ps.forEach(p => {
    if (p.errs.length) check('errors', false, p.errs.slice(0, 2));
  });
}
if (part === 'late') {
  const { h, ps, link } = await room(4);
  const five = await phone(b, link, 4, o);
  check('fifth is told the room is full', await until(async () => /full/.test((await state(five)).net), 8000), await state(five));
  await start(h, ps);
  await turnN(ps, 1);
  await ps[3].close();
  const late = five;
  const sts = ps.slice(0, 3);
  check(
    'closed tab: others go on',
    await until(async () => (await all(sts)).every(s => s.n >= 6 || s.ph === 'over'), 90000),
    (await all(sts)).map(s => [s.n, s.ph, s.msg]),
  );
  check(
    'newcomer waits in the room',
    await until(async () => /running|Waiting|Ready/.test((await state(late)).net), 30000),
    await state(late),
  );
  await until(async () => (await all(sts)).every(s => s.ph === 'over'), 1);
  for (const p of sts) p.errs.length && check('errors', false, p.errs.slice(0, 2));
}
if (part === 'solo') {
  for (const m of [1, 3]) {
    const p = await phone(b, U, 0, o);
    await p.click(`#modes [data-i="${m}"]`);
    await p.click('#start');
    await p.evaluate(() => {
      setInterval(() => {
        const g = tankGame,
          S = g.S;
        if (S.phase === 'deck') document.getElementById('dgo').click();
        else if (!document.getElementById('guide').hidden) document.getElementById('gok').click();
        else if (!document.getElementById('up2').hidden) document.querySelector('#upc button').click();
        else if (S.phase === 'roll') document.getElementById('fire').dispatchEvent(new PointerEvent('pointerdown', { bubbles: true }));
        else if (S.phase === 'aim') {
          const t = S.T[S.turn],
            o = t.deck.filter(k => t.ammo[k] > 0);
          t.gun = o[(Math.random() * o.length) | 0];
          const q = g.plan(S.turn, t.gun);
          t.a = q[1];
          g.fire(q[2]);
        }
      }, 50);
    });
    check('offline mode ' + m + ' ends', await until(async () => (await state(p)).ph === 'over', 50000), await state(p));
    console.log((await state(p)).res);
    check('no errors', !p.errs.length, p.errs.slice(0, 3));
    await p.click('#next');
    check('next battle', await until(async () => (await state(p)).n > 2, 20000));
  }
  const p = await phone(b, U, 0, o);
  for (const t of ['deck', 'heroes', 'sound', 'battle']) {
    await p.click(`#nav [data-t="${t}"]`);
    await p.waitForTimeout(200);
  }
  await p.click('#nav [data-t="deck"]');
  await p.click('#dgrid [data-i="5"]');
  await p.waitForTimeout(1500);
  check('deck preview', !p.errs.length, p.errs);
}
console.log(part, bad ? 'FAILED' : 'GOOD');
await b.close();
process.exit(bad ? 1 : 0);
