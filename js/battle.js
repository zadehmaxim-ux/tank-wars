const $ = i => document.getElementById(i),
  cv = $('cv'),
  c = cv.getContext('2d');
const fa = n => String(n),
  rnd = (a, b) => a + Math.random() * (b - a),
  clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const lrand = () => {
    let t = (S.rs = (S.rs + 0x6d2b79f5) | 0);
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  },
  lr = (a, b) => a + lrand() * (b - a);
const calm = matchMedia('(prefers-reduced-motion:reduce)').matches;

/* ===== the new rules (deck points, shells against air defences, four kinds of tank): only on with ?neu until they are decided ===== */
const COST = [0, 1, 3, 1, 2, 2, 1, 2, 1, 2, 2, 3, 3, 2, 2], // points of each shell
  POINTS = 11, // a deck may cost this much
  RULE = { first: 0.5 }, // whoever begins has the better chances, so the very first shot of a battle does less
  AIRX = { 2: 0.5, 12: 0.5, 7: 2, 4: 1.4 }, // damage to an air defence compared with a tank
  /* the shield in front of the shield tank: what gets through, and how hard each shell hits the shield itself */
  WEAK = [0, 1, 3, 6, 8],
  THRU = g => (g === 2 || g === 12 ? 1 : WEAK.includes(g) ? 0.5 : 0.75),
  BREAK = { 7: 2.5, 2: 1.5 },
  /* hp, fuel: compared with the normal tank; gd: life of the shield; x: shells that do more or less */
  TANKS = [
    { k: 'All-rounder', hp: 1, fuel: 1, gd: 0, x: {}, t: 'No weakness, no special strength' },
    { k: 'Shield tank', hp: 1, fuel: 0.5, gd: 35, x: {}, t: 'A shield in front weakens light shells until it breaks. Drives slowly' },
    {
      k: 'Armoured tank',
      hp: 1.1,
      fuel: 0.8,
      gd: 0,
      x: { 0: 0.7, 1: 0.7, 8: 0.7, 3: 0.8, 6: 0.8, 5: 1.25, 10: 1.25, 11: 1.25 },
      t: 'Light shells do less. Fire and lasers do more',
    },
    {
      k: 'Scout tank',
      hp: 1,
      fuel: 1.6,
      gd: 0,
      x: { 13: 1.25, 9: 1.25, 3: 1.25 },
      t: 'Drives far. Nets, seekers and triples do more',
    },
  ],
  priceOf = l => l.reduce((n, g) => n + COST[g], 0),
  fuelOf = t => FUEL * (NEU ? TANKS[t.tk | 0].fuel : 1),
  airOf = (g, d) => (NEU && !S.raid ? Math.max(1, Math.round(d * (AIRX[g] ?? 1))) : d);
/* cards from the front until the points are used up */
function trimDeck(l) {
  let n = 0;
  return NEU ? l.filter(g => (n + COST[g] <= POINTS ? ((n += COST[g]), true) : false)) : l;
}
/* what the kind of tank makes of a hit. by: x of the shooter, x: where the shell went off */
function versus(t, g, d, x, by, real) {
  if (!NEU || S.raid) return d;
  let f = (TANKS[t.tk | 0].x[g] ?? 1) * (S.n ? 1 : RULE.first);
  if (t.gd > 0 && (x - t.x) * Math.sign(by - t.x) > -8) {
    f *= THRU(g);
    if (real) {
      t.gd = Math.max(0, Math.round(t.gd - d * (BREAK[g] || 1)));
      hitNow = true;
      rings.push({ x: t.x + Math.sign(by - t.x) * 50, y: t.y + 24, r: t.gd ? 40 : 90, l: 1, b: !!G });
      effect({ k: 'clang', x: t.x + Math.sign(by - t.x) * 56, y: t.y + 28, n: t.gd ? 26 : 60 });
      sfx.metal();
      if (!t.gd) say('Shield broken!', 1.4);
    }
  }
  return Math.max(1, Math.round(d * f));
}

/* ===== numbers you can tune ===== */
const W = 860,
  EXT = 1600,
  STEP = 2,
  DT = 1 / 120,
  VMAX = 560,
  CHARGE = 2.6,
  TIME = [30, 20],
  FASTER = 6,
  WALL = 3; // TIME: seconds per shot at first and in the second half: after FASTER shots, or once a tank is down to half its health, WALL: how much harder shells hit cover than tanks
let lastSec = 0,
  rushT = 0;
const half = () => (S.T.length > 2 ? S.n >= (FASTER * S.T.length) / 2 : S.n >= FASTER || S.T.some(t => t.hp <= 50)),
  secs = () => TIME[half() ? 1 : 0];
// v: speed, d: direct-hit damage, r: blast radius, wind: how much wind pushes it, n: ammo (99 = endless)
const GUNS = [
  { k: 'Standard', v: 1, d: 15, r: 58, wind: 1, n: 99, col: '#f4e3b0', t: 'All-rounder that never runs out' },
  {
    k: 'Swift',
    tempo: 3.2,
    v: 1.3,
    d: 20,
    r: 36,
    wind: 0.35,
    n: 6,
    col: '#7fe3ff',
    t: 'Lightning fast. A direct hit freezes the enemy: only the standard shell on its next turn',
  },
  {
    k: 'Heavy',
    v: 0.95,
    d: 38,
    r: 92,
    wind: 0.7,
    n: 4,
    col: '#ff6a4d',
    t: 'Strongest hit, big blast. A direct hit covers the enemy in dust: its green is only half as wide next turn',
  },
  { k: 'Triple', v: 1, d: 12, r: 42, wind: 1, n: 4, col: '#ffd23f', t: 'Splits into three at the top of its flight' },
  { k: 'Driller', v: 1.05, d: 25, r: 56, wind: 0.8, n: 4, col: '#c9a2ff', t: 'Digs through the hill and comes out the other side' },
  {
    k: 'Inferno',
    v: 1,
    d: 28,
    r: 50,
    wind: 1,
    n: 4,
    col: '#ff9a1f',
    t: 'Sets the ground on fire. A direct hit also sets the tank on fire: 5 damage on each of its next 2 turns',
  },
  { k: 'Bouncer', v: 1, d: 22, r: 52, wind: 0.9, n: 4, col: '#8ff06a', t: 'Bounces twice, then explodes' },
  { k: 'Breaker', v: 1.1, d: 25, r: 44, wind: 0.6, n: 4, col: '#d7dbe0', t: 'Smashes walls, sandbags and sky plates and keeps going' },
  { k: 'Burst', v: 1, d: 10, r: 30, wind: 1, n: 4, col: '#ff8fc0', t: 'Four small shells at once' },
  { k: 'Seeker', v: 1, d: 25, r: 44, wind: 0.3, n: 3, col: '#5aa2ff', t: 'Curves toward the enemy after its highest point' },
  {
    k: 'Laser',
    v: 1,
    d: 21,
    r: 18,
    wind: 0,
    n: 4,
    laser: 1,
    tempo: 8,
    col: '#ff2bd6',
    t: 'Instant beam. A mirror high in the sky sends it down on the enemy. Shocks the enemy: no laser defence against the next shot',
  },
  {
    k: 'Megaray',
    v: 1,
    d: 27,
    r: 22,
    wind: 0,
    n: 3,
    laser: 2,
    tempo: 8,
    col: '#19f0ff',
    t: 'Beam that cuts through hills and walls. Shocks the enemy: no laser defence against the next shot',
  },
  {
    k: 'Bomber',
    v: 1,
    d: 10,
    r: 36,
    wind: 1,
    n: 2,
    col: '#ffe45c',
    t: 'Land it near the enemy and a plane drops four bombs. Smashes sky plates',
  },
  { k: 'Net', v: 1, d: 12, r: 52, wind: 0.8, n: 2, col: '#9dffb0', t: 'Traps the enemy: it cannot move for two rounds' },
  { k: 'Shaker', v: 1, d: 15, r: 56, wind: 0.8, n: 3, col: '#b48cff', t: 'The enemy barrel shakes: no green for its next 2 shots' },
];
/* found with thousands of battles of two robots: with these every shell and every kind of tank wins about equally often */
if (NEU) (Object.assign(GUNS[2], { d: 30, n: 3 }), (GUNS[4].d = 29), (GUNS[12].d = 8));
const MAPS = [
  {
    k: 'Frontline',
    aim: ['#15110d', '#fff3d6'],
    g: 240,
    sky: ['#58b4dc', '#ffe9b4'],
    sun: ['#ffe9b8', 0.72, 0.3, 30],
    far: ['#c8bf7c', '#a29a58'],
    soil: ['#94633a', '#5b3819'],
    top: '#a5b84e',
    hill: [50, 100],
    shape: 'dune',
    deco: 'front',
  },
  {
    k: 'Ruined City',
    aim: ['#d4ff1f', '#14180a'],
    g: 240,
    sky: ['#5b6f93', '#f2a98a'],
    sun: ['#ffdcb0', 0.25, 0.32, 34],
    far: ['#a5869a', '#6b5d78'],
    soil: ['#5c5a62', '#33323a'],
    top: '#8f8c92',
    hill: [50, 95],
    shape: 'dune',
    deco: 'city',
  },
  {
    k: 'Desert',
    aim: ['#15110d', '#fff3d6'],
    g: 240,
    sky: ['#f08a4b', '#ffe2a8'],
    sun: ['#fff3c9', 0.74, 0.3, 34],
    far: ['#e9a066', '#d47f49'],
    soil: ['#b95a2c', '#7d3519'],
    top: '#f5b266',
    hill: [90, 150],
    shape: 'dune',
    deco: 'cactus',
  },
  {
    k: 'Snow Peak',
    aim: ['#e8002a', '#ffffff'],
    g: 240,
    sky: ['#4d9fdb', '#e3f4fc'],
    sun: ['#ffffff', 0.2, 0.28, 26],
    far: ['#b3d3e8', '#8db4d1'],
    soil: ['#5d7b98', '#33495f'],
    top: '#ffffff',
    hill: [150, 210],
    shape: 'peak',
    deco: 'pine',
  },
  {
    k: 'Green Valley',
    aim: ['#e8002a', '#ffffff'],
    g: 240,
    sky: ['#3fa9d6', '#fdf1c2'],
    sun: ['#fff6b8', 0.8, 0.25, 30],
    far: ['#9ccf9a', '#6fb06f'],
    soil: ['#83552f', '#4b2e19'],
    top: '#5fae3a',
    hill: [80, 130],
    shape: 'dune',
    deco: 'tree',
  },
  {
    k: 'Moon',
    aim: ['#d4ff1f', '#14180a'],
    g: 120,
    sky: ['#090d26', '#34306b'],
    sun: ['#6db8f2', 0.24, 0.3, 38],
    far: ['#55557f', '#6f7098'],
    soil: ['#8d90a8', '#515470'],
    top: '#d6d9e6',
    hill: [90, 150],
    shape: 'peak',
    deco: '',
  },
];
/* the 3D look; without it (no WebGL) the flat drawing below is used */
let G = null,
  landId = 0,
  seenLand = -1;
