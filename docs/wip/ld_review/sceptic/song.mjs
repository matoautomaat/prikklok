import {createLandSound} from '/home/user/prikklok-trial/web/sky/echo/lands_sound.js';
const calls=[];const par=()=>({value:0,setTargetAtTime(v){this.value=v}});
const node=()=>({gain:par(),frequency:par(),playbackRate:par(),pan:par(),connect(){},disconnect(){},start(){},stop(){}});const gains=[];
const ctx={currentTime:0,createGain(){const n=node();gains.push(n);return n},createBiquadFilter:node,createStereoPanner:node,createBufferSource:node,createBuffer:(a,n)=>({duration:n/32000,copyToChannel(){}})};
const audio={tap:{ctx,sfx:{},mus:{},wet:{},musWet:{}},music:m=>calls.push(m)};const me={x:0,y:0,z:0,yaw:0},C={organ:{x:0,y:2,z:0}};
const s=createLandSound(()=>audio,{key:'fair',C,me});for(let i=0;i<3000&&!s.ready;i++)s.update(0.016);
const vol=d=>{me.x=d;for(let i=0;i<3;i++)s.update(0.016);return Math.max(...gains.slice(4).map(g=>g.gain.value)).toFixed(3)};
console.log('music calls',calls,'before: at organ',vol(0),'80 m',vol(80));gains.length=4;s.song('carousel',{vol:0.8});vol(0);gains.length=4;s.song('fair',{});console.log('after carousel: at organ',vol(0),'80 m',vol(80),'calls',calls);
