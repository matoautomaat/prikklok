// The tiny silhouette seen from other turtles. Keep the existing 1:8 turtle
// conversion, its haze material and the tree-covered distant shell from Isles.
import * as T from '../../../vendor/three-0.188.0/three-wok.min.js';

export function skyline(body) {
  const pos=[],rgb=[],idx=[];
  function tower(x,z,rows,sides=10){
    const base=pos.length/3;
    rows.forEach(([y,r,color],j)=>{
      const c=new T.Color(color);
      for(let i=0;i<sides;i++){
        const a=i*Math.PI*2/sides;
        pos.push((x+r*Math.sin(a))/8,y/8,(z+r*Math.cos(a))/8);
        rgb.push(c.r,c.g,c.b);
        if(!j)continue;
        const u=base+(j-1)*sides+i,v=base+(j-1)*sides+(i+1)%sides;
        idx.push(u,v,u+sides,v,v+sides,u+sides);
      }
    });
  }
  const ivory=0xffecc4,gold=0xffbd36,teal=0x168497,blue=0x233663;
  tower(0,5,[[1,22,ivory],[23,21,ivory],[24,23,gold],[26,22,gold],[27,16,blue],
    [40,15,blue],[41,17,gold],[43,15,teal],[51,11,teal],[54,4,gold],[67,.1,gold]]);
  for(const s of [-1,1])tower(s*26,11,[[0,6,ivory],[15,6,ivory],[17,8,gold],[18,8,teal],[31,.1,blue]],7);
  const g=new T.BufferGeometry();
  g.setAttribute('position',new T.Float32BufferAttribute(pos,3));
  g.setAttribute('color',new T.Float32BufferAttribute(rgb,3));
  g.setIndex(idx);g.computeVertexNormals();
  const mesh=new T.Mesh(g,body.children.find(m=>m.name==='glow').material);
  body.add(mesh);
  return ()=>g.dispose();
}
