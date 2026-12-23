# DRAGON: notes (started 04:03 UTC)
Pictures: `kn_dragon/run.sh "hour=0.4" a.png "<js, g = __sky>"` (own server 8471 on web/). View in the game: fov 64, lens looks 12 degrees down, so sky = 0..20 degrees up; phone is 32 degrees wide.
Plan: art/sky/dragons.py (numpy) -> assets/dragons.pack + dragons.webp + dragons_s.webp; web/sky/echo/dragons.js: spine points per dragon in a DataTexture, one instanced mesh near + one far + one for glow/pearl/puffs. All a pure function of store.now().
Depth: painted far isles and billows are depth-tested cards, so a dragon really goes behind and before them.
