log(await ev(async () => { const g = __sky, l = []; g.set(1.5, 0, 31.6, Math.PI); g.cam.yaw = Math.PI; await VT.run(1); await BOT.go({ x: 2.4, y: 0, z: 30.6 }, { near: 0.6, sec: 5 }); await VT.run(0.6); l.push(g.offer?.label, g.offer?.name); return l; })); log(await ev(async () => { __sky.act(); await VT.run(1.5); return [K.btns(), __sky.resto.busy]; }));
await shot('h_sign');
