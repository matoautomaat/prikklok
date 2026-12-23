#!/bin/bash
# one browser that stays; between commands its picture stands still
S=/tmp/claude-0/s/315604982439/scratchpad; cd $S/ld_check
CH=$(NODE_PATH=$(npm root -g) node -e "console.log(require('playwright').chromium.executablePath())")
(cd /home/user/prikklok-lands/web && nohup python3 -m http.server 8497 >/dev/null 2>&1 & echo $! > $S/ld_check/server.pid)
for n in 1 2; do nohup nice -n 12 $CH --headless=new --no-sandbox --remote-debugging-port=950$n --user-data-dir=$S/ld_check/prof$n --use-angle=swiftshader --enable-unsafe-swiftshader --ignore-gpu-blocklist --enable-precise-memory-info --js-flags=--expose-gc --disable-background-timer-throttling --mute-audio about:blank >/dev/null 2>&1 & echo $! >> browser.pid; done; sleep 4; curl -s 127.0.0.1:9501/json/version | head -3
