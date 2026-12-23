s = open('job_b.js').read()
s = s.replace("; return r + ' ' + $('.sky-near').className", "; const n = g.parts.nametag.now, v = n && g.w.camera.position.clone().set(n.o.b.x, n.o.b.y + 0.4, n.o.b.z).project(g.w.camera); return r + ' [on screen x ' + (v ? v.x.toFixed(2) + ' y ' + v.y.toFixed(2) + ' side ' + n.side.toFixed(2) : '-') + '] ' + $('.sky-near').className", 1)
open('job_b.js', 'w').write(s)
