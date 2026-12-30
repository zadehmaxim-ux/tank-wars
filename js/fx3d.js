/* Fire, smoke, dirt and sparks for the 3D view. Everything is a soft picture that always faces the camera, moved here and drawn in one go.
   It only looks: nothing in here changes the battle. */
window.makeFx = (T, scene, { noise }) => {
  const rnd = (a, b) => a + Math.random() * (b - a),
    PI = Math.PI,
    MAXP = 1100,
    SMOKE = 0, // lit from the upper right, grows and thins out
    FIRE = 1, // starts white hot, cools down to orange, red and then dark smoke
    SPARK = 2, // a thin glowing streak along its way
    DIRT = 3, // earth thrown up: a ragged brown streak
    GLOW = 4, // soft light
    RING = 5, // a thin pressure ring
    FLAME = 6, // a tongue of fire that stands on what burns
    LAYERS = [SMOKE, FIRE, DIRT, FLAME, RING, GLOW, SPARK]; // what lies over what
  let strength = 1; // a weak phone gets fewer
  /* one picture with four different billowing clouds: red = thickness, green = fine detail, blue and alpha = which way the surface leans,
     so that every cloud is lit from the side of the sun, whichever way it is turned */
  const cloudTex = (() => {
    const n = 384,
      m = n / 2,
      d = new Uint8Array(n * n * 4),
      h = new Float32Array(n * n),
      big = noise(5, 2, 19),
      a = noise(9, 3, 71),
      b = noise(19, 3, 93),
      f = noise(40, 3, 37),
      puffy = (q, u, v) => 1 - Math.abs(q(u, v) * 2 - 1); // round lumps with sharp folds between them, like real smoke
    for (let j = 0; j < n; j++)
      for (let i = 0; i < n; i++) {
        const u = ((i % m) + 0.5) / m - 0.5,
          v = ((j % m) + 0.5) / m - 0.5,
          U = i / n,
          V = j / n,
          w = puffy(a, U, V) * 0.5 + puffy(b, U, V) * 0.32 + puffy(f, U, V) * 0.18,
          r = Math.hypot(u, v) * 2,
          e = r + (big(U, V) - 0.5) * 1.5 + (a(V, U) - 0.5) * 0.7; // no cloud is round
        h[j * n + i] = Math.max(0, Math.min(1.1, (1 - e) * 1.25)) ** 0.7 * (0.3 + 0.95 * w) * Math.min(1, Math.max(0, (1 - r) * 5));
      }
    for (let j = 0; j < n; j++)
      for (let i = 0; i < n; i++) {
        const o = j * n + i,
          k = o * 4,
          H = (x, y) => h[Math.max(0, Math.min(n - 1, y)) * n + Math.max(0, Math.min(n - 1, x))],
          s = 19,
          gx = (H(i - 1, j) - H(i + 1, j)) * s * 0.5 + (H(i - 4, j) - H(i + 4, j)) * s * 0.18,
          gy = (H(i, j - 1) - H(i, j + 1)) * s * 0.5 + (H(i, j - 4) - H(i, j + 4)) * s * 0.18,
          q = 1 / Math.hypot(gx, gy, 1);
        d[k] = 255 * Math.min(1, h[o] * 1.05);
        d[k + 1] = 255 * f(i / n, j / n);
        d[k + 2] = 127.5 + 127 * gx * q;
        d[k + 3] = 127.5 + 127 * gy * q;
      }
    const t = new T.DataTexture(d, n, n);
    t.magFilter = T.LinearFilter;
    t.minFilter = T.LinearFilter;
    t.needsUpdate = true;
    return t;
  })();
  const g = new T.InstancedBufferGeometry();
  g.setAttribute('position', new T.Float32BufferAttribute([-1, -1, 0, 1, -1, 0, 1, 1, 0, -1, 1, 0], 3));
  g.setIndex([0, 1, 2, 0, 2, 3]);
  const at = (name, n) => {
    const a = new T.InstancedBufferAttribute(new Float32Array(MAXP * n), n);
    a.setUsage(T.DynamicDrawUsage);
    g.setAttribute(name, a);
    return a;
  };
  const aP = at('p', 4), // x y z size
    aQ = at('q', 4), // turn, stretch, age 0..1, kind
    aC = at('c', 4); // colour, thickness
  const mat = new T.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    blending: T.CustomBlending,
    blendSrc: T.OneFactor,
    blendDst: T.OneMinusSrcAlphaFactor,
    toneMapped: false,
    uniforms: { t: { value: cloudTex }, sun: { value: new T.Color('#fff4e0') }, sha: { value: new T.Color('#59606e') } },
    vertexShader: `
attribute vec4 p,q,c;varying vec2 u;varying vec4 k;varying vec4 h;
void main(){u=position.xy;k=q;h=c;
float a=q.w>5.5?.18*sin(q.x*9.+q.z*3.):q.x;float s=sin(a),o=cos(a);vec2 e=vec2(position.x*q.y,position.y);
vec2 r=vec2(e.x*o-e.y*s,e.x*s+e.y*o)*p.w;
vec4 m=viewMatrix*vec4(p.xyz,1.);m.xy+=r;gl_Position=projectionMatrix*m;}`,
    fragmentShader: `
uniform sampler2D t;uniform vec3 sun,sha;varying vec2 u;varying vec4 k;varying vec4 h;
vec3 ramp(float x){return mix(mix(mix(vec3(.05,.01,.005),vec3(.75,.11,.015),smoothstep(.05,.35,x)),vec3(1.,.42,.06),smoothstep(.3,.6,x)),vec3(1.,.93,.66),smoothstep(.6,1.,x));}
void main(){float kd=k.w,age=k.z,r=length(u);if(r>1.)discard;
if(kd>5.5){float y=u.y*.5+.5;float sd=fract(k.x*1.37)*7.;
float n1=texture2D(t,vec2(u.x*.16+sd,y*.17-age*.33+sd*.7)).g,n2=texture2D(t,vec2(u.x*.33-sd,y*.3-age*.62)).g;
float x=u.x+(n1-.5)*1.5*y+(n2-.5)*.5*y;
float wd=(1.-y)*(.35+1.1*sqrt(y))*.95;float b=1.-abs(x)/max(wd,.02);
float f=b*1.1+(n2-.5)*1.1-y*.35;float in_=smoothstep(0.,.14,age)*(1.-smoothstep(.55,1.,age));
f=f*in_-(1.-in_)*.25;float w=smoothstep(.02,.4,f)*smoothstep(0.,.12,y);
float h1=clamp(f*.8+.2-y*.3,0.,.93);gl_FragColor=vec4(ramp(h1)*w*1.1*h.a,w*.35*h.a);return;}
if(kd>4.5){float w=smoothstep(.12,0.,abs(r-.86));gl_FragColor=vec4(h.rgb*w*h.a,w*h.a*.15);return;}
if(kd>3.5){float w=(1.-r);w=w*w*(.6+.4*w);gl_FragColor=vec4(h.rgb*w*h.a,0.);return;}
if(kd>1.5&&kd<2.5){float w=(1.-abs(u.y))*(1.-u.x*u.x);w*=w;gl_FragColor=vec4(mix(h.rgb,vec3(1.,.97,.85),w*w)*w*h.a*1.6,0.);return;}
float cell=floor(fract(k.x*3.7)*4.);vec2 v=(u*.5+.5)*.48+.01+vec2(mod(cell,2.),floor(cell*.5))*.5;
vec4 n=texture2D(t,v);
float d=n.r;
if(kd>2.5){float x=u.x*.5+.5;float sd=fract(k.x*2.3+h.a)*5.;
float gr=texture2D(t,vec2(u.x*.13+sd,u.y*.22+sd*.6)).g*.65+texture2D(t,vec2(u.x*.34-sd,u.y*.5)).g*.35;
float pr=1.-abs(u.y)/(.12+1.1*x*(1.-x*.25));pr=clamp(pr,0.,1.)*smoothstep(1.,.65,x)*smoothstep(0.,.1,x);
float w=smoothstep(.5+age*.3,.62+age*.3,gr*.62+pr*.6)*(1.-smoothstep(.6,1.,age))*min(h.a,1.);
gl_FragColor=vec4(h.rgb*(.45+.95*gr+.2*u.y)*w,w);return;}
float s=sin(k.x),o=cos(k.x);vec2 g=(n.ba-.5)*2.;g=vec2(g.x*o-g.y*s,g.x*s+g.y*o);
vec2 wd=vec2(u.x*o-u.y*s,u.x*s+u.y*o);
float up=sqrt(max(0.,1.-dot(g,g)));
float lit=clamp(.3+.62*dot(vec3(g,up),vec3(.5,.72,.35))+.16*dot(wd,vec2(.5,.8)),0.,1.);
if(kd>.5){float heat=(1.12-age*1.55)*(.42+.75*d)+(n.g-.5)*.62-(1.-up)*.22*(.4+age);heat=clamp(heat,0.,1.);
float w=smoothstep(age*.8,age*.8+.16,d*(.72+.5*n.g))*abs(h.a)*(1.-smoothstep(.72,1.,age))*(h.a<0.?1.-smoothstep(.3,.62,age):1.);
vec3 sm=mix(sha*.42,sun*.5,lit)*vec3(.72,.66,.62);
float hot=smoothstep(.05,.42,heat);vec3 f=ramp(heat)*h.rgb*(.72+.42*lit);
gl_FragColor=vec4(mix(sm,f,hot)*w,w*mix(.85,.9-.45*heat,hot));return;}
float w=smoothstep(age*.42,age*.42+.5,d*(.72+.5*n.g))*h.a*(1.-age*age)*smoothstep(0.,.08,age+.02);
gl_FragColor=vec4(h.rgb*mix(sha,sun,lit)*w,w);}`,
  });
  const mesh = new T.Mesh(g, mat);
  mesh.frustumCulled = false;
  mesh.renderOrder = 6;
  scene.add(mesh);
  const L = [],
    col = new T.Color(),
    seen = {};
  const rgb = c => (seen[c] ??= (col.set(c), [col.r, col.g, col.b].map(v => Math.pow(v, 1 / 2.2)))); // these colours go to the screen as they are
  /* k kind, x y z place, vx vy way, s size, e size at the end, l life, c colour, a thickness, g falls, d slows down, r turns, w goes with the wind */
  const add = o => {
    if (L.length >= MAXP) L.shift();
    o.m = o.l;
    o.z ??= rnd(-14, 26);
    o.t ??= rnd(0, 6.283);
    o.c = rgb(o.c || '#ffffff');
    o.a ??= 1;
    o.e ??= o.s;
    o.vx ||= 0;
    o.vy ||= 0;
    L.push(o);
    return o;
  };
  const many = (n, f) => {
    n = Math.max(1, Math.round(n * strength));
    for (let i = 0; i < n; i++) f(i / n);
  };
  const SMK = ['#8f8b86', '#75706c', '#5e5955', '#a39d95'];
  const F = {
    set strength(v) {
      strength = v;
    },
    light(a, b) {
      mat.uniforms.sun.value.set(a);
      mat.uniforms.sha.value.set(b);
    },
    clear() {
      L.length = 0;
    },
    count: () => L.length,
    smoke: (x, y, s, c = SMK[(Math.random() * 4) | 0], o = {}) =>
      add({
        k: SMOKE,
        x,
        y,
        vx: rnd(-8, 8),
        vy: rnd(12, 30),
        s: s * 0.5,
        e: s * 1.7,
        l: rnd(1.1, 2.1),
        c,
        a: 0.55,
        d: 0.8,
        w: 1,
        r: rnd(-0.4, 0.4),
        ...o,
      }),
    fire: (x, y, s, o = {}) =>
      add({
        k: FIRE,
        x,
        y,
        vx: rnd(-9, 9),
        vy: rnd(28, 70),
        s: s * 0.7,
        e: s * 1.3,
        l: rnd(0.45, 0.9),
        a: 0.95,
        d: 0.6,
        w: 0.7,
        r: rnd(-1.2, 1.2),
        ...o,
      }),
    glow: (x, y, s, c, a, l = 0.12) => add({ k: GLOW, x, y, z: 30, s, e: s * 0.6, l, c, a, t: 0 }),
    spark: (x, y, v, a, c = '#ffb23c', o = {}) =>
      add({ k: SPARK, x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v, s: rnd(0.9, 1.9), l: rnd(0.35, 1), c, g: 300, d: 0.9, ...o }),
    /* the shot leaves the barrel: a long tongue of fire, a thick puff, and dust blown off the ground */
    muzzle(x, y, a, big, ground, dust) {
      const ux = Math.cos(a),
        uy = Math.sin(a);
      F.glow(x + ux * 14, y + uy * 14, 105 * big, '#ffcf80', 1, 0.11);
      F.glow(x + ux * 6, y + uy * 6, 44 * big, '#fff6dc', 1, 0.09);
      many(9, u =>
        add({
          k: FIRE,
          x: x + ux * u * 34 * big,
          y: y + uy * u * 34 * big,
          vx: ux * rnd(120, 300) * (1 - u * 0.4),
          vy: uy * rnd(120, 300) * (1 - u * 0.4),
          s: 15 * big * (1 - u * 0.5),
          e: 27 * big,
          l: rnd(0.16, 0.34),
          a: -1,
          d: 5,
          r: rnd(-3, 3),
        }),
      );
      for (const w of [-1, 1])
        many(2, () =>
          add({
            k: FIRE,
            x,
            y,
            vx: -uy * w * rnd(60, 130),
            vy: ux * w * rnd(60, 130),
            s: 7 * big,
            e: 15 * big,
            l: rnd(0.12, 0.22),
            a: -1,
            d: 5,
          }),
        );
      many(13, () => {
        const v = rnd(30, 190);
        add({
          k: SMOKE,
          x,
          y,
          vx: ux * v + rnd(-22, 22),
          vy: uy * v + rnd(-14, 26),
          s: 9 * big,
          e: rnd(30, 50) * big,
          l: rnd(0.8, 2),
          c: '#b5afa6',
          a: 0.5,
          d: 2.6,
          w: 1,
          r: rnd(-0.6, 0.6),
        });
      });
      many(12, () => F.spark(x, y, rnd(160, 420), a + rnd(-0.28, 0.28), '#ffc46a', { l: rnd(0.12, 0.35) }));
      many(9, () => {
        const w = Math.random() < 0.5 ? -1 : 1;
        add({
          k: SMOKE,
          x: x - ux * 50 + w * rnd(8, 34),
          y: ground + 5,
          vx: w * rnd(30, 105),
          vy: rnd(3, 20),
          s: 8,
          e: rnd(24, 40),
          l: rnd(0.7, 1.5),
          c: dust,
          a: 0.42,
          d: 2.2,
          w: 1,
        });
      });
    },
    /* an explosion. air: high over the ground, so no earth; metal: it hit something made of steel */
    boom(x, y, r, { ground, soil, dust, air, metal, tint, level = 0 }) {
      const q = r / 60,
        n = 0.6 + q * 0.6;
      F.glow(x, y, r * 3.4, '#ffd9a0', 1, 0.16);
      F.glow(x, y, r * 1.5, '#fffaf0', 1, 0.1);
      if (tint) F.glow(x, y, r * 2.6, tint, 0.55, 0.45);
      add({ k: RING, x, y, z: 12, s: r * 0.35, e: r * 2.1, l: 0.26, c: '#fff1d8', a: 0.2, t: 0, d: 0 });
      many(11 * n, () => {
        const a = rnd(0, 6.283),
          v = rnd(0.3, 3.4) * r;
        add({
          k: FIRE,
          x: x + Math.cos(a) * r * 0.12,
          y: y + Math.sin(a) * r * 0.12,
          vx: Math.cos(a) * v,
          vy: Math.sin(a) * v * 0.8 + r * 0.7,
          s: r * 0.26,
          e: r * rnd(0.6, 1),
          l: rnd(0.5, 1.25),
          a: 1,
          d: 4.2,
          r: rnd(-1.4, 1.4),
          w: 0.4,
        });
      });
      many(8 * n, () =>
        add({
          k: SMOKE,
          x: x + rnd(-0.35, 0.35) * r,
          y: y + rnd(0, 0.4) * r,
          vx: rnd(-0.35, 0.35) * r,
          vy: rnd(0.35, 1.25) * r,
          s: r * 0.25,
          e: r * rnd(0.6, 1),
          l: rnd(1.6, 3.4),
          c: ['#4b4643', '#5b5551', '#6d6762'][(Math.random() * 3) | 0],
          a: 0.6,
          d: 1.3,
          w: 1,
          r: rnd(-0.35, 0.35),
          q: rnd(0, 0.18),
        }),
      );
      many((metal ? 34 : 16) * n + level * 12, () => {
        const a = air ? rnd(0, 6.283) : rnd(0.15, 2.99);
        F.spark(x, y, rnd(1.6, 7) * r, a, tint && Math.random() < 0.4 ? tint : '#ffb648', { l: rnd(0.3, metal ? 1.2 : 0.8), d: 1.5 });
      });
      if (air) return;
      /* earth goes up in jets, then a low cloud of dust rolls away on both sides */
      many(15 * n, () => {
        const a = PI / 2 + rnd(-0.85, 0.85),
          v = rnd(1.8, 5.6) * r;
        add({
          k: DIRT,
          x: x + rnd(-0.2, 0.2) * r,
          y: Math.max(ground, y) + 3,
          vx: Math.cos(a) * v,
          vy: Math.sin(a) * v,
          s: r * rnd(0.16, 0.3),
          e: r * rnd(0.5, 0.85),
          l: rnd(0.55, 1.15),
          c: soil,
          a: 1,
          g: 330,
          d: 0.7,
          st: 1,
        });
      });
      many(12 * n, () => {
        const w = Math.random() < 0.5 ? -1 : 1;
        add({
          k: SMOKE,
          x: x + w * rnd(0, 0.5) * r,
          y: ground + rnd(2, 9),
          vx: w * rnd(0.8, 3.1) * r,
          vy: rnd(3, 24),
          s: r * 0.17,
          e: r * rnd(0.45, 0.72),
          l: rnd(0.9, 2.3),
          c: dust,
          a: 0.5,
          d: 2.4,
          w: 0.8,
          r: rnd(-0.5, 0.5),
        });
      });
    },
    tongue: (x, y, s, z) =>
      add({ k: FLAME, x, y, z, vx: 0, vy: rnd(2, 12), s: s * 0.8, e: s * 1.1, l: rnd(0.5, 0.95), a: 1, d: 0, w: 0.25 }),
    /* a tank on fire: flames lick up from several places on the hull and join into one, smoke and embers above. n = how strong */
    burning(x, y, dt, n = 1) {
      const some = v => Math.random() < v * dt * strength;
      if (some(34 * n)) {
        const i = (Math.random() * 7) | 0;
        F.tongue(
          x + [-46, -30, -14, 2, 18, 34, 48][i] + rnd(-6, 6),
          y + [26, 40, 58, 62, 54, 36, 24][i],
          rnd(22, 37) * (0.5 + n * 0.5),
          rnd(-20, 48),
        );
      }
      if (some(16 * n)) F.tongue(x + rnd(-56, 56), y + rnd(4, 26), rnd(12, 21), 50);
      if (some(9 * n))
        add({
          k: SMOKE,
          x: x + rnd(-20, 20),
          y: y + rnd(100, 124),
          vx: rnd(-6, 6),
          vy: rnd(42, 68),
          s: 15,
          e: rnd(38, 60),
          l: rnd(1.4, 2.6),
          c: '#46403c',
          a: 0.55,
          d: 0.5,
          w: 1,
          r: rnd(-0.5, 0.5),
        });
      if (some(11 * n))
        F.spark(x + rnd(-36, 36), y + rnd(40, 90), rnd(50, 120), rnd(1, 2.1), '#ffa04a', {
          g: -30,
          l: rnd(0.5, 1.3),
          s: rnd(0.8, 1.4),
          d: 0.8,
        });
      if (some(12)) F.glow(x + rnd(-6, 6), y + 48, rnd(130, 175), '#ff7a28', 0.3 * n, 0.16);
    },
    /* a destroyed tank: a heavy black column that leans with the wind, and small flames inside */
    wreck(x, y, dt) {
      const some = v => Math.random() < v * dt * strength;
      if (some(11))
        add({
          k: SMOKE,
          x: x + rnd(-10, 10),
          y: y + rnd(48, 62),
          z: rnd(-10, 12),
          vx: rnd(-6, 6),
          vy: rnd(48, 82),
          s: rnd(16, 23),
          e: rnd(54, 84),
          l: rnd(2.4, 4.2),
          c: ['#2c2927', '#383432', '#45403d'][(Math.random() * 3) | 0],
          a: 0.75,
          d: 0.32,
          w: 1.5,
          r: rnd(-0.4, 0.4),
        });
      F.burning(x, y - 6, dt, 0.4);
    },
    /* the ground burns: a low, uneven line of flames */
    ground(x, w, gy, dt) {
      const some = v => Math.random() < v * dt * strength;
      for (let i = 0; i < 2; i++)
        if (some(22)) {
          const a = x + rnd(-w, w);
          F.tongue(a, gy(a) - 2, rnd(10, 21) * (1.15 - (Math.abs(a - x) / w) * 0.5), rnd(-6, 40));
        }
      if (some(5))
        add({
          k: SMOKE,
          x: x + rnd(-w, w),
          y: gy(x) + 34,
          vy: rnd(28, 46),
          s: 9,
          e: rnd(24, 36),
          l: rnd(1.2, 2.1),
          c: '#544d48',
          a: 0.42,
          d: 0.5,
          w: 1,
        });
      if (some(5)) F.spark(x + rnd(-w, w), gy(x) + 12, rnd(40, 90), rnd(1, 2.1), '#ffa04a', { g: -30, l: rnd(0.5, 1.1), s: 0.8 });
      if (some(9)) F.glow(x + rnd(-w, w) * 0.5, gy(x) + 14, rnd(70, 100), '#ff7a28', 0.3, 0.18);
    },
    /* fireworks for the winner: a small flash and a ball of coloured sparks that rains down */
    cheer(x, y) {
      const c = ['#ffd35a', '#ff7a4a', '#7fd4ff', '#9dff8a', '#ff8ad0'][(Math.random() * 5) | 0];
      F.glow(x, y, 60, c, 0.8, 0.25);
      many(46, () => {
        const v = rnd(60, 190);
        F.spark(x, y, v, rnd(0, 6.283), Math.random() < 0.25 ? '#fff6dc' : c, { l: rnd(0.7, 1.5), g: 90, d: 1.7, s: rnd(0.9, 1.5) });
      });
    },
    /* steel is struck but nothing blows up: a shield, a plate, a beam that arrives */
    clang(x, y, c = '#ffd58a', n = 16) {
      F.glow(x, y, 54, c, 0.9, 0.14);
      many(n, () => F.spark(x, y, rnd(90, 340), rnd(0, 6.283), c, { l: rnd(0.2, 0.7) }));
    },
    /* dt seconds later: move everything and hand it to the graphics chip */
    step(dt, wind, gy) {
      let n = 0;
      for (let i = L.length - 1; i >= 0; i--) {
        const o = L[i];
        if (o.q > 0) {
          o.q -= dt;
          continue;
        }
        o.l -= dt;
        if (o.l <= 0) {
          L.splice(i, 1);
          continue;
        }
        const f = Math.exp(-(o.d ?? 1) * dt);
        o.vx *= f;
        o.vy = o.vy * f - (o.g || 0) * dt;
        o.x += (o.vx + (o.w || 0) * wind * 2.2) * dt;
        o.y += o.vy * dt;
        o.t += (o.r || 0) * dt;
        if (o.k === SPARK && o.vy < 0) {
          const h = gy(o.x) + 1;
          if (o.y < h) {
            o.y = h;
            o.vy *= -0.35;
            o.vx *= 0.6;
          }
        }
      }
      for (const layer of LAYERS)
        for (const o of L) {
          if (o.k !== layer) continue;
          if (o.q > 0 || n >= MAXP) continue;
          const u = 1 - o.l / o.m,
            grow = 1 - (1 - u) * (1 - u),
            s = o.s + (o.e - o.s) * grow,
            v = Math.hypot(o.vx, o.vy),
            line = o.k === SPARK || o.st;
          aP.setXYZW(n, o.x, o.k === FLAME ? o.y + s * 0.9 : o.y, o.z, s);
          aQ.setXYZW(
            n,
            line ? Math.atan2(o.vy, o.vx) : o.t,
            o.k === FLAME ? 0.95 : o.k === SPARK ? Math.min(16, 2 + v / 24) : o.st ? 1.5 : 1,
            u,
            o.k,
          );
          aC.setXYZW(n, o.c[0], o.c[1], o.c[2], o.a * (o.k === GLOW || o.k === RING || o.k === SPARK ? 1 - u : 1));
          n++;
        }
      g.instanceCount = n;
      mesh.visible = n > 0;
      aP.needsUpdate = aQ.needsUpdate = aC.needsUpdate = true;
    },
  };
  return F;
};
