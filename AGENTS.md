# AGENTS.md: read this before you change anything

This repository holds **Prikklok**, the staff app of a real restaurant (accounts, clocking in and out, schedules, payroll), with a game in it:
**Wolkentuin / 云上花园** ("Echo Isles" in code and notes). Several AI developers work on the game at the same time.

**Push to `main` = live for all staff within a minute.** Vercel (<https://chensgardenplan.vercel.app>) publishes `web/` as it is; there is no build step. Headers live in `web/vercel.json`. The old Netlify address is frozen since 24-12-2026: it keeps its last version and gets no updates.
**This repository is public.** No names of staff, no keys, no photos of people or of the restaurant, no saved games, no private notes.

Then read [`docs/AI-DEVELOPMENT-COORDINATION.md`](docs/AI-DEVELOPMENT-COORDINATION.md): who owns what, the shared interfaces, what is really finished.
Pictures of how it should look: [`docs/style/STYLE-GUIDE.md`](docs/style/STYLE-GUIDE.md).

## Never touch from game work
- `web/app.js`, `web/styles.css`, `web/index.html`, `web/config.js`, `web/contract.js`, `web/loonfiche.js`, `web/route.js`, `web/avatar.js`
- `supabase/schema.sql`, `supabase/mato-*.sql`, `supabase/officient-nightly.sql`, every edge function except `supabase/functions/echo`
- the live database: no migration, no `delete`, no `drop`. A new table goes as an additive file in `supabase/` for the lead to review.

The game knows a staff member's first name and id, nothing else. It never reads or writes hours, shifts or pay, and playing never counts for work.

## Working rules
1. Your own branch (`astra/…`, `grok/…`, `codex/…`, `claude/…`), never directly on `main`. Commit and push often.
2. Before you start and before you hand over: `git fetch origin && git merge origin/main`, solve conflicts **keeping both sides**, run all tests.
3. Never force-push, reset, revert or delete somebody else's branch or unmerged work.
4. Put new things in **new files in your own folder**. In the shared files (list in the coordination document) add a few lines, no rewrites, no reformatting.
5. Changed `web/sky/echo/rules/`? Run `node tests/echo/copy.mjs` (the server has its own copy). Changed a land's homes or finds? Run `node tests/sky/lands.test.mjs --write`
   or `node tests/sky/isles.test.mjs --write` first, then the copy.
6. Say what is really done. "Tested" means you ran it; write what you did not try (a real phone, two players).
7. Update your own row in "What is really finished" in the coordination document in the same commit.

## Run and test
```sh
python3 -m http.server 8080 -d web            # then open http://localhost:8080/sky/play.html (no account, nothing goes to a server)
#   ?place=castle|haunt|fair|peak|park  &tier=low|medium|high  &hour=0..1  &weather=clear|breeze|rain|mist|storm  &lang=en|zh  &fresh=1  &friends=1&me=a
for f in tests/sky/*.test.mjs tests/echo/*.test.mjs; do node --test "$f" || echo "FAILED $f"; done
```
Before every handover at least `node --test tests/sky/names.test.mjs` (two seconds): it finds names that nobody made.
The browser tests need Playwright (`NODE_PATH=$(npm root -g)`). In the page `window.__sky` shows the state (`state`, `set(x, y, z, yaw)`, `parts`, `store`, `w`, `cam`).
A test that only fails on a busy machine: run that one again alone before you call it broken.

## The owner's standing wishes
- Smooth and sharp on a phone first. Easy, relaxing, fun. Small controls, few pop-ups, no extra loading screens, no new films, never take the camera away without need.
- In the game only English and Chinese (the owner, 25-12): Chinese for whoever has the app in Chinese, English for everybody else. The staff app keeps its own languages. Joined work that still has Dutch? Run `node art/sky/english.mjs`.
- Only the player fights (the owner, 25-12): pets never battle anything. No pet attacks, pet health bars, pet buttons or pet-against-pet battles. Pets are peaceful company.
- The park is called **Disney Park**: the owner decided, do not rename it or ask.
- Creatures, people, places, music and names are original. No figures, maps, logos or models from existing games or films.
- Characters are adults, decently and fully dressed. No loot boxes, no payments, no daily duty, no streaks, nothing lost by staying away.
- No paid generation services without the owner's explicit yes. Models are made by the Python scripts in `art/sky/`.
