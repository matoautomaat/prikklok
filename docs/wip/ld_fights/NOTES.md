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

## 11:55
- Castle seen: cat 3 taken (Gelukskatje 1 / 90), chest 2 opened (Drakenparasol), all other cats/chest photographed at their places. Petting a wild Porsela works, "Uitdagen" shows, name label shows.
- Fair cat 6 was inside the solid ghost house: moved to (24,-30.5); test added. Hints corrected.
- Open: fight with a wild one of the castle in the browser (server side is tested), book page, pictures of haunt/fair cats.

## 12:02 done
- Wild Vonkel in the castle met, fought (5 turns) and caught with a golden lantern in the browser. All test files pass (server.test: 8 skipped, no postgres here).
- Not seen: finds page of the book, cats/chests of haunt and fair in a picture, throne picture after the repair. Own server and browser stopped.
