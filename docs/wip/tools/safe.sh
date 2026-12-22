#!/bin/bash
# every 3 minutes everything unfinished goes to GitHub (branch feature/resto, never main)
cd /home/user/prikklok || exit 1; N=/home/user/prikklok/docs/wip
while :; do
  if [ "$(git branch --show-current)" = feature/resto ]; then
    mkdir -p $N; for d in "$(dirname "$0")"/rb_*/; do k=$(basename $d); [ -f $d/NOTES.md ] && cp $d/NOTES.md $N/$k.md; done; [ -f "$(dirname "$0")/resto/BRIEF.md" ] && cp "$(dirname "$0")/resto/BRIEF.md" $N/BRIEF.md
    git add -A web art tests docs supabase 2>/dev/null; git reset -q -- '*__pycache__*' '*.blend' 2>/dev/null
    if ! git diff --cached --quiet; then git commit -qm "Restaurant: work in progress (automatic save)" -m "Co-Authored-By: Claude Opus 5.6 <noreply@anthropic.com>
Claude-Session: https://claude.ai/code/session_0193HdD2J2Drx5ULjZhBAZf8"; fi
    if [ "$(git rev-parse HEAD)" != "$(git rev-parse origin/feature/resto 2>/dev/null)" ]; then git push -q origin feature/resto 2>&1 | grep -v remote: | tail -1; echo "$(date +%H:%M) saved $(git rev-parse --short HEAD)"; fi
  fi; sleep 180
done
