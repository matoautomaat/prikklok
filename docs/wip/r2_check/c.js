let L=null,E=null; w.scene.traverse(o=>{ if(o.name==='garden:leaves')L=o; if(o.name==='garden:east')E=o; });
const lim=(o,f)=>{ const p=o.geometry.attributes.position; let b=[9,9,9,-9,-9,-9],n=0; b=[1e3,1e3,1e3,-1e3,-1e3,-1e3]; for(let i=0;i<p.count;i++){ const v=[p.getX(i),p.getY(i),p.getZ(i)]; if(!f(...v)) continue; n++; v.forEach((q,k)=>{ b[k]=Math.min(b[k],q); b[k+3]=Math.max(b[k+3],q); }); } return [n,...b.map(v=>+v.toFixed(2))]; };
say(['bamboo leaves',lim(L,(x,y,z)=>x>-7&&x<-2&&z>20.8&&z<22.6&&y>0.9&&y<3.2)]);
for(const [m,a] of [['big tree leaves near',[-9.5,-0.5,21,22.3]],['pav east in tree box',[-9.06,-0.94,21.14,22.3]]]) say([m,lim(m[0]==='b'?L:E,(x,y,z)=>x>a[0]&&x<a[1]&&z>a[2]&&z<a[3]&&y>1.95)]);
const p=E.geometry.attributes.position, s=new Set(); for(let i=0;i<p.count;i++){ const x=p.getX(i),y=p.getY(i),z=p.getZ(i); if(x>-6.4&&x<-2.2&&z>21.1&&z<22.3&&y>1.0&&y<3) s.add([x,y,z].map(v=>v.toFixed(2)).join(' ')); } say([...s].slice(0,60).join(' | '));
