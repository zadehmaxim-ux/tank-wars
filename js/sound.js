/* ===== sound: two pieces of music, two short tunes and drawn-in-code effects, each group with its own volume ===== */
const AU = { menu: 0.7, battle: 0.5, fx: 0.85, on: { menu: true, battle: false, fx: true }, v: 2 }; // music in battle only for those who switch it on
try {
  const o = JSON.parse(localStorage.getItem('tankaudio') || 'null');
  if (o)
    for (const q of ['menu', 'battle', 'fx']) {
      AU[q] = clamp(Number(o[q]) || 0, 0, 1);
      AU.on[q] = !o.on || o.on[q] !== false;
      if (q === 'battle' && o.v !== 2) AU.on[q] = false; // saved before that became the rule
    }
} catch {}
const LOOP = { menu: 80, battle: 57.6, rush: (96 * 60) / 132 };
let AC = null,
  bus = {},
  tunes = {},
  playing = {},
  wantNow = null,
  hiss = null,
  tryT = 0;
const level = q => (AU.on[q] ? AU[q] ** 1.6 : 0);
function wake() {
  if (!AC) {
    try {
      AC = new (window.AudioContext || webkitAudioContext)();
    } catch {
      return;
    }
    const lim = AC.createDynamicsCompressor();
    lim.threshold.value = -9;
    lim.ratio.value = 8;
    lim.attack.value = 0.002;
    lim.release.value = 0.18;
    lim.connect(AC.destination);
    for (const q of ['menu', 'battle', 'fx']) {
      bus[q] = AC.createGain();
      bus[q].gain.value = level(q);
      bus[q].connect(lim);
    }
    const n = AC.sampleRate * 2;
    hiss = AC.createBuffer(1, n, AC.sampleRate);
    const d = hiss.getChannelData(0);
    for (let i = 0; i < n; i++) d[i] = Math.random() * 2 - 1;
    tune();
  }
  if (AC.state !== 'running' && !document.hidden) AC.resume().catch(() => {});
}
for (const e of ['pointerdown', 'pointerup', 'keydown']) addEventListener(e, wake, true);
document.addEventListener('visibilitychange', () => {
  if (AC) document.hidden ? AC.suspend() : AC.resume().catch(() => {});
});
async function load3(n) {
  if (tunes[n]) return tunes[n];
  return (tunes[n] = (async () => {
    let b;
    if (window.tankTunes) {
      const t = atob(window.tankTunes[n]);
      b = new Uint8Array(t.length);
      for (let i = 0; i < t.length; i++) b[i] = t.charCodeAt(i);
      b = b.buffer;
    } else b = await (await fetch('audio/' + n + '.mp3')).arrayBuffer();
    return AC.decodeAudioData(b);
  })().catch(() => {
    tunes[n] = null;
    return null;
  }));
}
/* which music belongs to this moment; changes fade over */
function tune(force) {
  const p = dtry != null ? 'menu' : S.phase,
    w = force || (['menu', 'lobby'].includes(p) || p === 'deck' ? 'menu' : p === 'over' ? null : S.rush ? 'rush' : 'battle');
  if (!AC || w === wantNow) return;
  wantNow = w;
  for (const q in playing)
    if (q !== w) {
      const o = playing[q];
      delete playing[q];
      o.g.gain.setTargetAtTime(0, AC.currentTime, 0.35);
      o.s.stop(AC.currentTime + 2);
    }
  if (w)
    load3(w).then(b => {
      if (!b || wantNow !== w || playing[w]) return;
      const s = AC.createBufferSource(),
        g = AC.createGain();
      s.buffer = b;
      s.loop = true;
      s.loopStart = 0.25;
      s.loopEnd = 0.25 + LOOP[w];
      g.gain.value = 0;
      g.gain.setTargetAtTime(1, AC.currentTime, w === 'battle' ? 0.7 : 0.05);
      s.connect(g).connect(bus[w === 'rush' ? 'battle' : w]);
      s.start(0, 0.25);
      playing[w] = { s, g };
    });
}
function sting(n) {
  if (AC)
    load3(n).then(b => {
      if (!b || S.phase !== 'over') return;
      const s = AC.createBufferSource();
      s.buffer = b;
      s.connect(bus.fx); // the short tune at the end counts as an effect
      s.start();
    });
}
function setVol() {
  for (const q in bus) bus[q].gain.setTargetAtTime(level(q), AC.currentTime, 0.03);
  try {
    localStorage.setItem('tankaudio', JSON.stringify(AU));
  } catch {}
}
const ok = () => !hush && AC && AC.state === 'running' && level('fx') > 0;
const env = (g, v, t, at, len) => {
  g.gain.setValueAtTime(0.0001, t);
  g.gain.exponentialRampToValueAtTime(Math.max(0.0002, v), t + at);
  g.gain.exponentialRampToValueAtTime(0.0001, t + len);
};
function wind(len, f0, f1, v, o = {}) {
  if (!ok()) return;
  const t = AC.currentTime + (o.t || 0),
    s = AC.createBufferSource(),
    q = AC.createBiquadFilter(),
    g = AC.createGain();
  s.buffer = hiss;
  s.loop = true;
  q.type = o.k || 'lowpass';
  q.Q.value = o.q || 0.7;
  q.frequency.setValueAtTime(f0, t);
  q.frequency.exponentialRampToValueAtTime(f1, t + len);
  env(g, v, t, o.at || 0.004, len);
  s.connect(q).connect(g).connect(bus.fx);
  s.start(t, Math.random());
  s.stop(t + len + 0.05);
}
function tone(k, len, f0, f1, v, o = {}) {
  if (!ok()) return;
  const t = AC.currentTime + (o.t || 0),
    s = AC.createOscillator(),
    g = AC.createGain();
  s.type = k;
  s.frequency.setValueAtTime(f0, t);
  s.frequency.exponentialRampToValueAtTime(f1, t + len);
  env(g, v, t, o.at || 0.004, len);
  let out = s;
  if (o.lp) {
    const q = AC.createBiquadFilter();
    q.type = 'lowpass';
    q.frequency.value = o.lp;
    s.connect(q);
    out = q;
  }
  out.connect(g).connect(bus.fx);
  s.start(t);
  s.stop(t + len + 0.05);
}
const sfx = {
  air() {
    tone('sawtooth', 0.4, 3200, 420, 0.2, { lp: 5000 });
    tone('sine', 0.4, 900, 200, 0.2);
  },
  rush() {
    for (const [t, f] of [
      [0, 349],
      [0.16, 349],
      [0.32, 466],
      [0.5, 698],
    ])
      for (const d of [1, 1.006, 0.5]) tone('sawtooth', t === 0.5 ? 0.95 : 0.15, f * d, f * d, 0.17, { t, lp: 2600, at: 0.012 });
    tone('sine', 0.7, 120, 36, 0.9, { t: 0.5 });
    wind(1.1, 7000, 2500, 0.35, { k: 'highpass', t: 0.5 });
  },
  click() {
    tone('triangle', 0.07, 620, 980, 0.16);
    wind(0.03, 5000, 2500, 0.05, { k: 'highpass' });
  },
  add() {
    tone('triangle', 0.09, 520, 880, 0.2);
    tone('triangle', 0.12, 880, 1320, 0.16, { t: 0.06 });
  },
  take() {
    tone('triangle', 0.13, 760, 380, 0.2);
  },
  no() {
    tone('square', 0.1, 190, 170, 0.1, { lp: 900 });
    tone('square', 0.14, 150, 130, 0.1, { t: 0.11, lp: 900 });
  },
  go() {
    for (let i = 0; i < 7; i++) wind(0.07, 3800, 1600, 0.1 + i * 0.025, { k: 'bandpass', q: 0.6, t: i * 0.055 });
    tone('sine', 0.35, 130, 48, 0.7, { t: 0.4 });
    wind(0.5, 6000, 2500, 0.2, { k: 'highpass', t: 0.4 });
  },
  fire(i) {
    const g = GUNS[i];
    if (g.laser) {
      tone('sawtooth', 0.55, 2400, 240, 0.2, { lp: 4200 });
      tone('square', 0.4, 1300, 160, 0.1, { t: 0.02, lp: 3000 });
      tone('sine', 0.6, 210, 60, 0.5);
      return;
    }
    const b = i === 2 ? 1.35 : i === 1 || i === 8 ? 0.75 : 1;
    tone('sine', 0.3 * b, 190, 42, 0.95 * b);
    wind(0.38 * b, 3600, 160, 0.85 * b);
    wind(0.09, 7000, 3000, 0.3, { k: 'highpass' });
    if (i === 1 || i === 9) wind(0.7, 900, 3200, 0.25, { k: 'bandpass', q: 1.4, at: 0.08 });
    if (i === 8) for (let j = 1; j < 4; j++) wind(0.12, 3000, 400, 0.5, { t: j * 0.07 });
  },
  boom(r) {
    const z = clamp(r / 92, 0.2, 1.4);
    tone('sine', 0.35 + z * 0.75, 125 - z * 28, 28, 0.55 + z * 0.6);
    wind(0.4 + z * 1.1, 2400 + z * 1200, 70, 0.4 + z * 0.55);
    wind(0.12, 6500, 1800, 0.35 * z, { k: 'bandpass', q: 0.5 });
    for (let i = 0; i < 4 + z * 6; i++) wind(0.05, 3500, 900, 0.13 * z, { k: 'bandpass', q: 2, t: 0.15 + Math.random() * (0.3 + z * 0.7) });
  },
  metal() {
    for (const [f, v, l] of [
      [523, 0.13, 0.55],
      [1187, 0.1, 0.42],
      [1893, 0.08, 0.3],
      [3110, 0.05, 0.18],
    ])
      tone('triangle', l, f, f * 0.985, v);
    wind(0.05, 6000, 3000, 0.25, { k: 'highpass' });
  },
  bounce() {
    tone('sine', 0.2, 150, 430, 0.45);
    tone('triangle', 0.12, 300, 620, 0.12, { t: 0.02 });
  },
  brick() {
    for (let i = 0; i < 7; i++) wind(0.09, 1500 - i * 120, 380, 0.4, { k: 'bandpass', q: 1.2, t: i * 0.045 + Math.random() * 0.02 });
    tone('sine', 0.25, 110, 50, 0.5);
  },
  split() {
    for (let i = 0; i < 3; i++) tone('triangle', 0.09, 900 + i * 260, 1500 + i * 260, 0.16, { t: i * 0.05 });
  },
  engine() {
    for (const d of [0, 1.7]) tone('sawtooth', 1.9, 44 + d, 62 + d, 0.34, { at: 0.3, lp: 260 });
    for (let i = 0; i < 16; i++) wind(0.05, 1900, 900, 0.07, { k: 'bandpass', q: 3, t: 0.12 + i * 0.105 });
  },
  plane() {
    for (const d of [0, 2.4, 5]) tone('sawtooth', 2.3, 118 + d, 82 + d, 0.2, { at: 0.9, lp: 700 });
    wind(2.2, 500, 260, 0.25, { k: 'bandpass', q: 0.8, at: 0.9 });
  },
  net() {
    wind(0.4, 700, 3800, 0.35, { k: 'bandpass', q: 1.6, at: 0.12 });
    tone('triangle', 0.2, 340, 170, 0.2, { t: 0.2 });
  },
  jam() {
    for (let i = 0; i < 7; i++) tone('square', 0.05, 80 + Math.random() * 420, 70, 0.12, { t: i * 0.055, lp: 2600 });
  },
  /* every face has a sound of its own, deeper or higher with the character */
  face(k, ch) {
    const c = [0.8, 1.2, 1.45, 0.66, 1][ch];
    if (k === 0) {
      /* growl and a boiling kettle */
      for (let i = 0; i < 9; i++) tone('sawtooth', 0.09, (105 + (i % 2) * 34) * c, 82 * c, 0.3, { t: i * 0.07, lp: 900 });
      tone('sine', 0.9, 1300 * c, 2500 * c, 0.07, { t: 0.25, at: 0.3 });
      wind(1, 2500, 7000, 0.22, { k: 'highpass', t: 0.2, at: 0.3 });
    } else if (k === 1) {
      /* fanfare */
      [523, 659, 784, 1047].forEach((f, i) => {
        tone('square', i === 3 ? 0.55 : 0.13, f * c, f * c, 0.12, { t: i * 0.12, lp: 3200 });
        tone('triangle', i === 3 ? 0.6 : 0.14, f * c * 1.5, f * c * 1.5, 0.12, { t: i * 0.12 });
      });
      for (let i = 0; i < 6; i++) tone('sine', 0.12, 2200 + i * 330, 2500 + i * 330, 0.05, { t: 0.4 + i * 0.06 });
    } else if (k === 2) {
      /* nana nanana */
      [392, 330, 440, 392, 330].forEach((f, i) =>
        tone('triangle', i === 4 ? 0.36 : 0.17, f * 1.5 * c, f * 1.42 * c, 0.32, { t: i * 0.18, at: 0.02 }),
      );
    } else if (k === 3) {
      /* three sobs, each lower */
      for (let i = 0; i < 3; i++) {
        tone('sawtooth', 0.34, (640 - i * 90) * c, (360 - i * 60) * c, 0.2, { t: i * 0.36, at: 0.05, lp: 1300 });
        tone('sine', 0.34, (650 - i * 90) * c, (365 - i * 60) * c, 0.2, { t: i * 0.36, at: 0.05 });
      }
    } else {
      /* dum, dum, dumm */
      [0, 0.24, 0.48].forEach((t, i) => {
        tone('sine', i === 2 ? 0.8 : 0.2, 120 * c, 46, 0.85, { t });
        tone('sawtooth', i === 2 ? 0.85 : 0.18, (i === 2 ? 98 : 131) * c, (i === 2 ? 92 : 128) * c, 0.24, { t, lp: 800 });
        wind(0.08, 1800, 500, 0.35, { t });
      });
    }
  },
  tick() {
    tone('square', 0.045, 1150, 1050, 0.09, { lp: 3000 });
  },
  late() {
    tone('square', 0.18, 330, 320, 0.13, { lp: 1500 });
    tone('square', 0.32, 233, 225, 0.13, { t: 0.2, lp: 1500 });
  },
};
/* a rising hum while the power fills, and the falling whistle of a shell in the air */
let hum = null,
  whis = null;
