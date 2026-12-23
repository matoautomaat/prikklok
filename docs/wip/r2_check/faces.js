for (const q of C.parties) { q.fun = q.cheer = q.tea = 999; q.stay = 9999; }
const ids = ['g02','g03','g04','g05','g07','g08','g09','g10','g11','g12','g13','g14','g15','g16','g17','g18','g19','s1','s2','s3','s4','s5'];
let last=null; await out('faces', { n: ids.length, cols: 8, w: 250, h: 330, fov: 30, cam: async i => { const P = by(ids[i]); if (!P) return [0,2,0,1,1,1]; if (last !== P) { g.set(A.x + P.x + 1.2*Math.sin(P.yaw+1.2), A.y + .2, A.z + P.z + 1.2*Math.cos(P.yaw+1.2), 0); await nap(700); last = P; } return on(P, 1.75, .45, (P.at?1.2:1.55), (P.at?1.02:1.35))(); } });
say(C.parties.map(q=>q.who.map(p=>p.r.id+(p.at?':'+p.at.id:'')).join(' ')).join(' | '));
