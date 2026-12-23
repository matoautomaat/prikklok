import fs from 'node:fs'; import path from 'node:path'; import { KEYS, texts } from '/home/user/prikklok-turtle/web/sky/texts.js';
const D='/home/user/prikklok-turtle/web/sky', K=new Set(KEYS); const walk=d=>fs.readdirSync(d,{withFileTypes:true}).flatMap(e=>e.isDirectory()?walk(path.join(d,e.name)):e.name.endsWith('.js')?[path.join(d,e.name)]:[]);
for(const f of walk(D)){const s=fs.readFileSync(f,'utf8');for(const m of s.matchAll(/(?<![\w.$])t\(\s*'([^']+)'(\s*\+)?/g)){if(m[2]?!KEYS.some(k=>k.startsWith(m[1])):!K.has(m[1]))console.log(path.relative(D,f),m[1],m[2]||'');}
for(const m of s.matchAll(/'((?:duel|say|do|wish|key)\.[a-zA-Z0-9]*)'/g))if(!K.has(m[1])&&!KEYS.some(k=>k.startsWith(m[1])))console.log('lit',path.relative(D,f),m[1]);}
for(const k of KEYS){const a=texts('nl')(k),b=texts('zh')(k);if(!a||!b)console.log('empty',k);if(!/[\u4e00-\u9fff]/.test(b))console.log('zh?',k,b);}
