// WOLKENTUIN: the colours of a day. Colours only, no picture: look.js lays them over its own hours (HOURS) and blends them as it always did, so nothing more is drawn.
// The owner, 29-12: "i want the day to be more variety, like morning, dawn, sunrise, sunset, dusk dawn, all beautiful colours". A day goes dawn, sunrise, golden morning, morning,
// noon, golden afternoon, sunset, dusk, blue hour, night. Not every day has the same colours: the day of the isles (rules/clock.js: day, the same for everybody) says which row it is.
//   paletteOf(day)            which row, 0..5        lit(hour)  how much the hour wins from the colours of a place: most at sunrise and sunset
//   DAYS[row][hour]           what is other than in HOURS, by the hour of the light
//   lightHour(clock)          the hour of the light at an hour of the clock: all of them get their minutes, and the night stays a night
// A day begins while it is still dark: after TURN the sky belongs to the next day, and a night is nearly the same in every row, so the change is never seen.
export const TURN = 0.868, ROWS = 6;
const ORDER = [0, 3, 1, 4, 2, 5]; // two that look alike never follow each other
export const paletteOf = day => ORDER[((Math.floor(day) % ROWS) + ROWS) % ROWS];

// [hour of the clock, hour of the light]: minutes of 24:   sunrise 0-1, golden morning 1-3, morning 3-7, noon 7-12, golden 13-14.5, sunset 15-16.5, dusk 16.5-18, blue hour 18-19, night 19-22.6, dawn 22.6-24
const WAY = [[0, 0], [0.05, 0.04], [0.13, 0.13], [0.29, 0.28], [0.40, 0.41], [0.52, 0.53], [0.585, 0.605], [0.645, 0.662], [0.70, 0.712], [0.752, 0.755], [0.795, 0.81], [0.938, 0.925], [0.972, 0.968], [1, 1]];
export const lightHour = h => { h -= Math.floor(h); let i = 1; while (h > WAY[i][0]) i++; const [a, x] = WAY[i - 1], [b, y] = WAY[i]; const v = x + (y - x) * (h - a) / (b - a); return v - Math.floor(v); };

// how much an area gives way to the sky: at noon a garden has its own light, a sunset belongs to everybody
const FREE = [[0, 0.62], [0.05, 0.42], [0.15, 0.10], [0.28, 0], [0.53, 0], [0.605, 0.45], [0.665, 0.68], [0.712, 0.62], [0.755, 0.40], [0.81, 0], [0.925, 0], [0.968, 0.45], [1, 0.62]];
export const lit = h => { let i = 1; while (i < FREE.length - 1 && h > FREE[i][0]) i++; const [a, x] = FREE[i - 1], [b, y] = FREE[i], k = Math.max(0, Math.min(1, (h - a) / (b - a))); return x + (y - x) * k * k * (3 - 2 * k); };

