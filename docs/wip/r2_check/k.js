const gl=w.renderer.getContext(); const px=()=>{ w.render(1/60); const b=new Uint8Array(4); gl.readPixels(195,500,1,1,gl.RGBA,gl.UNSIGNED_BYTE,b); return [...b]; };
const l=[]; w.scene.traverse(o=>{ if((o.isMesh||o.isLine)&&o.visible) l.push(o); }); const p0=px(); say(p0);
for (const o of l) { o.visible=false; const p=px(); o.visible=true; if (Math.abs(p[0]-p0[0])+Math.abs(p[1]-p0[1])+Math.abs(p[2]-p0[2])>12) say([o.name,o.parent?.name,o.parent?.parent?.name,o.material?.name,p]); }
say(R.fade.now.map(b=>[(b.x-A.x).toFixed(2),(b.z-A.z).toFixed(2),b.hx,b.hz,b.r,b.y0-A.y,b.y1-A.y].join(' ')));
say(['walk?',g.at.x-A.x,g.at.y-A.y,g.at.z-A.z,w.camera.near,w.camera.position.y-A.y]);
