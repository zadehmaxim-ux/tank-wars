/* ===== five big faces per character, to send during a battle, and the choice at the end of one ===== */
const EMO = ['mad', 'star', 'tease', 'cry', 'threat'],
  /* every hero has five little scenes of their own: words, mood of the face, how the face moves,
     the thing (and how it moves), what flies about (and where to), and for some one short word in fancy letters.
     The picture has to say it all; the sentence is only read out to people who cannot see it */
  EMOX = [
    [
      ['My moustache is on fire!', 'mad', 'rage', '🔥', 'lip', '💨', 'up'],
      ['Give me a medal!', 'star', 'hop', '🎖️', 'swing', '✨', 'out'],
      ['Popcorn! What a show!', 'tease', 'chew', '🍿', 'hold', '🍿', 'arc', 'Munch!'],
      ['Who ate my sausage?', 'cry', 'melt', '🌭', 'away', '💧', 'down'],
      ['Hammer time!', 'angry', 'bang', '🔨', 'hit', '💥', 'out', 'Boom!'],
    ],
    [
      ['My lipstick broke!', 'mad', 'rage', '💄', 'drop', '💢', 'up'],
      ['Selfie with the winner!', 'star', 'pose', '📸', 'flash', '✨', 'out', 'Click!'],
      ['Wake me when you hit!', 'tease', 'sway', '💅', 'hold', '💤', 'up', 'Zzz…'],
      ['Sorry, Daddy!', 'cry', 'nod', '🏳️', 'offer', '💧', 'down', 'Sorry, Daddy!'],
      ['Target locked!', 'cool', 'pose', '🎯', 'aim', '❗', 'up'],
    ],
    [
      ['I am a volcano!', 'mad', 'grow', '🌋', 'hat', '🔥', 'arc', 'Grrr!'],
      ['Unicorn power!', 'star', 'spin', '🦄', 'orbit', '🌈', 'out'],
      ['Slip on this!', 'tease', 'slide', '🍌', 'drop', '😂', 'up', 'Oops!'],
      ['Sorry, Daddy!', 'cry', 'nod', '🧸', 'offer', '💧', 'down', 'Sorry, Daddy!'],
      ['Tomato attack!', 'angry', 'bang', '🍅', 'orbit', '🍅', 'arc', 'Splat!'],
    ],
    [
      ['A crab pinched me!', 'mad', 'jolt', '🦀', 'lip', '💢', 'up', 'Ouch!'],
      ['Party on deck!', 'star', 'slide', '🎺', 'swing', '🎉', 'arc'],
      ['I win while asleep!', 'happy', 'melt', '🌙', 'hat', '💤', 'up', 'Zzz…'],
      ['My teeth flew away!', 'cry', 'chew', '🦷', 'away', '💨', 'out'],
      ['Feed the shark!', 'angry', 'bang', '🦈', 'orbit', '🌊', 'arc'],
    ],
    [
      ['Who pulled the plug?', 'mad', 'jolt', '🔌', 'away', '⚡', 'out', 'Zap!'],
      ["Rock 'n' roll!", 'star', 'bang', '🎸', 'swing', '🎵', 'arc', 'Yeah!'],
      ['Watch my moonwalk!', 'cool', 'slide', '🕺', 'hold', '🎶', 'up'],
      ['The saddest song ever!', 'cry', 'sway', '🎻', 'fiddle', '🎵', 'down'],
      ['Bass cannon ready!', 'angry', 'grow', '📢', 'hit', '🔊', 'out', 'Boom!'],
    ],
  ],
  EMOHIT = ['🔨', '🎯', '🍅', '🦈', '🔊']; // the last scene really goes over to the other player
let emoOpen = false,
  emoNext = 0, // no new face before this moment
  emoNr = 0,
  emoOff = 0,
  emoHeard = new Map(),
  rematch = null, // the battlefield picked for the next battle
  begged = ''; // a guest has asked for another battle
const emoMe = () => (net ? net.me : two() ? S.turn : 0),
  emoCan = () =>
    !demo &&
    !(net && (net.watch || !net.id)) &&
    !['menu', 'lobby', 'deck', 'guide', 'x'].includes(S.phase) &&
    dtry == null &&
    !menuOpen &&
    !soundOpen &&
    (S.phase !== 'over' || !!net);
