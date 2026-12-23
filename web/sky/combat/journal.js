import { heroOf, statsOf, ITEMS, SLOTS, RARITY, SPECS, unlockAt, unlocked, titleOf } from './profile.js';
import { SKILLS, REACTIONS } from './rt_skills.js';
import { glyph, skillArt } from './glyph.js';
import { PAD } from './controller.js';
import { LANTERNS } from '../echo/rules/catch.js';

const colors = ['#fffefa', '#94ef83', '#79bfff', '#d2a7ff', '#ffd776', '#ff526e', '#97ffff', '#eed4ff'];
const labels = {
  hp: ['Leven','生命'], attack: ['Aanval','攻击'], defence: ['Verdediging','防御'], crit: ['Trefkans kritiek','暴击率'], critDamage: ['Kritieke schade','暴击伤害'],
  attackSpeed: ['Aanvalssnelheid','攻击速度'], speed: ['Loopsnelheid','移动速度'], cdr: ['Kortere wachttijd','冷却缩减'], elemental: ['Elementschade','元素伤害'],
  resist: ['Elementweerstand','元素抗性'], leech: ['Levensroof','吸血'], staggerResist: ['Standvastigheid','韧性'],
};
const padNames = ['A','B','X','Y','LB','RB','LT','RT','View','Start','L3','R3'];
const number = (k, n) => k === 'hp' ? n : (Math.round(n * 1000) / 10) + '%';
const list = (o, fn) => Object.entries(o).map(([k, v]) => fn(k, v)).join('');
const btn = (key, text, state = '', disabled = false) => `<button type="button" data-rt="${key}" class="${state}" ${disabled ? 'disabled' : ''}>${text}</button>`;
const option = (k, label, active) => `<option value="${k}" ${active ? 'selected' : ''}>${label}</option>`;
const rune = i => `<span class="rt-rune r${i.rarity}" style="--jewel:${colors[i.rarity]}">${glyph(i.family,i.tint)}</span>`;

