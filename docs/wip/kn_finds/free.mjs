import { stop, C, W, S, AT } from '/home/user/prikklok-kin/tests/sky/resto_ground.mjs';
for (let z = -14; z <= 24; z += 1) { let l = String(z).padStart(4) + ' '; for (let x = -34; x <= 6; x += 1) { const s = stop(x, z); l += s.y > AT.y + 1 ? '#' : s.d > 2.4 ? 'O' : s.d > 1.9 ? 'o' : s.d > 1 ? '.' : ' '; } console.log(l); } console.log('     x from -34');
