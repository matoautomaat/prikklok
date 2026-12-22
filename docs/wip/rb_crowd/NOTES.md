# CROWD notes
- art/sky/crowd.py (python: $S/blend/bin/python, 5 s) -> web/sky/assets/crowd.pack + crowd.webp + crowd_s.webp: parts (heads, hair, clothes, hands, things), full and light (~).
- web/sky/echo/crowd_body.js = puts people together, one skinned mesh, one list of bones, poses by goals (springs + arm/leg reach). crowd_way.js = where you can walk (squares from the solids, A*). crowd.js = who, where, what they do; the contract.
- test stage: `python3 -m http.server 8123` in web/, then `bash ../slot.sh node shot.cjs "<query>" a.png,b.png "<js on S>@@<js>"` (stage.js; S.cam(x,y,z, tx,ty,tz) site metres, S.step(n, dt), S.me, S.crowd)
