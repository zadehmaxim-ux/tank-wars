# Two games in one repository

More than one person works here, each with their own Claude. First find out which of the two games is meant, and change only that one.

| Game | Where | Live |
|---|---|---|
| Tank Wars (the first game) | everything outside `tanks-war-2/` (`index.html`, `js/`, `css/`, `audio/`, `icons/`) | https://zadehmaxim-ux.github.io/tank-wars/ |
| Tank Wars, page for trying things out | `test/` | https://zadehmaxim-ux.github.io/tank-wars/test/ |
| Tanks War 2 (seen from inside the tank) | `tanks-war-2/` | https://zadehmaxim-ux.github.io/tank-wars/tanks-war-2/ |

Everything on `main` is live about one minute after a push.

## For every change to either game
1. Get the latest first: `git pull --rebase origin main`.
2. Raise the version number, or phones keep the old files.
   - Tank Wars: the number behind every `?v=` in `index.html`, and in `tools/build.mjs`. Raise `tankV` in `js/room.js` as well when the new version cannot play online with the old one. Details are in `README.md`.
   - Tanks War 2: run `tanks-war-2/new-version.sh`. Details are in `tanks-war-2/CLAUDE.md`.
3. Commit with a short sentence that names the game, pull with rebase again, then push. If both of you changed the same place, keep both changes. Never force-push.
4. Open the live page and check it.

For Tank Wars, bigger changes were first tried in `test/`, a full copy of the game with its own `?v=`, and moved to the real game afterwards. `npm test` and the other scripts in `package.json` play whole battles with simulated phones.

This repository is public: no passwords, keys or private details.
