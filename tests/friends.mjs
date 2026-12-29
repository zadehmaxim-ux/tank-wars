// Requests, friends and challenges. node tests/friends.mjs <open|friends|direct|mates|edge>
import { servers, launch, phone, robot, state, until } from './lib.mjs';
const part = process.argv[2],
  N = { open: 8021, friends: 8022, direct: 8023, edge: 8024, mates: 8025 }[part];
await servers(new URL('..', import.meta.url).pathname, N, N + 1000);
const b = await launch(),
  U = 'http://localhost:' + N + '/';
let bad = 0;
const check = (n, v, x = '') => {
  console.log(v ? 'ok  ' : 'FAIL', n, v ? '' : JSON.stringify(x));
  if (!v) bad++;
};
const all = [];
const open = async i => {
  const p = await phone(b, U, i, { ws: N + 1000, speed: 1, flat: true });
  all.push(p);
  return p;
};
const id = p => p.evaluate(() => hall.id);
const shown = (p, s) => p.evaluate(s => !document.querySelector(s).hidden && document.querySelector(s).offsetHeight > 0, s);
const text = (p, s) => p.evaluate(s => document.querySelector(s).textContent, s);
const asks = (p, re, ms = 7000) => until(async () => (await shown(p, '#ask')) && re.test(await text(p, '#ask')), ms, 100);
const size = p => p.evaluate(() => (net ? crew().length : 0));
const both = (ps, n) => until(async () => (await Promise.all(ps.map(size))).every(v => v === n), 9000, 100);
const btn = (a, i) => `#plist [data-a="${a}"][data-p="${i}"]`;
const sees = (p, i, v = true) => until(() => p.evaluate(([i, v]) => !!online2(i) === v, [i, v]), 25000, 200);
const friends = async p => p.click('#nav [data-t="friends"]');
const quiet = async (p, ms = 2500) => {
  await p.waitForTimeout(ms);
  return !(await shown(p, '#ask'));
};
const plays = async ps => {
  await until(() => ps[0].evaluate(() => !document.getElementById('lgo').disabled), 5000);
  await ps[0].click('#lgo');
  for (const p of ps) await robot(p);
  return until(async () => (await Promise.all(ps.map(state))).every(s => s.n >= 1 && s.ph !== 'lobby'), 60000);
};

