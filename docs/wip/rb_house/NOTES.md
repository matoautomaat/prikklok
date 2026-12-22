# HOUSE notes
- Data: web/sky/places/resto_front.js (windows, lamps, letters, SOLIDS; pure data, node can read it). ortho.py = straightened facade from panoB (fac.jpg).
- Plan: art/sky/resto_house.py (numpy + PIL + mathutils BVH for baked shade) -> resto_house.pack/.webp + resto_far.pack (vertex colours only, loaded early). One mesh `body` with index order [stand-in rooms][top/roof][shell][yard]: drawRange start hides what must go; + `lit` (glows at night) + `leaves` (alpha cards) + `glass`.