const moodNow = ['normal', 'normal', 'normal', 'normal'];
try {
  if (window.THREE && window.makeScene) G = makeScene($('gl'), { W, MAPS, GUNS });
} catch (e) {
  G = null;
  console.warn('no 3D', e);
}
if (!G) {
  $('gl').remove();
  document.body.classList.add('flat');
}
MAPS[0].aim = ['#e8002a', '#ffffff'];
const MODES = [
    ['Easy', 0.12],
    ['Medium', 0.06],
    ['Hard', 0.022],
    ['2 Players', 0],
  ],
  MOVES = ['Every 2 shots', 'Every 4 shots', 'Every 10 sec', 'Drive yourself'];

/* ===== state ===== */
/* who takes part. R holds one entry per player in turn order: side 0 = left, 1 = right; ord 0 = the outer place of that side.
   In a duel and in a free-for-all everyone is a team of one. */
const DUEL = () => [
  { team: 0, side: 0, ord: 0, col: 0, max: 100 },
  { team: 1, side: 1, ord: 0, col: 1, max: 100 },
];
let S = {
  R: DUEL(),
  clk: true,
  rs: (Math.random() * 4294967296) | 0,
  phase: 'menu',
  mode: 0,
  map: 0,
  mv: 3,
  n: 0,
  left: 10,
  B: [],
  F: [],
  C: [],
  P: [[], []],
  def: -1,
  lt: [],
  A: null,
  pt: 0,
  raid: 0,
  wins: [0, 0],
  turn: 0,
  first: 0,
  wind: 0,
  H: [],
  T: [],
};
try {
  const o = JSON.parse(localStorage.getItem('tanks') || '{}');
  S.mode = clamp(o.mode | 0, 0, 3);
  S.map = clamp(o.map | 0, 0, 5);
  S.mv = o.v === 2 ? clamp(o.mv | 0, 0, 3) : 3;
  S.clk = o.clk ?? S.mode !== 3;
} catch {}
let shells = [],
  parts = [],
  texts = [],
  rings = [],
  trail = [],
  lastTrail = [],
  pow = 0,
  wait = 0,
  shake = 0,
  held = 0,
  ai = null,
  clock = 0,
  seed = 1;
let net = null,
  room = null,
  demo = false,
  keep = '',
  gsel = 0,
  gplan = null,
  exl = [],
  H0 = null,
  beamL = 0,
  beamCol = '#fff',
  plane = null;
const M = () => MAPS[S.map],
  vmax = () => VMAX * Math.sqrt(M().g / 240) * (S.T.length > 2 ? 1.44 : 1.3),
  two = () => S.mode === 3;
const crowd = () => S.T.length > 2,
  sideDir = i => (S.T[i].side ? -1 : 1);
const ally = (i, j) => i === j || (!!S.T[i] && !!S.T[j] && S.T[i].team === S.T[j].team);
const foes = i => S.T.map((_, j) => j).filter(j => !ally(i, j) && S.T[j].hp > 0);
const nearest = (list, x) => list.reduce((b, j) => (b < 0 || Math.abs(S.T[j].x - x) < Math.abs(S.T[b].x - x) ? j : b), -1);
/* the enemy player i is aiming at; if that one is gone, the nearest one in front */
function target(i) {
  const t = S.T[i],
    f = foes(i);
  if (f.includes(t.tg)) return t.tg;
  if (!f.length) return S.T.findIndex((_, j) => !ally(i, j));
  return (t.tg = nearest(f, t.x));
}
function face2(i, j) {
  const t = S.T[i];
  t.tg = j;
  t.dir = S.T[j].x < t.x ? -1 : 1;
}
/* the one who answers a hit on player i with a face of joy */
const rival = i => (crowd() ? (S.turn !== i && !ally(S.turn, i) ? S.turn : -1) : 1 - i);
const teamsLeft = () => new Set(S.T.filter(t => t.hp > 0).map(t => t.team)).size;
/* turns: teams alternate, inside a team the living take turns. One against two therefore shoots every second time */
function nextTurn() {
  const n = S.T.length,
    own = S.T[S.turn].team;
  S.lt[own] = S.turn;
  let teams = new Set(S.T.map(t => t.team)).size;
  for (let d = 1; d <= teams; d++) {
    const tm = (own + d) % teams,
      from = S.lt[tm] ?? -1;
    for (let j = 1; j <= n; j++) {
      const i = ((from < 0 ? -1 : from) + j + n) % n;
      if (S.T[i].team === tm && S.T[i].hp > 0) return i;
    }
  }
  return S.turn;
}
const name = i => (net ? (i === net.me ? 'You' : S.T[i].nm || 'Friend') : two() ? (i ? 'Player 2' : 'Player 1') : i ? 'Enemy' : 'You');
let pad = 0; // how many pixels the controls cover at the bottom

/* ===== ground ===== */
const gy = x => {
  const f = clamp((x + EXT) / STEP, 0, S.H.length - 2),
    i = f | 0;
  return S.H[i] + (S.H[i + 1] - S.H[i]) * (f - i);
};
const shape = f => {
  S.H = S.H.map((y, i) => f(y, i * STEP - EXT));
};
const flat = (p, r) => {
  const lv = gy(p);
  shape((y, x) => {
    const d = Math.abs(x - p);
    return d < r ? lv : d < r + 22 ? lv + ((y - lv) * (d - r)) / 22 : y;
  });
};
/* 3 or 4 players: a longer battlefield. Everyone gets a zone of their own, at its own height, with a hill between neighbours */
const FAR = 240, // how much further out both sides of a duel stand
  POST = 62 + FAR + 110; // the air defence of a duel stands at the very end of each side, this far outside the middle part
const HOME = 240; // and with more players this far from the middle of the own zone
const ZONE = 620,
  zoneX = z => W / 2 + (z - (S.R.length - 1) / 2) * ZONE;
function landMany() {
  const m = M(),
    n = S.R.length,
    a = lr(0, 9),
    b = lr(0, 9),
    lv = S.R.map(() => lr(70, 170)),
    left = zoneX(0) - ZONE / 2,
    right = zoneX(n - 1) + ZONE / 2,
    tops = [];
  for (let i = 0; i <= n; i++) {
    const end = i === 0 || i === n,
      x = left + i * ZONE + (end ? (i ? 45 : -45) : lr(-24, 24)),
      h = lr(...m.hill) * HILL[S.mode] * (end ? 0.6 : lr(0.8, 1.2));
    tops.push([x, h, lr(34, 44)]);
    if (!end) tops.push([x + (lrand() < 0.5 ? -1 : 1) * lr(28, 38), h * lr(0.2, 0.5), 22]);
  }
  seed = lrand() * 99;
  S.H = [];
  for (let x = -EXT; x <= W + EXT; x += STEP) {
    let y = lv[0];
    for (let i = 1; i < n; i++) y += (lv[i] - lv[i - 1]) / (1 + Math.exp(-(x - left - i * ZONE) / 32));
    y += Math.sin(x * 0.021 + a) * 9 + Math.sin(x * 0.047 + b) * 5;
    for (const [c, h, w] of tops) {
      const u = (x - c) / w;
      if (m.shape === 'peak') y += h * Math.max(0, 1 - Math.abs(u) / 1.75) ** 1.25 + (Math.abs(u) < 1.6 ? Math.sin(x * 0.16 + a) * 3 : 0);
      else y += h * Math.exp(-(u * u));
    }
    if (x < left) y += (left - x) * 0.12;
    if (x > right) y += (x - right) * 0.12;
    S.H.push(y);
  }
  /* nobody leaves the own zone, and the own air defence closes it at the back */
  S.lim = S.R.map(r => {
    const c = zoneX(r.z),
      back = HOME - 80,
      front = r.z === (r.side ? 0 : n - 1) ? 280 : 248;
    return r.side ? [c - front, c + back] : [c - back, c + front];
  });
  S.P = S.R.map(r => {
    const d = r.side ? -1 : 1,
      c = zoneX(r.z);
    flat(c - d * HOME, 48);
    return [-50, 32, 114].map(v => {
      const p = c + d * v;
      flat(p, 32);
      return p;
    });
  });
  // something to hide behind at the foot of the hill, and sandbags on some of the tops
  S.R.forEach((r, i) => {
    const x = zoneX(r.z) + (r.side ? -1 : 1) * 172;
    if (lrand() < 0.75)
      S.B.push(lrand() < 0.5 ? { x, w: 15, h: lr(52, 68), hp: 75, m: 75, k: 'wall' } : { x, w: 30, h: 31, hp: 55, m: 55, k: 'sand' });
    if (i && lrand() < 0.6) S.B.push({ x: left + i * ZONE, w: 30, h: 26, hp: 45, m: 45, k: 'sand' });
  });
}
function landDuel() {
  const m = M(),
    h = lr(...m.hill) * HILL[S.mode],
    cx = W / 2 + lr(-60, 60),
    wd = lr(42, 56),
    a = lr(0, 9),
    b = lr(0, 9),
    L = lr(80, 160),
    R = lr(80, 160),
    o2 = (lrand() < 0.5 ? -1 : 1) * lr(38, 50),
    k2 = lr(0.1, 0.4),
    kinds = ['sand', 'wall', 'trench', 'mound'];
  seed = lrand() * 99;
  S.H = [];
  for (let x = -EXT; x <= W + EXT; x += STEP) {
    let y = L + (R - L) * (1 / (1 + Math.exp(-(x - W / 2) / 70)));
    y += Math.sin(x * 0.021 + a) * 13 + Math.sin(x * 0.047 + b) * 6;
    const u = (x - cx) / wd;
    if (m.shape === 'peak') y += h * Math.max(0, 1 - Math.abs(u) / 1.75) ** 1.25 + (Math.abs(u) < 1.6 ? Math.sin(x * 0.16 + a) * 5 : 0);
    else y += h * Math.exp(-(u * u));
    if (x < -POST) y += (-POST - x) * 0.12;
    if (x > W + POST) y += (x - W - POST) * 0.12;
    y += h * k2 * Math.exp(-(((x - cx - o2) / (wd * 0.55)) ** 2)); // a second, smaller top beside the first
    S.H.push(y);
  }

  // six battle positions, three per side, each with its own cover facing the enemy
  S.P = [0, 1].map(i =>
    [75 - FAR, 205 - FAR, 335 - FAR].map(v => {
      const q = v + lr(-9, 9);
      return i ? W - q : q;
    }),
  );
  [...S.P.flat(), -POST, W + POST].forEach(p => {
    const lv = gy(p);
    shape((y, x) => {
      const d = Math.abs(x - p);
      const z = p === -POST || p === W + POST ? 14 : 0;
      return d < 34 + z ? lv : d < 56 + z ? lv + ((y - lv) * (d - 34 - z)) / 22 : y;
    });
  });
  S.P.forEach((ps, i) => {
    const dir = i ? -1 : 1,
      ks = kinds
        .map(q => [lrand(), q])
        .sort((a, b) => a[0] - b[0])
        .map(q => q[1]);
    ps.forEach((p, j) => {
      const q = p + dir * 54,
        kd = ks[j];
      if (kd === 'trench') {
        shape((y, x) => {
          const d = Math.abs(x - p);
          return y - 28 * clamp((50 - d) / 13, 0, 1);
        });
        S.B.push({ x: p + dir * 56, w: 26, h: 17, hp: 40, m: 40, k: 'sand' });
      } else if (kd === 'mound') shape((y, x) => y + 50 * Math.exp(-(((x - q) / 15) ** 2)));
      else
        S.B.push(
          kd === 'wall' ? { x: q, w: 15, h: lr(52, 68), hp: 75, m: 75, k: 'wall' } : { x: q, w: 30, h: 31, hp: 55, m: 55, k: 'sand' },
        );
    });
  });
  S.lim = [
    [-62 - FAR, W / 2 - 150],
    [W / 2 + 150, W + 62 + FAR],
  ]; // nobody gets across the middle
}
function land() {
  landId++;
  S.B = [];
  S.F = [];
  S.n = 0;
  S.left = 10;
  if (S.R.length > 2) landMany();
  else landDuel();
  S.T = S.R.map((r, i) => ({
    x: S.P[i][0],
    y: gy(S.P[i][0]),
    slot: 0,
    fuel: FUEL,
    lv: GUNS.map(() => 0),
    to: null,
    roll: 0,
    a: 50,
    hp: r.max,
    max: r.max,
    gun: 0,
    ammo: GUNS.map((g, k) => (k ? 0 : 99)),
    deck: [0],
    armed: false,
    ch: r.ch ?? i % 5,
    nm: r.nm || '',
    team: r.team,
    side: r.side,
    ord: r.ord,
    col: r.col,
    tg: -1,
    last: null,
    shots: 0,
    fired: 0,
    net: 0,
    jam: 0,
    burn: 0, // turns on fire
    ice: 0, // only the standard shell
    zap: 0, // no laser defence
    fog: 0, // no help with aiming
    sh: 0, // energy shield left
    arm: 0, // armour plates, 20% each
    mir: 0, // hits to throw back
    tk: 0, // kind of tank
    gd: 0, // life of the front shield
    dir: r.side ? -1 : 1,
    rec: 0,
  }));
  S.lt = [];
  S.def = -1;
  S.T.forEach((_, i) => target(i));
  makeBases();
  plates();
}
const DIG = 0.98; // size of a crater compared with the blast
const HILL = [0.62, 0.82, 1, 0.82],
  PLW = [0.78, 1, 1.12, 1],
  FLOOR = [190, 262, 334]; // hill height, plate width by level, height of the three floors over the ground
