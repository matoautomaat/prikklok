#!/bin/bash
# the same as safe.sh for the turtle round (branch feature/turtle, never main)
cd /home/user/prikklok-turtle || exit 1; S=$(dirname "$0"); N=docs/wip
while :; do
  if [ "$(git branch --show-current)" = feature/turtle ]; then
    mkdir -p $N; for d in "$S"/tb_*/; do k=$(basename $d); [ -f $d/NOTES.md ] && cp $d/NOTES.md $N/$k.md; done
    git add -A web art tests docs supabase 2>/dev/null; git reset -q -- '*__pycache__*' '*.blend' 2>/dev/null
    if ! git diff --cached --quiet; then git commit -qm "Turtle round: work in progress (automatic save)" -m "Co-Authored-By: Claude Opus 5.6 <noreply@anthropic.com>
Claude-Session: https://claude.ai/code/session_0193HdD2J2Drx5ULjZhBAZf8"; fi
    if [ "$(git rev-parse HEAD)" != "$(git rev-parse origin/feature/turtle 2>/dev/null)" ]; then git push -q origin feature/turtle 2>&1 | grep -v remote: | tail -1; echo "$(date +%H:%M) saved $(git rev-parse --short HEAD)"; fi
  fi; sleep 180
done
