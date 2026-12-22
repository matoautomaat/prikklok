const R=g.w.renderer.info.render, rows=[], T=[]; const fr=async()=>{ g.w.look.render(0.001); };
let nat=null; g.w.scene.traverse(o=>{ if(o.name==='nature') nat=o; }); for(const o of nat.children) T.push(o); const herd=[]; g.w.scene.traverse(o=>{ if(o.name==='herd') herd.push(o); }); T.push(herd);
const L=g.w.scene.children.filter(o=>o.isDirectionalLight||o.isLight&&o.castShadow); 
await fr(); const base=[R.calls,R.triangles];
for(const o of T.filter(o=>o.length||['land','cliff','water','fall','up','plant'].includes(o.name))){ const l=[].concat(o); const m=l.map(q=>q.layers.mask); l.forEach(q=>{q.layers.mask=0;}); await fr(); rows.push([l[0].name+(l.length>1?'*'+l.length:''),base[0]-R.calls,base[1]-R.triangles,l[0].castShadow?'S':'']); l.forEach((q,i)=>{q.layers.mask=m[i];}); }
const sh=[]; g.w.scene.traverse(o=>{ if(o.castShadow&&o.isMesh){ sh.push(o); o.castShadow=false; } }); await fr(); rows.push(['all shadows',base[0]-R.calls,base[1]-R.triangles]); sh.forEach(o=>{o.castShadow=true;});
return JSON.stringify({base,rows});