/* three moving plates. Each one glides to and fro on its own fixed stretch, at its own height, for the whole battle */
function plates() {
  const many = crowd(),
    from = many ? zoneX(0) : 90 - FAR,
    to = many ? zoneX(S.T.length - 1) : W - 90 + FAR,
    part = (to - from) / 3,
    first = Math.floor(lr(0, 2.999));
  S.C = [0, 1, 2].map(i => {
    const x = from + part * (i + 0.5),
      w = lr(126, 146) * PLW[S.mode],
      amp = Math.min(150, part / 2 - w / 2 - 12); // the stretches never overlap
    let top = 0;
    for (let d = -amp - w / 2; d <= amp + w / 2; d += 6) top = Math.max(top, gy(x + d));
    return {
      x,
      y: Math.min(top + FLOOR[(first + i * 2) % 3], 520), // never two at the same height
      w,
      a: lr(-0.05, 0.05),
      amp,
      sp: lr(0.45, 0.65),
      ph: lr(0, 6.28),
      side: -1,
      hp: 1,
    };
  });
}
let plateView = [];
const plateSee = () =>
  S.C.map((q, i) => {
    const to = [plateX(q, S.pt || 0), q.y],
      v = plateView[i];
    plateView[i] = v && S.phase === 'move' ? [v[0] + (to[0] - v[0]) * 0.09, v[1] + (to[1] - v[1]) * 0.09] : to;
    return { ...q, x: plateView[i][0], y: plateView[i][1] };
  });
const plateX = (q, t) => q.x + Math.sin(t * q.sp + q.ph) * q.amp;
function crater(x, y, r) {
  for (let i = Math.max(0, Math.ceil((x - r + EXT) / STEP)); i <= (x + r + EXT) / STEP && i < S.H.length; i++) {
    const h = Math.sqrt(Math.max(0, r * r - (i * STEP - EXT - x) ** 2)),
      b = y - h;
    if (S.H[i] > b) S.H[i] = Math.max(14, S.H[i] - (Math.min(S.H[i], y + h) - b));
  }
}

/* ===== physics: used by the real shot and by the computer's thinking ===== */
function launch(i, ang, p, gi) {
  const t = S.T[i],
    r = (ang * Math.PI) / 180,
    g = GUNS[gi],
    v = g.laser ? 900 : vmax() * g.v * Math.sqrt(Math.max(0.03, p)); // sqrt: half the power = half the distance
  return {
    x: t.x + t.dir * Math.cos(r) * 47,
    y: t.y + 33 + Math.sin(r) * 47,
    vx: t.dir * Math.cos(r) * v,
    vy: Math.sin(r) * v,
    g: gi,
    by: i,
    age: 0,
    lv: lvOf(i, gi),
    dig: gi === 4 ? 300 + 150 * lvOf(i, gi) : 0,
    in: false,
    bn: gi === 6 ? 2 + (lvOf(i, gi) > 1 ? 1 : 0) : 0,
    top: false,
    own: t.x,
    tm: S.pt + ahead,
  };
}
const SKYM = 620; // height of the mirror for both lasers
function advance(s) {
  const g = GUNS[s.g];
  if (s.delay > 0) {
    s.delay -= DT;
    return;
  }
  const under = s.y <= gy(s.x);
  s.age += DT;
  s.tm += DT / (g.tempo || 1);
  if (under && s.dig > 0) {
    s.in = true;
    s.dig -= Math.hypot(s.vx, s.vy) * DT;
  } else {
    if (s.vy < 0) s.top = true;
    if (s.g === 9 && s.top) {
      if (s.tg == null) s.tg = nearest(foes(s.by), s.x + s.vx * 0.8);
      const e = S.Q && S.Q[S.qi] ? markPos(S.Q[S.qi], s.tm) : S.T[s.tg] || s;
      s.vx += clamp((e.x - s.x) * 5 - s.vx * 2.2, -520 - 200 * (s.lv | 0), 520 + 200 * (s.lv | 0)) * DT;
    }
    if (s.in && !under) {
      s.dig = 0;
      s.in = false;
    }
    if (!g.laser) {
      s.vy -= M().g * DT;
      s.vx += S.wind * (s.raid ? 0 : g.wind) * DT;
    }
  }
  s.x += s.vx * DT;
  s.y += s.vy * DT;
  if (g.laser && !s.sky && s.vy > 0 && s.y > SKYM) {
    /* the mirror in the sky sends the beam back down */
    s.sky = s.x;
    s.y = 2 * SKYM - s.y;
    s.vy = -s.vy;
    s.boing = true;
  }
  for (let i = 0; i < S.T.length; i++) {
    const t = S.T[i];
    if (i === s.by ? s.age < 0.3 : ally(i, s.by)) continue;
    if (t.hp > 0 && ((s.x - t.x) / 35) ** 2 + ((s.y - t.y - 18) / 26) ** 2 < 1) return 'tank' + i;
  }
  if (S.Q && s.age > 0.05) {
    const m = markHit(s);
    if (m) return m;
  }
  for (let i = 0; i < S.A.length; i++) {
    const q = S.A[i];
    if (q.hp > 0 && !ally(i, s.by) && Math.abs(s.x - q.x) < 54 && s.y < gy(q.x) + 75 && g.laser !== 2) return 'base' + i;
  }
  if (!s.bomb && !s.raid && !noPl && !g.laser)
    for (let i = 0; i < S.C.length; i++) {
      const q = S.C[i];
      if (q.hp <= 0 || (q.side === S.T[s.by].side && !(s.hits > 0)) || s.past === i) continue;
      const C = Math.cos(q.a),
        N = Math.sin(q.a),
        X = s.x - plateX(q, s.tm),
        Y = s.y - q.y,
        u = X * C + Y * N,
        w = Y * C - X * N,
        vn = s.vy * C - s.vx * N;
      if (Math.abs(u) < q.w / 2 + 4 && Math.abs(w) < 14 && vn * w < 0) {
        if (s.g === 2 || s.g === 7 || s.g === 12) {
          s.past = i;
          (s.cut = s.cut || []).push(i);
          continue;
        }
        const k2 = g.laser ? 2 : 1.85;
        s.vx += k2 * vn * N;
        s.vy -= k2 * vn * C;
        s.hits = (s.hits || 0) + 1;
        s.boing = true;
        if (s.hits > 6) return 'out';
        return;
      }
    }
  if (g.laser && s.y > 1600) return 'out';
  for (let i = 0; i < S.B.length && g.laser !== 2 && !s.sky; i++) {
    const b = S.B[i];
    if (
      b.hp > 0 &&
      !(s.dig > 0) &&
      Math.abs(b.x - s.own) > 95 &&
      s.skip !== i &&
      Math.abs(s.x - b.x) < b.w / 2 + 2 &&
      s.y < gy(b.x) + b.h &&
      s.y > gy(b.x) - 6
    ) {
      if (s.g === 7) {
        s.skip = i;
        (s.broke = s.broke || []).push(i);
        continue;
      }
      return 'block' + i;
    }
  }
  if (s.y <= 5) return 'ground';
  if (s.bn > 0 && s.y <= gy(s.x)) {
    s.bn--;
    const m = (gy(s.x + 5) - gy(s.x - 5)) / 10,
      l = Math.hypot(m, 1),
      nx = -m / l,
      ny = 1 / l,
      q = s.vx * nx + s.vy * ny;
    s.vx = (s.vx - 2 * q * nx) * 0.68;
    s.vy = (s.vy - 2 * q * ny) * 0.68;
    s.y = gy(s.x) + 2;
    s.boing = true;
    return;
  }
  if (s.y <= gy(s.x) - (g.laser ? 70 : 0) && !(s.dig > 0) && g.laser !== 2) return 'ground'; // a beam burns through a thin edge
  if (s.x < -EXT + 20 || s.x > W + EXT - 20 || s.age > 25) return 'out';
}
let hunt = false;
function trial(i, ang, p, gi, kv = 0) {
  if (S.Q) return markTrial(launch(i, ang, p, gi), gi, kv);
  const j = target(i),
    s = launch(i, ang, p, gi),
    e = hunt ? { x: S.A[j].x, y: gy(S.A[j].x) } : S.T[j];
  let r;
  while (!(r = advance(s)))
    if (kv && s.top) {
      s.vx += kv; // a piece of the splitting shell, beside the middle
      kv = 0;
    }
  if (gi === 12 && r !== 'out' && Math.abs(s.x - e.x) < 130) return Math.abs(s.x - e.x) * 0.3;
  if (hunt && r === 'base' + j) return 0;
  return r === 'tank' + j && !hunt ? 0 : r === 'tank' + i ? 9999 : Math.hypot(s.x - e.x, s.y - e.y - 18);
}

