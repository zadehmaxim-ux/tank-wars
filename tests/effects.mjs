// fire, net and shaker each last for two turns of the tank that was hit.  node effects.mjs
import { servers, launch, phone } from './lib.mjs';
const port = 8950 + (process.pid % 40);
await servers(new URL('..', import.meta.url).pathname, port, port + 1000);
const b = await launch(true),
  p = await phone(b, `http://localhost:${port}/`, 0, { ws: port + 1000, speed: 1 });
let bad = 0;
for (const g of [13, 5, 14]) {
  const r = await p.evaluate(g => {
    window.requestAnimationFrame = () => 0;
    localStorage.setItem('tankshots', 9);
    shotCount = 9;
    if (S.phase !== 'menu') $('back').onclick();
    S.mode = 3;
    S.mv = 3;
    S.clk = false;
    view();
    $('start').click();
    $('dgo').click();
    $('dgo').click();
    const out = [];
    const run = (f, n = 9000) => {
      while (n-- && !f()) {
        if (S.phase === 'roll' && offer) choose3(offer[0]);
        else if (S.phase === 'roll' && !ready) ready = true;
        tick(1 / 60);
      }
      return n > 0;
    };
    const calm = () => S.A.forEach(q => (q.ammo = 0));
    run(() => S.phase === 'aim' && S.turn === 0);
    calm();
    const [A, B] = S.T;
    B.max = B.hp = A.max = A.hp = 100;
    A.ammo[g] = 9;
    A.gun = g;
    A.arm = B.arm = B.sh = B.mir = 0;
    view();
    let n = 0;
    do {
      seekGreen();
      tick(1 / 25);
      zoneView();
    } while (n++ < 400 && (n < 30 || seek || zone[3] || $('pow').children[1].classList.contains('wait')));
    S.phase = 'charge';
    const was = {
      n,
      zone: zone.map(v => (typeof v === 'number' ? +v.toFixed(3) : v)),
      seek,
      a: +A.a.toFixed(1),
      hidden: $('pow').children[1].hidden,
      map: S.map,
    };
    pow = 0; // fill the bar for real: the platforms keep moving meanwhile
    n = 0;
    while (pow < zone[2] && n++ < 900) {
      if (n % 6 === 1) zoneView();
      tick(1 / 60);
    }
    if (S.phase === 'charge') fire(sure2(pow));
    run(() => S.phase !== 'fly');
    out.push({ hit: 100 - B.hp, burn: B.burn, ...(B.hp === 100 ? { was, end: lastTrail.slice(-1), bx: B.x, ph: S.phase } : {}) });
    for (let k = 0; k < 4; k++) {
      B.sh = B.arm = 0;
      const h0 = B.hp;
      run(() => S.phase === 'aim' && S.turn === 1);
      zoneView();
      const x0 = B.x,
        lost = h0 - B.hp,
        a = [];
      B.fuel = FUEL;
      const free = !(B.net > 0);
      ride = -1;
      for (let i = 0; i < 20; i++) tick(1 / 60);
      ride = 0;
      let still = true;
      for (let i = 0; i < 20; i++) {
        a.push(wob(B));
        tick(1 / 60);
      }
      n = 0;
      if (!B.jam) while (n++ < 300 && zone[3]) (seekGreen(), tick(1 / 25), zoneView());
      zoneView();
      out.push({
        lost,
        moved: Math.round(Math.abs(B.x - x0)),
        shakes: a.some(v => Math.abs(v) > 0.5),
        green: !$('pow').children[1].hidden,
      });
      B.gun = 0;
      calm();
      B.a = 88;
      S.phase = 'charge';
      fire(0.03); // harmless
      run(() => S.phase === 'aim' && S.turn === 0);
      A.gun = 0;
      A.a = 88;
      B.hp = Math.max(B.hp, 60);
      S.phase = 'charge';
      fire(0.03);
      run(() => S.phase !== 'fly' && S.phase !== 'charge');
    }
    return out;
  }, g);
  const t = r.slice(1),
    two = f => t.map(f).join() === 'true,true,false,false',
    ok = g === 5 ? t.map(q => q.lost).join() === '5,5,0,0' : g === 13 ? two(q => !q.moved) : two(q => q.shakes) && two(q => !q.green);
  if (!ok) bad++;
  console.log({ 5: 'fire', 13: 'net', 14: 'shaker' }[g], ok ? 'ok' : 'FAIL', JSON.stringify(r));
}
console.log(bad || p.errs.length ? 'effects BAD ' + p.errs.slice(0, 2) : 'effects GOOD');
process.exit();
