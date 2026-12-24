import { icon } from '../icons.js';
import { nameOf } from '../echo/rules/grow.js';
import { BY_ID, FAMILIES } from '../echo/rules/species.js';
import { GIANT } from '../echo/rules/giants.js';
import { heroOf } from './profile.js';
import { REACTIONS, SKILLS } from './rt_skills.js';
import { glyph, skillArt } from './glyph.js';
import { createNumbers, jolt } from './view_numbers.js';
import { ready } from './view_ready.js';
import { createWinCard } from './view_win.js';
import { tellOf, createTeacher } from './tell_words.js';

const write = (node, text) => { if (node.textContent !== text) node.textContent = text; };
const fill = (el, now, max) => { el.style.transform = 'scaleX(' + Math.max(0, Math.min(1, now / max)) + ')'; };
const pct = n => Math.round(n * 100) + '%';
const cooling = (b, left, period) => {
  const label = left > 0 ? left < 1 ? left.toFixed(1) : String(Math.ceil(left)) : '';
  if (b.dataset.time === label) return;
  if (!label && b.dataset.time) b.animate?.([{ filter: 'brightness(1.6)' }, { filter: 'brightness(1)' }], 310);
  b.dataset.time = label; b.style.setProperty('--cd', pct(left / period)); write(b.querySelector('i'), label);
};
// What you just escaped, and how much of the same attack is still on its way.
export function dodged({ part = 1, left = 0 }, word) {
  if (!left) return word('Perfect ontweken','完美闪避');
  const more = [, '一个', '两个', '三个', '四个', '五个'][left] || left + '个';
  return part > 1 ? word('Weer ontweken, nog ' + left,'又躲开了，还有' + more) : word('Eerste ontweken, nog ' + left,'躲开第一个，还有' + more);
}
// The companions help by themselves. With E on a keyboard you ask for it, or keep them waiting: this says what came of it.
export function orderNote(ev, word) {
  if (ev.type === 'hold') return ev.on ? word('Je vrienden wachten op je teken','伙伴待命，等你示意') : word('Je vrienden helpen weer vanzelf','伙伴会自动帮忙');
  if (ev.type !== 'nohelp') return '';
  if (ev.wait == null) return word('Er loopt niemand mee','没有伙伴同行');
  if (ev.wait <= 0) return word('Nog te ver weg','离得太远了');
  const n = Math.ceil(ev.wait);
  return n === 1 ? word('Je vriend kan over 1 tel weer helpen','伙伴还要 1 秒') : word(`Je vriend kan over ${n} tellen weer helpen`, `伙伴还要 ${n} 秒`);
}
export function createHud({ root, t, word, w, store, save, settings, name: user, menu, back, start }) {
  const box = document.createElement('div');
  const buttons = (k, tag, image, title) => `<button data-rt-key="${k}" title="${title}" aria-label="${title}">${image}<i></i><small>${tag}</small></button>`;
  box.className = 'rt';
  box.innerHTML = `<div class="rt-journey" hidden>
      <button class="rt-mini" title="${word('Uitrusting · I','装备 · I')}">${glyph('shield')}</button>
      <button class="rt-hunt" hidden>${glyph('blade')}<span></span><kbd>J</kbd></button>
    </div>
    <div class="rt-field">
      <div class="rt-player"><div class="rt-face">${glyph('profile')}<b></b></div><div class="rt-info"><strong></strong><div class="rt-life"><u></u><i></i><span></span></div><small></small></div></div>
      <div class="rt-enemy"><strong></strong><div class="rt-life"><u></u><i></i><span></span></div><div class="rt-stun"><i></i></div><small></small></div>
      <button class="rt-pause" aria-label="${word('Pauze','暂停')}">Ⅱ</button>
      <div class="rt-note" aria-live="polite"></div>
      <div class="rt-actions">
        ${buttons('attack','J',glyph('blade'),word('Aanvallen','攻击'))}
        ${buttons('dodge','⇧',icon('slide'),word('Ontwijken','闪避'))}
        ${buttons('jump','␣',icon('jump'),word('Springen','跳跃'))}
        ${buttons('down','C',icon('jump'),word('Dalen','下降'))}
        ${[0,1,2,3].map(i => buttons('skill'+i,i+1,'','')).join('')}
        <div class="rt-drag">${word('Verder slepen om te annuleren','向外拖动取消')}</div>
      </div>
    </div>`;
  root.append(box);
  const card = createWinCard({ box, t, word, settings, open: id => menu('gear', id) });
  const get = k => box.querySelector('.rt-' + k), key = k => box.querySelector('[data-rt-key="'+k+'"]');
  const hp = get('player'), bar = get('enemy'), heroHP = hp.querySelector('i'), enemyHP = bar.querySelector('i');
  const text = hp.querySelector('span'), status = hp.querySelector('small'), enemyText = bar.querySelector('span'), stagger = get('stun').firstChild;
  const note = get('note'), dodge = key('dodge'), skills = [0,1,2,3].map(i => key('skill'+i));
  const journey = get('journey'), enter = get('hunt'), field = get('field'), projection = w.camera.position.clone(), labels = new Map();
  const mini = get('mini'), story = bar.querySelector('small');
  // Read layout only on construction and resize. Damage feedback can then
  // update transforms without forcing a layout pass after the world draws.
  let cw = root.clientWidth, ch = root.clientHeight;
  const observer = new ResizeObserver(([entry]) => {
    cw = entry.contentRect.width; ch = entry.contentRect.height;
  });
  observer.observe(root);
  mini.onclick = () => menu('gear'); enter.onclick = start; get('pause').onclick = back;
  let timer, wild, prev, above = 0, wide = 105;
  const teach = createTeacher(), down = key('down');
  // The numbers and the pale piece in the bars: view_numbers.js.
  const numbers = createNumbers({ field, camera: w.camera, settings }), hold = (x, y) => note.classList.contains('on') && Math.abs(y - ch * .24 - 17) < 22 && Math.abs(x - cw / 2) < wide;
  const heroTrail = hp.querySelector('u'), enemyTrail = bar.querySelector('u');
  function notice(s, ms = 1500) {
    clearTimeout(timer); note.textContent = s; wide = Math.min(cw / 2, Math.max(105, s.length * 5)); note.classList.add('on');
    timer = setTimeout(() => note.classList.remove('on'), ms);
  }
  function name(e) {
    if (e.boss === 'raijin') return word('Raijin · Oerstorm','雷神 · 远古风暴');
    if (e.boss === 'sovereign') return word('IJzeren Vorst','钢铁君主');
    if (GIANT[e.boss]) return t.of(GIANT[e.boss].name);
    return BY_ID[e.species] ? nameOf({ ...e, stage: e.stage || 0 }, t.lang === 'zh') : '';
  }
  function begin(F, n) {
    card.hide();
    journey.hidden = true; wild = !!n.wild;
    const h = heroOf(store.state); hp.querySelector('strong').textContent = user || t('who.' + save.look.who);
    hp.querySelector('b').textContent = h.level;
    const family = FAMILIES[F.primary.family || BY_ID[F.primary.species]?.family];
    bar.classList.toggle('boss', !!F.primary.boss);
    bar.querySelector('strong').textContent = name(F.primary) + '  ·  ' + F.primary.level + (family && wild ? '   ' + t.of(family.name) : '');
    skills.forEach((b, i) => {
      const skill = SKILLS[h.skills[i]], title = t.lang === 'zh' ? skill.zh : skill.name;
      b.querySelector('svg')?.remove(); b.insertAdjacentHTML('afterbegin', skillArt(skill));
      b.title = title; b.setAttribute('aria-label', title); b.dataset.element = skill.element;
    });
    down.hidden = true;
  }
  function explore(on, n) {
    journey.hidden = !on;
    if (!on) return;
    enter.hidden = !n;
    if (n && n !== prev) write(enter.querySelector('span'), word('Daag uit','挑战') + ' · ' + (n.boss?.name || name(n.wild)));
    prev = n;
  }
  function update(F, events) {
    const h = F.hero, e = F.primary;
    down.hidden = !h.hover;
    fill(heroHP, h.hp, h.max); fill(enemyHP, e.hp, e.max); fill(stagger, e.stagger, 100); fill(heroTrail, h.hp, h.max); fill(enemyTrail, e.hp, e.max); bar.classList.toggle('dazed', e.broken > 0);
    write(text, Math.ceil(h.hp) + ' / ' + h.max + (h.shield ? '  + ' + Math.round(h.shield) : ''));
    write(enemyText, Math.ceil(e.hp) + ' / ' + e.max + (e.shield ? '  + ' + Math.round(e.shield) : ''));
    write(status, [h.fire > 0 && word('Vuur','烈焰'), h.hover > 0 && word('Vlucht','飞行') + ' ' + Math.ceil(h.hover), h.combo && '×' + h.combo, h.overcharge && word('Storm','风暴'), F.hold && F.companions.length > 0 && word('Vrienden wachten','伙伴待命')].filter(Boolean).join('   ·   '));
    write(story, e.hp <= 0 ? '' : e.stun > 0 ? word('Verdoofd','眩晕') : tellOf(e) ? word(...tellOf(e)) : !wild ? word('Fase ','阶段 ') + e.phase : e.wet > 0 ? word('Nat · gebruik bliksem','潮湿 · 可用雷击') : '');
    cooling(dodge, h.dodgeCd, .82);
    skills.forEach((b, i) => { const id = F.stats.skills[i]; cooling(b, h.cd[id] || 0, SKILLS[id].cd * (1 - F.stats.cdr)); });
    for (const ev of events) {
      numbers.add(ev);
      if (ev.type === 'hit' && ev.to === e) jolt(enemyHP.parentNode, ev, settings); else if (ev.type === 'hurt') jolt(heroHP.parentNode, ev, settings);
      if (ev.type === 'perfect') notice(dodged(ev, word));
      const said = orderNote(ev, word); if (said) notice(said);
      if (ev.type === 'reaction' && REACTIONS[ev.name]) notice(t.of(REACTIONS[ev.name]));
    }
    const hint = teach(F, events); if (hint) notice(word(...hint), 2600);
    // Stepped off a ledge: nobody can reach anybody, so say how the hunt goes on.
    if (e.hp > 0 && !F.target && !F.result && e.y - F.player.y > .8) { if (above === 0) above = F.frame; else if (F.frame - above > 90) { above = F.frame + 210; notice(name(e) + (e.y - F.player.y > 5 ? word(' staat ver boven je', '在很高的地方') : word(' staat hoger. Spring omhoog', '在高处，跳上去'))); } } else above = 0;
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
  function project(F, models) {
    for (let i = 0; i < F.enemies.length; i++) {
      const q = F.enemies[i], selected = q === F.target;
      let el = labels.get(q.id);
      if (q.hp <= 0 || q.boss || !selected && F.enemies.length > 4 || !projectLabel(models.get(q.id))) {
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
      fill(el.lastChild.firstChild, q.hp, q.max); fill(el.lastChild.lastChild, q.hp, q.max);
      const mark = selected ? F.locked ? '◎ ' : '▾ ' : '';
      const rarity = BY_ID[q.species]?.rarity;
      write(el.firstChild, mark + (q.elder || rarity !== 'common' && rarity !== 'uncommon' ? '✦ ' : '') + q.level + (q.wet ? '  ◉' : '') + (q.burn ? '  ♨' : ''));
    }
  }
  return { name, explore, begin, update, project, notice, won: card.show, end() { for (const el of labels.values()) el.remove(); labels.clear(); numbers.clear(); clearTimeout(timer); note.classList.remove('on'); }, dispose() { observer.disconnect(); clearTimeout(timer); card.dispose(); box.remove(); } };
}
