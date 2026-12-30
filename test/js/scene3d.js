/* 3D look of the game: battlefield, tanks, shells, characters. It only draws; all rules live in the page. */
window.makeScene = (glCanvas, CFG) => {
  const T = THREE,
    { W, MAPS, GUNS } = CFG,
    PI = Math.PI,
    V = (x, y, z) => new T.Vector3(x, y, z),
    rnd = (a, b) => a + Math.random() * (b - a),
    lerp = (a, b, t) => a + (b - a) * t,
    sm = (a, b, x) => {
      x = Math.min(1, Math.max(0, (x - a) / (b - a)));
      return x * x * (3 - 2 * x);
    };
  const R = new T.WebGLRenderer({ canvas: glCanvas, antialias: true, powerPreference: 'high-performance' });
  const look = r => {
    r.outputColorSpace = T.SRGBColorSpace;
    r.toneMapping = T.ACESFilmicToneMapping; // like a camera: bright light rolls off softly
    r.toneMappingExposure = 0.92;
    r.shadowMap.enabled = true;
    r.shadowMap.type = T.PCFSoftShadowMap;
  };
  look(R);
  /* ---- surface pictures, drawn here once: red = height, green = large stains, blue = fine grain. They repeat without a seam */
  const TILE = 512,
    tiles = {};
  const noiseTile = (n, sd) => {
    const g = new Float32Array(n * n);
    let q = sd * 7919 + 17;
    for (let i = 0; i < g.length; i++) {
      q = (q * 16807) % 2147483647;
      g[i] = q / 2147483647;
    }
    return (u, v) => {
      const x = u * n,
        y = v * n,
        i = Math.floor(x),
        j = Math.floor(y),
        a = x - i,
        b = y - j,
        p = a * a * (3 - 2 * a),
        t = b * b * (3 - 2 * b),
        at = (k, l) => g[(((l % n) + n) % n) * n + (((k % n) + n) % n)];
      return lerp(lerp(at(i, j), at(i + 1, j), p), lerp(at(i, j + 1), at(i + 1, j + 1), p), t);
    };
  };
  const fbm = (n, oct, sd) => {
    const l = Array.from({ length: oct }, (_, i) => noiseTile(n << i, sd + i));
    return (u, v) => {
      let a = 0,
        w = 0.5,
        t = 0;
      for (const f of l) {
        a += f(u, v) * w;
        t += w;
        w *= 0.5;
      }
      return a / t;
    };
  };
  const tile = kind => {
    if (tiles[kind]) return tiles[kind];
    const c = document.createElement('canvas');
    c.width = c.height = TILE;
    const x = c.getContext('2d', { willReadFrequently: true }),
      H = new Float32Array(TILE * TILE),
      big = fbm(3, 3, 5),
      mid = fbm(6, 6, 11),
      fine = fbm(48, 3, 23),
      warp = fbm(4, 3, 41);
    /* things painted with strokes: blades of grass, pebbles, scratches */
    x.fillStyle = '#808080';
    x.fillRect(0, 0, TILE, TILE);
    const wrap = f => {
      for (const a of [-TILE, 0, TILE])
        for (const b of [-TILE, 0, TILE]) {
          x.save();
          x.translate(a, b);
          f();
          x.restore();
        }
    };
    const stones = (n, a, b) => {
      for (let i = 0; i < n; i++) {
        const px = rnd(0, TILE),
          py = rnd(0, TILE),
          R = rnd(a, b),
          k = rnd(0.55, 1),
          an = rnd(0, 3),
          l = rnd(110, 215) | 0;
        wrap(() => {
          x.translate(px, py);
          x.rotate(an);
          x.scale(1, k);
          x.fillStyle = 'rgba(30,30,30,.55)';
          x.beginPath();
          x.arc(R * 0.12, R * 0.22, R * 1.12, 0, 7);
          x.fill();
          const g = x.createRadialGradient(-R * 0.3, -R * 0.4, 0, 0, 0, R);
          g.addColorStop(0, `rgb(${l + 35},${l + 35},${l + 35})`);
          g.addColorStop(1, `rgb(${l - 70},${l - 70},${l - 70})`);
          x.fillStyle = g;
          x.beginPath();
          x.arc(0, 0, R, 0, 7);
          x.fill();
        });
      }
    };
    if (kind === 'grass')
      for (let i = 0; i < 9000; i++) {
        const px = rnd(0, TILE),
          py = rnd(0, TILE),
          a = rnd(-0.7, 0.7) - PI / 2,
          L = rnd(9, 24),
          l = (40 + (i / 9000) * 150 + rnd(-30, 40)) | 0;
        x.strokeStyle = `rgb(${l},${l},${l})`;
        x.lineWidth = rnd(1, 2.4);
        const dr = () => {
          x.beginPath();
          x.moveTo(px, py);
          x.quadraticCurveTo(px + Math.cos(a) * L * 0.5, py + Math.sin(a) * L * 0.5, px + Math.cos(a * 1.2) * L, py + Math.sin(a) * L);
          x.stroke();
        };
        dr();
        if (px < 26 || px > TILE - 26 || py < 26) wrap(dr);
      }
    if (kind === 'rock') stones(130, 3, 17);
    if (kind === 'rubble') stones(420, 2, 13);
    if (kind === 'sand') stones(40, 1, 4);
    if (kind === 'metal')
      for (let i = 0; i < 260; i++) {
        const px = rnd(0, TILE),
          py = rnd(0, TILE),
          a = rnd(0, 6.3),
          L = rnd(6, 60),
          l = i % 3 ? 70 : 200;
        x.strokeStyle = `rgba(${l},${l},${l},${rnd(0.2, 0.8)})`;
        x.lineWidth = rnd(0.6, 1.8);
        x.beginPath();
        x.moveTo(px, py);
        x.lineTo(px + Math.cos(a) * L, py + Math.sin(a) * L);
        x.stroke();
      }
    const im = x.getImageData(0, 0, TILE, TILE),
      d = im.data;
    for (let j = 0; j < TILE; j++)
      for (let i = 0; i < TILE; i++) {
        const u = i / TILE,
          v = j / TILE,
          p = (j * TILE + i) * 4,
          s = d[p] / 255 - 0.5,
          m = mid(u, v),
          f = fine(u, v),
          w = warp(u, v);
        let h = 0.5;
        if (kind === 'grass') h = 0.5 + s * 0.75 + (m - 0.5) * 0.5;
        if (kind === 'sand') h = 0.5 + Math.sin((v * 22 + w * 5) * PI * 2) * 0.13 + (m - 0.5) * 0.5 + (f - 0.5) * 0.3 + s * 0.4;
        if (kind === 'snow') h = 0.62 + (m - 0.5) * 0.5 + (f - 0.5) * 0.14;
        if (kind === 'rubble') h = 0.45 + s * 0.7 + (m - 0.5) * 0.5 + (f - 0.5) * 0.25;
        if (kind === 'rock') {
          const crack = Math.abs(m - 0.5) < 0.012 ? -0.22 : 0,
            layer = Math.sin((v * 5 + w * 3.2) * PI * 2);
          h = 0.5 + layer * 0.07 + (m - 0.5) * 0.95 + (f - 0.5) * 0.3 + s * 0.55 + crack;
        }
        if (kind === 'metal') h = 0.5 + s * 0.6 + (f - 0.5) * 0.22 + (m - 0.5) * 0.3;
        H[j * TILE + i] = h;
        d[p + 1] = Math.max(0, Math.min(255, (big(u, v) - 0.5) * 420 + 128));
      }
    /* red height, green stains, blue and alpha: slope sideways and up */
    const o = new Uint8Array(TILE * TILE * 4),
      M = TILE - 1,
      cl = v => Math.max(0, Math.min(255, v));
    for (let j = 0; j < TILE; j++)
      for (let i = 0; i < TILE; i++) {
        const p = j * TILE + i;
        o[p * 4] = cl(H[p] * 255);
        o[p * 4 + 1] = d[p * 4 + 1];
        o[p * 4 + 2] = cl(128 + (H[j * TILE + ((i + 1) & M)] - H[j * TILE + ((i - 1) & M)]) * 420);
        o[p * 4 + 3] = cl(128 + (H[((j + 1) & M) * TILE + i] - H[((j - 1) & M) * TILE + i]) * 420);
      }
    const t = new T.DataTexture(o, TILE, TILE);
    t.magFilter = T.LinearFilter;
    t.minFilter = T.LinearMipmapNearestFilter;
    t.generateMipmaps = true;
    t.wrapS = t.wrapT = T.RepeatWrapping;
    t.needsUpdate = true;
    return (tiles[kind] = t);
  };
  const BUMP = `
uniform mat3 normalMatrix;
#if __VERSION__ < 300
#define textureGrad(t,u,a,b) texture2D(t,u)
#endif
/* looks a picture up from the side(s) the surface faces: c = the picture, g = its slope in space. Most spots need one look only */
vec3 faces(vec3 n){vec3 w=pow(abs(n),vec3(5.));w=max(w/(w.x+w.y+w.z)-.08,0.);return w/(w.x+w.y+w.z);}
void surf(sampler2D t,vec3 p,vec3 a,vec3 b,vec3 w,out vec4 c,out vec3 g){c=vec4(0.);g=vec3(0.);
if(w.x>0.){vec4 q=textureGrad(t,p.zy,a.zy,b.zy);c+=q*w.x;g+=vec3(0.,q.a-.502,q.b-.502)*w.x;}
if(w.y>0.){vec4 q=textureGrad(t,p.xz,a.xz,b.xz);c+=q*w.y;g+=vec3(q.b-.502,0.,q.a-.502)*w.y;}
if(w.z>0.){vec4 q=textureGrad(t,p.xy,a.xy,b.xy);c+=q*w.z;g+=vec3(q.b-.502,q.a-.502,0.)*w.z;}}
vec3 bumpN(vec3 n,vec3 g){return normalize(n-normalMatrix*g);}`;
  /* ---- materials: worn paint, scratches and dirt on everything. WEAR: how much of it */
  let WEAR = 0.3;
  const metalT = { value: null };
  const rim = (m, s = 0.5, wear = WEAR, camo = 0) => {
    m.onBeforeCompile = q => {
      metalT.value = tile('metal');
      q.uniforms.dT = metalT;
      q.uniforms.wK = { value: V(wear, camo, s * 0.22) };
      q.vertexShader = q.vertexShader
        .replace('#include <common>', '#include <common>\nvarying vec3 vO;varying vec3 vON;')
        .replace(
          '#include <begin_vertex>',
          '#include <begin_vertex>\nvO=position*vec3(length(modelMatrix[0].xyz),length(modelMatrix[1].xyz),length(modelMatrix[2].xyz));vON=normal;',
        );
      q.fragmentShader = q.fragmentShader
        .replace('#include <common>', '#include <common>\nuniform sampler2D dT;uniform vec3 wK;varying vec3 vO;varying vec3 vON;' + BUMP)
        .replace(
          '#include <color_fragment>',
          `#include <color_fragment>
vec3 dw=faces(normalize(vON)),ox=dFdx(vO),oy=dFdy(vO),dg,d0;vec4 dn,dl;
surf(dT,vO*.021,ox*.021,oy*.021,dw,dn,dg);surf(dT,vO*.0062+.37,ox*.0062,oy*.0062,dw,dl,d0);
float wear=wK.x;
diffuseColor.rgb=mix(diffuseColor.rgb,diffuseColor.rgb*vec3(.46,.5,.42),smoothstep(.5,.56,dl.g)*wK.y);
diffuseColor.rgb*=mix(1.,.42+dn.r*1.16,wear);
diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.16,.115,.07),wear*.75*smoothstep(.52,.8,dl.g+dn.r*.15));`,
        )
        .replace(
          '#include <roughnessmap_fragment>',
          '#include <roughnessmap_fragment>\nroughnessFactor=clamp(roughnessFactor+(dn.r-.5)*wear*.9,.06,1.);',
        )
        .replace('#include <normal_fragment_maps>', '#include <normal_fragment_maps>\nif(wear>.12)normal=bumpN(normal,dg*wear*.9);')
        .replace(
          '#include <opaque_fragment>',
          `float rimF=pow(1.-clamp(dot(normalize(vViewPosition),normal),0.,1.),3.);outgoingLight+=rimF*wK.z*(diffuseColor.rgb*.75+vec3(.06,.08,.12));\n#include <opaque_fragment>`,
        );
    };
    m.customProgramCacheKey = () => 'worn';
    return m;
  };
  const MC = {},
    mat = (col, o = {}) => {
      const key = col + JSON.stringify(o) + WEAR;
      return (
        MC[key] ||
        (MC[key] = rim(
          new T.MeshStandardMaterial({
            color: col,
            roughness: o.r ?? 0.62,
            metalness: o.m ?? 0,
            emissive: o.e || '#000',
            emissiveIntensity: o.ei ?? 1,
            transparent: !!o.t,
            opacity: o.t || 1,
            flatShading: !!o.f,
          }),
          (o.rim ?? 0.4) * 0.5,
          o.w ?? WEAR,
          o.camo ?? 0,
        ))
      );
    };
  const vc = rim(new T.MeshStandardMaterial({ vertexColors: true, roughness: 0.72 }), 0.35, 0.6),
    vcf = rim(new T.MeshStandardMaterial({ vertexColors: true, roughness: 0.9, flatShading: true }), 0.2, 0.75);
  const GOLD = ['#b48a3e', { r: 0.42, m: 0.85, w: 0.6 }],
    STEEL = ['#8d949b', { r: 0.42, m: 0.85, w: 0.65 }],
    DARK = ['#2a2c30', { r: 0.7, m: 0.2, w: 0.7 }];
  /* ---- shapes */
  const GC = {},
    memo = (k, f) => GC[k] || (GC[k] = f());
  const sph = (r, a = 24, b = 18) => memo('s' + [r, a, b], () => new T.SphereGeometry(r, a, b)),
    cyl = (r1, r2, h, n = 24) => memo('c' + [r1, r2, h, n], () => new T.CylinderGeometry(r1, r2, h, n)),
    cap = (r, h) => memo('p' + [r, h], () => new T.CapsuleGeometry(r, h, 6, 16)),
    tor = (r, t, a = PI * 2) => memo('t' + [r, t, a], () => new T.TorusGeometry(r, t, 10, 28, a));
  const ext = (sh, d, b = 1, cs = 8) => {
    const g = new T.ExtrudeGeometry(sh, {
      depth: Math.max(0.01, d - 2 * b),
      bevelEnabled: true,
      bevelSize: b,
      bevelThickness: b,
      bevelSegments: 3,
      curveSegments: cs,
    });
    g.translate(0, 0, -(d - 2 * b) / 2);
    return g;
  };
  const rrect = (w, h, r) => {
    const s = new T.Shape(),
      x = w / 2,
      y = h / 2;
    s.moveTo(-x + r, -y);
    s.lineTo(x - r, -y);
    s.quadraticCurveTo(x, -y, x, -y + r);
    s.lineTo(x, y - r);
    s.quadraticCurveTo(x, y, x - r, y);
    s.lineTo(-x + r, y);
    s.quadraticCurveTo(-x, y, -x, y - r);
    s.lineTo(-x, -y + r);
    s.quadraticCurveTo(-x, -y, -x + r, -y);
    return s;
  };
  const box = (w, h, d, r = Math.min(w, h, d) * 0.18) =>
    memo('b' + [w, h, d, r], () => ext(rrect(w - 2 * r, h - 2 * r, Math.max(0.01, Math.min(w, h) * 0.12)), d, r, 4));
  const star = (r, d) =>
    memo('*' + [r, d], () => {
      const s = new T.Shape();
      for (let i = 0; i < 10; i++) {
        const a = PI / 2 + (i * PI) / 5,
          q = i % 2 ? r * 0.48 : r;
        s[i ? 'lineTo' : 'moveTo'](Math.cos(a) * q, Math.sin(a) * q);
      }
      s.closePath();
      return ext(s, d, d * 0.3);
    });
  const add = (p, g, m, pos = [0, 0, 0], rot = [0, 0, 0], sc = 1) => {
    const o = new T.Mesh(g, typeof m === 'string' ? mat(m) : Array.isArray(m) ? mat(m[0], m[1]) : m);
    o.position.set(...pos);
    o.rotation.set(...rot);
    Array.isArray(sc) ? o.scale.set(...sc) : o.scale.setScalar(sc);
    o.castShadow = o.receiveShadow = true;
    p.add(o);
    return o;
  };
  const grp = (p, pos = [0, 0, 0], rot = [0, 0, 0], sc = 1) => {
    const g = new T.Group();
    g.position.set(...pos);
    g.rotation.set(...rot);
    g.scale.setScalar(sc);
    p && p.add(g);
    return g;
  };
  /* many still meshes become one, coloured per corner: far fewer draw calls */
  const bake = (root, flat) => {
    root.updateMatrixWorld(true);
    const P = [],
      N = [],
      C = [],
      inv = root.matrixWorld.clone().invert();
    root.traverse(o => {
      if (!o.isMesh) return;
      const g = o.geometry.index ? o.geometry.toNonIndexed() : o.geometry.clone();
      g.applyMatrix4(inv.clone().multiply(o.matrixWorld));
      const p = g.attributes.position.array,
        n = g.attributes.normal.array,
        c = o.material.color;
      for (let i = 0; i < p.length; i += 3) {
        P.push(p[i], p[i + 1], p[i + 2]);
        N.push(n[i], n[i + 1], n[i + 2]);
        C.push(c.r, c.g, c.b);
      }
    });
    const g = new T.BufferGeometry();
    g.setAttribute('position', new T.Float32BufferAttribute(P, 3));
    g.setAttribute('normal', new T.Float32BufferAttribute(N, 3));
    g.setAttribute('color', new T.Float32BufferAttribute(C, 3));
    const m = new T.Mesh(g, flat ? vcf : vc);
    m.castShadow = m.receiveShadow = true;
    return m;
  };

  /* ================= characters: head radius 1, looking to +z ================= */
  const K = '#1b1310',
    SK = ['#dc9c62', '#f3bf97', '#ffd3b0', '#eab189', '#a8683c'];
  const MOUTH = {
    normal: x => x.line('M42 72Q50 78 58 72'),
    happy: x => {
      x.fill('M35 66H65Q63 85 50 85Q37 85 35 66Z', '#5a1420');
      x.fill('M41 79Q50 72 59 79Q56 84.500 50 84.500Q44 84.500 41 79Z', '#ff6b7d');
      x.fill('M38 66H62L61 70.500H39Z', '#fff');
    },
    angry: x => {
      x.fill('M36 67Q50 63 64 67V77Q50 81 36 77Z', '#fff');
      x.line('M36 67Q50 63 64 67V77Q50 81 36 77ZM43 66v12M50 65v14M57 66v12M36 72H64', 1.7);
    },
    hurt: x => {
      x.oval(50, 75, 8, 7.5, '#5a1420');
      x.oval(50, 79, 5, 3, '#ff6b7d');
    },
    tease: x => {
      x.line('M37 69Q50 78 63 69');
      x.fill('M47 73H60V82Q53.500 91 47 82Z', '#ff6b7d');
      x.line('M53.500 74V82', 1.5, '#c23f52');
    },
    sad: x => x.line('M41 77Q50 67 59 77'),
    worried: x => x.line('M38 74q4-6 8 0t8 0 8 0'),
    ko: x => {
      x.line('M40 73Q50 69 60 73');
      x.fill('M52 71H60V80Q56 86 52 80Z', '#ff6b7d');
    },
    mad: x => {
      x.fill('M35 66Q50 60 65 66L62 82Q50 88 38 82Z', '#5a1420');
      x.fill('M38 67Q50 63 62 67V71H38Z', '#fff');
      x.fill('M42 81Q50 75 58 81Q50 86 42 81Z', '#ff6b7d');
    },
    cry: x => {
      x.fill('M36 81Q36 65 50 65Q64 65 64 81Q50 75 36 81Z', '#5a1420');
      x.fill('M41 71Q50 66 59 71L58 73H42Z', '#fff');
    },
    shock: x => {
      x.oval(50, 75, 8, 10.5, '#5a1420');
      x.oval(50, 81, 5, 3.5, '#ff6b7d');
    },
    star: x => MOUTH.happy(x),
    cool: x => x.line('M39 72Q52 80 63 67', 3.4),
  };
  const mouthTex = {};
  const mouth = m => {
    if (mouthTex[m]) return mouthTex[m];
    const cv = document.createElement('canvas');
    cv.width = 320;
    cv.height = 240;
    const c = cv.getContext('2d');
    c.scale(320 / 44, 240 / 33);
    c.translate(-28, -60);
    c.lineCap = c.lineJoin = 'round';
    MOUTH[m]({
      line: (d, w = 2.6, col = K) => {
        c.strokeStyle = col;
        c.lineWidth = w;
        c.stroke(new Path2D(d));
      },
      fill: (d, col) => {
        c.fillStyle = col;
        c.fill(new Path2D(d));
      },
      oval: (a, b, rx, ry, col) => {
        c.fillStyle = col;
        c.beginPath();
        c.ellipse(a, b, rx, ry, 0, 0, 7);
        c.fill();
      },
    });
    const t = new T.CanvasTexture(cv);
    t.colorSpace = T.SRGBColorSpace;
    t.anisotropy = 4;
    return (mouthTex[m] = t);
  };
  const BROW = {
    normal: [0.05, 0],
    happy: [-0.12, 0.1],
    angry: [-0.5, -0.12],
    mad: [-0.62, -0.15],
    sad: [0.45, 0.04],
    cry: [0.5, 0.05],
    worried: [0.42, 0.12],
    hurt: [-0.25, -0.08],
    shock: [0.1, 0.2],
    star: [-0.05, 0.16],
    cool: [-0.2, 0.02],
    tease: [-0.1, 0.08],
    ko: [0.25, 0.02],
  };
  const person = (i, full = true) => {
    const o = WEAR;
    WEAR = 0.05;
    const g = person0(i, full);
    WEAR = o;
    return g;
  };
  function person0(i, full = true) {
    const g = new T.Group(),
      head = grp(g),
      s = SK[i],
      skin = [s, { r: 0.5, rim: 0.6 }];
    g.userData.head = head;
    add(head, sph(1, 36, 28), skin, [0, 0.05, 0], [0, 0, 0], [1, 1, 0.94]);
    add(head, sph(0.84, 32, 24), skin, [0, -0.3, 0.08]);
    for (const x of [-1, 1]) {
      add(head, sph(0.24), skin, [x * 0.98, -0.05, -0.02], [0, 0, 0], [0.6, 1, 0.8]);
      add(head, sph(0.2), ['#ef7a62', { r: 0.7, t: 0.38, rim: 0 }], [x * 0.52, -0.24, 0.74], [0, 0, 0], [1, 0.75, 0.3]).castShadow = false;
    }
    add(head, sph(i === 2 ? 0.13 : 0.2), [s, { r: 0.4, rim: 0.8 }], [0, -0.1, 0.99], [0, 0, 0], [1, 0.9, 0.9]);
    /* eyes */
    const E = [],
      iris = ['#5b3a1c', '#2f8f5b', '#2d8fe0', '#4d6f96', '#8a4fd0'][i],
      big = [0.3, 0.34, 0.37, 0.29, 0.31][i];
    for (const x of [-1, 1]) {
      const e = grp(head, [x * 0.37, 0.13, 0.77], [0, x * 0.16, 0]);
      const open = grp(e);
      open.scale.set(1, 1.14, 0.62);
      add(open, sph(big), ['#ffffff', { r: 0.12, rim: 0.1 }]);
      const look2 = grp(open);
      add(look2, sph(big * 0.62), [iris, { r: 0.15, rim: 0 }], [0, 0, big * 0.55], [0, 0, 0], [1, 1, 0.8]);
      add(look2, sph(big * 0.36), ['#0c0806', { r: 0.08, rim: 0 }], [0, 0, big * 0.86], [0, 0, 0], [1, 1, 0.6]);
      add(look2, sph(big * 0.17), ['#ffffff', { e: '#ffffff', ei: 1 }], [big * 0.24, big * 0.28, big * 1.06]);
      add(look2, sph(big * 0.08), ['#ffffff', { e: '#ffffff', ei: 1 }], [-big * 0.22, -big * 0.22, big * 1.08]);
      const lid = add(
        open,
        memo('lid' + big, () => new T.SphereGeometry(big * 1.07, 24, 12, 0, PI * 2, 0, PI / 2)),
        skin,
        [0, 0, 0],
        [-0.75, 0, 0],
      );
      if (i === 1 || i === 2)
        for (let q = 0; q < 3; q++)
          add(
            open,
            cap(0.025, 0.13),
            K,
            [x * (big * 0.55 + q * 0.08), big * (0.95 - q * 0.24), big * 0.62],
            [0.5, 0, -x * (0.5 + q * 0.35)],
          );
      const ink = mat(K, { r: 0.6, rim: 0 }),
        arc = grp(e, [0, -0.05, 0.16]);
      add(arc, tor(0.21, 0.055, PI), ink);
      const vee = grp(e, [0, 0, 0.2]);
      add(vee, cap(0.05, 0.27), ink, [0, 0.09, 0], [0, 0, x * 1.05]);
      add(vee, cap(0.05, 0.27), ink, [0, -0.09, 0], [0, 0, -x * 1.05]);
      const cross = grp(e, [0, 0, 0.2]);
      add(cross, cap(0.05, 0.36), ink, [0, 0, 0], [0, 0, 0.78]);
      add(cross, cap(0.05, 0.36), ink, [0, 0, 0], [0, 0, -0.78]);
      const st = add(e, star(0.36, 0.14), ['#ffcf2b', { r: 0.25, e: '#a35b00', ei: 0.5 }], [0, 0, 0.2]);
      const brow = add(
        head,
        cap([0.09, 0.05, 0.045, 0.1, 0.075][i], 0.34),
        [['#17120f', '#4a2413', '#b8481a', '#f6f3ec', '#1f130c'][i], { r: 0.8 }],
        [x * 0.37, 0.62, 0.84],
        [0, 0, PI / 2],
      );
      const tear = grp(e, [x * 0.04, -0.42, 0.2]);
      add(tear, cap(0.09, 0.42), ['#63c8ff', { r: 0.1, e: '#1a7fd0', ei: 0.35 }]);
      add(tear, sph(0.13), ['#63c8ff', { r: 0.1, e: '#1a7fd0', ei: 0.35 }], [0, -0.3, 0.02]);
      E.push({ x, open, look2, lid, arc, vee, cross, st, brow, tear });
    }
    const mo = add(
      head,
      memo('mo', () => new T.SphereGeometry(0.855, 28, 20, PI / 2 - 0.62, 1.24, PI / 2 - 0.12, 0.86)),
      new T.MeshStandardMaterial({ transparent: true, roughness: 0.5, polygonOffset: true, polygonOffsetFactor: -2 }),
      [0, -0.3, 0.08],
    );
    mo.castShadow = false;
    const glasses = grp(head, [0, 0.13, 0.98]);
    {
      const gm = ['#14141c', { r: 0.08, rim: 1 }];
      for (const x of [-1, 1]) {
        add(glasses, box(0.62, 0.44, 0.16, 0.07), gm, [x * 0.37, 0, -0.04], [0, x * 0.16, 0]);
        add(glasses, box(0.16, 0.05, 0.02, 0.008), ['#9fd8ff', { e: '#9fd8ff', ei: 0.7 }], [x * 0.37 - 0.12, 0.1, 0.055], [0, 0, 0.5]);
        add(glasses, cap(0.035, 0.8), gm, [x * 0.82, 0.04, -0.42], [PI / 2, 0, x * 0.12]);
      }
      add(glasses, cap(0.04, 0.16), gm, [0, 0.06, 0], [0, 0, PI / 2]);
    }
    /* mood extras */
    const steam = grp(head),
      drop = grp(head, [0.78, 0.72, 0.5], [0, 0, -0.3]),
      bang = grp(head);
    for (const x of [-1, 1])
      for (let q = 0; q < 3; q++)
        add(steam, sph(0.17 + q * 0.06), ['#ffffff', { e: '#c9d6e6', ei: 0.45 }], [x * (1.15 + q * 0.24), 0.25 + q * 0.2, 0]);
    add(drop, sph(0.17), ['#63c8ff', { r: 0.1, e: '#1a7fd0', ei: 0.35 }]);
    add(
      drop,
      memo('dr', () => new T.ConeGeometry(0.14, 0.3, 16)),
      ['#63c8ff', { r: 0.1, e: '#1a7fd0', ei: 0.35 }],
      [0, 0.2, 0],
    );
    for (let q = 0; q < 4; q++)
      add(
        bang,
        star(0.2, 0.08),
        ['#ffd23f', { e: '#a35b00', ei: 0.5 }],
        [Math.cos(q * 1.57) * 1.15, 1.12 + Math.sin(q * 1.57) * 0.12, Math.sin(q * 1.57) * 0.6],
      );
    /* what makes each one himself */
    const hair = ['', '#4b2310', '#e0621f', '#f7f4ee', '#8b2be0'][i],
      H = [hair, { r: 0.55, rim: 0.7 }];
    if (i === 0) {
      const gr = ['#5d8a35', { r: 0.5, rim: 0.6 }];
      add(
        head,
        memo('hel', () => new T.SphereGeometry(1.14, 36, 18, 0, PI * 2, 0, PI * 0.47)),
        gr,
        [0, 0.2, -0.02],
        [-0.12, 0, 0],
      );
      add(head, tor(1.13, 0.085), ['#3f6422', { r: 0.5 }], [0, 0.24, -0.02], [PI / 2 - 0.12, 0, 0], [1, 1, 1]);
      add(head, star(0.27, 0.12), GOLD, [0, 0.76, 1.0], [-0.5, 0, 0]);
      add(head, cap(0.045, 1.05), ['#3a2a18'], [-0.93, -0.35, 0.18], [0, 0, 0.12]);
      add(head, cap(0.045, 1.05), ['#3a2a18'], [0.93, -0.35, 0.18], [0, 0, -0.12]);
      const mu = ['#17120f', { r: 0.6, rim: 0.8 }];
      for (const x of [-1, 1]) {
        add(head, sph(0.2), mu, [x * 0.17, -0.31, 0.95], [0, 0, x * -0.2], [1.25, 0.8, 0.75]);
        add(head, sph(0.15), mu, [x * 0.43, -0.31, 0.87], [0, x * 0.4, x * 0.25], [1.25, 0.75, 0.7]);
        add(
          head,
          memo('mst', () => new T.ConeGeometry(0.1, 0.3, 14)),
          mu,
          [x * 0.63, -0.21, 0.76],
          [0, 0, -x * 0.75],
        );
      }
    }
    if (i === 1) {
      add(head, sph(1.12, 32, 24), H, [0, 0.0, -0.2], [0, 0, 0], [1.02, 1.02, 0.98]);
      for (const x of [-1, 1]) {
        add(head, cap(0.27, 1.15), H, [x * 0.95, -0.75, -0.05], [0, 0, x * 0.1]);
        add(head, sph(0.42), H, [x * 0.62, 0.62, 0.52], [0, 0, x * -0.5], [1.25, 0.6, 0.7]);
        add(head, sph(0.1), GOLD, [x * 0.99, -0.36, 0.12]);
      }
      add(head, sph(0.62), H, [0, -0.8, -0.62], [0, 0, 0], [1.35, 1.3, 0.7]);
      const be = ['#e3263c', { r: 0.65, rim: 0.8 }];
      add(head, sph(1.12, 32, 20), be, [0.14, 0.86, -0.05], [0, 0, -0.18], [1.14, 0.42, 1.08]);
      add(head, tor(0.98, 0.1), ['#a3142a'], [0.02, 0.66, -0.03], [PI / 2, -0.1, 0]);
      add(head, cap(0.06, 0.12), ['#a3142a'], [0.24, 1.36, -0.05]);
      add(head, star(0.17, 0.08), GOLD, [-0.5, 0.86, 0.92], [-0.2, -0.45, 0]);
    }
    if (i === 2) {
      add(head, sph(1.1, 32, 24), H, [0, 0.12, -0.16], [0, 0, 0], [1, 1.02, 0.98]);
      for (let q = -2; q <= 2; q++)
        add(head, sph(0.32), H, [q * 0.3, 0.76 - Math.abs(q) * 0.06, 0.68 - Math.abs(q) * 0.09], [0, 0, q * 0.25], [0.85, 0.7, 0.6]);
      for (const x of [-1, 1]) {
        add(head, tor(0.17, 0.08), ['#ffd23f'], [x * 1.08, 0.2, -0.12], [0, PI / 2, 0]);
        add(head, sph(0.42), H, [x * 1.42, 0.08, -0.12], [0, 0, x * 0.4], [0.85, 1.15, 0.85]);
        add(head, sph(0.27), H, [x * 1.52, -0.45, -0.1], [0, 0, 0], [0.85, 1.2, 0.85]);
        add(
          head,
          sph(0.33),
          ['#a7ebff', { r: 0.06, rim: 1, e: '#1b87b0', ei: 0.35 }],
          [x * 0.36, 0.83, 0.72],
          [-0.55, x * 0.2, 0],
          [1, 0.85, 0.5],
        );
        add(head, tor(0.33, 0.075), ['#6d4422', { r: 0.6 }], [x * 0.36, 0.83, 0.75], [-0.55, x * 0.2, 0], [1, 0.85, 1]);
        for (let q = 0; q < 3; q++) add(head, sph(0.035), ['#d07b45'], [x * (0.44 + q * 0.1), -0.14 - (q % 2) * 0.09, 0.86 - q * 0.07]);
      }
      add(head, tor(1.1, 0.07), ['#6d4422'], [0, 0.62, -0.08], [PI / 2 - 0.3, 0, 0]);
    }
    if (i === 3) {
      for (const x of [-1, 1]) {
        add(head, sph(0.36), H, [x * 0.78, -0.42, 0.4]);
        add(head, sph(0.36), H, [x * 0.62, -0.8, 0.5]);
        add(head, sph(0.24), H, [x * 0.24, -0.31, 0.95], [0, 0, x * -0.25], [1.4, 0.72, 0.75]);
        add(head, sph(0.26), H, [x * 0.95, -0.02, 0.02], [0, 0, 0], [0.6, 1.3, 0.9]);
      }
      add(head, sph(0.46), H, [0, -1.12, 0.55], [0, 0, 0], [1.1, 1.15, 0.8]);
      add(head, sph(0.3), H, [0, -1.52, 0.52], [0, 0, 0], [0.95, 1.2, 0.75]);
      const na = ['#2b4fa6', { r: 0.5, rim: 0.7 }];
      add(head, cyl(1.22, 1.02, 0.36, 36), ['#f4f6fb', { r: 0.5 }], [0, 1.08, -0.04], [-0.08, 0, 0]);
      add(head, cyl(1.02, 1.03, 0.34, 36), na, [0, 0.76, -0.02], [-0.08, 0, 0]);
      add(head, sph(0.92, 28, 14), ['#14182a', { r: 0.12, rim: 1 }], [0, 0.6, 0.42], [0.28, 0, 0], [1, 0.1, 0.92]);
      add(head, tor(1.03, 0.045), GOLD, [0, 0.7, -0.01], [PI / 2 - 0.08, 0, 0]);
      add(head, tor(0.13, 0.045), GOLD, [0, 0.93, 1.0]);
      add(head, cap(0.04, 0.3), GOLD, [0, 0.9, 1.02]);
    }
    if (i === 4) {
      for (let q = 0; q < 7; q++) {
        const a = 0.95 - q * 0.42;
        add(
          head,
          memo('mh' + q, () => new T.ConeGeometry(0.24, 0.85 - Math.abs(q - 2.5) * 0.07, 14)),
          [q % 2 ? '#b04bff' : '#8b2be0', { r: 0.4, rim: 0.9 }],
          [0, Math.cos(a) * 1.28, Math.sin(a) * 1.22],
          [a, 0, 0],
          [0.62, 1, 1.15],
        );
      }
      add(head, tor(1.1, 0.1, PI), ['#22252e', { r: 0.35 }], [0, 0.1, 0]);
      for (const x of [-1, 1]) {
        add(head, cyl(0.36, 0.36, 0.26), ['#ff3d3d', { r: 0.3 }], [x * 1.1, -0.04, 0], [0, 0, PI / 2]);
        add(head, cyl(0.24, 0.24, 0.3), GOLD, [x * 1.12, -0.04, 0], [0, 0, PI / 2]);
      }
      add(head, sph(0.2), ['#1f130c', { r: 0.8 }], [0, -1.08, 0.5], [0, 0, 0], [0.9, 0.9, 0.6]);
      add(head, tor(0.12, 0.035), GOLD, [-0.98, -0.46, 0.1]);
    }
    /* body */
    const b = grp(g),
      cl = ['#5d8a35', '#c81f36', '#ffc52e', '#2b4fa6', '#2a2d38'][i],
      C2 = [cl, { r: 0.55, rim: 0.6 }],
      pants = ['#3f5e25', '#2c2a3a', '#2f7fd6', '#eee7d6', '#6a2bb8'][i];
    add(b, cap(0.62, 0.5), C2, [0, -1.72, 0], [0, 0, 0], [1.06, 1, 0.82]);
    add(b, cyl(0.3, 0.34, 0.4), skin, [0, -1.02, 0]);
    add(b, tor(0.63, 0.09), ['#2a1c12'], [0, -2.1, 0], [PI / 2, 0, 0], [1.02, 0.8, 1]);
    add(b, box(0.3, 0.24, 0.12, 0.03), GOLD, [0, -2.1, 0.54]);
    if (i === 0) {
      for (const x of [-1, 1]) add(b, box(0.42, 0.12, 0.4, 0.04), GOLD, [x * 0.66, -1.24, 0], [0, 0, -x * 0.3]);
      add(b, sph(0.1), GOLD, [-0.28, -1.6, 0.5]);
      add(b, sph(0.1), ['#ff4d4d'], [-0.05, -1.6, 0.53]);
      add(b, sph(0.1), ['#4db2ff'], [0.18, -1.6, 0.51]);
    }
    if (i === 1) {
      add(b, tor(0.42, 0.15), ['#ffffff', { r: 0.7 }], [0, -1.2, 0.02], [PI / 2, 0, 0]);
      for (let q = 0; q < 3; q++) add(b, sph(0.07), GOLD, [0, -1.45 - q * 0.2, 0.55 - q * 0.005]);
    }
    if (i === 2) {
      add(b, box(0.72, 0.6, 0.18, 0.06), ['#2f7fd6'], [0, -1.85, 0.42]);
      for (const x of [-1, 1]) {
        add(b, cap(0.08, 0.55), ['#2f7fd6'], [x * 0.34, -1.45, 0.42], [-0.2, 0, 0]);
        add(b, sph(0.08), GOLD, [x * 0.3, -1.66, 0.53]);
      }
    }
    if (i === 3) {
      for (const x of [-1, 1]) {
        for (let q = 0; q < 2; q++) add(b, sph(0.075), GOLD, [x * 0.2, -1.62 - q * 0.24, 0.53]);
        add(b, box(0.4, 0.1, 0.38, 0.04), GOLD, [x * 0.66, -1.24, 0], [0, 0, -x * 0.3]);
      }
    }
    if (i === 4) {
      add(b, cap(0.4, 0.45), ['#7a35d6'], [0, -1.68, 0.2], [0, 0, 0], [1, 1, 0.8]);
      add(b, tor(0.34, 0.05), GOLD, [0, -1.32, 0.2], [1.15, 0, 0]);
    }
    const arm = x => {
        const a = grp(b, [x * 0.74, -1.36, 0], [0, 0, x * 0.22]);
        add(a, cap(0.21, 0.55), C2, [0, -0.36, 0]);
        add(a, sph(0.25), skin, [0, -0.86, 0]);
        return a;
      },
      leg = x => {
        const a = grp(b, [x * 0.31, -2.2, 0]);
        add(a, cap(0.26, 0.4), [pants, { r: 0.6 }], [0, -0.36, 0]);
        add(a, box(0.46, 0.34, 0.72, 0.12), ['#33241a', { r: 0.45 }], [0, -0.86, 0.12]);
        return a;
      };
    const aL = arm(-1),
      aR = arm(1),
      lL = full && leg(-1),
      lR = full && leg(1);
    if (full && i === 3) {
      add(aR, cap(0.05, 1.5), ['#8a5324'], [0, -1.4, 0.1]);
      add(aR, tor(0.16, 0.05, PI), ['#8a5324'], [-0.16, -0.62, 0.1]);
    }
    const gt = grp(b, [0, -1.95, 0.72], [0, 0, 0.55]);
    gt.visible = false;
    if (full && i === 4) {
      add(gt, sph(0.5), ['#ff3131', { r: 0.12, rim: 1 }], [-0.35, 0, 0], [0, 0, 0], [1, 0.95, 0.28]);
      add(gt, sph(0.36), ['#ff3131', { r: 0.12, rim: 1 }], [0.2, 0, 0], [0, 0, 0], [1, 0.95, 0.3]);
      add(gt, cap(0.075, 1.3), ['#7b4a22'], [1, 0, 0.03], [0, 0, PI / 2]);
      add(gt, box(0.4, 0.24, 0.1, 0.03), ['#1c1c22'], [1.85, 0, 0.03]);
      add(gt, cyl(0.14, 0.14, 0.02), ['#1c1c22'], [0, 0, 0.13], [PI / 2, 0, 0]);
    }
    g.userData = { ...g.userData, E, mo, glasses, steam, drop, bang, aL, aR, lL, lR, gt, b, i, m: '' };
    g.userData.cheek = [];
    head.traverse(o => o.isMesh && o.material === mat(skin[0], skin[1]) && g.userData.cheek.push(o));
    g.userData.skin = skin;
    setMood(g, 'normal');
    return g;
  }
  function setMood(g, m) {
    const u = g.userData;
    if (u.m === m) return;
    u.m = m;
    u.mo.material.map = mouth(m);
    u.mo.material.needsUpdate = true;
    for (const e of u.E) {
      const wink = m === 'tease' && e.x > 0,
        arc = m === 'happy' || m === 'cry' || wink,
        ve = m === 'hurt',
        cr = m === 'ko',
        st = m === 'star',
        co = m === 'cool',
        op = !(arc || ve || cr || st || co);
      e.open.visible = op;
      e.arc.visible = arc;
      e.arc.rotation.z = m === 'cry' ? PI : 0;
      e.arc.position.y = m === 'cry' ? 0.1 : -0.05;
      e.vee.visible = ve;
      e.cross.visible = cr;
      e.st.visible = st;
      e.tear.visible = m === 'cry' || (m === 'sad' && e.x > 0);
      e.lid.rotation.x = { angry: -0.22, mad: -0.12, sad: -0.3, tease: -0.5 }[m] ?? -0.75;
      e.lid.rotation.z = m === 'angry' || m === 'mad' ? -e.x * 0.38 : m === 'sad' || m === 'worried' ? e.x * 0.3 : 0;
      const sk = m === 'shock' ? 1.18 : 1;
      e.open.scale.set(sk, 1.14 * sk, 0.62);
      {
        const q = m === 'shock' || m === 'worried' ? 0.62 : 1;
        e.look2.scale.set(q, q, 1);
      }
      const [a, y] = BROW[m];
      e.brow.rotation.z = PI / 2 - e.x * -a;
      e.brow.position.y = 0.62 + y + (u.i === 3 ? 0.02 : 0);
    }
    u.glasses.visible = m === 'cool';
    u.steam.visible = m === 'mad';
    for (const o of u.cheek) o.material = m === 'mad' ? mat('#e2382a', { r: 0.5, rim: 0.6 }) : mat(u.skin[0], u.skin[1]); // red with anger
    u.drop.visible = m === 'worried' || m === 'shock';
    u.bang.visible = m === 'hurt' || m === 'ko';
  }

  /* ================= shells ================= */
  const bullet = (p, r, l, col, tip) => {
    add(p, cyl(r, r, l, 22), col, [-l * 0.1, 0, 0], [0, 0, PI / 2]);
    add(p, sph(r, 22, 16), tip, [l * 0.4, 0, 0], [0, 0, 0], [1.5, 1, 1]);
    add(p, cyl(r * 1.12, r * 1.12, l * 0.14, 22), GOLD, [-l * 0.55, 0, 0], [0, 0, PI / 2]);
    add(p, cyl(r * 1.06, r * 1.06, l * 0.1, 22), GOLD, [l * 0.32, 0, 0], [0, 0, PI / 2]);
  };
  const fins = (p, x, r, s, col) => {
    for (let q = 0; q < 4; q++) {
      const f = grp(p, [x, 0, 0], [(q * PI) / 2 + 0.4, 0, 0]);
      add(f, box(s, s * 0.9, 0.12, 0.04), col, [0, r + s * 0.25, 0], [0, 0, 0.35]);
    }
  };
  const jetPlane = (col = '#5b7fae') => {
    const g = new T.Group(),
      m = [col, { r: 0.35, rim: 0.8 }];
    add(g, cap(0.42, 2.3), m, [0, 0, 0], [0, 0, PI / 2]);
    add(
      g,
      memo('nose', () => new T.ConeGeometry(0.4, 0.8, 20)),
      ['#ff5a36', { r: 0.3 }],
      [1.75, 0, 0],
      [0, 0, -PI / 2],
    );
    add(g, sph(0.34), ['#9fe6ff', { r: 0.05, rim: 1, e: '#1b87b0', ei: 0.4 }], [0.65, 0.34, 0], [0, 0, 0], [1.6, 0.8, 0.8]);
    add(g, box(1, 0.14, 4, 0.05), m, [-0.1, -0.05, 0], [0, 0, 0]);
    add(g, box(0.6, 0.12, 1.7, 0.04), m, [-1.4, 0.1, 0]);
    add(g, box(0.7, 0.9, 0.12, 0.04), ['#ff5a36'], [-1.45, 0.5, 0], [0, 0, 0.35]);
    for (const z of [-1, 1]) {
      add(g, cap(0.24, 0.7), STEEL, [0.05, -0.28, z * 1.1], [0, 0, PI / 2]);
      add(g, star(0.24, 0.06), GOLD, [-0.1, 0.06, z * 1.55], [-PI / 2, 0, 0]);
    }
    return g;
  };
  function webNet() {
    const g = new T.Group(),
      c = ['#fff1c4', { r: 0.7, e: '#c8a860', ei: 0.35 }],
      P = (k, r) => [Math.cos((k * PI) / 3 + 0.5) * r, Math.sin((k * PI) / 3 + 0.5) * r];
    const rod = (a, b, w) =>
      add(
        g,
        cyl(1, 1, 1, 8),
        c,
        [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2, 0],
        [0, 0, Math.atan2(b[1] - a[1], b[0] - a[0]) - PI / 2],
        [w, Math.hypot(b[0] - a[0], b[1] - a[1]), w],
      );
    for (let k = 0; k < 6; k++) {
      rod([0, 0], P(k, 1), 0.05);
      for (const r of [0.36, 0.68, 1]) rod(P(k, r), P(k + 1, r), r === 1 ? 0.065 : 0.042);
      add(g, sph(0.13), ['#5fd8ff', { r: 0.2, m: 0.3, e: '#0f8fd6', ei: 0.5 }], [...P(k, 1), 0.05]);
    }
    return g;
  }
  function shell(i) {
    const g = new T.Group(),
      r = [i, GUNS[i].col];
    if (i === 0) bullet(g, 0.55, 1.5, ['#d9a441', { r: 0.3, m: 0.4 }], ['#f6efe0', { r: 0.3 }]);
    if (i === 1) {
      bullet(g, 0.38, 1.9, ['#2fb9ec', { r: 0.3 }], ['#ffffff', { r: 0.3 }]);
      fins(g, -0.85, 0.3, 0.6, ['#ff4b3a']);
      add(
        g,
        memo('fl', () => new T.ConeGeometry(0.32, 0.9, 16)),
        ['#ffb52e', { e: '#ff7a00', ei: 1 }],
        [-1.5, 0, 0],
        [0, 0, PI / 2],
      );
    }
    if (i === 2) {
      add(g, sph(1, 30, 22), ['#2b2d38', { r: 0.22, rim: 1 }]);
      add(g, tor(1, 0.13), ['#ff3a2d', { r: 0.35 }], [0, 0, 0], [0, 0.2, 0]);
      add(g, cyl(0.3, 0.34, 0.35), GOLD, [0.55, 0.85, 0], [0, 0, -0.55]);
      add(g, cap(0.07, 0.35), ['#c9a26a'], [0.86, 1.2, 0], [0, 0, -0.7]);
      add(g, sph(0.2), ['#ffd23f', { e: '#ff8a00', ei: 1.2 }], [1.06, 1.4, 0]);
      add(g, star(0.42, 0.12), GOLD, [-0.1, 0, 1], [0, 0, 0.1]);
    }
    if (i === 3)
      for (const [y, z] of [
        [0.5, 0],
        [-0.32, 0.5],
        [-0.32, -0.5],
      ]) {
        const q = grp(g, [0, y, z], [0, 0, 0], 0.72);
        bullet(q, 0.5, 1.6, ['#ffc12b', { r: 0.3 }], ['#ff5a36', { r: 0.3 }]);
      }
    if (i === 4) {
      add(g, cyl(0.72, 0.72, 0.9), ['#8c54e8', { r: 0.35 }], [-0.55, 0, 0], [0, 0, PI / 2]);
      add(
        g,
        memo('dc', () => new T.ConeGeometry(0.74, 1.7, 24)),
        STEEL,
        [0.75, 0, 0],
        [0, 0, -PI / 2],
      );
      for (let q = 0; q < 4; q++)
        add(g, tor(0.68 - q * 0.16, 0.08), ['#5d6a7a', { r: 0.3, m: 0.4 }], [0.08 + q * 0.36, 0, 0], [0, PI / 2 + 0.25, 0]);
      add(g, tor(0.74, 0.1), GOLD, [-0.95, 0, 0], [0, PI / 2, 0]);
    }
    if (i === 5) {
      add(g, sph(0.78), ['#d63a1c', { r: 0.25, rim: 1 }]);
      for (const [x, y, s, c, e] of [
        [-0.55, 0.55, 0.62, '#ff7a1a', '#ff4d00'],
        [-0.1, 0.85, 0.7, '#ff9d1f', '#ff6a00'],
        [-0.85, 0.1, 0.5, '#ff7a1a', '#ff4d00'],
        [-0.2, 0.75, 0.42, '#ffe45c', '#ffb000'],
      ])
        add(
          g,
          memo('fm', () => new T.SphereGeometry(1, 18, 14)),
          [c, { e, ei: 0.8, rim: 0 }],
          [x, y, c === '#ffe45c' ? 0.45 : 0],
          [0, 0, 0.55],
          [s * 0.55, s * 1.05, s * 0.55],
        );
      add(g, sph(0.24), ['#ffe45c', { e: '#ffb000', ei: 1 }], [0.25, -0.1, 0.68]);
    }
    if (i === 6) {
      add(g, sph(0.85, 30, 22), ['#58d63a', { r: 0.15, rim: 1 }]);
      add(g, tor(0.86, 0.1), ['#ffffff', { r: 0.4 }], [0, 0, 0], [0.5, 0.4, 0]);
      add(g, tor(0.86, 0.1), ['#ffffff', { r: 0.4 }], [0, 0, 0], [1.9, 0.4, 0]);
      for (let q = 0; q < 3; q++) add(g, tor(0.42 - q * 0.03, 0.07), STEEL, [-0.25, -1 - q * 0.2, 0], [PI / 2 + 0.15, 0, 0]);
    }
    if (i === 7) {
      add(g, sph(0.8, 28, 20), STEEL);
      for (let q = 0; q < 14; q++) {
        const y = 1 - (q + 0.5) / 7,
          a = q * 2.4,
          k = Math.sqrt(1 - y * y),
          d = V(Math.cos(a) * k, y, Math.sin(a) * k),
          c = add(
            g,
            memo('sp', () => new T.ConeGeometry(0.2, 0.5, 12)),
            ['#5b6675', { r: 0.25, m: 0.5 }],
            d.clone().multiplyScalar(0.95).toArray(),
          );
        c.quaternion.setFromUnitVectors(V(0, 1, 0), d);
      }
    }
    if (i === 8)
      for (const [x, y, z] of [
        [0.2, 0.5, 0.3],
        [-0.2, 0.1, -0.45],
        [0.3, -0.35, 0.45],
        [-0.3, -0.6, -0.1],
      ]) {
        const q = grp(g, [x, y, z], [0, 0, 0], 0.5);
        bullet(q, 0.5, 1.5, ['#ff5fa8', { r: 0.3 }], ['#fff0f7', { r: 0.3 }]);
      }
    if (i === 9) {
      bullet(g, 0.48, 1.7, ['#2f6df0', { r: 0.3 }], ['#eaf2ff', { r: 0.3 }]);
      fins(g, -0.8, 0.4, 0.62, ['#ffffff']);
      add(g, sph(0.3), ['#ff3030', { r: 0.05, e: '#ff0000', ei: 0.9 }], [1.32, 0, 0]);
      add(g, tor(0.32, 0.08), STEEL, [1.2, 0, 0], [0, PI / 2, 0]);
    }
    if (i === 10 || i === 11) {
      const c =
          i === 10
            ? ['#ff3fe0', { r: 0.05, e: '#d400b0', ei: 0.75, rim: 1, f: 1 }]
            : ['#2ff3ff', { r: 0.05, e: '#00a8d6', ei: 0.75, rim: 1, f: 1 }],
        gem = memo('gem', () => new T.OctahedronGeometry(0.8));
      add(g, gem, c, [0.1, 0.1, 0], [0, 0.4, -0.5], [0.75, 1.45, 0.75]);
      if (i === 11) {
        add(g, gem, c, [-0.65, -0.25, 0.3], [0, 0.2, 0.35], [0.42, 0.95, 0.42]);
        add(g, gem, c, [0.75, -0.35, 0.3], [0, 0.2, -1], [0.42, 0.9, 0.42]);
      }
      add(g, tor(0.85, 0.13), GOLD, [0.1, -0.2, 0], [PI / 2 - 0.3, -0.35, 0]);
      add(g, tor(0.62, 0.1), STEEL, [-0.1, -0.72, 0], [PI / 2 - 0.3, -0.35, 0]);
    }
    if (i === 12) {
      const q = jetPlane();
      q.scale.setScalar(0.72);
      q.rotation.set(0.35, -0.5, 0);
      g.add(q);
    }
    if (i === 13) {
      for (let q = 0; q < 4; q++) add(g, tor(0.85, 0.06), ['#f2e3b8', { r: 0.8 }], [0, 0, 0], [0, (q * PI) / 4, 0]);
      for (const y of [-0.5, 0, 0.5]) add(g, tor(Math.sqrt(0.72 - y * y), 0.06), ['#f2e3b8', { r: 0.8 }], [0, y, 0], [PI / 2, 0, 0]);
      add(g, sph(0.5), ['#2fcf6a', { r: 0.25, e: '#0d6b2e', ei: 0.4 }]);
      for (const [x, y] of [
        [-0.85, -0.5],
        [0.85, -0.5],
        [0, 0.95],
      ])
        add(g, sph(0.2), STEEL, [x, y, 0.1]);
    }
    if (i === 14) {
      add(g, sph(0.62), ['#9a5cff', { r: 0.1, e: '#5a16d6', ei: 0.7, rim: 1 }]);
      for (let q = 0; q < 3; q++) add(g, tor(0.95, 0.07), q % 2 ? STEEL : GOLD, [0, 0, 0], [q * 1.05, q * 0.7, 0]);
      const z = new T.Shape();
      [
        [-0.12, 0.55],
        [0.3, 0.55],
        [0.08, 0.1],
        [0.36, 0.1],
        [-0.2, -0.6],
        [-0.02, -0.08],
        [-0.32, -0.08],
      ].forEach((p, q) => z[q ? 'lineTo' : 'moveTo'](...p));
      add(
        g,
        memo('zap', () => ext(z, 0.12, 0.03)),
        ['#fff27a', { e: '#ffb000', ei: 0.9 }],
        [0, 0, 0.68],
      );
    }
    if (i === 15) {
      const n = webNet();
      n.scale.setScalar(1.05);
      n.rotation.set(-0.2, 0.35, 0.1);
      g.add(n);
    }
    if (i === 16)
      for (const [x, y, s, f, c] of [
        [0.3, 0.17, 1.55, 1, '#1f5f9f'],
        [0.3, 0.17, 1.55, 1, '#ffffff'],
        [0.8, -0.33, 1.35, -1, '#1f5f9f'],
        [0.8, -0.33, 1.35, -1, '#ffffff'],
        [-0.15, 1.03, 1, 1, '#1f5f9f'],
        [-0.15, 1.03, 1, 1, '#ffffff'],
      ]) {
        const m = new T.Mesh(
          c === '#ffffff' ? curlIn : curlOut,
          new T.MeshBasicMaterial({ color: c, side: T.DoubleSide, toneMapped: false }),
        );
        m.position.set(x, y - 0.2, c === '#ffffff' ? 0.1 : 0);
        m.scale.set(s, s * f * 1.15, 1);
        g.add(m);
      }
    return g;
  }

  /* ================= tank ================= */
  const TEAM = [
    ['#5f7a5c', '#46603f', '#33452f'],
    ['#96503a', '#7a3a28', '#52271b'],
    ['#66698f', '#4b4e73', '#343650'],
    ['#b3904c', '#8e6f35', '#614a22'],
  ];
  function makeTank(i) {
    const g = new T.Group(),
      [A, B, D] = TEAM[i],
      a = [A, { r: 0.46, m: 0.35, w: 0.8, camo: 0.5 }],
      b = [B, { r: 0.5, m: 0.4, w: 0.85, camo: 0.4 }],
      d = [D, { r: 0.5, m: 0.4, w: 0.85 }];
    g.scale.setScalar(1.66);
    const belt = ext(rrect(66, 13, 6.4), 9, 1.6, 10);
    for (const z of [-14, 14]) {
      add(g, belt, DARK, [0, 8, z]);
      for (let q = 0; q < 5; q++) {
        const w = grp(g, [-24 + q * 12, 7.6, z + Math.sign(z) * 4.6]);
        add(w, cyl(5.1, 5.1, 3, 24), ['#1f2022', { r: 0.95, w: 0.5 }], [0, 0, 0], [PI / 2, 0, 0]);
        add(w, cyl(3.9, 3.9, 3.5, 24), b, [0, 0, 0], [PI / 2, 0, 0]);
        add(w, cyl(1.5, 1.8, 4.6, 14), DARK, [0, 0, 0], [PI / 2, 0, 0]);
        for (let k = 0; k < 6; k++)
          add(w, cyl(0.45, 0.45, 4, 8), STEEL, [Math.cos(k * 1.047) * 2.8, Math.sin(k * 1.047) * 2.8, 0], [PI / 2, 0, 0]);
        w.userData.wheel = 1;
      }
    }
    const pads = new T.InstancedMesh(box(4.4, 2.2, 10.4, 0.5), mat('#4b4640', { r: 0.6, m: 0.6, w: 0.9 }), 60);
    pads.castShadow = true;
    g.add(pads);
    const s = new T.Shape();
    [
      [-32, 12],
      [-35, 20],
      [-24, 25],
      [18, 25],
      [35, 18],
      [33, 12],
    ].forEach((p, q) => s[q ? 'lineTo' : 'moveTo'](...p));
    add(g, ext(s, 22, 1.8), a);
    for (const z of [-14, 14]) {
      add(g, box(68, 3.6, 11.5, 1.1), b, [0, 17.6, z]);
      add(g, box(8, 3.4, 11.5, 1), b, [36, 14.8, z], [0, 0, -0.75]);
      add(g, box(8, 3.4, 11.5, 1), b, [-36, 14.8, z], [0, 0, 0.75]);
    }
    add(g, box(12, 5, 9, 1.2), d, [-20, 21.6, 14.5]);
    /* canisters, a tow rope, a spare track, tools and lamps: what a real tank carries on its outside */
    for (const x of [-7, -2.6]) add(g, box(3.6, 7, 4.6, 0.7), ['#5b5a3c', { r: 0.7, w: 0.8 }], [x, 22.6, 16]);
    add(g, box(12, 2.6, 3.2, 1.2), ['#6b5d44', { r: 0.95, w: 0.6 }], [8, 20.6, 17.6]);
    add(g, cap(0.55, 17), ['#7a6242', { r: 0.9 }], [12, 20.2, 14.4], [0, 0, PI / 2]);
    for (let q = 0; q < 4; q++)
      add(g, box(4.2, 2, 9, 0.5), ['#4b4640', { r: 0.6, m: 0.6, w: 0.9 }], [29.5 + q * 1.2, 22.4 - q * 3.6, -4], [0, 0, -1.25]);
    for (const z of [-9.5, 9.5]) {
      add(g, cyl(2.3, 1.8, 2.4, 16), DARK, [31.6, 20.8, z], [0, 0, -PI / 2]);
      add(g, cyl(1.9, 1.9, 0.5, 16), ['#e9e4cf', { r: 0.15, e: '#6b6040', ei: 0.4 }], [32.9, 20.8, z], [0, 0, -PI / 2]);
    }
    for (let q = 0; q < 4; q++) add(g, box(1.1, 0.8, 17, 0.2), DARK, [-28 + q * 2.4, 25.4, 0]);
    for (const z of [-6, 6]) {
      add(g, cyl(2.1, 2.1, 11, 14), ['#59606d', { r: 0.35, m: 0.4 }], [-33, 27, z], [0, 0, 0.35]);
      add(g, cyl(2.6, 2.6, 2.4, 14), DARK, [-35, 32, z], [0, 0, 0.35]);
    }
    const tu = grp(g, [-1, 24, 0]);
    add(tu, cyl(15, 16.5, 3, 28), d, [0, 1, 0]);
    add(tu, box(33, 12.5, 25, 4.6), a, [-1, 8, 0]);
    add(tu, box(12, 9.5, 18, 3), b, [-17, 7.6, 0]);
    add(tu, tor(8.8, 1.1), b, [-8, 14.6, 0], [PI / 2, 0, 0]);
    add(tu, cyl(7.8, 7.8, 1, 24), DARK, [-8, 14.2, 0]);
    add(tu, star(4.6, 0.25), ['#d9d6c8', { r: 0.95, w: 0.9 }], [-3, 8, 12.6]);
    for (const x of [-14, -11, 8, 11]) for (const y of [3.6, 12.6]) add(tu, sph(0.5, 8, 6), STEEL, [x, y, 12.3]);
    /* smoke launchers and a machine gun on the roof */
    for (let q = 0; q < 3; q++) add(tu, cyl(1.15, 1.15, 5, 12), DARK, [10 + q * 1.6, 13.2, 9.6 - q * 0.5], [0.3, 0, -0.9]);
    const mg = grp(tu, [6, 17, -7], [0, 0, 0.08]);
    add(mg, box(9, 2.2, 2, 0.4), DARK, [0, 1.4, 0]);
    add(mg, cap(0.45, 11), STEEL, [9, 1.6, 0], [0, 0, PI / 2]);
    add(mg, box(3, 2.6, 2.4, 0.3), ['#5b5a3c', { r: 0.7 }], [-0.5, 0.6, 2]);
    add(mg, cyl(0.5, 0.9, 4, 8), DARK, [0, -1, 0]);
    const lid = grp(tu, [-17, 15, 0], [0, 0, 0.5]);
    add(lid, cyl(7.6, 7.6, 2, 24), b, [-1, 5.5, 0], [0, 0, PI / 2 - 0.2]);
    const mast = grp(tu, [-17, 12, -9]);
    add(mast, cap(0.35, 26), STEEL, [0, 13, 0]);
    const flag = add(mast, box(12, 7, 0.7, 0.2), [['#1fb5a4', '#e2532c', '#8a62e8', '#eebd22'][i], { r: 0.9 }], [-6.5, 23, 0]);
    const gun = grp(g, [0, 33 / 1.66, 0]);
    const tube = grp(gun);
    add(gun, box(8.5, 9.6, 13, 2.6), b, [8.5, 0, 0]);
    add(gun, cyl(1, 1, 3.4, 12), DARK, [13, 0.6, 4.4], [0, 0, PI / 2]);
    /* a long slim barrel that gets thinner, with a sleeve, a bulge for the fumes and a muzzle brake with openings */
    add(tube, cyl(3.5, 4, 9, 24), b, [15, 0, 0], [0, 0, PI / 2]);
    add(tube, cyl(2.35, 2.9, 19, 24), a, [26, 0, 0], [0, 0, PI / 2]);
    add(tube, cyl(3.3, 3.3, 5.4, 24), a, [24.5, 0, 0], [0, 0, PI / 2]);
    for (const x of [21.6, 27.4]) add(tube, tor(3.1, 0.32), DARK, [x, 0, 0], [0, PI / 2, 0]);
    add(tube, cyl(3.5, 3, 6.4, 24), DARK, [35, 0, 0], [0, 0, PI / 2]);
    for (const z of [-1, 1])
      for (const x of [33.7, 36.2]) add(tube, box(1.3, 2.6, 1.2, 0.3), ['#050505', { r: 1, rim: 0, w: 0 }], [x, 0, z * 2.9]);
    add(tube, cyl(2.2, 2.2, 0.6, 20), ['#050505', { r: 1, rim: 0, w: 0 }], [38.1, 0, 0], [0, 0, PI / 2]);
    /* frozen: a clear block of ice around the tank, with icicles */
    const ice = grp(g, [0, 0, 0]);
    {
      const im = new T.MeshPhysicalMaterial({
        color: '#9fe4ff',
        roughness: 0.12,
        metalness: 0,
        transparent: true,
        opacity: 0.5,
        emissive: '#2a7fb0',
        emissiveIntensity: 0.35,
        flatShading: true,
        depthWrite: false,
      });
      im.color.set('#cfeaf6');
      im.emissive.set('#3f7c9c');
      im.emissiveIntensity = 0.16;
      im.opacity = 0.62;
      im.roughness = 0.2;
      /* rough blocks at the foot, a crust over the hull and sharp crystals growing out of it */
      for (let q = 0; q < 17; q++) {
        const r = Math.sin(q * 12.9 + 4) * 0.5 + 0.5,
          a = -34 + q * 4.2,
          crust = q % 3 === 0,
          m = new T.Mesh(crust ? memo('iceg', () => new T.IcosahedronGeometry(1, 1)) : memo('icec', () => new T.ConeGeometry(1, 1, 5)), im);
        m.position.set(a, crust ? 9 + r * 14 : 15 + r * 9, crust ? 9 : 17 + r * 6);
        if (crust) m.scale.set(12 + r * 6, 10 + r * 5, 13);
        else m.scale.set(4 + r * 3.4, 22 + r * 21, 4 + r * 3);
        m.rotation.set(0.12, 0, -a * 0.009 + (r - 0.5) * 0.35);
        ice.add(m);
      }
      for (let q = 0; q < 6; q++) {
        const m = new T.Mesh(
          memo('icec', () => 0),
          im,
        );
        m.scale.set(1.5, 9 + ((q * 7) % 6), 1.5);
        m.position.set(12 + q * 5.6, 26 - q * 0.6, 9);
        m.rotation.set(PI, 0, 0);
        ice.add(m);
      }
      ice.visible = false;
    }
    /* defences one can see: shield bubble, mirror bubble, armour plates */
    const bub = (c, o, w) =>
      new T.Mesh(
        w ? memo('bubw', () => new T.IcosahedronGeometry(50, 3)) : sph(50, 40, 28),
        new T.ShaderMaterial({
          transparent: true,
          depthWrite: false,
          wireframe: w,
          uniforms: { c: { value: new T.Color(c) }, o: { value: o } },
          vertexShader:
            'varying float f;void main(){vec4 p=modelViewMatrix*vec4(position,1.);f=1.-abs(dot(normalize(normalMatrix*normal),normalize(-p.xyz)));gl_Position=projectionMatrix*p;}',
          fragmentShader: 'uniform vec3 c;uniform float o;varying float f;void main(){gl_FragColor=vec4(c,o*(.12+pow(f,2.2)));}',
        }),
      );
    const shield = grp(g, [0, 20, 0]);
    shield.add(bub('#35c9ff', 0.95, false), bub('#a8ecff', 0.3, true));
    const mirror = grp(g, [0, 20, 0], [0, 0, 0], 1.1);
    mirror.add(bub('#ffffff', 1, false));
    const plate = grp(g);
    for (const z of [-21, 21])
      for (let q = 0; q < 4; q++) add(plate, box(15, 13, 2.4, 0.8), ['#7f8b99', { r: 0.35, m: 0.8 }], [-25 + q * 16.6, 13, z]);
    add(plate, box(3, 13, 30, 0.8), ['#7f8b99', { r: 0.35, m: 0.8 }], [38, 17, 0], [0, 0, 0.35]);
    shield.visible = mirror.visible = plate.visible = false;
    /* a real net: knotted ropes that lie over turret and hull and hang down to the ground, with weights on the edge */
    const net = grp(g);
    {
      const m = new T.Mesh(
        memo('netg', () => {
          const P = [],
            N = [],
            X = [],
            over = (a, b2) => {
              const r = Math.max(Math.abs(a), Math.abs(b2)),
                sag = Math.sin(a * 17 + b2 * 5) * Math.sin(b2 * 13 - a * 4) * 1.5,
                top = Math.max(0, 1 - Math.hypot(a * 1.9 + 0.1, b2 * 1.5) ** 3) * 21; // the turret under it
              return new T.Vector3(a * 53 + sag, Math.max(1, 27 * Math.pow(Math.max(0, 1 - r ** 6), 0.6) + top + sag), b2 * 33 + sag * 0.6);
            },
            v = new T.Vector3(),
            w = new T.Vector3(),
            up = new T.Vector3(0, 1, 0);
          const rope = pts => {
            const o = P.length / 3;
            pts.forEach((p, i) => {
              v.subVectors(pts[Math.min(i + 1, pts.length - 1)], pts[Math.max(0, i - 1)]).normalize();
              w.crossVectors(v, up).normalize();
              const q = new T.Vector3().crossVectors(w, v);
              for (let e = 0; e < 4; e++) {
                const c = Math.cos((e * PI) / 2),
                  d = Math.sin((e * PI) / 2),
                  n = new T.Vector3().addScaledVector(w, c).addScaledVector(q, d);
                P.push(p.x + n.x * 0.62, p.y + n.y * 0.62, p.z + n.z * 0.62);
                N.push(n.x, n.y, n.z);
              }
              if (i)
                for (let e = 0; e < 4; e++) {
                  const a = o + (i - 1) * 4 + e,
                    b3 = o + (i - 1) * 4 + ((e + 1) % 4);
                  X.push(a, b3, a + 4, b3, b3 + 4, a + 4);
                }
            });
          };
          for (let c = -1.8; c <= 1.81; c += 0.2)
            for (const y of [1, -1]) {
              const lo = Math.max(-1, c - 1),
                hi = Math.min(1, c + 1);
              rope([...Array(25)].map((_, i) => over(lo + ((hi - lo) * i) / 24, y * (c - lo - ((hi - lo) * i) / 24))));
            }
          const q = new T.BufferGeometry();
          q.setAttribute('position', new T.Float32BufferAttribute(P, 3));
          q.setAttribute('normal', new T.Float32BufferAttribute(N, 3));
          q.setIndex(X);
          return q;
        }),
        new T.MeshStandardMaterial({ color: '#c8b48a', roughness: 0.95, side: T.DoubleSide }),
      );
      m.castShadow = true;
      net.add(m);
      for (let q = 0; q < 9; q++) add(net, sph(2.1), ['#4b5058', { r: 0.5, m: 0.7 }], [-52 + q * 13, 1.5, 33 + Math.sin(q * 3) * 1.2]);
    }
    /* the kinds of tank: a big shield in front, thick plates all round, or light and small with long aerials */
    const kitS = grp(g, [45, 0, 0], [0, 0, 0.12]),
      kitA = grp(g),
      kitF = grp(g),
      IRON = ['#8794a4', { r: 0.35, m: 0.75 }];
    for (const z of [-9, 9]) add(kitS, box(18, 3.4, 3.4, 1), STEEL, [-9, 17, z]);
    add(kitS, box(4.6, 40, 46, 2.2), a, [2, 25, 0]);
    add(kitS, box(2, 34, 5, 0.8), IRON, [5, 25, 0]);
    for (const y of [9, 25, 41]) add(kitS, box(2, 4, 42, 0.8), IRON, [5, y, 0]);
    for (const y of [9, 41]) for (const z of [-17, 17]) add(kitS, sph(1.9), GOLD, [6.4, y, z]);
    add(kitS, star(8, 2), GOLD, [6.6, 25, 0], [0, PI / 2, 0]);
    for (const z of [-22, 22]) for (let q = 0; q < 3; q++) add(kitA, box(22, 15, 3.4, 1), IRON, [-24 + q * 23.4, 12, z]);
    for (const z of [-13.6, 13.6]) add(kitA, box(26, 10, 3, 1), IRON, [-1, 33, z]);
    add(kitA, box(4, 13, 32, 1), IRON, [37, 19, 0], [0, 0, 0.5]);
    for (const z of [-22, 22]) for (let q = 0; q < 3; q++) add(kitA, sph(1.3), GOLD, [-24 + q * 23.4, 16, z + Math.sign(z) * 2]);
    for (const z of [-9, 9]) {
      add(kitF, cap(0.45, 30), STEEL, [-27, 40, z], [0, 0, 0.28]);
      add(kitF, sph(1.7), ['#ff5a3c', { e: '#ff5a3c', ei: 0.7 }], [-31.5, 55.5, z]);
      add(kitF, cyl(3.4, 4.6, 15, 16), IRON, [-40, 19, z], [0, 0, PI / 2]);
      add(kitF, cyl(2.8, 2.8, 1, 16), ['#ff9a3c', { e: '#ff7a1c', ei: 1 }], [-48, 19, z], [0, 0, PI / 2]);
    }
    const kit = (k, life) => {
      kitS.visible = k === 1 && life > 0;
      kitS.rotation.z = life < 0.35 ? -0.22 : life < 0.7 ? -0.04 : 0.12; // it hangs lower with every hit
      kitA.visible = k === 2;
      kitF.visible = k === 3;
      g.scale.setScalar(k === 3 ? 1.42 : 1.66);
    };
    kit(0, 0);
    return {
      kit,
      g,
      pads,
      tu,
      gun,
      tube,
      net,
      ice,
      shield,
      mirror,
      plate,
      flag,
      seat: grp(tu, [-8, 27, 0], [0, 0.75, 0], 7),
      ch: -1,
      who: null,
      wheels: g.children.filter(o => o.userData.wheel),
      dead: false,
    };
  }
  const beltPos = (u, r) => {
    const L = 53,
      h = 6.5,
      P = 2 * L + 2 * PI * h;
    u = ((u % P) + P) % P;
    if (u < L) return [-L / 2 + u, h, 0];
    u -= L;
    if (u < PI * h) {
      const a = u / h;
      return [L / 2 + Math.sin(a) * h, Math.cos(a) * h, -a];
    }
    u -= PI * h;
    if (u < L) return [L / 2 - u, -h, PI];
    u -= L;
    const a = u / h;
    return [-L / 2 - Math.sin(a) * h, -Math.cos(a) * h, PI - a];
  };

  /* ================= battlefield ================= */
  const scene = new T.Scene(),
    cam = new T.PerspectiveCamera(28, 1, 100, 9000),
    world = grp(scene);
  const hemi = new T.HemisphereLight('#fff', '#888', 1.6),
    sun = new T.DirectionalLight('#fff', 3),
    back = new T.DirectionalLight('#9cc4ff', 0.9),
    flash = new T.PointLight('#ffb45c', 0, 420, 1.4);
  sun.position.set(60, 760, 620);
  sun.target.position.set(430, 120, -60);
  sun.castShadow = true;
  sun.shadow.mapSize.set(2048, 2048);
  Object.assign(sun.shadow.camera, { left: -860, right: 860, top: 520, bottom: -420, near: 100, far: 2200 });
  sun.shadow.bias = -0.0006;
  sun.shadow.normalBias = 1.6;
  back.position.set(900, 500, -900);
  scene.add(hemi, sun, sun.target, back, flash);
  const X0 = -1050,
    X1 = W + 1050,
    SX = 7,
    NC = Math.round((X1 - X0) / SX) + 1,
    CX = i => {
      const e = Math.max(0, 18 - i),
        f = Math.max(0, i - (NC - 19));
      return X0 + i * SX - e * e * 8 + f * f * 8;
    }; // edge columns reach far out for wide screens
  const ROW = [
      [-900, 1],
      [-640, 1],
      [-460, 1],
      [-330, 1],
      [-240, 1],
      [-170, 1],
      [-120, 1],
      [-80, 1],
      [-46, 1],
      [-18, 1],
      [14, 1],
      [40, 1],
      [54, 1],
      [61, 1, -2.5],
      [65, 1, -8],
      [65.5, 0, -8],
      [66, 0, -24],
      [66, 0, -60],
      [66, 0, -130],
      [66, 0, -420],
      [66, 0, -1500],
    ],
    NR = ROW.length;
  const tg = new T.BufferGeometry(),
    TP = new Float32Array(NC * NR * 3),
    TC = new Float32Array(NC * NR * 3),
    idx = [];
  for (let r = 0; r < NR - 1; r++)
    for (let c = 0; c < NC - 1; c++) {
      if (r === 14) continue;
      const a = r * NC + c;
      idx.push(a, a + NC, a + 1, a + 1, a + NC, a + NC + 1);
    }
  tg.setAttribute('position', new T.BufferAttribute(TP, 3));
  tg.setAttribute('color', new T.BufferAttribute(TC, 3));
  tg.setIndex(idx);
  const landT = { value: null },
    rockT = { value: null },
    landB = { value: 1 };
  const landM = new T.MeshStandardMaterial({ vertexColors: true, roughness: 0.96 });
  landM.onBeforeCompile = q => {
    Object.assign(q.uniforms, { tT: landT, rT: rockT, bK: landB });
    q.vertexShader = q.vertexShader
      .replace('#include <common>', '#include <common>\nvarying vec3 vO;varying vec3 vON;')
      .replace('#include <begin_vertex>', '#include <begin_vertex>\nvO=position;vON=normal;');
    q.fragmentShader = q.fragmentShader
      .replace('#include <common>', '#include <common>\nuniform sampler2D tT,rT;uniform float bK;varying vec3 vO;varying vec3 vON;' + BUMP)
      .replace(
        '#include <color_fragment>',
        `#include <color_fragment>
vec3 gn=normalize(vON),gw=faces(gn),ox=dFdx(vO),oy=dFdy(vO),gR=vec3(0.),gT=vec3(0.),g0;
float wall=smoothstep(.42,.72,gn.z*gn.z+gn.x*gn.x*.55)*step(vO.z,2000.);
if(vO.z<20.)wall=smoothstep(.4,.75,gn.x*gn.x+gn.z*gn.z);
vec4 r1=vec4(.5),r2=r1,t1=r1,t2=r1;
if(wall>.01){surf(rT,vO*.0072,ox*.0072,oy*.0072,gw,r1,gR);r2=r1;}
if(wall<.99){surf(tT,vO*.0105,ox*.0105,oy*.0105,gw,t1,gT);t2=textureGrad(tT,vO.xz*.0026+.21,ox.xz*.0026,oy.xz*.0026);}
float hR=r1.r*.65+r2.r*.35,hT=t1.r*.75+t2.r*.25,hh=mix(hT,hR,wall);
diffuseColor.rgb*=mix(.36+hT*1.25,.18+hR*1.55,wall);
diffuseColor.rgb*=.8+.42*mix(t2.g,r2.g,wall);
diffuseColor.rgb=mix(diffuseColor.rgb,diffuseColor.rgb*vec3(1.12,1.,.78),smoothstep(.5,.85,t2.g)*(1.-wall)*.6);`,
      )
      .replace('#include <normal_fragment_maps>', '#include <normal_fragment_maps>\nnormal=bumpN(normal,mix(gT*bK*1.3,gR*2.2,wall));');
  };
  const land = new T.Mesh(tg, landM);
  land.receiveShadow = true;
  land.castShadow = true;
  land.frustumCulled = false;
  scene.add(land);
  let mapI = -1,
    seed = 0,
    Href = null,
    base = null,
    avg = null,
    gyF = () => 0,
    sum = -1,
    clouds = [],
    tufts = null,
    tuftAt = [],
    stones = null,
    stoneAt = [];
  const hill = (x, z) =>
    (-z - 60) * 0.16 + (24 * Math.sin(x * 0.0075 + seed) + 11 * Math.sin(x * 0.019 + seed * 2 + z * 0.012)) * sm(-60, -260, z);
  const heightAt = (x, z) => {
    const g = gyF(x);
    if (z > -40) return g;
    const t = sm(-40, -190, z),
      i = Math.min(avg.length - 1, Math.max(0, Math.round((x - X0) / SX)));
    return lerp(g, avg[i] + hill(x, z), t);
  };
  const n1 = (x, z) => 0.5 + 0.5 * Math.sin(x * 0.061 + z * 0.043 + seed) * Math.sin(x * 0.023 - z * 0.071 + 1.7);
  function terrain() {
    const m = MAPS[mapI],
      top = new T.Color(m.top),
      top2 = top.clone().multiplyScalar(0.8),
      lip = top.clone().lerp(new T.Color('#c9b98a'), 0.14),
      s1 = new T.Color(m.soil[0]),
      s2 = new T.Color(m.soil[1]),
      burn = new T.Color(m.soil[0]).multiplyScalar(0.5),
      coal = new T.Color('#120f0d'),
      c = new T.Color(),
      farC = new T.Color(m.far[1]);
    const G0 = [];
    for (let i = 0; i < NC; i++) G0.push(gyF(CX(i)));
    if (!base) base = [...G0];
    if (!avg) {
      avg = [];
      for (let i = 0; i < NC; i++) {
        let a = 0,
          n = 0;
        for (let d = -26; d <= 26; d += 2) {
          const j = i + d;
          if (j >= 0 && j < NC) {
            a += G0[j];
            n++;
          }
        }
        avg.push(a / n);
      }
    }
    for (let r = 0; r < NR; r++) {
      const [z, isTop, dy = 0] = ROW[r];
      for (let i = 0; i < NC; i++) {
        const x = CX(i),
          k = (r * NC + i) * 3,
          dug = Math.min(1, Math.max(0, (base[i] - G0[i]) / 14)) * (z > -90 ? 1 : 0),
          black = burnt.reduce((v, [a, q]) => Math.max(v, 1 - Math.hypot((x - a) / (q * 1.15), (z + 5) / (q * 1.3))), 0),
          y = dy < -1000 ? -1500 : heightAt(x, z) + dy + (isTop && z < -60 ? 0 : 0);
        TP[k] = x + (dy < -20 && dy > -1000 ? Math.sin(x * 0.05 + dy) * 3 : 0);
        TP[k + 1] = y;
        TP[k + 2] = z + (dy < -20 ? Math.sin(x * 0.045 + dy * 0.05) * 5 : 0);
        if (isTop) {
          c.copy(top2).lerp(top, n1(x, z));
          if (r >= 11 && r <= 14) c.lerp(lip, r === 12 || r === 13 ? 0.75 : 0.4);
          if (z < -300) c.lerp(farC, sm(-300, -900, z) * 0.55);
          c.lerp(burn, dug * 0.92);
          c.lerp(coal, Math.min(0.78, Math.max(0, black * 1.5)));
        } else {
          const t = dy === -8 ? 0 : dy === -24 ? 0.18 : dy === -60 ? 0.45 : dy === -130 ? 0.75 : 1;
          c.copy(s1).lerp(s2, t);
          if (dy === -8) c.multiplyScalar(0.62);
          else c.multiplyScalar(0.96 + 0.09 * Math.sin(x * 0.05 + dy));
          c.lerp(burn, dug * 0.35);
          if (dy === -8 || dy === -24) c.lerp(coal, Math.min(0.6, Math.max(0, black)));
        }
        TC[k] = c.r;
        TC[k + 1] = c.g;
        TC[k + 2] = c.b;
      }
    }
    tg.attributes.position.needsUpdate = tg.attributes.color.needsUpdate = true;
    tg.computeVertexNormals();
    if (stones) {
      const o = new T.Object3D();
      stoneAt.forEach(([x, d, r, a], i) => {
        o.position.set(x, gyF(x) - d, 65);
        o.rotation.set(a, a * 2, a * 0.7);
        o.scale.set(r * 1.4, r, r * 0.7);
        o.updateMatrix();
        stones.setMatrixAt(i, o.matrix);
      });
      stones.instanceMatrix.needsUpdate = true;
    }
    if (tufts) {
      const o = new T.Object3D();
      tuftAt.forEach(([x, z, s, a], i) => {
        o.position.set(x, gyF(x) - 0.5, z);
        o.rotation.set(0, a, 0);
        o.scale.setScalar(z > -90 && G0 && gyF(x) < G0[Math.max(0, Math.min(NC - 1, Math.round((x - X0) / SX)))] - 5 ? 0 : s); // no grass in a crater
        o.updateMatrix();
        tufts.setMatrixAt(i, o.matrix);
      });
      tufts.instanceMatrix.needsUpdate = true;
    }
  }
  let envT = null,
    pmrem = null;
  const skyTex = (a, b, stars) => {
    const c = document.createElement('canvas');
    c.width = stars ? 512 : 8;
    c.height = 512;
    const x = c.getContext('2d'),
      g = x.createLinearGradient(0, 0, 0, 512);
    g.addColorStop(0, a);
    g.addColorStop(0.72, b);
    g.addColorStop(1, b);
    x.fillStyle = g;
    x.fillRect(0, 0, c.width, 512);
    if (stars)
      for (let i = 0; i < 150; i++) {
        x.fillStyle = `rgba(255,255,255,${rnd(0.3, 1)})`;
        const r = rnd(0.4, 1.5);
        x.beginPath();
        x.arc(rnd(0, 512), rnd(0, 400), r, 0, 7);
        x.fill();
      }
    const t = new T.CanvasTexture(c);
    t.colorSpace = T.SRGBColorSpace;
    return t;
  };
  const glowTex = (() => {
    const c = document.createElement('canvas');
    c.width = c.height = 128;
    const x = c.getContext('2d'),
      g = x.createRadialGradient(64, 64, 0, 64, 64, 64);
    g.addColorStop(0, 'rgba(255,255,255,1)');
    g.addColorStop(0.25, 'rgba(255,255,255,.55)');
    g.addColorStop(1, 'rgba(255,255,255,0)');
    x.fillStyle = g;
    x.fillRect(0, 0, 128, 128);
    return new T.CanvasTexture(c);
  })();
  /* one soft puff of smoke */
  const smokeTex = (() => {
    const n = 128,
      c = document.createElement('canvas');
    c.width = c.height = n;
    const x = c.getContext('2d'),
      im = x.createImageData(n, n),
      f = fbm(4, 5, 77);
    for (let j = 0; j < n; j++)
      for (let i = 0; i < n; i++) {
        const u = i / n - 0.5,
          v = j / n - 0.5,
          d = Math.hypot(u, v) * 2,
          m = f(i / n, j / n),
          p = (j * n + i) * 4,
          l = 150 + m * 130 - v * 70;
        im.data[p] = im.data[p + 1] = im.data[p + 2] = Math.min(255, l);
        im.data[p + 3] = 255 * Math.max(0, Math.min(1, (1 - d) * 2.1 - (1 - m) * 0.95));
      }
    x.putImageData(im, 0, 0);
    const t = new T.CanvasTexture(c);
    t.colorSpace = T.SRGBColorSpace;
    return t;
  })();
  const SKY = [
      ['#49a9e0', '#ffe7ae'],
      ['#4457b0', '#ffa877'],
      ['#2f97e6', '#ffd98c'],
      ['#1f86ea', '#cfeeff'],
      ['#1f93f2', '#d6f5e4'],
      ['#080b2e', '#4a359c'],
    ],
    TOP = ['#6c7540', '#6f6a6c', '#b98c58', '#dfe6ec', '#4d6b30', '#8f9198'],
    SOIL = [
      ['#7d5a3c', '#46301f'],
      ['#625a75', '#2f2a45'],
      ['#b06a3c', '#743a1e'],
      ['#6f8fae', '#34506f'],
      ['#86603f', '#4a321f'],
      ['#7d7f8c', '#41434f'],
    ],
    SUNC = ['#ffe2a8', '#ffb98a', '#fff0c0', '#ffffff', '#fff6cf', '#cfd6ff'];
  MAPS.forEach((m, i) => {
    m.top = TOP[i];
    m.soil = SOIL[i];
  });
  const farM = new T.MeshStandardMaterial({ color: '#a9adb5', vertexColors: true, roughness: 1 });
  farM.onBeforeCompile = q => {
    q.uniforms.rT = rockT;
    q.vertexShader = q.vertexShader
      .replace('#include <common>', '#include <common>\nvarying vec3 vO;varying vec3 vON;')
      .replace('#include <begin_vertex>', '#include <begin_vertex>\nvO=position;vON=normal;');
    q.fragmentShader = q.fragmentShader
      .replace('#include <common>', '#include <common>\nuniform sampler2D rT;varying vec3 vO;varying vec3 vON;' + BUMP)
      .replace(
        '#include <color_fragment>',
        '#include <color_fragment>\nvec3 gw=faces(normalize(vON)),ox=dFdx(vO),oy=dFdy(vO),gR;vec4 a1;surf(rT,vO*.0011,ox*.0011,oy*.0011,gw,a1,gR);float hh=a1.r;diffuseColor.rgb*=.55+hh*.9;',
      )
      .replace('#include <normal_fragment_maps>', '#include <normal_fragment_maps>\nnormal=bumpN(normal,gR*1.4);');
  };
  /* a lump with an uneven skin: crowns of trees, bushes, rocks */
  const lump = (k, n, amp) =>
    memo('lump' + k, () => {
      const g = new T.IcosahedronGeometry(1, n),
        p = g.attributes.position;
      for (let i = 0; i < p.count; i++) {
        const v = V(p.getX(i), p.getY(i), p.getZ(i)),
          f =
            1 +
            amp *
              (Math.sin(v.x * 7 + k) * Math.sin(v.y * 8 + k * 2) * Math.sin(v.z * 7.5) +
                0.6 * Math.sin(v.x * 17 + v.y * 13) * Math.sin(v.z * 19 + k));
        p.setXYZ(i, v.x * f, v.y * f, v.z * f);
      }
      g.computeVertexNormals();
      return g;
    });
  function setup(H, gy, map) {
    gyF = gy;
    Href = H;
    mapI = map;
    seed = (H[300] * 7.3 + H[900]) % 97;
    base = null;
    avg = null;
    tufts = stones = null;
    const m = MAPS[map];
    if (scene.background) scene.background.dispose();
    scene.background = skyTex(...SKY[map], map === 5);
    scene.fog = new T.Fog(SKY[map][1], 2300, 5200);
    if (map === 5) scene.fog = new T.Fog('#3a3278', 2600, 6500);
    hemi.color.set(SKY[map][1]);
    hemi.groundColor.set(m.soil[0]);
    landT.value = tile(['grass', 'rubble', 'sand', 'snow', 'grass', 'rubble'][map]);
    landB.value = [1, 1.2, 0.8, 0.5, 1, 1.2][map];
    rockT.value = tile('rock');
    /* the sky lights everything and is mirrored in metal */
    if (envT) envT.dispose();
    {
      const e = new T.Scene(),
        g = new T.SphereGeometry(50, 32, 24),
        p = g.attributes.position,
        cs = new Float32Array(p.count * 3),
        A = new T.Color(SKY[map][0]),
        B = new T.Color(SKY[map][1]),
        C = new T.Color(m.soil[0]).multiplyScalar(0.6),
        q = new T.Color();
      for (let i = 0; i < p.count; i++) {
        const y = p.getY(i) / 50;
        if (y > 0) q.copy(B).lerp(A, Math.min(1, y * 1.5));
        else q.copy(B).lerp(C, Math.min(1, -y * 5));
        cs.set([q.r, q.g, q.b], i * 3);
      }
      g.setAttribute('color', new T.BufferAttribute(cs, 3));
      const dome = new T.Mesh(g, new T.MeshBasicMaterial({ vertexColors: true, side: T.BackSide })),
        lamp = new T.Mesh(new T.SphereGeometry(6, 16, 12), new T.MeshBasicMaterial({ color: new T.Color(SUNC[map]).multiplyScalar(22) }));
      lamp.position.set(8, 34, 26);
      e.add(dome, lamp);
      pmrem = pmrem || new T.PMREMGenerator(R);
      const rt = pmrem.fromScene(e, 0.02);
      envT = rt;
      scene.environment = rt.texture;
      g.dispose();
    }
    hemi.intensity = map === 5 ? 1.1 : 0.55;
    sun.color.set(SUNC[map]);
    sun.intensity = map === 5 ? 2.6 : 3.4;
    back.color.set(map === 1 ? '#ff9a6b' : '#9cc4ff');
    world.traverse(o => {
      if (o.isMesh && o.userData.own) o.geometry.dispose();
    });
    world.clear();
    clouds = [];
    terrain();
    let rs = (seed * 1000) | 0;
    const rr = (a, b) => {
      rs = (rs * 16807 + 11) % 2147483647;
      return a + (rs / 2147483647) * (b - a);
    };
    /* mountains: two ranges of folded rock, white where it is high enough */
    for (let l = 0; l < 2; l++) {
      const nx = 200,
        nz = 26,
        w = 6400,
        dz = l ? 620 : 900,
        g = new T.PlaneGeometry(w, dz, nx, nz).rotateX(-PI / 2),
        p = g.attributes.position,
        cs = new Float32Array(p.count * 3),
        f1 = fbm(64, 5, (seed * 10) | (0 + l * 31)),
        lim = (l ? 190 : 480) * [0.75, 0.7, 0.8, 1.25, 0.6, 0.7][map],
        rockC = new T.Color(m.far[l]).lerp(new T.Color('#6f6862'), 0.6),
        lowC = new T.Color(m.top).lerp(new T.Color(m.far[l]), 0.5),
        q = new T.Color(),
        snow = map === 3 ? 0.3 : map === 0 ? 0.72 : 9;
      for (let i = 0; i < p.count; i++) {
        const u = p.getX(i) / w + 0.5,
          v = p.getZ(i) / dz + 0.5,
          a1 = f1(u * 0.32 + 0.1, v * 0.05),
          rg = 1 - Math.abs(f1(u * 0.42 + 0.33, v * 0.09 + 0.4) * 2 - 1),
          e = Math.sin(Math.min(1, v * 1.02) * PI) ** 0.8,
          h = map === 2 ? Math.min(0.62, a1 * 1.25) * e + rg * 0.12 * e : (a1 * 0.45 + rg * rg * 0.95 - 0.12) * e;
        p.setY(i, h * lim);
        q.copy(lowC).lerp(rockC, sm(0.16, 0.42, h));
        if (h + rg * 0.12 > snow) q.lerp(new T.Color('#f4f8ff'), sm(snow, snow + 0.12, h + rg * 0.12));
        q.multiplyScalar(0.5 + rg * 0.4);
        cs.set([q.r, q.g, q.b], i * 3);
      }
      g.setAttribute('color', new T.BufferAttribute(cs, 3));
      g.computeVertexNormals();
      const mm = new T.Mesh(g, farM);
      mm.position.set(430, 70, l ? -1080 : -1720);
      mm.userData.own = 1;
      world.add(mm);
    }
    /* things standing behind the battle */
    const D = new T.Group(),
      put = (z0, z1, n, f) => {
        for (let i = 0; i < n; i++) {
          const x = lerp(-1050, W + 1050, (i + rr(0.1, 0.9)) / n),
            z = rr(z0, z1),
            q = grp(D, [x, heightAt(x, z) - 2, z], [0, rr(-0.6, 0.6), 0]);
          f(q, rr(0.8, 1.3), i);
        }
      };
    const rock = (q, s, col) =>
      add(
        q,
        memo('ico', () => new T.IcosahedronGeometry(1, 0)),
        col,
        [0, s * 5, 0],
        [rr(0, 3), rr(0, 3), 0],
        [s * 13, s * 10, s * 11],
      );
    if (map === 4) {
      put(-330, -130, 10, (q, s) => {
        add(q, cyl(4 * s, 6 * s, 34 * s, 10), '#5d4630', [0, 17 * s, 0]);
        for (const [x, y, z, r] of [
          [0, 50, 0, 23],
          [-15, 40, 4, 16],
          [16, 42, 2, 17],
          [3, 66, -2, 16],
        ])
          add(q, lump(1 + (r % 3), 3, 0.3), y > 60 ? '#6f9a3a' : x < 0 ? '#3f6f26' : '#53852f', [x * s, y * s, z * s], [0, 0, 0], r * s);
      });
      put(-160, -75, 3, (q, s, i) => {
        for (let k = 0; k < 3; k++)
          add(q, sph(1, 10, 8), ['#ff5a7a', '#ffd23f', '#ffffff'][(i + k) % 3], [k * 7 - 7, 5, 0], [0, 0, 0], 2.6);
        add(q, lump(2, 3, 0.3), '#4c7a2c', [0, 2, 0], [0, 0, 0], [15 * s, 6, 9]);
      });
      const q = grp(D, [640, heightAt(640, -300), -300]);
      add(q, cyl(17, 26, 95, 12), '#fff3df', [0, 47, 0]);
      add(q, cyl(0, 25, 30, 12), '#e2483a', [0, 108, 0]);
      add(q, box(12, 22, 6, 1), '#7b4a22', [0, 12, 24]);
    }
    if (map === 3)
      put(-360, -130, 12, (q, s) => {
        add(q, cyl(4 * s, 5 * s, 18 * s, 8), '#6b4326', [0, 8 * s, 0]);
        for (let k = 0; k < 3; k++) {
          add(q, cyl(1, (25 - k * 6) * s, 30 * s, 10), '#2c5a46', [0, (28 + k * 20) * s, 0]);
          add(q, cyl(0.5, (17 - k * 4.5) * s, 17 * s, 10), '#ffffff', [0, (35.5 + k * 20) * s, 0]);
        }
      });
    if (map === 2) {
      put(-320, -120, 6, (q, s) => {
        const c = '#4fae52';
        add(q, cap(8 * s, 44 * s), c, [0, 30 * s, 0]);
        add(q, cap(5.5 * s, 15 * s), c, [17 * s, 34 * s, 0]);
        add(q, cap(5.5 * s, 10 * s), c, [10 * s, 26 * s, 0], [0, 0, PI / 2]);
        add(q, cap(5 * s, 12 * s), c, [-16 * s, 42 * s, 0]);
        add(q, cap(5 * s, 9 * s), c, [-9 * s, 35 * s, 0], [0, 0, PI / 2]);
        add(q, sph(1), '#ff6fa3', [0, 62 * s, 0], [0, 0, 0], 5 * s);
      });
      put(-300, -120, 4, (q, s) => rock(q, s, '#d98147'));
    }
    if (map === 5) {
      put(-420, -120, 10, (q, s, i) =>
        i % 3
          ? rock(q, s, '#9a9dbd')
          : (add(q, tor(26 * s, 7 * s), '#b9bcd6', [0, 2, 0], [PI / 2, 0, 0]), add(q, cyl(24 * s, 24 * s, 2, 20), '#6e7196', [0, 1, 0])),
      );
      const q = grp(D, [150, heightAt(150, -260), -260], [0, 0, 0.06]);
      add(q, cap(18, 60), '#f4f6ff', [0, 60, 0]);
      add(
        q,
        memo('rk', () => new T.ConeGeometry(18, 34, 18)),
        '#ff4b3a',
        [0, 118, 0],
      );
      add(q, sph(8), '#4fc6ff', [0, 78, 13]);
      for (let k = 0; k < 3; k++)
        add(q, box(5, 34, 26, 1.5), '#ff4b3a', [Math.sin(k * 2.1) * 20, 18, Math.cos(k * 2.1) * 20], [0, k * 2.1, 0]);
    }
    if (map === 0) {
      put(-330, -130, 7, (q, s, i) => {
        if (i % 3 === 0) {
          for (let k = 0; k < 9; k++)
            add(
              q,
              cap(5, 14),
              k % 2 ? '#9a8a63' : '#877750',
              [((k % 4) - 1.5) * 18 + (k > 3 ? 9 : 0) - (k > 7 ? 0 : 0), 5 + (k > 7 ? 20 : k > 3 ? 10 : 0), 0],
              [0, 0, PI / 2],
            );
        } else {
          add(q, cyl(3 * s, 7 * s, 62 * s, 8), '#5a4030', [0, 30 * s, 0], [0, 0, rr(-0.15, 0.15)]);
          add(q, cyl(1.5 * s, 3 * s, 30 * s, 7), '#5a4030', [11 * s, 48 * s, 0], [0, 0, -0.8]);
          add(q, cyl(1.5 * s, 3 * s, 26 * s, 7), '#5a4030', [-9 * s, 38 * s, 0], [0, 0, 0.9]);
        }
      });
      put(-130, -80, 3, q => {
        for (const r of [-0.7, 0.7]) add(q, box(4, 34, 4, 1), '#7a4a26', [0, 10, 0], [0, 0, r]);
        add(q, tor(9, 0.7), '#8f98a5', [14, 9, 0], [0, 1.2, 0]);
        add(q, tor(9, 0.7), '#8f98a5', [-14, 9, 0], [0, 1.2, 0]);
      });
      const q = grp(D, [600, heightAt(600, -240), -240]);
      add(q, box(70, 46, 50, 4), '#a08a63', [0, 20, 0]);
      add(q, box(80, 9, 58, 3), '#7d6a48', [0, 46, 0]);
      add(q, box(40, 8, 4, 1), '#1d1a16', [0, 30, 25]);
      add(q, cap(1.2, 46), '#dfe5ec', [24, 70, 0]);
      add(q, box(28, 17, 1.5, 0.5), '#e2483a', [39, 84, 0]);
    }
    if (map === 1)
      put(-420, -150, 9, (q, s, i) => {
        const w = rr(44, 70),
          h = rr(70, 190),
          c = ['#b98a9b', '#8f86ad', '#c79f8d'][i % 3];
        add(q, box(w, h, w * 0.8, 2), c, [0, h / 2, 0]);
        add(q, box(w * 0.45, h * 0.22, w * 0.7, 2), c, [-w * 0.24, h * 1.08, 0], [0, 0, 0.08]);
        add(q, box(w * 0.25, h * 0.12, w * 0.6, 2), c, [w * 0.3, h * 1.03, 0], [0, 0, -0.12]);
        for (let a = 0; a < 3; a++)
          for (let b = 0; b < Math.floor(h / 26); b++)
            if (rr(0, 1) > 0.15)
              add(q, box(w * 0.17, 13, 3, 0.6), rr(0, 1) > 0.72 ? '#ffd98a' : '#3a3654', [(a - 1) * w * 0.29, 16 + b * 25, w * 0.4]);
        for (let k = 0; k < 3; k++)
          add(
            q,
            box(rr(8, 16), rr(6, 12), 12, 1.5),
            '#7d7690',
            [rr(-w * 0.7, w * 0.7), 4, w * 0.5 + rr(2, 14)],
            [0, rr(0, 2), rr(-0.4, 0.4)],
          );
      });
    const dm = bake(D);
    dm.userData.own = 1;
    world.add(dm);
    /* pebbles, grass, snow lumps along the edge */
    const kind =
      map === 4 || map === 0
        ? () => {
            const q = new T.Group();
            for (let k = 0; k < 9; k++) {
              const a = k * 2.4,
                d = 1.2 + (k % 3) * 1.6;
              add(
                q,
                memo('gr', () => new T.ConeGeometry(0.55, 1, 4)),
                ['#5d8a2e', '#7ba53c', '#46701f', '#93a94e'][k % 4],
                [Math.cos(a) * d, 5, Math.sin(a) * d],
                [Math.sin(a) * 0.35, 0, -Math.cos(a) * 0.35],
                [1, 9 + (k % 4) * 2.5, 1],
              );
            }
            return q;
          }
        : () => {
            const q = new T.Group();
            add(
              q,
              memo('ico', () => new T.IcosahedronGeometry(1, 0)),
              map === 3 ? '#ffffff' : m.soil[0],
              [0, 1.5, 0],
              [0.4, 0.6, 0],
              [5, 3.5, 4],
            );
            add(
              q,
              memo('ico', () => new T.IcosahedronGeometry(1, 0)),
              map === 3 ? '#e6f2ff' : m.top,
              [6, 1, 1],
              [1, 0.6, 0],
              [2.6, 2, 2.6],
            );
            return q;
          };
    const kg = bake(kind(), map !== 4 && map !== 0);
    const n = map === 4 ? 520 : map === 0 ? 300 : 60;
    tufts = new T.InstancedMesh(kg.geometry, kg.material, n);
    tufts.castShadow = map !== 4 && map !== 0;
    tufts.receiveShadow = true;
    tufts.frustumCulled = false;
    tufts.userData.own = 1;
    tuftAt = [];
    for (let i = 0; i < n; i++) tuftAt.push([rr(-900, W + 900), rr(0, 1) < 0.6 ? rr(26, 62) : rr(-130, -32), rr(0.5, 1.25), rr(0, 6)]);
    world.add(tufts);
    /* sun, planet, clouds */
    const sp = new T.Sprite(
      new T.SpriteMaterial({
        map: glowTex,
        color: SUNC[map],
        transparent: true,
        depthWrite: false,
        fog: false,
        blending: T.AdditiveBlending,
        opacity: map === 5 ? 0.35 : 0.9,
      }),
    );
    sp.position.set(map === 5 ? 120 : 800, 1500, -2200);
    sp.scale.setScalar(1500);
    world.add(sp);
    if (map === 5) {
      const e = grp(world, [120, 1250, -1900]);
      add(e, sph(150, 36, 26), mat('#2f8ff0', { e: '#0c3a80', ei: 0.5, rim: 1 }));
      for (const [x, y, s] of [
        [-50, 50, 70],
        [40, -20, 80],
        [-20, -80, 50],
        [80, 70, 45],
      ]) {
        const v = V(x, y, 120).normalize().multiplyScalar(124);
        add(e, sph(1), mat('#55c95a', { e: '#12501a', ei: 0.4 }), v.toArray(), [0, 0, 0], [s, s * 0.7, 45]);
      }
    } else
      for (let i = 0; i < 7; i++) {
        const cg = new T.Group();
        for (let k = 0; k < 9; k++) {
          const o = new T.Sprite(
            new T.SpriteMaterial({
              map: smokeTex,
              color: new T.Color(SKY[map][1]).lerp(new T.Color('#ffffff'), 0.7 + (k % 3) * 0.12),
              transparent: true,
              depthWrite: false,
              fog: false,
              opacity: 0.62,
              rotation: rr(0, 6),
            }),
          );
          o.position.set((k - 4) * rr(26, 44), rr(-14, 26) - Math.abs(k - 4) * 5, k);
          o.scale.setScalar(rr(110, 210) - Math.abs(k - 4) * 14);
          cg.add(o);
        }
        cg.position.set(-1000 + i * 440, rr(560, 1350), rr(-900, -420));
        cg.scale.setScalar(rr(0.9, 1.7));
        world.add(cg);
        clouds.push(cg);
      }
    stones = new T.InstancedMesh(
      memo('ico', () => new T.IcosahedronGeometry(1, 0)),
      rim(new T.MeshStandardMaterial({ color: '#fff', roughness: 0.8, flatShading: true }), 0.3),
      80,
    );
    stones.frustumCulled = false;
    stoneAt = [];
    const sc1 = new T.Color(m.soil[0]),
      sc2 = new T.Color(m.soil[1]);
    for (let i = 0; i < 80; i++) {
      stoneAt.push([rr(-900, W + 900), rr(24, 420), rr(3, 12), rr(0, 6)]);
      stones.setColorAt(i, sc1.clone().lerp(sc2, rr(-0.3, 0.9)).lerp(new T.Color('#fff'), rr(0.02, 0.22)));
    }
    world.add(stones);
    terrain();
    if (cov) cov.key = '';
  }

  /* ================= moving things ================= */
  const tanks = [];
  let crew = ''; /* one tank model per player, rebuilt when the players or their colours change */
  const muster = S => {
    const key = S.T.map(t => t.col).join();
    if (key === crew) return;
    crew = key;
    tanks.forEach(t => scene.remove(t.g));
    tanks.length = 0;
    S.T.forEach(t => {
      const m = makeTank(t.col);
      tanks.push(m);
      scene.add(m.g);
    });
  };
  const cov = grp(scene);
  cov.key = '';
  const plates = [];
  const covers = S => {
    const key = S.map + '|' + S.B.map(b => [b.x | 0, b.k, b.hp > 0 ? Math.ceil((b.hp / b.m) * 3) : 0]).join();
    if (key !== cov.key || cov.H !== Href) {
      cov.children.forEach(o => o.geometry.dispose());
      cov.clear();
      cov.key = key;
      cov.H = Href;
      S.B.forEach(b => {
        if (b.hp <= 0) {
          cov.add(new T.Mesh(new T.BufferGeometry()));
          return;
        }
        const q = new T.Group(),
          f = Math.ceil((b.hp / b.m) * 3),
          two2 = S.map === 1 || S.map === 5;
        if (b.k === 'sand') {
          const rows = Math.max(2, Math.round(b.h / 9));
          for (let r = 0; r < rows; r++)
            for (const z of [-24, 0, 24]) {
              const n = Math.max(1, 3 - r);
              for (let k = 0; k < n; k++) {
                if (f < 3 && r === rows - 1 && (k + z) % 2) continue;
                if (f < 2 && r === rows - 2 && z) continue;
                add(
                  q,
                  sph(1, 14, 10),
                  (r + k + z / 24) % 2 ? '#a08f68' : '#8a7a57',
                  [(k - (n - 1) / 2) * (b.w / 2.3), 4.5 + r * 9, z + (r % 2 ? 9 : 0)],
                  [0, 0.1 * k, 0],
                  [b.w / 3.3, 5.6, 13.5],
                );
              }
            }
        } else {
          const rows = Math.round(b.h / 9.5);
          for (let r = 0; r < rows; r++)
            for (let k = -2; k <= 2; k++) {
              if (f < 3 && r >= rows - 1 && k % 2) continue;
              if (f < 2 && r >= rows - 3 && k !== 0) continue;
              if (r === rows - 1 && Math.abs(k) === 2) continue;
              add(
                q,
                box(b.w + 3 + ((r + k) % 2), 8.6, 14.5, 1.3),
                two2 ? ['#b9bccb', '#a1a5b8', '#cdd0dc'][(r * 3 + k + 9) % 3] : ['#8c4f3c', '#7a4233', '#9c6250'][(r * 3 + k + 9) % 3],
                [0, 4.3 + r * 9.5, k * 15 + (r % 2 ? 7 : 0) - 3],
              );
            }
        }
        cov.add(bake(q));
      });
    }
    S.B.forEach((b, i) => {
      const o = cov.children[i];
      o.position.set(b.x, gyF(b.x) - 2, 0);
    });
  };
  /* targets of the practice ground */
  const markPool = new Map();
  function markMesh(k) {
    const g = new T.Group(),
      RED = ['#e8332a', { r: 0.35, rim: 0.5 }],
      WH = ['#fffdf5', { r: 0.4 }],
      WOOD = ['#9a6a3a', { r: 0.8 }],
      DK = ['#2a2f3a', { r: 0.5 }],
      GO = ['#ffc928', { r: 0.2, m: 0.3, e: '#a86a00', ei: 0.35 }],
      disc = (r, z, m) => add(g, cyl(r, r, 4, 32), m, [0, 0, z], [PI / 2, 0, 0]);
    if (k === 'board') {
      for (const x of [-13, 13]) add(g, box(4, 46, 4, 0.8), WOOD, [x, -20, -6], [0, 0, x > 0 ? 0.2 : -0.2]);
      disc(27, 0, WH);
      disc(22, 1.4, RED);
      disc(16, 2.8, WH);
      disc(10.5, 4.2, RED);
      disc(4.5, 5.6, GO);
    }
    if (k === 'barrel') {
      add(g, cyl(16, 16, 40, 24), RED);
      for (const y of [-13, 0, 13]) add(g, tor(16.3, 1.5), DK, [0, y, 0], [PI / 2, 0, 0]);
      add(g, cyl(14, 14, 2, 24), DK, [0, 20, 0]);
      add(g, star(7, 1.5), GO, [0, 6.5, 17]);
    }
    if (k === 'cart') {
      add(g, box(50, 9, 30, 2), WOOD, [0, -12, 0]);
      add(g, box(4, 22, 30, 1), WOOD, [-24, -1, 0]);
      disc(19, 2, WH);
      disc(13, 3.4, ['#2b7de0', { r: 0.35, rim: 0.5 }]);
      disc(6, 4.8, GO);
      g.userData.roll = [];
      for (const x of [-16, 16])
        for (const z of [-15, 15]) {
          const w = grp(g, [x, -18, z]);
          add(w, cyl(9, 9, 4, 18), DK, [0, 0, 0], [PI / 2, 0, 0]);
          add(w, box(13, 2.4, 5, 0.4), GO);
          add(w, box(2.4, 13, 5, 0.4), GO);
          g.userData.roll.push(w);
        }
    }
    if (k === 'balloon') {
      add(g, sph(1, 28, 20), ['#ff3f6e', { r: 0.15, rim: 0.7 }], [0, 2, 0], [0, 0, 0], [24, 28, 24]);
      add(g, sph(1, 28, 6), ['#ffd23f', { r: 0.2, rim: 0.5 }], [0, 2, 0], [0, 0, 0], [24.6, 9, 24.6]);
      for (const x of [-7, 7]) add(g, cyl(0.6, 0.6, 20, 6), WOOD, [x, -32, 0]);
      add(g, box(18, 11, 14, 2), WOOD, [0, -45, 0]);
    }
    if (k === 'drone') {
      add(g, sph(1, 24, 16), ['#59d0ff', { r: 0.1, rim: 0.8 }], [0, 7, 0], [0, 0, 0], [12, 12, 12]);
      add(g, sph(1, 32, 16), ['#c9d3e2', { r: 0.25, m: 0.5, rim: 0.5 }], [0, 0, 0], [0, 0, 0], [31, 8.5, 26]);
      g.userData.spin = grp(g, [0, -3, 0]);
      for (let i = 0; i < 8; i++)
        add(g.userData.spin, sph(3), i % 2 ? RED : GO, [Math.cos((i * PI) / 4) * 25, 0, Math.sin((i * PI) / 4) * 22]);
    }
    if (k === 'star') {
      const s = (g.userData.spin = grp(g));
      add(s, star(24, 7), GO);
    }
    return g;
  }
  function plateMesh(w) {
    const g = new T.Group(),
      FR = ['#3f454a', { r: 0.5, m: 0.7, w: 0.9 }],
      PL = ['#6b726c', { r: 0.55, m: 0.55, w: 1, camo: 0.35 }],
      YE = ['#c79a24', { r: 0.6, w: 0.95 }],
      BK = ['#1d1e1f', { r: 0.8, w: 0.6 }];
    /* a steel lifting platform: girders, riveted plates, a worn warning stripe and four rotors */
    for (const z of [-20, 20]) for (const y of [-9, 9]) add(g, box(w, 3.6, 4, 0.5), FR, [0, y, z]);
    const n = Math.max(2, Math.round(w / 30));
    for (let q = 0; q < n; q++) {
      const x = -w / 2 + (w * (q + 0.5)) / n;
      add(g, box(w / n - 1.6, 15.5, 36, 0.8), PL, [x, 0, 0]);
      for (const [a, b] of [
        [-1, -1],
        [1, -1],
        [-1, 1],
        [1, 1],
      ])
        add(g, sph(0.9, 8, 6), FR, [x + a * (w / n / 2 - 4), b * 5, 18.4]);
    }
    for (let q = 0; q <= n; q++) add(g, box(2.6, 17, 42, 0.4), FR, [-w / 2 + (w * q) / n, 0, 0]);
    for (let x = -w / 2 + 4, q = 0; x < w / 2 - 2; x += 8, q++) add(g, box(7.6, 3.4, 1, 0.2), q % 2 ? YE : BK, [x, -9, 22.4], [0, 0, 0]);
    add(g, box(w - 6, 1.4, 44, 0.4), FR, [0, 11.4, 0]);
    const pr = [];
    for (const x of [-1, 1]) {
      add(g, cyl(4.6, 6.4, 11, 18), FR, [x * (w / 2 - 20), 16, 0]);
      add(g, cyl(2, 2, 6, 12), STEEL, [x * (w / 2 - 20), 24, 0]);
      add(g, sph(1.5, 10, 8), ['#ff3a2a', { e: '#ff2a18', ei: 1.2 }], [x * (w / 2 - 3), 13.6, 18]);
      const p = grp(g, [x * (w / 2 - 20), 26.5, 0]);
      add(p, sph(2.8), FR, [0, 0, 0], [0, 0, 0], [1, 0.6, 1]);
      for (let q = 0; q < 4; q++)
        add(p, box(24, 0.8, 4, 0.3), BK, [Math.cos(q * 1.571) * 13, 0, Math.sin(q * 1.571) * 13], [0.2, -q * 1.571, 0]);
      const m = new T.Mesh(
        new T.CircleGeometry(25, 32),
        new T.MeshBasicMaterial({ color: '#20242a', transparent: true, opacity: 0.13, depthWrite: false, side: T.DoubleSide }),
      );
      m.rotation.x = -PI / 2;
      p.add(m);
      pr.push(p);
    }
    g.userData.pr = pr;
    return g;
  }
  const plane = jetPlane();
  plane.scale.setScalar(34);
  plane.visible = false;
  scene.add(plane);
  const NP = 360,
    chunks = new T.InstancedMesh(new T.IcosahedronGeometry(1.15, 0), mat('#ffffff', { r: 0.95 }), NP);
  chunks.frustumCulled = false;
  chunks.count = 0;
  chunks.setColorAt(0, new T.Color());
  chunks.castShadow = true;
  scene.add(chunks);
  const FX = makeFx(T, scene, { noise: fbm }),
    burnt = []; // where the ground is black from explosions
  const ringPool = [...Array(8)].map(() => {
      const m = new T.Mesh(
        new T.TorusGeometry(1, 0.07, 8, 40),
        new T.MeshBasicMaterial({ color: '#fff3c9', transparent: true, depthWrite: false, toneMapped: false }),
      );
      m.visible = false;
      scene.add(m);
      return m;
    }),
    glows = [...Array(10)].map(() => {
      const s = new T.Sprite(
        new T.SpriteMaterial({ map: glowTex, transparent: true, depthWrite: false, blending: T.AdditiveBlending, color: '#ffb347' }),
      );
      s.visible = false;
      scene.add(s);
      return s;
    });
  const beams = [...Array(8)].map(() => {
    const g = grp(scene);
    const a = new T.Mesh(cyl(1, 1, 1, 14), new T.MeshBasicMaterial({ color: '#fff', toneMapped: false })),
      b = new T.Mesh(
        cyl(1, 1, 1, 14),
        new T.MeshBasicMaterial({ transparent: true, opacity: 0.42, depthWrite: false, blending: T.AdditiveBlending }),
      );
    g.add(a, b);
    g.visible = false;
    return g;
  });
  const shellPool = GUNS.map(() => []),
    o3 = new T.Object3D(),
    col = new T.Color();
  /* ================= bases: one behind each tank, different on every battlefield, each with its own air defence gun ================= */
  const FLAG = ['#1fb5a4', '#e2532c', '#8a62e8', '#eebd22'];
  function makeBase(map, i) {
    const g = new T.Group(),
      still = grp(g),
      gun = grp(g, [0, 46, 0]),
      a = (q, geo, m, p, r, s) => add(q, geo, m, p, r, s),
      F = [FLAG[i], { r: 0.4, rim: 0.7 }],
      W2 = ['#a9763f', { r: 0.75 }],
      W3 = ['#7c5229', { r: 0.8 }];
    let tube = grp(gun),
      spin = grp(tube);
    const flag = (x, y) => {
      a(still, cap(0.8, 26), STEEL, [x, y + 13, -12]);
      a(still, box(17, 10, 1, 0.3), F, [x - 9, y + 21, -12]);
      a(still, star(3.4, 0.6), GOLD, [x - 9, y + 21, -11]);
    };
    if (map === 0) {
      const C = ['#b3a78c', { r: 0.8 }],
        D = ['#8f8469', { r: 0.8 }];
      a(still, cyl(27, 34, 24, 10), C, [0, 12, -6]);
      a(still, cyl(30, 30, 5, 10), D, [0, 25, -6]);
      a(still, box(30, 6, 6, 1), ['#1d1a16'], [0, 15, 24]);
      a(still, cyl(11, 14, 12, 16), D, [0, 33, -2]);
      for (let k = 0; k < 7; k++)
        a(still, sph(1, 12, 9), k % 2 ? '#d9b574' : '#c49a58', [(k - 3) * 10, 4 + (k % 2) * 4, 29], [0, 0, 0], [7.5, 4.8, 5.5]);
      flag(-22, 24);
      a(gun, sph(9), ['#5f7350'], [0, 0, 0]);
      a(gun, box(16, 13, 4, 1.2), ['#748a62'], [3, 2, 9]);
      a(gun, box(16, 13, 4, 1.2), ['#748a62'], [3, 2, -9]);
      for (const z of [-4, 4]) {
        a(tube, cyl(2.2, 2.8, 34, 16), ['#4b5a40', { r: 0.35, m: 0.3 }], [22, 0, z], [0, 0, PI / 2]);
        a(tube, cyl(3.4, 3.4, 6, 16), DARK, [39, 0, z], [0, 0, PI / 2]);
      }
    }
    if (map === 1) {
      const C = ['#a78796', { r: 0.85 }],
        D = ['#7d6d88', { r: 0.85 }];
      a(still, box(56, 30, 36, 2), C, [0, 15, -6]);
      a(still, box(62, 5, 42, 1.5), D, [0, 32, -6]);
      for (let k = 0; k < 3; k++)
        for (let q = 0; q < 2; q++) a(still, box(8, 8, 2, 0.5), (k + q) % 2 ? '#ffd98a' : '#332e48', [-17 + k * 17, 9 + q * 12, 13]);
      for (const [x, h] of [
        [-25, 12],
        [-14, 6],
        [25, 9],
      ])
        a(still, box(9, h, 7, 1), C, [x, 34 + h / 2, -20]);
      a(still, box(13, 7, 9, 1), D, [31, 4, 14], [0, 0.5, 0.4]);
      a(still, cyl(9, 12, 9, 14), ['#59606d', { r: 0.4, m: 0.3 }], [0, 38, -2]);
      flag(-24, 34);
      a(gun, box(17, 15, 17, 3), ['#7b8494', { r: 0.35, m: 0.3 }], [0, 0, 0]);
      a(gun, box(6, 15, 24, 1.5), F, [7, 0, 0]);
      for (const z of [-6, 6]) {
        a(tube, cyl(3, 3.4, 30, 16), ['#4a5160', { r: 0.3, m: 0.4 }], [22, 0, z], [0, 0, PI / 2]);
        a(tube, cyl(4.2, 4.2, 8, 16), GOLD, [33, 0, z], [0, 0, PI / 2]);
      }
    }
    if (map === 2) {
      for (let k = 0; k < 9; k++) {
        const x = -32 + k * 8;
        a(still, cyl(4.2, 4.4, 29, 10), k % 2 ? W2 : W3, [x, 14, 18]);
        a(still, cyl(0.3, 4.2, 7, 10), k % 2 ? W2 : W3, [x, 32, 18]);
      }
      a(still, box(62, 5, 36, 1.2), W3, [0, 30, -4]);
      for (const x of [-26, 26]) for (const z of [-18, 8]) a(still, cyl(3, 3.4, 32, 8), W3, [x, 15, z]);
      a(still, box(26, 10, 2, 0.5), ['#e9c58a'], [0, 19, 24]);
      a(still, star(4.5, 1), GOLD, [0, 19, 26]);
      const wh = grp(still, [-31, 10, 26], [0, 0.35, 0]);
      a(wh, tor(9, 1.5), W3);
      for (let k = 0; k < 4; k++) a(wh, box(17, 1.7, 1.5, 0.3), W3, [0, 0, 0], [0, 0, (k * PI) / 4]);
      a(still, cyl(9, 9, 13, 14), W2, [23, 38, -13]);
      a(still, tor(9, 1), STEEL, [23, 41, -13], [PI / 2, 0, 0]);
      flag(-24, 32);
      a(gun, box(11, 14, 15, 2), W3, [-2, -3, 0]);
      a(tube, cyl(8, 8, 11, 20), GOLD, [4, 0, 0], [0, 0, PI / 2]);
      for (let k = 0; k < 6; k++)
        a(spin, cyl(1.7, 1.7, 32, 10), STEEL, [21, Math.cos((k * PI) / 3) * 4.6, Math.sin((k * PI) / 3) * 4.6], [0, 0, PI / 2]);
      a(spin, cyl(7, 7, 3, 20), GOLD, [33, 0, 0], [0, 0, PI / 2]);
    }
    if (map === 3) {
      const I = ['#a8dcff', { r: 0.12, rim: 1, e: '#1a6db0', ei: 0.18 }],
        N = ['#ffffff', { r: 0.8 }];
      for (let r = 0; r < 3; r++)
        for (let k = 0; k < 5 - r; k++)
          a(still, box(13.5, 10, 30 - r * 4, 2), (k + r) % 2 ? I : ['#c9ebff', { r: 0.15, rim: 1 }], [
            (k - (4 - r) / 2) * 14,
            5 + r * 10,
            -3,
          ]);
      a(still, sph(1, 18, 12), N, [0, 31, -5], [0, 0, 0], [25, 6, 17]);
      a(still, sph(1, 14, 10), N, [-32, 3, 10], [0, 0, 0], [14, 8, 12]);
      a(still, sph(1, 14, 10), N, [33, 3, 8], [0, 0, 0], [12, 7, 11]);
      for (let k = 0; k < 6; k++)
        a(
          still,
          memo('icl', () => new T.ConeGeometry(1.8, 9, 8)),
          I,
          [-20 + k * 8, 24, 14],
          [PI, 0, 0],
        );
      for (const [x, s] of [
        [-30, 1],
        [31, 0.8],
      ])
        a(
          still,
          memo('gem', () => new T.OctahedronGeometry(0.8)),
          ['#6cc6ff', { r: 0.05, rim: 1, e: '#1a7fd0', ei: 0.4, f: 1 }],
          [x, 16 * s, -14],
          [0, 0.4, 0.15],
          [9 * s, 26 * s, 9 * s],
        );
      flag(-19, 30);
      a(gun, sph(10), ['#dff3ff', { r: 0.2, rim: 1 }]);
      a(tube, cyl(6.5, 5, 28, 20), ['#7cc9ff', { r: 0.1, rim: 1, e: '#1a7fd0', ei: 0.25 }], [18, 0, 0], [0, 0, PI / 2]);
      a(tube, tor(6.5, 1.7), N, [32, 0, 0], [0, PI / 2, 0]);
      a(tube, tor(5.6, 1.5), STEEL, [12, 0, 0], [0, PI / 2, 0]);
      a(tube, sph(4.5), ['#ffffff', { e: '#bfe6ff', ei: 0.5 }], [31, 0, 0]);
    }
    if (map === 4) {
      const Rd = ['#d8432f', { r: 0.6 }],
        Wh = ['#fff6e4', { r: 0.7 }];
      a(still, box(50, 28, 34, 1.5), Rd, [0, 14, -7]);
      const roof = new T.Shape();
      roof.moveTo(-31, 0);
      roof.lineTo(0, 15);
      roof.lineTo(31, 0);
      roof.closePath();
      a(
        still,
        memo('roof', () => ext(roof, 40, 1.5)),
        ['#8c5a35', { r: 0.7 }],
        [0, 28, -7],
      );
      a(still, box(20, 20, 2, 0.6), Wh, [0, 10, 11]);
      for (const s of [-1, 1]) a(still, box(25, 2.6, 2.6, 0.5), Rd, [0, 10, 12], [0, 0, s * 0.78]);
      a(still, cyl(8, 8, 13, 18), ['#f0c64a', { r: 0.9 }], [-30, 8, 13], [PI / 2, 0, 0.3]);
      a(still, cyl(7, 7, 12, 18), ['#f0c64a', { r: 0.9 }], [32, 7, 14], [PI / 2, 0, -0.4]);
      a(still, cyl(6, 8, 8, 12), W3, [0, 41, -3]);
      flag(-21, 27);
      a(gun, box(9, 9, 9, 1.5), W3);
      a(tube, box(38, 4.5, 5, 1), W2, [14, 0, 0]);
      const bow = s => {
        a(tube, cap(1.9, 18), W3, [26, s * 9, 0], [0, 0, s * 0.45]);
        a(tube, cyl(0.5, 0.5, 25, 6), ['#fff6e4'], [16.5, s * 8.5, 0], [0, 0, s * 0.95]);
      };
      bow(1);
      bow(-1);
      a(tube, cyl(1.3, 1.3, 34, 8), ['#c79a5b'], [17, 3.6, 0], [0, 0, PI / 2]);
      a(
        tube,
        memo('tip', () => new T.ConeGeometry(3, 9, 10)),
        STEEL,
        [38, 3.6, 0],
        [0, 0, -PI / 2],
      );
    }
    if (map === 5) {
      /* the laser gun: an armoured turret with a lens in a long housing, cooling fins, cables and a small radar */
      const Gr = ['#7b8276', { r: 0.6, m: 0.35, w: 0.85, camo: 0.3 }],
        Dk = ['#3b4040', { r: 0.55, m: 0.5, w: 0.8 }],
        Gl = ['#7fdcf5', { r: 0.05, e: '#0a8fb8', ei: 0.9, w: 0 }];
      if (map !== 5) {
        a(gun, cyl(9, 11, 9, 20), Dk, [0, -9, 0]);
        a(gun, cyl(11.5, 11.5, 2, 24), Gr, [0, -4.4, 0]);
        for (const z of [-7.6, 7.6]) {
          a(gun, box(13, 15, 3.4, 1.2), Gr, [0, 1, z]);
          a(gun, cyl(3, 3, 1.4, 16), Dk, [0, 1.6, z * 1.26], [PI / 2, 0, 0]);
        }
        a(tube, box(27, 9.5, 10, 1.4), Gr, [6, 0.6, 0]);
        for (let q = 0; q < 6; q++) a(tube, box(1, 10.8, 11, 0.2), Dk, [-5 + q * 2.4, 0.6, 0]);
        a(tube, cyl(4.2, 4.6, 11, 24), Dk, [24, 0, 0], [0, 0, PI / 2]);
        a(tube, cyl(5, 5, 2.6, 24), Gr, [30, 0, 0], [0, 0, PI / 2]);
        a(tube, cyl(5.2, 4.7, 5, 24), Dk, [35, 0, 0], [0, 0, PI / 2]);
        a(tube, sph(3.7, 20, 14), Gl, [37, 0, 0], [0, 0, 0], [0.35, 1, 1]);
        a(tube, box(9, 3.4, 3.4, 0.6), Dk, [13, 7, 0]);
        a(tube, cyl(1.3, 1.3, 1, 14), Gl, [18, 7, 0], [0, 0, PI / 2]);
        a(gun, cap(0.8, 13), Dk, [-9, 6, -6]);
        a(gun, box(2, 7, 13, 0.6), Gr, [-9, 15, -6], [0, 0.6, 0.25]);
        for (const z of [-3, 3]) a(gun, tor(6, 0.7, PI), ['#1c1c1c', { r: 0.9 }], [-9, -1, z], [0, 0, PI / 2]);
      }
    }
    g.updateMatrixWorld(true);
    g.remove(still);
    const b = bake(still);
    g.add(b);
    g.scale.setScalar(1.8);
    return { g, b, gun, tube, spin, rec: 0, dead: false };
  }
  const bases = [];
  let baseMap = '';
  const flakG = [
      () => {
        const q = new T.Group();
        add(q, sph(1), ['#2b2d38', { r: 0.3 }], [0, 0, 0], [0, 0, 0], [1.5, 0.9, 0.9]);
        add(q, tor(0.85, 0.2), ['#ff7a1a', { e: '#ff5a00', ei: 0.8 }], [-0.4, 0, 0], [0, PI / 2, 0]);
        return q;
      },
      () => {
        const q = new T.Group();
        add(q, cap(0.6, 1.8), GOLD, [0, 0, 0], [0, 0, PI / 2]);
        return q;
      },
      () => {
        const q = new T.Group();
        add(q, cap(0.6, 1.8), ['#ffd23f', { e: '#ff9a00', ei: 0.8 }], [0, 0, 0], [0, 0, PI / 2]);
        return q;
      },
      () => {
        const q = new T.Group();
        add(q, sph(1), ['#ffffff', { r: 0.5, e: '#bfe6ff', ei: 0.45 }]);
        for (let k = 0; k < 5; k++)
          add(
            q,
            memo('gem', () => new T.OctahedronGeometry(0.8)),
            ['#7fd0ff', { r: 0.05, rim: 1, e: '#1a7fd0', ei: 0.5, f: 1 }],
            [Math.cos(k * 1.256) * 0.8, Math.sin(k * 1.256) * 0.8, 0.2],
            [0, 0, k],
            0.6,
          );
        return q;
      },
      () => {
        const q = new T.Group();
        add(q, cap(0.22, 4), ['#c79a5b'], [0, 0, 0], [0, 0, PI / 2]);
        add(
          q,
          memo('tip', () => new T.ConeGeometry(3, 9, 10)),
          STEEL,
          [2.6, 0, 0],
          [0, 0, -PI / 2],
          0.18,
        );
        return q;
      },
      () => new T.Group(),
    ],
    flakPool = [];
  const zap = (() => {
    const g = grp(scene);
    g.add(
      new T.Mesh(cyl(1, 1, 1, 14), new T.MeshBasicMaterial({ color: '#ffffff', toneMapped: false })),
      new T.Mesh(
        cyl(1, 1, 1, 14),
        new T.MeshBasicMaterial({ color: '#38e8ff', transparent: true, opacity: 0.5, depthWrite: false, blending: T.AdditiveBlending }),
      ),
    );
    g.visible = false;
    return g;
  })();
  function windLine(arc, rise) {
    const n = 30,
      P = [],
      I = [];
    for (let i = 0; i <= n; i++) {
      const u = i / n,
        a = u * arc,
        e = Math.pow(Math.sin(u * PI), 0.7),
        y = ((u - 0.5) * rise) / 2;
      P.push(Math.cos(a), y + e, Math.sin(a), Math.cos(a), y - e, Math.sin(a));
      if (i < n) {
        const q = i * 2;
        I.push(q, q + 1, q + 2, q + 1, q + 3, q + 2);
      }
    }
    const g = new T.BufferGeometry();
    g.setAttribute('position', new T.Float32BufferAttribute(P, 3));
    g.setIndex(I);
    return g;
  }
  const netPool = [],
    GUST = ['#f3e3b8', '#f0d3d6', '#ffe6bf', '#a9cbe6', '#e6f4fc', '#d9cfff'];
  /* wind drawn as lines: ribbons pointed at both ends; curl = the line rolls up at its tip, wave = a long soft S */
  const ribbon = (f, th) => {
    const n = 44,
      P = [],
      I = [];
    for (let i = 0; i <= n; i++) {
      const u = i / n,
        [x, y] = f(u),
        [a, b] = f(Math.min(1, u + 0.01)),
        [c, d] = f(Math.max(0, u - 0.01)),
        l = Math.hypot(a - c, b - d) || 1,
        e = th * Math.pow(Math.sin(Math.min(1, u * 0.97 + 0.015) * PI), 0.6),
        X = (-(b - d) / l) * e,
        Y = ((a - c) / l) * e;
      P.push(x + X, y + Y, 0, x - X, y - Y, 0);
      if (i < n) {
        const q = i * 2;
        I.push(q, q + 1, q + 2, q + 1, q + 3, q + 2);
      }
    }
    const g = new T.BufferGeometry();
    g.setAttribute('position', new T.Float32BufferAttribute(P, 3));
    g.setIndex(I);
    return g;
  };
  const curlP = u => {
      if (u < 0.5) return [u * 2 - 1, Math.sin(u * 2 * PI) * 0.05];
      const v = (u - 0.5) * 2,
        a = -PI / 2 + v * 4.9,
        r = 0.21 * (1 - v * 0.55);
      return [Math.cos(a) * r, 0.21 + Math.sin(a) * r];
    },
    curl = ribbon(curlP, 0.05),
    wave = ribbon(u => [u - 1, Math.sin(u * PI * 2.2) * 0.07], 0.03);
  const curlIn = ribbon(curlP, 0.075),
    curlOut = ribbon(curlP, 0.125);
  const rn = k => {
      const v = Math.sin(k * 127.1 + 3.7) * 43758.5;
      return v - Math.floor(v);
    },
    airMat = () => new T.MeshBasicMaterial({ transparent: true, opacity: 0, side: T.DoubleSide, depthWrite: false, toneMapped: false });
  const gustPool = [],
    whirlPool = [];
  function makeGust() {
    const g = grp(scene),
      L = [];
    for (let k = 0; k < 17; k++) {
      const kind = k < 6 ? 0 : k < 13 ? 1 : 2,
        m = new T.Mesh(kind === 0 ? curl : kind === 1 ? wave : windLine([1.9, 2.7, 3.4][k % 3], 22), airMat());
      m.renderOrder = 4;
      m.d = { kind, o: rn(k), y: rn(k + 50) * 2 - 1, s: rn(k + 99), a: rn(k + 150) * 6.283 };
      g.add(m);
      L.push(m);
    }
    g.L = L;
    return g;
  }
  function makeWhirl() {
    const g = grp(scene),
      L = [];
    for (let k = 0; k < 26; k++) {
      const m = new T.Mesh(windLine([1.5, 2.2, 3][k % 3], 9), airMat());
      m.renderOrder = 4;
      m.d = { o: rn(k + 20), s: rn(k + 70), a: rn(k + 120) * 6.283 };
      g.add(m);
      L.push(m);
    }
    g.L = L;
    return g;
  }
  const pool = (P, n, mk) => {
    while (P.length < n) P.push(mk());
    P.forEach((m, i) => (m.visible = i < n));
  };
  function drawBases(S, A, dt) {
    if (!S.A) return;
    const bk = S.map + '|' + S.A.map((q, i) => S.T[i].col).join();
    if (baseMap !== bk) {
      baseMap = bk;
      bases.forEach(b => scene.remove(b.g));
      bases.length = 0;
      S.A.forEach((q, i) => {
        bases[i] = makeBase(S.map, S.T[i].col);
        scene.add(bases[i].g);
      });
      flakPool.forEach(m => scene.remove(m));
      flakPool.length = 0;
    }
    S.A.forEach((q, i) => {
      const b = bases[i],
        dead = q.hp <= 0,
        dir = q.d;
      b.g.position.set(q.x, A.gy(q.x) - 1.5, -8);
      b.g.rotation.set(0, dir < 0 ? PI : 0, dead ? 0.1 : 0);
      b.gun.rotation.z = dead ? -0.5 : (q.ang * PI) / 180;
      b.tube.position.x = -(q.rec || 0) * 7;
      b.spin.rotation.x += dt * (q.rec > 0 ? 26 : 1);
      b.gun.scale.setScalar(A.guard === i ? 1.12 + Math.sin(A.clock * 7) * 0.05 : 1);
      if (dead !== b.dead) {
        b.dead = dead;
        b.g.traverse(o => {
          if (!o.isMesh) return;
          if (dead) {
            o.userData.m = o.material;
            o.material = mat('#3b3537', { r: 0.95 });
          } else if (o.userData.m) o.material = o.userData.m;
        });
      }
    });
    zap.visible = !!A.zap;
    if (A.zap) {
      const z = A.zap,
        u = V(z.x, z.y, 4),
        v = V(z.x2, z.y2, 4),
        w = Math.min(1, z.l * 3);
      zap.position.copy(u).lerp(v, 0.5);
      zap.quaternion.setFromUnitVectors(V(0, 1, 0), v.clone().sub(u).normalize());
      const l = u.distanceTo(v);
      zap.children[0].scale.set(2 * w, l, 2 * w);
      zap.children[1].scale.set(8 * w, l, 8 * w);
    }
  }
  const hero = grp(scene, [0, 0, 0]);
  let heroI = -1,
    heroP = null;
  const view = { cx: 430, cy: 400, h: 900, p: 0.17 },
    CAM = {};
  let vw = 1,
    vh = 1,
    kpx = 1,
    ratio = 2,
    slow = 0,
    frames = 0,
    lastT = 0;
  let strip = false;
  let shellsNow = [];
  function aimCamera(S, texts, dt, shake, calm, pad, show) {
    const many = S.T.length > 2,
      wide = many ? S.T.length * 310 + 20 - 555 : 340, // how much longer the battlefield is on each side
      asp = vw / vh,
      flatView = vw > vh * 1.2,
      top = strip ? 8 : S.phase === 'menu' ? 40 : flatView ? 14 : 60,
      free = Math.max(120, vh - pad - top),
      k0 = Math.min(vw / (1110 + 2 * wide), free / (strip ? 510 : flatView ? 440 : 500)),
      extra = Math.max(0, free - 600 * k0),
      mid = (pad + vh - top) / 2 - vh / 2; // k0: pixels per game unit
    const at = (x, y, k, p) => {
      const half = vw / 2 / k;
      return {
        cx: Math.min(Math.max(435, 985 + wide - half), Math.max(Math.min(425, -125 - wide + half), x)),
        cy: y - mid / k,
        h: vh / k,
        p,
      };
    };
    let t = { cx: 430, cy: 10 - (pad + extra * 0.3 - vh / 2) / k0, h: vh / k0, p: 0.19 };
    /* an upright phone is too narrow for the long battlefield: show the shooter, the target and the shell */
    if (!strip && ['aim', 'ai', 'charge', 'fly', 'roll'].includes(S.phase)) {
      const a = S.T[S.turn],
        fly = S.phase === 'fly',
        list = (
          S.phase === 'roll'
            ? [S.T[S.eye]]
            : [a, S.T[fly && S.def >= 0 ? S.def : many ? a.tg : 1 - S.turn], ...(S.Q ? [{ x: 1090 }] : []), ...(fly ? shellsNow : [])]
        )
          .filter(Boolean)
          .map(q => q.x),
        lo = Math.min(...list) - 125,
        hi = Math.max(...list) + 125,
        low = flatView ? Math.max(440, ...S.C.map(q => q.y + 75)) : 440, // all three platforms are in the picture
        tall = fly ? Math.min(900, Math.max(low, ...shellsNow.map(q => q.y + 70))) : S.Q ? Math.max(540, low) : low,
        k = Math.min(vw / Math.max(S.phase === 'roll' ? 900 : 760, hi - lo), free / tall);
      if (k > k0 * 1.05 || tall > low) {
        t = at((lo + hi) / 2, 0, k, 0.19);
        t.cy = 10 - (pad + Math.max(0, free - 600 * k) * 0.3 - vh / 2) / k;
      }
    }
    if (S.phase === 'menu') t = at(430 + Math.sin(lastT * 0.17) * 90, 190, k0 * 0.97, 0.2);
    const hit = S.phase === 'settle' && texts.filter(q => q.l > 1 && q.i < 10);
    if (hit && hit.length === 1 && !calm) {
      const q = S.T[hit[0].i];
      t = at(q.x, q.y + 70, k0 * (strip ? 1.25 : 1.75), 0.2);
    }
    if (S.phase === 'over') {
      const w = winner(S);
      if (w >= 0) {
        const q = S.T[w];
        t = at(q.x, q.y + 58, Math.min(free / 175, vw / 215), 0.13);
        t.cx = q.x + (q.side ? 26 : -26);
      }
    }
    if (show >= 0) {
      const q = S.T[0],
        x = q.x - 62;
      t = at(x, gyF(x) + 44, Math.min(free / 118, vw / 150), 0.1);
      t.cx = x + 12;
    }
    const e = 1 - Math.exp(-dt * (S.phase === 'settle' ? 4.5 : 3.5));
    for (const k2 in t) view[k2] = view.init ? lerp(view[k2], t[k2], e) : t[k2];
    view.init = 1;
    const D = view.h / (2 * Math.tan((14 * PI) / 180)),
      sx = shake * (Math.sin(lastT * 71) + Math.sin(lastT * 43 + 1)) * 0.6,
      sy = shake * (Math.sin(lastT * 83 + 2) + Math.sin(lastT * 53)) * 0.7;
    cam.aspect = asp;
    cam.position.set(view.cx + sx, view.cy + sy + D * Math.sin(view.p), D * Math.cos(view.p));
    cam.lookAt(view.cx + sx, view.cy + sy, 0);
    cam.near = D * 0.35;
    cam.far = D + 7000;
    if (scene.fog) {
      scene.fog.near = D + 350;
      scene.fog.far = D + (mapI === 5 ? 5200 : 3800);
    }
    cam.updateProjectionMatrix();
    cam.updateMatrixWorld();
    kpx = vh / view.h;
  }
  const winner = S => {
    const a = S.T.filter(t => t.hp > 0);
    return a.length && a.every(t => t.team === a[0].team) ? S.T.indexOf(a[0]) : -1;
  };
  function dress(tk, t, i, mood) {
    if (tk.ch !== t.ch) {
      tk.ch = t.ch;
      tk.seat.clear();
      tk.who = person(t.ch, false);
      tk.who.traverse(o => {
        if (o.isMesh && o.geometry.type !== 'SphereGeometry') o.castShadow = false;
      });
      tk.seat.add(tk.who);
    }
    setMood(tk.who, mood || 'normal');
  }
  function dance(u, i, t) {
    const s = Math.sin,
      b = u.b,
      h = u.head;
    b.rotation.set(0, 0, 0);
    h.rotation.set(0, 0, 0);
    heroP.position.y = 0;
    heroP.rotation.set(0, 0, 0);
    u.aL.rotation.set(0, 0, -0.25);
    u.aR.rotation.set(0, 0, 0.25);
    u.lL.rotation.set(0, 0, 0);
    u.lR.rotation.set(0, 0, 0);
    if (i === 0) {
      const w = t % 2.4;
      u.aR.rotation.set(-0.5, 0, w < 1.7 ? 2.5 : 0.3);
      u.aR.rotation.y = w < 1.7 ? -0.6 : 0;
      u.lL.rotation.x = Math.max(0, s(t * 6)) * -0.9;
      u.lR.rotation.x = Math.max(0, -s(t * 6)) * -0.9;
      heroP.position.y = Math.abs(s(t * 6)) * 0.08;
    }
    if (i === 1) {
      heroP.rotation.y = (t * 2.2) % (PI * 2);
      u.aL.rotation.z = -2 - 0.4 * s(t * 4);
      u.aR.rotation.z = 2 + 0.4 * s(t * 4);
      h.rotation.z = s(t * 4) * 0.15;
      heroP.position.y = Math.abs(s(t * 4)) * 0.25;
    }
    if (i === 2) {
      const w = t % 2.2;
      if (w < 1) {
        heroP.rotation.z = -w * PI * 2;
        heroP.position.y = s(w * PI) * 2.2;
      } else heroP.position.y = Math.abs(s(w * 7)) * 0.6;
      u.aL.rotation.z = -2.7;
      u.aR.rotation.z = 2.7;
      h.rotation.z = s(t * 9) * 0.12;
    }
    if (i === 3) {
      heroP.rotation.z = s(t * 4.5) * 0.13;
      heroP.position.x = s(t * 4.5) * 0.4;
      u.aL.rotation.z = -1.9 + s(t * 9) * 0.35;
      u.aR.rotation.set(0.1, 0, 0.3 + s(t * 4.5) * 0.12);
      h.rotation.z = s(t * 4.5 + 1) * 0.16;
      u.lL.rotation.x = s(t * 9) * 0.35;
      u.lR.rotation.x = -s(t * 9) * 0.35;
    }
    if (i === 4) {
      u.gt.visible = true;
      h.rotation.x = 0.18 + s(t * 10) * 0.3;
      u.aR.rotation.set(-1, 0.2, -0.25 + s(t * 20) * 0.18);
      u.aL.rotation.set(-1.3, 0, -0.9);
      b.rotation.y = s(t * 2.5) * 0.3;
      heroP.position.y = Math.abs(s(t * 5)) * 0.15;
      u.lR.rotation.x = -Math.max(0, s(t * 5)) * 0.4;
    }
  }
  const sparks = [];
  /* what an upgraded shell carries around it: turning rings and small lights in its own colour */
  let zapWas = null;
  /* earth and dust of each battlefield, as they look in the air */
  const DIRT = ['#4a3423', '#4b3a34', '#a5783f', '#c9d6e0', '#4a3623', '#8f8f9b'],
    DUST = ['#a08a6b', '#a18f86', '#d8b67c', '#e9f1f6', '#9b8a68', '#b9b9c4'];
  /* a shell in the air: a thin trail of smoke, for some of them fire or lightning */
  function flight(s, kd, R2, lv, c, dt, glow) {
    const v = Math.hypot(s.vx, s.vy) || 1,
      ux = s.vx / v,
      uy = s.vy / v,
      X = s.x - ux * R2 * 1.3,
      Y = s.y - uy * R2 * 1.3,
      [px, py] = s.tr || [X, Y],
      far = Math.hypot(X - px, Y - py),
      rocket = kd === 1 || kd === 9 || kd === 12,
      hot = kd === 5;
    if (!s.tr || far > 400) {
      s.tr = [X, Y];
      return;
    }
    const gap = hot ? 7 : 11,
      n = Math.min(14, Math.floor(far / gap));
    for (let i = 1; i <= n; i++) {
      const x = px + ((X - px) * i) / n,
        y = py + ((Y - py) * i) / n;
      if (hot) FX.fire(x, y, R2 * 0.95, { l: rnd(0.25, 0.5), vx: s.vx * 0.12, vy: s.vy * 0.12 + 14 });
      FX.smoke(x + rnd(-2, 2), y + rnd(-2, 2), R2 * (rocket ? 1.15 : 0.95), rocket ? '#e6e3de' : kd === 2 || hot ? '#6d6864' : '#c4bfb8', {
        l: rnd(0.7, 1.3) * (rocket ? 1.4 : 1),
        a: rocket ? 0.42 : 0.24,
        vx: rnd(-4, 4),
        vy: rnd(2, 9),
      });
    }
    if (n) s.tr = [X, Y];
    if (rocket) FX.fire(X, Y, R2 * 0.7, { l: 0.1, vx: -ux * 60, vy: -uy * 60 });
    if (kd === 14 || kd === 13 || lv)
      if (Math.random() < dt * 30 * (1 + lv)) FX.spark(s.x, s.y, rnd(30, 120), rnd(0, 6.3), c, { l: 0.25, g: 40 });
    glow(X, Y, R2 * (rocket || hot ? 6 : 3), rocket || hot ? '#ff9a3d' : '#ffc88a', rocket || hot ? 0.75 : 0.3);
  }
  const halos = [];
  function halo(n, s, R2, clock, c) {
    let h = halos[n];
    if (!h) {
      const g = grp(scene),
        m = new T.MeshBasicMaterial({ transparent: true, opacity: 0.95, toneMapped: false }),
        rings = [tor(1.5, 0.09), tor(1.85, 0.07), tor(2.15, 0.05)].map(q => {
          const o = new T.Mesh(q, m);
          g.add(o);
          return o;
        }),
        orbs = [0, 1, 2, 3, 4, 5].map(() => {
          const o = new T.Mesh(sph(0.22, 10, 8), m);
          g.add(o);
          return o;
        });
      halos.push((h = { g, m, rings, orbs }));
    }
    h.g.visible = true;
    h.g.position.set(s.x, s.y, 0);
    h.g.scale.setScalar(R2);
    h.m.color.set(c);
    h.rings.forEach((o, i) => {
      o.visible = i <= s.lv;
      o.rotation.set(clock * (5 + i * 2) + i, clock * (4 - i) + i * 2, 0);
    });
    h.orbs.forEach((o, i) => {
      o.visible = i < s.lv * 3;
      const a = clock * 11 + (i * PI * 2) / (s.lv * 3);
      o.position.set(Math.cos(a) * 1.9, Math.sin(a) * 1.9 * Math.cos(i), Math.sin(a) * 1.2);
    });
  }
  function render(S, A) {
    const { shells, parts, rings, texts, trail, lastTrail, beamL, beamCol, plane: pl, shake, clock, gy, wob, moods, calm } = A,
      now = performance.now() / 1000,
      dt = Math.min(0.06, now - lastT || 0.016);
    lastT = now;
    if (S.H !== Href || mapI !== S.map) {
      let same = S.map === mapI && Href && Href.length === S.H.length && A.same;
      if (!same) {
        setup(S.H, gy, S.map);
        sum = -1;
        burnt.length = 0;
        FX.clear();
      }
      Href = S.H;
      gyF = gy;
    }
    let sm2 = 0;
    for (let i = 0; i < S.H.length; i += 5) sm2 += S.H[i];
    if (sm2 !== sum) {
      if (sum >= 0 && sm2 > sum + 40) {
        base = null;
        avg = null;
      }
      sum = sm2;
      terrain();
    }
    strip = !!A.strip;
    shellsNow = shells;
    aimCamera(S, texts, dt, shake * 0.9, calm, A.pad || 0, A.show ?? -1);
    clouds.forEach((c, i) => {
      c.position.x += dt * (S.wind * 0.9 + 6);
      if (c.position.x > 1900) c.position.x = -1100;
      if (c.position.x < -1100) c.position.x = 1900;
    });
    covers(S);
    muster(S);
    sparks.length = 0;
    S.T.forEach((t, i) => {
      const k = tanks[i],
        dead = t.hp <= 0,
        tilt = Math.min(0.5, Math.max(-0.5, Math.atan2(gy(t.x + 16) - gy(t.x - 16), 32)));
      k.kit(NEU ? t.tk | 0 : 0, t.gd > 0 ? t.gd / (TANKS[t.tk | 0].gd || 1) : 0);
      k.g.position.set(t.x, t.y, dead && S.T.length > 2 ? -40 : 0);
      k.g.rotation.set(0, t.dir < 0 ? PI : 0, 0);
      k.seat.rotation.y = t.dir < 0 ? -0.6 - PI : 0.6;
      /* the hull rocks back with the shot and is thrown about by a hit */
      k.jolt = (k.jolt || 0) * Math.exp(-dt * 4.5);
      k.g.rotation.z = tilt * (t.dir < 0 ? -1 : 1) + t.rec * 0.06 + (calm ? 0 : Math.sin(clock * 31) * 0.1 * k.jolt);
      if (!calm) k.g.position.y += Math.abs(Math.sin(clock * 24)) * 5 * k.jolt;
      if (!dead) k.g.position.x -= t.dir * t.rec * 5;
      const ang = dead ? -0.22 : ((t.a + (S.turn === i ? wob(t) : 0)) * PI) / 180 - tilt * t.dir;
      k.gun.rotation.z = ang;
      k.tube.position.x = -t.rec * 8;
      k.tu.position.x = -1 - t.rec * 2;
      k.tu.rotation.z = dead ? -0.12 : 0;
      const br = Math.sin(clock * 2.2 + i) * 0.35;
      k.seat.position.y = (dead ? 21 : 27) + br;
      dress(k, t, i, moods[i]);
      k.who.userData.head.rotation.z = Math.sin(clock * 1.7 + i * 2) * 0.05;
      k.who.userData.aL.rotation.z = -0.25 - (moods[i] === 'happy' || moods[i] === 'star' ? 2.1 + Math.sin(clock * 14) * 0.35 : 0);
      k.who.userData.aR.rotation.z = 0.25 + (moods[i] === 'happy' || moods[i] === 'star' ? 2.1 - Math.sin(clock * 14) * 0.35 : 0);
      k.who.visible = !((S.phase === 'over' && winner(S) === i) || (A.show >= 0 && i === 0));
      k.net.visible = t.net > 0 && !dead;
      k.ice.visible = t.ice > 0 && !dead;
      k.shield.visible = t.sh > 0 && !dead;
      k.shield.children[1].rotation.y = clock * 0.7;
      k.shield.scale.setScalar(1 + Math.sin(clock * 3 + i) * 0.015);
      k.mirror.visible = t.mir > 0 && !dead;
      k.plate.visible = t.arm > 0;
      /* what a tank suffers from, for as long as it lasts */
      if (!A.strip) {
        const at = v => Math.random() < v * dt;
        if (dead) {
          if (!k.dead && k.dead !== undefined) {
            k.pop = 1;
            k.jolt = 1.2;
            FX.boom(t.x, t.y + 26, 78, { ground: t.y, soil: DIRT[S.map], dust: DUST[S.map], metal: true });
          }
          if (k.g.position.z === 0) FX.wreck(t.x, t.y, dt);
        } else {
          if (t.burn > 0) FX.burning(t.x, t.y, dt, 1);
          if (t.hp < 60 && at(t.hp < 35 ? 8 : 3))
            FX.smoke(t.x - t.dir * 22 + rnd(-6, 6), t.y + 30, 15, t.hp < 35 ? '#3d3835' : '#77716c', {
              a: 0.5,
              l: rnd(1.4, 2.4),
              vy: rnd(28, 46),
              w: 1.3,
            });
          if (t.hp < 22) FX.burning(t.x - t.dir * 14, t.y - 4, dt, 0.16);
          if (t.fog > 0 && at(20))
            FX.smoke(t.x + rnd(-50, 50), t.y + rnd(8, 52), 26, DUST[S.map], { a: 0.5, l: rnd(1, 1.9), vx: rnd(-16, 16), vy: rnd(-2, 12) });
          if (t.ice > 0 && at(9))
            FX.smoke(t.x + rnd(-48, 48), t.y + rnd(4, 22), 14, '#e6f4fb', {
              a: 0.34,
              l: rnd(1, 1.8),
              vx: rnd(-9, 9),
              vy: rnd(-3, 6),
              z: 34,
            });
          if (t.jam > 0 && at(5)) FX.clang(t.x + t.dir * 14, t.y + 40, '#ffc97a', 4);
          if (k.roll !== undefined && k.roll !== t.roll && at(26))
            FX.smoke(t.x - Math.sign(t.roll - k.roll) * rnd(24, 44), t.y + 4, 13, DUST[S.map], {
              a: 0.42,
              l: rnd(0.7, 1.4),
              vx: -Math.sign(t.roll - k.roll) * rnd(8, 34),
              vy: rnd(5, 18),
            });
        }
      }
      /* the turret is lifted by the last explosion and falls back crooked */
      k.pop = Math.max(0, (k.pop || 0) - dt * 1.25);
      k.tu.position.y = (k.y0 ??= k.tu.position.y) + (k.pop ? Math.sin(k.pop * PI) * 26 : 0);
      if (dead) k.tu.rotation.z = -0.14 - Math.sin(k.pop * PI) * 0.35;
      if (t.net > 0) k.net.scale.set(1 + 0.03 * Math.min(1, k.jolt), 1 - 0.05 * Math.min(1, k.jolt), 1);
      if (t.zap > 0 && !dead && Math.random() < 0.5) sparks.push({ x: t.x + rnd(-40, 40), y: t.y + rnd(5, 60), c: '#6ff3ff' });
      {
        const lv = (t.lv && t.lv[t.gun]) || 0,
          z = 1 + lv * 0.13;
        k.gun.scale.set(z, z, z);
        if (lv && !dead) {
          const a = ang + tilt * t.dir;
          sparks.push({
            x: t.x + t.dir * Math.cos(a) * 62,
            y: t.y + 33 + Math.sin(a) * 62,
            c: GUNS[t.gun].col,
            s: 34 + lv * 16 + Math.sin(clock * 9) * 6,
          });
        }
      }
      k.flag.rotation.y = Math.sin(clock * 5 + i) * 0.35;
      for (const w of k.wheels) w.rotation.z = -t.roll * 0.6 * t.dir;
      if (k.roll !== t.roll) {
        k.roll = t.roll;
        for (let j = 0; j < 60; j++) {
          const side = j < 30 ? -14 : 14,
            [x, y, a] = beltPos((j % 30) * 4.9 + t.roll * 5 * t.dir, 0);
          o3.position.set(x * 1.02, 8 + y * 1.08, side);
          o3.rotation.set(0, 0, a);
          o3.scale.setScalar(1);
          o3.updateMatrix();
          k.pads.setMatrixAt(j, o3.matrix);
        }
        k.pads.instanceMatrix.needsUpdate = true;
      }
      if (dead !== k.dead) {
        k.dead = dead;
        k.g.traverse(o => {
          if (!o.isMesh || !o.material.color) return;
          let p = o;
          while (p) {
            if (p === k.seat) return;
            p = p.parent;
          }
          if (dead) {
            o.userData.m = o.material;
            const c = o.material.color.clone().lerp(col.set('#1d1a1c'), 0.78);
            o.material = mat('#' + c.getHexString(), { r: 0.9 });
          } else if (o.userData.m) o.material = o.userData.m;
        });
      }
    });
    while (plates.length < S.C.length) {
      plates.push(null);
    }
    plates.forEach((p, i) => {
      const q = A.plates[i];
      if (p && (!q || p.userData.w !== q.w)) {
        scene.remove(p);
        plates[i] = p = null;
      }
      if (!q) return;
      if (!p) {
        p = plateMesh(q.w);
        p.userData.w = q.w;
        scene.add(p);
        plates[i] = p;
      }
      p.visible = q.hp > 0;
      p.position.set(q.x, q.y + Math.sin(clock * 2 + i) * 1.2, 0);
      p.rotation.z = q.a;
      p.userData.pr.forEach(r => (r.rotation.y += dt * 26));
    });
    drawBases(S, A, dt);
    {
      const on = new Set();
      for (const m of A.marks || []) {
        on.add(m.id);
        let g = markPool.get(m.id);
        if (!g) {
          g = markMesh(m.k);
          g.userData.x = m.x;
          g.userData.in = 0;
          markPool.set(m.id, g);
          scene.add(g);
        }
        const u = g.userData;
        u.in = Math.min(1, u.in + dt * 3);
        g.scale.setScalar(1.36 * (u.in < 1 ? u.in * (1.5 - 0.5 * u.in) : 1));
        g.position.set(m.x, m.y, 6);
        if (u.roll) for (const w of u.roll) w.rotation.z -= (m.x - u.x) / 9;
        if (m.k === 'drone') g.rotation.z = Math.max(-0.35, Math.min(0.35, (u.x - m.x) * 0.12));
        if (m.k === 'balloon') g.rotation.z = Math.sin(clock * 1.3 + m.id) * 0.06;
        if (u.spin) u.spin.rotation.y += dt * (m.k === 'star' ? 2.4 : 3.5);
        u.x = m.x;
      }
      for (const [id, g] of markPool)
        if (!on.has(id)) {
          scene.remove(g);
          markPool.delete(id);
        }
    }
    plane.visible = !!pl;
    if (pl) {
      plane.position.set(pl.x, pl.y, -10);
      plane.rotation.set(Math.sin(clock * 3) * 0.12, pl.d < 0 ? PI : 0, 0);
    }
    /* shells */
    const used = GUNS.map(() => 0);
    let gl = 0;
    const glow = (x, y, s, c, o = 1) => {
      const g = glows[gl++];
      if (!g) return;
      g.visible = true;
      g.position.set(x, y, 24);
      g.scale.setScalar(s);
      g.material.color.set(c);
      g.material.opacity = o;
    };
    let nh = 0;
    for (const s of shells) {
      if (s.delay > 0 || GUNS[s.g].laser) continue;
      const kd = s.kid ? 0 : s.g === 8 || s.g === 3 || s.bomb || s.raid ? (s.bomb || s.raid ? 2 : 0) : s.g,
        g = GUNS[s.g],
        P = shellPool[kd];
      let m = P[used[kd]];
      if (!m) {
        m = shell(kd);
        scene.add(m);
        P.push(m);
      }
      used[kd]++;
      m.visible = true;
      const lv = s.lv | 0,
        R2 = (7.5 + g.r / 18) * (kd === 12 ? 1.5 : 1) * (1 + lv * 0.18);
      if (lv) halo(nh++, s, R2, clock, g.col);
      m.scale.setScalar(R2);
      m.position.set(s.x, s.y, 0);
      m.rotation.set(0, 0, Math.atan2(s.vy, s.vx));
      if ([2, 6, 7, 13, 14].includes(kd)) m.rotation.z -= clock * 9;
      if (kd === 4) m.rotateX(clock * 16);
      flight(s, kd, R2, lv, g.col, dt, glow);
    }
    for (; nh < halos.length; nh++) halos[nh].g.visible = false;
    shellPool.forEach((P, i) =>
      P.forEach((m, j) => {
        if (j >= used[i]) m.visible = false;
      }),
    );
    /* what has just happened: shots and explosions */
    for (const e of A.fxq.splice(0)) {
      if (e.k === 'muzzle') {
        flash.position.set(e.x, e.y, 60);
        flash.intensity = 8000 * e.big;
        if (e.laser) {
          FX.glow(e.x, e.y, 90, e.col, 1, 0.3);
          FX.clang(e.x, e.y, e.col, 14);
        } else FX.muzzle(e.x, e.y, e.a, e.big, gy(e.x - Math.cos(e.a) * 50), DUST[S.map]);
      } else if (e.k === 'clang') FX.clang(e.x, e.y, e.c || '#ffc266', e.n);
      else {
        const ground = gy(e.x),
          air = e.y - ground > Math.max(34, e.r * 0.5);
        flash.position.set(e.x, e.y + 20, 60);
        flash.intensity = 300 * e.r;
        FX.boom(e.x, e.y, e.r, { ground, air, soil: DIRT[S.map], dust: DUST[S.map], metal: e.metal, tint: e.lv ? e.col : '', level: e.lv });
        S.T.forEach((t, i) => {
          const d = Math.hypot(e.x - t.x, e.y - t.y - 16);
          if (tanks[i] && d < e.r + 60) tanks[i].jolt = Math.max(tanks[i].jolt || 0, Math.min(1, e.r / 60) * (1 - d / (e.r + 90)) + 0.25);
        });
        if (!air && !A.strip) {
          burnt.push([e.x, e.r]);
          if (burnt.length > 40) burnt.shift();
          sum = -2;
        }
      }
    }
    if (!A.strip) for (const f of S.F) FX.ground(f.x, 40, gy, dt);
    /* smoke of burning things, sent by the page */
    let c = 0;
    for (const p of parts) {
      if (p.h) {
        if (p.z === undefined) p.z = rnd(-26, 34);
        if (c >= NP) continue;
        const q = Math.min(1, (p.l / p.m) * 3);
        o3.position.set(p.x, p.y, p.z);
        o3.rotation.set(p.l * 9, p.l * 7, 0);
        o3.scale.set(p.r * q, p.r * q * 0.7, p.r * q * 0.85);
        o3.updateMatrix();
        chunks.setMatrixAt(c, o3.matrix);
        chunks.setColorAt(c++, col.set(p.c).multiplyScalar(0.8));
        if (Math.random() < dt * 5 && p.r > 2.4 && Math.hypot(p.vx, p.vy) > 60)
          FX.smoke(p.x, p.y, 6, DUST[S.map], { a: 0.3, l: 0.6, vy: 4, vx: 0 });
      } else if (!p.sent) {
        p.sent = 1;
        if (/^#f|^#ef/i.test(p.c)) FX.fire(p.x, p.y, p.r * 1.9, { vx: p.vx, vy: p.vy, l: p.l * 1.1, z: p.z });
        else FX.smoke(p.x, p.y, p.r * 2.6, p.c, { vx: p.vx, vy: p.vy, l: p.l * 1.4 });
      }
    }
    for (const q of sparks)
      if (q.s) glow(q.x, q.y, q.s, q.c, 0.75);
      else FX.spark(q.x, q.y, rnd(20, 160), rnd(0, 6.3), q.c, { l: rnd(0.1, 0.3), g: 0 });
    chunks.count = c;
    chunks.instanceMatrix.needsUpdate = true;
    if (chunks.instanceColor) chunks.instanceColor.needsUpdate = true;
    if (A.zap && A.zap !== zapWas) FX.clang(A.zap.x2, A.zap.y2, '#8ff0ff', 12);
    zapWas = A.zap;
    FX.strength = ratio > 1.4 ? 1 : ratio > 1 ? 0.75 : 0.5;
    FX.step(Math.min(dt, 0.05), S.wind || 0, gy);
    flash.intensity = Math.max(0, flash.intensity - dt * flash.intensity * 7);
    ringPool.forEach((m, i) => {
      const r = rings[i];
      m.visible = !!r && !r.b;
      if (!m.visible) return;
      m.position.set(r.x, r.y, 10);
      m.scale.setScalar(r.r * (1.15 - r.l * 0.85));
      m.material.opacity = r.l * 0.9;
    });
    /* laser */
    beams.forEach(g => (g.visible = false));
    if (beamL > 0) {
      const p = S.phase === 'fly' ? trail : lastTrail,
        K2 = [];
      p.forEach((q, i) => {
        if (!i || i === p.length - 1) {
          K2.push(q);
          return;
        }
        const u = p[i - 1],
          v = p[i + 1];
        if (Math.abs((q[0] - u[0]) * (v[1] - q[1]) - (q[1] - u[1]) * (v[0] - q[0])) > 0.5) K2.push(q);
      });
      for (let i = 0; i < K2.length - 1 && i < 8; i++) {
        const u = V(K2[i][0], K2[i][1], 8),
          v = V(K2[i + 1][0], K2[i + 1][1], 8),
          L = u.distanceTo(v);
        if (L < 1) continue;
        const g = beams[i];
        g.visible = true;
        g.position.copy(u).lerp(v, 0.5);
        g.quaternion.setFromUnitVectors(V(0, 1, 0), v.clone().sub(u).normalize());
        const w =
          Math.min(1, beamL * 1.6) *
          (1 + 0.6 * ((S.T[S.turn] && S.T[S.turn].lv && S.T[S.turn].lv[S.T[S.turn].gun]) || 0)) *
          (1 + Math.sin(clock * 60) * 0.15);
        g.children[0].scale.set(2.6 * w, L, 2.6 * w);
        g.children[1].scale.set(9 * w, L, 9 * w);
        g.children[1].material.color.set(beamCol);
        glow(v.x, v.y, 70 * w, beamCol, 0.9);
      }
    }
    for (let i = gl; i < glows.length; i++) glows[i].visible = false;
    /* the winner gets out of the tank and dances */
    const w = S.phase === 'over' ? winner(S) : -1,
      sh = A.show >= 0 && S.T.length ? A.show : -1;
    hero.visible = w >= 0 || sh >= 0;
    if (hero.visible) {
      const t = S.T[sh >= 0 ? 0 : w],
        id = sh >= 0 ? sh : t.ch,
        x = t.x + (sh >= 0 ? -62 : t.side ? 58 : -58);
      if (heroI !== id) {
        heroI = id;
        hero.clear();
        heroP = person(id, true);
        hero.add(heroP);
      }
      hero.position.set(x, gy(x) + 3.1 * 15, 34);
      hero.scale.setScalar(15);
      setMood(
        heroP,
        sh >= 0 ? (clock % 7 < 4.5 ? 'happy' : ['cool', 'tease', 'star', 'normal', 'cool'][id]) : heroI === 4 ? 'cool' : 'star',
      );
      dance(heroP.userData, heroI, calm ? 0 : clock);
    }
    /* a weak phone gets fewer pixels, then no shadows */
    if (++frames > 40) {
      slow = slow * 0.95 + (dt > 0.03 ? 1 : 0) * 0.05;
      if (slow > 0.6) {
        slow = 0;
        frames = 0;
        if (ratio > 1.1) {
          ratio = Math.max(1, ratio - 0.5);
          R.setPixelRatio(ratio);
          R.setSize(vw, vh, false);
        } else if (R.shadowMap.enabled) {
          R.shadowMap.enabled = false;
          sun.castShadow = false;
          scene.traverse(o => {
            if (o.material) o.material.needsUpdate = true;
          });
        }
      }
    }
    R.render(scene, cam);
  }
  const tmp = V(0, 0, 0),
    ray = new T.Raycaster(),
    flat = new T.Plane(V(0, 0, 1), 0);
  /* ================= little pictures for cards and faces ================= */
  const PC = {};
  let sr = null,
    ss = null,
    sc = null;
  const snap = (key, size, make, pos, at, fov) => {
    if (PC[key]) return PC[key];
    if (!sr) {
      sr = new T.WebGLRenderer({ antialias: true, alpha: true, preserveDrawingBuffer: true });
      look(sr);
      sr.shadowMap.enabled = false;
      ss = new T.Scene();
      {
        const e = new T.Scene();
        e.add(new T.Mesh(new T.SphereGeometry(20, 16, 12), new T.MeshBasicMaterial({ color: '#b9cbe0', side: T.BackSide })));
        const l0 = new T.Mesh(
          new T.SphereGeometry(4, 12, 8),
          new T.MeshBasicMaterial({ color: new T.Color('#ffffff').multiplyScalar(14) }),
        );
        l0.position.set(-6, 12, 9);
        e.add(l0);
        ss.environment = new T.PMREMGenerator(sr).fromScene(e, 0.03).texture;
      }
      ss.add(new T.HemisphereLight('#ffffff', '#a5859c', 1.1));
      const l = new T.DirectionalLight('#fff1d6', 2.1);
      l.position.set(-3, 5, 6);
      const l2 = new T.DirectionalLight('#8fc4ff', 1.8);
      l2.position.set(5, 3, -5);
      ss.add(l, l2);
    }
    sr.setSize(size, size, false);
    sc = new T.PerspectiveCamera(fov, 1, 0.1, 60);
    sc.position.set(...pos);
    sc.lookAt(...at);
    const o = make();
    ss.add(o);
    sr.render(ss, sc);
    PC[key] = sr.domElement.toDataURL('image/png');
    ss.remove(o);
    return PC[key];
  };
  const who = [];
  return {
    render,
    resize(w, h) {
      vw = w;
      vh = h;
      ratio = Math.min(ratio, window.devicePixelRatio || 1);
      R.setPixelRatio(ratio);
      R.setSize(w, h, false);
    },
    project(x, y, z = 0) {
      tmp.set(x, y, z).project(cam);
      return [(tmp.x * 0.5 + 0.5) * vw, (0.5 - tmp.y * 0.5) * vh];
    },
    k: () => kpx,
    unproject(px, py) {
      ray.setFromCamera({ x: (px / vw) * 2 - 1, y: 1 - (py / vh) * 2 }, cam);
      const p = V(0, 0, 0);
      return ray.ray.intersectPlane(flat, p) ? [p.x, p.y] : [0, 0];
    },
    portrait: (i, m) =>
      snap(
        'p' + i + m,
        176,
        () => {
          const g = who[i] || (who[i] = person(i, false));
          setMood(g, m);
          g.rotation.y = -0.22;
          return g;
        },
        [0, 0.15, 8.3],
        [0, -0.02, 0],
        25,
      ),
    tank: (kind = 0) =>
      snap(
        'tank' + kind,
        160,
        () => {
          const t = makeTank(0),
            h = new T.Group();
          t.net.visible = false;
          t.kit(kind, 1);
          t.gun.rotation.z = 0.42;
          for (let j = 0; j < 60; j++) {
            const [x, y, a] = beltPos((j % 30) * 4.9, 0);
            o3.position.set(x * 1.02, 8 + y * 1.08, j < 30 ? -14 : 14);
            o3.rotation.set(0, 0, a);
            o3.scale.setScalar(1);
            o3.updateMatrix();
            t.pads.setMatrixAt(j, o3.matrix);
          }
          h.add(t.g);
          t.g.position.set(-4, -26, 0);
          h.scale.setScalar(0.03);
          h.rotation.set(0.22, -0.5, 0);
          return h;
        },
        [0, 0, 9],
        [0, 0, 0],
        21,
      ),
    icon: i =>
      snap(
        'i' + i,
        144,
        () => {
          const g = shell(i),
            h = grp(null, [0, 0, 0], [0.25, -0.55, 0.42]);
          h.add(g);
          return h;
        },
        [0, 0, 8.5],
        [0, 0, 0],
        i === 12 ? 27 : 22,
      ),
    info: () => ({ ...R.info.render, dug: base ? Math.max(...base.map((b, i) => b - gyF(CX(i)))) : -1 }),
  };
};
