#!/bin/bash
# Arc Lightning: four small mono files out of the owner's four recordings (48 kHz wav, kept outside this public project).
#   bash art/sky/arc_sound.sh <folder with *01-contact.wav *02-current-loop.wav *03-pulse.wav *04-release.wav>
# mp3 plays everywhere, also on every iPhone. The loop gets a bit of its own end before it and of its own beginning after it:
# combat/view_arc.js repeats exactly 1.15 s somewhere inside, so the few ms that a decoder adds or removes are never heard.
# Contains storm audio of the U.S. National Park Service, Natural Sounds and Night Skies Division (docs/CREDITS.md).
set -e; I="$1"; O="$(dirname "$0")/../../web/sky/assets/arc"; mkdir -p "$O"
make() { ffmpeg -hide_banner -loglevel error -y -i "$1" -filter_complex "$3" -map '[o]' -ac 1 -ar 48000 -c:a libmp3lame -b:a "$4" -map_metadata -1 -id3v2_version 0 -write_id3v1 0 "$O/$2.mp3"; }
M='pan=mono|c0=.5*c0+.5*c1'
make "$(ls "$I"/*01-contact.wav)" contact "[0:a]$M[o]" 96k
make "$(ls "$I"/*03-pulse.wav)" pulse "[0:a]$M[o]" 80k
make "$(ls "$I"/*04-release.wav)" release "[0:a]$M[o]" 64k
make "$(ls "$I"/*02-current-loop.wav)" loop "[0:a]$M,asplit=3[a][b][c];[a]atrim=start=1.0,asetpts=N/SR/TB[x];[c]atrim=end=0.15,asetpts=N/SR/TB[z];[x][b][z]concat=n=3:v=0:a=1[o]" 80k
ls -l "$O"
