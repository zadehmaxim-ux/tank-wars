/* a phone that has slept often keeps a dead line without noticing it: hang up and dial again */
const redial = list => {
  let t = 0;
  const f = () => {
    if (document.hidden) t = Date.now();
    else if (t && Date.now() - t > 8000) for (const c of list) if (c.connected && c.stream) c.stream.destroy();
  };
  document.addEventListener('visibilitychange', f);
  return () => document.removeEventListener('visibilitychange', f);
};
/* The live connection of a room. Every phone sends its small game state through two free public message servers at once,
   so one of them being down does not stop a battle. Sent are only the room code, the nickname and the moves. */
window.tankV = 12; // phones with different numbers cannot play together
const brokers = () => window.tankServers || ['wss://broker.emqx.io:8084/mqtt', 'wss://broker.hivemq.com:8884/mqtt'];
window.tankRoom = code => {
  const LIST = brokers();
  const FAST = ['aim', 'fl']; // these change many times a second and are sent on their own, without the rest
  const me = Array.from(crypto.getRandomValues(new Uint8Array(8)), b => b.toString(16).padStart(2, '0')).join(''),
    topic = 'jang-tank-7f3k/' + (TESTING ? 'n' : 'v') + window.tankV + '/' + code,
    state = {},
    P = new Map(),
    gone = new Map(); // phones that closed the page or left on purpose
  let seq = 0,
    ear = 0, // when this phone last heard anything, its own messages included
    due = null,
    all = false,
    quick = new Set(),
    stop = false;
  const cs = LIST.map(u => {
    const c = mqtt.connect(u, { reconnectPeriod: 1200, connectTimeout: 8000, keepalive: 15, clean: true, queueQoSZero: false });
    c.on('connect', () => c.subscribe(topic, () => out(true)));
    c.on('error', () => {});
    c.on('message', (t, b) => hear(b));
    return c;
  });
  const calm = redial(cs);
  const post = o => {
    const m = JSON.stringify(o);
    for (const c of cs) if (c.connected) c.publish(topic, m);
  };
  const out = full => {
    if (stop) return;
    /* zz: this phone is in a battle but the game stands still, because the screen is off or another app is open */
    if (window.tankStill && window.tankStill()) state.zz = 1;
    else delete state.zz;
    if (full) post({ p: me, s: ++seq, d: state });
    else post({ p: me, s: ++seq, q: Object.fromEntries([...quick].map(k => [k, state[k] ?? null])) });
    quick.clear();
  };
  const hear = b => {
    let m;
    try {
      if (b.length > 24000) return;
      m = JSON.parse(b.toString());
    } catch {
      return;
    }
    if (!m || typeof m.p !== 'string') return;
    ear = Date.now();
    if (m.p === me) return;
    if (m.bye) {
      P.delete(m.p);
      if (gone.size < 60) gone.set(m.p, Number(m.s) || 0);
      return;
    }
    if (gone.has(m.p)) {
      if (!(m.s > gone.get(m.p))) return;
      gone.delete(m.p);
    }
    const o = P.get(m.p);
    if (o && !(m.s > o.s)) return;
    if (m.q && typeof m.q === 'object') {
      if (!o) return;
      for (const k of FAST) if (k in m.q) o.presence[k] = m.q[k];
      delete o.presence.zz;
      o.s = m.s;
      o.at = Date.now();
      return;
    }
    if (!m.d || typeof m.d !== 'object' || (!o && P.size > 12)) return;
    P.set(m.p, { peer: m.p, sameTab: false, presence: m.d, s: m.s, at: Date.now() });
    if (!o) out(true);
  };
  const beat = setInterval(() => out(true), 2500);
  const bye = () => post({ p: me, bye: 1, s: ++seq });
  const back = () => out(true);
  document.addEventListener('visibilitychange', back);
  addEventListener('pagehide', bye);
  return {
    /* connected and really hearing something: a dead line often still looks open */
    ok: () => cs.some(c => c.connected) && Date.now() - ear < 7000,
    gone: p => gone.has(p),
    peers() {
      const n = Date.now();
      for (const [k, p] of P) if (n - p.at > 10000) P.delete(k);
      return [{ peer: me, sameTab: true, presence: state }, ...P.values()];
    },
    presence(q) {
      for (const k in q) {
        if (q[k] === null) delete state[k];
        else state[k] = q[k];
        if (FAST.includes(k)) quick.add(k);
        else all = true;
      }
      if (!due)
        due = setTimeout(() => {
          due = null;
          const f = all;
          all = false;
          out(f);
        }, 60);
    },
    close() {
      bye();
      stop = true;
      clearInterval(beat);
      calm();
      document.removeEventListener('visibilitychange', back);
      removeEventListener('pagehide', bye);
      setTimeout(() => cs.forEach(c => c.end(true)), 300);
    },
  };
};

/* The meeting place of everybody who has the game open. "hello" goes to all, "tell" to one player and is repeated until it has arrived */
window.tankHall = (me, onHello, onTell, onBye, onReady = () => {}) => {
  const base = 'jang-tank-7f3k/hall1' + (TESTING ? 'n' : ''),
    mine = base + '/' + me,
    ID = /^[0-9a-f]{16}$/,
    had = new Set(),
    wait = new Map();
  const cs = brokers().map(u => {
    const c = mqtt.connect(u, { reconnectPeriod: 1200, connectTimeout: 8000, keepalive: 15, clean: true, queueQoSZero: false });
    c.on('connect', () => c.subscribe([base, mine], () => onReady()));
    c.on('error', () => {});
    c.on('message', (t, b) => hear(t, b));
    return c;
  });
  redial(cs);
  const post = (topic, o) => {
    const m = JSON.stringify(o);
    for (const c of cs) if (c.connected) c.publish(topic, m);
  };
  const once = k => {
    if (had.has(k)) return false;
    had.add(k);
    if (had.size > 600) had.delete(had.values().next().value);
    return true;
  };
  const key = () => Array.from(crypto.getRandomValues(new Uint8Array(6)), b => b.toString(36)).join('');
  function hello(o) {
    post(base, { ...o, p: me, v: window.tankV, i: key() });
  }
  function hear(t, b) {
    let m;
    try {
      if (b.length > 1500) return;
      m = JSON.parse(b.toString());
    } catch {
      return;
    }
    if (!m || typeof m !== 'object' || !ID.test(m.p) || m.p === me || typeof m.i !== 'string' || m.i.length > 24) return;
    if (t === mine) {
      if (m.ok) {
        wait.delete(m.ok);
        return;
      }
      post(base + '/' + m.p, { p: me, i: key(), ok: m.i });
      if (once(m.p + m.i)) onTell(m.p, m);
    } else if (once(m.p + m.i)) m.bye ? onBye(m.p) : onHello(m.p, m);
  }
  setInterval(() => {
    for (const [i, w] of wait) {
      if (w.n++ > 6) wait.delete(i);
      else post(w.to, w.m);
    }
  }, 1500);
  addEventListener('pagehide', () => post(base, { p: me, bye: 1, i: key() }));
  return {
    ok: () => cs.some(c => c.connected),
    hello,
    tell(to, o) {
      const i = key(),
        w = { to: base + '/' + to, m: { ...o, p: me, i }, n: 0 };
      wait.set(i, w);
      post(w.to, w.m);
    },
  };
};
