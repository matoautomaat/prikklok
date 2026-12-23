import { readFileSync } from 'node:fs';
const R='/home/user/prikklok-kin/web/sky/';
globalThis.fetch = async url => { try { return new Response(readFileSync(new URL(url))); } catch { return new Response(null, { status: 404 }); } };
globalThis.createImageBitmap = async () => ({ width: 512, height: 512, close() {} }); globalThis.self = globalThis;
const THREE = await import(R+'../vendor/three-0.188.0/three-wok.min.js');
const { loadPack } = await import(R+'look.js');
for (const f of ['people','xin']) { const p = await loadPack(new URL('file://'+R+'assets/'+f+'.pack').href); const info=p.scene.userData; console.log(f, Object.keys(info)); 
 for (const who in info) if (info[who].bones) { console.log(who, info[who].bones.filter(b=>!b[0].startsWith('x_')||/arm|sleeve|cuff/.test(b[0])).map(b=>`${b[0]}<${b[1]} ${b.slice(2).map(v=>v.toFixed(3))}`).join(' | ')); }
 p.scene.traverse(o=>{ if(o.isMesh) console.log(o.name, o.geometry.attributes.position.count, Object.keys(o.geometry.attributes).join()); }); }
const { loadMoves } = await import(R+'moves.js'); const c = await loadMoves(loadPack); console.log(Object.keys(c).join(' '));
