// The factory floor as a small rigid-body world.
// A blank falls onto the belt, the belt carries it, the saw swings on a pin,
// and a loose part seats in its socket. Nothing here is a win or a loss.

import Matter from 'matter-js';
import { createWorld } from '../../kit/physics.js';
import { SLOP } from '../../kit/touch.js';

const { Body, Constraint, Composite, Sleeping } = Matter;

/** Stage size in pixels. The picture maps this box onto the belt. */
export const WORLD = Object.freeze({ w: 640, h: 240 });

/** How close a part must be, before the extra finger slop, to count as seated. */
export const FIT = 46;

const PLATFORM_Y = 196;
const PLATFORM_H = 28;
const BELT_END = 468;
/** Pixels per frame at 60fps. Matter stores velocity as a step displacement. */
const BELT_SPEED = 6.2;

/** Where the loose piece belongs, relative to the toy's center. */
export const SOCKETS = Object.freeze({
  car: { x: 0, y: 18 },
  boat: { x: 6, y: -16 },
  duck: { x: 0, y: 20 },
  blocks: { x: 0, y: -16 },
  doll: { x: 0, y: 2 },
  top: { x: 18, y: -6 },
});

export function socketOf(toy) {
  return SOCKETS[toy] || SOCKETS.car;
}

export function gapBetween(part, toy, socket) {
  const sx = toy.x + socket.x;
  const sy = toy.y + socket.y;
  return Math.hypot((part?.x || 0) - sx, (part?.y || 0) - sy);
}

/** A near miss still seats. `slop` is the extra forgiveness around the socket. */
export function withinFit(part, toy, socket, slop = SLOP) {
  const pad = Number.isFinite(slop) ? slop : SLOP;
  return gapBetween(part, toy, socket) <= FIT + pad;
}

function wake(body) {
  if (!body) return;
  try {
    Sleeping.set(body, false);
  } catch {
    body.isSleeping = false;
  }
}

/**
 * One workshop. Call `step` from the game's frame loop.
 * `destroy` when the picture is rebuilt.
 */
