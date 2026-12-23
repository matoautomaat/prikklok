import re
p='/home/user/prikklok-kin/web/sky/people.js'; s=open(p).read()
def r(a,b,n=1):
    global s
    assert s.count(a)>=1,a[:80]; s=s.replace(a,b,n)
r("""'#3C3A44'], ['#6A5A86', '#D9D3E6']] },
};""","""'#3C3A44'], ['#6A5A86', '#D9D3E6']] },
  asami: { name: 'Asami', palettes: 6, colors: [['#C41A2C', '#DEA646'], ['#18705C', '#DEA646'], ['#2C4286', '#DEA646'], ['#DEB05C', '#7A4A34'], ['#7E3A80', '#DEA646'], ['#F0E2D4', '#B08C7E']] },
};
// who you can be and who also walks about in the restaurant and the village: the same person is never there twice
export const TWINS = { asami: 'g02' };""")
r("xin: './assets/xin.pack' }, OWNMOVES = { xin: './assets/people/xin_moves.pack' };","xin: './assets/xin.pack', asami: './assets/asami.pack' }, OWNMOVES = { xin: './assets/people/xin_moves.pack', asami: './assets/people/asami_moves.pack' }, LIKE = { xin: '_bo' };")
r("max: 12, off: '' }),\n  },\n};","""max: 12, off: '' }),
  },
  asami: { // long waves: two bones a bundle, before the shoulders and behind; the lower half of her dress hangs straight down from a lifted knee
    ...Object.fromEntries(['fl', 'fr', 'bl', 'br', 'bm'].flatMap((n, i) => [[`x_${n}1`, { stiff: 1.5, drag: 0.27, g: 0.3, wind: 0.22, max: i < 2 ? 20 : 26, r: i < 2 ? 0.016 : 0.022, off: i < 2 ? 'ncd' : 'nc' }], [`x_${n}2`, { tip: [0, i < 2 ? -0.13 : -0.165, i < 2 ? 0.02 : 0], stiff: 0.85, drag: 0.22, g: 0.42, wind: 0.42, max: i < 2 ? 34 : 44, r: i < 2 ? 0.02 : 0.026, off: i < 2 ? 'cd' : 'c' }]])),
    ...Object.fromEntries([0, 1, 2, 3, 4, 5].map(i => [`x_m${i}`, { tip: [Math.sin(i * Math.PI / 3) * 0.035, -0.29, Math.cos(i * Math.PI / 3) * 0.035], stiff: 1.15, drag: 0.24, g: 0.3, wind: 0.3, max: 74, r: 0.016, off: 'tu', down: 0.8 }])),
  },
};""")
r("  bo: [['n', 'neck', [0, -0.02, 0.005], 'head', [0, 0.05, 0], 0.07], ['l'","""  asami: [['n', 'neck', [0, -0.02, 0.005], 'head', [0, 0.05, 0], 0.058], ['c', 'chest', [0.045, 0.05, -0.012], 'chest', [-0.045, 0.05, -0.012], 0.088], ['d', 'chest', [0.05, 0, 0.012], 'chest', [-0.05, 0, 0.012], 0.088], ['h', 'hips', [-0.04, -0.01, -0.006], 'hips', [0.04, -0.01, -0.006], 0.094], ['t', 'thigh_l', [0, -0.02, 0], 'shin_l', [0, 0.02, 0], 0.074], ['t', 'thigh_r', [0, -0.02, 0], 'shin_r', [0, 0.02, 0], 0.074], ['u', 'shin_l', [0, 0, 0], 'foot_l', [0, 0.05, 0], 0.056], ['u', 'shin_r', [0, 0, 0], 'foot_r', [0, 0.05, 0], 0.056]],
  bo: [['n', 'neck', [0, -0.02, 0.005], 'head', [0, 0.05, 0], 0.07], ['l'""")
r("  xin: { at: V(-0.165, 0.17, -0.152), dir: V(0.64, -0.768, 0.01).normalize(), turn: 0.4 },","  xin: { at: V(-0.165, 0.17, -0.152), dir: V(0.64, -0.768, 0.01).normalize(), turn: 0.4 },\n  asami: { at: V(-0.165, 0.13, -0.182), dir: V(0.62, -0.784, 0.02).normalize(), turn: 0.4 }, // outside her hair")
r("STICKS = { xin: [","STICKS = { asami: [{ end: BACK.asami.at.clone().addScaledVector(BACK.asami.dir, -0.1), dir: BACK.asami.dir, far: 0.26, r: 0.19 }], xin: [")
r("xin: 1.3941 };","xin: 1.3941, asami: 1.3457 };")
r("KINDS = { xin: { worn: 'coal', hair: 'tress', face: 'calm' } }","KINDS = { xin: { worn: 'coal', hair: 'tress', face: 'calm' }, asami: { worn: 'coal', hair: 'tress', face: 'calm' } }")
r("free = { lan: [], bo: [], xin: [] }","free = Object.fromEntries(Object.keys(PEOPLE).map(k => [k, []]))")
r("if (k.endsWith('_bo')) q[`${k.slice(0, -3)}_${who}`] = clips[k];","if (LIKE[who] && k.endsWith(LIKE[who])) q[`${k.slice(0, -3)}_${who}`] = clips[k];")
r("if (who === 'xin') c.head.material.sk.u.skQ.value.x = 0.26;","if (kindOf(who, 'face') === 'calm') c.head.material.sk.u.skQ.value.x = 0.26;")
r("flap: s.flap || null, hit: null","flap: s.flap || null, down: s.down || 0, hit: null")
r("e.applyQuaternion(q1); // e: where it wants to point","e.applyQuaternion(q1); // e: where it wants to point\n      if (s.down) { e.y -= s.down * clamp((-s.rest.y + e.y - 0.02) * 4, 0, 6); e.normalize(); } // cloth below a lifted knee")
open(p,'w').write(s)
p='/home/user/prikklok-kin/web/sky/profile.js'; s=open(p).read(); r("['lan', 'bo', 'xin']","['lan', 'bo', 'xin', 'asami']"); open(p,'w').write(s)
p='/home/user/prikklok-kin/web/sky/texts.js'; s=open(p).read(); r("  'who.xin': ['Xin', 'Xin'],","  'who.xin': ['Xin', 'Xin'], 'who.asami': ['Asami', '麻美'],"); open(p,'w').write(s)