if (part === 'open') {
  const [A, B, C] = [await open(0), await open(1), await open(2)];
  const [a, bi, c] = await Promise.all([A, B, C].map(id));
  check('everybody sees everybody', (await sees(A, bi)) && (await sees(A, c)) && (await sees(C, a)));
  await friends(C);
  await C.click('#rqt');
  await A.click('#invite');
  check('open request arrives', await asks(B, /Max.*wants to play/));
  check('not at the one who switched it off', await quiet(C, 1000));
  check('status counts the players', /Request sent to 2 players/.test(await text(A, '#net')), await text(A, '#net'));
  await C.waitForSelector(btn('join', a));
  await B.click('#askyes');
  check('accepting brings both together', await both([A, B], 2));
  await C.click(btn('join', a));
  check('joining from the list', await both([A, B, C], 3));
  check('without any link', !/#g-/.test(U));
  const D = await open(3);
  check('a late one gets the request too', await asks(D, /Max.*wants to play/));
  await D.click('#askno');
  check('No closes it for good', await quiet(D));
  check('the battle runs', await plays([A, B, C]), await Promise.all([A, B, C].map(state)));
  await friends(D);
  check(
    'shows who is in a battle',
    await until(async () => /Max\s*In a battle/.test(await text(D, '#plist')), 8000),
    await text(D, '#plist'),
  );
await D.click(btn('play', a));
  check('says that the player is in a battle', /in a battle/.test(await text(D, '#toast')) && (await state(D)).ph === 'menu');
}
if (part === 'friends') {
  const [A, B, C] = [await open(0), await open(1), await open(2)];
  const [a, bi, c] = await Promise.all([A, B, C].map(id));
  await friends(A);
  await A.waitForSelector(btn('add', bi));
  await A.click(btn('add', bi));
  check('friend request arrives', await asks(B, /Max.*wants to be your friend/));
  check('button says asked', /Friend asked/.test(await text(A, btn('add', bi))));
  await B.click('#askyes');
  const isF = (p, i, v = true) => until(() => p.evaluate(([i, v]) => !!hall.fr[i] === v, [i, v]), 9000, 100);
  check('both are friends', (await isF(A, bi)) && (await isF(B, a)));
  await A.waitForSelector(btn('add', c));
  await A.click(btn('add', c));
  await asks(C, /wants to be your friend/);
  await C.click('#askno');
  check('No to a friend request', await until(() => A.evaluate(i => !hall.out[i] && !hall.fr[i], c), 6000));
  await A.click(btn('add', c));
  check('is not asked again after a No', await quiet(C));
  check('badge counts online friends', (await text(A, '#nav [data-t="friends"] em')) === '1');
  // the friend closes the game and comes back
  const ctx = B.context();
  await B.close();
  check('friend goes offline', await sees(A, bi, false));
  check('stays in the list as offline', /Lena\s*Offline/.test(await text(A, '#plist')), await text(A, '#plist'));
  const back = async () => {
    const p = await ctx.newPage();
    p.errs = [];
    p.on('pageerror', e => p.errs.push(e.message));
    await p.addInitScript(ws => {
      window.tankServers = ['ws://localhost:' + ws];
      Object.defineProperty(window, 'makeScene', { get: () => undefined, set() {} });
    }, N + 1000);
    await p.goto(U + '?in');
    all.push(p);
    return p;
  };
  await A.waitForTimeout(8000);
  let B2 = await back();
  check('friend comes back online', (await sees(A, bi)) && (await until(async () => /Lena is online/.test(await text(A, '#toast')), 4000)));
  check('friendship is saved', await B2.evaluate(i => !!hall.fr[i], a));
  // accepted while the other one was away
  await C.click('#nav [data-t="friends"]');
  await C.click(btn('add', bi));
  await asks(B2, /Tom/);
  await C.close();
  await sees(B2, c, false);
  await friends(B2);
  await B2.click(btn('yes', c));
  check('request can be accepted while the other is away', await B2.evaluate(i => !!hall.fr[i], c));
  // removed while the other one is away
  await B2.close();
  await sees(A, bi, false);
  await A.click(btn('del', bi));
  check('asks before removing', await A.evaluate(i => !!hall.fr[i], bi));
  await A.click(btn('del', bi));
  check('removed', await isF(A, bi, false));
  B2 = await back();
  check('the other one notices it later', await isF(B2, a, false));
}
if (part === 'direct') {
  const [A, B, C] = [await open(0), await open(1), await open(2)];
  const [a, bi, c] = await Promise.all([A, B, C].map(id));
  await friends(A);
  await A.waitForSelector(btn('play', bi));
  await A.click(btn('play', bi));
  check('challenge arrives', await asks(B, /Max.*challenges you/));
  check('nobody else is asked', await quiet(C, 1500));
  await B.click('#askno');
  check('No is reported', await until(async () => /Lena said no/.test(await text(A, '#toast')), 5000));
  await A.click('#lppl');
  await A.click(btn('play', bi));
  await asks(B, /challenges/);
  await A.click('#pback').catch(() => {});
  await A.click('#leave');
  check('leaving takes the challenge back', await until(async () => !(await shown(B, '#ask')), 6000));
  // a challenge during a battle against the computer
  await B.click('#start');
  await B.waitForTimeout(300);
  await friends(A);
  await until(() => A.evaluate(s => document.querySelector(s) && !document.querySelector(s).disabled, btn('play', bi)), 8000);
  await B.click('#dgo');
  await A.click(btn('play', bi));
  check('reaches a player who plays alone', await asks(B, /challenges/));
  await B.click('#askyes');
  check('both in the room', await both([A, B], 2));
  await A.click('#lppl');
  await A.click(btn('play', c));
  await asks(C, /challenges/);
  await C.click('#askyes');
  check('a third one can be asked', await both([A, B, C], 3));
  check('the battle runs', await plays([A, B, C]), await Promise.all([A, B, C].map(state)));
}
if (part === 'mates') {
  // friends and challenges in one go, the way people really use it
  const [A, B, C] = [await open(0), await open(1), await open(2)];
  const [a, bi, c] = await Promise.all([A, B, C].map(id));
  const mate = `#plist [data-a="play"][data-p="${bi}"]`;
  await friends(A);
  await A.click(btn('add', bi));
  await asks(B, /friend/);
  await A.click(mate);
  check('a challenge comes before an open friend request', await asks(B, /challenges/));
  await B.click('#askyes');
  check('both in the room', await both([A, B], 2));
  await A.evaluate(() => leave());
  await B.evaluate(() => leave());
  await friends(B);
  await B.click(btn('yes', a));
  check('friends afterwards', await until(() => A.evaluate(i => !!hall.fr[i], bi), 8000));
  await friends(A);
  check(
    'friend is shown online',
    await until(async () => /Friends\s*Lena\s*Online/.test(await A.innerText('#plist')), 8000),
    await A.innerText('#plist'),
  );
  // the friend is in a room with somebody else
  await B.click(btn('play', c));
  await asks(C, /challenges/);
  await C.click('#askyes');
  await both([B, C], 2);
  check('button says Join', await until(async () => (await text(A, mate)) === 'Join', 8000), await text(A, mate));
  await A.click(mate);
  check('friend is asked to let me in', await asks(B, /Max.*wants to join you/));
  await B.click('#askyes');
  check('all three in the room', await both([A, B, C], 3));
  check('the battle runs', await plays([B, A, C]));
  for (const p of [A, B, C]) await p.evaluate(() => leave());
  // the line of the friend breaks and comes back
  await friends(A);
  await B.context().setOffline(true);
  await B.waitForTimeout(1500);
  await B.context().setOffline(false);
  await until(() => A.evaluate(i => online2(i) && online2(i).st === 'free', bi), 25000);
  await A.click(mate);
  check('challenge after a break in the line', await asks(B, /challenges/, 12000));
  await B.click('#askyes');
  check('together again', await both([A, B], 2));
  for (const p of [A, B]) await p.evaluate(() => leave());
  // asleep for a while: the page is hidden, then used again
  const hide = v =>
    B.evaluate(v => {
      Object.defineProperty(document, 'hidden', { configurable: true, get: () => v });
      document.dispatchEvent(new Event('visibilitychange'));
    }, v);
  await friends(A);
  await hide(true);
  check('sleeping friend goes offline', await sees(A, bi, false));
  await hide(false);
  check('and is back at once', await until(() => A.evaluate(i => !!online2(i), bi), 6000));
  await A.click(mate);
  check('challenge after sleeping', await asks(B, /challenges/, 9000));
  await B.click('#askyes');
  check('together after sleeping', await both([A, B], 2));
  for (const p of [A, B]) await p.evaluate(() => leave());
  // an old version explains itself
  await friends(A);
  await A.evaluate(i => {
    seen.get(i).old = true;
    hallView();
    document.querySelector(`#plist [data-a="play"][data-p="${i}"]`).click();
  }, bi);
  check('old version is explained', /old version/.test(await text(A, '#toast')), await text(A, '#toast'));
}
if (part === 'edge') {
  const ps = [];
  for (let i = 0; i < 5; i++) ps.push(await open(i));
  const [A, B, C, D, E] = ps,
    ids = await Promise.all(ps.map(id));
  // two ask and both say yes at the same moment
  for (let r = 0; r < 3; r++) {
    await Promise.all([A.click('#invite'), B.click('#invite')]);
    await Promise.all([asks(A, /Lena/), asks(B, /Max/)]);
    await Promise.all([A, B].map(p => p.evaluate(() => document.getElementById('askyes').click())));
    const ok = await both([A, B], 2);
    const codes = await Promise.all([A, B].map(p => p.evaluate(() => net && net.code)));
    check('both say yes at once, round ' + (r + 1), ok && codes[0] === codes[1], [codes, await size(A), await size(B)]);
    await Promise.all([A, B].map(p => p.evaluate(() => net && document.getElementById('leave').click())));
    await A.waitForTimeout(700);
  }
  // no answer
  await A.evaluate(i => challenge(i), ids[2]);
  await asks(C, /challenges/);
  const code = await A.evaluate(() => net.code);
  check('an unanswered request goes away', await until(async () => !(await shown(C, '#ask')), 28000));
  check('and is reported', await until(async () => /did not answer/.test(await text(A, '#toast')), 6000));
  // a full room and a closed room
  for (const p of [B, C, D]) await p.evaluate(([i, c]) => joinRoom(i, c), [ids[0], code]);
  check('four in the room', await both([A, B, C, D], 4));
  await E.evaluate(([i, c]) => joinRoom(i, c), [ids[0], code]);
  check(
    'a fifth is sent back',
    await until(async () => /full/.test(await text(E, '#toast')) && (await state(E)).ph === 'menu', 20000),
    await state(E),
  );
  await E.evaluate(i => joinRoom(i, 'g-nosuchroom1'), ids[0]);
  check(
    'a closed room sends back',
    await until(async () => /closed/.test(await text(E, '#toast')) && (await state(E)).ph === 'menu', 20000),
  );
  // bad messages from outside must not do anything
  await E.evaluate(i => {
    const t = tankHall(
      '00000000000000aa',
      () => {},
      () => {},
      () => {},
    );
    setTimeout(() => {
      t.hello({ nm: '<img src=x onerror=alert(1)>', ch: 99, st: 'x', rq: '"><b>', n: 'q' });
      t.tell(i, { nm: null, t: 'friendyes' });
      t.tell(i, { nm: {}, t: 'play', c: 'javascript:1' });
      t.tell(i, { t: 5 });
    }, 800);
  }, ids[4]);
  await E.evaluate(i => {
    const t = tankHall(
      '00000000000000bb',
      () => {},
      () => {},
      () => {},
    );
    setTimeout(() => {
      t.tell(i, { nm: null, t: 'friendyes' });
      t.tell(i, { nm: {}, t: 'play', c: 'javascript:1' });
    }, 800);
  }, ids[0]);
  await A.waitForTimeout(2500);
  check('nobody becomes a friend unasked', await A.evaluate(() => !Object.keys(hall.fr).length));
  await friends(E);
  check('names are cleaned', !/<img/.test(await E.evaluate(() => document.getElementById('plist').innerHTML)));
}
for (const p of all) if (p.errs.length) check('errors', false, p.errs.slice(0, 2));
console.log(part, bad ? 'FAILED' : 'GOOD');
await b.close();
process.exit(bad ? 1 : 0);
