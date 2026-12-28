// HIS SPECIALS PUNISH, AND HIS HERD (rt_wrath.js, rt_slagherd.js): only what you see and hear of it. K: the tools of view_giant.js.
const { sin, cos, min, max, random, PI } = Math, TAU = PI * 2, LAVA = 0xff5a14, GOLD = 0xffc24a, WHITE = 0xfff3c4, SLAG = 0x4a3f3c;

export function herdCue(K, B, e, s, ev) {
  const { p } = K;
  if (ev.type === 'knock') { // the blow that throws you back
    p.set(ev.x, ev.y + .9, ev.z); K.quake(ev.great ? 1.2 : .7 + .15 * ev.act); K.ink.burst(p, LAVA, K.low ? 8 : 16, 2.2, 7); K.ink.burst(p, WHITE, K.low ? 4 : 8, 1.4, 5); K.dust(ev, 10, 1.4, 5, SLAG);
    K.sound.play('land', 1, 0, ev.great ? .5 : .66 - .04 * ev.act); K.sound.play('crack', ev.great ? 1 : .8, .02, .55);
  }
  if (ev.type === 'anvilcall') { K.quake(1); K.dust(e, 18, 4, 8, SLAG); K.sound.play('clank', 1, 0, .42); K.sound.play('land', 1, 0, .6); K.bone(p, B, 'pr3'); for (let i = K.low ? 8 : 18; i--;) K.feather(p, 7, i % 2 ? GOLD : LAVA, 1.6, .24); }
  if (ev.type === 'climb') { (s.pools ||= []).push({ x: ev.x, y: ev.y, z: ev.z, t: 0, seed: random() * 9 }); K.quake(.45); K.dust(ev, 12, 1.6, 4, SLAG); K.sound.play('crack', .8, 0, .7); K.sound.play('crackle', .8, .05, .6); }
}
// The place where one of them comes up: a pool that glows, tongues round it, and it goes dark again.
export function herdSee(K, s, dt) {
  if (!s.pools?.length) return; const { ink, q, r } = K;
  for (const o of s.pools) {
    o.t += dt; const u = o.t / 2.1, a = min(1, o.t * 5) * max(0, 1 - u), R = 1.7 * min(1, .35 + o.t * 1.6), y = K.ground(o.x, o.z, o.y) + .07;
    q.set(o.x, y, o.z); ink.loop(q, 0, R, .5 * a, LAVA, .8 * a); ink.loop(q, 0, R * .62, .34 * a, GOLD, .8 * a); K.orb(q, R * .9, LAVA, .4 * a);
    for (let i = 0, n = K.low ? 6 : 11; i < n; i++) { const g = i * TAU / n + o.seed, h = (.7 + (i * .37) % .8) * sin(PI * min(1, u * 1.5 + .1)); q.set(o.x + sin(g) * R, y, o.z + cos(g) * R); r.set(q.x, y + h, q.z); if (q.distanceTo(K.eye) < 2.4) continue; ink.stroke(q, r, .34 * a, LAVA, .8 * a, .08); ink.stroke(q, r, .14 * a, WHITE, .85 * a, .06); }
  }
  s.pools = s.pools.filter(o => o.t < 2.1);
}
// The edge of the picture goes dark red for a moment. One element, made once.
export function wrath(root, ev, calm) {
  let el = root.querySelector(':scope > .rt-wrath'); if (!el) { el = root.ownerDocument.createElement('i'); el.className = 'rt-wrath'; el.setAttribute('aria-hidden', 'true'); el.style.cssText = 'position:absolute;inset:0;z-index:2;pointer-events:none;opacity:0;background:radial-gradient(ellipse at center,transparent 42%,#5a0c04b0 82%,#260301e0 100%)'; root.append(el); }
  el.animate?.([{ opacity: calm ? .4 : ev.great ? 1 : .8 }, { opacity: calm ? .3 : .6, offset: .35 }, { opacity: 0 }], { duration: 1000 * (.25 + ev.time + ev.breath * .7), easing: 'ease-out' });
}
