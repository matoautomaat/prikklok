#!/bin/bash
# Paint pictures of film 2 with exactly the kit these shots were begun with (older than the kit of castle art 2, do not mix).
# paint.sh <shot: gate|last|whole|hill|runs|window> <first> <last> <out folder>    four at a time, goes on where it stopped
D=$(cd "$(dirname "$0")" && pwd); mkdir -p "$4"; O=$(cd "$4" && pwd); export D O N=$1 OMP_NUM_THREADS=1 OPENBLAS_NUM_THREADS=1
seq -f %04g $2 $3 | xargs -P 4 -I{} bash -c '
o=$O/{}.png; [ -s $o ] && exit 0; t=$(python3 -c "print(\"%.6f\" % (int(\"{}\") / 24))"); python3 $D/$N.py $D/her_small.png $O/big_{}.png 2 $t
python3 -c "
from PIL import Image; import os
q=Image.open(\"$O/big_{}.png\").convert(\"RGB\"); assert q.size==(2560,1184); q.resize((1280,592),Image.LANCZOS).save(\"$O/tmp_{}.png\"); os.replace(\"$O/tmp_{}.png\",\"$o\"); os.remove(\"$O/big_{}.png\")"'
