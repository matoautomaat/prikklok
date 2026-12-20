// Coordinates are in centimetres. X across the room, Z toward the back counter.
export const stations={
  rice:[-988,220,143],noodles:[-988,0,118],dough:[988,165,118],
  board:[-485,0,103],wok:[-988,-220,144],steam:[988,-165,156],
  plate:[439,0,115],serve:[0,540,96],sink:[-685,-545,107],
  shelf:[636,0,103],takeaway:[538,-541,99]
};
export const bases=['rice','noodles','dough'], cooks=['rice','wok','steam'];
export const stars=score=>[200,400,650,1000].filter(n=>score>=n).length;
const dist=(a,b)=>Math.hypot(a[0]-b[0],a[1]-b[1]);
const clamp=(v,n)=>Math.max(-n,Math.min(v,n));

export const layouts=[0,125,-125].map((offset,i)=>{
  const sites=i?{...stations,board:[-485,offset,103],plate:[439,-offset,115],shelf:[636,-offset,103],
    wok:[988,165,144],dough:[-988,-220,118]}:stations;
  if(i===2){sites.serve=[538,-541,96];sites.takeaway=[0,540,99]}
  // Obstacles include the chef's collision radius. Keep the two side lanes passable.
  const blocks=[[0,0,223,230],[-485,offset,184,103],[538,-offset,234,103]];
  const corners=blocks.flatMap(([x,z,a,b])=>[-1,1].flatMap(i=>[-1,1].map(j=>[x+i*(a+13),z+j*(b+13)])));
  return {sites,blocks,corners};
});

function clear(a,b,blocks){
  for(const [x,z,w,h] of blocks){
    let lo=0,hi=1;
    for(const [start,end,r] of [[a[0]-x,b[0]-x,w],[a[1]-z,b[1]-z,h]]){
      const d=end-start;
      if(Math.abs(d)<1e-6){if(Math.abs(start)>=r){lo=1;hi=0}continue}
      const u=(-r-start)/d,v=(r-start)/d;
      lo=Math.max(lo,Math.min(u,v));hi=Math.min(hi,Math.max(u,v));
    }
    if(lo+1e-7<hi)return false;
  }
  return true;
}

// The shortest visible path ends beside the equipment, on the most convenient side.
export function walk(a,k,level=0){
  const {sites,blocks,corners}=layouts[level];
  const [x,z]=sites[k],targets=[[clamp(x,864),clamp(z,426)]];
  if(['board','shelf','plate'].includes(k)){
    targets.length=0;
    targets.push([x,z+119],[x,z-119]);
    if(k!=='board')targets.push([x+(k==='plate'?-152:152),z]);
  }
  const pts=[a,...corners,...targets],lengths=pts.map(()=>Infinity),parent=[],done=[];
  lengths[0]=0;
  for(;;){
    let u=-1;
    for(let i=0;i<pts.length;i++)if(!done[i]&&Number.isFinite(lengths[i])&&(u<0||lengths[i]<lengths[u]))u=i;
    if(u<0)return [];
    if(u>corners.length){
      const path=[];
      while(u>0){path.unshift(pts[u]);u=parent[u]}
      return path;
    }
    done[u]=true;
    for(let i=1;i<pts.length;i++)if(!done[i]){
      const cost=lengths[u]+dist(pts[u],pts[i]);
      if(cost<lengths[i]&&clear(pts[u],pts[i],blocks)){lengths[i]=cost;parent[i]=u}
    }
  }
}

function chef(i){
  return {x:i?380:-385,z:i?285:-285,yaw:Math.PI,walking:false,hand:null,
    chop:0,duration:1,task:null,celebrate:0,work:0,focus:i,target:null};
}
const copyFood=h=>h?{...h}:null;

