Help with painting film 2. Needs python3 with numpy, scipy, Pillow, and a C compiler (gcc). Nothing here goes into web/ or main.

1. `cd art/sky/film2_paint/ours` and paint ONE test picture: `bash paint.sh <shot> <n> <n> /tmp/film` (warnings about "power" are harmless).
2. Compare: `python3 compare.py /tmp/film/<n>.png check_<n>.png`. It must say 0 or nearly 0 (at most 3 at a few points). Else stop and tell.
3. Paint the range: `bash paint.sh <shot> <first> <last> /tmp/film` (four at a time, goes on where it stopped; run it in the background).
4. Hand over, lossless: `ffmpeg -framerate 24 -start_number <first> -i /tmp/film/%04d.png -frames:v <count> -c:v libx264rgb -qp 0 -preset slow -an shot-<shot>-<first>.mkv`, on your own branch in art/sky/film2_paint/pieces/, and send the hash.
