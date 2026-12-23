const R='/home/user/prikklok-trial/web/sky/';
const {createRace,newRunner,DT,floorAt}=await import(R+'sim.js');const {openPlace,placeOf}=await import(R+'courses.js');
const pl=await openPlace(placeOf('castle'));
const mode=process.argv[2]||'jump';
const C=pl.makeCourse({level:2});C.late();
for(let d=0;d<360;d+=30){
const p=newRunner('me',{look:{}}),W=createRace({seed:1,level:1,runners:[p],countdown:0,course:C});W.clock=0;
p.x=0.9;p.z=-40.4;p.y=77;p.last=null;p.ground=null;
const h={me:{x:0,z:0,jump:false,slide:false,use:false}};let falls=0,seen=[],prev=null;const a=d*Math.PI/180;
for(let i=0;i<60*60;i++){C.tend(p);h.me.x=Math.sin(a);h.me.z=Math.cos(a);h.me.jump=mode==='glide'?(p.y>70&&p.ground?(i%30)<8:true&&(i%60)<55):(i%30)<8;W.step(h);if(p.ground){const y=Math.round(p.y*10)/10;if(y!==prev&&(prev===null||Math.abs(y-prev)>1)){seen.push('stand '+y+' ['+p.x.toFixed(0)+','+p.z.toFixed(0)+']');prev=y;}}for(const e of W.ev){if(e.type==='respawn'){falls++;seen.push('RESPAWN'+(e.help?'-HELP':'')+' y'+p.y.toFixed(0)+' cp'+p.cp);prev=null;}}W.ev.length=0;if(falls>=6)break;}
console.log(d,seen.join(' > '));}
