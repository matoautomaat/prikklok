// WOLKENTUIN, the Hundred-Year Night, steps 1 and 2: the clocks strike thirteen and Elowen falls asleep standing; you carry her out of the wood to the house. Halfway a
// night creature comes: she lies on the moss while you fight, and you pick her up again. In your arms: ../carry.js, which asks for `free`. The conductor: ./run.js
//   const N = createNight(K, { her, state, ask, offers, busy })     her() her figure or null     ask(what) to the service: null when it said no     offers(...) for the button
//   N.free -> for carry.js, or null     N.arms     N.spot(step) -> where the marker points now, or null     N.sleep()  N.carry(s)  N.bed()  in every picture of that step     N.hide()     N.update(dt)     N.stop()     N.dispose()
import { STEP } from '../rules/rose.js';
import { bench } from '../habitat/shapes_a.js';
import { maker, spot, ball, box } from '../tales/shapes.js';
import { PLACES } from './places.js';
import { WORDS } from './texts.js';
const { hypot, abs, min } = Math, SIDE = Math.PI / 2;
export const STROKE = 1.15, MOSS = 2.6, BED = 3.4; // seconds between two strokes of the clock; metres: here you lay her down
const LIES = { moss: { ...PLACES.moss, up: .2 }, bed: { ...PLACES.bed, up: .3 } };
export function createNight(K, { her, state, ask, offers, busy }) {
  const { me, w, X } = K, away = q => hypot(me.x - q.x, me.z - q.z), q = { id: 'thorn', kind: 'rose', a: null, B: null, name: '', still: false, asleep: true, hold, label: () => (homeward() ? K.t('b_bed') : null) };
  let arms = false, asleep = false, striking = false, on = null /* what she lies on: 'moss', 'bed', or a place on the ground */, k = 1, gone = false, beds = null, roamed = false, was = 0, told = false;
  const carry = () => X.parts?.carry, homeward = () => { const s = state(); return s.s === STEP.carry && !!s.m && away(PLACES.bed) < BED && abs(me.y - PLACES.bed.y) < 1.6; };
  // ------------------------------------------------------------ what she lies on: a cushion of moss in the wood, a quilt in the hall
  function made() {
    if (beds) return beds; const G = bench({ row: { id: 'rose beds' }, look: K.look, ground: () => 0 }), a = maker(), b = maker(), A = spot([PLACES.moss.x, PLACES.moss.z], 0, K.ground(PLACES.moss.x, PLACES.moss.z)), H = spot([PLACES.bed.x, PLACES.bed.z], 0, PLACES.bed.y);
    ball(a, A, '#6d8f4e', [0, .02, 0], [1.25, .2, .66], { n: 16 }); for (const [x, z, r] of [[-1.1, .3, .4], [1.05, -.28, .46], [.3, .5, .36], [-.4, -.5, .4]]) ball(a, A, '#7fa259', [x, 0, z], [r, .15, r * .8], { n: 10 }); for (const [x, z] of [[-1.3, .1], [1.3, .3], [.9, .5]]) ball(a, A, '#e6d3f0', [x, .15, z], [.05, .06, .05], { n: 6 });
    box(b, H, '#e8dcc6', [0, .09, 0], [2.15, .18, .98]); box(b, H, '#8a4f70', [.22, .2, 0], [1.72, .07, 1.04]); ball(b, H, '#f6ecdc', [-.7, .25, 0], [.26, .1, .36], { n: 12 });
    const moss = G.mesh(a, { name: 'moss for Elowen' }), quilt = G.mesh(b, { name: 'quilt for Elowen' }); w.scene.add(G.G); return beds = { G, moss, quilt };
  }
  const shows = (m, b) => { if (!m && !b && !beds) return; const l = made(); l.moss.visible = m; l.quilt.visible = b; };
  // ------------------------------------------------------------ how she is
  function lies(id, soft) { const B = her(), o = LIES[id] ?? id; if (!B) return; on = id; asleep = true; B.P.lie = .04; B.place(o.x, (o.y || K.ground(o.x, o.z)) + (o.up ?? .06), o.z, SIDE); B.P.born = true; B.P.play('idle'); B.P.mood('shut'); B.lookAt(null); k = soft ? 0 : 1; B.fade(k); }
  function stands(shut) { const B = her(), o = PLACES.sleep; if (!B) return; if (B.at !== o) { B.at = o; on = null; k = 1; B.P.lie = 0; B.place(o.x, K.ground(o.x, o.z), o.z, 0).fade(1); } if (shut) { B.P.mood('shut'); B.lookAt(null); } else { B.P.mood('happy'); if (away(o) < 14) B.lookAt(me.x, me.y + 1.4, me.z); } }
  function hold(yes) {
    const B = her(); if (yes) {
      if (arms || !N.free) return false; const first = state().s === STEP.sleep; arms = true; on = null; k = 1; B.at = null; B.P.lie = 0; B.fade(1); B.P.mood('shut');
      if (first) ask('lift').then(r => { if (!r && !gone && arms) carry()?.let(); }); return true;
    }
    if (!arms) return false; arms = false; if (!B) return true; const s = state(), P = B.P;
    if (s.s === STEP.sleep) { stands(true); return true; } if (homeward()) { lies('bed', true); ask('bed').then(r => { if (!r && !gone && state().s === STEP.carry) lies({ x: PLACES.bed.x, y: PLACES.bed.y, z: PLACES.bed.z, up: LIES.bed.up }); }); return true; }
    if (s.s === STEP.carry && !s.m && away(PLACES.moss) < 9) lies('moss', hypot(P.x - PLACES.moss.x, P.z - PLACES.moss.z) > 1); else lies({ x: P.x, y: P.y, z: P.z }); return true;
  }
  // ------------------------------------------------------------ midnight
  async function strike() {
    if (striking || asleep) return; striking = true; const S = K.part('sound'), at = [PLACES.sleep.x, 2, PLACES.sleep.z], real = S && !S.stub, P = her()?.P, stop = () => gone || state().s !== STEP.sleep; if (real) S.thirteen({ dist: 10, step: STROKE });
    try {
      for (let i = 1; i <= 13; i++) { if (!real) X.audio?.play?.('note', { n: i === 13 ? 1 : 2, on: 'gz', vol: .8 }, ...at); if (i === 3) K.say(P, 'm_1', 3.4); if (i === 9) K.say(P, 'm_2', 2.6); await K.nap(STROKE); if (stop()) return; }
      K.say(P, 'm_3', 2.8); await K.nap(1.4); if (stop()) return; asleep = true; w.fx?.burst?.('petals', at[0], at[1], at[2]); await K.nap(1.6); if (!stop() && away(PLACES.sleep) < 20) K.note('m_note', 'hand', 5200);
    } finally { striking = false; }
  }
  async function meet() { const n = await K.ask(her()?.P, 'm_ask', ['b_stay', 'b_walk', 'b_later']); if (gone) return; if (n === 0) strike(); else if (n === 1) { roamed = false; try { await X.store.do('tale', { walk: 'thorn' }); } catch { K.sorry(); } } } // she may also come along, as before; the clocks wait
  const guest = () => X.parts?.guest?.out === 'thorn' || X.store.state.tales?.guest?.id === 'thorn';
  let lent = null; const holder = () => (arms ? null : X.parts?.crew?.holder('thorn') ?? null); // THE PARTY: a friend carries her. She is seen once, in those arms, and lies where that friend laid her down
  const N = {
    get arms() { return arms; }, get asleep() { return asleep; }, get striking() { return striking; }, get on() { return on; },
    get free() { const B = her(), s = state(); if (gone || lent || !B?.P?.on || arms || striking || !asleep || busy() || guest() || s.s > STEP.carry || on === 'bed' || on === 'moss' && !s.m) return null; q.a = B.P; q.B = B; q.name = K.t('name'); return q; },
    spot(step) { const s = state(), P = her()?.P; if (step !== 'carry' || !P) return null; const o = arms ? s.m ? PLACES.bed : PLACES.moss : on === 'moss' && !s.m ? PLACES.moss : P; return { x: o.x, y: o.y || K.ground(o.x, o.z), z: o.z }; },
    sleep() { // she stands in the wood and waits for midnight
      shows(false, false); if (arms) return; if (guest()) { const d = away(PLACES.sleep); her()?.fade(0); if (her()) her().at = null; asleep = false; if (d > 30) roamed = true; else if (d < 9 && roamed && !busy()) { roamed = false; X.parts?.guest?.goodbye?.(true); } return; }
      stands(asleep); if (!asleep && !striking) offers('midnight', PLACES.sleep, 3.6, 'person', 'b_talk', 'name', meet);
    },
    carry(s) {
      asleep = true; shows(true, true); if (s.m && !was && told) K.note('m_up', 'hand', 5200); was = s.m;
      if (arms) { if (!s.m && away(PLACES.moss) < MOSS && !busy()) { if (!told) { told = true; K.note('m_moss', 'heart', 5200); } carry()?.drop(); } return; }
      const F = holder(); if (F) { lent = { x: F.x, y: F.y, z: F.z }; on = null; const B = her(); if (B) { B.at = null; B.fade(0); } k = 1; return; }
      if (lent) { const o = lent; lent = null; if (!s.m && hypot(o.x - PLACES.moss.x, o.z - PLACES.moss.z) < 9) lies('moss'); else lies({ x: o.x + .8, y: o.y, z: o.z }); }
      if (!on) { if (s.m) lies('moss'); else stands(true); }
    },
    bed() { lent = null; shows(false, true); if (!arms && on !== 'bed') lies('bed'); }, // she lies in the hall until the dream is over
    hide() { shows(false, false); on = null; asleep = false; was = 0; told = false; const B = her(); if (B) { B.at = null; B.P.lie = 0; B.fade(0); } },
    awake() { shows(false, false); on = null; asleep = false; was = 0; told = false; const B = her(); if (B) { B.P.lie = 0; B.P.mood('happy'); } }, // a film begins
    update(dt) { if (k < 1) her()?.fade(k = min(1, k + dt * 2.4)); },
    stop() { if (arms) carry()?.drop(true); }, dispose() { if (gone) return; if (arms) carry()?.let(); gone = true; if (beds) { w.scene.remove(beds.G.G); beds.G.dispose(); beds = null; } },
  };
  return N;
}
