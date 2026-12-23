p='/home/user/prikklok-kin/web/sky/look.js'; s=open(p).read()
def rep(a,b,n=1):
    global s
    assert s.count(a)>=1, a[:90]
    assert n==0 or s.count(a)==n, (s.count(a), a[:90])
    s=s.replace(a,b)
rep("night: { value: 0 }, bodies:","night: { value: 0 }, dark: { value: 0 }, eve: { value: 0 }, spin: { value: 0 }, moonSun: { value: V(...moonSun(Date.now())) }, mine: { value: new Vector4(0, -999, 0, 0) }, glows: { value: null }, glowBox: { value: new Vector4(0, 0, 0, 0) }, bodies:")
rep("skBrush: U.brush, skLamps: U.lamps } };","skBrush: U.brush, skLamps: U.lamps, skNight: U.dark, skEve: U.eve, skMine: U.mine, skGlows: U.glows, skGlowBox: U.glowBox } };\n  { const n = GLOWS, t = U.glows.value = new THREE.DataTexture(new Uint8Array(n * n * 4), n, n); t.magFilter = t.minFilter = THREE.LinearFilter; t.needsUpdate = true; }")
rep("const BODIES = 6;","const BODIES = 6, GLOWS = 256;")
rep("scene.add(sky); S.ready.then","scene.add(sky); const stars = createStars(U, { few: T.name === 'low' }); stars.few = T.name === 'low'; sky.add(stars.group); S.ready.then")
# places: box of the map
rep("dirOf(a, 40, moonL); moonAz = a; walk(b.x, b.z);","dirOf(a, 40, moonL); moonAz = a; { let x0 = 1e9, x1 = -1e9, z0 = 1e9, z1 = -1e9; for (const q of open) { x0 = Math.min(x0, q.x - q.r); x1 = Math.max(x1, q.x + q.r); z0 = Math.min(z0, q.z - q.r); z1 = Math.max(z1, q.z + q.r); } const w = Math.max(x1 - x0, z1 - z0) + 8; U.glowBox.value.set((x0 + x1 - w) / 2, (z0 + z1 - w) / 2, 1 / w, 1 / w); shineT = 0; } walk(b.x, b.z);")
rep("U.rain.value = U.night.value = 0; return; }","U.rain.value = U.night.value = 0; U.glowBox.value.set(0, 0, 0, 0); return; }")
rep("if (!q) return; const f = FROM[q.phase] || FROM.morning, h =","if (!q) return; U.moonSun.value.set(...moonSun(Date.now())); const f = FROM[q.phase] || FROM.morning, h =")
# air_
rep("blend(here_, n === share[k] ? AREA[k] : here_, AREA[k], share[k] / n);","blend(here_, n === share[k] ? AREA[k] : here_, AREA[k], share[k] / n);",1)
rep("const moonGlow = here_.moon * (share.moon || 0); blend(want, want, here_, own);","const moonGlow = here_.moon * (share.moon || 0); if (n > 0 && day.dark > here_.dark) { nightly(here_, (day.dark - here_.dark) / (1 - here_.dark)); here_.dark = day.dark; here_.stars = Math.max(here_.stars, day.stars); here_.moon = Math.max(here_.moon, day.moon); here_.disc = Math.min(here_.disc, day.disc); here_.lamp = Math.max(here_.lamp, day.lamp); } blend(want, want, here_, own);")
a=s.index("    const dark = 1 - 0.66 * Math.max(night, moonGlow, day.stars * 0.6);"); b=s.index("\n",a)
s=s[:a]+"""    const dark = want.dark, veil = clamp(Math.max(wet.mist * 0.9, wet.rain, wet.storm) * 1.25 * (1 - 0.5 * moonGlow)); // no stars behind clouds, and of the moon only a glow
    for (const k of ['mist', 'rain', 'storm']) { const w = wet[k] * (k === 'mist' ? 0.72 : 0.68) * (1 - 0.5 * moonGlow); if (w < 0.004) continue; const m = WEATHER[k]; for (const q in tmp) if (tmp[q].isColor) tmp[q].copy(m[q]); else tmp[q] = m[q]; nightly(tmp, dark); tmp.dark = dark; tmp.stars = want.stars; tmp.moon = want.moon; tmp.lamp = Math.max(want.lamp, 0.8); tmp.disc *= want.disc; blend(want, want, tmp, w); }
    want.stars *= 1 - veil; want.moon *= 1 - veil * (0.88 - 0.38 * wet.mist);"""+s[b:]
