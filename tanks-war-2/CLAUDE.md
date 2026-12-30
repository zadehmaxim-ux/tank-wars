# Tank Valor Arena: how to change it

This game was called Tanks War 2 until version 8. The folder and the link keep that name. Players must only ever see the name Tank Valor Arena.

This folder is the one and only source of Tank Valor Arena. More than one person works on it, each with their own Claude. There is no build step: what is in this folder on `main` is the live game, about one minute after a push.

Live: https://zadehmaxim-ux.github.io/tank-wars/tanks-war-2/

## Every change, in this order
1. **Get the latest first:** `git pull --rebase origin main`. Never copy older files over this folder.
2. A change to this game stays in `tanks-war-2/`. The first game, Tank Valor Duel, lives in the rest of the repository; how to change that one is in `../CLAUDE.md`.
3. Try it out: `npx http-server -c-1 .` in this folder, then open it in a browser.
4. `./new-version.sh` raises the version number (`window.tankV` in `link.js` and `?v=` in `index.html`). Without it phones keep the old files. Phones with different numbers cannot play each other.
5. Commit with a short sentence that says what changed, `git pull --rebase origin main` again, then `git push origin main`. If somebody else raised the version meanwhile, keep both changes and take the next higher number. Never force-push.
6. Look at the live page, and tell the players the new version number.

For something big or uncertain use a branch and a pull request instead, so that the other person can look at it first.

## Files
- `index.html`: page, menus and all styles
- `game.js`: rules, shells, computer enemy, inside view, practice, online battle, watching, friends
- `world.js`: 3D fields, shelters, tanks, targets, smoke
- `link.js`: connection between phones, through two free public MQTT servers
- `lang.js`: every text in English, Persian and Russian, one row `[en, fa, ru]`. A new text needs a row
- `sound.js`, `heroes.js`, `*.mp3`: sounds, heroes, music
- `three.min.js`, `mqtt.min.js`: libraries, do not edit

## Rules of the game that are decided
- Seen from inside the tank, two players, no account needed, works by link in Chrome. Portrait and landscape, down to 360 x 640.
- 30 seconds to drive for both tanks, then the shooter fires. The shooter may stop early, then the other has 3 seconds.
- Four shells. The numbers are in `GUNS` in `game.js`: Swift and Triple reach the far end of the enemy field, Heavy only from close to the border.
- Same place, shell, power and angle always give the same hit. No luck in the shells or the machine gun.
- Radar and aiming help can be switched on or off; online the host chooses them for both players.
- Messages stay small and do not cover the picture. Menus look like those of Tank Valor Duel.
- Friends saved on a phone must survive every update: keep the `localStorage` keys `tw2`, `tw2hall`, `tw2name`, `tw2train`, `tw2audio`, `tw2lang`.

## Good to know
- Online, each phone drives its own tank, and the phone that is shot at decides what the shell hits. A change to the rules or to a message must work on both phones and for somebody watching.
- To test online on one computer, open the page in two browser profiles. `window.tankServers=['ws://localhost:8883']`, set before the scripts load, uses your own MQTT server.
- `window.tw2` in the browser console gives access to the running game.
- This repository is public: no passwords, keys or private details.
