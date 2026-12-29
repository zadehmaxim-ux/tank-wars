/* The live connection of a room. Every phone sends its small game state through two free public message servers at once,
   so one of them being down does not stop a battle. Sent are only the room code, the nickname and the moves. */
window.tankRoom = code => {
  const LIST = window.tankServers || ['wss://broker.emqx.io:8084/mqtt', 'wss://broker.hivemq.com:8884/mqtt'];
  const FAST = ['aim', 'fl']; // these change many times a second and are sent on their own, without the rest
  const me = Array.from(crypto.getRandomValues(new Uint8Array(8)), b => b.toString(16).padStart(2, '0')).join(''),
    topic = 'jang-tank-7f3k/v3/' + code,
    state = {},
    P = new Map();
  let seq = 0,
    due = null,
    all = false,
    quick = new Set(),
    stop = false;
  const cs = LIST.map(u => {
    const c = mqtt.connect(u, { reconnectPeriod: 2500, connectTimeout: 8000, clean: true, queueQoSZero: false });
    c.on('connect', () => c.subscribe(topic, () => out(true)));
    c.on('error', () => {});
    c.on('message', (t, b) => hear(b));
    return c;
  });
  const post = o => {
    const m = JSON.stringify(o);
    for (const c of cs) if (c.connected) c.publish(topic, m);
  };
  const out = full => {
    if (stop) return;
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
    if (!m || typeof m.p !== 'string' || m.p === me) return;
    if (m.bye) {
      P.delete(m.p);
      return;
    }
    const o = P.get(m.p);
    if (o && !(m.s > o.s)) return;
    if (m.q && typeof m.q === 'object') {
      if (!o) return;
      for (const k of FAST) if (k in m.q) o.presence[k] = m.q[k];
      o.s = m.s;
      o.at = Date.now();
      return;
    }
    if (!m.d || typeof m.d !== 'object' || (!o && P.size > 12)) return;
    P.set(m.p, { peer: m.p, sameTab: false, presence: m.d, s: m.s, at: Date.now() });
    if (!o) out(true);
  };
  const beat = setInterval(() => out(true), 2500);
  const bye = () => post({ p: me, bye: 1 });
  const back = () => {
    if (!document.hidden) out(true);
  };
  document.addEventListener('visibilitychange', back);
  addEventListener('pagehide', bye);
  return {
    ok: () => cs.some(c => c.connected),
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
      document.removeEventListener('visibilitychange', back);
      removeEventListener('pagehide', bye);
      setTimeout(() => cs.forEach(c => c.end(true)), 300);
    },
  };
};
