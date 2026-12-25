import { heroOf, statsOf, ITEMS, SLOTS, RARITY, SPECS, unlockAt, unlocked, titleOf } from './profile.js';
import { SKILLS, REACTIONS } from './rt_skills.js';
import { glyph } from './glyph.js';
import { PAD } from './controller.js';
import { createSkillPage } from './skillpage.js';

const colors = ['#fffefa', '#94ef83', '#79bfff', '#d2a7ff', '#ffd776', '#ff526e', '#97ffff', '#eed4ff'];
const labels = {
  hp: ['Health','生命'], attack: ['Attack','攻击'], defence: ['Defense','防御'], crit: ['Critical chance','暴击率'], critDamage: ['Critical damage','暴击伤害'],
  attackSpeed: ['Attack speed','攻击速度'], speed: ['Walking speed','移动速度'], cdr: ['Cheaper spells','技能消耗降低'], elemental: ['Element damage','元素伤害'],
  resist: ['Element resistance','元素抗性'], leech: ['Life steal','吸血'], staggerResist: ['Steadiness','韧性'],
};
const padNames = ['A','B','X','Y','LB','RB','LT','RT','View','Start','L3','R3','↑','↓','←','→'];
const number = (k, n) => k === 'hp' ? n : (Math.round(n * 1000) / 10) + '%';
const list = (o, fn) => Object.entries(o).map(([k, v]) => fn(k, v)).join('');
const btn = (key, text, state = '', disabled = false) => `<button type="button" data-rt="${key}" class="${state}" ${disabled ? 'disabled' : ''}>${text}</button>`;
const option = (k, label, active) => `<option value="${k}" ${active ? 'selected' : ''}>${label}</option>`;
const rune = i => `<span class="rt-rune r${i.rarity}" style="--jewel:${colors[i.rarity]}">${glyph(i.family,i.tint)}</span>`;