export function service(emit=()=>{},random=Math.random,level=0,coop=false,local=0){
  const {sites,blocks}=layouts[level];
  const players=coop?[chef(0),chef(1)]:[chef(0)];
  const paths=players.map(()=>[]),axes=players.map(()=>[0,0]);
  const g={players,stations:sites,level,coop,local,orders:[],pots:{},
    time:180,started:false,score:0,combo:0,tips:0,served:0,missed:0,perfect:0,
    dishes:[0,0,0],base:null,veg:false,clean:3,dirty:0,shelf:null,board:null,
    helper:coop?null:'sink',helpTime:0,hx:-720,hz:-392,hyaw:Math.PI,pass:null};
  // Keep the HUD and single-player API relative to the chef on this device.
  for(const field of Object.keys(players[local])){
    if(field!=='target')Object.defineProperty(g,field,{get:()=>players[local][field],
      set:field==='focus'?value=>g.command(local,'focus',value):undefined});
  }
  const assigned=(k)=>players.find(p=>p.task&&(p.task==='sink'?'sink':'board')===k);
  Object.defineProperty(g,'prepared',{get:()=>g.board?.d===3});
  g.target=()=>players[local].target;
  const events=[];
  let eventId=0,tickets=0,arrival=12;
  const notify=(name,arg=null,id=-1)=>{
    if(coop){
      events.push([++eventId,name,arg,id]);
      if(events.length>10)events.shift();
    }
    emit(name,arg,id);
  };
  let bag=level===0?[2,1,0]:level===1?[0,1,2]:[0,2,1];
  function order(){
    if(!bag.length){
      bag=[0,1,2];
      for(let i=2;i>0;i--){
        const j=Math.floor(random()*(i+1));[bag[i],bag[j]]=[bag[j],bag[i]];
      }
    }
    const limit=80-.155*(180-g.time)-level*7-(coop?6:0);
    const takeaway=tickets<3?tickets===1:random()<.4+level*.08;
    g.orders.push({id:++tickets,d:bag.pop(),limit,left:limit,takeaway});
  }
  order();order();
  function remove(i){
    const lost=players.find(p=>p.focus===i);
    g.orders.splice(i,1);
    if(!g.orders.length)order();
    for(const p of players)p.focus=i===p.focus?0:p.focus-Number(i<p.focus);
    if(coop&&lost&&g.orders.length>1){
      const partner=players.find(p=>p!==lost);
      lost.focus=g.orders.findIndex((o,index)=>index!==partner.focus);
    }
    arrival=Math.min(arrival,coop?2:5);
  }
  const stand=k=>k==='sink'?[-720,-392]:[-565,sites.board[1]-139];
  g.assign=k=>{
    if(coop||k===g.helper||!['sink','board'].includes(k))return;
    g.helper=k;g.helpTime=0;
    notify('helper',k);
  };
  function assist(dt){
    const [x,z]=stand(g.helper),d=Math.hypot(x-g.hx,z-g.hz),a=344*dt;
    if(d>a){
      g.hyaw=Math.atan2(x-g.hx,z-g.hz);
      g.hx+=(x-g.hx)*a/d;g.hz+=(z-g.hz)*a/d;
      return;
    }
    const washing=g.helper==='sink';
    g.hx=x;g.hz=z;g.hyaw=washing?Math.PI:0;
    if(assigned(g.helper)||(washing?!g.dirty:g.board))return;
    g.helpTime+=dt/(washing?21:7);
    if(g.helpTime>=1){
      g.helpTime=0;
      if(washing){g.clean++;g.dirty--}else g.board={d:3,stage:1};
      notify('helped',g.helper);
    }
  }
  function match(p){
    return g.orders[p.focus]?.d===p.hand?.d?p.focus:g.orders.findIndex(o=>o.d===p.hand?.d);
  }
  function next(p){
    if(p.task)return p.task==='sink'?'sink':'board';
    const h=p.hand,P=g.pots;
    if(h){
      if(h.stage===3){const i=match(p);return i<0?'shelf':g.orders[i].takeaway?'takeaway':'serve'}
      if(h.stage===2)return g.clean?'plate':'sink';
      if(h.d===2)return h.stage===0?(g.board?.d===2?'shelf':'board'):P.steam?'shelf':'steam';
      return P.wok||(h.d===3?g.veg:g.base!==null)?'shelf':'wok';
    }
    const ready=cooks.filter(k=>P[k]?.left<=0).sort((a,b)=>P[a].left-P[b].left);
    if(ready.length&&P[ready[0]].left<=-8)return ready[0];
    const d=g.orders[p.focus].d;
    if(g.shelf?.d===d&&g.shelf.stage>=2)return 'shelf';
    if(!g.clean&&g.dirty&&P.wok?.left>2)return 'sink';
    if(d===2)return P.steam?'steam':g.board?.d===2?'board':g.shelf?.d===2?'shelf':'dough';
    if(P.wok)return 'wok';
    if(g.base!==null)return g.shelf?.d===3?'shelf':'board';
    if(g.shelf?.d===d)return 'shelf';
    if(d===0&&!P.rice)return 'rice';
    if(!g.veg&&d===0)return g.shelf?.d===3?'shelf':'board';
    return bases[d];
  }
  function reach(p,k){
    if(typeof k!=='string'||!Object.hasOwn(sites,k))return false;
    const [x,z]=sites[k],wide=k==='board'?127:z>500?165:k==='sink'||k==='takeaway'||k==='serve'?99:65;
    return Math.hypot(Math.max(0,Math.abs(x-p.x)-wide),Math.max(0,Math.abs(z-p.z)-55))<112;
  }
  function near(p){
    return Object.keys(sites).filter(k=>reach(p,k)).sort((a,b)=>
      dist([p.x,p.z],sites[a])-dist([p.x,p.z],sites[b]))[0];
  }
  function cancel(i){paths[i]=[];players[i].target=null}
  function act(i,k){
    const p=players[i];
    if(p.chop||!g.time)return;
    cancel(i);
    const cue=(name,arg=k)=>notify(name,arg,i);
    if(!k||!reach(p,k))return cue('closer',null);
    g.started=true;
    const h=p.hand,[x,z]=sites[k],d=bases.indexOf(k),pot=g.pots[k];
    p.yaw=Math.atan2(x-p.x,z-p.z);p.walking=false;
    const wrong=()=>cue('need',next(p));
    if(assigned(k))return cue('wait');
    function cook(d,total){
      g.pots[k]={d,total,left:total};p.work=.4;cue(k);
    }
    function job(task,total){
      p.task=task;p.chop=p.duration=total;
      cue(task==='sink'?'wash':task==='fold'?'pick':'chop',task);
    }
    if(k==='shelf'){
      [g.shelf,p.hand]=[h,g.shelf];cue('pick');
    }else if(k==='sink'){
      if(!g.dirty)return cue('clean');
      job('sink',1.45);
    }else if(pot){
      if(pot.left>0)return cue('wait');
      if(h)return cue('full');
      p.hand={d:pot.d,stage:k==='rice'?1:2,fresh:k!=='rice'&&pot.left>=-3};
      delete g.pots[k];cue(p.hand.fresh?'fresh':'pick');
    }else if(k==='rice'){
      cook(0,6);
    }else if(d>=0){
      if(h)return wrong();
      p.hand={d,stage:0};cue('pick');
    }else if(k==='board'){
      if(h?.stage===0&&h.d===2&&g.board?.d!==2){
        // Prepared greens can be used as filling. A folded order occupies the board until collected.
        g.board=null;p.hand=null;job('fold',1.15);
      }else if(h)return wrong();
      else if(g.board){p.hand=g.board;g.board=null;cue('pick')}
      else job('greens',1);
    }else if(k==='steam'){
      if(h?.stage!==1||h.d!==2)return wrong();
      cook(2,7);p.hand=null;
    }else if(k==='wok'){
      if(!h||h.stage>1||h.d===2)return wrong();
      if(h.d===3&&!g.veg)g.veg=true;
      else if(h.d<2&&g.base===null)g.base=h.d;
      else return cue('need','shelf');
      p.hand=null;
      if(g.veg&&g.base!==null){
        cook(g.base,g.base===0?3.5:5);
        g.veg=false;g.base=null;
      }else cue('added');
    }else if(k==='plate'){
      if(h?.stage!==2)return wrong();
      if(!g.clean)return cue('need','sink');
      g.clean--;h.stage=3;cue('plate');
    }else if(k==='serve'||k==='takeaway'){
      if(h?.stage!==3)return wrong();
      const j=g.orders.findIndex(o=>o.d===h.d&&o.takeaway===(k==='takeaway'));
      if(j<0&&match(p)>=0)return cue('need',next(p));
      if(j<0)return cue('wrong');
      const o=g.orders[j];
      g.combo=Math.min(5,g.combo+1);
      const tip=Math.ceil(12*o.left/o.limit)+(h.fresh?8:0);
      const points=[55,45,40][h.d]+tip*g.combo;
      g.score+=points;g.tips+=tip*g.combo;g.served++;g.dishes[h.d]++;if(h.fresh)g.perfect++;
      g.dirty++;p.hand=null;p.celebrate=.85;g.pass=k;remove(j);cue('served',points);
    }
  }
  function command(i,action,arg){
    if(local!==0||!g.time||!Number.isInteger(i)||i<0||i>=players.length)return;
    const p=players[i];
    if(action==='move'&&Array.isArray(arg)&&Number.isFinite(arg[0])&&Number.isFinite(arg[1])){
      axes[i]=[clamp(arg[0],1),clamp(arg[1],1)];
    }else if(action==='focus'&&Number.isInteger(arg)&&arg>=0&&arg<g.orders.length){
      p.focus=arg;
    }else if(action==='drop'&&p.hand&&!p.chop){
      if(p.hand.stage===3)g.dirty++;
      cancel(i);p.hand=null;notify('drop',null,i);
    }else if(action==='act'){
      act(i,arg??near(p));
    }else if(action==='go'&&typeof arg==='string'&&Object.hasOwn(sites,arg)){
      if(p.chop&&(arg===(p.task==='sink'?'sink':'board')))return;
      if(!p.chop&&reach(p,arg))return act(i,arg);
      paths[i]=walk([p.x,p.z],arg,level);p.target=arg;g.started=true;
    }
  }
  g.command=command;
  g.go=k=>command(local,'go',k);
  g.act=k=>command(local,'act',k);
  g.drop=()=>command(local,'drop');
  g.match=()=>match(players[local]);
  g.near=()=>near(players[local]);
  g.next=()=>next(players[local]);
  g.reach=k=>reach(players[local],k);
  g.cancel=()=>cancel(local);
  function advance(p,i,dt){
    let [dx,dz]=axes[i];
    p.walking=false;
    p.celebrate=Math.max(0,p.celebrate-dt);p.work=Math.max(0,p.work-dt);
    if(p.chop){
      const beat=()=>Math.floor(4*(1-p.chop/p.duration)+.2),before=beat();
      p.chop=Math.max(0,p.chop-dt);
      if(before!==beat()&&p.task!=='fold'){
        const washing=p.task==='sink';
        notify(washing?'wash':'cut',washing?'sink':'board',i);
      }
      if(!p.chop){
        if(p.task==='sink'){
          g.clean+=g.dirty;g.dirty=0;
          if(g.helper==='sink')g.helpTime=0;
          notify('clean','sink',i);
        }else{
          g.board={d:p.task==='greens'?3:2,stage:1};
          notify('prepared',p.task,i);
        }
        p.task=null;
      }
      return;
    }
    const speed=785*dt;
    if(dx||dz)cancel(i);
    if(p.target){
      if(!paths[i].length){act(i,p.target);return}
      const [x,z]=paths[i][0];dx=x-p.x;dz=z-p.z;
      const mag=Math.hypot(dx,dz);
      p.walking=true;
      if(mag>0)p.yaw=Math.atan2(dx,dz);
      if(mag<=speed){
        p.x=x;p.z=z;paths[i].shift();
        if(!paths[i].length)act(i,p.target);
      }else{
        p.x+=dx*speed/mag;p.z+=dz*speed/mag;
      }
      return;
    }
    const mag=Math.hypot(dx,dz);
    if(!mag)return;
    p.yaw=Math.atan2(dx,dz);
    const x=clamp(p.x+speed*dx/mag,880),z=clamp(p.z+speed*dz/mag,442);
    const before=[p.x,p.z];
    if(clear(before,[x,p.z],blocks))p.x=x;
    if(clear([p.x,p.z],[p.x,z],blocks))p.z=z;
    p.walking=dist(before,[p.x,p.z])>.01;
  }
  function tick(dt){
    if(!g.time)return;
    if(axes.some(([dx,dz])=>dx||dz))g.started=true;
    if(!g.started)return;
    const second=Math.ceil(g.time);
    g.time=Math.max(0,g.time-dt);
    if(second<=10&&Math.ceil(g.time)<second)notify('tick');
    if(!coop)assist(dt);
    const pressure=180-g.time+level*14+(coop?24:0);
    const limit=pressure<55?2:pressure<120?3:4;
    arrival-=dt;
    if(g.orders.length<limit&&arrival<=0){
      order();arrival=coop?2:5-level;
      if(coop&&g.orders.length===2){
        const free=players.find(p=>!p.hand&&!p.chop&&!p.target);
        if(free)free.focus=1;
      }
      notify('ticket');
    }
    for(let i=g.orders.length-1;i>=0;i--){
      if((g.orders[i].left-=dt)<=0){g.combo=0;g.missed++;remove(i);notify('late')}
    }
    for(const k of cooks){
      const p=g.pots[k];if(!p)continue;
      if(p.left>0&&p.left<=dt)notify('ready',k);
      if(p.left>-8&&p.left-dt<=-8)notify('alarm',k);
      p.left-=dt;
      if(p.left< -12){delete g.pots[k];g.combo=0;g.missed++;notify('burn',k)}
    }
    for(let i=0;i<players.length;i++)advance(players[i],i,dt);
  }
  // The host alone runs orders, movement, collision and scoring. Pack only current game data.
  const fields=['time','started','score','combo','tips','served','missed','perfect','base','veg','clean','dirty',
    'pass','helper','helpTime','hx','hz','hyaw'];
  let seq=0,blend=0;
  g.snapshot=()=>{
    const s={seq:++seq,level,coop,players:players.map(p=>({...p,hand:copyFood(p.hand)})),
      orders:g.orders.map(o=>({...o})),pots:{},dishes:[...g.dishes],shelf:copyFood(g.shelf),
      board:copyFood(g.board),events:events.slice()};
    for(const k of fields)s[k]=g[k];
    for(const k of cooks)if(g.pots[k])s.pots[k]={...g.pots[k]};
    return s;
  };
  // The other phone controls all snapshot values. Only accept the game's own
  // item IDs, station names, and numeric progress before using them in the HUD.
  const validFood=h=>h===null||!!h&&[0,1,2,3].includes(h.d)&&[0,1,2,3].includes(h.stage)
    &&(h.d!==1||h.stage!==1)&&(h.d!==3||h.stage===1);
  const validSite=k=>k===null||typeof k==='string'&&Object.hasOwn(sites,k);
  const signals=new Set([...cooks,'closer','need','wait','wash','pick','chop','clean','full','fresh','added',
    'plate','wrong','served','drop','cut','prepared','tick','ticket','late','ready','alarm','burn']);
  const endpoints=players.map(()=>[0,0]);
  g.restore=s=>{
    if(!local||!s||s.level!==level||s.coop!==coop||!Number.isInteger(s.seq)||s.seq<=seq||
      !Array.isArray(s.players)||s.players.length!==players.length||!Array.isArray(s.orders)||
      !s.orders.length||s.orders.length>4||!Array.isArray(s.events)||!s.pots||
      !validFood(s.shelf)||!validFood(s.board)||!validSite(s.pass)||s.helper!==null||
      !Array.isArray(s.dishes)||s.dishes.length!==3||!s.dishes.every(Number.isSafeInteger)||
      !fields.every(k=>['pass','helper','base','started','veg'].includes(k)||Number.isFinite(s[k]))||
      ![null,0,1].includes(s.base)||typeof s.veg!=='boolean'||typeof s.started!=='boolean'||
      !s.orders.every(o=>o&&Number.isSafeInteger(o.id)&&[0,1,2].includes(o.d)&&typeof o.takeaway==='boolean'
        &&Number.isFinite(o.left)&&Number.isFinite(o.limit)&&o.limit>0)||
      !Object.entries(s.pots).every(([k,v])=>cooks.includes(k)&&v&&[0,1,2].includes(v.d)
        &&Number.isFinite(v.left)&&Number.isFinite(v.total)&&v.total>0)||
      !s.players.every(p=>p&&validFood(p.hand)&&validSite(p.target)&&[null,'greens','fold','sink'].includes(p.task)
        &&Number.isInteger(p.focus)&&s.orders[p.focus]&&[p.x,p.z,p.yaw,p.chop,p.duration,p.celebrate,p.work].every(Number.isFinite))||
      !s.events.every(e=>Array.isArray(e)&&Number.isSafeInteger(e[0])&&signals.has(e[1])
        &&(validSite(e[2])||Number.isFinite(e[2])||['fold','greens'].includes(e[2]))&&[-1,0,1].includes(e[3])))return false;
    for(const field of fields)g[field]=s[field];
    for(const field of ['orders','pots','dishes','shelf','board'])g[field]=s[field];
    for(const [i,p] of players.entries()){
      const src=s.players[i];
      endpoints[i]=[src.x,src.z];
      const x=p.x,z=p.z;
      for(const field of Object.keys(p))p[field]=src[field];
      if(seq&&s.time){p.x=x;p.z=z}
    }
    seq=s.seq;blend=.11;
    for(const [n,name,arg,id] of s.events){
      if(n>eventId){eventId=n;emit(name,arg,id)}
    }
    return true;
  };
  g.step=(dt,dx,dz)=>{
    if(!Number.isFinite(dt)||dt<0)return;
    if(local){
      if(blend>0){
        const part=Math.min(1,dt/blend);
        players.forEach((p,i)=>{
          const [x,z]=endpoints[i];
          p.x+=(x-p.x)*part;p.z+=(z-p.z)*part;
          p.chop=Math.max(0,p.chop-dt);p.celebrate=Math.max(0,p.celebrate-dt);
        });
        blend-=dt;
      }
      return;
    }
    if(dx!==undefined)axes[0]=[dx,dz||0];
    while(dt>0&&g.time>0){
      const slice=Math.min(dt,1/30);
      tick(slice);dt-=slice;
    }
  };
  return g;
}