export function createJournal({ root, store, word, t, bosses = true, settings, saveSettings, back, fighting, leave, refused }) {
  const box = document.createElement('div'), tpl = t.of;
  box.className = 'rt-journal'; box.hidden = true; root.append(box);
  const title = { gear: word('Uitrusting','装备'), skills: word('Krachten','技能'), path: word('Mijn pad','修行'), settings: word('Bediening','控制') };
  let tab, chosen, slot = 0, page = 0, filter = '', confirm = false, waiting = false, fresh = false;
  const skillName = s => t.lang === 'zh' ? s.zh : s.name;
  const effects = o => Object.entries(o).map(([k,v]) => (v > 0 ? '+' : '') + number(k, v) + ' ' + tpl(labels[k])).join(' · ');
  function draw() {
    const h = heroOf(store.state);
    box.innerHTML = `<section class="rt-sheet" role="dialog" aria-modal="true" aria-label="${title[tab]}">
      <nav>${Object.keys(title).filter(k => !fighting() || k === 'settings').map(k => btn(k, title[k], k === tab ? 'active' : '')).join('')}${btn('close','×','rt-close')}</nav>
      <main>${pages[tab](h)}</main></section>`;
  }
  function compare(h, item, equipped) {
    const before = statsOf(h), gear = { ...h.gear };
    if (!equipped) gear[item.slot] = item.id;
    const after = statsOf({ ...h, gear });
    return `<details><summary>${word('Alle waarden','全部属性')}</summary>${list(labels,(k,n) => {
      const d = after[k] - before[k];
      return `<p>${tpl(n)} <b>${number(k,before[k])} ${d ? ' → ' + number(k,after[k]) : ''}</b></p>`;
    })}</details>`;
  }
  const pages = {
    gear(h) {
      const inventory = filter === 'all' ? h.found : filter === 'fav' ? h.favorites : h.bag;
      const ids = inventory.filter(id => !SLOTS[filter] || ITEMS[id].slot === filter);
      if (!ids.includes(chosen)) chosen = ids[0];
      const i = ITEMS[chosen], worn = Object.values(h.gear), equipped = worn.includes(chosen), fav = h.favorites.includes(chosen);
      const wornSlot = Object.keys(h.gear).find(s => h.gear[s] === chosen), own = h.bag.includes(chosen);
      const canBreak = own && !fav && !equipped && i.id !== 'sword0' && i.rarity !== 7;
      const compareWith = i && ITEMS[h.gear[i.slot]];
      return `<div class="rt-columns"><article>
        <div class="rt-row"><select aria-label="${title.gear}" data-field="filter">${list({ '': [ 'Tas','背包' ], fav:['Favorieten','收藏'], all:['Gevonden','图鉴'], ...SLOTS },(k,v) => k === 'ring2' ? '' : option(k,tpl(v),filter === k))}</select>
        <small>${ids.length} · ✧ ${h.dust}</small></div>
        <div class="rt-grid">${ids.map(id => btn('item-'+id,rune(ITEMS[id])+'<span>'+tpl(ITEMS[id].name)+'</span>' + (worn.includes(id) ? '✓' : h.favorites.includes(id) ? '★' : ''),chosen === id ? 'chosen' : '')).join('')}</div>
        </article>${!i ? '<article>'+word('Nog niets gevonden','暂无物品')+'</article>' : `<article class="rt-card">
        <header>${rune(i)}<div><small style="color:${colors[i.rarity]}">${fresh ? word('Nieuw · ','新获得 · ') : ''}${tpl(RARITY[i.rarity])} · ${tpl(SLOTS[wornSlot || i.slot])}</small>
        <h2>${tpl(i.name)}</h2></div></header>
        <p>${tpl(i.info) || word('Pas je uitrusting aan voor het volgende gevecht.','为下场战斗调整装备。')}</p>
        <p class="rt-boost">${effects(i.stats)}</p>
        ${!equipped && compareWith ? '<p>'+word('Nu','当前')+' · '+tpl(compareWith.name)+'<br>'+effects(compareWith.stats)+'</p>' : ''}
        <div class="rt-row">${!own ? btn('restore-'+chosen,word('Herstel','重铸')+' ✧ '+(i.rarity+1),'active',h.dust < i.rarity+1) :
          (equipped ? btn('remove-'+wornSlot,word('Afdoen','卸下'),'',chosen === 'sword0') : btn('equip-'+chosen,word('Uitrusten','装备'),'active'))
          + (i.slot === 'ring' ? btn('ring-'+chosen,tpl(SLOTS.ring2),'',wornSlot === 'ring2') : '')
          + btn('favorite-'+chosen,fav ? '★' : '☆','rt-star')}${canBreak ? btn('salvage-'+chosen,confirm ? word('Zeker weten?','确认分解？') : word('Ontmantel','分解') + ' +'+(1+i.rarity)+' ✧',confirm ? 'danger' : '') : ''}</div>
        ${compare(h,i,equipped)}</article>`}</div>`;
    },
    skills(h) {
      const sorted = Object.values(SKILLS).sort((a,b) => unlockAt(a.id) - unlockAt(b.id));
      return `<div class="rt-row rt-sets"><select data-field="set" aria-label="Set">${h.sets.map((s,i)=>option(i,word('Set ','配置 ')+(i+1),i===page)).join('')}</select>
        ${btn('save-'+page,word('Bewaar','保存'))}${btn('load-'+page,word('Laad','载入'))}</div>
        <div class="rt-slots">${h.skills.map((id,i)=>btn('slot-'+i,skillArt(SKILLS[id]) + (i+1)+' · '+skillName(SKILLS[id]),slot===i?'chosen':'')).join('')}</div>
        <p>${word('Kies een plek en dan een kracht.','先选择技能栏，再选择技能。')}</p>
        <div class="rt-catalog">${sorted.filter(s => bosses || s.id <= 26 || unlocked(h,s.id)).map(s => {
          const ok = unlocked(h,s.id), current = h.skills[slot] === s.id;
          const detail = ok ? s.cd + ' s · ' + (s.range ? s.range + ' m · ' : '') + '✦ ' + (h.mastery[s.id] || 0) + '/5'
            : s.id > 26 ? word('IJzeren Vorst','钢铁君主') : word('Niveau ','等级 ') + unlockAt(s.id);
          return btn('skill-'+s.id,skillArt(s)+'<span><b>'+skillName(s)+'</b><small>'+detail+'</small>'+ (t.lang === 'zh' ? s.info : s.text)+'</span>',current?'chosen':'',!ok);
        }).join('')}</div>`;
    },
    path(h) {
      const next = Object.values(SKILLS).filter(s => unlockAt(s.id) > h.level && s.id <= 26).sort((a,b)=>unlockAt(a.id)-unlockAt(b.id))[0];
      return `<h2>${tpl(titleOf(h))} · ${word('Niveau','等级')} ${h.level} / 60</h2>
      <p>${h.xp} / ${h.next} XP ${next ? ' · '+word('Volgende kracht','下一技能')+' · '+skillName(next)+' ('+unlockAt(next.id)+')' : ''}</p>
      <p>${word('Kies je specialisatie. Je vier krachten blijven hetzelfde.','选择专精，不会影响技能配置。')}</p>
      <div class="rt-catalog">${SPECS.map((s,i) => btn('spec-'+i,'<span><b>'+tpl(s.name)+'</b>'+effects(s.stats)+'</span>',h.spec===i?'chosen':'')).join('')}</div>
      ${bosses ? '<p>'+[word('Versla Raijin ten noordwesten van de kristaltempel.','击败水晶神殿西北的雷神。'),word('Daag de IJzeren Vorst uit op dezelfde plek.','在同一地点挑战钢铁君主。'),word('Sluit vriendschap tijdens een gevecht.','在战斗中结交一只灵兽。'),word('De IJzeren Vorst sluit zich bij je aan.','钢铁君主加入了你的队伍。')][h.quest]+'</p>' : ''}
      ${h.sovereign ? btn('form',h.form ? word('Terug naar reiziger','变回旅者') : word('Word de IJzeren Vorst','化身钢铁君主'),'active') : ''}
      <p>${word('Reacties','元素反应')} · ${h.discoveries.length}/${Object.keys(REACTIONS).length} · ${h.discoveries.map(k=>tpl(REACTIONS[k])).join(' · ')}</p>`;
    },
    settings() {
      const setting = (k,n,l,pad=false) => `<label>${n}<select data-${pad ? 'pad' : 'field'}="${k}">${list(l,(key,v)=>option(key,v,key===String((pad ? settings.pad : settings)[k])))}</select></label>`;
      const yes = { true: word('Aan','开'), false: word('Uit','关') };
      const lanterns = store.state.bag.lanterns || {}, choice = { none: word('Alleen kristal','只用水晶') };
      for (const [k,v] of Object.entries(LANTERNS)) if (lanterns[k]) choice[k] = tpl(v.name)+' ×'+lanterns[k];
      const buttons = Object.fromEntries(padNames.map((s,i)=>[i,s]).filter(([i])=>Object.values(PAD).includes(i)));
      const actions = { attack:word('Slag','攻击'), dodge:word('Ontwijken','闪避'), jump:word('Springen','跳跃'), capture:word('Vangen','捕捉'), lock:word('Doel volgen','锁定'), cycle:word('Wissel','切换') };
      return `<div class="rt-row">${btn('close',word('Verder','继续'),'active')}${fighting() ? btn('leave',word('Gevecht verlaten','离开战斗'),'danger') : ''}</div>
        <p>${word('WASD lopen · rechts slepen draait de camera · links of J slaat · Shift ontwijkt · Spatie springt · E vangt · Tab wisselt doel · Q vergrendelt.','WASD 移动 · 按住右键旋转视角 · 左键或 J 攻击 · Shift 闪避 · 空格跳跃 · E 捕捉 · Tab 切换目标 · Q 锁定。')}</p>
        <p>${word('1–4 voor krachten. Houd bliksem of adem vast. Sleep om te richten, verder om te annuleren. In de lucht stijg je met springen en daal je met C.','1–4 施放技能。长按雷击或龙息持续施放。拖动瞄准，向外拖动取消。飞行中按跳跃上升，按 C 下降。')}</p>
        <div class="rt-prefs">${setting('assist',word('Richthulp','瞄准辅助'),{0:yes.false,0.5:word('Licht','轻'),1:yes.true})}
        ${setting('particles',word('Deeltjes','粒子'),{auto:'Auto',low:word('Weinig','少'),high:word('Veel','多')})}
        ${setting('reduced',word('Minder flitsen','减少闪光'),yes)}${setting('shake',word('Cameratrilling','镜头震动'),yes)}
        ${setting('lantern',word('Extra bij vangst','捕捉辅助'),choice)}</div>
        <details><summary>Gamepad</summary><div class="rt-prefs">${list(PAD,k=>setting(k,actions[k] || word('Kracht ','技能 ')+(+k.slice(-1)+1),buttons,true))}</div></details>`;
    },
  };
  box.onchange = e => {
    const { field:k, pad } = e.target.dataset, v = e.target.value;
    if (k === 'filter') filter = v;
    else if (k === 'set') page = +v;
    else if (pad) {
      const other = Object.keys(settings.pad).find(s=>settings.pad[s]===+v);
      settings.pad[other] = settings.pad[pad]; settings.pad[pad] = +v;
    } else settings[k] = k === 'assist' ? +v : v === 'true' ? true : v === 'false' ? false : v;
    saveSettings(); confirm = false;
    if (pad) { draw(); box.querySelector('details').open = true; } else if (k === 'filter' || k === 'set') draw();
  };
  box.onclick = async e => {
    if (e.target === box && !waiting) return back();
    const b = e.target.closest('[data-rt]');
    if (!b || waiting) return;
    const [k,v] = b.dataset.rt.split('-'), h = heroOf(store.state);
    if (k === 'close') return back();
    if (k === 'leave') return leave();
    const scroll = box.querySelector('main').scrollTop;
    let args; fresh = false;
    if (Object.hasOwn(title,k)) { tab = k; filter = ''; }
    else if (k === 'item') chosen = v;
    else if (k === 'slot') slot = +v;
    else if (k === 'skill') {
      const skills = h.skills.slice(), prev = skills.indexOf(+v);
      if (prev >= 0) skills[prev] = skills[slot];
      skills[slot] = +v; args = { skills };
    } else if (k === 'form') args = { form: !h.form };
    else if (k === 'ring') args = { equip:v, slot:'ring2' };
    else if (k === 'salvage' && !confirm) { confirm = true; draw(); return; }
    else if (k === 'salvage') args = { salvage:v, confirm:true };
    else args = { [k]: ['load','save','spec'].includes(k) ? +v : v };
    confirm = false;
    if (args) {
      waiting = true;
      try { await store.do('hero',args); } catch (e) { refused(e); }
      finally { waiting = false; }
    }
    if (box.hidden) return;
    draw();
    if (!Object.hasOwn(title,k)) box.querySelector('main').scrollTop = scroll;
  };
  return {
    show(k, id) { tab = k; chosen = id; fresh = !!id; filter = ''; confirm = false; box.hidden = false; draw(); },
    get open() { return !box.hidden; },
    hide() { box.hidden = true; box.replaceChildren(); }, dispose() { box.remove(); },
  };
}
