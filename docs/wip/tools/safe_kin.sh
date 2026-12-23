#!/bin/bash
# Everything unfinished goes to GitHub every 2 minutes, and is checked there. Two folders, two branches, never main.
# Also the makers' own work files (notes and scripts; the project is PUBLIC: never photos, drawings, raw shapes, addresses or keys), this folder's tools and the workflow scripts. All of it lands in docs/wip (branch only).
S=$(cd "$(dirname "$0")" && pwd); W=/root/.claude/projects/-home-user/a956ba82-ca30-5e52-82f7-9a5ad10a3708/workflows/scripts
save() { # folder branch prefix-of-makers
  cd "$1" || return; [ "$(git branch --show-current)" = "$2" ] || { echo "$(date +%H:%M) WRONG BRANCH in $1"; return; }
  N=$1/docs/wip; mkdir -p $N/tools $N/workflows
  for d in $S/$3_*/; do [ -d "$d" ] || continue; k=$(basename $d); mkdir -p $N/$k
    (cd $d && find . -type f -not -path '*/__pycache__/*' -not -path '*/node_modules/*' -regex '.*\.\(md\|py\|js\|cjs\|mjs\|sh\|c\)' -size -300k -exec cp --parents -pu {} $N/$k/ \;); done
  cp $S/*.sh $N/tools/ 2>/dev/null; cp $W/*.js $N/workflows/ 2>/dev/null; [ "$3" = rb ] && { mkdir -p $N/resto; cp $S/resto/*.md $S/resto/*.cjs $S/resto/*.py $N/resto/ 2>/dev/null; }
  X=$(find $N -name 'mine*' -type f; grep -rlE '14bc5e91|956184c2|0b5163ed|54114e44|1f1f2cc7|eyJ[A-Za-z0-9_-]{30,}|service_role|sb_secret|sk-[A-Za-z0-9]{20,}|gh[pousr]_[A-Za-z0-9]{20,}|[A-Za-z0-9._-]+@(gmail|hotmail|outlook)\.' $N 2>/dev/null | grep -v "safe3.sh\|safe_lands.sh\|safe_kin.sh"); [ -n "$X" ] && { echo "$(date +%H:%M) LEFT OUT, looks private: $X"; rm -f $X; }
  git add -A web art tests docs supabase 2>/dev/null; git reset -q -- '*__pycache__*' 2>/dev/null
  git diff --cached --quiet || git commit -qm "Wolkentuin: work in progress (automatic save)" -m "Co-Authored-By: Claude Opus 5.6 <noreply@anthropic.com>
Claude-Session: https://claude.ai/code/session_0193HdD2J2Drx5ULjZhBAZf8"
  H=$(git rev-parse HEAD); [ "$H" = "$(git rev-parse origin/$2 2>/dev/null)" ] && return
  for i in 1 2 3 4; do git push -q origin $2 >/dev/null 2>&1 && break; sleep $((i * 4)); done
  R=$(git ls-remote origin refs/heads/$2 | cut -f1); [ "$R" = "$H" ] && echo "$(date +%H:%M) $2 saved and checked ${H:0:7}" || echo "$(date +%H:%M) $2 NOT SAVED: here ${H:0:7}, GitHub ${R:0:7}"
}
while :; do save /home/user/prikklok-kin feature/kin kn; [ "$1" = once ] && exit; sleep 120; done
