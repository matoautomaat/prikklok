const { chromium } = require('playwright');const [,,port,pre,hour='0.4',spots='start,jetty']=process.argv;
(async()=>{const b=await chromium.launch({args:['--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist']});const kill=setTimeout(()=>{console.log('HARD END');b.close().then(()=>process.exit(1));},170000);
const c=await b.newContext({viewport:{width:390,height:844},deviceScaleFactor:1,hasTouch:true,isMobile:true}),p=await c.newPage();await p.addInitScript(()=>{const d0=Date.UTC(2026,11,23,11,0,0)-Date.now(),N=Date.now.bind(Date);Date.now=()=>N()+d0;});p.on('pageerror',e=>console.log('[error]',e.message.slice(0,300)));
await p.goto(`http://127.0.0.1:${port}/sky/play.html?lang=nl&film=0&weather=clear&hour=${hour}&tier=medium&at=front`);await p.waitForFunction(()=>window.__sky&&__sky.G.full,null,{timeout:140000});
await p.evaluate(()=>{for(const b of document.querySelectorAll('button'))if(b.textContent.includes('Toch zo'))b.click();});const S={start:g=>{const s=g.C.start;g.set(s.x,s.y,s.z,s.yaw);},out:g=>g.set(23,0,34,-0.2),side:g=>g.set(14,0,34,1.2),night:g=>g.set(23,0,34,0.3)};
for(const k of spots.split(',')){await p.evaluate(`(${S[k]})(__sky)`);await p.waitForTimeout(5000);await p.screenshot({path:`${pre}_${k}.png`});}
clearTimeout(kill);await b.close();})().catch(e=>{console.log('FAIL',e.message.slice(0,300));process.exit(1);});
