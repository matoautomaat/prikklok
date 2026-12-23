import { L, C, p, me, cam, camera, hand, DT, join, STALLS, tick, place, shot } from './view.mjs'; const F = [];
for (const n of ['noodles','buns','gifts']) { const s = L.stalls.list.find(q => q.key === n); place(s.stand.x, s.stand.z, s.yaw + Math.PI); L.stalls.begin(n); tick(100); L.stalls.tap(); tick(20); F.push(shot(n)); L.stop(); tick(60); }
L.stop(); tick(60); L.enter('carousel'); L.settle(); L.seek(3); L.ride.eyes = false; tick(60); F.push(shot('caro_me')); join('/tmp/claude-0/s/315604982439/scratchpad/ld_fair/shots/k2.jpg', F, 4, 260);