rep("else blend(want, want, over, overK); }","else { for (const q in tmp) if (tmp[q].isColor) tmp[q].copy(over[q]); else tmp[q] = over[q]; if (dark > tmp.dark) { nightly(tmp, (dark - tmp.dark) * 0.86); tmp.dark = dark; tmp.stars = want.stars; tmp.moon = want.moon; tmp.lamp = Math.max(tmp.lamp, want.lamp); tmp.disc = Math.min(tmp.disc, want.disc); } blend(want, want, tmp, overK); } }")
# heavens
a=s.index("    const n = clamp((hour < 0.05 ? 1 - hour / 0.05"); b=s.index("\n",a)
s=s[:a]+"""    const h = hour > 0.5 ? hour : hour + 1, n = h > 0.72 ? clamp((h - 0.72) / 0.055) * clamp((1.03 - h) / 0.06) : 0, k = n * n * (3 - 2 * n), u = hour > 0.96 ? hour - 1 : clamp(hour / 0.75), az = moonAz + 40 + 135 * u, x = hour > 0.96 ? hour - 0.97 : hour + 0.03; // it comes up at 0.97 and goes under at 0.725; it stands highest at 0.41
    const el = hour > 0.725 && hour < 0.97 ? Math.max(-25, hour > 0.85 ? (hour - 0.97) * 300 : (0.725 - hour) * 230) : 60 * Math.sin(clamp(x / 0.755) ** 1.272 * Math.PI), low = el * 0.95; dirOf(az, el, U.disc.value); dirOf(az, low > 40 ? low : 25 + 15 * clamp(low / 40) ** 2, sunL); U.sunDir.value.copy(sunL).lerp(moonL, k).normalize(); U.spin.value = stars.uni.spin.value;"""+s[b:]
