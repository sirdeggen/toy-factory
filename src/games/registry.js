import { meta } from './toy-factory/meta.js';

export const games = [
  { ...meta, load: () => import('./toy-factory/game.js') },
];
