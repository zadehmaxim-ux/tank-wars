// Every screen in one language: no English left over, nothing sticks out of its button, no page errors.
// node tests/lang.mjs <en|de|fa|ru|zh> <menu|battle|room> [folder for pictures] [folder with the web fonts]
import fs from 'node:fs';
import { servers, launch, phone, robot, state, until } from './lib.mjs';
const [L = 'fa', part = 'menu', pics, fonts] = process.argv.slice(2),
  k = ['en', 'de', 'fa', 'ru', 'zh'].indexOf(L),
  port = 8061 + k + 5 * ['menu', 'battle', 'room'].indexOf(part),
  small = process.env.SMALL ? { width: 667, height: 320 } : { width: 844, height: 390 };
await servers(new URL('..', import.meta.url).pathname, port, port + 1000);
const b = await launch(),
  U = `http://localhost:${port}/`;
let bad = 0;
const fail = (n, x) => (bad++, console.log('FAIL', n, JSON.stringify(x)));
const open = async (url, i, flat = true) => {
  const p = await phone(b, url, i, { ws: port + 1000, vp: small, speed: part === 'menu' ? 1 : part === 'battle' ? 6 : 3, flat });
  if (fonts) {
    await p.context().unroute(/googleapis|gstatic/);
    await p.context().route(/googleapis|gstatic/, r => {
      const u = new URL(r.request().url());
      return r.fulfill({
        path: fonts + '/' + (u.pathname === '/css2' ? 'css' : u.pathname.split('/').pop()),
        contentType: u.pathname === '/css2' ? 'text/css' : 'font/woff2',
        headers: { 'access-control-allow-origin': '*' },
      });
    });
    await p.reload();
    await p.evaluate(
      s =>
        setInterval(() => {
          for (let i = 1; i < s; i++) tankGame.step(1 / 60);
        }, 16),
      part === 'menu' ? 1 : part === 'battle' ? 6 : 3,
    );
  }
  await p.evaluate(() => (window.tankLost = new Set()));
  return p;
};
const look = async (p, name) => {
  await p.waitForTimeout(120);
  const r = await p.evaluate(() => {
    const out = [],
      left = [],
      w = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
    while (w.nextNode()) {
      const n = w.currentNode,
        e = n.parentElement;
      if (!n.data.trim() || e.closest('script,style,svg,.pip,.emo i,.emo .pr,.thr')) continue;
      const g = document.createRange();
      g.selectNodeContents(n);
      const c = g.getBoundingClientRect(),
        o = getComputedStyle(e);
      if (!c.width || o.visibility === 'hidden' || !e.checkVisibility({ opacityProperty: true })) continue;
      const box = e.closest('button,.btn,.pp,.seat,.step,.hd,p,h1,h2,.sheet') || document.body,
        q = box.getBoundingClientRect();
      if (c.left < q.left - 2 || c.right > q.right + 2 || c.top < q.top - 5 || c.bottom > q.bottom + 5)
        out.push([
          n.data,
          box.id || box.className || box.tagName,
          [c.left - q.left, q.right - c.right, c.top - q.top, q.bottom - c.bottom].map(Math.round) + '',
        ]);
      if (c.left < -1 || c.right > innerWidth + 1) out.push([n.data, 'screen']);
      if (e.scrollWidth > e.clientWidth + 2 && o.overflow === 'hidden') out.push([n.data, 'cut']);
      if (['fa', 'ru', 'zh'].includes(document.documentElement.lang) && /[a-z]{3}/i.test(n.data) && !e.closest('body [translate="no"]'))
        left.push(n.data);
    }
    return { out, left, lost: [...tankLost] };
  });
  if (r.out.length) fail(name + ' sticks out', r.out);
  const names = /Max|Lena|Tom|Sara|Bruno|Sofia|Leo|Emma|Otto|WhatsApp|Tank Valor Duel/g,
    eng = r.left.filter(t => /[a-z]{3}/i.test(t.replace(names, '')));
  if (eng.length) fail(name + ' still English', eng);
  if (pics) await p.screenshot({ path: `${pics}/${L}-${name}.png` });
};
const tap = (p, s) => p.evaluate(s => document.querySelector(s).click(), s);

