// The sun god of spell 66, and what he leaves behind on whoever becomes one with him.
//   await godShape()            his drawing, once, with the film (art/sky/spells/fire_dragon_god.mjs)
//   const G = sunGod()          one flat drawing in ink with a burning edge, 2 tall, feet at 0: G.mesh, G.U: rise 0..1 (he comes up out of the fire) · gone 0..1 · light (all of him is light) · hot (the sword burns). G.step(t)
//   const C = robe(you)         his robe with wide sleeves and his long hair, on the body itself: it follows the bones, every body and every size. C.step(t, { k, white, wind }) in the numbers of `space`
import * as T from '../../vendor/three-0.188.0/three-wok.min.js';
import { bytes } from '../fetch.js';
import { HUES, RND, END, uni } from './finale_66_fire.js';
const { sin, cos, min, max, PI, pow, floor } = Math, V = (x = 0, y = 0, z = 0) => new T.Vector3(x, y, z), mix = (a, b, k) => a + (b - a) * k;
let kept = null, drawn = null; const unzip = async b => { const u = new Uint8Array(b); return u[0] !== 0x1f || u[1] !== 0x8b ? u : typeof DecompressionStream === 'function' ? new Uint8Array(await new Response(new Blob([u]).stream().pipeThrough(new DecompressionStream('gzip'))).arrayBuffer()) : T.gunzipSync(u); };
export const godShape = () => kept ||= bytes(new URL('../assets/spell/fire_god.bin', import.meta.url).href).then(unzip).then(u => { const end = u.indexOf(10), info = JSON.parse(new TextDecoder().decode(u.subarray(0, end))), map = new T.DataTexture(u.slice(end + 1), info.w, info.h); map.minFilter = map.magFilter = T.LinearFilter; map.needsUpdate = true; return drawn = { ...info, map }; }).catch(e => { kept = null; throw e; });
const OVER = { transparent: true, depthWrite: false, side: T.DoubleSide, toneMapped: false, blending: T.CustomBlending, blendSrc: T.OneFactor, blendDst: T.OneMinusSrcAlphaFactor };
const godPaint = map => new T.ShaderMaterial({ ...OVER, uniforms: uni({ map, box: new T.Vector4(), t: 0, k: 1, rise: 1, gone: 0, light: 0, hot: 1 }), vertexShader: 'varying vec2 q;void main(){q=position.xy;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
  fragmentShader: `varying vec2 q;uniform sampler2D map;uniform vec4 box;uniform float t,k,rise,gone,light,hot;${HUES}${RND}
  vec4 at(vec2 p){vec2 u=(p-box.xy)/(box.zw-box.xy);if(u.x<.004||u.y<.004||u.x>.996||u.y>.996)return vec4(-.1,-.05,-.05,-.1);return (texture2D(map,u)*255.-128.)/127.*vec4(.10,.05,.05,.10);}
  void main(){vec2 p=q;float hair=smoothstep(-.10,-1.25,q.x);p.y+=hair*(.065*sin(q.x*4.2+t*4.6)+.03*sin(q.x*9.+t*7.3+q.y*2.))*smoothstep(.55,.9,q.y);p.x+=.022*sin(q.y*7.-t*3.4)*smoothstep(.75,.0,q.y);
   vec4 m=at(p);float px=fwidth(q.x)*.9+1e-4,n=n2(q*vec2(9.,5.)-vec2(0.,t*3.2))*.6+n2(q*vec2(23.,13.)-vec2(0.,t*6.))*.4,d=m.r;
   // the fire that licks along his edge: tongues that stand up from it, never a soft glow
   float tong=n2(vec2(q.x*24.+q.y*7.,q.y*6.5-t*5.))*.6+n2(vec2(q.x*57.,q.y*15.-t*9.))*.4,lick=d+.012+.085*pow(smoothstep(.34,.95,tong),1.5);
   vec4 c=vec4(0.);float a;
   a=smoothstep(-px,px,lick+.012);c=mix(c,vec4(INK,1.),a);a=smoothstep(-px,px,lick);c=mix(c,vec4(mix(RED,PINK,smoothstep(-.012,-.04,d)),1.),a);a=smoothstep(-px,px,lick-.018);c=mix(c,vec4(ORA*1.1,1.),a);a=smoothstep(-px,px,lick-.034);c=mix(c,vec4(GOLD*1.25,1.),a);
   float rim=.010+.016*n*smoothstep(-.6,.9,q.x+q.y-.8);a=smoothstep(-px,px,d-rim);vec3 in_=vec3(.030,.004,.010);in_=mix(in_,RED*.24,smoothstep(-px,px,m.b));in_=mix(in_,ORA*.42,smoothstep(-px,px,m.b-.018)*step(.5,n));in_=mix(in_,ORA*1.05,smoothstep(-px,px,m.g+.002));in_=mix(in_,GOLD*1.35,smoothstep(-px,px,m.g-.002));
   // his feet stand in the fire: the ink itself glows there
   float hem=smoothstep(.62,.0,q.y+(n-.5)*.5);in_=mix(in_,RED*.75,step(.45,hem)*.7);in_=mix(in_,ORA*.95,step(.78,hem)*.8);float solid=clamp(.93+.6*step(0.,m.g+.002),0.,1.);c=mix(c,vec4(in_*solid,solid),a);
   // the sword
   float s=m.a,sl=s+hot*.085*smoothstep(.36,.9,tong);a=smoothstep(-px,px,sl+.010)*hot;c=mix(c,vec4(INK,1.),a*(1.-smoothstep(-px,px,d)));a=smoothstep(-px,px,sl)*hot;c=mix(c,vec4(PINK*.95,1.),a);a=smoothstep(-px,px,sl-.02)*hot;c=mix(c,vec4(ORA*1.15,1.),a);a=smoothstep(-px,px,s);c=mix(c,vec4(mix(GOLD*1.3,HOT*1.5,hot),1.),a);a=smoothstep(-px,px,s-.022-.012*n);c=mix(c,vec4(HOT*1.7,1.),a);
   if(light>0.){float w=smoothstep(-px,px,d)+smoothstep(-px,px,s);c.rgb=mix(c.rgb,mix(GOLD*1.3,HOT*1.6,min(1.,w)),light);}
   if(rise<1.){float e=mix(-.3,2.9,rise)+(tong-.5)*.7-q.y;c*=smoothstep(-px,px,e);c.rgb=mix(c.rgb,ORA*1.2*c.a,smoothstep(.14,.10,e));c.rgb=mix(c.rgb,HOT*1.3*c.a,smoothstep(.05,.03,e));}
   if(gone>0.){float e=n2(q*5.)*.6+n2(q*13.)*.4-gone*1.05;c*=smoothstep(-.004,.004,e);c.rgb=mix(c.rgb,HOT*1.5*c.a,smoothstep(.07,.05,e));}
   if(c.a<.01)discard;gl_FragColor=vec4(c.rgb*k,c.a);${END}}` });
