// The picture-book scene: prologue, night openings and the ending (DESIGN.md 6.9 item 4 and 17).
import { h } from '../ui/dom.js';
import { talkKit } from '../ui/talkkit.js';
import { tablet } from '../ui/tablet.js';
import { beatsOf, afterTalk } from '../story.js';
import { LINES } from '../lines.js';
import { toySvg, gearSvg } from '../art/svg.js';
import { personSvg } from '../art/people.js';
import { sleighSvg, loadedParcels } from '../art/sleigh.js';

import { CAST } from '../../../cast.js';

const REQUEST = { mia: { k: 'H', c: 'r', d: 0, f: 0 }, luke: { k: 'R', c: 'r', d: 0, f: 1 }, olivia: { k: 'H', c: 'r', d: 6, f: 0 }, hugh: { k: 'H', c: 'r', d: 0, f: 1 }, bella: null, tristan: null };

export async function mountTalk(app, params) {
  const { doc, S } = app; const story = S.story;
  const key = params.key || 'prologue';
  const beats = beatsOf(key, story);
  let idx = Math.min(params.beat || 0, beats.length - 1);
  const night = key.startsWith('open') ? Number(key[4]) : key === 'ending' ? 6 : app.night();
  const ending = key === 'ending';
  const kit = talkKit(app, { pic: beats[0]?.pic, night, title: ending ? 'Midwinter Eve' : key === 'prologue' ? 'Kallby' : `Night ${night}`, sub: '', onNext: () => advance(), cls: `talk ${key}` });
  // a child who has heard it before (or cannot wait to paint) can go on: the prologue skips to night one, a night's opening to its first puzzle.
  // The skipped beats still write down their words. The ending has no skip.
  const skip = (!ending) ? tablet(doc, { label: key === 'prologue' ? 'Skip' : 'Start work', icon: 'next', name: 'skip', onPress: () => skipTalk() }) : null;
  if (skip) { kit.hud.el.querySelector('.right').prepend(skip); skip.classList.add('skiptab'); }
  async function skipTalk() {
    if (done || app.busy) return;
    done = true; app.sfx.cue('tock');
    for (const b of beats.slice(idx)) if (b.word) app.earn(b.word, 0);
    await app.goDest(afterTalk(key, story));
  }
  let letterEl = null; let done = false;
  // the thing she made is the hero of the ending pictures on the ice: the real sleigh, with every parcel she loaded
  let sleighEl = null;
  const drawSleigh = (on) => {
    kit.el.classList.toggle('sleighbeat', on);
    if (!on) { sleighEl?.remove(); sleighEl = null; return; }
    if (sleighEl) return;
    sleighEl = h(doc, 'div', 'sleighhero', sleighSvg(loadedParcels(story), { seat: story.choice.seat === 'toy' ? story.choice.seatToy : 'empty', extras: S.sleigh.extras, spare: story.choice.spare === 'gave', width: 620, tight: true }));
    kit.figs.before(sleighEl);
  };
  const spoken = new Set();
  function showBeat() {
    const b = beats[idx]; if (!b) return;
    if (skip) skip.hidden = idx < 1;
    const picKey = b.pic === 'letter' ? `open${night}` : b.pic;
    kit.setPic(picKey, night);
    drawSleigh(ending && (picKey === 'end1' || picKey === 'end3'));
    letterEl?.remove(); letterEl = null; kit.el.classList.toggle('letterbeat', b.pic === 'letter');
    const who = LINES[b.line]?.who;
    const cast = b.pic === 'letter' ? [] : b.who;
    kit.setFigures(b.pic === 'letter' ? ['audrey'] : key === 'prologue' ? (b.pic === 'pr2' ? [] : ['audrey']) : !cast.length ? cast : ['audrey', ...cast.filter((x) => x !== 'audrey')], 'idle');
    if (b.pic === 'letter') {
      const child = b.who[0]; const req = REQUEST[child];
      const pic = req ? toySvg(req, 120, {}) : child === 'bella' ? `<svg viewBox="-58 -58 116 116" width="120" height="120">${gearSvg(16, 46, { face: 'g-b', label: false })}</svg>` : toySvg({ k: 'H', c: 'b', d: 2, f: 1 }, 120, { chipped: true });
      letterEl = h(doc, 'div', 'letter frame', `<div class="lhead">Dear Audrey</div><div class="lpic">${pic}</div><div class="lfrom"><span class="lface">${personSvg(child, 160, 'glad')}</span><span>${CAST[child].name}</span></div>`);
      kit.el.append(letterEl);
    }
    // Audrey is never in the same pose twice running: she holds the letter, points at what the line is about, or just listens
    if (kit.figs.querySelector('[data-who="audrey"]')) kit.setFigState('audrey', b.pic === 'letter' ? 'hold' : /\b(sleigh|belt|ice|shore|gear|there|look)\b/i.test(LINES[b.line]?.text || '') ? 'point' : 'idle');
    if (who && who !== 'narrator') kit.setFigState(who, 'glad');
    else if (b.who.includes('tott') && (LINES[b.line].name === 'Tott')) kit.setFigState('tott', 'glad');
    else if (b.who.includes('ylva') && LINES[b.line].name === 'Ylva') kit.setFigState('ylva', 'idle');
    app.say(b.line);
    app.prepare(beats.slice(idx + 1, idx + 9).map((x) => x.line));
    if (b.word && !spoken.has(b.word)) { spoken.add(b.word); app.earn(b.word, 1800); }
    app.setAt({ scene: 'talk', key, beat: idx });
    kit.hud.setTitle(ending ? 'Midwinter Eve' : key === 'prologue' ? 'Kallby' : `Night ${night}`, '');
  }
  async function advance() {
    if (done || app.busy) return;
    app.sfx.cue('tock');
    if (idx < beats.length - 1) { idx += 1; showBeat(); return; }
    done = true;
    if (key === 'prologue' && !story.started) { /* started is set at Begin */ }
    const dest = afterTalk(key, story);
    if (ending) { story.ended = true; app.save(); }
    await app.goDest(dest.scene === 'rest' ? { scene: ending ? 'rest' : 'rest', night: 6, ending: true } : dest);
  }
  showBeat();
  return {
    el: kit.el,
    state: () => ({ beat: { index: idx, total: beats.length }, line: app.line?.id || null, busy: false, puzzleId: null, night }),
    destroy() { kit.destroy(); },
  };
}
