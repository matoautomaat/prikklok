// The ice princess stands within reach too when you stand still and after a fight, so that "Carry" is there (web/sky/echo/snow/follow.js). The others: her_reach.test.mjs.
import test from 'node:test'; import assert from 'node:assert/strict';
import { makeCourse } from '../../web/sky/places/isles.js';
import { poseCourse } from '../../web/sky/kit.js';
import { createNav } from '../../web/sky/echo/nav.js';
import { createFollow } from '../../web/sky/echo/snow/follow.js';
import { REACH } from '../../web/sky/echo/carry.js';
test('you stand still, or a fight is over: within five seconds she is near enough to be taken in your arms', () => {
  const C = makeCourse({}); poseCourse(C, 0); const probe = createNav(C); let n = 0; const far = { still: [], fight: [] };
for (let gx = -40; gx <= 40; gx += 10) for (let gz = -40; gz <= 40; gz += 5) { const y = probe.floor(gx, gz, 9); if (!(y > -1e9) || !probe.free(gx, y + .3, gz, .45, null)) continue; n++;
  for (const kind of ['still', 'fight']) { const me = { x: gx, y, z: gz, vx: 0, vz: 0, yaw: n, ground: {} }; let fight = false; const root = { position: { x: 0, y: 0, z: 0 }, rotation: { y: 0 } }; const fig = { r: .3, h: 1.6, root, place(x, y, z, yaw) { Object.assign(root.position, { x, y, z }); fig.yaw = yaw; }, fade() {}, lookAt() {} };
    const cy = me.yaw + Math.PI, e = new Array(16).fill(0); e[12] = me.x + Math.sin(cy) * 4; e[13] = y + 2; e[14] = me.z + Math.cos(cy) * 4; e[8] = Math.sin(cy); e[10] = Math.cos(cy); e[0] = Math.cos(cy); e[2] = -Math.sin(cy); e[5] = 1;
    const F = createFollow({ C, me, w: { camera: { matrixWorld: { elements: e }, fov: 50, aspect: 2 } }, fight: () => fight }, fig, { side: -1 }); const p = { x: gx + 2, y, z: gz + 1 }; F.start({ ...p, yaw: 0 }); const run = s => { for (let i = 0; i < s * 60; i++) F.update(1 / 60); }; run(3); if (kind === 'fight') { fight = true; run(8); fight = false; } run(5);
    const q = F.b; far[kind].push([F.hidden ? 99 : Math.hypot(q.x - me.x, q.z - me.z), Math.abs(q.y - me.y), gx, gz]); F.dispose(); } }
assert.ok(n > 80, n + ' places');
  for (const k in far) { const bad = far[k].filter(v => v[0] > REACH || v[1] > 1.2); assert.ok(bad.length <= n * .04, `${k}: ${bad.length} of ${n} out of reach: ` + JSON.stringify(bad.map(b => b.map(v => +v.toFixed(1))))); }
});
