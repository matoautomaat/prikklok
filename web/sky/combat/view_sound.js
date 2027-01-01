// Short, pre-enveloped notes on the game's own buses. No context or timer survives a visit.
// The storm cadence, metal ostinato and motifs for the other guardians use the same pentatonic scale.
import { classOf, isUltimate } from '../echo/rules/spells.js';
import { CHARGED } from './sound_charges.js'; // CHARGES
import { createArc } from './view_arc.js';
import { ANSWER, BEHIND, EVENT_NOTES, OWN_NOTES } from './sound_own.js';
import * as MOVES from './sound_moves.js'; // MOVES
import { DODGE } from './sound_dodge.js'; // DODGE
import { desk } from './sound_level.js';
import { RISE } from './sound_grow.js'; // GROW
import { FIND } from './sound_find.js'; // FINDS
import { WAND_NOTES } from './sound_wand.js';
import { trick } from './sound_tricks.js';
import { createReady, habit } from './sound_ready.js';

const motifs = {
  raijin: [0, 7, 12, 14, 7, 3, 5, 7, 0, 7, 12, 17, 15, 14, 12, 7],
  sovereign: [0, 12, 0, 3, 7, 3, 7, 12, -5, 7, -5, 0, 5, 7, 5, 3],
  donderwiek: [7, 3, 0, 3, 12, 7, 5, 3], nian: [0, 5, 7, 12, 14, 7, 5, 7],
  holle: [-5, 0, -5, 3, 0, -5, 2, 0], krakel: [7, 12, 7, 3, 5, 0, 2, 3],
  diepbek: [0, 5, 7, 3, 12, 7, 5, -5],
};
const tone = { lightning: 963, fire: 235, ice: 1237, physical: 194, wind: 521, shadow: 146, gravity: 82, water: 711, poison: 316 };
// Enemy warnings have a recognisable rhythm even when several share an element.
// Entries are the low note in Hz, the interval in semitones, then the repeat delay.
const calls = {
  charge:[110, 7, .093], dive:[329, -12, .23], breath:[147, 2, .19], beam:[220, 12, .137],
  bolt:[392, 7, .066], tail:[196, -5, .091], slam:[98, -5, .171], blast:[247, 3, .104],
  meteor:[440, -7, .152], pool:[174, -2, .265], wave:[130, 5, .224],
};
const chimes = {
  vortex:[0, 7, 14], tempest:[12, 0, 7], pulse:[0, 12, 0], ignite:[-5, 0, 12],
  steam:[0, 2, 5], slick:[14, 12, 7], dark:[3, 0, -5], fracture:[12, 7, 0],
  eclipse:[0, -5, -12], shatter:[7, 12, 19], surge:[0, 12, 14], orbit:[7, 0, 7],
};
// where(animal) -> { x: -1 left .. 1 right of the picture, back: behind the lens or behind your back }
const SIDE = new Set(['quick', 'call', 'mend', 'spring', 'own', 'warn', 'scrape', 'plant', 'click', 'dash', 'guard', 'seam', 'shaken', 'bonk', 'glance', 'habit', 'moo', 'stumble']);
// What the animals say goes over its own slider, so you hear it through your own blows. A blow that lands has the slider of the blows; the rest is yours.
const BLOWS = new Set(['hit', 'hurt', 'impact', 'stagger', 'phase', 'death', 'arc']);
export function sound(audio, where = null) {
  let pan = 0, cuts = 0;
  let motif, beat = 0, next = 0, noise, busy = 0, start = 0;
  let playing = false, stroke = null, fight = null;
  const arc = createArc(audio), ready = createReady(audio, where); let road = 'you';
  function play(from, to, dur, vol, wave = 'sine', lag = 0, music = false) {
    const bus = audio?.tap;
    if (!bus?.ctx || !(music ? bus.music : bus.loud)) return;
    const c = bus.ctx, now = c.currentTime, t = now + lag;
    if (now - start > .07) { busy = 0; start = now; }
    if (!music && ++busy > 10 && !warning) return;
    const env = c.createGain(), board = music ? null : desk(bus), out = music ? bus.mus : board[road];
    if (pan && !music && c.createStereoPanner) { const p = c.createStereoPanner(); p.pan.value = pan; env.connect(p); p.connect(out); } else env.connect(out);
    env.gain.setValueAtTime(0, t); env.gain.linearRampToValueAtTime(vol, t + .005); env.gain.exponentialRampToValueAtTime(.0001, t + dur);
    let voice;
    if (wave === 'wind') {
      if (!noise) {
        noise = c.createBuffer(1, Math.ceil(c.sampleRate * .77), c.sampleRate);
        const v = noise.getChannelData(0); for (let i = 0; i < v.length; i++) v[i] = Math.random() * 2 - 1;
      }
      voice = c.createBufferSource(); voice.buffer = noise;
      const eq = c.createBiquadFilter(); eq.type = 'bandpass'; eq.Q.value = 1.5;
      eq.frequency.setValueAtTime(from, t); eq.frequency.exponentialRampToValueAtTime(to, t + dur);
      voice.connect(eq); eq.connect(env);
    } else {
      voice = c.createOscillator(); voice.type = wave; voice.frequency.setValueAtTime(from, t); voice.frequency.exponentialRampToValueAtTime(to, t + dur);
      voice.connect(env);
    }
    if (board && !board.claim(road, vol, voice, env, t, t + dur)) return;
    voice.start(t); voice.stop(t + dur);
  }
  // still: the fight stands behind an open page.
  function update(f, still = false) {
    fight = f; arc.update(f, still); ready.update(f, still); if (still) return; road = 'you';
    // A soft rush begins with the arm. It never schedules a hit in advance,
    // so a dodge feint or a miss cannot sound like a successful connection.
    const action = f?.hero?.action;
    if (action !== stroke) {
      stroke = action; speak(action);
      if (action?.kind === 'swing' && !action.pulses) {
        if (action.answer) notes(DODGE.draw); // DODGE
        const rise = action.combo === 2;
        if (action.bolt) notes(WAND_NOTES.flick(action.bolt, Math.max(.02, action.contact - action.t - .11))); else play(rise ? 780 : 530, rise ? 3900 : 3200, Math.max(.055, action.contact - action.t + .04), .09, 'wind');
      }
    }
    const boss = f?.primary?.boss;
    if (playing !== !!f || boss !== motif) {
      playing = !!f; motif = boss; beat = next = 0;
      audio?.music?.(!f ? 'walk' : boss ? 'off' : 'battle');
    }
    const now = audio?.tap?.ctx?.currentTime;
    if (!boss || now == null || next > now + .04) return;
    const song = motifs[boss] || motifs.raijin, lag = Math.max(0, next - now), note = 146.83 * 2 ** (song[beat % song.length] / 12);
    play(note, note, .68, .06, 'triangle', lag, true);
    play(note * 2, note * 2, .38, .027, 'sine', lag, true);
    if (!(beat % 4)) play(120, 45, .73, .15, 'sine', lag, true);
    if (!(beat % 2)) play(1600, 300, .185, .091, 'wind', lag, true);
    next = now + lag + .269 - .015 * (f.primary.phase || 1); beat++;
  }
  // VOICE (echo/say.js): only a great spell is spoken, by its name. No shout or grunt with a blow, another spell, a hit or a win: the owner's wish, it hurt the ears.
  function speak(a) {
    if (a?.skill && !a.paid && classOf(a.skill) === 'ultimate') audio?.speak?.say(a.skill);
  }
  function heard(e) {
    const V = audio?.speak, me = fight?.player; if (!V || !me) return;
    if (e.type === 'swing' && !e.echo && !['bow', 'staff', 'book', 'wand'].includes(fight.stats?.family)) V.blade(e.combo === 3 || e.heavy);
  }
  let warning = false;
  const notes = list => { for (const n of list) play(...n); };
  function cue(e) {
    const at = SIDE.has(e.type) && where?.(e.shape?.source || e.to || e.from) || null;
    pan = at ? at.x * (at.back ? .9 : .55) : 0; road = SIDE.has(e.type) || e.type === 'help' ? 'warn' : BLOWS.has(e.type) ? 'hit' : 'you';
    if (at?.back && e.type === 'warn') { warning = true; notes(BEHIND); warning = false; }
    heard(e); say(e); pan = 0; road = 'you';
  }
  function say(e) {
    if (arc.cue(e, fight?.player)) return;
    const pitch = tone[e.element] || 358;
    switch (e.type) {
      case 'level': notes(RISE); break; // GROW
      case 'drop':
        if (FIND[e.tier]) { notes(FIND[e.tier]); break; } // FINDS: a tick, a pair, a bell
        for (const [i, n] of (e.bright ? [523, 784, 987, 1175, 1568] : [659, 987]).entries()) {
          play(n, n, .7, .07, 'sine', i * .075);
          play(n * 2, n * 2, .228, .019, 'triangle', i * .075);
        }
        break;
      case 'swing':
        if (e.bolt) notes(WAND_NOTES.land(e.bolt));
        else if (e.combo === 3) play(1700, 146, .31, .24, 'wind');
        else if (e.combo === 2) play(3000, 590, .136, .15, 'wind');
        else play(2300, 290, .174, .15, 'wind');
        break;
      case 'charged': notes(CHARGED[e.n]); break; // CHARGES
      case 'dodge': case 'spent': case 'clear': case 'counter': notes(DODGE[e.type]); break; // DODGE
      case 'hit': case 'hurt': case 'impact':
        play(e.heavy ? 123 : 201, 49, .21, e.heavy ? .165 : .119);
        play(pitch * 3, pitch, .17, .22, 'wind');
        if (e.combo) {
          play(793 + e.combo * 145, 600, .23, .052, 'triangle');
          // The delayed low harmonic gives the final blow weight on a small
          // speaker where the 49 Hz fundamental is hard to hear.
          if (e.heavy) play(238, 109, .245, .089, 'triangle', .022);
        }
        break;
      case 'cast': play(pitch * .39, pitch * 1.6, .29, .081, 'triangle'); break;
      case 'quick': if (!e.land && ready.speaks(e.to)) break; // its own body is heard already (sound_ready.js)
      // falls through
      case 'call': case 'mend': case 'spring': warning = true; notes(MOVES[e.type](e)); warning = false; break; // MOVES
      case 'warn': {
        if (e.from?.cue?.light || ready.speaks(e.from)) break; // a quick blow has its own short sound (sound_moves.js), and who has a body is heard in its own way (sound_ready.js)
        const [root, step, lag] = calls[e.shape?.move] || calls.charge;
        const own = e.from?.cue?.own ? .45 : 1; // its own first move has its own sounds: this only opens the door
        warning = true;
        play(root, root * .86, lag + .22, .102 * own, 'triangle');
        play(root, root * 2 ** (step / 12), .39, .091 * own, 'triangle', lag);
        play(pitch * .84, pitch * 1.49, .43, .14 * own, 'wind');
        warning = false;
        break;
      }
      case 'arc':
        if (e.combo && e.element === 'physical') {
          play(764, 277, .17, .086, 'triangle'); play(2200, 4150, .138, .167, 'wind');
        } else {
          play(4890, 260, .32, .24, 'wind'); play(291, 93, .155, .042, 'sawtooth');
        }
        break;
      case 'reaction': {
        const notes = chimes[e.name] || chimes.surge;
        for (let i = 0; i < 3; i++) {
          const n = (322 + pitch * .29) * 2 ** (notes[i] / 12);
          play(n, n, .34, .051, 'sine', .055 * i);
        }
        break;
      }
      case 'own': { const f = OWN_NOTES[e.name]; warning = true; if (f) notes(f(e.step)); warning = false; break; }
      case 'guard': case 'seam': case 'shaken': case 'bonk': case 'glance': case 'help': case 'moo': case 'stumble': notes(EVENT_NOTES[e.type](e)); break;
      case 'trick': notes(trick(e)); break;
      case 'habit': notes(habit(e)); break;
      case 'answer': if (ANSWER[e.species] && cuts++ % 2 === 0) notes(ANSWER[e.species](cuts >> 1)); break;
      // The small sounds of one kind of animal (view_tells.js): dry and close, no tune.
      case 'scrape': play(900 + e.step * 260, 380, .13, .2 + e.step * .03, 'wind'); break;
      case 'plant': play(148, 62, .16, .08); play(1900, 420, .07, .16, 'wind'); play(420, 240, .1, .1, 'triangle'); break;
      case 'click': play(1480 + e.step * 420, 980 + e.step * 260, .05, .13, 'triangle'); play(4200, 2400, .035, .12, 'wind'); break;
      case 'dash': play(420, 1900, .2, .2, 'wind'); play(340, 180, .16, .08, 'triangle'); break;
      case 'pour':
        for (let i = 0; i < 2; i++) { play(1250 + i * 240, 830, .05, .12, 'triangle', i * .06); play(3900, 2100, .03, .12, 'wind', i * .06); }
        play(2100, 520, .42, .17, 'wind', .16); play(640, 300, .2, .05, 'sine', .22); break;
      case 'splash': play(1500, 300, .34, .24, 'wind'); play(e.lead ? 740 : 420, e.lead ? 1480 : 260, .16, .06); break;
      // A dodge at the last moment: one bright, short stroke, so you know without looking.
      case 'perfect': notes(DODGE.perfect); break; // DODGE
      case 'ready': if (isUltimate(e.skill)) break; // CHARGES: every whole one that waits has its own sound
      case 'shield': case 'heal': case 'protected': if (e.tick) break; // a slow breath is silent
        for (let i = 0; i < 3; i++) { const n = 586 * [1, 1.5, 2][i]; play(n, n, .34, e.type === 'ready' ? .012 : .03, 'sine', .049 * i); }
        break;
      case 'stagger': case 'phase': case 'death': play(490, 73, .72, .12, 'triangle'); play(820, 73, .55, .28, 'wind'); break;
    }
  }
  return { update, cue, ready };
}
