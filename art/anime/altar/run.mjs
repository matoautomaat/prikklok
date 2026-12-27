// node art/anime/altar/run.mjs <files,comma> <out_%> <frames 0-10 | 3,7> [mode] [--png] : draws frame(f, mode) of the last script; kit2.js always comes first
import {createRequire} from 'module';import fs from 'fs';
const {chromium}=createRequire('/opt/node22/lib/node_modules/')('playwright');
const [,,files,out,fr='0',mode='']=process.argv,D=new URL('.',import.meta.url).pathname;
const b=await chromium.launch({args:['--disable-gpu']}),p=await b.newPage({viewport:{width:1920,height:1080}});
await p.setContent('<body></body>');p.on('console',m=>/GL Driver/.test(m.text())||console.log(m.text()));p.on('pageerror',e=>console.log('ERR',e.message));
for(const f of ['../kit2.js',...files.split(',')])await p.addScriptTag({path:D+f});
const L=fr.includes('-')?(([a,z,s=1])=>{const o=[];for(let i=a;i<=z;i+=s)o.push(i);return o})(fr.split('-').map(Number)):fr.split(',').map(Number);
const t0=Date.now();for(const f of L){const d=await p.evaluate(([f,m])=>frame(f,m),[f,mode]);fs.writeFileSync(out.replace('%',String(f).padStart(4,'0'))+(d.includes('/jpeg')?'.jpg':'.png'),Buffer.from(d.split(',')[1],'base64'))}
console.log(L.length,'frames',((Date.now()-t0)/L.length)|0,'ms each');await b.close();
