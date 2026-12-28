// Twelve angles of her face under the light of the film: node tests/sky/snow/faces.cjs out.png [--at 81.7]   (server and Playwright as in sheet.cjs)
const { open } = require('./page.cjs'), fs = require('fs'), path = require('path'), { execFileSync } = require('child_process'), a = process.argv.slice(2), T = a[1] === '--at' ? +a[2] : 81.7;
(async () => { const dir = fs.mkdtempSync(path.join(require('os').tmpdir(), 'faces-')), { b, p, bad } = await open({ width: 560, height: 560, tier: 'medium', port: 8093 }), names = [];
  for (const up of [.22, .05, -.12]) for (const turn of [-50, -22, 8, 34]) { await p.evaluate(async ([T, up, turn]) => { const w = __sky.w, wait = () => new Promise(r => requestAnimationFrame(() => requestAnimationFrame(r))); F.film.pose(T); await wait(); F.film.pose(T); const P = F.eira.P, h = P.at('face'), g = P.yaw + turn * Math.PI / 180, c = w.camera; c.position.set(h.x + 1.25 * Math.sin(g), h.y + up, h.z + 1.25 * Math.cos(g)); c.fov = 27; c.updateProjectionMatrix(); c.lookAt(h.x, h.y - .03, h.z); c.updateMatrixWorld(); F.eira.update(0); await wait(); }, [T, up, turn]); const f = path.join(dir, names.length + '.png'); await p.screenshot({ path: f }); names.push([f, `${turn} deg, ${up > 0 ? '+' : ''}${Math.round(up * 100)} cm`]); }
  await b.close(); execFileSync('python3', ['-c', `
import json,sys
from PIL import Image,ImageDraw
L=json.loads(sys.argv[1]); S=Image.new('RGB',(4*420,3*420))
for i,(f,t) in enumerate(L):
  im=Image.open(f).convert('RGB').resize((420,420),Image.LANCZOS); d=ImageDraw.Draw(im); d.rectangle((0,0,8*len(t),14),fill='#0b1a30'); d.text((3,1),t,fill='#fff'); S.paste(im,(i%4*420,i//4*420))
S.save(sys.argv[2])`, JSON.stringify(names), a[0]]); console.log(bad.length ? bad.slice(0, 3) : 'no errors'); })().catch(e => { console.error(e); process.exit(1); });
