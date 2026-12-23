import fs from 'node:fs';
const src = fs.readFileSync('/home/user/prikklok-kin/web/sky/look.js', 'utf8'), i = src.indexOf('function brushPicture()'), j = src.indexOf('\n}\n', i);
const f = new Function('clamp', src.slice(i, j).replace(/const t = new THREE[\s\S]*$/, 'return d; }') + '; return brushPicture();'); fs.writeFileSync('brush.bin', f((v, a = 0, b = 1) => Math.max(a, Math.min(b, v))));
const m = await import('/home/user/prikklok-kin/web/sky/stars.js?' + Date.now()), c = m.catalogue(); fs.writeFileSync('stars.bin', new Uint8Array(Float32Array.from([...c.pos, ...c.a]).buffer)); fs.writeFileSync('sky.json', JSON.stringify({ n: c.a.length / 4, band: m.BAND, figs: m.FIGURES }));
