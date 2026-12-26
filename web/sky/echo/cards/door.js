// WOLKENTUIN: the door in the castle. Behind it lie the endless rooms (echo/depths/enter.js); until then it was the card castle, whose files,
// saves and tests stay (stage.js, table.js), only nothing opens it any more. One stands in the gate hall of the castle, against the wall beside the way to the great hall, and the
// same door stands in the village before the gate, so nobody has to climb for it. What is behind it is only fetched when somebody goes in. You yourself stay standing where you are: going out is opening your eyes again.
//
//   const D = createDoor(X, { F0, DZ, relight })     D.near  D.busy  D.update(dt, now)  D.go()  D.leave()  D.dispose()
import * as THREE from '../../../vendor/three-0.188.0/three-wok.min.js';

const { sin, cos, PI, hypot, abs, min, atan2 } = Math, IN = 0.8, UP = 1.95; // half as wide as the way in, and how high its arch begins

// many shapes with a colour each, as one shape
export function fuse(list) {
  const P = [], N = [], C = [], T = [], c = new THREE.Color(); for (const [g0, color, at = [0, 0, 0], ry = 0, uv = null] of list) {
    const g = g0.index ? g0.toNonIndexed() : g0; g.rotateY(ry); g.translate(...at); c.set(color); const p = g.attributes.position, t = g.attributes.uv; P.push(...p.array); N.push(...g.attributes.normal.array);
    for (let i = 0; i < p.count; i++) { C.push(c.r, c.g, c.b); T.push(uv ? uv[0] + t.getX(i) * uv[2] : 0, uv ? uv[1] + t.getY(i) * uv[3] : 0); } if (g !== g0) g0.dispose(); g.dispose();
  }
  const o = new THREE.BufferGeometry(); for (const [k, a, n] of [['position', P, 3], ['normal', N, 3], ['color', C, 3], ['uv', T, 2]]) o.setAttribute(k, new THREE.Float32BufferAttribute(a, n)); o.computeBoundingSphere(); return o;
}
export const box = (w, h, d) => new THREE.BoxGeometry(w, h, d), tube = (a, b, h, n = 10) => new THREE.CylinderGeometry(a, b, h, n);

