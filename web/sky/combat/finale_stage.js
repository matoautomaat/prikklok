// THE EMPTY STAGE of a long film (finale.js): the real giant, and you if you like, without the island round them. Used by finale_37.js, finale_40.js and finale_47.js.
//   const stage = openStage(S, 37, { me: true, bones(B) {} })     in make(); bones: after your pose, to lift you; stage.close() in dispose(); stage.step() first of all in step()
// After it a shot on 'space' counts like one on 'foe' (the feet of the giant, z towards you, 1 = a seventh of its height), always with +x on the same side, and S.space
// lies on those numbers too: what you build there stands round the giant. The giant and you are lit by the lamps of the island, so nothing is compiled anew.
import * as T from '../../vendor/three-0.188.0/three-wok.min.js';
import { BONES } from './spell_pose.js';
const FAR = 1 << 21, HIGH = 400 /* the stage lies so far above the island, so no dust of the one hangs in the other */, q = new T.Quaternion(), q2 = new T.Quaternion(), e = new T.Euler(), c = new T.Vector3(), d = new T.Vector3();

export function openStage(S, id, { me = false, bones = null } = {}) {
  BONES.finale = (B, a, t, w, q) => { if (a.t < 1) a.t = 1; /* the pose of the film counts from here on: at 0 the body keeps the last one of the fight */ a.yaw = S.me.yaw; bones?.(B, a, t, w, q); };
  const K = S.kit, to = S.to, f = S.foe, G = S.space, was = new Map(), lamps = [];
  const high = () => (S.def.shots.find(s => S.t < s.to) || S.def.shots.at(-1)).on === 'space' ? HIGH : 0; // on the island the same numbers and S.space lie round the real place
  S.to = (on, x, y, z, out) => { if (on !== 'space') return to(on, x, y, z, out); const s = S.sideways; S.sideways = -1; try { to('foe', x, y, z, out); out.y += high(); return out; } finally { S.sideways = s; } };
  G.position.copy(f.p).sub(G.parent.position); const base = G.position.y; G.rotation.y = S.me.yaw + Math.PI; G.scale.setScalar(f.k); G.updateMatrixWorld(true);
  S.w.scene.traverse(o => { if (o.isLight && !(o.layers.mask & FAR)) { lamps.push(o); o.layers.mask |= FAR; } });
  const add = root => root?.traverse(o => { if (!o.layers.mask || o.layers.mask & FAR) return; if (!was.has(o)) was.set(o, 1); o.layers.mask |= FAR; });
  K.as(id); const dye = v => K.dye(v), stage = {
    dye, far: false, get body() { return K.beast(f.e); }, // dye: a colour in the own colour of who casts it
    step() { const shot = S.def.shots.find(s => S.t < s.to) || S.def.shots.at(-1); stage.far = shot.on === 'space'; G.position.y = base + high(); G.updateMatrixWorld(true); if (stage.far) { const r = stage.body?.root; add(r); if (r) { r.position.y += HIGH; r.updateMatrixWorld(true); } if (me) { K.you.root.position.y += HIGH; add(K.you.root); for (const o of S.w.scene.children) if (o.name === 'spell-body') add(o); } } return stage.far; },
    show(o, where = 'far') { o.visible = where !== 'no' && (where === 'both' || (where === 'far') === stage.far); o.layers.mask = where === 'both' ? FAR | 1 : where === 'far' ? FAR : 1; }, // 'far' the empty stage, 'near' the island, 'both', 'no'
    // the giant somewhere else than where it stands, turned round its middle (radians); every picture anew. x y z: numbers of 'foe'
    put(x, y, z, pitch = 0, yaw = 0, roll = 0) { const r = stage.body?.root; if (!r) return; S.to('space', x, y, z, d).sub(S.to('space', 0, 0, 0, c)); r.position.add(d); q.setFromEuler(e.set(pitch, yaw, roll)); q2.copy(G.quaternion); q.premultiply(q2).multiply(q2.invert()); c.set(0, f.tall * .45, 0); d.copy(c).applyQuaternion(q); r.position.add(c).sub(d); r.quaternion.premultiply(q); r.updateMatrixWorld(true); },
    shake: m => { if (!S.reduced) S.shake(m); },
    close() { delete BONES.finale; S.to = to; for (const o of was.keys()) o.layers.mask &= ~FAR; for (const o of lamps) o.layers.mask &= ~FAR; },
  };
  return stage;
}
// The sky round everything: a ball round the lens. `paint`: the body of `vec3 sky(vec3 p)`, p: where you look, in the numbers of the stage; h(vec3), n(vec3), star(p, size, few) are there.
export const NOISE = `float h(vec3 p){return fract(sin(dot(p,vec3(12.99,78.23,37.72)))*43758.5);} float n(vec3 p){vec3 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(mix(h(i),h(i+vec3(1,0,0)),f.x),mix(h(i+vec3(0,1,0)),h(i+vec3(1,1,0)),f.x),f.y),mix(mix(h(i+vec3(0,0,1)),h(i+vec3(1,0,1)),f.x),mix(h(i+vec3(0,1,1)),h(i+vec3(1,1,1)),f.x),f.y),f.z);}
float star(vec3 p,float s,float k){vec3 q=p*s,i=floor(q);float r=h(i);vec3 f=fract(q)-.5-(vec3(h(i+3.),h(i+5.),h(i+7.))-.5)*.6;return step(k,r)*smoothstep(.16,.0,length(f))*(.4+.6*h(i+11.));}`;
export function dome(S, paint, uniforms = {}, head = '') {
  const u = { t: { value: 0 }, dim: { value: 1 }, ...uniforms }, m = new T.Mesh(new T.SphereGeometry(800, 20, 14), new T.ShaderMaterial({ side: T.BackSide, depthWrite: false, toneMapped: false, uniforms: u, vertexShader: 'varying vec3 d;void main(){d=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
    fragmentShader: `varying vec3 d;uniform float t,dim;${NOISE}${head} vec3 sky(vec3 p){${paint}} void main(){gl_FragColor=vec4(sky(normalize(d))*dim,1.);
    #include <colorspace_fragment>
    }` }));
  m.frustumCulled = false; m.renderOrder = -9; S.space.add(m); m.u = u; m.follow = () => { m.position.copy(S.kit.camera.position); S.space.worldToLocal(m.position); m.scale.setScalar(1 / S.foe.k); u.t.value = S.t; }; return m;
}
