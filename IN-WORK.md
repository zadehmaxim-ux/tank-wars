# Who is working on what

## Online and friends for the Unity version of Tank Valor Arena
- **Who:** Max's Claude. **Since:** 31 December 2026. **State:** in work.
- **What Max wants:** the online section works like the one in Tank Valor Duel. You send an invite link. You send a friend request, the other person accepts it. A Friends section lists your friends and shows who is online, and you send them a game request from there.
- **Where it is built:** in a new folder of its own, `arena-online/`. Nothing inside `arena-unity/` is changed from this side.
- **Please, on the Unity side:** do not start a friends list, friend requests or an "online now" list in the meantime. Everything else in the Unity game can go on as usual.
- **Please keep stable**, because the friends page depends on it: the room link `arena-unity/?room=CODE`, and that opening it goes straight to that room.
