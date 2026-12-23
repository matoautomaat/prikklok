# OUTSIDE, round two (started 23:53)
Restriction: "I don't want you to use any credits on hex fields, okay? Don't use any credits on hex fields without my permission." Nothing paid was used.

## My files
web/sky/places/resto_yard.js, resto_front.js; web/sky/echo/resto_house.js, resto_garden.js; art/sky/resto_house.py, resto_house_tex.py, resto_garden.py, resto_garden_tex.py; assets resto_house.*, resto_far.pack, resto_garden.*; test tests/sky/resto_garden.test.mjs.

## Commands (from /home/user/prikklok-r2)
house:  bash $S/slot.sh timeout 250 $S/blend/bin/python art/sky/resto_house.py        (walls, roofs, signs, cars, tar, far shape, picture)
garden: bash $S/slot.sh timeout 250 $S/blend/bin/python art/sky/resto_garden.py
garden picture, only when changed: $S/blend/bin/python art/sky/resto_garden_tex.py && $S/blend/bin/python art/sky/phone.py resto_garden
pictures: cd $S/r2_outside; bash $S/slot.sh timeout 400 node v.cjs "Bfront,terrace" 0.4 900 640 -> shots/; python3 cmp.py out.jpg 0.4 Bfront Bsouth (photo left); mos.py; my server: port 8147 (web/)
phone:  PORT=8147 DPR=1 node shot.cjs "at=terrace&hour=0.4" out.png
tests:  node --test tests/sky/resto*.test.mjs tests/sky/crowd.test.mjs

## How it works now
- resto_front.js/resto_yard.js give every number (RIDGE, EAVE, LETTERS, POLE, POLE2, LANTERN, BUSHES, POTS, TREES, SIGNS ...); the generators and the walk rules read the same lists.
- Shadow: a few boxes at the end of the index of one mesh throw the shadow of the whole house / garden (cast(), onBeforeShadow / onAfterShadow set the draw range).
- What you cannot see is not drawn: the west half of the garden from the car park, yard and cars from the terrace and the lawn.
- Fading before the lens is PLACE's (echo/fade.js); both objects give `fades`. Even veil on a phone; the dots in my pictures come from the machine without samples.
