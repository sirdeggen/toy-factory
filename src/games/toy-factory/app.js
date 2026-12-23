// The app: session, speech, sound, the painted doors, the scene router and the one line on screen.
import { loadSession, saveSession, freshSession, newGame, nightOfStory, hasSave } from './save.js';
import { LINES } from './lines.js';
import { createSpeech } from './speech.js';
import { createSfx } from './sound/sfx.js';
import { createAmbient } from './sound/ambient.js';
import { h, wait } from './ui/dom.js';
import { goldFlower, defs } from './art/svg.js';
import { reducedMotion } from './art/bake.js';
import { earnWord, shouldPause, resumeTarget } from './story.js';
import { byId } from './puzzles.js';

export function createApp(root, { audio = null, onHome = () => {}, scenes, storage } = {}) {
  const doc = root.ownerDocument;
  const store = storage ?? (() => { try { return globalThis.localStorage; } catch { return null; } })();
  const app = { doc, root, audio, onHome: () => { app.speech.cancel(); onHome(); }, S: loadSession(store), screen: null, scene: null, busy: false, line: null, sink: null, sitting: { nights: 0, paused: false }, params: {} };
  app.sfx = createSfx(audio, () => app.S.set.sound);
  app.ambient = createAmbient(audio, () => app.S.set.sound);
  app.speech = createSpeech(audio, () => app.S.set.voice);

  const host = h(doc, 'div', 'app');
  const stage = h(doc, 'div', 'stage-host');
  stage.style.cssText = 'position:absolute;inset:0';
  const live = h(doc, 'div', 'sr', '', { 'aria-live': 'polite', role: 'status' });
  const doors = h(doc, 'div', 'doors');
  doors.innerHTML = `<div class="leaf l">${goldFlowerSvg()}</div><div class="leaf r">${goldFlowerSvg()}</div>`;
  host.insertAdjacentHTML('afterbegin', defs());
  host.append(stage, live, doors);
  root.replaceChildren(host);
  app.stage = stage;

  app.save = () => saveSession(app.S, store);
  app.reset = () => { app.S = newGame(app.S); app.save(); };
  app.toggle = (k) => { app.S.set[k] = !app.S.set[k]; if (k === 'voice' && !app.S.set.voice) app.speech.cancel(); if (k === 'sound') app.ambient.sync(); app.save(); };
  app.night = () => nightOfStory(app.S.story);

  // ---- the one line on screen
  app.sayText = (line, { speak = true } = {}) => {
    app.line = line;
    live.textContent = line ? `${line.name ? `${line.name}: ` : ''}${line.text}` : '';
    app.sink?.(line);
    if (line && speak) { app.ambient.duck(true); app.speech.speak(line.text, line.who).finally?.(() => app.ambient.duck(false)); }
  };
  app.say = (id, opts) => { const l = LINES[id]; if (!l) return null; app.sayText({ id, ...l }, opts); return l; };
  app.sayLater = (ids, gap = 700) => { // play lines one after another, each after the one before has been spoken
    let token = (app.sayToken = (app.sayToken || 0) + 1);
    (async () => {
      for (const id of ids) {
        if (token !== app.sayToken) return;
        const l = LINES[id]; if (!l) continue;
        app.line = { id, ...l }; app.sink?.(app.line); live.textContent = `${l.name ? `${l.name}: ` : ''}${l.text}`;
        if (app.S.set.voice) { app.ambient.duck(true); await Promise.race([app.speech.speak(l.text, l.who), wait(9000)]); app.ambient.duck(false); await wait(gap); } else await wait(Math.min(5200, 1400 + l.text.length * 55));
      }
    })();
  };
  app.readAgain = () => { if (app.line) app.sayText(app.line); };
  app.setSink = (fn) => { app.sink = fn; };
  /** Quietly get the next lines ready (at most 24). */
  app.prepare = (ids) => app.speech.prepare(ids.slice(0, 24).map((id) => LINES[id]).filter(Boolean).map((l) => ({ text: l.text, who: l.who })));
  app.hearLine = (id) => { app.sayToken = (app.sayToken || 0) + 1; return app.say(id); };

  // ---- word seals
  // The word is written down at once (a quick Next must never lose it); only the toast and the sound wait.
  app.earn = (word, delay = 0) => {
    if (!earnWord(app.S.story, word)) return false;
    app.save();
    setTimeout(() => {
      app.sfx.cue('seal');
      const t = h(doc, 'div', `seal-toast${app.scene?.el?.classList.contains('talkscene') && !app.scene.el.querySelector('.loadstrip') ? ' low' : ''}`, `<span>${word}</span>`);
      host.append(t); setTimeout(() => t.remove(), 3200);
    }, delay);
    return true;
  };

  // ---- position in the story (for Continue)
  app.setAt = (at) => { const st = app.S.story; st.at = { scene: at.scene, night: nightOfStory(st), beat: at.beat || 0, puzzle: at.puzzle || null, key: at.key || null }; app.save(); };
  app.finishNight = (night) => { app.sitting.nights += 1; };
  app.pauseDue = () => shouldPause(app.sitting);

  // ---- the painted doors
  async function doorsShut() { const fade = reducedMotion(); doors.classList.toggle('fade', fade); doors.classList.add('shut'); app.sfx.cue('door'); await wait(fade ? 190 : 350); }
  async function doorsOpen() { doors.classList.add('opening'); doors.classList.remove('shut'); await wait(reducedMotion() ? 190 : 350); doors.classList.remove('opening'); }

  app.go = async (name, params = {}, { door = true } = {}) => {
    if (app.busy) return false;
    app.busy = true;
    try {
      app.speech.cancel(); app.sayToken = (app.sayToken || 0) + 1;
      if (door && app.scene) await doorsShut();
      app.scene?.destroy?.(); app.scene = null; app.sink = null; stage.replaceChildren();
      const mod = scenes[name];
      if (!mod) throw new Error(`no scene ${name}`);
      app.params = params;
      app.scene = await mod(app, params); app.screen = name;
      stage.append(app.scene.el);
      app.scene.start?.();
      if (door && doors.classList.contains('shut')) { await wait(80); await doorsOpen(); }
    } finally { app.busy = false; }
    return true;
  };
  app.back = () => app.go(app.params.from || 'title');
  /** Go where the story says (see story.js): a { scene, puzzle|key|night|kind } object. */
  app.goDest = (d) => {
    switch (d.scene) {
      case 'line': case 'gear': return app.go(d.scene, { puzzle: d.puzzle });
      case 'talk': return app.go('talk', { key: d.key, beat: d.beat });
      default: return app.go(d.scene, d);
    }
  };
  /** Continue from the saved position. */
  app.resume = () => app.goDest(resumeTarget(app.S.story));

  // the wind bed and the spoken line stop while the page is hidden, and the bed returns only if it was playing
  let bedWas = false;
  const onVis = () => { if (doc.hidden) { bedWas = app.ambient.running; app.speech.cancel(); app.ambient.stop(); } else if (bedWas) { bedWas = false; app.ambient.sync(); } };
  doc.addEventListener('visibilitychange', onVis);

  app.doors = doors;
  app.destroy = () => { doc.removeEventListener('visibilitychange', onVis); app.scene?.destroy?.(); app.ambient.stop(); app.speech.destroy(); host.remove(); };
  app.hasSave = () => hasSave(app.S);
  app.fresh = () => { app.S = freshSession(); app.save(); };
  app.puzzle = (id) => byId(id);

  return app;
}

function goldFlowerSvg() {
  return `<svg viewBox="0 0 60 60" aria-hidden="true">${goldFlower(30, 30, 26)}</svg>`;
}
