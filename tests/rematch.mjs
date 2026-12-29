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
  for (const k of [0, 3, 4]) {
    await a.waitForTimeout(2600);
    await a.evaluate(() => $('av' + net.me).click());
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
/* friends from the end screen, and players met earlier stay in the list */
await until(async () => (await h.evaluate(() => S.phase)) === 'aim', 5000);
await g.evaluate(() => netQuit());
await until(async () => (await h.evaluate(() => S.phase)) === 'over', 15000);
const past = p => p.evaluate(() => Object.values(hall.past).map(q => q.nm) + '');
check('both remember each other', (await past(h)) === 'Lena' && (await past(g)) === 'Max', [await past(h), await past(g)]);
check(
  'end screen offers friendship',
  await until(() => h.evaluate(() => /Friend\s*Lena/.test($('mates').textContent) && !$('mates').hidden), 4000),
);
if (process.argv[2]) await h.screenshot({ path: process.argv[2] });
await g.evaluate(() => $('back').click());
await g.close();
await until(() => h.evaluate(() => !people().length), 25000);
await h.evaluate(() => {
  $('back').click();
  document.querySelector('#nav [data-t="friends"]').click();
});
await h.waitForTimeout(600);
check('shown under played with lately', await h.evaluate(() => /Played with lately[\s\S]*Lena[\s\S]*Offline/.test($('plist').innerText)));
if (process.argv[2]) await h.screenshot({ path: process.argv[2].replace('.png', '2.png') });
await h.evaluate(() => document.querySelector('#plist [data-a="add"]').click());
const g2 = await g.context().newPage();
await g2.addInitScript(() => (window.tankServers = ['ws://localhost:9084']));
await g2.goto(U + '?in');
check(
  'request arrives when the other one comes back',
  await until(() => g2.evaluate(() => !$('ask').hidden && /friend/.test($('askt').textContent)), 15000),
);
await g2.evaluate(() => $('askyes').click());
check(
  'friends on both phones',
  await until(
    async () => (await h.evaluate(() => Object.keys(hall.fr).length)) === 1 && (await g2.evaluate(() => Object.keys(hall.fr).length)) === 1,
    9000,
  ),
);
for (const p of ps) check('no errors', !p.errs.length, p.errs.slice(0, 2));
console.log(bad ? 'rematch BAD' : 'rematch GOOD');
await b.close();
process.exit();
