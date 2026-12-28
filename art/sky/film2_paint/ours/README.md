Help with painting film 2. Needs python3 with numpy, scipy, Pillow, and a C compiler (gcc). Nothing here goes into web/ or main.

1. `cd art/sky/film2_paint/ours` and paint ONE test picture: `bash paint.sh <shot> <n> <n> /tmp/film` (warnings about "power" are harmless).
2. Compare: `python3 compare.py /tmp/film/<n>.png check_<n>.png`. It must say 0 or nearly 0 (at most 3 at a few points). Else stop and tell.
3. Paint the range: `bash paint.sh <shot> <first> <last> /tmp/film` (four at a time, goes on where it stopped; run it in the background).
4. Hand over, nearly lossless (never the png files, they are too heavy for this public repository): `ffmpeg -framerate 24 -start_number <first> -i /tmp/film/%04d.png -frames:v <count> -vf "scale=out_color_matrix=bt709:out_range=tv,format=yuv444p" -c:v libx264 -preset slow -crf 6 -colorspace bt709 -color_primaries bt709 -color_trc bt709 -an shot-<number>-<first, four digits>.mp4`, on your own branch in art/sky/film2_paint/pieces/, and send the hash.
