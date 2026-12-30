// A robot that plays the whole game with taps on the real buttons, alone or against other robots online, and writes down everything that goes wrong.
// node robot.mjs <players 1-4> <minutes> [3d] [seconds between disturbances, 0 = none]
import { servers, launch, phone, until } from './lib.mjs';
import fs from 'fs';
const [N0 = '1', MIN = '5', look3 = '', UPSET = '0'] = process.argv.slice(2),
  N = +N0,
  port = 8700 + (process.pid % 290),
  out = process.env.OUT || `/tmp/robot-${N}`;
fs.mkdirSync(out, { recursive: true });
await servers(new URL('..', import.meta.url).pathname, port, port + 1000);
const b = await launch(look3 !== '3d'),
  U = `http://localhost:${port}/`,
  LG = ['fa', 'ru', 'zh', 'de'],
  VP = [
    { width: 844, height: 390 },
    { width: 667, height: 320 },
    { width: 915, height: 412 },
    { width: 740, height: 360 },
  ],
  T0 = Date.now(),
  left = () => T0 + MIN * 60000 - Date.now(),
  bugs = new Map(),
  bug = async (p, i, s) => {
    const k = s
        .replace(/ @\S*$/, '')
        .replace(/[\d.]+/g, '#')
        .slice(0, 110),
      n = bugs.get(k);
    if (n) return void n.n++;
    bugs.set(k, { n: 1, s });
    console.log(((Date.now() - T0) / 60000).toFixed(1) + 'm', 'p' + i, s.slice(0, 500));
    try {
      await p.screenshot({ path: `${out}/${bugs.size}-p${i}.png`, timeout: 8000 });
    } catch {}
  };

