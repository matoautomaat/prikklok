import { heroOf, statsOf, ITEMS, SLOTS, RARITY, SPECS, unlockAt, unlocked, titleOf } from './profile.js';
import { SKILLS, REACTIONS } from './rt_skills.js';
import { glyph } from './glyph.js';
import { recentFinds } from './recent.js'; // FINDS
import { PAD } from './controller.js';
import { createSkillPage } from './skillpage.js';
import { createParts, dustArt } from './reward_parts.js';
import { JEWEL as colors, LABELS as labels, STEPS, amount, compare as against, goalFor, goalOf, improveCost, makeCost, plusOf, signed, statsOfItem, trickOf } from './reward_words.js';

const padNames = ['A','B','X','Y','LB','RB','LT','RT','View','Start','L3','R3','↑','↓','←','→'];
const list = (o, fn) => Object.entries(o).map(([k, v]) => fn(k, v)).join('');
const btn = (key, text, state = '', disabled = false) => `<button type="button" data-rt="${key}" class="${state}" ${disabled ? 'disabled' : ''}>${text}</button>`;
const option = (k, label, active) => `<option value="${k}" ${active ? 'selected' : ''}>${label}</option>`;
const rune = i => `<span class="rt-rune r${i.rarity}" style="--jewel:${colors[i.rarity]}">${glyph(i.family,i.tint)}</span>`;

