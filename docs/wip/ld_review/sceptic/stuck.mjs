const R='/home/user/prikklok-trial/web/sky/';
const {createRace,newRunner,DT,floorAt}=await import(R+'sim.js');const {openPlace,placeOf}=await import(R+'courses.js');
const pl=await openPlace(placeOf('castle'));const C=pl.makeCourse({level:2});C.late();
console.log('checkpoints',C.checkpoints.map(k=>[k.x,k.y,k.z].map(v=>+v.toFixed(1)).join()).join(' | '));
const p=newRunner('me',{look:{}}),W=createRace({seed:1,level:1,runners:[p],countdown:0,course:C});W.clock=0;
p.x=0.9;p.y=floorAt(C,0.9,-40.4,78);p.z=-40.4;p.last=null;p.ground=null;console.log('start y',p.y);
const h={me:{x:0,z:0,jump:false,slide:false,use:false}};let falls=0,t=0;
for(let i=0;i<60*400;i++){C.tend(p);const a=falls*0.9;const near=p.y>76.5&&Math.hypot(p.x,p.z+41.7)<9;h.me.x=Math.sin(a);h.me.z=Math.cos(a);h.me.jump=(i%30)<8;W.step(h);t+=DT;for(const e of W.ev){if(e.type==='respawn'){falls++;console.log('t',t.toFixed(0),'respawn',falls,'help',e.help,'at',p.x.toFixed(1),p.y.toFixed(1),p.z.toFixed(1),'cp',p.cp,'fallsHere',p.fallsHere);}if(e.type==='check')console.log('check',e.cp)}W.ev.length=0;if(falls>=9)break;}
console.log('end',p.x.toFixed(1),p.y.toFixed(1),p.z.toFixed(1));
