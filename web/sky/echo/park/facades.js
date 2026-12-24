// The same glazed clay, brass ridges and dark timber run from the harbour
// shops to the palace. The long ridge follows the local X axis.
import {cream,navy,gold,wood,glow,PI,sin,cos,sides} from './kit.js';
import {street,districts,byId} from '../../places/park.js';
export const slate=0x346782, jade=0x357877, cinnabar=0xba4636, brass=0xe7a350;
export function roof(K,x,y,z,w,h,b,c=slate,a=0){
  const {box,shape,band}=K;
  shape('tiles',c,x,y,z,w,h,b,a);
  box(wood,x,y-.06,z,w*1.72,.34,b*1.71,a);
  box(brass,x,y+h,z,w*.94,.18,.26,a);
  band(78,()=>{
    const pt=(u,v,t)=>[x+cos(a)*u+sin(a)*t,y+v,z+cos(a)*t-sin(a)*u];
    for(const s of sides){
      shape('ball',gold,...pt(w*.46*s,h+.06,0),.179);
      for(const t of sides){
        // Raised ridge from the centre to each hip.
        const edge=n=>pt(s*w*(1-.57*n),.25*h*(1-n)**2+n*h*(.54+.46*n),t*b*(1-.98*n));
        for(let i=0;i<3;i++)K.beam(brass,edge(i/3),edge((i+1)/3),.062);
        shape('gem',gold,...pt(w*s,h*.25,t*b),.135,.24,.135);
      }
    }
  });
}
const houses=[
  [0xf8dfb0,jade,0x9a352d,'Praline','果仁糖'],
  [0xbfcfbe,slate,0x385460,'Atelier','画室'],
  [0xefac81,0x48597b,0x9c3d32,'Brioche','面包房'],
  [0xffe6c6,0xa44639,0x286660,'Thé','茶室'],
  [0xecd2ac,0x365875,0x954235,'Miel','蜂蜜'],
  [0xe8a09b,0x405e6c,0x682f45,'Rose','玫瑰']
];
export function facades(X,K){
  const {box,shape,band,post,tower,sign}=K,zh=X.lang==='zh',plots=X.C.park;
  for(const [x,z,i,s] of street){
    const j=(i+(s>0?3:0))%6,[wall,tile,trim,nl,cn]=houses[j],h=7.42+(j%3)*.65,a=-s*PI/2;
    const pos=(u,y,v)=>[x-s*v,y,z+s*u];
    const lintel=(c,u,y,v,l,b,d)=>box(c,...pos(u,y,v),l,b,d,a);
    shape('plaster',wall,x,h/2,z,9,h,10);
    shape('shade',0xffffff,x,.075,z,17,1,16);
    for(const [y,b,c] of [[.35,.7,0xb78062],[3.83,.48,trim],[h-.14,.44,wood]])
      box(c,x,y,z,9.34,b,10.36);
    roof(K,x,h+.19,z,5.5,2.95+(j%2)*.94,5.43,tile,a);
    if(j===0||j===4)tower(x-s*2.9,z-2.55,.88,tile);
    else {
      shape('plaster',0xd28a6c,...pos(2.8,h+1.43,-1.69),1.22,3.54,1.12);
      lintel(wood,2.8,h+3.1,-1.69,1.4,.29,1.52);
      if(j%2)roof(K,...pos(0,h+1.52,3.29),1.98,1.75,1.94,tile,a);
    }
    band(78,()=>{
      for(const q of [-4.75,-1.57,1.57,4.75]){
        lintel(trim,q,2,4.55,.28,4,.29);
        lintel(cream,q,3.38,4.64,.52,.34,.43);
        if(Math.abs(q)>4||j===3)lintel(wood,q,h/2+2,4.54,.18,h-4,.2);
      }
      for(const y of [.72,4.13,h-.36])box(cream,x,y,z,9.64,.16,10.55);
      for(const u of [-3.14,0,3.14]){
        const mid=(h+4.14)/2;
        shape('window',0xffffff,...pos(u,2.05,4.54),2.76,3.1,1,a);
        shape('window',0xffffff,...pos(u,mid,4.54),1.74,2.55,1,a);
        for(const t of sides){
          lintel(trim,u+t*1.08,mid-.24,4.56,.31,1.98,.14);
          for(const y of [2.13,mid])shape('window',0xffffff,x+u*.88,y,z+5.025*t,1.84,2.39,1,t===1?0:PI);
        }
        lintel(wood,u,mid-1.29,4.74,2.29,.34,.6);
        for(let k=-2;k<=2;k++)shape('ball',k%2?0x48734f:0x7d983e,...pos(u+k*.38,mid-1.02,4.85),.32,.24,.36);
        for(const k of [-1,0,1])shape('ball',k?0xff7c61:0xffcb6e,...pos(u+.56*k,mid-.84,4.96),.157);
      }
      if(j%2===0){
        for(let m=-7;m<=7;m++){
          const t=m%2?cream:trim;
          box(t,...pos(m*.63,3.39,5.39),.632,.14,1.97,a,.31);
          shape('ball',t,...pos(m*.63,3.07,6.27),.322,.245,.09,a);
        }
      }else{
        lintel(wood,0,3.82,5.18,9.8,.29,1.67);
        for(const y of [4.23,4.84])lintel(trim,0,y,5.89,9.68,.125,.14);
        for(let m=-12;m<=12;m++)lintel(trim,m*.39,4.41,5.89,.078,.86,.078);
        for(const u of [-4,4]){
          shape('ball',glow,...pos(u,2.79,5.57),.22,.44,.22);post(brass,...pos(u,3.35,5.57),.056,.56);
        }
      }
      sign(zh?cn:nl,...pos(0,3.88,j%2?6.06:5.4),3.64,a,'',trim);
    });
  }
  for(const {x,z,food} of plots.stands){
    const c=food?cinnabar:jade;
    shape('plaster',cream,x,1.6,z,5,3.2,4);
    shape('shade',0xffffff,x,.074,z,9,1,8);
    roof(K,x,3.23,z,3.19,1.83,2.64,c);
    box(wood,x,1.43,z+2,4,2.76,.12);
    for(const s of sides){
      post(c,x+s*2.26,1.62,z+2,.16,3.25);
      shape('window',0xffffff,x+2.53*s,1.69,z,1.64,2.36,1,s*PI/2);
      shape('window',0xffffff,x+.89*s,1.43,z+2.09,1.73,2.53,1);
    }
    if(food){
      box(brass,x,.99,z+2.15,4.6,.18,.51);
      for(let j=-4;j<=4;j++)shape('ball',j%2?0xe97751:gold,x+.39*j,1.24,z+2.24,.19,.16,.17);
    }
    sign(food?(zh?'点心':'Bonbons'):'WC',x,2.71,z+2.34,3.2,0,'',c);
  }
  for(const {x,z,h,w,b,style} of plots.walls){
    if(['stand','shop','stage'].includes(style))continue;
    if(style==='hedge'){
      box(0x35604b,x,h/2,z,w,h,b);
      box(0x70a34d,x,h,z,w+.14,.26,b+.14);
      band(55,()=>{for(let j=0;j<Math.max(w,b);j++){
        const d=j+.5-Math.max(w,b)/2;
        shape('ball',j%3?0x72a54c:0x91bb5b,x+(w>b?d:0),h+.062,z+(w>b?0:d),.62,.24,.62);
      }});
    }else{
      shape('plaster',style==='root'?0x71a19a:style==='survey'?0xf1ad78:cream,x,h/2,z,w,h,b);
      box(wood,x,h,z,w+.14,.32,b+.14);
      box(0x90614d,x,.36,z,w+.1,.72,b+.11);
    }
  }
  for(const id of ['root','survey','lens','meteor','whisper','sky']){
    const {x,z,d}=byId[id],w=id==='whisper'?8:15,c=districts[d][4];
    if(id!=='sky'){
      roof(K,x,6.13,z-7,w/2+1.5,3.86,8.48,[slate,0x8e4132,jade,slate,0x454576][d]);
      if(d===4){
        shape('turret',brass,x,8,z-7,3.42,2.3,3.42);
        shape('ball',slate,x,10,z-7,3.5,3.44,3.5);
        for(const t of sides)shape('hoop',gold,x,9.98,z-7,3.57,3.57,3.57,t*.76);
        shape('gem',glow,x,13.97,z-7,.44,.83,.44);
      }
    }
    box(wood,x,5.62,z,4.35,.74,.58);
    for(const s of sides){
      for(const u of [2.11,w*.5])post(c,x+s*u,3,z+.14,.22,6);
      shape('pennon',c,x+s*(w/4+1),3.45,z+.35,w===8?1.19:2.22,3.68,1);
      for(let j=0;j<3;j++){
        const u=x+s*w/2,v=z-3-4*j;
        shape('window',0xffffff,u+s*.34,3.21,v,2.44,3.74,1,s*PI/2);
        shape('window',0xffffff,u-s*.34,3.21,v,2.44,3.74,1,-s*PI/2);
        shape('gem',j%2?glow:0x73fff0,u-s*.58,2.8,v,.27,.85,.39);
      }
    }
  }
}
