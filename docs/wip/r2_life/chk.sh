# are all my files whole?
for f in crowd crowd_body crowd_things crowd_old crowd_way; do cp /home/user/prikklok-r2/web/sky/echo/$f.js /tmp/claude-0/s/315604982439/scratchpad/r2_life/_c.mjs; node --check /tmp/claude-0/s/315604982439/scratchpad/r2_life/_c.mjs 2>&1 | head -4 | cut -c1-300; done; rm -f /tmp/claude-0/s/315604982439/scratchpad/r2_life/_c.mjs
