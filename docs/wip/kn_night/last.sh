cd /home/user/prikklok-kin; date; timeout 110 node --test tests/sky/beasts.test.mjs tests/echo/rules.test.mjs tests/echo/field.test.mjs tests/echo/catch.test.mjs 2>&1 | grep -E "^not ok|^# (pass|fail)"; date
timeout 280 node --test tests/sky/touch.test.mjs 2>&1 | grep -E "^not ok|^# (pass|fail)|near|error|oeli|zegella" | cut -c1-240 | head -30; date; echo END
