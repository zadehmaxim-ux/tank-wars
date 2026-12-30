/* ===== everybody who has the game open: open requests, friends, direct challenges =====
   Each phone keeps a random number as its name tag (localStorage) and tells the others every few seconds that it is there.
   Nothing but nickname, face and "free or busy" is sent. Friends are saved on the phone itself. */
const HID = /^[0-9a-f]{16}$/,
  CODE = /^g-[a-z0-9]{3,12}$/,
  GONE = 17000, // ms without a sign of life until somebody counts as away
  ASKT = 25; // seconds a request stays on the screen
const hall = { id: '', fr: {}, out: {}, inn: {}, no: {}, past: {}, all: true }; // friends, asked by me, asking me, refused, played with lately, open requests welcome
try {
  const o = JSON.parse(localStorage.getItem('tankhall') || '{}'),
    list = q =>
      Object.fromEntries(
        Object.entries(q && typeof q === 'object' ? q : {})
          .filter(([k]) => HID.test(k))
          .slice(0, 100),
      );
  if (HID.test(o.id)) hall.id = o.id;
  for (const k of ['fr', 'out', 'inn', 'no', 'past']) hall[k] = list(o[k]);
  hall.all = o.all !== false;
} catch {}
const keepHall = () => {
  try {
    localStorage.setItem('tankhall', JSON.stringify(hall));
  } catch {}
};
if (!hall.id) hall.id = Array.from(crypto.getRandomValues(new Uint8Array(8)), b => b.toString(16).padStart(2, '0')).join('');
keepHall();
if (!nick) {
  nick = 'Player' + (100 + (parseInt(hall.id.slice(0, 6), 16) % 900));
  try {
    localStorage.setItem('tankname', nick);
  } catch {}
}
const seen = new Map(), // everybody online: id -> { nm, ch, st, rq, n, v, at }
  asked = {}, // my challenges that wait for an answer: id -> { c: room, at }
  shut = new Set(), // requests already answered or timed out
  met = new Set(); // friends greeted since the page was opened
let bans = [], // requests to show, one after the other
  ban = null,
  line = null,
  hallKey = '',
  sure = '',
  wish = '', // the player whose room I would like to join
  wishAt = 0,
  spy = '', // the player whose battle I would like to watch
  spyAt = 0,
  myRoom = '',
  born = Date.now();

/* what the others may know about me */
const inBattle = () => !!net && !!net.id && !net.watch && !['lobby', 'over'].includes(S.phase);
const company = () => !!net && !net.watch && crew().length > 1;
const myState = () =>
  net && net.watch ? 'watch' : inBattle() ? 'battle' : company() ? 'room' : net || ['menu', 'deck'].includes(S.phase) ? 'free' : 'solo';
const openRoom = () => (net && net.set.pub && S.phase === 'lobby' && leading() && crew().length < 4 ? net.code : 0);
const card = () => ({ nm: cleanName(nick), ch: decks.ch[0] });
const hello = () => line && line.hello({ ...card(), st: myState(), rq: openRoom(), n: net ? crew().length : 0 });
const tell = (to, t, c) => line && line.tell(to, { ...card(), t, c });
let toastT = 0;
function toast(s) {
  $('toast').textContent = s;
  $('toast').hidden = false;
  clearTimeout(toastT);
  toastT = setTimeout(() => ($('toast').hidden = true), 3200);
}
const online2 = id => {
  const p = seen.get(id);
  return p && Date.now() - p.at < GONE ? p : null;
};
const people = () => [...seen.keys()].filter(online2);