// ---- the picture: at the left what you see through the door, at the right the board and the paper of the lanterns
const roundRect = (g, x, y, w, h, r) => { g.beginPath(); g.moveTo(x + r, y); g.arcTo(x + w, y, x + w, y + h, r); g.arcTo(x + w, y + h, x, y + h, r); g.arcTo(x, y + h, x, y, r); g.arcTo(x, y, x + w, y, r); g.closePath(); };
function card(g, x, y, w, a, back, sign) { // one paper lantern, drawn turned by a (they were cards when the card castle stood behind this door)
  g.save(); g.translate(x, y); g.rotate(a); const h = w * 1.2; g.shadowColor = 'rgba(60,20,10,.35)'; g.shadowBlur = w * 0.12; g.fillStyle = back; g.beginPath(); g.ellipse(0, 0, w * 0.5, h * 0.46, 0, 0, PI * 2); g.fill(); g.shadowBlur = 0; g.strokeStyle = 'rgba(255,240,200,.45)'; g.lineWidth = w * 0.03; for (const r of [0.18, 0.36]) { g.beginPath(); g.ellipse(0, 0, w * r, h * 0.46, 0, 0, PI * 2); g.stroke(); } g.fillStyle = '#5a3226'; g.fillRect(-w * 0.22, -h * 0.52, w * 0.44, h * 0.09); g.fillRect(-w * 0.22, h * 0.43, w * 0.44, h * 0.09); g.fillStyle = '#e8b048'; g.fillRect(-w * 0.03, h * 0.52, w * 0.06, h * 0.2);
  g.fillStyle = '#ffe2a0'; g.strokeStyle = '#ffe2a0'; g.lineWidth = w * 0.06; g.beginPath(); if (sign === 'star') for (let i = 0; i < 10; i++) { const r = i % 2 ? w * 0.11 : w * 0.26, q = i * PI / 5 - PI / 2; g.lineTo(cos(q) * r, sin(q) * r); } else if (sign === 'moon') { g.arc(0, 0, w * 0.24, 0.5, 5.2); g.arc(w * 0.12, -w * 0.03, w * 0.19, 5, 0.75, true); } else if (sign === 'flame') { g.moveTo(0, -w * 0.32); g.bezierCurveTo(w * 0.34, 0, w * 0.2, w * 0.3, 0, w * 0.3); g.bezierCurveTo(-w * 0.26, w * 0.3, -w * 0.24, 0, 0, -w * 0.32); } else { g.moveTo(0, w * 0.27); g.bezierCurveTo(-w * 0.5, -w * 0.05, -w * 0.2, -w * 0.38, 0, -w * 0.12); g.bezierCurveTo(w * 0.2, -w * 0.38, w * 0.5, -w * 0.05, 0, w * 0.27); } g.closePath(); g.fill(); g.restore();
}
function picture(words) {
  const k = document.createElement('canvas'), g = k.getContext?.('2d'); if (!g) return null; k.width = k.height = 512; // (a test has no canvas)
  { // a corridor full of evening light, with cards that float in it
    const W = 256, H = 448, q = g.createRadialGradient(128, 205, 8, 128, 215, 260); q.addColorStop(0, '#fffbe6'); q.addColorStop(0.22, '#ffe39a'); q.addColorStop(0.55, '#f29a4a'); q.addColorStop(1, '#8a3226'); g.fillStyle = q; g.fillRect(0, 0, W, H);
    g.save(); g.beginPath(); g.rect(0, 0, W, H); g.clip(); g.fillStyle = 'rgba(122,40,36,.42)'; for (const [a, b] of [[0, 46], [70, 88]]) { g.beginPath(); g.moveTo(a, H); g.lineTo(a, 60); g.lineTo(b, 118); g.lineTo(b, 300); g.closePath(); g.fill(); g.beginPath(); g.moveTo(W - a, H); g.lineTo(W - a, 60); g.lineTo(W - b, 118); g.lineTo(W - b, 300); g.closePath(); g.fill(); }
    const r = g.createLinearGradient(0, 290, 0, H); r.addColorStop(0, '#f6b45c'); r.addColorStop(1, '#b8382e'); g.fillStyle = r; g.beginPath(); g.moveTo(112, 292); g.lineTo(144, 292); g.lineTo(226, H); g.lineTo(30, H); g.closePath(); g.fill();
    for (const [x, y, s] of [[60, 104, 15], [196, 104, 15], [93, 150, 9], [163, 150, 9]]) { const l = g.createRadialGradient(x, y, 1, x, y, s * 2.4); l.addColorStop(0, 'rgba(255,250,220,1)'); l.addColorStop(0.35, 'rgba(255,214,120,.9)'); l.addColorStop(1, 'rgba(255,170,80,0)'); g.fillStyle = l; g.fillRect(x - s * 3, y - s * 3, s * 6, s * 6); }
    card(g, 82, 246, 36, -0.35, '#4d6fb4', 'moon'); card(g, 172, 226, 40, 0.3, '#c4473c', 'flame'); card(g, 128, 176, 28, 0.06, '#3f8f7a', 'heart'); card(g, 118, 330, 48, -0.12, '#7a549e', 'star'); g.restore();
  }
  { // the board: a fan of three cards and the name
    g.fillStyle = '#7a4a2c'; g.fillRect(256, 0, 256, 96); g.fillStyle = '#8f5a36'; for (let i = 0; i < 4; i++) g.fillRect(256, 4 + i * 24, 256, 18); g.strokeStyle = '#f0c36a'; g.lineWidth = 5; roundRect(g, 262, 6, 244, 84, 12); g.stroke();
    card(g, 284, 52, 26, -0.38, '#4d6fb4', 'moon'); card(g, 316, 52, 26, 0.38, '#c4473c', 'flame'); card(g, 300, 47, 29, 0, '#3f8f7a', 'star');
    g.fillStyle = '#fff0cc'; g.textAlign = 'center'; g.textBaseline = 'middle'; let s = 44; do g.font = `700 ${s -= 2}px "Noto Serif SC", "Songti SC", "STSong", Georgia, serif`; while (g.measureText(words).width > 158 && s > 14); g.fillText(words, 418, 50);
  }
  { const l = g.createRadialGradient(320, 176, 4, 320, 176, 80); l.addColorStop(0, '#fffbe0'); l.addColorStop(0.5, '#ffd27a'); l.addColorStop(1, '#ee7f3c'); g.fillStyle = l; g.fillRect(256, 112, 128, 128); g.strokeStyle = 'rgba(180,70,40,.5)'; g.lineWidth = 2; for (let i = 0; i < 6; i++) { g.beginPath(); g.moveTo(256 + i * 25.6, 112); g.lineTo(256 + i * 25.6, 240); g.stroke(); } } // paper
  g.fillStyle = '#c4473c'; g.fillRect(384, 112, 128, 128); card(g, 448, 176, 78, 0, '#c4473c', 'star'); // the card that floats beside the door
  const t = new THREE.CanvasTexture(k); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; return t;
}
const uvOf = (x, y, w, h) => [x / 512, 1 - (y + h) / 512, w / 512, h / 512];

