/* ===== practice: no enemy, but targets on the other side. Twelve shots, every shell, points and a record =====
   S.Q: the targets, S.qi: the one the barrel is aiming at, S.tr: shots left, points, and the settings to go back to */
const TSHOTS = 12,
  /* points, size, height above the ground (or over the field), how far and how fast it moves */
  MK = {
    board: { p: 10, r: 34, h: 51, e: '🎯' },
    barrel: { p: 15, r: 28, h: 26, e: '🛢️' },
    cart: { p: 25, r: 32, h: 34, dx: 62, sp: 0.75, e: '🛒' },
    balloon: { p: 20, r: 34, air: [190, 300], dy: 26, sp: 0.9, e: '🎈' },
    drone: { p: 30, r: 32, air: [230, 340], dx: 125, sp: 0.8, e: '🛸' },
    star: { p: 50, r: 25, air: [360, 430], dx: 45, dy: 16, sp: 0.6, e: '⭐' },
  };
let markNr = 0,
  best9 = 0;
try {
  best9 = Math.max(0, localStorage.getItem('tanktrain') | 0);
} catch {}
/* where a target is at a moment of the battle clock */
function markPos(q, t) {
  const m = MK[q.k],
    w = Math.sin(t * m.sp + q.ph),
    x = m.dx ? q.x + w * m.dx : q.x;
  return { x, y: m.air ? q.y + (m.dy ? Math.sin(t * m.sp * 1.7 + q.ph) * m.dy : 0) : gy(x) + m.h };
}
const marksLeft = () => S.Q.filter(q => q.hp > 0),
  moving = q => !!(q && (MK[q.k].dx || MK[q.k].dy));
/* a shell touches a target */
function markHit(s) {
  for (let i = 0; i < S.Q.length; i++) {
    const q = S.Q[i];
    if (!(q.hp > 0)) continue;
    const m = markPos(q, s.tm);
    if ((s.x - m.x) ** 2 + (s.y - m.y) ** 2 < (MK[q.k].r + 5) ** 2) return 'mark' + i;
  }
}
/* how close this shot comes to the chosen target */
function markTrial(s, gi, kv) {
  let r;
  while (!(r = advance(s)))
    if (kv && s.top) {
      s.vx += kv;
      kv = 0;
    }
  const q = S.Q[S.qi];
  if (!q || r === 'tank0') return 9999;
  if (r === 'mark' + S.qi) return 0;
  const m = markPos(q, s.tm);
  if (gi === 12 && r !== 'out' && !MK[q.k].air && Math.abs(s.x - m.x) < 130) return Math.abs(s.x - m.x) * 0.3;
  return Math.max(1, Math.hypot(s.x - m.x, s.y - m.y));
}
function newMark(k) {
  const m = MK[k],
    lo = W / 2 + 10 + (m.dx || 0),
    hi = W + 290 - (m.dx || 0);
  let x = 0,
    room = -1;
  /* the freest of a few places */
  for (let i = 0; i < 14; i++) {
    const u = rnd(lo, hi),
      d = Math.min(300, ...marksLeft().map(q => Math.abs(q.x - u) + (!MK[q.k].air === !m.air ? 0 : 110)));
    if (d > room) [x, room] = [u, d];
  }
  const y = m.air ? Math.max(rnd(...m.air), Math.max(gy(x - (m.dx || 0)), gy(x), gy(x + (m.dx || 0))) + 70) : 0;
  return { id: ++markNr, k, x: +x.toFixed(1), y: +y.toFixed(1), ph: +rnd(0, 6.28).toFixed(2), hp: 1, up: 0 };
}
/* the targets of one round. What is hit is gone for good; when all are gone the round is won */
const FIELD = ['board', 'barrel', 'cart', 'balloon', 'drone', 'star', 'board', 'cart'],
  SPARE = 10; // points for every shot that is left then
