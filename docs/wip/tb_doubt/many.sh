#!/bin/bash
# many.sh scenes.js [cols] [width] : several fights and their sheets
cd /tmp/claude-0/s/315604982439/scratchpad/tb_doubt; bash ../slot.sh node many.cjs $1; for n in $(node -e "console.log(require('./$1').map(q => q.name).join(' '))"); do bash sheet.sh $n ${2:-6} ${3:-150} >/dev/null 2>&1; done; grep -v 'De wolken' live*.log | tail -4 | cut -c1-600
