import {gates,byId,finale,districts,dist} from '../../places/park.js';
import {icon} from '../../icons.js';
import {rolling} from '../../places/park_rides.js';

export function guide(X,actions){
  const zh=X.lang==='zh',t=(a,b)=>zh?b:a,name=g=>zh?g.zh:g.nl;
  const hud=document.createElement('div'),css=document.createElement('style');
  css.textContent=`
.sky .dp {position:absolute;inset:0;pointer-events:none;z-index:8;font:500 15px/1.3 var(--serif);color:var(--ivory)}
.sky:not([data-view=play]) .dp,.sky.is-quiet .dp,.sky .dp [hidden]{display:none}
@media (orientation:portrait) and (max-width:620px){.sky.is-touch:not(.is-upright) .dp{display:none}}
.sky .dp button{pointer-events:auto;font:inherit;color:inherit;padding:9px 14px;min-height:44px;min-width:44px;border-radius:22px;background:#1a3b46e6;border:1px solid #fff4d888;box-shadow:0 2px 6px #19344a22;white-space:nowrap;touch-action:manipulation}
.sky .dp button:active{transform:scale(.97)}
.sky .dp button:hover,.sky .dp button:focus-visible{background:#216e6d;color:#fff4cd}
.sky .dp-top{position:absolute;top:var(--t);inset-inline:var(--l) var(--r);display:flex;gap:6px;justify-content:center}
.sky .dp-top:has([data-do=menu]){justify-content:flex-start}
.sky:has(.sky-mini:not([hidden])) .dp-top:has([data-do=menu]){top:calc(var(--t) + 96px)}
.sky .dp button{display:inline-flex;align-items:center;justify-content:center;gap:6px}
.sky .dp .sky-i{font-size:20px;pointer-events:none}
.sky .dp button[data-do=menu]{color:var(--ivory);background:#143e45ea;border-color:#f5dc9a;padding:6px 12px}
.sky .dp [data-do=menu] svg{color:#ffdc8c;font-size:23px}
.sky .dp kbd{font:600 11px/1 var(--sans);color:var(--ivory);border:1px solid #fff6;padding:3px 4px;border-radius:4px}
.sky.is-touch .dp kbd{display:none}
.sky .dp-panel{position:absolute;inset:0;background:#0d234475;display:grid;place-items:center;pointer-events:auto;padding:var(--t) var(--r) var(--b) var(--l)}
.sky .dp-page{background:var(--paper);color:var(--ink);width:min(475px,100%);height:min(704px,100%);min-height:0;overflow:hidden;display:grid;grid-template-rows:auto minmax(0,1fr) auto;grid-template-columns:100%;border-radius:22px;box-shadow:0 10px 40px #173a5155;border:2px solid #f3d9a1}
.sky .dp-page button{font:600 14px/1.26 var(--sans);color:var(--ink);background:#fffaf0;border:1px solid #ded0ae;box-shadow:none;padding:6px;white-space:normal;border-radius:12px}
.sky .dp-page button:is(:hover,:focus-visible){background:#f8e4ae;border-color:var(--gold);color:var(--ink)}
.sky .dp-page button:focus-visible{outline:2px solid var(--jade);outline-offset:0}
.sky .dp-page header,.sky .dp-page footer{display:flex;justify-content:space-between;align-items:center;padding:6px;gap:5px;border-bottom:1px solid #dccba6}
.sky .dp-page header{text-align:center;background:#17474a;color:var(--ivory)}
.sky .dp-page header button{border-radius:50%;background:#fffaea12;color:var(--ivory);border-color:#fffaea44}
.sky .dp-page h2{font:500 22px/1.15 var(--serif)}
.sky .dp-page small{font:500 12px/1.3 var(--sans);display:block}
.sky .dp-page header small{color:#fae3aa;margin-top:2px}
.sky .dp-page footer{border-top:1px solid #dccba6;border-bottom:0}
.sky .dp-page footer button{font-size:13px;flex:auto;padding:5px;line-height:1.15;gap:4px;max-width:38%}
.sky .dp-page [data-do="to.home"],.sky .dp-page [aria-pressed=true]{background:var(--jade);color:var(--ivory);border-color:#27544f}
.sky .dp-body{min-height:0;touch-action:pan-y;overflow:auto;overscroll-behavior:contain;scrollbar-color:#bfa880 transparent;scrollbar-width:thin}
.sky .dp-chart{text-align:center;padding:10px 8px 0}
.sky .dp-chart p,.sky .dp-pages p{font:500 13px/1.4 var(--sans);margin-bottom:8px}
.sky .dp-island{position:relative;isolation:isolate;border-radius:15px;overflow:hidden;height:clamp(240px,38dvh,310px);background:#abdedb}
.sky .dp-island>svg{position:absolute;inset:0;width:100%;height:100%;z-index:-1}
.sky .dp-island button{position:absolute;left:var(--x);top:var(--z);translate:-50% -50%;width:max-content;max-width:46%;font:600 clamp(13px,3.8vw,16px)/1.1 var(--serif);padding:5px 9px;border-radius:22px;border-color:#fffdf1;box-shadow:0 2px 6px #19344a33}
.sky .dp-island button svg{color:var(--hue)}
.sky .dp-island [aria-current=location]{background:#19494c;color:var(--ivory);border:2px solid #ffd985}
.sky .dp-island [aria-current=location] svg{color:#ffd985}
.sky .dp-pages{padding:0 9px 10px}
.sky .dp-pages section{padding-top:10px}
.sky .dp-pages section+section{padding-top:14px}
.sky .dp-pages [data-do^="district."]{border:0;background:transparent;width:100%;padding:0 3px;gap:7px}
.sky .dp-pages [data-do^="district."] .sky-i:first-child{color:var(--hue);font-size:24px}
.sky .dp-pages strong{font:600 clamp(16px,4.7vw,20px)/1.1 var(--serif);text-align:left;flex:1}
.sky .dp-pages [data-do^="district."] span{color:var(--jade);font-size:13px}
.sky .dp-grid{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:6px;margin-top:3px}
.sky .dp-grid button{flex-direction:column;gap:3px;min-height:55px}
.sky .dp-grid small{color:#516a66}
.sky .dp-pages aside{margin:14px 0 2px;border-top:1px solid #dccba6;padding:14px 0 2px}
.sky .dp-pages aside button{margin-bottom:8px;width:100%}
@media (max-width:360px) {
  .sky .dp-page footer button{font-size:12px}
  .sky .dp-page footer .sky-i{font-size:17px}
  .sky .dp-island button{padding:5px;gap:3px}
  .sky .dp-island button svg{font-size:16px}
  .sky .dp-grid button{font-size:13px}
}
@media (min-width:760px) and (min-height:320px),(min-width:535px) and (min-height:320px) and (max-height:485px){
  .sky .dp-page{width:min(840px,100%);height:min(504px,100%)}
  .sky .dp-body{display:grid;grid-template-columns:48% 52%;container-type:size}
  .sky .dp-chart{position:sticky;top:0;padding:10px 0 10px 8px;height:min(386px,calc(100dvh - var(--t) - var(--b) - 118px));height:100cqh;display:flex;flex-direction:column;align-self:start}
  .sky .dp-island{flex:1}
  .sky .dp-island button{font-size:clamp(13px,1.9vw,16px);padding:5px;gap:3px}
}
@media (min-width:535px) and (max-height:408px) and (max-width:710px) {
  .sky .dp-chart p{display:none}
}
@media (min-width:535px) and (max-height:380px){
  .sky .dp-page header,.sky .dp-page footer{padding:2px 4px}
  .sky .dp-page header small{display:inline;margin-left:12px}
  .sky .dp-page h2{display:inline;font-size:18px}
  .sky .dp-chart{padding:2px 5px}
  .sky .dp-pages [data-do^="district."] .sky-i:first-child{display:none}
  .sky .dp-pages strong{font-size:15px}
  .sky .dp-chart p,.sky .dp-island button svg{display:none}
  .sky .dp-pages section,.sky .dp-pages section+section{padding-top:0}
  .sky .dp-grid button{padding:3px;font-size:13px;min-height:44px}
}
.sky .dp-game{position:absolute;top:calc(var(--t) + 52px);left:50%;transform:translateX(-50%);background:#143440da;max-width:calc(100% - var(--l) - var(--r));width:max-content;padding:6px 13px;border-radius:16px;text-align:center}
.sky .dp-game span{display:block;font:500 14px/1.4 var(--sans);font-variant-numeric:tabular-nums}
.sky .dp-keys{position:absolute;inset-inline:var(--l) var(--r);bottom:calc(var(--b) + 8px);display:flex;gap:clamp(5px,2vw,14px);justify-content:center}
.sky .dp-keys button{background:#f7d58d;color:#203849;min-width:clamp(44px,13vw,56px);min-height:48px;font:700 17px/1 var(--sans);border:2px solid #3c443c;box-shadow:0 2px 5px #142c3288;touch-action:none}
.sky .dp-keys button.hot,.sky .dp-keys button[aria-pressed=true]{background:#9df5d0;box-shadow:0 0 14px #ffe294,inset 0 0 0 3px #247467}
.sky .dp-keys button[data-do=jump]{margin-left:auto}
.sky .dp-game progress{display:block;width:100%;height:6px;accent-color:#ffc571}
.sky .dp-game:empty{display:none}
.sky.dp-active :is(.sky-act,.sky-tb,.sky-hint,.sky-place,.sky-wish,.sky-bag,.sky-mark){display:none!important}
.sky.dp-active:has(.dp-keys button) .sky-say{bottom:calc(var(--b) + 77px)}
.sky:has(.dp) .sky-bag{top:calc(var(--t) + 54px)}
.sky:has(.dp) .sky-wish{max-width:calc(100% - 248px)}
@media(max-width:540px){
  .sky .dp-top{gap:4px;justify-content:flex-start}
  .sky .dp-top button{font-size:14px;padding:7px 10px}
  .sky:has(.dp) .sky-wish{top:calc(var(--t) + 60px);max-width:75%}
  .sky:has(.dp) .sky-bag{top:calc(var(--t) + 106px)}
}
@media(max-height:440px) and (min-width:540px){
  .sky .dp-top{justify-content:flex-start}
  .sky .dp-top button{padding:6px 10px;font-size:14px}
  .sky .dp-game{top:var(--t);left:auto;right:calc(var(--r) + 80px);transform:none;max-width:calc(100% - var(--l) - var(--r) - 302px)}
}
`;
  document.head.append(css);hud.className='dp';
  hud.innerHTML='<div class="dp-top"></div><div class="dp-game"></div><div class="dp-keys"></div><div class="dp-panel" hidden><div class="dp-page" role="dialog" aria-modal="true" aria-label="Disney Park"></div></div>';
  X.root.append(hud);
  const [bar,game,keysBar,panel]=hud.children,page=panel.firstChild;
  const button=(key,value)=>'<button type="button" data-do="'+key+'">'+value+'</button>';
  const stamped=id=>X.save.told('park.'+id);
  const on=()=>stamped('passport');
  const count=()=>gates.filter(g=>stamped(g.id)).length;
  const district=i=>t(...districts[i]),mark=i=>icon(['lantern','crystal','mist','grow','ring','bell'][i]);
  const hue=i=>'--hue:#'+districts[i][4].toString(16).padStart(6,'0');
  // A diagram, not a second set of world coordinates. All jumps use the live gates and jetty.
  const chart=`<svg viewBox="0 0 360 260" preserveAspectRatio="none" aria-hidden="true">
    <g fill="none" stroke="#f6ffef" stroke-width="2" stroke-linecap="round" opacity=".8"><path d="M12 19h26m-8 7h15m262-8h32m-10 6h19M24 220h32m-14 6h21m235-6h36m-26 7h13"/></g>
    <path d="M44 195Q-4 174 22 107Q27 36 96 24Q162-6 233 16Q300 18 326 74Q370 150 316 184Q288 229 218 236Q107 266 44 195Z" fill="#a3c986" stroke="#f8eab9" stroke-width="6"/>
    <path d="M53 90Q115 5 192 27T323 121Q322 187 222 221T47 168Z" fill="#c6d995"/>
    <path d="M98 31Q39 80 110 98T62 154Q109 137 140 116T108 81T98 31Z" fill="#80cfc9"/>
    <g fill="#e1a4a0"><circle cx="219" cy="50" r="13"/><circle cx="237" cy="41" r="11"/><circle cx="239" cy="73" r="9"/><circle cx="299" cy="95" r="12"/><circle cx="272" cy="86" r="9"/></g>
    <g fill="#428f70"><circle cx="88" cy="114" r="10"/><circle cx="73" cy="111" r="6"/><circle cx="147" cy="70" r="8"/><circle cx="135" cy="58" r="10"/><circle cx="208" cy="169" r="8"/><circle cx="220" cy="177" r="10"/><circle cx="125" cy="188" r="8"/><circle cx="134" cy="176" r="10"/></g>
    <g fill="none" stroke-linecap="round"><ellipse cx="180" cy="124" rx="145" ry="104" stroke="#827251" stroke-width="3"/><ellipse cx="180" cy="124" rx="145" ry="104" stroke="#ffedc5" stroke-dasharray="2 5" stroke-width="2"/>
      <path d="M180 248V112L94 36M180 112L268 36M73 169L180 112L287 169" stroke="#ffeeae" stroke-width="8"/>
      <path d="M180 248V112L94 36M180 112L268 36M73 169L180 112L287 169" stroke="#d59f58" stroke-width="2" stroke-dasharray="2 6"/>
    </g></svg>`;
  const here=()=>Math.max(0,X.C?.areas?.indexOf(X.C.areaAt(X.me.x,X.me.z))??0);
  const pin=(i,current)=>{
    const [x,z]=[[50,87.5],[25,62.5],[26,12.5],[74,12.5],[75,62.5],[50,37.5]][i];
    return '<button type="button" data-do="area.'+i+'" style="'+hue(i)+';--x:'+x+'%;--z:'+z+'%"'+(i===current?' aria-current="location"':'')+'>'+mark(i)+district(i)+'</button>';
  };
  function ride(g){
    const type=g.id==='cinder'?t('Fast','刺激'):g.id==='glow'?t('Gentle','舒缓'):
      g.kind==='walk'?t('Walk','步行'):g.kind==='show'?t('Show','演出'):g.kind==='train'?t('Train','列车'):
      g.kind==='boat'?t('Boat','游船'):!g.seconds||['steer','dash'].includes(g.kind)?t('Game','游戏'):t('Ride','乘坐');
    return button('to.'+g.id,'<span>'+(stamped(g.id)?'✓ ':'')+name(g)+'</span><small>'+type+(g.seconds?' · '+g.seconds+t(' s',' 秒'):'')+'</small>');
  }
  function section(i){
    const picks=i===5?ride(finale)+button('quiet',t('Quiet replay','静音回放')):gates.filter(g=>g.d===i).map(ride).join('');
    return '<section style="'+hue(i)+'">'+button('district.'+i,mark(i)+'<strong>'+district(i)+'</strong><span>'+t('Go here','前往')+'</span>'+icon('next'))+
      '<div class="dp-grid">'+picks+'</div></section>';
  }
  function pass(){
    const n=count();
    return (on()?button('pin',n+'/30 · '+(n?t('Star pin','星徽章')+(actions.pinned?' ✓':''):t('Park pass','护照'))):button('passport',t('Start my park pass','启用护照')))+
      '<p>'+t('Use the book to take a photo at the square, the river and the orchard.','通过图鉴在广场、河边和果园拍照。')+' '+['chime','glow','wing'].filter(id=>stamped('photo.'+id)).length+'/3</p>';
  }
  function menu(){
    if(!panel.hidden||X.travel?.()?.menuOpen||X.travel?.()?.busy)return;
    const i=here(),order=[i,...districts.map((_,j)=>j).filter(j=>j!==i)];
    X.input?.surface('modal');
    page.innerHTML='<header><button type="button" data-do="back" aria-label="'+t('Back to the map','返回地图')+'">'+icon('map')+'</button>'+
      '<div><h2>'+t('Park map','乐园地图')+'</h2><small>'+t('You are in ','当前位置 · ')+district(i)+'</small></div>'+
      '<button type="button" data-do="close" aria-label="'+t('Close','关闭')+'">'+icon('close')+'</button></header>'+
      '<div class="dp-body"><div class="dp-chart"><p>'+t('Choose an area and travel straight to a ride.','选择区域，直达游乐项目。')+'</p>'+
      '<div class="dp-island">'+chart+[2,3,5,1,4,0].map(j=>pin(j,i)).join('')+'</div></div>'+
      '<div class="dp-pages">'+order.map(section).join('')+'<aside>'+pass()+'</aside></div></div>'+
      '<footer>'+button('to.home',icon('glide')+t('Ferry','渡口'))+button('pass',icon('book')+(on()?count()+'/30':t('Park pass','护照')))+
      button('motion',icon('camera')+t('Calm camera','平稳视角'))+'</footer>';
    page.querySelector('[data-do=motion]').setAttribute('aria-pressed',String(actions.calm));
    panel.hidden=false;bar.hidden=true;
    const body=page.querySelector('.dp-body'),back=page.querySelector('[data-do=back]');
    body.addEventListener('scroll',()=>{
      const down=body.scrollTop>30;
      if(down!==back.classList.contains('back')){back.classList.toggle('back',down);back.innerHTML=icon(down?'back':'map');}
    });
    page.querySelector('[data-do=close]').focus({preventScroll:true});
  }
  function browse(target){
    const body=page.querySelector('.dp-body');
    if(!target){body.scrollTop=0;page.querySelector('[aria-current]').focus({preventScroll:true});return;}
    target.focus({preventScroll:true});
    body.scrollTop+=target.getBoundingClientRect().top-body.getBoundingClientRect().top-6;
  }
  function shortcut(e){
    if(!panel.hidden&&e.key==='Escape'){
      e.preventDefault();e.stopPropagation();
      if(page.querySelector('.dp-body').scrollTop>30)return browse();
      close();bar.firstChild?.focus();return;
    }
    if(e.code!=='KeyM'||e.repeat||e.defaultPrevented||e.metaKey||e.altKey||e.ctrlKey||e.shiftKey||
       e.target?.isContentEditable||e.target?.closest?.('input,textarea,select')||!bar.querySelector('[data-do=menu]')||!hud.getClientRects().length)return;
    if(panel.hidden&&X.root.querySelector('.sky-map'))return;
    e.preventDefault();
    if(panel.hidden)menu();else close();
  }
  window.addEventListener('keydown',shortcut);
  function close(){
    if(panel.hidden)return;
    // Release focus before hiding. Otherwise a just-closed dialog button
    // can swallow the next boarding key until the browser paints again.
    const focused=panel.ownerDocument.activeElement;
    if(panel.contains(focused))focused.blur();
    panel.hidden=true;bar.hidden=false;X.input?.surface();
  }
  panel.addEventListener('keydown',e=>{
    if(e.key!=='Tab')return;
    const all=page.querySelectorAll('button'),first=all[0],last=all[all.length-1];
    if(e.target===(e.shiftKey?first:last)){e.preventDefault();(e.shiftKey?last:first).focus();}
  });
  function barFor(g){
    bar.innerHTML=!g?button('menu',icon('map')+t('Park map','乐园地图')+'<kbd aria-hidden="true">M</kbd>'):
      (rolling(g)&&!actions.calm?button('cam',t('Camera','视角')):'')+button('exit',t('Leave','退出'))+(g.seconds?button('skip',t('Skip','跳过')):'');
    game.innerHTML='';keysBar.innerHTML='';delete keysBar.dataset.marker;
    X.root.classList.toggle('dp-active',!!g);
    const steer=g&&['steer','spin','dash'].includes(g.kind)&&g.id!=='bloom';
    X.input?.surface(!g?null:steer?'steer':rolling(g)?'look':'buttons');
    if(!g)return;
    const nums=n=>Array.from({length:n},(_,i)=>button('hit.'+(i+1),i+1)).join('');
    let keys='';
    if(/^\d/.test(g.kind))keys=nums(5);
    if(g.kind==='lens'||g.kind==='aim')keys=nums(g.kind==='lens'?3:5);
    if(g.kind==='pan')keys=button('hit.1',t('Sieve','淘洗'));
    if(steer)keys=button('left','◀')+button('right','▶');
    if(g.kind==='dash')keys+=button('jump',t('Jump','跳跃'));
    game.innerHTML='<span></span>'+(g.seconds?'<progress aria-label="'+name(g)+'" max="'+g.seconds+'"></progress>':'');
    keysBar.innerHTML=keys;
    for(const el of keysBar.children){
      const k=el.dataset.do;
      if(k==='left'||k==='right'){
        el.setAttribute('aria-label',k==='left'?t('Left','向左'):t('Right','向右'));
        el.setAttribute('aria-pressed','false');
      }
    }
  }
  barFor(null);
  function paint(r,info,highlight){
    if(!r)return;
    const label=name(r.g)+' · '+info;
    if(game.firstChild.textContent!==label)game.firstChild.textContent=label;
    if(r.g.seconds)game.children[1].value=r.elapsed;
    if(keysBar.dataset.marker===highlight+'/'+r.want)return;
    keysBar.dataset.marker=highlight+'/'+r.want;
    for(const el of keysBar.children){
      const k=el.dataset.do;
      el.classList.toggle('hot',k==='hit.'+highlight);
      if(k==='left'||k==='right')el.setAttribute('aria-pressed',String(r.want===(k==='left'?-1:1)));
    }
  }
  hud.addEventListener('pointerdown',e=>{
    e.stopPropagation();
    if(e.target.dataset.do==='jump'&&e.button===0)actions.jump();
  });
  hud.addEventListener('click',e=>{
    e.stopPropagation();
    if(e.target===panel)return close();
    const b=e.target.closest('button');if(!b)return;
    if(!panel.contains(b))b.blur();
    const [key,id]=b.dataset.do.split('.');
    if(key==='menu')return menu();
    if(key==='back')return browse();
    if(key==='area')return browse(page.querySelector('[data-do="district.'+id+'"]'));
    if(key==='pass')return browse(page.querySelector('aside button'));
    if(key==='motion'){actions.calm=!actions.calm;b.setAttribute('aria-pressed',String(actions.calm));return;}
    if(key==='passport'||key==='pin'){
      if(key==='passport')X.save.tell('park.passport');else if(count())actions.pinned=!actions.pinned;
      page.querySelector('aside').innerHTML=pass();
      page.querySelector('[data-do=pass]').innerHTML=icon('book')+count()+'/30';
      return browse(page.querySelector('aside button'));
    }
    close();
    if(key==='district'||key==='to'||key==='quiet'){
      actions.arrive?.();
      if(id==='home'){
        const j=X.C.jetty;
        // Land and pier overlap here, inside boarding range even if the ferry is still loading.
        return X.hop({x:j.x+Math.sin(j.yaw)*1.4,y:j.y,z:j.z+Math.cos(j.yaw)*1.4,yaw:j.yaw,quick:true});
      }
      const area=key==='district',g=area?X.C.areas[+id]:byId[id]||finale;
      X.hop({x:g.x,y:0,z:g.z+(area?0:1.55),yaw:Math.PI,quick:true});
      if(key==='quiet')actions.enter(finale,true);
    }else if(key==='cam')actions.turn();
    else if(key==='exit'||key==='skip')actions.leave(key==='skip',true);
    else if(key==='jump'&&e.detail===0)actions.jump();
    else if(key==='hit')actions.hit(+id);
    else if(key==='left'||key==='right')actions.steer(key==='left'?-1:1);
  });
  const photo=e=>{
    if(!on()||!e.target.closest?.('[data-p=take]'))return;
    for(const g of [finale,byId.glow,byId.wing])if(dist(X.me,g)<34)X.save.tell('park.photo.'+g.id);
  };
  X.root.addEventListener('click',photo,true);
  return {barFor,paint,on,t,name,close,get open(){return !panel.hidden;},dispose(){window.removeEventListener('keydown',shortcut);X.input?.surface();X.root.classList.remove('dp-active');X.root.removeEventListener('click',photo,true);hud.remove();css.remove();}};
}
