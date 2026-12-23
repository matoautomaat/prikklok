#!/bin/bash
S=/tmp/claude-0/s/315604982439/scratchpad; cd $S/ld_check2
CH=$(NODE_PATH=$(npm root -g) node -e "console.log(require('playwright').chromium.executablePath())")
if ! curl -s -o /dev/null 127.0.0.1:8533; then (cd /home/user/prikklok-lands/web && exec nohup python3 -m http.server 8533 --bind 127.0.0.1 >/dev/null 2>&1) & echo $! > server.pid; fi
rm -rf prof1; nohup nice -n 12 $CH --headless=new --no-sandbox --remote-debugging-port=9701 --user-data-dir=$PWD/prof1 --use-angle=swiftshader --enable-unsafe-swiftshader --ignore-gpu-blocklist --enable-precise-memory-info --js-flags=--expose-gc --disable-background-timer-throttling --mute-audio about:blank >/dev/null 2>&1 & echo $! > browser.pid; sleep 3; curl -s 127.0.0.1:9701/json/version | head -2
