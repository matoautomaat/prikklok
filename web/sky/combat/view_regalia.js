// The Tempest wears a crown of storm forks and two fans of folded light. The Sovereign
// and the unlocked suit share a helmet, halo and gorget in courier skeleton units.
import * as T from '../../vendor/three-0.188.0/three-wok.min.js';
import { forge, disposeMesh } from './view_gear.js';

const { sin, cos, PI, min, max } = Math, TAU = 2 * PI;
const black = 0x12122c, steel = 0x364164, edge = 0x8791b0, star = 0xf6ebff, violet = 0xb276ff, gold = 0xf8ce70;
const alloy = [steel, edge, steel, black, steel, black, steel, edge];
const sides = [-1, 1];

function fan(style, tint) {
  const { tri, gem, build } = forge(), fire = style === 'dive', silver = style === 'glide';
  const tone = fire ? 0xff6d1a : silver ? tint || 0x58dec6 : 0x295aab;
  const base = fire ? 0xb51b17 : silver ? new T.Color(tone).multiplyScalar(.21) : 0x102255;
  const tip = fire ? 0xffec6b : silver ? new T.Color(tone).lerp(new T.Color(star), .77) : 0x44e8ff;
  for (let i = 0; i < 8; i++) {
    // Fold each primary along its own spar. The long pair lifts clear of the head.
    const u = i / 7, k = Math.sqrt(u);
    const root = [.13 * (1 - u), .063 - u * .15, -.033 * i];
    const shaft = [.56 - .26 * k, .4 - .53 * k, -.06 - u * .34];
    const web = [shaft[0] - .21, shaft[1] - .098, shaft[2] - .041];
    const end = [1.50 - .92 * u, .71 - 1.26 * k, -.36 - .33 * u];
    const heel = [shaft[0] * .53 + end[0] * .47, end[1] * .47 + shaft[1] * .53 - .13, end[2] + .079];
    const ridge = [shaft[0] - .04, shaft[1] - .052, shaft[2] - .025];
    tri(root, shaft, ridge, tone);
    tri(root, ridge, web, base);
    tri(shaft, end, ridge, i % 2 ? tip : tone);
    tri(ridge, end, heel, i % 2 ? tone : base);
    tri(heel, web, ridge, base);
    tri(heel, end, [heel[0] - .054, heel[1] + .026, heel[2]], tip);
    tri(root, shaft, [shaft[0] - .017, shaft[1] - .027, shaft[2] + .014], tip);
    if (i % 2 === 0) gem(shaft[0], shaft[1], shaft[2], .036, .081, i ? tip : gold);
  }
  return build('combat-pinions');
}
function crown() {
  const { loft, gem, build } = forge();
  for (const s of sides) {
    loft([[.02,.04,.05,s*.073,.06],[.135,.059,.074,s*.112,.026],[.208,.028,.02,s*.235,-.053],[.324,0,0,s*.29,-.21]], [gold,steel,0x55ccff], 9);
    loft([[.116,.038,.02,s*.16],[.27,.021,.022,s*.173,-.031],[.343,0,0,s*.21,-.073]], [0x8efeff,0x2269ae]);
    gem(.221*s,.023,-.026,.022,.09,0x82eaff);
  }
  gem(0,.142,.118,.053,.149,gold); gem(0,.156,.159,.033,.081,0x54f7ff);
  return build('combat-storm-prongs');
}

