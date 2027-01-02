// The numbers and words of the spells that came later, all in this one file: it comes with the first picture, so keep it small.
// How: docs/spells/NEW-SPELL.md.
// gear: 'close' (only with a weapon you hit with yourself) · around: a circle with you in the middle ·
// whole: once paid nothing breaks it off and nothing hurts you, up to tick `free` (combat/spell_scene.js).
export const MORE = [
  // 47 to 54: combat/rt_does_two.js
  { id: 47, class: 'ultimate', opens: 8, element: 'gravity', name: ['Sky Hand', '擎天落'],
    text: ['Ultimate. You rise, lift everyone around you with one hand and throw them down. A giant stays on its feet, but feels the blow.', '终极：你升上天空，一手托起周围的敌人，再重重摔下。巨兽不会离地，但逃不过这一击。'],
    ranks: [['9 m around, 5 animals', '9 米，5 只'], ['10 m, 6 animals', '10 米，6 只'], ['11 m, 8 animals', '11 米，8 只'], ['12 m, 10 animals', '12 米，10 只']],
    numbers: { wind: 8, busy: 168, free: 146, breaks: 0, whole: true, around: true, reach: [9, 10, 11, 12], grab: 60, slam: 112, land: 120, power: [165, 175, 186, 198], targets: [5, 6, 8, 10], down: 1 } },
  { id: 48, class: 'ultimate', opens: 10, element: 'water', name: ['Tide Dragon', '沧海游龙'],
    text: ['Ultimate. A dragon of sea light leaves your weapon, coils round you and flies through them all.', '终极：海光之龙自你手中跃出，绕身一周，贯穿所有敌人。'],
    ranks: [['10 m, 4 animals', '10 米，4 只'], ['11 m, 5 animals', '11 米，5 只'], ['12 m, 7 animals', '12 米，7 只'], ['13 m, 9 animals', '13 米，9 只']],
    numbers: { wind: 8, busy: 104, free: 90, breaks: 0, whole: true, around: true, reach: [10, 11, 12, 13], slash: 58, coil: 36, speed: 15, power: [165, 175, 186, 198], targets: [4, 5, 7, 9], down: 1 } },
  { id: 49, class: 'ultimate', opens: 12, element: 'ice', name: ['Cold Lines', '寒光折影'],
    text: ['Ultimate. Eight strokes in a blink, a moment of silence, then every line opens.', '终极：一瞬八斩，片刻寂静，所有寒光同时绽开。'],
    ranks: [['8 m, 4 animals', '8 米，4 只'], ['9 m, 5 animals', '9 米，5 只'], ['10 m, 6 animals', '10 米，6 只'], ['11 m, 8 animals', '11 米，8 只']],
    numbers: { wind: 8, busy: 234, free: 172, breaks: 0, whole: true, around: true, reach: [8, 9, 10, 11], rush: 50, strokes: 8, each: 8, still: 14, power: [15.5, 16.2, 17, 18], last: [44, 48, 52, 58], targets: [4, 5, 6, 8] } },
  { id: 50, class: 'basic', opens: 4, element: 'physical', name: ['Returning Shield', '回旋盾'],
    text: ['Throw a shield flat; it comes back to your hand.', '平掷一面盾牌，再飞回你手中。'],
    ranks: [['hits 1 animal', '击中 1 只'], ['bounces to a second', '弹向第 2 只'], ['bounces to a third', '弹向第 3 只'], ['bounces to a fourth', '弹向第 4 只']],
    numbers: { wind: 14, busy: 26, breaks: 0, reach: 10, speed: 17, jump: 5, power: [42, 42, 43, 44], targets: [1, 2, 3, 4], others: .8 } },
  { id: 51, class: 'basic', opens: 4, element: 'wind', name: ['Whirl', '旋身斩'],
    text: ['Only with a close weapon. Spin while you walk and end with a low cut.', '需要近战武器：边走边旋转，以低斩收尾。'],
    ranks: [['2.6 m around, 4 animals', '2.6 米，4 只'], ['2.8 m, 5 animals', '2.8 米，5 只'], ['3 m, 6 animals', '3 米，6 只'], ['3.3 m, 8 animals', '3.3 米，8 只']],
    numbers: { gear: 'close', wind: 8, busy: 104, breaks: 0, around: true, reach: [2.6, 2.8, 3, 3.3], every: 18, turns: 4, power: [7.6, 8, 8.4, 9], last: [14, 15, 16, 18], targets: [4, 5, 6, 8] } },
  { id: 52, class: 'medium', opens: 6, element: 'water', name: ['Long Blue Light', '苍蓝长兵'],
    text: ['What you hold grows long and blue: your blows reach further and hit harder.', '手中武器化作修长蓝光，攻击更远更强。'],
    ranks: [['7 s, blows twice as strong', '7 秒，攻击威力 2 倍'], ['7.7 s, 2.1 times', '7.7 秒，2.1 倍'], ['8.3 s, 2.2 times', '8.3 秒，2.2 倍'], ['9.3 s, 2.35 times', '9.3 秒，2.35 倍']],
    numbers: { wind: 18, busy: 30, breaks: 0, lasts: [420, 460, 500, 560], longer: 1.5, wider: 3.6, others: .3, harder: [2, 2.1, 2.2, 2.35] } },
  { id: 53, class: 'ultimate', opens: 5, element: 'light', name: ['Blue River', '沧澜光'],
    text: ['Ultimate. Gather light at your hip, then push a huge blue beam through everyone before you.', '终极：在腰间聚光，双手推出巨大的蓝色光河，贯穿前方所有敌人。'],
    ranks: [['13 m far, 4 animals', '13 米，4 只'], ['14 m, 5 animals', '14 米，5 只'], ['15 m, 7 animals', '15 米，7 只'], ['16 m, 9 animals', '16 米，9 只']],
    numbers: { wind: 8, busy: 124, free: 108, breaks: 0, whole: true, reach: [13, 14, 15, 16], width: [3.3, 3.5, 3.8, 4.1], open: 48, every: 9, beats: 5, shut: 98, carry: 3.2, power: [26, 27.5, 29, 31], last: [61, 65, 70, 74], targets: [4, 5, 7, 9], down: .9 } },
  { id: 54, class: 'medium', opens: 7, element: 'light', name: ['Twin Star', '双影星'],
    text: ['You and your double of light carry a turning star to your target. It bursts wide.', '你与光之分身托着旋转的星冲向目标，星光炸开。'],
    ranks: [['2.6 m wide, 3 animals', '2.6 米，3 只'], ['2.9 m, 4 animals', '2.9 米，4 只'], ['3.2 m, 5 animals', '3.2 米，5 只'], ['3.6 m, 6 animals', '3.6 米，6 只']],
    numbers: { wind: 28, busy: 66, breaks: .1, reach: [8, 9, 10, 11], run: 26, blast: [2.6, 2.9, 3.2, 3.6], power: [88, 91, 95, 99], targets: [3, 4, 5, 6], others: .75, down: .9 } },
  { id: 55, class: 'ultimate', opens: 6, element: 'light', name: ['Mirror Self', '镜中我'], // combat/rt_does_mirror.js
    text: ['Ultimate. Three copies who look exactly like you step out of mirrors and fight beside you. One after another they repeat your spells, each at a fifth of the strength, never an ultimate, until their light is spent. After a fight they stay with you until their time is over.', '终极：三个和你一模一样的分身走出镜子，与你并肩作战。它们依次重复你的法术，每个分身的威力为五分之一，但不会重复终极技，直到光芒耗尽。战斗结束后，它们会一直陪着你，直到时间结束。'],
    ranks: [['17 s', '17 秒'], ['20 s', '20 秒'], ['23 s', '23 秒'], ['26 s', '26 秒']],
    numbers: { need: 260, wind: 20, busy: 34, breaks: 0, lasts: [1020, 1200, 1380, 1560], every: 44, share: .12, light: [1780, 1890, 2010, 2130] } },
  { id: 56, class: 'medium', opens: 5, element: 'gravity', name: ['Skyhold', '悬空咒'], // combat/rt_does_sky.js, rt_aloft.js
    text: ['Up to two animals hang in the air for a moment, take harder hits, then slam down. Fire, ice and lightning do something extra to them. Heavy ones are only shaken, and a giant walks on.', '让最多两只动物短暂悬空，受到的伤害更高，随后重重摔下。火、冰、雷法术会触发额外效果。沉重的动物只会被短暂掀起，巨兽则照走不误。'],
    ranks: [['Out for 1.7 s, 25% harder', '控制 1.7 秒，伤害 +25%'], ['1.8 s, 28%, harder slam', '1.8 秒，+28%，摔得更重'], ['1.9 s, 31%, harder slam', '1.9 秒，+31%，摔得更重'], ['2 s, 35%, harder slam', '2 秒，+35%，摔得更重']],
    numbers: { wind: 18, busy: 24, breaks: 0, around: true, reach: 9, lasts: [36, 42, 48, 54], harder: [1.25, 1.28, 1.31, 1.35], power: [18, 19, 20, 22], slam: [12, 13, 14, 16], targets: 2 } },
  { id: 57, class: 'ultimate', opens: 7, element: 'shadow', name: ['Hound of the Deep', '深渊之犬'], // combat/rt_does_hound.js
    text: ['Ultimate. A short dance, a stamp, and a giant hound of lava breaks through the floor beside you. One beam sweeps over everyone before it, then the deep takes it back.', '终极：一段短舞，一记顿足，熔岩巨犬自你身旁破土而出，一道光束横扫前方敌人，随后重归深渊。'],
    ranks: [['11 m, 4 animals', '11 米，4 只'], ['12 m, 5 animals', '12 米，5 只'], ['13 m, 7 animals', '13 米，7 只'], ['14 m, 9 animals', '14 米，9 只']],
    numbers: { wind: 8, busy: 104, free: 84, breaks: 0, whole: true, around: true, reach: [11, 12, 13, 14], stamp: 42, crack: 72, paw: 84, second: 96, up: 108, breath: 138, beam: 168, over: 222, look: 228, sink: 240, gone: 276, slam: [12, 13, 14, 16], power: [40, 42.4, 45, 48], burn: [5.8, 6.1, 6.5, 7], burns: 4, every: 20, targets: [4, 5, 7, 9] } },
  { id: 58, class: 'ultimate', opens: 9, element: 'lightning', name: ['Thunder Wyrm', '天雷龙'], // combat/rt_does_thunder.js
    text: ['Ultimate. A hand sign turns the sky black and wakes a storm dragon above you. Bring your arm down and it dives, rams its prey into the ground and strikes everyone at once.', '终极：结印之后，天色骤黑，雷龙在云中睁眼。挥臂落下，雷龙俯冲而下，将敌人撞入大地，天雷同时劈中所有敌人。'],
    ranks: [['12 m around, 10 animals', '12 米，10 只'], ['13 m, 12 animals', '13 米，12 只'], ['14 m, 14 animals', '14 米，14 只'], ['15 m, 16 animals', '15 米，16 只']],
    numbers: { wind: 8, busy: 312, free: 214, breaks: 0, whole: true, around: true, reach: [12, 13, 14, 15], quiet: 156, dive: 184, strike: 209, stun: .9, every: 14, beats: 3, after: [7, 7.4, 7.8, 8.3], power: [166, 176, 187, 199], targets: [10, 12, 14, 16] } },
  { id: 59, class: 'ultimate', opens: 7, element: 'physical', name: ['Iron Courier', '铁甲快递'], // combat/rt_does_courier.js
    text: ['Ultimate. You whistle and an old delivery truck races in, right over your enemies, stands up as a lion of iron and fights beside you with its cannon.', '终极：一声口哨，老旧的送货车疾驰而来，碾过敌人，变身为钢铁狮卫，用巨炮与你并肩作战。'],
    ranks: [['12 s, 2.5 m blast', '12 秒，爆炸 2.5 米'], ['13.5 s, 2.6 m', '13.5 秒，2.6 米'], ['15 s, 2.7 m', '15 秒，2.7 米'], ['16.5 s, 2.8 m', '16.5 秒，2.8 米']],
    numbers: { wind: 8, busy: 212, free: 204, breaks: 0, whole: true, around: true, reach: 12, in: 24, post: 72, up: 156, roar: 168, loud: 7, rush: 46, others: .45, jolt: 16, shout: 6, lasts: [720, 810, 900, 990], every: 90, power: [9.6, 10.2, 10.8, 11.3], blast: [2.5, 2.6, 2.7, 2.8], targets: [5, 6, 7, 8], feet: 2.6, stamp: 24, again: 240, tread: 14 } },
  { id: 60, class: 'ultimate', opens: 13, element: 'fire', name: ['Hot Lines', '炽光流影'], // combat/rt_does_hotlines.js: the numbers of 49
    text: ['Ultimate. You draw eight strokes of molten light and leave them hanging. Sheathe the blade and they snap, one after another.', '终极：挥出八道熔光，悬于空中。收刀入鞘，炽线逐一绷断。'],
    ranks: [['8 m, 4 animals', '8 米，4 只'], ['9 m, 5 animals', '9 米，5 只'], ['10 m, 6 animals', '10 米，6 只'], ['11 m, 8 animals', '11 米，8 只']],
    numbers: { wind: 8, busy: 214, free: 172, breaks: 0, whole: true, around: true, reach: [8, 9, 10, 11], draw: 52, strokes: 8, each: 8, still: 12, snap: 3, power: [17.8, 18.1, 19.4, 20.9], across: [.3, .33, .32, .37], last: [42, 52, 56, 62], targets: [4, 5, 6, 8] } },
  { id: 61, class: 'ultimate', opens: 14, element: 'light', name: ['Summon Enlightenment', '千手菩提'], // combat/rt_does_palms.js
    text: ['Ultimate. You join your palms. A great golden figure with a hundred arms rises behind you, and its hands come down on your target and all who stand near.', '终极：双手合十，百臂金身在你身后升起，万掌自天而降，落在目标与周围的敌人身上。'],
    ranks: [['4.5 m wide, 4 animals', '4.5 米，4 只'], ['4.8 m, 5 animals', '4.8 米，5 只'], ['5.1 m, 6 animals', '5.1 米，6 只'], ['5.5 m, 8 animals', '5.5 米，8 只']],
    numbers: { wind: 8, busy: 212, free: 188, breaks: 0, whole: true, reach: 13, blast: [4.5, 4.8, 5.1, 5.5], quiet: 158, first: 180, wait: 22, every: 10, beats: 8, last: 296, power: [58, 61.5, 65, 69], each: [6.5, 6.9, 7.3, 7.7], end: [74, 78.5, 83, 88], others: .5, targets: [4, 5, 6, 8] } },
  { id: 64, class: 'ultimate', opens: 61, by: 'vesper', element: 'shadow', name: ['Starless Hour', '无星之时'], // combat/rt_does_starless.js (62 and 63 are orders for your companion)
    text: ['Ultimate. The stars go out and everyone near you is frozen in time. Then one great blow lands on all of them. A giant is too great to freeze, but it feels the blow.', '终极：群星熄灭，周围的敌人被冻结在时间里，随后一记重击同时落在他们身上。巨兽无法被冻结，但逃不过这一击。'],
    ranks: [['9 m around, 5 animals', '9 米，5 只'], ['10 m, 6 animals', '10 米，6 只'], ['11 m, 8 animals', '11 米，8 只'], ['12 m, 10 animals', '12 米，10 只']],
    numbers: { wind: 8, busy: 226, free: 204, breaks: 0, whole: true, around: true, reach: [9, 10, 11, 12], stop: 40, strike: 190, power: [176, 187, 198, 211], targets: [5, 6, 8, 10], down: 1 } },
  { id: 65, class: 'ultimate', opens: 61, by: 'vesper', element: 'water', name: ['Altar of Still Water', '静水祭坛'], // combat/rt_does_altar.js
    text: ['Ultimate. Still water spreads round you. Whoever stands in it is cut again and again, faster than the eye, and then the water burns violet.', '终极：静水在你四周铺开，水中的敌人被看不见的快刀连连斩中，随后水面燃起紫焰。'],
    ranks: [['8 m around, 4 animals', '8 米，4 只'], ['9 m, 5 animals', '9 米，5 只'], ['10 m, 6 animals', '10 米，6 只'], ['11 m, 8 animals', '11 米，8 只']],
    numbers: { wind: 8, busy: 268, free: 252, breaks: 0, whole: true, around: true, reach: [8, 9, 10, 11], open: 40, first: 50, every: 10, beats: 18, fire: 240, each: [6, 6.4, 6.8, 7.2], end: [76, 81, 86, 92], targets: [4, 5, 6, 8] } },
  { id: 66, class: 'ultimate', opens: 15, element: 'fire', name: ['Dance of the Fire Dragon', '炎龙之舞'], // combat/rt_does_firedragon.js
    text: ['Ultimate. Your blade catches fire, a mark of the sun burns on your brow. Three cuts at the speed of light, and then the dragon in the sword breaks loose and dances through everyone near you.', '终极：剑身燃起烈焰，额间浮现日纹。三道光速斩击之后，剑中炎龙破刃而出，舞过周围所有敌人。'],
    ranks: [['8 m around, 4 animals', '8 米，4 只'], ['9 m, 5 animals', '9 米，5 只'], ['10 m, 6 animals', '10 米，6 只'], ['11 m, 8 animals', '11 米，8 只']],
    numbers: { wind: 8, busy: 226, free: 206, breaks: 0, whole: true, around: true, reach: [8, 9, 10, 11], mark: 40, first: 88, every: 22, beats: 3, loose: 150, strike: 188, each: [27, 28.5, 30.5, 32.5], end: [90, 96, 101, 107], targets: [4, 5, 6, 8], down: 1 } },
  { id: 67, class: 'ultimate', opens: 16, element: 'wind', name: ['Heart of the Gale', '长风之心'], // combat/rt_does_gale.js
    text: ['Ultimate. You stand still and breathe the wind in. Then you open your arms: a dome of wind bursts out and throws everyone near you high and far. Giants stand, but are pushed back a step.', '终极：静立吸纳长风，随后张开双臂，风之穹顶向外迸发，将四周敌人高高抛飞。巨兽不会被抛起，只会被逼退一步。'],
    ranks: [['8 m around, 4 animals', '8 米，4 只'], ['9 m, 5 animals', '9 米，5 只'], ['10 m, 6 animals', '10 米，6 只'], ['11 m, 8 animals', '11 米，8 只']],
    numbers: { wind: 8, busy: 156, free: 138, breaks: 0, whole: true, around: true, reach: [8, 9, 10, 11], hush: 62, burst: 78, front: .6, power: [165, 175, 185, 196], targets: [4, 5, 6, 8], far: 7, high: 3.6, air: 66 } },
];
