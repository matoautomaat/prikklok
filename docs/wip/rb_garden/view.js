// free lens: V = [[x,y,z],[tx,ty,tz],fov] in metres of the site; hides the buttons, the player and PLACE's stand-in
const s = document.createElement('style'); try { document.querySelectorAll('body *').forEach(e => { if (!e.querySelector('canvas') && e.tagName !== 'CANVAS') e.hidden = true; }); } catch {}
const R = g.resto, at = R.at; R.group.children.forEach(o => { o.visible = false; Object.defineProperty(o, 'visible', { get: () => false, set() {} }); });
const c = g.w.camera; window.__V = V; if (!g.w.__r) { const look = g.w.look, r = look.render; g.w.__r = 1; look.render = (...a) => { const [p, t, f] = window.__V; c.position.set(at.x + p[0], at.y + p[1], at.z + p[2]); c.fov = f || 55; c.updateProjectionMatrix(); c.lookAt(at.x + t[0], at.y + t[1], at.z + t[2]); c.updateMatrixWorld(true); look.follow?.(at.x + t[0], at.y, at.z + t[2]); return r(...a); }; }
await nap(1500); return JSON.stringify(g.w.renderer.info.render);