const first = m => { m.frustumCulled = false; m.userData.first = m.userData.always = true; return m; };
export function sunGod({ order = 1 } = {}) {
  const D = drawn, [x0, y0, x1, y1] = D.box, g = new T.PlaneGeometry(x1 - x0 + .3, y1 - y0 + .3).translate((x0 + x1) / 2, (y0 + y1) / 2, 0), m = first(new T.Mesh(g, godPaint(D.map))); m.material.uniforms.box.value.set(x0, y0, x1, y1); m.renderOrder = order; m.name = 'spell-sun-god';
  return { mesh: m, U: m.material.uniforms, step(t) { m.material.uniforms.t.value = t; }, dispose() { g.dispose(); m.material.dispose(); } };
}

// ---- the robe. A point carries: across (-1..1: a ribbon; 2: cloth round a body), along to its end 0..1, a chance, kind (0 cloth, 1 hair, 2 sash)
const robePaint = () => new T.ShaderMaterial({ side: T.DoubleSide, toneMapped: false, uniforms: uni({ t: 0, k: 1, white: 0, dim: 1, L: V(-.4, .8, .4) }), vertexShader: 'attribute vec4 info;varying vec4 i;varying vec3 vP,vN,vO;void main(){i=info;vO=position;vec4 w=modelMatrix*vec4(position,1.);vP=w.xyz;vN=mat3(modelMatrix)*normal;gl_Position=projectionMatrix*viewMatrix*w;}',
  fragmentShader: `varying vec4 i;varying vec3 vP,vN,vO;uniform float t,k,white,dim;uniform vec3 L;${HUES}${RND}
  void main(){vec3 E=normalize(cameraPosition-vP),N=normalize(vN);bool ins=dot(N,E)<0.;if(ins)N=-N;float g=n2(vec2(i.z*40.+i.x*3.,i.y*6.-t*2.4))*.6+n2(vec2(i.z*90.+i.x*8.,i.y*15.-t*5.))*.4,edge=i.x>1.5?max(0.,dot(N,E)):1.-abs(i.x),px=fwidth(edge)+.004,h=dot(N,normalize(L))*.5+.5+(g-.5)*.2;vec3 c;
   if(k<1.&&n2(vO.xy*17.+vO.z*9.)>k*1.02)discard;
   // torn at its end into points of fire
   float tear=i.y+.13*(g-.5)*2.;if(i.w<.5&&tear>1.)discard;
   if(i.w>.5&&i.w<1.5){c=mix(INK,WINE*1.3,smoothstep(.5,.55,h));float f=i.y+(g-.5)*.35;c=mix(c,RED,step(.45,f));c=mix(c,ORA*1.1,step(.62,f));c=mix(c,GOLD*1.25,step(.80,f));c=mix(c,mix(ORA,PINK,step(.6,f)),smoothstep(.34+px,.34-px,edge)*(1.-smoothstep(.10+px,.10-px,edge)));c=mix(c,INK,smoothstep(.12+px,.12-px,edge));}
   else{c=mix(INK*1.2,WINE*1.25,smoothstep(.50,.53,h));c=mix(c,RED*.62,smoothstep(.72,.75,h));if(ins)c=mix(WINE,RED*.7,step(.5,g));
    float fold=n2(vec2(i.x>1.5?i.z*26.:i.x*2.,i.y*1.6));c=mix(c,INK,smoothstep(.70,.74,fold)*.8);
    float hem=i.y+(g-.5)*.30;c=mix(c,RED,step(.80,hem));c=mix(c,ORA*1.1,step(.89,hem));c=mix(c,GOLD*1.3,step(.965,hem));if(i.w>1.5)c=mix(RED*.8,GOLD*1.1,step(.52,g*.4+.35*h+.1));
    float r=edge+(g-.5)*.16;if(i.x>1.5){c=mix(c,RED,smoothstep(.36+px,.36-px,r));c=mix(c,ORA*1.1,smoothstep(.25+px,.25-px,r));c=mix(c,GOLD*1.25,smoothstep(.14+px,.14-px,r));}}
   c=mix(c,mix(ORA*1.2,HOT*1.6,smoothstep(.26,.44,edge+(g-.5)*.1)),white);gl_FragColor=vec4(c*dim,1.);${END}}` });
