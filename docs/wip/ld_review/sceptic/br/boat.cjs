require('./lib.cjs')('place=fair&at=buns&film=0&fresh=1&me=c4',async p=>{
 await p.evaluate(()=>__sky.ui.on.stay());await p.waitForTimeout(2500);
 const st=()=>p.evaluate(()=>{const c=__sky.w.people.list.get('me'),q=c.root.quaternion,P=__sky.p,v=Math.hypot(P.vx,P.vz);const f=[2*(q.x*q.z+q.w*q.y),2*(q.y*q.z-q.w*q.x),1-2*(q.x*q.x+q.y*q.y)];const upv=1-2*(q.x*q.x+q.z*q.z);return `speed ${v.toFixed(1)} kind ${c.motion.kind} angle between nose and way ${v>1?Math.round(Math.acos(Math.max(-1,Math.min(1,(f[0]*P.vx+f[2]*P.vz)/v/Math.hypot(f[0],f[2]))))*180/Math.PI):'-'} deg, leaning ${Math.round(Math.acos(Math.min(1,upv))*180/Math.PI)} deg`;});
 const walk=async n=>{for(const k of ['w','d','s','a']){await p.keyboard.down(k);await p.waitForTimeout(900);console.log(n,k,await st());if(k==='w')await p.screenshot({path:'w_'+n+'.png'});await p.keyboard.up(k);}};
 const ride=async(k,ms,look)=>{await p.evaluate(k=>{const L=__sky.resto,r=L.rides[k];__sky.set(r.at[0],r.at[1],r.at[2],0);L.enter(k);},k);await p.waitForTimeout(ms);if(look){await p.evaluate(()=>__sky.resto.hands({x:0,z:0,jump:true}));await p.waitForTimeout(1500);}await p.evaluate(()=>__sky.resto.near.use());await p.waitForTimeout(2600);};
 const spot=()=>p.evaluate(()=>{__sky.set(0,0,36,Math.PI);__sky.cam.yaw=Math.PI;});
 await spot();await p.waitForTimeout(600);await walk('before');
 await ride('boats',5000);await spot();await p.waitForTimeout(600);await walk('boat');
 await ride('fast',14000,true);await spot();await p.waitForTimeout(600);await walk('coaster');
 await p.evaluate(()=>__sky.openBook());await p.waitForTimeout(1500);await p.evaluate(()=>__sky.closeBook());await p.waitForTimeout(600);console.log('after the book',await st());await walk('book');
},{max:200000});
