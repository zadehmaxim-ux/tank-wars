function view() {
  const home = dtry != null ? dhome : S.phase === 'menu',
    menu = home && tab === 'battle' && !soundOpen,
    ov = soundOpen || menuOpen,
    snd2 = soundOpen || (home && tab === 'sound'),
    over = S.phase === 'over',
    lob = S.phase === 'lobby',
    gd = !home && dtry == null && (demo || S.phase === 'guide'),
    dk = dtry != null || S.phase === 'deck' || (home && tab === 'deck');
  $('nav').hidden = !home;
  $('heroes').hidden = !(home && tab === 'heroes');
  $('audio').hidden = !snd2;
  $('wide').classList.toggle('home', home || S.phase === 'lobby');
  $('snd').hidden = home || ov || S.phase === 'over' || S.phase === 'lobby';
  if (home) navView();
  if (home && tab === 'heroes') heroView();
  audioView();
  $('pause').hidden = !menuOpen || soundOpen;
  {
    const hot2 = !!S.rush && !home && !over;
    document.body.classList.toggle('fast', hot2);
    $('edge').hidden = !hot2;
    if (home || over) $('rush').hidden = true;
  }
  if (menuOpen) pauseView();
  tune();
  $('deck').hidden = !dk || ov;
  $('guide').hidden = !gd || ov;
  const ppl = peopleOpen() && !ov;
  $('lobby').hidden = !lob || ov || ppl;
  if (S.phase !== 'roll') $('up2').hidden = true;
  $('people').hidden = !ppl;
  if (ppl && document.activeElement !== $('nick2')) $('nick2').value = nick;
  hallView();
  updateView();
  $('help').hidden = home || over || lob || gd || dk || ov || (!!net && (mine() || net.watch));
  $('logo').hidden = !menu;
  $('next').textContent = 'Next battle';
  $('next').disabled = false;
  $('room').hidden = !net;
  if (net && !leading()) {
    $('next').textContent = 'Host starts the next one';
    $('next').disabled = true;
  }
  $('menu').hidden = !menu;
  $('over').hidden = !over || ov;
  const gu = !home && !over && !lob && !gd && !dk && !ov && guard() >= 0;
  $('guard').hidden = !gu;
  if (gu) guardView();
  const see = !!net && !!net.watch;
  document.body.classList.toggle('watch', see);
  $('seeing').hidden = !see || home || over || lob || ov;
  if (!net || see) $('eyes').hidden = true;
  $('play').hidden = home || over || lob || gd || dk || ov || gu || see;
  $('hud').hidden = home || lob || dk;
  if (lob) {
    lobbyView();
    return;
  }
  if (home && tab !== 'battle' && tab !== 'deck') return;
  if (dk) {
    deckView();
    return;
  }
  if (menu) {
    const step = (id, list, cur2, nm) => {
      const n = list.length;
      $(id).innerHTML =
        `<button type="button" data-i="${(cur2 + n - 1) % n}" aria-label="Previous">‹</button><b>${nm(list[cur2])}</b><button type="button" data-i="${(cur2 + 1) % n}" aria-label="Next">›</button>`;
    };
    $('tclk').textContent = 'Shot timer: ' + (S.clk ? 'on' : 'off');
    $('tclk').setAttribute('aria-pressed', S.clk);
    step('mvs', MOVES, S.mv, m => m);
    step('maps', MAPS, S.map, m => m.k);
    $('modes').innerHTML = MODES.map((m, i) => `<button type="button" data-i="${i}" aria-pressed="${i === S.mode}">${m[0]}</button>`).join(
      '',
    );
    return;
  }
  hud();
  when();
  if (over) return;
  if (gd) {
    guideView();
    return;
  }
  const t = S.T[S.turn],
    on = mine();
  const gx = $('guns').scrollLeft;
  {
    const h = t.deck;
    $('guns').style.gridTemplateColumns =
      h.length < 7 && !document.body.classList.contains('flat') ? `repeat(${Math.max(5, h.length)},minmax(0,1fr))` : '';
  }
  $('guns').innerHTML = t.deck.map(i => gunBtn(GUNS[i], i, i === t.gun, on && t.ammo[i] > 0 && !(t.ice && i), t.ammo[i], t.lv[i])).join('');
  $('guns').scrollLeft = gx;
  if (on) findZone();
  $('info').textContent = on
    ? GUNS[t.gun].laser
      ? gunName(t.gun, t.lv[t.gun]) + ': set the angle and fire'
      : gunName(t.gun, t.lv[t.gun]) + (crowd() ? ' at ' + S.T[target(S.turn)].nm + ' · tap others' : ': set the angle, let go in the green')
    : gunName(t.gun, t.lv[t.gun]);
  if (on && t.ice) $('info').textContent = 'Frozen! Only the standard shell works this turn';
  if (on && t.fog) $('info').textContent = 'Dust everywhere! No help with aiming this turn';
  for (const b of ['up', 'dn']) $(b).disabled = !on;
  const rd = S.phase === 'roll' && !offer,
    go2 = canRide();
  for (const b of ['goL', 'goR']) $(b).disabled = !go2 || rider().net > 0 || !(rider().fuel > 0);
  if (rd) $('info').textContent = go2 ? 'Everybody drives now' : 'Waiting for the others';
  if ($('fire').classList.contains('rd') !== rd) {
    $('fire').classList.toggle('rd', rd);
    $('fire').innerHTML = rd ? 'Ready<small>stay here</small>' : 'Fire<small>hold, then let go</small>';
  }
  fuelView();
  $('fire').disabled = !on && !(rd && go2);
  const u = $('pow').children[1];
  u.hidden = !on || t.fog > 0;
  if (on) {
    u.style.left = zone[0] * 100 + '%';
    u.style.width = (zone[1] - zone[0]) * 100 + '%';
  }
  deg();
  power();
}
const pick = (id, fn) =>
  $(id).addEventListener('click', e => {
    const b = e.target.closest('button');
    if (b) fn(+b.dataset.i);
  });