function visor() {
  const { loft, tri, gem, build } = forge();
  loft([[-.034,0,.03,0,.093],[.063,.163,.182],[.163,.183,.199],[.291,.159,.16],[.37,.091,.087],[.41,0,0]], alloy, 8);
  loft([[.11,.184,.205],[.197,.191,.209],[.209,.181,.199]], black, 8);
  for (const s of sides) {
    const x = .134 * s;
    tri([0,.146,.215],[x,.191,.15],[x,.142,.156],violet);
    tri([0,.146,.218],[x,.169,.16],[x,.142,.166],star);
    loft([[.147,.039,.037,.14*s],[.25,.069,.083,.192*s,-.023],[.46,0,0,.232*s,-.106]],alloy,8);
    loft([[.044,.01,.024,.166*s],[.128,.054,.04,.178*s],[.197,.04,.04,.181*s]], [edge,black]);
    gem(.188*s,.101,.034,.021,.079,violet);
    tri([0,.209,.204],[x,.24,.155],[0,.28,.181],s===1?edge:steel);
  }
  gem(0,.24,.191,.033,.128,gold); gem(0,.253,.215,.022,.066,violet);
  return build('combat-helm');
}
function plates() {
  const { loft, tri, gem, build } = forge();
  loft([[-.32,.132,.125],[-.15,.161,.132],[-.019,.238,.169],[.093,.218,.14],[.149,.099,.098]],alloy,8);
  for (let i=0;i<3;i++) {
    const v=-.221 + .093*i, w=.174+i*.021;
    loft([[v-.06,w*.78,.131],[v,w,.152],[v+.065,w,.14]], [steel,black,steel,edge],8);
    for(const s of sides) tri([0,v-.043,.15],[s*w*.86,v+.061,.088],[s*w*.64,v+.079,.121],i===2?gold:violet);
  }
  for(const s of sides) {
    loft([[.006,.076,.098,s*.175],[.094,.139,.128,s*.218],[.204,0,0,s*.284,-.055]],alloy,8);
    gem(.238*s,.089,.119,.021,.062,violet);
  }
  gem(0,.033,.168,.046,.09,black); gem(0,.033,.202,.028,.062,violet);
  // Off-centre floating mantle, separate folds trailing the left pauldron.
  for(let i=0;i<4;i++) {
    const x=.091*i-.019;
    const a=[x,.13,-.127], b=[x+.109,.099,-.117], z=-.265-.044*i;
    const c=[x+.07,-.73+.116*i,z], d=[x+.22,-.66+.115*i,z-.061];
    tri(a,b,c,steel); tri(b,c,d,black); tri(a,c,[x+.032,.096,-.128],violet);
    tri(d,c,[c[0]+.012,c[1]+.051,z-.022],i===0?gold:violet);
  }
  return build('combat-mantle');
}
function halo() {
  const { tri, gem, build } = forge();
  const point = (a,r,z=0)=>[sin(a)*r,cos(a)*r,z];
  for(let i=0;i<16;i++){
    const t=i*PI/8;
    for(const [r,w,col,z] of [[.42,.056,steel,0],[.407,.012,violet,.003],[.369,.012,edge,.001]]){
      const a=point(t,r,z),b=point(t+.312,r,z),c=point(t+.312,r-w,z),d=point(t,r-w,z);
      tri(a,b,c,col);tri(a,c,d,col);
    }
    const p=point(t+.16,.427);gem(p[0],p[1],.008,i%4?.013:.027,i%4?.019:.05,i%4?violet:gold);
  }
  return build('combat-halo');
}
function limb(lower, arm) {
  const { loft, gem, build } = forge();
  const end = arm ? -.211 : -.372, w = arm ? .074 : .099;
  loft([[.018,0],[0,w],[-.08,w],[end+.02,w*.65],[end,.045],[end,0]],alloy,8);
  loft([[end+.048,w*.75],[end+.064,w*.79]],violet);
  if(lower){
    if(arm){
      gem(0,end-.03,0,.057,.091,steel);
      for(let i=0;i<4;i++)gem(.024*(i-1.5),end-.085,.017,.016,.046,edge);
    }else{
      loft([[end-.062,.071,.135,0,.045],[end+.01,.066,.136,0,.044],[end+.071,.068,.071]],alloy,8);
    }
  }
  return build(arm?'combat-bracer':'combat-sabatons');
}
function iron() {
  const body=plates(), head=visor(), wheel=halo(), limbs=[];
  for(const s of sides)for(const arm of [true,false]){
    const up=limb(false,arm), fore=limb(true,arm);
    up.add(fore); fore.position.y=arm?-.21:-.37;
    limbs.push({s,arm,up,fore});
  }
  const meshes=[body,head,wheel,...limbs.flatMap(k=>[k.up,k.fore])];
  return {body,head,wheel,limbs,dispose:()=>meshes.forEach(disposeMesh)};
}

