// The air defences aim at the place an enemy last fired from: who stays is hit, who drove on is not. And a destroyed tank never stops the picture.
import { servers, launch, phone } from './lib.mjs';
await servers(new URL('..', import.meta.url).pathname, 8083, 9083);
const b = await launch(),
  p = await phone(b, 'http://localhost:8083/', 0, { flat: false, ws: 9083, speed: 1 });
let bad = 0;
const check = (n, ok, x = '') => (console.log(ok ? 'ok  ' : 'FAIL', n, x), ok || bad++);
const run = move =>
  p.evaluate(move => {
    S.R = DUEL();
    S.mode = 3;
    S.wins = [0, 0];
    let hit = 0;
    for (let i = 0; i < 12; i++) {
      begin();
      S.C.forEach(q => (q.hp = 0));
      S.T.forEach(t => {
        t.armed = true;
        t.fx = Math.round(t.x * 10);
      });
      if (move) S.T.forEach(t => ((t.x += t.dir * 110), (t.y = level2(t))));
      raid();
      dropBombs();
      const hp = S.T.map(t => t.hp);
      let k = 0;
      while (S.phase === 'fly' && k++ < 3000) tick(1 / 60);
      hit += S.T.filter((t, j) => t.hp < hp[j]).length;
      shells = [];
    }
    return hit;
  }, move);
const still = await run(false),
  gone = await run(true);
check('who stays is hit', still === 24, still + ' of 24');
check('who drove on is safe', gone === 0, gone + ' of 24');
await p.evaluate(() => {
  begin();
  S.T[1].hp = 0;
  S.phase = 'settle';
});
await p.waitForTimeout(700);
check(
  'the game goes on when a tank is destroyed',
  await p.evaluate(
    () =>
      new Promise(r => {
        const c = clock;
        setTimeout(() => r(clock > c), 800);
      }),
  ),
);
check('no errors', !p.errs.length, p.errs.slice(0, 2));
console.log(bad ? 'raid BAD' : 'raid GOOD');
await b.close();
process.exit();
