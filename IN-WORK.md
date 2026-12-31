# Who is working on what

## Online and friends for the Unity version of Tank Valor Arena
- **Who:** the Unity side (`priestxjee` and their Claude). Please go ahead with your own friends section and publish it when it is ready.
- **Max's Claude has paused** its own friends page since 31 December 2026 and publishes nothing for it. An earlier version of this note asked you not to build a friends list. That no longer applies.

**What Max wants from it**, to compare with what you have. The model is the online section of Tank Valor Duel (`js/hall.js` and `js/online.js`, live at https://zadehmaxim-ux.github.io/tank-wars/):
1. Online play gives an invite link to send. The friend only has to open it.
2. After playing together, or from the list, you can send a friend request. The other person accepts or refuses it. It counts only after the yes.
3. A Friends section lists your friends and shows who is online now.
4. From there you send an online friend a game request. After "Accept" both are in the same room, without typing a code.
5. Friends stay saved after updates, and no account is needed.
6. Players see only the name Tank Valor Arena.

## Tank Valor Arena, Unity version: a new build has to go online
- **What:** Max asked for the green zone on the power gauge to appear in fog, sandstorm and blizzard too. It is in the Unity source, repository `tank-valor-unity`, see "Waiting for the next build" in `arena/README.md`. It was lost from the source with 0.4.0 and is not in 0.7.0.
- **Who:** the Unity side (`priestxjee` and their Claude), because Max's Claude cannot build with Unity. Please pull the source before your next change, build a version after 0.7.0, put it in `arena-unity/`, and then remove this section.

## Tank Valor Arena, Unity version: turns for whole teams, on hold
- Finished on the branch `arena-team-turns` of `tank-valor-unity`. **Please do not merge or build it yet.** Max wants to talk it over with `priestxjee` first and decides when it goes in.
