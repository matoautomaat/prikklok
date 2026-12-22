# ALIVE - notes (keep current)
Plan: art/sky/alive.py (SDF animals by numpy -> decimate in bpy -> alive.pack + alive.webp, every point has at most one hinge) ; web/sky/echo/alive.js: ONE BatchedMesh (all bodies, pose texture per instance bends the hinges in the vertex shader) + ONE instanced quad mesh "soft" (shadows, glow, prints, rings; premultiplied). So 2 calls.
Secrets (profile.tell keys): al.spoons al.drums al.scope al.cat al.tortoise al.kite al.boat al.chimes al.lamps al.heron al.leaves; spoons one by one: al.sp0..4
Next: write alive.py, then alive.js, test page, texts to PLACE, requests to INSIDE (warrior bow), PLACE (wiring).
## State (first version runs in the game)
- alive.pack 56 kB, alive.webp 131 kB, alive_s.webp 59 kB, 23 shapes, 5327 triangles in the pack together. web/sky/places/life.js = where everything is.
- New meshes have layers.mask 0 until look.js has compiled them (slow in software): tests wait for a.batch.layers.mask (see pre.js).
- PLACE already loads createAlive in main.js ('at', 'resto'); NOT given yet: lens (telescope).