// ---- the door: an arch of light stone, red cloth held open at both sides, a little blue roof with a lantern at each end
function arch(w, h, d, hole) { const s = new THREE.Shape(); const run = (q, r, top) => { q.moveTo(-r, 0); q.lineTo(-r, top); q.absarc(0, top, r, PI, 0, true); q.lineTo(r, 0); q.closePath(); }; run(s, w, h); if (hole) { const q = new THREE.Path(); q.moveTo(-hole, 0.001); q.lineTo(hole, 0.001); q.lineTo(hole, h); q.absarc(0, h, hole, 0, PI, false); q.closePath(); s.holes.push(q); } return new THREE.ExtrudeGeometry(s, { depth: d, bevelEnabled: true, bevelSize: 0.03, bevelThickness: 0.03, bevelSegments: 1, curveSegments: 12 }); }
function cloth(side) { // a curtain that hangs from the arch and is held to the side at a third of its height
  const g = new THREE.PlaneGeometry(1, 1, 14, 16), p = g.attributes.position; for (let i = 0; i < p.count; i++) { const u = p.getX(i) + 0.5, v = p.getY(i) + 0.5, tie = Math.exp(-(((v - 0.36) / 0.17) ** 2)), wide = (v > 0.36 ? 0.24 + 0.5 * ((v - 0.36) / 0.64) ** 1.5 : 0.24 + 0.12 * (0.36 - v) / 0.36) * (1 - 0.35 * tie), x = IN - u * wide, top = UP + Math.sqrt(Math.max(0, IN * IN - x * x)); p.setXYZ(i, side * x, 0.04 + v * (top - 0.04), 0.17 + sin(u * 17) * 0.035 * (1 - 0.4 * tie)); }
  if (side > 0) { const q = g.index.array; for (let i = 0; i < q.length; i += 3) [q[i], q[i + 1]] = [q[i + 1], q[i]]; } g.computeVertexNormals(); return g;
}
function shapes() {
  const stone = [[arch(1.13, UP, 0.24, IN), '#e6d3b0']], soft = [[cloth(1), '#b93a34'], [cloth(-1), '#b93a34']], light = [];
  for (const s of [-1, 1]) { stone.push([box(0.46, 0.2, 0.36), '#d2bb94', [s * 0.97, 0.1, 0.15]], [box(0.46, 0.13, 0.34), '#f0dfbe', [s * 0.97, UP, 0.14]]); soft.push([tube(0.035, 0.035, 0.44, 6), '#f0c36a', [s * 0.66, 0.74, 0.22]]); soft.at(-1)[0].rotateZ(PI / 2 + s * 0.5); }
  stone.push([box(0.3, 0.42, 0.34), '#f0c36a', [0, UP + 0.98, 0.17]], [new THREE.CylinderGeometry(1.25, 1.35, 0.06, 20, 1, false, -PI / 2, PI), '#d8c4a0', [0, 0.02, 0.2]]);
  { const s = new THREE.Shape(); s.moveTo(-1.62, 0); s.quadraticCurveTo(-0.8, 0.14, 0, 0.62); s.quadraticCurveTo(0.8, 0.14, 1.62, 0); s.lineTo(1.5, -0.1); s.quadraticCurveTo(0.7, 0.04, 0, 0.46); s.quadraticCurveTo(-0.7, 0.04, -1.5, -0.1); s.closePath(); soft.push([new THREE.ExtrudeGeometry(s, { depth: 0.62, bevelEnabled: false, curveSegments: 6 }), '#3f6fae', [0, 3.78, 0]], [box(2.7, 0.12, 0.2), '#8f5a36', [0, 3.7, 0.2]], [new THREE.SphereGeometry(0.1, 10, 8), '#f0c36a', [0, 4.46, 0.32]]); }
  soft.push([box(2.12, 0.62, 0.08), '#6b3f26', [0, 3.36, 0.3]]); for (const s of [-1, 1]) soft.push([tube(0.012, 0.012, 0.36, 4), '#5a3a28', [s * 1.42, 3.5, 0.42]], [tube(0.1, 0.1, 0.05, 10), '#5a3226', [s * 1.42, 3.33, 0.42]], [tube(0.1, 0.1, 0.05, 10), '#5a3226', [s * 1.42, 2.93, 0.42]], [tube(0.012, 0.03, 0.2, 5), '#c4473c', [s * 1.42, 2.8, 0.42]]);
  { const s = new THREE.Shape(); s.moveTo(-IN, 0); s.lineTo(-IN, UP); s.absarc(0, UP, IN, PI, 0, true); s.lineTo(IN, 0); s.closePath(); const g = new THREE.ShapeGeometry(s, 12), t = g.attributes.uv, H = UP + IN; for (let i = 0; i < t.count; i++) t.setXY(i, t.getX(i) / (IN * 2) + 0.5, t.getY(i) / H); light.push([g, '#ffffff', [0, 0, 0.06], 0, uvOf(2, 2, 252, 444)]); }
  light.push([new THREE.PlaneGeometry(2.04, 0.56 + 0.02), '#ffffff', [0, 3.36, 0.345], 0, uvOf(257, 1, 254, 94)]); for (const s of [-1, 1]) { const g = new THREE.SphereGeometry(0.21, 12, 8); g.scale(1, 0.95, 1); light.push([g, '#ffffff', [s * 1.42, 3.13, 0.42], 0, uvOf(258, 114, 124, 124)]); }
  return { stone: fuse(stone), soft: fuse(soft), light: fuse(light) };
}

