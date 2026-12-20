import {service,stars} from './shift.js';
import {language} from './words.js';
import {icon} from './icons.js';
import {connect,newCode} from './room.js';
import {soundtrack} from './sound.js';

const menus=['79  Vegetarische Nasi Goreng','83  Vegetarische Bami Goreng','16  Gestoomde delicatessen'];
const short=['79  Nasi','83  Bami','16  Dim sum'];
const levels=['Jade Quay','Lotus Bridge','Night Market'];
const keys=['rice','noodles','dough','board','wok','steam','plate','shelf','sink','serve','takeaway'];
const url=name=>new URL(name,import.meta.url).href;
const dish=d=>`<img src="${url('Dish'+d+'.png')}" alt="${menus[d]}">`;
const step=i=>`<i class="step" style="background-position:${i*100/7}% 50%"></i>`;
const timing=n=>Math.floor(n/60)+':'+String(n%60).padStart(2,'0');
const paint=(el,value)=>{if(el.textContent!==String(value))el.textContent=value};
export async function start({root,lang,userId,onExit,signal,invite,config}){
  const ui=root.attachShadow({mode:'open'}), t=language(lang),sound=soundtrack(signal);
  const $=s=>ui.querySelector(s),all=s=>[...ui.querySelectorAll(s)];
  const btn=(action,body,cls='',label=action)=>`<button type="button" class="${cls}" data-action="${action}" aria-label="${t(label)}">${body}</button>`;
  const back=action=>btn(action,icon('back'),'circle back','close');
  const soundBtn=()=>btn('sound',icon(sound.enabled?'sound':'mute'),'circle volume');
  ui.innerHTML=`<link rel="stylesheet" href="${url('game.css')}"><div id="game" hidden></div><div id="overlay"></div>`;
  const overlay=$('#overlay'),field=$('#game');
  let view,level=0,best=0,record=false,saved=true,sim,renderer,frame,last,observer,drawnLevel=-1;
  let room,host=true,paired=false,peerReady=false,round=0,loading=0,screenBeforeHelp;
  let msg='',until=0,lastSync=0,pauseBy=-1,activeKey='';
  const held=new Set(),me=()=>host?0:1;
  const saveKey=()=>`kitchen.v2.${userId}.${level}.${room?'duo':'solo'}`;
  function readBest(){
    try{best=Number(localStorage.getItem(saveKey()))||0}catch{saved=false;best=0}
  }
  function show(name,body=''){
    view=name;held.clear();activeKey='';cancelAnimationFrame(frame);
    overlay.hidden=name==='play';overlay.className=name;overlay.innerHTML=body;
    field.hidden=!['play','pause','results'].includes(name);
    sound.active(name==='play'||name==='results');
    if(name==='play'){
      renderer.resize();renderer.draw(sim,0);update();last=performance.now();frame=requestAnimationFrame(loop);
    }
  }
  const panel=(name,body,exit='home')=>show(name,`<div class="paper">${back(exit)}${body}</div>`);
  function closeRoom(){
    if(room)room.close();
    room=null;host=true;paired=false;peerReady=false;round=0;pauseBy=-1;
  }
  function home(){
    loading++;closeRoom();readBest();sim=null;
    show('home',`${back('leave')}${soundBtn()}
      <main><div class="brand">CHEN’S GARDEN</div>
      <h1>KITCHEN<br><em>CHAOS</em></h1>
      <div class="level">${btn('prev','‹','','◀')}<span>0${level+1} · ${levels[level]}</span>${btn('next','›','','▶')}</div>
      <div class="row">${btn('solo',icon('play')+t('solo'),'gold')}${btn('duo',t('duo'),'jade')}</div>
      <div class="row secondary">${btn('how',icon('book')+t('how'))}<span>${icon('cup')} ${best}</span></div></main>`);
  }
  function guide(){
    screenBeforeHelp=view;
    panel('guide',`<h2>${t('how')}</h2><p>${t('help')}</p>
      ${menus.map((name,i)=>`<div class="recipe">${dish(i)}<div>${name}<small>${i===2?t('dough')+' → '+t('fold')+' → '+t('steam'):t(i?'noodles':'rice')+' + '+t('greens')+' → '+t('wok')} → ${t('plate')}</small></div></div>`).join('')}
      <p>${step(6)} ${t('dine')} · ${step(7)} ${t('takeaway')}</p>
      <p>${t('bonus')} ${!room?t('assist'):''}</p>
      <p class="keyboard">ZQSD / WASD / ↑↓←→ · E ${t('tools')} · X ${t('drop')} · P ${t('pause')}</p>
      ${btn('back',t('close'),'gold','close')}`,'back');
  }
  function duo(code=''){
    closeRoom();
    panel('duo',`<h2>${t('duo')}</h2><p>${levels[level]} · 3 min</p>
    ${btn('create',t('create'),'gold')}<div class="sep"></div>
    <input id="code" spellcheck="false" autocapitalize="off" autocomplete="off" maxlength="300" aria-label="${t('paste')}" placeholder="${t('paste')}">
    ${btn('join',t('join'),'jade')}`);
    $('#code').value=code;
  }
  function statusPanel(label,exit='home'){
    panel('status',`<h2>${t(label)}</h2>${btn(exit,t('close'),'gold','close')}`,exit);
  }
  function openRoom(code,owner){
    if(!/^[A-Za-z0-9_-]{22}$/.test(code)){
      const el=$('#code');if(el){el.value='';el.style.outline='3px solid #ff755d';el.focus()}return;
    }
    host=owner;
    const link=location.origin+location.pathname+'#kitchen/'+code;
    if(host){
      panel('invite',`<h2>${levels[level]}</h2><p>${t('waiting')}</p>
        <input id="link" readonly aria-label="${t('copy')}">
        <div class="row">${navigator.share?btn('share',t('share'),'gold'):''}${btn('copy',t('copy'),'jade')}</div>`);
      $('#link').value=link;
    }else statusPanel('pairing');
    room=connect({code,host,config,signal,onStatus:status,onMessage:receive});
  }
  function status(s){

    if(s==='waiting')return;
    if(s==='connected'){
      paired=true;
      if(host){
        if(!round){round=1;begin()}
        room.send({type:'offer',level,round});
        if(sim&&peerReady&&view==='status')pause(0);
      }else room.send({type:'hello'});
    }else if(s==='lost'){
      paired=false;statusPanel('lost');
    }else{
      loading++;closeRoom();statusPanel(s==='full'?'fullroom':s==='closed'?'closed':'network');
    }
  }
  function receive(m){
    if(!m||typeof m!=='object'||!room)return;
    if(host&&m.type==='hello'&&round)room.send({type:'offer',level,round});
    if(!host&&m.type==='offer'&&[0,1,2].includes(m.level)&&Number.isSafeInteger(m.round)){
      if(round!==m.round){level=m.level;round=m.round;begin()}
      else if(sim)room.send({type:'ready',round});
    }
    if(!round||m.round!==round)return;
    if(host&&m.type==='ready'){
      peerReady=true;
      if(sim&&view==='loaded')play();
      else if(sim&&view==='pause')sync(true);
    }
    if(!sim)return;
    if(!host&&m.type==='state'){
      if(!sim.restore(m.state))return;
      if(sim.time<=0){if(view!=='results')finish();return}
      if(m.pause>=0){
        if(view!=='pause'||pauseBy!==m.pause)pause(m.pause);
      }else if(view!=='play')play();
    }
    if(host&&m.type==='pause'&&view==='play')pause(1);
    if(host&&m.type==='resume'&&view==='pause')play();
    if(host&&m.type==='input'&&view==='play'){
      const {action:a,arg:v}=m;
      if((a==='go'&&keys.includes(v))||(a==='focus'&&Number.isInteger(v)&&sim.orders[v])||
         a==='drop'||a==='act'||(a==='move'&&Array.isArray(v)&&v.length===2&&v.every(n=>[-1,0,1].includes(n))))
        sim.command(1,a,v);
    }
  }
  function sync(force=false){
    const now=performance.now();
    if(host&&room&&paired&&peerReady&&sim&&(force||now-lastSync>=110)){
      room.send({type:'state',state:sim.snapshot(),round,pause:pauseBy});lastSync=now;
    }
  }
  function input(action,arg){
    if(view!=='play')return;
    if(host)sim.command(0,action,arg);
    else room.send({type:'input',round,action,arg});
  }
  function tell(k,arg,player){
    if(player>=0&&player!==me()&&!['served','ready','alarm','burn'].includes(k))return;
    sound.play(k);
    let note='';
    if(k==='served')note='+'+arg;
    else if(k==='need')note=t('try')+' → '+t(arg);
    else if(k==='prepared')note=t('pickup')+' · '+t('board');
    else if(['late','burn','fresh','wrong','full','alarm','clean','wait'].includes(k))note=t(k);
    if(note){msg=note;until=performance.now()+1100}
  }
  async function begin(){
    const n=++loading;
    sim=null;msg='';until=0;readBest();record=false;pauseBy=-1;
    statusPanel('load');sound.active(true);
    try{
      if(drawnLevel!==level){
        renderer?.dispose();observer?.disconnect();drawnLevel=-1;renderer=null;
        field.innerHTML=`<div class="stage"><canvas></canvas><div class="stations"></div></div>
          <div class="tickets"></div>
          ${btn('pause',icon('pause'),'circle pause')}
          <div class="score">${icon('cup')}<b></b><small></small></div>
          <div class="timer">${icon('clock')}<b></b></div>
          <div class="hint"></div><div class="controls">
          ${btn('helper','','helper')}${btn('drop',icon('bin'),'discard')}</div><div class="pad"></div>`;
        const bg=url('quay'+(level||'')+'.webp'),img=new Image();img.src=bg;
        const {makeScene}=await import('./scene.js');
        await img.decode();
        if(signal.aborted||n!==loading)return;
        $('.stage').style.backgroundImage='url("'+bg+'")';
        const canvas=$('canvas'),result=await makeScene(canvas,signal,level);
        if(signal.aborted||n!==loading){result?.dispose();return}
        renderer=result;drawnLevel=level;
        observer=new ResizeObserver(()=>renderer?.resize());observer.observe(canvas);
        canvas.addEventListener('webglcontextlost',ev=>{ev.preventDefault();if(view==='play')requestPause()});
        $('.stations').innerHTML=keys.map(k=>{
          const [x,y]=renderer.points[k];
          return `<button data-hot="${k}" aria-label="${t(k)}" style="left:${x}%;top:${y}%"><span class="meter" hidden><i></i><b></b></span></button>`;
        }).join('');
        $('.pad').innerHTML=keys.map((k,i)=>`<button data-pad="${k}">${i<6?step(i):k==='serve'?step(6):k==='takeaway'?step(7):''}${t(k)}</button>`).join('');
      }
      sim=service(tell,Math.random,level,!!room,me());
      $('.tickets').replaceChildren();$('.helper').hidden=!!room;
      if(!room||(host&&peerReady&&paired))play();
      else{
        panel('loaded',`<h2>${t('partner')}</h2>`);
        if(!host)room.send({type:'ready',round});
      }
    }catch(err){
      if(n===loading&&!signal.aborted){console.error(err);closeRoom();statusPanel('error')}
    }
  }
  function play(){
    pauseBy=-1;show('play');sync(true);
    if(document.hidden)requestPause();
  }
  function pause(who){
    if(host)sim.players.forEach((_,i)=>sim.command(i,'move',[0,0]));
    pauseBy=who;
    panel('pause',`<h2>${t('pause')}</h2>${soundBtn()}${btn('go',t('go'),'gold')}
    ${room?'':btn('how',t('how'),'jade')}${btn('home',t('home'))}`,'go');
    sync(true);
  }
  function requestPause(){
    if(!host){room.send({type:'input',round,action:'move',arg:[0,0]});room.send({type:'pause',round})}
    pause(me());
  }
  function finish(){
    sync(true);record=sim.score>best;
    if(record){best=sim.score;try{localStorage.setItem(saveKey(),String(best))}catch{saved=false}}
    const n=stars(sim.score);
    panel('results',`<h2>${t(record?'new':'result')}</h2><div class="stars">${'★'.repeat(n)}<span>${'★'.repeat(4-n)}</span></div>
      <strong>${sim.score}</strong> · ${t('best')} ${best}
      <p>${t('dishes')} ${sim.served} · ${t('tips')} ${sim.tips}<br>${t(saved?'local':'nosave')}</p>
      ${host?btn('retry',t('retry'),'gold'):'<p>'+t('partner')+'</p>'}
      ${btn('home',t('home'))}`);
    sound.play('win');
  }
  function update(){
    const g=sim,queue=$('.tickets'),ids=g.orders.map(o=>o.id).join('-');
    if(queue.dataset.ids!==ids){
      queue.dataset.ids=ids;
      queue.innerHTML=g.orders.map((o,i)=>`<button class="ticket" data-index="${i}" aria-label="${menus[o.d]} · ${t(o.takeaway?'takeaway':'dine')}">
        ${dish(o.d)}<div><b>${short[o.d]}</b><span>${step(o.d)}${o.d===2?'':step(3)}${step(o.d===2?5:4)}</span></div>
        <small>${step(o.takeaway?7:6)}<time></time></small><u></u></button>`).join('');
    }
    g.orders.forEach((o,i)=>{
      const el=queue.children[i];el.classList.toggle('selected',g.focus===i);
      el.classList.toggle('urgent',o.left<=12);
      paint(el.querySelector('time'),Math.ceil(o.left)+'s');
      el.lastElementChild.style.transform='scaleX('+o.left/o.limit+')';
    });
    paint($('.score b'),g.score);paint($('.score small'),'×'+Math.max(g.combo,1));
    $('.score').classList.toggle('pop',g.celebrate>.45);
    paint($('.timer b'),timing(Math.ceil(g.time)));$('.timer').classList.toggle('urgent',g.time<=15);
    const next=g.next(),target=g.target()||next;
    const prep=g.players.find(p=>p.task&&p.task!=='sink'),wash=g.players.find(p=>p.task==='sink');
    for(const node of all('[data-hot]')){
      const k=node.dataset.hot,pot=g.pots[k],job=k==='board'?prep:k==='sink'?wash:null;
      const ready=pot?.left<=0,hot=pot?.left<=-8;
      node.classList.toggle('point',target===k&&!pot&&!job);
      $('[data-pad='+k+']').classList.toggle('point',target===k);
      const meter=node.firstElementChild;
      meter.hidden=!pot&&!job;
      if(meter.hidden)continue;
      meter.className='meter'+(hot?' urgent':ready?' ready':'');
      meter.firstElementChild.style.transform='scaleX('+(job?1-job.chop/job.duration:ready?1+pot.left/12:1-pot.left/pot.total)+')';
      paint(meter.lastElementChild,ready?hot?'!':'✓':'');
    }
    $('.discard').hidden=!g.hand||!!g.chop;
    if(!room)paint($('.helper'),t('helper')+' · '+t(g.helper));
    const text=performance.now()<until?msg:g.task?t(g.task):g.pots[target]?.left>0?
      t(target)+' · '+Math.ceil(g.pots[target].left)+'s':
      (g.board&&target==='board'&&!g.hand||g.pots[target]?.left<=0?t('pickup'):t('next'))+' → '+t(target);
    paint($('.hint'),(room?'P'+(me()+1)+'   ·   ':'')+text);
  }
  let hud=0;
  function loop(now){
    if(signal.aborted||view!=='play')return;
    const dt=Math.max(0,Math.min((now-last)/1000,.25));last=now;
    for(let n=dt;n>0;n-=1/60)sim.step(Math.min(n,1/60));
    if(sim.time<=0){finish();return}
    renderer.draw(sim,dt);sync();
    if(now-hud>=58){update();hud=now}
    frame=requestAnimationFrame(loop);
  }
  function toggle(){sound.toggle();for(const b of all('.volume'))b.innerHTML=icon(sound.enabled?'sound':'mute')}
  function resume(){if(host)play();else room.send({type:'resume',round})}
  function action(k){
    switch(k){
      case 'prev':case 'next':level=(level+(k==='prev'?2:1))%3;home();break;
      case 'solo':begin();break;
      case 'retry':
        if(room){round++;peerReady=false;room.send({type:'offer',round,level})}
        begin();break;
      case 'duo':duo();break;
      case 'create':openRoom(newCode(),true);break;
      case 'join':openRoom($('#code').value.trim().split('/').pop(),false);break;
      case 'copy':{
        const link=$('#link'),b=$('[data-action=copy]');
        link.select();navigator.clipboard?.writeText(link.value).then(()=>paint(b,t('copied'))).catch(()=>link.select());break;
      }
      case 'share':navigator.share({title:'Kitchen Chaos',url:$('#link').value}).catch(()=>{});break;
      case 'home':home();break;
      case 'how':guide();break;
      case 'back':if(screenBeforeHelp==='pause')pause(me());else home();break;
      case 'leave':onExit();break;
      case 'pause':requestPause();break;
      case 'go':resume();break;
      case 'sound':toggle();break;
      case 'helper':sim.assign(sim.helper==='board'?'sink':'board');break;
      case 'drop':input('drop');break;
    }
  }
  ui.addEventListener('click',e=>{
    const b=e.target.closest('button');if(!b)return;
    const {action:a,hot,pad,index}=b.dataset;
    if(a)action(a);
    else if(hot||pad)input('go',hot||pad);
    else if(index!==undefined)input('focus',Number(index));
  },{signal});
  const direction=()=>{
    const any=(...keys)=>Number(keys.some(k=>held.has(k)));
    const axes=[any('d','arrowright')-any('a','q','arrowleft'),any('s','arrowdown')-any('z','w','arrowup')];
    if(axes.join()!==activeKey){input('move',axes);activeKey=axes.join()}
  };
  window.addEventListener('keydown',e=>{
    if(e.ctrlKey||e.altKey||e.metaKey||ui.activeElement?.tagName==='INPUT')return;
    const k=e.key.toLowerCase();
    if(view==='play'&&['z','q','s','d','w','a','arrowleft','arrowup','arrowright','arrowdown'].includes(k)){
      e.preventDefault();held.add(k);direction();return;
    }
    if(e.repeat)return;
    if(k==='m')toggle();
    else if(k==='escape'||k==='p'){
      if(view==='play')requestPause();else if(view==='pause')resume();
      else if(view==='home')onExit();else if(view==='guide')action('back');else home();
    }else if(view==='play'){
      if(k==='e'||k===' ')input('act');
      else if(k==='x')input('drop');
      else if(k==='tab')input('focus',(sim.focus+1)%sim.orders.length);
      else if(k==='r'&&!room)action('helper');
      else return;
      e.preventDefault();
    }
  },{signal});
  window.addEventListener('keyup',e=>{if(held.delete(e.key.toLowerCase()))direction()},{signal});
  window.addEventListener('blur',()=>{held.clear();if(view==='play')direction()},{signal});
  document.addEventListener('visibilitychange',()=>{if(document.hidden&&view==='play')requestPause()},{signal});
  signal.addEventListener('abort',()=>{
    loading++;cancelAnimationFrame(frame);observer?.disconnect();renderer?.dispose();closeRoom();
  },{once:true});
  if(invite)duo(invite);else home();
}
