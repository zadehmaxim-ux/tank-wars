/* ===== screen controls ===== */
const mine = () => S.phase === 'aim' && (!net || S.turn === net.me);
function deg() {
  $('deg').innerHTML = fa(Math.round(S.T[S.turn].a)) + '°<small>angle</small>';
}
function power() {
  $('pow').firstElementChild.style.clipPath = 'inset(0 ' + (100 - pow * 100) + '% 0 0)';
  $('pow').lastElementChild.textContent = pow ? fa(Math.round(pow * 100)) : '';
}
/* one card per player, left side on the left, right side on the right */
let hudKey = '';
function hudCards() {
  const key = S.T.map(t => [t.side, t.col, t.ord].join('.')).join() + (S.Q ? 'T' : '');
  if (key === hudKey) return;
  hudKey = key;
  mood = ['', '', '', ''];
  moodT = [0, 0, 0, 0];
  $('hudL').innerHTML = $('hudR').innerHTML = '';
  document.body.classList.toggle('crowd', crowd());
  document.body.classList.toggle('drill', !!S.Q);
  if (S.Q) $('hudR').innerHTML = '<div id="trs"></div>';
  S.T.forEach((t, i) => {
    const e = document.createElement('div');
    e.id = 's' + i;
    e.className = 'side' + (t.side ? ' r' : '');
    e.style.setProperty('--team', COLS[t.col]);
    const av = `<div class="av" id="av${i}"></div>`,
      bd = '<div class="bd"><b><span></span><span></span></b><i><u></u></i></div>';
    e.innerHTML = (t.side ? bd + av : av + bd) + `<span class="say" id="say${i}" hidden></span>`;
    e.onclick = () => emoTap(i, $('av' + i)) || choose2(i);
    $(t.side ? 'hudR' : 'hudL').append(e);
  });
}
/* tap an enemy (the card or the tank) to aim at that one */
function choose2(j) {
  if (!crowd() || !mine() || !foes(S.turn).includes(j)) return false;
  face2(S.turn, j);
  sfx.click();
  view();
  return true;
}
function hud() {
  hudCards();
  if (S.Q) trainCard();
  S.T.forEach((t, i) => {
    const e = $('s' + i),
      b = e.querySelectorAll('.bd span');
    b[0].textContent =
      (net ? name(i) : CH[t.ch].n) +
      (t.hp > 0
        ? (t.burn ? ' 🔥' : '') +
          (t.ice ? ' ❄️' : '') +
          (t.zap ? ' ⚡' : '') +
          (t.fog ? ' 💨' : '') +
          (t.jam ? ' 🌀' : '') +
          (t.net ? ' 🕸️' : '') +
          (t.sh ? ' 🛡️' + t.sh : '') +
          (t.arm ? ' 🔩' + (t.arm > 1 ? 2 : '') : '') +
          (t.mir ? ' 🪞' : '')
        : '');
    const q = texts.find(q => q.i === i && q.l > 0);
    b[1].textContent = fa(t.hp);
    if (q) {
      const m = document.createElement('em');
      m.textContent = '−' + fa(q.d);
      b[1].append(m);
    }
    e.querySelector('u').style.width = (t.hp / t.max) * 100 + '%';
    e.style.setProperty('--hp', (t.hp / t.max) * 100 + '%');
    e.classList.toggle('on', S.turn === i && S.phase !== 'over');
    e.classList.toggle('dead', t.hp <= 0);
    e.classList.toggle('aimed', crowd() && mine() && target(S.turn) === i);
  });
  $('wind').children[0].textContent = S.wind ? (S.wind < 0 ? '← ' : '') + fa(Math.abs(S.wind / 3)) + (S.wind > 0 ? ' →' : '') : '0';
}
/* the fuel bar between the two driving buttons */
function fuelView() {
  const t = rider(),
    on = canRide();
  $('fuel').firstElementChild.style.width = (on ? (t.fuel / fuelOf(t)) * 100 : 0) + '%';
}
function when() {
  const n = perMove();
  $('wind').lastElementChild.textContent =
    S.mv === 3 ? '' : 'move in ' + (S.mv === 2 ? Math.max(0, Math.ceil(S.left)) + 's' : n - (S.n % n));
}

