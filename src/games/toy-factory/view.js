import { CAST } from '../../cast.js';
import { VOICE_CREDIT } from '../../sound.js';
import {
  CLOSE,
  GROW,
  HIRE,
  HOME,
  OPEN,
  PRICE,
  SPEAKER,
  PAINT_FILL,
  checkSvg,
  coinSvg,
  gateArt,
  giftSvg,
  neighborSvg,
  partSvg,
  personSvg,
  sawBladeSvg,
  sceneSvg,
  stepSvg,
  toySvg,
  upgradeSvg,
  woodSvg,
} from './art.js';
import { LINES } from './lines.js';
import {
  HELPERS,
  PAINTS,
  TOYS,
  UPGRADES,
  benchCount,
  benchSlots,
  boxReady,
  cardSlots,
  freeBench,
  neighborMarks,
  partFor,
  stepOf,
  toysOpen,
} from './logic.js';

const TOY_NAME = {
  car: 'Car',
  boat: 'Boat',
  duck: 'Duck',
  blocks: 'Blocks',
  doll: 'Doll',
  top: 'Top',
};
const PART_NAME = {
  wheels: 'Wheels',
  sail: 'Sail',
  string: 'String',
  arms: 'Arms',
  stack: 'Stack',
};
const UPGRADE_NAME = {
  window: 'Window',
  bench: 'Bench',
  shelf: 'Shelf',
  recipes: 'Toys',
  work: 'Work',
};
const STEP_NAME = { cut: 'Cut', paint: 'Paint', part: 'Parts', box: 'Box' };
const PAINT_NAME = { ochre: 'Ochre', sky: 'Sky', sage: 'Sage', clay: 'Clay' };
const BEFORE = { saw: 'cut', paint: 'paint', fit: 'part' };

function coins(count) {
  return Array.from({ length: Math.max(0, count) }, () => coinSvg()).join('');
}

function cashBox(amount) {
  const fill = Math.max(8, Math.min(100, 12 + amount * 4));
  return `
    <div class="tf-box" aria-label="${amount} coins">
      <span class="tf-box-wood"><span class="tf-box-fill" style="height:${fill}%"></span></span>
      <span class="tf-box-count">${amount}</span>
    </div>
  `;
}

function orderCard(shop) {
  if (!shop?.order) {
    return `<div class="tf-card" aria-hidden="true"><span class="tf-card-empty"></span></div>`;
  }
  const slots = cardSlots(shop.order, shop.boxed).map((slot) => (
    `<span class="tf-slot${slot.on ? ' is-in' : ''}">${toySvg(slot.toy, { fill: slot.on ? PAINT_FILL.ochre : PAINT_FILL.wood, phase: 'box' })}</span>`
  ));
  return `<div class="tf-card" aria-label="Order">${slots.join('')}</div>`;
}

function firstPhase(shop, progress, phase) {
  return benchSlots(shop, progress).find((bench) => bench.phase === phase) || null;
}

function woodBit() {
  return `
    <button class="tf-bit" type="button" data-act="wood" data-have="0" aria-label="Wood">
      ${woodSvg()}
      <span class="tf-bit-name">Wood</span>
    </button>
  `;
}

function cutBit() {
  return `
    <button class="tf-bit" type="button" data-act="cut" aria-label="Shape the wood">
      ${sawBladeSvg()}
      <span class="tf-bit-name">Cut</span>
    </button>
  `;
}

function paintBits() {
  const chips = PAINTS.map((id) => `
    <button class="tf-bit tf-chip" type="button" data-act="paint" data-color="${id}" aria-label="${PAINT_NAME[id]}">
      <span class="tf-pot is-${id}"><span class="tf-pot-shine"></span></span>
    </button>
  `).join('');
  return `<div class="tf-paints">${chips}</div>`;
}

function partBit(toy) {
  const kind = partFor(toy);
  return `
    <button class="tf-bit" type="button" data-act="part" aria-label="${PART_NAME[kind]}">
      ${partSvg(kind)}
      <span class="tf-bit-name">${PART_NAME[kind]}</span>
    </button>
  `;
}