const p = await open(U, 0, !pics || part !== 'menu');
/* the choice is made on the settings screen and is kept */
await tap(p, '#nav [data-t="sound"]');
await tap(p, `#langs [data-l="${L}"]`);
await look(p, 'settings');
if (fonts && part === 'menu') {
  await p.reload();
  await p.evaluate(() => (window.tankLost = new Set()));
}
if ((await p.evaluate(() => document.documentElement.lang)) !== L) fail('language is not kept');
if (part === 'menu') {
  /* every text in the lists */
  const none = await p.evaluate(() => {
    for (const g of GUNS) (tr(g.k), tr(g.t));
    for (const u of Object.values(UPS)) for (const t of u) for (const s of [t].flat()) if (typeof s === 'string') tr(s);
    for (const d of Object.values(DEF)) (tr(d.k), tr(d.t), tr(d.s));
    for (const s of [...TIPS, ...BIO]) tr(s);
    for (const a of ACT)
      for (const l of [a.joy, a.bad, a.win]) for (const s of [l].flat(3)) if (typeof s === 'string' && !/^[a-z]+$/.test(s)) tr(s);
    return [...tankLost];
  });
  if (L !== 'en' && none.length) fail('not translated', none);
  for (let i = 0; i < 6; i++) {
    await tap(p, '#nav [data-t="battle"]');
    await tap(p, `#maps button:last-child`);
    await look(p, 'menu');
    await tap(p, '#nav [data-t="sound"]');
    await tap(p, `#mvs button:last-child`);
    await tap(p, `#tclk`);
    await look(p, 'rules');
  }
  await p.evaluate(() => renew(99));
  await look(p, 'update');
  await p.evaluate(() => renew(''));
  for (const t of ['deck', 'heroes', 'friends']) {
    await tap(p, `#nav [data-t="${t}"]`);
    await look(p, t);
  }
  await tap(p, '#nav [data-t="heroes"]');
  for (const i of [1, 4]) {
    await tap(p, `#hpics [data-i="${i}"]`);
    await tap(p, `#hemos [data-k="${i}"]`);
    await look(p, 'face' + i);
  }
  await tap(p, '#nav [data-t="deck"]');
  for (let i = 0; i < 15; i++) {
    await tap(p, i < 8 ? `#dgrid button:nth-child(${i + 1})` : `#dslots button:nth-child(${i - 7})`);
    await look(p, 'card' + (i % 3));
  }
}
if (part === 'battle') {
  /* a battle against the computer */
  await tap(p, '#nav [data-t="battle"]');
  await tap(p, '#modes [data-i="1"]');
  await tap(p, '#start');
  await tap(p, '#dgo');
  await look(p, 'guide');
  for (let i = 0; i < 6; i++) {
    await tap(p, `#ggrid button:nth-child(${i + 1})`);
    await look(p, 'guide' + (i % 2));
  }
  await tap(p, '#gok');
  await until(async () => (await state(p)).ph === 'aim', 9000);
  await look(p, 'aim');
  await p.evaluate(() => (emoShow(0, 0), emoShow(1, 3), (S.T[0].a = 5)));
  await look(p, 'faces');
  await tap(p, '#snd');
  await look(p, 'pause');
  await tap(p, '#psound');
  /* changing it in the middle of a battle and back */
  for (const l of ['fa', 'ru', 'zh', 'de', 'en', L]) await tap(p, `#langs [data-l="${l}"]`);
  await look(p, 'settings2');
  await tap(p, '#aclose');
  await tap(p, '#pexit');
  await look(p, 'exit');
  await tap(p, '#pno');
  await tap(p, '#pquit');
  await look(p, 'giveup');
  await tap(p, '#pno');
  await tap(p, '#presume');
  await p.evaluate(() => {
    const g = tankGame,
      S = g.S;
    setInterval(() => {
      if (window.halt) return;
      if (S.phase === 'aim' && S.turn === 0) {
        const t = S.T[0];
        t.gun = 0;
        const q = g.plan(0, 0);
        t.a = q[1];
        g.fire(q[2]);
      }
    }, 60);
  });
  const seen = {};
  for (let i = 0; i < 700 && !seen.over; i++) {
    const s = await p.evaluate(() => {
      const v = q => !document.querySelector(q).hidden && document.querySelector(q).checkVisibility();
      return v('#over')
        ? 'over'
        : v('#up2')
          ? 'upgrade'
          : v('#guard')
            ? 'guard'
            : tankGame.S.phase === 'roll'
              ? 'roll'
              : tankGame.S.phase === 'aim' && tankGame.S.turn
                ? 'enemy'
                : '';
    });
    if (s && !seen[s]) {
      seen[s] = 1;
      await p.evaluate(() => (window.halt = true));
      await look(p, s);
      await p.evaluate(() => (window.halt = false));
    }
    if (s === 'upgrade') await p.evaluate(() => document.querySelector('#upc button')?.click());
    if (seen.upgrade && seen.guard) await p.evaluate(() => (tankGame.S.T[1].hp = Math.min(8, tankGame.S.T[1].hp))); // no need to wait for the whole battle
    await p.waitForTimeout(70);
  }
  console.log('seen', Object.keys(seen).join(' '));
  if (!seen.over) fail('battle did not end', await state(p));
}
if (part === 'room') {
  /* the room with four players */
  await tap(p, '#nav [data-t="battle"]');
  await tap(p, '#invite');
  const link = await p.textContent('#link'),
    ps = [p];
  if (!/^http\S+$/.test(link)) fail('link', link);
  for (let i = 1; i < 4; i++) {
    const q = await open(link, i);
    await q.evaluate(l => setLang(l), i === 3 ? L : ['de', 'fa', 'en', 'ru', 'zh'][(k + i) % 5]); // everybody has another language
    ps.push(q);
  }
  if (!(await until(() => p.evaluate(() => document.querySelectorAll('.seat:not(.free)').length === 4), 15000))) fail('room');
  await look(p, 'room');
  await tap(p, '#fmt [data-i="1"]');
  await look(p, 'teams');
  await look(ps[3], 'guest');
  await until(() => p.evaluate(() => !document.getElementById('lgo').disabled), 5000);
  await tap(p, '#lgo');
  for (const q of ps) await robot(q, 0.3);
  if (!(await until(async () => (await state(p)).n >= 1 && (await state(p)).ph === 'aim', 40000))) fail('online battle', await state(p));
  await look(p, 'online');
  await until(async () => (await state(p)).ph === 'roll', 30000);
  await look(p, 'onlineroll');
  await p.waitForTimeout(8000);
  await look(p, 'online2');
  for (const q of ps) {
    if (q.errs.length) fail('errors', q.errs.slice(0, 3));
    const l = (await q.evaluate(() => [lang, ...tankLost])).filter(
      s => !/^(Max|Lena|Tom|Sara|Bruno|Sofia|Leo|Emma|Otto|A|B|English|Deutsch)[^a-z]*$/.test(s),
    );
    if (l.length > 1 && l[0] !== 'en') fail('not translated', l);
  }
}
for (const [n, v] of [['errors', p.errs]]) if (v.length) fail(n, v.slice(0, 3));
console.log(bad ? 'BAD ' + bad : 'GOOD', L);
await b.close();
process.exit(bad ? 1 : 0);
