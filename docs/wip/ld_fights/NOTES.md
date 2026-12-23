# FIGHTS: notes
- 11:15 read everything. Plan: rules/guards.js (teams, words, gifts; hand written), rules/lands.js (homes and finds of the lands, written by `node tests/sky/lands.test.mjs --write`), core.js: `fight {guard}`, `p.guards` (additive), a list of homes per land (never mixed with the isles: ids and who is where of the isles stay the same). duel.js `meet({ guard, ring })`, main.js guardFight.
- Then cats and chests: ids k_<land>N / t_<land>N, open(C) gets empty cats/treasures/pads, hints in finds_hints.js, area names in texts.js.
- 11:25 rules, server, screen of the guards done; seen in the browser (390x844): hall won (12 turns), button -> gate opens; throne won, gate 2 opens; dragon lost twice (levels 11-13, then 9-11, then 7-9), nothing lost, button back. Server 8671 / browser CDP 9671 (open.sh, go.sh).
- Extra: own friend that is still on another floor comes at once at the start of a fight (duel.js).
- To do: butler pictures, haunt; finds live; tests of guards + lands; copy.mjs after every rules change.

## 11:33
- Finds live (90 cats), hints, area names, tests/sky/lands.test.mjs extended (guards, balance, wild ones, finds).
- Butler seen in the browser: won, gift, both animals in view after repair (haunt.js room lens overruled the fight; duel.js: in a fixed round the lens stays out of the walls).
- To do: cats/chests in pictures, wild one in the castle, book, all tests.