const save = () => {
  try {
    localStorage.setItem('tanks', JSON.stringify({ mode: S.mode, map: S.map, mv: S.mv, clk: S.clk, v: 2 }));
  } catch {}
};
pick('modes', i => {
  S.mode = i;
  S.clk = i !== 3;
  land();
  save();
  view();
});
pick('maps', i => {
  S.map = i;
  S.wind = i === 5 ? 0 : 9;
  land();
  save();
  view();
});
pick('mvs', i => {
  S.mv = i;
  save();
  view();
});
pick('guns', i => {
  if (mine() && S.T[S.turn].ammo[i] > 0 && !(S.T[S.turn].ice && i)) {
    S.T[S.turn].gun = i;
    view();
  }
});
$('tclk').onclick = () => {
  S.clk = !S.clk;
  save();
  view();
};
$('start').onclick = () => {
  S.R = DUEL();
  S.wins = [0, 0];
  S.first = 0;
  begin();
};
$('next').onclick = () => {
  if (net) {
    if (leading()) {
      net.set.map = (net.set.map + 1) % 6;
      match();
    }
    return;
  }
  S.map = (S.map + 1) % 6;
  save();
  begin();
};
$('back').onclick = () => {
  if (net) {
    leave();
    return;
  }
  S.phase = 'menu';
  lastTrail = [];
  land();
  view();
};
$('invite').onclick = () => online();
$('leave').onclick = () => {
  dropAsked();
  leave();
};
$('copy').onclick = () => {
  const ok = () => {
    $('copy').textContent = 'Copied';
    setTimeout(() => ($('copy').textContent = 'Copy link'), 1500);
  };
  try {
    navigator.clipboard.writeText($('link').textContent).then(ok, () => status('Press and hold the link to copy it.'));
  } catch {
    status('Press and hold the link to copy it.');
  }
};
$('help').onclick = () => {
  if (S.phase === 'aim' && !(net && (mine() || net.watch))) guide();
};
$('unsee').onclick = () => net && leave();
$('gok').onclick = endGuide;
$('gdemo').onclick = show;
pick('dpics', i => {
  decks.ch[seat] = i;
  keepDecks();
  view();
});
pick('dtabs', j => {
  undo = null;
  decks.on[seat] = j;
  look = null;
  full = false;
  keepDecks();
  view();
});
const swap = i => {
  const d = cur(),
    k = d.indexOf(i);
  undo = null;
  if (k >= 0) {
    d.splice(k, 1);
    sfx.take();
  } else if (d.length < MAX && i) {
    d.push(i);
    sfx.add();
  } else sfx.no();
  keepDecks();
  view();
};
const choose = i => {
  undo = null;
  if (look === i && i) swap(i);
  else {
    look = i;
    sfx.click();
    tryCard(i);
    view();
  }
};
pick('dgrid', choose);
pick('upc', choose3);
$('dslots').onclick = e => {
  const b = e.target.closest('button');
  if (!b) return;
  if (b.dataset.del) {
    const j = decks.on[seat];
    undo = { s: seat, j, d: cur() };
    decks.d[seat][j] = [];
    look = null;
    sfx.take();
    keepDecks();
    view();
  } else choose(+b.dataset.i);
};
$('dinfo').onclick = e => {
  if (e.target.closest('#put')) {
    swap(look);
    return;
  }
  if (e.target.id === 'undo' && undo) {
    decks.d[undo.s][undo.j] = undo.d;
    decks.on[undo.s] = undo.j;
    undo = null;
    sfx.add();
    keepDecks();
    view();
  }
};
$('nav').onclick = e => {
  const b = e.target.closest('button');
  if (!b) return;
  tab = b.dataset.t;
  seat = 0;
  look = null;
  full = false;
  undo = null;
  $('msg').textContent = '';
  if (wantNow !== 'menu') tune('menu');
  view();
};
pick('hpics', i => {
  decks.ch[0] = i;
  keepDecks();
  say(ACT[i].joy[(Math.random() * 3) | 0][1], 2);
  view();
});
$('dgo').onclick = () => {
  sfx.go();
  go();
};
document.querySelectorAll('.tg[data-k]').forEach(
  b =>
    (b.onclick = () => {
      const q = b.dataset.k;
      AU.on[q] = !AU.on[q];
      if (AU.on[q] && !AU[q]) AU[q] = 0.5;
      setVol();
      audioView();
      hear3(q);
    }),
);
document.querySelectorAll('.vol input[data-k]').forEach(e => {
  e.oninput = () => {
    const q = e.dataset.k;
    AU[q] = e.value / 100;
    AU.on[q] = AU[q] > 0;
    setVol();
    audioView();
    if (q !== 'fx') hear3(q);
  };
  e.onchange = () => hear3(e.dataset.k);
});
let backT = 0;
const hear3 = q => {
  if (q === 'fx') {
    sfx.boom(50);
    return;
  }
  if (S.phase !== 'menu') return;
  tune(q);
  clearTimeout(backT);
  if (q === 'battle')
    backT = setTimeout(() => {
      if (S.phase === 'menu') tune('menu');
    }, 7000);
};
$('mute').onclick = () => {
  const v = !(AU.on.menu || AU.on.battle || AU.on.fx);
  if (!v) AU.was = { ...AU.on };
  AU.on = v ? { menu: true, battle: false, fx: true, ...AU.was } : { menu: false, battle: false, fx: false };
  setVol();
  audioView();
};
/* how solid the menus are: 0 shows the battlefield behind them, 100 hides it */
let glass = 30;
try {
  const v = localStorage.getItem('tankglass');
  if (v !== null) glass = clamp(Math.round(+v) || 0, 0, 100);
} catch {}
function setGlass(v) {
  glass = v;
  document.documentElement.style.setProperty('--sol', v / 100);
  $('v_glass').value = v;
  $('v_glass').style.setProperty('--v', v + '%');
  $('v_glass').nextElementSibling.textContent = v;
  $('gbtn').setAttribute('aria-pressed', v > 50);
  try {
    localStorage.setItem('tankglass', v);
  } catch {}
}
$('v_glass').oninput = e => setGlass(+e.target.value);
$('gbtn').onclick = () => setGlass(glass > 50 ? 30 : 100);
setGlass(glass);
$('langs').onclick = e => {
  const b = e.target.closest('button');
  if (!b) return;
  setLang(b.dataset.l);
  view();
};
$('aclose').onclick = () => {
  soundOpen = false;
  view();
};
addEventListener(
  'click',
  e => {
    if (e.target.closest && e.target.closest('#nav button,#dgo,#dback,#dtabs button,#dpics button,#undo,[data-del]')) {
      look = null;
      endTry();
    }
  },
  true,
);
addEventListener(
  'click',
  e => {
    const b = e.target.closest && e.target.closest('button');
    if (b && !b.closest('#dgrid,#dslots,.vol,#fire,#guard') && b.id !== 'dgo') sfx.click();
  },
  true,
);
$('dback').onclick = () => $('back').click();
pick('ggrid', i => {
  gsel = i;
  show();
});
const byHash = () => {
  const h = location.hash.slice(1);
  if (/^g-[a-z0-9]{3,12}$/.test(h) && !(net && net.code === h)) online(h);
};
addEventListener('hashchange', byHash);
const openMenu = v => {
  drop();
  menuOpen = v;
  soundOpen = false;
  asking = '';
  view();
};
$('snd').onclick = () => openMenu(true);
$('presume').onclick = () => openMenu(false);
$('psound').onclick = () => {
  soundOpen = true;
  view();
};
$('pagain').onclick = () => {
  menuOpen = false;
  S.first = 1 - S.first;
  shells = [];
  texts = [];
  say('', 0);
  begin();
};
$('pquit').onclick = () => {
  asking = 'quit';
  view();
};
$('pexit').onclick = () => {
  if (['deck', 'x'].includes(S.phase) && !net) exitNow();
  else {
    asking = 'exit';
    view();
  }
};
$('pno').onclick = () => openMenu(false);
$('pyes').onclick = () => {
  if (asking === 'exit') exitNow();
  else {
    asking = '';
    giveUp();
  }
};
addEventListener('keydown', e => {
  if ((e.code === 'Escape' && !$('snd').hidden) || menuOpen) openMenu(!menuOpen);
});
for (const [id, s] of [
  ['up', 1],
  ['dn', -1],
]) {
  $(id).addEventListener('pointerdown', e => {
    if (mine()) {
      held = s;
      S.T[S.turn].a = clamp(Math.round(S.T[S.turn].a) + s, -5, 88);
      deg();
    }
  });
}
/* drive left and right while it is your turn */
let engineT = 0;
const startRide = d => {
    if (!canRide() || (S.phase === 'aim' && net && net.hold) || menuOpen || soundOpen) return;
    ride = d;
    if (clock - engineT > 1.7) {
      engineT = clock;
      sfx.engine();
    }
  },
  stopRide = () => {
    if (!ride) return;
    ride = 0;
    if (canRide()) view();
  };
