// Exercise the real creature animation, including both growth stages and
// the skinned mesh. The root alone cannot tell us where the paws landed.
import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import * as T from '../../web/vendor/three-0.188.0/three-wok.min.js';
import {createBeasts} from '../../web/sky/echo/beasts.js';
import {SPECIES} from '../../web/sky/echo/rules/species.js';
import {byId} from '../../web/sky/places/park.js';
import {seat} from '../../web/sky/places/park_rides.js';
import {rows,seatFrame} from '../../web/sky/echo/park/seats.js';
import {companions} from '../../web/sky/echo/park/companions.js';

globalThis.fetch=async url=>{
  try{return new Response(readFileSync(new URL(url)));}
  catch{return new Response(null,{status:404});}
};
globalThis.createImageBitmap=async()=>({width:512,height:512,close(){}});
const look={U:{},Q:{},toon:()=>new T.MeshToonMaterial()};
const from={x:1,y:0,z:0},to={x:14,y:1,z:90};
function party(members,id='forge',kit){
  const g=byId[id],r={g,from,seat:seat(g,0),elapsed:0};
  const pack={quiet:true,at:i=>members[i],calm(on){this.quiet=on;}};
  const pets=companions({pack:()=>pack,store:{state:{team:{walk:members.map((_,i)=>i)}}}},kit);
  pets.board(r);
  function tick(beasts,t){
    r.elapsed=t;r.seat=seat(g,t);pets.pose(r);
    beasts.update(1/30,t);
  }
  return {r,pack,pets,tick};
}
function local(r,p){
  return p.clone().sub(r.seat).applyQuaternion(seatFrame(r.seat,new T.Quaternion()).invert());
}
function silhouette(b,r){
  const {mesh,frame}=b.body,box=new T.Box3(),centre=local(r,b.root.position).sub(rows(r.g)[0]);
  const {position,skinWeight,skinIndex}=mesh.geometry.attributes;
  const p=new T.Vector3(),v=new T.Vector3(),m=new T.Matrix4();
  for(let i=0;i<position.count;i++){
    p.set(0,0,0);
    for(let k=0;k<4;k++){
      const weight=skinWeight.getComponent(i,k);
      if(!weight)continue;
      m.fromArray(frame.boneMatrices,skinIndex.getComponent(i,k)*16);
      p.addScaledVector(v.fromBufferAttribute(position,i).applyMatrix4(m),weight);
    }
    box.expandByPoint(p.applyMatrix4(mesh.matrix).multiplyScalar(b.size).add(centre));
  }
  return box;
}

test('young and adult companions stay seated through climbs and turns, then walk away at their old size',async()=>{
  const beasts=await createBeasts(look),scene=new T.Scene();
  for(const {id} of SPECIES){
    await beasts.load(id);
    for(const stage of [0,1]){
      const b=beasts.make(id,stage),name=id+' '+stage;
      scene.add(b.root);b.place(0,0,0).walk(2).scale(.95);
      const old=b.size,{r,pets,tick}=party([b]);
      for(let j=0;j<90;j++){
        tick(beasts,j<54?j/30:j/30+8);
        if(j!==52&&j!==88)continue;
        assert.equal(b.what,'sit',name);assert(b.hold,name);
        assert.equal(b.speed,0,name);assert.equal(b.body.move.v,0,name);
        assert(b.root.quaternion.angleTo(seatFrame(r.seat,new T.Quaternion()))<1e-5,name);
        const {min,max}=silhouette(b,r);
        assert(Math.abs(min.y)<.085,name+' seat contact '+min.y);
        assert(min.x>-.46&&max.x<.46&&max.y<1.17,name+' cushion width and headroom');
      }
      pets.release(to);
      assert.equal(b.hold,false);assert.equal(b.size,old);assert.equal(b.root.position.y,to.y);
      assert.equal(b.root.rotation.x,0);assert.equal(b.root.rotation.z,0);
      assert.equal(b.root.userData.first,undefined);
      beasts.free(b);
    }
  }
  beasts.dispose();
});

test('a pair and a trio share a booster and clear it on early exit',async()=>{
  const beasts=await createBeasts(look),scene=new T.Scene();
  await beasts.load('bambas');
  const members=[0,1,0].map(stage=>beasts.make('bambas',stage));
  for(const b of members)scene.add(b.root);
  const pad=new T.Group();
  for(const n of [2,3]){
    const {r,pets,tick}=party(members.slice(0,n),'cups',{model:()=>pad});
    for(let j=0;j<60;j++)tick(beasts,j/30);
    assert(pad.visible);
    const at=local(r,pad.position),row=rows(r.g)[0],taken=[];
    for(const b of members.slice(0,n)){
      const p=local(r,b.root.position);
      assert(Math.abs(at.x-p.x)<.22&&p.y>row.y+.18);
      assert(taken.every(q=>q.distanceTo(p)>.23));taken.push(p);
    }
    pets.release(to);
    assert(!pad.visible);
    for(const b of members)assert.equal(b.size,b.tall);
  }
  beasts.dispose();
});

test('a companion still loading at the gate can join without flying across the map',async()=>{
  const beasts=await createBeasts(look),members=[null];
  const {r,pets,pack,tick}=party(members,'bell');
  assert(!pack.quiet);
  await beasts.load('lumi');
  const b=members[0]=beasts.make('lumi');
  new T.Scene().add(b.root);
  tick(beasts,4);
  assert(pack.quiet);assert.equal(b.veil,0);assert(local(r,b.root.position).length()<2);
  tick(beasts,4.6);assert.equal(b.veil,1);
  pets.release(to);
  assert.equal(b.what,'');assert.equal(b.size,b.tall);
  beasts.dispose();
});

test('Parcel Dash keeps companions running alongside the player through the jump',async()=>{
  const beasts=await createBeasts(look);
  await beasts.load('vonkel');
  const b=beasts.make('vonkel'),{r,pets}=party([b],'parcel');
  new T.Scene().add(b.root);
  for(let i=0;i<36;i++){
    r.elapsed=2+i/30;
    r.seat={x:2,y:7.5+1.6*Math.sin(Math.PI*i/35),z:10-i*.1,f:[0,0,-1],u:[0,1,0]};
    pets.pose(r);beasts.update(1/30,r.elapsed);
    const p=local(r,b.root.position);
    assert(Math.abs(p.y)<.001&&p.x>.8&&p.z<-.6);
    assert.notEqual(b.what,'sit');
  }
  assert(b.body.move.v>1);
  pets.release(to);assert.equal(b.size,b.tall);
  beasts.dispose();
});

test('one early model does not lock a second pet out of the ride',async()=>{
  const beasts=await createBeasts(look);
  await beasts.load('bambas');
  const members=[beasts.make('bambas'),null],pad=new T.Group();
  const {pack,pets,tick}=party(members,'bell',{model:()=>pad});
  assert.equal(pack.quiet,false);
  members[1]=beasts.make('bambas');
  tick(beasts,.4);
  assert(pack.quiet&&pad.visible);
  for(const b of members)assert.equal(b.what,'sit');
  pets.release(to);beasts.dispose();
});
