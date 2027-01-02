import { beyond, short } from './beyond.js';
import { nameOf } from '../echo/rules/grow.js';
import { BY_ID, FAMILIES } from '../echo/rules/species.js';
import { GIANT } from '../echo/rules/giants.js';
import { heroOf, ITEMS } from './profile.js';
import { shownOf } from '../echo/rules/mood.js'; // LEVELS
import { REACTIONS } from './rt_skills.js';
import { glyph } from './glyph.js';
import { createDiamond, put } from './diamond.js';
import { createHints } from './hints.js';
import { createNumbers, jolt } from './view_numbers.js';
import { ready } from './view_ready.js';
import { createWinCard } from './view_win.js';
import { tellOf, createTeacher } from './tell_words.js';
import { createReader } from './dodge_read.js'; // DODGE
import { nextOf } from './rt_target.js'; // CAMERA
import { secondFinger } from './second_finger.js'; // PHONE

const write = (node, text) => { if (node.textContent !== text) node.textContent = text; };
const fill = (el, now, max) => { el.style.transform = 'scaleX(' + Math.max(0, Math.min(1, now / max)) + ')'; };
// The word for a perfect dodge stands over the animal on a small glass: said once, then not again for so many seconds. The slow moment and the sound still say it every time. PHONE
export const PRAISE = 6;
// What you just escaped, and how much of the same attack is still on its way.
export function dodged({ part = 1, left = 0 }, word) {
  if (!left) return word('Perfect dodge','完美闪避');
  const more = [, '一个', '两个', '三个', '四个', '五个'][left] || left + '个';
  return part > 1 ? word('Dodged again, more to go: ' + left,'又躲开了，还有' + more) : word('First one dodged, more to go: ' + left,'躲开第一个，还有' + more);
}
export function createHud({ root, t, word, w, store, save, settings, name: user, menu, back, near, shared = null }) {
  const box = document.createElement('div');
  box.className = 'rt';
  box.innerHTML = `<div class="rt-journey" hidden>
      <button class="rt-mini" title="${word('Gear · I','装备 · I')}">${glyph('shield')}</button>
    </div>
    <div class="rt-field">
      <div class="rt-player"><div class="rt-face">${glyph('profile')}<b></b></div><div class="rt-info"><strong></strong><div class="rt-life"><u></u><i></i><span></span></div><small></small></div></div>
      <div class="rt-enemy"><strong></strong><div class="rt-life"><u></u><i></i><span></span></div><div class="rt-stun"><i></i></div><small></small></div>
      <button class="rt-pause" aria-label="${word('Pause','暂停')}">Ⅱ</button>
      <div class="rt-note" aria-live="polite"></div>
      <div class="rt-actions">
        <div class="rt-drag"><span>${word('Drag further to cancel','向外拖动取消')}</span><span>${word('Let go: no spell','松手即取消')}</span></div>
      </div>
    </div>`;
  root.append(box); root.classList.add('rt-arms'); // from now on the weapon has its place on the glass
  const card = createWinCard({ box, t, word, settings, open: id => menu('gear', id), learn: id => menu('skills', id ? { skill: id } : null) /* BAG */, near, hero: () => heroOf(store.state), wear: (equip, slot) => store.do('hero', { equip, slot }) }); // REWARD
  const get = k => box.querySelector('.rt-' + k);
  const hp = get('player'), bar = get('enemy'), heroHP = hp.querySelector('i'), enemyHP = bar.querySelector('i');
  const text = hp.querySelector('span'), status = hp.querySelector('small'), enemyText = bar.querySelector('span'), stagger = get('stun').firstChild;
  const note = get('note'), diamond = createDiamond({ root, parent: box, word, zh: t?.lang === 'zh', settings });
  const hints = createHints({ root, parent: box, diamond: diamond.el, word, save, settings });
  const journey = get('journey'), field = get('field'), projection = w.camera.position.clone(), labels = new Map();
  const mini = get('mini'), story = bar.querySelector('small');
  // Read layout only on construction and resize. Damage feedback can then
  // update transforms without forcing a layout pass after the world draws.
  let cw = root.clientWidth, ch = root.clientHeight;
  const observer = new ResizeObserver(([entry]) => {
    cw = entry.contentRect.width; ch = entry.contentRect.height;
  });
  observer.observe(root);
  mini.onclick = () => menu('gear'); get('pause').onclick = back; const twoThumbs = secondFinger(box); // PHONE
  let praised = -99, practice = null, timer, wild, above = 0, wide = 105;
  const judge = createReader(); // DODGE
  const teach = createTeacher();
  // The numbers and the pale piece in the bars: view_numbers.js.
  const numbers = createNumbers({ field, camera: w.camera, settings }), hold = (x, y) => note.classList.contains('on') && Math.abs(y - ch * .24 - 17) < 22 && Math.abs(x - cw / 2) < wide;
  const heroTrail = hp.querySelector('u'), enemyTrail = bar.querySelector('u');
  let kept = 0; function notice(s, ms = 1500, hold = 0) { // hold: so long no other line takes its place, but one that holds as well (the clock of a fight: praise in the same picture wiped it away)
    const now = performance.now(); if (now < kept && !hold) return; kept = now + hold;
    clearTimeout(timer); note.textContent = s; wide = Math.min(cw / 2, Math.max(105, s.length * 5)); note.classList.add('on');
    timer = setTimeout(() => note.classList.remove('on'), ms);
  }
  function name(e) {
    if (e.dummy) return word('Training dummy','练习木人');
    if (e.boss === 'raijin') return word('Raijin · Primal Storm','雷神 · 远古风暴');
    if (e.boss === 'sovereign') return word('Iron Sovereign','钢铁君主');
    if (e.species === 'skitter') return word('Skitterling','小千足');
    if (GIANT[e.boss]) return t.of(GIANT[e.boss].name);
    return BY_ID[e.species] ? nameOf({ ...e, stage: e.stage || 0 }, t.lang === 'zh') : '';
  }
  // Whose life the bar at the top shows. In a group the next one takes the place of the fallen one, with its own name.
  let shown = null, spellsNow = 0;
  function plate(e) {
    const family = FAMILIES[e.family || BY_ID[e.species]?.family]; shown = e; bar.classList.toggle('boss', !!e.boss);
    const far = practice ? 0 : beyond(e.level, heroOf(store.state)?.level), title = bar.querySelector('strong');
    if (title.style) title.style.color = far === 2 ? '#ff6a5c' : far ? '#ffb0a0' : ''; title.textContent = (e.boss ? short(name(e)) : name(e)) + (practice ? '' : '  ·  ' + (far === 2 ? '☠ ' : '') + (e.lives ?? e.level)) + (family && wild ? '   ' + t.of(family.name) : '');
  }
  function begin(F, n) {
    card.hold(true); // REWARD: what was not read yet comes back after this fight
    journey.hidden = true; wild = !!n.wild;
    const h = heroOf(store.state); hp.querySelector('strong').textContent = user || t('who.' + save.look.who);
    hp.querySelector('b').textContent = shownOf(h);
    practice = n.practice || null; bar.classList.toggle('is-practice', !!practice); bar.classList.remove('is-quiet'); plate(F.primary);
    root.classList.remove('rt-near'); diamond.size(cw, ch); diamond.begin(F); spellsNow = F.stats.skills.length; hints.begin();
  }
  // The open field. n: the animal your weapon would hit now; calm: no weapon button, because there is nothing to fight
  // around you (armed.js) or because something peaceful to do here needs the room.
  let asked = 0, glass = 0, glassFor = 0;
  function explore(on, n, calm = !n && root.classList.contains('has-act'), pause = 0, door = false) { // door: you stand before one, its button is there: no line over it
    if (journey.hidden === !!on) journey.hidden = !on; diamond.size(cw, ch); diamond.hold(ITEMS[store.state.hero?.gear?.weapon]?.family); diamond.rest(on, calm, pause);
    put(root, 'rt-near', !!(on && n));
    const now = performance.now(), dt = Math.min(.25, (now - asked) / 1000); asked = now;
    hints.open(on && !!n && !door, dt);
  }
  function update(F, events, dt = 1 / 60) {
    const h = F.hero, e = F.primary; if (e !== shown) plate(e);
    const all = shared?.(e) || null, big = all || e; // TOGETHER: everybody's part added up (echo/mates_pack.js)
    for (const v of events) if (v.type === 'hit' && v.mirror && v.to === e) { glass = (glassFor > 0 ? glass : 0) + v.amount; glassFor = .75; } // MIRROR: what your reflection did is the silver part of what falls away
    if (glassFor > 0) { glassFor -= dt; const q = (big.hp + glass) / big.max * 100; enemyTrail.style.background = glassFor > 0 ? `linear-gradient(90deg,#9fdcff ${q}%,#ffeec4 ${q}%)` : ''; }
    fill(heroHP, h.hp, h.max); fill(enemyHP, big.hp, big.max); fill(stagger, e.stagger, 100); fill(heroTrail, h.hp, h.max); fill(enemyTrail, big.hp, big.max); bar.classList.toggle('dazed', e.broken > 0 || e.bared > 0);
    write(text, Math.ceil(h.hp) + ' / ' + h.max + (h.shield ? '  + ' + Math.round(h.shield) : ''));
    write(enemyText, Math.ceil(big.hp) + ' / ' + big.max + (e.shield ? '  + ' + Math.round(e.shield) : ''));
    // Two things at most: this line is short, the bar of the animal is beside it.
    write(status, [h.answer > 0 && word('Strike back!','反击！') /* DODGE */, h.hover > 0 && word('Flight','飞行') + ' ' + Math.ceil(h.hover), h.combo > 1 && '×' + h.combo, h.overcharge && !h.answer && word('Storm','风暴')].filter(Boolean).slice(0, 2).join('  ·  '));
    const n = practice?.count(); // straw has no life to show: what your blow, your string and a second were worth
    if (practice) { bar.classList.toggle('is-quiet', !n); if (n) write(story, word(`Hit ${n.hit}  ·  combo ${n.string}  ·  ${n.second}/s  ·  10 s: ${n.ten}`, `单次 ${n.hit}  ·  连击 ${n.string}  ·  每秒 ${n.second}  ·  十秒 ${n.ten}`)); }
    else write(story, e.hp <= 0 ? '' : e.stun > 0 ? e.boss ? word('Staggering','踉跄') : word('Stunned','眩晕') : e.bared > 0 ? word('Guard broken','破防') : tellOf(e) ? word(...tellOf(e)) : all ? all.line : !wild ? word('Phase ','阶段 ') + e.phase : e.wet > 0 ? word('Wet · use lightning','潮湿 · 可用雷击') : '');
    if (F.horde?.ticket && F.stats.skills.length !== spellsNow) { spellsNow = F.stats.skills.length; diamond.begin(F); } // WICKS: a spell you have just chosen gets its button
    diamond.size(cw, ch); diamond.update(F, events); hints.fight(F, events, dt);
    const now = F.t ?? F.frame / 60; if (now < praised) praised = -99;
    for (const ev of events) {
      numbers.add(ev);
      if (ev.type === 'hit' && ev.to === e) jolt(enemyHP.parentNode, ev, settings); else if (ev.type === 'hurt') jolt(heroHP.parentNode, ev, settings);
      if (ev.type === 'perfect' && ev.from?.boss !== 'sivarre' /* DUEL: your mirror image breaks; a word would stand before its face */ && (ev.left || ev.part > 1 || now - praised > PRAISE)) { notice(dodged(ev, word)); praised = now; } // PHONE
      if (ev.type === 'reaction' && REACTIONS[ev.name]) notice(t.of(REACTIONS[ev.name]));
    }
    const how = judge.word(judge.read(F, events, dt)); if (how && !practice) notice(word(...how)); // DODGE
    const hint = !hints.first && teach(F, events); if (hint && !practice) notice(word(...hint), 2600);
    // Stepped off a ledge: nobody can reach anybody, so say how the hunt goes on.
    if (e.hp > 0 && !F.target && !F.result && e.y - F.player.y > .8) { if (above === 0) above = F.frame; else if (F.frame - above > 90) { above = F.frame + 210; notice(name(e) + (e.y - F.player.y > 5 ? word(' is far above you', '在很高的地方') : word(' is higher up. Jump', '在高处，跳上去'))); } } else above = 0;
    numbers.draw(cw, ch, hold);
  }
  // The renderer has now updated the camera and resolved this frame's mesh visibility.
  function projectLabel(B) {
    if (!ready(B, w)) return false;
    const height = B.h * B.size / B.tall;
    projection.setFromMatrixPosition(B.root.matrixWorld);
    projection.y += height * .5;
    projection.project(w.camera);
    if (Math.abs(projection.z) > 1 || Math.abs(projection.x) > 1 || Math.abs(projection.y) > 1) return false;
    projection.setFromMatrixPosition(B.root.matrixWorld);
    projection.y += Math.max(.85, height) + .28;
    projection.project(w.camera);
    return projection.y <= .83 && Math.abs(projection.z) <= 1;
  }
  // Which animal is under a tap: the nearest body on the glass, with room for a thumb.
  const spots = [];
  function pick(x, y) {
    const r = root.getBoundingClientRect(); let best = null, near = 1;
    for (const q of spots) { const d = Math.hypot(x - r.left - q.x, y - r.top - q.y) / q.r; if (d < near) { near = d; best = q.id; } }
    return best;
  }
  function project(F, models) {
    spots.length = 0;
    for (const q of F.enemies) {
      const B = q.hp > 0 && q.side !== 'friend' && models.get(q.id); if (!B?.root?.matrixWorld) continue;
      const half = B.h * B.size / B.tall / 2; projection.setFromMatrixPosition(B.root.matrixWorld); projection.y += half; projection.project(w.camera);
      if (Math.abs(projection.z) > 1 || Math.abs(projection.x) > 1.1 || Math.abs(projection.y) > 1.1) continue;
      const x = (projection.x + 1) * cw / 2, y = (1 - projection.y) * ch / 2;
      projection.setFromMatrixPosition(B.root.matrixWorld).project(w.camera);
      spots.push({ id: q.id, x, y, r: Math.max(34, Math.hypot((projection.x + 1) * cw / 2 - x, (1 - projection.y) * ch / 2 - y) * 1.5) });
    }
    const after = F.player && F.target && F.enemies.length > 1 ? nextOf(F) : null; // once a picture, not once a label; nobody walks in the demo
    for (let i = 0; i < F.enemies.length; i++) {
      const q = F.enemies[i], selected = q === F.target;
      let el = labels.get(q.id);
      if (q.hp <= 0 || q.boss || q.stone /* CASTLE: a statue gives nothing away */ || !selected && F.enemies.length > 4 || !projectLabel(models.get(q.id))) {
        if (el) el.hidden = true;
        continue;
      }
      if (!el) {
        el = document.createElement('div'); el.className = 'rt-label';
        el.innerHTML = '<strong></strong><div><u></u><i></i></div>'; field.append(el); labels.set(q.id, el);
      }
      el.hidden = false;
      el.style.transform = 'translate(-50%,-100%) translate(' + Math.round((projection.x + 1) * cw / 2) + 'px,' + Math.round((1 - projection.y) * ch / 2) + 'px)';
      el.classList.toggle('picked', selected);
      const all = shared?.(q) || q; fill(el.lastChild.firstChild, all.hp, all.max); fill(el.lastChild.lastChild, all.hp, all.max); /* TOGETHER */
      const mark = selected ? F.locked ? '◎ ' : '▾ ' : q === after ? '▹ ' : ''; // CAMERA: the open one is the next if you choose another
      const rarity = BY_ID[q.species]?.rarity;
      if (el.firstChild.style) el.firstChild.style.color = q.level >= F.stats?.level + 8 ? '#ff4b3e' : q.level > F.stats?.level + 4 ? '#ff9a88' : q.level > F.stats?.level ? '#ffcb7a' : '';
      write(el.firstChild, mark + (q.level >= F.stats?.level + 8 && !q.dummy ? '☠ ' : '') /* dangerous: beyond.js */ + (q.elder || rarity !== 'common' && rarity !== 'uncommon' ? '✦ ' : '') + (q.lives ?? q.level) + (q.wet ? '  ◉' : '') + (q.burn ? '  ♨' : ''));
    }
  }
  return { name, explore, begin, update, project, notice, pick, won: card.show, card, end() { kept = 0; card.hold(false); spots.length = 0; diamond.end(); hints.end(); for (const el of labels.values()) el.remove(); labels.clear(); numbers.clear(); clearTimeout(timer); note.classList.remove('on'); }, dispose() { root.classList.remove('rt-arms', 'rt-near', 'is-pad'); diamond.dispose(); hints.dispose(); observer.disconnect(); twoThumbs(); clearTimeout(timer); card.dispose(); box.remove(); } };
}