function suit(you) {
  const kit=iron(), {body,head,wheel,limbs}=kit;
  const attach=(m,base)=>{if(m.parent!==base)base.add(m);};
  const hide=(hide)=>{for(const m of [you.head,you.hair,you.body])m.visible=!hide&&!you.isFar;};
  function show(t) {
    const B=you.bones;
    hide(true);
    attach(body,B.chest);attach(head,B.head);attach(wheel,B.chest);
    wheel.position.set(0,.27,-.281);wheel.rotation.z=t*.49;
    for(const {s,arm,up,fore} of limbs) {
      const first=B[(arm?'upperarm_':'thigh_')+(s>0?'l':'r')],second=B[(arm?'forearm_':'shin_')+(s>0?'l':'r')];
      attach(up,first); attach(fore,second);
      up.rotation.z=fore.rotation.z=arm?s*.699:0;fore.position.set(0,0,0);
    }
  }
  return {show,dispose(){hide(false);kit.dispose();}};
}
function rival(scene) {
  const kit=iron(),{body,head,wheel,limbs}=kit;
  const g=new T.Group(); scene.add(g);
  g.add(body,head,wheel);
  body.position.y=1.06;head.position.y=1.248;wheel.position.set(0,1.34,-.324);
  for(const {s,arm,up} of limbs){g.add(up);up.position.set(s*(arm?.195:.091),arm?1.132:.826,0);}
  function show(e,t,B) {
    if(B)B.root.visible=false;
    const k=e.windup||0,broken=e.stun?1:0;
    g.position.set(e.x,e.y+.24+.082*sin(t*2.7),e.z);
    g.rotation.set(broken*.21,e.yaw,.029*sin(t*1.6),'YXZ');g.scale.setScalar(1.71*(e.hp?1:max(.01,B?.veil||0)));
    head.rotation.x=.09+.07*sin(t*3)-.19*k;
    wheel.rotation.z=t*.61+1.6*k;
    for(const {s,arm,up,fore} of limbs){
      up.rotation.z=s*(arm?.33+.31*k:.09);
      up.rotation.x=arm?(s===-1?-1.57*k:.75*k):-.16+s*.083;
      fore.rotation.x=arm?-.53-.54*k:.31;
      fore.rotation.y=s*k;
    }
  }
  return {show,dispose(){g.removeFromParent();kit.dispose();}};
}
function tempest(B) {
  const head=crown(),wings=sides.map(()=>fan('storm'));
  const anchor=(mesh,bone)=>{
    const {mesh:skin,form,move}=B.body;
    if(mesh.parent!==skin)skin.add(mesh);
    const i=form.rig.by[bone];
    if(i===undefined)return;
    mesh.position.fromArray(move.gp,i*3);mesh.quaternion.fromArray(move.gq,i*4);
  };
  function show(t,e) {
    if(!B.body)return;
    anchor(head,'head');
    head.scale.setScalar(B.veil);
    for(let i=0;i<2;i++) {
      const w=wings[i],s=sides[i];
      anchor(w,'chest');
      const raise=e.windup*(e.move==='beam'?1:.53);
      w.rotateY(s*(.55-.42*raise));w.rotateZ(s*(-.26+.54*raise+.13*sin(t*3.2)));
      w.scale.set(s,1,1).multiplyScalar((.91+.2*raise)*B.veil);
    }
  }
  return {show,dispose(){head.removeFromParent();[head,...wings].forEach(disposeMesh);}};
}

export function regalia(w,you,beast) {
  let boss, phase, mask, dragon, suitOn, wings, style;
  function show(F,t,stats) {
    if(you.bones && stats?.form) (suitOn ||= suit(you)).show(t);
    else if(suitOn){suitOn.dispose();suitOn=null;}
    const id=F?.primary?.boss, e=F?.primary;
    if(boss!==id) {
      if(boss==='raijin')w.look?.tint?.(null);
      mask?.dispose();dragon?.dispose();mask=dragon=phase=null;
      boss=id;
    }
    if(id==='raijin') {
      const B=beast(e);
      if(B) (dragon ||= tempest(B)).show(t,e);
      if(phase!==e.phase){phase=e.phase;w.look?.tint?.('storm',.14+.195*phase);}
    }
    if(id==='sovereign') (mask ||= rival(w.scene)).show(e,t,beast(e));
    const flight=F?.hero.flight, mode=!you.bones?null:flight==='dive'?'dive':flight==='glide'||stats?.wing?'glide':null;
    const tint = mode === 'glide' && stats?.wing ? stats.wingTint : null;
    const key = mode ? mode + (tint || '') : null;
    if (key !== style) {
      wings?.forEach(disposeMesh);
      wings = mode ? sides.map(() => fan(mode, tint)) : null;
      style = key;
    }
    if(wings)for(let i=0;i<2;i++){
      const m=wings[i],s=sides[i];
      if(m.parent!==you.bones.chest)you.bones.chest.add(m);
      m.position.set(s*.061,.048,-.184);
      m.rotation.set(0,s*(flight?.18:.79),s*(flight?.21*sin(t*7):-.78));
      m.scale.set(s,1,1).multiplyScalar(flight?.87:.42);
    }
  }
  return {show,dispose(){if(boss==='raijin')w.look?.tint?.(null);mask?.dispose();dragon?.dispose();suitOn?.dispose();wings?.forEach(disposeMesh);}};
}