function boxBit(bench) {
  const fill = PAINT_FILL[bench.color] || PAINT_FILL.ochre;
  return `
    <button class="tf-bit" type="button" data-act="box" aria-label="Box the ${TOY_NAME[bench.toy] || 'toy'}">
      ${toySvg(bench.toy, { fill, phase: 'box' })}
      <span class="tf-bit-name">Box</span>
    </button>
  `;
}

function payBits(shop) {
  const buttons = [];
  for (let i = shop.taken; i < shop.due; i += 1) {
    buttons.push(`
      <button class="tf-bit tf-coin" type="button" data-act="coin" data-index="${i}" aria-label="Coin">
        ${coinSvg()}
      </button>
    `);
  }
  return buttons.join('');
}

function tray(shop, progress) {
  const bits = [];
  const slots = benchSlots(shop, progress);
  if (shop.order && shop.queue.length && freeBench(shop, progress) >= 0) bits.push(woodBit());
  if (slots.some((bench) => bench.phase === 'cut')) bits.push(cutBit());
  if (slots.some((bench) => bench.phase === 'paint')) bits.push(paintBits());
  const part = firstPhase(shop, progress, 'part');
  if (part) bits.push(partBit(part.toy));
  const ready = firstPhase(shop, progress, 'box');
  if (ready) bits.push(boxBit(ready));
  if (boxReady(shop, progress)) bits.push(payBits(shop));
  if (!bits.length) return `<span class="tf-quiet-mark" aria-hidden="true">${OPEN}</span>`;
  return bits.join('');
}

function looks(bench, index, motion) {
  const fill = PAINT_FILL[bench.color] || PAINT_FILL.wood;
  const focus = Boolean(motion && motion.index === index && motion.kind !== 'coin');
  const now = bench.toy ? toySvg(bench.toy, { fill, phase: bench.phase || 'box' }) : '';
  let before = '';
  if (focus && motion.kind === 'drop' && motion.toy) {
    const dropped = PAINT_FILL[motion.color] || fill;
    before = toySvg(motion.toy, { fill: dropped, phase: 'box' });
  } else if (focus && bench.toy && BEFORE[motion.kind]) {
    before = toySvg(bench.toy, { fill, phase: BEFORE[motion.kind] });
  } else if (focus && motion.kind === 'ride') {
    before = '';
  }
  return `
    <span class="tf-look tf-look-now">${now}</span>
    ${before ? `<span class="tf-look tf-look-before">${before}</span>` : ''}
  `;
}

function workbench(bench, index, motion) {
  const busy = Boolean(bench.toy);
  const focus = motion && motion.index === index ? ' is-focus' : '';
  const said = busy ? `${TOY_NAME[bench.toy] || 'Toy'}` : 'Workbench';
  return `
    <button class="tf-workbench${busy ? ' is-busy' : ''}${focus}" type="button" data-act="bench" data-index="${index}" data-phase="${bench.phase || ''}" aria-label="${said}">
      <span class="tf-work-top">${looks(bench, index, motion)}</span>
    </button>
  `;
}

