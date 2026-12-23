# Toy Factory

A lacquer-and-aurora workshop game for one bright child, about careful work, gears and first programming.

Midwinter in Kallby, a village under the pines. The road across the frozen fjord to Isby is buried in snow, so no toys will come. Ylva the toymaker cannot paint any more, so Audrey and Tott, the workshop tomte, make the toys, six nights before Midwinter Eve.

## How to play

- **The pattern machine.** Tott does exactly what the carved tiles on the rail say, toy after toy. First by hand, then written down as tiles: Paint, Dab, Flower, Next, then Repeat (a nesting doll), Look (a lamp that asks a question), Cloth and Until the end. A toy that matches the Order card gets a gold ring; one that does not shows chalk marks for what is missing.
- **The gearbox.** Put gears on the brass pegs so that a drum or a brush wheel turns the right way at the right speed. Touching gears turn opposite ways, a middle gear only turns the direction round, an odd ring jams, and a chain joins two gears so that they turn together, which lets two stages multiply.
- **Six nights, 19 puzzles.** Order, Turning, Again, Either-or, Quick and slow, Mending. Each night ends by wrapping parcels and setting them on the sleigh. Nothing is scored, timed or lost; every state can be undone.
- **What she builds.** The sleigh (every parcel), the Pattern Wall (every program she wrote, replayable, and the words she has learned) and a shelf of her own toys.
- **Free play from the start.** The Toy Bench, the Free Line and (after night two) the Gear Garden.
- **Hint** gives three kinds of help for free: look here, a partial step, show me. Every line is spoken and also shown; tap it to hear it again.

The small book on the title is a note for grown-ups.

## Development

```
npm install
npm run dev            # vite dev server
npm test               # node --test: rules, puzzles, hints, save and migration, story, art, sound
npm run build          # production build and service worker stamp
npm run icons          # redraw the app icons (scripts/make-icons.mjs)
npm run design:verify  # re-prove every number in docs/DESIGN.md with the reference engines (add --deep for the long searches)
```

The acceptance gate (from the sparkle-studio checkout):

```
npm run build && node ~/git/sparkle-studio/qa/gate.mjs toy-factory
```

`scripts/play.mjs` is the gate's play script. It uses real pointer input and `window.__sparkleTest` (a read-only window onto the game state and screen positions, installed in every build).

All art is drawn in code (canvas and SVG, no images). Fonts: Berkshire Swash and Andika (SIL Open Font Licence, in `public/fonts`).

The full design, with the story, every line, the 19 puzzles and how they were checked, is in [docs/DESIGN.md](docs/DESIGN.md).