/* ===== computer player ===== */
const COUNT = { 0: [1, 2, 3], 3: [3, 4, 5], 8: [4, 6, 8], 12: [4, 6, 8] }, // how many pieces, by upgrade level
  MAXLV = 2,
  /* upgrades: [name at level 1, name at level 2, what it does] */
  UPS = [
    ['Twin Shot', 'Triple Shot', 'One more shell every time you fire'],
    ['Railgun', 'Lightning', 'Far more damage at the same speed'],
    ['Mega Bomb', 'Doomsday', 'Huge blast and far more damage'],
    ['Four Stars', 'Star Rain', 'Splits into one more piece'],
    ['Earth Drill', 'Core Drill', 'Digs deeper and hits harder'],
    ['Firestorm', 'Volcano', 'Burns longer, hotter and wider'],
    ['Boom Ball', 'Chaos Ball', 'Explodes at every bounce'],
    ['Wrecking Ball', 'Titan', 'Wider blast and more damage'],
    ['Six Pack', 'Shell Storm', 'Two more shells at once'],
    ['Hunter', 'Predator', 'Turns harder toward the enemy and hits harder'],
    ['Plasma', 'Nova Beam', 'Thicker beam, more damage'],
    ['Gigaray', 'Sun Ray', 'Thicker beam, more damage'],
    ['Air Raid', 'Carpet Bombs', 'The plane drops two more bombs'],
    ['Steel Net', 'Spider Web', 'Holds one round longer, more damage'],
    ['Earthquake', 'Meltdown', 'Wider blast and more damage'],
  ],
  /* defences to choose instead of a stronger weapon. 20 and up, so they never mix with the weapons */
  DEF = {
    20: { k: 'Energy Shield', e: '🛡️', col: '#38c8ff', t: 'Swallows the next 30 damage', s: '+30 shield' },
    21: { k: 'Steel Armour', e: '🔩', col: '#9fb0c2', t: 'Every shell does 20% less, for the whole battle', s: '−20%' },
    22: { k: 'Repair', e: '🔧', col: '#57d468', t: 'Fixes your tank at once', s: '+25 health' },
    23: { k: 'Laser Pack', e: '⚡', col: '#ff5fd2', t: 'Three more shots for your defence laser', s: '+3 laser' },
    24: { k: 'Mirror', e: '🪞', col: '#e6ecff', t: 'The next hit throws half its damage back', s: '50% back' },
  },
  lvOf = (i, g) => (S.T[i] && S.T[i].lv && S.T[i].lv[g]) || 0,
  count = (g, lv = 0) => (COUNT[g] ? COUNT[g][lv] : 1),
  dmgOf = (g, lv = 0) => (COUNT[g] ? GUNS[g].d : Math.round(GUNS[g].d * (1 + 0.35 * lv))),
  radOf = (g, lv = 0) => GUNS[g].r * (1 + (g === 2 || g === 5 ? 0.25 : 0.15) * lv),
  gunName = (g, lv = 0) => (lv ? UPS[g][lv - 1] : GUNS[g].k),
  hurts = g => {
    const n = count(g, lvOf(1, g)),
      d = dmgOf(g, lvOf(1, g)),
      e = S.T[target(1)];
    return n * (hunt ? airOf(g, d) : versus(e, g, d, S.T[1].x, S.T[1].x));
  },
  hurtText = (g, lv = 0) => '−' + fa(dmgOf(g, lv)) + (count(g, lv) > 1 ? '×' + fa(count(g, lv)) : '');
function think() {
  hunt = S.A[0].hp > 0 && S.n > 2 && Math.random() < [0.12, 0.22, 0.28][S.mode];
  try {
    think2();
  } finally {
    hunt = false;
  }
}
function think2() {
  const t = S.T[1],
    best = gi => {
      if (GUNS[gi].laser) {
        const q = aimLaser(1, gi);
        q[2] = 0.2;
        return q;
      }
      let b = [1e9, 45, 0.6];
      noPl = true;
      for (let a = 20; a <= 84; a += 4)
        for (let p = 0.06; p <= 1; p += 0.02) {
          const d = trial(1, a, p, gi) + rnd(0, 4);
          if (d < b[0]) b = [d, a, p];
        }
      if (b[0] > 5)
        for (let a = b[1] - 3; a <= b[1] + 3; a++)
          for (let p = b[2] - 0.02; p <= b[2] + 0.021; p += 0.005) {
            if (p > 1) continue;
            const d = trial(1, a, p, gi);
            if (d < b[0]) b = [d, a, p];
          }
      noPl = false;
      return b;
    };
  const have = GUNS.map((_, i) => i).filter(k => k && !t.ice && t.ammo[k] > 0 && k !== t.prev),
    pool = [];
  while (have.length && pool.length < 2) pool.push(have.splice((Math.random() * have.length) | 0, 1)[0]);
  let gi = 0,
    b = null,
    top = 0;
  if (Math.random() < 0.85)
    for (const k of pool) {
      const q = best(k),
        w = q[0] < 30 ? hurts(k) * rnd(0.5, 1.5) : 0;
      if (w > top) {
        top = w;
        gi = k;
        b = q;
      }
    }
  if (!b) {
    b = best(0);
    if (b[0] > 45 && !t.ice && t.ammo[4] > 0) {
      const q = best(4);
      if (q[0] < b[0]) {
        b = q;
        gi = 4;
      }
    }
  }
  t.prev = gi;
  const e = MODES[S.mode][1] * 0.87 ** t.shots * (t.fog ? 2.5 : 1) + (t.fog ? 0.04 : 0),
    n = () => rnd(-1, 1) + rnd(-1, 1);
  ai = {
    gun: gi,
    a: clamp(b[1] + n() * e * 45, 5, 88),
    p: clamp(b[2] * (1 + n() * e * 1.8), 0.05, 1),
    t: 0.7,
    a0: b[1],
    p0: b[2],
    late: 4,
    base: hunt,
  };
}

const gap = dt => {
  ai.late -= dt;
  hunt = ai.base;
  ahead = ai.p * CHARGE;
  const d = trial(1, ai.a0, ai.p0, ai.gun);
  ahead = 0;
  hunt = false;
  return d < 32;
};

/* ===== bases and air defence: each side has a base behind its tank; its gun shoots straight at shells in the air ===== */
// the laser is instant; r: how close to the beam a shell must be
const AIR = { k: 'Laser', r: 26 };
const BASEHP = 60,
  AIRAMMO = 4,
  RAID = 6; // RAID: every so many shots each base throws one random bomb
let zapL = null,
  airUsed = false,
  stepN = 0,
  bot = null,
  raidT = 0,
  spots = [],
  slowT = 0,
  noPl = false,
  ahead = 0,
  stall = 0;
const human = i => (net ? i === net.me : two() || i === 0);
/* one player defends against each shot: the one it is about to land on, or a team mate if that base is gone */
function defender() {
  const s = shells[0],
    f = foes(S.turn);
  if (!s || !f.length) return -1;
  const q = { ...s };
  let r;
  while (!(r = advance(q)));
  const hit = /^(tank|base)(\d)$/.exec(r),
    j = hit && f.includes(+hit[2]) ? +hit[2] : nearest(f, q.x),
    can = i => S.T[i].hp > 0 && !S.T[i].zap && S.A[i].hp > 0 && S.A[i].ammo > 0;
  return can(j) ? j : S.T.findIndex((_, i) => ally(i, j) && can(i));
}
/* who may use the air defence right now: a player, or -1 */
function guard() {
  if (demo || !S.A || S.T.length < 2) return -1;
  let i = -1;
  if (S.phase === 'fly') i = S.raid ? (net || two() ? -1 : 0) : S.def;
  else if (S.phase === 'ai') i = 0;
  else if (net && S.phase === 'aim' && !ally(S.turn, net.me)) i = net.me;
  return i >= 0 && human(i) && !S.T[i].zap && S.T[i].hp > 0 && S.A[i].hp > 0 && S.A[i].ammo > 0 ? i : -1;
}
const pivot = i => [S.A[i].x, gy(S.A[i].x) + 82];
function makeBases() {
  S.A = S.T.map((t, i) => {
    const d = t.side ? -1 : 1;
    return { x: crowd() ? zoneX(S.R[i].z) - d * HOME : t.side ? W + POST : -POST, d, hp: BASEHP, ammo: AIRAMMO, ang: 50, rec: 0 };
  });
}
const foe = (s, i) => !ally(s.by, i) && !(s.delay > 0) && !GUNS[s.g].laser;

/* one shot of the air defence, at an exact step so both phones online agree */
function airShot(i, ang) {
  const q = S.A[i],
    d = q.d,
    [x, y] = pivot(i),
    r = (ang * Math.PI) / 180,
    ux = Math.cos(r) * d,
    uy = Math.sin(r);
  q.ang = ang;
  q.ammo--;
  q.rec = 1;
  airUsed = true;
  sfx.air();
  let far = 1300,
    hit = null;
  for (let a = 60; a < 1300; a += 8)
    if (y + uy * a < gy(x + ux * a)) {
      far = a;
      break;
    }
  for (const s of shells) {
    if (!foe(s, i)) continue;
    const a = (s.x - x) * ux + (s.y - y) * uy,
      o = Math.abs((s.x - x) * uy - (s.y - y) * ux);
    if (a > 0 && o < AIR.r + 8 && a < far) {
      far = a;
      hit = s;
    }
  }
  zapL = { x: x + ux * 56, y: y + uy * 56, x2: x + ux * far, y2: y + uy * far, l: 0.45 };
  if (hit) downed(hit, i);
}
function downed(s, i) {
  shells = shells.filter(q => q !== s && !(foe(q, i) && Math.hypot(q.x - s.x, q.y - s.y) < 60));
  burst(s.x, s.y, 34);
  sfx.boom(40);
  sfx.metal();
  hitNow = true;
  say('Intercepted!', 1.4);
  if (moodT[i] < 1.5) react(i, true);
  if (moodT[s.by] < 1.5) {
    show2(s.by, 'shock');
    moodT[s.by] = 2;
  }
}
/* where to aim: straight at the first enemy shell that can be seen from the gun */
const LASER = [-5, 185],
  laserDeg = (x, y) => {
    const a = (Math.atan2(y, x) * 180) / Math.PI;
    return a < -90 ? a + 360 : a;
  };
