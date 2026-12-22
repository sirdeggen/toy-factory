// The picture-book scene: prologue, night openings and the ending (DESIGN.md 6.9 item 4 and 17).
import { h } from '../ui/dom.js';
import { talkKit } from '../ui/talkkit.js';
import { beatsOf, afterTalk, CHILD } from '../story.js';
import { LINES } from '../lines.js';
import { toySvg } from '../art/svg.js';
import { audreySvg } from '../art/people.js';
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
  let letterEl = null; let done = false;
  const spoken = new Set();
  function showBeat() {
    const b = beats[idx]; if (!b) return;
    const picKey = b.pic === 'letter' ? `open${night}` : b.pic;
    kit.setPic(picKey, night);
    letterEl?.remove(); letterEl = null; kit.el.classList.toggle('letterbeat', b.pic === 'letter');
    const who = LINES[b.line]?.who;
    const cast = b.pic === 'letter' ? [b.who[0]] : b.who;
    kit.setFigures(key === 'prologue' || !cast.length ? cast : ['audrey', ...cast.filter((x) => x !== 'audrey')], 'idle');
    if (b.pic === 'letter') {
      const child = b.who[0]; const req = REQUEST[child];
      letterEl = h(doc, 'div', 'letter frame', `<div class="lhead">Dear Audrey</div><div class="lpic">${req ? toySvg(req, 120, {}) : child === 'bella' ? '<span class="gearpic"></span>' : '<span class="windowpic"></span>'}</div><div class="lfrom">${CAST[child].name}</div>`);
      kit.el.append(letterEl);
    }
    if (who && who !== 'narrator') kit.setFigState(who, 'glad');
    else if (b.who.includes('tott') && (LINES[b.line].name === 'Tott')) kit.setFigState('tott', 'glad');
    else if (b.who.includes('ylva') && LINES[b.line].name === 'Ylva') kit.setFigState('ylva', 'idle');
    app.say(b.line);
    app.prepare(beats.slice(idx + 1, idx + 9).map((x) => x.line));
    if (b.word && !spoken.has(b.word)) { spoken.add(b.word); setTimeout(() => app.earn(b.word), 1800); }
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
