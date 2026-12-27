// node art/anime/altar/film.mjs <folder> hands | <from-to[-step] or 3,7>   : draws the pictures of the film into <folder> (hands first)
import {createRequire} from 'module';import fs from 'fs';
const {chromium}=createRequire('/opt/node22/lib/node_modules/')('playwright');
const [,,out,fr]=process.argv,D=new URL('.',import.meta.url).pathname,hands=fr=='hands';
const b=await chromium.launch({args:['--disable-gpu']}),p=await b.newPage({viewport:{width:1920,height:1080}});
await p.setContent('<body></body>');p.on('console',m=>/GL Driver|Canvas2D/.test(m.text())||console.log(m.text()));p.on('pageerror',e=>console.log('ERR',e.message));
for(const f of ['../kit2.js','hero.js','man.js','hands.js','still_hands.js','snap.js','tower.js','still_altar.js','giant.js','flames.js','backman.js','still_giant.js','film.js'])await p.addScriptTag({path:D+f});
if(!hands)await p.evaluate(async L=>{window.IM={};for(const[k,u]of L){const i=new Image();i.src=u;await i.decode();IM[k]=i}},['sign0','sign1','sign2','sign3','sign4','sign5','snap0','snap1','snap2'].map(n=>[n,'data:image/png;base64,'+fs.readFileSync(`${out}/${n}.png`).toString('base64')]));
const L=hands?[0,1,2,3,4,5,6,7,8]:fr.includes('-')?(([a,z,s=1])=>{const o=[];for(let i=a;i<=z;i+=s)o.push(i);return o})(fr.split('-').map(Number)):fr.split(',').map(Number);
const t0=Date.now();for(const f of L){const d=await p.evaluate(([f,m])=>frame(f,m),[f,hands?'hand':'']);fs.writeFileSync(hands?`${out}/${f<6?'sign'+f:'snap'+(f-6)}.png`:`${out}/${String(f).padStart(4,'0')}.jpg`,Buffer.from(d.split(',')[1],'base64'))}
console.log(L.length,'pictures',((Date.now()-t0)/L.length)|0,'ms each');await b.close();
