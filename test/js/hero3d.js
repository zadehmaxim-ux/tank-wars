/* The five heroes: sculpted heads, real eyes with lids, hair made of strands, uniforms with gear. Head radius about 1, looking to +z.
   The head sits at 0; a whole figure stands with its feet at -3.1. Only looks, no rules in here. */
window.makeHero = (T, { add, grp, sph, cyl, cap, tor, box, star, mat, memo, rim, GOLD, STEEL }) => {
  const PI = Math.PI,
    sm = (a, b, v) => {
      const t = Math.max(0, Math.min(1, (v - a) / (b - a)));
      return t * t * (3 - 2 * t);
    },
    seeded = s => () => ((s = (s * 16807) % 2147483647) & 0xffff) / 65535;
  /* ---- who they are: face, colours */
  const F = [
    {
      skin: '#b9805a',
      jaw: 0.2,
      chin: 0.1,
      brow: 0.085,
      nose: 1.12,
      nw: 1.12,
      cheek: 0.05,
      iris: '#5b3a1c',
      hair: '#241a14',
      bw: 0.06,
      man: 1,
      beard: 0.55,
    },
    {
      skin: '#cf9068',
      jaw: 0.36,
      chin: 0.05,
      brow: 0.02,
      nose: 0.82,
      nw: 0.8,
      cheek: 0.075,
      iris: '#4c7a4a',
      hair: '#3a2015',
      bw: 0.032,
      man: 0,
      beard: 0,
    },
    {
      skin: '#dca27c',
      jaw: 0.34,
      chin: 0.05,
      brow: 0.02,
      nose: 0.76,
      nw: 0.82,
      cheek: 0.07,
      iris: '#3f7fae',
      hair: '#9a441b',
      bw: 0.032,
      man: 0,
      beard: 0,
    },
    {
      skin: '#c08862',
      jaw: 0.17,
      chin: 0.08,
      brow: 0.095,
      nose: 1.22,
      nw: 1.2,
      cheek: 0.06,
      iris: '#5b7c98',
      hair: '#d8d5cd',
      bw: 0.07,
      man: 1,
      beard: 0,
    },
    {
      skin: '#8d5a38',
      jaw: 0.22,
      chin: 0.09,
      brow: 0.075,
      nose: 1.05,
      nw: 1.18,
      cheek: 0.055,
      iris: '#6a4a2a',
      hair: '#4e2a78',
      bw: 0.055,
      man: 1,
      beard: 0.4,
    },
  ];
  const N3 = (x, y, z) => {
    const l = Math.hypot(x, y, z);
    return [x / l, y / l, z / l];
  };
  const dir = (az, el) => [Math.sin(az) * Math.cos(el), Math.sin(el), Math.cos(az) * Math.cos(el)];
  /* the surface of the head in one direction */
  const skull = (f, [dx, dy, dz]) => {
    const near = (x, y, z, w) => {
        const c = N3(x, y, z);
        return Math.exp(-((dx - c[0]) ** 2 + (dy - c[1]) ** 2 + (dz - c[2]) ** 2) / (w * w));
      },
      ax = Math.abs(dx),
      low = sm(0.02, -0.9, dy),
      front = sm(-0.1, 0.5, dz);
    let x = dx * 0.83,
      y = dy * (dy < 0 ? 1.06 : 1),
      z = dz * (dz < 0 ? 0.99 : 0.9);
    x *= 1 - low * f.jaw - sm(0.45, 1, dy) * 0.06;
    z *= 1 - (dz < 0 ? low * 0.5 : low * 0.07);
    const push = (n, a) => {
      x += dx * n * a;
      y += dy * n * a;
      z += dz * n * a;
    };
    push(near(ax, 0.3, 0.88, 0.24) * (ax < 0.7 ? 1 : 0), f.brow); // ridge over the eyes
    push(near(ax < 0.02 ? 0.02 : ax, 0.1, 0.9, 0.01) * 0, 0);
    push(near(Math.sign(dx) * 0.36, 0.1, 0.92, 0.19), -0.115); // eye sockets
    push(near(Math.sign(dx) * 0.6, -0.16, 0.78, 0.25), f.cheek);
    push(near(Math.sign(dx) * 0.5, -0.5, 0.72, 0.2), f.man ? -0.035 : -0.02); // hollow under the cheek
    push(near(Math.sign(dx) * 0.72, -0.62, 0.28, 0.26), f.man ? 0.06 : 0);
    push(near(0, -0.92, 0.62, 0.22), f.chin);
    push(near(0, -0.47, 0.88, 0.24), 0.045);
    push(near(0, -0.7, 0.74, 0.1), -0.03);
    /* the nose: a narrow bridge that grows towards the tip, wings beside it */
    if (dz > 0.3) {
      const t = (0.19 - dy) / 0.44,
        h = t < 0 ? 0 : t < 1 ? 0.05 * sm(0, 0.18, t) + 0.25 * Math.pow(t, 1.35) : 0.3 * (1 - sm(1, 1.24, t)),
        w = (0.075 + 0.055 * Math.max(0, Math.min(1, t))) * f.nw;
      z += h * f.nose * Math.exp(-((dx / w) ** 2)) * front;
      const wing = Math.exp(-(((ax - 0.115 * f.nw) / 0.055) ** 2) - ((dy + 0.225) / 0.06) ** 2);
      z += wing * 0.085 * f.nose;
      x += Math.sign(dx) * wing * 0.03;
      z -= Math.exp(-(((ax - 0.07) / 0.03) ** 2) - ((dy + 0.285) / 0.022) ** 2) * 0.05; // nostrils
    }
    return [x, y, z];
  };
  const headGeo = i =>
    memo('head' + i, () => {
      const f = F[i],
        M = 84,
        R = 66,
        P = [],
        C = [],
        X = [],
        c = new T.Color(),
        base = new T.Color(f.skin).offsetHSL(0, -0.1, 0.01),
        red = new T.Color('#a8402e'),
        dark = new T.Color('#4a2418'),
        stub = new T.Color('#3a302b'),
        rn = seeded(77 + i);
      for (let r = 0; r <= R; r++)
        for (let m = 0; m <= M; m++) {
          const v = 1 - (2 * r) / R,
            t = (2 * m) / M - 1,
            d = dir(PI * (0.36 * t + 0.64 * t * t * t), (PI / 2) * (0.55 * v + 0.45 * v * v * v)),
            ax = Math.abs(d[0]),
            hit = (x, y, w) => Math.exp(-((ax - x) ** 2 + (d[1] - y) ** 2) / (w * w)) * sm(0.2, 0.6, d[2]);
          P.push(...skull(f, d));
          c.copy(base);
          c.lerp(red, 0.12 * hit(0.5, -0.17, 0.22) + 0.14 * hit(0, -0.2, 0.12));
          c.lerp(dark, 0.3 * hit(0.36, 0.1, 0.17) + 0.6 * hit(0.07, -0.285, 0.035) + 0.12 * hit(0, -0.68, 0.12));
          if (f.beard)
            c.lerp(
              stub,
              f.beard * sm(-0.26, -0.44, d[1]) * sm(-0.1, 0.25, d[2] + ax * 0.25) * (0.7 + 0.5 * rn()) * (1 - 0.8 * hit(0, -0.45, 0.13)),
            );
          c.multiplyScalar(0.965 + 0.07 * rn());
          C.push(c.r, c.g, c.b);
        }
      for (let r = 0; r < R; r++)
        for (let m = 0; m < M; m++) {
          const a = r * (M + 1) + m;
          X.push(a, a + M + 1, a + 1, a + 1, a + M + 1, a + M + 2);
        }
      const g = new T.BufferGeometry();
      g.setAttribute('position', new T.Float32BufferAttribute(P, 3));
      g.setAttribute('color', new T.Float32BufferAttribute(C, 3));
      g.setIndex(X);
      g.computeVertexNormals();
      return g;
    });
  /* ---- shapes made of rings: [height, half width, half depth, x, z] */
  const loft = (key, rings, pow = 2.3, seg = 26) =>
    memo('lo' + key, () => {
      const P = [],
        X = [],
        S = 5,
        cr = (a, b, c, d, t) => 0.5 * (2 * b + (c - a) * t + (2 * a - 5 * b + 4 * c - d) * t * t + (3 * b - a - 3 * c + d) * t * t * t),
        L = [];
      for (let i = 0; i < rings.length - 1; i++)
        for (let s = 0; s < S; s++) {
          const q = k => rings[Math.max(0, Math.min(rings.length - 1, k))];
          L.push([0, 1, 2, 3, 4].map(k => cr(q(i - 1)[k] || 0, q(i)[k] || 0, q(i + 1)[k] || 0, q(i + 2)[k] || 0, s / S)));
        }
      L.push([0, 1, 2, 3, 4].map(k => rings[rings.length - 1][k] || 0));
      for (const [y, rx, rz, ox, oz] of L)
        for (let s = 0; s < seg; s++) {
          const a = (s / seg) * PI * 2,
            c = Math.cos(a),
            d = Math.sin(a),
            e = 2 / pow;
          P.push(ox + Math.sign(c) * Math.abs(c) ** e * Math.max(0.001, rx), y, oz + Math.sign(d) * Math.abs(d) ** e * Math.max(0.001, rz));
        }
      const n = L.length,
        up = rings[0][0] > rings[rings.length - 1][0];
      for (let r = 0; r < n - 1; r++)
        for (let s = 0; s < seg; s++) {
          const a = r * seg + s,
            b = r * seg + ((s + 1) % seg);
          up ? X.push(a, b, a + seg, b, b + seg, a + seg) : X.push(a, a + seg, b, b, a + seg, b + seg);
        }
      for (const [r, f] of [
        [0, up],
        [n - 1, !up],
      ]) {
        const o = P.length / 3;
        P.push(L[r][3], L[r][0], L[r][4]);
        for (let s = 0; s < seg; s++) {
          const a = r * seg + s,
            b = r * seg + ((s + 1) % seg);
          f ? X.push(o, b, a) : X.push(o, a, b);
        }
      }
      const g = new T.BufferGeometry();
      g.setAttribute('position', new T.Float32BufferAttribute(P, 3));
      g.setIndex(X);
      g.computeVertexNormals();
      return g;
    });
  /* a cap over the skull that ends lower or higher all round: helmet, hair, pilot cap */
  const bowl = (key, s, end, puff = () => 0) =>
    memo('bo' + key, () => {
      const P = [],
        X = [],
        M = 56,
        R = 18;
      for (let r = 0; r <= R; r++)
        for (let m = 0; m <= M; m++) {
          const az = (m / M) * PI * 2 - PI,
            el = PI / 2 - ((PI / 2 - end(az)) * r) / R,
            d = dir(az, el),
            k = 1 + puff(az, el, r / R);
          P.push(d[0] * s[0] * k, d[1] * s[1] * k, d[2] * s[2] * k);
        }
      for (let r = 0; r < R; r++)
        for (let m = 0; m < M; m++) {
          const a = r * (M + 1) + m;
          X.push(a, a + M + 1, a + 1, a + 1, a + M + 1, a + M + 2);
        }
      const g = new T.BufferGeometry();
      g.setAttribute('position', new T.Float32BufferAttribute(P, 3));
      g.setIndex(X);
      g.computeVertexNormals();
      return g;
    });
  /* hair and beards: many bent locks that get thinner, all in one mesh, each a little lighter or darker */
  const locks = (key, color, list) =>
    memo('lk' + key, () => {
      const P = [],
        C = [],
        X = [],
        rn = seeded(991),
        c = new T.Color(),
        A = new T.Vector3(),
        B = new T.Vector3(),
        D = new T.Vector3(),
        v = new T.Vector3(),
        S = 7,
        E = 6;
      for (const [a, b, d, r, flat = 0.55] of list) {
        const o = P.length / 3,
          tone = 0.72 + rn() * 0.6;
        A.set(...a);
        B.set(...b);
        D.set(...d);
        for (let s = 0; s <= S; s++) {
          const t = s / S,
            p = v
              .set(0, 0, 0)
              .addScaledVector(A, (1 - t) ** 2)
              .addScaledVector(B, 2 * t * (1 - t))
              .addScaledVector(D, t * t)
              .clone(),
            q = new T.Vector3()
              .addScaledVector(A, 2 * t - 2)
              .addScaledVector(B, 2 - 4 * t)
              .addScaledVector(D, 2 * t)
              .normalize(),
            out = new T.Vector3(p.x, p.y * 0.4, p.z).normalize(),
            side = new T.Vector3().crossVectors(q, out).normalize();
          out.crossVectors(side, q).normalize();
          const w = r * Math.max(0.03, Math.sin(PI * Math.min(1, 0.32 + t * 0.68)) ** 0.7);
          c.set(color).multiplyScalar(tone * (0.8 + 0.35 * t));
          for (let e = 0; e < E; e++) {
            const g = (e / E) * PI * 2,
              m = p
                .clone()
                .addScaledVector(side, Math.cos(g) * w)
                .addScaledVector(out, Math.sin(g) * w * flat);
            P.push(m.x, m.y, m.z);
            C.push(c.r, c.g, c.b);
          }
        }
        for (let s = 0; s < S; s++)
          for (let e = 0; e < E; e++) {
            const i = o + s * E + e,
              j = o + s * E + ((e + 1) % E);
            X.push(i, i + E, j, j, i + E, j + E);
          }
      }
      const g = new T.BufferGeometry();
      g.setAttribute('position', new T.Float32BufferAttribute(P, 3));
      g.setAttribute('color', new T.Float32BufferAttribute(C, 3));
      g.setIndex(X);
      g.computeVertexNormals();
      return g;
    });
  const hairM = rim(new T.MeshStandardMaterial({ vertexColors: true, roughness: 0.46, side: T.DoubleSide }), 0.3, 0.05),
    faceM = () => rim(new T.MeshStandardMaterial({ vertexColors: true, roughness: 0.56 }), 0.22, 0.05);
  /* ---- mouths, painted on the face */
  const K = '#2a0f0c',
    IN = '#3a0d10',
    TO = '#a04048',
    TE = '#f1ece2';
  const open = (x, d, teeth, tongue) => {
    x.line(d, 4.2, x.lip);
    x.fill(d, IN);
    if (tongue) x.fill(tongue, TO);
    if (teeth) x.fill(teeth, TE);
    x.line(d, 0.7, K);
  };
  const lips = (x, y, w, bend) => {
    const a = 50 - w,
      b = 50 + w;
    x.fill(
      `M${a} ${y}Q44 ${y - 4} 48 ${y - 3.2 + bend}Q50 ${y - 2.2 + bend} 52 ${y - 3.2 + bend}Q56 ${y - 4} ${b} ${y}Q50 ${y + 1 + bend * 2} ${a} ${y}Z`,
      x.lip,
    );
    x.fill(
      `M${a + 1} ${y + 0.4}Q50 ${y + 1.4 + bend * 2} ${b - 1} ${y + 0.4}Q55 ${y + 5.4 + bend} 50 ${y + 5.6 + bend}Q45 ${y + 5.4 + bend} ${a + 1} ${y + 0.4}Z`,
      x.lip,
    );
    x.line(`M${a - 0.5} ${y}Q45 ${y + 0.8 + bend} 50 ${y + 0.4 + bend}Q55 ${y + 0.8 + bend} ${b + 0.5} ${y}`, 1.05, K);
  };
  const MOUTH = {
    normal: x => lips(x, 73.4, 10.5, 0.2),
    happy: x =>
      open(
        x,
        'M37.5 70Q50 74 62.500 70Q60 82 50 82.500Q40 82 37.500 70Z',
        'M39 70.700Q50 74.300 61 70.700L59.500 75Q50 77.500 40.500 75Z',
        'M43 80Q50 76.500 57 80Q53 82 50 82Q47 82 43 80Z',
      ),
    angry: x => {
      open(
        x,
        'M38 70Q50 67.500 62 70L60.500 77.500Q50 79.500 39.500 77.500Z',
        'M39 70.700Q50 68.300 61 70.700L59.800 76.800Q50 78.600 40.200 76.800Z',
      );
      x.line('M39.500 73.700Q50 73 60.500 73.700M44.500 70v7.300M50 69.500v8.500M55.500 70v7.300', 0.5, '#8d7f78');
    },
    hurt: x =>
      open(
        x,
        'M41 71Q50 67.500 59 71Q60 80 50 81Q40 80 41 71Z',
        'M42.500 71Q50 68.500 57.500 71L57 73Q50 72 43 73Z',
        'M44 79Q50 75.500 56 79Q50 81 44 79Z',
      ),
    tease: x => {
      lips(x, 73, 11, 1.4);
      x.line('M60.500 73Q62.800 71.500 63 69.800', 1, K);
    },
    sad: x => {
      lips(x, 75, 9.5, -1.3);
      x.line('M40 75Q38.500 76.500 38.300 78', 0.8, K);
      x.line('M60 75Q61.500 76.500 61.700 78', 0.8, K);
    },
    worried: x =>
      open(
        x,
        'M41 73.500Q50 70.500 59 73.500Q56 77.500 50 77.500Q44 77.500 41 73.500Z',
        'M42.500 73.300Q50 71.300 57.500 73.300L57 74.800Q50 74 43 74.800Z',
      ),
    ko: x => open(x, 'M42 73Q50 70 58 73Q58 80 51 80.500Q43 80 42 73Z', '', 'M45 78.500Q51 75.500 56.500 78Q52 80.500 45 78.500Z'),
    mad: x =>
      open(
        x,
        'M36.500 69Q50 65 63.500 69Q63 82 50 84Q37 82 36.500 69Z',
        'M38 69.500Q50 66.200 62 69.500L61 73Q50 71 39 73ZM41 80.500Q50 83.500 59 80.500L58 78.500Q50 81 42 78.500Z',
        'M43 80Q50 74.500 57 80Q50 82.500 43 80Z',
      ),
    cry: x => open(x, 'M38 77Q39 68.500 50 68.500Q61 68.500 62 77Q50 73.500 38 77Z', 'M41 72.500Q50 68 59 72.500Q50 70.800 41 72.500Z'),
    shock: x =>
      open(x, 'M44 72Q50 68 56 72Q58 82 50 83.500Q42 82 44 72Z', '', 'M45.500 80.500Q50 77.500 54.500 80.500Q50 83 45.500 80.500Z'),
    star: x => MOUTH.happy(x),
    cool: x => {
      lips(x, 73, 11, 0.9);
      x.line('M60.500 73Q63 71 63.300 69', 1.1, K);
    },
  };
  const mouthTex = {};
  const mouth = (m, i) => {
    const key = m + F[i].man + (i === 4 ? 'd' : '');
    if (mouthTex[key]) return mouthTex[key];
    const cv = document.createElement('canvas');
    cv.width = 352;
    cv.height = 264;
    const c = cv.getContext('2d');
    c.scale(8, 8);
    c.translate(-28, -60);
    c.lineCap = c.lineJoin = 'round';
    MOUTH[m]({
      lip: F[i].man ? (i === 4 ? 'rgba(92,40,34,.75)' : 'rgba(150,72,60,.62)') : i === 1 ? 'rgba(158,28,40,.9)' : 'rgba(188,80,78,.8)',
      line: (d, w = 2, col = K) => {
        c.strokeStyle = col;
        c.lineWidth = w;
        c.stroke(new Path2D(d));
      },
      fill: (d, col) => {
        c.fillStyle = col;
        c.fill(new Path2D(d));
      },
    });
    const t = new T.CanvasTexture(cv);
    t.colorSpace = T.SRGBColorSpace;
    t.anisotropy = 4;
    return (mouthTex[key] = t);
  };
  const mouthGeo = i =>
    memo('mouth' + i, () => {
      const P = [],
        U = [],
        X = [],
        A = 24,
        B = 18;
      for (let r = 0; r <= B; r++)
        for (let q = 0; q <= A; q++) {
          const p = skull(F[i], dir((q / A - 0.5) * 1.06, ((-9 - 43 * (r / B)) * PI) / 180)),
            l = Math.hypot(...p);
          P.push(...p.map(v => v * (1 + 0.012 / l)));
          U.push(q / A, 1 - r / B);
        }
      for (let r = 0; r < B; r++)
        for (let q = 0; q < A; q++) {
          const a = r * (A + 1) + q;
          X.push(a, a + A + 1, a + 1, a + 1, a + A + 1, a + A + 2);
        }
      const g = new T.BufferGeometry();
      g.setAttribute('position', new T.Float32BufferAttribute(P, 3));
      g.setAttribute('uv', new T.Float32BufferAttribute(U, 2));
      g.setIndex(X);
      g.computeVertexNormals();
      return g;
    });
  /* a real iris: fine rays, a dark edge, a deep pupil */
  const irisTex = i =>
    memo('iris' + i, () => {
      const cv = document.createElement('canvas'),
        n = 128,
        c = cv.getContext('2d'),
        rn = seeded(31 + i),
        k = new T.Color(F[i].iris);
      cv.width = cv.height = n;
      const css = f => `rgb(${[k.r, k.g, k.b].map(v => Math.min(255, 255 * Math.pow(v, 1 / 2.2) * f) | 0)})`;
      c.fillStyle = css(0.45);
      c.fillRect(0, 0, n, n);
      for (let q = 0; q < 190; q++) {
        const a = rn() * PI * 2;
        c.strokeStyle = css(0.6 + rn() * 1.1);
        c.lineWidth = 0.6 + rn() * 1.5;
        c.beginPath();
        c.moveTo(64 + Math.cos(a) * 20, 64 + Math.sin(a) * 20);
        c.lineTo(64 + Math.cos(a) * (38 + rn() * 18), 64 + Math.sin(a) * (38 + rn() * 18));
        c.stroke();
      }
      const g = c.createRadialGradient(64, 64, 20, 64, 64, 64);
      g.addColorStop(0, 'rgba(5,3,2,1)');
      g.addColorStop(0.1, 'rgba(5,3,2,.1)');
      g.addColorStop(0.7, 'rgba(5,3,2,0)');
      g.addColorStop(1, 'rgba(5,3,2,.95)');
      c.fillStyle = g;
      c.fillRect(0, 0, n, n);
      c.fillStyle = '#050302';
      c.beginPath();
      c.arc(64, 64, 24, 0, 7);
      c.fill();
      const t = new T.CanvasTexture(cv);
      t.colorSpace = T.SRGBColorSpace;
      return t;
    });
  const disc = () =>
      memo('disc', () => {
        /* the iris lies on the round of the eye */
        const n = new T.PlaneGeometry(2, 2, 14, 14),
          p = n.attributes.position;
        for (let k = 0; k < p.count; k++) {
          const x = p.getX(k),
            y = p.getY(k),
            r = Math.max(Math.abs(x), Math.abs(y)),
            l = Math.hypot(x, y) || 1;
          p.setXYZ(k, (x / l) * r, (y / l) * r, Math.sqrt(3.19 - r * r) - 1.786);
          n.attributes.uv.setXY(k, ((x / l) * r) / 2 + 0.5, ((y / l) * r) / 2 + 0.5);
        }
        n.computeVertexNormals();
        return n;
      }),
    half = () => memo('half', () => new T.SphereGeometry(1, 26, 12, 0, PI * 2, 0, PI / 2));

  /* ================= one hero ================= */
  function person(i, full = true) {
    const f = F[i],
      root = new T.Group(),
      g = grp(root),
      head = grp(g),
      rn = seeded(5 + i * 13),
      cloth = (c, o) => [c, { r: 0.86, rim: 0.35, w: 0.12, ...o }],
      leather = c => [c, { r: 0.5, rim: 0.4, w: 0.2 }],
      skin = [f.skin, { r: 0.56, rim: 0.4 }],
      at = (az, el, out = 0) => {
        const p = skull(f, dir(az, el)),
          l = Math.hypot(...p);
        return p.map(v => v * (1 + out / l));
      };
    const fm = faceM();
    const fh = add(head, headGeo(i), fm);
    for (const x of [-1, 1]) {
      const e = grp(head, [x * 0.82, -0.02, -0.04], [0, x * -0.35, x * -0.1]);
      add(e, sph(0.2, 16, 12), skin, [0, 0, 0], [0, 0, 0], [0.32, 1.1, 0.72]);
      add(e, tor(0.15, 0.035), skin, [x * 0.04, 0.03, 0], [0, PI / 2, 0], [0.85, 1.2, 1]);
      add(e, sph(0.07, 10, 8), [f.skin, { r: 0.8 }], [x * 0.03, -0.2, 0.03]);
    }
    /* eyes */
    const E = [],
      big = f.man ? 0.165 : 0.186;
    for (const x of [-1, 1]) {
      const p = skull(f, N3(x * 0.36, 0.1, 0.92)),
        e = grp(head, [x * 0.335, 0.105, p[2] - big * 0.62], [0, x * 0.14, 0]),
        open2 = grp(e);
      add(open2, sph(big, 26, 20), ['#ded8d0', { r: 0.16, rim: 0 }]);
      const look2 = grp(open2);
      const im = memo('irisM' + i, () => new T.MeshStandardMaterial({ map: irisTex(i), roughness: 0.18, side: T.DoubleSide }));
      add(look2, disc(), im, [0, 0, big * 1.012], [0, 0, 0], big * 0.56).castShadow = false;
      add(
        look2,
        half(),
        ['#ffffff', { r: 0.02, rim: 0, t: 0.16 }],
        [0, 0, big * 0.83],
        [PI / 2, 0, 0],
        [big * 0.6, big * 0.3, big * 0.6],
      ).castShadow = false;
      add(look2, sph(big * 0.1, 8, 6), ['#ffffff', { e: '#ffffff', ei: 1 }], [-big * 0.2, big * 0.24, big * 1.12]).castShadow = false;
      const lid = add(open2, half(), [f.skin, { r: 0.6, rim: 0.2 }], [0, 0, 0], [-0.5, 0, 0], big * 1.09),
        low = add(open2, half(), [f.skin, { r: 0.6, rim: 0.2 }], [0, 0, 0], [0.5, 0, 0], [big * 1.07, -big * 1.07, big * 1.07]);
      low.material = memo(
        'lowM' + i,
        () => new T.MeshStandardMaterial({ color: new T.Color(f.skin).multiplyScalar(0.9), roughness: 0.6, side: T.DoubleSide }),
      );
      add(lid, tor(1.01, f.man ? 0.035 : 0.075), ['#160d0a', { r: 0.7, rim: 0 }], [0, 0.01, 0], [PI / 2, 0, 0]);
      if (!f.man)
        for (let q = 0; q < 7; q++) {
          const a = x * (-0.75 + q * 0.25);
          add(lid, cap(0.022, 0.3), ['#160d0a', { r: 0.7, rim: 0 }], [Math.sin(a) * 1.1, 0.07, Math.cos(a) * 1.1], [1.25, a, 0]);
        }
      const bp = skull(f, N3(x * 0.36, 0.36, 0.86)),
        brow = grp(head, [x * 0.345, 0.37, bp[2] + 0.005], [0, x * 0.42, 0]),
        Bm = [i === 4 ? '#1c120d' : f.hair, { r: 0.8, rim: 0.2 }];
      for (let q = 0; q < 5; q++) {
        const u = q / 4;
        add(
          brow,
          sph(0.1, 10, 8),
          Bm,
          [x * (-0.17 + u * 0.36), Math.sin(u * PI * 0.85) * 0.05 - 0.01, -u * 0.045],
          [0, 0, x * (0.35 - u * 0.75)],
          [0.95, (f.bw / 0.1) * (1.05 - u * 0.5), 0.45],
        );
      }
      const tear = grp(e, [x * 0.03, -0.27, big * 0.95]);
      add(tear, cap(0.022, 0.26), ['#d9f0fa', { r: 0.05, t: 0.6 }]);
      add(tear, sph(0.045, 10, 8), ['#d9f0fa', { r: 0.05, t: 0.7 }], [0, -0.17, 0.02]);
      E.push({ x, open: open2, look2, lid, low, brow, tear });
    }
    const mo = add(
      head,
      mouthGeo(i),
      new T.MeshStandardMaterial({ transparent: true, roughness: 0.42, polygonOffset: true, polygonOffsetFactor: -2 }),
    );
    mo.castShadow = false;
    const glasses = grp(head, [0, 0.12, 0.93]);
    {
      const gm = ['#0d0e11', { r: 0.12, rim: 0.8, m: 0.3 }],
        lens = ['#15181d', { r: 0.03, m: 0.7, rim: 1 }];
      for (const x of [-1, 1]) {
        add(glasses, box(0.5, 0.3, 0.05, 0.02), gm, [x * 0.33, 0, -0.02], [0, x * 0.2, x * 0.05]);
        add(glasses, sph(0.2, 18, 12), lens, [x * 0.33, 0, 0.0], [0, x * 0.2, 0], [1.13, 0.65, 0.2]);
        add(glasses, cap(0.022, 0.86), gm, [x * 0.72, 0.05, -0.46], [PI / 2, 0, x * -0.16]);
      }
      add(glasses, cap(0.025, 0.12), gm, [0, 0.05, 0.02], [0, 0, PI / 2]);
    }
    const drop = grp(head);
    for (const [a, b, r] of [
      [-0.72, 0.52, 0.05],
      [0.8, 0.42, 0.04],
      [0.74, 0.12, 0.035],
    ])
      add(drop, sph(r, 10, 8), ['#e6f4fa', { r: 0.03, t: 0.65 }], at(a, b, 0.01), [0, 0, 0], [0.8, 1.5, 0.7]);

    /* ---- hair, beards, hats */
    const hairOf = (key, list, c = f.hair) => add(head, locks(i + key, c, list), hairM);
    const R2 = (a, b) => a + rn() * (b - a);
    if (i === 0) {
      add(
        head,
        bowl('h0', [0.87, 1.03, 1.02], a => (Math.abs(a) < 0.95 ? 0.62 : Math.abs(a) < 1.35 ? 0.3 : -0.35)),
        [f.hair, { r: 0.95 }],
        [0, 0.01, 0],
      );
      /* steel helmet with a cloth cover, a band, chin straps and goggles pushed up */
      const cov = cloth('#5c6344', { camo: 0.9, w: 0.7 });
      const end = a => (Math.abs(a) < 0.8 ? 0.33 : 0.33 - 0.42 * sm(0.8, 1.35, Math.abs(a)) - 0.12 * sm(2.2, 3, Math.abs(a)));
      add(
        head,
        bowl('hel', [1.05, 1.16, 1.16], end, (a, e, r) => 0.05 * sm(0.75, 1, r) + 0.008 * Math.sin(a * 9) * r),
        cov,
        [0, 0.1, -0.02],
      ).material.side = T.DoubleSide;
      add(
        head,
        bowl('hin', [0.99, 1.09, 1.1], a => end(a) + 0.02),
        ['#23241c', { r: 0.95 }],
        [0, 0.1, -0.02],
      ).material.side = T.DoubleSide;
      add(head, tor(1.045, 0.035), ['#2c2d22', { r: 0.95 }], [0, 0.55, -0.02], [PI / 2 - 0.03, 0, 0], [0.98, 1.09, 2.2]);
      const gg = grp(head, [0, 0.76, 0.95], [-0.42, 0, 0]);
      add(gg, box(1.02, 0.36, 0.16, 0.12), ['#1c1d1a', { r: 0.7 }]);
      add(gg, box(0.9, 0.26, 0.1, 0.09), ['#8a5a22', { r: 0.05, m: 0.6, rim: 1 }], [0, 0, 0.06]);
      for (const x of [-1, 1]) {
        add(head, cap(0.028, 0.78), ['#33301f', { r: 0.9 }], [x * 0.8, -0.42, 0.18], [0.35, 0, x * -0.14]);
        add(head, cap(0.028, 0.5), ['#33301f', { r: 0.9 }], [x * 0.42, -0.9, 0.52], [0.5, 0, x * -1]);
      }
      const li = [];
      for (let q = 0; q < 46; q++) {
        const x = q % 2 ? 1 : -1,
          u = rn(),
          a = at(x * (0.03 + u * 0.36), -0.33 - rn() * 0.05, 0.02),
          d = at(x * (0.2 + u * 0.34), -0.46 - u * 0.1 - rn() * 0.05, 0.05);
        li.push([a, [(a[0] + d[0]) / 2, (a[1] + d[1]) / 2 + 0.03, Math.max(a[2], d[2]) + 0.05], d, 0.042, 0.7]);
      }
      hairOf('mo', li);
    }
    if (i === 1) {
      add(
        head,
        bowl('h1', [0.9, 1.06, 1.05], a =>
          Math.abs(a) < 0.9 ? 0.72 - 0.25 * Math.abs(a) : Math.abs(a) < 1.35 ? 0.35 - (Math.abs(a) - 0.9) * 0.8 : -0.55,
        ),
        [f.hair, { r: 0.6 }],
      );
      const li = [];
      for (let q = 0; q < 120; q++) {
        const x = q % 2 ? 1 : -1,
          az = x * R2(1.0, 3.1),
          a = at(az, R2(0.15, 0.75), 0.07),
          fr = Math.abs(az) < 1.5;
        li.push([
          a,
          [a[0] * 1.17, -0.35 + rn() * 0.2, a[2] * 1.1 - 0.05],
          [Math.sin(az) * R2(0.72, 1.02), R2(-1.75, -1.15), Math.cos(az) * R2(0.6, 0.85) + (fr ? 0.12 : -0.08)],
          R2(0.07, 0.125),
          0.5,
        ]);
      }
      for (let q = 0; q < 34; q++) {
        const u = q / 33,
          a = at(-0.35 + u * 0.3, 0.82, 0.07),
          x = u < 0.35 ? -1 : 1;
        li.push([a, at(x * (0.35 + u * 0.4), 0.62, 0.16), at(x * R2(0.95, 1.2), R2(-0.05, 0.25), 0.09), 0.075, 0.45]);
      }
      hairOf('ha', li);
      /* a beret, pulled to one side */
      const be = cloth('#8e1524', { r: 0.92 });
      add(
        head,
        loft(
          'ber',
          [
            [1.36, 0.1, 0.1, 0.28, -0.02],
            [1.33, 0.62, 0.6, 0.26, -0.02],
            [1.16, 1.08, 1.0, 0.24, -0.03],
            [0.92, 1.16, 1.08, 0.22, -0.03],
            [0.74, 0.98, 1.0, 0.06, -0.02],
            [0.6, 0.85, 0.9, 0, -0.03],
          ],
          2,
        ),
        be,
        [0, -0.02, 0],
        [-0.1, 0, -0.13],
      );
      add(head, tor(0.86, 0.04), leather('#1d1416'), [0, 0.6, -0.03], [PI / 2 - 0.1, 0.13, 0], [1, 1.06, 1.8]);
      add(head, star(0.13, 0.03), GOLD, [-0.42, 0.86, 0.9], [-0.25, -0.45, 0.05]);
    }
    if (i === 2) {
      add(
        head,
        bowl('h2', [0.89, 1.05, 1.04], a => (Math.abs(a) < 0.9 ? 0.68 : Math.abs(a) < 1.4 ? 0.3 : -0.45)),
        [f.hair, { r: 0.6 }],
      );
      const li = [];
      for (let q = 0; q < 60; q++) {
        const u = q / 59,
          x = u < 0.4 ? -1 : 1,
          a = at(-0.2 + rn() * 0.12, 0.98, 0.06);
        li.push([a, at(x * (0.4 + rn() * 0.45), 0.68, 0.17), at(x * R2(0.85, 1.35), R2(-0.25, 0.3), 0.08), R2(0.06, 0.1), 0.45]);
      }
      for (let q = 0; q < 70; q++) {
        const az = R2(1.2, 5.1),
          a = at(az, R2(0.2, 1.1), 0.05);
        li.push([a, [a[0] * 1.08, a[1] * 0.6 + 0.1, a[2] * 1.15], [R2(-0.16, 0.16), 0.18 + rn() * 0.2, -1.12], 0.09, 0.45]);
      }
      /* a long braid over the shoulder */
      for (let q = 0; q < 26; q++) {
        const u = q / 25,
          p = t => [0.95 * sm(0, 0.65, t) + 0.05, 0.15 - 1.95 * t, -1.18 + 1.75 * sm(0.18, 0.75, t)],
          a = p(u * 0.86),
          d = p(Math.min(1, u * 0.86 + 0.16)),
          w = (q % 2 ? 1 : -1) * 0.12;
        li.push([
          [a[0] + w, a[1], a[2]],
          [(a[0] + d[0]) / 2 + w * 1.5, (a[1] + d[1]) / 2, (a[2] + d[2]) / 2 + 0.08],
          [d[0] - w, d[1], d[2]],
          0.125,
          0.8,
        ]);
      }
      hairOf('ha', li);
      /* flying goggles on the forehead */
      const gg = grp(head, [0, 0.66, 0.83], [-0.5, 0, 0]);
      for (const x of [-1, 1]) {
        const q = grp(gg, [x * 0.29, 0, 0], [0, x * 0.3, 0]);
        add(q, cyl(0.27, 0.3, 0.16, 28), leather('#4a3122'), [0, 0, 0], [PI / 2, 0, 0], [1.05, 1, 0.82]);
        add(q, tor(0.255, 0.035), ['#a08048', { r: 0.35, m: 0.9 }], [0, 0, 0.09], [0, 0, 0], [1.05, 0.82, 1]);
        add(q, sph(0.24, 22, 14), ['#33454c', { r: 0.03, m: 0.7, rim: 1 }], [0, 0, 0.07], [0, 0, 0], [1.05, 0.82, 0.22]);
      }
      add(gg, box(0.14, 0.09, 0.08, 0.03), leather('#4a3122'));
      add(head, tor(0.87, 0.045), leather('#3a261a'), [0, 0.42, -0.06], [PI / 2 - 0.3, 0, 0], [0.97, 1.07, 1.9]);
    }
    if (i === 3) {
      add(
        head,
        bowl('h3', [0.88, 1.04, 1.04], a => (Math.abs(a) < 0.95 ? 0.62 : Math.abs(a) < 1.35 ? 0.2 : -0.5)),
        [f.hair, { r: 0.7 }],
      );
      const li = [];
      for (let q = 0; q < 210; q++) {
        const az = R2(-1.38, 1.38),
          sd = Math.abs(az),
          a = at(az, sd > 1.05 ? R2(-0.75, 0.05) : R2(-1.05, -0.62), 0.02);
        if (sd < 0.3 && a[1] > -0.62) continue;
        const len = 0.62 - sd * 0.24;
        li.push([
          a,
          [a[0] * 1.16, a[1] - len * 0.45, a[2] * 1.12 + 0.05],
          [a[0] * R2(0.72, 1.0), a[1] - len * R2(0.75, 1.15), a[2] * 0.98 + R2(0, 0.1)],
          R2(0.05, 0.085),
          0.65,
        ]);
      }
      for (let q = 0; q < 60; q++) {
        const x = q % 2 ? 1 : -1,
          u = rn(),
          a = at(x * (0.02 + u * 0.32), -0.32 - rn() * 0.05, 0.03),
          d = at(x * (0.3 + u * 0.38), -0.52 - u * 0.16 - rn() * 0.06, 0.09);
        li.push([a, [(a[0] + d[0]) / 2, (a[1] + d[1]) / 2 + 0.03, Math.max(a[2], d[2]) + 0.07], d, 0.055, 0.7]);
      }
      for (let q = 0; q < 50; q++) {
        const x = q % 2 ? 1 : -1,
          az = x * R2(1.45, 2.9),
          a = at(az, R2(-0.05, 0.4), 0.05);
        li.push([a, [a[0] * 1.1, a[1] - 0.3, a[2] * 1.08], [a[0] * 0.95, a[1] - R2(0.45, 0.7), a[2] * 0.95], 0.08, 0.5]);
      }
      hairOf('be', li);
      /* the captain's cap */
      add(
        head,
        loft(
          'cap3',
          [
            [1.33, 0.4, 0.4, 0, -0.1],
            [1.34, 1.02, 1.06, 0, -0.04],
            [1.26, 1.2, 1.24, 0, 0],
            [1.02, 1.05, 1.12, 0, 0],
            [0.86, 0.93, 1.0, 0, -0.01],
          ],
          2,
          40,
        ),
        cloth('#d9d8d2'),
        [0, 0, 0],
        [-0.07, 0, 0],
      );
      add(
        head,
        loft(
          'band3',
          [
            [0.9, 0.945, 1.02, 0, -0.01],
            [0.58, 0.925, 1.0, 0, -0.01],
          ],
          2,
          40,
        ),
        cloth('#141b2c'),
        [0, 0, 0],
        [-0.07, 0, 0],
      );
      add(
        head,
        bowl('peak', [0.94, 0.26, 0.62], a => (Math.abs(a) < 1.5 ? 0.02 : 1.2)),
        ['#0b0d12', { r: 0.12, rim: 0.8, m: 0.2 }],
        [0, 0.56, 0.52],
        [0.16, 0, 0],
      ).material.side = T.DoubleSide;
      add(head, cap(0.028, 1.3), GOLD, [0, 0.665, 0.99], [0, 0, PI / 2]);
      const em = grp(head, [0, 0.83, 1.03], [-0.12, 0, 0]);
      add(em, sph(0.15, 18, 12), GOLD, [0, 0, 0], [0, 0, 0], [1, 1, 0.3]);
      add(em, cap(0.018, 0.17), ['#141b2c', { r: 0.8 }], [0, 0, 0.05]);
      add(em, tor(0.06, 0.016, PI), ['#141b2c', { r: 0.8 }], [0, -0.03, 0.05], [0, 0, PI]);
      for (const x of [-1, 1])
        for (let q = 0; q < 4; q++)
          add(em, sph(0.06, 10, 8), GOLD, [x * (0.16 + q * 0.045), -0.07 + q * 0.055, -0.01], [0, 0, x * (0.6 + q * 0.1)], [0.6, 1.2, 0.3]);
    }
    if (i === 4) {
      add(
        head,
        bowl('h4', [0.865, 1.03, 1.02], a => (Math.abs(a) < 1 ? 0.66 : Math.abs(a) < 1.35 ? 0.25 : -0.35)),
        ['#2a1a12', { r: 0.95 }],
      );
      const li = [];
      for (let q = 0; q < 150; q++) {
        const u = q / 149,
          el = 0.62 + u * 2.35,
          b = [R2(-0.11, 0.11), Math.sin(el) * 0.98, Math.cos(el) * 0.98],
          h = 0.52 + 0.2 * Math.sin(u * PI) + rn() * 0.12;
        li.push([
          b,
          [b[0] * 1.3, b[1] * (1 + h * 0.6), b[2] * (1 + h * 0.5) - 0.02],
          [b[0] * R2(0.4, 1.6), b[1] * (1 + h) + 0.05, b[2] * (1 + h * 0.75) - 0.2],
          R2(0.06, 0.1),
          0.6,
        ]);
      }
      hairOf('mh', li);
      const go = [];
      for (let q = 0; q < 34; q++) {
        const a = at(R2(-0.2, 0.2), R2(-1.05, -0.78), 0.0);
        go.push([a, [a[0], a[1] - 0.08, a[2] + 0.07], [a[0] * 0.5, a[1] - R2(0.12, 0.24), a[2] + 0.04], 0.04, 0.7]);
      }
      hairOf('go', go, '#1a100b');
      /* a radio headset with a microphone */
      add(head, tor(1.0, 0.05, PI), ['#17191c', { r: 0.6 }], [0, 0.03, -0.02], [0, 0, 0], [0.96, 1.1, 1.8]);
      for (const x of [-1, 1]) {
        add(head, cyl(0.25, 0.28, 0.2, 26), ['#17191c', { r: 0.75 }], [x * 0.9, -0.03, -0.02], [0, 0, PI / 2]);
        add(head, cyl(0.19, 0.21, 0.07, 26), ['#4a5135', { r: 0.6, w: 0.6 }], [x * 1.02, -0.03, -0.02], [0, 0, PI / 2]);
      }
      add(head, cap(0.022, 0.62), ['#17191c', { r: 0.6 }], [-0.72, -0.38, 0.5], [1.15, 0, -0.5]);
      add(head, sph(0.062, 12, 10), ['#0c0d0e', { r: 0.95 }], [-0.4, -0.52, 0.86], [0, 0, 0], [1, 0.8, 0.8]);
      add(head, tor(0.055, 0.015), STEEL, [0.86, -0.26, 0.0]);
      const sc = add(head, cap(0.012, 0.2), ['#c08a68', { r: 0.5 }], at(-0.62, 0.02, 0.005), [0.2, -0.6, 0.35]); // an old scar
      sc.castShadow = false;
    }

    /* ---- body: the figure is about five heads tall */
    const b = grp(g),
      sh = f.man ? 1.5 : 1.22,
      hip = f.man ? 0.86 : 0.84,
      wa = f.man ? 0.88 : 0.68,
      cl = ['#5c6344', '#46525e', '#6b4a2e', '#22335c', '#23211f'][i],
      C2 = i === 2 ? leather(cl) : cloth(cl, i === 0 ? { camo: 0.9, w: 0.7 } : {}),
      pants = cloth(['#565c40', '#2c343d', '#4d4a3c', '#1d2a4a', '#3a3c44'][i], i === 0 ? { camo: 0.9, w: 0.7 } : {}),
      boot = leather(['#2c241c', '#17181a', '#3b2718', '#101114', '#151516'][i]);
    add(
      b,
      loft(
        'neck' + f.man,
        [
          [-0.62, 0.42, 0.4, 0, -0.12],
          [-1.0, f.man ? 0.42 : 0.33, f.man ? 0.4 : 0.32, 0, -0.1],
          [-1.4, f.man ? 0.52 : 0.4, 0.42, 0, -0.1],
        ],
        2,
      ),
      skin,
    );
    add(
      b,
      loft(
        'torso' + i,
        [
          [-1.22, 0.42, 0.34, 0, -0.1],
          [-1.38, sh * 0.72, 0.46, 0, -0.08],
          [-1.62, sh * 0.96, 0.6, 0, -0.03],
          [-2.1, sh * 0.88, f.man ? 0.68 : 0.7, 0, 0.03],
          [-2.7, wa * 1.12, 0.58, 0, 0.0],
          [-3.15, wa, 0.52, 0, 0],
          [-3.75, hip * 1.08, 0.6, 0, -0.03],
          [-4.05, hip * 0.98, 0.55, 0, -0.02],
        ],
        2.5,
        34,
      ),
      C2,
    );
    add(
      b,
      loft(
        'belt' + f.man,
        [
          [-3.22, wa * 1.05, 0.57],
          [-3.46, wa * 1.1, 0.6],
        ],
        2.5,
        34,
      ),
      leather('#2a1f16'),
    );
    add(b, box(0.3, 0.26, 0.08, 0.03), i === 0 || i === 4 ? STEEL : GOLD, [0, -3.34, 0.6]);
    const pouch = (x, y, z, w = 0.34, h = 0.42, c = '#4a4c35') => {
      add(b, box(w, h, 0.22, 0.05), cloth(c, { w: 0.6 }), [x, y, z], [0, x * 0.25, 0]);
      add(b, box(w * 1.06, h * 0.36, 0.25, 0.04), cloth(c, { w: 0.6 }), [x, y + h * 0.32, z + 0.01], [0, x * 0.25, 0]);
      add(b, sph(0.025, 8, 6), STEEL, [x, y + h * 0.2, z + 0.15]);
    };
    const vest = (c, len = 1) =>
      add(
        b,
        loft(
          'vest' + i,
          [
            [-1.42, sh * 0.6, 0.54, 0, -0.04],
            [-1.7, sh * 0.8, 0.72, 0, -0.01],
            [-2.2, sh * 0.82, 0.78, 0, 0.03],
            [-2.75 - 0.25 * len, wa * 1.18, 0.68, 0, 0.02],
            [-2.8 - 0.25 * len, wa * 1.1, 0.6, 0, 0.02],
          ],
          2.8,
          34,
        ),
        c,
      );
    const strap = (x, c = '#33352a') => {
      add(b, box(0.24, 0.95, 0.07, 0.03), cloth(c), [x * 0.62, -1.72, 0.6], [-0.18, 0, x * 0.06]);
      add(b, box(0.26, 0.5, 0.09, 0.03), cloth(c), [x * 0.66, -1.32, 0.16], [-1.15, 0, x * 0.12]);
    };
    if (i === 0) {
      vest(cloth('#4b4e36', { w: 0.7 }));
      for (const x of [-1, 1]) strap(x, '#3a3c2a');
      for (const x of [-0.62, -0.21, 0.21, 0.62]) pouch(x, -2.72, 0.7, 0.36, 0.52, '#45482f');
      pouch(-0.6, -2.08, 0.74, 0.32, 0.34, '#45482f');
      add(b, box(0.24, 0.5, 0.18, 0.04), ['#17181a', { r: 0.7 }], [0.72, -1.95, 0.74], [0, 0.2, 0]);
      add(b, cap(0.02, 0.6), ['#17181a', { r: 0.7 }], [0.8, -1.45, 0.72]);
      for (let q = 0; q < 2; q++)
        add(b, sph(0.13, 14, 10), ['#3c4a2c', { r: 0.6, w: 0.8 }], [-0.18 + q * 0.34, -2.1, 0.86], [0, 0, 0], [0.85, 1.15, 0.85]);
      add(b, tor(0.42, 0.12), cloth('#6f6a4c'), [0, -1.2, -0.02], [PI / 2 - 0.15, 0, 0], [1.05, 0.98, 1.1]);
    }
    if (i === 1) {
      /* a dark uniform jacket with a red neckerchief, a cross strap and a holster */
      for (const x of [-1, 1]) {
        add(b, box(0.34, 0.8, 0.05, 0.02), cloth('#2f3439'), [x * 0.2, -1.74, 0.66], [-0.2, x * 0.18, x * 0.42]);
        add(b, box(0.4, 0.07, 0.3, 0.03), cloth('#8e1524'), [x * 0.88, -1.4, -0.04], [0, 0, -x * 0.32]);
        add(b, box(0.4, 0.34, 0.05, 0.02), cloth('#33383e'), [x * 0.55, -2.35, 0.7], [0.08, x * 0.24, 0]);
        add(b, sph(0.035, 8, 6), GOLD, [x * 0.55, -2.26, 0.74]);
      }
      for (let q = 0; q < 4; q++) add(b, sph(0.045, 10, 8), GOLD, [0.05, -2.2 - q * 0.3, 0.72 - q * 0.03], [0, 0, 0], [1, 1, 0.5]);
      add(b, tor(0.4, 0.12), cloth('#9b1a2a'), [0, -1.18, -0.03], [PI / 2 - 0.25, 0, 0], [1.02, 1.05, 1]);
      add(
        b,
        loft(
          'sca',
          [
            [-1.2, 0.2, 0.09],
            [-1.45, 0.17, 0.07],
            [-1.75, 0.02, 0.02],
          ],
          2,
        ),
        cloth('#9b1a2a'),
        [0.02, 0, 0.6],
        [-0.15, 0, 0.08],
      );
      add(b, box(0.14, 2.45, 0.06, 0.02), leather('#2a1b14'), [0, -2.35, 0.7], [0.03, 0, 0.62]);
      add(b, box(0.36, 0.62, 0.2, 0.06), leather('#2a1b14'), [0.92, -3.75, 0.2], [0, 0.8, 0]);
    }
    if (i === 2) {
      /* a leather flying jacket with a fleece collar, open over a light shirt */
      add(
        b,
        loft(
          'shi',
          [
            [-1.35, 0.3, 0.1],
            [-2.1, 0.32, 0.12],
            [-3.1, 0.26, 0.08],
          ],
          2.4,
        ),
        cloth('#c9c1ae'),
        [0, 0, 0.62],
      );
      const fl = [];
      for (let q = 0; q < 130; q++) {
        const a = R2(-2.6, 2.6),
          p = [Math.sin(a) * 0.62, -1.34 - (Math.abs(a) < 1 ? (1 - Math.abs(a)) * 0.35 : 0) + rn() * 0.16, Math.cos(a) * 0.58 - 0.04];
        if (Math.abs(a) < 0.25) continue;
        fl.push([
          p,
          [p[0] * 1.18, p[1] + R2(-0.05, 0.1), p[2] * 1.18],
          [p[0] * 1.24 + R2(-0.07, 0.07), p[1] + R2(-0.14, 0.06), p[2] * 1.24],
          0.085,
          0.9,
        ]);
      }
      add(b, locks('fleece', '#b9a88a', fl), hairM);
      for (const x of [-1, 1]) {
        add(b, cap(0.022, 1.5), STEEL, [x * 0.3, -2.45, 0.74], [0.03, 0, x * 0.03]);
        add(b, box(0.42, 0.06, 0.05, 0.02), leather('#4d331f'), [x * 0.68, -2.2, 0.68], [0, x * 0.3, x * 0.3]);
      }
      add(b, box(0.32, 0.22, 0.03, 0.01), cloth('#a63a24'), [-0.68, -1.92, 0.7], [0, -0.3, 0]);
      add(b, star(0.08, 0.02), ['#e9e2cc', { r: 0.8 }], [-0.68, -1.92, 0.73], [0, -0.3, 0]);
    }
    if (i === 3) {
      /* a double-breasted navy coat with epaulettes and ribbons */
      for (const x of [-1, 1]) {
        for (let q = 0; q < 4; q++) add(b, sph(0.06, 12, 8), GOLD, [x * 0.3, -2.0 - q * 0.36, 0.74 - q * 0.035], [0, 0, 0], [1, 1, 0.5]);
        add(b, box(0.42, 0.9, 0.05, 0.02), cloth('#182544'), [x * 0.24, -1.66, 0.65], [-0.22, x * 0.2, x * 0.45]);
        add(b, box(0.62, 0.07, 0.36, 0.03), GOLD, [x * 1.06, -1.42, -0.04], [0, 0, -x * 0.3]);
        for (let q = 0; q < 7; q++) add(b, cap(0.022, 0.13), GOLD, [x * 1.37, -1.6, -0.2 + q * 0.055]);
      }
      add(
        b,
        loft(
          'shi3',
          [
            [-1.2, 0.24, 0.12],
            [-1.75, 0.02, 0.05],
          ],
          2,
        ),
        cloth('#dcdcd6'),
        [0, 0, 0.56],
        [-0.2, 0, 0],
      );
      for (let q = 0; q < 6; q++)
        add(
          b,
          box(0.13, 0.08, 0.03, 0.01),
          [['#8e1f24', '#2d4d7c', '#b08d35', '#3f6b41', '#e0ddd0', '#6b2a66'][q], { r: 0.8 }],
          [-0.86 + (q % 3) * 0.14, -1.94 - ((q / 3) | 0) * 0.1, 0.63],
          [0, -0.35, 0],
        );
      add(
        b,
        loft(
          'skirt3',
          [
            [-3.45, 0.98, 0.64],
            [-4.2, 1.1, 0.74],
            [-5.0, 1.16, 0.78],
          ],
          2.5,
          34,
        ),
        C2,
      );
    }
    if (i === 4) {
      vest(leather('#1d1a18'), 0.7);
      add(
        b,
        loft(
          'shirt4',
          [
            [-1.3, 0.34, 0.1],
            [-2.1, 0.36, 0.12],
            [-3.0, 0.24, 0.08],
          ],
          2.4,
        ),
        cloth('#4e5050'),
        [0, 0, 0.72],
      );
      /* cartridge belt across the chest */
      for (let q = 0; q < 15; q++) {
        const u = q / 14 - 0.5,
          z = 0.86 - u * u * 0.75;
        add(b, cyl(0.045, 0.05, 0.26, 10), ['#a8803a', { r: 0.3, m: 0.9 }], [u * 1.75, -2.25 + u * 1.7, z], [0.15, 0, -0.8]);
        add(b, sph(0.043, 8, 6), ['#8a5a3a', { r: 0.35, m: 0.8 }], [u * 1.75 + 0.1, -2.25 + u * 1.7 + 0.1, z + 0.02]);
      }
      for (const x of [-1, 1])
        for (let q = 0; q < 5; q++) add(b, sph(0.04, 8, 6), STEEL, [x * (0.62 + q * 0.11), -1.4 - q * 0.02, 0.38 - q * 0.05]);
      add(b, tor(0.3, 0.018), STEEL, [0, -1.42, 0.4], [1.1, 0, 0], [1, 1.2, 1]);
      add(b, box(0.12, 0.2, 0.02, 0.01), STEEL, [0, -1.82, 0.74]);
    }
    const sleeve = i === 4 ? skin : C2,
      glove = i === 0 || i === 4 ? leather('#26221d') : i === 1 ? leather('#1d1a1c') : skin;
    const arm = x => {
      const a = grp(b, [x * sh * 0.93, -1.62, -0.03], [0, 0, x * 0.16]),
        w = f.man ? 1 : 0.8;
      add(
        a,
        loft(
          'ua' + i,
          [
            [0.2, 0.12 * w, 0.14 * w],
            [0.08, 0.36 * w, 0.38 * w],
            [-0.25, 0.38 * w, 0.4 * w],
            [-0.8, 0.32 * w, 0.33 * w],
            [-1.12, 0.27 * w, 0.28 * w],
            [-1.25, 0.2 * w, 0.2 * w],
          ],
          2,
          18,
        ),
        sleeve,
      );
      const fo = grp(a, [0, -1.12, 0], [-0.42, 0, -x * 0.1]);
      add(
        fo,
        loft(
          'fa' + i,
          [
            [0.14, 0.2 * w, 0.2 * w],
            [0, 0.28 * w, 0.28 * w],
            [-0.35, 0.29 * w, 0.29 * w],
            [-0.95, 0.2 * w, 0.21 * w],
            [-1.02, 0.17 * w, 0.17 * w],
          ],
          2,
          18,
        ),
        i === 0 ? cloth('#5c6344', { camo: 0.9, w: 0.7 }) : sleeve,
      );
      if (i === 0) add(fo, box(0.42, 0.36, 0.2, 0.08), ['#2c2d22', { r: 0.8 }], [0, 0.02, -0.22]);
      if (i === 3) for (let q = 0; q < 3; q++) add(fo, tor(0.215 * w, 0.022), GOLD, [0, -0.72 - q * 0.08, 0], [PI / 2, 0, 0], [1, 1.02, 1]);
      if (i === 4) for (const y of [-0.72, -0.86]) add(fo, tor(0.215, 0.045), leather('#1a1715'), [0, y, 0], [PI / 2, 0, 0]);
      const h = grp(fo, [0, -1.1, 0], [-0.1, 0, 0], w);
      add(
        h,
        loft(
          'palm',
          [
            [0.12, 0.15, 0.13],
            [-0.05, 0.21, 0.13],
            [-0.28, 0.23, 0.12],
            [-0.36, 0.19, 0.1],
          ],
          2.4,
          16,
        ),
        glove,
        [0, 0, 0],
        [0, PI / 2, 0],
      );
      for (let q = 0; q < 4; q++) {
        const fi = grp(h, [0, -0.32, -0.15 + q * 0.1], [0, 0, -x * 0.35]);
        add(fi, cap(0.052, 0.13), glove, [0, -0.08, 0]);
        add(fi, cap(0.047, 0.12), i === 4 ? skin : glove, [-x * 0.05, -0.23, 0], [0, 0, -x * 0.5]);
      }
      add(h, cap(0.058, 0.17), glove, [-x * 0.05, -0.14, 0.2], [-0.7, 0, -x * 0.3]);
      return a;
    };
    const leg = x => {
      const a = grp(b, [x * 0.44, -3.9, 0]),
        w = f.man ? 1 : 0.9;
      add(
        a,
        loft(
          'th' + i,
          [
            [0.25, 0.4 * w, 0.44],
            [-0.2, 0.46 * w, 0.48],
            [-1.0, 0.38 * w, 0.4],
            [-1.6, 0.31 * w, 0.32, 0, 0.03],
            [-2.2, 0.32 * w, 0.34, 0, -0.03],
            [-2.8, 0.27 * w, 0.28, 0, -0.02],
          ],
          2.2,
          20,
        ),
        pants,
      );
      if (i === 0) add(a, box(0.46, 0.44, 0.16, 0.08), ['#2c2d22', { r: 0.8 }], [0, -1.55, 0.32]);
      if (i === 0 || i === 2) add(a, box(0.14, 0.5, 0.42, 0.05), pants, [x * 0.42 * w, -0.95, 0]);
      add(
        a,
        loft(
          'bo' + f.man,
          [
            [-2.1, 0.32 * w, 0.33],
            [-2.6, 0.29 * w, 0.3],
            [-3.05, 0.25 * w, 0.3, 0, 0.03],
            [-3.25, 0.27 * w, 0.46, 0, 0.17],
            [-3.46, 0.29 * w, 0.56, 0, 0.23],
          ],
          2.4,
          22,
        ),
        boot,
      );
      add(
        a,
        loft(
          'so' + f.man,
          [
            [-3.42, 0.31 * w, 0.59, 0, 0.23],
            [-3.55, 0.31 * w, 0.59, 0, 0.23],
          ],
          2.6,
          22,
        ),
        ['#0e0d0c', { r: 0.95 }],
      );
      for (let q = 0; q < 4; q++)
        add(a, cap(0.02, 0.24), ['#0e0d0c', { r: 0.9 }], [0, -2.5 - q * 0.16, 0.31 + q * 0.012], [0, 0, PI / 2 + (q % 2 ? 0.2 : -0.2)]);
      return a;
    };
    const aL = arm(-1),
      aR = arm(1),
      lL = full && leg(-1),
      lR = full && leg(1);
    if (full && i === 3) {
      const fo = aR.children[1];
      add(fo, cap(0.045, 3.1), ['#3a2415', { r: 0.35 }], [0, -1.35, 1.25], [PI / 2 - 0.2, 0, 0]);
      add(fo, sph(0.12, 14, 10), GOLD, [0, -1.05, -0.35]);
    }
    const gt = grp(b, [0, -2.95, 1.0], [0, 0, 0.5]);
    gt.visible = false;
    if (full && i === 4) {
      add(
        gt,
        loft(
          'gbody',
          [
            [0.09, 0.1, 0.1],
            [0.09, 0.62, 0.5, -0.32, 0],
            [-0.09, 0.62, 0.5, -0.32, 0],
            [-0.09, 0.1, 0.1],
          ],
          2.6,
        ),
        ['#6e1410', { r: 0.12, rim: 0.8 }],
        [0, 0, 0],
        [PI / 2, 0, 0],
      );
      add(gt, box(0.5, 0.24, 0.05, 0.02), ['#141414', { r: 0.2 }], [-0.25, 0, 0.1]);
      add(gt, box(1.9, 0.15, 0.09, 0.03), ['#3a2415', { r: 0.4 }], [1.15, 0, 0.06]);
      add(gt, box(0.42, 0.24, 0.08, 0.03), ['#141414', { r: 0.3 }], [2.25, 0.02, 0.05]);
      for (let q = 0; q < 3; q++) add(gt, box(2.5, 0.008, 0.008, 0.002), STEEL, [0.75, -0.04 + q * 0.04, 0.14]);
    }
    if (full) {
      const k = 3.1 / 7.45;
      g.scale.setScalar(k);
    }
    root.userData = { head, E, mo, glasses, drop, aL, aR, fL: aL.children[1], fR: aR.children[1], lL, lR, gt, b, i, m: '', face: fm, fh };
    setMood(root, 'normal');
    return root;
  }
  /* brows: how much they lean, how high; lids: 0 = shut, 1 = wide open */
  const LOOK = {
    normal: [0.06, 0, 0.62, 0.55],
    happy: [-0.08, 0.04, 0.46, 0.2],
    angry: [-0.42, -0.07, 0.42, 0.35],
    mad: [-0.55, -0.08, 0.6, 0.4],
    sad: [0.36, 0.02, 0.36, 0.5],
    cry: [0.44, 0.04, 0.2, 0.15],
    worried: [0.34, 0.07, 0.8, 0.65],
    hurt: [-0.3, -0.06, -0.08, -0.05],
    shock: [0.08, 0.12, 1.05, 0.9],
    star: [-0.12, 0.07, 0.72, 0.3],
    cool: [-0.16, 0, 0.5, 0.4],
    tease: [-0.12, 0.05, 0.42, 0.35],
    ko: [0.16, 0, -0.1, -0.05],
  };
  function setMood(root, m) {
    const u = root.userData;
    if (u.m === m) return;
    u.m = m;
    const [lean, up, top, low] = LOOK[m] || LOOK.normal;
    u.mo.material.map = mouth(m, u.i);
    u.mo.material.needsUpdate = true;
    for (const e of u.E) {
      const shut = m === 'tease' && e.x > 0;
      e.lid.rotation.x = shut ? 0.15 : -0.95 * top;
      e.lid.rotation.z = lean * -e.x * -0.5;
      e.low.rotation.x = shut ? 0.05 : 0.85 * low;
      e.look2.rotation.set(m === 'sad' ? 0.2 : m === 'star' ? -0.12 : 0, m === 'tease' ? 0.2 : 0, 0);
      e.brow.rotation.z = -e.x * lean;
      e.brow.position.y = 0.37 + up + (m === 'tease' && e.x < 0 ? 0.06 : 0);
      e.tear.visible = m === 'cry' || (m === 'sad' && e.x > 0);
    }
    u.glasses.visible = m === 'cool';
    u.drop.visible = m === 'worried' || m === 'shock' || m === 'hurt';
    u.face.color.set(m === 'mad' ? '#ffd2c6' : m === 'ko' ? '#d9dfd6' : '#ffffff');
  }
  return { person, setMood };
};
