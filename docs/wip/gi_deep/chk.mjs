import { readFileSync } from 'node:fs'
const src = readFileSync('/home/user/prikklok-giants/web/sky/echo/beasts/_move.js','utf8'), CH = new Set(new Function('return ' + src.slice(src.indexOf('export const CH = ')+18).replace(/\/\/.*$/gm,'').split(';')[0])())
for (const k of 'fx fy fz fp hx hfy hz hfp ap as ae'.split(' ')) CH.add(k)
const NEED = 'sign_aim sign_wide sign_heavy great_aim great_wide great_heavy broken open shut roar hit bow faint sit sleep attack special call happy hop'.split(' ')
for (const id of ['nian','krakel','diepbek']) { const b = (await import(`/home/user/prikklok-giants/web/sky/echo/beasts/${id}.js`)).default, all = { ...b.grown.do, ...Object.fromEntries(Object.entries(b.grown.idles).filter(([,v])=>v?.keys)) }; let bad = 0, keys = 0
 for (const [k,a] of Object.entries(all)) { let p = 0; for (const [t,o] of a.keys) { keys++; if (!(t>p)) { bad++; console.log(id,k,'time',t) } p = t; for (const c in o) if (!CH.has(c)) { bad++; console.log(id,k,'unknown',c) } } if (Math.abs(p-a.dur)>1e-6) { bad++; console.log(id,k,'end',p,a.dur) } }
 console.log(id, Object.keys(all).length, 'acts and idles,', keys, 'keys, bad', bad, 'missing', NEED.filter(n=>!b.grown.do[n]).join(' ')||'none') }
console.log('channels', CH.size)