/* ----- messages ----- */
function onHello(id, m) {
  const was = online2(id),
    p = {
      nm: cleanName(m.nm),
      ch: num(m.ch, 0, 4) | 0,
      st: ['free', 'solo', 'room', 'battle', 'watch'].includes(m.st) ? m.st : 'free',
      rq: CODE.test(m.rq) ? m.rq : 0,
      n: num(m.n, 0, 4) | 0,
      old: m.v !== window.tankV,
      at: Date.now(),
    };
  if (!seen.has(id) && seen.size > 300) return;
  seen.set(id, p);
  if (+m.v > window.tankV) renew(+m.v);
  if (!was) setTimeout(hello, Math.random() * 700); // so that the newcomer sees me at once
  if (hall.fr[id]) {
    if (hall.fr[id].nm !== p.nm || hall.fr[id].ch !== p.ch) {
      hall.fr[id] = { nm: p.nm, ch: p.ch };
      keepHall();
    }
    if (!was) {
      if (Date.now() - born > 8000 && !inBattle()) toast(p.nm + ' is online');
      if (!met.has(id)) {
        met.add(id);
        tell(id, 'same'); // are we still friends?
      }
    }
  } else if (hall.out[id] && !met.has(id)) {
    met.add(id);
    tell(id, 'friend');
  }
  if (p.rq && !p.old && hall.all && !shut.has(id + p.rq)) {
    if (!bans.some(b => b.id === id && b.k === 'open') && !(net && net.code === p.rq)) bans.push({ k: 'open', id, c: p.rq });
  }
  bans = bans.filter(b => b.k !== 'open' || b.id !== id || b.c === p.rq);
  hallView();
}
/* somebody has a newer version than this page: offer it with a button, but never in the middle of a game */
let newest = '';
function renew(v) {
  newest = v;
  updateView();
}
function updateView() {
  $('newv').hidden = !newest || !!net || S.phase !== 'menu';
}
/* the Update button in the settings: looks for the newest version and brings it at once */
function restart() {
  try {
    (parent === window ? window : parent).location.reload();
  } catch {
    location.reload();
  }
}
const updSay = (t, off) => {
  $('upd').textContent = t;
  $('upd').disabled = !!off;
};
$('upd').onclick = async () => {
  updSay('Looking…', true);
  let v = 0;
  try {
    const stop = new AbortController(),
      late = setTimeout(() => stop.abort(), 9000),
      r = await fetch(location.pathname + '?new=' + Date.now(), { cache: 'no-store', signal: stop.signal });
    v = r.ok ? +(/js\/room\.js\?v=(\d+)/.exec(await r.text()) || [])[1] || 0 : 0;
    clearTimeout(late);
  } catch {}
  if (v > EDITION && S.phase === 'menu' && !net) {
    updSay('Updating…', true);
    setTimeout(() => updSay('Update'), 8000);
    restart();
    return;
  }
  updSay(v ? 'Newest version ✓' : 'No connection');
  setTimeout(() => updSay('Update'), 3500);
};
$('newgo').onclick = () => {
  $('newgo').disabled = true;
  $('newgo').textContent = 'Updating…';
  setTimeout(() => {
    $('newgo').disabled = false;
    $('newgo').textContent = 'Update';
  }, 8000); // no connection: let them try again
  restart();
};
/* the same for a page that stayed open, or came from the phone's memory, while a newer version went online */
const EDITION = +((document.querySelector('script[src*="js/room.js?v="]') || {}).src || '').split('?v=')[1] || 0;
/* once after an update: say that it worked */
try {
  const was = +localStorage.getItem('tankver') || 0;
  if (EDITION && was && was < EDITION) setTimeout(() => toast('Updated to version ' + EDITION), 1500);
  if (EDITION) localStorage.setItem('tankver', EDITION);
} catch {}
let askedNew = 0;
async function newer() {
  if (!EDITION || newest || net || S.phase !== 'menu' || document.hidden || Date.now() - askedNew < 20000) return;
  askedNew = Date.now();
  try {
    const m = /js\/room\.js\?v=(\d+)/.exec(await (await fetch(location.pathname + '?new=' + askedNew, { cache: 'no-store' })).text());
    if (m && +m[1] > EDITION) renew(+m[1]);
  } catch {}
}
newer();
setInterval(newer, 45000);
document.addEventListener('visibilitychange', newer);
function befriend(id, m) {
  hall.fr[id] = { nm: cleanName(m.nm), ch: num(m.ch, 0, 4) | 0 };
  delete hall.out[id];
  delete hall.inn[id];
  delete hall.no[id];
  met.add(id);
  bans = bans.filter(b => b.k !== 'friend' || b.id !== id);
  keepHall();
}
function onTell(id, m) {
  const nm = cleanName(m.nm),
    who = { nm, ch: num(m.ch, 0, 4) | 0 };
  /* whoever writes to me is here, even if this phone has just woken up and not heard a greeting yet */
  if (!online2(id) && seen.size < 300) seen.set(id, { ...who, st: 'free', rq: 0, n: 0, old: false, at: Date.now() });
  if (m.t === 'friend') {
    if (hall.fr[id]) tell(id, 'friendyes');
    else if (hall.out[id]) {
      befriend(id, m);
      tell(id, 'friendyes');
      toast(nm + ' is your friend now');
    } else if (Date.now() - (hall.no[id] || 0) < 864e5) tell(id, 'friendno');
    else if (Object.keys(hall.inn).length < 30) {
      const fresh = !hall.inn[id];
      hall.inn[id] = who;
      keepHall();
      if (fresh || !bans.some(b => b.k === 'friend' && b.id === id)) bans.push({ k: 'friend', id });
    }
  } else if (m.t === 'friendyes') {
    if (hall.out[id]) {
      befriend(id, m);
      toast(nm + ' is your friend now');
      sfx.add();
    }
  } else if (m.t === 'friendno') {
    if (hall.out[id]) {
      delete hall.out[id];
      keepHall();
      toast(nm + ' did not accept');
    }
  } else if (m.t === 'same') {
    if (hall.out[id]) {
      befriend(id, m);
      toast(nm + ' is your friend now');
    } else if (!hall.fr[id]) tell(id, 'unfriend');
  } else if (m.t === 'unfriend') {
    if (hall.fr[id]) {
      delete hall.fr[id];
      keepHall();
    }
  } else if (m.t === 'play' && CODE.test(m.c)) {
    if (net && net.code === m.c) tell(id, 'yes', m.c);
    else if (inBattle() || company()) {
      /* a page forgotten in the background must not answer for the one in use */
      if (!document.hidden) tell(id, 'busy', m.c);
    } else {
      bans = bans.filter(b => b.id !== id || b.k === 'friend');
      bans.unshift({ k: 'play', id, c: m.c, nm, ch: who.ch });
    }
  } else if (m.t === 'want') {
    /* somebody would like to come into the room I am in */
    if (net && S.phase === 'lobby' && crew().length < 4) {
      bans = bans.filter(b => b.id !== id || b.k === 'friend');
      bans.unshift({ k: 'want', id, c: net.code, nm, ch: who.ch });
    } else if (!net || net.watch) tell(id, 'alone');
    else if (!document.hidden) tell(id, 'busy');
  } else if (m.t === 'alone') {
    /* that one is in no room any more: then it is an ordinary challenge */
    if (wish === id && !company()) {
      wish = '';
      challenge(id);
    }
  } else if (m.t === 'look') {
    if (inBattle() && (hall.fr[id] || hall.all)) tell(id, 'see', net.code);
    else if (!document.hidden) tell(id, 'nosee');
  } else if (m.t === 'see' && CODE.test(m.c)) {
    if (spy === id && !inBattle() && !company()) {
      dropAsked();
      menuOpen = soundOpen = false;
      endTry();
      online(m.c, false, true);
      hello();
    }
    spy = '';
  } else if (m.t === 'nosee') {
    if (spy === id) toast('This battle cannot be watched right now');
    spy = '';
  } else if (m.t === 'here' && CODE.test(m.c)) {
    if (wish === id && !inBattle() && !company()) {
      wish = '';
      joinRoom(id, m.c);
    }
  } else if (m.t === 'off') {
    bans = bans.filter(b => b.id !== id || (b.k !== 'play' && b.k !== 'want'));
  } else if (m.t === 'yes') {
    delete asked[id];
    /* both said yes to each other at the same moment: the smaller number is the host */
    if (net && net.via === id && m.c === myRoom && net.code !== myRoom && !inBattle() && hall.id < id) {
      online(myRoom);
      hello();
    }
    if (net && net.code === m.c) {
      toast(nm + ' accepted!');
      sfx.add();
    }
  } else if (m.t === 'no' || m.t === 'busy') {
    if (asked[id] || wish === id) toast(nm + (m.t === 'no' ? ' said no' : ' is busy right now'));
    if (wish === id) wish = '';
    delete asked[id];
  }
  hallView();
}

