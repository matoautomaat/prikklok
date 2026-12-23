# makes over/: species.js and moves.js as they are now, with oeli in them (the servers of sheet.cjs and game.cjs give these)
S=/tmp/claude-0/s/315604982439/scratchpad/kn_night; cp /home/user/prikklok-kin/web/sky/echo/rules/{species,moves}.js $S/over/web/sky/echo/rules/; python3 $S/oeli_add.py $S/over
