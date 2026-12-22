# Toy Factory: design

Binding inputs: `sparkle-studio/docs/BIBLE.md` and the `toy-factory` section of `BRIEFS.md`. This document lets one engineer build the game with no more questions. Every number in section 4 was checked by `docs/proto/verify.mjs`, which reads the puzzle data and the lines straight out of this file (`npm run design:verify`; `--deep` repeats the exhaustive searches, a few minutes).

Status: design only. Nothing in `src/` has been changed yet. The old shop game stays in place until step 1 of section 10.

## 0. The game in ten lines

1. **Toy Factory.** Midwinter in Kallby, a village under the pines. The road to Isby, across the frozen fjord, is buried in snow, so no toys will come. Ylva the toymaker cannot paint any more; Audrey and the workshop tomte Tott make the toys, six nights before Midwinter Eve.
2. **The pattern machine** teaches first programming. Tott paints a row of toys. Audrey lays carved tiles on a rail (Paint, Dab, Flower, Next, then Repeat dolls, If lamps, Cloth, Until the end) and Tott does exactly that, toy after toy. Everything is first done by hand, then written down as tiles.
3. **The gearbox** teaches gear direction and speed. A crank turns with the wind; Audrey puts gears on brass pegs so a drum, a brush wheel or the carriage turns the right way at the right speed. Touching gears turn opposite ways; an odd ring jams; a shaft multiplies speeds.
4. **Six nights, 19 puzzles**: Order, Turning, Again, Either-or, Quick and slow, Mending. One new idea each, difficulty 1 to 10. The last two (the swap, the last sleigh) are meant to make an adult pause.
5. **The virtue is done, not told.** Care: the toy itself shows what is missing (ghost marks), a bug is found by stepping, a chipped toy is mended by hand, old toys are mended and never thrown away. Giving: each night ends by wrapping parcels and setting them on the sleigh; three real choices (the spare horse, the chipped horse, one toy of her own).
6. **What she builds:** the sleigh (19 parcels, a front seat, four extras) and the Pattern Wall (every machine program she wrote, replayable), plus a shelf of her own toys.
7. **Free play from the first minute:** the Toy Bench (design toys, shelf of 12), the Free Line (any row, any tiles she knows, patterns saved to the wall) and, after night two, the Gear Garden.
8. **Look:** Nordic folk-art lacquer. Glossy black and deep red, rosemaling in white, sky blue and gold, symmetrical carved frames, painted horses and nesting dolls; aurora and pines only outside the windows. Berkshire Swash and Andika. Everything is code-drawn: baked canvas layers plus SVG symbols.
9. **Sound:** wooden marimba, kantele-like plucks and soft gear ticks through `withMix`; optional wind-and-bells bed; every line spoken with the shared narrator (F3) and read aloud again on tap.
10. **Calm:** no coins, no timers, no scores, no stars. Nothing can be lost; every state can be undone; the story never starts the next night by itself.

## 1. What stays, what goes, and why

### 1.1 Audit of the current build (played at 1024x768 and 768x1024, source read)

The current game is a shop simulation: a neighbour brings a picture card, Audrey picks wood, cuts, paints, adds a part, boxes the toy, then counts coins into a till. Coins buy helpers (Mia, Daddy, Mommy, Luke take over steps for 6 to 12 coins) and upgrades (window, bench, shelf, recipes, work) for 6 to 14; a price of 1, 2 or 3 coins changes how fast neighbours arrive; a ledger closes each "day". Look: cream paper, birch and sage, peg dolls from `kit/wood.js`, one small floating panel on the left and a card of buttons on the right in landscape; in portrait a large empty sky.

