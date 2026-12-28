# bash art/sky/last_guest/film/join.sh CHECKOUT: puts film 3 into a checkout that has the quest (claude/w-house with the sound of claude/w-games). Run it from a checkout of claude/game-english
set -e; F=$(cd "$(dirname "$0")" && pwd); W=$(cd "$F/../../../../web/sky" && pwd); T=$(cd "$1" && pwd); R=$T/web/sky/echo/rose; P=$T/web/sky/assets/rose
cp "$W"/echo/rose/last_eye.js "$W"/echo/rose/last_light.js "$F"/film3.js "$F"/last_*.js "$R"/
cp "$W"/assets/rose/{eye,guests,hand,mouth}_{form,skin}.webp "$F"/out/guest.mp4 "$F"/out/guest_stills.webp "$P"/
mkdir -p "$T/tests/play"; cp "$F"/last_guest_play.mjs "$T"/tests/play/
sed -i 's/SHOWN = { film3: false/SHOWN = { film3: true/' "$R"/run.js; cd "$T"; node art/sky/files.mjs; grep -o "SHOWN = {[^}]*}" "$R"/run.js