/* ----- what I do ----- */
function joinRoom(id, c) {
  shut.add(id + c);
  bans = bans.filter(b => b.k === 'friend');
  tell(id, 'yes', c);
  dropAsked();
  menuOpen = soundOpen = false;
  endTry();
  online(c);
  net.via = id;
  net.till = Date.now() + 14000;
  net.pane = '';
  setHash('#' + c);
  view();
  hello();
}
/* challenges nobody has answered yet are taken back */
function dropAsked() {
  for (const id in asked) {
    tell(id, 'off');
    delete asked[id];
  }
}
function challenge(id) {
  if (!online2(id)) return;
  if (!net) {
    if (S.phase !== 'menu') return;
    online('', false);
  }
  asked[id] = { c: net.code, at: Date.now() };
  tell(id, 'play', net.code);
  net.pane = '';
  view();
  toast('Asked ' + online2(id).nm + '. Waiting for the answer');
  hello();
}
/* the other one is in a room already: ask to come in */
function wantIn(id) {
  const p = online2(id);
  if (!p || company()) return;
  wish = id;
  wishAt = Date.now();
  tell(id, 'want');
  toast('Asked ' + p.nm + ' to let you in');
}
function spyOn(id) {
  const p = online2(id);
  if (!p || (net && company())) return;
  spy = id;
  spyAt = Date.now();
  tell(id, 'look');
  toast('Opening the battle of ' + p.nm);
}
function addFriend(id) {
  const p = online2(id) || hall.past[id];
  if (!p || hall.fr[id]) return;
  if (hall.inn[id]) {
    answer({ k: 'friend', id }, true);
    return;
  }
  delete hall.no[id];
  hall.out[id] = { nm: p.nm, ch: p.ch };
  if (online2(id)) met.add(id); // otherwise it is sent as soon as that player shows up
  keepHall();
  if (online2(id)) tell(id, 'friend');
  toast('Friend request sent to ' + p.nm);
}
/* whoever shared a battle with me stays in the list for a while, so that we can become friends later */
function playedWith() {
  if (!net || !net.id || net.watch) return;
  const at = Date.now();
  let news = false;
  for (const p of others()) {
    const id = of(p).hid;
    if (!HID.test(id) || id === hall.id) continue;
    const q = hall.past[id];
    if (q && at - q.at < 600000) continue;
    hall.past[id] = { nm: cleanName(of(p).nm), ch: num(of(p).ch, 0, 4) | 0, at };
    news = true;
  }
  if (!news) return;
  for (const [id] of Object.entries(hall.past)
    .sort((a, b) => b[1].at - a[1].at)
    .slice(12))
    delete hall.past[id];
  keepHall();
}
/* at the end of a battle: make friends with the others at once */
function matesView() {
  const l = net && !net.watch && S.phase === 'over' ? others().filter(p => HID.test(of(p).hid) && !hall.fr[of(p).hid]) : [];
  $('mates').hidden = !l.length;
  const html = l
    .map(p => {
      const id = of(p).hid,
        inn = !!hall.inn[id],
        out = !!hall.out[id];
      return `<button type="button" data-p="${id}" ${out && !inn ? 'disabled' : ''}><span>${out && !inn ? 'Friend asked' : inn ? 'Accept' : '+ Friend'}</span> <b translate="no">${cleanName(of(p).nm)}</b></button>`;
    })
    .join('');
  if ($('mates').dataset.h !== html) {
    $('mates').dataset.h = html;
    $('mates').innerHTML = html;
  }
}
$('mates').onclick = e => {
  const b = e.target.closest('button');
  if (!b) return;
  const id = b.dataset.p,
    p = others().find(q => of(q).hid === id);
  if (p && !hall.past[id]) hall.past[id] = { nm: cleanName(of(p).nm), ch: num(of(p).ch, 0, 4) | 0, at: Date.now() };
  addFriend(id);
  matesView();
};
setInterval(() => {
  playedWith();
  matesView();
}, 700);
function answer(b, yes) {
  bans = bans.filter(q => q !== b && !(q.k === b.k && q.id === b.id));
  if (b.k === 'friend') {
    const m = hall.inn[b.id];
    if (!m) return;
    if (yes) {
      befriend(b.id, m);
      tell(b.id, 'friendyes');
      toast(cleanName(m.nm) + ' is your friend now');
    } else {
      delete hall.inn[b.id];
      hall.no[b.id] = Date.now();
      keepHall();
      tell(b.id, 'friendno');
    }
  } else {
    shut.add(b.id + b.c);
    if (b.k === 'want') {
      if (yes && net && S.phase === 'lobby') tell(b.id, 'here', net.code);
      else tell(b.id, 'no');
    } else if (yes) joinRoom(b.id, b.c);
    else if (b.k === 'play') tell(b.id, 'no', b.c);
  }
  hallView();
}