export function robe(you, space, { order = 0 } = {}) {
  const P = [], N = [], I = [], F = [], sheets = [], sheet = (rows, cols, info) => { const at = P.length / 3; for (let r = 0; r <= rows; r++) for (let c = 0; c <= cols; c++) { P.push(0, 0, 0); N.push(0, 1, 0); F.push(...info(r / rows, c / cols)); if (r < rows && c < cols) { const a = at + r * (cols + 1) + c, b = a + cols + 1; I.push(a, b, a + 1, a + 1, b, b + 1); } } const s = { at, rows, cols }; sheets.push(s); return s; };
  const HAIR = 9, body = sheet(5, 14, (u, v) => [2, 0, v, 0]), skirt = sheet(8, 26, (u, v) => [2, u, v, 0]), arm = [0, 1].map(i => sheet(7, 12, (u, v) => [2, u * .92, v + i * .5, 0])), sash = sheet(1, 14, (u, v) => [2, .3, v, 2]), tail = [0, 1].map(i => sheet(8, 2, (u, v) => [v * 2 - 1, u, .3 + i * .4, 2])), hair = Array.from({ length: HAIR }, (_, i) => sheet(10, 2, (u, v) => [v * 2 - 1, u, i / HAIR, 1]));
  const g = new T.BufferGeometry(), pos = new T.BufferAttribute(new Float32Array(P), 3), nor = new T.BufferAttribute(new Float32Array(N), 3); pos.usage = nor.usage = T.DynamicDrawUsage; g.setAttribute('position', pos); g.setAttribute('normal', nor); g.setAttribute('info', new T.Float32BufferAttribute(F, 4)); g.setIndex(I);
  const m = first(new T.Mesh(g, robePaint())), U = m.material.uniforms; m.name = 'spell-robe'; m.renderOrder = order; m.visible = false;
  const b = {}, bone = (n, o) => { const z = you.bones?.[n]; if (!z) return false; z.updateWorldMatrix(true, false); space.worldToLocal(z.getWorldPosition(o)); return true; }, NAMES = ['hips', 'chest', 'head', 'upperarm_l', 'upperarm_r', 'forearm_l', 'forearm_r', 'hand_l', 'hand_r', 'foot_l', 'foot_r']; for (const n of NAMES) b[n] = V();
  const x = V(), y = V(), z = V(), p = V(), q = V(), w = V(), d = V(), e = V(), put = (s, r, c, a, n) => { const i = s.at + r * (s.cols + 1) + c; pos.setXYZ(i, a.x, a.y, a.z); nor.setXYZ(i, n.x, n.y, n.z); };
  const ringy = (s, r, o, ax, az, rx, rz, drop = null) => { for (let c = 0; c <= s.cols; c++) { const a = c / s.cols * 2 * PI; w.set(0, 0, 0).addScaledVector(ax, sin(a) * rx).addScaledVector(az, cos(a) * rz); q.copy(o).add(w); if (drop) drop(q, a, c); put(s, r, c, q, w.normalize()); } };
  return { mesh: m, U,
    step(t, { k = 1, white = 0, wind = [-.5, .1, 0], eye = null, blow = 1, hem = 1 } = {}) {
      m.visible = k > .01; if (!m.visible) return; U.t.value = t; U.k.value = k; U.white.value = white; for (const n of NAMES) if (!bone(n, b[n])) { if (n.startsWith('fore')) b[n].copy(b['upperarm' + n.slice(7)]); else if (n.startsWith('foot')) b[n].copy(b.hips).setY(0); }
      const tall = max(.25, b.chest.distanceTo(b.hips) + b.hips.distanceTo(p.addVectors(b.foot_l, b.foot_r).multiplyScalar(.5))) , S = tall / 1.05, W = d.set(...wind); // S: how large this body is beside an ordinary one
      y.subVectors(b.chest, b.hips).normalize(); x.subVectors(b.upperarm_l, b.upperarm_r); const wide = x.length() * .5; x.addScaledVector(y, -x.dot(y)).normalize(); z.crossVectors(x, y).normalize(); const windy = W.clone();
      // round the chest, from the sash to the neck
      const top = p.addVectors(b.upperarm_l, b.upperarm_r).multiplyScalar(.5).clone(), low = b.hips.clone().addScaledVector(y, .05 * S); for (let r = 0; r <= 5; r++) { const u = r / 5, o = e.lerpVectors(low, top, u * 1.16), f = u < .8 ? mix(.150 * S, wide + .055 * S, pow(u / .8, .8)) : mix(wide + .055 * S, .085 * S, (u - .8) / .2); ringy(body, r, o, x, z, f, mix(.135, .150, sin(u * PI)) * S * (u > .9 ? .72 : 1)); }
      for (let r = 0; r < 2; r++) ringy(sash, r, e.copy(low).addScaledVector(y, (r - .5) * .085 * S), x, z, .168 * S, .152 * S);
      // the skirt: from the sash to the ground, as wide as he stands, blown to one side, with folds
      const over = V(windy.x, 0, windy.z).multiplyScalar(min(1, .6 / (windy.x * windy.x + windy.z * windy.z + .01) ** .5)); /* the cloth goes with the wind, never up */ const f0 = p.addVectors(b.foot_l, b.foot_r).multiplyScalar(.5).clone(), sx = V().subVectors(b.foot_l, b.foot_r).setY(0), half = sx.length() * .5; if (half < .02) sx.copy(x).setY(0); sx.normalize(); const sz = V(-sx.z, 0, sx.x); if (sx.dot(x) < 0) { sx.negate(); sz.negate(); } const floor_ = min(b.foot_l.y, b.foot_r.y) - .03 * S, long = max(.3 * S, low.y - floor_);
      for (let r = 0; r <= 8; r++) { const u = r / 8, uu = pow(u, 1.25), o = e.lerpVectors(low, f0, u); o.y = low.y - long * u * hem; o.addScaledVector(over, .34 * S * u * u * blow); const ax = V().lerpVectors(x, sx, u).normalize(), az = V().lerpVectors(z, sz, u).normalize(); ringy(skirt, r, o, ax, az, mix(.165 * S, half + .23 * S, uu), mix(.150 * S, .34 * S, uu), (v, a, c) => { const fo = (sin(a * 6 + 1.3) * .6 + sin(a * 11 - t * 3 + u * 3) * .4) * .055 * S * u; v.addScaledVector(w, fo / max(.05, w.length())); const lee = max(0, w.dot(over)) / max(.05, w.length()); v.addScaledVector(over, lee * .30 * S * u * u * blow); v.y += (.10 * lee * u * u + .035 * sin(a * 4 - t * 5) * u) * S; }); }
      // wide sleeves that hang from the wrist
      arm.forEach((s, i) => { const L = i ? '_r' : '_l', A = b['upperarm' + L], E = b['forearm' + L], H = b['hand' + L]; for (let r = 0; r <= 7; r++) { const u = r / 7, o = p.copy(A).lerp(E, min(1, u * 2)).lerp(H, max(0, u * 2 - 1) * .93), t0 = q.copy(u < .5 ? E : H).sub(u < .5 ? A : E).normalize().clone(), side = V().crossVectors(t0, V(0, 1, 0)); if (side.lengthSq() < .01) side.copy(z); side.normalize(); const up = V().crossVectors(side, t0).normalize(), R = mix(.090, .105, u) * S, O = o.clone(); ringy(s, r, O, side, up, R * .85, R, v => { const under = max(0, -w.dot(up)) / R; v.addScaledVector(up, -under * under * .36 * S * u * u); v.addScaledVector(windy, under * under * .22 * S * u * u * blow); v.y += under * .03 * S * sin(t * 6 + i * 2 + u * 3) * u; }); } });
      // ribbons: the ends of the sash and his hair, wide side to the lens
      const ribbon = (s, from, way, len, wid, n, curl) => { for (let r = 0; r <= s.rows; r++) { const at = u => q.copy(from).addScaledVector(way, len * u).add(e.set(0, (sin(u * 5.2 - t * 6.2 + n * 1.9) * .085 * u + curl * u * u) * S, sin(u * 4 - t * 4 + n) * .06 * u * S)), u = r / s.rows; const a = at(min(1, u + .04)).clone(), c = at(max(0, u - .04)).clone(), o = at(u).clone(), T_ = a.sub(c).normalize(), see = eye ? w.copy(eye).sub(o).normalize().clone() : V(0, 0, 1), sd = V().crossVectors(see, T_).normalize(), f = wid * S * (u < .2 ? .6 + 2 * u : pow(max(0, 1 - (u - .2) / .8), .75)); for (let j = 0; j < 3; j++) put(s, r, j, p.copy(o).addScaledVector(sd, (j - 1) * f), see); } };
      const wl = windy.length() || 1, way = windy.clone().divideScalar(wl), back = V().copy(z).multiplyScalar(-1); tail.forEach((s, i) => ribbon(s, e.copy(low).addScaledVector(way, .14 * S).add(V(0, -.02 * i * S, 0)).clone(), way.clone().add(V(0, -.18 - .22 * i, 0)).normalize(), (.85 - .2 * i) * S, .045, i + 5, .16));
      const hd = b.head.clone().add(V(0, .16 * S, 0)); hair.forEach((s, i) => { const h = i / (HAIR - 1) - .5; ribbon(s, hd.clone().addScaledVector(back, .075 * S).add(V(0, (-.20 * h + .05) * S, 0)).addScaledVector(x, .06 * sin(i * 2.4) * S), way.clone().addScaledVector(back, .35).add(V(0, .20 - .42 * h - .08, 0)).normalize(), (.92 - .34 * h * h * 4 * .5 + .12 * sin(i * 5)) * S, .046, i, .10); });
      pos.needsUpdate = nor.needsUpdate = true;
    }, dispose() { g.dispose(); m.material.dispose(); } };
}
export function godPaints() { const g = new T.PlaneGeometry(1, 1); g.setAttribute('info', new T.Float32BufferAttribute(16, 4)); return [new T.Mesh(g, godPaint(drawn.map)), new T.Mesh(g, robePaint())]; }