/* ===== five characters, drawn here; the face follows what happens in the battle ===== */
const CH = [
  { n: 'Bruno', s: '#d99f68', bg: '#6f8f4a', b: '#1f1a17' },
  { n: 'Sofia', s: '#f0c199', bg: '#e2574c', b: '#4a2618' },
  { n: 'Emma', s: '#f8d2b0', bg: '#3fa7c9', b: '#c7541b' },
  { n: 'Otto', s: '#e8b68f', bg: '#5a6fae', b: '#f4f1ea' },
  { n: 'Leo', s: '#99623a', bg: '#e0a52b', b: '#2a1710' },
];
function face(i, m, bare) {
  if (G && !bare) return `<img class="p3" style="--b:${CH[i].bg}" alt="${CH[i].n}" src="${G.portrait(i, m)}">`;
  const C = CH[i],
    K = '#1c1512',
    L = (d, w = 3.2, col = K) =>
      `<path d="${d}" fill="none" stroke="${col}" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round"/>`,
    F = (d, col) => `<path d="${d}" fill="${col}"/>`,
    O = (x, y, rx, ry, col) => `<ellipse cx="${x}" cy="${y}" rx="${rx}" ry="${ry}" fill="${col}"/>`;
  const back = [
    '',
    F('M20 50Q18 18 50 18Q82 18 80 50L85 90H15Z', '#4a2618'),
    O(15, 50, 11, 17, '#c7541b') + O(85, 50, 11, 17, '#c7541b') + O(24, 42, 5, 5, '#ffd23f') + O(76, 42, 5, 5, '#ffd23f'),
    '',
    F('M40 34Q36 2 52 2Q66 4 60 34Z', '#8b3fd1'),
  ][i];
  const shirt = F('M14 104Q18 82 50 82Q82 82 86 104Z', ['#3f5a2b', '#8f1f2a', '#ffd23f', '#24336b', '#333a40'][i]);
  const head =
    O(24, 56, 5, 7, C.s) +
    O(76, 56, 5, 7, C.s) +
    O(50, 55, 26, 29, C.s) +
    (m === 'angry' || m === 'mad' ? O(50, 55, 26, 29, '#e0201855') : '') +
    O(34, 66, 5, 3.4, '#e8504044') +
    O(66, 66, 5, 3.4, '#e8504044');
  const front = [
    F('M20 45Q19 12 50 12Q81 12 80 45Q50 36 20 45Z', '#4f6b34') +
      F('M15 48Q50 34 85 48L83 41Q50 28 17 41Z', '#36491f') +
      F('M50 17l3 6 7 .6-5.300 4.600 1.700 6.800-6.400-3.600-6.400 3.600 1.700-6.800-5.300-4.600 7-.6z', '#ffd23f'),
    F('M24 50Q24 28 50 30Q72 30 76 50Q66 38 52 38Q36 38 24 50Z', '#4a2618') +
      F('M17 32Q22 8 56 11Q86 14 83 30Q52 22 17 32Z', '#d02436') +
      O(56, 10, 4, 3, '#8f1f2a'),
    F('M23 48Q22 22 50 22Q78 22 77 48Q68 34 50 35Q32 34 23 48Z', '#c7541b') +
      `<rect x="25" y="26" width="50" height="15" rx="7.500" fill="#5b3a1c"/>` +
      O(38, 33.5, 9, 6, '#9fe3ff') +
      O(62, 33.5, 9, 6, '#9fe3ff') +
      '<g fill="#b5703f"><circle cx="36" cy="62" r="1.100"/><circle cx="40" cy="64" r="1.100"/><circle cx="60" cy="64" r="1.100"/><circle cx="64" cy="62" r="1.100"/></g>',
    F('M23 60Q26 92 50 95Q74 92 77 60Q72 70 62 68Q50 62 38 68Q28 70 23 60Z', '#f4f1ea') +
      F('M19 38Q20 12 50 12Q80 12 81 38Q50 30 19 38Z', '#24336b') +
      F('M22 41Q50 28 78 41Q50 38 22 41Z', K) +
      O(50, 23, 6, 5, '#ffd23f'),
    L('M22 50Q22 20 50 20Q78 20 78 50', 5, '#222') +
      `<rect x="15" y="45" width="11" height="21" rx="5" fill="#e23b2e"/><rect x="74" y="45" width="11" height="21" rx="5" fill="#e23b2e"/>` +
      F('M42 34Q38 8 53 6Q64 10 58 34Z', '#b45cff'),
  ][i];
  const eye = (x, o = '') => O(x, 53, 5.6, 6.2, '#fff') + O(x, 54, 3, 3.6, K) + O(x + 1.2, 52.5, 1.1, 1.3, '#fff') + o;
  const lash = i === 1 || i === 2 ? L('M33 49l-4-3M67 49l4-3', 2) : '';
  const E = {
    normal: eye(39) + eye(61),
    happy: L('M33 55Q39 46 45 55') + L('M55 55Q61 46 67 55'),
    angry: eye(39) + eye(61),
    hurt: L('M34 48l10 5-10 5') + L('M66 48l-10 5 10 5'),
    tease: eye(39) + L('M55 54Q61 49 67 54'),
    sad: eye(39) + eye(61),
    worried: O(39, 53, 7, 8, '#fff') + O(61, 53, 7, 8, '#fff') + O(39, 54, 2.2, 2.6, K) + O(61, 54, 2.2, 2.6, K),
    ko: L('M34 48l10 10m0-10l-10 10M56 48l10 10m0-10l-10 10'),
    mad: L('M33 50l11 5M67 50l-11 5', 4) + L('M36 57h7M57 57h7'),
    cry: L('M33 53Q39 59 45 53') + L('M55 53Q61 59 67 53'),
    shock: O(39, 53, 7.5, 8.5, '#fff') + O(61, 53, 7.5, 8.5, '#fff') + O(39, 53, 2, 2.2, K) + O(61, 53, 2, 2.2, K),
    star: [39, 61]
      .map(
        x =>
          `<path transform="translate(${x} 53) scale(.9)" d="M0-9l2.600 5.800 6.400.6-4.800 4.200 1.400 6.200-5.600-3.300-5.600 3.300 1.400-6.200-4.800-4.200 6.400-.6z" fill="#ffd23f" stroke="#1c1512" stroke-width="1.800"/>`,
      )
      .join(''),
    cool: '<path d="M27 47H73L70 58Q62 62 55 57L52 51H48L45 57Q38 62 30 58Z" fill="#15151c"/><path d="M33 50l6 0-4 5zM57 50l6 0-4 5z" fill="#ffffff66"/>',
  }[m];
  const B =
    {
      angry: 'M31 42L45 48M69 42L55 48',
      sad: 'M32 47L44 42M68 47L56 42',
      worried: 'M31 44L43 39M69 44L57 39',
      happy: 'M32 42Q39 38 45 42M55 42Q61 38 68 42',
      tease: 'M32 41Q39 37 45 42M55 46L67 44',
      mad: 'M30 39L46 47M70 39L54 47',
      cry: 'M32 47L44 41M68 47L56 41',
      shock: 'M31 41Q38 35 45 40M55 40Q62 35 69 41',
      star: 'M31 40Q39 35 46 40M54 40Q61 35 69 40',
      cool: 'M31 43L45 42M55 38L69 41',
    }[m] || 'M32 44Q39 41 45 44M55 44Q61 41 68 44';
  const teeth =
    '<rect x="38" y="68" width="24" height="10" rx="3" fill="#fff" stroke="#1c1512" stroke-width="2.600"/><path d="M44 68v10M50 68v10M56 68v10" stroke="#1c1512" stroke-width="1.600"/>';
  const M1 = {
    normal: L('M42 72Q50 78 58 72'),
    happy:
      F('M36 68H64Q62 84 50 84Q38 84 36 68Z', K) +
      F('M42 78Q50 73 58 78Q56 83 50 83Q44 83 42 78Z', '#f0596a') +
      F('M39 68H61V71H39Z', '#fff'),
    angry: teeth,
    hurt: O(50, 75, 7, 6.5, K) + O(50, 78, 4, 2.6, '#f0596a'),
    tease: L('M38 70Q50 78 62 70') + F('M48 74H60V81Q54 89 48 81Z', '#f0596a') + L('M54 75V81', 1.6, '#a82c3c'),
    sad: L('M41 77Q50 68 59 77'),
    worried: L('M39 74q3.700-5 7.400 0t7.400 0 7.400 0'),
    ko: L('M41 74H59') + F('M52 74H59V80Q55 85 52 80Z', '#f0596a'),
    mad: F('M37 67Q50 62 63 67L60 81Q50 86 40 81Z', K) + F('M40 68Q50 65 60 68V71H40Z', '#fff'),
    cry: F('M38 80Q38 67 50 67Q62 67 62 80Q50 75 38 80Z', K),
    shock: O(50, 75, 7.5, 9.5, K),
    star:
      F('M35 67H65Q63 86 50 86Q37 86 35 67Z', K) +
      F('M41 80Q50 74 59 80Q56 85 50 85Q44 85 41 80Z', '#f0596a') +
      F('M38 67H62V71H38Z', '#fff'),
    cool: L('M40 72Q52 79 62 68', 3.4),
  }[m];
  const mus =
    i === 0
      ? F('M50 63Q42 58 33 66Q42 71 50 67Q58 71 67 66Q58 58 50 63Z', K)
      : i === 3
        ? F('M50 62Q40 59 34 67Q43 70 50 66Q57 70 66 67Q60 59 50 62Z', '#fff')
        : '';
  const X =
    {
      mad: F('M10 22q-9-3-5-9 1-7 8-5 6-6 9 1 5 5-1 9z', '#fff') + F('M90 22q9-3 5-9-1-7-8-5-6-6-9 1-5 5 1 9z', '#fff'),
      cry: F('M34 59h8v27q-4 7-8 0zM58 59h8v27q-4 7-8 0z', '#58b9ffd0'),
      shock: L('M50-2v7M14 14l5 5M86 14l-5 5', 4, '#fff'),
      cool: F('M84 14l2.500 6 6 2.500-6 2.500-2.500 6-2.500-6-6-2.500 6-2.500z', '#fff'),
      angry: L('M80 14l8 6-8 6M96 14l-8 6 8 6', 3.4, '#e01d1d'),
      sad: F('M34 60q-5 8 0 11q5-3 0-11z', '#58b9ff'),
      worried: F('M80 24q-7 11 0 15q7-4 0-15z', '#58b9ff'),
      hurt: F('M14 12l3 7 7 1-5 5 1 7-6-4-6 4 1-7-5-5 7-1z', '#ffd23f') + F('M86 14l2 6 6 1-4 4 1 6-5-3-5 3 1-6-4-4 6-1z', '#ffd23f'),
      happy: F('M12 16l2 6 6 2-6 2-2 6-2-6-6-2 6-2zM88 20l2 5 5 2-5 2-2 5-2-5-5-2 5-2z', '#fff3a0'),
    }[m] || '';
  if (bare) return back + head + E + lash + front + L(B, 3.6, C.b) + M1 + mus;
  return `<svg viewBox="0 0 100 100" role="img" aria-label="${C.n}"><rect width="100" height="100" rx="18" fill="${C.bg}"/>${back}${shirt}${head}${E}${lash}${front}${L(B, 3.6, C.b)}${M1}${mus}${X}</svg>`;
}
let tab = 'battle',
  soundOpen = false,
  menuOpen = false,
  asking = '',
  undo = null,
  hitNow = false,
  mood = ['', '', '', ''],
  moodT = [0, 0, 0, 0];
