import {lasting} from '/home/user/prikklok-trial/web/sky/again.js';
const mk=async clear=>{const log=[];let L,O;const start=lasting(async o=>{L=o.life;O=o.opts;log.push(JSON.stringify([o.life.why,o.opts]));return{close(){}}});await start({opts:{}});await L.go({place:'castle',from:'isles',back:null,at:null});if(clear){O.from=null;O.back=null;}await L.again('lost');console.log(clear?'cleared':'as is',log.join(' -> '));};
await mk(false);await mk(true);
