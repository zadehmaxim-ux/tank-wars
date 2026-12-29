// Faces reach the other phone, a guest can ask for another battle, the host picks the battlefield.
import { servers, launch, phone, until } from './lib.mjs';
await servers(new URL('..', import.meta.url).pathname, 8084, 9084);
const b = await launch(),
  U = 'http://localhost:8084/',
  o = { ws: 9084, speed: 2 },
  h = await phone(b, U, 0, o);
let bad = 0;
const check = (n, ok, x = '') => (console.log(ok ? 'ok  ' : 'FAIL', n, ok ? '' : x), ok || bad++);
await h.click('#invite');
const g = await phone(b, await h.textContent('#link'), 1, o),
  ps = [h, g];
await until(() => h.evaluate(() => !document.getElementById('lgo').disabled), 9000);
await h.click('#lgo');
for (const p of ps)
  await p.evaluate(() =>
    setInterval(() => {
      if (S.phase === 'deck') $('dgo').click();
      else if (!$('guide').hidden) $('gok').click();
    }, 80),
  );
const aim = n =>
  until(async () => (await Promise.all(ps.map(p => p.evaluate(n => S.phase === 'aim' && net.k >= n, n)))).every(Boolean), 25000);
check('battle runs', await aim(1));
for (const [a, z] of [
  [h, g],
  [g, h],
])
  for (const k of [0, 3]) {
    await a.waitForTimeout(2600);
    await a.evaluate(() => $('emob').click());
    await a.evaluate(k => document.querySelector(`#emos [data-k="${k}"]`).click(), k);
    check(
      'face ' + k + ' arrives',
      await until(
        () => z.evaluate(k => !!document.querySelector('.emo.' + EMO[k]) && document.querySelectorAll('.emo').length === 1, k),
        2500,
      ),
    );
  }
await g.evaluate(() => netQuit());
check(
  'battle ends',
  await until(async () => (await h.evaluate(() => S.phase)) === 'over' && (await g.evaluate(() => S.phase)) === 'over', 15000),
);
const map = await h.evaluate(() => S.map);
check('same battlefield is chosen first', (await h.evaluate(() => $('next').textContent)).includes('Same battlefield'));
await g.evaluate(() => document.querySelector('#again [data-i="3"]').click());
await g.evaluate(() => $('next').click());
check('the host sees what the guest wants', await until(() => h.evaluate(() => $('next').textContent.includes('Snow Peak')), 4000));
check('the guest waits for the host', await g.evaluate(() => $('next').disabled));
await h.evaluate(() => $('next').click());
check('second battle runs', await aim(2));
check('on the new battlefield, for both', (await h.evaluate(() => S.map)) === 3 && (await g.evaluate(() => S.map)) === 3, map);
await h.evaluate(() => netQuit());
await until(async () => (await h.evaluate(() => S.phase)) === 'over', 15000);
await h.evaluate(() => $('next').click());
check('third battle runs', await aim(3));
check('on the same battlefield', (await g.evaluate(() => S.map)) === 3);
for (const p of ps) check('no errors', !p.errs.length, p.errs.slice(0, 2));
console.log(bad ? 'rematch BAD' : 'rematch GOOD');
await b.close();
process.exit();