const freeLine = (x, y, X, Y) => {
  const n = Math.ceil(Math.hypot(X - x, Y - y) / 3);
  for (let j = 1; j < n; j++) {
    const u = j / n;
    if (y + (Y - y) * u < gy(x + (X - x) * u) + 6) return false;
  }
  return true;
};
function lead(i) {
  const [x, y] = pivot(i),
    s = shells.find(q => foe(q, i) && q.y > gy(q.x) + 12 && freeLine(x, y, q.x, q.y));
  return s ? { x: s.x, y: s.y, a: laserDeg((s.x - x) * S.A[i].d, s.y - y) } : null;
}
/* help with aiming: a green ring means it will hit. Close to it, the shot snaps onto the right angle */
const HELP = () => (net || two() ? 5 : [7, 5, 2.5][S.mode]);
function aimed(i) {
  const a = S.A[i].ang,
    l = lead(i);
  return { l, ok: !!l && Math.abs(l.a - a) < HELP(), a: l ? l.a : a };
}
function intercept() {
  const i = guard();
  if (i < 0 || S.phase !== 'fly' || airUsed || menuOpen || soundOpen || !shells.some(s => !ally(s.by, i) && !GUNS[s.g].laser)) return;
  const q = aimed(i),
    a = +(q.ok ? q.a : S.A[i].ang).toFixed(2);
  if (net) {
    net.air = [stepN, a];
    net.airLog = [...net.airLog, [S.n, stepN, a]].slice(-LOG);
  }
  airShot(i, a);
  view();
}
/* the computer defends too: it decides at launch, waits, then aims at the right point with some error */
function botPlan() {
  bot = null;
  if (S.Q || net || demo || two() || S.raid || S.turn !== 0 || S.A[1].hp <= 0 || S.T[1].zap || S.A[1].ammo < 1 || GUNS[S.T[0].gun].laser)
    return;
  const c = [0.18, 0.34, 0.52][S.mode];
  if (Math.random() < c) bot = { at: rnd(0.35, 1.4), err: [6, 3.5, 1.8][S.mode] };
}
function botStep() {
  if (!bot || airUsed) return;
  const l = lead(1);
  if (l && l.a > 0) S.A[1].ang += (clamp(l.a, 0, 150) - S.A[1].ang) * 0.06;
  if (stepN * DT > bot.at && l) {
    airShot(1, clamp(l.a + rnd(-1, 1) * bot.err, -5, 160));
    bot = null;
  }
}
/* damage to a base; losing it means no more bombs and no air defence */
function hurtBase(i, d) {
  const q = S.A[i];
  if (q.hp <= 0) return;
  d = Math.min(d, q.hp);
  q.hp -= d;
  hitNow = true;
  let t = texts.find(z => z.i === 10 + i && z.l > 0.7);
  if (!t) texts.push((t = { i: 10 + i, d: 0, up: 0, why: 'Base hit!' }));
  t.d += d;
  t.l = 2.4;
  if (q.hp <= 0) {
    t.why = 'Base destroyed!';
    burst(q.x, gy(q.x) + 30, 88);
    sfx.boom(110);
    sfx.brick();
    if (moodT[i] < 1.5) react(i, false);
    const v = rival(i);
    if (v >= 0 && moodT[v] < 1.5) react(v, true);
  }
}
/* bombs from the air defences: each remembers where an enemy last fired from and aims there. Whoever has driven on is lucky.
   The landing spots glow first, then the bases throw */
function raid() {
  exl = [];
  H0 = net ? [...S.H] : null;
  hitNow = false;
  lastTrail = [];
  trail = [];
  S.raid = 1;
  S.phase = 'raid';
  raidT = 2;
  held = 0;
  spots = S.T.map((t, i) => {
    const o = [lr(-70, 70), lr(1.9, 2.5)],
      f = foes(i),
      e = S.T[f.length ? f[(lrand() * f.length) | 0] : i];
    return S.A[i].hp > 0 && t.hp > 0 && f.length ? { by: i, x: e.fx ? e.fx / 10 : e.x + o[0], T: o[1] } : null;
  }).filter(Boolean);
  say('Bombs incoming!', 1.8);
  sfx.late();
  view();
}
function dropBombs() {
  shells = spots.map(p => {
    const [x, y] = pivot(p.by),
      ty = gy(p.x),
      bomb = T => ({
        x,
        y: y + 20,
        vx: (p.x - x) / T,
        vy: (ty - y - 20 + 0.5 * M().g * T * T) / T,
        g: 0,
        by: p.by,
        raid: true,
        age: 0,
        dig: 0,
        bn: 0,
        own: x,
        tm: 0,
      });
    /* throw higher and higher until nothing else is in the way any more */
    for (let T = p.T; T < 6; T += 0.35) {
      const s = bomb(T);
      let r;
      while (!(r = advance(s)));
      if (Math.abs(s.x - p.x) < (r.startsWith('tank') ? 45 : 16)) return bomb(T);
    }
    return bomb(p.T);
  });
  stepN = 0;
  airUsed = false;
  S.phase = 'fly';
  sfx.fire(2);
  view();
}

/* ===== turns ===== */
function begin() {
  if (S.Q && !net) {
    trainStart();
    return;
  }
  trainStop();
  S.seed = null;
  S.rush = false;
  S.raid = 0;
  S.pt = 0;
  zapL = null;
  spots = [];
  rushT = 0;
  $('rush').hidden = true;
  demo = false;
  dtry = null;
  document.body.classList.remove('try');
  exl = [];
  H0 = null;
  parts = [];
  S.wind = S.map === 5 ? 0 : Math.round(lr(-10, 10)) * 3;
  land();
  S.turn = S.first;
  S.first = 1 - S.first;
  lastTrail = [];
  shells = [];
  S.phase = 'x';
  if (net && net.watch) turn(true);
  else pickDeck(0);
}
function drive() {
  const stuck = S.T.some(t => t.hp > 0 && t.net > 0);
  S.T.forEach((t, i) => {
    if (t.hp <= 0) return;
    t.shots = 0;
    if (t.net > 0) {
      t.net--;
      return;
    }
    const o = [0, 1, 2].filter(j => j !== t.slot),
      up = o.filter(j => j > t.slot);
    t.slot = !up.length ? 1 : lrand() < 0.85 ? up[0] : o[0];
    t.to = S.P[i][t.slot];
  });
  S.phase = 'move';
  pow = 0;
  held = 0;
  S.left = 10;
  lastTrail = [];
  sfx.engine();
  say(stuck ? 'A tank is stuck in the net!' : 'Tanks on the move!', 1.6);
  view();
}
/* driving yourself: while it is your turn, as far as the fuel lasts. Uphill costs more, and walls in the way are crushed */
const FUEL = 200,
  ROLLT = 6; // seconds in which everybody may drive after a shot
let ride = 0,
  offer = null, // the two weapons to choose from
  chosen = -1,
  ready = false, // pressed "Ready" in that time
  crushed = []; // walls this phone has driven over since the last shot
/* after every shot all tanks may drive at the same time; two players on one phone drive in their own turn instead */
const rolls = () => S.mv === 3 && !demo && (!!net || !two()),
  /* every second round everybody chooses one of two weapons to make stronger */
  pickNow = () => !demo && S.n > 0 && S.n % (2 * S.T.length) === 0,
  meI = () => (net ? (net.watch ? S.turn : net.me) : two() ? S.seat | 0 : 0),
  canRide = () => mine() || (S.phase === 'roll' && !(net && net.watch) && rolls() && !ready && S.rl > 0 && S.T[meI()].hp > 0),
  rider = () => S.T[S.phase === 'roll' ? meI() : S.turn];
function roll() {
  S.phase = 'roll';
  S.seat = 0;
  S.rl = rolls() ? ROLLT : 0.2;
  S.eye = meI();
  ready = false;
  crushed = [];
  ride = 0;
  pow = 0;
  held = 0;
  lastTrail = [];
  S.T.forEach((t, i) => {
    t.fuel = fuelOf(t);
    if (pickNow() && !net && !two() && i && t.hp > 0) {
      const o = offers(i);
      if (o.length) raise(i, o[(Math.random() * o.length) | 0]);
    }
    if (rolls() && !net && i && t.hp > 0 && !t.net && Math.random() < 0.75) botRide(t);
  });
  offerNow();
  const me = S.T[S.eye];
  if (!offer) say(me.hp <= 0 || (net && net.watch) ? 'Tanks on the move' : me.net > 0 ? 'Stuck in the net!' : 'Everybody drives!', 1.8);
  view();
}
function rollTick(dt) {
  S.rl -= dt;
  const me = S.T[meI()];
  if (offer) {
    S.pk -= dt;
    if (S.pk <= 0) choose3(offer[0]);
    $('upb').style.width = clamp(S.pk / PICKT, 0, 1) * 100 + '%';
    if (offer) S.rl = Math.max(S.rl, rolls() ? ROLLT : 0.2); // driving time starts after the choice
  }
  if (offer) {
    if (net) netRoll();
    return;
  }
  if (!net && two() && pickNow() && S.seat === 0) {
    S.seat = 1;
    offerNow();
    if (offer) return;
  }
  if (S.rl <= 0 || !(me.fuel > 0) || me.net > 0 || me.hp <= 0) {
    if (!ready) {
      ready = true;
      ride = 0;
      view();
    }
  }
  if (net) netRoll();
  else if (ready && S.T.every(t => t.to == null)) onward();
}
const PICKT = 10; // seconds to choose an upgrade
/* the order of the five defences in this battle: the same for every player, and none comes again before all have been there */
function defOrder() {
  let r = net ? net.id : (S.seed ??= (Math.random() * 1e9) | 0);
  const l = Object.keys(DEF).map(Number);
  for (let i = l.length - 1; i > 0; i--) {
    r = (Math.imul(r ^ (r >>> 13), 1274126177) + 97531) >>> 0;
    const j = r % (i + 1);
    [l[i], l[j]] = [l[j], l[i]];
  }
  return l;
}
/* fair choices: two weapons and one defence. Everybody gets the same defence in the same round. A weapon comes back only after the
   others of the deck have been shown, and never right after it was made stronger */
