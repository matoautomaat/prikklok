import { readFileSync } from 'node:fs';
const R='/home/user/prikklok-kin/web/sky/';
globalThis.fetch = async url => { try { return new Response(readFileSync(new URL(url))); } catch { return new Response(null, { status: 404 }); } };
globalThis.createImageBitmap = async () => ({ width: 512, height: 512, close() {} }); globalThis.self = globalThis;
const { loadPack } = await import(R+'look.js');
const all=[]; const names={};
for (const f of ['people','xin']) { const p = await loadPack(new URL('file://'+R+'assets/'+f+'.pack').href); Object.assign(names,p.scene.userData); p.scene.traverse(o=>{ if(o.isMesh) all.push(o); }); }
const D=[.64,-.768,0],T=[0,0,1],P=[-.768,-.64,0];
for (const who of ['lan','bo','xin']) for (const kind of ['body','head']) { const m=all.find(o=>o.name===who+'_'+kind), g=m.geometry, b=names[who].bones, pos=g.attributes.position, J=g.attributes.skinIndex, W=g.attributes.skinWeight; const nm=b.map(x=>x[0]);
 for (const bone of ['hand_l','fingers_l','thumb_l']) { const i=nm.indexOf(bone), h=nm.indexOf('hand_l'), at=b[h].slice(2); let lo=[9,9,9],hi=[-9,-9,-9],n=0; const pts=[]; for (let v=0;v<pos.count;v++) { let best=-1,bw=0; for(let k=0;k<4;k++){const w=W.getComponent(v,k); if(w>bw){bw=w;best=J.getComponent(v,k);}} if(best!==i) continue; n++; const x=[pos.getX(v)/8192-at[0],pos.getY(v)/8192-at[1],pos.getZ(v)/8192-at[2]]; const q=[D,T,P].map(a=>a[0]*x[0]+a[1]*x[1]+a[2]*x[2]); pts.push(q); q.forEach((c,e)=>{lo[e]=Math.min(lo[e],c);hi[e]=Math.max(hi[e],c);}); }
  if(n) { console.log(who,kind,bone,n,'dir/thumb/palm lo',lo.map(v=>v.toFixed(3)).join(),'hi',hi.map(v=>v.toFixed(3)).join());
   if(bone!=='thumb_l'){ const bins={}; for(const q of pts){ const k=Math.round(q[0]/0.02)*2; (bins[k]||=[]).push(q);} console.log('   ',Object.entries(bins).sort((a,b)=>a[0]-b[0]).map(([k,l])=>`${k}cm: palm ${Math.min(...l.map(q=>q[2])).toFixed(3)}..${Math.max(...l.map(q=>q[2])).toFixed(3)} thumb ${Math.min(...l.map(q=>q[1])).toFixed(3)}..${Math.max(...l.map(q=>q[1])).toFixed(3)}`).join(' ; ')); } } } }
