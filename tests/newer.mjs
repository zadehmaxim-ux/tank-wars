// A page that is still open loads the new version by itself, but only in the menu and only once.
import { servers, launch, phone, until } from './lib.mjs';
await servers(new URL('..', import.meta.url).pathname, 8081, 9081);
const b = await launch(),
  p = await phone(b, 'http://localhost:8081/', 0, { ws: 9081 });
let asked = 0,
  loads = 0;
await p.route(/\?new=/, async r => {
  asked++;
  const a = await r.fetch();
  await r.fulfill({ response: a, body: (await a.text()).replace(/\?v=\d+/g, '?v=999') });
});
p.on('load', () => loads++);
const again = () => p.evaluate(() => ((askedNew = 0), newer()));
await p.click('#start');
await again();
const calm = asked === 0;
await p.reload();
loads = 0;
await until(async () => loads > 0 || (await again().catch(() => {})), 8000);
await p.waitForTimeout(1500);
await again();
await p.waitForTimeout(1500);
console.log(calm ? 'ok   not during a battle' : 'FAIL asked during a battle');
console.log(loads === 1 ? 'ok   loads once' : 'FAIL loads ' + loads, 'asked', asked, p.errs);
console.log(calm && loads === 1 && !p.errs.length ? 'newer GOOD' : 'newer BAD');
await b.close();
process.exit();
