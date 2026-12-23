import { createField } from '/home/user/prikklok-giants/web/sky/echo/rules/field.js'; import { giantTeam } from '/home/user/prikklok-giants/web/sky/echo/rules/giants.js';
const S=['mosso','theepo','porsela','inkra','dakko','vliero'];
const mk=(L,mv,seed,g)=>createField({seed:seed*7717,mine:S.map((q,i)=>({id:'c'+i,species:q,stage:1,level:L,temper:'brave',hue:'plain',...(mv?{moves:mv[i]}:{})})),theirs:giantTeam(g),kind:'trainer',skill:'master'});
const mvs=L=>mk(L,null,1,'holle').sides[0].map(u=>u.moves.map(m=>m.id||m)); for(const L of [20,23,26,28,30,33,35,40])console.log(L,mvs(L).map(m=>m.join('/')).join(' | '));
const m30=mvs(30),run=(L,mv,g)=>{let w=0,t=0;for(let s=1;s<=100;s++){const f=mk(L,mv,s,g);let k=0;while(!f.done&&k++<150)f.act(f.advice());w+=f.result?.won?1:0;t+=k}return w+'% '+(t/100).toFixed(0)};
for(const g of ['holle','donderwiek','diepbek'])console.log(g,[26,28,30,32,33,34,35,38,40].map(L=>L+': '+run(L,null,g)+' / same moves '+run(L,m30,g)).join(' · '));
