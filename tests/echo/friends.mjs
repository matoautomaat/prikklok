// For the tests: a friend that has come along, put straight into the drawer. In the game that only happens at its home
// (echo/habitat.js); the old song and the lanterns are closed, so the tests cannot use those either.
//   join({ db, staff, now }, 'mosso', { level: 9 }) -> the new creature. Ask 'hello' after it, then the phone knows it too
import { BY_ID } from '../../web/sky/echo/rules/species.js';
import { withStars } from '../../web/sky/echo/rules/catch.js';
import { newPlayer } from '../../web/sky/echo/rules/core.js';
export const ORDINARY = ['mosso', 'porsela', 'tingel', 'bambas', 'vonkel', 'zijdra', 'dakko'].filter(id => BY_ID[id]);
export function join({ db, staff = 'me', now }, species = ORDINARY[Object.keys(db.S.creatures).length % ORDINARY.length], more = {}) {
  const p = db.S.players[staff] ??= newPlayer(now), c = { id: 'c' + db.S.next++, stage: 0, xp: 0, at: now, species, level: 4, temper: 'calm', hue: 'plain', from: 'meadow', hearts: 1, ...more };
  db.S.creatures[c.id] = { ...c, staff }; for (const [l, n] of [[p.team.fight, 3], [p.team.walk, 3], [p.party, 6]]) if (l.length < n) l.push(c.id);
  p.book[species] = (p.book[species] ?? 0) | 1; p.pages[species] = withStars(p.pages[species] | 0, ['seen', 'caught']); return c;
}
