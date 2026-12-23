const R='/home/user/prikklok-trial/web/sky/';
const {createRace,newRunner,DT}=await import(R+'sim.js');const {openPlace,placeOf}=await import(R+'courses.js');
const pl=await openPlace(placeOf('castle'));const C=pl.makeCourse({level:2});C.late();
let s=5;const rnd=()=>(s=(s*16807)%2147483647)/2147483647;const stood={};let resp=0,help=0,low=99,trials=0,esc=0;
for(let n=0;n<240;n++){trials++;
const p=newRunner('me',{look:{}}),W=createRace({seed:n+1,level:1,runners:[p],countdown:0,course:C});W.clock=0;p.x=0.9;p.z=-40.4;p.y=77;p.last=null;p.ground=null;
const h={me:{x:0,z:0,jump:false,slide:false,use:false}};let a=n*Math.PI/18,mode=n%4,calm=0;
for(let i=0;i<60*70;i++){C.tend(p);if(i<90){h.me.x=h.me.z=0;h.me.jump=false;}else{if(i%240===0)a+=rnd()*1.6-0.8;h.me.x=Math.sin(a);h.me.z=Math.cos(a);h.me.jump=mode===0?false:mode===1?(i%30)<8:mode===2?(i%50)<44:(i%24)<6||p.vy<-3;h.me.slide=mode===3&&(i%90)<3;}
W.step(h);low=Math.min(low,p.y);if(p.ground&&p.dead<=0){const y=Math.round(p.y);stood[y]=(stood[y]||0)+1;if(p.y<70)esc++;}for(const e of W.ev){if(e.type==='respawn'){resp++;if(e.help)help++;}}W.ev.length=0;}}
console.log({trials,resp,help,low:+low.toFixed(1),stood,esc});