| Part of the old game | Verdict | Reason (Montessori and calm rules) |
|---|---|---|
| Coins, till, price 1/2/3, ledger, "days" | **Goes** | A currency to accumulate and a running total are a grind loop; the BIBLE allows coins only where money maths is the lesson. Selling toys for coins also contradicts the brief's virtue, which is giving. |
| Hiring helpers (6 to 12 coins), upgrades (6 to 14 coins) | **Goes** | Buying automation takes the work out of her hands, and the shop of locked things is "locked-thing teasing". The idea of the work done for you returns as something she earns by understanding it: Tott repeats her written pattern. |
| Neighbour arrival timer (`arrivalGap`, 900 ms rest beat) | **Goes** | The world pushes her along. Here the world waits for her and never advances by itself. |
| Six toys (car, boat, duck, blocks, doll, top), four muted paints | **Goes** | Beige wooden-toy look. Replaced by painted horses, roosters and nesting dolls with attributes that matter (kind, colour, dots, flower). |
| Peg-doll people (`kit/wood.js`), cream rounded buttons, Fredoka | **Goes** | Exactly the shared look the BIBLE leaves behind. Deleted with its test. |
| Matter.js belt, saw and part fitting (`workshop.js`, `kit/physics.js`) | **Goes** | A rigid-body toy is nice to watch but it is not a rule she can learn. The new machine is deterministic and legible; nothing in the game needs physics, so `matter-js` leaves `package.json`. |
| "Nothing breaks, nothing is late, the factory closes when she says so" | **Stays** (as a principle) | It is the right calm stance. Now carried by undo everywhere, ghost marks instead of failure, and a story that never advances without a tap. |
| Picture card from the neighbour | **Stays, becomes the Order** | The strongest idea in the old game: the target shown as a picture. It becomes the row of ghost toys hung above the belt, aligned with each toy: that is the control of error. |
| Forgiving gestures (`TAP_SLOP`, drag or tap both work), `press.js` | **Stays** | Drag and tap-tap are required by the BIBLE. `kit/touch.js` and `kit/motion.js` stay with their tests. |
| `speech.js` (shared voice, narrator `toy-factory` F3), prepared lines | **Stays** | Re-pointed at the new lines. The entry in `src/voice/speakers.js` is not changed. |
| `save.js` style (parse, clean every field, never throw) | **Stays** as a pattern | Schema replaced (section 8). Key stays `sparkle-toy-factory`. |
| `layout.js` list of eight iPad views | **Stays** as test data | Used by the layout test (section 9). The control-box maths goes. |
| Wooden cue sounds (`sounds.js`) | **Adapted** | Same idea (a few quiet cues, a debounce against stacking) re-voiced as marimba, kantele and gear ticks (section 7). |
| `game.css` (1046 lines), `art.js`, `view.js`, `stage.js`, `play.js`, `logic.js`, `lines.js` | **Go** | Rebuilt around the modules in section 9. |
| Dev shortcuts (`?factory=`, dev-only hooks) | **Go** | Replaced by `window.__sparkleTest` that exists in production (section 9.4). |

What did not work, concretely: the first screen is one house and a button; the shop screen has the picture card as a tiny strip; tapping "Wood" is the only possible action at first; the two coins/price panels show numbers that mean nothing to a five-year-old; in portrait about 45 percent of the scene is empty sky.

### 1.2 Calm and Montessori check of the new design

| Rule | How the new design meets it |
|---|---|
| Self-chosen work | Free play from the title; after each night three equal choices (stay and look, next night, free play). Inside a puzzle she may use the hands, the tiles, or the hints in any order. |
| One difficulty at a time | One new tile or one new gear idea per night (table in 2.3). The Line and the Gearbox are separate scenes until the final puzzle joins them. |
| Concrete before abstract | Every idea is first done with the hands: she paints the toy by hand and the rail writes it down (night 1); gears are touched and turned before any goal asks for a speed; a loop is a doll she can open; a question is a lamp she can look into. |
| Control of error in the material | Ghost marks show what the order wants; a toy that matches gets a gold ring; gears shudder (jam), knock (bump), or simply do not touch; Tott's pattern is run slowly and the tile being done glows. No buzzer, no red, no cross, no loss. |
| Real words, true facts | sequence, attribute, gear, idler, loop, nested, bug, if, ratio, shaft, tomte, rosemaling, lacquer, aurora (section 2.9). Gear facts are computed by the same rules the game runs (section 3.2). |
| Virtue through action | Section 2.2. |
| No grind, no streaks, no timers | None exist. The only repeated thing is the hint button, and it costs nothing. After about three nights in one sitting the story offers a pause once. |

### 1.3 How this look differs from its neighbours

| Neighbour | Close in | Toy Factory differs by |
|---|---|---|
| maestro (black, champagne gold, burgundy) | black, gold, red | Maestro is Art Deco: sunbursts, spotlights, elongated figures, velvet. Toy Factory is folk art: hand-brushed C-scroll flowers, symmetrical carved door-plates, round-cheeked painted figures, white and sky blue as strong as gold. No sunburst, no beams, no velvet. |
| sparkle-pop-sky (aurora, pine silhouettes, lanterns) | aurora, pines | There the whole game is soft luminous gouache outdoors. Here about 85 percent of play is indoors in a lit workshop; aurora is crisp painted bands seen through windows and in the title and ending only, drawn flat with a black keyline, no glow haze, no bubbles. |
| bakery (snowy evening, glossy) | snow, evening, gloss | Bakery is soft volumetric confectionery in pink and mint. Here the gloss is lacquer: hard specular bands on flat painted shapes with black outlines. Snow is blue-white and flat. |
| juniper-greenhouse (dense floral ornament) | flowers, ornament | Morris pattern is dense, interlaced and full-bleed in indigo, madder and olive. Here ornament is sparse and symmetrical, confined to frames, tiles and toys; the big areas stay plain black lacquer or night sky. |