const calmFace = i => (S.T[i]?.hp <= 0 ? 'ko' : S.T[i]?.hp < 30 ? 'worried' : 'normal');
function show2(i, m) {
  moodNow[i] = m;
  const k2 = m + S.T[i].ch;
  if (mood[i] === k2) return;
  mood[i] = k2;
  const e = $('av' + i);
  e.innerHTML = face(S.T[i].ch, m);
}
/* each character has its own three joys, three upsets, flying bits and victory move: [face, words, movement] */
const ACT = [
  {
    joy: [
      ['happy', 'Boom! Got you!', 'jump'],
      ['cool', 'Like a colonel!', 'nod'],
      ['tease', 'Want some more?', 'wag'],
    ],
    bad: [
      ['mad', 'You rascal!', 'shake'],
      ['hurt', 'Ouch, my moustache!', 'squash'],
      ['shock', 'Take cover!', 'tremble'],
    ],
    bit: 'M0-9l2.600 5.800 6.400.6-4.800 4.200 1.400 6.200-5.600-3.300-5.600 3.300 1.400-6.200-4.800-4.200 6.400-.6z',
    col: '#ffd23f',
    win: 'At ease! Victory is ours!',
  },
  {
    joy: [
      ['star', 'What a shot!', 'spin'],
      ['tease', 'Kisses!', 'wag'],
      ['cool', 'Pretty deadly!', 'nod'],
    ],
    bad: [
      ['cry', 'My hair is ruined!', 'tremble'],
      ['angry', 'Now you will see!', 'shake'],
      ['shock', 'Oh nooo!', 'squash'],
    ],
    bit: 'M0 8C-14-2-7-11 0-4C7-11 14-2 0 8Z',
    col: '#ff4f7b',
    win: 'Queen of the battlefield!',
  },
  {
    joy: [
      ['star', 'Hoorayyy!', 'jump'],
      ['happy', 'Did that tickle?', 'spin'],
      ['tease', 'Na na na na!', 'wag'],
    ],
    bad: [
      ['cry', 'I am telling mum!', 'tremble'],
      ['mad', 'You are so mean!', 'shake'],
      ['hurt', 'Ow, my nose!', 'squash'],
    ],
    bit: 'M-9-4L-5 0L-9 4ZM9-4L5 0L9 4ZM0-6A6 6 0 1 0 .1-6Z',
    col: '#ff9ad5',
    win: 'I won! I won!',
  },
  {
    joy: [
      ['happy', 'Ho ho ho, kiddo!', 'nod'],
      ['cool', 'Experience, my boy!', 'wag'],
      ['star', 'Just like old times!', 'jump'],
    ],
    bad: [
      ['hurt', 'Oof, my back!', 'squash'],
      ['angry', 'No manners at all!', 'shake'],
      ['shock', 'Where are my glasses?', 'tremble'],
    ],
    bit: 'M-1.500-9h3v3h4v3h-4v8q4-1 5-5l3 3q-3 7-9.500 7t-9.500-7l3-3q1 4 5 5v-8h-4v-3h4z',
    col: '#bfe3ff',
    win: 'Time to dance!',
  },
  {
    joy: [
      ['cool', 'Feel the beat!', 'nod'],
      ['star', "Rock 'n' roll!", 'shake'],
      ['happy', 'Did you see that?', 'jump'],
    ],
    bad: [
      ['mad', 'You cut my song!', 'shake'],
      ['shock', 'No way, man!', 'squash'],
      ['cry', 'My headphones broke!', 'tremble'],
    ],
    bit: 'M-3 6A4 3 0 1 1-3.100 6V-8L7-10V4A4 3 0 1 1 6.900 4V-6L-1-4.500V6Z',
    col: '#d48bff',
    win: 'And that is the encore!',
  },
];
const MOVE = {
  jump: [
    0,
    'translateY(9px) scale(1.7,1.35)',
    'translateY(26px) scale(1.55,1.9)',
    'translateY(6px) scale(1.7,1.4)',
    'translateY(20px) scale(1.6)',
    'scale(1.6)',
  ],
  nod: [0, 'scale(1.6) rotate(10deg)', 'scale(1.6) rotate(-4deg)', 'scale(1.6) rotate(10deg)', 'scale(1.6)'],
  wag: [0, 'scale(1.6) rotate(14deg)', 'scale(1.6) rotate(-10deg)', 'scale(1.6) rotate(14deg)', 'scale(1.6) rotate(-10deg)', 'scale(1.6)'],
  spin: [0, 'scale(1.5) rotateY(180deg)', 'scale(1.6) rotateY(360deg)', 'scale(1.6) rotateY(540deg)', 'scale(1.6) rotateY(720deg)'],
  shake: [0, ...Array.from({ length: 10 }, (_, i) => `scale(1.7) translateX(${i % 2 ? 4 : 0}px)`)],
  tremble: [0, ...Array.from({ length: 14 }, (_, i) => `scale(1.5) translate(${i % 2 ? 2 : 0}px,${i % 3}px)`)],
  squash: [0, 'scale(1.9,.8)', 'scale(1.3,1.8)', 'scale(1.8,1.2)', 'scale(1.6)'],
};
let last = [-1, -1];
function react(i, joy) {
  const A = ACT[S.T[i].ch],
    L = joy ? A.joy : A.bad;
  let n = (Math.random() * 3) | 0;
  if (n === last[i]) n = (n + 1) % 3;
  last[i] = n;
  const [m, say2, mv] = L[n];
  show2(i, m);
  moodT[i] = 2.7;
  const e = $('av' + i),
    b = $('say' + i);
  b.textContent = say2;
  b.hidden = false;
  clearTimeout(b.t);
  b.t = setTimeout(() => (b.hidden = true), 2600);
  if (calm || !e.animate) return;
  e.animate(
    [...MOVE[mv].map(x => ({ transform: x || 'scale(1)' })), { transform: 'scale(1.6)', offset: 0.85 }, { transform: 'scale(1)' }],
    { duration: 1900 },
  );
  for (let k2 = 0; k2 < 7; k2++) {
    const d = document.createElement('div');
    d.className = 'bit';
    d.innerHTML = `<svg viewBox="-12 -12 24 24"><path d="${joy ? A.bit : 'M-2-10L6-10L1-2L7-2L-5 11L-1 1L-7 1Z'}" fill="${joy ? A.col : '#ff4b33'}" stroke="#1c1512" stroke-width="1.500"/></svg>`;
    e.parentElement.append(d);
    d.style[S.T[i].side ? 'right' : 'left'] = '20px';
    const x = sideDir(i) * rnd(10, 125),
      y = rnd(20, 120);
    d.animate(
      [
        { transform: 'scale(.3)', opacity: 1 },
        { transform: `translate(${x}px,${y}px) scale(1.2) rotate(${rnd(-200, 200)}deg)`, opacity: 1, offset: 0.7 },
        { transform: `translate(${x * 1.1}px,${y + 35}px) scale(.6)`, opacity: 0 },
      ],
      { duration: rnd(900, 1600), easing: 'ease-out' },
    ).onfinish = () => d.remove();
  }
}
/* the winner's own show, whole body: salute, kisses, cartwheel, cane dance, guitar */
function figure(i) {
  const C = CH[i],
    cl = ['#3f5a2b', '#8f1f2a', '#ffd23f', '#24336b', '#333a40'][i],
    p = ['#2c401e', '#2b2b33', '#3f7fc9', '#e8e3d6', '#5a3b8f'][i],
    arm = (x, id, extra = '') =>
      `<g id="${id}" style="transform-origin:${x}px 122px"><path d="M${x} 122V158" stroke="${cl}" stroke-width="15" stroke-linecap="round"/><circle cx="${x}" cy="165" r="8" fill="${C.s}"/>${extra}</g>`;
  const cane =
    i === 3 ? '<path d="M112 158V208M112 158q0-10 9-10" stroke="#7a4a20" stroke-width="5" fill="none" stroke-linecap="round"/>' : '';
  const gtr =
    i === 4
      ? '<g id="gtr" style="transform-origin:80px 150px"><path d="M88 142L138 112" stroke="#6b3b17" stroke-width="7" stroke-linecap="round"/><path d="M50 150q-6-16 10-18 12-1 16 6 12-4 16 6 2 14-14 18-6 12-18 8-12-6-10-20z" fill="#e23b2e" stroke="#1c1512" stroke-width="3"/><circle cx="72" cy="150" r="6" fill="#1c1512"/></g>'
      : '';
  return `<svg viewBox="0 0 160 218" class="fig"><ellipse cx="80" cy="211" rx="44" ry="6" fill="#0005"/><g id="fg" style="transform-origin:80px 140px"><g id="lgL" style="transform-origin:68px 168px"><path d="M68 166V200" stroke="${p}" stroke-width="16" stroke-linecap="round"/><path d="M58 206h18" stroke="#1c1512" stroke-width="9" stroke-linecap="round"/></g><g id="lgR" style="transform-origin:92px 168px"><path d="M92 166V200" stroke="${p}" stroke-width="16" stroke-linecap="round"/><path d="M84 206h18" stroke="#1c1512" stroke-width="9" stroke-linecap="round"/></g><rect x="54" y="108" width="52" height="64" rx="16" fill="${cl}"/>${i === 0 ? '<g fill="#ffd23f"><circle cx="68" cy="128" r="4"/><circle cx="68" cy="140" r="4"/></g>' : i === 1 ? '<path d="M54 146h52" stroke="#1c1512" stroke-width="6"/>' : ''}${arm(50, 'aL')}<g id="hd" style="transform-origin:80px 112px"><svg x="30" y="10" width="100" height="104" viewBox="0 0 100 104">${face(i, 'star', true)}</svg></g>${gtr}${arm(110, 'aR', cane)}</g></svg>`;
}
let show3 = [];
function party(i) {
  show3.forEach(a => a.cancel());
  show3 = [];
  if (calm) return;
  const go2 = (id, fr, d) => {
    const e = $(id);
    if (e)
      show3.push(
        e.animate(
          fr.map(x => (typeof x === 'string' ? { transform: x } : x)),
          { duration: d, iterations: Infinity, easing: 'ease-in-out' },
        ),
      );
  };
  if (i === 0) {
    go2(
      'aR',
      ['rotate(0)', { transform: 'rotate(-152deg)', offset: 0.25 }, { transform: 'rotate(-152deg)', offset: 0.75 }, 'rotate(0)'],
      2200,
    );
    go2('lgL', ['rotate(0)', 'rotate(28deg)', 'rotate(0)', 'rotate(0)'], 1100);
    go2('lgR', ['rotate(0)', 'rotate(0)', 'rotate(-28deg)', 'rotate(0)'], 1100);
  }
  if (i === 1) {
    go2('aR', ['rotate(0)', 'rotate(-165deg)', 'rotate(-95deg)', 'rotate(0)'], 1500);
    go2('aL', ['rotate(35deg)', 'rotate(60deg)', 'rotate(35deg)'], 1500);
    go2('fg', ['rotate(-5deg)', 'rotate(5deg)', 'rotate(-5deg)'], 1500);
    go2('hd', ['rotate(8deg)', 'rotate(-8deg)', 'rotate(8deg)'], 750);
  }
  if (i === 2) {
    go2(
      'fg',
      [
        'translateY(0) rotate(0)',
        'translateY(-20px) rotate(180deg) scale(.85)',
        'translateY(0) rotate(360deg)',
        'translateY(-16px) rotate(360deg)',
        'translateY(0) rotate(360deg)',
      ],
      1900,
    );
    go2('aL', ['rotate(150deg)', 'rotate(120deg)', 'rotate(150deg)'], 500);
    go2('aR', ['rotate(-150deg)', 'rotate(-120deg)', 'rotate(-150deg)'], 500);
  }
  if (i === 3) {
    go2('fg', ['translateX(-14px) rotate(-7deg)', 'translateX(14px) rotate(7deg)', 'translateX(-14px) rotate(-7deg)'], 1100);
    go2('aL', ['rotate(120deg)', 'rotate(75deg)', 'rotate(120deg)'], 550);
    go2('aR', ['rotate(-12deg)', 'rotate(12deg)', 'rotate(-12deg)'], 1100);
    go2('hd', ['rotate(10deg)', 'rotate(-10deg)', 'rotate(10deg)'], 550);
  }
  if (i === 4) {
    go2('hd', ['rotate(-8deg)', 'rotate(24deg)', 'rotate(-8deg)'], 420);
    go2('aR', ['rotate(48deg)', 'rotate(72deg)', 'rotate(48deg)'], 210);
    go2('aL', ['rotate(-28deg)', 'rotate(-40deg)', 'rotate(-28deg)'], 420);
    go2('fg', ['translateY(0)', 'translateY(-9px) rotate(-6deg)', 'translateY(0)'], 840);
  }
  const A = ACT[i],
    box = $('faces');
  for (let k2 = 0; k2 < 14; k2++) {
    const d = document.createElement('div');
    d.className = 'bit';
    d.style.left = rnd(4, 94) + '%';
    d.style.top = '100%';
    d.innerHTML = `<svg viewBox="-12 -12 24 24"><path d="${A.bit}" fill="${A.col}"/></svg>`;
    box.append(d);
    show3.push(
      d.animate(
        [
          { transform: 'translateY(0) scale(.6)', opacity: 0 },
          { opacity: 1, offset: 0.2 },
          { transform: `translateY(-210px) rotate(${rnd(-300, 300)}deg) scale(1.3)`, opacity: 0 },
        ],
        { duration: rnd(1500, 2900), delay: -rnd(0, 2500), iterations: Infinity },
      ),
    );
  }
}
function ending(w) {
  rematch = null;
  if (net) againView();
  soundOpen = menuOpen = false;
  const won = w >= 0 && (net ? net.watch || ally(w, net.me) : two() || !w);
  sting(won ? 'win' : 'lose');
  const sad = t => `<div class="lose">${face(t.ch, ['mad', 'shock', 'cry', 'angry', 'cry'][t.ch])}</div>`,
    losers = w < 0 ? [] : S.T.filter((_, i) => !ally(i, w));
  if (w < 0) {
    $('faces').innerHTML = S.T.map(t => `<div class="lose">${face(t.ch, 'ko')}</div>`).join('');
    return;
  }
  const q = S.T[w];
  $('faces').innerHTML =
    (G ? '' : `<div>${figure(q.ch)}</div>`) + `<div class="end"><q>${ACT[q.ch].win}</q>${losers.map(sad).join('')}</div>`;
  party(q.ch);
  const id = landId;
  for (let j = 0; j < 9; j++)
    setTimeout(
      () => {
        if (S.phase === 'over' && id === landId) {
          burst(q.x + rnd(-95, 95), q.y + rnd(95, 150), 26);
          sfx.boom(22);
        }
      },
      700 + j * 480,
    );
}