function pickMark(i) {
  if (!S.Q[i] || !(S.Q[i].hp > 0)) return;
  S.qi = i;
  seek = null;
  zkey = '';
}
function trainStart() {
  const was = S.tr ? S.tr.was : { mode: S.mode, clk: S.clk, mv: S.mv },
    help = S.tr ? S.tr.help : true;
  endTry();
  Object.assign(S, { mode: 0, clk: false, mv: 3, R: [{ ...DUEL()[0], ch: decks.ch[0] }], turn: 0, raid: 0, rush: false, pt: 0, wins: [0] });
  S.wind = S.map === 5 ? 0 : Math.round(rnd(-6, 6)) * 3;
  demo = menuOpen = soundOpen = false;
  shells = [];
  parts = [];
  texts = [];
  lastTrail = [];
  exl = [];
  beamL = 0;
  plane = null;
  held = 0;
  pow = 0;
  bot = null;
  land();
  S.C = []; // nothing in the way
  const t = S.T[0];
  arm(0, [], decks.ch[0]);
  t.deck = GUNS.map((_, i) => i);
  t.ammo = GUNS.map(() => 99);
  S.tr = { left: TSHOTS, pts: 0, sum: 0, hits: 0, combo: 0, help, was };
  S.Q = FIELD.reduce((l, k) => {
    S.Q = l;
    return [...l, newMark(k)];
  }, []);
  pickMark(0);
  sfx.go();
  trainTurn();
}
function trainTurn() {
  S.turn = 0;
  turn(true);
  say(S.n ? 'Shots left: ' + S.tr.left : 'Tap a target to aim at it', S.n ? 1.2 : 2.2);
}
/* back to the settings of a normal battle */
function trainStop() {
  if (!S.Q) return;
  Object.assign(S, S.tr.was);
  S.R = DUEL();
  S.wins = [0, 0];
  S.Q = S.tr = null;
  $('over').classList.remove('trn');
}
/* one shell has gone off: which targets does it take along? */
function markBlast(s, hit, r) {
  const todo = [];
  S.Q.forEach((q, i) => {
    if (!(q.hp > 0)) return;
    const m = markPos(q, s.tm),
      full = hit === 'mark' + i;
    if (full || Math.hypot(s.x - m.x, s.y - m.y) < r * 0.85 + MK[q.k].r * 0.5)
      todo.push([q, m, full ? 1 : 0.5, full ? 'Bullseye!' : 'Near hit']);
  });
  while (todo.length) {
    const [q, m, part, why] = todo.shift();
    if (!(q.hp > 0)) continue;
    q.hp = 0;
    const T = S.tr,
      pts = Math.round(MK[q.k].p * part) * (T.help ? 1 : 2) + 5 * T.combo;
    T.combo++;
    T.hits++;
    T.pts += pts;
    toSum(T, pts, m.x, m.y + 60 + 75 * (T.combo - 1));
    hitNow = true;
    texts.push({
      i: 99,
      x: m.x,
      y: m.y - 40 + 75 * (T.combo - 1),
      d: pts,
      plus: 1,
      up: 0,
      l: 2.4,
      why: T.combo > 1 ? 'Combo ×' + T.combo : why,
    });
    for (let k = 0; k < 26; k++)
      parts.push({
        x: m.x,
        y: m.y,
        vx: rnd(-170, 170),
        vy: rnd(20, 240),
        r: rnd(2, 5),
        c: ['#ff5a4d', '#ffd23f', '#38c8ff', '#7bea5f', '#fff'][k % 5],
        l: rnd(0.8, 1.6),
        m: 1.6,
        h: 1,
      });
    rings.push({ x: m.x, y: m.y, r: 60, l: 1 });
    T.combo > 1 ? sfx.face(1, 0) : sfx.add();
    /* a barrel takes its neighbours along */
    if (q.k === 'barrel') {
      burst(m.x, m.y, 105, '#ff9a1f', 1);
      sfx.boom(100);
      for (const o of S.Q) {
        const n = markPos(o, s.tm);
        if (o.hp > 0 && Math.hypot(n.x - m.x, n.y - m.y) < 150) todo.push([o, n, 1, 'Chain reaction!']);
      }
    }
  }
  hud();
}
/* the points stay over the hit for a moment, then fly up into the sum */
function toSum(T, pts, x, y) {
  setTimeout(() => {
    if (S.tr !== T) return;
    const add = () => {
      if (S.tr !== T) return;
      T.sum += pts;
      hud();
      $('tsum')?.animate([{ scale: 1 }, { scale: 1.7 }, { scale: 1 }], 380);
      sfx.click();
    };
    const to = $('tsum')?.getBoundingClientRect();
    if (!to || S.phase === 'over' || $('hud').hidden) {
      add();
      return;
    }
    const b = cv.getBoundingClientRect(),
      [u, v] = G ? G.project(x, y) : [ox + x * k, ch - y * k],
      e = document.createElement('div'),
      put = (x, y, z) => ({ transform: `translate(${x}px,${y}px) translate(-50%,-50%) scale(${z})` });
    e.className = 'topts';
    e.textContent = '+' + fa(pts);
    document.body.append(e);
    e.animate(
      [put(clamp(b.left + u, 30, innerWidth - 30), Math.max(60, b.top + v), 1), put(to.left + to.width / 2, to.top + to.height / 2, 0.55)],
      {
        duration: 480,
        easing: 'ease-in',
        fill: 'both',
      },
    ).onfinish = () => {
      e.remove();
      add();
    };
  }, 950);
}
function trainNext() {
  const T = S.tr,
    t = S.T[0],
    old = S.Q[S.qi];
  T.left--;
  T.combo = 0;
  t.hp = t.max;
  t.net = t.jam = t.ice = t.fog = t.burn = 0;
  S.F = S.F.filter(f => --f.n > 0);
  S.n++;
  S.Q = marksLeft();
  if (T.left <= 0 || !S.Q.length) {
    trainOver();
    return;
  }
  const i = S.Q.indexOf(old);
  pickMark(i >= 0 ? i : 0);
  if (S.map !== 5) S.wind = clamp(S.wind + Math.round(rnd(-2, 2)) * 3, -24, 24);
  trainTurn();
}
function trainOver() {
  const T = S.tr,
    all = !marksLeft().length;
  if (all) T.pts += SPARE * T.left;
  const record = T.pts > best9;
  if (record) {
    best9 = T.pts;
    try {
      localStorage.setItem('tanktrain', best9);
    } catch {}
  }
  S.phase = 'over';
  $('res').textContent = (all ? 'All targets hit! ' : '') + 'Score: ' + T.pts;
  $('tally').textContent =
    (record ? 'New record!' : 'Record: ' + best9) +
    (all ? ' · Shots left over: +' + SPARE * T.left : ' · Targets hit: ' + T.hits + ' / ' + FIELD.length);
  say('', 0);
  view();
  $('over').classList.add('trn');
  ending(0);
}
/* the card on the right: points, shots left, and the green on or off */
function trainCard() {
  const e = $('trs');
  if (!e) return;
  const T = S.tr;
  e.innerHTML = `<div><small>Points</small><b id="tsum">${fa(S.phase === 'over' ? T.pts : T.sum)}</b></div><div><small>Targets</small><b>${fa(marksLeft().length)}</b></div><div><small>Shots</small><b>${fa(T.left)}</b></div><button type="button" id="thelp" aria-pressed="${T.help}">${T.help ? 'Green on' : 'Green off ×2'}</button>`;
  $('thelp').onclick = () => {
    if (!mine()) return;
    T.help = !T.help;
    sfx.click();
    zShown = '';
    view();
  };
}
$('train').onclick = () => {
  trainStart();
};
/* for the drawing: where everything is now */
const marksNow = () =>
  S.Q && !['menu', 'over'].includes(S.phase)
    ? S.Q.filter(q => q.hp > 0).map(q => ({
        id: q.id,
        k: q.k,
        ...markPos(q, S.pt || 0),
        r: MK[q.k].r,
        sel: q === S.Q[S.qi] && ['aim', 'charge'].includes(S.phase),
      }))
    : [];
/* over the picture: only a ring round the chosen target. P: field to screen, z: scale */
function markTags(P, z, flat2) {
  for (const m of marksNow()) {
    const [u, v] = P(m.x, m.y),
      R = (m.r + 9) * z;
    c.textAlign = 'center';
    c.lineJoin = 'round';
    if (flat2) {
      c.font = 2 * m.r * z + 'px sans-serif';
      c.fillStyle = '#fff';
      c.fillText(MK[m.k].e, u, v + m.r * 0.7 * z);
    }
    if (!m.sel) continue;
    const Q = Math.max(15, R) + Math.sin(clock * 6) * 2;
    for (const [col, w] of [
      ['#0b1f45', 6],
      ['#ffd23f', 3],
    ]) {
      c.strokeStyle = col;
      c.lineWidth = w;
      for (let q = 0; q < 4; q++) {
        c.beginPath();
        c.arc(u, v, Q, (q * Math.PI) / 2 + 0.35, ((q + 1) * Math.PI) / 2 - 0.35);
        c.stroke();
      }
    }
  }
}