/* ----- the request on the screen ----- */
const mayShow = b => {
  if (inBattle()) return false;
  if (b.k === 'friend') return !!hall.inn[b.id] && !(S.phase !== 'menu' && !net);
  if (b.k === 'want') return !!net && S.phase === 'lobby' && crew().length < 4 && !!online2(b.id);
  if (company() || (b.k === 'open' && !(S.phase === 'menu' || S.phase === 'lobby'))) return false;
  const p = online2(b.id);
  return !!p && (b.k === 'play' || p.rq === b.c);
};
function banView() {
  if (ban && (!bans.includes(ban) || !mayShow(ban))) ban = null;
  if (ban && Date.now() > ban.end) {
    bans = bans.filter(b => b !== ban);
    if (ban.k !== 'friend' && ban.k !== 'want') shut.add(ban.id + ban.c);
    ban = null;
  }
  /* a challenge never waits behind another request */
  if (ban && ban.k !== 'play' && bans.some(b => b.k === 'play' && mayShow(b))) ban = null;
  if (!ban) {
    ban = bans.find(mayShow) || null;
    if (ban) {
      ban.end = Date.now() + ASKT * 1000;
      const p = online2(ban.id) || hall.inn[ban.id] || ban;
      $('askp').innerHTML = face(p.ch | 0, 'happy');
      $('askn').textContent = cleanName(p.nm);
      $('askt').textContent = {
        open: 'wants to play. Join?',
        play: 'challenges you!',
        want: 'wants to join you',
        friend: 'wants to be your friend',
      }[ban.k];
      sfx.add();
    }
  }
  $('ask').hidden = !ban;
  if (ban) $('askb').style.width = clamp((ban.end - Date.now()) / ASKT / 10, 0, 100) + '%';
}
$('askyes').onclick = () => ban && answer(ban, true);
$('askno').onclick = () => ban && answer(ban, false);

