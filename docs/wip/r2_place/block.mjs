import { inn, garden, kitchen } from '/home/user/prikklok-r2/tests/sky/resto_ground.mjs';
const [x,z,r=0.6]=process.argv.slice(2).map(Number);
for (const [n,l] of [['inn',inn],['garden',garden],['kitchen',kitchen]]) for (const s of l||[]) { const hx=s.r??s.hx, hz=s.r??s.hz; if (Math.abs(s.x-x)<hx+r && Math.abs(s.z-z)<hz+r) console.log(n, JSON.stringify(s)); }