function scene(progress, shop, motion) {
  const count = benchCount(progress);
  const benches = benchSlots(shop, progress).map((bench, index) => workbench(bench, index, motion)).join('');
  const hired = Object.values(progress.helpers).filter(Boolean);
  const crew = hired.map((id) => `<span class="tf-helper">${personSvg(id, { apron: true })}</span>`).join('');
  const boxed = [];
  for (const toy of TOYS) {
    for (let i = 0; i < (shop.boxed?.[toy] || 0); i += 1) boxed.push(toy);
  }
  const customer = shop.order
    ? `<div class="tf-customer" data-who="${shop.order.id}">${personSvg(shop.order.id)}</div>`
    : '';
  const shown = toysOpen(progress);
  const windowToys = shown.slice(0, 2).map((toy) => toySvg(toy, { fill: PAINT_FILL.ochre, phase: 'box' })).join('');
  const menu = shown.map((toy) => toySvg(toy, { fill: PAINT_FILL.wood, phase: 'box' })).join('');
  const jars = progress.upgrades.shelf
    ? PAINTS.map((id) => `<i class="tf-jar is-${id}"></i>`).join('')
    : '';
  const moving = motion?.kind && motion.kind !== 'coin' ? ` data-motion="${motion.kind}"` : '';
  return `
    <div class="tf-scene" data-benches="${count}"${moving}>
      <div class="tf-backdrop" aria-hidden="true">${sceneSvg()}</div>
      <div class="tf-outside">
        ${progress.upgrades.bench ? '<span class="tf-seat" aria-hidden="true"></span>' : ''}
      </div>
      <div class="tf-window${progress.upgrades.window ? ' is-full' : ''}" aria-hidden="true">
        ${progress.upgrades.window ? windowToys : ''}
      </div>
      <div class="tf-menu" aria-hidden="true">${menu}</div>
      ${progress.upgrades.shelf ? `<div class="tf-shelf" aria-hidden="true">${jars}</div>` : ''}
      <div class="tf-belt" aria-hidden="true"><div class="tf-belt-roll"></div></div>
      <div class="tf-saw" aria-hidden="true">
        <div class="tf-saw-post"></div>
        <div class="tf-saw-blade">${sawBladeSvg()}</div>
      </div>
      <div class="tf-stage" aria-hidden="true"><div class="tf-pieces"></div></div>
      <div class="tf-benches">${benches}</div>
      <div class="tf-gift" aria-hidden="true">${giftSvg(boxed)}</div>
      <div class="tf-crew" aria-hidden="true">
        ${crew}
        <span class="tf-audrey">${personSvg('audrey', { apron: true })}</span>
      </div>
      ${customer}
    </div>
  `;
}

function shop(state) {
  const { progress, shop: day, motion } = state;
  return `
    <div class="tf-shop">
      ${scene(progress, day, motion)}
      <div class="tf-work">
        ${orderCard(day)}
        <div class="tf-tray">${tray(day, progress)}</div>
      </div>
    </div>
  `;
}

function priceBoard(progress) {
  const choices = [1, 2, 3];
  const buttons = choices.map((price) => {
    const marks = Array.from({ length: neighborMarks(price) }, () => `<i class="tf-neighbor">${neighborSvg()}</i>`).join('');
    const on = progress.price === price;
    return `
      <button class="tf-choice${on ? ' is-on' : ''}" type="button" data-price="${price}" aria-label="${price} coin${price === 1 ? '' : 's'} each" aria-pressed="${on}">
        <span class="tf-choice-coins">${coins(price)}</span>
        <span class="tf-neighbors">${marks}</span>
      </button>
    `;
  }).join('');
  return `
    <div class="tf-panel">
      <p class="tf-panel-name">Price</p>
      <div class="tf-choices">${buttons}</div>
    </div>
  `;
}

function hireBoard(progress) {
  const cards = HELPERS.map((item) => {
    const owned = progress.helpers[item.step] === item.id;
    const blocked = progress.helpers[item.step] && !owned;
    const can = !owned && !blocked && progress.coins >= item.cost;
    const state = owned || blocked ? ' is-owned' : can ? ' is-can' : ' is-wait';
    const name = CAST[item.id].name;
    const said = owned ? `${name}, yours` : `${name}, ${item.cost} coins`;
    return `
      <button class="tf-buy${state}" type="button" data-hire="${item.id}" aria-label="${said}" aria-pressed="${owned}">
        <span class="tf-buy-person">${personSvg(item.id, { apron: true })}</span>
        <span class="tf-buy-art">${stepSvg(item.step)}</span>
        <span class="tf-buy-name">${name}</span>
        <span class="tf-buy-step">${STEP_NAME[item.step]}</span>
        <span class="tf-cost">${owned || blocked ? `${checkSvg()}<b>Yours</b>` : `${coinSvg()}<b>${item.cost}</b>`}</span>
      </button>
    `;
  }).join('');
  return `
    <div class="tf-panel">
      <p class="tf-panel-name">Help</p>
      <div class="tf-market">${cards}</div>
    </div>
  `;
}

