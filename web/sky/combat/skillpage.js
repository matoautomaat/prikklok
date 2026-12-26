// The page where you choose your three spells: the same diamond as in a fight, large, and every spell as a picture.
// Tap a place, then a spell; or drag one there. Pointing at a spell (or keeping it down) shows its card.
import { BECOMES, CLASSES, RANKS, SPELLS, classOf, isUltimate, needOf, rankOf, storeOf, usesOf } from '../echo/rules/spells.js';
import { mayUse, setFor, statsOf, unlockAt, unlocked } from './profile.js';
import { dress, ownerOf, signOf, wordOf } from '../echo/own_spells.js';
import { SKILLS } from './rt_skills.js';
import { glyph, skillArt, toneOf } from './glyph.js';

export const HOLD = 350; // ms: kept down this long it shows the card and changes nothing
// What the older spells were called, for the one time that the book says what became of them.
const WAS = { 2: ['Thunder Step', '雷步'], 3: ['Stormcaller', '唤雷'], 4: ['High Voltage', '超载'], 5: ['Heaven\'s Verdict', '天罚'], 6: ['Dragon\'s Breath', '龙息'], 7: ['Sword of Flames', '烈焰之刃'],
  10: ['Eruption', '熔岩喷发'], 11: ['Frost Ring', '霜环'], 12: ['Ice Lance', '冰枪'], 13: ['Ice Prison', '冰牢'], 14: ['Snowstorm', '暴风雪'], 17: ['Black Hole', '黑洞'], 18: ['Void Cut', '虚空斩'],
  22: ['Gravity Slam', '重力猛击'], 24: ['Counterblow', '精准反击'], 26: ['Reflection', '奥术反射'], 27: ['Arc Current', '电弧'], 30: ['Crush', '重力碾压'], 31: ['Energy Arrows', '能量弹'],
  32: ['Little Guardians', '机械使魔'], 34: ['Mirror Image', '幻影双身'], 35: ['Absorption', '能量吸收'], 36: ['Starfire', '轨道打击'] };
const PLACES = ['left', 'up', 'right'];

// The set with spell `id` on place 0, 1 or 2. Always four different ones: if it stood elsewhere the two change places.
export function put(set, place, id) {
  const out = set.slice(), was = out.indexOf(id);
  if (was >= 0) out[was] = out[place];
  else if (isUltimate(id)) { const old = out.findIndex(isUltimate); if (old >= 0) out[old] = out[place]; } // one ultimate at a time: the old one goes, what stood here takes its place
  out[place] = id;
  return out;
}

