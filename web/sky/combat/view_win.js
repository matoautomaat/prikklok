// The good ending. In the world: it lies still, goes in a soft puff (view_impact.js), and its strength comes over to you as
// small lights.
// On the screen: one small card with what you got. No button to close it, nothing to choose, it goes by itself.
import * as T from '../../vendor/three-0.188.0/three-wok.min.js';
import { stoneArt } from '../echo/craft_art.js'; // the same small pictures as on the page where you make lanterns
import { createParts, dustArt, safe } from './reward_parts.js';
import { ITEMS, JEWEL, compare, goalOf, inOrder, together } from './reward_words.js';
import { SKILLS } from './rt_skills.js';
import { shownOf } from '../echo/rules/mood.js'; // LEVELS

const { sin, cos, PI, min, max } = Math, cream = 0xfff3d6, gold = 0xffd873;
export const PUFF = .55, LIGHTS = 10, SHOW = 2800; // seconds after the last blow; how many lights; how long the card stays

export function createFarewell(ink) {
  const a = new T.Vector3(), b = new T.Vector3(), v = new T.Vector3(), gone = new Map(); let fight = null, t = 0;
  const reset = F => { fight = F; t = 0; gone.clear(); };
  function draw(F, dt, { low, reduced, height, chest, leaves = () => true }) {
    if (F !== fight) reset(F);
    if (F?.result !== 'win') return;
    t += dt; const u = t - PUFF;
    if (u < 0) return;
    for (const e of F.enemies) {
      if (e.hp > 0 || !gone.has(e) && !leaves(e)) continue;
      const h = height(e) * .7;
      if (!gone.has(e)) {
        gone.set(e, u); a.set(e.x, e.y + h, e.z);
        if (!reduced) for (let i = 0; i < (low ? 7 : 15); i++) { const q = i * 2.4; ink.speck(a, v.set(sin(q) * 1.3, .5 + (i % 4) * .35, cos(q) * 1.3), i % 3 ? cream : gold, .5 + (i % 5) * .07, .07 + (i % 3) * .03, -.6); }
      }
      // Rounds of cloud that open and thin out.
      const k = min(1, (u - gone.get(e)) / .55), thin = 1 - k;
      if (thin > 0) for (let i = 0; i < (reduced ? 1 : 3); i++) ink.loop(e, h * (.35 + i * .55) + k * .35, .22 + (.75 - i * .16) * (1 - thin * thin), (.3 - i * .05) * thin + .01, i === 1 ? cream : 0xffffff, .62 * thin, i * 2 + u * 1.5);
    }
    if (reduced) return;
    // Lights: up out of the puff, then in one bend to your chest, each a moment after the other.
    const e = F.primary, n = low ? LIGHTS / 2 : LIGHTS;
    for (let i = 0; i < n; i++) {
      const s = (u - .04 - i * .018) / .4; if (s <= 0 || s >= 1) continue;
      const at = (out, s) => { const q = i * 2.4, r = .55 * sin(s * PI); out.set(e.x, e.y + height(e) * .8, e.z).lerp(chest, s * s); out.x += sin(q) * r; out.z += cos(q) * r; out.y += (.55 + (i % 3) * .22) * sin(s * PI); return out; };
      at(a, s); at(b, max(0, s - .09)); ink.stroke(b, a, .075, gold, .9, .03); ink.stroke(b, a, .03, 0xffffff, 1, .02);
    }
  }
  return { draw, reset };
}

