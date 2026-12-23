# PEOPLE (maker of the people who live on the isles)

Started 04:03 UTC. Stop about 05:45.

## Decided
- Own files: `art/sky/village.py` -> `web/sky/assets/village.pack|webp`, `web/sky/echo/village_body.js` (copy of crowd_body.js, made fit for open ground), `village_who.js` (who, where, when; no three.js), `village.js` (leads them), `village_things.js`. The files of the restaurant stay as they are.
- 24 invented people v01..v24. Shapes with the brushes of crowd_parts, a small wardrobe instead of one function per person.
- One system of people at a time: when the guests of the restaurant are there, these sleep.

## How to run
- `CROWD_OUT=<folder> bash $S/slot_low.sh $S/blend/bin/python art/sky/village.py [v01 ...]` (first time about 5 s per head and more)

## Done
- 04:15 village.py written, first three people being made.

## Next
- bodies, who, leading, hooks in main.js, pictures.