export function createDoor(X, { F0, DZ, relight = null }) {
  const { w, t, p } = X; t.add?.({ 'dp.door': ['Lantern Deep', '灯笼深境'] }); const look = w.look, AT = [{ x: -4.75, y: F0, z: DZ - 25.7, yaw: 0, in: true }, { x: 7.6, y: X.C.solids[0].top(7.6, 25.6), z: 25.6, yaw: -0.6 }]; let near = null, busy = false, room = null, gone = false, coming = null, back = 0; // back: so many seconds after you came out the button is for this door, also when a creature comes to look
  const map = picture(t('dp.door')), S = shapes(), flat = fuse([[new THREE.PlaneGeometry(0.36, 0.5), '#ffffff', [0, 0, 0], 0, uvOf(400, 114, 96, 124)]]);
  const M = { stone: look.toon({ kind: 'stone', vertexColors: true }), soft: look.toon({ kind: 'cloth', vertexColors: true }), light: look.toon({ kind: 'plain', map, vertexColors: true, glow: 0.8 }), card: look.toon({ kind: 'plain', map, vertexColors: true, glow: 0.55, side: THREE.DoubleSide }) };
  const m4 = new THREE.Matrix4(), q4 = new THREE.Quaternion(), e3 = new THREE.Euler(), v3 = new THREE.Vector3(), one = new THREE.Vector3(1, 1, 1), N = 4;
  const doors = AT.map(a => { const g = new THREE.Group(); g.name = 'card_door'; for (const k of ['stone', 'soft', 'light']) { const m = new THREE.Mesh(S[k], M[k]); m.name = k; m.castShadow = k !== 'light'; m.receiveShadow = k !== 'light'; g.add(m); } const c = new THREE.InstancedMesh(flat, M.card, N); c.frustumCulled = false; c.name = 'cards'; g.add(c); g.position.set(a.x, a.y, a.z); g.rotation.y = a.yaw; g.visible = false; w.scene.add(g); return { a, g, c }; });
  let wall = null; { const a = AT[1], b = X.C.more?.({ kind: 'cyl', look: 'none', wall: true, x: a.x - sin(a.yaw) * 0.35, z: a.z - cos(a.yaw) * 0.35, y: a.y + 3.4, r: 0.85, h: 3.4 }); wall = b || null; }

  // ---- in and out
  const leave = () => { const r = room; room = null; r?.end(); };
  async function go() {
    if (busy || gone) return; busy = true; const d = AT.reduce((a, b) => (hypot(p.x - a.x, p.z - a.z) + abs(p.y - a.y) < hypot(p.x - b.x, p.z - b.z) + abs(p.y - b.y) ? a : b)); if (hypot(d.x - p.x, d.z - p.z) > 0.3) p.yaw = atan2(d.x - p.x, d.z - p.z); X.sound?.play?.('door', { vol: 0.8, at: [d.x, d.y + 1, d.z] }); coming = d;
    try {
      await X.show(async () => {
        let end; const over = new Promise(r => { end = r; }); let deep = null; const me = room = { end };
        try {
          const wicks = /[?&]wicks\b/.test(globalThis.location?.search || ''), make = wicks ? (await import('../wicks/enter.js')).createWicks : (await import('../depths/enter.js')).createDepths; /* WICKS: only with ?wicks until it is finished */ if (room !== me || gone) return; deep = me.deep = make(X); await Promise.race([deep.enter(), over]); if (room !== me || gone) return; me.inside = true;
          coming = null; await Promise.race([deep.play(), over]);
        } finally { try { await deep?.leave(); } finally { relight?.(); if (room === me) room = null; } }
      }, 1e9);
    } finally { leave(); busy = false; coming = null; back = 30; if (!gone) X.sound?.play?.('door', { vol: 0.5, pitch: 1.15 }); }
  }
  function update(dt, now) {
    const at = X.me; near = null; if (!busy) back -= dt;
    for (const o of doors) {
      const a = o.a, d = hypot(at.x - a.x, at.z - a.z), on = !room?.inside /* the door stays until you see the room: no bare wall before you */ && d < (a.in ? 24 : 70) && abs(at.y - a.y) < (a.in ? 5 : 30); if (o.g.visible !== on) o.g.visible = on; if (!on) continue;
      if (d < 22) for (let i = 0; i < N; i++) { const k = i * 1.7, r = coming === a ? 1 : 0; e3.set(sin(now * 0.8 + k) * 0.25, now * (0.5 + 0.12 * i) + k, sin(now * 0.6 + k * 2) * 0.2); v3.set((i % 2 ? 1 : -1) * (1.12 + 0.12 * sin(k)) + 0.08 * sin(now * 0.7 + k), 1.35 + 0.42 * i + 0.1 * sin(now * 1.1 + k), 0.5 + 0.1 * cos(now * 0.9 + k) + r * 0.1); o.c.setMatrixAt(i, m4.compose(v3, q4.setFromEuler(e3), one)); } o.c.instanceMatrix.needsUpdate = true;
      const x = a.x + sin(a.yaw) * 0.8, z = a.z + cos(a.yaw) * 0.8, q = hypot(p.x - x, p.z - z); if (!busy && p.ground && q < 3.2 && abs(p.y - a.y) < 1.6 && (p.x - a.x) * sin(a.yaw) + (p.z - a.z) * cos(a.yaw) > 0 /* before it: behind that wall, in the great hall, stands a guard with a button of his own */) near = { id: 'cards', d: back > 0 ? q * 0.1 - 5 : q * 0.6, x: a.x, z: a.z, icon: 'lantern', label: t('dp.door'), use: go };
    }
  }
  return {
    get near() { return near; }, get busy() { return busy; }, get room() { return room; }, AT, update, go, leave, lamp: { x: AT[0].x, y: F0 + 2.4, z: AT[0].z + 1.1 },
    dispose() { gone = true; leave(); for (const o of doors) { o.g.removeFromParent(); o.c.dispose(); } for (const k in S) S[k].dispose(); flat.dispose(); map?.dispose(); wall?.away?.(); },
  };
}