const LONG = 6000, LEAST = 1600; // with a choice in it it stays longer; seen shorter than LEAST because the next fight began: shown again after it
// The small card after a win: what the service has said and nothing else (reward_words.js). No button to close it, you walk on under it.
//   wait(names)   the fight is over, the answer is on its way        show(data)   the answer: reward_words.js readReward() with names, materials
//   fail(text)    no reward, said honestly                           hold(on)     a fight is going on: keep it for after
// hero(): how you are now. wear(id, slot): puts it on -> a promise. open(id): the page of that thing.
export function createWinCard({ box, t, word, settings, open, learn = null, hero = () => null, wear = null, near = () => null }) {
  const el = document.createElement('div'); el.className = 'rt-won'; el.hidden = true; box.append(el);
  const parts = createParts({ word, t }), told = new Set();
  let timer = 0, now = null, since = 0, held = false, kept = null, asked = null;
  // It also says how it ended: who fell after beating one of them did not win.
  const head = (names, lost, late) => `<strong role="status">${late ? word('Your fight counts', '战斗已计入') : lost ? word('Nice try', '打得不错') : word('You won', '胜利')}${names ? ` <small>${lost && !late ? word('you beat ', '击败了 ') : ''}${safe(names)}</small>` : ''}</strong>`;
  const hide = () => { clearTimeout(timer); el.hidden = true; el.classList.remove('on', 'is-still', 'is-going'); now = null; };
  const later = ms => { clearTimeout(timer); timer = setTimeout(() => { if (el.matches?.(':hover') && !settings.touch) return later(900); el.classList.remove('on'); el.classList.add('is-going'); timer = setTimeout(hide, 420); }, ms); };
  function thing(g, h) {
    const item = ITEMS[g.id] || g.item, stub = !ITEMS[g.id];
    if (g.dust) return `<div class="rt-won-item is-double">${parts.gem(item, 'is-dull')}<span class="rt-won-text"><small>${word('You had it already', '已拥有')}</small><b>${safe(t.of(item.name))}</b><small class="rt-won-dust">${word(`Became ${g.dust} dust`, `化为 ${g.dust} 星屑`)} ${dustArt}</small></span></div>`;
    const c = !stub && h?.gear ? compare(h, g.id) : null, own = !stub && h?.bag?.includes(g.id), head = g.back ? word('Back', '失而复得') : g.sure ? word('New', '新获得') : '';
    return `<div class="rt-won-item" style="--jewel:${JEWEL[item.rarity] || JEWEL[0]}"><button type="button" class="rt-won-look">${parts.gem(item)}<span class="rt-won-text"><small>${head ? `<em>${head}</em> · ` : ''}${parts.rarity(item)}${stub ? '' : ' · ' + parts.slot(g.id)}</small><b>${safe(t.of(item.name))}</b>${item.info ? `<small class="rt-won-info">${safe(t.of(item.info))}</small>` : ''}</span></button>
      ${c ? `${parts.verdict(c)}` : ''}${c && own && wear && c.verdict !== 'worn' ? `<button type="button" class="rt-won-wear" data-wear="${g.id}" data-slot="${c.slot}">${word('Put on', '装备')}</button>` : ''}${c ? parts.diffs(c, 3) : ''}</div>`;
  }
  // One thing speaks, the others are only named: this stays a small card.
  const others = (list, more) => `<p class="rt-won-others">${list.map(g => `<span>${parts.gem(ITEMS[g.id] || g.item, g.dust ? 'is-dull' : '')}<q>${safe(t.of((ITEMS[g.id] || g.item).name))}</q>${g.dust ? ` <small><s>${word('you had it already', '已拥有')}</s> +${g.dust} ${dustArt}</small>` : ''}</span>`).join('')}${more ? `<span>${word(`and ${more} more`, `还有 ${more} 件`)}</span>` : ''}</p>`;
  function draw() {
    const d = now, h = hero() || d.hero, list = inOrder(d.gained), shown = list.slice(0, 3), more = list.length - shown.length;
    const rows = shown.length ? [thing(shown[0], h)] : [];
    if (shown.length > 1) rows.push(others(shown.slice(1), more));
    const loose = d.dust - shown.reduce((n, g) => n + g.dust, 0); // what is not said yet by a double above
    const stuff = [loose > 0 && `<span class="rt-won-stuff">${dustArt}<b>+${loose}</b><small>${word('dust', '星屑')}</small></span>`,
      ...(d.materials || []).slice(0, 2).map(m => `<span class="rt-won-stuff" style="--jewel:${safe(m.color)}"><i>${stoneArt(m.id)}</i><b>+${m.n | 0}</b><small>${safe(m.name)}</small></span>`)].filter(Boolean).join('');
    const open_ = d.opened.map(id => t.lang === 'zh' ? SKILLS[id].zh : SKILLS[id].name);
    if (open_.length) rows.push(`<p class="rt-won-line is-good">${open_.length > 1 ? word('New spells: ', '新技能：') : word('New spell: ', '新技能：')}${safe(open_.join(word(', ', '、')))}</p>`);
    const spell = parts.skill(d.mastery.filter(q => q.up), h?.who); if (spell) rows.push(spell.replace('rw-skill', list.some(g => !g.dust) ? 'rw-skill is-extra' : 'rw-skill'));
    const goal = h?.gear ? goalOf(h) : null;
    if (d.reached) rows.push(`<p class="rt-won-line is-good">${word('You reached your goal', '目标达成')}</p>`);
    if (d.levels > 0 && learn) rows.push(`<div class="rw-next is-can"><span>${d.levels > 1 ? word(`${d.levels} points to learn with`, `获得 ${d.levels} 点技能点`) : word('1 point to learn with', '获得 1 点技能点')}</span><button type="button" class="rt-won-go" data-learn>${word('Learn', '学习')}</button></div>`); // BAG
    // What now: only when your goal can be done at once. Your level stands in its own bar, who is near above the animal itself (the owner: this card was far too big).
    if (!(d.levels > 0 && learn) && goal && goal.kind !== 'win' && goal.have >= goal.need) rows.push(parts.next(goal));
    el.classList.toggle('is-full', shown.length > 1 || d.levels > 0);
    el.innerHTML = `${head(d.names, d.lost, d.late)}<div class="rt-won-xp">${d.xp > 0 ? `<b>+${Math.round(d.xp)}</b><small>${word('experience', '经验')}</small>` : ''}${d.levels > 0 && h ? `<em>${word('Now level ', '升到 ')}${shownOf(h)}${word('', ' 级')}</em>` : ''}${stuff}</div><div class="rt-won-list">${rows.join('')}</div>`;
    [...el.lastChild.children].forEach((r, i) => r.style.setProperty('--i', i));
    const look = el.querySelector('button'), id = shown.find(g => !g.dust)?.id; if (look && id) look.onclick = () => { hide(); open(id); };
    for (const b of el.querySelectorAll?.('[data-wear]') || []) b.onclick = () => put(b);
    const up = el.querySelector('[data-learn]'); if (up && learn) up.onclick = () => { hide(); learn(d.opened[0]); }; // BAG
    const go = el.querySelector('.rt-won-go'); if (go?.dataset?.go) go.onclick = () => { hide(); open(go.dataset.go); };
  }
  async function put(b) {
    b.blur(); if (b.disabled) return; b.disabled = true; later(LONG); // the space bar stays the jump
    const { wear: id, slot } = b.dataset, mine = now;
    const ok = await wear(id, slot).then(() => true, () => false);
    if (now !== mine) return;
    b.textContent = ok ? word('On ✓', '已装备 ✓') : word('That did not work', '没有成功'); b.classList.add(ok ? 'is-on' : 'is-off');
    if (!ok) b.disabled = false; later(ok ? 2600 : 5000);
  }
  function appear(ms) {
    el.classList.toggle('calm', !!settings.reduced); el.hidden = false; void el.offsetWidth; el.classList.remove('is-going'); el.classList.add('on'); since = performance.now(); later(ms);
  }
  function quiet() { asked = null; if (!now) hide(); } // the line about a missing connection takes over (waiting.js)
  function wait(names = '', lost = false) {
    if (held) { asked = [names, lost]; return; } hide();
    el.innerHTML = `${head(names, lost)}<div class="rt-won-xp is-wait"><i></i><i></i><i></i></div>`;
    appear(3000);
  }
  function show({ xp = 0, item = null, dust = 0, gained = item ? [{ id: item.id, item, dust: 0 }] : [], materials = [], mastery = [], levels = 0, opened = [], hunt = null, ...d }) {
    asked = null;
    if (hunt) { if (told.has(hunt)) return; told.add(hunt); } // the same answer twice (a retry) is one reward
    const next = { ...d, xp, dust, gained, materials, mastery, levels, opened };
    if (held) { kept = together(kept, next); return; }
    const fresh = el.hidden || !now; now = next; draw(); if (!fresh) el.classList.remove('is-still');
    appear(gained.some(g => !g.dust) ? LONG : SHOW + 900 * Math.min(2, mastery.length + (levels ? 1 : 0)));
  }
  function fail(text) {
    asked = null; if (held) return false;
    hide(); el.innerHTML = `<strong role="status" class="is-plain">${safe(text)}</strong>`; appear(5200); return true;
  }
  function hold(on) {
    if (on === held) return; held = on;
    if (on) { if (now && performance.now() - since < LEAST) kept = together(kept, now); hide(); } else if (kept) { const k = kept; kept = null; show(k); } else if (asked !== null) wait(...asked);
    asked = null;
  }
  return { show, wait, quiet, fail, hold, hide, get open() { return !el.hidden; }, dispose() { hide(); el.remove(); } };
}
