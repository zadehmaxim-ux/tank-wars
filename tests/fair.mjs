// the choice of upgrades: does anything come too often, and do all players get the same chances?  node fair.mjs <root>
import { servers, launch, phone } from './lib.mjs';
const port = 8300 + (process.pid % 600);
await servers(process.argv[2], port, port + 1000);
const b = await launch(),
  p = await phone(b, `http://localhost:${port}/`, 0, { ws: port + 1000, speed: 1 }),
  r = await p.evaluate(() => {
    const R = { picks: 0, sameDef: 0, defPairs: 0, again: 0, twiceTaken: 0, maxDef: 0, maxWeapon: 0, twoWeapons: 0, def: {}, bad: 0 };
    S.R = DUEL();
    S.mode = 3;
    for (let k = 0; k < 2000; k++) {
      S.wins = [0, 0];
      S.map = k % 6;
      if (k % 50 === 0) begin();
      S.seed = null;
      S.T.forEach(t => {
        Object.assign(t, { saw: undefined, took: undefined, shown: undefined, arm: 0, sh: 0, mir: 0, hp: 60, lv: GUNS.map(() => 0) });
        const all = GUNS.map((_, i) => i)
          .slice(1)
          .sort(() => Math.random() - 0.5);
        t.deck = [0, ...all.slice(0, 6)];
      });
      S.A.forEach(q => (q.hp = 50));
      const cnt = [{}, {}],
        last = [[], []],
        took = [-1, -1];
      for (let round = 1; round <= 5; round++) {
        S.n = round * 4;
        S.T.forEach(t => {
          t.hp = Math.random() < 0.4 ? t.max : 60; // a healthy tank needs no repair
          t.sh = 0; // used up again
          t.mir = 0;
        });
        const o = [0, 1].map(offers);
        R.defPairs++;
        if (o[0][2] === o[1][2]) R.sameDef++;
        o.forEach((l, i) => {
          R.picks++;
          if (new Set(l).size !== 3) R.bad++;
          if (l.slice(0, 2).some(g => g < 15) && l[2] >= 20) R.twoWeapons++;
          if (l.some(g => last[i].includes(g))) R.again++;
          if (l.includes(took[i])) R.twiceTaken++;
          for (const g of l) cnt[i][g] = (cnt[i][g] || 0) + 1;
          last[i] = l;
          /* a player who always wants the same thing: the laser pack, else the first weapon */
          const g = l.includes(23) ? 23 : l[0];
          raise(i, g);
          took[i] = g;
          R.def[l[2]] = (R.def[l[2]] || 0) + 1;
        });
      }
      for (const c of cnt) for (const g in c) g >= 20 ? (R.maxDef = Math.max(R.maxDef, c[g])) : (R.maxWeapon = Math.max(R.maxWeapon, c[g]));
    }
    return R;
  });
console.log(JSON.stringify(r));
const ok = !r.bad && !r.twiceTaken && !r.again && r.maxDef <= 2 && r.maxWeapon <= 2 && r.sameDef / r.defPairs > 0.6 && !p.errs.length;
console.log(ok ? 'fair GOOD' : 'fair BAD', p.errs.slice(0, 2));
process.exit();
