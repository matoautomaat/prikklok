p = 'tour.cjs'
s = open(p).read()
s = s.replace("sky/play.html?${o.query || ''}&lang=nl&film=0&weather=clear&tier=low", "sky/play.html?${more(o.query || '')}")
s = s.replace("(async () => {\n  const port", "const more = q => q + (q.includes('lang=') ? '' : '&lang=nl') + (q.includes('weather=') ? '' : '&weather=clear') + '&film=0&tier=low';\n(async () => {\n  const port", 1)
open(p, 'w').write(s)
