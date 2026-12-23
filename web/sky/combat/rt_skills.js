// One catalogue for the loadout, targeting reticle, cooldown clock and replay.
export const STARTER = [1, 7, 6, 19];
const skills = [
  // id, element, recovery (s), reach (m), name and effect in both game languages
  [1, 'lightning', 5, 11, 'Elektroschok', '连锁闪电', 'Houd vast. Bliksem springt verder via natte doelen.', '长按持续放电。潮湿目标可让电弧跳得更远。'],
  [2, 'lightning', 6, 6, 'Donderstap', '雷步', 'Schiet vooruit en schok alles op je pad.', '向前冲刺，电击沿途敌人。'],
  [3, 'lightning', 9, 10, 'Stormroeper', '唤雷', 'Een wolk treft vijanden om de beurt.', '召来雷云，轮流劈向范围内的敌人。'],
  [4, 'lightning', 14, 0, 'Hoogspanning', '超载', 'Ren en sla sneller. Bliksem wordt sterker.', '加快移动和攻击，增强雷电。'],
  [5, 'lightning', 8, 11, 'Hemelvonnis', '天罚', 'Een zware bliksemflits, dan een schokgolf.', '重雷落下，紧接一道冲击波。'],
  [6, 'fire', 6, 6, 'Drakenadem', '龙息', 'Houd vast en stuur een waaier van vuur.', '长按并转向，喷出扇形火焰。'],
  [7, 'fire', 12, 0, 'Vlammenzwaard', '烈焰之刃', 'Je wapen brandt 8 s. De derde slag stuurt een vuurzee.', '武器燃烧八秒，第三击放出火浪。'],
  [8, 'fire', 12, 10, 'Meteorenregen', '流星雨', 'Vijf inslagen laten de grond branden.', '五颗陨石接连落下，点燃地面。'],
  [9, 'fire', 9, 7, 'Feniksduik', '凤凰俯冲', 'Stijg op en land in een ring van vuur.', '展翅升空，俯冲落地时掀起火环。'],
  [10, 'fire', 9, 8, 'Uitbarsting', '熔岩喷发', 'Vuur reist door de grond en barst omhoog.', '地火向前蔓延并喷发。'],
  [11, 'ice', 7, 4, 'Vorstring', '霜环', 'Bevries de wezens om je heen.', '冻结身边的敌人。'],
  [12, 'ice', 4, 12, 'IJslans', '冰枪', 'Doorboor alle doelen op één lijn.', '刺穿直线上的所有敌人。'],
  [13, 'ice', 8, 9, 'IJskerker', '冰牢', 'Sluit één doel in ijs. Verbrijzel het met een zware slag.', '用冰封住目标，重击可将冰牢打碎。'],
  [14, 'ice', 10, 9, 'Sneeuwstorm', '暴风雪', 'Stuur een storm die vijanden vertraagt.', '引导一场减速敌人的暴风雪。'],
  [15, 'shadow', 5, 8, 'Schimslag', '幻袭', 'Verschijn achter je doel op veilige grond en sla toe.', '闪到目标背后的安全地面并攻击。'],
  [16, 'shadow', 12, 0, 'Dubbelgangers', '影分身', 'Twee schimmen doen je slagen na.', '两道分身模仿你的攻击。'],
  [17, 'gravity', 10, 9, 'Zwart gat', '黑洞', 'Trek kleine wezens naar één plek en verpletter ze.', '将小型敌人聚在一起并压碎。'],
  [18, 'shadow', 6, 8, 'Leegtesnede', '虚空斩', 'De snede barst even later open.', '留下片刻后爆开的裂隙。'],
  [19, 'wind', 12, 0, 'Zweven', '悬浮', 'Zweef 6 s. Spring om te stijgen, houd C vast om te dalen.', '悬浮六秒。跳跃上升，按住 C 下降。'],
  [20, 'wind', 11, 0, 'Hemelvlucht', '天翔', 'Glijd steeds sneller. Val aan om te duiken.', '加速滑翔，攻击时俯冲。'],
  [21, 'wind', 5, 6, 'Windstoot', '疾风突进', 'Glijd vooruit en duw kleine vijanden opzij.', '滑行并撞开小型敌人。'],
  [22, 'gravity', 9, 5, 'Zwaarteklap', '重力猛击', 'Til vijanden op en sla ze tegen de grond.', '将敌人升到空中，再砸向地面。'],
  [23, 'gravity', 12, 0, 'Hemels schild', '神圣屏障', 'Een koepel vangt 35% van je maximale leven op.', '屏障可吸收生命上限百分之三十五的伤害。'],
  [24, 'physical', 4, 0, 'Tegenslag', '精准反击', 'Weer vlak voor de klap om dubbel terug te slaan.', '在受击前格挡，反击造成双倍伤害。'],
  [25, 'water', 14, 7, 'Heilbron', '治愈圣域', 'Blijf in de kring om leven te herstellen.', '停留在圆内可持续恢复生命。'],
  [26, 'shadow', 9, 0, 'Weerspiegeling', '奥术反射', 'Kaats de komende 3 s projectielen terug.', '三秒内将飞弹反射给施法者。'],
  [27, 'lightning', 5, 13, 'Boogstroom', '电弧', 'Een langere, sterkere keten van stroom.', '释放更远更强的连锁电弧。'],
  [28, 'gravity', 12, 0, 'Magneetzweef', '磁悬浮', 'Zweef 7 s achter een dun schild.', '带着护盾悬浮七秒。'],
  [29, 'gravity', 12, 0, 'Krachtveld', '力场', 'Een schild duwt kleine aanvallers weg.', '展开护盾，推开身边的小型敌人。'],
  [30, 'gravity', 8, 10, 'Verplettering', '重力碾压', 'Klem een groep vast en druk ze neer.', '禁锢一群敌人并将其压倒。'],
  [31, 'lightning', 4, 13, 'Energiepijlen', '能量弹', 'Drie snelle ontladingen op een rij.', '沿直线连续发射三枚能量弹。'],
  [32, 'lightning', 14, 11, 'Kleine wachters', '机械使魔', 'Twee wachters bestoken je doel.', '两名机械使魔交替攻击目标。'],
  [33, 'shadow', 4, 6, 'Korte sprong', '瞬移', 'Spring naar veilige grond in de gekozen richting.', '瞬移到前方的安全地面。'],
  [34, 'shadow', 13, 0, 'Spiegelbeeld', '幻影双身', 'Sterke schimmen herhalen je aanvallen.', '强力幻影重复你的攻击。'],
  [35, 'gravity', 10, 0, 'Absorptie', '能量吸收', 'Zet een inkomende slag om in leven.', '吸收下一击，转化为生命。'],
  [36, 'lightning', 9, 11, 'Sterrenvuur', '轨道打击', 'Gerichte stralen volgen je doel.', '追踪目标，降下多束光柱。'],
  [37, 'gravity', 24, 11, 'Vorstenvonnis', '君王裁决', 'Stijg op. Lichtstralen komen samen in één schokgolf.', '腾空升起，光柱汇成一道冲击波。'],
];
export const SKILLS = Object.fromEntries(skills.map(([id, element, cd, range, name, zh, text, info]) =>
  [id, { id, element, cd, range, name, zh, text, info }]));

export const REACTIONS = {
  surge: ['Geleiding', '导电'], vortex: ['Vuurhoos', '火旋风'], shatter: ['Verbrijzeld', '碎冰'],
  ignite: ['Ontploffing', '毒爆'], slick: ['IJsbaan', '结冰'], pulse: ['Magneetpuls', '磁脉冲'],
  dark: ['Zwart vuur', '幽火'], orbit: ['Sterrenval', '星落'], fracture: ['Pantserbreuk', '破甲'],
  tempest: ['Onweer', '雷暴'], steam: ['Stoomstoot', '蒸汽'], eclipse: ['Verduistering', '蚀'],
};