// of each: sun and shade on everything that stands, the sky from above to the horizon (top mid low), the air far off (fog glow), clouds (light cl, middle cm, shade cs, edge ce), the sea of clouds (sl ss)
export const DAYS = [
  { // 0  peach: warm and friendly, the one that was always there
    0.605: { sun: '#FFD694', top: '#5E74C4', mid: '#C7A4C8', low: '#FFD998', fog: '#E8C2B0', glow: '#FFDE94', cl: '#FFE6A6', cm: '#EBB4B8', cs: '#9A84C0' },
    0.665: { sun: '#FFB48E', top: '#2A3A86', mid: '#9A68A8', low: '#FF9A62', fog: '#B5829E', glow: '#FFA464', cl: '#FFB288', cm: '#C67C9C', cs: '#54509A', ce: '#FFDC9C', sl: '#F4A294', ss: '#7C62A2' },
  },
  { // 1  rose and mint: a pink morning over green air, an evening like the inside of a shell
    0.968: { top: '#123054', mid: '#4C6C98', low: '#E8A4B4', fog: '#64789E', glow: '#F4AEB8', cl: '#CC98B4', cm: '#6C76A6' },
    0: { sun: '#FFC6BC', shade: '#7E8ACC', up: '#96B0E2', rim: '#FFD8D2', top: '#3A86B4', mid: '#98C8C8', low: '#FFB4B4', fog: '#D2B8C8', glow: '#FFB2AA', cl: '#FFC8CC', cm: '#E2A4C4', cs: '#7C7CB8', ce: '#FFE4DC', sl: '#FBCBD0', ss: '#9AA2CA' },
    0.05: { sun: '#FFDCC4', top: '#3A96C6', mid: '#94D2D8', low: '#FFD6CC', fog: '#DEDFE2', glow: '#FFD2C2', cl: '#FFF0EE', cm: '#F0CEDC', cs: '#9AA6D4', sl: '#FFEAE8', ss: '#B6CCDE' },
    0.15: { top: '#2A86CC', mid: '#78C4E4', low: '#EAF0E2', fog: '#CCE8EC', cm: '#DCE8F0' },
    0.41: { top: '#1A72C4', mid: '#56B6E8', low: '#CFF0EC', fog: '#BEE4EE' },
    0.605: { sun: '#FFD2B0', shade: '#A48CCC', top: '#4C86BC', mid: '#AFC0CE', low: '#FFC8B4', fog: '#E4C2C4', glow: '#FFCCAE', cl: '#FFDCCA', cm: '#EEAEBE', cs: '#9488C0', sl: '#FFD4C4', ss: '#B498C2' },
    0.665: { sun: '#F8AAA8', shade: '#6C6ABC', top: '#1F4C80', mid: '#8A74A8', low: '#FF8E9A', fog: '#B2809E', glow: '#FF9C9C', cl: '#FFA4AC', cm: '#CC74A4', cs: '#4E5294', ce: '#FFD0BC', sl: '#F298AC', ss: '#7466A4' },
    0.712: { top: '#0C2448', mid: '#40507E', low: '#E07E94', fog: '#5C5480', glow: '#F48E9C', cl: '#CE829A', cm: '#68548C' },
    0.755: { top: '#04142A', mid: '#123050', low: '#4C6690', fog: '#1C3254', glow: '#6A6E96' },
  },
  { // 2  amber and deep blue: copper light, long and clear
    0.968: { top: '#0A1844', mid: '#3C4A8C', low: '#E8A070', fog: '#585A84', glow: '#F4AC74', cl: '#C09080', cm: '#645C8C' },
    0: { sun: '#FFC080', shade: '#7480C8', down: '#C29468', rim: '#FFD8A0', top: '#1E5CB0', mid: '#8AA2CC', low: '#FFBE70', fog: '#CCB09C', glow: '#FFB45C', cl: '#FFD494', cm: '#DCA084', cs: '#6470AC', ce: '#FFE8A8', sl: '#F8C898', ss: '#8C8EBA' },
    0.05: { sun: '#FFDA96', top: '#1C6CC8', mid: '#72B0E4', low: '#FFE0A0', fog: '#DCDCD0', glow: '#FFD688', cl: '#FFF2CC', cm: '#ECD4BC', cs: '#8C98CC' },
    0.15: { top: '#1668CC', mid: '#5CACEC', low: '#F6EACA', glow: '#FFE6AE' },
    0.41: { top: '#1058BC', mid: '#3C98E8', low: '#CCE4F0', fog: '#B8D4F0' },
    0.605: { sun: '#FFCE78', shade: '#987CBC', top: '#3C6CB4', mid: '#C4A48C', low: '#FFCC70', fog: '#E4B888', glow: '#FFD070', cl: '#FFDC84', cm: '#E89C74', cs: '#8C6C9C', ce: '#FFF0B0', sl: '#FFCC84', ss: '#B4869C' },
    0.665: { sun: '#FFA262', shade: '#6460AC', down: '#B4705C', top: '#142C70', mid: '#765C8C', low: '#FF8436', fog: '#AC7468', glow: '#FF9038', cl: '#FF9C58', cm: '#C4605C', cs: '#403C78', ce: '#FFD484', sl: '#EC8C64', ss: '#684E7C' },
    0.712: { top: '#08144A', mid: '#343070', low: '#E46C3C', fog: '#54406C', glow: '#F87C48', cl: '#CC7058', cm: '#5C3C70' },
    0.755: { top: '#030A26', mid: '#101E50', low: '#54487C', glow: '#7C5C80' },
  },
  { // 3  lilac: soft and quiet, everything a little like silk
    0.968: { top: '#1A1A54', mid: '#5A4E9C', low: '#DCA0CC', fog: '#6C609C', glow: '#E8ACC8', cl: '#BC90C0', cm: '#6C5CA4' },
    0: { sun: '#F6C4C8', shade: '#8480D0', up: '#A4A0EC', down: '#AC8EA0', rim: '#FFDCE4', top: '#4C5CC0', mid: '#B49CE0', low: '#FCC0CC', fog: '#CCB0DC', glow: '#FCC0C4', cl: '#FCD0DC', cm: '#CCA0DC', cs: '#706CBC', ce: '#FFE4E8', sl: '#F0CCE0', ss: '#9C90D4' },
    0.05: { sun: '#FFE0CC', shade: '#9292DE', top: '#4478D0', mid: '#A0B4F0', low: '#FCDCE0', fog: '#DCD8F0', glow: '#FFDCD0', cl: '#FFF4F4', cm: '#E4D0F0', cs: '#A09CDC', sl: '#FFECF2', ss: '#C0BCEA' },
    0.15: { top: '#3478D4', mid: '#84B4F4', low: '#F0E8F0', fog: '#D4DCF8', cm: '#DCDCF8', cs: '#989EE0' },
    0.41: { top: '#2464CC', mid: '#60A4F4', low: '#DCE4FA', fog: '#C4D4FA' },
    0.605: { sun: '#FCD0B8', shade: '#9C8CDC', top: '#6470CC', mid: '#C4A4E0', low: '#FFD0C4', fog: '#DCBCDC', glow: '#FFD0BC', cl: '#FFDCD4', cm: '#DCACDC', cs: '#8C7CCC', sl: '#FCD0DC', ss: '#AC94DC' },
    0.665: { sun: '#E8A8C0', shade: '#6862BC', top: '#2C2C80', mid: '#8460B8', low: '#F894BC', fog: '#9C74B4', glow: '#FC9CB8', cl: '#F0A4C8', cm: '#A870BC', cs: '#4C4494', ce: '#FFCCD0', sl: '#DC98CC', ss: '#6C5CB0' },
    0.712: { top: '#141450', mid: '#463888', low: '#C878AC', fog: '#58488C', glow: '#E08CB0', cl: '#B07CB0', cm: '#5C4894' },
    0.755: { top: '#090A2E', mid: '#1E1E5C', low: '#5C4C94', fog: '#26265C', glow: '#70589C' },
  },
  { // 4  fire: the big red evening, and a dawn with a green edge
    0.968: { top: '#0C2450', mid: '#3C6C8C', low: '#DCB88C', fog: '#587488', glow: '#ECC494', cl: '#B4A498', cm: '#5C7494' },
    0: { sun: '#FFCC94', shade: '#7888C4', top: '#2070B4', mid: '#8CC0BC', low: '#FFD08C', fog: '#C4C4B4', glow: '#FFC884', cl: '#FFDCAC', cm: '#D8B4A4', cs: '#6C84B0', ce: '#FFECB8', sl: '#F4D4AC', ss: '#8CA4BC' },
    0.05: { top: '#2484CC', mid: '#78C4DC', low: '#FCECB8', fog: '#D4E4DC' },
    0.605: { sun: '#FFC890', shade: '#A07CB8', top: '#6068B4', mid: '#CC8CA4', low: '#FFBC7C', fog: '#E0A89C', glow: '#FFC078', cl: '#FFCC90', cm: '#E88C88', cs: '#84689C', ce: '#FFE8AC', sl: '#FFBC94', ss: '#AC7CA4' },
    0.665: { sun: '#FF9474', shade: '#6858A8', down: '#AC6460', rim: '#FFB47C', top: '#281C5C', mid: '#8C3C78', low: '#FF6440', fog: '#9C5470', glow: '#FF7444', cl: '#FF8060', cm: '#B44068', cs: '#40286C', ce: '#FFC880', sl: '#E46C6C', ss: '#5C3C7C' },
    0.712: { sun: '#CC7474', top: '#140E3C', mid: '#4C2460', low: '#DC4C44', fog: '#502C5C', glow: '#F4644C', cl: '#C45458', cm: '#582C64', cs: '#1E1444' },
    0.755: { top: '#08081E', mid: '#1E1844', low: '#5C3460', fog: '#241C44', glow: '#7C4464' },
  },
  { // 5  clear glass: cool and bright, a lemon morning and an evening of turquoise
    0.968: { top: '#0A2448', mid: '#34648C', low: '#C8C4B0', fog: '#4C7090', glow: '#E0D0AC', cl: '#A4ACB4', cm: '#507498' },
    0: { sun: '#FFE0A4', shade: '#7C94CC', up: '#94C0E4', down: '#B4A884', top: '#1C7CB8', mid: '#84CCD4', low: '#FFE8AC', fog: '#C4D8D0', glow: '#FFE49C', cl: '#FFF0C8', cm: '#CCD0D0', cs: '#7494BC', ce: '#FFF8CC', sl: '#F8ECCC', ss: '#98B8CC' },
    0.05: { sun: '#FFECB8', top: '#1C84D0', mid: '#70C8EC', low: '#FCF4CC', fog: '#D0ECEC', cl: '#FFFFF0', cm: '#D4E8F0' },
    0.15: { top: '#1478D0', mid: '#58BCF0', low: '#E8F4E4', fog: '#C4E8F4' },
    0.41: { top: '#0C64C4', mid: '#3CACF0', low: '#C4F0F4', fog: '#B4E4F4' },
    0.605: { sun: '#FFE49C', shade: '#8C94CC', top: '#2C84B8', mid: '#9CCCC4', low: '#FFE494', fog: '#D8D4B4', glow: '#FFE48C', cl: '#FFF0B0', cm: '#E4C8A8', cs: '#8494B8', sl: '#FCE8B4', ss: '#A4B0C0' },
    0.665: { sun: '#FCC48C', shade: '#5C74B4', down: '#9C8480', top: '#0C4878', mid: '#4C9098', low: '#FFC070', fog: '#9CA09C', glow: '#FFBC68', cl: '#FFC88C', cm: '#B88C98', cs: '#3C5C8C', ce: '#FFE8A4', sl: '#E4B49C', ss: '#587CA0' },
    0.712: { sun: '#C89C8C', top: '#04204C', mid: '#1C5470', low: '#DC9468', fog: '#3C5878', glow: '#F0A470', cl: '#B88C88', cm: '#4C5C84', cs: '#183058' },
    0.755: { top: '#02102A', mid: '#0C2C4C', low: '#3C6080', fog: '#14304C', glow: '#5C7088' },
  },
];
