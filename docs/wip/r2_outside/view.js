// free lens: V = [[x,y,z],[tx,ty,tz],fov] in metres of the site; hides the buttons and the player
document.querySelectorAll('body *').forEach(e => { if (!e.querySelector('canvas') && e.tagName !== 'CANVAS') e.hidden = true; });
const R = g.resto, at = R.at; R.group.children.forEach(o => { if (!/resto:/.test(o.name) || (/crowd/.test(o.name) && !window.__crowd)) { o.visible = false; Object.defineProperty(o, 'visible', { get: () => false, set() {}, configurable: true }); } });
const c = g.w.camera; window.__V = V; const mid = V[3] || [V[0][0], V[0][2]]; g.set(at.x + mid[0], at.y + 0.2, at.z + mid[1], 0);
if (!g.w.__r) { const look = g.w.look, r = look.render; g.w.__r = 1; look.render = (...a) => { const [p, t, f] = window.__V; c.position.set(at.x + p[0], at.y + p[1], at.z + p[2]); c.fov = f || 55; c.updateProjectionMatrix(); c.lookAt(at.x + t[0], at.y + t[1], at.z + t[2]); c.updateMatrixWorld(true); look.follow?.(at.x + t[0], at.y, at.z + t[2]); look.U.me.value.set(c.position.x, c.position.y - 1.7, c.position.z); return r(...a); }; }
await nap(1600); return JSON.stringify(g.w.renderer.info.render);
