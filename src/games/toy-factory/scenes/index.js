// The scene registry: name -> async mount(app, params). Each returns { el, state, destroy, start, ...hook points }.
export const SCENES = {
  title: async (app, p) => (await import('./title.js')).mountTitle(app, p),
  gear: async (app, p) => (await import('./gear.js')).mountGear(app, p),
  talk: async (app, p) => (await import('./talk.js')).mountTalk(app, p),
  run: async (app, p) => (await import('./yard.js')).mountRun(app, p),
  choice: async (app, p) => (await import('./yard.js')).mountChoice(app, p),
  load: async (app, p) => (await import('./yard.js')).mountLoad(app, p),
  rest: async (app, p) => (await import('./yard.js')).mountRest(app, p),
  hub: async (app, p) => (await import('./hub.js')).mountHub(app, p),
  bench: async (app, p) => (await import('./hub.js')).mountBench(app, p),
  freeline: async (app, p) => (await import('./line.js')).mountLine(app, { ...p, puzzle: undefined }),
  garden: async (app, p) => (await import('./gear.js')).mountGear(app, { ...p, puzzle: undefined }),
  sleigh: async (app, p) => (await import('./visit.js')).mountSleigh(app, p),
  wall: async (app, p) => (await import('./visit.js')).mountWall(app, p),
  chip: async (app, p) => (await import('./chip.js')).mountChip(app, p),
  line: async (app, p) => (await import('./line.js')).mountLine(app, p),
};