function growBoard(progress) {
  const cards = UPGRADES.map((item) => {
    const owned = progress.upgrades[item.id];
    const can = !owned && progress.coins >= item.cost;
    const state = owned ? ' is-owned' : can ? ' is-can' : ' is-wait';
    const name = UPGRADE_NAME[item.id];
    const said = owned ? `${name}, yours` : `${name}, ${item.cost} coins`;
    return `
      <button class="tf-buy${state}" type="button" data-upgrade="${item.id}" aria-label="${said}" aria-pressed="${owned}">
        <span class="tf-buy-art">${upgradeSvg(item.id)}</span>
        <span class="tf-buy-name">${name}</span>
        <span class="tf-cost">${owned ? `${checkSvg()}<b>Yours</b>` : `${coinSvg()}<b>${item.cost}</b>`}</span>
      </button>
    `;
  }).join('');
  return `
    <div class="tf-panel">
      <p class="tf-panel-name">Shop</p>
      <div class="tf-market">${cards}</div>
    </div>
  `;
}

function pictureRow(goods) {
  const icons = [];
  for (const toy of TOYS) {
    for (let i = 0; i < (goods?.[toy] || 0) && icons.length < 8; i += 1) {
      icons.push(toySvg(toy, { fill: PAINT_FILL.ochre, phase: 'box' }));
    }
  }
  if (!icons.length) return `<span class="tf-ledger-empty" aria-hidden="true"></span>`;
  return icons.join('');
}

function ledger(state) {
  const book = state.ledger || { sold: {}, earned: 0, spent: 0, box: state.progress.coins };
  const earned = Math.min(8, book.earned || 0);
  const spent = Math.min(8, book.spent || 0);
  return `
    <div class="tf-ledger">
      <div class="tf-ledger-card">
        <div class="tf-ledger-row" aria-label="Toys">${pictureRow(book.sold)}</div>
        <div class="tf-ledger-row" aria-label="${book.earned || 0} coins earned">${coins(earned)}</div>
        <div class="tf-ledger-row is-out" aria-label="${book.spent || 0} coins spent">${coins(spent)}</div>
        ${cashBox(book.box || 0)}
        <button class="tf-open" type="button" aria-label="Open the shop">${OPEN}</button>
      </div>
      <p class="tf-credit">${VOICE_CREDIT}</p>
    </div>
  `;
}

function gate() {
  return `
    <div class="tf-gate">
      <button class="tf-play" type="button" aria-label="Tap to play">
        ${gateArt()}
        <span class="tf-gate-audrey">${personSvg('audrey', { apron: true })}</span>
      </button>
    </div>
  `;
}

function body(state) {
  if (state.view === 'price') return priceBoard(state.progress);
  if (state.view === 'hire') return hireBoard(state.progress);
  if (state.view === 'grow') return growBoard(state.progress);
  if (state.view === 'ledger') return ledger(state);
  if (state.view === 'shop') return shop(state);
  return gate();
}

export function markup(state) {
  const playing = state.view === 'shop' || state.view === 'price' || state.view === 'hire' || state.view === 'grow';
  const pressed = (name) => (state.view === name ? 'true' : 'false');
  const quiet = state.shop?.order ? '' : ' is-quiet';
  return `
    <section class="screen tf${quiet}" data-game="toy-factory" data-view="${state.view}" data-step="${stepOf(state.shop, state.progress)}" aria-label="Audrey's toy factory">
      <header class="tf-bar">
        <button class="home-btn" type="button" aria-label="Home">${HOME}</button>
        ${cashBox(state.progress.coins)}
        ${playing ? `<button class="tf-icon tf-tool" type="button" data-panel="price" aria-label="Price" aria-pressed="${pressed('price')}">${PRICE}</button>` : ''}
        ${playing ? `<button class="tf-icon tf-tool" type="button" data-panel="hire" aria-label="Help" aria-pressed="${pressed('hire')}">${HIRE}</button>` : ''}
        ${playing ? `<button class="tf-icon tf-tool" type="button" data-panel="grow" aria-label="Shop" aria-pressed="${pressed('grow')}">${GROW}</button>` : ''}
        ${playing ? `<button class="tf-icon tf-close" type="button" aria-label="Close shop">${CLOSE}</button>` : ''}
        <button class="tf-icon tf-speak" type="button" aria-label="Read aloud">${SPEAKER}</button>
      </header>
      <div class="tf-body">
        ${body(state)}
      </div>
      <p class="tf-line">${state.line || LINES.gate}</p>
    </section>
  `;
}
