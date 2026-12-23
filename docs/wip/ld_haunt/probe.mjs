import * as P from '/home/user/prikklok-lands/web/sky/places/haunt.js';
const C=P.makeCourse(); for(const s of C.solids){ if(s.kind==='land')continue; const hx=s.r||s.hx,hz=s.r||s.hz; if(Math.abs(s.cx+4.5)<hx+0.6&&Math.abs(s.cz+25)<hz+0.4&&s.cy>-3.6&&s.cy-s.h<-1.4) console.log(s.kind,s.name,s.cx,s.cz,s.hx,s.hz,'top',s.cy,'bottom',s.cy-s.h,s.gone||''); }