for (const [id, d] of [
  ['goL', -1],
  ['goR', 1],
])
  $(id).addEventListener('pointerdown', () => startRide(d));
/* full screen on phones that can do it. The page around the game (see index.html) turns the picture sideways */
const page = (() => {
  try {
    return parent.document ? parent : window;
  } catch {
    return window;
  }
})();
$('wide').onclick = async () => {
  try {
    if (page.document.fullscreenElement) await page.document.exitFullscreen();
    else {
      await page.document.documentElement.requestFullscreen();
      await page.screen.orientation.lock('landscape');
    }
  } catch {}
};
document.body.classList.toggle(
  'canfull',
  !!page.document.fullscreenEnabled && !page.matchMedia('(display-mode: fullscreen)').matches && matchMedia('(pointer: coarse)').matches,
);
const load = () => {
    if (S.phase === 'roll') {
      if (!canRide() || offer || menuOpen || soundOpen) return;
      ready = true;
      ride = 0;
      view();
      return;
    }
    if (mine() && !(net && net.hold) && !soundOpen && !menuOpen) {
      ride = 0;
      S.phase = 'charge';
      pow = 0;
      held = 0;
    }
  },
  shoot = () => {
    if (S.phase === 'charge') fire(Math.max(0.03, pow));
  },
  drop = () => {
    held = 0;
    stopRide();
    if (S.phase === 'charge') {
      S.phase = 'aim';
      pow = 0;
      power();
    }
  };
