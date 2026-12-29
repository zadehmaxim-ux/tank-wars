/* ===== five big faces per character, to send during a battle, and the choice at the end of one ===== */
const EMO = ['mad', 'star', 'tease', 'cry', 'threat'],
  EMOSAY = [
    ['You rascal!', 'Boom! Got you!', 'Want some more?', 'Ouch, my moustache!', 'Just you wait!'],
    ['Now you will see!', 'What a shot!', 'Kisses!', 'My hair is ruined!', 'You are next!'],
    ['You are so mean!', 'Hoorayyy!', 'Na na na na!', 'I am telling mum!', 'I will get you!'],
    ['No manners at all!', 'Just like old times!', 'Ho ho ho, kiddo!', 'Oof, my back!', 'I have my eye on you!'],
    ['You cut my song!', "Rock 'n' roll!", 'Did you see that?', 'My headphones broke!', 'This is war!'],
  ];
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
/* one face as a picture; the threat gets a wagging finger on top */
const emoPic = (ch, k) => face(ch, EMO[k] === 'threat' ? 'angry' : EMO[k]) + (EMO[k] === 'threat' ? '<b class="fing">☝️</b>' : ''),
  emoRow = ch => EMO.map((_, k) => `<button type="button" data-k="${k}" aria-label="${EMOSAY[ch][k]}">${emoPic(ch, k)}</button>`).join(''),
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
}
function emoPop(ch, k, id, right, top, edge) {
  const old = $(id);
  if (old) old.remove();
  const e = document.createElement('div'),
    bits =
      k === 1
        ? `<path d="${ACT[ch].bit}" fill="${ACT[ch].col}" stroke="#1c1512" stroke-width="1.500"/>`
        : k === 3
          ? '<path d="M0-10Q-8 2-5 6Q0 11 5 6Q8 2 0-10Z" fill="#58b9ff" stroke="#1c4f8a" stroke-width="1.500"/>'
          : k === 4
            ? '<path d="M-2-10L6-10L1-2L7-2L-5 11L-1 1L-7 1Z" fill="#ff4b33" stroke="#1c1512" stroke-width="1.500"/>'
            : '';
  e.id = id;
  e.className = 'emo ' + EMO[k] + (right ? ' r' : '');
  e.style.top = top + 'px';
  e.style[right ? 'right' : 'left'] = edge + 'px';
  e.innerHTML =
    `<div class="fc">${emoPic(ch, k)}</div>` +
    (k === 0 ? '<i class="sm"></i>'.repeat(6) : bits ? `<i><svg viewBox="-12 -12 24 24">${bits}</svg></i>`.repeat(6) : '') +
    `<q>${EMOSAY[ch][k]}</q>`;
  document.body.append(e);
  setTimeout(() => e.remove(), 2800);
  sfx.face(k, ch);
}
/* the hero screen shows the faces of the chosen hero, to try out */
$('hemos').onclick = e => {
  const b = e.target.closest('button');
  if (!b) return;
  wake();
  emoPop(decks.ch[0], +b.dataset.k, 'emoP', false, 14, Math.max(14, innerWidth * 0.12));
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