/* ===== loadouts: three saved sets of six shells for each player, picked while looking at the battlefield ===== */
const MAX = 6,
  LET = ['A', 'B', 'C'],
  BASE = () => (NEU ? [[4, 12, 2, 6, 3, 8], [7, 5, 13, 14, 9, 1], []] : [[4, 12, 11, 2, 9, 3], [7, 2, 5, 13, 14, 8], []]),
  DKEY = NEU ? 'tankdecks2' : 'tankdecks';
let decks = { ch: [(Math.random() * 5) | 0, 1], tk: [0, 0], on: [0, 0], d: [BASE(), BASE()] },
  seat = 0,
  look = null,
  full = false;
try {
  const o = JSON.parse(localStorage.getItem(DKEY) || localStorage.getItem('tankdecks') || 'null');
  if (o && o.d && o.d.length === 2)
    decks = {
      ch: [0, 1].map(i => clamp((o.ch || [0, 1])[i] | 0, 0, 4)),
      tk: [0, 1].map(i => clamp((o.tk || [0, 0])[i] | 0, 0, 3)),
      on: [0, 1].map(i => clamp(o.on[i] | 0, 0, 2)),
      d: o.d.map(p => [0, 1, 2].map(j => [...new Set((p[j] || []).filter(k => k > 0 && k < 15))].slice(0, MAX)).map(trimDeck)),
    };
} catch {}
const keepDecks = () => {
  try {
    localStorage.setItem(DKEY, JSON.stringify(decks));
  } catch {}
};
/* choose one of two weapons to upgrade */
function upView() {
  const on = !!offer && S.phase === 'roll';
  $('up2').hidden = !on;
  if (!on) return;
  const t = S.T[meI()];
  $('upt').textContent = (two() && !net ? name(meI()) + ': c' : 'C') + 'hoose an upgrade';
  $('upc').innerHTML = offer
    .map(g => {
      const d = DEF[g];
      if (d)
        return `<button type="button" class="upg def" style="--c:${d.col}" data-i="${g}"><span class="pic">${d.e}</span><span class="tx"><b>${d.k}</b><span>${d.t}</span><em>${d.s}</em></span></button>`;
      const lv = t.lv[g] + 1;
      return `<button type="button" class="upg lv${lv}" style="--c:${GUNS[g].col}" data-i="${g}"><span class="pic">${G ? `<img alt="" src="${G.icon(g)}">` : ''}</span><span class="tx"><b>${gunName(g, lv)} ${'★'.repeat(lv)}</b><span>${UPS[g][2]}</span><em>${hurtText(g, lv - 1)} ▸ ${hurtText(g, lv)}</em></span></button>`;
    })
    .join('');
}
const cur = () => decks.d[seat][decks.on[seat]];
function arm(i, list, ch, tk = 0) {
  const t = S.T[i];
  t.ch = clamp(ch | 0, 0, 4);
  list = list.filter(k => Number.isInteger(k) && k > 0 && k < 15).slice(0, MAX);
  list = trimDeck(list);
  if (NEU) {
    const full2 = t.hp >= t.max;
    t.tk = clamp(tk | 0, 0, TANKS.length - 1);
    t.max = Math.round((S.R[i] || t).max * TANKS[t.tk].hp);
    t.gd = TANKS[t.tk].gd;
    t.hp = full2 ? t.max : Math.min(t.hp, t.max);
  }
  t.deck = [0, ...list];
  t.ammo = GUNS.map((g, k) => (k === 0 ? 99 : list.includes(k) ? g.n : 0));
  t.armed = true;
}
function pickDeck(i) {
  seat = i;
  look = null;
  full = false;
  undo = null;
  soundOpen = menuOpen = false;
  S.phase = 'deck';
  view();
}
function deckView() {
  const d = cur(),
    home = dtry != null ? dhome : S.phase === 'menu',
    solo = home || (!two() && !net);
  $('deck').className = 'sheet' + (solo ? ' solo' : '') + (home ? ' home' : '');
  if (!solo)
    $('dpics').innerHTML = CH.map(
      (q, i) =>
        `<button type="button" data-i="${i}" aria-pressed="${i === decks.ch[seat]}">${face(i, i === decks.ch[seat] ? 'happy' : 'normal')}<span translate="no">${q.n}</span></button>`,
    ).join('');
  $('dname').textContent = home ? 'Deck builder' : two() && !net ? name(seat) + ': your deck' : 'Your deck';
  $('dcount').textContent = d.length + ' / ' + MAX;
  $('dc2').textContent = home ? d.length + ' / ' + MAX + ' in deck' : '';
  if (NEU) {
    $('dcount').textContent = priceOf(d) + ' / ' + POINTS;
    $('dc2').textContent = home ? 'Points ' + priceOf(d) + ' / ' + POINTS : '';
    $('dc2').className = $('dcount').className = 'pts';
    $('dtanks').hidden = solo;
    if (!solo) $('dtanks').innerHTML = tankRow(seat);
  }
  $('dtabs').innerHTML = decks.d[seat]
    .map(
      (q, j) =>
        `<button type="button" data-i="${j}" class="${q.length ? '' : 'empty'}" aria-pressed="${j === decks.on[seat]}">${q.length ? 'Deck ' + LET[j] + (home && j === decks.on[seat] ? `<small>${NEU ? 'Points ' + priceOf(q) + ' / ' + POINTS : q.length + ' / ' + MAX}</small>` : '') : '+ New deck'}</button>`,
    )
    .join('');
  const put = (id, h) => {
      if ($(id).last !== h) {
        $(id).last = h;
        $(id).innerHTML = h;
      }
    },
    bin =
      '<svg viewBox="0 0 24 24" fill="none" stroke="#fff" stroke-width="2.400" stroke-linecap="round" aria-hidden="true"><path d="M4 7h16M9 7V4h6v3M6 7l1 13h10l1-13M10 11v5M14 11v5"/></svg>';
  put(
    'dslots',
    gunBtn(GUNS[0], 0, look === 0, true, 99).replace('class="card"', 'class="card lock"') +
      Array.from({ length: MAX }, (_, j) =>
        d[j] ? deckCard(d[j], look === d[j], true, GUNS[d[j]].n) : '<div class="slot" aria-hidden="true">+</div>',
      ).join('') +
      `<button type="button" class="red" data-del="1" ${d.length ? '' : 'disabled'}>${bin}Delete</button>`,
  );
  put(
    'dgrid',
    [...GUNS.keys()]
      .filter(i => i && i < 15 && !d.includes(i))
      .map(i => deckCard(i, look === i, true, GUNS[i].n))
      .join(''),
  );
  $('dinfo').innerHTML = undo
    ? `Deck ${LET[undo.j]} deleted. <button type="button" class="mini" id="undo">Undo</button>`
    : look != null
      ? `<span><b>${GUNS[look].k}</b> ${GUNS[look].t.replace(/^./, q => q.toUpperCase())}.<small>${'Damage ' + GUNS[look].d + (count(look) > 1 ? ' × ' + count(look) : '')} · ${GUNS[look].n >= 99 ? 'endless' : GUNS[look].n + ' per battle'}</small></span>` +
        (look
          ? d.includes(look)
            ? '<button type="button" class="red" id="put">Take out</button>'
            : NEU && d.length < MAX && priceOf(d) + COST[look] > POINTS
              ? '<button type="button" id="put" disabled>Too many points</button>'
              : d.length < MAX
                ? '<button type="button" id="put">Add</button>'
                : '<button type="button" id="put" disabled>Deck full</button>'
          : '<button type="button" id="put" disabled>Always in</button>')
      : d.length
        ? 'Tap a card to try it.'
        : '<b>New deck.</b> Tap a card to see it, then add up to 6.';
  $('dgo').disabled = !d.length;
}
const BIO = [
  'The Colonel. Loud voice, louder moustache.',
  'The Ace. Never misses, never ruins her hair.',
  'The Rookie. Small pilot, huge cannon.',
  'The Captain. Older than the tank he drives.',
  'The Rocker. Fights to his own beat.',
];
const gdeg = () => {
  const g = guard();
  if (g >= 0) $('gdeg').innerHTML = Math.round(S.A[g].ang) + '°<small>angle</small>';
};
function guardView() {
  const g = guard(),
    q = S.A[g],
    hot = S.phase === 'fly' && !airUsed && shells.some(s => s.by !== g && !GUNS[s.g].laser),
    las = S.phase === 'fly' && shells.some(s => GUNS[s.g].laser);
  const n = q.ammo;
  $('ginf').textContent =
    (two() && !net ? CH[S.T[g].ch].n + ', defend! ' : '') +
    (las
      ? 'Lasers cannot be stopped!'
      : hot
        ? 'Tap in the green ring!'
        : airUsed && S.phase === 'fly'
          ? 'Defence used'
          : 'Get ready: aim your laser');
  $('flak').disabled = !hot;
  $('flak').classList.toggle('hot', hot);
  $('flak').firstChild.textContent = 'Laser';
  $('flak').lastElementChild.textContent = n + (n === 1 ? ' left' : ' left');
  gdeg();
}
function pauseView() {
  const play = ['aim', 'charge', 'ai', 'fly', 'settle', 'move', 'roll', 'sync', 'raid'].includes(S.phase),
    ask = asking;
  $('ptitle').textContent =
    ask === 'quit' ? (S.Q ? 'Finish practice?' : 'Give up?') : ask === 'exit' ? 'Leave the battle?' : net ? 'Menu' : 'Paused';
  $('ptext').textContent = ask
    ? net && net.watch
      ? 'You only watch. The battle goes on without you.'
      : net
        ? crowd()
          ? 'Your tank is destroyed. The others play on.'
          : 'Your friend wins this battle.'
        : ask === 'exit'
          ? 'This battle will not be saved.'
          : two()
            ? CH[S.T[1 - S.turn].ch].n + ' wins this battle.'
            : S.Q
              ? 'Your points count.'
              : 'The enemy wins this battle.'
    : net
      ? 'The battle keeps running online.'
      : '';
  $('ptext').hidden = !$('ptext').textContent;
  $('presume').hidden = !!ask;
  document.querySelector('#pause .grid').hidden = !!ask;
  document.querySelector('#pause .ask').hidden = !ask;
  $('pyes').textContent = ask === 'exit' ? 'Leave' : S.Q ? 'Finish' : 'Give up';
  $('pno').textContent = S.Q ? 'Keep going' : 'Keep fighting';
  $('pquit').hidden = !play || (!!net && (net.watch || net.out.has(net.me) || S.T[net.me].hp <= 0));
  $('pagain').hidden = !!net || !play;
}
function giveUp() {
  if (S.Q) {
    menuOpen = soundOpen = false;
    asking = '';
    shells = [];
    beamL = 0;
    trainOver();
    return;
  }
  if (net) {
    netQuit();
    return;
  }
  lost(two() ? S.turn : 0);
}
function lost(i) {
  endTry();
  if (S.phase === 'guide' || demo) S = JSON.parse(keep);
  demo = false;
  shells = [];
  beamL = 0;
  plane = null;
  held = 0;
  pow = 0;
  menuOpen = soundOpen = false;
  S.T[i].hp = 0;
  S.T[i].net = 0;
  feelNow(i);
  burst(S.T[i].x, S.T[i].y + 12, 95);
  sfx.boom(128);
  close();
}
const feelNow = i => {
  show2(i, 'ko');
  moodT[i] = 9;
};
function exitNow() {
  endTry();
  menuOpen = soundOpen = false;
  asking = '';
  if (net && net.watch) {
    leave();
    return;
  }
  if (net) {
    netQuit();
    setTimeout(() => {
      if (net) leave();
    }, 500);
    return;
  }
  demo = false;
  shells = [];
  texts = [];
  parts = [];
  ai = null;
  held = 0;
  pow = 0;
  beamL = 0;
  plane = null;
  say('', 0);
  trainStop();
  S.phase = 'menu';
  tab = 'battle';
  lastTrail = [];
  land();
  view();
}
function heroView() {
  const i = decks.ch[0];
  $('hname').textContent = CH[i].n;
  $('hbio').textContent = BIO[i];
  $('hpics').innerHTML = CH.map(
    (q, j) =>
      `<button type="button" data-i="${j}" aria-pressed="${j === i}">${face(j, j === i ? 'happy' : 'normal')}<span translate="no">${q.n}</span></button>`,
  ).join('');
  if (NEU) {
    $('tanks').hidden = $('tinfo').hidden = false;
    $('tanks').innerHTML = tankRow(0);
    $('tinfo').textContent = TANKS[decks.tk[0]].t;
    if (S.phase === 'menu' && S.T[0]) Object.assign(S.T[0], { tk: decks.tk[0], gd: TANKS[decks.tk[0]].gd });
  }
  if ($('hemos').dataset.i !== i + (G ? 'g' : '')) {
    $('hemos').dataset.i = i + (G ? 'g' : '');
    $('hemos').innerHTML = emoRow(i);
  }
}
function audioView() {
  for (const q of ['menu', 'battle', 'fx']) {
    const e = $('v_' + q),
      v = Math.round(AU[q] * 100);
    e.value = v;
    e.style.setProperty('--v', v + '%');
    e.nextElementSibling.textContent = AU.on[q] ? '' : 'off';
    document.querySelector('.tg[data-k=' + q + ']').setAttribute('aria-pressed', AU.on[q]);
  }
  const any = AU.on.menu || AU.on.battle || AU.on.fx;
  $('mute').textContent = any ? 'Mute all' : 'Sound on';
  $('aclose').hidden = !soundOpen;
  $('upd').hidden = S.phase !== 'menu' || !!net; // never in the middle of a battle
  $('ver').textContent = typeof EDITION === 'number' && EDITION ? 'Version ' + EDITION : '';
  $('langs').innerHTML = Object.entries(LANGS)
    .map(([k, n]) => `<button type="button" lang="${k}" data-l="${k}" aria-pressed="${k === lang}">${n}</button>`)
    .join('');
}
function navView() {
  const pic = (s, a) => (s ? `<img alt="" src="${s}">` : a),
    d = decks.d[0][decks.on[0]],
    three = [0, 1, 2].map(j => d[j] ?? [2, 9, 4][j]);
  $('nav').innerHTML = [
    ['battle', 'Battle', pic(G && G.tank(), '')],
    [
      'deck',
      'Deck',
      `<span class="fan">${three.map(g => `<i style="--c:${GUNS[g].col};${G ? `background-image:url(${G.icon(g)})` : ''}"></i>`).join('')}</span>`,
    ],
    ['heroes', 'Heroes', G ? pic(G.portrait(decks.ch[0], 'happy')) : ''],
    [
      'friends',
      'Friends',
      '<svg viewBox="0 0 24 24" fill="#8fd0ff" stroke="#0b1f45" stroke-width="1.200" aria-hidden="true"><circle cx="16.500" cy="8" r="3.600"/><path d="M10.500 20q0-7 6-7t6 7z"/><circle cx="8" cy="7" r="4.300" fill="#ffd23f"/><path d="M1 20.500q0-8 7-8t7 8z" fill="#ffd23f"/></svg><em hidden></em>',
    ],
    [
      'sound',
      'Settings',
      '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" aria-hidden="true"><circle cx="12" cy="12" r="5.200" stroke-width="3.600"/><path stroke-width="3.400" stroke-linecap="round" d="M12 2.300v2.200M12 19.500v2.200M2.300 12h2.200M19.500 12h2.200M5.100 5.100l1.600 1.600M17.300 17.300l1.600 1.600M5.100 18.900l1.600-1.600M17.300 6.700l1.600-1.600"/></svg>',
    ],
  ]
    .map(([k2, n, h]) => `<button type="button" data-t="${k2}" aria-pressed="${tab === k2}"><span class="ic">${h}</span>${n}</button>`)
    .join('');
}
function go() {
  const d = [...cur()];
  if (!d.length) return;
  const i = net ? net.me : seat;
  arm(i, d, decks.ch[seat], decks.tk[seat]);
  if (net) send({ deck: { id: net.id, g: d, ch: decks.ch[seat], tk: decks.tk[seat] } });
  else if (two()) {
    if (!seat) {
      pickDeck(1);
      return;
    }
  } else
    arm(
      1,
      GUNS.map((_, k) => [Math.random(), k])
        .slice(1, 15)
        .sort((a, b) => a[0] - b[0])
        .map(q => q[1])
        .filter((k, _, l) => !NEU || trimDeck(l).slice(0, MAX).includes(k))
        .slice(0, MAX),
      (decks.ch[0] + 1 + ((Math.random() * 4) | 0)) % 5,
      (Math.random() * TANKS.length) | 0,
    );
  S.phase = 'x';
  /* the ammo screen comes by itself only before the very first battle */
  if (shotsDone()) {
    if (net) send({ rdy: net.id });
    turn(true);
  } else guide();
}

