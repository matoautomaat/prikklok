// Reusable roof profiles and small painted surfaces. All dimensions below are
// local to a single module. The park batches copies just like its timbers.
import * as T from '../../../vendor/three-0.188.0/three-wok.min.js';

function tiledRoof(n,depth){
  const verts=[],uv=[],index=[];
  // Hipped roof with four swept corners. The slope relaxes near the gutter.
  for(let face=0;face<4;face++){
    const a=face*Math.PI/2, c=Math.cos(a),s=Math.sin(a),start=verts.length/3;
    for(let i=0;i<=depth;i++){
      const v=i/depth,dx=1-v*.57,dz=1-v*.98;
      for(let j=0;j<=n;j++){
        const u=j/n*2-1;
        const x=u*(face%2?dz:dx),z=face%2?dx:dz;
        const y=v*(.54+.46*v)+.25*Math.pow(Math.abs(u),4)*(1-v)**2;
        verts.push(c*x+s*z,y,c*z-s*x);
        uv.push(.5+.5*x,v);
        if(i*j){
          const q=start+i*(n+1)+j;
          index.push(q-n-2,q-n-1,q,q-n-2,q,q-1);
        }
      }
    }
  }
  const g=new T.BufferGeometry();
  g.setAttribute('position',new T.Float32BufferAttribute(verts,3));
  g.setAttribute('uv',new T.Float32BufferAttribute(uv,2));
  g.setIndex(index);g.computeVertexNormals();return g;
}

// A turned shape that begins or ends on its axis has a round of triangles there without any width: nothing to see, but every copy paid for them.
export function lean(g){
  const p=g.attributes.position,all=g.index.array,keep=[],same=(a,b)=>p.getX(a)===p.getX(b)&&p.getY(a)===p.getY(b)&&p.getZ(a)===p.getZ(b);
  for(let i=0;i<all.length;i+=3){const [a,b,c]=[all[i],all[i+1],all[i+2]];if(!same(a,b)&&!same(b,c)&&!same(c,a))keep.push(a,b,c);}
  g.setIndex(keep);return g;
}

