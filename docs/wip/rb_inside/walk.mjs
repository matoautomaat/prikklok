// can you walk everywhere? grid of 5 cm, person radius 0.3
const P=await import('/home/user/prikklok/web/sky/places/resto_plan.js'); let SOL=[]; try{SOL=(await import('/home/user/prikklok/web/sky/echo/resto_in.js')).SOLIDS;}catch(e){console.log('no SOLIDS',e.message);}
const R=0.28, st=0.05, X0=-13.2, Z0=-9, W=275, H=380; const box=[];
for(const s of P.SEATS) box.push([s.x-.25,s.z-.25,s.x+.25,s.z+.25,'seat '+s.id]);
for(const [id,,x,z,t,k] of P.TABLES){const K=P.KINDS[k],a=K.r||(Math.abs(Math.sin(t))>.5?K.hz:K.hx),b=K.r||(Math.abs(Math.sin(t))>.5?K.hx:K.hz); box.push([x-a,z-b,x+a,z+b,'table '+id]);}
for(const s of SOL) if((s.kind==='box'||s.kind==='cyl')&&s.y>.45) box.push([s.x-(s.hx||s.r),s.z-(s.hz||s.r),s.x+(s.hx||s.r),s.z+(s.hz||s.r),s.name||'solid']);
if(process.argv[2]) console.log(box.length);
for(let i=0;i<box.length;i++)for(let j=i+1;j<box.length;j++){const a=box[i],b=box[j]; if(a[4].slice(-2)==b[4].slice(-2))continue; const ox=Math.min(a[2],b[2])-Math.max(a[0],b[0]),oz=Math.min(a[3],b[3])-Math.max(a[1],b[1]); const sa=a[4].split(/[ .]/)[1],sb=b[4].split(/[ .]/)[1]; if(ox>.02&&oz>.02&&!(sa&&sa===sb)&&(a[4].startsWith('seat')||b[4].startsWith('seat')||a[4].startsWith('table')))console.log('overlap',a[4],b[4],ox.toFixed(2),oz.toFixed(2));}
const free=(x,z,r)=>P.inRoom(x,z,0.4)&&!box.some(b=>x>b[0]-r&&x<b[2]+r&&z>b[1]-r&&z<b[3]+r);
for(const r of [R,.5]){const q=[[-1,1]],seen=new Set([Math.round((-1-X0)/st)+','+Math.round((1-Z0)/st)]); const I=q.map(([x,z])=>[Math.round((x-X0)/st),Math.round((z-Z0)/st)]); const Q=[...I];
while(Q.length){const [i,j]=Q.pop();for(const [a,b] of [[1,0],[-1,0],[0,1],[0,-1]]){const k=(i+a)+','+(j+b);if(seen.has(k))continue;const x=X0+(i+a)*st,z=Z0+(j+b)*st;if(!free(x,z,r))continue;seen.add(k);Q.push([i+a,j+b]);}}
const bad=[];for(const s of P.SEATS){let ok=false;for(let d=.3;d<1.0&&!ok;d+=.1)for(let a=0;a<6.28&&!ok;a+=.3){const x=s.x+Math.sin(a)*d,z=s.z+Math.cos(a)*d;if(seen.has(Math.round((x-X0)/st)+','+Math.round((z-Z0)/st)))ok=true;}if(!ok)bad.push(s.id);}
console.log('radius',r,'cells',seen.size,'seats out of reach',bad.join(' ')||'none');
if(r===R){let m='';for(let z=-8.8;z<9.7;z+=.25){for(let x=-13;x<.2;x+=.125){const k=Math.round((x-X0)/st)+','+Math.round((z-Z0)/st);m+=seen.has(k)?'.':box.some(b=>x>b[0]&&x<b[2]&&z>b[1]&&z<b[3])?'#':' ';}m+=' '+z.toFixed(1)+'\n';}console.log(m);}}
