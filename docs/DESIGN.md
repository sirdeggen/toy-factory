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

## 2. Story bible

### 2.1 Frame and tone

**Place.** Kallby is a small village on the north shore of a fjord, under pines, in the polar night: a few hours of blue noon, then dark with aurora. Across the frozen water is Isby, six farms whose road is buried in snow. Every Midwinter Eve a sleigh of toys would cross the ice; this year nobody can paint them.

**People.**
- **Audrey** is the player's part. She never speaks aloud in the game (no words are put in her mouth); she is drawn small, with a golden-blonde ponytail (`CAST.audrey.hair`), a blue wool cap with white dots and a black apron with a gold border.
- **Ylva** the toymaker (invented): tall, grey bun tied with a red scarf, round glasses, black apron with rosemaling. Her hands are stiff with cold ("cold" blue tint) until the ending ("warm" rose tint). Her lines use the narrator voice with the name shown in the speech plaque.
- **Tott** the tomte (invented): knee-high, red pointed cap with a tassel, big white beard, round nose, grey-blue smock, black boots, mittens. He is the programmable helper: he does exactly what the tiles say, no more. His states are in 6.7. His lines also use the narrator voice (`who: "narrator"`, `name: "Tott"`); the voice list is not extended.
- **The six children of Isby** are drawn from `src/cast.js`: Mia, Luke, Olivia, Hugh, Bella, Tristan (names, pronouns and hair only). Each one writes a short letter at the start of one night (the letter is read in that child's cast voice). They are never described beyond what the letter asks for.
- **Mommy** (`mommy` voice) and **Daddy** wait on the far shore with lanterns in the ending (one line, Mommy). No other facts about them.

**Tone.** Warm, plain, a little witty. One idea a line, at most 12 words (the lint in `verify.mjs` enforces it, plain ASCII, no banned words such as wrong, fail, lose, score, smart). Praise the effort or the effect ("Six dots from one tile"), never the child. Ylva speaks about care and mending in short plain sentences; she never lectures.

### 2.2 How the virtue shows in play (care, and giving)

| What she does | What the world shows |
|---|---|
| She compares each toy with the Order card hung above it. | A toy that matches gets a gold ring under it. A toy that does not match shows faint chalk ghosts of what is missing. Care is looking closely, and the picture rewards looking. |
| She steps through a pattern one tile at a time (night 3 on). | The tile being done glows and the toy changes in front of her. A bug is found by looking, not by being told. |
| A toy is chipped (night 4) or comes back from the cold (night 6). | Nothing is thrown away. She mends it with the cloth and the brush; mending is the longer, quieter puzzle. |
| She wraps each parcel and sets it on the sleigh (end of every night). | The sleigh visibly fills. Wrapping is a slow tactile act: tie a ribbon, tap or drag onto the sleigh. |
| She chooses: keep the spare horse or give it; mend the chipped horse or send it; fill the empty seat with a toy of her own or not. | Every choice is mendable and every choice is answered warmly. Consequences are small things in the workshop (a horse on the shelf or at the front of the sleigh, a chipped toy that returns and is mended). |

Nothing is ever scored. There is no "perfect" and no counting how many hints she used.

### 2.3 Chapters at a glance

| Night | Child | Place, time, weather | New idea | Tiles in the chest (adds) | Puzzles | Word seals |
|---|---|---|---|---|---|---|
| 1 Order | Mia | The workshop bench. Evening. Soft snow at the window, lamplight. | Sequence: the order of tiles matters, paint covers what is under it. | Pr Pb Pk (paint), d (dab), f (flower), n (next) | 1 by-hand, 2 two-horses, 3 paint-covers | sequence, attribute, tomte |
| 2 Turning | Luke | The gear cellar under the roof windmill. Night, high wind, stars. | Gears: touching gears turn opposite ways; an idler; an odd ring jams. | gearbox | 4 meet-the-teeth, 5 the-other-way, 6 two-routes | gear, idler |
| 3 Again | Olivia | The painting loft. Deep night, snow tapping the window. | Loops: Repeat (a nesting doll with a bead rod), nested loops, stepping to find bugs. | rep, Step, stop peg | 7 six-dots, 8 whole-row, 9 sleepy-tott, 10 dolls-in-dolls | loop, nested, bug |
| 4 Either-or | Hugh | The sorting hall, a long belt under lanterns. Midnight, clear sky with aurora in the high windows. | If: a lamp that looks at the toy (colour, kind, flower). | if (looks) | 11 flowers-for-red, 12 horse-or-rooster, 13 three-ways | if, rosemaling |
| 5 Quick and slow | Bella | The crank tower. Dawn light, a fierce wind. | Gear speed: ratio, only the first and last gear set it; a shaft multiplies. | gearbox with speeds and shafts | 14 quicker-wheel, 15 two-speeds, 16 nine-turns | ratio, shaft |
| 6 Mending | Tristan | The workshop again, midwinter eve, every lamp lit. | Mending and everything together: Cloth, Until the end, swap, the last sleigh (belt gearbox joins the line). | c (cloth), E (until the end) | 17 returned-toys, 18 the-swap, 19 last-sleigh | lacquer, aurora (ending) |

Each night has its own place and weather (the BIBLE's "vary the set"): the compositions are in 6.9. After the last puzzle of a night the game goes to the **loading** scene (2.6), then the **rest** scene (2.7). It never goes on by itself.

### 2.4 The three choices

All three can be answered either way, and either way the story goes on the same. The flags are stored in `story.choice` (section 8).

1. **The spare horse** (after night 2). While the line runs for the first time, one horse rolls out last, shinier than the rest (`spare.1`, `spare.2`). Two equal tablets: **Keep it on my shelf** or **Put it in the sleigh**.
   - Kept: the horse stands on her shelf in the Toy Bench and the hub. `spare.kept`. At the ending Ylva's seat offer is the same; the shiny horse is among her shelf toys.
   - Given: it rides in the front corner of the sleigh with a gold ribbon. `spare.gave`. In the ending, Mia says `end.spare` as it is lifted down.
2. **The chipped horse** (end of night 4, during loading). One horse bumps the sleigh rail and its flower chips (`chip.1`, `chip.2`). Two tablets: **Mend it now** or **Send it as it is**.
   - Mend: a short hands-on scene (cloth, then flower; the same hand mode as night 1, one toy, no card). `chip.hand`, `chip.mended`. Takes under a minute.
   - Send: `chip.sent`. The horse sits chipped on the sleigh. On night 6 the chipped horse is **the first toy of the first crate** in puzzle 17 and Tott says `p17.chip`; mending it there is part of the puzzle, so the toy is repaired, not thrown away. (If she mended it, puzzle 17 has no chip and no extra line.)
3. **One of mine** (end of night 6). The sleigh has one empty seat at the front (`c6.end.1`, `c6.end.2`). A shelf of her own toys opens: tap one to set it in the seat, or **Make one now** (opens the Toy Bench), or **Leave the seat empty**. `c6.gave` or `c6.none`. If she gave a toy, in the ending Tristan says `end.seat` and holds it up. If the shelf is empty, the picker goes straight to **Make one now** and **Leave the seat empty**, with no pressure.

### 2.5 Every line, in final wording

All spoken or shown lines live in one block so that the lint can check them. `who` is a speaker id from `SPEAKERS` in `src/voice/speakers.js` (`narrator` for Ylva and Tott, with `name` for the plaque, or a cast id for a child reading a letter). Each line is shown as short text and spoken with `speech.speak(text, { who })`; tapping the text or the speaker icon repeats it. `long: true` would allow up to 16 words and is not used. Respellings for the voice: `Ylva` as `Ill-vah`, `Tott` as `Tot`, `tomte` as `tom-tuh`, `Kallby` as `Kall-bee`, `Isby` as `Ees-bee`, `Midwinter` unchanged.

Where each line plays:
- `title.say` on the title (once, when the title appears and Continue is not chosen yet); `confirm.say` on the New-game question.
- `pr.1` to `pr.5` the prologue panels; `c1.*` to `c6.*` the opening of each night (letter lines first, then Ylva and Tott); `p01.intro` to `p19.done` on entering a puzzle and when it first matches; `p01.hand`, `p01.teach`, `p17.chip`, `p19.hint` as noted in 3.
- `c2.run` and `c5.run` while the line runs after a gear night; `load.1` and `load.done` in the loading scene; `c1.end`, `c2.end`, `c3.end`, `c5.end` as Ylva's or Tott's closing line of the night; `rest.1` to `rest.5` in the rest scene; `pause.1` once.
- `spare.*`, `chip.*`, `c6.end.*`, `c6.gave`, `c6.none` in the three choices; `end.1` to `end.11` the ending in order (with `end.spare` after `end.5` and `end.seat` after `end.7` when they apply).
- `w.*` when a word seal is earned and on the Wall.
- `hub.say`, `bench.say`, `freeline.say`, `garden.say`, `wall.say`, `sleigh.say`, `shelf.old` on entering those scenes.
- `hint.*`, `rail.full*`, `gear.*`, `line.*`, `bonus.*` from the machine (section 3).

```json lines
{
"lines": {
 "title.say": {"who": "narrator", "name": "", "text": "Toy Factory. Careful toys for Isby."},
 "confirm.say": {"who": "narrator", "name": "", "text": "Begin again? The old story will be put away."},
 "pr.1": {"who": "narrator", "name": "", "text": "In the far north, the winter sun may not rise for weeks."},
 "pr.2": {"who": "narrator", "name": "", "text": "Kallby is a small village under the pines."},
 "pr.3": {"who": "narrator", "name": "", "text": "Across the frozen fjord is Isby. Snow has buried its road."},
 "pr.4": {"who": "narrator", "name": "", "text": "No cart can cross. No toys will come this winter."},
 "pr.5": {"who": "narrator", "name": "", "text": "Unless someone makes them. Six nights remain until Midwinter Eve."},
 "c1.1": {"who": "narrator", "name": "", "text": "Ylva the toymaker lives in the old workshop."},
 "c1.2": {"who": "narrator", "name": "Ylva", "text": "My hands are too stiff to paint any more."},
 "c1.3": {"who": "narrator", "name": "", "text": "This is Tott. He is a tomte, a small helper."},
 "c1.4": {"who": "narrator", "name": "Tott", "text": "I paint what the tiles say. Nothing more, nothing less."},
 "c1.5": {"who": "mia", "name": "Mia", "text": "Dear Audrey. Our road is under snow. Could you send horses?"},
 "c1.6": {"who": "narrator", "name": "Ylva", "text": "Tonight, one horse. Paint it with your own hands."},
 "p01.intro": {"who": "narrator", "name": "Tott", "text": "Show me with your hands. Tap a paint pot."},
 "p01.hand": {"who": "narrator", "name": "Tott", "text": "Look. Each thing you do becomes a tile."},
 "p01.done": {"who": "narrator", "name": "Tott", "text": "Red! I wrote it down. Now I can do it too."},
 "p02.intro": {"who": "narrator", "name": "Tott", "text": "Two blue horses. Tap Next to move along."},
 "p02.done": {"who": "narrator", "name": "Tott", "text": "Two blue horses, one after the other."},
 "p03.intro": {"who": "narrator", "name": "Tott", "text": "Blue, two dots, a flower. Mind the old red dot."},
 "p03.done": {"who": "narrator", "name": "Tott", "text": "Paint covers what is under it. Order matters."},
 "load.1": {"who": "narrator", "name": "Ylva", "text": "Tie a ribbon on each parcel. Set it on the sleigh."},
 "c1.end": {"who": "narrator", "name": "Tott", "text": "Steps in the right order are called a sequence."},
 "rest.1": {"who": "narrator", "name": "", "text": "Night one is done. Mia's parcels are on the sleigh."},
 "c2.1": {"who": "narrator", "name": "", "text": "Second night. The wind is steady and strong."},
 "c2.2": {"who": "narrator", "name": "Ylva", "text": "The Great Crank turns with the wind. Gears carry it on."},
 "c2.3": {"who": "narrator", "name": "Tott", "text": "But the gears are loose. Nothing is touching."},
 "c2.4": {"who": "luke", "name": "Luke", "text": "Dear Audrey. Could we have some roosters, please?"},
 "p04.intro": {"who": "narrator", "name": "Tott", "text": "The drum must turn like the crank. Place the gear."},
 "p04.done": {"who": "narrator", "name": "Tott", "text": "Touching gears turn opposite ways. The middle one turns it back."},
 "p05.intro": {"who": "narrator", "name": "Tott", "text": "Now the drum must turn the other way."},
 "p05.done": {"who": "narrator", "name": "Tott", "text": "Two gears between. The last one turns the other way."},
 "p06.intro": {"who": "narrator", "name": "Tott", "text": "The drum turns like clock hands. The brush turns back."},
 "p06.done": {"who": "narrator", "name": "Tott", "text": "Two routes, one crank. Each wheel turns its own way."},
 "c2.run": {"who": "narrator", "name": "Tott", "text": "The line runs! Look at the roosters roll out."},
 "c2.end": {"who": "narrator", "name": "Tott", "text": "A gear in the middle is called an idler."},
 "rest.2": {"who": "narrator", "name": "", "text": "Night two is done. The wheels turn the right ways."},
 "spare.1": {"who": "narrator", "name": "", "text": "One horse rolled out last, shinier than all the rest."},
 "spare.2": {"who": "narrator", "name": "Tott", "text": "It is the best one yet. What shall we do with it?"},
 "spare.kept": {"who": "narrator", "name": "Tott", "text": "A horse for your shelf. It will look lovely there."},
 "spare.gave": {"who": "narrator", "name": "Tott", "text": "Into the sleigh it goes. Someone will love it."},
 "c3.1": {"who": "narrator", "name": "", "text": "Third night. Snow taps on the workshop window."},
 "c3.2": {"who": "olivia", "name": "Olivia", "text": "Dear Audrey. Our horses would like six dots each. Thank you."},
 "c3.3": {"who": "narrator", "name": "Tott", "text": "Six dots, one by one, is slow."},
 "c3.4": {"who": "narrator", "name": "Tott", "text": "Tiles can repeat. Look, a nesting doll with a bead rod."},
 "p07.intro": {"who": "narrator", "name": "Tott", "text": "Six dots on one horse. Put the dab inside the doll."},
 "p07.done": {"who": "narrator", "name": "Tott", "text": "Six dots from one tile. That is a loop."},
 "p08.intro": {"who": "narrator", "name": "Tott", "text": "Six horses in a row. Let the doll carry my brush along."},
 "p08.done": {"who": "narrator", "name": "Tott", "text": "Six horses, one pattern. The loop carried the brush."},
 "p09.intro": {"who": "narrator", "name": "Tott", "text": "I painted half asleep. Press Step and watch me."},
 "p09.done": {"who": "narrator", "name": "Tott", "text": "Two bugs found and mended. Debugging is careful looking."},
 "p10.intro": {"who": "narrator", "name": "Tott", "text": "Five dots on each doll. A doll can hold a doll."},
 "p10.done": {"who": "narrator", "name": "Tott", "text": "Dolls inside dolls. A loop inside a loop."},
 "c3.end": {"who": "narrator", "name": "Ylva", "text": "A careful hand makes a toy that lasts."},
 "rest.3": {"who": "narrator", "name": "", "text": "Night three is done. The sleigh is filling up."},
 "c4.1": {"who": "narrator", "name": "", "text": "Fourth night. The toys on the belt come in all colours."},
 "c4.2": {"who": "hugh", "name": "Hugh", "text": "Dear Audrey. Could the red ones have flowers, please?"},
 "c4.3": {"who": "narrator", "name": "Tott", "text": "I cannot tell red from blue. Unless you give me a question."},
 "c4.4": {"who": "narrator", "name": "Tott", "text": "A question tile looks at the toy. Yes, or otherwise."},
 "p11.intro": {"who": "narrator", "name": "Tott", "text": "Red toys get a flower. The blue ones stay as they are."},
 "p11.done": {"who": "narrator", "name": "Tott", "text": "I asked, and the toy answered. That is an if."},
 "p12.intro": {"who": "narrator", "name": "Tott", "text": "Horses want blue and dots. Roosters want red and a flower."},
 "p12.done": {"who": "narrator", "name": "Tott", "text": "Two answers, two ways. The pattern chose for itself."},
 "p13.intro": {"who": "narrator", "name": "Tott", "text": "Red gets one dot, blue two, black three. Share the dabs."},
 "p13.done": {"who": "narrator", "name": "Tott", "text": "Dabs shared, nothing repeated. Neat work."},
 "chip.1": {"who": "narrator", "name": "", "text": "A horse bumped the sleigh rail. Its flower has chipped."},
 "chip.2": {"who": "narrator", "name": "Tott", "text": "We can mend it now, or send it as it is."},
 "chip.mended": {"who": "narrator", "name": "Tott", "text": "Mended. You could not tell it from new."},
 "chip.sent": {"who": "narrator", "name": "Tott", "text": "Off it goes, chip and all. The night is short."},
 "chip.hand": {"who": "narrator", "name": "Tott", "text": "Wipe it with the cloth, then paint the flower."},
 "rest.4": {"who": "narrator", "name": "", "text": "Night four is done. Hugh's parcels are aboard."},
 "c5.1": {"who": "narrator", "name": "", "text": "Fifth night. A fierce wind turns the Great Crank faster."},
 "c5.2": {"who": "bella", "name": "Bella", "text": "Dear Audrey. We hear the factory is quick. Is it true?"},
 "c5.3": {"who": "narrator", "name": "Ylva", "text": "Fast or slow, the gears decide."},
 "c5.4": {"who": "narrator", "name": "Tott", "text": "A big gear turning a small gear? The small one spins faster."},
 "p14.intro": {"who": "narrator", "name": "Tott", "text": "The brush wheel must spin three times for each crank turn."},
 "p14.done": {"who": "narrator", "name": "Tott", "text": "Only the first and the last gear set the speed."},
 "p15.intro": {"who": "narrator", "name": "Tott", "text": "Drum like clock hands. Brush backwards, three times faster."},
 "p15.done": {"who": "narrator", "name": "Tott", "text": "One small gear, in the right place, does it."},
 "p16.intro": {"who": "narrator", "name": "Tott", "text": "Nine turns for every crank turn. No single pair can do that."},
 "p16.done": {"who": "narrator", "name": "Tott", "text": "A shaft joins two gears. Their speeds multiply."},
 "c5.run": {"who": "narrator", "name": "Tott", "text": "The brush spins swiftly. Parcels roll out."},
 "c5.end": {"who": "narrator", "name": "Ylva", "text": "Quick work is fine. Slow work is careful work too."},
 "rest.5": {"who": "narrator", "name": "", "text": "Night five is done. The brush wheel spins swiftly."},
 "c6.1": {"who": "narrator", "name": "", "text": "Sixth night. Midwinter Eve is tomorrow."},
 "c6.2": {"who": "tristan", "name": "Tristan", "text": "Dear Audrey. We are waiting by the window."},
 "c6.3": {"who": "narrator", "name": "Ylva", "text": "Old toys came back from the cold. We mend them."},
 "c6.3b": {"who": "narrator", "name": "Ylva", "text": "Nothing in this workshop is thrown away."},
 "c6.4": {"who": "narrator", "name": "Tott", "text": "I will only mend what is broken."},
 "p17.intro": {"who": "narrator", "name": "Tott", "text": "Horses: wipe, one dot, a flower. Dolls: just a flower."},
 "p17.chip": {"who": "narrator", "name": "Tott", "text": "There is the chipped horse. Let us mend it too."},
 "p17.done": {"who": "narrator", "name": "Tott", "text": "Every toy mended, none thrown away."},
 "p18.intro": {"who": "narrator", "name": "Tott", "text": "Swap red and blue. Black stays. My pattern made everything red."},
 "p18.done": {"who": "narrator", "name": "Tott", "text": "Two questions can undo each other. Nesting keeps them apart."},
 "p19.intro": {"who": "narrator", "name": "Tott", "text": "Blue dolls with three dots. Only the dolls need work."},
 "p19.hint": {"who": "narrator", "name": "Tott", "text": "The belt could jump three toys at once."},
 "p19.done": {"who": "narrator", "name": "Tott", "text": "The belt jumped, the brush followed. The sleigh is full."},
 "c6.end.1": {"who": "narrator", "name": "Ylva", "text": "The sleigh has one empty seat at the front."},
 "c6.end.2": {"who": "narrator", "name": "Ylva", "text": "You may fill it with something of your own."},
 "c6.gave": {"who": "narrator", "name": "Ylva", "text": "A toy you made yourself. That is the best gift."},
 "c6.none": {"who": "narrator", "name": "Ylva", "text": "The sleigh is full as it is. That is plenty."},
 "end.1": {"who": "narrator", "name": "", "text": "At blue noon, the sleigh slid onto the ice."},
 "end.2": {"who": "narrator", "name": "", "text": "Aurora danced above. The runners sang on the ice."},
 "end.3": {"who": "narrator", "name": "", "text": "On the far shore, lanterns waited in the snow."},
 "end.4": {"who": "mommy", "name": "Mommy", "text": "We lit them so you could find the shore."},
 "end.5": {"who": "mia", "name": "Mia", "text": "Horses! They have dots and flowers, just like the card."},
 "end.6": {"who": "luke", "name": "Luke", "text": "Roosters, with flowers on their wings."},
 "end.7": {"who": "olivia", "name": "Olivia", "text": "Look inside the dolls!"},
 "end.8": {"who": "narrator", "name": "", "text": "Hugh, Bella and Tristan carried the parcels home."},
 "end.9": {"who": "narrator", "name": "", "text": "Back at the workshop, Ylva's hands felt warm again."},
 "end.10": {"who": "narrator", "name": "Tott", "text": "A bowl of porridge, with butter, for the tomte? For me?"},
 "end.11": {"who": "narrator", "name": "", "text": "Somewhere across the ice, a child is opening a parcel."},
 "pause.1": {"who": "narrator", "name": "Ylva", "text": "The lamps are low. We could rest, and go on tomorrow."},
 "hint.1": {"who": "narrator", "name": "Tott", "text": "Look here."},
 "hint.2": {"who": "narrator", "name": "Tott", "text": "Try this one."},
 "hint.3": {"who": "narrator", "name": "Tott", "text": "Let me show you."},
 "rail.full": {"who": "narrator", "name": "Tott", "text": "The rail is full. Take a tile off, or use a doll."},
 "rail.full2": {"who": "narrator", "name": "Tott", "text": "The rail is full. Take a tile off first."},
 "gear.jam": {"who": "narrator", "name": "Tott", "text": "Stuck! Gears that all touch each other cannot turn."},
 "gear.bump": {"who": "narrator", "name": "Tott", "text": "These two bump. They need more room."},
 "gear.idle": {"who": "narrator", "name": "Tott", "text": "That gear touches nothing yet."},
 "gear.met": {"who": "narrator", "name": "Tott", "text": "It turns the right way. The lamp is gold."},
 "line.nothing": {"who": "narrator", "name": "Tott", "text": "Nothing there. I will hold my brush up."},
 "line.tired": {"who": "narrator", "name": "Tott", "text": "I am dizzy. The doll never reached the end."},
 "line.close": {"who": "narrator", "name": "Tott", "text": "Nearly. The faint toys show what is missing."},
 "line.match": {"who": "narrator", "name": "Tott", "text": "Just like the order. Well matched."},
 "bonus.intro": {"who": "narrator", "name": "Tott", "text": "Another crate has come. Will the pattern still work?"},
 "bonus.ok": {"who": "narrator", "name": "Tott", "text": "It works on any crate. That is a good pattern."},
 "bonus.differs": {"who": "narrator", "name": "Tott", "text": "This crate is different. Look closely at what changed."},
 "shelf.old": {"who": "narrator", "name": "Ylva", "text": "These came from the old workshop shelf. They are yours."},
 "hub.say": {"who": "narrator", "name": "", "text": "Where shall we work?"},
 "bench.say": {"who": "narrator", "name": "Tott", "text": "Make any toy you like. Put it on your shelf."},
 "freeline.say": {"who": "narrator", "name": "Tott", "text": "Any row, any tiles. I do what the tiles say."},
 "garden.say": {"who": "narrator", "name": "Tott", "text": "Gears, as many as you like. Watch them turn."},
 "wall.say": {"who": "narrator", "name": "Ylva", "text": "Every pattern you wrote hangs here. Tap one to watch."},
 "sleigh.say": {"who": "narrator", "name": "Ylva", "text": "Every parcel you made is on the sleigh."},
 "p01.teach": {"who": "narrator", "name": "Tott", "text": "Now I will do it by myself. Watch."},
 "load.done": {"who": "narrator", "name": "Ylva", "text": "All aboard. Tott has tucked a blanket round them."},
 "end.spare": {"who": "mia", "name": "Mia", "text": "A shiny horse! Look how it shines!"},
 "end.seat": {"who": "tristan", "name": "Tristan", "text": "Who made this one? Thank you!"},
 "w.sequence": {"who": "narrator", "name": "", "text": "Sequence: steps done one after another, in order."},
 "w.attribute": {"who": "narrator", "name": "", "text": "Attribute: something you can tell about a toy, like colour."},
 "w.tomte": {"who": "narrator", "name": "", "text": "Tomte: a little helper who looks after a farm or workshop."},
 "w.gear": {"who": "narrator", "name": "", "text": "Gear: a wheel with teeth. Touching teeth turn each other."},
 "w.idler": {"who": "narrator", "name": "", "text": "Idler: a middle gear that only changes the direction."},
 "w.loop": {"who": "narrator", "name": "", "text": "Loop: doing something again and again."},
 "w.nested": {"who": "narrator", "name": "", "text": "Nested: a loop inside a loop, like dolls in dolls."},
 "w.bug": {"who": "narrator", "name": "", "text": "Bug: a small mistake hiding in a pattern. Finding it is debugging."},
 "w.if": {"who": "narrator", "name": "", "text": "If: a question that picks what happens next."},
 "w.ratio": {"who": "narrator", "name": "", "text": "Ratio: turns of one wheel for each turn of another."},
 "w.shaft": {"who": "narrator", "name": "", "text": "Shaft: a rod that makes two gears turn as one."},
 "w.rosemaling": {"who": "narrator", "name": "", "text": "Rosemaling: flowers painted on wood, a craft from Norway."},
 "w.lacquer": {"who": "narrator", "name": "", "text": "Lacquer: a hard, shiny paint made of many thin coats."},
 "w.aurora": {"who": "narrator", "name": "", "text": "Aurora: particles from the Sun make the high air glow."}
}
}
```

**Interface labels** (icon plus word, at most three words; every label is also the control's accessible name): Home, Begin, Continue, New game, Free play, Hint, Play, Step, Undo, Clear, Sound, Voice, Read again, Teach Tott, Next night, Stay and look, Keep going, Rest here, Wrap, Keep it on my shelf, Put it in the sleigh, Mend it now, Send it as it is, Make one now, Leave the seat empty, Yes, Otherwise, Repeat, Look, Until the end, Cloth, Another crate, Grown-ups, Toy Bench, Free Line, Gear Garden, Sleigh, Wall, Words I know, Put on my shelf, Hang on the wall.

### 2.6 Loading: the giving ritual

After the last puzzle of a night, a table appears in the loading yard (6.9) with that night's parcels, one for each puzzle, each a brown paper bundle with a different folk-print wrapper and the first toys of its row peeking out. Instruction `load.1` (shown and spoken once per night). She ties each parcel by tapping it: a ribbon winds round (700 ms; tap again to change the ribbon colour red, blue or gold, the colour is saved), then she drags it to the sleigh, or taps the sleigh, and it settles on the load. All parcels are loose and any order works. When all are aboard, `load.done`. The scene never times out. On gear nights (2 and 5) the parcels first roll off the line (`c2.run`, `c5.run`; the line runs by itself for about 6 seconds; Next is always available). Night 4 contains the chipped horse choice here; night 2 contains the spare horse choice here.

### 2.7 Resting scenes and pacing

The **rest** scene is a framed picture of the sleigh yard at the night's own time of day, with the sleigh and what she has loaded. The line `rest.N` is spoken. Three equal tablets, same size, same weight, at the bottom: **Stay and look** (opens the Sleigh visit, the Wall, or both as small tablets), **Next night** (starts the next opening only when tapped), **Free play** (opens the workshop hub). After night 6 the rest scene is replaced by the ending (2.8).

**The soft pause.** After about three nights in one sitting (count of nights finished since the page was opened; not saved), the rest scene shows once more, below the line, `pause.1` and two tablets: **Rest here** (goes Home through `onHome`) and **Keep going**. It is offered once per sitting and never again until the page is reloaded.

### 2.8 The ending

After the seat choice: the ending scene is a short picture-book (6.9, scene "ending"): the sleigh on the ice at blue noon under aurora (`end.1`, `end.2`), the far shore with lanterns, Mommy and Daddy holding them (`end.3`, `end.4`), the children at the shore lifting out parcels (`end.5` to `end.8`; `end.spare` and `end.seat` when they apply), then back in the workshop, Ylva's hands warm (rose tint), the tomte's bowl of porridge on the bench (`end.9`, `end.10`), the last picture: a lit window across the ice and a child opening a parcel (`end.11`). The word seals `lacquer` and `aurora` are earned here. Then the same three tablets as every rest scene (Stay and look, Free play, and Next night becomes **Begin the story again** which asks the New-game question). The story state stays `ended: true`; all puzzles stay open; Continue on the title goes to the hub.

### 2.9 Words I know

A word seal is a small round gold seal with an engraved picture and the word, earned at the moment it is first used (the line is spoken and a seal drops onto a ribbon at the top of the Wall). The Wall shows all earned seals; tapping one speaks its line. 14 words, one short sentence each (lines `w.*`). Facts checked:
- A tomte is a Nordic household helper in folk tales, drawn with a red cap. True.
- Gears: touching gears turn in opposite directions; a gear with 24 teeth turns a gear with 8 teeth three times for its own one turn; a gear in the middle (an idler) changes the direction but not the speed; three gears that all touch cannot turn. All true and computed by `gears.mjs`.
- Ratio and shaft: speeds multiply through a compound pair. True.
- Rosemaling is traditional decorative painting of flowers on wood from Norway. True.
- Lacquer is a hard, shiny finish made of many thin coats. True.
- Aurora is made when charged particles from the Sun strike gases in the high air. True; the line is simplified to "particles from the Sun make the high air glow".
- The polar night: above the Arctic Circle the sun stays below the horizon for weeks around midwinter, with a blue twilight around noon. True.

### 2.10 The grown-ups' note

Opened by a small book icon (64 px, top-right of the title) or by a 1.2 second long-press on the game name; it opens a framed scroll over the title with a close tablet. Text (not spoken, no word limit):

- **What this teaches.** First programming without a screen full of code: a sequence of steps (order matters), loops (repeat), a question that picks what happens (if), and finding a mistake by stepping through (debugging). Toy attributes (kind, colour, marks) are the data. Gears: touching gears turn opposite ways, idlers, tooth ratio and speed, shafts. It also practises close comparison with a picture, and mending.
- **A question to talk about.** "Which tile did Tott need twice? Could one tile do the job of two?" or "What happens if you swap two tiles?"
- **Something to do away from the screen.** Wrap something small in paper for someone, or sort a handful of buttons by colour, then by size, saying the rule aloud. A real pair of gears (two jar lids with cardboard teeth) shows the opposite turning.
- **Credits.** Code-drawn art, sound and story made for Audrey. Fonts: Berkshire Swash and Andika (SIL Open Font Licence, files in `public/fonts`). `VOICE_CREDIT` from `src/sound.js`: "The voices are made by a computer (Supertonic 3)."
