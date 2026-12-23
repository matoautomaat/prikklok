// node busy.cjs port out : calls and triangles at home, and pictures
const { chromium } = require('playwright'), fs=require('fs');const [,,port,out,shots='',hour='0.4']=process.argv;
(async()=>{const b=await chromium.launch({args:['--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist']});const kill=setTimeout(()=>{console.log('HARD END');b.close().then(()=>process.exit(1));},170000);
const c=await b.newContext({viewport:{width:390,height:844},deviceScaleFactor:shots?1:0.4,hasTouch:true,isMobile:true}),p=await c.newPage();
await p.addInitScript(()=>{const d0=Date.UTC(2026,11,23,11,0,0)-Date.now(),N=Date.now.bind(Date);Date.now=()=>N()+d0;let s=5;Math.random=()=>(s=(s*16807)%2147483647)/2147483647;
const P=WebGL2RenderingContext.prototype,S=window.__gl={calls:0,tris:0,prog:0};const cnt=(m,n,i)=>{S.calls++;if(m===4)S.tris+=n/3*(i===undefined?1:i);};
for(const [k,f] of [['drawElements',a=>cnt(a[0],a[1])],['drawArrays',a=>cnt(a[0],a[2])],['drawElementsInstanced',a=>cnt(a[0],a[1],a[4])],['drawArraysInstanced',a=>cnt(a[0],a[2],a[3])],['linkProgram',()=>S.prog++]]){const o=P[k];P[k]=function(...a){f(a);return o.apply(this,a);};}
const g=WebGL2RenderingContext.prototype.getExtension;P.getExtension=function(n){const e=g.call(this,n);if(n==='WEBGL_multi_draw'&&e&&!e.__w){e.__w=1;for(const k of ['multiDrawElementsWEBGL','multiDrawArraysWEBGL']){const o=e[k];if(o)e[k]=function(...a){S.calls++;const n=a[a.length-1],q=k.includes('Elements')?a[1]:a[3],off=k.includes('Elements')?a[2]:a[4];for(let i=0;i<n;i++)S.tris+=q[off+i]/3;return o.apply(this,a);};}}return e;};});
const seen=new Set();p.on('console',m=>{const s=m.type()+' '+m.text().slice(0,250);if(m.type()==='log'||/GPU stall|ReadPixels/.test(s)||seen.has(s))return;seen.add(s);console.log('[page]',s);});p.on('pageerror',e=>console.log('[error]',e.message.slice(0,300)));
await p.goto(`http://127.0.0.1:${port}/sky/play.html?lang=nl&film=0&weather=clear&hour=${hour}&tier=medium&at=front`);await p.waitForFunction(()=>window.__sky&&__sky.G.full,null,{timeout:120000});
const r=await p.evaluate(async()=>{const g=__sky,S=__gl,raf=()=>new Promise(r=>requestAnimationFrame(r)),A=Object.fromEntries(g.C.areas.map(a=>[a.key,a])),st=g.C.start;const o=[];
const front={x:g.p.x,y:g.p.y,z:g.p.z,yaw:g.p.yaw};const spots={start:[st.x,st.y,st.z,st.yaw],camp:[st.x+6,st.y,st.z+2,0],meadow:[A.meadow.x,A.meadow.y,A.meadow.z,0],front:[front.x,front.y,front.z,front.yaw],jetty:[20,2,30,0],moon:[A.moon.x,A.moon.y,A.moon.z,0],crags:[A.crags.x,A.crags.y,A.crags.z,0]};
g.w.render=(f=>function(...a){S.n=(S.n||0)+1;return f.apply(this,a);})(g.w.render);
for(const [k,[x,y,z,w]] of Object.entries(spots))for(let q=0;q<4;q++){g.set(x,y,z,w+q*Math.PI/2);const t0=performance.now();while(performance.now()-t0<900)await raf();S.calls=S.tris=S.n=0;const n0=6;while(S.n<n0)await raf();o.push([k,q,Math.round(S.calls/S.n),Math.round(S.tris/S.n)]);}
return {o,prog:S.prog,waits:g.w.look.waiting};});fs.writeFileSync(out,JSON.stringify(r));console.log(JSON.stringify(r));
clearTimeout(kill);await b.close();})().catch(e=>{console.log('FAIL',e.message.slice(0,400));process.exit(1);});
