// The same plants, wind and seasonal colours as the other islands. Only the
// native scenery batches see these, never the runner or the camera colliders.
export function plant(K,plots){
  const {C,decor}=K,{sin,cos,abs,PI}=Math;
  const rx=305*C.turtle.size/6,rz=246*C.turtle.size/6,paths=[];
  for(const {pts,w} of plots.routes)for(let i=1;i<pts.length;i++){
    const [x,z]=pts[i-1],[u,v]=pts[i],dx=u-x,dz=v-z;
    paths.push({x,z,dx,dz,span:dx*dx+dz*dz||1,r:w/2});
  }
  const walls=C.solids.filter(s=>s.wall);
  function open(x,z,r){
    // Leave the Bell Carriages and the parade a clear view in both directions.
    if(abs(x)<11+r&&z>60&&z<201||plots.ground.sd(x,z)>-r)return false;
    if(abs((x/rx)**2+(z/rz)**2-1)<.062)return false;
    for(const a of C.areas)if((x-a.x)**2+(z-a.z)**2<(12+r)**2)return false;
    for(const p of paths){
      const u=x-p.x,v=z-p.z,t=Math.max(0,Math.min(1,(u*p.dx+v*p.dz)/p.span));
      if((u-t*p.dx)**2+(v-t*p.dz)**2<(p.r+r)**2)return false;
    }
    for(const s of walls){
      if(s.r?(x-s.x)**2+(z-s.z)**2<(s.r+r)**2:abs(x-s.x)<s.hx+r&&abs(z-s.z)<s.hz+r)return false;
    }
    return true;
  }
  const round='tree_round',gold='tree_gold',maple='tree_maple';
  function put(name,x,z,s=1){
    const r=name.startsWith('tree_')?2.45:name==='bamboo'?1.65:name==='rock_a'?1.5:name==='flowers'?1.25:1.04;
    if(open(x,z,r*s))decor(name,x,0,z,x*.31+z*.87,s);
  }

  // Broken belts of woodland beyond the railway. Leave openings between
  // groups to see the sea from the train, and keep the south pier open.
  for(let i=1;i<33;i++){
    const a=2*PI*i/33+.018*sin(i*7),u=sin(a),v=cos(a);
    const autumn=u<0&&v>0,orchard=u>0&&v<0;
    const trees=autumn?[maple,round,gold]:orchard?[gold,maple,round]:[round,round,i%2?gold:maple];
    for(let j=0;j<(i%3?2:3);j++){
      const b=a+(j-1)*.031,d=1.16+.059*cos(i*3.1+j*2.4);
      const x=rx*d*sin(b),z=rz*d*cos(b);
      // The Glowriver cave crosses below the western railway.
      if(x< -79&&x> -173&&z< -70&&z> -149)continue;
      put(trees[j],x,z,1.58+.42*sin(i*1.3+j*2.1));
    }
  }

  // A low border of leaves, flowers and river stones. The pale side of
  // each bed faces the path. Long beds flank the ferry and the castle.
  function bed(x,z,a,long=false){
    const u=cos(a),v=sin(a);
    const place=(name,i,j,s)=>put(name,x+i*u-j*v,z+i*v+j*u,s);
    place('bush',0,0,1.28);
    place('bush',1.72,-.18,.88);
    place('flowers',.9,1.43,1.13);
    place('flowers',-1.42,.84,.9);
    if(long){
      place('rock_a',-2.55,-.84,.92);
      place('rock_c',-3.68,.22,.85);
      place('bush',3.3,-.56,.94);
      place('flowers',3.4,.84,.97);
    }
  }
  for(const side of [-1,1]){
    // Substantial beds right beside the arches also read at the short
    // flower distance on a phone. Keep the signs and gate openings clear.
    for(const [x,z] of [[10,208],[14.5,175],[10,54],[10,45],[10,12],[17,12]]){
      bed(side*x,z,side*PI/2,true);
    }
    for(const [x,z] of [[19,205],[22,188],[21,144],[16,52],[22,7]])bed(side*x,z,side*PI/2);
    for(const z of [122,97,69]){
      // The arcade and the courier rooftops run behind the western shops.
      const x=side<0?-33:z>100?36:21;
      bed(x,z,side*PI/2);
    }
    put(gold,side*18,204,1.3);
    put(round,side*23.4,188,1.55);
    put(maple,side*22.2,175,1.32);
    put(round,side*16.5,51,1.15);
    put(maple,side*18,46,1.22);
  }

  // Small groves set back from the winding rides. Keep each area's
  // signature colour in the crown nearest the path.
  function grove(x,z,a,tree,under){
    const u=cos(a),v=sin(a);
    put(tree,x,z,1.54);
    put(under,x+5*u+2*v,z+5*v-2*u,1.2);
    if(a<0)put('bush',x-4*u+4*v,z-4*v-4*u,1.48);
    bed(x-3.3*v,z+3.3*u,a);
  }
  // The gold and russet banks of Ember Mesa.
  for(const [x,z,a] of [[-158,81,.2],[-146,123,-.5],[-108,115,.4],[-87,74,.4],[-69,48,-.4],[-63,20,1],[-51,95,2],[-57,132,3]]){
    grove(x,z,a,maple,gold);
    put('rock_b',x-3.6,z,.9);
    put('rock_c',x-4.9,z+.82,1.1);
  }
  // Bamboo, scattered reeds and green canopies above Mistwater.
  for(const [x,z,a] of [[-177,-64,1],[-174,-45,1],[-94,-14,-2],[-60,-58,1],[-61,-109,.4],[-42,-131,-.4],[-27,-66,.3],[-38,-40,1.3]]){
    grove(x,z,a,round,'bamboo');
    put('reeds',x+2.5,z+2,1.34);
    put('rock_a',x+3.8,z+1,.78);
  }
  // Moon Orchard and the bright gardens below the observatory.
  for(const [x,z,a] of [[17,-124,.1],[37,-102,1],[25,-66,2],[34,-30,-1],[53,-15,.3],[151,-69,1],[151,-42,2],[147,-13,1.2]])grove(x,z,a,gold,maple);
  for(const [x,z,a] of [[70,15,2],[61,60,-2],[40,87,-1],[64,117,.5],[99,110,3],[161,92,2],[34,176,-2],[44,136,1]])grove(x,z,a,round,gold);

  // Bright petals follow the outer edge of the paving, beyond the benches.
  for(const [x,z] of [
    [-138,64],[-140,55],[-115,48],[-112,55],
    [-91,-66],[-109,-53],[-118,-68],[-100,-53],
    [108,-74],[89,-69],[84,-74],[85,-90],
    [142,57],[133,70],[121,45],[133,44],
    [-9,37],[9,37],[-9,15],[9,15],[-5,13],[5,13]
  ]){
    put('flowers',x,z,1.28);
    if(abs(x)>40)put('bush',x,z-1.42,.82);
  }

  // Lower plantings sit between the district squares and the gate signs.
  // Leave the stages and the long views down the watercourses open.
  for(const [x,z,a] of [
    [-148,54,-.2],[-152,72,1.8],[-109,28,2],[-93,63,1.5],
    [-125,-74,1],[-110,-36,2],[-128,-47,-.4],[-98,-26,1],
    [117,-73,1],[85,-62,0],[124,-70,.6],[56,-88,.8],
    [150,57,1.8],[107,64,-.2],[115,34,2],[123,86,1.3]
  ])bed(x,z,a);
  for(const [x,z,tree] of [
    [-156,52,maple],[-93,66,gold],[-109,24,round],
    [-129,-73,'bamboo'],[-112,-35,round],[-99,-24,'bamboo'],
    [116,-68,maple],[86,-59,gold],[126,-68,round],
    [152,59,gold],[110,63,round],[112,33,gold]
  ])put(tree,x,z,1.16);
}
