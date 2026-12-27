// CLOUD GARDEN: a simpler form has to have the same shade. Every corner that goes may differ a little from what lies there now, but forty corners in the same direction and a dark leaf is a pale one, that
// changes colour as you come nearer. So: the mean over the whole skin, of the form and of the thing itself.
//   const S = shade(pos, idx, extra)      extra (thin.js): those with a `tone` count, that is how much their mean may shift      S.same(list, cell) -> may this form be shown
export const FAR = .7; // metres: a form this coarse is only seen from where the thing is a few dots (extra.far: the same in the measure of the model)
export function shade(pos, idx, extra) {
  const l = extra.filter(q => q.tone > 0); if (!l.length) return { same: () => true };
  const mean = I => { let sum = 0; const s = l.map(q => new Float64Array(q.size)); for (let i = 0; i < I.length; i += 3) {
    const a = I[i], b = I[i + 1], c = I[i + 2], ux = pos[b * 3] - pos[a * 3], uy = pos[b * 3 + 1] - pos[a * 3 + 1], uz = pos[b * 3 + 2] - pos[a * 3 + 2], vx = pos[c * 3] - pos[a * 3], vy = pos[c * 3 + 1] - pos[a * 3 + 1], vz = pos[c * 3 + 2] - pos[a * 3 + 2], w = Math.hypot(uy * vz - uz * vy, uz * vx - ux * vz, ux * vy - uy * vx); sum += w;
    for (let j = 0; j < l.length; j++) { const { a: A, size: n } = l[j]; for (let k = 0; k < n; k++) s[j][k] += w * (A[a * n + k] + A[b * n + k] + A[c * n + k]) / 3; } } return sum > 0 ? s.map(q => q.map(x => x / sum)) : null; };
  const was = mean(idx); return { same(I, cell = 0) { if (cell >= l[0].far) return true; const now = was && mean(I); return !now || now.every((q, j) => q.every((x, k) => Math.abs(x - was[j][k]) <= l[j].tone)); } };
}