function offers(i) {
  const t = S.T[i],
    saw = (t.saw ??= {}), // how often each thing has been offered to this tank
    round = Math.max(0, S.n / (2 * S.T.length) - 1) | 0,
    order = defOrder(),
    useful = k =>
      !(k === 22 && t.hp > t.max - 15) &&
      !(k === 21 && t.arm > 1) &&
      !(k === 20 && t.sh > 30) &&
      !(k === 23 && S.A[i].hp <= 0) &&
      !(k === 24 && t.mir > 1),
    turnOf = order.map((_, j) => order[(round + j) % order.length]).filter(useful),
    rest = turnOf.filter(k => k !== t.took && !t.shown?.includes(k)), // what was taken last time has to wait
    can = t.deck.filter(g => t.lv[g] < MAXLV),
    fresh = can.filter(g => g !== t.took),
    o = (fresh.length > 1 ? fresh : can)
      .map(g => [(saw[g] || 0) + Math.random() * 0.9 + (t.shown?.includes(g) ? 9 : 0), g] /* not twice in a row */)
      .sort((a, b) => a[0] - b[0])
      .slice(0, 2)
      .map(q => q[1]);
  const d = rest[0] ?? turnOf[0];
  if (d) o.push(d);
  t.shown = o;
  for (const g of o) saw[g] = (saw[g] || 0) + 1;
  return o;
}
function offerNow() {
  const i = meI();
  chosen = -1;
  offer = pickNow() && S.T[i].hp > 0 && !(net && (net.watch || net.out.has(i))) ? offers(i) : null;
  if (offer && !offer.length) offer = null;
  S.pk = PICKT;
  if (offer) sfx.rush();
  upView();
}
function raise(i, g) {
  const t = S.T[i];
  if (t && g >= 0) t.took = g;
  if (t && t.hp > 0 && DEF[g]) {
    if (g === 20) t.sh = Math.min(60, t.sh + 30);
    if (g === 21) t.arm = Math.min(2, t.arm + 1);
    if (g === 22) t.hp = Math.min(t.max, t.hp + 25);
    if (g === 23) S.A[i].ammo = Math.min(15, S.A[i].ammo + 3);
    if (g === 24) t.mir = Math.min(2, t.mir + 1);
    for (let k = 0; k < 2; k++) rings.push({ x: t.x, y: t.y + 20, r: 50 + k * 30, l: 1 });
    return true;
  }
  if (!t || t.hp <= 0 || !Number.isInteger(g) || !t.deck.includes(g) || t.lv[g] >= MAXLV) return false;
  t.lv[g]++;
  if (t.ammo[g] < 99) t.ammo[g]++;
  for (let k = 0; k < 3; k++) rings.push({ x: t.x, y: t.y + 20, r: 40 + k * 26, l: 1 });
  return true;
}
/* online the choice counts for everybody once the referee has closed the round */
function choose3(g) {
  if (!offer || !offer.includes(g)) return;
  offer = null;
  chosen = g;
  sfx.go();
  if (!net) raise(meI(), g);
  say(DEF[g] ? DEF[g].k + '!' : UPS[g][S.T[meI()].lv[g] - (net ? 0 : 1)] + '!', 1.8);
  upView();
  view();
}
function botRide(t) {
  const d = Math.random() < 0.5 ? -1 : 1;
  let x = t.x;
  while (
    Math.abs(x - t.x) < 120 &&
    x + d * 4 > W / 2 + 70 &&
    wayFree(t, x + d * 4) &&
    !S.B.some(b => b.hp > 0 && Math.abs(x + d * 4 - b.x) < 55)
  )
    x += d * 4;
  if (Math.abs(x - t.x) > 20) t.to = x;
}
function wayFree(t, nx) {
  const [lo, hi] = S.lim[S.T.indexOf(t)];
  if ((nx < lo && nx < t.x) || (nx > hi && nx > t.x)) return false;
  const near = (x, r) => Math.abs(nx - x) < r && Math.abs(nx - x) < Math.abs(t.x - x);
  return !S.T.some(o => o !== t && o.hp > 0 && near(o.x, 108)) && !S.A.some(q => q.hp > 0 && near(q.x, 100));
}
function rollOn(dt) {
  const t = rider(),
    d = Math.sign(ride);
  if (!(t.fuel > 0) || t.net > 0) {
    say(t.net > 0 ? 'Stuck in the net!' : 'No fuel left', 1);
    ride = 0;
    return;
  }
  const up = clamp((gy(t.x + d * 16) - gy(t.x)) / 16, 0, 1),
    st = Math.min((dt * 110) / (1 + up * 0.6), t.fuel); // the tank climbs out of every crater
  if (!wayFree(t, t.x + d * st)) {
    const [lo, hi] = S.lim[S.T.indexOf(t)];
    if (d < 0 ? t.x + d * st < lo : t.x + d * st > hi) say('This is your border', 1);
    ride = 0;
    view();
    return;
  }
  t.x += d * st;
  t.roll += (d * st) / 5;
  t.fuel = Math.max(0, t.fuel - st);
  for (const b of S.B)
    if (b.hp > 0 && Math.abs(t.x - b.x) < b.w / 2 + 48 && Math.sign(b.x - t.x) === d) {
      harm(b, 999);
      crushed.push(S.B.indexOf(b));
      t.fuel = Math.max(0, t.fuel - 15);
      sfx.brick();
      if (!calm) shake = 5;
    }
  if (Math.random() < dt * 22) puff(t.x - d * 30, t.y + 4, -d * 12, rnd(8, 25), rnd(4, 8), M().top, 0.8);
  fuelView();
}
const level2 = t => (gy(t.x - 18) + gy(t.x + 18)) / 2;
function burn() {
  let hot = false;
  /* a little damage once per own turn: from the burning tank or from the fire it stands in, never both */
  const me = S.T[S.turn];
  if (me.hp > 0) {
    const own = me.burn > 0 ? 5 : 0,
      d = S.F.reduce((m, f) => (Math.abs(me.x - f.x) < 58 ? Math.max(m, f.d || 4) : m), own);
    if (me.burn > 0) me.burn--;
    if (d) {
      hurt(S.turn, d, own ? 'On fire' : 'Burning');
      hot = true;
    }
  }
  for (const f of S.F) f.n--;
  S.F = S.F.filter(f => f.n > 0);
  if (hot) bury();
  if (hot && teamsLeft() < 2) {
    S.phase = 'settle';
    wait = 1.2;
    return true;
  }
}
/* a tank that has just been destroyed: one explosion, and with more than two players its base goes too */
function bury() {
  S.T.forEach((q, i) => {
    if (q.hp > 0 || q.rip) return;
    q.rip = true;
    q.net = q.jam = 0;
    burst(q.x, q.y + 12, 95);
    sfx.boom(128);
    if (crowd()) {
      S.A[i].hp = 0;
      if (!demo && teamsLeft() > 1) say(name(i) + (net && i === net.me ? ' are out! Watch the rest' : ' is out!'), 2);
    }
  });
}
function turn(fresh) {
  if (!fresh && burn()) {
    view();
    return;
  }
  if (!fresh && S.map !== 5) S.wind = clamp(S.wind + Math.round(lr(-2, 2)) * 3, -30, 30);
  if (S.T[S.turn].hp <= 0) S.turn = nextTurn();
  const t = S.T[S.turn];
  if (t.ammo[t.gun] < 1 || t.ice) t.gun = 0;
  t.fuel = fuelOf(t);
  crushed = [];
  ride = 0;
  if (S.turn < S.T.length && crowd()) face2(S.turn, target(S.turn));
  if (S.hold) S.hold = false;
  else S.tl = secs();
  lastSec = 0;
  if (S.clk && half() && !S.rush) {
    S.rush = true;
    rushT = 2.2;
    const e = $('rush');
    e.lastElementChild.textContent = 'Now ' + TIME[1] + ' seconds per shot';
    e.hidden = false;
    e.classList.remove('play');
    void e.offsetWidth;
    e.classList.add('play');
    clearTimeout(e.t);
    e.t = setTimeout(() => (e.hidden = true), 2300);
    sfx.rush();
    if (!calm) shake = 7;
  }
  pow = 0;
  held = 0;
  S.phase = 'aim';
  say(
    (two() && !net ? name(S.turn) : net && S.turn !== net.me ? name(S.turn) : !net && S.turn ? 'Enemy' : 'Your') +
      ((two() && !net) || (net && S.turn !== net.me) || (!net && S.turn) ? "'s turn" : ' turn') +
      (t.ice ? ', frozen!' : t.fog ? ', full of dust!' : t.jam ? ', barrel shaking!' : ''),
    1.5,
  );
  if (!two() && S.turn) {
    S.phase = 'ai';
    ai = null;
    wait = 0.8;
  }
  view();
}
let msgT = 0;
function say(s, t) {
  $('msg').textContent = s;
  msgT = t;
}
// time ran out before the shot: the turn is lost (both phones do the same online)
function skip() {
  ride = 0;
  if (net && S.turn === net.me) logShot({ skip: 1, k: crushed, x: S.T[S.turn].x });
  exl = [];
  H0 = net ? [...S.H] : null;
  held = 0;
  S.T[S.turn].fired++;
  S.phase = 'settle';
  wait = 1.1;
  say(S.turn === (net ? net.me : 0) || (two() && !net) ? 'Time is up!' : 'Out of time!', 1.1);
  sfx.late();
  view();
}
function clockView() {
  const go2 = S.phase === 'roll',
    on = (go2 && S.rl > 0) || (S.clk && (S.phase === 'aim' || S.phase === 'charge') && S.tl != null),
    e = $('clk');
  e.hidden = !on;
  if (!on) return;
  const n = Math.max(0, Math.ceil(go2 ? S.rl : S.tl)),
    low = n <= 3 && !go2,
    all = go2 ? ROLLT : secs();
  e.style.background = `conic-gradient(${low ? '#ef4423' : '#ffc83d'} ${clamp((go2 ? S.rl : S.tl) / all, 0, 1) * 360}deg,#0007 0)`;
  if (n !== lastSec) {
    lastSec = n;
    e.firstElementChild.textContent = fa(n);
    e.classList.toggle('low', low);
    if (low && n) sfx.tick();
  }
}
/* several shells at once: how many, and how far each one is off the middle */
const salvo = (i, g) => (g === 8 || g === 0 ? count(g, lvOf(i, g)) : 1),
  aside = (a, p, g, k) => [a + k * (g ? 0.9 : 0.7), p * (1 + k * (g ? 0.022 : 0.014))];
