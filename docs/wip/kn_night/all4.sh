S=/tmp/claude-0/s/315604982439/scratchpad; K=$S/kn_night; export EI_OUT=$K/out; cd $K; date
timeout 90 node row.cjs oeli plain morning row; timeout 90 node sheet.cjs oeli plain dusk near
cd /home/user/prikklok-kin; TOUCH=probe ONLY=oeli timeout 90 node tests/sky/touch.test.mjs 2>&1 | tail -6 | cut -c1-170; date; echo END
