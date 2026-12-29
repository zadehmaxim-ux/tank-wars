/* ===== drawing ===== */
let cw = 1,
  ch = 1,
  k = 1,
  ox = 0;
function size() {
  const d = Math.min(2, devicePixelRatio || 1);
  cw = cv.clientWidth;
  ch = cv.clientHeight;
  cv.width = cw * d;
  cv.height = ch * d;
  if (G) G.resize(cw, ch);
  k = Math.min(cw / W, ch / 560);
  ox = (cw - W * k) / 2;
  c.setTransform(d, 0, 0, d, 0, 0);
}
function ridge(col, base, amp, f, o) {
  c.fillStyle = col;
  c.beginPath();
  c.moveTo(0, ch);
  for (let x = 0; x <= cw + 8; x += 8) {
    const u = (x / k) * f + o + seed;
    c.lineTo(x, ch - k * (base + amp * (Math.sin(u) + 0.55 * Math.sin(u * 2.3 + 1) + 0.25 * Math.sin(u * 5.1))));
  }
  c.lineTo(cw, ch);
  c.fill();
}
const ry = (x, base, amp, f, o) => {
  const u = (x / k) * f + o + seed;
  return ch - k * (base + amp * (Math.sin(u) + 0.55 * Math.sin(u * 2.3 + 1) + 0.25 * Math.sin(u * 5.1)));
};
function deco() {
  const d = M().deco,
    col = M().far[1];
  if (!d) return;
  const q = Math.max(0.42, k);
  c.fillStyle = c.strokeStyle = col;
  const step = (d === 'city' ? 62 : d === 'front' ? 74 : 58) * q;
  for (let i = 0; i * step < cw + step; i++) {
    const h = ((i * 7919 + Math.floor(seed * 31)) % 97) / 97,
      x = i * step + h * 20 * q,
      y = ry(x, 190, 38, 0.016, 4) + 8 * q;
    if (d === 'city') {
      const w = (38 + h * 26) * q,
        H = (80 + h * 150) * q;
      c.beginPath();
      c.moveTo(x, y + 60 * q);
      c.lineTo(x, y - H);
      c.lineTo(x + w * 0.25, y - H - 14 * q);
      c.lineTo(x + w * 0.4, y - H + 16 * q);
      c.lineTo(x + w * 0.65, y - H + 4 * q);
      c.lineTo(x + w * 0.75, y - H + 34 * q);
      c.lineTo(x + w, y - H + 26 * q);
      c.lineTo(x + w, y + 60 * q);
      c.fill();
      c.fillStyle = '#f2a98a77';
      for (let a = 0; a < 3; a++)
        for (let b = 1; b < H / q / 26; b++)
          if ((a * 3 + b * 5 + i) % 4) c.fillRect(x + w * (0.16 + a * 0.27), y - H + (18 + b * 24) * q, w * 0.14, 11 * q);
      c.fillStyle = col;
    } else if (d === 'front') {
      c.lineWidth = 5 * q;
      c.beginPath();
      c.moveTo(x, y + 10 * q);
      c.lineTo(x + h * 8 * q, y - (45 + h * 30) * q);
      c.moveTo(x + 3 * q, y - 26 * q);
      c.lineTo(x + 20 * q, y - 46 * q);
      c.moveTo(x + 2 * q, y - 34 * q);
      c.lineTo(x - 14 * q, y - 50 * q);
      c.stroke();
      if (i % 3 === 1)
        for (let j = 0; j < 9; j++) {
          c.globalAlpha = 0.3 * (1 - j / 9);
          c.fillStyle = '#3a3430';
          c.beginPath();
          c.arc(x + j * (5 + S.wind * 0.4) * q + Math.sin(clock * 0.8 + j) * 4 * q, y - (20 + j * 24) * q, (10 + j * 4.5) * q, 0, 7);
          c.fill();
        }
      c.globalAlpha = 1;
      c.fillStyle = col;
    } else if (d === 'pine')
      for (let j = 0; j < 3; j++) {
        const w = (20 - j * 5) * q * (0.7 + h * 0.6),
          t = y - j * 15 * q;
        c.beginPath();
        c.moveTo(x - w, t);
        c.lineTo(x + w, t);
        c.lineTo(x, t - 26 * q);
        c.fill();
      }
    else if (d === 'tree') {
      c.fillRect(x - 3 * q, y - 30 * q, 6 * q, 34 * q);
      c.beginPath();
      c.arc(x, y - 40 * q, (15 + h * 9) * q, 0, 7);
      c.arc(x + 13 * q, y - 31 * q, 12 * q, 0, 7);
      c.arc(x - 13 * q, y - 30 * q, 12 * q, 0, 7);
      c.fill();
    } else if (i % 2) {
      c.lineWidth = 8 * q;
      c.lineCap = 'round';
      c.lineJoin = 'round';
      c.beginPath();
      c.moveTo(x, y + 6 * q);
      c.lineTo(x, y - 52 * q);
      c.moveTo(x, y - 18 * q);
      c.lineTo(x + 16 * q, y - 18 * q);
      c.lineTo(x + 16 * q, y - 36 * q);
      c.moveTo(x, y - 26 * q);
      c.lineTo(x - 15 * q, y - 26 * q);
      c.lineTo(x - 15 * q, y - 42 * q);
      c.stroke();
      c.lineCap = 'butt';
    }
  }
}
function plate(q) {
  if (q.hp <= 0) return;
  c.save();
  c.translate(q.x, -q.y);
  c.rotate(-q.a);
  const w = q.w,
    bl = Math.sin(clock * 40) * 9;
  for (const x of [-w / 2 + 10, w / 2 - 10]) {
    c.strokeStyle = '#23282c';
    c.lineWidth = 3;
    c.beginPath();
    c.moveTo(x, -4);
    c.lineTo(x, -17);
    c.stroke();
    c.lineWidth = 3.5;
    c.beginPath();
    c.moveTo(x - bl - 3, -18);
    c.lineTo(x + bl + 3, -18);
    c.stroke();
  }
  c.fillStyle = '#23282c';
  c.beginPath();
  c.roundRect(-w / 2 - 2, -8, w + 4, 16, 5);
  c.fill();
  c.fillStyle = '#b9c4cc';
  c.beginPath();
  c.roundRect(-w / 2, -6, w, 12, 4);
  c.fill();
  c.fillStyle = '#7f8b94';
  c.fillRect(-w / 2 + 2, 1, w - 4, 4);
  c.fillStyle = '#ffc83d';
  for (let x = -w / 2 + 8; x < w / 2 - 10; x += 18) c.fillRect(x, -5, 8, 5);
  c.restore();
}
function marks(t) {
  if (t.hp <= 0) return;
  c.save();
  c.translate(t.x, -t.y - 14);
  if (t.net > 0) {
    for (const [col, lw] of [
      ['#0a2b14', 5],
      ['#d9ffe2', 2],
    ]) {
      c.strokeStyle = col;
      c.lineWidth = lw;
      c.beginPath();
      c.moveTo(-42, 16);
      c.quadraticCurveTo(0, -62, 42, 16);
      for (let i = -3; i <= 3; i++) {
        c.moveTo(i * 5, -22 + Math.abs(i) * 2);
        c.quadraticCurveTo(i * 9, -4, i * 12, 16);
      }
      for (const y of [-12, 0, 10]) {
        const x = Math.sqrt(Math.max(0, (y + 24) / 40)) * 39;
        c.moveTo(-x, y);
        c.quadraticCurveTo(0, y + 7, x, y);
      }
      c.stroke();
    }
  }
  if (t.jam)
    for (let i = 0; i < 3; i++) {
      const a = clock * 3 + i * 2.1,
        x = Math.cos(a) * 38,
        y = -12 + Math.sin(a) * 22;
      for (const [col, lw] of [
        ['#2a0f55', 6],
        ['#e3ccff', 2.6],
      ]) {
        c.strokeStyle = col;
        c.lineWidth = lw;
        c.lineJoin = 'round';
        c.beginPath();
        c.moveTo(x - 4, y - 9);
        c.lineTo(x + 4, y - 2);
        c.lineTo(x - 4, y + 2);
        c.lineTo(x + 4, y + 10);
        c.stroke();
      }
    }
  c.restore();
}
function beam() {
  if (beamL <= 0) return;
  const p = S.phase === 'fly' ? trail : lastTrail,
    t = S.T[S.turn];
  if (p.length < 2) return;
  const col = beamCol,
    a = clamp(beamL * 1.6, 0, 1);
  c.lineJoin = 'round';
  c.lineCap = 'round';
  for (const [k2, w, al] of [
    [col, 20, 0.3],
    [col, 10, 0.8],
    ['#fff', 4, 1],
  ]) {
    c.globalAlpha = al * a;
    c.strokeStyle = k2;
    c.lineWidth = w;
    c.beginPath();
    p.forEach((q, i) => (i ? c.lineTo(q[0], -q[1]) : c.moveTo(q[0], -q[1])));
    c.stroke();
  }
  c.globalAlpha = 1;
  c.lineCap = 'butt';
}
function jet() {
  if (!plane) return;
  c.save();
  c.translate(plane.x, -plane.y);
  c.scale(plane.d, 1);
  c.lineWidth = 5;
  c.strokeStyle = '#fff';
  c.fillStyle = '#38424a';
  c.beginPath();
  c.moveTo(62, 0);
  c.quadraticCurveTo(40, -13, 0, -11);
  c.lineTo(-44, -9);
  c.lineTo(-60, -32);
  c.lineTo(-70, -32);
  c.lineTo(-62, 0);
  c.quadraticCurveTo(-20, 13, 20, 10);
  c.quadraticCurveTo(48, 9, 62, 0);
  c.closePath();
  c.stroke();
  c.fill();
  c.fillStyle = '#8fd3f2';
  c.beginPath();
  c.ellipse(34, -6, 11, 4.5, 0.2, 0, 7);
  c.fill();
  c.fillStyle = '#1f272d';
  c.beginPath();
  c.moveTo(14, 1);
  c.lineTo(-24, 18);
  c.lineTo(-34, 18);
  c.lineTo(-16, 1);
  c.fill();
  c.restore();
}
function cover(b) {
  if (b.hp <= 0) return;
  const y = gy(b.x),
    f = b.hp / b.m;
  c.save();
  c.translate(b.x, -y + 5);
  if (b.k === 'sand') {
    const rows = Math.round(b.h / 9);
    for (let r = 0; r < rows; r++) {
      const n = rows - r + 1,
        w = (b.w + 16) / (rows + 0.6);
      for (let j = 0; j < n; j++) {
        if (f < 0.55 && r === rows - 1 && j % 2) continue;
        const x = (j - (n - 1) / 2) * w,
          Y = -5 - r * 9.5;
        c.fillStyle = '#7d6236';
        c.beginPath();
        c.roundRect(x - w / 2, Y - 5, w, 11, 5);
        c.fill();
        c.fillStyle = (r + j) % 2 ? '#d9b97c' : '#c8a566';
        c.beginPath();
        c.roundRect(x - w / 2 + 1, Y - 5, w - 2, 8.5, 4.5);
        c.fill();
      }
    }
  } else {
    const w = b.w + 4,
      H = b.h + 5,
      g = S.map === 1 || S.map === 5;
    c.beginPath();
    c.moveTo(-w / 2, 0);
    c.lineTo(-w / 2, -H + 6);
    c.lineTo(-w / 6, -H);
    c.lineTo(w / 6, -H + (f < 0.7 ? 16 : 5));
    c.lineTo(w / 2, -H + (f < 0.7 ? 9 : 1));
    c.lineTo(w / 2, 0);
    c.closePath();
    c.fillStyle = g ? '#a5a7ad' : '#b5593c';
    c.fill();
    c.save();
    c.clip();
    c.strokeStyle = g ? '#6f7178' : '#e0a184';
    c.lineWidth = 1.6;
    c.beginPath();
    for (let i = 1; i < H / 8; i++) {
      c.moveTo(-w, -i * 8);
      c.lineTo(w, -i * 8);
      const o = i % 2 ? -3 : 4;
      c.moveTo(o, -i * 8);
      c.lineTo(o, -i * 8 + 8);
    }
    c.stroke();
    c.fillStyle = '#0003';
    c.fillRect(w / 2 - 5, -H, 5, H);
    if (f < 0.7) {
      c.strokeStyle = '#2b1510';
      c.lineWidth = 2;
      c.beginPath();
      c.moveTo(-w / 2, -H * 0.7);
      c.lineTo(0, -H * 0.55);
      c.lineTo(-3, -H * 0.4);
      c.lineTo(w / 2, -H * 0.25);
      c.stroke();
    }
    c.restore();
  }
  c.restore();
}
function cloud(x, y, r) {
  c.beginPath();
  c.ellipse(x, y, r * 1.9, r * 0.55, 0, 0, 7);
  c.ellipse(x - r * 0.5, y - r * 0.4, r * 0.7, r * 0.6, 0, 0, 7);
  c.ellipse(x + r * 0.5, y - r * 0.5, r * 0.85, r * 0.75, 0, 0, 7);
  c.fill();
}
function sky() {
  const m = M(),
    g = c.createLinearGradient(0, 0, 0, ch);
  g.addColorStop(0, m.sky[0]);
  g.addColorStop(1, m.sky[1]);
  c.fillStyle = g;
  c.fillRect(-20, -20, cw + 40, ch + 40);
  if (S.map === 5) {
    c.fillStyle = '#fff';
    for (let i = 0; i < 90; i++) {
      c.globalAlpha = 0.3 + ((i * 37) % 10) / 16;
      c.fillRect((i * 137.5) % cw, (i * 71.3) % (ch * 0.8), i % 7 ? 1.3 : 2.4, i % 7 ? 1.3 : 2.4);
    }
    c.globalAlpha = 1;
  }
  const [sc, sx, sy, sr] = m.sun,
    X = cw * sx,
    Y = Math.max(100, ch * sy),
    R = Math.max(20, sr * Math.min(1, ch / 420));
  c.fillStyle = sc;
  c.globalAlpha = 0.18;
  c.beginPath();
  c.arc(X, Y, R * 1.7, 0, 7);
  c.fill();
  c.globalAlpha = 1;
  c.beginPath();
  c.arc(X, Y, R, 0, 7);
  c.fill();
  if (S.map === 5) {
    c.save();
    c.clip();
    c.fillStyle = '#4f9e5b';
    c.beginPath();
    c.ellipse(X - R * 0.3, Y - R * 0.3, R * 0.5, R * 0.35, 0.5, 0, 7);
    c.ellipse(X + R * 0.4, Y + R * 0.3, R * 0.35, R * 0.5, 0.2, 0, 7);
    c.fill();
    c.fillStyle = '#090d2688';
    c.beginPath();
    c.arc(X + R * 0.6, Y + R * 0.35, R * 1.15, 0, 7);
    c.rect(X + 2 * R, Y - 2 * R, -4 * R, 4 * R);
    c.fill('evenodd');
    c.restore();
  } else {
    c.fillStyle = '#ffffffb0';
    for (let i = 0; i < 3; i++) {
      const w = cw + 200;
      cloud(((((i * 0.37 * w + clock * (S.wind * 0.7 + 2)) % w) + w) % w) - 100, Math.max(125, ch * (0.24 + i * 0.1)), 20 + i * 7);
    }
  }
  ridge(m.far[0], 270, 48, 0.011, 0);
  deco();
  ridge(m.far[1], 190, 38, 0.016, 4);
}
function ground() {
  const m = M(),
    a = Math.max(-EXT, -ox / k - 20),
    b = Math.min(W + EXT, (cw - ox) / k + 20);
  c.beginPath();
  c.moveTo(a, 40);
  for (let x = a; x <= b; x += 3) c.lineTo(x, -gy(x));
  c.lineTo(b, 40);
  c.closePath();
  const g = c.createLinearGradient(0, -330, 0, 0);
  g.addColorStop(0, m.soil[0]);
  g.addColorStop(1, m.soil[1]);
  c.fillStyle = g;
  c.fill();
  c.save();
  c.clip();
  c.fillStyle = '#0000001c';
  for (let i = 0; i < 70; i++) {
    const x = a + ((i * 97.3) % (b - a)),
      y = (i * 53.7) % 300;
    c.beginPath();
    c.ellipse(x, -y, 6 + (i % 5) * 3, 3 + (i % 3) * 2, 0, 0, 7);
    c.fill();
  }
  c.beginPath();
  for (let x = a; x <= b; x += 3) c.lineTo(x, -gy(x));
  c.strokeStyle = '#0000002e';
  c.lineWidth = 30;
  c.stroke();
  c.strokeStyle = m.top;
  c.lineWidth = S.map === 3 ? 24 : 15;
  c.stroke();
  c.restore();
}
function tank(t, i) {
  const col = [
      ['#19b5a5', '#0c7a72', '#6fe3d4'],
      ['#f0613c', '#b23a1c', '#ff9a73'],
      ['#8f61f2', '#5b34b8', '#c3a6ff'],
      ['#f2c022', '#b67d08', '#ffe384'],
    ][t.col],
    dead = t.hp <= 0,
    [A, B, C] = dead ? ['#4a4541', '#2f2b29', '#666'] : col;
  c.save();
  c.translate(t.x, -t.y);
  const tilt = clamp(-Math.atan2(gy(t.x + 16) - gy(t.x - 16), 32), -0.5, 0.5);
  c.rotate(tilt);
  c.scale(t.dir, 1);
  c.fillStyle = '#0003';
  c.beginPath();
  c.ellipse(0, 1, 34, 5, 0, 0, 7);
  c.fill();
  c.save();
  c.translate(0, -25);
  c.rotate(dead ? 0.25 : (-(t.a + (S.turn === i ? wob(t) : 0)) * Math.PI) / 180 - tilt * t.dir);
  const q = t.rec * 7;
  c.fillStyle = B;
  c.fillRect(4 - q, -4.5, 30, 9);
  c.fillStyle = A;
  c.fillRect(4 - q, -4.5, 30, 5);
  c.fillStyle = B;
  c.beginPath();
  c.roundRect(28 - q, -6.5, 9, 13, 2.5);
  c.fill();
  c.restore();
  c.fillStyle = A;
  c.beginPath();
  c.arc(-2, -20, 14, Math.PI, 0);
  c.lineTo(14, -15);
  c.lineTo(-18, -15);
  c.fill();
  c.fillStyle = C;
  c.beginPath();
  c.ellipse(-6, -29, 6, 2.5, -0.3, 0, 7);
  c.fill();
  c.fillStyle = A;
  c.beginPath();
  c.moveTo(-31, -10);
  c.lineTo(-25, -20);
  c.lineTo(23, -20);
  c.lineTo(33, -10);
  c.closePath();
  c.fill();
  c.fillStyle = C;
  c.fillRect(-24, -19.5, 46, 2.5);
  c.fillStyle = '#fff';
  c.beginPath();
  c.arc(-9, -13.8, 3, 0, 7);
  c.fill();
  c.fillStyle = '#24241f';
  c.beginPath();
  c.roundRect(-34, -12, 68, 13, 6.5);
  c.fill();
  c.fillStyle = '#8b8b7c';
  for (let j = -2; j < 3; j++) {
    c.beginPath();
    c.arc(j * 12.5, -5.5, 4.3, 0, 7);
    c.fill();
  }
  c.fillStyle = '#24241f';
  for (let j = -2; j < 3; j++) {
    c.beginPath();
    c.arc(j * 12.5 + Math.cos(t.roll * t.dir) * 2.3, -5.5 + Math.sin(t.roll * t.dir) * 2.3, 1.5, 0, 7);
    c.fill();
  }
  c.restore();
}
function draw3() {
  G.render(S, {
    strip: dtry != null,
    zap: zapL,
    guard: guard(),
    plates: plateSee(),
    shells,
    parts,
    rings,
    texts,
    trail,
    lastTrail,
    beamL,
    beamCol,
    plane,
    shake,
    clock,
    gy,
    wob,
    moods: moodNow,
    calm,
    pad,
    show: S.phase === 'menu' && tab === 'heroes' ? decks.ch[0] : -1,
    same: seenLand === landId,
  });
  seenLand = landId;
  c.clearRect(0, 0, cw, ch);
  const z = G.k(),
    P = (x, y) => G.project(x, y),
    [AF, AE] = M().aim,
    dot = (q, r) => {
      const [x, y] = P(q[0], q[1]);
      c.beginPath();
      c.arc(x, y, r, 0, 7);
      c.fill();
    };
  c.fillStyle = AF;
  c.lineJoin = 'round';
  if (S.phase !== 'over' && beamCol === '#fff') {
    c.globalAlpha = 0.4;
    for (let i = 0; i < lastTrail.length; i += 5) dot(lastTrail[i], 1.3);
    c.globalAlpha = 1;
  }
  for (const t of S.T)
    if (t.jam && t.hp > 0) {
      c.save();
      c.translate(...P(t.x, t.y + 34));
      c.scale(z * 1.4, z * 1.4);
      for (let i = 0; i < 3; i++) {
        const a = clock * 3 + i * 2.1,
          x = Math.cos(a) * 36,
          y = -6 + Math.sin(a) * 20;
        for (const [col, lw] of [
          ['#2a0f55', 6],
          ['#e3ccff', 2.6],
        ]) {
          c.strokeStyle = col;
          c.lineWidth = lw;
          c.beginPath();
          c.moveTo(x - 4, y - 9);
          c.lineTo(x + 4, y - 2);
          c.lineTo(x - 4, y + 2);
          c.lineTo(x + 4, y + 10);
          c.stroke();
        }
      }
      c.restore();
    }
  if (S.phase === 'aim' || S.phase === 'charge') {
    const t = S.T[S.turn];
    if ((S.phase === 'charge' || mine()) && zone) {
      const [q, x, y, r] = path(),
        see = SEE[S.mode],
        n = q.length * see;
      for (let j = 4; j < n; j += GUNS[t.gun].laser ? 4 : 13) {
        const [u, v] = P(q[j][0], q[j][1]);
        c.globalAlpha = see < 1 ? clamp(1.15 - j / n, 0.1, 1) : 1;
        c.fillStyle = AE;
        c.beginPath();
        c.arc(u, v, 3.5, 0, 7);
        c.fill();
        c.fillStyle = AF;
        c.beginPath();
        c.arc(u, v, 2.4, 0, 7);
        c.fill();
      }
      c.globalAlpha = 1;
      if (see === 1 && r !== 'out') {
        const hit = /^tank/.test(r) && foes(S.turn).includes(+r.slice(4)),
          R = 9 + Math.sin(clock * 6) * 1.5,
          [u, v] = P(x, y);
        c.beginPath();
        c.arc(u, v, R, 0, 7);
        for (const [a, b] of [
          [1, 0],
          [-1, 0],
          [0, 1],
          [0, -1],
        ]) {
          c.moveTo(u + a * 4, v + b * 4);
          c.lineTo(u + a * (R + 4), v + b * (R + 4));
        }
        c.strokeStyle = hit ? '#06250f' : '#fff';
        c.lineWidth = 5.5;
        c.stroke();
        c.strokeStyle = hit ? '#3dff7c' : '#e8002a';
        c.lineWidth = 2.6;
        c.stroke();
      }
    }
    const [u, v] = P(t.x, t.y + 100),
      y = v - Math.sin(clock * 5) * 3;
    c.fillStyle = '#ffd23f';
    c.strokeStyle = '#0b1f45';
    c.lineWidth = 4;
    c.beginPath();
    c.moveTo(u - 9, y - 12);
    c.lineTo(u + 9, y - 12);
    c.lineTo(u, y);
    c.closePath();
    c.stroke();
    c.fill();
  }

  if (dtry == null && !['menu', 'over', 'lobby', 'deck'].includes(S.phase))
    for (const [i, q] of S.A.entries()) {
      const [u, v] = P(q.x, gy(q.x) + 128),
        w = 46;
      c.lineWidth = 2;
      if (q.hp <= 0 || (q.hp >= BASEHP && S.phase !== 'raid')) continue;
      const x = clamp(u - w / 2, 4, cw - w - 4);
      c.fillStyle = '#0b1f45';
      c.beginPath();
      c.roundRect(x - 2, v - 2, w + 4, 11, 5);
      c.fill();
      c.fillStyle = COLS[S.T[i].col];
      c.beginPath();
      c.roundRect(x, v, Math.max(4, (w * q.hp) / BASEHP), 7, 3.5);
      c.fill();
    }
  if (dtry == null && crowd() && !['menu', 'over', 'lobby', 'deck'].includes(S.phase)) tags(P, z);
  if (S.phase === 'raid')
    for (const p of spots) {
      const [u, v] = P(p.x, gy(p.x) + 4),
        r = 15 + Math.sin(clock * 11) * 4;
      c.strokeStyle = '#fff';
      c.lineWidth = 6;
      c.beginPath();
      c.ellipse(u, v, r * 1.5, r * 0.6, 0, 0, 7);
      c.stroke();
      c.strokeStyle = '#e8002a';
      c.lineWidth = 3;
      c.stroke();
      c.fillStyle = '#e8002a';
      c.strokeStyle = '#fff';
      c.lineWidth = 3;
      const y = v - 34 - Math.abs(Math.sin(clock * 6)) * 9;
      c.beginPath();
      c.moveTo(u - 9, y - 9);
      c.lineTo(u + 9, y - 9);
      c.lineTo(u, y + 6);
      c.closePath();
      c.stroke();
      c.fill();
    }
  {
    const g = guard();
    if (g >= 0 && !(S.phase === 'fly' && airUsed)) {
      {
        const [x, y] = pivot(g),
          r = (S.A[g].ang * Math.PI) / 180,
          d = S.A[g].d;
        const ad = S.phase === 'fly' ? aimed(g) : null;
        {
          const L = 900,
            a = P(x + Math.cos(r) * 66 * d, y + Math.sin(r) * 66),
            b = P(x + Math.cos(r) * (66 + L) * d, y + Math.sin(r) * (66 + L));
          c.setLineDash([9, 9]);
          c.lineDashOffset = -clock * 50;
          c.lineCap = 'round';
          for (const [w, q] of [
            [6, '#0b1f45'],
            [3, ad && ad.ok ? '#3dff7c' : '#7df3ff'],
          ]) {
            c.strokeStyle = q;
            c.lineWidth = w;
            c.beginPath();
            c.moveTo(...a);
            c.lineTo(...b);
            c.stroke();
          }
          c.setLineDash([]);
          c.lineCap = 'butt';
        }
        const l = ad && S.mode !== 2 && ad.l;
        if (l) {
          const [u, v] = P(l.x, l.y),
            on = ad.ok,
            R = 15 + Math.sin(clock * 12) * 2;
          c.beginPath();
          c.arc(u, v, R, 0, 7);
          c.strokeStyle = '#0b1f45';
          c.lineWidth = 7;
          c.stroke();
          c.strokeStyle = on ? '#3dff7c' : '#ffd23f';
          c.lineWidth = 4;
          c.stroke();
        }
      }
    }
  }
  for (const s of shells) {
    if (s.delay > 0 || GUNS[s.g].laser) continue;
    const [u, v] = P(s.x, s.y);
    if (v < 0) {
      c.fillStyle = '#fff';
      c.strokeStyle = '#0b1f45';
      c.lineWidth = 3;
      c.beginPath();
      c.moveTo(u, 84);
      c.lineTo(u - 7, 96);
      c.lineTo(u + 7, 96);
      c.closePath();
      c.stroke();
      c.fill();
    }
  }
  c.textAlign = 'center';
  for (const q of texts) {
    const t = q.i > 9 ? { x: S.A[q.i - 10].x, y: gy(S.A[q.i - 10].x) } : S.T[q.i],
      [x0, y] = P(t.x, t.y + 92 + q.up),
      big = Math.round(clamp(62 * z, 28, 46) * (1 + (0.35 * Math.max(0, q.l - 2.1)) / 0.3)),
      x = clamp(x0, 50, cw - 50);
    c.globalAlpha = clamp(q.l * 2, 0, 1);
    c.strokeStyle = '#4a0010';
    c.fillStyle = '#ff3b3b';
    c.font = big + 'px "Lilita One","Arial Black",sans-serif';
    c.lineWidth = big * 0.24;
    c.direction = 'ltr';
    const a = '−' + fa(q.d);
    c.strokeStyle = '#fff';
    c.strokeText(a, x, y);
    c.fillStyle = '#d3001f';
    c.fillText(a, x, y);
    if (q.why) {
      c.font = Math.round(big * 0.52) + 'px "Lilita One","Arial Black",sans-serif';
      c.lineWidth = big * 0.16;
      c.strokeText(q.why, x, y - big * 0.9);
      c.fillText(q.why, x, y - big * 0.9);
    }
  }
  c.globalAlpha = 1;
}
/* with more than two players: a name over every tank, and a ring round the one you are aiming at */
const COLS = ['#22cdb9', '#ff6a3d', '#a987ff', '#ffd02e'];
function tags(P, z) {
  c.textAlign = 'center';
  c.lineJoin = 'round';
  const mineT = mine() || (S.phase === 'charge' && (!net || S.turn === net.me)) ? target(S.turn) : -1;
  S.T.forEach((t, i) => {
    if (t.hp <= 0) return;
    const [x, y0] = P(t.x, t.y - 26),
      y = y0 + (t.ord ? 17 : 0);
    c.font = '15px "Lilita One","Arial Black",sans-serif';
    c.lineWidth = 4;
    c.strokeStyle = '#0b1f45';
    c.fillStyle = net && i === net.me ? '#fff' : COLS[t.col];
    const s = net && i === net.me ? 'You' : t.nm;
    c.strokeText(s, x, y);
    c.fillText(s, x, y);
    if (i === mineT) {
      const [u, v] = P(t.x, t.y + 22),
        R = Math.max(20, 46 * z) + Math.sin(clock * 6) * 2;
      for (const [col, w] of [
        ['#0b1f45', 6],
        ['#ffd23f', 3],
      ]) {
        c.strokeStyle = col;
        c.lineWidth = w;
        for (let q = 0; q < 4; q++) {
          c.beginPath();
          c.arc(u, v, R, (q * Math.PI) / 2 + 0.35, ((q + 1) * Math.PI) / 2 - 0.35);
          c.stroke();
        }
      }
    }
  });
}
function draw() {
  if (G) {
    draw3();
    return;
  }
  sky();
  c.save();
  if (shake > 0) c.translate(rnd(-shake, shake), rnd(-shake, shake));
  c.translate(ox, ch);
  c.scale(k, k);
  const [AF, AE] = M().aim;
  c.fillStyle = AF;
  c.globalAlpha = 0.45;
  for (let i = 0; i < lastTrail.length && beamCol === '#fff'; i += 5) {
    c.beginPath();
    c.arc(lastTrail[i][0], -lastTrail[i][1], 2.2, 0, 7);
    c.fill();
  }
  c.globalAlpha = 1;
  S.A.forEach((q, i) => {
    const y = -gy(q.x);
    c.fillStyle = q.hp <= 0 ? '#444' : COLS[S.T[i].col];
    c.fillRect(q.x - 28, y - 40, 56, 42);
    c.save();
    c.translate(q.x, y - 48);
    c.rotate((-(q.d < 0 ? 180 - q.ang : q.ang) * Math.PI) / 180);
    c.fillStyle = '#2a2d36';
    c.fillRect(0, -4, 40, 8);
    c.restore();
  });
  if (zapL) {
    c.strokeStyle = '#7df3ff';
    c.lineWidth = 6;
    c.beginPath();
    c.moveTo(zapL.x, -zapL.y);
    c.lineTo(zapL.x2, -zapL.y2);
    c.stroke();
  }
  S.B.forEach(cover);
  S.C.forEach(q => plate({ ...q, x: plateX(q, S.pt || 0) }));
  S.T.forEach(tank);
  ground();
  S.T.forEach(marks);
  beam();
  jet();
  if (S.phase === 'aim' || S.phase === 'charge') {
    const t = S.T[S.turn];
    if ((S.phase === 'charge' || mine()) && zone) {
      const [q, x, y, r] = path(),
        see = SEE[S.mode],
        n = q.length * see;
      c.fillStyle = AF;
      c.strokeStyle = AE;
      c.lineWidth = 2;
      for (let j = 4; j < n; j += GUNS[t.gun].laser ? 4 : 13) {
        c.globalAlpha = see < 1 ? clamp(1.15 - j / n, 0.1, 1) : 0.95;
        c.beginPath();
        c.arc(q[j][0], -q[j][1], 4.8, 0, 7);
        c.stroke();
        c.fill();
      }
      c.globalAlpha = 1;
      if (see === 1 && r !== 'out') {
        const hit = /^tank/.test(r) && foes(S.turn).includes(+r.slice(4)),
          R = 13 + Math.sin(clock * 6) * 2;
        c.beginPath();
        c.arc(x, -y, R, 0, 7);
        c.moveTo(x - R - 6, -y);
        c.lineTo(x - 5, -y);
        c.moveTo(x + 5, -y);
        c.lineTo(x + R + 6, -y);
        c.moveTo(x, -y - R - 6);
        c.lineTo(x, -y - 5);
        c.moveTo(x, -y + 5);
        c.lineTo(x, -y + R + 6);
        c.strokeStyle = hit ? '#06250f' : '#fff';
        c.lineWidth = 8;
        c.stroke();
        c.strokeStyle = hit ? '#3dff7c' : '#e8002a';
        c.lineWidth = 4;
        c.stroke();
      }
    }
    const y = -t.y - 84 - Math.sin(clock * 5) * 4;
    c.fillStyle = AF;
    c.strokeStyle = AE;
    c.lineWidth = 4;
    c.beginPath();
    c.moveTo(t.x - 14, y - 6);
    c.lineTo(t.x + 14, y - 6);
    c.lineTo(t.x, y + 13);
    c.closePath();
    c.stroke();
    c.fill();
  }
  if (S.phase === 'fly') {
    c.fillStyle = AF;
    trail.forEach((p, i) => {
      if (i % 2 || beamL > 0) return;
      c.globalAlpha = clamp(1 - (trail.length - i) / 50, 0.12, 0.8);
      c.beginPath();
      c.arc(p[0], -p[1], 2.6, 0, 7);
      c.fill();
    });
    c.globalAlpha = 1;
  }
  for (const s of shells) {
    if (s.delay > 0 || GUNS[s.g].laser) continue;
    const g = GUNS[s.g],
      R = 4.5 + g.r / 26;
    c.save();
    c.translate(s.x, -s.y);
    c.rotate(-Math.atan2(s.vy, s.vx));
    c.fillStyle = '#2a2320';
    c.beginPath();
    c.ellipse(0, 0, R * 1.7 + 2, R + 2, 0, 0, 7);
    c.fill();
    c.fillStyle = g.col;
    c.beginPath();
    c.ellipse(0, 0, R * 1.7, R, 0, 0, 7);
    c.fill();
    c.restore();
    const top = ch / k;
    if (s.y > top + 5) {
      c.fillStyle = '#fff';
      c.beginPath();
      c.moveTo(s.x, -top + 84);
      c.lineTo(s.x - 9, -top + 100);
      c.lineTo(s.x + 9, -top + 100);
      c.fill();
    }
  }
  for (const p of parts) {
    c.globalAlpha = clamp((p.l / p.m) * 1.3, 0, 1);
    c.fillStyle = p.c;
    c.beginPath();
    c.arc(p.x, -p.y, p.h ? p.r : p.r * (1.5 - (p.l / p.m) * 0.5), 0, 7);
    c.fill();
  }
  for (const r of rings) {
    c.globalAlpha = r.l * 0.9;
    c.strokeStyle = '#fff6d6';
    c.lineWidth = 7 * r.l;
    c.beginPath();
    c.arc(r.x, -r.y, r.r * (1.1 - r.l * 0.8), 0, 7);
    c.stroke();
  }
  c.globalAlpha = 1;
  c.textAlign = 'center';
  c.lineJoin = 'round';
  for (const q of texts) {
    const t = q.i > 9 ? { x: S.A[q.i - 10].x, y: gy(S.A[q.i - 10].x) } : S.T[q.i],
      x = clamp(t.x, 60, W - 60),
      y = -t.y - 70 - q.up,
      big = Math.round(58 + (18 * Math.max(0, q.l - 2.1)) / 0.3);
    c.globalAlpha = clamp(q.l * 2, 0, 1);
    c.strokeStyle = '#fff';
    c.fillStyle = '#d3001f';
    c.font = big + 'px "Lilita One","Arial Black",sans-serif';
    c.lineWidth = 11;
    c.direction = 'ltr';
    const a = '−' + fa(q.d);
    c.strokeText(a, x, y);
    c.fillText(a, x, y);
    if (q.why) {
      c.font = '28px "Lilita One","Arial Black",sans-serif';
      c.lineWidth = 8;
      c.strokeText(q.why, x, y - big * 0.95);
      c.fillText(q.why, x, y - big * 0.95);
    }
  }
  c.globalAlpha = 1;
  c.restore();
}
