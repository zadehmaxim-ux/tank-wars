/* ===== four big faces per character, to send during a battle, and the choice at the end of one ===== */
const EMO = ['mad', 'star', 'tease', 'cry'],
  EMOSAY = [
    ['You rascal!', 'Boom! Got you!', 'Want some more?', 'Ouch, my moustache!'],
    ['Now you will see!', 'What a shot!', 'Kisses!', 'My hair is ruined!'],
    ['You are so mean!', 'Hoorayyy!', 'Na na na na!', 'I am telling mum!'],
    ['No manners at all!', 'Just like old times!', 'Ho ho ho, kiddo!', 'Oof, my back!'],
    ['You cut my song!', "Rock 'n' roll!", 'Did you see that?', 'My headphones broke!'],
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
function emoView() {
  const can = emoCan();
  if (!can) emoOpen = false;
  $('emob').hidden = !can;
  $('emos').hidden = !emoOpen;
  document.body.classList.toggle('ended', S.phase === 'over');
}
$('emob').onclick = () => {
  emoOpen = !emoOpen;
  if (emoOpen) {
    const ch = S.T[emoMe()].ch;
    $('emos').innerHTML = EMO.map(
      (m, k) => `<button type="button" data-k="${k}" aria-label="${EMOSAY[ch][k]}">${face(ch, m)}</button>`,
    ).join('');
  }
  sfx.click();
  emoView();
};
$('emos').onclick = e => {
  const b = e.target.closest('button');
  if (!b || !emoCan()) return;
  emoOpen = false;
  emoView();
  if (Date.now() < emoNext) return;
  emoNext = Date.now() + 2500;
  const k = +b.dataset.k,
    i = emoMe();
  emoShow(i, k);
  if (net) {
    send({ emo: { id: net.id, n: ++emoNr, k } });
    clearTimeout(emoOff);
    emoOff = setTimeout(() => net && send({ emo: null }), 6000);
  } else if (!two() && Math.random() < 0.7) setTimeout(() => emoCan() && emoShow(1, [2, 0, 0, 2][k]), 1300 + Math.random() * 900); // the computer answers
};
/* the big face next to the player's card, with smoke, stars or tears */
function emoShow(i, k) {
  const t = S.T[i],
    at = $('av' + i);
  if (!t || !at || !EMO[k]) return;
  const old = $('emo' + i);
  if (old) old.remove();
  const e = document.createElement('div'),
    r = at.getBoundingClientRect(),
    bits =
      k === 1
        ? `<path d="${ACT[t.ch].bit}" fill="${ACT[t.ch].col}" stroke="#1c1512" stroke-width="1.500"/>`
        : k === 3
          ? '<path d="M0-10Q-8 2-5 6Q0 11 5 6Q8 2 0-10Z" fill="#58b9ff" stroke="#1c4f8a" stroke-width="1.500"/>'
          : '';
  e.id = 'emo' + i;
  e.className = 'emo ' + EMO[k] + (t.side ? ' r' : '');
  e.style.top = Math.min(r.bottom + 6, innerHeight - 150) + 'px';
  if (t.side) e.style.right = Math.max(8, innerWidth - r.right) + 'px';
  else e.style.left = Math.max(8, r.left) + 'px';
  e.innerHTML =
    `<div class="fc">${face(t.ch, EMO[k])}</div>` +
    (k === 0 ? '<i class="sm"></i>'.repeat(6) : bits ? `<i><svg viewBox="-12 -12 24 24">${bits}</svg></i>`.repeat(6) : '') +
    `<q>${EMOSAY[t.ch][k]}</q>`;
  document.body.append(e);
  setTimeout(() => e.remove(), 2800);
  [sfx.jam, sfx.add, sfx.bounce, sfx.no][k].call(sfx);
}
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
