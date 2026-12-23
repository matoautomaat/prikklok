import {gates,byId,finale,districts,dist} from '../../places/park.js';
import {rolling} from '../../places/park_rides.js';

export function guide(X,actions){
  const zh=X.lang==='zh',t=(a,b)=>zh?b:a,name=g=>zh?g.zh:g.nl;
  const hud=document.createElement('div'),css=document.createElement('style');
  css.textContent=`
.sky .dp {position:absolute;inset:0;pointer-events:none;z-index:8;font:500 15px/1.3 var(--serif);color:var(--ivory)}
.sky:not([data-view=play]) .dp,.sky.is-quiet .dp,.sky .dp [hidden]{display:none}
.sky .dp button{pointer-events:auto;font:inherit;color:inherit;padding:9px 14px;min-height:40px;border-radius:22px;background:#1a3b46e6;border:1px solid #fff4d888;box-shadow:0 2px 6px #19344a22;white-space:nowrap}
.sky .dp button:active{transform:scale(.97)}
.sky .dp button:hover,.sky .dp button:focus-visible{background:#216e6d;color:#fff4cd}
.sky .dp-top{position:absolute;top:calc(var(--t) + 2px);left:50%;transform:translateX(-50%);display:flex;gap:6px;max-width:calc(100vw - 130px);flex-wrap:wrap;justify-content:center}
.sky .dp-top:has([data-do=menu]){left:var(--l);width:auto;transform:none}
.sky .dp-panel{position:absolute;inset:0;background:#0d234455;display:grid;place-items:center;pointer-events:auto}
.sky .dp-page{background:var(--paper);color:#24383b;width:min(482px,94%);max-height:88dvh;overflow:auto;touch-action:pan-y;overscroll-behavior:contain;border-radius:23px;padding:0 20px 20px;box-shadow:0 10px 40px #173a5144;border:2px solid #f3d9a1}
.sky .dp-page header{display:flex;justify-content:space-between;align-items:center;background:var(--paper);position:sticky;top:0;padding:13px 0 9px;border-bottom:1px solid #d5bd8d;z-index:1}
.sky .dp-page h2{margin:0;font:500 26px/1.2 var(--serif)}
.sky .dp-page h3{margin:18px 0 6px;color:#946025;font:600 19px/1.2 var(--serif)}
.sky .dp-page button{font:500 14px/1.32 var(--sans);color:white;background:#2c6e66;margin:3px 4px 3px 0;padding:8px 11px}
.sky .dp-page button[data-do^="to"]{color:#24383b;background:#f4ead3;border:1px solid #dbcfb3;box-shadow:none}
.sky .dp-page button[data-do^="to"]:hover{background:#efcf90}
.sky .dp-page small{font:500 13px/1.38 var(--sans);display:block;margin:10px 0}
.sky .dp-game{position:absolute;top:calc(var(--t) + 53px);left:50%;transform:translateX(-50%);background:#143440da;max-width:94%;width:max-content;padding:8px 15px;border-radius:16px;text-align:center;pointer-events:auto}
.sky .dp-game span{display:block;font:500 14px/1.4 var(--sans);font-variant-numeric:tabular-nums}
.sky .dp-game button{margin:5px 2px 0;background:#f7d58d;color:#203849;min-width:42px}
.sky .dp-game button.hot{background:#9df5d0;box-shadow:0 0 14px #ffe294}
.sky .dp-game progress{display:block;width:100%;height:6px;accent-color:#ffc571}
.sky .dp-game:empty{display:none}
@media(max-width:540px){.sky .dp-top{max-width:calc(100vw - 100px);gap:3px;width:300px}.sky .dp-top button{font-size:13px;padding:7px 10px}.sky .dp-game{font-size:14px}.sky .dp-page{padding:0 13px 13px}}
`;
  document.head.append(css);hud.className='dp';
  hud.innerHTML='<div class="dp-top"></div><div class="dp-game"></div><div class="dp-panel" hidden><div class="dp-page" role="dialog" aria-modal="true" aria-label="Disney Park"></div></div>';
  X.root.append(hud);
  const [bar,game,panel]=hud.children,page=panel.firstChild;
  const button=(key,value)=>'<button type="button" data-do="'+key+'">'+value+'</button>';
  const stamped=id=>X.save.told('park.'+id);
  const on=()=>stamped('passport');
  const count=()=>gates.filter(g=>stamped(g.id)).length;
  function menu(){
    const to=g=>button('to.'+g.id,(stamped(g.id)?'✓ ':'')+name(g));
    page.innerHTML='<header><h2>Disney Park</h2>'+button('close',t('Sluit','关闭'))+'</header>'+
      '<small>'+t('Kies een halte om er meteen heen te gaan. Of sluit de kaart en wandel vrij.','选择一站即可前往。也可以关闭地图自由漫步。')+'</small>'+
      button('to.glow',t('Rustig · Glowriver','舒缓 · 流萤河'))+button('to.cinder',t('Snel · Cinder Run','刺激 · 炭火飞车'))+button('to.home',t('Veerboot','渡口'))+
      '<h3>'+t('Skybell Plaza','天铃广场')+'</h3>'+to(finale)+button('quiet',t('Stille herhaling','静音回放'))+button('motion',t('Rustige camera','平稳视角')+' '+(actions.calm?'✓':'○'))+
      '<small>'+t('Maak via het boek een foto bij het plein, de rivier en de boomgaard.','通过图鉴在广场、河边和果园拍照。')+' '+['chime','glow','wing'].filter(id=>stamped('photo.'+id)).length+'/3</small>'+
      (on()?button('pin',count()+'/30 · '+(count()?t('Sterspeld','星徽章')+(actions.pinned?' ✓':''):t('Parkpas','护照'))):button('passport',t('Begin mijn parkpas','启用护照')))+
      districts.slice(0,5).map(([nl,cn],i)=>'<h3>'+t(nl,cn)+'</h3>'+gates.filter(g=>g.d===i).map(to).join('')).join('');
    panel.hidden=false;
  }
  function close(){panel.hidden=true;}
  function barFor(g){
    bar.innerHTML=!g?button('menu',t('Parkkaart','乐园地图')):
      (rolling(g)&&!actions.calm?button('cam',t('Camera','视角')):'')+button('exit',t('Stop','退出'))+(g.seconds?button('skip',t('Einde','跳过')):'');
    game.innerHTML='';
    if(!g)return;
    const nums=n=>Array.from({length:n},(_,i)=>button('hit.'+(i+1),i+1)).join('');
    let keys='';
    if(/^\d/.test(g.kind))keys=nums(5);
    if(g.kind==='lens'||g.kind==='aim')keys=nums(g.kind==='lens'?3:5);
    if(g.kind==='pan')keys=button('hit.1',t('Zeef','淘洗'));
    if(['steer','spin','dash'].includes(g.kind)&&g.id!=='bloom')keys=button('left','◀')+button('right','▶');
    if(g.kind==='dash')keys+=button('jump',t('Spring','跳跃'));
    game.innerHTML='<span></span>'+(g.seconds?'<progress max="'+g.seconds+'"></progress>':'')+keys;
  }
  barFor(null);
  function paint(r,info,highlight){
    if(!r)return;
    const label=name(r.g)+' · '+info;
    if(game.firstChild.textContent!==label)game.firstChild.textContent=label;
    if(r.g.seconds)game.children[1].value=r.elapsed;
    for(const el of game.querySelectorAll('button'))el.classList.toggle('hot',el.dataset.do==='hit.'+highlight);
  }
  hud.addEventListener('pointerdown',e=>e.stopPropagation());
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
    else if(key==='jump')actions.jump();
    else if(key==='hit')actions.hit(+id);
    else if(key==='left'||key==='right')actions.steer(key==='left'?-1:1);
  });
  const photo=e=>{
    if(!on()||!e.target.closest?.('[data-p=take]'))return;
    for(const g of [finale,byId.glow,byId.wing])if(dist(X.me,g)<34)X.save.tell('park.photo.'+g.id);
  };
  X.root.addEventListener('click',photo,true);
  return {barFor,paint,on,t,name,close,get open(){return !panel.hidden;},dispose(){X.root.removeEventListener('click',photo,true);hud.remove();css.remove();}};
}
