const fs = process.getBuiltinModule('fs'); await open('lang=nl&film=0&hour=0.9&tier=medium&place=haunt'); await ev('(async () => {' + fs.readFileSync('plan.js', 'utf8') + '})()');
await ev(async () => { const g = __sky; g.set(-5.9, 0.6, -19.9, -1.8); g.cam.yaw = -1.8; await VT.run(1); g.act(); await VT.run(6); }); await shot('z_b5');
