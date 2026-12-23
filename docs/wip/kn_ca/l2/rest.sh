for i in kwaki snippo trommo lampio; do ID=$i bash q.sh f2.js 2>&1 | head -1 | cut -c1-200; ID=$i bash q.sh f3.js | grep -v "^tap"; done; echo RESTDONE
