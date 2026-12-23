import fs from 'fs'; import zlib from 'zlib';
const { read } = await import('/home/user/prikklok-r2/web/sky/echo/crowd_pack.js'); let b = fs.readFileSync('/home/user/prikklok-r2/web/sky/assets/crowd.pack'); if (b[0]===0x1f) b = zlib.gunzipSync(b);
const { extras, parts } = read(new Uint8Array(b)); const B = extras.bones.map(q=>q[0]); console.log(Object.keys(parts).join(' ')); console.log(JSON.stringify(extras.bones.filter(q=>['head','eyes','joy','smile','talk','brow'].includes(q[0]))));
for (const id of ['g14','g15','g13','g03']) { const g = parts[id] || parts[id+'_0'] || parts['n_'+id]; if (!g) continue; const J=g.attributes.skinIndex.array, W=g.attributes.skinWeight.array, P=g.attributes.position.array, F=g.index.array;
 for (const n of ['eyes','joy','smile','talk','brow']) { const k=B.indexOf(n); const h={}; let v=0; const set=new Set(); for (let i=0;i<J.length/4;i++) for (let j=0;j<4;j++) if (J[i*4+j]===k && W[i*4+j]>0) { h[W[i*4+j]]=(h[W[i*4+j]]||0)+1; v++; set.add(i); }
  let mixed=0; for (let t=0;t<F.length;t+=3) { const c=[0,1,2].filter(q=>set.has(F[t+q])).length; if (c>0&&c<3) mixed++; } console.log(id,n,v,JSON.stringify(h),'mixed tris',mixed); } }