const wob = t => (t.jam ? Math.sin(clock * 5.5) * 4 + Math.sin(clock * 13) * 1.6 : 0);
function fire(p) {
  ride = 0;
  S.T.forEach(t => (t.y = level2(t))); // every phone starts the shot from exactly the same height
  {
    const q = S.T[S.turn];
    if (!net || demo || S.turn === net.me) q.a = clamp(q.a + wob(q), -5, 88);
    beamCol = '#fff';
    if (GUNS[q.gun].laser) {
      beamL = 1.1;
      beamCol = GUNS[q.gun].col;
    }
  }
  if (net && !demo && S.turn === net.me) {
    const q = S.T[S.turn];
    p = +p.toFixed(3);
    q.a = +q.a.toFixed(2);
    S.pt = +S.pt.toFixed(3);
    net.air = null;
  }
  stepN = 0;
  airUsed = false;
  acc = 0;
  stall = 0;
  exl = [];
  hitNow = false;
  H0 = net ? [...S.H] : null;
  const t = S.T[S.turn];
  t.last = p;
  t.fx = Math.round(t.x * 10); // the air defence remembers this place
  t.shots++;
  t.fired++;
  if (t.ammo[t.gun] < 99) t.ammo[t.gun]--;
  t.rec = 1;
  const s = launch(S.turn, t.a, p, t.gun);
  const many = salvo(S.turn, t.gun),
    mid = (many - 1) / 2;
  shells = many > 1 ? Array.from({ length: many }, (_, j) => launch(S.turn, ...aside(t.a, p, t.gun, j - mid), t.gun)) : [s];
  trail = [[s.x, s.y]];
  S.def = net && !demo && S.turn !== net.me && net.df != null ? net.df : defender();
  if (net) net.df = null;
  if (net && !demo && S.turn === net.me)
    logShot({ a: t.a, k: crushed, p, g: t.gun, pt: S.pt, d: t.dir, df: S.def, x: t.x, t: t.tg, xs: S.T.map(q => q.x) });
  S.phase = 'fly';
  held = 0;
  botPlan();
  sfx.fire(S.T[S.turn].gun);
  if (G) {
    const big = t.gun === 2 ? 1.35 : t.gun === 1 || t.gun === 8 ? 0.8 : 1;
    effect({ k: 'muzzle', x: s.x, y: s.y, a: Math.atan2(s.vy, s.vx), big, laser: GUNS[t.gun].laser, col: GUNS[t.gun].col });
    if (!calm) shake = Math.max(shake, 3.2 * big);
    if (human(S.turn)) buzz(25);
  } else for (let i = 0; i < 14; i++) puff(s.x, s.y, rnd(20, 90) * t.dir, rnd(-10, 60), rnd(4, 9), '#fff4d0', 0.5);
  view();
}
function hurt(i, d, why) {
  const v = rival(i);
  const t = S.T[i];
  d = Math.min(d, t.hp);
  t.hp -= d;
  let q = texts.find(q => q.i === i && q.l > 0.7);
  if (!q) texts.push((q = { i, d: 0, up: 0, why: '' }));
  q.d += d;
  q.l = 2.4;
  if (why) q.why = why;
  if (why === 'Direct hit!') sfx.metal();
  hitNow = true;
  hud();
  if (d > 0) {
    if (t.hp <= 0) {
      show2(i, 'ko');
      moodT[i] = 9;
    } else if (moodT[i] < 1.5) react(i, false);
    if (v >= 0 && moodT[v] < 1.5) react(v, true);
  }
}
/* what armour and shield leave of a hit */
function soak(t, d) {
  d = Math.max(1, Math.round(d * (1 - 0.2 * t.arm)));
  const a = Math.min(t.sh, d);
  if (!a) return d;
  t.sh -= a;
  hitNow = true;
  say(t.sh ? 'The shield holds!' : 'Shield broken!', 1.4);
  sfx.metal();
  rings.push({ x: t.x, y: t.y + 20, r: 60, l: 1 });
  return d - a;
}
function blast(s, hit) {
  const lv = s.lv | 0,
    g = { d: dmgOf(s.g, lv), r: radOf(s.g, lv) };
  if (S.Q) markBlast(s, hit, g.r);
  S.T.forEach((t, i) => {
    if (S.Q || t.hp <= 0 || (i !== s.by && ally(i, s.by))) return;
    const d = Math.hypot(s.x - t.x, s.y - t.y - 16),
      wall = S.B.some(b => b.hp > 0 && (b.x - s.x) * (b.x - t.x) < 0),
      direct = hit === 'tank' + i,
      raw = direct ? g.d : d < g.r + 21 ? Math.max(1, Math.round(g.d / (wall ? 4 : 2))) : 0;
    if (!raw) return;
    const dmg = i === s.by ? raw : versus(t, s.g, raw, s.x, S.T[s.by].x, true);
    if (t.mir > 0 && i !== s.by && S.T[s.by].hp > 0) {
      t.mir--;
      hurt(s.by, Math.max(1, Math.round(dmg / 2)), 'Mirrored!');
      rings.push({ x: t.x, y: t.y + 20, r: 80, l: 1 });
    }
    const left = soak(t, dmg);
    if (left)
      hurt(
        i,
        left,
        i !== s.by && s.g === 13
          ? 'Netted!'
          : i !== s.by && s.g === 14
            ? 'Jammed!'
            : dmg > raw * 1.15
              ? 'Strong hit!'
              : dmg < raw * 0.85
                ? 'Weak hit'
                : direct
                  ? 'Direct hit!'
                  : wall
                    ? 'Behind a wall'
                    : 'Near hit',
      );
  });
  for (const j of foes(s.by)) {
    const e = S.T[j],
      near = hit === 'tank' + j || Math.hypot(s.x - e.x, s.y - e.y - 16) < g.r + 21;
    if (near && e.hp > 0) {
      if (s.g === 13) e.net = 2 + lv;
      if (s.g === 14) e.jam = 2;
      const full = hit === 'tank' + j;
      if (s.g === 10 || s.g === 11) e.zap = 2;
      if (full || lv) {
        if (s.g === 1) e.ice = 1;
        if (s.g === 2) e.fog = 1;
        if (s.g === 5) e.burn = 2 + lv;
      }
    }
  }
  S.A.forEach((q, i) => {
    if (q.hp <= 0 || ally(i, s.by)) return;
    const d = Math.hypot(s.x - q.x, s.y - gy(q.x) - 24),
      m = hit === 'base' + i ? g.d : d < g.r + 34 ? Math.max(1, Math.round(g.d / 2)) : 0;
    if (m) hurtBase(i, airOf(s.g, m));
  });
  S.B.forEach((b, i) => {
    if (b.hp <= 0) return;
    const d = Math.max(0, Math.hypot(s.x - b.x, s.y - gy(b.x) - b.h / 2) - b.h / 2),
      q = hit === 'block' + i ? g.d * 1.25 * WALL : d < g.r ? g.d * 0.8 * WALL * (1 - d / g.r) : 0;
    if (q) harm(b, q);
  });
  if (s.g === 5) S.F.push({ x: s.x, n: 3 + lv, d: 4 + 2 * lv });
  if (s.g !== 13 && s.g !== 14) exl.push([+s.x.toFixed(1), +s.y.toFixed(1), g.r]);
  if (s.g !== 13 && s.g !== 14) crater(+s.x.toFixed(1), +s.y.toFixed(1), g.r * DIG);
  burst(s.x, s.y, g.r, GUNS[s.g].col, lv, /^(tank|base)/.test(hit));
  s.g === 13 ? sfx.net() : s.g === 14 ? (sfx.boom(20), sfx.jam()) : sfx.boom(g.r);
}
function harm(b, q) {
  b.hp -= q;
  for (let i = 0; i < (b.hp > 0 ? 6 : 26); i++)
    parts.push({
      x: b.x + rnd(-b.w / 2, b.w / 2),
      y: gy(b.x) + rnd(0, b.h),
      vx: rnd(-90, 90),
      vy: rnd(30, 170),
      r: rnd(2, 5),
      c: b.k === 'wall' ? '#a8543a' : '#cfae72',
      l: 1.6,
      m: 1.6,
      h: 1,
    });
}
/* what the 3D view shows as real fire, smoke and dirt; without 3D the simple clouds below are drawn instead */
const fxq = [],
  effect = e => G && fxq.length < 60 && fxq.push(e);
/* the phone trembles too, where it can */
const buzz = ms => {
  if (calm || demo || S.phase === 'menu') return;
  try {
    navigator.vibrate?.(ms);
  } catch {}
};
function burst(x, y, r, col = '', lv = 0, metal = false) {
  rings.push({ x, y, r, l: 1, b: 1 });
  if (S.phase === 'over' && r < 30) return effect({ k: 'cheer', x, y }); // fireworks for the winner, no explosions
  effect({ k: 'boom', x, y, r, col, lv, metal });
  if (r > 40) buzz(Math.min(90, r));
  for (let i = 0; i < lv; i++) rings.push({ x, y, r: r * (1.5 + i * 0.6), l: 1 });
  /* upgraded shells throw glowing sparks in their own colour */
  if (lv)
    for (let i = 0; i < 22 * lv; i++) {
      const a = rnd(0.1, 3.04),
        v = rnd(120, 340);
      parts.push({ x, y: y + 6, vx: Math.cos(a) * v, vy: Math.sin(a) * v, r: rnd(2, 5), c: col, l: rnd(0.7, 1.5), m: 1.5, h: 1, hot: 1 });
    }
  if (!calm) shake = Math.max(shake, r / 6.5);
  for (let i = 0; i < (G ? 0 : r * 0.55); i++) {
    const a = rnd(0, 6.3),
      v = rnd(0.4, 3) * r;
    puff(
      x,
      y,
      Math.cos(a) * v,
      Math.sin(a) * v + r * 0.8,
      rnd(0.08, 0.24) * r,
      ['#fff2b0', '#ffb02e', '#ef4423', '#5a4a44'][(Math.random() * 4) | 0],
      rnd(0.4, 1.1),
    );
  }
  for (let i = 0; i < r * 0.4; i++)
    parts.push({ x, y: y + 4, vx: rnd(-1.6, 1.6) * r, vy: rnd(1, 4.5) * r, r: rnd(1.5, 4), c: M().soil[0], l: 1.5, m: 1.5, h: 1 });
}
const puff = (x, y, vx, vy, r, col, l) => parts.push({ x, y, vx, vy, r, c: col, l, m: l });
function finish() {
  if (demo) {
    if (dtry != null) {
      runs++;
      again();
      return;
    }
    demo = false;
    S = JSON.parse(keep);
    S.phase = 'guide';
    view();
    return;
  }
  if (net) {
    netFinish();
    return;
  }
  close();
}
const onward = () => {
  if (S.mv === 2 ? S.left <= 0 : S.mv < 2 && S.n % perMove() === 0) drive();
  else turn();
};
/* shots between two moves: once round for everybody, or twice */
const perMove = () => (S.mv ? 2 : 1) * S.T.length,
  perRaid = () => (crowd() ? 8 : RAID);
function close() {
  if (S.Q) {
    trainNext();
    return;
  }
  if (teamsLeft() > 1) {
    if (S.raid) S.raid = 0;
    else {
      if (S.mv === 3 && S.T[S.turn].net > 0) S.T[S.turn].net--;
      const was = S.T[S.turn];
      was.ice = was.fog = 0;
      if (was.jam > 0) was.jam--; // the shaker lasts for two own shots
      S.T.forEach((t, i) => {
        if (t.zap > 0 && !ally(i, S.turn)) t.zap--;
      });
      S.turn = nextTurn();
      S.n++;
      if (S.n % perRaid() === 0 && S.A.some(q => q.hp > 0)) {
        raid();
        return;
      }
    }
    if (rolls() || pickNow()) roll();
    else onward();
    return;
  }
  const w = S.T.findIndex(t => t.hp > 0),
    teams = S.T.length > new Set(S.T.map(t => t.team)).size;
  if (w >= 0)
    S.T.forEach((t, i) => {
      if (ally(i, w)) S.wins[i] = (S.wins[i] || 0) + 1;
    });
  S.phase = 'over';
  S.raid = 0;
  const us = net && w >= 0 && ally(w, net.me);
  $('res').textContent =
    w < 0
      ? crowd()
        ? 'Nobody is left!'
        : 'Both destroyed!'
      : net
        ? teams
          ? net.watch
            ? S.T[w].nm + "'s team wins!"
            : us
              ? 'Your team wins!'
              : 'Your team loses'
          : us
            ? 'You win!'
            : crowd() || net.watch
              ? S.T[w].nm + ' wins!'
              : 'You lose'
        : two()
          ? CH[S.T[w].ch].n + ' wins!'
          : w
            ? 'You lose'
            : 'You win!';
  if (net) netScore();
  $('tally').textContent = S.T.map((t, i) => (two() && !net ? CH[t.ch].n : name(i)) + ': ' + (S.wins[i] || 0)).join(' · ');
  say('', 0);
  view();
  ending(w);
}

