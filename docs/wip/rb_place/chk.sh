#!/bin/bash
# syntax check as a module
for f in "$@"; do cp "$f" /tmp/claude-0/s/315604982439/scratchpad/rb_place/_c.mjs; node --check /tmp/claude-0/s/315604982439/scratchpad/rb_place/_c.mjs 2>&1 | grep -E "Error|^\S*:[0-9]+$" | sed "s|^|$f |"; done; echo checked
