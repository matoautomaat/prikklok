#!/bin/bash
S=/tmp/claude-0/s/315604982439/scratchpad; cd $S/ld_travel/j
CH=$(NODE_PATH=$(npm root -g) node -e "console.log(require('playwright').chromium.executablePath())")
if ! curl -s -o /dev/null 127.0.0.1:8483; then (cd /home/user/prikklok-lands/web && exec nohup python3 -m http.server 8483 >/dev/null 2>&1) & echo $! > server.pid; fi
for n in ${1:-1}; do rm -rf prof$n; nohup nice -n 12 $CH --headless=new --no-sandbox --remote-debugging-port=960$n --user-data-dir=$S/ld_travel/j/prof$n --use-angle=swiftshader --enable-unsafe-swiftshader --ignore-gpu-blocklist --enable-precise-memory-info --js-flags=--expose-gc --disable-background-timer-throttling --mute-audio about:blank >/dev/null 2>&1 & echo $! > browser$n.pid; done; sleep 3; curl -s 127.0.0.1:${N:-9601}/json/version | head -2
