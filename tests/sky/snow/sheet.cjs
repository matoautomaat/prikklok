// The contact sheet of the film: node tests/sky/snow/sheet.cjs out.png [--tier low|medium] [--tall] [--at 0,2,4] [--cols 6] [--w 422] [--port 8093]
// needs: python3 -m http.server <port> -d web, Playwright, and python3 with Pillow to put the pictures together. The numbers in the corner: calls / thousand triangles.
const { open } = require('./page.cjs'), fs = require('fs'), path = require('path'), { execFileSync } = require('child_process'), a = process.argv.slice(2), opt = (k, d) => { const i = a.indexOf('--' + k); return i < 0 ? d : a[i + 1]?.startsWith('--') || a[i + 1] === undefined ? true : a[i + 1]; };
(async () => {
  const tall = !!opt('tall', false), tier = opt('tier', 'low'), port = opt('port', 8093), at = String(opt('at', Array.from({ length: 49 }, (_, i) => Math.min(95.9, i * 2)).join())).split(',').map(Number), dir = fs.mkdtempSync(path.join(require('os').tmpdir(), 'sheet-')), W = tall ? 390 : 844, H = tall ? 844 : 390;
  const { b, p, bad } = await open({ width: W, height: H, tier, port, hour: opt('hour', .4) });
  const rows = []; for (const T of at) { const q = await p.evaluate(async ([T, view]) => { const f = window.F.film, w = __sky.w; f.pose(T); await new Promise(r => requestAnimationFrame(() => requestAnimationFrame(r))); f.pose(T); if (view) { const e = window.F.eira.P, c = w.camera, a = e.yaw + view * Math.PI / 180; c.position.set(e.x + 3.4 * Math.sin(a), e.y + 1.5, e.z + 3.4 * Math.cos(a)); c.fov = 38; c.updateProjectionMatrix(); c.lookAt(e.x, e.y + .85, e.z); c.updateMatrixWorld(); window.F.eira.update(0); } await new Promise(r => requestAnimationFrame(() => requestAnimationFrame(r))); return [w.renderer.info.render.calls, Math.round(w.renderer.info.render.triangles / 1000)]; }, [T, +opt('view', 0)]); const file = path.join(dir, `${rows.length}.png`); await p.screenshot({ path: file }); rows.push({ T, file, c: q[0], t: q[1] }); }
  await b.close(); fs.writeFileSync(path.join(dir, 'rows.json'), JSON.stringify(rows));
  const w = +opt('w', tall ? 260 : 422), cols = +opt('cols', tall ? 12 : 6); execFileSync('python3', ['-c', `
import json,sys
from PIL import Image,ImageDraw,ImageFont
R=json.load(open(sys.argv[1])); w=int(sys.argv[3]); c=int(sys.argv[4]); h=round(w*${H}/${W}); S=Image.new('RGB',(w*min(c,len(R)),h*-(-len(R)//c)))
for i,r in enumerate(R):
  im=Image.open(r['file']).convert('RGB').resize((w,h),Image.LANCZOS); d=ImageDraw.Draw(im); s='%g s  %d / %dk'%(r['T'],r['c'],r['t']); d.rectangle((0,0,7*len(s)+4,13),fill='#0b1a30'); d.text((3,1),s,fill='#fff'); S.paste(im,(i%c*w,i//c*h))
S.save(sys.argv[2],quality=86)`, path.join(dir, 'rows.json'), a[0], String(w), String(cols)]);
  console.log('calls max', Math.max(...rows.map(r => r.c)), 'triangles max', Math.max(...rows.map(r => r.t)) + 'k', bad.length ? 'ERRORS ' + [...new Set(bad)].slice(0, 5).join(' | ') : 'no errors');
})().catch(e => { console.error(e); process.exit(1); });