export function createJournal({ root, store, word, t, bosses = true, settings, saveSettings, back, fighting, leave, refused, save, practice }) {
  const box = document.createElement('div'), tpl = t.of;
  box.className = 'rt-journal'; box.hidden = true; root.append(box);
  const title = { gear: word('Uitrusting','装备'), skills: word('Krachten','技能'), path: word('Mijn pad','修行'), settings: word('Bediening','控制') };
  let tab, chosen, filter = '', confirm = false, waiting = false;
  const parts = createParts({ word, t }), number = (k, n) => amount(k, n, t.lang === 'zh');
  const skillName = s => t.lang === 'zh' ? s.zh : s.name;
  const effects = o => Object.entries(o).map(([k,v]) => signed(k, v, t.lang === 'zh') + ' ' + tpl(labels[k])).join(' · ');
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
    if (!equipped) gear[against(h, item.id).slot] = item.id;
    const after = statsOf({ ...h, gear });
    return `<details><summary>${word('Alle waarden','全部属性')}</summary>${list(labels,(k,n) => {
      const d = after[k] - before[k];
      return `<p>${tpl(n)} <b>${number(k,before[k])} ${d ? ' → ' + number(k,after[k]) : ''}</b></p>`;
    })}</details>`;
  }
  // One thing: what it is, what it does for you, and what you can do with it. A loose piece, also for the coming bag.
  function thing(h, id) {
    const i = ITEMS[id], worn = Object.values(h.gear), equipped = worn.includes(id), fav = h.favorites.includes(id), own = h.bag.includes(id), had = h.found.includes(id);
    const wornSlot = Object.keys(h.gear).find(s => h.gear[s] === id), c = against(h, id), plus = plusOf(h, id), aim = goalFor(h, id), mine = h.goal === id;
    const canBreak = own && !fav && !equipped && id !== 'sword0' && i.rarity !== 7;
    const better = own ? improveCost(h, id) : null, make = own || had ? null : makeCost(h, id), price = own ? better : had ? i.rarity + 1 : make, short = price > h.dust ? price - h.dust : 0;
    const now = statsOfItem(h, id, plus), then = better ? statsOfItem(h, id, plus + 1) : null, grows = then ? Object.keys(then).filter(k => then[k] !== now[k]).map(k => `${tpl(labels[k])} ${number(k, now[k])} → ${number(k, then[k])}`).join(' · ') : '';
    const spend = (key, text) => btn(key, `${text} ${price} ${dustArt}`, short ? '' : 'active', !!short);
    return `<article class="rt-card">
      <header>${rune(i)}<div><small style="color:${colors[i.rarity]}">${tpl(RARITY[i.rarity])} · ${tpl(SLOTS[wornSlot || i.slot])}</small><h2>${parts.name(id, h)}</h2></div></header>
      <p>${tpl(i.info) || word('Pas je uitrusting aan voor het volgende gevecht.','为下场战斗调整装备。')}</p>
      <p class="rt-boost">${effects(now)}</p>
      ${own && !equipped ? `<div class="rw-against">${parts.verdict(c)}${c.was ? `<small>${word('Nu','当前')} · ${parts.name(c.was, h)}</small>` : ''}${parts.diffs(c)}</div>` : ''}
      ${trickOf(id) ? parts.trick(id, plus > 0) : ''}
      <div class="rt-row">${!own ? had ? spend('restore-'+id, word('Herstellen','重铸')) : make ? spend('make-'+id, word('Maken','打造')) : ''
        : equipped ? btn('remove-'+wornSlot,word('Afdoen','卸下'),'',id === 'sword0') : btn('equip-'+id,word('Aandoen','装备'),'active')}
        ${own && i.slot === 'ring' && wornSlot !== 'ring2' ? btn('ring-'+id,word('Als tweede ring','戴作戒指二')) : ''}${aim || mine ? btn(mine ? 'goal-' : 'goal-'+id, '◎ ' + (mine ? word('Is je doel','当前目标') : word('Doel','设为目标')), mine ? 'chosen' : '') : ''}${own ? btn('favorite-'+id,fav ? '★' : '☆','rt-star') : ''}</div>
      ${own ? `<div class="rw-better"><span class="rw-steps" aria-label="${word('Stap ','强化 ')}${plus} / ${STEPS}">${'●'.repeat(plus)}${'○'.repeat(STEPS - plus)}</span>${better ? `${spend('improve-'+id, word('Beter maken','强化'))}<small>${grows}</small>` : `<small>${word('Beter kan niet meer','已强化到最高')}</small>`}</div>` : ''}
      ${short ? `<p class="rw-short">${word(`Nog ${short} stof nodig. Elke winst geeft stof.`,`还差 ${short} 星屑，每次胜利都会获得星屑。`)}</p>` : ''}
      ${aim?.kind === 'win' ? parts.goal(aim) : ''}
      ${own ? compare(h,i,equipped) : ''}
      ${canBreak ? btn('salvage-'+id,confirm ? word('Zeker weten?','确认分解？') : `${word('Ontmantelen','分解')} +${1+i.rarity} ${dustArt}`,'rw-break' + (confirm ? ' danger' : '')) : ''}</article>`;
  }
  // FINDS: what the last fights gave, newest first. A tap shows it.
  function lately(h) {
    const l = recentFinds(save?.who); if (!l.length) return '';
    return `<div class="rw-lately"><small>${word('Recent finds','最近获得')}</small>${l.map(q => `<button type="button" data-rt="lately-${q.id}" class="${h.bag.includes(q.id) ? '' : 'is-away'}" aria-label="${parts.name(q.id).replace(/<[^>]*>/g, '')}">${parts.gem(ITEMS[q.id], q.dust ? 'is-dull' : '')}${q.dust ? `<i>+${q.dust} ${dustArt}</i>` : ''}</button>`).join('')}</div>`;
  }
  const pages = {
    gear(h) {
      const inventory = filter === 'all' ? h.found : filter === 'fav' ? h.favorites : filter === 'make' ? Object.keys(ITEMS).filter(id => !h.found.includes(id) && goalFor(h, id)) : h.bag;
      const ids = inventory.filter(id => !SLOTS[filter] || ITEMS[id].slot === filter);
      if (!ids.includes(chosen)) chosen = ids[0];
      const worn = Object.values(h.gear), aim = goalOf(h);
      const mark = id => worn.includes(id) ? '✓' : ['up', 'more', 'empty'].includes(h.bag.includes(id) && against(h, id)?.verdict) ? '▲' : '';
      return `<div class="rw-top">${aim ? btn('aim-' + aim.id, parts.goal(aim), 'rw-aim') : `<p>${word('Kies iets en tik op Doel. Dan zie je na elke winst hoe ver je bent.','选一件装备设为目标，每次胜利后都能看到进度。')}</p>`}${parts.dust(h.dust)}<small>${parts.dustUse()}</small></div>
      ${lately(h)}
      <div class="rt-columns"><article>
        <div class="rt-row"><select aria-label="${title.gear}" data-field="filter">${list({ '': [ 'Tas','背包' ], fav:['Favorieten','收藏'], all:['Gevonden','图鉴'], make:['Nog te maken','尚未拥有'], ...SLOTS },(k,v) => k === 'ring2' ? '' : option(k,tpl(v),filter === k))}</select>
        <small>${ids.length}</small></div>
        <div class="rt-grid">${ids.map(id => btn('item-'+id,rune(ITEMS[id])+'<span>'+parts.name(id, h)+'</span><i class="rw-marks">' + [mark(id), h.favorites.includes(id) && '★', h.goal === id && '◎'].filter(Boolean).join(' ') + '</i>',(chosen === id ? 'chosen' : '') + (h.bag.includes(id) ? '' : ' is-away'))).join('')}</div>
        </article>${!chosen ? '<article>'+word('Hier is nog niets','暂无物品')+'</article>' : thing(h, chosen)}</div>`;
    },
    skills: h => skills.html(h),
    path(h) {
      const next = Object.values(SKILLS).filter(s => unlockAt(s.id) > h.level && unlockAt(s.id) <= 60).sort((a,b)=>unlockAt(a.id)-unlockAt(b.id))[0];
      return `<h2>${tpl(titleOf(h))} · ${word('Niveau','等级')} ${h.level} / 60</h2>
      <p>${h.xp} / ${h.next} XP ${next ? ' · '+word('Volgende kracht','下一技能')+' · '+skillName(next)+' ('+unlockAt(next.id)+')' : ''}</p>
      <p>${word('Kies je specialisatie. Je spreuken blijven hetzelfde.','选择专精，不会影响技能配置。')}</p>
      <div class="rt-catalog">${SPECS.map((s,i) => btn('spec-'+i,'<span><b>'+tpl(s.name)+'</b>'+effects(s.stats)+'</span>',h.spec===i?'chosen':'')).join('')}</div>
      ${bosses ? '<p>'+[word('Versla Raijin ten noordwesten van de kristaltempel.','击败水晶神殿西北的雷神。'),word('Daag de IJzeren Vorst uit op dezelfde plek.','在同一地点挑战钢铁君主。'),'',word('Je hebt de IJzeren Vorst verslagen. Zijn krachten zijn nu ook van jou.','你战胜了钢铁君主，他的力量也属于你了。')][h.quest]+'</p>' : ''}
      ${h.sovereign ? btn('form',h.form ? word('Terug naar reiziger','变回旅者') : word('Word de IJzeren Vorst','化身钢铁君主'),'active') : ''}
      <p>${word('Reacties','元素反应')} · ${h.discoveries.length}/${Object.keys(REACTIONS).length} · ${h.discoveries.map(k=>tpl(REACTIONS[k])).join(' · ')}</p>`;
    },
    settings() {
      const setting = (k,n,l,pad=false) => `<label>${n}<select data-${pad ? 'pad' : 'field'}="${k}">${list(l,(key,v)=>option(key,v,key===String((pad ? settings.pad : settings)[k])))}</select></label>`;
      const yes = { true: word('Aan','开'), false: word('Uit','关') };
      const buttons = Object.fromEntries(padNames.map((s,i)=>[i,s]).filter(([i])=>i !== 8 && i !== 9));
      const actions = { attack:word('Slag','攻击'), skill0:word('Spreuk links','左侧技能'), skill1:word('Spreuk boven','上方技能'), skill2:word('Spreuk rechts','右侧技能'), dodge:word('Ontwijken','闪避'), dodge2:word('Ontwijken (ook)','闪避（备用）'),
        jump:word('Hoog springen','高跳'), lock:word('Doel vasthouden','锁定'), cycle:word('Ander doel','切换目标'), mate:word('Vriend helpt','伙伴帮忙') };
      return `<div class="rt-row">${btn('close',word('Verder','继续'),'active')}${fighting() ? btn('leave',word('Gevecht verlaten','离开战斗'),'danger') : ''}</div>
        ${root.classList.contains('is-touch') ? `<p>${word('Tik op je wapen om te slaan. Veeg snel over het glas om te ontwijken; veeg meteen daarna omhoog voor een hoge sprong. Langzaam slepen draait de camera. Tik op een dier om dat te kiezen.','点武器攻击。快速滑动闪避，紧接着向上滑则高跳。慢慢拖动旋转视角。点动物可选为目标。')}</p>
        <p>${word('Een spreuk licht op als je adem genoeg hebt. Tik erop, of sleep om te richten en verder om te annuleren.','灵息足够时技能会亮起。点击施放，拖动瞄准，拖得更远则取消。')}</p>`
        : `<p>${word('WASD lopen · links of J slaat · 1 2 3 spreuken · Shift met een richting, of kort rechts klikken, ontwijkt · rechts slepen draait de camera · spatie springt hoog, C daalt.','WASD 移动 · 左键或 J 攻击 · 1 2 3 技能 · Shift 加方向或单击右键闪避 · 按住右键拖动旋转视角 · 空格高跳，C 下降。')}</p>
        <p>${word('Tab kiest een ander doel · Q houdt het vast · E vraagt je vriend om hulp, vasthouden is wachten · K opent de spreuken.','Tab 切换目标 · Q 锁定 · E 请伙伴帮忙，长按待命 · K 打开技能。')}</p>`}
        <div class="rt-prefs">${setting('assist',word('Richthulp','瞄准辅助'),{0:yes.false,0.5:word('Licht','轻'),1:yes.true})}
        ${setting('signs',word('Tekens op de grond','地面提示'),{calm:word('Rustig','自然'),strong:word('Extra duidelijk','醒目')}) /* MARKS */}
        ${setting('particles',word('Deeltjes','粒子'),{auto:word('Automatisch','自动'),low:word('Weinig','少'),high:word('Veel','多')})}
        ${setting('reduced',word('Minder flitsen','减少闪光'),yes)}${setting('shake',word('Cameratrilling','镜头震动'),yes)}</div>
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
    let args;
    if (Object.hasOwn(title,k)) { tab = k; filter = ''; }
    else if (k === 'item') chosen = v;
    else if (k === 'aim' || k === 'lately') { chosen = v; filter = h.bag.includes(v) ? '' : h.found.includes(v) ? 'all' : 'make'; }
    else if (k === 'goal') args = { goal: v || null };
    else if (k === 'improve') args = { improve: v, step: plusOf(h, v) + 1 };
    else if (k === 'make') { filter = ''; args = { make: v }; }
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
    show(k, id) { skills.open(); tab = k; chosen = id; filter = ''; confirm = false; box.hidden = false; draw(); },
    get open() { return !box.hidden; },
    hide() { box.hidden = true; box.replaceChildren(); }, dispose() { skills.dispose(); box.remove(); },
  };
}
