// Moves the belt, the saw, and the loose parts. The picture is transforms only.
// Matter does the fitting. A coin tossed into the till is a short ballistic arc.

import { loop, tween, ease } from '../../kit/motion.js';
import { createWorkshop, WORLD } from './workshop.js';
import { PAINT_FILL, coinSvg, partSvg, rollerSvg, toySvg, woodSvg } from './art.js';
import { partFor } from './logic.js';

const REST_MS = 1500;

function docOf(root) {
  return root?.ownerDocument || globalThis.document || null;
}

function rectOf(el) {
  const box = el?.getBoundingClientRect?.();
  return {
    w: box?.width || 0,
    h: box?.height || 0,
  };
}

/**
 * The moving layer on top of the workshop picture.
 * `sync` starts a motion and stops the one before it.
 * `destroy` from the game's destroy.
 */
export function createStage(root, { reduced = false } = {}) {
  let stopLoop = () => {};
  let workshop = null;
  let elapsed = 0;
  const flights = [];

  function shutdown() {
    stopLoop();
    stopLoop = () => {};
    elapsed = 0;
    try {
      workshop?.destroy();
    } catch {
      // The floor can already be gone.
    }
    workshop = null;
    for (const flight of flights) {
      try {
        flight.stop?.();
        flight.el?.remove?.();
      } catch {
        // A tossed coin may already have landed.
      }
    }
    flights.length = 0;
  }

  function scene() {
    return root.querySelector?.('.tf-scene') || null;
  }

  function settle() {
    const live = scene();
    if (live && !live.classList.contains('is-settled')) live.classList.add('is-settled');
    const host = live?.querySelector?.('.tf-pieces');
    if (host) host.textContent = '';
    const blade = live?.querySelector?.('.tf-saw-blade');
    if (blade?.style) blade.style.transform = '';
    shutdown();
  }

  // The world is a short wide strip. Drawn 1:1, a billet would be a sliver.
// Pieces are drawn larger than their bodies and centered on the real pose.
const VISUAL = 1.65;

function addPiece(host, id, w, h, svg) {
    const doc = docOf(root);
    if (!doc?.createElement) return null;
    const el = doc.createElement('div');
    el.className = 'tf-piece';
    el.dataset.w = String(w);
    el.dataset.h = String(h);
    el.innerHTML = svg;
    host.appendChild(el);
    return { id, el, w, h };
  }

  function paint(pieces, stageEl) {
    const { w, h } = rectOf(stageEl);
    const width = w || WORLD.w;
    const height = h || WORLD.h;
    for (const piece of pieces) {
      if (!piece?.el) continue;
      const pose = workshop.pose(piece.id);
      const px = (pose.x / WORLD.w) * width;
      const py = (pose.y / WORLD.h) * height + (piece.id === 'roller' ? 68 : 0);
      const pieceW = (piece.w / WORLD.w) * width * VISUAL;
      const pieceH = (piece.h / WORLD.h) * height * VISUAL;
      piece.el.style.width = `${pieceW}px`;
      piece.el.style.height = `${pieceH}px`;
      piece.el.style.transform = `translate3d(${px - pieceW / 2}px, ${py - pieceH / 2}px, 0) rotate(${pose.angle}rad)`;
    }
  }

  function finished(kind) {
    if (elapsed > REST_MS) return true;
    if (kind === 'ride') return workshop.blankReady();
    if (kind === 'saw') return elapsed > 720 && workshop.sawSpeed() < 0.012;
    if (kind === 'paint') {
      const roller = workshop.pose('roller');
      const toy = workshop.pose('toy');
      return roller.x > toy.x + 48 || elapsed > 1100;
    }
    if (kind === 'fit') return workshop.seated() && workshop.gap() < 10 && elapsed > 280;
    if (kind === 'drop') {
      const drop = workshop.pose('drop');
      return elapsed > 500 && Math.abs(drop.vy) < 0.08 && drop.y > 180;
    }
    return elapsed > 900;
  }

  /**
   * Start the motion named on the scene, or stop if there is nothing to move.
   * `motion` is `{ kind, toy, color }` or null.
   */
  function sync(motion) {
    shutdown();
    const live = scene();
    if (!live || reduced || !motion?.kind) return;
    const host = live.querySelector('.tf-pieces');
    const stageEl = live.querySelector('.tf-stage');
    if (!host || !stageEl) return;

    try {
      workshop = createWorkshop();
      const pieces = [];
      const toy = motion.toy || 'car';
      const fill = PAINT_FILL[motion.color] || PAINT_FILL.wood;

      if (motion.kind === 'ride') {
        workshop.spawnBlank();
        pieces.push(addPiece(host, 'blank', 92, 36, woodSvg()));
      } else if (motion.kind === 'saw') {
        workshop.spawnSaw();
        workshop.nudgeSaw();
      } else if (motion.kind === 'paint') {
        workshop.spawnToy(toy);
        workshop.spawnRoller();
        pieces.push(addPiece(host, 'roller', 36, 36, rollerSvg(fill)));
      } else if (motion.kind === 'fit') {
        workshop.spawnToy(toy);
        workshop.spawnPart(toy);
        pieces.push(addPiece(host, 'part', 58, 24, partSvg(partFor(toy))));
      } else if (motion.kind === 'drop') {
        workshop.spawnDrop();
        pieces.push(addPiece(host, 'drop', 62, 32, toySvg(toy, { fill, phase: 'box' })));
      } else {
        shutdown();
        return;
      }

      elapsed = 0;
      stopLoop = loop((dt) => {
        if (!workshop) return;
        elapsed += dt;
        try {
          workshop.step(dt);
          if (motion.kind === 'fit') workshop.trySeat();
          paint(pieces, stageEl);
          if (motion.kind === 'saw') {
            const blade = scene()?.querySelector?.('.tf-saw-blade');
            if (blade?.style) blade.style.transform = `rotate(${workshop.sawAngle()}rad)`;
          }
          if (finished(motion.kind)) settle();
        } catch {
          settle();
        }
      });
    } catch {
      settle();
    }
  }

  /**
   * A coin from a button into the till. `from` and `to` are client rects.
   * The arc is ballistic: it leaves the hand and lands in the box.
   */
  function tossCoin(from, to) {
    if (reduced || !from || !to) return;
    const doc = docOf(root);
    if (!doc?.createElement) return;
    const el = doc.createElement('div');
    el.className = 'tf-toss';
    el.innerHTML = coinSvg();
    root.appendChild?.(el);
    const x0 = from.left + (from.width || 0) / 2;
    const y0 = from.top + (from.height || 0) / 2;
    const x1 = to.left + Math.min(28, (to.width || 40) * 0.35);
    const y1 = to.top + (to.height || 40) * 0.45;
    // t goes 0 to 1. g is chosen so the coin humps a little above the straight line.
    const g = 280;
    const vy = (y1 - y0) - 0.5 * g;
    const flight = { el, stop: () => {} };
    const run = tween({
      duration: 460,
      ease: ease.linear,
      onUpdate(t) {
        const x = x0 + (x1 - x0) * t;
        const y = y0 + vy * t + 0.5 * g * t * t;
        if (el.style) el.style.transform = `translate3d(${x}px, ${y}px, 0) translate(-50%, -50%)`;
      },
    });
    flight.stop = () => run.stop();
    flights.push(flight);
    run.done.then(() => {
      el.remove?.();
      const index = flights.indexOf(flight);
      if (index >= 0) flights.splice(index, 1);
    });
  }

  return {
    sync,
    tossCoin,
    destroy: shutdown,
  };
}
