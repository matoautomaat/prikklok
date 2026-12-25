// ECHO ISLES: Bellhart, the stag of Bellwater Reach, as data. It is no part of the five of the dark mountain (giants.js: GIANTS): it opens no door
// there, does not count for "all five", and only fights in real time. land: where it lives. core: the dust in its bell, with every win.
export const BELLHART = {
  id: 'bellhart', name: ['Bellhart', '钟鹿'], family: 'storm', level: 25, stage: 1, temper: 'brave', moves: [], land: 'bellwater', realtime: true, core: 12,
  hint: ['Listen for a bell behind the cliffs.', '听，崖后有钟声。'], note: ['It carries the bells of a tower that fell.', '它角上挂着倒塌钟塔的两口钟。'],
  rig: 'quad', like: 'mosso', size: 7.3, r: 2.4, glow: '#ffd98a', life: 1.6, base: { health: 142, power: 210, defense: 70, speed: 68 },
  parts: [1, 2, 3].map(() => ({ family: 'storm', opens: {}, open: 2, dance: [] })),
  hints: [['It lifts one side of its antlers. Go there.', '它会抬起一边的角，往那边躲。'], ['Remember where the hoof came down. The bell rings there next.', '记住蹄子落下的地方，钟声会在那里响起。'], ['Hit its neck and a bell goes quiet for a while.', '攻击它的脖子，能让一口钟安静一阵。']],
  gives: { stones: { amber: 6, star: 2 } },
};
