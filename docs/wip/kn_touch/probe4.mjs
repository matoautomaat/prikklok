import { readFileSync } from 'node:fs';
const R='/home/user/prikklok-kin/web/sky/';
globalThis.fetch = async url => { try { return new Response(readFileSync(new URL(url))); } catch { return new Response(null, { status: 404 }); } };
globalThis.createImageBitmap = async () => ({ width: 512, height: 512, close() {} });
const THREE = await import(R+'../vendor/three-0.188.0/three-wok.min.js');
const { createBeasts } = await import(R+'echo/beasts.js'), { SPECIES } = await import(R+'echo/rules/species.js'), { pathOf } = await import(R+'echo/touch_skin.js');
const look = { U: {}, Q: {}, toon: () => new THREE.MeshToonMaterial() }; const beasts = await createBeasts(look);
for (const s of SPECIES) { await beasts.load(s.id); for (const st of [0,1]) for (const sd of [1,-1]) { const b=beasts.make(s.id,st), f=b.body.form; const t=performance.now(); const w=pathOf(f,sd,b.tall); const ms=performance.now()-t; const p=i=>w.rest(i,1).map(v=>(v*b.tall).toFixed(2)).join(); const names=[0,w.n>>1,w.n-1].map(i=>{const v=w.tri[(i*5+1)*3]; const J=f.geometry.attributes.skinIndex.array,W=f.geometry.attributes.skinWeight.array; let q=0,m=0; for(let e=0;e<4;e++) if(W[v*4+e]>m){m=W[v*4+e];q=J[v*4+e];} return f.rig.names[q];}); console.log(s.id,st,sd,'n',w.n,'len',w.len.toFixed(2),'ms',ms.toFixed(1),'ang',w.angle[0].toFixed(0),w.angle[w.n>>1].toFixed(0),w.angle.at(-1).toFixed(0),'bad',Math.max(...w.bad).toFixed(1),'pts',p(0),'|',p(w.n>>1),'|',p(w.n-1),names.join('>'), 'big', Math.max(...w.far.slice(1).map((x,i)=>(x-w.far[i])*b.tall)).toFixed(3)); } }