export function createWorkshop() {
  const world = createWorld({
    width: WORLD.w,
    height: WORLD.h,
    gravity: 1,
    floor: false,
  });
  // The belt stops short of the crate, so a finished toy can fall in.
  world.addWall(270, PLATFORM_Y, 500, PLATFORM_H);
  world.addWall(636, 176, 16, 120);
  world.addWall(592, 226, 96, 16);
  world.addWall(-16, WORLD.h / 2, 32, WORLD.h);
  world.addWall(WORLD.w + 16, WORLD.h / 2, 32, WORLD.h);

  const things = new Map();
  let belt = false;
  let saw = null;
  let sawPivot = null;
  let sawPush = 0;

  function track(id, body, extra = {}) {
    const item = { id, body, ...extra };
    things.set(id, item);
    return item;
  }

  function poseOf(id) {
    const item = things.get(id);
    if (!item) return { x: 0, y: 0, angle: 0, vx: 0, vy: 0 };
    const place = world.place(item.body);
    return {
      ...place,
      vx: item.body.velocity?.x || 0,
      vy: item.body.velocity?.y || 0,
    };
  }

  function toyItem() {
    return things.get('toy') || null;
  }

  return {
    world,
    pose: poseOf,
    has(id) {
      return things.has(id);
    },
    /** A billet above the left of the belt. It falls, then the belt carries it. */
    spawnBlank() {
      const body = world.addBlock(84, 118, 92, 36, {
        density: 0.004,
        friction: 0.82,
        frictionAir: 0.02,
        restitution: 0.02,
        label: 'blank',
      });
      track('blank', body);
      belt = true;
      return body;
    },
    /**
     * The toy on the bench. Pinned so a falling part does not shove it away.
     * `at` overrides the bench position.
     */
    spawnToy(toy, at = {}) {
      const x = Number.isFinite(at.x) ? at.x : 500;
      const y = Number.isFinite(at.y) ? at.y : PLATFORM_Y - PLATFORM_H / 2 - 28;
      const body = world.addBlock(x, y, 108, 48, {
        density: 0.004,
        friction: 0.9,
        restitution: 0.02,
        label: 'toy',
        isStatic: true,
      });
      track('toy', body, { toy: toy || 'car' });
      return body;
    },
    /** A loose piece above the socket, ready to drop into it. */
    spawnPart(toy) {
      const host = toyItem();
      const socket = socketOf(host?.toy || toy);
      const origin = host ? world.place(host.body) : { x: 500, y: 140 };
      const body = world.addBlock(origin.x + socket.x, origin.y + socket.y - 86, 58, 24, {
        density: 0.0022,
        friction: 0.4,
        frictionAir: 0.015,
        restitution: 0.05,
        label: 'part',
        collisionFilter: { group: -2 },
      });
      if (host) {
        host.body.collisionFilter.group = -2;
      }
      track('part', body, { toy: host?.toy || toy || 'car', seated: false });
      return body;
    },
    /** A hinged saw. It hangs, and a nudge swings it with its own weight. */
    spawnSaw() {
      sawPivot = world.addWall(500, 36, 20, 16);
      saw = world.addBlock(500, 96, 20, 108, {
        density: 0.006,
        frictionAir: 0.06,
        restitution: 0.02,
        label: 'saw',
        collisionFilter: { mask: 0 },
      });
      const pin = Constraint.create({
        bodyA: sawPivot,
        bodyB: saw,
        pointA: { x: 0, y: 0 },
        pointB: { x: 0, y: -50 },
        stiffness: 0.9,
        damping: 0.45,
        length: 4,
      });
      Composite.add(world.world, pin);
      track('saw', saw);
      return saw;
    },
    nudgeSaw() {
      if (!saw) this.spawnSaw();
      wake(saw);
      sawPush = 10;
    },
    sawAngle() {
      return saw?.angle || 0;
    },
    sawSpeed() {
      return Math.abs(saw?.angularVelocity || 0);
    },
    /** A finished toy shoved off the belt into the crate. */
    spawnDrop() {
      const body = world.addBlock(588, 64, 62, 32, {
        density: 0.0032,
        friction: 0.7,
        restitution: 0.08,
        label: 'drop',
      });
      track('drop', body);
      return body;
    },
    /** A paint roller on the toy's top face, with a push along the bench. */
    spawnRoller() {
      const host = toyItem();
      const origin = host ? world.place(host.body) : { x: 430, y: 140 };
      const body = world.addBall(origin.x - 54, origin.y - 34, 16, {
        density: 0.0016,
        friction: 0.35,
        restitution: 0.02,
        label: 'roller',
      });
      wake(body);
      Body.setVelocity(body, { x: 5.5, y: 0.2 });
      Body.setAngularVelocity(body, 0.08);
      track('roller', body);
      return body;
    },
    /** Two walls and a floor, a little till the coins can stack in. */
    openTill() {
      // Narrow on purpose, so the coins stack instead of sitting in a row.
      world.addWall(298, 102, 12, 116);
      world.addWall(344, 102, 12, 116);
      world.addWall(321, 156, 40, 12);
    },
    spawnCoin(index = 0) {
      const body = world.addBall(316, 28 + index * 8, 14, {
        density: 0.003,
        friction: 0.55,
        restitution: 0.06,
        label: 'coin',
      });
      const id = `coin-${index}`;
      track(id, body);
      return id;
    },
    hold(id, x, y) {
      const item = things.get(id);
      if (!item) return;
      item.held = true;
      wake(item.body);
      Body.setStatic(item.body, true);
      Body.setPosition(item.body, { x, y });
      Body.setVelocity(item.body, { x: 0, y: 0 });
      Body.setAngularVelocity(item.body, 0);
    },
    release(id, vx = 0, vy = 0) {
      const item = things.get(id);
      if (!item) return;
      item.held = false;
      Body.setStatic(item.body, false);
      wake(item.body);
      Body.setVelocity(item.body, { x: vx, y: vy });
    },
    /**
     * Pin the loose part into its socket when it is close enough.
     * Returns true the moment it seats.
     */
    trySeat() {
      const part = things.get('part');
      const toy = toyItem();
      if (!part || !toy || part.seated) return false;
      const socket = socketOf(toy.toy);
      const gap = gapBetween(world.place(part.body), world.place(toy.body), socket);
      if (gap > FIT + SLOP) return false;
      if (part.held) {
        part.held = false;
        Body.setStatic(part.body, false);
        wake(part.body);
      }
      const link = Constraint.create({
        bodyA: toy.body,
        bodyB: part.body,
        pointA: { x: socket.x, y: socket.y },
        pointB: { x: 0, y: 0 },
        stiffness: 0.42,
        damping: 0.22,
        length: 0,
      });
      Composite.add(world.world, link);
      part.seated = true;
      return true;
    },
    seated() {
      return Boolean(things.get('part')?.seated);
    },
    gap() {
      const part = things.get('part');
      const toy = toyItem();
      if (!part || !toy) return Infinity;
      return gapBetween(world.place(part.body), world.place(toy.body), socketOf(toy.toy));
    },
    /** The blank has been carried onto the bench and is no longer skating. */
    blankReady() {
      const item = things.get('blank');
      if (!item) return false;
      const { x, vx, y } = poseOf('blank');
      const platformTop = PLATFORM_Y - PLATFORM_H / 2;
      const landed = y > platformTop - 40;
      return landed && x >= BELT_END && Math.abs(vx) < 0.45;
    },
    step(ms) {
      if (saw && sawPush > 0) {
        sawPush -= 1;
        wake(saw);
        Body.applyForce(saw, { x: saw.position.x + 6, y: saw.position.y + 46 }, { x: 0.022, y: 0 });
      }
      if (belt) {
        const item = things.get('blank');
        if (item && !item.held) {
          const { x, y } = item.body.position;
          const platformTop = PLATFORM_Y - PLATFORM_H / 2;
          const landed = y >= platformTop - 42;
          if (landed && x < BELT_END) {
            wake(item.body);
            // Guides on the belt keep the billet flat. The drop onto the belt is free.
            Body.setAngle(item.body, 0);
            Body.setAngularVelocity(item.body, 0);
            Body.setVelocity(item.body, { x: BELT_SPEED, y: item.body.velocity.y });
          } else if (landed && x >= BELT_END) {
            wake(item.body);
            Body.setVelocity(item.body, { x: item.body.velocity.x * 0.84, y: item.body.velocity.y });
            if (Math.abs(item.body.velocity.x) < 0.35) belt = false;
          }
        }
      }
      return world.step(ms);
    },
    destroy() {
      things.clear();
      saw = null;
      sawPivot = null;
      world.destroy();
    },
  };
}