/* ===== guide before each battle: every shell is really fired on this battlefield ===== */
const TIPS = [
  'Use it when you are not sure.',
  'Freeze an enemy that has strong cards left.',
  'Hit first, then the enemy has to guess.',
  'Shoot high so the pieces fall around the enemy.',
  'Enemy behind a hill? Lower the barrel and shoot straight.',
  'A direct hit burns on, even if they drive away.',
  'Aim a little short so it bounces into them.',
  'Enemy behind a wall? Lower the barrel.',
  'Best up close, where all four hit.',
  'Shoot high and it finds the way.',
  'Needs no power. With a hill in the way, bounce it off the plate above.',
  'Needs no power. Point the barrel right at the enemy.',
  'Great for an enemy in a deep pit.',
  'After it, the angle stays the same, so shoot again.',
  'Low on health? Spoil their next shot.',
];
const ANG = { 4: [25, 35, 15, 45], 7: [20, 30, 12, 40, 50], 6: [35, 45, 25, 55], 3: [62, 70, 55, 78], 9: [62, 70, 55] };
const aimLaser = (i, g) => {
  let b = [1e9, 45, 1];
  for (let a = -5; a <= 80; a += 0.5) {
    const d = trial(i, a, 1, g);
    if (d < b[0]) b = [d, a, 1];
  }
  return b;
};
function plan(i, g) {
  if (GUNS[g].laser) return aimLaser(i, g);
  noPl = true;
  try {
    return plan2(i, g);
  } finally {
    noPl = false;
  }
}
function plan2(i, g) {
  let b = [1e9, 55, 0.6];
  for (const a of ANG[g] || [55, 65, 45, 75, 35, 82]) {
    for (let p = 0.05; p <= 1; p += 0.01) {
      const d = trial(i, a, p, g);
      if (d < b[0]) b = [d, a, p];
    }
    if (b[0] < 18) break;
  }
  return b;
}
/* green zone: exactly the powers that hit the enemy tank with this shell, from here, at the angle the barrel has now.
   [from, to, best, kind]: kind '' = there is one, 'no' = none at this angle: seekGreen turns the barrel to the nearest angle that has one */