$('fire').addEventListener('pointerdown', e => {
  e.preventDefault();
  try {
    $('fire').setPointerCapture(e.pointerId);
  } catch {}
  load();
});
addEventListener('pointerup', () => {
  held = 0;
  stopRide();
  shoot();
});
addEventListener('pointercancel', drop);
addEventListener('blur', drop);
addEventListener('contextmenu', e => e.preventDefault());
for (const [id, d] of [
  ['gup', 1],
  ['gdn', -1],
])
  $(id).addEventListener('pointerdown', () => {
    held = d;
  });
$('flak').addEventListener('pointerdown', e => {
  e.preventDefault();
  intercept();
});
const point = e => {
  const g = guard();
  if (g >= 0 && e.buttons && !menuOpen && !soundOpen) {
    const b = cv.getBoundingClientRect(),
      q = G ? G.unproject(e.clientX - b.left, e.clientY - b.top) : [(e.clientX - b.left - ox) / k, (ch - (e.clientY - b.top)) / k],
      [x, y] = pivot(g),
      X = (q[0] - x) * S.A[g].d,
      Y = q[1] - y;
    if (Math.hypot(X, Y) > 30) {
      S.A[g].ang = clamp(laserDeg(X, Y), ...LASER);
      gdeg();
    }
    return;
  }
  if (!mine() || !e.buttons) return;
  const t = S.T[S.turn],
    b = cv.getBoundingClientRect();
  if (crowd()) {
    const q = G ? G.unproject(e.clientX - b.left, e.clientY - b.top) : [(e.clientX - b.left - ox) / k, (ch - (e.clientY - b.top)) / k];
    if (e.type === 'pointerdown') {
      const j = foes(S.turn).find(i => Math.hypot(q[0] - S.T[i].x, q[1] - S.T[i].y - 20) < 58);
      if (j != null) {
        choose2(j);
        return;
      }
    }
    const dx = (q[0] - t.x) * t.dir;
    if (dx < -30) {
      const j = nearest(
        foes(S.turn).filter(i => (S.T[i].x - t.x) * t.dir < 0),
        t.x,
      );
      if (j >= 0) {
        face2(S.turn, j);
        view();
      }
    }
  }
  let x = ((e.clientX - b.left - ox) / k - t.x) * t.dir,
    y = (ch - (e.clientY - b.top)) / k - t.y - 33;
  if (G) {
    const q = G.unproject(e.clientX - b.left, e.clientY - b.top);
    x = (q[0] - t.x) * t.dir;
    y = q[1] - t.y - 33;
  }
  if (Math.hypot(x, y) < 25) return;
  t.a = clamp((Math.atan2(y, Math.max(x, 0.01)) * 180) / Math.PI, -5, 88);
  deg();
};
cv.addEventListener('pointerdown', point);
cv.addEventListener('pointermove', point);
addEventListener('keydown', e => {
  if (!$('guard').hidden) {
    if (e.code === 'Space') {
      e.preventDefault();
      if (!e.repeat) intercept();
    }
    if (e.code === 'ArrowUp') held = 1;
    if (e.code === 'ArrowDown') held = -1;
    return;
  }
  if (!S.T.length || $('play').hidden) return;
  if (e.code === 'Space' || e.code === 'ArrowUp' || e.code === 'ArrowDown') e.preventDefault();
  if (e.repeat) return;
  if (e.code === 'Space') load();
  if (e.code === 'ArrowLeft' || e.code === 'KeyA') startRide(-1);
  if (e.code === 'ArrowRight' || e.code === 'KeyD') startRide(1);
  if (mine() && e.code === 'ArrowUp') held = 1;
  if (mine() && e.code === 'ArrowDown') held = -1;
});
addEventListener('keyup', e => {
  if (e.code === 'Space' && !$('play').hidden) {
    e.preventDefault();
    shoot();
  }
  if (e.code.startsWith('Arrow')) held = 0;
  if (['ArrowLeft', 'ArrowRight', 'KeyA', 'KeyD'].includes(e.code)) stopRide();
});