// `far` gets a simpler form of the heaviest ones, for copies that are only a few points wide.
export function craft(geo,w,textures,far={}){
  let around=16;
  const turn=rows=>lean(new T.LatheGeometry(rows.map(p=>new T.Vector2(...p)),around));
  geo.tiles=w.tier==='low'?tiledRoof(8,4):tiledRoof(12,7);
  far.tiles=tiledRoof(6,3);
  // Irregular ledges undercut the sandstone caps. The separate bands let
  // one small instance carry the silhouette all the way around a butte.
  const butte=()=>turn([[0,0],[.96,0],[1,.11],[.82,.22],[.79,.27],[.72,.29],[.65,.53],[.68,.56],[.68,.61],[.63,.65],[.54,.7],[.52,.88],[.57,.91],[.57,.97],[.48,1],[0,1]]);
  const carve=g=>{
  const bank=g.attributes.position;
  for(let i=0;i<bank.count;i++){
    const x=bank.getX(i),z=bank.getZ(i),h=bank.getY(i),a=Math.atan2(x,z);
    const d=.87+.091*Math.sin(a*5+h*8)+.038*Math.cos(8*a-h*2);
    bank.setXYZ(i,x*d+.088*h, h*(.962+.018*Math.sin(a*3)+.017*Math.cos(a*2)),z*d);
  }
  g.computeVertexNormals();return g;
  };
  geo.cliff=carve(butte());around=10;far.cliff=carve(butte());around=16;
  geo.canopy=new T.PlaneGeometry();geo.ripple=new T.BoxGeometry();
  const bell=()=>turn([[0,0],[.96,0],[1,.035],[.97,.09],[.78,.14],[.62,.24],[.46,.39],[.31,.57],[.19,.76],[.09,.97],[0,1]]);
  geo.bell=bell();
  const turret=()=>turn([[0,0],[1,0],[.98,.12],[.93,.16],[.88,.8],[.9,.85],[.97,.9],[.97,1],[0,1]]);
  geo.turret=turret();around=10;far.bell=bell();far.turret=turret();
  geo.plaster=new T.BoxGeometry();geo.pave=new T.BoxGeometry();
  geo.window=new T.PlaneGeometry();geo.crest=new T.PlaneGeometry();
  geo.mosaic=new T.CircleGeometry(1,48).rotateX(-Math.PI/2);
  geo.shade=new T.PlaneGeometry().rotateX(-Math.PI/2);
  geo.pennon=new T.PlaneGeometry(1,1,6,6);
  const pos=geo.pennon.attributes.position;
  for(let i=0;i<pos.count;i++){
    const u=pos.getX(i),v=pos.getY(i);
    pos.setXYZ(i,u+.07*(.5-v),v-.19*(.5-Math.abs(u))*Math.pow(.5-v,6),.07*Math.sin(u*7+v*1.6));
  }
  geo.pennon.computeVertexNormals();
  // Rendering is optional for course and camera tests.
  const paint={};
  if(typeof document==='undefined')return paint;
  let seed=341;
  function rand(){seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296;}
  function surface(key,draw,opts={},size=256){
    const c=document.createElement('canvas');c.width=c.height=size;const g=c.getContext('2d');
    g.scale(size/256,size/256);draw(g);
    const map=new T.CanvasTexture(c);map.colorSpace=T.SRGBColorSpace;
    map.anisotropy=4;textures.add(map);
    paint[key]=w.look.toon({kind:'wood',map,gloss:.18,...opts});
  }
  function strokes(g,amount){
    for(let i=0;i<amount;i++){
      const x=rand()*256,y=rand()*256;
      g.fillStyle=rand()<.5?'rgba(75,41,26,0.07)':'rgba(255,255,255,0.12)';
      g.fillRect(x,y,1+rand()*12,.4+rand()*2);
    }
  }
  function masonry(g,wall){
    const n=wall?16:10,h=256/n;
    g.fillStyle=wall?'#c5b7a4':'#9f8c7c';g.fillRect(0,0,256,256);
    for(let j=0;j<n;j++){
      const b=wall?7:8,d=256/b;
      for(let i=-1;i<b;i++){
        const x=d*(i+(j%2)*.5),y=h*j;
        g.fillStyle=wall?['#f7f0e2','#fefbf0','#f8f6ef','#fffeef'][i+1+j&3]:['#eeddbf','#efe0ce','#ffefda','#f7e6cb'][Math.floor(rand()*4)];
        g.beginPath();g.roundRect(x+.42,y+.42,d-.84,h-.84,wall?1.2:3);g.fill();
        g.fillStyle='#fffc';g.fillRect(x+2,y+1,d-4,1);
        g.fillStyle='#6b43301c';g.fillRect(x+2,y+h-2,d-4,1.3);
      }
    }
    strokes(g,1750);
    if(wall){
      const wash=g.createLinearGradient(0,0,0,256);
      wash.addColorStop(0,'#30263c68');wash.addColorStop(.21,'#47303500');wash.addColorStop(.85,'#0000');wash.addColorStop(1,'#48202540');
      g.fillStyle=wash;g.fillRect(0,0,256,256);
    }
  }
  surface('plaster',g=>masonry(g,true));
  surface('pave',g=>masonry(g,false));
  paint.turret=paint.plaster;
  surface('tiles',g=>{
    g.fillStyle='#635c6b';g.fillRect(0,0,256,256);
    for(let j=0;j<10;j++)for(let i=0;i<20;i++){
      const x=i*12.8,y=j*25.6,h=g.createLinearGradient(x,0,x+12.8,0);
      h.addColorStop(0,'#fbfff7');h.addColorStop(.18,'#dee7f5');h.addColorStop(.36,'#a8b5c5');h.addColorStop(.9,rand()<.45?'#d7e6eb':'#ecfff7');h.addColorStop(1,'#929bae');
      g.fillStyle=h;g.fillRect(x,y,13,24.5);
      g.fillStyle='#fff9';g.fillRect(x+.5,y+22,11,1.6);
    }
    strokes(g,670);
  },{side:T.DoubleSide,glow:.27});
  paint.bell=paint.tiles;
  surface('cliff',g=>{
    g.fillStyle='#ffe3be';g.fillRect(0,0,256,256);
    for(let i=0;i<32;i++){
      const y=256*i/32;
      g.beginPath();g.moveTo(-2,y);
      const h=3+rand()*18;
      for(let x=0;x<=256;x+=8)g.lineTo(x,y+3*Math.sin(x*.049+i*.13)+2*Math.cos(x*.123));
      g.lineTo(256,y+h);g.lineTo(0,y+h);
      g.fillStyle=['#a34f3682','#eea269a4','#fff4ced2','#8a45257d','#e58b537c'][i%5];g.fill();
    }
    for(let i=0;i<96;i++){
      g.fillStyle='#742d2218';g.fillRect(256*rand(),256*rand(),1+5*rand(),13+63*rand());
    }
    strokes(g,2000);
  });
  surface('ripple',g=>{
    const f=g.createLinearGradient(0,0,256,0);
    for(const [k,c] of [[0,'#e0ffda'],[.12,'#72fff9'],[.4,'#47bfd9'],[.74,'#5ef4ef'],[1,'#c7ffff']])f.addColorStop(k,c);
    g.fillStyle=f;g.fillRect(0,0,256,256);
    for(let i=0;i<96;i++){
      g.beginPath();g.ellipse(rand()*256,rand()*256,rand()*14+5,rand()*3+1,0,0,Math.PI*2);
      g.strokeStyle=i%4?'#ecffff4b':'#ffffffae';g.lineWidth=.85+rand()*1.7;g.stroke();
    }
  },{gloss:.8});
  surface('canopy',g=>{
    for(let i=0;i<430;i++){
      const a=i*2.4,r=Math.sqrt(rand())*104,x=128+Math.cos(a)*r,y=128+Math.sin(a)*r;
      g.fillStyle=y<106?(i%2?'#fffad4':'#fffff7'):i%3?'#d4d7b8':'#8c9695';
      g.beginPath();g.ellipse(x,y,7+rand()*12,4+rand()*9,a*.34,0,Math.PI*2);g.fill();
    }
  },{side:T.DoubleSide,alphaTest:.5,sway:.052});
  // The brass compass and fan-shaped pavers follow the actual plaza.
  surface('mosaic',g=>{
    g.translate(128,128);g.fillStyle='#b6926e';g.fillRect(-128,-128,256,256);
    for(let i=0;i<14;i++){
      const n=(i+1)*6,a=Math.PI*2/n;
      for(let j=0;j<n;j++){
        const t=(j+i*.5)*a;
        g.fillStyle=['#ecd4ac','#f7debd','#ffeac7','#fce0bb'][Math.floor(rand()*4)];
        g.beginPath();g.arc(0,0,i*9+10,t,t+a);g.arc(0,0,i*9+1.6,t+a,t,true);g.fill();
      }
    }
    for(const [r,b,c] of [[121,6,'#a85e42'],[121,2.4,'#ffc460'],[111,.84,'#bd7249'],[78,2,'#95472f'],[76,1,'#ffb540'],[15,2,'#ba663a']]){
      g.beginPath();g.arc(0,0,r,0,Math.PI*2);g.strokeStyle=c;g.lineWidth=b;g.stroke();
    }
    for(let i=0;i<48;i++){
      g.rotate(Math.PI/24);
      g.beginPath();g.ellipse(0,115,1.4,1.4,0,0,Math.PI*2);g.fillStyle='#884f38';g.fill();
      if(i%4)continue;
      g.beginPath();g.moveTo(-19,89);g.quadraticCurveTo(0,71,19,89);g.quadraticCurveTo(0,104,-19,89);
      g.strokeStyle='#c98548';g.lineWidth=1;g.stroke();
      g.beginPath();g.moveTo(0,81);g.lineTo(3,89);g.lineTo(0,97);g.lineTo(-3,89);g.fillStyle='#ae5d43';g.fill();
    }
  },{},512);
  surface('shade',g=>{
    const f=g.createRadialGradient(128,128,2,128,128,127);
    f.addColorStop(0,'#402443a3');f.addColorStop(.64,'#48223955');f.addColorStop(1,'#4e224200');
    g.fillStyle=f;g.fillRect(0,0,256,256);
  },{kind:'plain',transparent:true,opacity:.63},64);
  paint.shade.depthWrite=false;
  // Copper mullions, reflected sky, shutters and a golden light in the glass.
  surface('window',g=>{
    g.fillStyle='#64382f';g.beginPath();g.roundRect(2,1,252,255,[125,125,0,0]);g.fill();g.clip();
    for(const [d,c] of [[8,'#ffdea0'],[15,'#af7347'],[21,'#382639']]){
      g.fillStyle=c;g.beginPath();g.roundRect(d,d,256-2*d,256-2*d,[127-d,127-d,0,0]);g.fill();
    }
    const l=g.createLinearGradient(0,30,0,234);
    l.addColorStop(0,'#212b45');l.addColorStop(.54,'#457183');l.addColorStop(.76,'#b17946');l.addColorStop(1,'#ffd583');
    g.fillStyle=l;g.beginPath();g.roundRect(29,29,198,200,[98,98,0,0]);g.fill();g.clip();
    g.fillStyle='#fff5cd38';g.beginPath();g.moveTo(20,176);g.lineTo(156,20);g.lineTo(206,20);g.lineTo(19,206);g.fill();
    g.strokeStyle='#ffdd97';g.lineWidth=4;
    for(let j=0;j<7;j++){
      const a=Math.PI*j/6;
      g.beginPath();g.moveTo(128,124);g.lineTo(128+118*Math.cos(a),124-118*Math.sin(a));g.stroke();
    }
    g.fillStyle='#ffd994';g.fillRect(0,121,256,7);
    for(const x of [79,125,171])g.fillRect(x,123,6,112);
    g.fillRect(0,172,256,4);
  },{alphaTest:.47,glow:.58,side:T.DoubleSide});
  surface('pennon',g=>{
    g.fillStyle='#fff';g.fillRect(0,0,256,256);g.fillStyle='#856469';g.fillRect(12,0,6,256);g.fillRect(238,0,6,256);
    g.translate(128,121);
    for(let i=0;i<8;i++){g.rotate(Math.PI/4);g.beginPath();g.ellipse(0,39,12,30,0,0,Math.PI*2);g.fill();}
  },{side:T.DoubleSide,sway:.04});
  return paint;
}
