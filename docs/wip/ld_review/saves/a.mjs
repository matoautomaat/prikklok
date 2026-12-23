import assert from 'node:assert/strict';
const N='/home/user/prikklok-trial/web/sky/', O='/tmp/claude-0/s/315604982439/scratchpad/ld_review/saves/old/web/sky/';
const load=async b=>({core:await import(b+'echo/rules/core.js'),mem:await import(b+'echo/rules/memory.js'),wilds:await import(b+'echo/rules/wilds.js'),field:await import(b+'echo/rules/field.js'),store:await import(b+'echo/store.js'),prof:await import(b+'profile.js')});
const n=await load(N), o=await load(O);
const {LANDS}=await import(N+'echo/rules/lands.js'), {makeCourse}=await import(N+'places/castle.js'), {GUARDS}=await import(N+'echo/rules/guards.js');
const C=makeCourse({level:2});
// 1 wild agreement
let bad=0,tot=0; const T0=Date.now(); for(let i=0;i<4000;i++){const t=T0+i*77777; const a=n.wilds.wildsAt(t,C.homes),b=n.wilds.wildsAt(t,LANDS.castle.HOMES); tot+=a.length; if(JSON.stringify(a)!==JSON.stringify(b))bad++;}
console.log('wild mismatch',bad,'of',4000,'animals',tot,'homes keys',[...new Set(C.homes.flatMap(Object.keys))].join());
// isles against live homes
const h=await import(N+'echo/rules/homes.js'); const {makeCourse:isl}=await import(N+'places/isles.js'); const I=isl({level:2}); bad=0; for(let i=0;i<1500;i++){const t=T0+i*77777; if(JSON.stringify(n.wilds.wildsAt(t,I.homes))!==JSON.stringify(n.wilds.wildsAt(t,h.HOMES)))bad++;} console.log('isles mismatch',bad);
console.log('finds castle not on server',C.finds.filter(f=>!LANDS.castle.FINDS.some(q=>q.id===f.id)).length);
// longest guard fights: heavy healers, all choices types
const {guardTeam}=await import(N+'echo/rules/guards.js'),{SPECIES,BY_ID}=await import(N+'echo/rules/species.js'),{rng}=await import(N+'echo/rules/rand.js');
let most=0,size=0; for(const g of GUARDS) for(let k=0;k<400;k++){const R=rng(k*7+1),mine=Array.from({length:6},(_,i)=>{const s=SPECIES[Math.floor(R()*SPECIES.length)];return{id:'m'+i,species:s.id,stage:0,level:1+Math.floor(R()*30),temper:'calm',hue:'plain'}}); const F=n.field.createField({seed:k,mine,theirs:guardTeam(g,0,60),kind:'trainer',skill:g.skill}); while(!F.done&&F.log.length<1000){const l=F.choices(); const ch=l.filter(c=>c.change!==undefined), weak=l.filter(c=>c.style==='quick'); const p=k%3===0&&ch.length?ch:k%3===1&&weak.length?weak:l; F.act(p[Math.floor(R()*p.length)]);} most=Math.max(most,F.log.length); size=Math.max(size,JSON.stringify(F.log).length);} console.log('longest fight',most,'bytes',size);
