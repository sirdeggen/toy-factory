import { hits } from '../../kit/touch.js';
import { bindPress, hushPointers } from '../../press.js';
import { PAINT_FILL, coinSvg, partSvg, toySvg, woodSvg } from './art.js';
import { HIRE_SAY, LINES } from './lines.js';
import {
  attachToy,
  applyHelper,
  benchCount,
  boxToy,
  buyUpgrade,
  closeShop,
  collectCoin,
  cutToy,
  freshHelpers,
  freshProgress,
  freshShop,
  freshUpgrades,
  gestureAction,
  helperAction,
  hire,
  openDay,
  paintToy,
  partFor,
  payFor,
  placeWood,
  restTick,
  setPrice,
  stepOf,
} from './logic.js';
import { loadSession, saveSession } from './save.js';
import { cue } from './sounds.js';
import { createSpeech } from './speech.js';
import { createStage } from './stage.js';
import { markup } from './view.js';

const REST_BEAT = 900;
const HELP_BEAT = 1200;

const SAY = {
  wood: LINES.wood,
  cut: LINES.cut,
  paint: LINES.paint,
  part: LINES.part,
  box: LINES.box,
  pay: LINES.pay,
  quiet: LINES.quiet,
  closed: LINES.gate,
};

/**
 * The toy factory. `dev` is a shortcut from the dev server
 * (`play`, `price`, `hire`, `grow`, `pay`, `ledger`, `rich`, `scene`).
 * Production always passes null.
 */
