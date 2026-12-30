// let go anywhere in the green: every shell must arrive, also with the moving platforms.  node green.mjs [seconds] [number of one shell]
import { servers, launch, phone } from './lib.mjs';
const port = 8450 + (process.pid % 200);
await servers(new URL('..', import.meta.url).pathname, port, port + 1000);
const b = await launch(true),
  p = await phone(b, `http://localhost:${port}/`, 0, { ws: port + 1000, speed: 1 });
const r = await p.evaluate(
  ([ms, only]) => {
    const out = {},
      T0 = performance.now();
    window.requestAnimationFrame = () => 0;
    localStorage.setItem('tankshots', 9);
    while (performance.now() - T0 < ms)
      for (let g = 0; g < 15 && performance.now() - T0 < ms; g++) {
        if (only >= 0 && g !== +only) continue;
        S.map = (Math.random() * 6) | 0;
        S.mode = 3;
        S.clk = false;
        S.R = DUEL();
        land();
        const dig = Math.random() < 0.4 ? Math.random() * 110 : 0; // sometimes the tanks sit in deep craters
        S.T.forEach((t, i) => {
          t.x += (Math.random() - 0.5) * 300 + (i ? -1 : 1) * Math.random() * 350;
          t.x = clamp(t.x, ...S.lim[i]);
          S.H = S.H.map((h, j) => Math.max(20, h - dig * Math.exp(-(((j * STEP - EXT - t.x) / 90) ** 2))));
          t.y = level2(t);
          t.hp = 100;
          t.ammo = GUNS.map(() => 9);
          t.deck = GUNS.map((_, k) => k);
          t.lv[g] = (Math.random() * 3) | 0;
        });
        S.wind = ((Math.random() * 11) | 0) * 3 - 15;
        S.phase = 'aim';
        S.turn = Math.random() < 0.5 ? 0 : 1;
        menuOpen = soundOpen = false;
        view();
        S.pt = Math.random() * 60;
        const t = S.T[S.turn],
          o = (out[GUNS[g].k] ??= { n: 0, none: 0, yellow: 0, hit: 0, miss: 0 });
        t.gun = g;
        t.a = 30 + Math.random() * 40;
        let n = 0;
        const u = $('pow').children[1];
        do {
          seekGreen();
          tick(1 / 25);
          zoneView();
        } while (n++ < 400 && (seek || zone[3] || u.classList.contains('wait')));
        o.n++;
        if (zone[3]) {
          o.none++;
          continue;
        }
        if (u.classList.contains('wait')) {
          o.yellow++;
          continue;
        }
        const part = 0.03 + 0.94 * Math.random();
        let [l, q] = greenOf(),
          goal = l + (q - l) * part;
        /* after the shaker: no green on the bar and no help, for this one shot */
        t.jam = 1;
        zoneView();
        if (!u.hidden || sure2(goal) !== goal) window.jamBad = (window.jamBad || 0) + 1;
        t.jam = 0;
        zoneView();
        if (u.hidden) window.jamBad = (window.jamBad || 0) + 1;
        S.phase = 'charge';
        pow = 0;
        n = 0;
        while (pow < goal && n++ < 900) {
          if (n % 6 === 1) {
            zoneView();
            [l, q] = greenOf(); // a shaking barrel moves the green
            goal = l + (q - l) * part;
          }
          tick(1 / 60);
        }
        const hp = S.T[1 - S.turn].hp,
          foe = 1 - S.turn;
        S.A.forEach(q => (q.ammo = 0));
        const pw = sure2(Math.min(pow, q)),
          a0 = t.a,
          why = [
            GUNS[g].k,
            'lv' + t.lv[g],
            'map' + S.map,
            'a' + a0.toFixed(1),
            'zone ' + zone.slice(0, 3).map(z => z.toFixed(3)),
            'p' + pw.toFixed(3),
            'zd' + Math.round(zd),
            'now ' + Math.round(trial(S.turn, t.a, pw, g)),
            'arr ' + arrives(pw),
          ];
        fire(pw);
        n = 0;
        let end = '';
        while (S.phase === 'fly' && n++ < 4000) {
          if (shells.length) end = shells.map(s => Math.round(s.x) + ',' + Math.round(s.y) + (s.hits ? 'h' + s.hits : '')).join(' ');
          tick(1 / 60);
        }
        if (S.T[foe].hp < hp) o.hit++;
        else {
          o.miss++;
          (window.missed ??= []).push(
            [...why, 'end ' + end, 'foe ' + Math.round(S.T[foe].x) + ',' + Math.round(S.T[foe].y), 'n' + n].join(' | '),
          );
        }
      }
    return out;
  },
  [+(process.argv[2] || 45) * 1000, process.argv[3] ?? -1],
);
for (const m of await p.evaluate(() => window.missed || [])) console.log('  ', m);
const sum = f => Object.values(r).reduce((a, q) => a + q[f], 0);
for (const k in r) console.log(k.padEnd(9), JSON.stringify(r[k]));
const rate = sum('hit') / (sum('hit') + sum('miss'));
console.log(
  'hit',
  sum('hit'),
  'miss',
  sum('miss'),
  'never green',
  sum('none'),
  'yellow',
  sum('yellow'),
  (rate * 100).toFixed(2) + '%',
  p.errs.slice(0, 2),
);
const jam = await p.evaluate(() => window.jamBad || 0);
console.log('shaker', jam ? 'BAD ' + jam : 'takes the green away');
console.log(!jam && rate > 0.98 && !p.errs.length ? 'green GOOD' : 'green BAD');
process.exit();
