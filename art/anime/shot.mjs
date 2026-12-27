// node shot.mjs script.js out.png [f] [scale]  : draws(g,f) from script on a transparent 1920x1080 canvas
import {createRequire} from 'module';import fs from 'fs';
const {chromium}=createRequire('/opt/node22/lib/node_modules/')('playwright');
const [,,scr,out,fs_='0',bg='']=process.argv;
const b=await chromium.launch({args:['--disable-gpu']});const p=await b.newPage({viewport:{width:1920,height:1080}});
await p.setContent('<body style="margin:0"></body>');p.on('console',m=>console.log(m.text()));p.on('pageerror',e=>console.log('ERR',e.message));
await p.addScriptTag({path:new URL('draw.js',import.meta.url).pathname});await p.addScriptTag({path:scr});
for(const f of fs_.split(',').map(Number)){const t=Date.now();
 const d=await p.evaluate(({f,bg})=>{const c=document.createElement('canvas');c.width=3840;c.height=2160;const g=c.getContext('2d');g.scale(2,2);if(bg){g.fillStyle=bg;g.fillRect(0,0,1920,1080)}draw(g,f);
  const e=document.createElement('canvas');e.width=1920;e.height=1080;const h=e.getContext('2d');h.imageSmoothingQuality='high';h.drawImage(c,0,0,1920,1080);return e.toDataURL('image/png')},{f,bg});
 fs.writeFileSync(out.replace('%',String(f).padStart(3,'0')),Buffer.from(d.split(',')[1],'base64'));console.log('frame',f,Date.now()-t,'ms')}
await b.close();
