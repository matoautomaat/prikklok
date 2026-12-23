#!/bin/bash
# one turn in the queue: bake when asked for, then the pictures of this list (file: lines  query|a.png,b.png|js)
D=$(cd "$(dirname "$0")" && pwd); S=$(dirname "$D"); cd /home/user/prikklok-giants; export NODE_PATH=$(npm root -g) PORT=8461
[ -n "$BAKE" ] && { time timeout 400 $S/blend/bin/python art/sky/peak.py $([ "$BAKE" = full ] || echo quick) 2>&1 | tail -20; ls -la web/sky/assets/peak.pack; }
[ -f "$1" ] && while IFS='|' read -r q o j; do echo "== $o"; timeout 260 node $D/shot.cjs "$q" "$o" "$j" </dev/null; done < "$1"
