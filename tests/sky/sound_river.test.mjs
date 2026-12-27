// The sound of the Blue River follows the times of the spell. It has them as numbers of its own, because the thread that makes the sounds loads no rules.
import { test } from 'node:test'; import assert from 'node:assert/strict'; import { OPEN, SHUT } from '../../web/sky/combat/sound_river.js'; import { SPELLS } from '../../web/sky/echo/rules/spells.js';
test('the river sounds when it opens and shuts', () => { const R = SPELLS[53]; assert.equal(OPEN, (R.open - R.wind) / 60); assert.equal(SHUT, (R.shut - R.wind) / 60); });
