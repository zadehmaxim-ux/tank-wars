/* ===== online: 2 to 4 phones in one room play the same battle =====
   Every phone runs the whole battle itself. Only decisions travel: angle, power and shell of each shot, and the moment of a
   laser. After each shot one phone (the referee) sends the official result and the others take it over, so all stay equal.
   Shots and results are kept as short lists, so a phone that was asleep for a moment can catch up. */
const LOG = 14,
  AWAY = 30,
  GRACE = 4, // seconds the others wait for a phone that has dropped out before they play on
  PREP = 40; // LOG: how many shots back a phone can catch up, AWAY: seconds until a missing player is out for good, PREP: seconds to choose a deck
const send = p => {
    if (room) room.presence(p);
  },
  num = (v, a, b) => clamp(Number(v) || 0, a, b);
const status = t => {
  if ($('net').textContent !== t) $('net').textContent = t;
};
const cleanName = s =>
  String(s ?? '')
    .replace(/[<>&"'`\\]/g, '')
    .trim()
    .slice(0, 12) || 'Player';
let nick = '';
try {
  nick = localStorage.getItem('tankname') || '';
} catch {}
const of = p => (p && p.presence) || {};
/* everyone in this room, the one who opened it first. If that one leaves, the next in line takes over */
const folks = () =>
  room && net
    ? room
        .peers()
        .filter(p => of(p).g === net.code && !of(p).w)
        .sort(
          (a, b) => (of(b).h ? 1 : 0) - (of(a).h ? 1 : 0) || num(of(a).j, 0, 1e15) - num(of(b).j, 0, 1e15) || (a.peer < b.peer ? -1 : 1),
        )
    : [];
const leader = () => {
  const f = folks();
  return f.length && (net.seen || of(f[0]).h) ? f[0] : null;
};
const leading = () => {
  const l = leader();
  return !!l && l.sameTab;
};
const crew = () => folks().slice(0, 4);
const teamOf = (p, i) => net.tm[p.peer] ?? i % 2;
const peerAt = i => (room ? room.peers().find(p => p.peer === net.pl[i] && of(p).g === net.code) : null);
/* heard from a moment ago: every phone speaks at least every 2.5 seconds */
const fresh2 = p => p.sameTab || Date.now() - (p.at || 0) < 6000;
/* in the room and awake */
const here = i => {
  const p = peerAt(i);
  return p && (p.sameTab || (!of(p).zz && fresh2(p))) ? p : null;
};
const fighting = () => !!net && !!net.id && !net.watch && !['lobby', 'over', 'menu'].includes(S.phase);
window.tankStill = () => fighting() && (document.hidden || Date.now() - (net.at || Date.now()) > 2500);
/* the people who only look on */
const viewers = () => (room && net ? room.peers().filter(p => of(p).g === net.code && of(p).w) : []);
/* the referee: first in line among those who play this battle and are awake. A phone that has just woken up catches up first */
const referee = () => {
  const f = folks().find(p => net.pl.includes(p.peer) && (p.sameTab ? !(net.back > 0) : !of(p).zz && fresh2(p)));
  return (!!f && f.sameTab) || (!net.watch && net.force === S.n);
};

const setHash = h => {
  for (const w of new Set([window, parent]))
    try {
      w.history.replaceState(null, '', h || w.location.pathname + w.location.search);
    } catch {}
};
/* pub: the room is announced to everybody who has the game open */
function online(code, pub = !code, watch = false) {
  trainStop();
  let host = !code;
  if (code) {
    try {
      host = localStorage.getItem('tankhost') === code;
    } catch {}
  }
  if (room && room.close) room.close();
  if (!code) {
    code = 'g-' + Array.from(crypto.getRandomValues(new Uint8Array(10)), b => 'abcdefghijkmnpqrstuvwxyz23456789'[b % 32]).join('');
    try {
      localStorage.setItem('tankhost', code);
    } catch {}
    setHash('#' + code);
  }
  net = {
    code,
    host,
    id: 0,
    k: 0,
    me: -1,
    pl: [],
    set: { map: S.map, mv: 2, clk: true, teams: false, pub },
    tm: {},
    score: {},
    out: new Set(),
    miss: [],
    log: [],
    airLog: [],
    sums: [],
    mvd: [],
    air: null,
    df: null,
    hold: '',
    seen: host,
    prep: 0,
    sent: '',
    last: 0,
    look: 0,
    watch, // only looking on
    wq: 1, // which picture of the battle this phone is waiting for
    ws: 0, // seconds without a battle to look at
    fresh: false, // has seen the room before the battle began
    holes: [],
    met: new Set(),
    force: -1, // the step in which the referee did not answer
    dead: 0, // seconds without a connection
    late: 0,
    back: 0,
    at: 0,
  };
  S.wins = [0, 0];
  S.phase = 'lobby';
  demo = false;
  shells = [];
  const url = location.href.split(/[?#]/)[0] + (NEU ? '?neu' : '') + '#' + code;
  $('link').textContent = url;
  $('wa').href =
    'https://wa.me/?text=' + encodeURIComponent(tr("Let's play Tank Wars! Open this link:").replace('\u200f', '') + '\n' + url);
  $('nick').value = nick;
  room = window.tankRoom(code);
  send({ g: code, w: watch ? net.wq : null, h: host ? 1 : 0, j: Date.now(), nm: cleanName(nick), ch: decks.ch[0], hid: hall.id });
  lobbyKey = '';
  view();
}

/* ----- the room before a battle ----- */
let lobbyKey = '';
function canStart() {
  const c = crew(),
    n = c.length;
  if (n < 2) {
    const k2 = people().length;
    return !net.set.pub
      ? 'Waiting for the other player'
      : k2
        ? 'Request sent to ' + k2 + (k2 === 1 ? ' player' : ' players') + '. Waiting for a yes'
        : 'Nobody else is online yet. Your request stays open';
  }
  if (net.set.teams && n > 2) {
    const a = c.filter((p, i) => teamOf(p, i) === 0).length;
    if (a < 1 || a > 2 || n - a < 1 || n - a > 2) return 'Each team needs 1 or 2 players';
  }
  return '';
}
function lobbyView() {
  if (!room) return;
  const c = crew(),
    lead = leading(),
    n = c.length,
    teams = net.set.teams && n > 2,
    why = canStart(),
    self = c.some(p => p.sameTab),
    l = leader(),
    busy = !lead && l && of(l).lob && !of(l).lob.open,
    online2 = room.ok();
  status(
    !online2
      ? 'Connecting…'
      : net.watch
        ? net.fresh
          ? 'You are watching. The next battle starts soon'
          : 'Loading the battle…'
        : !self
          ? 'This room is full (4 players)'
          : busy
            ? 'A battle is running. You join the next one'
            : lead
              ? why || 'Ready!'
              : l
                ? 'Waiting for ' + cleanName(of(l).nm) + ' to start'
                : 'Waiting for the host…',
  );
  const key = JSON.stringify([
    c.map((p, i) => [p.peer, of(p).nm, of(p).ch, teamOf(p, i), net.score[p.peer]]),
    lead,
    teams,
    net.set,
    why,
    online2,
  ]);
  if (key === lobbyKey) return;
  lobbyKey = key;
  $('seats').innerHTML = [0, 1, 2, 3]
    .map(i => {
      const p = c[i];
      if (!p) return '<div class="seat free">Free place</div>';
      const t = teamOf(p, i),
        col = COLS[teams ? t : i],
        w = net.score[p.peer] | 0;
      return `<div class="seat" style="--team:${col}"><span class="pf">${face(num(of(p).ch, 0, 4) | 0, 'normal')}</span><span class="who"><b translate="no">${cleanName(of(p).nm)}</b><small>${[p.sameTab ? 'You' : '', p.peer === (l && l.peer) ? 'Host' : '', w ? w + (w === 1 ? ' win' : ' wins') : ''].filter(Boolean).join(' · ')}</small></span>${teams ? `<button type="button" data-i="${i}" ${lead ? '' : 'disabled'} aria-label="Change team">Team ${t ? 'B' : 'A'}</button>` : ''}</div>`;
    })
    .join('');
  $('fmt').innerHTML = [
    ['Free for all', 0],
    ['Teams', 1],
  ]
    .map(
      ([a, v]) => `<button type="button" data-i="${v}" aria-pressed="${!!net.set.teams === !!v}" ${lead ? '' : 'disabled'}>${a}</button>`,
    )
    .join('');
  $('fmt').hidden = n < 3;
  $('fmtx').textContent =
    n < 3
      ? net.set.teams
        ? 'Teams need 3 or 4 players. With 2 it is a duel.'
        : ''
      : teams
        ? n === 3
          ? '2 against 1: the single tank has more health and shoots every second turn.'
          : '2 against 2. Your shells never hurt your partner.'
        : 'Last tank standing wins.';
  const step = (id, list, v, nm) => {
    const k2 = list.length;
    $(id).innerHTML =
      `<button type="button" data-i="${(v + k2 - 1) % k2}" ${lead ? '' : 'disabled'} aria-label="Previous">‹</button><b>${nm(list[v])}</b><button type="button" data-i="${(v + 1) % k2}" ${lead ? '' : 'disabled'} aria-label="Next">›</button>`;
  };
  step('lmap', MAPS, net.set.map, m => m.k);
  step('lmv', ['Every round', 'Every 2 rounds', 'Drive yourself'], net.set.mv, m => m);
  $('lgo').disabled = !lead || !!why || !online2;
  $('lgo').textContent = lead ? 'Start' : 'Host starts';
}
/* the host's choices, for everyone to see */
function tellLobby() {
  if (leading()) send({ lob: { ...net.set, t: net.tm, open: S.phase === 'lobby' } });
  lobbyKey = '';
  if (S.phase === 'lobby') lobbyView();
}
function toLobby() {
  endTry();
  demo = false;
  shells = [];
  lastTrail = [];
  texts = [];
  say('', 0);
  S.phase = 'lobby';
  net.id = 0;
  tellLobby();
  view();
}

/* the host deals out the places: sides alternate, the order is random */
function match() {
  if (canStart()) return;
  const c = crew(),
    n = c.length,
    teams = net.set.teams && n > 2,
    mix = a => {
      for (let i = a.length - 1; i > 0; i--) {
        const j = (Math.random() * (i + 1)) | 0;
        [a[i], a[j]] = [a[j], a[i]];
      }
      return a;
    };
  let seats = c.map((p, i) => ({ p, team: teamOf(p, i), col: teams ? teamOf(p, i) : i }));
  if (teams) {
    let a = mix(seats.filter(s => !s.team)),
      b = mix(seats.filter(s => s.team));
    if (a.length < b.length) [a, b] = [b, a];
    seats = [a[0], b[0], a[1], b[1]].filter(Boolean);
  } else if (n > 2) mix(seats);
  /* zones run from left to right: team mates are neighbours, everybody else is separated by a hill */
  const half = Math.ceil(n / 2),
    cnt = [0, 0],
    R = seats.map((s, i) => {
      const z = teams ? (i % 2 ? half + (i >> 1) : i >> 1) : i,
        side = z < half ? 0 : 1;
      return { team: teams ? i % 2 : i, z, side, ord: cnt[side]++, col: s.col, max: teams && n === 3 && i === 1 ? 160 : 100 };
    });
  enter({
    id: Math.floor(Math.random() * 1e9) + 1,
    k: net.k + 1,
    pl: seats.map(s => s.p.peer),
    R,
    nm: seats.map(s => cleanName(of(s.p).nm)),
    map: net.set.map,
    mv: net.set.mv,
    clk: net.set.clk,
    first: n === 2 ? net.k % 2 : 0,
    rs: (Math.random() * 4294967296) | 0,
    wins: seats.map(s => net.score[s.p.peer] | 0),
  });
}
function enter(st) {
  const n = st.pl.length;
  endTry();
  demo = false;
  shells = [];
  menuOpen = soundOpen = false;
  Object.assign(net, {
    id: st.id,
    k: st.k,
    pl: st.pl.map(String),
    out: new Set(),
    miss: [],
    log: [],
    airLog: [],
    sums: [],
    mvd: [],
    air: null,
    airSent: false,
    df: null,
    hold: '',
    prep: 0,
    sent: '',
    holes: [],
    late: 0,
    force: -1,
    dead: 0,
    slow: -1,
    st, // so that people who come to watch can be told how it began
  });
  net.me = net.watch ? -1 : net.pl.indexOf(room.peers().find(p => p.sameTab).peer);
  S.R = st.R.map((r, i) => ({
    team: num(r.team, 0, n - 1) | 0,
    z: num(r.z, 0, n - 1) | 0,
    side: num(r.side, 0, 1) | 0,
    ord: num(r.ord, 0, 1) | 0,
    col: num(r.col, 0, 3) | 0,
    max: num(r.max, 50, 300) | 0,
    nm: cleanName(st.nm[i]),
  }));
  S.map = num(st.map, 0, 5) | 0;
  S.mv = [0, 1, 3][num(st.mv, 0, 2) | 0];
  S.clk = st.clk !== false;
  S.mode = 3;
  S.rs = st.rs | 0;
  S.wins = st.pl.map((_, i) => num(st.wins[i], 0, 999) | 0);
  S.first = num(st.first, 0, n - 1) | 0;
  const mine2 = leading();
  send({
    st: mine2 ? st : null,
    log: null,
    sums: null,
    mvd: null,
    roll: null,
    aim: null,
    deck: null,
    rdy: null,
    quit: null,
    fl: null,
    out: null,
    lob: mine2 ? { ...net.set, t: net.tm, open: false } : null,
  });
  begin();
}
function leave() {
  endTry();
  if (room && room.close) room.close();
  room = null;
  net = null;
  S.mode = 0;
  S.clk = true;
  S.R = DUEL();
  S.wins = [0, 0];
  S.phase = 'menu';
  demo = false;
  shells = [];
  lastTrail = [];
  texts = [];
  say('', 0);
  setHash('');
  land();
  view();
}
function netScore() {
  net.pl.forEach((p, i) => (net.score[p] = S.wins[i] | 0));
}
function netQuit() {
  menuOpen = soundOpen = false;
  asking = '';
  net.out.add(net.me);
  send({ quit: net.id });
  view();
}

/* ----- shots, lasers and results ----- */
function logShot(o) {
  net.log = [...net.log, { n: S.n, ...o }].slice(-LOG);
  send({ log: { id: net.id, s: net.log } });
}
const logOf = (p, key) => {
  const o = of(p)[key];
  return o && o.id === net.id && Array.isArray(o.s) ? o.s : [];
};
const others = () => folks().filter(p => !p.sameTab && net.pl.includes(p.peer));
let told = 0;
/* only one player defends against a shot; the others wait for that phone, step by step, so the laser hits the same everywhere */
function tellStep(end) {
  if (!end && clock - told < 0.07 && !(net.air && !net.airSent)) return;
  if (end && net.ended === net.id + '/' + S.n) return;
  if (end) net.ended = net.id + '/' + S.n;
  told = clock;
  net.airSent = !!net.air;
  send({ fl: { id: net.id, n: S.n, st: end ? 1e9 : stepN, aa: net.air, h: net.airLog } });
}
function remoteStep() {
  const p = here(S.def);
  if (!p || net.out.has(S.def) || net.slow === S.n) return 1e9;
  const o = of(p).fl;
  if (!o || o.id !== net.id || o.n < S.n) return 0;
  let a = o.aa;
  if (o.n > S.n) {
    const e = (Array.isArray(o.h) ? o.h : []).find(q => q[0] === S.n);
    a = e ? [e[1], e[2]] : null;
  }
  if (Array.isArray(a) && !net.air) net.air = [num(a[0], 0, 1e6) | 0, num(a[1], ...LASER)];
  return o.n > S.n ? 1e9 : num(o.st, 0, 1e9);
}
function netFinish() {
  const key = S.n + (S.raid ? 0.5 : 0);
  for (const p of others()) {
    const l = logOf(p, 'sums'),
      m = l.find(q => q.n === key);
    if (m) {
      takeResult(m);
      return;
    }
    if (l.length && l[0].n > key) {
      tooLate();
      return;
    }
  }
  if (!referee()) {
    S.phase = 'sync';
    return;
  }
  net.out.forEach(i => (S.T[i].hp = 0));
  bury();
  net.sums = [
    ...net.sums,
    {
      n: key,
      hp: S.T.map(t => t.hp),
      px: S.T.map(t => t.x),
      b: S.B.map(b => Math.round(b.hp)),
      nt: S.T.map(t => t.net),
      jm: S.T.map(t => t.jam),
      fx: S.T.map(t => [t.burn, t.ice, t.zap, t.fog, t.sh, t.arm, t.mir, t.gd]),
      c: S.C.map(q => q.hp),
      ah: S.A.map(q => q.hp),
      am: S.A.map(q => q.ammo),
      f: S.F.map(f => [+f.x.toFixed(1), f.n, f.d]),
      x: exl,
      rs: S.rs,
    },
  ].slice(-LOG);
  send({ sums: { id: net.id, s: net.sums } });
  net.holes.push(...exl.slice(0, 24));
  close();
}
function takeResult(m) {
  const g = (a, i, lo, hi) => num(Array.isArray(a) ? a[i] : 0, lo, hi);
  S.A.forEach((q, i) => {
    q.hp = g(m.ah, i, 0, BASEHP);
    q.ammo = g(m.am, i, 0, 15) | 0;
  });
  S.T.forEach((t, i) => {
    t.hp = g(m.hp, i, 0, t.max);
    if (Array.isArray(m.px)) t.x = g(m.px, i, -EXT, W + EXT);
    t.net = g(m.nt, i, 0, 2 + MAXLV) | 0;
    t.jam = g(m.jm, i, 0, 2) | 0;
    const e = Array.isArray(m.fx) && Array.isArray(m.fx[i]) ? m.fx[i] : [];
    ['burn', 'ice', 'zap', 'fog', 'sh', 'arm', 'mir', 'gd'].forEach((k, j) => (t[k] = num(e[j], 0, [4, 1, 2, 1, 60, 2, 2, 99][j]) | 0));
  });
  S.C.forEach((q, i) => (q.hp = g(m.c, i, 0, 1)));
  S.B.forEach((b, i) => (b.hp = g(m.b, i, -2000, 100)));
  S.F = (m.f || []).slice(0, 40).map(f => ({ x: num(f[0], -EXT, W + EXT), n: num(f[1], 0, 6), d: num(f[2], 1, 10) }));
  if (H0) S.H = H0;
  H0 = null;
  net.holes.push(...(Array.isArray(m.x) ? m.x : []).slice(0, 24));
  for (const e of (m.x || []).slice(0, 24)) crater(num(e[0], -EXT, W + EXT), num(e[1], -50, 2000), num(e[2], 0, 200) * DIG);
  S.rs = m.rs | 0;
  net.sums = [...net.sums, m].slice(-LOG);
  bury();
  close();
} // kept as well, in case this phone becomes the referee
/* everybody drives after a shot: each phone tells where its own tank is, the referee closes the round for all */
function squash(k) {
  if (Array.isArray(k)) for (const i of k.slice(0, 40)) if (S.B[i] && S.B[i].hp > 0) harm(S.B[i], 999);
}
function netRoll() {
  const key = S.n;
  for (const p of others()) {
    const l = logOf(p, 'mvd'),
      m = l.find(q => q.n === key);
    if (m) {
      takeRoll(m);
      return;
    }
    if (l.length && l[0].n > key) {
      tooLate();
      return;
    }
  }
  const me = S.T[net.me] || S.T[S.turn],
    said = net.pl.map((_, i) => {
      const o = i === net.me ? null : of(peerAt(i)).roll;
      return o && o.id === net.id && o.n === key ? o : null;
    }),
    k2 = key + '/' + me.x.toFixed(0) + '/' + ready + chosen;
  if (!net.watch && k2 !== net.sent && (ready || clock - net.last > 0.12)) {
    net.sent = k2;
    net.last = clock;
    send({ roll: { id: net.id, n: key, x: +me.x.toFixed(1), k: crushed, u: chosen, e: ready ? 1 : 0 } });
  }
  said.forEach((o, i) => {
    if (!o) return;
    const t = S.T[i],
      st = clamp(num(o.x, ...S.lim[i]) - t.x, -2.5, 2.5);
    t.x += st;
    t.roll += st / 5;
    squash(o.k);
  });
  if (!referee() || !ready) return;
  const open = net.pl.some((_, i) => i !== net.me && S.T[i].hp > 0 && !net.out.has(i) && here(i) && !(said[i] && said[i].e));
  if (open && S.rl > -4 - (pickNow() ? PICKT : 0)) return;
  const m = {
    n: key,
    x: S.T.map((t, i) => +(said[i] ? num(said[i].x, ...S.lim[i]) : t.x).toFixed(1)),
    u: S.T.map((t, i) => (i === net.me ? chosen : said[i] ? num(said[i].u, -1, 24) | 0 : -1)),
    k: [...crushed, ...said.flatMap(o => (o && Array.isArray(o.k) ? o.k.slice(0, 40) : []))],
  };
  takeRoll(m);
  send({ mvd: { id: net.id, s: net.mvd } });
}
function takeRoll(m) {
  ride = 0;
  if (Array.isArray(m.x)) S.T.forEach((t, i) => (t.x = num(m.x[i], ...S.lim[i])));
  squash(m.k);
  if (pickNow() && Array.isArray(m.u)) {
    const l = S.T.map((t, i) =>
      raise(i, m.u[i]) && i !== net.me ? name(i) + ': ' + (DEF[m.u[i]] ? DEF[m.u[i]].k : gunName(m.u[i], t.lv[m.u[i]])) : '',
    ).filter(Boolean);
    if (l.length) toast(l.join(' · '));
  }
  offer = null;
  upView();
  net.mvd = [...net.mvd, m].slice(-LOG);
  onward();
}
/* asleep for too long: nothing left to catch up with */
function tooLate() {
  if (net.watch) {
    ask4();
    return;
  }
  send({ quit: net.id });
  toLobby();
  say('You were away too long', 3);
}
/* players left until only one team remains: the battle ends at once */
function endNow() {
  endTry();
  if (demo || S.phase === 'guide') S = JSON.parse(keep);
  demo = false;
  shells = [];
  beamL = 0;
  plane = null;
  held = 0;
  pow = 0;
  S.raid = 0;
  net.out.forEach(i => (S.T[i].hp = 0));
  bury();
  close();
}

/* ----- watching ----- */
const LIFE = ['tk', 'gd', 'net', 'jam', 'burn', 'ice', 'zap', 'fog', 'sh', 'arm', 'mir', 'shots', 'fired'];
/* the referee hands somebody who comes in later a picture of the battle, always from the start of a turn */
function picture() {
  const r1 = v => +(+v).toFixed(1);
  return {
    st: net.st,
    ph: S.phase === 'roll' ? 1 : 0,
    n: S.n,
    t: S.turn,
    w: S.wind,
    pt: +S.pt.toFixed(3),
    tl: r1(S.tl || 0),
    rl: r1(S.rl || 0),
    ru: S.rush ? 1 : 0,
    f: S.first | 0,
    lt: S.lt,
    rs: S.rs,
    T: S.T.map(t => [r1(t.x), r1(t.a), t.dir, t.gun, t.hp, t.tg, t.ch, t.deck, t.ammo, t.lv, LIFE.map(k => t[k] | 0), t.fx | 0]),
    A: S.A.map(q => [q.hp, q.ammo]),
    B: S.B.map(b => Math.round(b.hp)),
    C: S.C.map(q => [q.x, q.y, q.w, q.a, q.amp, q.sp, q.ph, q.side, q.hp].map(v => +(+v).toFixed(3))),
    F: S.F.map(f => [r1(f.x), f.n, f.d]),
    h: net.holes,
  };
}
let snapT = 0;
function audience() {
  const v = viewers();
  for (const p of v)
    if (!net.met.has(p.peer)) {
      net.met.add(p.peer);
      if (net.id) toast(cleanName(of(p).nm) + ' is watching');
    }
  const e = $('eyes'),
    n = v.length && net.id ? String(v.length) : '';
  if (e.lastChild.textContent !== n) {
    e.lastChild.textContent = n;
    e.setAttribute('aria-label', n === '1' ? cleanName(of(v[0]).nm) + ' is watching' : n + ' people are watching');
  }
  e.hidden = !n;
  if (snapT && Date.now() > snapT) {
    snapT = 0;
    send({ snap: null });
  }
  if (!net.id || !v.length || !['aim', 'roll'].includes(S.phase) || net.hold || !referee()) return;
  const key = net.id + '/' + S.n + S.phase,
    q = v.filter(p => of(p).wn !== 1).map(p => p.peer + '/' + of(p).w);
  if (!q.length || (snapT && net.snapKey === key + q.join())) return;
  net.snapKey = key + q.join();
  snapT = Date.now() + 6000;
  send({ snap: { q, d: picture() } });
}
/* ask for a new picture */
function ask4() {
  net.wq++;
  net.id = 0;
  net.fresh = false;
  net.ws = 0;
  S.phase = 'lobby';
  send({ w: net.wq, wn: null });
  view();
}
function watchTick(dt) {
  const ps = folks();
  if (!net.id && !net.fresh) {
    const id = room.peers().find(p => p.sameTab).peer + '/' + net.wq;
    for (const p of ps) {
      const o = of(p).snap;
      if (o && Array.isArray(o.q) && o.q.includes(id) && o.d) {
        try {
          paint(o.d);
          net.fresh = true;
          send({ wn: 1 });
        } catch {
          leave();
          toast('Could not open the battle');
        }
        return true;
      }
    }
  }
  net.ws = ps.length && (net.id || net.fresh) ? 0 : net.ws + dt;
  if (net.ws > (ps.length ? 40 : net.id ? 8 : 15)) {
    leave();
    toast('The battle is over');
    return true;
  }
  return false;
}
/* build the battle from such a picture. Everything in it comes from outside, so every value is checked */
function paint(d) {
  const st = d.st,
    ok = a => Array.isArray(a);
  if (!st || ![st.pl, st.R, st.nm, st.wins, d.T, d.A, d.B, d.C].every(ok) || st.pl.length < 2 || st.pl.length > 4) throw 0;
  if ([st.R, d.T, d.A].some(a => a.length !== st.pl.length)) throw 0;
  enter(st);
  const g = (a, i, lo, hi) => num(ok(a) ? a[i] : 0, lo, hi),
    n = S.T.length;
  net.holes = (ok(d.h) ? d.h : []).slice(0, 400);
  for (const e of net.holes) crater(num(e[0], -EXT, W + EXT), num(e[1], -50, 2000), num(e[2], 0, 200) * DIG);
  S.T.forEach((t, i) => {
    const q = ok(d.T[i]) ? d.T[i] : [];
    t.x = g(q, 0, -EXT, W + EXT);
    t.a = g(q, 1, -5, 88);
    t.dir = q[2] < 0 ? -1 : 1;
    arm(i, ok(q[7]) ? q[7] : [], g(q, 6, 0, 4), ok(q[10]) ? num(q[10][0], 0, 3) : 0);
    t.gun = g(q, 3, 0, 14) | 0;
    t.hp = g(q, 4, 0, t.max);
    t.tg = g(q, 5, -1, n - 1) | 0;
    t.ammo = t.ammo.map((_, k) => g(q[8], k, 0, 99) | 0);
    t.lv = t.lv.map((_, k) => g(q[9], k, 0, MAXLV) | 0);
    LIFE.forEach((k, j) => (t[k] = g(q[10], j, 0, 99) | 0));
    t.fx = q[11] == null ? 0 : g(q, 11, -30000, 30000) | 0;
    t.y = level2(t);
    t.rip = t.hp <= 0;
  });
  S.A.forEach((q, i) => {
    q.hp = g(d.A[i], 0, 0, BASEHP);
    q.ammo = g(d.A[i], 1, 0, 15) | 0;
  });
  S.B.forEach((b, i) => (b.hp = g(d.B, i, -2000, 100)));
  S.C.forEach((q, i) => ['x', 'y', 'w', 'a', 'amp', 'sp', 'ph', 'side', 'hp'].forEach((k, j) => (q[k] = g(d.C[i], j, -EXT, W + EXT))));
  S.F = (ok(d.F) ? d.F : []).slice(0, 40).map(f => ({ x: num(f[0], -EXT, W + EXT), n: num(f[1], 0, 6), d: num(f[2], 1, 10) }));
  S.n = num(d.n, 0, 1e4) | 0;
  S.turn = num(d.t, 0, n - 1) | 0;
  S.wind = num(d.w, -30, 30);
  S.pt = num(d.pt, 0, 1e6);
  S.rush = !!d.ru;
  S.first = num(d.f, 0, n - 1) | 0;
  S.lt = (ok(d.lt) ? d.lt : []).slice(0, 4).map(v => num(v ?? -1, -1, n - 1) | 0);
  S.rs = d.rs | 0;
  shells = [];
  parts = [];
  if (d.ph) {
    roll();
    S.rl = num(d.rl, 0, ROLLT);
  } else {
    S.phase = 'aim';
    S.tl = num(d.tl, 0, 60);
  }
  view();
}

function netTick(dt) {
  if (!room) return;
  const now = Date.now();
  if (net.at && now - net.at > 2500) {
    net.back = 2.5; // this phone has slept
    net.miss = [];
  }
  net.at = now;
  net.back = Math.max(0, net.back - dt);
  if (net.watch) {
    if (watchTick(dt)) return;
  } else audience();
  const ps = folks(),
    l = leader();
  if (l && of(l).h) net.seen = true;
  const lead = leading();
  if (l && !lead) {
    const o = of(l),
      b = o.lob;
    if (b && typeof b === 'object') {
      net.set = { map: num(b.map, 0, 5) | 0, mv: num(b.mv, 0, 2) | 0, clk: b.clk !== false, teams: !!b.teams, pub: !!b.pub };
      net.tm = {};
      if (b.t && typeof b.t === 'object') for (const q of ps) if (q.peer in b.t) net.tm[q.peer] = b.t[q.peer] ? 1 : 0;
      if (b.open) net.fresh = true;
      if (b.open && (S.phase === 'over' || (net.watch && S.phase !== 'lobby'))) toLobby();
    }
    const st = o.st,
      self = ps.find(p => p.sameTab);
    if (
      st &&
      (self || (net.watch && net.fresh)) &&
      st.k > net.k &&
      Array.isArray(st.pl) &&
      Array.isArray(st.R) &&
      Array.isArray(st.nm) &&
      Array.isArray(st.wins) &&
      st.pl.length > 1 &&
      st.pl.length < 5 &&
      st.R.length === st.pl.length
    ) {
      if (net.watch || st.pl.includes(self.peer)) {
        enter(st);
        return;
      }
    }
  } else if (lead && !of(l).lob) tellLobby();
  if ((net.look += dt) > 0.3) {
    net.look = 0;
    if (S.phase === 'lobby') lobbyView();
    else if (S.phase === 'over' && lead !== net.was) {
      net.was = lead;
      view();
    }
  }
  if (!net.id || S.phase === 'lobby' || S.phase === 'over') return;
  /* who is still here? */
  const live = room.ok(),
    ref = referee();
  let changed = false;
  net.dead = live ? 0 : net.dead + dt;
  if (net.dead > 40) {
    leave();
    say('No internet. The battle has ended', 4);
    return;
  }
  net.pl.forEach((q, i) => {
    if (i === net.me) return;
    const p = peerAt(i),
      was = net.miss[i] || 0;
    if (live) net.miss[i] = here(i) ? 0 : was + dt;
    const left = room.gone(q) || (p && of(p).quit === net.id);
    if (!net.out.has(i) && (left || (ref && net.miss[i] > AWAY))) {
      net.out.add(i);
      changed = true;
      toast(name(i) + (left ? ' has left the battle' : ' was away too long'));
    } else if (was <= GRACE && net.miss[i] > GRACE && S.T[i].hp > 0 && !net.out.has(i)) toast(name(i) + ' is offline. The battle goes on');
    /* in a duel nobody has to play alone: tell when it is won */
    if (net.pl.length === 2 && net.miss[i] > GRACE + 3 && !net.out.has(i))
      say(name(i) + ' is away. You win in ' + Math.max(1, Math.ceil(AWAY - net.miss[i])) + ' s', 0.6);
  });
  for (const p of others()) {
    const o = of(p).out;
    if (o && o.id === net.id && Array.isArray(o.l)) for (const i of o.l) if (i >= 0 && i < net.pl.length) net.out.add(i | 0);
  }
  if (changed && ref) send({ out: { id: net.id, l: [...net.out] } });
  if (net.out.size && new Set(S.T.filter((t, i) => t.hp > 0 && !net.out.has(i)).map(t => t.team)).size < 2) {
    endNow();
    return;
  }
  /* nobody may keep the others waiting on the deck screen for ever */
  if (dtry != null || S.phase === 'deck') {
    net.prep += dt;
    const left = Math.ceil(PREP - net.prep);
    if (left <= 15) $('dgo').textContent = 'Battle! ' + Math.max(0, left);
    if (left <= 0) {
      look = null;
      endTry();
      if (!cur().length) decks.d[0][decks.on[0]] = BASE()[0];
      go();
    }
    return;
  }
  if (demo || S.phase === 'guide') {
    net.prep += dt;
    if (net.prep > PREP + 12) endGuide();
    return;
  }
  net.pl.forEach((q, i) => {
    if (S.T[i].armed) return;
    const o = of(peerAt(i)).deck;
    if (o && o.id === net.id && Array.isArray(o.g)) {
      arm(i, o.g, num(o.ch, 0, 4), num(o.tk, 0, 3));
      hud();
      if (S.phase === 'aim') view();
    }
  });
  if (S.phase === 'aim') {
    net.prep = PREP;
    /* wait for a phone that is asleep, and at the start for everyone to be ready */
    const w = net.pl
      .map((_, i) => i)
      .filter(
        i =>
          i !== net.me &&
          S.T[i].hp > 0 &&
          !net.out.has(i) &&
          !(net.miss[i] > GRACE) &&
          (!here(i) || (S.n === 0 && (of(peerAt(i)).rdy !== net.id || !S.T[i].armed))),
      );
    net.hold = w.map(name).join(', ');
    if (!live || net.back > 0) {
      net.hold = 'connection';
      say('Connecting again…', 0.5);
    } else if (w.length) say('Waiting for ' + net.hold + '…', 0.5);
    /* after a broken line two phones may both have closed the driving: the places of the first player count */
    const chief = folks().find(p => net.pl.includes(p.peer));
    if (chief && !chief.sameTab) {
      const m = logOf(chief, 'mvd').find(q => q.n === S.n),
        own = net.mvd.find(q => q.n === S.n);
      if (m && own && Array.isArray(m.x) && Array.isArray(own.x) && String(m.x) !== String(own.x)) {
        S.T.forEach((o, i) => i !== S.turn && (o.x = num(m.x[i], ...S.lim[i])));
        net.mvd = net.mvd.map(q => (q === own ? m : q));
      }
    }
    const t = S.T[S.turn],
      sub = others()
        .flatMap(p => logOf(p, 'log'))
        .find(q => q.n === S.n && q.by === S.turn);
    if (S.turn === net.me) {
      if (sub || (net.out.has(net.me) && !net.log.some(q => q.n === S.n))) {
        skip();
        return;
      }
      const k2 = t.a.toFixed(1) + '/' + t.gun + '/' + t.dir + '/' + t.x.toFixed(0) + '/' + t.tg;
      if (k2 !== net.sent && clock - net.last > 0.12) {
        net.sent = k2;
        net.last = clock;
        send({ aim: { id: net.id, a: +t.a.toFixed(1), g: t.gun, d: t.dir, x: +t.x.toFixed(1), t: t.tg } });
      }
      return;
    }
    if (sub) {
      skip();
      return;
    }
    const p = peerAt(S.turn),
      lg = logOf(p, 'log').filter(q => q.by == null),
      q = lg.find(e => e.n === S.n);
    if (q) {
      /* the shot counts as the shooter has seen it: all tanks stand where they stood on that phone */
      if (Array.isArray(q.xs) && q.xs.length === S.T.length) S.T.forEach((o, i) => (o.x = num(q.xs[i], ...S.lim[i])));
      if (q.x != null) t.x = num(q.x, ...S.lim[S.turn]);
      squash(q.k);
      if (q.skip) {
        skip();
        return;
      }
      const g = num(q.g, 0, 14) | 0;
      t.gun = t.ammo[g] > 0 && !t.ice ? g : 0;
      t.a = num(q.a, -5, 88);
      t.dir = q.d < 0 ? -1 : 1;
      t.tg = num(q.t, -1, 3) | 0;
      S.pt = num(q.pt, 0, 1e6);
      net.air = null;
      net.df = num(q.df, -1, net.pl.length - 1) | 0;
      fire(num(q.p, 0.03, 1));
      return;
    }
    if (lg.length >= LOG && lg[0].n > S.n) {
      tooLate();
      return;
    }
    /* nobody has to wait for a player who is gone, asleep or stuck */
    if (S.clk && !S.tl && !net.hold) net.late += dt;
    else net.late = 0;
    if (net.out.has(S.turn) || net.miss[S.turn] > GRACE || net.late > 8) {
      if (ref || net.late > 16) {
        logShot({ skip: 1, by: S.turn });
        skip();
      }
      return;
    }
    const o = of(p).aim;
    if (o && o.id === net.id) {
      t.a += (num(o.a, -5, 88) - t.a) * Math.min(1, dt * 10);
      const dr = o.d < 0 ? -1 : 1,
        g = num(o.g, 0, 14) | 0;
      if (dr !== t.dir) t.dir = dr;
      t.tg = num(o.t, -1, 3) | 0;
      if (o.x != null) {
        const st = clamp(num(o.x, ...S.lim[S.turn]) - t.x, -dt * 120, dt * 120);
        t.x += st;
        t.roll += st / 5;
      }
      if (g !== t.gun && t.ammo[g] > 0) {
        t.gun = g;
        view();
      } else deg();
    }
  } else if (S.phase === 'sync') netFinish();
}

for (const e of [$('nick'), $('nick2')])
  e.oninput = () => {
    nick = e.value.slice(0, 12);
    try {
      localStorage.setItem('tankname', nick);
    } catch {}
    send({ nm: cleanName(nick) });
  };
$('seats').onclick = e => {
  const b = e.target.closest('button');
  if (!b || !leading()) return;
  const c = crew();
  c.forEach((p, i) => (net.tm[p.peer] = teamOf(p, i)));
  const p = c[+b.dataset.i];
  if (p) net.tm[p.peer] = 1 - net.tm[p.peer];
  tellLobby();
};
for (const [id, key] of [
  ['fmt', 'teams'],
  ['lmap', 'map'],
  ['lmv', 'mv'],
])
  $(id).onclick = e => {
    const b = e.target.closest('button');
    if (!b || !leading()) return;
    net.set[key] = key === 'teams' ? b.dataset.i === '1' : +b.dataset.i;
    if (key === 'map') {
      S.map = net.set.map;
      land();
    }
    tellLobby();
  };
$('lgo').onclick = () => {
  if (leading()) match();
};
$('room').onclick = () => {
  if (net) toLobby();
};
