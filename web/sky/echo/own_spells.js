// Own spells on a page: whose a spell is, and what a page says and draws about it. The rule itself: rules/hero.js (PERSONS).
import { AFFINITY, PERSONS, ownerOf, unlockAt as opensAt } from './rules/hero.js';
import { hueOf } from '../combat/own_colour.js';
import { bustOf } from './finds_hints.js';
import { texts } from '../texts.js';
export { ownerOf, AFFINITY, PERSONS };

const en = texts('en'), cn = texts('zh'), EN = k => en('who.' + k), ZH = k => cn('who.' + k);
let css = null; // comes with the first page that asks for it
export function dress() { if (css || !globalThis.document) return; css = document.createElement('link'); css.rel = 'stylesheet'; css.href = new URL('./own_spells.css', import.meta.url).href; document.head.append(css); }

const NAMES = Object.fromEntries(Object.keys(PERSONS).map(k => [k, [EN(k), ZH(k)]])); // the names of the book itself
const SIGN = { // one shape for each element, in the colour of its light
  lan: ['#76f4c7', 'M4 9h10a3 3 0 1 0-3-3M4 13h14a3 3 0 1 1-3 3M4 17h7a2.500 2.500 0 1 1-2.500 2.500'], asami: ['#7fe0ff', 'M12 3c4 5.500 6 8.500 6 11.500a6 6 0 0 1-12 0C6 11.500 8 8.500 12 3ZM9 15a3 3 0 0 0 3 3'],
  xin: ['#ff9257', 'M12 3c1 4.500 6 6 6 11.500a6 6 0 0 1-12 0c0-2.500 1.500-4 2.500-5 .3 2 1 2.500 1.800 2.800C10 9 10.500 6 12 3Z'], bo: ['#ffc36b', 'M3 19 9 8l4 6 2.500-4L21 19Z'], masker: ['#cba9ff', 'M18 14.500A7.500 7.500 0 1 1 10 5a6 6 0 0 0 8 9.500Z'],
};
const SAYS = { // the three in one short line each
  42: ['Arrows that come back like swallows', '箭如燕子，去而复返'], 20: ['Take off and strike from the air', '腾空而起，从天而击'], 47: ['A hand of wind lifts them all', '风之手，托起众敌'],
  25: ['A globe of water that heals', '治愈的水球'], 52: ['Your weapon grows long and blue', '手中武器化作长长蓝光'], 48: ['A dragon out of the sea', '海中巨龙现身'],
  38: ['A flower of fire that bursts', '绽放的火之花'], 39: ['A crown of small suns', '小太阳组成的冠冕'], 8: ['Rocks of fire from the sky', '天降火石'],
  50: ['He throws his wok, it comes back', '掷出铁锅，飞旋而回'], 41: ['Kitchen knives dance round him', '菜刀绕身飞舞'], 40: ['The strength of a bear', '熊一般的力量'],
  15: ['Gone, and there behind them', '消失，又现身敌后'], 43: ['A vein of moonlight', '一脉月光'], 37: ['The last word of the king', '王的最后裁决'],
};
const pick = (l, zh) => l[zh ? 1 : 0], esc = s => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;');
// look: what save.look is. The mask never comes off, so he is never somebody you made.
export const whoOf = look => (look?.own && look.who !== 'masker' ? 'own' : look?.who || 'lan');
export const mayUse = () => true; // every spell is for everybody; only for a page from before that still asks
export const nameOf = (who, zh) => (NAMES[who] ? pick(NAMES[who], zh) : '');
export const elementSign = who => (SIGN[who] ? `<svg class="os-el" viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="${SIGN[who][0]}" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="${SIGN[who][1]}"/></svg>` : '');
// Whose colour it is: '' for a spell that is nobody's own
export const signOf = (id, zh) => { const who = ownerOf(id); return who ? `<span class="os-face" style="color:${hueOf(who, id)}" title="${esc(wordOf(id, zh))}">${bustOf(who)}</span>` : ''; };
export const wordOf = (id, zh) => { const who = ownerOf(id); return who ? nameOf(who, zh) + (zh ? '的专属颜色' : '\'s own colour') : ''; };

// Under the people you can be: your element in words and your three spells. art(id): the picture of a spell, name(id): what it is called
export function personCard(look, { zh, level = 1, sovereign = false, art, name, shown = n => n }) {
  const who = whoOf(look), q = PERSONS[who], pc = Math.round(AFFINITY * 100);
  if (!q) return `<p class="os-none">${zh ? '自创角色：可用所有技能，没有专属元素与颜色。' : 'Your own hero: every spell is yours, without an element or a colour of its own.'}</p>`;
  const row = id => { const open = sovereign || opensAt(id) <= level; return `<li class="${open ? '' : 'is-shut'}">${art(id)}<span><b>${esc(name(id))}</b>${esc(pick(SAYS[id], zh))}</span>${open ? '' : `<i>${zh ? shown(opensAt(id)) + '级' : 'Lv ' + shown(opensAt(id))}</i>`}</li>`; };
  return `<div class="os-card"><p>${elementSign(who)}<b>${esc(pick(q.name, zh))}</b><span>${zh ? `本元素技能伤害 +${pc}%，这三个技能有专属颜色` : `Spells of this element hit ${pc}% harder. These three have a colour of their own.`}</span></p><ul>${q.spells.map(row).join('')}</ul></div>`;
}
