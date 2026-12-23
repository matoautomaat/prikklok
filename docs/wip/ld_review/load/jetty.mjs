const S='/home/user/prikklok-trial/web/sky/';
const {makeCourse}=await import(S+'places/isles.js');const {floorAt}=await import(S+'sim.js');const C=makeCourse({level:2});
const J={x:23,y:0,z:37.6,yaw:-0.2},sx=Math.sin(J.yaw),sz=Math.cos(J.yaw);
for(let m=-6;m<=12;m+=1){const r=[];for(const s of [-2,-1,0,1,2]){const x=J.x+sx*m+sz*s,z=J.z+sz*m-sx*s;const y=floorAt(C,x,z,4);r.push(y<-1e6?'void':y.toFixed(2));}console.log(m,r.join(' '));}
const near=(l,R)=>l.filter(d=>Math.hypot(d.x-J.x,d.z-J.z)<R);
console.log('decor',near(C.decor,14).map(d=>[d.name,d.x.toFixed(1),(d.y||0).toFixed(1),d.z.toFixed(1),(d.s||1).toFixed(1)].join(' ')));
console.log('solids',C.solids.filter(s=>s.kind!=='land'&&Math.hypot(s.x-J.x,s.z-J.z)<12).map(s=>[s.look,s.x.toFixed(1),s.y.toFixed(1),s.z.toFixed(1)].join(' ')));
console.log('trails',C.trails.map(t=>[t.key||t.name,(t.points||t.p||t).length]).slice(0,20));
for(const k of ['homes','finds','stones','perches','spots','wonders','cats','treasures','pads'])console.log(k,near(C[k],14));
