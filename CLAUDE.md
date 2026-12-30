# Two games in one repository

> **Read [`IN-WORK.md`](IN-WORK.md) first.** It says who is working on what right now, so that two people do not build the same thing. Write yourself in before a bigger piece of work, and take yourself out when it is live.

More than one person works here, each with their own Claude. First find out which of the two games is meant, and change only that one.

The names since 30 December 2026. Both belong to one family, **Tank Valor**. The repository, the folders and the links keep their old names, because the links are already in use.

| Name now | Was called | Folder |
|---|---|---|
| **Tank Valor Duel** (the first game) | Tank Wars | the main folder |
| **Tank Valor Arena** (the second game, seen from inside the tank) | Tanks War 2 | `tanks-war-2/` |

**Use only the new names.** Tank Wars and Tanks War 2 must not appear in anything a player sees: titles, menus, texts, invite messages, app name, pictures, link previews. Use the new names in commit messages and when talking to the people who work here, too. The old names may stay only in the table above and inside addresses, folder names and internal keys (`localStorage`, MQTT topics); do not rename those keys, or players lose their friends.

Write the names in Latin letters in every language. The title on the start screen has the same style in both games: "Tank" white, "Valor" yellow, and Duel or Arena on a red ribbon.

| Game | Where | Live |
|---|---|---|
| Tank Valor Duel (the first game) | everything outside `tanks-war-2/` (`index.html`, `js/`, `css/`, `audio/`, `icons/`) | https://zadehmaxim-ux.github.io/tank-wars/ |
| Tank Valor Duel, page for trying things out | `test/` | https://zadehmaxim-ux.github.io/tank-wars/test/ |
| Tank Valor Arena (seen from inside the tank) | `tanks-war-2/` | https://zadehmaxim-ux.github.io/tank-wars/tanks-war-2/ |
| Tank Valor Arena, Unity version | `arena-unity/`: finished build only, every new build replaces the folder, never edit inside it | https://zadehmaxim-ux.github.io/tank-wars/arena-unity/ |

Everything on `main` is live about one minute after a push.

## For every change to either game
1. Get the latest first: `git pull --rebase origin main`.
2. Raise the version number, or phones keep the old files.
   - Tank Valor Duel: the number behind every `?v=` in `index.html`, and in `tools/build.mjs`. Raise `tankV` in `js/room.js` as well when the new version cannot play online with the old one. Details are in `README.md`.
   - Tank Valor Arena: run `tanks-war-2/new-version.sh`. Details are in `tanks-war-2/CLAUDE.md`.
3. Commit with a short sentence that names the game, pull with rebase again, then push. If both of you changed the same place, keep both changes. Never force-push.
4. Open the live page and check it.

For Tank Valor Duel, bigger changes were first tried in `test/`, a full copy of the game with its own `?v=`, and moved to the real game afterwards. `npm test` and the other scripts in `package.json` play whole battles with simulated phones.

This repository is public: no passwords, keys or private details.