# apply
rep("U.sunny.value = m.disc; U.wind.value.z = m.wind;","U.sunny.value = m.disc; U.wind.value.z = m.wind; U.dark.value = m.dark; U.eve.value = clamp((m.dark - 0.10) / 0.5) * m.lamp / 1.2;")
rep("U.skyMid.value.multiplyScalar(1 + k * 0.8); }","U.skyMid.value.multiplyScalar(1 + k * 0.8); if (m.dark > 0.02) { const d = m.dark * flash; for (const [u, a] of [[U.cloudMid, 0.17], [U.cloudLit, 0.22], [U.seaLit, 0.10], [U.skyMid, 0.05], [U.up, 0.10]]) { u.value.r += d * a * 0.72; u.value.g += d * a * 0.82; u.value.b += d * a; } } }")
rep("sun.intensity = m.pow * 2.2; hemi.color.copy(m.up); hemi.groundColor.copy(m.down); hemi.intensity = 1.5;","sun.intensity = m.pow * 2.2; hemi.color.copy(m.up); hemi.groundColor.copy(m.down); hemi.intensity = 1.5;")
# lamps
a=s.index("  let lampList = [], lampT = 0;"); b=s.index("  // ---------------------------------------------------------------- quality",a)
s=s[:a]+"""  let lampList = [], lampT = 0, softList = [], shineT = 0, all = []; // lamps(C.lanterns): the three nearest that are lit shine on what is round them, all of them make a pool of light (the map)
  const known = new Map(), again = () => { lampT = shineT = 0; all = [...lampList, ...softList]; for (const l of known.keys()) if (!all.includes(l)) known.delete(l); fresh_ = true; }; let fresh_ = true;
  const lamps = l => { lampList = l || []; again(); }, glows = l => { softList = l || []; again(); }; // glows: what gives light by itself but is no lamp: a fire, mushrooms, windows
  const torch = (x, y, z, power = 1) => U.mine.value.set(x, y, z, power);
  function nearLamps() {
    const m = U.me.value, best = [null, null, null, null], q = [1e9, 1e9, 1e9, 1e9];
    for (const l of lampList) if (l.lit !== false) { const d = (l.x - m.x) ** 2 + (l.y - m.y) ** 2 + (l.z - m.z) ** 2; if (d > 1600) continue; for (let i = 0; i < 4; i++) if (d < q[i]) { for (let j = 3; j > i; j--) { q[j] = q[j - 1]; best[j] = best[j - 1]; } q[i] = d; best[i] = l; break; } }
    const end = Math.min(q[3], 1600); for (let i = 0; i < 3; i++) { const l = best[i], v = U.lamps.value[i]; if (l) v.set(l.x, l.y + (l.up ?? 0), l.z, (l.power ?? 1) * (known.get(l) ?? 1) * now.lamp * clamp((1 - Math.sqrt(q[i] / end)) * 6)); else v.w = 0; } // the one that is about to change places with the next is out by then: no light ever jumps
  }
  // the small map of light: seen from above, a metre a dot; colour in the root, and how high the light hangs. Only made again when a lamp goes on or off
  const heat = new Float32Array(GLOWS * GLOWS * 5), WARM = [1, 0.56, 0.22];
  function shineMap(dt) {
    const b = U.glowBox.value; if (!b.z) return; let moved = fresh_; for (const l of all) { const w = l.lit === false ? 0 : 1, k = known.get(l) ?? (fresh_ ? w : 0); if (k !== w) { known.set(l, clamp(k + (w > k ? dt * 1.6 : -dt * 1.6))); moved = true; } else if (!known.has(l)) known.set(l, k); }
    if (!moved) return; fresh_ = false; heat.fill(0); const n = GLOWS, s = b.z * n;
    for (const l of all) { const k = known.get(l) * (l.power ?? 1); if (k < 0.01) continue; const r = l.r ?? 6.5, u = (l.x - b.x) * s - 0.5, v = (l.z - b.y) * s - 0.5, R = r * s, c = l.color || WARM; for (let j = Math.max(0, Math.ceil(v - R)); j <= Math.min(n - 1, v + R); j++) for (let i = Math.max(0, Math.ceil(u - R)); i <= Math.min(n - 1, u + R); i++) { const d = Math.hypot(i - u, j - v) / R; if (d >= 1) continue; const a = (1 - d) ** 2 * k, o = (j * n + i) * 5; heat[o] += a * c[0]; heat[o + 1] += a * c[1]; heat[o + 2] += a * c[2]; const h = a + 0.02; if (h > heat[o + 4]) { heat[o + 4] = h; heat[o + 3] = l.y; } } }
    const t = U.glows.value, o = t.image.data; for (let i = 0; i < n * n; i++) { for (let c = 0; c < 3; c++) o[i * 4 + c] = 255 * Math.sqrt(Math.min(1, heat[i * 5 + c])); o[i * 4 + 3] = clamp((heat[i * 5 + 3] - 1.6 + 40) / 96) * 255; } t.needsUpdate = true;
  }

"""+s[b:]
rep("S.update(camera.getWorldPosition(eye), U.me.value, dt); if ((lampT -= dt) < 0) { lampT = 0.25; nearLamps(); }","S.update(camera.getWorldPosition(eye), U.me.value, dt); stars.update(dt, camera, H * renderer.getPixelRatio(), hour); if ((lampT -= dt) < 0) { lampT = 0.25; nearLamps(); } if ((shineT -= dt) < 0) { shineMap(0.2 - Math.min(0, shineT)); shineT = 0.2; }")
rep("shared.low = low; shadows();","shared.low = low; stars.few = low; shadows();")
rep("U.brush.value.dispose();\n","U.brush.value.dispose(); U.glows.value.dispose(); stars.dispose();\n")
rep("dispose, glsl, lamps, rays: S.rays,","dispose, glsl, lamps, glows, torch, stars, rays: S.rays,")
open(p,'w').write(s)
# nature: what the painter gave extra light by day must not glow at night
p='/home/user/prikklok-kin/web/sky/nature.js'; s=open(p).read()
rep("on both sides' : ''}\\n${p.glow || ''}`);","on both sides' : ''}\\n${!p.glow ? '' : p.keep ? p.glow : `{ vec3 e0 = totalEmissiveRadiance; ${p.glow} totalEmissiveRadiance = e0 + ( totalEmissiveRadiance - e0 ) * ( 1.0 - 0.94 * skNight ); }`}`); // at night the light of the day that is painted in goes too")
open(p,'w').write(s)