const hold = (k, f, v, lp) => {
    if (!ok()) return null;
    const s = AC.createOscillator(),
      g = AC.createGain(),
      q = AC.createBiquadFilter();
    s.type = k;
    s.frequency.value = f;
    q.type = 'lowpass';
    q.frequency.value = lp;
    g.gain.value = 0;
    g.gain.setTargetAtTime(v, AC.currentTime, 0.05);
    s.connect(q).connect(g).connect(bus.fx);
    s.start();
    return { s, g };
  },
  drop3 = h => {
    if (h) {
      h.g.gain.setTargetAtTime(0, AC.currentTime, 0.03);
      h.s.stop(AC.currentTime + 0.25);
    }
    return null;
  };
function drone() {
  if (!AC) return;
  if (S.phase === 'charge' || (S.phase === 'ai' && pow > 0)) {
    hum = hum || hold('sawtooth', 120, 0.1, 900);
    if (hum) hum.s.frequency.setTargetAtTime(110 + pow * 430, AC.currentTime, 0.02);
  } else if (hum) hum = drop3(hum);
  const s = S.phase === 'fly' && shells.find(q => !(q.delay > 0) && !GUNS[q.g].laser);
  if (s) {
    whis = whis || hold('sine', 900, 0.05, 4000);
    if (whis) whis.s.frequency.setTargetAtTime(clamp(820 + s.vy * 1.15, 300, 1700), AC.currentTime, 0.03);
  } else if (whis) whis = drop3(whis);
}