/* one face as a picture, with its thing in the corner */
const emoRow = ch =>
    EMOX[ch]
      .map((q, k) => `<button type="button" data-k="${k}" aria-label="${q[0]}">${face(ch, q[1])}<b class="fing">${q[3]}</b></button>`)
      .join(''),
  emoMine = i => emoCan() && (i === emoMe() || (two() && !net));
let emoFor = 0; // whose faces are open
function emoView() {
  const can = emoCan();
  if (!can) emoOpen = false;
  $('emob').hidden = !can || S.phase !== 'over';
  $('emos').hidden = !emoOpen;
  document.body.classList.toggle('ended', S.phase === 'over');
  S.T.forEach((_, i) => $('s' + i)?.classList.toggle('mine', emoMine(i)));
}
/* a tap on the own picture opens the faces */
function emoTap(i, at) {
  if (!emoMine(i)) return false;
  emoOpen = !(emoOpen && emoFor === i);
  emoFor = i;
  if (emoOpen) {
    const e = $('emos'),
      r = at.getBoundingClientRect(),
      right = r.left > innerWidth / 2;
    e.innerHTML = emoRow(S.T[i].ch);
    e.style.top = Math.min(r.bottom + 9, innerHeight - 74) + 'px';
    e.style.left = right ? 'auto' : Math.max(6, r.left) + 'px';
    e.style.right = right ? Math.max(6, innerWidth - r.right) + 'px' : 'auto';
  }
  sfx.click();
  emoView();
  return true;
}
$('emob').onclick = () => emoTap(emoMe(), $('emob'));
document.addEventListener('pointerdown', e => {
  if (!emoOpen || e.target.closest('#emos,.side,#emob')) return;
  emoOpen = false;
  emoView();
});
$('emos').onclick = e => {
  const b = e.target.closest('button');
  if (!b || !emoCan()) return;
  emoOpen = false;
  emoView();
  if (Date.now() < emoNext) return;
  emoNext = Date.now() + 2500;
  const k = +b.dataset.k,
    i = emoFor;
  emoShow(i, k);
  if (net) {
    send({ emo: { id: net.id, n: ++emoNr, k } });
    clearTimeout(emoOff);
    emoOff = setTimeout(() => net && send({ emo: null }), 6000);
  } else if (!two() && Math.random() < 0.7) setTimeout(() => emoCan() && emoShow(1, [2, 0, 0, 2, 4][k]), 1300 + Math.random() * 900); // the computer answers
};
/* the big face next to the player's card, with smoke, stars or tears */
function emoShow(i, k) {
  const t = S.T[i],
    at = $('av' + i);
  if (!t || !at || !EMO[k]) return;
  const r = at.getBoundingClientRect();
  emoPop(t.ch, k, 'emo' + i, !!t.side, Math.min(r.bottom + 6, innerHeight - 150), Math.max(8, t.side ? innerWidth - r.right : r.left));
  if (k === 4) emoThrow(t.ch, r, S.T.map((q, j) => (q.side !== t.side && q.hp > 0 ? $('av' + j) : null)).find(Boolean));
}
function emoPop(ch, k, id, right, top, edge) {
  const old = $(id);
  if (old) old.remove();
  const e = document.createElement('div'),
    [, mood, move, thing, how, bit, way, word] = EMOX[ch][k];
  e.id = id;
  e.className = `emo ${EMO[k]} m-${move} w-${way}` + (right ? ' r' : '');
  e.style.top = top + 'px';
  e.style[right ? 'right' : 'left'] = edge + 'px';
  e.innerHTML =
    `<div class="fc">${face(ch, mood)}</div><b class="pr p-${how}">${thing}</b>` +
    `<i>${bit}</i>`.repeat(6) +
    (word ? `<q${word === 'Sorry, Daddy!' ? ' translate="no"' : ''}>${word}</q>` : '');
  document.body.append(e);
  setTimeout(() => e.remove(), 2800);
  sfx.face(k, ch);
}
/* hammer, dart, tomato, shark or bass wave: over to the other one, and splat */
function emoThrow(ch, from, at) {
  const to = at ? at.getBoundingClientRect() : { left: innerWidth * 0.72, top: innerHeight * 0.1, width: 50, height: 50 },
    e = document.createElement('div'),
    x0 = from.left + from.width / 2,
    y0 = from.top + from.height / 2 + 40,
    x1 = to.left + to.width / 2,
    y1 = to.top + to.height / 2;
  e.className = 'thr';
  e.textContent = EMOHIT[ch];
  document.body.append(e);
  const put = (x, y, r, z) => ({ transform: `translate(${x}px,${y}px) translate(-50%,-50%) rotate(${r}deg) scale(${z})` }),
    fly = e.animate([put(x0, y0, 0, 0.4), put((x0 + x1) / 2, Math.max(y0, y1) + innerHeight * 0.16, 360, 1.7), put(x1, y1, 720, 1)], {
      duration: 900,
      delay: 500,
      fill: 'both',
    });
  fly.onfinish = () => {
    e.textContent = '💥';
    e.animate([put(x1, y1, 0, 0.5), put(x1, y1, 20, 2.2), { ...put(x1, y1, 30, 2.6), opacity: 0 }], { duration: 600, fill: 'both' });
    if (at) at.animate([{ rotate: '0deg' }, { rotate: '-22deg' }, { rotate: '18deg' }, { rotate: '-9deg' }, { rotate: '0deg' }], 600);
    sfx.splat(ch);
    setTimeout(() => e.remove(), 620);
  };
}
/* the hero screen shows the faces of the chosen hero, to try out */
$('hemos').onclick = e => {
  const b = e.target.closest('button');
  if (!b) return;
  wake();
  emoPop(decks.ch[0], +b.dataset.k, 'emoP', false, 14, Math.max(14, innerWidth * 0.12));
  if (+b.dataset.k === 4) emoThrow(decks.ch[0], $('emoP').getBoundingClientRect());
};
/* what the others send */
setInterval(() => {
  if (!net || !net.id || !room) return;
  net.pl.forEach((p, i) => {
    if (i === net.me) return;
    const o = of(peerAt(i)),
      q = o.emo;
    if (q && q.id === net.id && EMO[q.k] && emoHeard.get(p) !== q.id + '/' + q.n) {
      emoHeard.set(p, q.id + '/' + q.n);
      if (!demo && S.phase !== 'deck' && S.phase !== 'guide' && !$('hud').hidden) emoShow(i, q.k);
    }
    const a = o.again;
    if (a && a.id === net.id && S.phase === 'over' && leading() && MAPS[a.m] && emoHeard.get('a' + p) !== a.id + '/' + a.m) {
      emoHeard.set('a' + p, a.id + '/' + a.m);
      if (rematch == null) rematch = a.m;
      toast(S.T[i].nm + ' wants to play again: ' + MAPS[a.m].k);
      view();
    }
  });
  if (emoHeard.size > 60) emoHeard.clear();
}, 250);

