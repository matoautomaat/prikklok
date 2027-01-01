// The heads of the animals on the maps and in the book: web/sky/assets/animal_icons.webp, 5 x 4 cells of 96 dots on nothing, each painted from our own model (echo/beasts.js) in the page itself.
// Another model, or a new kind (then also IDS and a cut here)? NODE_PATH=$(npm root -g) node tests/sky/tools/animal_icons.cjs, then node art/sky/files.mjs. Takes about two minutes without a graphics card.
const { open } = require('./crawl.cjs'), { writeFileSync } = require('fs'), { join } = require('path');
// where the head is in a picture of 256 dots of the whole animal: [left, top, size]
const CUT = { vonkel: [58, 32, 84], theepo: [60, 34, 122], porsela: [10, 24, 218], zijdra: [62, 66, 104], bambas: [52, 40, 146], mosso: [30, 32, 140], vliero: [80, 58, 78], tingel: [64, 4, 112], dakko: [46, 58, 128], geodor: [52, 4, 144], lumi: [48, 6, 156], inkra: [60, 4, 108], kwaki: [46, 12, 158], zegella: [36, 28, 156], lotil: [26, 62, 132], snippo: [36, 6, 160], trommo: [54, 6, 152], oeli: [46, 8, 162], lampio: [44, 42, 156], sleet: [70, 6, 94] };
const paint = async CUT => {
  const at = s => new URL(s, location.href).href, THREE = await import(at('../vendor/three-0.188.0/three-wok.min.js')), { sizeOf } = await import(at('echo/faces.js')), B = __sky.parts.beasts, R = __sky.w.renderer, N = 768, k = N / 256, S = new THREE.Scene(), ids = Object.keys(CUT);
  S.add(new THREE.HemisphereLight(0xffffff, 0xcfc6b8, 2.6)); const L = new THREE.DirectionalLight(0xffffff, 1.8); L.position.set(1, 2, 3); S.add(L);
  const rt = new THREE.WebGLRenderTarget(N, N, { samples: 4 }), cam = new THREE.PerspectiveCamera(20, 1, 0.1, 100), sheet = document.createElement('canvas'); rt.texture.colorSpace = THREE.SRGBColorSpace; sheet.width = 480; sheet.height = 384; const g = sheet.getContext('2d'); g.imageSmoothingQuality = 'high';
  for (const [i, id] of ids.entries()) {
    await B.load(id); const b = B.make(id, 0, { hue: 'plain' }); b.place(0, 0, 0, 0); b.shade?.(0); S.add(b.root); b.root.visible = true; B.update(0.02, 1, cam); S.updateMatrixWorld(true);
    const z = sizeOf(b.root, 0, 0, 0) || { lo: 0, hi: b.h, r: b.r }, d = 1.12 * Math.max(z.hi - z.lo, z.r * 1.7) / (2 * Math.tan(Math.PI / 18)), m = (z.lo + z.hi) / 2; cam.position.set(Math.sin(0.35) * d, m + d * 0.1, Math.cos(0.35) * d); cam.lookAt(0, m, 0); cam.updateMatrixWorld();
    const o = R.getRenderTarget(), c = R.getClearColor(new THREE.Color()), al = R.getClearAlpha(), px = new Uint8Array(N * N * 4); R.setClearColor(0, 0); R.setRenderTarget(rt); R.clear(); R.render(S, cam); R.readRenderTargetPixels(rt, 0, 0, N, N, px); R.setRenderTarget(o); R.setClearColor(c, al); S.remove(b.root); B.free(b);
    const e = document.createElement('canvas'); e.width = e.height = N; const q = e.getContext('2d'), im = q.createImageData(N, N); for (let y = 0; y < N; y++) im.data.set(px.subarray((N - 1 - y) * N * 4, (N - y) * N * 4), y * N * 4); q.putImageData(im, 0, 0);
    const [x, y, s] = CUT[id].map(v => v * k), X = i % 5 * 96, Y = Math.floor(i / 5) * 96; g.save(); g.beginPath(); g.rect(X, Y, 96, 96); g.clip(); g.filter = 'saturate(1.15) contrast(1.06)'; g.drawImage(e, x, y, s, s, X, Y, 96, 96); g.restore(); }
  rt.dispose(); return sheet.toDataURL('image/webp', 0.86);
};
(async () => { const G = await open({ place: 'isles', size: '844x390', wait: 500 }); for (let i = 0; i < 60 && !await G.p.evaluate(() => !!__sky.parts.beasts); i++) await G.p.waitForTimeout(500);
  const v = await G.p.evaluate(`(${paint})(${JSON.stringify(CUT)})`), b = Buffer.from(v.split(',')[1], 'base64'); writeFileSync(join(__dirname, '../../../web/sky/assets/animal_icons.webp'), b); console.log(`${Object.keys(CUT).length} animals, ${b.length} bytes`); process.exit(0); })().catch(e => { console.error(e); process.exit(1); });