export function mountGame(root, { audio, onHome, dev = null, speech = null } = {}) {
  const voice = speech || createSpeech(audio);
  const host = globalThis.window || globalThis;
  const reduced = host.matchMedia?.('(prefers-reduced-motion: reduce)').matches ?? false;
  const session = loadSession();
  let progress = session.progress;
  let shop = session.shop;
  let ledger = session.ledger;
  let view = 'gate';
  let line = LINES.gate;
  let alive = true;
  let lastPointerAt = -Infinity;
  let ghost = null;
  let restTimer = 0;
  let helpTimer = 0;
  let motion = null;
  let pendingToss = null;
  const stage = createStage(root, { reduced });
  const timers = new Set();
  const pointers = new Map();

  voice.prepare([
    LINES.gate,
    LINES.open,
    LINES.order,
    LINES.wood,
    LINES.cut,
    LINES.paint,
    LINES.part,
    LINES.box,
    LINES.pay,
    LINES.paid,
    LINES.quiet,
    LINES.low,
    LINES.mid,
    LINES.high,
    LINES.close,
    LINES.grew,
    { text: HIRE_SAY.mia, who: 'mia' },
    { text: HIRE_SAY.daddy, who: 'daddy' },
    { text: HIRE_SAY.mommy, who: 'mommy' },
    { text: HIRE_SAY.luke, who: 'luke' },
  ]);

  function later(fn, ms) {
    const id = setTimeout(() => {
      timers.delete(id);
      if (!alive) return;
      fn();
    }, ms);
    timers.add(id);
    return id;
  }

  function clearLater(id) {
    if (!id) return;
    clearTimeout(id);
    timers.delete(id);
  }

  function persist() {
    saveSession({ progress, shop: shop?.open ? shop : null, ledger: shop?.open ? null : ledger });
  }

  function playCue(kind, index = 0) {
    cue(audio, kind, { index });
  }

  function remember(kind, extra = {}) {
    motion = reduced ? null : { kind, ...extra };
  }

  function benchIndex(phase) {
    const limit = benchCount(progress);
    for (let i = 0; i < limit; i += 1) {
      if (shop?.benches?.[i]?.phase === phase) return i;
    }
    return 0;
  }

  function hideGhost() {
    ghost?.remove();
    ghost = null;
  }

  function showGhost(event, act, color) {
    hideGhost();
    if (!globalThis.document?.createElement) return;
    const toy = shop?.benches?.find((bench) => bench.toy)?.toy || shop?.queue?.[0] || 'car';
    const fill = PAINT_FILL[color] || PAINT_FILL.ochre;
    ghost = document.createElement('div');
    ghost.className = 'tf-ghost';
    if (act === 'coin') ghost.innerHTML = coinSvg();
    else if (act === 'wood') ghost.innerHTML = woodSvg();
    else if (act === 'part') ghost.innerHTML = partSvg(partFor(toy));
    else if (act === 'paint') ghost.innerHTML = toySvg(toy, { fill, phase: 'part' });
    else ghost.innerHTML = toySvg(toy, { fill: color ? fill : PAINT_FILL.wood, phase: 'box' });
    ghost.style.left = `${event.clientX || 0}px`;
    ghost.style.top = `${event.clientY || 0}px`;
    root.appendChild(ghost);
  }

  function overZone(x, y, act) {
    const selector = act === 'coin'
      ? '.tf-box'
      : act === 'box'
        ? '.tf-gift'
        : '.tf-benches';
    const el = root.querySelector?.(selector);
    const box = el?.getBoundingClientRect?.();
    if (!box) return false;
    return hits(box, x, y);
  }

  function draw() {
    if (!alive) return;
    pointers.clear();
    hideGhost();
    root.innerHTML = markup({
      view,
      progress,
      shop: shop || freshShop(),
      line,
      ledger,
      motion: view === 'shop' ? motion : null,
    });
    bind();
    schedule();
    stage.sync(view === 'shop' ? motion : null);
    if (pendingToss?.from && pendingToss?.to) stage.tossCoin(pendingToss.from, pendingToss.to);
    pendingToss = null;
  }

  function clearBeat(id) {
    clearLater(id);
    return 0;
  }

  function schedule() {
    if (!alive) return;
    const resting = Boolean(shop?.open && !shop.order);
    if (!resting) restTimer = clearBeat(restTimer);
    else if (!restTimer) {
      restTimer = later(() => {
        restTimer = 0;
        if (!alive || !shop?.open) return;
        const before = shop.order;
        shop = restTick(progress, shop);
        if (shop.order && !before) {
          line = LINES.order;
          if (view === 'shop') voice.speak(line);
        }
        persist();
        if (view === 'shop') draw();
        else schedule();
      }, reduced ? 360 : REST_BEAT);
    }

    helpTimer = clearBeat(helpTimer);
    if (view === 'shop' && shop?.open && helperAction(progress, shop)) {
      helpTimer = later(() => {
        helpTimer = 0;
        runHelper();
      }, reduced ? 160 : HELP_BEAT);
    }
  }

  function runHelper() {
    if (!alive || view !== 'shop') return;
    const action = helperAction(progress, shop);
    if (!action) return;
    const boxed = action === 'box' ? shop.benches?.[benchIndex('box')] : null;
    const boxedAt = action === 'box' ? benchIndex('box') : 0;
    const out = applyHelper(progress, shop);
    if (out.result === 'waiting') return;
    shop = out.shop;
    line = SAY[stepOf(shop, progress)] || LINES.quiet;
    if (action === 'cut') {
      playCue('saw');
      const index = benchIndex('paint');
      const bench = shop.benches?.[index];
      remember('saw', { index, toy: bench?.toy, color: bench?.color });
    } else if (action === 'paint') {
      playCue('paint');
      const index = benchIndex('part');
      const bench = shop.benches?.[index];
      remember('paint', { index, toy: bench?.toy, color: bench?.color });
    } else if (action === 'part') {
      playCue('fit');
      const index = benchIndex('box');
      const bench = shop.benches?.[index];
      remember('fit', { index, toy: bench?.toy, color: bench?.color });
    } else if (action === 'box') {
      playCue('box');
      if (boxed?.toy) remember('drop', { index: boxedAt, toy: boxed.toy, color: boxed.color });
      else motion = null;
    }
    persist();
    draw();
  }

  function nudge(act) {
    const button = root.querySelector(`[data-act="${act}"]`);
    button?.classList.add('is-soft');
    later(() => button?.isConnected && button.classList.remove('is-soft'), 280);
  }

  function noteStep() {
    const step = stepOf(shop, progress);
    line = SAY[step] || LINES.quiet;
  }

  function doAct(act, index, color) {
    if (!alive || view !== 'shop' || !shop?.open || !act) return;
    const at = Number.isInteger(index) && index >= 0 ? index : null;
    if (act === 'wood') {
      const out = placeWood(shop, progress);
      if (out.result !== 'ok') {
        nudge(act);
        line = LINES.wait;
        return;
      }
      shop = out.shop;
      const index = benchIndex('cut');
      const bench = shop.benches?.[index];
      remember('ride', { index, toy: bench?.toy });
      playCue('wood');
      noteStep();
    } else if (act === 'cut') {
      const out = cutToy(shop, progress, at);
      if (out.result !== 'ok') {
        nudge(act);
        line = LINES.wait;
        return;
      }
      shop = out.shop;
      const index = at == null ? benchIndex('paint') : at;
      const bench = shop.benches?.[index];
      remember('saw', { index, toy: bench?.toy, color: bench?.color });
      playCue('saw');
      noteStep();
    } else if (act === 'paint') {
      const out = paintToy(shop, progress, color, at);
      if (out.result !== 'ok') {
        nudge(act);
        line = LINES.wait;
        return;
      }
      shop = out.shop;
      const index = at == null ? benchIndex('part') : at;
      const bench = shop.benches?.[index];
      remember('paint', { index, toy: bench?.toy, color: bench?.color });
      playCue('paint');
      noteStep();
    } else if (act === 'part') {
      const out = attachToy(shop, progress, at);
      if (out.result !== 'ok') {
        nudge(act);
        line = LINES.wait;
        return;
      }
      shop = out.shop;
      const index = at == null ? benchIndex('box') : at;
      const bench = shop.benches?.[index];
      remember('fit', { index, toy: bench?.toy, color: bench?.color });
      playCue('fit');
      noteStep();
    } else if (act === 'box') {
      const focus = at == null ? benchIndex('box') : at;
      const bench = shop.benches?.[focus];
      const out = boxToy(shop, progress, at);
      if (out.result !== 'ok') {
        nudge(act);
        return;
      }
      remember('drop', { index: focus, toy: out.toy, color: bench?.color });
      shop = out.shop;
      playCue('box');
      noteStep();
    } else if (act === 'bench') {
      const bench = shop.benches?.[index];
      if (!bench?.toy || bench.phase === 'paint') return;
      const next = bench.phase === 'cut' ? 'cut' : bench.phase === 'part' ? 'part' : bench.phase === 'box' ? 'box' : '';
      if (!next) return;
      doAct(next, index, color);
      return;
    } else if (act === 'coin') {
      const from = root.querySelector?.('.tf-coin')?.getBoundingClientRect?.();
      const to = root.querySelector?.('.tf-box')?.getBoundingClientRect?.();
      const out = collectCoin(progress, shop);
      if (out.result === 'waiting') {
        line = LINES.wait;
        return;
      }
      progress = out.progress;
      shop = out.shop;
      motion = null;
      if (out.result === 'paid') {
        audio.chime?.();
        line = LINES.paid;
      } else {
        playCue('coin', shop.taken);
        line = LINES.pay;
      }
      if (from && to) pendingToss = { from, to };
    } else {
      return;
    }
    persist();
    draw();
  }

  function openFromGate() {
    if (ledger) {
      view = 'ledger';
      line = LINES.close;
      voice.speak(line);
      draw();
      return;
    }
    if (!shop?.open) shop = openDay(progress);
    view = 'shop';
    line = shop.order ? LINES.order : LINES.open;
    voice.speak(line);
    audio.ready?.();
    persist();
    draw();
  }

  function openAgain() {
    ledger = null;
    shop = openDay(progress);
    view = 'shop';
    line = LINES.order;
    voice.speak(line);
    audio.ready?.();
    persist();
    draw();
  }

  function doClose() {
    const closed = closeShop(progress, shop || freshShop());
    progress = closed.progress;
    shop = closed.shop;
    ledger = closed.ledger;
    view = 'ledger';
    line = LINES.close;
    voice.speak(line);
    audio.chime?.();
    persist();
    draw();
  }

  function openPanel(next) {
    if (view === 'gate' || view === 'ledger') return;
    view = view === next ? 'shop' : next;
    motion = null;
    hushPointers(500);
    draw();
  }

  function onPrice(price) {
    const before = progress.price;
    progress = setPrice(progress, price);
    if (progress.price === before) return;
    line = progress.price === 1 ? LINES.low : progress.price === 3 ? LINES.high : LINES.mid;
    voice.speak(line);
    playCue('coin', progress.price);
    persist();
    draw();
  }

  function onBuy(id) {
    const out = buyUpgrade(progress, id);
    progress = out.progress;
    if (out.result === 'bought') {
      audio.golden?.();
      const said = {
        window: LINES.window,
        bench: LINES.bench,
        shelf: LINES.shelf,
        recipes: LINES.recipes,
        work: LINES.work,
      };
      line = said[id] || LINES.grew;
      voice.speak(line);
    } else if (out.result === 'waiting') {
      line = LINES.later;
    }
    persist();
    draw();
  }

  function onHire(id) {
    const out = hire(progress, id);
    progress = out.progress;
    if (out.result === 'hired') {
      audio.golden?.();
      line = HIRE_SAY[id] || LINES.grew;
      voice.speak(line, id);
    } else if (out.result === 'waiting') {
      line = LINES.later;
    }
    persist();
    draw();
  }

  function onDown(event) {
    if (event.cancelable) event.preventDefault();
    event.stopPropagation();
    lastPointerAt = performance.now();
    audio.unlockFromGesture();
    const act = event.currentTarget?.dataset?.act;
    if (!act || event.pointerId == null) return;
    pointers.set(event.pointerId, {
      act,
      index: Number(event.currentTarget.dataset.index ?? -1),
      color: event.currentTarget.dataset.color || '',
      x: event.clientX || 0,
      y: event.clientY || 0,
    });
    event.currentTarget.setPointerCapture?.(event.pointerId);
    showGhost(event, act, event.currentTarget.dataset.color);
  }

  function onClick(event) {
    if (event.cancelable) event.preventDefault();
    event.stopPropagation();
    if (performance.now() - lastPointerAt < 700) return;
    const index = Number(event.currentTarget?.dataset?.index ?? -1);
    doAct(event.currentTarget?.dataset?.act, index, event.currentTarget?.dataset?.color || '');
  }

  function onMove(event) {
    const start = pointers.get(event.pointerId);
    if (!start || !ghost) return;
    ghost.style.left = `${event.clientX || 0}px`;
    ghost.style.top = `${event.clientY || 0}px`;
  }

  function finishPointer(event, cancelled) {
    const start = pointers.get(event.pointerId);
    if (!start) return;
    pointers.delete(event.pointerId);
    hideGhost();
    const moved = Math.hypot((event.clientX || 0) - start.x, (event.clientY || 0) - start.y);
    const action = gestureAction({
      moved,
      over: overZone(event.clientX || 0, event.clientY || 0, start.act),
      cancelled,
    });
    if (action === 'use') doAct(start.act, start.index, start.color);
  }

  function onUp(event) {
    finishPointer(event, false);
  }

  function onCancel(event) {
    finishPointer(event, true);
  }

  function bind() {
    const press = (selector, fn) => {
      const button = root.querySelector(selector);
      if (!button) return;
      bindPress(button, (event) => {
        audio.unlockFromGesture();
        fn(event);
      });
    };
    press('.home-btn', () => {
      voice.cancel();
      onHome?.();
    });
    press('.tf-play', () => openFromGate());
    press('.tf-open', () => openAgain());
    press('.tf-close', () => doClose());
    press('.tf-speak', () => {
      voice.cancel();
      voice.speak(line);
    });
    for (const button of root.querySelectorAll('.tf-tool')) {
      bindPress(button, () => {
        audio.unlockFromGesture();
        openPanel(button.dataset.panel);
      });
    }
    for (const button of root.querySelectorAll('.tf-choice')) {
      bindPress(button, () => {
        audio.unlockFromGesture();
        onPrice(button.dataset.price);
      });
    }
    for (const button of root.querySelectorAll('.tf-buy')) {
      bindPress(button, () => {
        audio.unlockFromGesture();
        if (button.dataset.upgrade) onBuy(button.dataset.upgrade);
        else if (button.dataset.hire) onHire(button.dataset.hire);
      });
    }
    const hands = [
      ...root.querySelectorAll('.tf-bit'),
      ...root.querySelectorAll('.tf-workbench'),
    ];
    for (const button of hands) {
      button.addEventListener('pointerdown', onDown);
      button.addEventListener('click', onClick);
    }
  }

  function ensureOpen() {
    if (!shop?.open) shop = openDay(progress);
  }

  function applyDev(name) {
    if (!name) return;
    if (name === 'rich') {
      ensureOpen();
      progress = { ...progress, coins: Math.max(progress.coins, 40) };
      view = 'grow';
      line = LINES.grew;
      return;
    }
    if (name === 'scene') {
      progress = {
        ...freshProgress(),
        coins: 12,
        price: 2,
        upgrades: { ...freshUpgrades(), window: true, bench: true, shelf: true, recipes: true, work: true },
        helpers: freshHelpers(),
      };
      shop = openDay(progress, 2);
      const first = shop.queue[0];
      shop = {
        ...shop,
        queue: shop.queue.slice(1),
        benches: [
          { toy: first, phase: 'paint', color: null },
          { toy: null, phase: null, color: null },
        ],
      };
      ledger = null;
      view = 'shop';
      line = LINES.paint;
      return;
    }
    if (name === 'ledger') {
      progress = {
        ...freshProgress(),
        coins: 9,
        spent: 6,
        days: 1,
        upgrades: { ...freshUpgrades(), window: true },
        sold: { car: 2, boat: 1, duck: 0, blocks: 0, doll: 0, top: 0 },
      };
      shop = freshShop();
      ledger = { sold: { car: 2, boat: 1, duck: 0, blocks: 0, doll: 0, top: 0 }, earned: 8, spent: 6, box: 9 };
      view = 'ledger';
      line = LINES.close;
      return;
    }
    if (name === 'pay') {
      ensureOpen();
      shop = {
        ...shop,
        queue: [],
        benches: [
          { toy: null, phase: null, color: null },
          { toy: null, phase: null, color: null },
        ],
        boxed: { ...shop.order.counts },
        due: payFor(progress.price, shop.order),
        taken: 0,
      };
      view = 'shop';
      line = LINES.pay;
      return;
    }
    if (name === 'price' || name === 'hire' || name === 'grow') {
      ensureOpen();
      view = name;
      return;
    }
    if (name === 'play') {
      if (!shop?.open || !shop.order) shop = openDay(progress);
      ledger = null;
      view = 'shop';
      line = LINES.order;
    }
  }

  host.addEventListener?.('pointermove', onMove);
  host.addEventListener?.('pointerup', onUp);
  host.addEventListener?.('pointercancel', onCancel);
  applyDev(dev);
  if (dev) persist();
  draw();

  return {
    destroy() {
      if (!alive) return;
      alive = false;
      stage.destroy();
      voice.destroy();
      for (const id of timers) clearTimeout(id);
      timers.clear();
      pointers.clear();
      hideGhost();
      host.removeEventListener?.('pointermove', onMove);
      host.removeEventListener?.('pointerup', onUp);
      host.removeEventListener?.('pointercancel', onCancel);
      if (typeof root.replaceChildren === 'function') root.replaceChildren();
      else root.innerHTML = '';
    },
  };
}