/* ----- after a battle: once more, here or somewhere else ----- */
const mapPic = m => `linear-gradient(${m.sky[0]},${m.sky[1]} 52%,${m.top} 53% 64%,${m.soil[0]} 65%,${m.soil[1]})`;
function againView() {
  const guest = !!net && !leading(),
    now = rematch ?? S.map,
    asked = guest && begged === net.id + '/' + now;
  $('again').hidden = !!net && !!net.watch;
  $('again').innerHTML = MAPS.map(
    (m, i) =>
      `<button type="button" data-i="${i}" aria-pressed="${i === now}"><i style="background:${mapPic(m)}"></i><span>${m.k}</span></button>`,
  ).join('');
  const small = asked ? 'Host starts the next one' : now === S.map ? 'Same battlefield' : 'New battlefield: ' + MAPS[now].k;
  $('next').innerHTML = `${asked ? 'Asked' : 'Play again'}<small>${small}</small>`;
  $('next').disabled = asked || (!!net && !!net.watch);
}
$('again').onclick = e => {
  const b = e.target.closest('button');
  if (!b) return;
  rematch = +b.dataset.i;
  sfx.click();
  againView();
};
$('next').onclick = () => {
  const m = rematch ?? S.map;
  if (!net) {
    S.map = m;
    save();
    begin();
    return;
  }
  if (net.watch) return;
  if (leading()) {
    const why = canStart();
    if (why) {
      toast(why);
      return;
    }
    net.set.map = m;
    match();
    return;
  }
  begged = net.id + '/' + m;
  send({ again: { id: net.id, m } });
  againView();
};
