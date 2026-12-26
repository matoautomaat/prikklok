#!/bin/sh
# Eira's hum from the cage: the first ten seconds of our song without the piano, so it is the same voice and the same tune.   sh art/sky/music/snow_hum.sh vocals.wav
# vocals.wav: the voice of snow_song_original.mp3 alone, out of a free stem separator (demucs, htdemucs, MIT: python -m demucs -n htdemucs --two-stems vocals snow_song_original.mp3)
ffmpeg -y -v error -ss 1.5 -t 10.6 -i "$1" -af "highpass=f=130,lowpass=f=7000,afade=t=in:d=0.08,afade=t=out:st=9.7:d=0.9,volume=4dB" -ac 1 -ar 32000 -map_metadata -1 -c:a libmp3lame -b:a 56k "$(dirname "$0")/../../../web/sky/assets/snow_hum.mp3"
