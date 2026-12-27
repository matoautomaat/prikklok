// node run.mjs out_% frames  [mode]
import {createRequire} from 'module';import fs from 'fs';
const {chromium}=createRequire('/opt/node22/lib/node_modules/')('playwright');
const [,,out,fr,mode='']=process.argv;const D=new URL('.',import.meta.url).pathname;
const b=await chromium.launch({args:['--disable-gpu']});const p=await b.newPage({viewport:{width:1920,height:1080}});
await p.setContent('<body></body>');p.on('console',m=>console.log(m.text()));p.on('pageerror',e=>console.log('ERR',e.message));
for(const f of ['kit2.js','fig.js','back.js','shot1.js'])await p.addScriptTag({path:D+f});
const L=fr.includes('-')?(([a,z,s=1])=>{const o=[];for(let i=a;i<=z;i+=s)o.push(i);return o})(fr.split('-').map(Number)):fr.split(',').map(Number);
const t0=Date.now();for(const f of L){const d=await p.evaluate(([f,m])=>frame(f,m),[f,mode]);const e=d.includes('jpeg')?'jpg':'png';fs.writeFileSync(D+out.replace('%',String(f).padStart(3,'0'))+'.'+e,Buffer.from(d.split(',')[1],'base64'))}
console.log(L.length,'frames',((Date.now()-t0)/L.length)|0,'ms each');await b.close();