/* ===== one frame of logic ===== */
let acc = 0;
let guardWas = -1;
function tick(dt) {
  if (S.A) {
    const g = guard();
    if (g !== guardWas && !$('hud').hidden) {
      guardWas = g;
      view();
    }
  }
  clock += dt;
  if ((menuOpen || soundOpen) && !net && S.phase !== 'menu') {
    hum = drop3(hum);
    whis = drop3(whis);
    return;
  }
  drone();
  beamL = Math.max(0, beamL - dt);
  if ((S.T.length > 1 || S.Q) && !$('hud').hidden)
    for (let i = 0; i < S.T.length; i++) {
      moodT[i] -= dt;
      if (moodT[i] <= 0) show2(i, calmFace(i));
    }
  if (plane) {
    plane.x += plane.d * dt * 700;
    if (Math.abs(plane.x - W / 2) > 1900) plane = null;
  }
  if (net) netTick(dt);
  if (msgT > 0 && (msgT -= dt) <= 0) $('msg').textContent = '';
  shake = shake < 0.12 ? 0 : shake * Math.exp(-dt * 5.5); // strong at first, then it dies away
  if (S.phase !== 'fly') S.pt = (S.pt || 0) + dt;
  if (zapL && (zapL.l -= dt) <= 0) zapL = null;
  for (const q of S.A) q.rec = Math.max(0, q.rec - dt * 4);
  {
    const g = guard();
    if (g >= 0 && held) {
      const q = S.A[g];
      q.ang = clamp(q.ang + Math.sign(held) * dt * 75, ...LASER);
      gdeg();
    }
  }
  if (S.phase === 'raid' && (raidT -= dt) <= 0) {
    dropBombs();
    return;
  }
  for (const q of S.A)
    if (q.hp <= 0 && Math.random() < dt * 7)
      puff(q.x + rnd(-20, 20), gy(q.x) + 30, rnd(-6, 6) + S.wind * 0.6, rnd(28, 50), rnd(6, 11), '#4a4346', 1.6);
  for (const t of S.T) {
    t.rec = Math.max(0, t.rec - dt * 4);
    const g = (gy(t.x - 18) + gy(t.x + 18)) / 2;
    if (t.to != null) {
      const st = Math.sign(t.to - t.x) * Math.min(Math.abs(t.to - t.x), dt * 85);
      t.x += st;
      t.roll += st / 5;
      t.y += (g - t.y) * Math.min(1, dt * 14);
      if (!G && Math.random() < dt * 22) puff(t.x - Math.sign(st) * 30, t.y + 4, -st * 9, rnd(8, 25), rnd(4, 8), M().top, 0.8);
      if (Math.abs(t.to - t.x) < 0.2) {
        t.x = t.to;
        t.to = null;
      }
    } else if (t.y > g) t.y = Math.max(g, t.y - dt * 130);
    else t.y += (g - t.y) * Math.min(1, dt * 8);
    if (t.hp > 0 && !G) {
      if (t.burn && Math.random() < dt * 40)
        puff(
          t.x + rnd(-34, 34),
          t.y + rnd(10, 40),
          rnd(-8, 8) + S.wind * 0.4,
          rnd(40, 90),
          rnd(5, 11),
          ['#ffd23f', '#ff9a1f', '#ef4423'][(Math.random() * 3) | 0],
          0.6,
        );
      if (t.fog && Math.random() < dt * 24)
        puff(t.x + rnd(-45, 45), t.y + rnd(15, 60), rnd(-14, 14), rnd(2, 14), rnd(12, 22), '#b39b78', 1.1);
      if (t.ice && Math.random() < dt * 8) puff(t.x + rnd(-40, 40), t.y + rnd(0, 50), rnd(-6, 6), rnd(4, 14), rnd(2, 5), '#dff6ff', 1);
    }
    if (!G && t.hp < 35 && Math.random() < dt * 9)
      puff(t.x + rnd(-8, 8), t.y + 24, rnd(-8, 8) + S.wind, rnd(25, 45), rnd(4, 8), t.hp ? '#777' : '#2b2623', 1.3);
  }
  for (const p of parts) {
    p.l -= dt;
    p.vy -= (p.h ? 240 : -10) * dt;
    p.x += p.vx * dt;
    p.y += p.vy * dt;
    if (!p.h) {
      p.vx *= 1 - 2 * dt;
      p.vy *= 1 - 2 * dt;
    } else if (p.y < gy(p.x)) p.l = 0;
  }
  parts = parts.filter(p => p.l > 0);
  for (const r of rings) r.l -= dt * 2.6;
  rings = rings.filter(r => r.l > 0);
  for (const t of texts) {
    t.l -= dt;
    t.up = Math.min(26, t.up + dt * 40);
    if (t.l <= 0 && S.phase !== 'menu' && S.phase !== 'lobby') setTimeout(hud);
  }
  texts = texts.filter(t => t.l > 0);
  const t = S.T[S.turn];
  for (const f of G ? [] : S.F)
    if (Math.random() < dt * 34) {
      const x = f.x + rnd(-38, 38);
      puff(x, gy(x) + 3, S.wind * 0.5, rnd(30, 75), rnd(4, 9), ['#ffd23f', '#ff9a1f', '#ef4423'][(Math.random() * 3) | 0], 0.6);
    }
  if (S.phase === 'move' && S.T.every(q => q.to == null)) {
    turn(S.mv === 2);
    return;
  }
  clockView();
  if (S.phase === 'roll') {
    if (ride && canRide()) rollOn(dt);
    rollTick(dt);
    return;
  }
  if (S.clk && !(soundOpen && !net) && !(net && net.hold) && (S.phase === 'aim' || S.phase === 'charge')) {
    if (rushT > 0) rushT -= dt;
    else S.tl = Math.max(0, S.tl - dt);
    if (!S.tl && (!net || S.turn === net.me)) {
      if (S.phase === 'charge') fire(sure2(Math.max(0.03, pow)));
      else skip();
      return;
    }
  }
  if (ride && canRide() && !(S.phase === 'aim' && net && net.hold)) rollOn(dt);
  if (S.mv === 2 && S.phase === 'aim') {
    S.left -= dt;
    when();
    if (S.left <= 0) {
      S.hold = true;
      drive();
      return;
    }
  }
  if (mine() && held) {
    t.a = clamp(t.a + Math.sign(held) * dt * (Math.abs(held) > 1.35 ? 42 : 9), -5, 88);
    held += Math.sign(held) * dt;
    deg();
  }
  if (S.phase === 'charge') {
    pow = Math.min(1, pow + dt / CHARGE);
    power();
  }
  if (S.phase === 'ai') {
    if (wait > 0) {
      wait -= dt;
      if (wait <= 0) think();
    } else if (ai) {
      if (t.gun !== ai.gun) {
        t.gun = ai.gun;
        view();
      }
      const d = ai.a - t.a;
      if (Math.abs(d) > 0.4) {
        t.a += Math.sign(d) * Math.min(Math.abs(d), dt * 45);
        deg();
      } else if ((ai.t -= dt) <= 0 && (pow > 0 || ai.late <= 0 || gap(dt))) {
        pow += dt / CHARGE;
        power();
        if (pow >= ai.p) {
          t.a = ai.a;
          fire(ai.p);
          say('Enemy fires: ' + GUNS[t.gun].k, 1.6);
        }
      }
    }
  }
  if (S.phase === 'fly') {
    const me = guard(),
      far = net && !demo && !S.raid && S.def >= 0 && S.def !== net.me,
      lim = far ? remoteStep() : 1e9,
      even = lim < 1e9 ? clamp((lim - stepN) / 30, 0, 1.15) : 1; // stay a moment behind the defender's phone, so the shell flies evenly
    acc +=
      dt *
      1.25 *
      even *
      (me >= 0 && !net && shells.some(q => !ally(q.by, me) && !GUNS[q.g].laser) ? (shells.some(q => GUNS[q.g].tempo) ? 0.36 : 0.6) : 1);
    if (far && stepN >= lim) {
      acc = Math.min(acc, DT * 8);
      if ((stall += dt) > 1.5) say('Waiting for ' + name(S.def) + '…', 0.4);
      if (stall > GRACE) net.slow = S.n; // never stand still because of somebody else
    } else stall = 0;
    while (acc >= DT && S.phase === 'fly' && shells.length && stepN < lim) {
      acc -= DT;
      if (far && net.air && net.air[0] === stepN && !airUsed) airShot(S.def, net.air[1]);
      S.pt += DT;
      for (const s of [...shells]) {
        const vy = s.vy;
        let r = advance(s);
        s.lag = (s.lag || 0) + (GUNS[s.g].tempo || 1) - 1;
        while (s.lag >= 1 && !r) {
          s.lag--;
          r = advance(s);
          trail.push([s.x, s.y]);
        }
        if (s.boing) {
          s.boing = false;
          if (s.g === 6 && s.lv && !r && s.y <= gy(s.x) + 4) blast(s, '');
          sfx.bounce();
        }
        if (s.cut && s.cut.length) {
          for (const i of s.cut) {
            const q = S.C[i];
            q.hp = 0;
            for (let z = 0; z < 18; z++)
              parts.push({
                x: plateX(q, S.pt) + rnd(-q.w / 2, q.w / 2),
                y: q.y,
                z: 0,
                vx: rnd(-90, 90),
                vy: rnd(-20, 120),
                r: rnd(2, 5),
                c: '#aab4bd',
                l: 1.6,
                m: 1.6,
                h: 1,
              });
          }
          s.cut = [];
          sfx.metal();
        }
        if (s.broke && s.broke.length) {
          for (const i of s.broke) harm(S.B[i], 999);
          s.broke = [];
          sfx.brick();
          if (!calm) shake = 5;
        }
        if (s.g === 3 && !s.kid && vy > 0 && s.vy <= 0 && !r) {
          shells = shells.filter(q => q !== s);
          sfx.split();
          for (let k = 0, n = count(3, s.lv | 0); k < n; k++) shells.push({ ...s, kid: true, age: 1, vx: s.vx + (k - (n - 1) / 2) * 34 });
        }
        if (r) {
          shells = shells.filter(q => q !== s);
          if (r !== 'out') {
            if (s.g === 12 && !s.bomb) {
              const e = S.T[nearest(foes(s.by), s.x)];
              if (e && Math.abs(s.x - e.x) < 130) s.x = e.x;
              const y = Math.max(gy(s.x) + 430, 620);
              plane = { x: s.x - S.T[s.by].dir * 520, y: y + 30, d: S.T[s.by].dir };
              sfx.plane();
              for (let j = 0, n = count(12, s.lv | 0); j < n; j++)
                shells.push({
                  ...launch(s.by, 45, 0.5, 12),
                  x: s.x + (j - (n - 1) / 2) * 6 * S.T[s.by].dir,
                  y,
                  vx: 0,
                  vy: -120,
                  bomb: true,
                  age: 1,
                  delay: 0.75 + j * 0.1,
                });
            } else blast(s, r);
          }
        }
      }
      stepN++;
      if (!net && !demo) botStep();
    }
    if (net && !demo && !S.raid && net.me >= 0 && S.def === net.me) tellStep(!shells.length);
    for (const s of shells) {
      if (s.delay > 0) continue;
      trail.push([s.x, s.y]);
      if (s.in && Math.random() < 0.5)
        parts.push({ x: s.x, y: gy(s.x) + 2, vx: rnd(-30, 30), vy: rnd(40, 110), r: rnd(2, 4), c: M().soil[0], l: 1, m: 1, h: 1 });
    }
    if (!shells.length) {
      S.phase = 'settle';
      wait = 1.7;
      lastTrail = trail;
      hud();
      if (!hitNow && !S.raid) {
        const j = target(S.turn);
        show2(S.turn, 'sad');
        moodT[S.turn] = 2;
        if (j >= 0 && S.T[j].hp > 0) {
          show2(j, 'tease');
          moodT[j] = 2;
        }
      }
      bury();
    }
  } else if (S.phase === 'settle' && (wait -= dt) <= 0) finish();
}