export function createSkillPage({ word, t, box, save, change, practice = null }) {
  const zh = t.lang === 'zh', nameOf = s => zh ? s.zh : s.name;
  const HOW = { press: word('One tap', '点一下'), next: word('Tap, then strike', '点击后攻击'), move: word('For yourself', '自身移动') };
  const CLASS = { basic: [word('Basic', '基础'), word('Charges fast. Up to 3 uses wait for you.', '充能快，最多可存 3 次。')], medium: [word('Medium', '进阶'), word('Charges slower, and is stronger.', '充能较慢，威力更强。')], ultimate: [word('Ultimate', '终极'), word('Takes long. Worth the wait.', '充能很久，值得等待。')] };
  let place = 0, page = 0, shown = 0, news = null, waited = false;
  const played = h => setFor(h), same = (a, b) => a.length === b.length && a.every((v, i) => v === b[i]);

  function card(h, id) {
    const s = SKILLS[id], sp = SPELLS[id], uses = usesOf(h, id), rank = rankOf(uses), ok = unlocked(h, id), cls = classOf(id), blows = Math.ceil(needOf(id, statsOf(h).cdr));
    const steps = s.ranks?.length ? `<ol class="rt-steps">${s.ranks.map((r, i) => `<li class="${i < rank && ok ? 'is-on' : ''}">${t.of(r)}</li>`).join('')}</ol>` : '';
    const left = rank < 4 && s.ranks?.length ? RANKS[rank] - uses : 0;
    return `<header><span class="rt-price" data-class="${cls}" style="--fill:100%" data-element="${toneOf(s)}">${skillArt(s)}</span><div><h2>${nameOf(s)}</h2><small>${CLASS[cls][0]} · ${HOW[sp.how]}</small></div></header>
      <p>${zh ? s.info : s.text}</p><p class="rt-blows">${word(`About ${blows} hits for one use`, `约命中 ${blows} 次充满一次`)}${storeOf(id) > 1 ? word(`, ${storeOf(id)} can wait`, `，最多存 ${storeOf(id)} 次`) : ''}</p>${steps}
      ${!mayUse(h.who, id) ? `<p class="rt-boost">${wordOf(id, zh)}</p>` : !ok ? `<p class="rt-boost">${unlockAt(id) > 60 ? word('After the Iron Sovereign', '击败钢铁君主后') : word('From level ', '开启等级 ') + unlockAt(id)}</p>`
      : left > 0 ? `<p class="rt-boost">${word(`Win ${left} more ${left === 1 ? 'fight' : 'fights'} with it: ${s.ranks[rank][0]}`, `再用它赢 ${left} 场：${s.ranks[rank][1]}`)}</p>` : ''}
      ${practice?.() && ok ? `<button type="button" data-rt="practice">${word('Try it on the training dummy', '去练习木人试试')}</button>` : ''}`;
  }
  // Once: what became of the spells you had. And once how charging works.
  function tell(h) {
    if (news !== null) return news;
    const told = k => !save?.told || save.told(k), mark = k => save?.tell?.(k); news = '';
    const old = [...new Set([...h.skills, ...h.sets.flat(), ...Object.keys(h.uses || {}).map(Number)])].filter(id => WAS[id]);
    if (!told('rt.renewed')) {
      if (old.length) news += `<div class="rt-news"><p>${word('Your spells are new. Everything you had has a successor.', '技能已更新，原有技能都有对应的新技能。')}</p><p class="rt-pairs">${old.map(id => `<span>${t.of(WAS[id])} → <b>${nameOf(SKILLS[BECOMES[id][0]])}</b></span>`).join('')}</p></div>`;
      mark('rt.renewed');
    }
    if (!told('rt.charge')) { news += `<div class="rt-news"><p>${word('New: your blows charge your spells. Grey fills up, sparkling is ready.', '新变化：攻击命中为技能充能。灰色逐渐填满，闪亮即可使用。')}</p></div>`; mark('rt.charge'); }
    return news;
  }
  const rowOf = (h, id) => (!h.who || !ownerOf(id) ? 1 : ownerOf(id) === h.who ? 0 : 2); // your own first, somebody else's last
  function html(h) {
    dress();
    const set = played(h), all = Object.keys(SPELLS).map(Number).sort((a, b) => rowOf(h, a) - rowOf(h, b) || unlockAt(a) - unlockAt(b) || a - b);
    if (!shown || !SKILLS[shown]) shown = set[place];
    const sets = h.sets.map((s, i) => same(setFor(h, s).slice(0, 3), set.slice(0, 3)));
    return `${tell(h)}<div class="rt-choose"><div>
        <div class="rt-row rt-sets">${h.sets.map((s, i) => `<button type="button" data-rt="set-${i}" class="${i === page ? 'chosen' : ''}">${word('Set ', '配置 ')}${i + 1}${sets[i] ? ' ✓' : ''}</button>`).join('')}
        ${sets[page] ? '' : `<button type="button" data-rt="save-${page}">${word('Save here', '保存到此')}</button>`}</div>
        <div class="rt-four">${PLACES.map((p, i) => `<button type="button" data-rt="slot-${i}" data-spell="${set[i]}" data-element="${toneOf(SKILLS[set[i]])}" class="is-${p} ${i === place ? 'chosen' : ''}" aria-label="${nameOf(SKILLS[set[i]])}">${skillArt(SKILLS[set[i]])}<b>${nameOf(SKILLS[set[i]])}</b></button>`).join('')}<span class="is-down">${glyph('blade')}</span></div>
      </div><article class="rt-card rt-spellcard">${card(h, shown)}</article></div>
      <p>${word('Tap a place, then a spell. Dragging works too. One ultimate at most: a new one replaces it.', '先点位置，再点技能，也可以拖动。终极技能最多带一个，新的会替换旧的。')}</p>
      ${CLASSES.map(c => `<h3 class="rt-class" data-class="${c}">${CLASS[c][0]} <small>${CLASS[c][1]}</small></h3><div class="rt-spells">${all.filter(id => classOf(id) === c).map(id => {
        const s = SKILLS[id], ok = unlocked(h, id), at = set.indexOf(id), row = rowOf(h, id);
        return `<button type="button" data-rt="skill-${id}" data-spell="${id}" data-element="${toneOf(s)}" class="${id === shown ? 'chosen' : ''} ${ok ? '' : 'is-shut'} ${at >= 0 && at < 3 ? 'is-set' : ''} ${row ? row > 1 ? 'is-other' : '' : 'is-mine'}">${skillArt(s)}${row !== 1 ? signOf(id, zh) : ''}<b>${nameOf(s)}</b>${row > 1 ? `<i>${wordOf(id, zh)}</i>` : ok ? `<i>${'●'.repeat(s.ranks?.length ? rankOf(usesOf(h, id)) : 0)}</i>` : `<i>${unlockAt(id) > 60 ? '♛' : unlockAt(id)}</i>`}</button>`;
      }).join('')}</div>`).join('')}`;
  }
  // -> what to send, or null when only the page changes
  function click(k, v, h) {
    if (waited) { waited = false; return null; } // it was held to read, not to choose
    if (k === 'slot') { place = v; shown = played(h)[v]; return null; }
    if (k === 'set') { page = v; shown = 0; return { load: v }; }
    shown = v; const old = isUltimate(v) ? played(h).findIndex(isUltimate) : -1; if (old >= 0 && old < 3 && played(h)[old] !== v && unlocked(h, v)) place = old; // it comes where the other one was
    return unlocked(h, v) && played(h)[place] !== v ? { skills: put(played(h), place, v) } : null;
  }
  // ------------------------------------------------------------ pointing, holding and dragging
  let grip = null, timer = 0, hero = null;
  const show = id => { if (!hero || id === shown) return; shown = id; const a = box.querySelector('.rt-spellcard'); if (a) a.innerHTML = card(hero(), id); for (const b of box.querySelectorAll('.rt-spells [data-spell]')) b.classList.toggle('chosen', +b.dataset.spell === id); };
  const drop = () => { clearTimeout(timer); grip?.ghost?.remove(); for (const b of box.querySelectorAll('.is-over')) b.classList.remove('is-over'); grip = null; };
  const under = e => document.elementFromPoint(e.clientX, e.clientY)?.closest?.('[data-rt^=slot-]');
  const on = {
    pointerover(e) { const b = e.target.closest?.('.rt-spells [data-spell]'); if (b && e.pointerType === 'mouse' && !grip) show(+b.dataset.spell); },
    pointerdown(e) {
      const b = e.target.closest?.('[data-spell]'); waited = false; if (!b || e.button) return;
      const id = +b.dataset.spell; grip = { id, b, x: e.clientX, y: e.clientY, pointer: e.pointerId, slot: b.dataset.rt.startsWith('slot'), mouse: e.pointerType === 'mouse' };
      timer = setTimeout(() => { if (grip && !grip.ghost) { waited = true; show(id); } }, HOLD);
    },
    pointermove(e) {
      if (!grip || e.pointerId !== grip.pointer) return;
      const far = Math.hypot(e.clientX - grip.x, e.clientY - grip.y);
      if (!grip.ghost) {
        if (far < 10) return;
        clearTimeout(timer);
        if (!grip.mouse && !grip.slot || !unlocked(hero(), grip.id)) return drop(); // a finger on the list scrolls it
        grip.ghost = document.createElement('div'); grip.ghost.className = 'rt-ghost'; grip.ghost.innerHTML = skillArt(SKILLS[grip.id]); box.append(grip.ghost);
      }
      grip.ghost.style.transform = `translate(${e.clientX - 32}px,${e.clientY - 32}px)`;
      const o = under(e); for (const b of box.querySelectorAll('[data-rt^=slot-]')) b.classList.toggle('is-over', b === o);
    },
    pointerup(e) {
      if (!grip || e.pointerId !== grip.pointer) return;
      const o = grip.ghost && under(e), id = grip.id, moved = !!grip.ghost; drop();
      if (moved) { waited = true; setTimeout(() => { waited = false; }, 60); }
      if (!o) return;
      place = +o.dataset.rt.slice(5); shown = id; const set = played(hero()); if (set[place] !== id) change({ skills: put(set, place, id) });
    },
    pointercancel: drop,
  };
  for (const k in on) box.addEventListener(k, on[k]);
  return { html, click, bind(f) { hero = f; }, open() { news = null; shown = 0; }, dispose() { drop(); for (const k in on) box.removeEventListener(k, on[k]); } };
}