export function createJournal({ root, store, word, t, bosses = true, settings, saveSettings, back, fighting, leave, refused, save, practice }) {
  const box = document.createElement('div'), tpl = t.of;
  box.className = 'rt-journal'; box.hidden = true; root.append(box);
  const title = { gear: word('Gear','装备'), skills: word('Spells','技能'), path: word('My path','修行'), settings: word('Controls','控制') };
  let tab, chosen, filter = '', confirm = false, waiting = false, fresh = false;
  const skillName = s => t.lang === 'zh' ? s.zh : s.name;
  const effects = o => Object.entries(o).map(([k,v]) => (v > 0 ? '+' : '') + number(k, v) + ' ' + tpl(labels[k])).join(' · ');
  const skills = createSkillPage({ word, t, box, save, practice: () => !!practice && !fighting(), change: send });
  skills.bind(() => heroOf(store.state));
  async function send(args) {
    waiting = true;
    try { await store.do('hero', args); } catch (e) { refused(e); }
    finally { waiting = false; }
    if (!box.hidden) { const y = box.querySelector('main').scrollTop; draw(); box.querySelector('main').scrollTop = y; }
  }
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
    return `<details><summary>${word('All values','全部属性')}</summary>${list(labels,(k,n) => {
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
        <div class="rt-row"><select aria-label="${title.gear}" data-field="filter">${list({ '': [ 'Bag','背包' ], fav:['Favorites','收藏'], all:['Found','图鉴'], ...SLOTS },(k,v) => k === 'ring2' ? '' : option(k,tpl(v),filter === k))}</select>
        <small>${ids.length} · ✧ ${h.dust}</small></div>
        <div class="rt-grid">${ids.map(id => btn('item-'+id,rune(ITEMS[id])+'<span>'+tpl(ITEMS[id].name)+'</span>' + (worn.includes(id) ? '✓' : h.favorites.includes(id) ? '★' : ''),chosen === id ? 'chosen' : '')).join('')}</div>
        </article>${!i ? '<article>'+word('Nothing found yet','暂无物品')+'</article>' : `<article class="rt-card">
        <header>${rune(i)}<div><small style="color:${colors[i.rarity]}">${fresh ? word('New · ','新获得 · ') : ''}${tpl(RARITY[i.rarity])} · ${tpl(SLOTS[wornSlot || i.slot])}</small>
        <h2>${tpl(i.name)}</h2></div></header>
        <p>${tpl(i.info) || word('Set up your gear for the next fight.','为下场战斗调整装备。')}</p>
        <p class="rt-boost">${effects(i.stats)}</p>
        ${!equipped && compareWith ? '<p>'+word('Now','当前')+' · '+tpl(compareWith.name)+'<br>'+effects(compareWith.stats)+'</p>' : ''}
        <div class="rt-row">${!own ? btn('restore-'+chosen,word('Restore','重铸')+' ✧ '+(i.rarity+1),'active',h.dust < i.rarity+1) :
          (equipped ? btn('remove-'+wornSlot,word('Take off','卸下'),'',chosen === 'sword0') : btn('equip-'+chosen,word('Equip','装备'),'active'))
          + (i.slot === 'ring' ? btn('ring-'+chosen,tpl(SLOTS.ring2),'',wornSlot === 'ring2') : '')
          + btn('favorite-'+chosen,fav ? '★' : '☆','rt-star')}${canBreak ? btn('salvage-'+chosen,confirm ? word('Are you sure?','确认分解？') : word('Take apart','分解') + ' +'+(1+i.rarity)+' ✧',confirm ? 'danger' : '') : ''}</div>
        ${compare(h,i,equipped)}</article>`}</div>`;
    },
    skills: h => skills.html(h),
    path(h) {
      const next = Object.values(SKILLS).filter(s => unlockAt(s.id) > h.level && unlockAt(s.id) <= 60).sort((a,b)=>unlockAt(a.id)-unlockAt(b.id))[0];
      return `<h2>${tpl(titleOf(h))} · ${word('Level','等级')} ${h.level} / 60</h2>
      <p>${h.xp} / ${h.next} XP ${next ? ' · '+word('Next spell','下一技能')+' · '+skillName(next)+' ('+unlockAt(next.id)+')' : ''}</p>
      <p>${word('Choose your specialty. Your spells stay the same.','选择专精，不会影响技能配置。')}</p>
      <div class="rt-catalog">${SPECS.map((s,i) => btn('spec-'+i,'<span><b>'+tpl(s.name)+'</b>'+effects(s.stats)+'</span>',h.spec===i?'chosen':'')).join('')}</div>
      ${bosses ? '<p>'+[word('Defeat Raijin northwest of the crystal temple.','击败水晶神殿西北的雷神。'),word('Challenge the Iron Sovereign in the same place.','在同一地点挑战钢铁君主。'),'',word('You defeated the Iron Sovereign. His powers are now yours too.','你战胜了钢铁君主，他的力量也属于你了。')][h.quest]+'</p>' : ''}
      ${h.sovereign ? btn('form',h.form ? word('Back to traveler','变回旅者') : word('Become the Iron Sovereign','化身钢铁君主'),'active') : ''}
      <p>${word('Reactions','元素反应')} · ${h.discoveries.length}/${Object.keys(REACTIONS).length} · ${h.discoveries.map(k=>tpl(REACTIONS[k])).join(' · ')}</p>`;
    },
    settings() {
      const setting = (k,n,l,pad=false) => `<label>${n}<select data-${pad ? 'pad' : 'field'}="${k}">${list(l,(key,v)=>option(key,v,key===String((pad ? settings.pad : settings)[k])))}</select></label>`;
      const yes = { true: word('On','开'), false: word('Off','关') };
      const buttons = Object.fromEntries(padNames.map((s,i)=>[i,s]).filter(([i])=>i !== 8 && i !== 9));
      const actions = { attack:word('Strike','攻击'), skill0:word('Left spell','左侧技能'), skill1:word('Top spell','上方技能'), skill2:word('Right spell','右侧技能'), dodge:word('Dodge','闪避'), dodge2:word('Dodge (also)','闪避（备用）'),
        jump:word('High jump','高跳'), lock:word('Lock target','锁定'), cycle:word('Other target','切换目标'), mate:word('Friend helps','伙伴帮忙') };
      return `<div class="rt-row">${btn('close',word('Continue','继续'),'active')}${fighting() ? btn('leave',word('Leave the fight','离开战斗'),'danger') : ''}</div>
        ${root.classList.contains('is-touch') ? `<p>${word('Tap your weapon to strike. Swipe fast across the screen to dodge; swipe up right after for a high jump. Drag slowly to turn the camera. Tap a creature to choose it.','点武器攻击。快速滑动闪避，紧接着向上滑则高跳。慢慢拖动旋转视角。点动物可选为目标。')}</p>
        <p>${word('A spell lights up when you have enough breath. Tap it, or drag to aim and further to cancel.','灵息足够时技能会亮起。点击施放，拖动瞄准，拖得更远则取消。')}</p>`
        : `<p>${word('WASD walks · left click or J strikes · 1 2 3 spells · Shift with a direction, or a short right click, dodges · right drag turns the camera · space jumps high, C goes down.','WASD 移动 · 左键或 J 攻击 · 1 2 3 技能 · Shift 加方向或单击右键闪避 · 按住右键拖动旋转视角 · 空格高跳，C 下降。')}</p>
        <p>${word('Tab picks another target · Q locks it · E asks your friend for help, hold to wait · K opens the spells.','Tab 切换目标 · Q 锁定 · E 请伙伴帮忙，长按待命 · K 打开技能。')}</p>`}
        <div class="rt-prefs">${setting('assist',word('Aim help','瞄准辅助'),{0:yes.false,0.5:word('Light','轻'),1:yes.true})}
        ${setting('particles',word('Particles','粒子'),{auto:word('Automatic','自动'),low:word('Few','少'),high:word('Many','多')})}
        ${setting('reduced',word('Fewer flashes','减少闪光'),yes)}${setting('shake',word('Camera shake','镜头震动'),yes)}</div>
        <details><summary>${word('Controller','手柄')}</summary><div class="rt-prefs">${list(PAD,k=>setting(k,actions[k],buttons,true))}</div></details>`;
    },
  };
  box.onchange = e => {
    const { field:k, pad } = e.target.dataset, v = e.target.value;
    if (k === 'filter') filter = v;
    else if (pad) {
      const other = Object.keys(PAD).find(s=>settings.pad[s]===+v);
      if (other) settings.pad[other] = settings.pad[pad];
      settings.pad[pad] = +v;
    } else settings[k] = k === 'assist' ? +v : v === 'true' ? true : v === 'false' ? false : v;
    saveSettings(); confirm = false;
    if (pad) { draw(); box.querySelector('details').open = true; } else if (k === 'filter') draw();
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
    else if (k === 'practice') { back(); practice?.(); return; }
    else if (k === 'slot' || k === 'skill' || k === 'set') { args = skills.click(k, +v, h);
    } else if (k === 'form') args = { form: !h.form };
    else if (k === 'ring') args = { equip:v, slot:'ring2' };
    else if (k === 'salvage' && !confirm) { confirm = true; draw(); return; }
    else if (k === 'salvage') args = { salvage:v, confirm:true };
    else args = { [k]: ['save','spec'].includes(k) ? +v : v };
    confirm = false;
    if (args) return send(args);
    if (box.hidden) return;
    draw();
    if (!Object.hasOwn(title,k)) box.querySelector('main').scrollTop = scroll;
  };
  return {
    show(k, id) { skills.open(); tab = k; chosen = id; fresh = !!id; filter = ''; confirm = false; box.hidden = false; draw(); },
    get open() { return !box.hidden; },
    hide() { box.hidden = true; box.replaceChildren(); }, dispose() { skills.dispose(); box.remove(); },
  };
}
