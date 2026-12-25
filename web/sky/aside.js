// Does somebody at p stand between the lens and the one you look at? was: already out of the picture, then it needs more room to come back.
// You yourself, and who fights beside you, stand at the far end of that line and stay.
export function between(p, eye, to, was = false) {
  const x = to.x - eye.x, z = to.z - eye.z, l = Math.hypot(x, z); if (l < 1) return false;
  const along = ((p.x - eye.x) * x + (p.z - eye.z) * z) / l, aside = Math.abs((p.x - eye.x) * z - (p.z - eye.z) * x) / l;
  return along > -.6 && along < l - (was ? .9 : 1.2) && aside < (was ? 1.3 : .95) * Math.max(.45, along / l) && p.y > to.y - 1.5 && p.y < eye.y + .5;
}