/* ===== start ===== */
function boot() {
  S.wind = S.map === 5 ? 0 : 9;
  land();
  const po = new ResizeObserver(() => {
    pad = $('panel').offsetHeight;
    document.documentElement.style.setProperty('--pad', pad + 'px');
  });
  po.observe($('panel'));
  const ro = new ResizeObserver(size);
  ro.observe(cv);
  size();
  view();
  let last = performance.now();
  const loop = n => {
    const dt = Math.min(0.05, (n - last) / 1000);
    last = n;
    hush = dtry != null && runs > 0;
    requestAnimationFrame(loop); // first, so that a fault in one picture can never stop the game
    tick(dt);
    hush = false;
    draw();
  };
  requestAnimationFrame(loop);
  byHash();
  hallStart();
}
boot();
/* for the tests in tests/ */
window.tankGame = {
  get S() {
    return S;
  },
  set S(v) {
    S = v;
  },
  get net() {
    return net;
  },
  get zone() {
    return zone;
  },
  get shells() {
    return shells;
  },
  get decks() {
    return decks;
  },
  get G() {
    return G;
  },
  trial,
  plan,
  lead,
  aimed,
  guard,
  intercept,
  target,
  foes,
  land,
  begin,
  fire,
  step: dt => tick(dt),
};
