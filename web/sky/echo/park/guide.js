import {gates,byId,finale,districts,dist} from '../../places/park.js';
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
.sky .dp-panel{position:absolute;inset:0;background:#0d234455;display:grid;place-items:center;pointer-events:auto;padding:var(--t) var(--r) var(--b) var(--l)}
.sky .dp-page{background:var(--paper);color:#24383b;width:min(482px,100%);max-height:min(88dvh,calc(100dvh - var(--t) - var(--b)));overflow:auto;touch-action:pan-y;overscroll-behavior:contain;border-radius:23px;padding:0 20px 20px;box-shadow:0 10px 40px #173a5144;border:2px solid #f3d9a1;scroll-padding-top:72px}
.sky .dp-page header{display:flex;justify-content:space-between;align-items:center;background:var(--paper);position:sticky;top:0;padding:7px 0;border-bottom:1px solid #d5bd8d;z-index:1}
.sky .dp-page h2{margin:0;font:500 26px/1.2 var(--serif)}
.sky .dp-page h3{margin:18px 0 6px;color:#946025;font:600 19px/1.2 var(--serif)}
.sky .dp-page button{font:500 14px/1.32 var(--sans);color:white;background:#2c6e66;margin:3px 4px 3px 0;padding:8px 11px;white-space:normal;max-width:calc(100% - 4px)}
.sky .dp-page button[data-do^="to"]{color:#24383b;background:#f4ead3;border:1px solid #dbcfb3;box-shadow:none}
.sky .dp-page button[data-do^="to"]:hover{background:#efcf90}
.sky .dp-page small{font:500 13px/1.38 var(--sans);display:block;margin:10px 0}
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
  .sky .dp-page{padding:0 12px 12px}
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
  function menu(){
    if(panel.hidden){X.input?.surface('modal');page.scrollTop=0;}
    const to=g=>button('to.'+g.id,(stamped(g.id)?'✓ ':'')+name(g));
    page.innerHTML='<header><h2>Disney Park</h2>'+button('close',t('Sluit','关闭'))+'</header>'+
      '<small>'+t('Kies een halte om er meteen heen te gaan. Of sluit de kaart en wandel vrij.','选择一站即可前往。也可以关闭地图自由漫步。')+'</small>'+
      button('to.glow',t('Rustig · Glowriver','舒缓 · 流萤河'))+button('to.cinder',t('Snel · Cinder Run','刺激 · 炭火飞车'))+button('to.home',t('Veerboot','渡口'))+
      '<h3>'+t('Skybell Plaza','天铃广场')+'</h3>'+to(finale)+button('quiet',t('Stille herhaling','静音回放'))+button('motion',t('Rustige camera','平稳视角')+' '+(actions.calm?'✓':'○'))+
      '<small>'+t('Maak via het boek een foto bij het plein, de rivier en de boomgaard.','通过图鉴在广场、河边和果园拍照。')+' '+['chime','glow','wing'].filter(id=>stamped('photo.'+id)).length+'/3</small>'+
      (on()?button('pin',count()+'/30 · '+(count()?t('Sterspeld','星徽章')+(actions.pinned?' ✓':''):t('Parkpas','护照'))):button('passport',t('Begin mijn parkpas','启用护照')))+
      districts.slice(0,5).map(([nl,cn],i)=>'<h3>'+t(nl,cn)+'</h3>'+gates.filter(g=>g.d===i).map(to).join('')).join('');
    panel.hidden=false;
    page.querySelector('[data-do=close]').focus({preventScroll:true});
  }
  function close(){
    if(panel.hidden)return;
    // Release focus before hiding. Otherwise a just-closed dialog button
    // can swallow the next boarding key until the browser paints again.
    const focused=panel.ownerDocument.activeElement;
    if(panel.contains(focused))focused.blur();
    panel.hidden=true;X.input?.surface();
  }
  panel.addEventListener('keydown',e=>{
    if(e.key==='Escape'){e.preventDefault();e.stopPropagation();close();bar.firstChild?.focus();return;}
    if(e.key!=='Tab')return;
    const all=page.querySelectorAll('button'),first=all[0],last=all[all.length-1];
    if(e.target===(e.shiftKey?first:last)){e.preventDefault();(e.shiftKey?last:first).focus();}
  });
  function barFor(g){
    bar.innerHTML=!g?button('menu',t('Parkkaart','乐园地图')):
      (rolling(g)&&!actions.calm?button('cam',t('Camera','视角')):'')+button('exit',t('Stop','退出'))+(g.seconds?button('skip',t('Einde','跳过')):'');
    game.innerHTML='';keysBar.innerHTML='';delete keysBar.dataset.marker;
    X.root.classList.toggle('dp-active',!!g);
    const steer=g&&['steer','spin','dash'].includes(g.kind)&&g.id!=='bloom';
    X.input?.surface(!g?null:steer?'steer':rolling(g)?'look':'buttons');
    if(!g)return;
    const nums=n=>Array.from({length:n},(_,i)=>button('hit.'+(i+1),i+1)).join('');
    let keys='';
    if(/^\d/.test(g.kind))keys=nums(5);
    if(g.kind==='lens'||g.kind==='aim')keys=nums(g.kind==='lens'?3:5);
    if(g.kind==='pan')keys=button('hit.1',t('Zeef','淘洗'));
    if(steer)keys=button('left','◀')+button('right','▶');
    if(g.kind==='dash')keys+=button('jump',t('Spring','跳跃'));
    game.innerHTML='<span></span>'+(g.seconds?'<progress aria-label="'+name(g)+'" max="'+g.seconds+'"></progress>':'');
    keysBar.innerHTML=keys;
    for(const el of keysBar.children){
      const k=el.dataset.do;
      if(k==='left'||k==='right'){
        el.setAttribute('aria-label',k==='left'?t('Links','向左'):t('Rechts','向右'));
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
    b.blur();const [key,id]=b.dataset.do.split('.');
    if(key==='menu')return menu();
    if(key==='passport'){X.save.tell('park.passport');return menu();}
    if(key==='motion'){actions.calm=!actions.calm;return menu();}
    if(key==='pin'){if(count())actions.pinned=!actions.pinned;return menu();}
    close();
    if(key==='to'||key==='quiet'){
      const g=id==='home'?X.C.start:byId[id]||finale;
      X.hop({x:g.x,y:0,z:g.z+(id==='home'?0:1.55),yaw:Math.PI,quick:true});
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
  return {barFor,paint,on,t,name,close,get open(){return !panel.hidden;},dispose(){X.input?.surface();X.root.classList.remove('dp-active');X.root.removeEventListener('click',photo,true);hud.remove();css.remove();}};
}
