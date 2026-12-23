import { icon } from '../icons.js';
import { nameOf } from '../echo/rules/grow.js';
import { BY_ID, FAMILIES } from '../echo/rules/species.js';
import { GIANT } from '../echo/rules/giants.js';
import { heroOf } from './profile.js';
import { REACTIONS, SKILLS } from './rt_skills.js';
import { glyph, skillArt } from './glyph.js';
import { ready } from './view_ready.js';

const write = (node, text) => { if (node.textContent !== text) node.textContent = text; };
const fill = (el, now, max) => { el.style.transform = 'scaleX(' + Math.max(0, Math.min(1, now / max)) + ')'; };
const pct = n => Math.round(n * 100) + '%';
const cooling = (b, left, period) => {
  const label = left > 0 ? left < 1 ? left.toFixed(1) : String(Math.ceil(left)) : '';
  if (b.dataset.time === label) return;
  if (!label && b.dataset.time) b.animate?.([{ filter: 'brightness(1.6)' }, { filter: 'brightness(1)' }], 310);
  b.dataset.time = label; b.style.setProperty('--cd', pct(left / period)); write(b.querySelector('i'), label);
};
export function createHud({ root, t, word, w, store, save, settings, name: user, menu, back, start, spare }) {
  const box = document.createElement('div');
  const buttons = (k, tag, image, title) => `<button data-rt-key="${k}" title="${title}" aria-label="${title}">${image}<i></i><small>${tag}</small></button>`;
  box.className = 'rt';
  box.innerHTML = `<div class="rt-journey" hidden>
      <button class="rt-mini" title="${word('Uitrusting · I','装备 · I')}">${glyph('shield')}</button>
      <button class="rt-hunt" hidden>${glyph('blade')}<span></span><kbd>J</kbd></button>
    </div>
    <div class="rt-field">
      <div class="rt-player"><div class="rt-face">${glyph('profile')}<b></b></div><div class="rt-info"><strong></strong><div class="rt-life"><i></i><span></span></div><small></small></div></div>
      <div class="rt-enemy"><strong></strong><div class="rt-life"><i></i><span></span></div><div class="rt-stun"><i></i></div><small></small></div>
      <button class="rt-pause" aria-label="${word('Pauze','暂停')}">Ⅱ</button>
      <button class="rt-hold"></button><div class="rt-note" aria-live="polite"></div>
      <div class="rt-actions">
        ${buttons('attack','J',glyph('blade'),word('Aanvallen','攻击'))}
        ${buttons('dodge','⇧',icon('slide'),word('Ontwijken','闪避'))}
        ${buttons('jump','␣',icon('jump'),word('Springen','跳跃'))}
        ${buttons('down','C',icon('jump'),word('Dalen','下降'))}
        ${buttons('capture','E',icon('crystal'),word('Vriend worden','结交'))}
        ${[0,1,2,3].map(i => buttons('skill'+i,i+1,'','')).join('')}
        <div class="rt-drag">${word('Verder slepen om te annuleren','向外拖动取消')}</div>
      </div>
    </div>`;
  root.append(box);
  const get = k => box.querySelector('.rt-' + k), key = k => box.querySelector('[data-rt-key="'+k+'"]');
  const hp = get('player'), bar = get('enemy'), heroHP = hp.querySelector('i'), enemyHP = bar.querySelector('i');
  const text = hp.querySelector('span'), status = hp.querySelector('small'), enemyText = bar.querySelector('span'), stagger = get('stun').firstChild;
  const note = get('note'), spareButton = get('hold'), capture = key('capture'), dodge = key('dodge'), skills = [0,1,2,3].map(i => key('skill'+i));
  const journey = get('journey'), enter = get('hunt'), field = get('field'), projection = w.camera.position.clone(), labels = new Map();
  const mini = get('mini'), story = bar.querySelector('small');
  // Read layout only on construction and resize. Damage feedback can then
  // update transforms without forcing a layout pass after the world draws.
  let cw = root.clientWidth, ch = root.clientHeight;
  const observer = new ResizeObserver(([entry]) => {
    cw = entry.contentRect.width; ch = entry.contentRect.height;
  });
  observer.observe(root);
  mini.onclick = () => menu('gear'); enter.onclick = start; get('pause').onclick = back; spareButton.onclick = spare;
  let timer, wild, prev, lastSafe, lastAnnounce;
  const down = key('down'), amounts = [];
  let slot = 0;
  // Eight floating labels, advanced on the same clock as impacts. Reuse the
  // oldest slot under rapid channel damage and keep the target marker clear.
  function damage(ev, frame) {
    if (!ev.amount || !['hit','hurt','heal','shield'].includes(ev.type)) return;
    let a = amounts[slot];
    if (!a) {
      const el = document.createElement('span');
      field.append(el); amounts[slot] = a = { el };
    }
    const plus = ev.type === 'heal', crit = ev.crit || ev.heavy;
    a.el.className = 'rt-number ' + ev.type + (crit ? ' heavy' : '');
    a.el.textContent = (plus ? '+' : ev.type === 'shield' ? '◇' : '') + Math.ceil(ev.amount);
    Object.assign(a, { start: frame, x: ev.x, y: ev.y + 1.15, z: ev.z, side: slot % 2 ? 1 : -1 });
    slot = (slot + 1) % 8;
  }
  function numbers(frame, cw, ch) {
    for (const a of amounts) {
      const u = (frame - a.start) / 35;
      if (u >= 1) { a.el.hidden = true; continue; }
      projection.set(a.x,a.y,a.z).project(w.camera);
      a.el.hidden = projection.z > 1 || projection.z < -1;
      const x = (1 + projection.x) * cw / 2 + a.side * (34 + u * 14);
      const y = (1 - projection.y) * ch / 2 - (settings.reduced ? 12 : 39 * u);
      if (note.classList.contains('on') && Math.abs(y - ch * .24 - 17) < 22 && Math.abs(x - cw / 2) < 105) a.el.hidden = true;
      a.el.style.transform = 'translate(-50%,-50%) translate(' + Math.round(x) + 'px,' + Math.round(y) + 'px)';
      a.el.style.opacity = Math.min(1, (1 - u) * 3);
    }
  }
  function notice(s) {
    clearTimeout(timer); note.textContent = s; note.classList.add('on');
    timer = setTimeout(() => note.classList.remove('on'), 1500);
  }
  function name(e) {
    if (e.boss === 'raijin') return word('Raijin · Oerstorm','雷神 · 远古风暴');
    if (e.boss === 'sovereign') return word('IJzeren Vorst','钢铁君主');
    if (GIANT[e.boss]) return t.of(GIANT[e.boss].name);
    return BY_ID[e.species] ? nameOf({ ...e, stage: e.stage || 0 }, t.lang === 'zh') : '';
  }
  function begin(F, n) {
    journey.hidden = true; wild = !!n.wild; lastSafe = lastAnnounce = undefined;
    const h = heroOf(store.state); hp.querySelector('strong').textContent = user || t('who.' + save.look.who);
    hp.querySelector('b').textContent = h.level;
    const family = FAMILIES[F.primary.family || BY_ID[F.primary.species]?.family];
    bar.classList.toggle('boss', !!F.primary.boss);
    bar.querySelector('strong').textContent = name(F.primary) + '  ·  ' + F.primary.level + (family && wild ? '   ' + t.of(family.name) : '');
    spareButton.hidden = !F.primary.capturable;
    skills.forEach((b, i) => {
      const skill = SKILLS[h.skills[i]], title = t.lang === 'zh' ? skill.zh : skill.name;
      b.querySelector('svg')?.remove(); b.insertAdjacentHTML('afterbegin', skillArt(skill));
      b.title = title; b.setAttribute('aria-label', title); b.dataset.element = skill.element;
    });
    down.hidden = capture.hidden = true;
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
    fill(heroHP, h.hp, h.max); fill(enemyHP, e.hp, e.max); fill(stagger, e.stagger, 100);
    write(text, Math.ceil(h.hp) + ' / ' + h.max + (h.shield ? '  + ' + Math.round(h.shield) : ''));
    write(enemyText, Math.ceil(e.hp) + ' / ' + e.max + (e.shield ? '  + ' + Math.round(e.shield) : ''));
    write(status, [h.fire > 0 && word('Vuur','烈焰'), h.hover > 0 && word('Vlucht','飞行') + ' ' + Math.ceil(h.hover), h.combo && '×' + h.combo, h.overcharge && word('Storm','风暴')].filter(Boolean).join('   ·   '));
    write(story, e.canCapture ? root.classList.contains('is-touch') ? word('Vriend worden','结交') : word('Vriend worden · E','结交 · E') : e.stun > 0 ? word('Verdoofd','眩晕') : !wild ? word('Fase ','阶段 ') + e.phase : e.wet > 0 ? word('Nat · gebruik bliksem','潮湿 · 可用雷击') : '');
    const safe = F.nonlethal;
    if (safe !== lastSafe) {
      spareButton.textContent = safe ? word('Levend vangen','留一生命') : word('Verslaan','击败');
      spareButton.setAttribute('aria-pressed', String(safe)); lastSafe = safe;
    }
    capture.hidden = !e.canCapture || !!F.result;
    if (!capture.hidden && !lastAnnounce) notice(word('Werp een kristal','投出水晶') + '  ·  ' + store.state.bag.crystals);
    lastAnnounce = !capture.hidden;
    cooling(dodge, h.dodgeCd, .82);
    skills.forEach((b, i) => { const id = F.stats.skills[i]; cooling(b, h.cd[id] || 0, SKILLS[id].cd * (1 - F.stats.cdr)); });
    for (const ev of events) {
      damage(ev, F.frame);
      if (ev.type === 'perfect') notice(word('Perfect ontweken','完美闪避'));
      if (ev.type === 'protected') notice(word('Uitgeput! Tik op het kristal om vrienden te worden','它累了！点水晶和它做朋友'));
      if (ev.type === 'reaction' && REACTIONS[ev.name]) notice(t.of(REACTIONS[ev.name]));
    }
    numbers(F.frame, cw, ch);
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
      if (q.hp <= 0 || q.boss && !q.canCapture || !selected && F.enemies.length > 4 || !projectLabel(models.get(q.id))) {
        if (el) el.hidden = true;
        continue;
      }
      if (!el) {
        el = document.createElement('div'); el.className = 'rt-label';
        el.innerHTML = '<strong></strong><div><i></i></div>'; field.append(el); labels.set(q.id, el);
      }
      el.hidden = false;
      el.style.transform = 'translate(-50%,-100%) translate(' + Math.round((projection.x + 1) * cw / 2) + 'px,' + Math.round((1 - projection.y) * ch / 2) + 'px)';
      el.classList.toggle('picked', selected);
      fill(el.lastChild.firstChild, q.hp, q.max);
      const mark = q.canCapture ? '◆ ' : selected ? F.locked ? '◎ ' : '▾ ' : '';
      const rarity = BY_ID[q.species]?.rarity;
      write(el.firstChild, mark + (q.elder || rarity !== 'common' && rarity !== 'uncommon' ? '✦ ' : '') + q.level + (q.wet ? '  ◉' : '') + (q.burn ? '  ♨' : ''));
    }
  }
  return { name, explore, begin, update, project, notice, end() { for (const el of labels.values()) el.remove(); labels.clear(); for (const a of amounts) { a.el.hidden = true; a.start = -100; } clearTimeout(timer); note.classList.remove('on'); }, dispose() { observer.disconnect(); clearTimeout(timer); box.remove(); } };
}
