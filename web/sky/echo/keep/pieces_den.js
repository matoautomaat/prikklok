// THE DEMON CASTLE: where they come from. Two pieces beside a yard, never on it, so nobody walks into them; drawn in one stroke with the rest (look.js, pieces.js).
//   den    a mouth of stone that stands in the lava, its opening to +z, the fire behind it; denleaf: its iron, that goes up (echo/demon/dens.js)
//   perch  a broken pillar with an iron arm and a ledge: they let themselves fall from it
export const DEN = ({ INK, LIT }) => ({
  den(M, o) {
    for (const s of [-1, 1]) { M.box(INK.side, s * 1.72, 1.5, -.1, .9, 3.4, 2.1); M.box(INK.edge, s * 1.72, 3.05, .1, 1.05, .25, 2.2); M.cone(INK.edge, s * 1.95, 4.6, .3, .26, 1.7, 5, { rz: -s * .34 }); M.box(INK.low, s * 1.3, 1.4, .75, .22, 2.9, .3); }
    M.box(INK.side, 0, 3.5, -.1, 4.5, .75, 2.2); M.box(INK.edge, 0, 3.95, .05, 3.2, .3, 2.1); M.box(INK.low, 0, 1.5, -1.05, 3, 3.2, .25);
    M.quad([-1.3, .05, -.9], [1.3, .05, -.9], [1.3, 2.2, -.9], [-1.3, 2.2, -.9], LIT.dim); M.quad([-.8, .05, -.86], [.8, .05, -.86], [.5, 1.2, -.86], [-.5, 1.2, -.86], LIT.ember); M.box(INK.top[1], 0, -.12, .1, 4.4, .24, 2.6);
    for (let i = 0; i < 6; i++) M.cone(INK.iron2, -1.1 + i * .44, 2.95, .95, .09, .55 + .2 * (i % 2), 4, { rx: Math.PI }); for (const s of [-1, 1]) M.box(LIT.eye, s * .55, 3.55, 1.02, .5, .13, .06, { rz: s * .3 });
    M.tube(INK.low, 0, -(o.deep || 5) / 2 - .4, -.2, 2.3, 1.7, (o.deep || 5) + .8, 7);
  },
  denleaf(M) { for (let i = 0; i < 6; i++) M.box(INK.iron, -1.05 + i * .42, 1.35, 0, .1, 2.7, .1); for (const y of [.45, 1.35, 2.25]) M.box(INK.iron2, 0, y, .03, 2.45, .12, .1); for (let i = 0; i < 6; i++) M.cone(INK.iron2, -1.05 + i * .42, -.02, 0, .08, .22, 4, { rx: Math.PI }); },
  perch(M, o) {
    const d = o.deep || 5; M.tube(INK.low, 0, -d / 2 - .4, 0, 1.25, 1.7, d + .8, 7); M.tube(INK.side, 0, 2.4, 0, 1, 1.25, 4.8, 7); M.tube(INK.edge, 0, 4.9, 0, 1.2, 1.1, .35, 7); M.tube(INK.side, .08, 6.6, 0, .82, .98, 3.4, 7, { rz: -.05 }); M.cone(INK.side, .3, 8.9, .1, .75, 1.6, 5, { rz: -.3 });
    M.box(INK.iron, 0, 7.7, 1.2, .2, .2, 2.6); M.beam(INK.iron, [0, 6.5, .7], [0, 7.65, 2.1], .12); M.box(INK.top[2], 0, 7.85, 1.9, 1.5, .14, 1.1); for (const s of [-1, 1]) M.beam(INK.iron2, [s * .6, 7.8, 2.3], [s * .6, 5.9 - s * .5, 2.35], .07); M.box(LIT.dim, 0, 3, 1.13, .16, 1.9, .05);
  },
});
