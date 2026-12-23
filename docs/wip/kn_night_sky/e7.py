p='/home/user/prikklok-kin/web/sky/look.js'; s=open(p).read()
def rep(a,b):
    global s
    assert s.count(a)==1,(s.count(a),a[:90]); s=s.replace(a,b)
rep("  const blend = (o, a, b, k) => { for (const q in o) if (o[q].isColor) o[q].copy(a[q]).lerp(b[q], k); else if (q === 'az') { let d = b.az - a.az; o.az = a.az + d * k; } else o[q] = mix(a[q], b[q], k); };\n","")
a=s.index("    let i = 0; while (i < HOURS.length - 2 && hour >= HOURS[i + 1][0]) i++;"); b=s.index("    U.rain.value = Math.max(wet.rain, wet.storm)",a)
s=s[:a]+"""    for (const k in share) { share[k] = instant ? goal[k] : calm(share[k], goal[k], dt, 1.1); if (share[k] < 0.002 && !goal[k]) share[k] = 0; } for (const k in wet) wet[k] = instant ? aim[k] : calm(wet[k], aim[k], dt, 7);
    if (over) { overK = instant ? overTo : calm(overK, overTo, dt, 0.7); if (overK < 0.004 && !overTo) over = null; } lightOf(want, day, hour, share, wet, over, overK); const night = U.night.value = day.moon;
"""+s[b:]
rep("const day = {}, here_ = {}, tmp = {}, share = Object.fromEntries(Object.keys(AREA).map(k => [k, 0])), air = Object.fromEntries(AIR.map(k => [k, 0])); for (const m of [day, here_, tmp]) for (const k in now) m[k] = now[k].isColor ? now[k].clone() : now[k];","const day = lightLike(), share = Object.fromEntries(Object.keys(AREA).map(k => [k, 0])), air = Object.fromEntries(AIR.map(k => [k, 0]));")
c=s.index("function nightly(m, k)"); e=s.index("\n",c)+1
s=s[:e]+"""const blend = (o, a, b, k) => { for (const q in o) if (o[q].isColor) o[q].copy(a[q]).lerp(b[q], k); else o[q] = mix(a[q], b[q], k); };
export const lightLike = () => { const m = {}; for (const q in MOODS[0]) m[q] = MOODS[0][q].isColor ? MOODS[0][q].clone() : MOODS[0][q]; return m; }; // an empty light, to be filled in
const own_ = {}, tmp = {}; Object.assign(own_, lightLike()); Object.assign(tmp, lightLike());
// The light of one moment, worked out without drawing anything: out = what you see, day = that of the hour alone. share: { area: 0..1 } together 1; wet: { rain, mist, storm, breeze } 0..1
export function lightOf(out, day, hour, share, wet = {}, over = null, overK = 0) {
  let i = 0; while (i < HOURS.length - 2 && hour >= HOURS[i + 1][0]) i++; const [h0, a] = HOURS[i], [h1, b] = HOURS[i + 1]; let f = clamp((hour - h0) / (h1 - h0)); f = f * f * (3 - 2 * f); blend(day, a, b, f); blend(out, day, day, 1);
  let own = 0, n = 0; for (const k in share) if (share[k] > 0) { n += share[k]; blend(own_, n === share[k] ? AREA[k] : own_, AREA[k], share[k] / n); own += share[k] * mix(OWN[k][0], OWN[k][1], day.dark); }
  const isle = n > 0 ? own_.dark * (share.moon || 0) : 0; // the isle of the moon has its own night, whatever the hour and the weather
  if (n > 0) { if (day.dark > own_.dark) { nightly(own_, (day.dark - own_.dark) / (1 - own_.dark)); own_.dark = day.dark; own_.stars = Math.max(own_.stars, day.stars); own_.moon = Math.max(own_.moon, day.moon); own_.disc = Math.min(own_.disc, day.disc); own_.lamp = Math.max(own_.lamp, day.lamp); } blend(out, out, own_, own); } // the colours of the area, over those of the hour
  const { rain = 0, mist = 0, storm = 0, breeze = 0 } = wet, dark = out.dark, veil = clamp(Math.max(mist * 0.9, rain, storm) * 1.25 * (1 - 0.5 * isle)); // no stars behind clouds, and of the moon only a glow
  const lay = (m, w, keep) => { for (const q in tmp) if (tmp[q].isColor) tmp[q].copy(m[q]); else tmp[q] = m[q]; if (dark > tmp.dark) { nightly(tmp, (dark - tmp.dark) * keep); tmp.dark = dark; } tmp.stars = out.stars; tmp.moon = out.moon; tmp.lamp = Math.max(out.lamp, tmp.lamp); tmp.disc = Math.min(tmp.disc, out.disc); blend(out, out, tmp, w); };
  for (const [k, v] of [['mist', mist], ['rain', rain], ['storm', storm]]) { const w = v * (k === 'mist' ? 0.72 : 0.68) * (1 - 0.5 * isle); if (w > 0.004) lay(WEATHER[k], w, 1); }
  out.stars *= 1 - veil; out.moon *= 1 - veil * (0.88 - 0.38 * mist); out.wind = mix(out.wind, 1.45, breeze); if (over) lay(over, overK, 0.86); return out;
}
"""+s[e:]
open(p,'w').write(s)
