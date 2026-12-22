# How to go on if this computer disappears (kept on branch feature/resto; remove docs/wip before anything goes to main)
Situation 22 December 22:45 UTC. Live = main at 1a0d278. The owner approved: rebuild the restaurant first, put it live on their account only when tested, then the turtle world. Not too many makers at once: about eight at most.

1. Clone the project, check out feature/resto (restaurant) and feature/turtle (second round, plan in docs/ECHO-ISLES-2.md).
2. docs/wip/BRIEF.md = the rules, the owners of the files, the limits. docs/wip/rb_<maker>/NOTES.md = how far each maker is; their scripts are beside it. docs/wip/workflows = the scripts that started the makers; docs/wip/tools = safe3.sh (saves everything every 2 minutes: start this FIRST), slot.sh.
3. Not in the project, because it is public: the photos and the drawings. Get them again:
   - the 360 pictures: docs/wip/resto/near.cjs and out2.cjs open the street view around 51.0334,3.1090 and print the picture ids and addresses; download the address + `=w6000-h3000-k-no`; crop.py cuts straight views (the list of views stands in the names: A = south room, B = outside, C = bar room, D = front room).
   - the restaurant's website, /wp-content/uploads/2025/ : photos of the terrace, pond, bar, sign, machines, dishes.
   - the drawing of Xin, its turnarounds, the raw 3D shapes, the six new kinds, dragon and turtle: in the owner's Higgsfield history (uploads and generations of 22 December, 17:50-19:45 UTC and later).
4. Python with Blender: python3.13 venv with bpy 5.x, numpy, pillow, scipy.
5. Going live: all tests, phone-size check, server function first if the rules changed, squash to one commit without docs/wip, push to main; Sky.only in web/app.js stays the owner's account.

## 23:31 UTC: FIRST VERSION LIVE (main = ed22c1f, owner's account only)
Made from feature/resto 87ed673 + four small sounds, in the worktree /home/user/prikklok-live (squash of web, art, tests; docs/wip left out). The makers go on; the next version goes live the same way: git checkout <tested commit> -- web art tests on top of origin/main.

## 23:53 UTC, from the owner: NO CREDITS
Nobody uses Higgsfield (or anything else that costs credits) without asking the owner first and getting a yes. Everything is made in Blender and Python. Round two of the restaurant (bigger rooms, kitchen you can walk into, the owner's own characters as guests, camera that stays in the room, better face for Xin) is on branch feature/resto2. The sound without voices is live (main = 9a57b16).
