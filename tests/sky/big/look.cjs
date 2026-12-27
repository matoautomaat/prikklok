// Look at a land as a player on the road does: node tests/sky/big/look.cjs bellwater medium outdir [hour] ['[[x,z,degrees],...]']; without a list ten evenly spread places on its roads (844x390)
const {chromium}=require('playwright');const http=require('http'),fs=require('fs'),path=require('path');
const root=path.resolve(__dirname,'../../..'),[land,tier,out,hour='.4',list='']=process.argv.slice(2);
const T={'.js':'text/javascript','.mjs':'text/javascript','.html':'text/html','.css':'text/css','.webp':'image/webp','.json':'application/json','.svg':'image/svg+xml'};
const s=http.createServer((q,r)=>{try{const f=path.join(root,'web',decodeURIComponent(q.url.split('?')[0]));const b=fs.readFileSync(f);r.writeHead(200,{'content-type':T[path.extname(f)]||'application/octet-stream'});r.end(b)}catch{r.writeHead(404);r.end()}});
(async()=>{await new Promise(r=>s.listen(0,r));const b=await chromium.launch({args:['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader']});const p=await b.newPage({viewport:{width:844,height:390},hasTouch:true});p.on('pageerror',e=>console.log('page:',e.message));
await p.goto(`http://localhost:${s.address().port}/sky/play.html?place=${land}&tier=${tier}&hour=${hour}&weather=clear&lang=en&notales&fresh=1`);
await p.waitForFunction(()=>window.__sky?.w?.renderer?.info?.render?.frame>20&&window.__sky.state!=='load',null,{timeout:240000});await p.waitForTimeout(30000);
const pts=list?JSON.parse(list):await p.evaluate(()=>{const l=[];for(const t of window.__sky.C.trails||[])for(let i=1;i<t.pts.length;i++){const a=t.pts[i-1],c=t.pts[i];l.push([c[0],c[2],Math.atan2(c[0]-a[0],c[2]-a[2])*180/Math.PI])}const o=[];for(let i=0;i<10;i++)o.push(l[Math.floor((i+.5)*l.length/10)]);return o});
let n=0;for(const [x,z,d,y=60] of pts){await p.evaluate(([x,z,d,y])=>window.__sky.set(x,y,z,d*Math.PI/180),[x,z,d,y]);await p.waitForTimeout(6000);await p.screenshot({path:`${out}/${land}-${String(n).padStart(2,'0')}.png`});console.log(n++,x.toFixed(0),z.toFixed(0),d.toFixed(0))}
await b.close();s.close()})().catch(e=>{console.error(e);process.exit(1)});
