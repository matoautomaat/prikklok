// THE RING RACE: the rings. The NEXT one is big, gold and thick with a dark edge, the one after it white and thinner, the rest faint; what is behind you is gone at once. However far away,
// a ring stays so many points thick on your screen, and it takes no mist and no light of the hour: so it reads against sky, cloud, land and night. One draw, and one for the glow in the next ring.
import * as THREE from '../../../vendor/three-0.188.0/three-wok.min.js';
import { REACH } from '../rules/skyrace.js';

const { sin, max, min, tan, PI } = Math, OUT = '\n#include <tonemapping_fragment>\n#include <colorspace_fragment>\n';
//              colour     m thick  points thick (both half)  dark edge  how much you see of it
export const LOOK = { next: ['#ffc814', .34, 4.6, 1, 1], after: ['#ffffff', .2, 2.4, 1, .95], rest: ['#e6fbf4', .09, 1, 0, .5] };

function hoop(low) { // a circle of radius 1 with no thickness: the thickness comes in the shader, along the normal
  const n = low ? 36 : 56, m = low ? 6 : 8, p = [], q = [], idx = []; for (let i = 0; i <= n; i++) for (let k = 0; k <= m; k++) { const a = i / n * PI * 2, b = k / m * PI * 2, c = Math.cos(a), s = sin(a); p.push(c, s, 0); q.push(c * Math.cos(b), s * Math.cos(b), sin(b)); if (i && k) { const u = i * (m + 1) + k, v = u - m - 1; idx.push(v - 1, u - 1, v, u - 1, u, v); } }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(q, 3)); g.setIndex(idx); return g;
}
export function createHoops({ w, C }) {
  const root = new THREE.Group(), U = { point: { value: .002 } }, n = C.rings.length, g = hoop(w.tier === 'low'), look = new THREE.InstancedBufferAttribute(new Float32Array(n * 4), 4); look.setUsage(THREE.DynamicDrawUsage); g.setAttribute('look', look);
  const m = new THREE.ShaderMaterial({ uniforms: U, transparent: true, side: THREE.DoubleSide, forceSinglePass: true, toneMapped: false,
    vertexShader: 'attribute vec4 look; uniform float point; varying vec3 vN,vV,vC; varying vec2 vL; void main(){ vec4 c=modelViewMatrix*instanceMatrix*vec4(position,1.); float r=length(instanceMatrix[0].xyz); vec3 n=normalize((modelViewMatrix*instanceMatrix*vec4(normal,0.)).xyz); float t=min(max(look.x,look.y*point*-c.z),r*.2); c.xyz+=n*t; vN=n; vV=-c.xyz; vC=instanceColor; vL=look.zw; gl_Position=projectionMatrix*c; }',
    fragmentShader: `varying vec3 vN,vV,vC; varying vec2 vL; void main(){ float f=abs(dot(normalize(vN),normalize(vV))); float e=vL.x*(1.-smoothstep(.56,.7,f)); gl_FragColor=vec4(mix(vC+.25*vL.x*smoothstep(.9,1.,f),vec3(.055,.03,.012),e),vL.y); ${OUT} }` });
  const rings = new THREE.InstancedMesh(g, m, n), K = new THREE.Color(), O = new THREE.Object3D(); rings.setColorAt(0, K.set('#fff')); rings.frustumCulled = false; rings.name = 'skyrace.rings'; rings.renderOrder = 3; root.add(rings);
  // the side you come from shines softly, strongest in the middle: that is where to aim
  const gm = new THREE.ShaderMaterial({ uniforms: { k: { value: 0 } }, transparent: true, depthWrite: false, toneMapped: false, vertexShader: 'varying vec2 vP; void main(){ vP=position.xy; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }', fragmentShader: `uniform float k; varying vec2 vP; void main(){ float r=length(vP); gl_FragColor=vec4(1.,.86,.42,k*(.13+.3*smoothstep(.34,0.,r)+.14*smoothstep(.7,1.,r))); ${OUT} }` }), glow = new THREE.Mesh(new THREE.CircleGeometry(1, 32), gm); glow.name = 'skyrace.aim'; glow.renderOrder = 2; root.add(glow);
  const Q = C.rings.map(q => { O.position.set(q.x, q.y, q.z); O.lookAt(q.x - q.dx, q.y - q.dy, q.z - q.dz); return O.quaternion.clone(); });
  return {
    root, rings, glow,
    update(T, me) { // me: your flyer, or null
      const wide = me?.fx.glow > 0 ? 1.8 : 1, cam = w.camera, eye = cam.position, e = cam.matrixWorld.elements, tall = w.renderer.domElement.clientHeight || 400; U.point.value = 2 * tan(cam.fov * PI / 360) / tall; let on = 0; glow.visible = false;
      for (let i = 0; i < n; i++) {
        const q = C.rings[i], k = me ? i - me.next : i; if (me && (me.rings[i] || k < 0)) continue; /* flown through or missed: gone */ if (k > 5) break; /* five ahead are enough to see the way: on a long course the far ones cross each other */ const far = -((q.x - eye.x) * e[8] + (q.y - eye.y) * e[9] + (q.z - eye.z) * e[10]); if (far < -q.r * 2) continue;
        const [color, thick, points, edge, see] = k === 0 && me ? LOOK.next : k === 1 && me ? LOOK.after : LOOK.rest, r = q.r * REACH * wide * (k === 0 && me ? 1 + .03 * sin(T * 4) : 1); // as wide as what counts
        O.position.set(q.x, q.y, q.z); O.quaternion.copy(Q[i]); O.scale.setScalar(r); O.updateMatrix(); rings.setMatrixAt(on, O.matrix); rings.setColorAt(on, K.set(color)); look.setXYZW(on++, thick, points, edge, see);
        if (k === 0 && me) { glow.visible = far > 5; glow.position.copy(O.position); glow.quaternion.copy(O.quaternion); glow.scale.setScalar(r); gm.uniforms.k.value = max(0, min(1, (far - 5) / 14)); }
      }
      rings.count = on; rings.instanceMatrix.needsUpdate = rings.instanceColor.needsUpdate = look.needsUpdate = true;
    },
    dispose() { root.removeFromParent(); for (const q of [g, m, gm, glow.geometry, rings]) q.dispose(); },
  };
}