let zone = [0, 0, 0.5, 'no'],
  zkey = '',
  zbase = '',
  zd = 1e9, // how close the best power at this angle comes
  znear = ['', 0]; // no angle hits exactly from here: take what comes this close
/* the shell leaves the barrel this much later, when the bar has filled up to p */
const later = p => Math.max(0, p - (S.phase === 'charge' ? pow : 0)) * CHARGE;
const lim0 = (g, base) => Math.max(g === 12 ? 9 : 0, znear[0] === base ? znear[1] : 0); // the bomber only has to land close by
function findZone() {
  const t = S.T[S.turn],
    i = S.turn,
    g = t.gun,
    a = +(t.a + (GUNS[t.gun].laser ? 0 : wob(t))).toFixed(2),
    base = [
      S.n,
      i,
      S.Q ? 'q' + (S.Q[S.qi] || {}).id : target(i),
      t.dir,
      g,
      t.lv[g],
      Math.round(t.x * 10),
      S.wind,
      S.rs,
      S.B.map(b => b.hp > 0).join(''),
    ].join(),
    key = base + '/' + a + (S.Q && moving(S.Q[S.qi]) ? '/' + Math.round((S.pt || 0) * 6) : ''); // a moving target takes its green along
  if (key === zkey) return;
  zkey = key;
  zbase = base;
  if (GUNS[g].laser) {
    /* a beam needs no power, but a steady hand: let go in the green and it goes exactly where the barrel points */
    const c = clamp(0.36 + Math.abs((S.Q ? S.Q[S.qi] || t : S.T[target(i)]).x - t.x) / 4200 + wob(t) * 0.03, 0.2, 0.86);
    const was = noPl;
    noPl = true;
    const old = ahead;
    if (S.Q) ahead = later(c);
    zd = trial(i, a, 1, g);
    ahead = old;
    noPl = was;
    zone = [c - 0.06, c + 0.06, c, zd <= lim0(g, base) ? '' : 'no'];
    return;
  }
  zd = 1e9;
  const was = noPl;
  noPl = true;
  try {
    const L = [],
      N = 80,
      at = k => 0.03 + (0.97 * k) / N,
      many = g === 3 ? count(3, t.lv[3]) : salvo(i, g),
      off = many % 2 ? 0 : 0.5, // an even number has no shell in the middle: go by the two next to it
      hit = p => {
        if (S.Q) ahead = later(p);
        return !off
          ? trial(i, a, p, g)
          : g === 3
            ? Math.min(trial(i, a, p, g, -17), trial(i, a, p, g, 17))
            : Math.min(trial(i, ...aside(a, p, g, -off), g), trial(i, ...aside(a, p, g, off), g));
      };
    for (let k = 0; k <= N; k++) L.push(hit(at(k)));
    /* look closer round the best three places */
    const low = L.map((d, k) => [d, k])
      .filter(([d, k]) => d < 260 && d <= (L[k - 1] ?? 1e9) && d <= (L[k + 1] ?? 1e9))
      .sort((x, y) => x[0] - y[0])
      .slice(0, 3);
    let best = null;
    for (const [, k] of low) {
      let p0 = at(k),
        d0 = L[k];
      for (let st = 0.6 / N; st > 0.0008 && d0 > 0; st /= 2)
        for (const q of [p0 - st, p0 + st])
          if (q >= 0.03 && q <= 1) {
            const d = hit(q);
            if (d < d0) [p0, d0] = [q, d];
          }
      zd = Math.min(zd, d0);
      const lim = lim0(g, base);
      if (d0 > lim) continue;
      let lo = p0,
        hi = p0;
      while (lo - 0.002 >= 0.03 && hit(lo - 0.002) <= lim) lo -= 0.002;
      while (hi + 0.002 <= 1 && hit(hi + 0.002) <= lim) hi += 0.002;
      if (!best || hi - lo > best[1] - best[0]) best = [lo, hi, lim ? p0 : (lo + hi) / 2, ''];
    }
    if (best) {
      zone = best;
      return;
    }
  } finally {
    noPl = was;
    if (S.Q) ahead = 0;
  }
  zone = [0, 0, 0.5, 'no'];
}
/* there is always a green: when this shell cannot hit at the angle of the barrel, the barrel goes to the nearest angle that can */
let seek = null,
  aimHold = false; // a finger is on the battlefield
