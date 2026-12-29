import { servers, launch, phone, robot, state, until } from './lib.mjs';
const root = process.argv[2],
  pick = (process.argv[3] || '').split(','),
  N = +process.argv[4];
await servers(root, 8000 + N, 9000 + N);
const b = await launch(),
  U = 'http://localhost:' + (8000 + N) + '/',
  o = { ws: 9000 + N };
let bad = 0;
for (const t of pick) {
  const n = +t[0],
    teams = t[1] === 't';
  const host = await phone(b, U, 0, o);
  await host.click('#invite');
  const link = await host.textContent('#link');
  const ps = [host];
  for (let i = 1; i < n; i++) ps.push(await phone(b, link, i, o));
  const ok = await until(() => host.evaluate(n => document.querySelectorAll('.seat:not(.free)').length === n, n), 15000);
  if (!ok) {
    console.log('no room', n, await state(host), host.errs);
    bad++;
    continue;
  }
  if (teams) {
    await host.click('#fmt [data-i="1"]');
  }
  await until(() => host.evaluate(() => !document.getElementById('lgo').disabled), 5000);
  await host.click('#lgo');
  for (const p of ps) await robot(p);
  // compare the phones after every shot
  const seen = {};
  let diff = 0;
  const cmp = setInterval(async () => {
    try {
      const s = await Promise.all(ps.map(state));
      s.forEach((q, i) => {
        if (q.ph !== 'aim') return;
        const k = q.n,
          v = JSON.stringify([q.turn, q.hp, q.x.filter((_, i) => i !== q.turn), q.ah, q.am, q.H, q.rs, q.lv]);
        if (seen[k] && seen[k] !== v) {
          diff++;
          if (diff < 3) console.log('DIFF', k, seen[k], v);
        }
        seen[k] = v;
      });
    } catch {}
  }, 120);
  const done = await until(async () => (await Promise.all(ps.map(state))).every(s => s.ph === 'over'), 240000, 500);
  clearInterval(cmp);
  const s = await Promise.all(ps.map(state));
  console.log(n, teams ? 'teams' : 'free', done ? 'finished' : 'STUCK', 'compared', Object.keys(seen).length, 'diff', diff);
  for (const q of s)
    console.log(
      '  ',
      q.ph,
      'n' + q.n,
      'hp',
      q.hp.join(),
      'me',
      q.me,
      '|',
      q.res,
      '|',
      JSON.stringify(q.stat),
      done ? '' : q.msg + ' hold:' + q.hold,
    );
  const errs = ps.flatMap(p => p.errs);
  if (errs.length) console.log('  ERR', [...new Set(errs)].slice(0, 4));
  if (!done || diff || errs.length) bad++;
  for (const p of ps) await p.context().close();
}
console.log(bad ? 'FAILED ' + bad : 'ALL GOOD');
await b.close();
process.exit(bad ? 1 : 0);
