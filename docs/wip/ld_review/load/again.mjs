import { lasting } from '/home/user/prikklok-trial/web/sky/again.js';
const seen=[];const s=lasting(async({opts,life})=>{seen.push({why:life.why,...opts});return{close(){},pop(){},debug:life};});
const g=await s({opts:{}});await g.debug.go({place:'castle',from:'isles'});await g.debug.again('lost');console.log(JSON.stringify(seen));