function seekGreen() {
  const t = S.T[S.turn];
  if (
    !mine() ||
    (S.tr && !S.tr.help) ||
    demo ||
    !t ||
    held ||
    ride ||
    aimHold ||
    menuOpen ||
    soundOpen ||
    (net && net.hold) ||
    $('play').hidden ||
    t.jam // hit by the shaker: no help for this shot
  )
    return (seek = null);
  if (seek && seek.to != null) {
    const d = seek.to - t.a;
    t.a = Math.abs(d) < 3 ? seek.to : t.a + Math.sign(d) * Math.max(3, Math.abs(d) * 0.3);
    if (t.a === seek.to) seek = null;
    deg();
    return;
  }
  findZone();
  if (!zone[3]) return (seek = null);
  const laser = !!GUNS[t.gun].laser;
  if (!seek || seek.base !== zbase || seek.a !== t.a) {
    const l = [];
    for (let a = -5; a <= 88; a += laser ? 0.5 : 2) l.push(a);
    seek = { base: zbase, a: t.a, wait: 6, l: l.sort((x, y) => Math.abs(x - t.a) - Math.abs(y - t.a)), best: [1e9, t.a] };
  }
  if (seek.wait-- > 0) return; // still turning: wait a moment
  const a0 = t.a,
    T1 = performance.now();
  while (seek.l.length && performance.now() - T1 < 9) {
    t.a = seek.l.shift();
    findZone();
    if (zd < seek.best[0]) seek.best = [zd, t.a];
    if (!zone[3]) {
      seek.to = t.a;
      break;
    }
  }
  if (seek.to == null && !seek.l.length) {
    znear = [seek.base, seek.best[0] + 1];
    seek.to = seek.best[1];
  }
  t.a = a0;
  zkey = '';
  findZone();
}
setInterval(seekGreen, 40);
/* the green on the bar is at least this wide, so that a finger can hit it */
const GREEN = 0.056,
  greenOf = () => {
    const w = Math.max(0, GREEN * (S.T[S.turn].fog ? 0.5 : 1) - (zone[1] - zone[0])) / 2;
    return [Math.max(0, zone[0] - w), Math.min(1, zone[1] + w)];
  };
/* let go anywhere in the green and the shell hits: the place in the green is carried over to the powers that really hit */
function sure2(p) {
  const t = S.T[S.turn],
    [l, r] = greenOf(),
    seen = !zone[3];
  if (S.tr && !S.tr.help) return p; // practice without help
  if (t.jam) return p; // no green after the shaker: it goes where the shaking barrel points
  if (GUNS[t.gun].laser) {
    /* outside the green the beam goes too low or too high */
    if (p < l || p > r) t.a = clamp(t.a + (p < l ? p - l : p - r) * 18, -5, 88);
    return p;
  }
  if (!seen || p < l || p > r) return p;
  findZone(); // the barrel may have shaken a little since the green was drawn
  const [lo, hi, , k] = zone;
  if (k) return p;
  const want = clamp(lo + ((hi - lo) * (p - l)) / (r - l), lo + (hi - lo) * 0.1, hi - (hi - lo) * 0.1);
  /* a platform may just touch this path: take the nearest one in the green that is clear */
  const p2 = arrives(want) ? want : inGreen(lo, hi, want).find(arrives);
  if (p2 != null) return p2;
  /* the whole green is blocked at this very moment: raise or lower the barrel a little and go past the platform */
  const a0 = t.a;
  for (const d of [2, -2, 4, -4, 7, -7, 10, -10, 14, -14]) {
    t.a = clamp(a0 + d, -5, 88);
    findZone();
    const p3 = zone[3] ? null : inGreen(zone[0], zone[1], zone[2]).find(arrives);
    if (p3 != null) return p3;
  }
  t.a = a0;
  return want;
}
/* the powers of the green zone, from the one that was meant outwards */
const inGreen = (lo, hi, want) =>
  Array.from({ length: 13 }, (_, j) => lo + (hi - lo) * (0.06 + 0.88 * (j / 12))).sort((x, y) => Math.abs(x - want) - Math.abs(y - want));
/* does the shell really arrive with this power, moving platforms included? */
function arrives(p) {
  const i = S.turn,
    t = S.T[i],
    g = t.gun,
    a = +(t.a + wob(t)).toFixed(2),
    many = g === 3 ? count(3, t.lv[3]) : salvo(i, g),
    lim = lim0(g, zbase);
  if (many % 2) return trial(i, a, p, g) <= lim;
  return g === 3
    ? Math.min(trial(i, a, p, g, -17), trial(i, a, p, g, 17)) <= lim
    : Math.min(trial(i, ...aside(a, p, g, -0.5), g), trial(i, ...aside(a, p, g, 0.5), g)) <= lim;
}
let zShown = '';
function zoneView() {
  const on = mine() || (S.phase === 'charge' && (!net || S.turn === net.me)),
    u = $('pow').children[1],
    t = S.T[S.turn];
  /* the shaker takes the green away for one shot */
  if (!on || t.jam) {
    u.hidden = true;
    u.classList.remove('wait');
    return;
  }
  findZone();
  u.hidden = !!zone[3] || (!!S.tr && !S.tr.help);
  const [l, r] = greenOf();
  u.style.left = l * 100 + '%';
  u.style.width = (r - l) * 100 + '%';
  /* a moving platform will be in the way if the shot is fired now: yellow instead of green */
  let wall = false;
  if (!zone[3]) {
    const old = ahead;
    /* some power must be clear when the bar comes into the green and also when it leaves it */
    const now = S.phase === 'charge' ? pow : 0;
    wall =
      !GUNS[t.gun].laser &&
      ![l, (l + r) / 2, r].every(e => {
        ahead = Math.max(0, e - now) * CHARGE;
        return [0.5, 0.25, 0.75, 0.06, 0.94].some(f => arrives(zone[0] + (zone[1] - zone[0]) * f));
      });
    ahead = old;
  }
  u.classList.toggle('wait', wall);
  if (S.phase === 'aim' && !t.ice && !t.fog) infoView(wall);
}
function infoView(wall) {
  const t = S.T[S.turn],
    n = gunName(t.gun, t.lv[t.gun]) + ' ' + hurtText(t.gun, t.lv[t.gun]),
    x =
      S.tr && !S.tr.help
        ? shotsDone() > 4
          ? ''
          : n + ': no green, double points'
        : zone[3]
          ? 'The barrel turns to where this shell can hit'
          : wall
            ? 'Yellow: a platform is in the way, wait a moment'
            : shotsDone() > 4
              ? ''
              : n + (crowd() ? ' at ' + S.T[target(S.turn)].nm + ' · tap others' : ': set the angle, let go in the green');
  if (zShown !== x || $('info').dataset.x !== x) {
    zShown = x;
    $('info').dataset.x = x;
    $('info').textContent = x;
  }
}
setInterval(() => {
  if (['aim', 'charge'].includes(S.phase) && !demo && !$('play').hidden) zoneView();
}, 110);
// how much of the path is drawn, by level: easy, medium, hard, two players and online
/* the aiming dots. Hard, practice, two players and online: a few that fade out and only show the direction.
   Medium: about half of the way. Easy: the whole way to the target */
