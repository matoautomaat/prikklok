import { readFileSync } from 'node:fs';
const R='/home/user/prikklok-kin/web/sky/';
globalThis.fetch = async url => { try { return new Response(readFileSync(new URL(url))); } catch { return new Response(null, { status: 404 }); } };
globalThis.createImageBitmap = async () => ({ width: 512, height: 512, close() {} });
const THREE = await import(R+'../vendor/three-0.188.0/three-wok.min.js');
const { createBeasts } = await import(R+'echo/beasts.js'), { SPECIES } = await import(R+'echo/rules/species.js');
const look = { U: {}, Q: {}, toon: () => new THREE.MeshToonMaterial() }; const beasts = await createBeasts(look);
for (const s of SPECIES) { await beasts.load(s.id); for (const st of [0,1]) { const b=beasts.make(s.id,st), f=b.body.form, g=f.geometry; g.computeBoundingBox(); const bb=g.boundingBox; const r=f.rig; const at=n=>r.by[n]===undefined?'-':[0,1,2].map(k=>(r.P[r.by[n]*3+k]*b.tall).toFixed(2)).join(); console.log(s.id,st,s.rig,s.temper,'tall',b.tall,'h',b.h.toFixed(2),'r',b.r.toFixed(2),'top',(bb.max.y*b.tall).toFixed(2),'x',(bb.max.x*b.tall).toFixed(2),'z',(bb.min.z*b.tall).toFixed(2),(bb.max.z*b.tall).toFixed(2),'| head',at('head'),'neck',at('neck'),'chest',at('chest'),'spine',at('spine'),'hips',at('hips'),'|',f.rig.names.filter(n=>!/^(hips|spine|chest|neck|head|jaw|[fh][lr]\d)/.test(n)).join(' '), 'eye', f.face.eyes?.[0].at.map(v=>(v*b.tall).toFixed(2)).join(), 'tri', f.ranges[0][1]/3); } }
