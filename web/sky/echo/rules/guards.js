// ECHO ISLES: who stands guard in the lands on the other turtles: the two knights and the dragon of the castle, the butler of the
// haunted house. Played like a trainer (field.js), decided by the server. Where they stand is in places/ (C.guards, the same ids).
// Friendly: your team is rested before and after, losing costs nothing, and every time you lost it is gentler.
import { DAY } from './clock.js';
import { EASE, trainerTeam } from './temples.js';

// team: [species, grown?, level, temper], in the order they come. gives: what the first time brings
export const GUARDS = [
  { id: 'cs_hall', land: 'castle', skill: 'easy', name: ['Ridder Bram', '骑士布拉姆'], team: [['vliero', 0, 8, 'calm'], ['dakko', 0, 9, 'proud']],
    before: ['Halt! Eerst een spelletje, dan de trap.', '站住！先玩一局，再上楼。'], after: ['Knap! Dat was lang geleden.', '厉害！好久没这么开心了。'], gives: { lanterns: { paper: 3 }, dumplings: 3 } },
  { id: 'cs_throne', land: 'castle', skill: 'hard', name: ['Ridder Roos', '骑士萝丝'], team: [['tingel', 0, 10, 'calm'], ['geodor', 0, 11, 'brave']],
    before: ['Bram liet jullie door? Dan wil ik het ook zien.', '布拉姆放你们过来了？那我也要看看。'], after: ['Jullie passen goed op elkaar.', '你们把彼此照顾得很好。'], gives: { lanterns: { jade: 1 }, dumplings: 3 } },
  { id: 'cs_dragon', land: 'castle', skill: 'hard', name: ['De draak', '巨龙'], team: [['vonkel', 0, 11, 'brave'], ['dakko', 0, 12, 'proud'], ['geodor', 0, 12, 'calm'], ['zijdra', 0, 13, 'proud']],
    before: ['Eerst mijn kleintjes. Durf je?', '先过我这几个小家伙的关。敢吗？'], after: ['Hm. Jullie zijn dapper én lief.', '嗯，你们又勇敢又善良。'], gives: { lanterns: { gold: 1 }, crystals: 2 } },
  { id: 'haunt_butler', land: 'haunt', skill: 'easy', name: ['Meneer Zilver', '银管家'], team: [['lumi', 0, 7, 'shy'], ['inkra', 0, 8, 'calm']],
    before: ['Eerst een spelletje?', '先来一局？'], after: ['Heel netjes!', '打得真好！'], gives: { lanterns: { jade: 1 }, dumplings: 2 } },
];
export const GUARD = Object.fromEntries(GUARDS.map(g => [g.id, g]));
export const GUARD_LOST = ['Goed gespeeld! Rust even uit en probeer het nog eens.', '玩得不错！歇一歇，再来一次。'];
// lost: how often you lost to him since you came. Two levels gentler every time, and from the third time one stays at home
export const guardTeam = (g, lost = 0, friends = 60) => trainerTeam(g, Math.min(EASE, lost * 2), friends);
export const guardAgain = (was, now) => (!was || now - (was.gave ?? was.at) >= DAY ? { dumplings: 1 } : {}); // beaten again: something small, once a day of the isles