const SEE = 125,
  REACH = () => (net || S.Q || S.mode > 1 ? 0 : S.mode === 1 ? 0.5 : 1);
function aimDots() {
  const t = S.T[S.turn],
    part = t.jam ? 0 : REACH(),
    old = noPl;
  /* green means that the shell gets past the platforms; only when it is yellow the dots show where it is stopped */
  if (part && !$('pow').children[1].classList.contains('wait')) noPl = true;
  const q = path()[0],
    out = [];
  noPl = old;
  if (!part) {
    let was = -99;
    for (const [x, y] of q) {
      const d = Math.hypot(x - t.x, y - t.y - 33) - 52;
      if (d > SEE) break;
      if (d < 4 || d - was < 19) continue;
      was = d;
      out.push([x, y, (1 - d / SEE) ** 0.8]);
    }
    return out;
  }
  let all = 0;
  const way = q.map(([x, y], j) => (all += j ? Math.hypot(x - q[j - 1][0], y - q[j - 1][1]) : 0)),
    end = part === 1 ? all : Math.min(all, Math.max(260, Math.abs(S.T[target(S.turn)].x - t.x) * 0.6));
  let next = 10;
  for (let j = 0; j < q.length && way[j] <= end; j++) {
    if (way[j] < next) continue;
    next = way[j] + 28;
    out.push([...q[j], part === 1 ? 0.95 : 0.95 * (1 - way[j] / end) ** 0.5]);
  }
  return out;
}
function path() {
  const t = S.T[S.turn],
    s = launch(S.turn, t.a + wob(t), S.phase === 'charge' ? Math.max(0.03, pow) : zone[2], t.gun),
    q = [];
  let r;
  while (!(r = advance(s))) q.push([s.x, s.y]);
  return [q, s.x, s.y, r];
}
function calmDown() {
  moodT = [0, 0, 0, 0];
  S.T.forEach((_, i) => {
    const e = $('say' + i);
    if (e) e.hidden = true;
  });
}
function guide() {
  keep = JSON.stringify(S);
  S.phase = 'guide';
  gsel = 0;
  show();
}
let dtry = null,
  dhome = false,
  runs = 0,
  hush = false;
/* deck screen: play the chosen card for real in the strip above the deck, again and again */
function tryCard(i) {
  if (dtry == null) {
    keep = JSON.stringify(S);
    dhome = S.phase === 'menu';
  }
  dtry = i;
  runs = 0;
  document.body.classList.add('try');
  again();
}
function again() {
  gsel = dtry;
  show();
}
function endTry() {
  document.body.classList.remove('try');
  if (dtry == null) return;
  dtry = null;
  demo = false;
  hush = false;
  S = JSON.parse(keep);
  shells = [];
  lastTrail = [];
  rings = [];
  texts = [];
  plane = null;
  beamL = 0;
  calmDown();
  say('', 0);
}
/* for the deck: pick a moment and a clear way, so the plates do not spoil the demonstration */
function clearWay(i, g) {
  if (GUNS[g].laser) {
    for (let j = 0; j < 9; j++) {
      S.pt = j * 1.7;
      gplan = plan(i, g);
      if (gplan[0] < 30) return;
    }
    return;
  }
  if (g !== 2 && g !== 7 && trial(i, gplan[1], gplan[2], g) > 30) S.C.forEach(q => (q.hp = 0));
}
function show() {
  S = JSON.parse(keep);
  shells = [];
  lastTrail = [];
  rings = [];
  texts = [];
  demo = true;
  const i = net ? net.me : 0,
    t = S.T[i];
  S.turn = i;

  gplan = plan(i, gsel);
  if (dtry != null) clearWay(i, gsel);
  t.gun = gsel;
  t.a = gplan[1];
  t.ammo[gsel] = 9;
  view();
  fire(gplan[2]);
  say('', 0);
}
function endGuide() {
  calmDown();
  demo = false;
  S = JSON.parse(keep);
  shells = [];
  lastTrail = [];
  texts = [];
  say('', 0);
  if (S.phase === 'x') {
    if (net) send({ rdy: net.id });
    turn(true);
  } else view();
}
const deckCard = (i, sel, on, n) =>
  gunBtn(GUNS[i], i, sel, on, n).replace(/<\/button>$/, NEU && i ? `<i class="cost">${COST[i]}</i></button>` : '</button>');
const tankRow = s =>
  TANKS.map(
    (q, j) =>
      `<button type="button" data-i="${j}" aria-pressed="${j === decks.tk[s]}">${G ? `<img alt="" src="${G.tank(j)}">` : ['⚙️', '🛡️', '🔩', '💨'][j]}<span>${q.k}</span></button>`,
  ).join('');
const gunBtn = (g, i, sel, on, n, lv = 0) =>
  G
    ? `<button type="button" class="card${lv ? ' lv' + lv : ''}" style="--c:${g.col}" data-i="${i}" aria-pressed="${sel}" ${on ? '' : 'disabled'}><img alt="" src="${G.icon(i)}"><em>${hurtText(i, lv)}</em>${lv ? `<i class="stars">${'★'.repeat(lv)}</i>` : ''}<span class="nm"><span>${g.k} </span><b>${n >= 99 ? '∞' : fa(n)}</b></span></button>`
    : `<button type="button" data-i="${i}" aria-pressed="${sel}" ${on ? '' : 'disabled'}><span class="top"><svg viewBox="0 0 36 18" aria-hidden="true"><path d="M${18 - g.r / 7} ${9 - g.r / 14}h${g.r / 7}q${g.r / 8} 0 ${g.r / 5} ${g.r / 14}q-${g.r / 13} ${g.r / 14}-${g.r / 5} ${g.r / 14}h-${g.r / 7}z" fill="${g.col}" stroke="#1b1f10" stroke-width="1.5"/></svg><em>${hurtText(i)}</em></span><span class="nm"><span>${g.k} </span><b>${n >= 99 ? '∞' : fa(n)}</b></span></button>`;
function guideView() {
  const g = GUNS[gsel];
  const T = JSON.parse(keep).T,
    own = t => t.deck,
    mineD = net ? own(T[net.me]) : two() ? [...new Set([...own(T[0]), ...own(T[1])])].sort((a, b) => a - b) : own(T[0]);
  $('ggrid').style.gridTemplateColumns = mineD.length > 8 ? '' : `repeat(${Math.max(5, mineD.length)},minmax(0,1fr))`;
  $('ggrid').className = mineD.length > 8 ? 'guns' : 'guns hand';
  $('ggrid').innerHTML = mineD.map(i => gunBtn(GUNS[i], i, i === gsel, true, GUNS[i].n)).join('');
  $('gtxt').innerHTML =
    `<b>${g.k}</b> ${g.t}.<br><b>${gplan[0] > 45 ? 'No way through from here. Try after the next move.' : 'From here: ' + gplan[1] + '°' + (g.laser ? '' : ', power about ' + Math.round(gplan[2] * 100))}</b>`;
  $('gok').textContent = JSON.parse(keep).phase === 'x' ? 'Start battle' : 'Back to battle';
}