/* ----- list of friends and players ----- */
const peopleOpen = () => (S.phase === 'menu' && tab === 'friends') || (S.phase === 'lobby' && net && net.pane === 'people');
function hallView() {
  banView();
  const on = people(),
    friendsOn = on.filter(id => hall.fr[id]).length,
    news = Object.keys(hall.inn).length,
    badge = $('nav').querySelector('[data-t="friends"] em');
  if (badge) {
    const v = news ? '!' : friendsOn ? String(friendsOn) : '';
    if (badge.textContent !== v) badge.textContent = v;
    badge.hidden = !v;
    badge.classList.toggle('new', !!news);
  }
  $('lppl').textContent = 'Players online: ' + on.length;
  if (net) {
    $('lpub').textContent = 'Open to all: ' + (net.set.pub ? 'on' : 'off');
    $('lpub').setAttribute('aria-pressed', !!net.set.pub);
    $('lpub').disabled = !leading();
  }
  if (!peopleOpen()) {
    hallKey = '';
    return;
  }
  const ok = !!line && line.ok(),
    busyMe = inBattle();
  $('pstat').textContent = !ok ? 'Connecting…' : on.length ? '' : 'Nobody else has the game open right now.';
  $('pstat').hidden = !$('pstat').textContent;
  $('rqt').textContent = 'Requests from everyone: ' + (hall.all ? 'on' : 'off');
  $('rqt').setAttribute('aria-pressed', hall.all);
  $('pback').hidden = !net;
  const byName = (a, b) => (a[1].nm < b[1].nm ? -1 : 1),
    fr = Object.entries(hall.fr)
      .sort(byName)
      .sort((a, b) => (online2(b[0]) ? 1 : 0) - (online2(a[0]) ? 1 : 0)),
    late = Object.entries(hall.past)
      .filter(([id]) => !hall.fr[id] && !hall.inn[id])
      .sort((a, b) => b[1].at - a[1].at),
    rest = on.filter(id => !hall.fr[id] && !hall.inn[id] && !hall.past[id]).map(id => [id, seen.get(id)]),
    inn = Object.entries(hall.inn),
    key = JSON.stringify([
      fr.map(([id, q]) => [id, q.nm, online2(id) && [online2(id).st, online2(id).rq, online2(id).old]]),
      rest.map(([id, q]) => [id, q.nm, q.ch, q.st, q.rq, q.old, !!hall.out[id]]),
      late.map(([id, q]) => [id, q.nm, online2(id) && [online2(id).st, online2(id).rq, online2(id).old], !!hall.out[id]]),
      inn,
      Object.keys(asked),
      wish,
      sure,
      busyMe,
      net && net.code,
    ]);
  if (key === hallKey) return;
  hallKey = key;
  const btn = (a, id, t, c = '', dis = false) =>
      `<button type="button" data-a="${a}" data-p="${id}" class="${c}" ${dis ? 'disabled' : ''}>${t}</button>`,
    row = (id, q, kind) => {
      const p = online2(id),
        free = p && !p.old && ['free', 'solo', 'watch'].includes(p.st),
        st = !p
          ? 'Offline'
          : p.old
            ? 'Has to reload the page'
            : { free: 'Online', solo: 'Online, playing alone', room: 'In a room', battle: 'In a battle', watch: 'Watching a battle' }[p.st],
        join = p && !p.old && p.rq && !(net && net.code === p.rq),
        play =
          kind === 'inn'
            ? btn('yes', id, 'Accept', 'go') + btn('no', id, 'No')
            : join
              ? btn('join', id, 'Join', 'go')
              : p && p.st === 'battle' && !p.old
                ? btn('look', id, 'Watch', 'go')
                : p
                  ? btn(
                      'play',
                      id,
                      asked[id] || wish === id ? 'Asked' : p.st === 'room' && !p.old ? 'Join' : 'Play',
                      free || (p.st === 'room' && !p.old) ? 'go' : 'dim',
                    )
                  : '',
        more =
          kind === 'fr'
            ? btn('del', id, sure === id ? 'Remove?' : '✕', sure === id ? 'red' : 'x')
            : kind === 'on'
              ? btn('add', id, hall.out[id] ? 'Friend asked' : '+ Friend', '', !!hall.out[id])
              : '';
      return `<div class="pp ${p ? 'on' : ''}"><span class="pf">${face(num((p || q).ch, 0, 4) | 0, 'normal')}</span><span class="who"><b translate="no">${cleanName((p || q).nm)}</b><small>${kind === 'inn' ? 'Wants to be your friend' : st}</small></span>${play}${more}</div>`;
    },
    part = (t, l, kind, none) =>
      l.length || none ? `<h2>${t}</h2>` + (l.length ? l.map(([id, q]) => row(id, q, kind)).join('') : `<p>${none}</p>`) : '';
  $('plist').innerHTML =
    part('Friend requests', inn, 'inn') +
    part('Friends', fr, 'fr', 'No friends yet. Press "+ Friend" next to a player who is online.') +
    part('Played with lately', late, 'on') +
    part('Players online', rest, 'on');
}
$('plist').onclick = e => {
  const b = e.target.closest('button');
  if (!b) return;
  const id = b.dataset.p,
    a = b.dataset.a,
    p = online2(id);
  if (a !== 'del') sure = '';
  if (a === 'yes' || a === 'no') answer({ k: 'friend', id }, a === 'yes');
  if (a === 'add') addFriend(id);
  if (a === 'look' && p) spyOn(id);
  if (a === 'play' && p) {
    if (p.old) toast(p.nm + ' has an old version and must open the page again');
    else if (p.st === 'battle') toast(p.nm + ' is in a battle right now');
    else if (p.st === 'room') {
      if (company()) toast(p.nm + ' is in another room');
      else wantIn(id);
    } else challenge(id);
  }
  if (a === 'join' && p && p.rq && !company()) joinRoom(id, p.rq);
  if (a === 'del') {
    if (sure === id) {
      delete hall.fr[id];
      sure = '';
      keepHall();
      tell(id, 'unfriend');
    } else sure = id;
  }
  hallView();
};
$('rqt').onclick = () => {
  hall.all = !hall.all;
  if (!hall.all) bans = bans.filter(b => b.k !== 'open');
  keepHall();
  hallView();
};
$('lpub').onclick = () => {
  if (!leading()) return;
  net.set.pub = !net.set.pub;
  tellLobby();
  hello();
  hallView();
};
$('lppl').onclick = () => {
  if (net) net.pane = 'people';
  view();
};
$('pback').onclick = () => {
  if (net) net.pane = '';
  view();
};