/* runs inside the page */
function brain({ seedMenu, online }) {
  const R = Math.random,
    any = l => l[(R() * l.length) | 0],
    $$ = q => [...document.querySelectorAll(q)];
  window.tankLost = new Set();
  const B = (window.tbot = {
    bugs: [],
    did: {},
    saw: {},
    guns: {},
    ups: {},
    battles: 0,
    train: 0,
    turns: 0,
    wait: 0,
    menu: seedMenu,
    off: false,
    modes: {},
    maps: {},
  });
  const bad = s =>
    B.bugs.length < 60 && B.bugs.push(s + ' @' + [S.phase, S.n, S.turn, net ? 'net' + net.me : 'solo', S.Q ? 'train' : '', tab].join('/'));
  const name = e =>
    (e.id
      ? '#' + e.id
      : (e.parentElement.id ? '#' + e.parentElement.id : e.parentElement.className) +
        ' ' +
        (e.dataset.i ?? e.dataset.a ?? e.dataset.t ?? e.dataset.l ?? e.dataset.k ?? '')
    ).trim();
  const seen = e =>
    e && !e.disabled && e.offsetParent !== null && getComputedStyle(e).visibility !== 'hidden' && e.getBoundingClientRect().width > 0;
  const spot = e => {
    const r = e.getBoundingClientRect();
    return [r.left + r.width / 2, r.top + r.height / 2, r];
  };
  /* is a finger in the middle of the button really on the button? */
  const free = e => {
    let [x, y, r] = spot(e);
    if (x < 0 || y < 0 || x > innerWidth || y > innerHeight) {
      e.scrollIntoView({ block: 'nearest', inline: 'nearest' });
      [x, y, r] = spot(e);
    }
    const a = document.elementFromPoint(x, y);
    if (a && (a === e || e.contains(a))) return '';
    e.scrollIntoView({ block: 'center', inline: 'center' });
    [x, y] = spot(e);
    const c = document.elementFromPoint(x, y);
    if (c && (c === e || e.contains(c))) return '';
    return c ? 'covered by ' + (c.id || c.className || c.tagName) : 'outside the screen';
  };
  const ev = (e, t) => {
    const [x, y] = spot(e);
    e.dispatchEvent(
      new PointerEvent(t, {
        bubbles: true,
        cancelable: true,
        clientX: x,
        clientY: y,
        pointerId: 1,
        buttons: t === 'pointerup' ? 0 : 1,
        isPrimary: true,
      }),
    );
  };
  const down = e => ev(e, 'pointerdown'),
    up = e => ev(e, 'pointerup');
  const press = e => {
    if (typeof e === 'string') e = document.querySelector(e);
    if (!seen(e)) return false;
    const f = free(e),
      n = name(e);
    if (f) {
      B.cov = B.cov || {};
      if ((B.cov[n] = (B.cov[n] || 0) + 1) === 3) bad('button ' + n + ' ' + f);
      if (!/outside/.test(f)) return false;
    } else if (B.cov) B.cov[n] = 0;
    B.did[n] = (B.did[n] || 0) + 1;
    B.last = n;
    down(e);
    up(e);
    e.click();
    return true;
  };
  window.botPress = press;
  /* ---- checks ---- */
  let key = '',
    at = Date.now(),
    lastFrame = performance.now();
  const frame = t => {
    if (t - lastFrame > 4000 && Date.now() > (window.busy || 0) && !document.hidden)
      (B.slow = B.slow || []).push([Math.round(t - lastFrame), S.phase]);
    lastFrame = t;
    requestAnimationFrame(frame);
  };
  requestAnimationFrame(frame);
  const fin = Number.isFinite;
  setInterval(() => {
    const k = [S.phase, S.n, S.turn, net && net.id, demo, S.Q && S.tr && S.tr.left].join(),
      now = Date.now();
    if (k !== key || (!net && (menuOpen || soundOpen)) || now < (window.busy || 0) || B.off) {
      key = k;
      at = now;
    } else if (now - at > (['menu', 'lobby'].includes(S.phase) ? 90000 : S.phase === 'aim' ? 60000 : 25000)) {
      bad(
        'STUCK ' + (((now - at) / 1000) | 0) + 's ' + k + ' msg:' + $('msg').textContent + ' last:' + B.last + ' hold:' + (net && net.hold),
      );
      at = now;
      B.stuck = (B.stuck || 0) + 1;
    }
    (S.T || []).forEach((t, i) => {
      for (const f of ['x', 'hp', 'a', 'fuel']) if (!fin(t[f])) bad('not a number T.' + f);
      if (t.hp < 0 || t.hp > t.max) bad('health ' + t.hp + '/' + t.max);
      if (t.x < -EXT - 5 || t.x > W + EXT + 5) bad('tank outside ' + t.x);
      if (t.ammo && t.ammo.some(q => !(q >= 0))) bad('ammo ' + t.ammo);
    });
    if (S.H && S.H.some(q => !fin(q))) bad('ground not a number');
    if (S.wind !== undefined && !fin(S.wind)) bad('wind');
    const tx = document.body.innerText;
    const m = tx.match(/.{0,30}(undefined|NaN|\[object|\{0\}|\bnull\b).{0,30}/);
    if (m) bad('text: ' + m[0]);
    for (const f of tankFaults.splice(0)) bad('fault ' + f);
    if (lang !== 'en' && tankLost.size) {
      for (const s of tankLost)
        if (s.replace(/Max|Lena|Tom|Sara|Fifth|Bruno|Sofia|Emma|Otto|Leo|English|Deutsch|\b[A-C]\b|[^a-zA-Z]/g, ''))
          bad('not translated: ' + s);
      tankLost.clear();
    }
  }, 500);
  /* every button on the screen: reachable, and its text fits */
  const lay = {};
  const spill = (e, r) => {
    const w = document.createTreeWalker(e, NodeFilter.SHOW_TEXT);
    for (let n; (n = w.nextNode());) {
      if (!n.data.trim() || !n.parentElement.offsetParent) continue;
      const g = document.createRange();
      g.selectNodeContents(n);
      const q = g.getBoundingClientRect();
      if (q.width && (q.left < r.left - 2 || q.right > r.right + 2 || q.top < r.top - 5 || q.bottom > r.bottom + 5)) return true;
    }
    return false;
  };
  setInterval(() => {
    for (const e of $$('button, a.btn')) {
      if (e.offsetParent === null) continue;
      const n = name(e);
      B.saw[n] = 1;
      const r = e.getBoundingClientRect();
      if (r.width && spill(e, r)) {
        const q = 'wide ' + n + innerWidth + lang;
        if ((lay[q] = (lay[q] || 0) + 1) === 3)
          bad(
            'text does not fit in ' +
              n +
              ' "' +
              e.textContent.slice(0, 40) +
              '" ' +
              e.scrollWidth +
              '>' +
              e.clientWidth +
              ' ' +
              e.scrollHeight +
              '>' +
              e.clientHeight +
              ' ' +
              lang +
              innerWidth,
          );
      }
    }
  }, 1500);
  /* a computer that paints slowly must not make the battle slow: the time that is missing is added */
  {
    let c0 = clock,
      t0 = performance.now(),
      n0 = 0;
    setInterval(() => {
      const t = performance.now();
      if (clock < c0 || t - t0 > 20000 || Date.now() < (window.busy || 0)) {
        c0 = clock;
        t0 = t;
        return;
      }
      n0 = Math.min(S.phase === 'charge' ? 2 : 12, Math.floor((t - t0) / 1000 / (1 / 60) - (clock - c0) * 60));
      for (let i = 0; i < n0; i++) tankGame.step(1 / 60);
      if (t - t0 > 5000) {
        c0 = clock;
        t0 = t;
      }
    }, 30);
  }
  /* the last steps of the battle, to explain a difference between two phones */
  {
    const f0 = fire;
    window.fire = p => {
      if (shot && S.phase === 'charge' && !demo) {
        const t = S.T[S.turn],
          y = S.T.map(q => q.y),
          b4 = trial(S.turn, t.a, p, t.gun);
        S.T.forEach(q => (q.y = level2(q)));
        const af = trial(S.turn, t.a, p, t.gun),
          o = noPl;
        noPl = true;
        const np = trial(S.turn, t.a, p, t.gun);
        noPl = o;
        shot.fired = [
          'p' + p.toFixed(3),
          'a' + t.a.toFixed(2),
          'as seen ' + Math.round(b4),
          'level ' + Math.round(af),
          'no plates ' + Math.round(np),
          'dy ' + S.T.map((q, i) => Math.round(y[i] - q.y)),
        ].join(' ');
        S.T.forEach((q, i) => (q.y = y[i]));
      }
      return f0(p);
    };
  }
  window.past = [];
  let pk = '';
  setInterval(() => {
    const k = [S.phase, S.n, S.turn, S.T.map(t => Math.round(t.x)).join(',')].join(' ');
    if (k !== pk) past.push((Date.now() % 1e6) + ' ' + (pk = k));
    if (past.length > 60) past.shift();
  }, 50);
  /* ---- playing ---- */
  let turnKey = '',
    plan2 = null,
    rollKey = '',
    held2 = null,
    deckJob = null,
    shot = null,
    menuTill = 0;
  const letGo = () => {
    if (held2) up(held2);
    held2 = null;
  };
  const hpOf = () => S.T.map(t => t.hp + (t.sh || 0));
  const settle = () => {
    if (!shot || S.n === shot.n) return;
    const g = (B.guns[shot.g] ??= { shots: 0, hit: 0, stopped: 0, green: 0, miss: 0 }),
      now = hpOf();
    g.shots++;
    if (shot.green) {
      g.green++;
      const hit = shot.foes.some(i => now[i] < shot.hp[i] || shot.hurt[i]);
      if (hit) g.hit++;
      else if (shot.air) g.stopped++;
      else {
        g.miss++;
        (B.missed = B.missed || []).push(
          [GUNS[shot.g].k, shot.lv, shot.map, shot.why, 'mir' + shot.mir, 'pre ' + shot.pre, 'fired ' + shot.fired, 'end ' + shot.end].join(
            '/',
          ),
        );
      }
    }
    shot = null;
  };
  setInterval(() => {
    if (!shot) return;
    if (S.n !== shot.n) return void settle();
    if (airUsed) shot.air = 1;
    if (S.phase === 'fly' && shells.length)
      shot.end =
        shells.map(s => Math.round(s.x) + ',' + Math.round(s.y)).join(' ') +
        ' foes ' +
        shot.foes.map(i => Math.round(S.T[i].x) + ',' + Math.round(S.T[i].y)).join(' ');
    S.T.forEach((t, i) => {
      if (t.hp + (t.sh || 0) < shot.hp[i]) shot.hurt[i] = 1;
    });
    if (texts.some(q => q.d > 0 && q.i >= 0 && shot.foes.includes(q.i)))
      shot.foes.forEach(i => texts.some(q => q.i === i && q.l > 1) && (shot.hurt[i] = 1));
  }, 40);
  const canPress = l => l.filter(e => seen(e) && !e.closest('[hidden]'));
  const menuPlay = () => {
    if (!menuTill) menuTill = Date.now() + B.menu * 1000 * (0.5 + R());
    if (Date.now() > menuTill && !B.stay) {
      if (tab !== 'battle' || soundOpen) return void (press('#nav [data-t="battle"]') || press('#aclose'));
      menuTill = 0;
      if (online) return;
      const m = (B.battles + B.train) % 5;
      if (m === 4) return void (press('#train') && B.train++);
      press(`#modes [data-i="${m % 4}"]`);
      press('#maps button:last-child');
      if (press('#start')) B.battles++;
      return;
    }
    const l = canPress($$('#panel button, #wide')).filter(
      e => !/^#(start|train|invite|newgo|wide|lgo)$/.test(name(e)) && !(e.dataset.l && R() < 0.95) && !e.closest('#plist'),
    );
    /* the least pressed first */
    l.sort((a, c) => (B.did[name(a)] || 0) - (B.did[name(c)] || 0) + R() - 0.5);
    if (l.length) press(R() < 0.6 ? l[0] : any(l));
    if (R() < 0.1) {
      const v = any($$('.vol input').filter(seen));
      if (v) {
        v.value = (R() * 100) | 0;
        v.dispatchEvent(new Event('input', { bubbles: true }));
        v.dispatchEvent(new Event('change', { bubbles: true }));
      }
    }
  };
  const deckPlay = () => {
    const k = [seat, net && net.id, B.battles].join();
    if (!deckJob || deckJob.k !== k) deckJob = { k, clear: R() < 0.75, n: 0 };
    if (deckJob.n++ > 60) return void (press('#dgo') || bad('deck cannot be left'));
    if (deckJob.clear) {
      deckJob.clear = false;
      return void press('#dslots .red[data-del]');
    }
    const d = decks.d[seat][decks.on[seat]];
    if (d.length < 6) {
      const put2 = document.querySelector('#put');
      if (look != null && put2 && !put2.disabled && !put2.classList.contains('red')) return void press(put2);
      const l = canPress($$('#dgrid button')).sort(
        (a, c) => (B.guns[a.dataset.i]?.shots || 0) - (B.guns[c.dataset.i]?.shots || 0) + (R() - 0.5) * 0.9,
      );
      if (l[0]) return void press(l[0]);
    }
    if (R() < 0.3) return void press(any($$('#dpics button').filter(seen)) || '#dgo');
    if (R() < 0.7) press('#dgo');
  };
  const pauseWalk = () => {
    if (asking) return void press(R() < 0.93 ? '#pno' : '#pyes');
    const l = canPress($$('#pause button, #help'));
    const w = R();
    press(w < 0.5 ? '#presume' : any(l.filter(e => (e.id !== 'pexit' && e.id !== 'pagain') || R() < 0.12)) || '#presume');
  };
  const aim = () => {
    const t = S.T[S.turn],
      k = S.n + '/' + S.turn + '/' + (S.tr ? S.tr.left : '') + (net ? net.id : B.battles);
    if (k !== turnKey) {
      turnKey = k;
      settle();
      B.turns++;
      letGo();
      const own = t.deck.filter(q => t.ammo[q] > 0 && !(t.ice && q)).sort((a, c) => (B.guns[a]?.shots || 0) - (B.guns[c]?.shots || 0));
      plan2 = {
        gun: R() < 0.7 ? own[0] : any(own),
        drive: R() < 0.5 ? 2 + R() * 6 : 0,
        turnB: R() < 0.4 ? 1 + R() * 6 : 0,
        sleep: R() < 0.012,
        wild: R() < 0.08,
        foe: R() < 0.5,
        extra: R() < 0.06,
        t: Date.now(),
      };
      return;
    }
    const q = plan2;
    if (!q || (q.sleep && S.clk && (!S.tr || !S.tr.was))) return; // lets the clock run out
    if (q.foe) {
      q.foe = false;
      if (S.Q) {
        const l = marksLeft();
        if (l.length) pickMark(S.Q.indexOf(any(l)));
      } else if (crowd()) press('#s' + any(foes(S.turn)));
      return;
    }
    if (q.extra) {
      q.extra = false;
      return void press(R() < 0.5 ? '#snd' : any($$('.av')));
    }
    if (t.gun !== q.gun) {
      if (!press(`#guns [data-i="${q.gun}"]`)) q.gun = t.gun;
      return;
    }
    if (q.drive > 0) {
      if (!held2) {
        const e = $(R() < 0.5 ? 'goL' : 'goR');
        if (!seen(e)) return void (q.drive = 0);
        B.did['#' + e.id] = (B.did['#' + e.id] || 0) + 1;
        down((held2 = e));
      }
      if (--q.drive <= 0) letGo();
      return;
    }
    if (q.turnB > 0) {
      if (!held2) {
        const e = $(R() < 0.5 ? 'up' : 'dn');
        B.did['#' + e.id] = (B.did['#' + e.id] || 0) + 1;
        down((held2 = e));
      }
      if (--q.turnB <= 0) letGo();
      return;
    }
    if (S.Q && R() < 0.02) return void press('#thelp');
    const [l, r] = greenOf(),
      noGreen = !!zone[3],
      wall = $('pow').children[1].classList.contains('wait'),
      late = Date.now() - q.t > 14000;
    if ((noGreen || seek || wall) && !late) return;
    if (net && net.hold) return;
    if (!seen($('fire'))) return;
    const f = free($('fire'));
    if (f) return void bad('fire button ' + f);
    if (noGreen)
      (B.nogreen = B.nogreen || []).push(
        GUNS[t.gun].k +
          ' map' +
          S.map +
          ' a' +
          Math.round(t.a) +
          ' x' +
          Math.round(t.x) +
          ' to ' +
          Math.round(S.T[target(S.turn)]?.x) +
          ' zd' +
          Math.round(zd) +
          ' jam' +
          (t.jam | 0) +
          ' ice' +
          (t.ice | 0) +
          ' seek' +
          (seek ? seek.l.length + '/' + seek.to : 0) +
          ' lv' +
          t.lv[t.gun],
      );
    shot = {
      n: S.n,
      g: t.gun,
      lv: t.lv[t.gun],
      map: S.map,
      hp: hpOf(),
      foes: S.Q ? [] : foes(S.turn),
      hurt: {},
      green: !noGreen && !q.wild && !wall && !S.Q,
      mir: S.T.map(q => q.mir).join(''),
      why:
        (t.jam ? 'jam ' : '') +
        (t.fog ? 'fog ' : '') +
        Math.round(t.a) +
        '° to ' +
        Math.round(target(S.turn) >= 0 && !S.Q ? S.T[target(S.turn)].x - t.x : 0),
    };
    B.did['#fire'] = (B.did['#fire'] || 0) + 1;
    down($('fire'));
    const goal = q.wild ? R() * 0.9 + 0.05 : noGreen ? 0.6 : l + (r - l) * (0.15 + 0.7 * R()),
      T9 = performance.now(),
      by = shot;
    const h = setInterval(() => {
      if (S.phase === 'charge' && pow < goal && performance.now() - T9 < 6000) return;
      clearInterval(h);
      if (S.phase !== 'charge') {
        if (S.phase === 'aim') shot = null;
        return;
      }
      if (!q.wild && !noGreen && (pow > r || pow < l)) by.green = false;
      by.pre = [
        pow.toFixed(3),
        zone.map(z => (z.toFixed ? z.toFixed(3) : z)).join(' '),
        Math.round(zd),
        'pl' + Math.round(trial(S.turn, S.T[S.turn].a, zone[2], S.T[S.turn].gun)),
      ].join(' ');
      up($('fire'));
    }, 4);
  };
  const think = () => {
    if (B.off || S.phase === 'charge') return;
    const ask = $('ask');
    if (seen($('newgo'))) bad('update asked');
    if (S.phase !== 'aim' && S.phase !== 'charge' && S.phase !== 'roll' && R() < 0.3) letGo();
    if (!ask.hidden && R() < 0.2) return void press(R() < 0.8 ? '#askyes' : '#askno');
    if (soundOpen && S.phase !== 'menu')
      return void (R() < 0.4 ? press('#aclose') : press(any(canPress($$('#audio button')).filter(e => !e.dataset.l))));
    if (menuOpen) return void pauseWalk();
    if (S.phase === 'menu' || (dtry != null && dhome)) return void menuPlay();
    if (dtry != null && S.phase !== 'deck' && !$('deck').hidden) return void deckPlay();
    if (!$('deck').hidden) return void deckPlay();
    if (!$('guide').hidden) return void press(R() < 0.7 ? '#gok' : any($$('#ggrid button, #gdemo')));
    if (S.phase === 'lobby') return;
    if (S.phase === 'over') {
      shot = null;
      if (B.overAt !== S.phase + (net && net.id) + B.battles) {
        B.overAt = S.phase + (net && net.id) + B.battles;
        B.over = Date.now();
        B.ends = (B.ends || 0) + 1;
        if (!$('res').textContent) bad('no result text');
      }
      if (Date.now() - B.over < 3500) return;
      if (R() < 0.5) return void press(any($$('#again button').filter(seen)) || '#next');
      if (!online && R() < 0.4) return void press('#back');
      if (press('#next')) B.battles++;
      return;
    }
    if (!$('up2').hidden) {
      if (R() < 0.12) {
        const u = canPress($$('#upc button')).sort((a, c) => (B.ups[a.dataset.i] || 0) - (B.ups[c.dataset.i] || 0))[0];
        if (u) {
          B.ups[u.dataset.i] = (B.ups[u.dataset.i] || 0) + 1;
          press(u);
        }
      }
      return;
    }
    if (R() < 0.004) return void press('#snd');
    if (R() < 0.006) {
      const a = $('av' + (net ? net.me : 0));
      if (a) press(a);
    }
    if (!$('emos').hidden) press(any($$('#emos button')));
    if (S.phase === 'roll') {
      const k = S.n + '/' + (net ? net.id : B.battles);
      if (rollKey !== k) {
        rollKey = k;
        settle();
      }
      if (canRide() && !held2 && R() < 0.3) down((held2 = $(R() < 0.5 ? 'goL' : 'goR')));
      else if (R() < 0.2) letGo();
      else if (!held2 && R() < 0.15) press('#fire');
      return;
    }
    if (S.phase === 'aim' && mine()) return void aim();
    const g = guard();
    if (g >= 0 && R() < 0.02) {
      const e = $(R() < 0.5 ? 'gup' : 'gdn');
      if (seen(e)) {
        B.did['#' + e.id] = (B.did['#' + e.id] || 0) + 1;
        down((held2 = e));
      }
    }
    if (S.phase === 'fly' && B.flight !== S.n) {
      B.flight = S.n;
      B.guardOn = R() < 0.35;
    }
    if (g >= 0 && B.guardOn && S.phase === 'fly' && !airUsed && R() < 0.5) {
      const q = aimed(g);
      if (q.l) {
        S.A[g].ang = q.l.a; // a finger that drags the gun
        if (seen($('flak')) && !$('flak').disabled) {
          const f = free($('flak'));
          if (f) bad('laser button ' + f);
          B.did['#flak'] = (B.did['#flak'] || 0) + 1;
          down($('flak'));
          up($('flak'));
        }
      }
    }
  };
  setInterval(() => {
    try {
      think();
    } catch (e) {
      bad('robot: ' + (e.stack || e).slice(0, 250));
    }
  }, 130);
}

const ps = [];
const open = async i => {
  const p = await phone(b, U, i, {
    ws: port + 1000,
    speed: 1,
    fps: 24,
    flat: !(look3 === '3d' && i === 0),
    vp: look3 === '3d' && i === 0 ? { width: 640, height: 360 } : VP[(i + N) % 4],
  });
  p.setDefaultTimeout(45000);
  if (process.env.FONTS) {
    const D = process.env.FONTS + '/',
      free = { 'access-control-allow-origin': '*' };
    await p.context().unroute(/googleapis|gstatic/);
    await p.context().route(/googleapis|gstatic/, r => {
      const u = new URL(r.request().url()),
        css = u.pathname === '/css2';
      return r.fulfill({
        path: D + (css ? 'css' : u.pathname.split('/').pop()),
        contentType: css ? 'text/css' : 'font/woff2',
        headers: free,
      });
    });
    await p.reload();
  }
  await p.evaluate(
    ([l]) => {
      setLang(l);
      const W0 = WebSocket;
      window.lines = [];
      window.cut = false;
      window.WebSocket = class extends W0 {
        constructor(...a) {
          super(...(window.cut ? ['ws://localhost:1'] : a));
          lines.push(this);
        }
      };
    },
    [LG[(i + N) % 4]],
  );
  await p.evaluate(brain, { seedMenu: N > 1 ? 9 : 14, online: N > 1 });
  return p;
};
for (let i = 0; i < N; i++) ps.push(await open(i));
const info = p =>
  p.evaluate(() => ({
    ph: dtry != null ? 'menu2' : S.phase,
    id: net && net.id,
    n: S.n,
    turn: S.turn,
    hold: net && net.hold,
    room: net ? crew().length : 0,
    bugs: tbot.bugs.splice(0),
    /* before the first shot a phone may still wait for the other decks */
    h: S.T.every(t => t.armed) && [
      S.turn,
      S.T.map(t => t.hp),
      S.T.map((t, i) => (i === S.turn ? 0 : +t.x.toFixed(2))),
      S.A && S.A.map(a => a.hp + '/' + a.ammo),
      S.H && +S.H.reduce((a, b) => a + b, 0).toFixed(3),
      S.rs,
      S.T.map(t => t.lv.join('')),
    ],
    watch: !!(net && net.watch),
    out: net ? [...net.out] : [],
  }));
let playMs = 0,
  lastT = Date.now(),
  gather = 0,
  rooms = 0,
  seen = {},
  compared = 0,
  nextUpset = Date.now() + 40000,
  done = {},
  memo = Date.now(),
  roomBad = 0;
const mem = [];
while (left() > 0) {
  await new Promise(r => setTimeout(r, 300));
  let st;
  try {
    st = await Promise.all(ps.map(info));
  } catch (e) {
    await bug(ps[0], 0, 'page gone ' + e.message);
    break;
  }
  const now = Date.now();
  if (st.some(s => !['menu', 'menu2', 'lobby', 'over'].includes(s.ph))) playMs += now - lastT;
  lastT = now;
  for (let i = 0; i < N; i++) {
    for (const s of st[i].bugs) await bug(ps[i], i, s);
    for (const s of ps[i].errs.splice(0)) if (!/CLOSING or CLOSED|WebSocket connection to/.test(s)) await bug(ps[i], i, 'error ' + s);
    const s = st[i];
    if (N > 1 && s.ph === 'aim' && s.id && s.h && !s.watch) {
      const k = s.id + '/' + s.n,
        v = JSON.stringify(s.h);
      if (seen[k] && seen[k] !== v) await bug(ps[i], i, 'phones differ ' + k + ' ' + seen[k] + ' / ' + v);
      if (seen[k] && seen[k] !== v && bugs.size < 40) {
        const h = await Promise.all(ps.map(p => p.evaluate(() => past)));
        fs.writeFileSync(
          `${out}/differ-${s.n}-${i}.txt`,
          k + '\n' + seen[k] + '\n' + v + '\n' + h.map((l, j) => 'phone ' + j + '\n' + l.join('\n')).join('\n'),
        );
      } else if (seen[k]) compared++;
      seen[k] = v;
    }
  }
  if (now - memo > 60000) {
    memo = now;
    mem.push(
      await Promise.all(
        ps.map(p =>
          p.evaluate(() => [Math.round(performance.memory.usedJSHeapSize / 1e6), document.querySelectorAll('*').length, parts.length]),
        ),
      ),
    );
    seen = Object.fromEntries(Object.entries(seen).slice(-60));
    fs.writeFileSync(
      `${out}/live.json`,
      JSON.stringify({
        min: ((now - T0) / 60000).toFixed(1),
        play: (playMs / 60000).toFixed(1),
        rooms,
        bugs: [...bugs.values()],
        mem: mem.at(-1),
      }),
    );
  }
  if (N < 2) continue;
  /* bring everybody together again when somebody is back in the menu */
  const inMenu = st.map(s => s.ph === 'menu' || s.ph === 'menu2');
  if (inMenu.some(Boolean) && !gather) gather = now;
  if (gather && now - gather > 14000) {
    try {
      for (const p of ps)
        await p.evaluate(() => {
          tbot.off = true;
          menuOpen = soundOpen = false;
          asking = '';
          if (dtry != null) endTry();
          if (net) leave();
          tab = 'battle';
          view();
        });
      await ps[0].waitForTimeout(700);
      await ps[0].evaluate(() => botPress('#invite'));
      const link = await until(() => ps[0].evaluate(() => net && $('link').textContent), 6000);
      for (let i = 1; i < N; i++) await ps[i].evaluate(l => online(l.split('#')[1]), link);
      const ok = await until(() => ps[0].evaluate(n => crew().length === n, N), 20000);
      if (!ok) {
        roomBad++;
        await bug(
          ps[0],
          0,
          'room did not fill ' +
            JSON.stringify(await Promise.all(ps.map(p => p.evaluate(() => [S.phase, net && crew().length, $('net').textContent])))),
        );
      }
      for (const p of ps)
        await p.evaluate(() => {
          for (const q of ['#copy', '#lpub', '#lpub']) botPress(q);
          if (!$('wa').href.startsWith('https://wa.me') && !$('wa').href.startsWith('https://api.whatsapp'))
            tbot.bugs.push('whatsapp link ' + $('wa').href);
          if (Math.random() < 0.5 && botPress('#lppl')) botPress('#pback');
        });
      await ps[0].evaluate(k => {
        botPress(`#fmt [data-i="${k % 2}"]`);
        for (let j = 0; j < k % 5; j++) botPress('#lmap button:last-child');
        for (let j = 0; j < k % 3; j++) botPress('#lmv button:last-child');
      }, rooms);
      await ps[0].waitForTimeout(900);
      const go = await until(() => ps[0].evaluate(() => S.phase !== 'lobby' || (botPress('#lgo'), S.phase !== 'lobby')), 9000);
      if (!go && ok) await bug(ps[0], 0, 'battle did not start ' + (await ps[0].evaluate(() => $('net').textContent)));
      rooms++;
      for (const p of ps) await p.evaluate(() => ((tbot.off = false), tbot.battles++));
    } catch (e) {
      await bug(ps[0], 0, 'gather ' + e.message.slice(0, 200));
      for (const p of ps) await p.evaluate(() => (tbot.off = false)).catch(() => {});
    }
    gather = 0;
    continue;
  }
  if (!inMenu.some(Boolean)) gather = 0;
  if (+UPSET && now > nextUpset && st.every(s => s.id && !['menu', 'lobby', 'over'].includes(s.ph))) {
    nextUpset = now + UPSET * 1000 * (0.5 + Math.random());
    const p = ps[(Math.random() * N) | 0],
      w = ['nap', 'cut', 'hide', 'quit'][Math.random() < 0.12 ? 3 : (Math.random() * 3) | 0],
      ms = 1500 + Math.random() * 7000;
    done[w] = (done[w] || 0) + 1;
    p.evaluate(
      ([w, ms]) => {
        window.busy = Date.now() + ms + 12000;
        if (w === 'nap')
          setTimeout(() => {
            const t = Date.now();
            while (Date.now() - t < ms);
          });
        if (w === 'cut') {
          cut = true;
          for (const l of lines) l.close();
          lines.length = 0;
          setTimeout(() => (cut = false), ms);
        }
        if (w === 'hide') {
          Object.defineProperty(document, 'hidden', { value: true, configurable: true });
          document.dispatchEvent(new Event('visibilitychange'));
          setTimeout(() => {
            delete document.hidden;
            document.dispatchEvent(new Event('visibilitychange'));
          }, ms);
        }
        if (w === 'quit') net && netQuit();
      },
      [w, ms],
    ).catch(() => {});
  }
}
const all = await Promise.all(
  ps.map(p =>
    p.evaluate(() => ({ ...tbot, bugs: [], guns: Object.fromEntries(Object.entries(tbot.guns).map(([k, v]) => [GUNS[k].k, v])) })),
  ),
);
const G = {},
  ups = {},
  did = {},
  saw = {};
for (const a of all) {
  for (const k in a.guns) for (const f in a.guns[k]) (G[k] ??= {})[f] = (G[k][f] || 0) + a.guns[k][f];
  for (const k in a.ups) ups[k] = (ups[k] || 0) + a.ups[k];
  for (const k in a.did) did[k] = (did[k] || 0) + a.did[k];
  Object.assign(saw, a.saw);
}
const sum = {
  players: N,
  minutes: +MIN,
  playMinutes: +(playMs / 60000).toFixed(1),
  rooms,
  ends: all.map(a => a.ends || 0),
  train: all[0].train,
  turns: all.reduce((s, a) => s + a.turns, 0),
  compared,
  upset: done,
  guns: G,
  ups,
  never: Object.keys(saw).filter(k => !did[k]),
  missed: all.flatMap(a => a.missed || []),
  nogreen: all.flatMap(a => a.nogreen || []),
  slow: all.flatMap(a => a.slow || []),
  mem: [mem[0], mem[mem.length >> 1], mem.at(-1)],
  bugs: [...bugs.values()],
};
fs.writeFileSync(`${out}/result.json`, JSON.stringify(sum, null, 1));
console.log(JSON.stringify(sum).slice(0, 6000));
process.exit();
