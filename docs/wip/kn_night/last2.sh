cd /home/user/prikklok-kin; date; timeout 280 node --test tests/sky/touch.test.mjs 2>&1 | grep -E "^not ok|^# (pass|fail)|near|error|oeli" | cut -c1-240 | head -20
timeout 100 node --test tests/echo/rules.test.mjs tests/echo/field.test.mjs tests/echo/catch.test.mjs tests/sky/beasts.test.mjs tests/sky/arena.test.mjs 2>&1 | grep -E "^not ok|^# (pass|fail)"; date; echo END