/* ----- all the time ----- */
let lastState = '',
  beatT = 0;
function hallTick() {
  const now = Date.now();
  if (net && net.host) myRoom = net.code;
  for (const [id, p] of seen) if (now - p.at > GONE) seen.delete(id);
  for (const id in asked)
    if (!net || asked[id].c !== net.code) {
      tell(id, 'off');
      delete asked[id];
    } else if (now - asked[id].at > (ASKT + 3) * 1000) {
      const p = online2(id);
      toast((p ? p.nm : 'The player') + ' did not answer');
      delete asked[id];
    }
  if (spy && now - spyAt > 9000) {
    toast('No answer');
    spy = '';
  }
  if (wish && now - wishAt > ASKT * 1000) {
    toast('No answer');
    wish = '';
  }
  const st = [myState(), openRoom(), net ? crew().length : 0, nick, decks.ch[0]].join();
  if (st !== lastState || now - beatT > 5000) {
    lastState = st;
    beatT = now;
    if (!document.hidden) hello();
  }
  /* came in through a request, but the room has gone or is full */
  if (net && net.via && S.phase === 'lobby' && now > net.till && room.ok()) {
    const l = leader();
    if (!l || !crew().some(p => p.sameTab)) {
      leave();
      toast(l ? 'That room is full' : 'That room is closed');
    } else if (crew().length > 1) net.via = '';
  }
  hallView();
}
function hallStart() {
  line = window.tankHall(
    hall.id,
    onHello,
    onTell,
    id => {
      seen.delete(id);
      hallView();
    },
    hello,
  );
  /* always greet with what is true now, not with what was true before the phone slept */
  document.addEventListener('visibilitychange', () => !document.hidden && hello());
  setInterval(hallTick, 400);
}
