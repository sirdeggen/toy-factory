# Toy Factory: design

Binding inputs: `sparkle-studio/docs/BIBLE.md` and the `toy-factory` section of `BRIEFS.md`. This document lets one engineer build the game with no more questions. Every number in section 4 was checked by `docs/proto/verify.mjs`, which reads the puzzle data and the lines straight out of this file (`npm run design:verify`; `--deep` repeats the exhaustive searches, a few minutes).

Status: built (see section 11 for what the build changed in this design). `npm test`, `npm run build`, `npm run design:verify` and the acceptance gate pass.

## 0. The game in ten lines

1. **Toy Factory.** Midwinter in Kallby, a village under the pines. The road to Isby, across the frozen fjord, is buried in snow, so no toys will come. Ylva the toymaker cannot paint any more; Audrey and the workshop tomte Tott make the toys, six nights before Midwinter Eve.
2. **The pattern machine** teaches first programming. Tott paints a row of toys. Audrey lays carved tiles on a rail (Paint, Dab, Flower, Next, then Repeat dolls, If lamps, Cloth, Until the end) and Tott does exactly that, toy after toy. Everything is first done by hand, then written down as tiles.
3. **The gearbox** teaches gear direction and speed. A crank turns with the wind; Audrey puts gears on brass pegs so a drum, a brush wheel or the carriage turns the right way at the right speed. Touching gears turn opposite ways; an odd ring jams; a chain multiplies speeds.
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
| Real words, true facts | sequence, attribute, gear, idler, loop, nested, bug, if, ratio, chain, tomte, rosemaling, lacquer, aurora (section 2.9). Gear facts are computed by the same rules the game runs (section 3.2). |
| Virtue through action | Section 2.2. |
| No grind, no streaks, no timers | None exist. The only repeated thing is the hint button, and it costs nothing. After about three nights in one sitting the story offers a pause once. |

### 1.3 How this look differs from its neighbours

| Neighbour | Close in | Toy Factory differs by |
|---|---|---|
| maestro (black, champagne gold, burgundy) | black, gold, red | Maestro is Art Deco: sunbursts, spotlights, elongated figures, velvet. Toy Factory is folk art: hand-brushed C-scroll flowers, symmetrical carved door-plates, round-cheeked painted figures, white and sky blue as strong as gold. No sunburst, no beams, no velvet. |
| sparkle-pop-sky (aurora, pine silhouettes, lanterns) | aurora, pines | There the whole game is soft luminous gouache outdoors. Here about 85 percent of play is indoors in a lit workshop; aurora is crisp painted bands seen through windows and in the title and ending only, drawn flat with a black keyline, no glow haze, no bubbles. |
| bakery (snowy evening, glossy) | snow, evening, gloss | Bakery is soft volumetric confectionery in pink and mint. Here the gloss is lacquer: hard specular bands on flat painted shapes with black outlines. The ground outside is glazed ice, a deep blue lacquer with a white specular sweep and a drift of snow along its edge. |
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
| 1 Order | Mia | The workshop bench. Evening. Soft snow at the window, lamplight. | Sequence: the order of tiles matters, paint covers what is under it. | Pr Pb Pk (paint), d (dab), f (flower), n (next) | 1 by-hand, 2 two-horses, 3 paint-covers | sequence, attribute, tomte, rosemaling |
| 2 Turning | Luke | The gear cellar under the roof windmill. Night, high wind, stars. | Gears: touching gears turn opposite ways; an idler; an odd ring jams. | gearbox | 4 meet-the-teeth, 5 the-other-way, 6 two-routes | gear, idler |
| 3 Again | Olivia | The painting loft. Deep night, snow tapping the window. | Loops: Repeat (a nesting doll with a bead rod), nested loops, stepping to find bugs. | rep, Step, stop peg | 7 six-dots, 8 whole-row, 9 sleepy-tott, 10 dolls-in-dolls | loop, nested, bug |
| 4 Either-or | Hugh | The sorting hall, a long belt under lanterns. Midnight, clear sky with aurora in the high windows. | If: a lamp that looks at the toy (colour, kind, flower). | if (looks) | 11 flowers-for-red, 12 horse-or-rooster, 13 three-ways | if |
| 5 Quick and slow | Bella | The crank tower. Dawn light, a fierce wind. | Gear speed: ratio, only the first and last gear set it; a chain lets two stages multiply. | gearbox with speeds and chains | 14 quicker-wheel, 15 two-speeds, 16 nine-turns | ratio, chain |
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

All spoken or shown lines live in one block so that the lint can check them. `who` is a speaker id from `SPEAKERS` in `src/voice/speakers.js` (`narrator` for Ylva and Tott, with `name` for the plaque, or a cast id for a child reading a letter). Each line is shown as short text and spoken with `speech.speak(text, { who })`; tapping the text or the speaker icon repeats it. `long: true` would allow up to 16 words and is not used.

Every line carries an `on` field that says exactly when it plays; the lint rejects a line without one, so no line is an orphan. Two rules apply to all of them: a line is spoken the first time its trigger happens (puzzle lines are `pNN.intro` on entering and `pNN.done` on the first match; later matches of a solved puzzle use `line.match`), and tapping the plaque text or the speaker icon repeats the line shown. Word seals (`w.*`) are earned and spoken at these moments (the same text is in each line's `on`):

| Word | Earned when |
|---|---|
| tomte | after `c1.3`, when Tott is introduced |
| attribute | puzzle 1 matches for the first time |
| rosemaling | the first Flower is placed (puzzle 3) |
| sequence | puzzle 3 matches |
| gear | puzzle 4 matches |
| idler | puzzle 5 matches |
| loop | puzzle 7 matches |
| bug | puzzle 9 matches |
| nested | puzzle 10 matches |
| if | puzzle 11 matches |
| ratio | puzzle 14 matches |
| chain | puzzle 16 matches |
| lacquer | `c6.end.1`, when the sleigh is complete |
| aurora | `end.2` |

Respellings for the voice: `Ylva` as `Ill-vah`, `Tott` as `Tot`, `tomte` as `tom-tuh`, `Kallby` as `Kall-bee`, `Isby` as `Ees-bee`.

```json lines
{
"lines": {
 "title.say": {"who": "narrator", "name": "", "text": "Toy Factory. Careful toys for Isby.", "on": "the title appears (once per page load, before any tap)"},
 "confirm.say": {"who": "narrator", "name": "", "text": "Begin again? The old story will be put away.", "on": "the New game question opens"},
 "pr.1": {"who": "narrator", "name": "", "text": "In the far north, the winter sun may not rise for weeks.", "on": "prologue panel 1"},
 "pr.2": {"who": "narrator", "name": "", "text": "Kallby is a small village under the pines.", "on": "prologue panel 2"},
 "pr.3": {"who": "narrator", "name": "", "text": "Across the frozen fjord is Isby. Snow has buried its road.", "on": "prologue panel 3"},
 "pr.4": {"who": "narrator", "name": "", "text": "No cart can cross. No toys will come this winter.", "on": "prologue panel 4"},
 "pr.5": {"who": "narrator", "name": "", "text": "Unless someone makes them. Six nights remain until Midwinter Eve.", "on": "prologue panel 5"},
 "c1.1": {"who": "narrator", "name": "", "text": "Ylva the toymaker lives in the old workshop.", "on": "night 1 opening, beat 1"},
 "c1.2": {"who": "narrator", "name": "Ylva", "text": "My hands are too stiff to paint any more.", "on": "night 1 opening, beat 2"},
 "c1.3": {"who": "narrator", "name": "", "text": "This is Tott. He is a tomte, a small helper.", "on": "night 1 opening, beat 3"},
 "c1.4": {"who": "narrator", "name": "Tott", "text": "I paint what the tiles say. Nothing more, nothing less.", "on": "night 1 opening, beat 4"},
 "c1.5": {"who": "mia", "name": "Mia", "text": "Dear Audrey. Our road is under snow. Could you send horses?", "on": "night 1 opening, beat 5"},
 "c1.6": {"who": "narrator", "name": "Ylva", "text": "Tonight, one horse. Paint it with your own hands.", "on": "night 1 opening, beat 6"},
 "p01.intro": {"who": "narrator", "name": "Tott", "text": "Show me with your hands. Tap a paint pot.", "on": "entering puzzle 1"},
 "p01.hand": {"who": "narrator", "name": "Tott", "text": "Look. Each thing you do becomes a tile.", "on": "the first tile is laid by hand in puzzle 1"},
 "p01.done": {"who": "narrator", "name": "Tott", "text": "Red! I wrote it down. Now I can do it too.", "on": "puzzle 1 matches for the first time"},
 "p02.intro": {"who": "narrator", "name": "Tott", "text": "Two blue horses. Tap Next to move along.", "on": "entering puzzle 2"},
 "p02.done": {"who": "narrator", "name": "Tott", "text": "Two blue horses, one after the other.", "on": "puzzle 2 matches for the first time"},
 "p03.intro": {"who": "narrator", "name": "Tott", "text": "Blue, two dots, a flower. Mind the old red dot.", "on": "entering puzzle 3"},
 "p03.done": {"who": "narrator", "name": "Tott", "text": "Paint covers what is under it. Order matters.", "on": "puzzle 3 matches for the first time"},
 "load.1": {"who": "narrator", "name": "Ylva", "text": "Tie a ribbon on each parcel. Set it on the sleigh.", "on": "the loading scene opens (once per night)"},
 "c1.end": {"who": "narrator", "name": "Tott", "text": "Steps in the right order are called a sequence.", "on": "after load.done on night 1"},
 "rest.1": {"who": "narrator", "name": "", "text": "Night one is done. Mia's parcels are on the sleigh.", "on": "the rest scene after night 1"},
 "c2.1": {"who": "narrator", "name": "", "text": "Second night. The wind is steady and strong.", "on": "night 2 opening, beat 1"},
 "c2.2": {"who": "narrator", "name": "Ylva", "text": "The Great Crank turns with the wind. Gears carry it on.", "on": "night 2 opening, beat 2"},
 "c2.3": {"who": "narrator", "name": "Tott", "text": "But the gears are loose. Nothing is touching.", "on": "night 2 opening, beat 3"},
 "c2.4": {"who": "luke", "name": "Luke", "text": "Dear Audrey. Could we have some roosters, please?", "on": "night 2 opening, beat 4"},
 "p04.intro": {"who": "narrator", "name": "Tott", "text": "The drum must turn like the crank. Pick the gear that fits.", "on": "entering puzzle 4"},
 "p04.done": {"who": "narrator", "name": "Tott", "text": "Touching gears turn opposite ways. The middle one turns it back.", "on": "puzzle 4 matches for the first time"},
 "p05.intro": {"who": "narrator", "name": "Tott", "text": "Now the drum must turn the other way.", "on": "entering puzzle 5"},
 "p05.done": {"who": "narrator", "name": "Tott", "text": "Two gears between. The last one turns the other way.", "on": "puzzle 5 matches for the first time"},
 "p06.intro": {"who": "narrator", "name": "Tott", "text": "The drum turns like clock hands. The brush turns back.", "on": "entering puzzle 6"},
 "p06.done": {"who": "narrator", "name": "Tott", "text": "Two routes, one crank. Each wheel turns its own way.", "on": "puzzle 6 matches for the first time"},
 "c2.run": {"who": "narrator", "name": "Tott", "text": "The line runs! Look at the roosters roll out.", "on": "the line runs after puzzle 6"},
 "c2.end": {"who": "narrator", "name": "Tott", "text": "A gear in the middle is called an idler.", "on": "after load.done on night 2"},
 "rest.2": {"who": "narrator", "name": "", "text": "Night two is done. The wheels turn the right ways.", "on": "the rest scene after night 2"},
 "spare.1": {"who": "narrator", "name": "", "text": "One horse rolled out last, shinier than all the rest.", "on": "the spare horse rolls out (night 2, after c2.run)"},
 "spare.2": {"who": "narrator", "name": "Tott", "text": "It is the best one yet. What shall we do with it?", "on": "right after spare.1"},
 "spare.kept": {"who": "narrator", "name": "Tott", "text": "A horse for your shelf. It will look lovely there.", "on": "Keep it on my shelf is chosen"},
 "spare.gave": {"who": "narrator", "name": "Tott", "text": "Into the sleigh it goes. Someone will love it.", "on": "Put it in the sleigh is chosen"},
 "c3.1": {"who": "narrator", "name": "", "text": "Third night. Snow taps on the workshop window.", "on": "night 3 opening, beat 1"},
 "c3.2": {"who": "olivia", "name": "Olivia", "text": "Dear Audrey. Our horses would like six dots each. Thank you.", "on": "night 3 opening, beat 2"},
 "c3.3": {"who": "narrator", "name": "Tott", "text": "Six dots, one by one, is slow.", "on": "night 3 opening, beat 3"},
 "c3.4": {"who": "narrator", "name": "Tott", "text": "Tiles can repeat. Look, a nesting doll with a bead rod.", "on": "night 3 opening, beat 4"},
 "p07.intro": {"who": "narrator", "name": "Tott", "text": "Six dots on one horse. Put the dab inside the doll.", "on": "entering puzzle 7"},
 "p07.done": {"who": "narrator", "name": "Tott", "text": "Six dots from one tile. That is a loop.", "on": "puzzle 7 matches for the first time"},
 "p08.intro": {"who": "narrator", "name": "Tott", "text": "Six horses in a row. Let the doll carry my brush along.", "on": "entering puzzle 8"},
 "p08.done": {"who": "narrator", "name": "Tott", "text": "Six horses, one pattern. The loop carried the brush.", "on": "puzzle 8 matches for the first time"},
 "p09.intro": {"who": "narrator", "name": "Tott", "text": "I painted half asleep. Press Step and watch me.", "on": "entering puzzle 9"},
 "p09.done": {"who": "narrator", "name": "Tott", "text": "Two bugs found and mended. Debugging is careful looking.", "on": "puzzle 9 matches for the first time"},
 "p10.intro": {"who": "narrator", "name": "Tott", "text": "Five dots on each doll. A doll can hold a doll.", "on": "entering puzzle 10"},
 "p10.done": {"who": "narrator", "name": "Tott", "text": "Dolls inside dolls. A loop inside a loop.", "on": "puzzle 10 matches for the first time"},
 "c3.end": {"who": "narrator", "name": "Ylva", "text": "A careful hand makes a toy that lasts.", "on": "after load.done on night 3"},
 "rest.3": {"who": "narrator", "name": "", "text": "Night three is done. The sleigh is filling up.", "on": "the rest scene after night 3"},
 "c4.1": {"who": "narrator", "name": "", "text": "Fourth night. The toys on the belt come in all colours.", "on": "night 4 opening, beat 1"},
 "c4.2": {"who": "hugh", "name": "Hugh", "text": "Dear Audrey. Could the red ones have flowers, please?", "on": "night 4 opening, beat 2"},
 "c4.3": {"who": "narrator", "name": "Tott", "text": "I cannot tell red from blue. Unless you give me a question.", "on": "night 4 opening, beat 3"},
 "c4.4": {"who": "narrator", "name": "Tott", "text": "A question tile looks at the toy. Yes, or otherwise.", "on": "night 4 opening, beat 4"},
 "p11.intro": {"who": "narrator", "name": "Tott", "text": "Red toys get a flower. The blue ones stay as they are.", "on": "entering puzzle 11"},
 "p11.done": {"who": "narrator", "name": "Tott", "text": "I asked, and the toy answered. That is an if.", "on": "puzzle 11 matches for the first time"},
 "p12.intro": {"who": "narrator", "name": "Tott", "text": "Horses want blue and dots. Roosters want red and a flower.", "on": "entering puzzle 12"},
 "p12.done": {"who": "narrator", "name": "Tott", "text": "Two answers, two ways. The pattern chose for itself.", "on": "puzzle 12 matches for the first time"},
 "p13.intro": {"who": "narrator", "name": "Tott", "text": "Red gets one dot, blue two, black three. Share the dabs.", "on": "entering puzzle 13"},
 "p13.done": {"who": "narrator", "name": "Tott", "text": "Dabs shared, nothing repeated. Neat work.", "on": "puzzle 13 matches for the first time"},
 "chip.1": {"who": "narrator", "name": "", "text": "A horse bumped the sleigh rail. Its flower has chipped.", "on": "night 4 loading, the horse bumps the rail"},
 "chip.2": {"who": "narrator", "name": "Tott", "text": "We can mend it now, or send it as it is.", "on": "right after chip.1"},
 "chip.mended": {"who": "narrator", "name": "Tott", "text": "Mended. You could not tell it from new.", "on": "the flower is whole again (Done)"},
 "chip.sent": {"who": "narrator", "name": "Tott", "text": "Off it goes, chip and all. The night is short.", "on": "Send it as it is is chosen"},
 "chip.hand": {"who": "narrator", "name": "Tott", "text": "Wipe it with the cloth, then paint the flower.", "on": "the mending scene opens"},
 "chip.cloth": {"who": "narrator", "name": "Tott", "text": "Wipe it clean first.", "on": "the flower is touched before the cloth"},
 "rest.4": {"who": "narrator", "name": "", "text": "Night four is done. Hugh's parcels are aboard.", "on": "the rest scene after night 4"},
 "c5.1": {"who": "narrator", "name": "", "text": "Fifth night. A fierce wind turns the Great Crank faster.", "on": "night 5 opening, beat 1"},
 "c5.2": {"who": "bella", "name": "Bella", "text": "Dear Audrey. We hear the factory is quick. Is it true?", "on": "night 5 opening, beat 2"},
 "c5.3": {"who": "narrator", "name": "Ylva", "text": "Fast or slow, the gears decide.", "on": "night 5 opening, beat 3"},
 "c5.4": {"who": "narrator", "name": "Tott", "text": "A big gear turning a small gear? The small one spins faster.", "on": "night 5 opening, beat 4"},
 "p14.intro": {"who": "narrator", "name": "Tott", "text": "The brush wheel must spin three times for each crank turn.", "on": "entering puzzle 14"},
 "p14.done": {"who": "narrator", "name": "Tott", "text": "Only the first and the last gear set the speed.", "on": "puzzle 14 matches for the first time"},
 "p15.intro": {"who": "narrator", "name": "Tott", "text": "Drum like clock hands. Brush backwards, three times as fast.", "on": "entering puzzle 15"},
 "p15.done": {"who": "narrator", "name": "Tott", "text": "One small gear, in the right place, does it.", "on": "puzzle 15 matches for the first time"},
 "p16.intro": {"who": "narrator", "name": "Tott", "text": "Nine turns for every crank turn. No single pair can do that.", "on": "entering puzzle 16"},
 "p16.done": {"who": "narrator", "name": "Tott", "text": "A chain makes two gears turn together. The stages multiply.", "on": "puzzle 16 matches for the first time"},
 "c5.run": {"who": "narrator", "name": "Tott", "text": "The brush spins swiftly. Parcels roll out.", "on": "the line runs after puzzle 16"},
 "c5.end": {"who": "narrator", "name": "Ylva", "text": "Quick work is fine. Slow work is careful work too.", "on": "after load.done on night 5"},
 "rest.5": {"who": "narrator", "name": "", "text": "Night five is done. The brush wheel spins swiftly.", "on": "the rest scene after night 5"},
 "c6.1": {"who": "narrator", "name": "", "text": "Sixth night. Midwinter Eve is tomorrow.", "on": "night 6 opening, beat 1"},
 "c6.2": {"who": "tristan", "name": "Tristan", "text": "Dear Audrey. We are waiting by the window.", "on": "night 6 opening, beat 2"},
 "c6.3": {"who": "narrator", "name": "Ylva", "text": "Old toys came back from the cold. We mend them.", "on": "night 6 opening, beat 3"},
 "c6.3b": {"who": "narrator", "name": "Ylva", "text": "Nothing in this workshop is thrown away.", "on": "night 6 opening, beat 3b"},
 "c6.4": {"who": "narrator", "name": "Tott", "text": "I will only mend what is broken.", "on": "night 6 opening, beat 4"},
 "p17.intro": {"who": "narrator", "name": "Tott", "text": "Horses: wipe, one dot, a flower. Dolls: just a flower.", "on": "entering puzzle 17"},
 "p17.chip": {"who": "narrator", "name": "Tott", "text": "There is the chipped horse. Let us mend it too.", "on": "entering puzzle 17 when the chipped horse was sent (plays after p17.intro)"},
 "p17.done": {"who": "narrator", "name": "Tott", "text": "Every toy mended, none thrown away.", "on": "puzzle 17 matches for the first time"},
 "p18.intro": {"who": "narrator", "name": "Tott", "text": "Swap red and blue. Black stays. My pattern made everything red.", "on": "entering puzzle 18"},
 "p18.done": {"who": "narrator", "name": "Tott", "text": "Two questions can undo each other. Nesting keeps them apart.", "on": "puzzle 18 matches for the first time"},
 "p19.intro": {"who": "narrator", "name": "Tott", "text": "Blue dolls, three dots and a flower. Only dolls need work.", "on": "entering puzzle 19"},
 "p19.hint": {"who": "narrator", "name": "Tott", "text": "The belt could jump three toys at once.", "on": "the first time a run misses in puzzle 19 while the belt still moves one toy at a time, and with Hint rung 1 there"},
 "p19.done": {"who": "narrator", "name": "Tott", "text": "The belt jumped, the brush followed. The sleigh is full.", "on": "puzzle 19 matches for the first time"},
 "c6.end.1": {"who": "narrator", "name": "Ylva", "text": "The sleigh has one empty seat at the front.", "on": "after p19.done and load.done"},
 "c6.end.2": {"who": "narrator", "name": "Ylva", "text": "You may fill it with something of your own.", "on": "right after c6.end.1"},
 "c6.gave": {"who": "narrator", "name": "Ylva", "text": "A toy you made yourself. That is the best gift.", "on": "a shelf toy is set in the seat"},
 "c6.none": {"who": "narrator", "name": "Ylva", "text": "The sleigh is full as it is. That is plenty.", "on": "Leave the seat empty is chosen"},
 "end.1": {"who": "narrator", "name": "", "text": "At blue noon, the sleigh slid onto the ice.", "on": "ending beat 1"},
 "end.2": {"who": "narrator", "name": "", "text": "Aurora danced above. The runners sang on the ice.", "on": "ending beat 2"},
 "end.3": {"who": "narrator", "name": "", "text": "On the far shore, lanterns waited in the snow.", "on": "ending beat 3"},
 "end.4": {"who": "mommy", "name": "Mommy", "text": "We lit them so you could find the shore.", "on": "ending beat 4"},
 "end.5": {"who": "mia", "name": "Mia", "text": "Horses! Red ones, blue ones, with dots and flowers. Thank you!", "on": "ending beat 5"},
 "end.6": {"who": "luke", "name": "Luke", "text": "Roosters, with flowers on their wings.", "on": "ending beat 6"},
 "end.7": {"who": "olivia", "name": "Olivia", "text": "Look inside the dolls!", "on": "ending beat 7"},
 "end.8": {"who": "narrator", "name": "", "text": "Hugh, Bella and Tristan carried the parcels home.", "on": "ending beat 8"},
 "end.9": {"who": "narrator", "name": "", "text": "Back at the workshop, Ylva's hands felt warm again.", "on": "ending beat 9"},
 "end.10": {"who": "narrator", "name": "Tott", "text": "A bowl of porridge, with butter, for the tomte? For me?", "on": "ending beat 10"},
 "end.11": {"who": "narrator", "name": "", "text": "Somewhere across the ice, a child is opening a parcel.", "on": "ending beat 11"},
 "pause.1": {"who": "narrator", "name": "Ylva", "text": "The lamps are low. We could rest, and go on tomorrow.", "on": "the rest scene after the third night of a sitting, once"},
 "hint.1": {"who": "narrator", "name": "Tott", "text": "Look here.", "on": "Hint pressed, rung 1"},
 "hint.2": {"who": "narrator", "name": "Tott", "text": "Try this one.", "on": "Hint pressed, rung 2"},
 "hint.3": {"who": "narrator", "name": "Tott", "text": "Let me show you.", "on": "Hint pressed, rung 3"},
 "rail.full": {"who": "narrator", "name": "Tott", "text": "The rail is full. Take a tile off, or use a doll.", "on": "a tile is dropped on a full rail while Repeat is in the chest"},
 "rail.full2": {"who": "narrator", "name": "Tott", "text": "The rail is full. Take a tile off first.", "on": "a tile is dropped on a full rail without Repeat in the chest"},
 "gear.jam": {"who": "narrator", "name": "Tott", "text": "Stuck! These gears pull against each other.", "on": "a train jams"},
 "gear.bump": {"who": "narrator", "name": "Tott", "text": "These two bump. They need more room.", "on": "a gear is dropped where it bumps"},
 "gear.idle": {"who": "narrator", "name": "Tott", "text": "That gear touches nothing yet.", "on": "a gear is placed that touches nothing driven"},
 "gear.met": {"who": "narrator", "name": "Tott", "text": "It turns the right way. The lamp is gold.", "on": "every goal of a gear puzzle is met"},
 "line.nothing": {"who": "narrator", "name": "Tott", "text": "Nothing there. I will hold my brush up.", "on": "a tile runs with no toy under the brush (first time in a run)"},
 "line.tired": {"who": "narrator", "name": "Tott", "text": "I am dizzy. The doll never reached the end.", "on": "a run hits the 600-tile guard"},
 "line.close": {"who": "narrator", "name": "Tott", "text": "Nearly. The faint toys show what is missing.", "on": "a run ends without a match (first time per puzzle visit)"},
 "line.match": {"who": "narrator", "name": "Tott", "text": "Just like the order. Well matched.", "on": "a crate matches again after puzzle NN.done has played"},
 "bonus.intro": {"who": "narrator", "name": "Tott", "text": "Another crate has come. Will the pattern still work?", "on": "Another crate is pressed"},
 "bonus.ok": {"who": "narrator", "name": "Tott", "text": "It works on any crate. That is a good pattern.", "on": "the pattern matches the other crate"},
 "bonus.differs": {"who": "narrator", "name": "Tott", "text": "This crate is different. Look closely at what changed.", "on": "the pattern does not match the other crate"},
 "shelf.old": {"who": "narrator", "name": "Ylva", "text": "These came from the old workshop shelf. They are yours.", "on": "the hub opens once after a v1 migration"},
 "hub.say": {"who": "narrator", "name": "", "text": "Where shall we work?", "on": "the hub opens"},
 "bench.say": {"who": "narrator", "name": "Tott", "text": "Make any toy you like. Put it on your shelf.", "on": "the Toy Bench opens"},
 "freeline.say": {"who": "narrator", "name": "Tott", "text": "Any row, any tiles. I do what the tiles say.", "on": "the Free Line opens (first time per visit)"},
 "garden.say": {"who": "narrator", "name": "Tott", "text": "Gears, as many as you like. Watch them turn.", "on": "the Gear Garden opens"},
 "wall.say": {"who": "narrator", "name": "Ylva", "text": "Every pattern you wrote hangs here. Tap one to watch.", "on": "the Wall opens"},
 "wall.dup": {"who": "narrator", "name": "Ylva", "text": "That pattern already hangs here.", "on": "Hang on the wall is pressed for a pattern that is already on the Wall"},
 "sleigh.say": {"who": "narrator", "name": "Ylva", "text": "Every parcel you made is on the sleigh.", "on": "the Sleigh visit opens"},
 "sleigh.hang": {"who": "narrator", "name": "Ylva", "text": "Tap a toy of yours, then a hook.", "on": "the Sleigh visit opens and her shelf has a toy"},
 "p01.teach": {"who": "narrator", "name": "Tott", "text": "Now I will do it by myself. Watch.", "on": "Teach Tott is pressed in puzzle 1"},
 "load.done": {"who": "narrator", "name": "Ylva", "text": "All aboard. Tott has tucked a blanket round them.", "on": "the last parcel is on the sleigh"},
 "end.spare": {"who": "mia", "name": "Mia", "text": "A shiny horse! Look how it shines!", "on": "after end.5 when the spare horse was given"},
 "end.seat": {"who": "tristan", "name": "Tristan", "text": "Who made this one? Thank you!", "on": "after end.7 when a toy is in the seat"},
 "w.sequence": {"who": "narrator", "name": "", "text": "Sequence: steps done one after another, in order.", "on": "puzzle 3 matches"},
 "w.attribute": {"who": "narrator", "name": "", "text": "Attribute: something you can tell about a toy, like colour.", "on": "puzzle 1 matches for the first time"},
 "w.tomte": {"who": "narrator", "name": "", "text": "Tomte: a little helper who looks after a farm or workshop.", "on": "after c1.3 (Tott is introduced)"},
 "w.gear": {"who": "narrator", "name": "", "text": "Gear: a wheel with teeth. Touching teeth turn each other.", "on": "puzzle 4 matches"},
 "w.idler": {"who": "narrator", "name": "", "text": "Idler: a middle gear that only changes the direction.", "on": "puzzle 5 matches"},
 "w.loop": {"who": "narrator", "name": "", "text": "Loop: doing something again and again.", "on": "puzzle 7 matches"},
 "w.nested": {"who": "narrator", "name": "", "text": "Nested: a loop inside a loop, like dolls in dolls.", "on": "puzzle 10 matches"},
 "w.bug": {"who": "narrator", "name": "", "text": "Bug: a small mistake hiding in a pattern. Finding it is debugging.", "on": "puzzle 9 matches"},
 "w.if": {"who": "narrator", "name": "", "text": "If: a question that picks what happens next.", "on": "puzzle 11 matches"},
 "w.ratio": {"who": "narrator", "name": "", "text": "Ratio: turns of one wheel for each turn of another.", "on": "puzzle 14 matches"},
 "w.rosemaling": {"who": "narrator", "name": "", "text": "Rosemaling: flowers painted on wood, a craft from Norway.", "on": "the first Flower is placed (puzzle 3)"},
 "w.lacquer": {"who": "narrator", "name": "", "text": "Lacquer: a hard, shiny paint made of many thin coats.", "on": "c6.end.1 (the sleigh is complete)"},
 "w.aurora": {"who": "narrator", "name": "", "text": "Aurora: particles from the Sun make the high air glow.", "on": "end.2"},
 "w.chain": {"who": "narrator", "name": "", "text": "Chain: a loop of links that makes two gears turn together.", "on": "puzzle 16 matches"}
}
}
```

**Interface labels** (icon plus word, at most three words; every label is also the control's accessible name): Home, Begin, Continue, New game, Free play, Hint, Play, Step, Undo, Clear, Sound, Voice, Repeat (accessible name Read again), Teach Tott, Next night, Stay and look, Keep going, Rest here, Wrap, Keep it on my shelf, Put it in the sleigh, Mend it now, Send it as it is, Make one now, Leave the seat empty, Yes, Otherwise, Repeat, Look, Until the end, Cloth, Another crate, Grown-ups, Toy Bench, Free Line, Gear Garden, Sleigh, Wall, Words I know, Put on my shelf, Hang on the wall.

### 2.6 Loading: the giving ritual

After the last puzzle of a night, a table appears in the loading yard (6.9) with that night's parcels, one for each puzzle, each a brown paper bundle with a different folk-print wrapper and the first toys of its row peeking out. Instruction `load.1` (shown and spoken once per night). She ties each parcel by tapping it: a ribbon winds round (700 ms; tap again to change the ribbon colour red, blue or gold, the colour is saved), then she drags it to the sleigh, or taps the sleigh, and it settles on the load. All parcels are loose and any order works. When all are aboard, `load.done`. The scene never times out. On gear nights (2 and 5) the parcels first roll off the line (`c2.run`, `c5.run`; the line runs by itself for about 6 seconds; Next is always available). Night 4 contains the chipped horse choice here; night 2 contains the spare horse choice here.

### 2.7 Resting scenes and pacing

The **rest** scene is a framed picture of the sleigh yard at the night's own time of day, with the sleigh and what she has loaded. The line `rest.N` is spoken. Three equal tablets, same size, same weight, at the bottom: **Stay and look** (opens the Sleigh visit, the Wall, or both as small tablets), **Next night** (starts the next opening only when tapped), **Free play** (opens the workshop hub). After night 6 the rest scene is replaced by the ending (2.8).

**The soft pause.** After about three nights in one sitting (count of nights finished since the page was opened; not saved), the rest scene shows once more, below the line, `pause.1` and two tablets: **Rest here** (goes Home through `onHome`) and **Keep going**. It is offered once per sitting and never again until the page is reloaded.

### 2.8 The ending

After the seat choice: the ending scene is a short picture-book (6.9, scene "ending"): the sleigh on the ice at blue noon under aurora (`end.1`, `end.2`), the far shore with lanterns, Mommy and Daddy holding them (`end.3`, `end.4`), the children at the shore lifting out parcels (`end.5` to `end.8`; `end.spare` and `end.seat` when they apply), then back in the workshop, Ylva's hands warm (rose tint), the tomte's bowl of porridge on the bench (`end.9`, `end.10`), the last picture: a lit window across the ice and a child opening a parcel (`end.11`). The word seal `aurora` is earned here (`lacquer` just before, when the sleigh is complete). Then the same three tablets as every rest scene (Stay and look, Free play, and Next night becomes **Begin the story again** which asks the New-game question). The story state stays `ended: true`; all puzzles stay open; Continue on the title goes to the hub.

### 2.9 Words I know

A word seal is a small round gold seal with an engraved picture and the word, earned at the moment listed in 2.5 (the line is spoken and a seal drops onto a ribbon at the top of the Wall). The Wall shows all earned seals; tapping one speaks its line. 14 words, one short sentence each (lines `w.*`). Facts checked:
- A tomte is a Nordic household helper in folk tales, drawn with a red cap. True.
- Gears: touching gears turn in opposite directions; a gear with 24 teeth turns a gear with 8 teeth three times for its own one turn; a gear in the middle (an idler) changes the direction but not the speed; three gears that all touch cannot turn. All true and computed by `gears.mjs`.
- Ratio and chain: a chain between two equal sprockets keeps direction and speed, so two gear stages one after the other multiply. True.
- Rosemaling is traditional decorative painting of flowers on wood from Norway. True.
- Lacquer is a hard, shiny finish made of many thin coats. True.
- Aurora is made when charged particles from the Sun strike gases in the high air. True; the line is simplified to "particles from the Sun make the high air glow".
- The polar night: above the Arctic Circle the sun stays below the horizon for weeks around midwinter, with a blue twilight around noon. True.

### 2.10 The grown-ups' note

Opened by a small book icon (64 px, top-right of the title) or by a 1.2 second long-press on the game name; it opens a framed scroll over the title with a close tablet. Text (not spoken, no word limit):

- **What this teaches.** First programming without a screen full of code: a sequence of steps (order matters), loops (repeat), a question that picks what happens (if), and finding a mistake by stepping through (debugging). Toy attributes (kind, colour, marks) are the data. Gears: touching gears turn opposite ways, idlers, tooth ratio and speed, chains. It also practises close comparison with a picture, and mending.
- **A question to talk about.** "Which tile did Tott need twice? Could one tile do the job of two?" or "What happens if you swap two tiles?"
- **Something to do away from the screen.** Wrap something small in paper for someone, or sort a handful of buttons by colour, then by size, saying the rule aloud. A real pair of gears (two jar lids with cardboard teeth) shows the opposite turning.
- **Credits.** Code-drawn art, sound and story made for Audrey. Fonts: Berkshire Swash and Andika (SIL Open Font Licence, files in `public/fonts`). `VOICE_CREDIT` from `src/sound.js`: "The voices are made by a computer (Supertonic 3)."

## 3. Core interaction, rules, feedback, control of error, hints

### 3.1 The pattern machine (rules; `docs/proto/vm.mjs` is the reference)

**Toys and attributes.** A toy has four attributes: `kind` (H horse, R rooster, D nesting doll), `colour` (`.` bare wood, `r` red, `b` blue, `k` black), `dots` (0 to 8 white dots) and `flower` (0 or 1, a gold rosemaling flower). Text form `Hr3f` = red horse, three dots, flower; `H.0-` = bare horse. Every colour also carries a painted emblem on the toy's chest (red = heart, blue = drop, black = moon, bare = nothing) so colour is never the only cue.

**The row and the carriage.** A crate is a row of 1 to 10 toys standing on the belt, read from left to right. Tott rides a little carriage on a toothed rack above the row; his brush hangs over one toy, `p` (starting at the first toy). One run of a pattern is deterministic.

**Tiles.**

| Tile | Picture | Effect on the toy under the brush (if there is none, nothing happens and Tott holds his brush up) |
|---|---|---|
| `Pr` `Pb` `Pk` Paint | brush in a red, blue or black pot | colour becomes that colour; dots and flower are **covered** (set to 0) |
| `d` Dab | a white dot on a stick | dots + 1 (at most 8; a full saddle ignores more) |
| `f` Flower | a gold rosemaling flower | flower becomes 1 (doing it twice changes nothing) |
| `c` Cloth | a rolled cloth (night 6) | dots and flower become 0, colour is kept |
| `n` Next | a cog with an arrow | the carriage moves `step` toys (see belt step; 1 at the start) |
| `xN( ... )` Repeat | an open nesting doll with a bead rod (night 3) | does the tiles inside N times, N from 2 to 8 |
| `E( ... )` Until the end | a doll with a flag (night 6) | repeats the inside while a toy is under the brush; at most 24 laps |
| `?c=r( yes \| no )` If | a lamp with an eye and two rooms (night 4) | looks at the toy under the brush; if the look matches, does Yes, otherwise No. Looks: colour (red, blue, black, bare), kind (horse, rooster, doll), has a flower. No toy under the brush: Otherwise. Either room may be empty. |

Tiles nest: a repeat or an if may hold any tiles, including more repeats and ifs. **The budget** is the number of tiles on the rail, a frame counting as one tile plus what it holds. It is the length of the carved rail (shown as brass pegs) and is part of each puzzle's data. After 600 executed tiles Tott is "tired" (`line.tired`) and stops, so nothing can loop forever; a repeat with too many laps is harmless (laps with no toy under the brush do nothing). **The result** is the row after the pattern ends compared with the Order; every toy must match in all four attributes.

**The belt step.** `n` moves the carriage by `step`. The step is **1 until the gearbox gives another**: with no gear driving the carriage pinion (or in any puzzle without a gearbox) it is +1. In the final puzzle, when a gear train drives the pinion, the step is the pinion's signed speed if that is a whole number from 1 to 3 (clockwise moves the carriage right, anticlockwise left; the speed is how many toys it jumps); any other driven speed leaves the carriage still (`n` does nothing, Tott shrugs). If the step is negative the brush starts over the last toy. On the board of puzzle 19 the only driven speed that can be reached is +3, so the choice she really has is step 1 (leave the gears out) or step 3 (build the train); `verify.mjs` prints the reachable steps and asserts that only step 3 fits the rail.

**Another crate.** Some puzzles carry a second crate with the same rule (`bonus` in the data). After the puzzle is matched, a small tablet **Another crate** offers it; if the pattern does not match it, nothing is lost, the ghosts show what differs and Tott says `bonus.differs`; if it does, `bonus.ok`. It is never required. Puzzle 17 has two required crates in `crates` itself (4 and 9 toys), so `Until the end` is needed.

**Hand mode.** Puzzles 1 and 2 start in hand mode (and the chip mending; any line puzzle can switch it on with the **Hand** tablet) a tool on the bench acts directly on the toy under the brush: tapping a paint pot, the dab stick, the flower, Next, or Cloth does the thing at once with its animation **and** lays the matching tile at the end of the rail ("Look. Each thing you do becomes a tile." `p01.hand`). When the row matches the Order, a **Teach Tott** tablet pulses; tapping it resets the row and Tott runs the written rail alone (`p01.teach`); the match on that second run counts as solving. Hand actions respect the budget.

### 3.2 The gearbox (rules; `docs/proto/gears.mjs`)

**Geometry in lattice units.** The brass plate has pegs at whole-number coordinates. A gear has a size r in {1, 2, 3} and 8r teeth (8, 16 or 24); its pitch radius is r units. Two gears on pegs at distance d: if d = r1 + r2 their teeth **mesh**; if d < r1 + r2 they **bump** (the dropped gear hops back with a wood knock, `gear.bump`); if d > r1 + r2 they do not touch (`gear.idle` when a gear touches nothing driven). A post is a fixed iron pillar of radius 1 at a lattice point; a gear whose disc overlaps a post bumps. Pegs in a diagonal (3,4) offset let a 16-tooth and a 24-tooth gear mesh at distance 5.

**Turning.** The crank (driver) turns at 1 turn per beat, clockwise (+1) or anticlockwise (-1). A gear meshing a turning gear turns the opposite way, at speed (its neighbour's speed) x (neighbour teeth) / (own teeth). Speeds are exact fractions of crank turns. **Two pegs joined by a chain** (data `links`; a loop of gold links drawn behind the plate round two hidden sprockets of equal size) make the gears on them turn together at the same speed and in the same direction, which is exactly what a chain between equal sprockets does. A ring of gears is **jammed** when its demands cannot all be met: an odd ring of meshing gears (for example 8, 16 and 24 teeth at the corners of a 3-4-5 triangle), or a ring closed through a chain whose speeds disagree. The whole ring shudders and nothing in it turns (`gear.jam`).

**Facts the narration may use, all computed by `gears.mjs`:** touching gears turn opposite ways; a middle gear (idler) changes the direction but not the speed; the speed of the last gear depends only on the first and last gear (24-tooth drives 8-tooth: three turns), not on the ones between; a chain multiplies two stages (24 to 8 to a chain to 24 to 8: nine turns); an odd ring jams.

**Goals.** A goal names a peg that must turn: a direction (clockwise like clock hands, or anticlockwise), a speed (turns per crank turn, exactly), or both. A fixed load (the belt drum, the brush wheel) is a gear that is already on its peg. A spindle (the carriage pinion, the quick brush) is a peg that takes whatever gear she puts on it. The goal lamp beside the load shows a gold sun while the goal is met and holds for 1.5 seconds before the puzzle counts as solved.

**What can be placed.** The tray has a limited number of gears of each size. Gears from the tray can be put on any free peg; a gear that touches nothing driven is allowed (it just sits). Nothing breaks and nothing is ever refused except a bump (it hops back) and a jam (it shudders). In the final puzzle the carriage pinion speed becomes the belt step (3.1).

### 3.3 The Line scene: hands, tiles and the rail

Layout is in 6.9. Targets: every tile, tablet, peg and swatch is at least 64 px, the main actions (Play, Teach Tott, Begin) 84 px; tiles on the rail shrink to 64 px only when the rail would not fit. All input is pointer events (`pointerdown/move/up` on one overlay per scene, `touch-action: none`), so mouse drags (the gate) and fingers behave the same.

**The chest.** A lacquered tray holds one stack of each tile the puzzle offers. Tiles are door-plate shaped (6.8), 76 x 92 px, with the picture on top and the word under it. A stack is infinite: lifting a tile copies it. Frames (Repeat, If, Until the end) are bigger plates with a hollow inside.

**Placing a tile, by dragging.** Press a chest tile: it lifts (scale 1.08, 3 degree tilt, soft shadow, `tick` sound). Drag: every place where it could go glows as a gold caret on the rail (between tiles, at the ends, inside frames' rooms). The nearest caret within 56 px (the **magnet**) brightens and the tile leans toward it; release inserts it there. Released farther than that, but over the rail, it goes to the end of the rail; released anywhere else it flies back to the chest and nothing happens. The tiles on the rail glide apart (160 ms) to make room.

**Hand mode and the tap.** With hand mode on, tapping a chest tile **uses** it at once on the toy and lays its tile on the rail; dragging it to the rail only **places** it (no action until Play). With hand mode off (every puzzle from 3 on unless she switches it on), a tap selects, as below.

**Placing a tile, by tap, tap.** Tap a chest tile: it lifts and stays selected (gold outline, hint line "Tap a place on the rail"), all carets pulse softly. Tap a caret, or anywhere on the rail (end), or inside a frame's room: it lands. Tap the same chest tile again, or the chest, to put it down. A selected tile stays selected after landing for a quick second copy only if it was tapped twice (double tap on a chest tile keeps it "held" for repeated placing; tapping empty wall releases).

**Moving and removing.** A tile on the rail can be dragged to another caret (same magnet rule), or tapped to select it (lifted, with two small 64 px tablets under it: **Take off** and, for frames, nothing else) then tapped onto a caret to move it. Dragging a tile off the rail to the chest, or tapping **Take off**, returns it. A frame is moved or removed **with everything inside it**. **Undo** (64 px, left of Play) steps back through every change of the rail (unlimited); **Clear** sweeps the rail empty and is itself undoable.

**Frames.** *Repeat*: an open doll whose front is a window onto its own mini rail, with a bead rod above it (8 beads; tap a bead to set N to that bead's number; the lit beads count; the doll's belly shows the number in Berkshire Swash). Dropping a Repeat onto a run of tiles does not capture them; tiles are dragged into the doll's room. *If*: a plate with a round lamp socket at the left and two rooms, **Yes** (a bright lamp) and **Otherwise** (a dim lamp). Tap the socket: a popover of 64 px swatches (the puzzle's `looks`) opens; or drag a swatch from the chest's second shelf onto the socket. An empty lamp socket acts as always Otherwise and glows softly to say it needs a look. *Until the end*: a doll with a flag.

**The rail is full.** The empty places of the rail show the budget: each is a faint numbered doll, and as tiles go on, the dolls make way. Dropping one more tile than the budget makes it bounce off the rail edge with a wood knock and Tott says `rail.full` (if a Repeat is in the chest) or `rail.full2`. Nothing is lost.

**Playing.** **Play** (84 px, red lacquer, a running horse) resets the row (toys slide back to their starting looks, 300 ms) and runs the rail. The tile being done glows gold and its effect plays on the toy under the brush (animation list in 6.10). Speed: normal is 450 ms per tile; the **Fast** tablet (hare, 64 px) makes it 160 ms. **Step** (64 px) does exactly one tile per tap, so she can watch. **Fast** and **Step** first appear with puzzle 7 (night 3); before that the control rows hold Undo, Clear, Hand and Play only. **Stop** replaces Play while running. A **stop peg** (a brass peg in the chest's second shelf, night 3 on) can be dropped between tiles; the run pauses there until Play or Step is pressed (a visible stop-and-look). All of this is animation on top of a result computed in one go, so the match is known before the first tile glows and the screen can never disagree with the rules.

**When it matches.** Gold rings appear under the toys one by one; Tott is glad; a kantele arpeggio; the line `pNN.done` is spoken; a **Next** tablet (84 px) slides up, with **Another crate** if there is one. **Next** goes to the next puzzle; her rail stays on the screen until she leaves. The finished rail is saved to the Wall (section 5).

**When it does not match.** The row stays as the run left it. For every toy that differs, faint chalk ghosts in the Order's colours show the missing parts (a hollow dotted circle where a dot is missing, a chalk outline of the flower, a thin chalk rim in the wanted colour). Tott tilts his head (thinking) and says `line.close` once. No colour of alarm, no sound of failure; the **Play** tablet just rests again. If Tott ran out of laps: `line.tired`.

### 3.4 The Gearbox scene: hands and gears

The plate fills the scene (6.9). The crank turns all the time, slowly (one turn in 4 seconds), so anything she builds moves at once.

**Placing a gear, by dragging.** Press a tray gear: it lifts and shows its teeth count. Drag: every free peg shows a brass ring; the nearest within 48 px lights up and a **preview** shows the gear at that peg: green-gold if it would mesh a driven gear, plain if it touches nothing, a soft wobble if it would bump. Release: it drops on the peg and starts turning if driven (a 200 ms spring). If it bumps, it hops back to the tray with a knock and `gear.bump` (once per attempt, quiet). Released off pegs: back to the tray.

**By tap, tap.** Tap a tray gear (it is selected, all free pegs ring); tap a peg.

**Moving and removing.** A gear on a peg can be dragged to another peg or dragged back to the tray; tapping a placed gear selects it, then tapping another peg moves it, tapping the tray returns it. **Undo** and **Clear** work as in the Line.

**Showing what is happening.** Each driven gear shows a curved gold arrow on its rim for its direction and, on gears whose speed differs from the crank's, a small Berkshire Swash badge ("x3", "x1 1/2", "x9", "1/2"); the load has its goal drawn beside it (a clock-hand arrow, a speed badge, or both) in chalk, turning gold when met. A gear that touches nothing driven has no arrow. A jam shudders the whole connected train (plus or minus 1.5 degrees at 14 Hz) and stops its turning.

**Solved.** When all goals are met for 1.5 seconds: gold sun on the lamp, Tott glad, arpeggio, `pNN.done`, Next. On gear nights the finished plate stays on the Wall as a small pattern strip (a drawing of the gears in place).

### 3.5 Feedback and control of error, in one table

| Situation | What the material shows | Words |
|---|---|---|
| Pattern too short or in the wrong order | The row ends differently; chalk ghosts show every missing part; paint-covered marks disappear visibly under the brush | `line.close` |
| Paint after dots | The dots vanish as the brush passes | (none, she sees it) |
| Bug in a loop | Step shows the loop's laps one by one with a bead flicking per lap | `p09.intro` |
| Rail full | Tile bounces from the rail edge; the pegs show all used | `rail.full` |
| Brush over no toy | Tott holds the brush up, shrugs | `line.nothing` |
| Loop that never ends | Tott gets dizzy (spiral eyes) after 24 laps | `line.tired` |
| Gear placed too close | Hops back to the tray with a knock | `gear.bump` |
| Odd ring, or speeds that disagree | Train shudders and stops | `gear.jam` |
| Gear touching nothing | Sits still, no arrow | `gear.idle` |
| Goal met | Gold lamp, arrows turn gold | `gear.met` |

Nothing in the game uses red as a warning (red is paint), a cross, a buzzer, a counter, lives, or the word "wrong".

### 3.6 Hint ladder (look here, a partial step, show me)

One **Hint** tablet (a lamp, 72 px, top right). Each press moves one rung up; the rung is kept for the puzzle (in `cur.hint`) and falls back to 0 when she solves it or opens another. No penalty and no record anywhere else.

**What a hint is made of: edits.** A rail is mended by single **edits**: put in a tile, take a tile off, swap a tile for another, change a repeat count or a look, or move a tile (with everything it holds). These are exactly the edits that `edits.mjs` searches. The **guide** is the stored solution that needs the fewest edits from her current rail (breadth-first up to three edits; farther away, the stored solution with the longest common start; ties go to the shorter one). The rungs use the guide's shortest edit path, so they work for an empty rail, a half-built rail, and a filled rail with bugs (puzzles 9 and 18) alike.

*Line puzzles.*
1. **Look here** (`hint.1`): a soft gold pulse around the first toy whose result differs from the Order, and around the place where the first edit happens (a caret, a tile, a frame's room, or the chest tile to take).
2. **A partial step** (`hint.2`): only the first edit is shown, as a ghost. An inserted tile is a translucent ghost at its caret; a tile to take off gets a dotted gold ring and a small arrow-out mark; a count to change shows the wanted bead number in ghost; a move shows a dotted ring on the tile and a ghost at its destination. Tapping the ghost makes the edit real.
3. **Show me** (`hint.3`): every remaining edit is ghosted and numbered; **Do it for me** (the lamp becomes a hand) applies them one by one with the usual animations. She may also make them herself, then play.

*Gear puzzles.* Edits are: put a gear on a peg, take one off, move one. The guide is chosen the same way by pegs.
1. **Look here**: the goal peg and the peg of the first edit pulse.
2. **A partial step**: that edit as a ghost gear (or a dotted ring on a gear to take off); tap to make it real.
3. **Show me**: all edits ghosted and numbered; **Do it for me** applies them.

Hints never speak a solution's tile list in words; they point.

### 3.7 The helper and quiet time

After 25 seconds without a pointer event on a puzzle screen, Tott does a small idle: he scratches under his cap, glances at the next target (the next chest tile, or the next peg), and his tassel swings once. No sound, no text, at most twice per visit to a puzzle, and only if she has not asked for a hint in the last minute. He never nags and never moves a tile. If she presses Hint three times and still stays quiet, he sits down by the Hint tablet and waits.

### 3.8 Layout and fit rules

- Safe areas: all fixed controls use `env(safe-area-inset-*)`. The scene is drawn into the full viewport (`100dvh`) and never scrolls the page.
- Targets: 60 px minimum (56 px on a phone on its side), 84 px for the main action where there is room (section 12); neighbouring targets keep 8 px apart where there is room and never overlap.
- Home is the first tablet in the same top-left corner on every screen (72 px), calling `onHome`.
- Text never sits on art: lines appear in a **speech plaque** (a carved plate with its own solid face) docked at the bottom of a talk scene, or as a one-line strip under the title banner in puzzle scenes (the strip has a solid lacquer face and is never over a face or a toy).
- The row of toys scales to fit: cell width = min(104, (width - 2 x 24) / count); at 390 px wide a 10-toy row uses 36 px cells; toys remain readable but the rail uses two lines. Below 600 px wide the chest becomes two rows and the title banner shortens (portrait phone layout in 6.9).
- Eight viewports are tested by the layout test (section 9.3): 1024x768 and 768x1024 (with and without insets), 744x1133, 1133x744, 1366x1024, 1024x1366, and the phone sizes 390x844 and 844x390.

### 3.9 Accessibility

Controls are `<button>` elements with `aria-label` set to icon word; the pegs and gears are buttons with a label ("Peg, 16 tooth gear here"); the story and puzzle lines go into one `aria-live="polite"` region; toys have a text description ("Red horse, three dots, a flower") used as `aria-label` on the row cells; focus order follows chest, rail, Play. Colour is never the only cue (emblems on toys, shapes on look swatches, arrows with words on gears). `prefers-reduced-motion`: no parallax, no snow, aurora painted once, transitions become 180 ms fades, runs still animate tile by tile (they are the lesson) but with no flourish, gears turn at a quarter speed. Loops (aurora, snow, lamp flicker, belt tread) pause when `document.hidden` or the screen is not showing.

## 4. The puzzles

### 4.1 Data, and how it was checked

All 19 puzzles are one JSON block (4.6). `docs/proto/verify.mjs` parses that block out of this file, so the data and the numbers below cannot drift apart. It uses two small reference engines, `vm.mjs` (the pattern machine) and `gears.mjs` (the gearbox), to prove:

- every stored solution solves every crate, stays within the budget and uses only tiles in the chest (and looks the puzzle offers);
- for the line puzzles, an **exhaustive count** of all programs up to a size (programs are merged when they behave the same on the crates and ten random probe rows, which is exact for counting classes and sound for "none exists"), so that "shortest solution", "how many shortest solutions" and "none without the new idea" are facts, not hopes. The second crate, where there is one, is also used as a filter when counting (puzzles 11, 12, 13, 18) so that look-alike programs that only fit the first crate are not counted. **Scope.** Each search covers the puzzle's whole chest (every paint, mark, Next, Cloth, Repeat counts 2 to 8, Until the end, every look it offers) except where the block's `deep` list is shorter, and then for a stated reason: puzzle 12 searches red and blue paint, dab, flower, Next, Repeat of 5 or 6 and one kind look (a second kind look is the same question with the rooms swapped, the doll look never matches, and black paint and the colour looks cannot shorten a program for bare toys); puzzle 13 searches dab, Next, Repeat of 6 and the three colour looks (paint would erase colours that must stay, and flowers are not wanted); puzzle 17 searches dab, flower, cloth, Next, repeats of 3, 4 or 8 and the three kind looks to 7 tiles (paint would erase colours that must stay), and also the flower look to 6 tiles; puzzles 18 and 19 search the whole chest (18 with Repeat of 8). Counts such as "12 ways" are counts of different programs of that size, not of different ideas; most of them differ only in a harmless extra lap count or the order of two independent tiles;
- for the debug puzzles, that the given pattern fails and what the smallest repair is (edits: replace a tile, change a count, insert, delete, or move a tile with what it holds; breadth-first to three edits);
- for the gear puzzles, a search over every placement of the tray gears on the pegs (bumps and jams excluded): how many working placements and how many **essential** ones (no gear can be taken away);
- the gear laws used in the narration (opposite turning, idler, 24-to-8 gives three turns, a 3-4-5 triangle jams, bumps);
- the lines: speaker ids exist, at most 12 words, plain ASCII, no banned words, and every puzzle has its `intro` and `done` line.

`node docs/proto/verify.mjs` takes a few seconds and must print `VERIFY OK`. `--deep` repeats the exhaustive searches; run it per puzzle, for example `node --max-old-space-size=4000 docs/proto/verify.mjs --deep --only=13` (puzzles 1 to 11 and 18 take under 15 seconds each, 12 about 20, 13 about 100, 17 about 6 minutes and up to 4.5 GB resident, so run it as `node --max-old-space-size=7000 docs/proto/verify.mjs --deep --only=17`; 19 about 2 seconds). The whole `--deep` run is about 10 minutes: do not start it on a busy shared machine. `--only=N` also works without `--deep`. The engineer promotes `vm.mjs` and `gears.mjs` to `src/games/toy-factory/machine.js` and `gears.js` unchanged in behaviour and keeps `verify.mjs` as `npm run design:verify` while this file exists.

### 4.2 Conventions and the difficulty scale

Toys: `Hr3f`. Programs: `Pr Pb Pk` paint, `d`, `f`, `c`, `n`, `xN( )`, `E( )`, `?c=r( yes | no )` (looks `c=` colour, `k=` kind, `f=1` flower). Gear pegs are named by their coordinates `"x,y"`; a gear solution maps peg to size (1, 2 or 3 for 8, 16 or 24 teeth); `fixed` gears are on the plate already; `links` are chains.

Difficulty 1 to 10 is the sum of three things judged from the measured data: the new idea (0 to 4), how wide the search is (how many tiles, how many wrong turns that look right: 0 to 3) and how much insight is needed (0 to 3). 1 to 3: a four-year-old can do it with the hands; 4 to 6: a five-year-old needs to think and may need a hint; 7 to 8: a bright seven-year-old must think; 9 and 10: an adult will pause.

### 4.3 The list

| # | Puzzle | Night | Kind | D | Budget | Shortest found (exhaustive) | One new idea, and what the numbers say |
|---|---|---|---|---|---|---|---|
| 1 | by-hand | 1 | line, hand | 1 | 3 | 1 tile, 1 way | Her hands paint a red horse; the rail writes it down. |
| 2 | two-horses | 1 | line, hand | 2 | 4 | 3 tiles, 1 way | Next moves the brush. `Pb Pb` paints one horse twice; `Pb n n Pb` misses the second. |
| 3 | paint-covers | 1 | line | 3 | 10 | 9 tiles, 9 ways | Order: paint covers dots. The first horse already has an old red dot. 135 programs at 10 tiles, all with one wasted tile. |
| 4 | meet-the-teeth | 2 | gear | 1 | 2 gears to choose from | 1 gear, 1 way | The gear that touches both turns the drum back the right way; the small one does not reach. |
| 5 | the-other-way | 2 | gear | 3 | 4 gears | 2 gears, 2 essential ways (11 placements incl. spare gears) | Two gears between flip the drum the other way; a straight chain of two 16-tooth gears, or a 16 and a 24 round a dip. |
| 6 | two-routes | 2 | gear | 5 | 6 gears | 4 gears, 1 way | One crank, two wheels, opposite ways: the two routes differ by one gear, and the only 24-tooth gear must go on the shorter one. |
| 7 | six-dots | 3 | line | 3 | 4 | 3 tiles (`Pr x6(d)`), 1 way; 25 at 4 tiles | Repeat. Without a repeat the horse needs 7 tiles; the budget is 4. |
| 8 | whole-row | 3 | line | 4 | 6 | 5 tiles, 3 ways; 165 at 6 | A repeat can carry the brush along the row (`n` inside). No program without a repeat fits in 6. |
| 9 | sleepy-tott | 3 | debug | 5 | 6 | given pattern is 5 tiles; smallest repair 2 edits, 4 repaired programs | Two bugs (the count is 4 not 5, and Next is missing). Only found by stepping: the run shows the first horse done and four bare. |
| 10 | dolls-in-dolls | 3 | line | 6 | 6 | 6 tiles, 20 ways (the outer count may be 4 to 8), none in 5, every one has a repeat inside a repeat | Nested loops. One level of loop needs 9 tiles. |
| 11 | flowers-for-red | 4 | line | 4 | 5 | 4 tiles, 8 ways (outer count 5 to 8, look red or blue), none in 5 without an if | If, with an empty room. The first and last toys are red, so `x4` is a trap. |
| 12 | horse-or-rooster | 4 | line | 5 | 8 | none in 7; 8 tiles | If and Otherwise: two kinds, two ways. The budget is exactly the minimum; a second crate (roosters first) checks it. |
| 13 | three-ways | 4 | line | 7 | 8 | 7 tiles, 16 ways; 223 at 8 | Questions that share work: one dab for all, one more unless red, one more if black. The obvious nested version needs 10 tiles. A look-alike (`x6(d n ...)`) matches the crate but not the second crate. |
| 14 | quicker-wheel | 5 | gear | 5 | 4 gears | 3 gears, 1 way | Speed ratio: only the first and last gear count; the one 8-tooth gear belongs on the brush wheel. |
| 15 | two-speeds | 5 | gear | 6 | 3 gears | 2 gears, 1 way | Two goals with different speeds and directions from one crank. |
| 16 | nine-turns | 5 | gear | 7 | 4 gears | 4 gears, 1 way | A chain joins two gears so that they turn together, and so the two stages multiply: nine turns, which no single pair can give (the most is three). |
| 17 | returned-toys | 6 | line, mend | 8 | 7 | none in 6; 7 tiles, 3 ways, all with Until the end; no program without it fits in 7 (nested repeats cost 8) | Mend only what is broken: horses wiped and given a dot and a flower, dolls given a flower, roosters left alone. Two crates (4 and 9 toys): a Repeat holds 8 at most, so Until the end is needed. The shortest ways are subtle: `E(?k=H(c d\|) ?k=R(\|f) n)` (wipe and dab the horses, then a flower for everything that is not a rooster). |
| 18 | the-swap | 6 | debug | 9 | 8 | 6 tiles, exactly 4 programs (the two nestings, each with a Repeat of 8 or Until the end), none shorter | Swap red and blue, leave black. The given pattern asks two questions in a row, so the second undoes the first and everything ends red (black stays). The repair is one move: put the second question in the first one's Otherwise. A tempting three-colour trick (red to black to blue) fails because black toys turn blue; so does the two-colour shortcut `?c=b(Pr\|Pb)`. |
| 19 | last-sleigh | 6 | line + gear | 10 | 6 tiles, 4 gears | belt steps she can reach: +1 (no train) and +3 (the one four-gear train). At +3, 6 tiles (12 ways, all one idea: paint, three dabs, a flower, next, in a loop); at +1 nothing fits in 6, the best is 7 | The gears do what a question would do. At step 1 the same job needs `E(?k=D(Pb x3(d) f\|) n)`, 7 tiles, one more than the rail holds; with the 24-tooth crank driving the one 8-tooth gear the belt jumps 3 toys and `x3(Pb x3(d) f n)` fits. The dolls want a flower too (round 3), so that it is not puzzle 8 again: the loop, the dabs and the flower all have to be said, and only the gears let the loop be short. |

### 4.4 Notes per puzzle: intent, trap, discovery

Orders come from the night's child; the Order card shows the target above each toy.

1. **by-hand** (Mia asks for a horse). Chest: three paint pots only. She taps a pot: the horse is painted and the tile `Pr` lays itself on the rail. `Teach Tott` runs it again. Guide: `Pr`.
2. **two-horses.** Chest adds Next. The brush starts over the left horse. After painting, Next moves it. Trap shown by `Pb Pb`: the first horse is painted twice and the second stays bare.
3. **paint-covers.** Chest adds Dab and Flower. The first horse has an old red dot. Blue paint covers it. If she dabs first and paints after, the dots vanish under the brush (visible, not told). Nine different tile orders work.
4. **meet-the-teeth.** Crank on the left (16 teeth, clockwise), drum on the right (16 teeth) that must turn clockwise too. A 16-tooth gear and an 8-tooth gear in the tray; five pegs. The middle peg is the only one that touches both, and only the 16-tooth gear fills it: the small one leaves a gap and the drum stays still, so she learns that teeth must meet.
5. **the-other-way.** Drum must turn anticlockwise. Ten pegs, a 16-tooth crank and drum 12 units apart; tray one 8, two 16, one 24. Two gears between: either `7,5` and `11,5` (16 and 16 in a straight row) or `7,5` (16) and `11,8` (24) round a dip. A lone gear cannot link the two. The 8-tooth gear fits nowhere useful (a decoy that teaches size).
6. **two-routes.** The drum (top right) must turn clockwise and the brush wheel (bottom right) anticlockwise. Three 16-tooth gears climb to the drum (three gears between: clockwise) and a 16 then a 24 reach the brush wheel by the lower peg (two gears: anticlockwise). Only one placement works; the extra tray gears (one 8, one more 16) are decoys.
7. **six-dots.** Budget 4: a loop is the only way. Solutions `Pr x6(d)`, `Pr x3(d d)`, `Pr x2(x3(d))`.
8. **whole-row.** Six bare horses, all want blue and three dots. The doll holds the paint, the dots and Next.
9. **sleepy-tott.** The rail starts holding `x4(Pr d d f)`. Pressing Play shows five horses where only the first is done. She uses Step (and a stop peg) to see the first horse finish and the brush stay put. Fix: count 5 and Next at the end (two edits).
10. **dolls-in-dolls.** Four dolls want black, five dots and a flower. Budget 6 forces a repeat inside a repeat.
11. **flowers-for-red.** The first If. Row red, blue, blue, red, red. A second crate (blue first) is offered afterwards.
12. **horse-or-rooster.** Horses become blue with two dots, roosters red with a flower. The look is the kind (horse or rooster; either works).
13. **three-ways.** Red gets one dot, blue two, black three. The shared-work program: one dab for every toy, a second unless it is red, a third if it is black. Ordering of the two ifs does not matter. Hint rung 2 shows the first dab; the question structure is never said.
14. **quicker-wheel.** Crank 24 teeth, brush wheel a bare peg that must spin three times per crank turn: it needs the 8-tooth gear. A 16 and a 24 reach it through two intermediates.
15. **two-speeds.** The drum (24 teeth, fixed) must turn clockwise; a bare peg above it must spin three times as fast anticlockwise (an 8-tooth gear on it, which meshes the drum). A 16-tooth gear between crank and drum.
16. **nine-turns.** A chain joins `7,9` and `16,4`. 8-tooth gear next to the crank on `7,9`, 24 on the far end of the chain at `16,4`, a 16 below it, and the last 8-tooth gear on the output: 3 x 3 = 9.
17. **returned-toys.** Ylva's returned toys: some hand-painted in colours that must stay, so no paint. The chipped horse of night 4 (if sent) is the first toy of crate A. The rail holds 7: `E(?k=H(c d|) ?k=R(|f) n)` (horses wiped and dabbed, then a flower for everything that is not a rooster) or `E(?k=R(|?k=H(c d|) f) n)` (a rooster: nothing; otherwise horses wiped and dabbed, then a flower). The obvious `E(?k=H(c d f|?k=D(f|)) n)` is 8 and does not fit; a Repeat cannot do it either (the long crate has 9 toys and a Repeat counts to 8; two Repeats nested cost one tile more).
18. **the-swap.** The rail starts holding the pattern that makes everything red. Step shows it: a red toy turns blue, then the second question turns it red again.
19. **last-sleigh.** Nine toys in threes (doll, horse, rooster); only the dolls (first of each three) want blue paint, three dots and a flower. The line scene shows a **Gearbox** tablet; the belt badge shows `x3` once the gears are right.

### 4.5 Reading the results for the build

- Budgets are the rail length. The engineer sets them from the data and never from the solution length.
- `solutions` are in hint order (guide choice in 3.6).
- `over` lists programs that are right but too long (the build tests that they are refused by the budget and run correctly if the budget is lifted); `traps` are programs that look right and are not.
- The numbers above are asserted in `test/puzzles.test.js` (quick ones only, the deep ones stay in `verify.mjs --deep`).

### 4.6 The data

```json puzzles
{
"version": 1,
"notation": "toy Hr3f = kind H|R|D, colour .|r|b|k, dots 0-8, flower f or -. program: Pr Pb Pk paint, d dab, f flower, c cloth, n next, xN( ) repeat, E( ) until the end, ?c=r( yes | no ) if (c colour, k kind, f flower=1)",
"puzzles": [
 {"n": 1, "id": "by-hand", "ch": 1, "d": 1, "kind": "line", "title": "By hand", "chest": ["Pr", "Pb", "Pk"], "hand": true, "budget": 3, "crates": [{"row": "H.0-", "want": "Hr0-"}], "solutions": ["Pr"], "deep": {"atoms": ["paint:r", "paint:b", "paint:k"], "max": 3}, "idea": "Do it by hand; the rail writes it down."},
 {"n": 2, "id": "two-horses", "ch": 1, "d": 2, "kind": "line", "title": "Two horses", "chest": ["Pr", "Pb", "Pk", "n"], "hand": true, "budget": 4, "crates": [{"row": "H.0- H.0-", "want": "Hb0- Hb0-"}], "solutions": ["Pb n Pb"], "deep": {"atoms": ["paint:r", "paint:b", "paint:k", "next"], "max": 4}, "idea": "Next moves the brush to the next toy.", "traps": ["Pb Pb", "Pb n n Pb"]},
 {"n": 3, "id": "paint-covers", "ch": 1, "d": 3, "kind": "line", "title": "Paint covers", "chest": ["Pr", "Pb", "Pk", "d", "f", "n"], "hand": false, "budget": 10, "crates": [{"row": "Hr1- H.0-", "want": "Hb2f Hb2f"}], "solutions": ["Pb d d f n Pb d d f", "Pb f d d n Pb d f d"], "deep": {"atoms": ["paint:r", "paint:b", "paint:k", "dab", "flower", "next"], "max": 10}, "idea": "Order matters: paint covers what is under it."},
 {"n": 4, "id": "meet-the-teeth", "ch": 2, "d": 1, "kind": "gear", "title": "Meet the teeth", "board": {"pegs": [[3, 7], [7, 7], [11, 7], [7, 3], [7, 11]], "driver": {"peg": "3,7", "r": 2, "dir": 1}, "fixed": [{"peg": "11,7", "r": 2}], "tray": {"1": 1, "2": 1}, "goals": [{"peg": "11,7", "dir": 1}]}, "solutions": [{"7,7": 2}], "idea": "Gears that touch turn each other the other way.", "parcel": "Rr0f Rr0f Rr0f"},
 {"n": 5, "id": "the-other-way", "ch": 2, "d": 3, "kind": "gear", "title": "The other way", "board": {"pegs": [[3, 5], [15, 5], [7, 5], [11, 5], [11, 8], [3, 9], [7, 10], [15, 10], [11, 12], [17, 8]], "driver": {"peg": "3,5", "r": 2, "dir": 1}, "fixed": [{"peg": "15,5", "r": 2}], "tray": {"1": 1, "2": 2, "3": 1}, "goals": [{"peg": "15,5", "dir": -1}]}, "solutions": [{"7,5": 2, "11,5": 2}, {"7,5": 2, "11,8": 3}], "idea": "Two gears in a row turn the last one the other way; different gears can make the same chain.", "parcel": "Rb0f Rb0f Rb0f"},
 {"n": 6, "id": "two-routes", "ch": 2, "d": 5, "kind": "gear", "title": "Two routes", "board": {"pegs": [[3, 7], [15, 3], [15, 11], [7, 7], [7, 3], [11, 3], [10, 11], [11, 7], [7, 11]], "driver": {"peg": "3,7", "r": 2, "dir": 1}, "fixed": [{"peg": "15,3", "r": 2}, {"peg": "15,11", "r": 2}], "tray": {"1": 1, "2": 4, "3": 1}, "goals": [{"peg": "15,3", "dir": 1}, {"peg": "15,11", "dir": -1}]}, "solutions": [{"7,7": 2, "7,3": 2, "11,3": 2, "10,11": 3}], "idea": "One crank, two wheels, opposite ways: the routes must differ by one gear.", "parcel": "Hk3- Rk3- Dk3-"},
 {"n": 7, "id": "six-dots", "ch": 3, "d": 3, "kind": "line", "title": "Six dots", "chest": ["Pr", "Pb", "Pk", "d", "f", "n", "rep"], "budget": 4, "crates": [{"row": "H.0-", "want": "Hr6-"}], "solutions": ["Pr x6(d)", "Pr x2(x3(d))", "Pr x3(d d)"], "deep": {"atoms": ["paint:r", "paint:b", "paint:k", "dab", "flower", "next"], "reps": [2, 3, 4, 5, 6, 7, 8], "loops": {"rep": 1}, "max": 4}, "noLoop": true, "idea": "Repeat: do it again and again.", "over": [{"p": "Pr d d d d d d"}]},
 {"n": 8, "id": "whole-row", "ch": 3, "d": 4, "kind": "line", "title": "The whole row", "chest": ["Pr", "Pb", "Pk", "d", "f", "n", "rep"], "budget": 6, "crates": [{"row": "H.0- H.0- H.0- H.0- H.0- H.0-", "want": "Hb3- Hb3- Hb3- Hb3- Hb3- Hb3-"}], "solutions": ["x6(Pb x3(d) n)", "x6(Pb d d d n)"], "deep": {"atoms": ["paint:r", "paint:b", "paint:k", "dab", "flower", "next"], "reps": [2, 3, 4, 5, 6, 7, 8], "loops": {"rep": 1}, "max": 6}, "noLoop": true, "idea": "A repeat can carry the brush along the row."},
 {"n": 9, "id": "sleepy-tott", "ch": 3, "d": 5, "kind": "line", "title": "Sleepy Tott", "chest": ["Pr", "Pb", "Pk", "d", "f", "n", "rep"], "budget": 6, "step": true, "peg": true, "crates": [{"row": "H.0- H.0- H.0- H.0- H.0-", "want": "Hr2f Hr2f Hr2f Hr2f Hr2f"}], "given": "x4(Pr d d f)", "solutions": ["x5(Pr d d f n)", "x5(Pr f d d n)"], "fix": {"minEdits": 2}, "idea": "A pattern can hide two bugs; step through to find them."},
 {"n": 10, "id": "dolls-in-dolls", "ch": 3, "d": 6, "kind": "line", "title": "Dolls in dolls", "chest": ["Pr", "Pb", "Pk", "d", "f", "n", "rep"], "budget": 6, "crates": [{"row": "D.0- D.0- D.0- D.0-", "want": "Dk5f Dk5f Dk5f Dk5f"}], "solutions": ["x4(Pk x5(d) f n)", "x4(Pk f x5(d) n)"], "deep": {"atoms": ["paint:r", "paint:b", "paint:k", "dab", "flower", "next"], "reps": [2, 3, 4, 5, 6, 7, 8], "loops": {"rep": 1}, "max": 6}, "needsNest": true, "idea": "A repeat inside a repeat.", "over": [{"p": "x4(Pk d d d d d f n)"}]},
 {"n": 11, "id": "flowers-for-red", "ch": 4, "d": 4, "kind": "line", "title": "Flowers for red", "chest": ["Pr", "Pb", "Pk", "d", "f", "n", "rep", "if"], "looks": ["c=r", "c=b", "c=k", "c=."], "budget": 5, "crates": [{"row": "Hr0- Hb0- Hb0- Hr0- Hr0-", "want": "Hr0f Hb0- Hb0- Hr0f Hr0f"}], "bonus": {"row": "Hb0- Hr0- Hr0- Hb0- Hr0-", "want": "Hb0- Hr0f Hr0f Hb0- Hr0f"}, "solutions": ["x5(?c=r(f|) n)", "x5(?c=b(|f) n)"], "deep": {"atoms": ["paint:r", "paint:b", "paint:k", "dab", "flower", "next"], "reps": [2, 3, 4, 5, 6, 7, 8], "conds": [["c", "r"], ["c", "b"], ["c", "k"], ["c", "."]], "loops": {"rep": 1, "if": 1}, "max": 5, "useBonus": true}, "noIf": true, "idea": "If: ask a question about the toy.", "traps": ["x4(?c=r(f|) n)"]},
 {"n": 12, "id": "horse-or-rooster", "ch": 4, "d": 5, "kind": "line", "title": "Horse or rooster", "chest": ["Pr", "Pb", "Pk", "d", "f", "n", "rep", "if"], "looks": ["k=H", "k=R", "k=D", "c=r", "c=b"], "budget": 8, "crates": [{"row": "H.0- R.0- R.0- H.0- H.0- R.0-", "want": "Hb2- Rr0f Rr0f Hb2- Hb2- Rr0f"}], "bonus": {"row": "R.0- H.0- H.0- R.0- R.0- H.0-", "want": "Rr0f Hb2- Hb2- Rr0f Rr0f Hb2-"}, "solutions": ["x6(?k=H(Pb d d|Pr f) n)", "x6(?k=R(Pr f|Pb d d) n)"], "deep": {"atoms": ["paint:r", "paint:b", "dab", "flower", "next"], "reps": [6], "conds": [["k", "H"]], "loops": {"rep": 1, "if": 1}, "max": 7, "useBonus": true}, "noIf": true, "idea": "If and otherwise: two ways for two kinds.", "traps": ["x6(?k=H(Pb d d|Pr f))"]},
 {"n": 13, "id": "three-ways", "ch": 4, "d": 7, "kind": "line", "title": "Three ways", "chest": ["Pr", "Pb", "Pk", "d", "f", "n", "rep", "if"], "looks": ["c=r", "c=b", "c=k", "k=H"], "budget": 8, "crates": [{"row": "Hr0- Hb0- Hk0- Hb0- Hk0- Hr0-", "want": "Hr1- Hb2- Hk3- Hb2- Hk3- Hr1-"}], "bonus": {"row": "Hk0- Hr0- Hb0- Hk0- Hb0- Hr0-", "want": "Hk3- Hr1- Hb2- Hk3- Hb2- Hr1-"}, "solutions": ["x6(d ?c=r(|d) ?c=k(d|) n)", "x6(d ?c=k(d|) ?c=r(|d) n)"], "deep": {"atoms": ["dab", "next"], "reps": [6], "conds": [["c", "r"], ["c", "b"], ["c", "k"]], "loops": {"rep": 1, "if": 1}, "max": 8, "useBonus": true}, "idea": "Dots that the questions share: one dab for everyone, one more for some.", "note": "the nested version with a separate branch for each colour needs 10 tiles", "over": [{"p": "x6(?c=r(d|?c=b(d d|d d d)) n)"}], "traps": ["x6(d n ?c=r(|d) ?c=k(d|))"]},
 {"n": 14, "id": "quicker-wheel", "ch": 5, "d": 5, "kind": "gear", "title": "A quicker wheel", "board": {"pegs": [[3, 3], [15, 7], [6, 7], [11, 7], [16, 2], [1, 9], [10, 3], [8, 10], [13, 4], [7, 4], [4, 10]], "driver": {"peg": "3,3", "r": 3, "dir": 1}, "fixed": [], "tray": {"1": 1, "2": 2, "3": 1}, "goals": [{"peg": "15,7", "speed": 3}]}, "solutions": [{"15,7": 1, "6,7": 2, "11,7": 3}], "idea": "Only the first and the last gear decide the speed.", "parcel": "Hb2f Hb2f Hb2f"},
 {"n": 15, "id": "two-speeds", "ch": 5, "d": 6, "kind": "gear", "title": "Two speeds", "board": {"pegs": [[3, 7], [13, 7], [13, 3], [8, 7], [8, 3], [8, 11], [13, 11], [3, 3], [3, 11], [17, 7]], "driver": {"peg": "3,7", "r": 3, "dir": 1}, "fixed": [{"peg": "13,7", "r": 3}], "tray": {"1": 1, "2": 1, "3": 1}, "goals": [{"peg": "13,7", "dir": 1}, {"peg": "13,3", "dir": -1, "speed": 3}]}, "solutions": [{"13,3": 1, "8,7": 2}], "idea": "One small gear for the quick wheel; the rest must fit around it.", "parcel": "Hr6- Hr6- Hr6-"},
 {"n": 16, "id": "nine-turns", "ch": 5, "d": 7, "kind": "gear", "title": "Nine turns", "board": {"pegs": [[3, 9], [13, 9], [7, 9], [16, 4], [16, 9], [5, 2], [12, 6], [6, 6], [9, 1]], "driver": {"peg": "3,9", "r": 3, "dir": 1}, "fixed": [], "links": [["7,9", "16,4"]], "tray": {"1": 2, "2": 1, "3": 1}, "goals": [{"peg": "13,9", "speed": 9}]}, "solutions": [{"13,9": 1, "7,9": 1, "16,4": 3, "16,9": 2}], "idea": "A chain makes two gears turn together, so speeds multiply.", "parcel": "Db5f Db5f Db5f"},
 {"n": 17, "id": "returned-toys", "ch": 6, "d": 8, "kind": "line", "title": "The returned toys", "chest": ["Pr", "Pb", "Pk", "d", "f", "c", "n", "rep", "if", "end"], "looks": ["k=H", "k=R", "k=D", "f=1"], "budget": 7, "crates": [{"row": "Hr3- Rb1f Dk0- Hb2f", "want": "Hr1f Rb1f Dk0f Hb1f"}, {"row": "Rk0- Hb0f Dr2- Hk4- Rr0f Db0f Hr1- Rb2- Dk0-", "want": "Rk0- Hb1f Dr2f Hk1f Rr0f Db0f Hr1f Rb2- Dk0f"}], "solutions": ["E(?k=R(|?k=H(c d|) f) n)", "E(?k=H(c d|) ?k=R(|f) n)"], "deep": {"atoms": ["dab", "flower", "cloth", "next"], "reps": [3, 4, 8], "conds": [["k", "H"], ["k", "R"], ["k", "D"]], "loops": {"rep": 1, "if": 1, "end": 1}, "max": 7}, "needsEnd": true, "idea": "Mend only what is broken; the row can be any length.", "over": [{"p": "E(?k=H(c d f|?k=D(f|)) n)"}, {"p": "x3(x3(?k=R(|?k=H(c d|) f) n))"}]},
 {"n": 18, "id": "the-swap", "ch": 6, "d": 9, "kind": "line", "title": "The swap", "chest": ["Pr", "Pb", "Pk", "d", "f", "c", "n", "rep", "if", "end"], "looks": ["c=r", "c=b", "c=k"], "budget": 8, "step": true, "peg": true, "crates": [{"row": "Hr0- Hr0- Hk0- Hb0- Hb0- Hr0- Hk0- Hb0-", "want": "Hb0- Hb0- Hk0- Hr0- Hr0- Hb0- Hk0- Hr0-"}], "bonus": {"row": "Hb0- Hr0- Hk0- Hr0- Hb0- Hb0- Hk0- Hr0-", "want": "Hr0- Hb0- Hk0- Hb0- Hr0- Hr0- Hk0- Hb0-"}, "given": "x8(?c=r(Pb|) ?c=b(Pr|) n)", "solutions": ["x8(?c=r(Pb|?c=b(Pr|)) n)", "x8(?c=b(Pr|?c=r(Pb|)) n)"], "deep": {"atoms": ["paint:r", "paint:b", "paint:k", "dab", "flower", "cloth", "next"], "reps": [8], "conds": [["c", "r"], ["c", "b"], ["c", "k"]], "loops": {"rep": 1, "if": 1, "end": 1}, "max": 6, "useBonus": true}, "idea": "Two questions in a row can undo each other.", "traps": ["x8(?c=r(Pk|) ?c=b(Pr|) ?c=k(Pb|) n)", "x8(?c=b(Pr|Pb) n)"]},
 {"n": 19, "id": "last-sleigh", "ch": 6, "d": 10, "kind": "both", "title": "The last sleigh", "chest": ["Pr", "Pb", "Pk", "d", "f", "c", "n", "rep", "if", "end"], "looks": ["k=D", "k=H", "k=R"], "budget": 6, "crates": [{"row": "D.0- H.0- R.0- D.0- H.0- R.0- D.0- H.0- R.0-", "want": "Db3f H.0- R.0- Db3f H.0- R.0- Db3f H.0- R.0-"}], "gear": {"pegs": [[3, 6], [15, 8], [12, 8], [7, 6], [12, 3], [7, 3], [15, 1], [3, 9], [11, 11]], "driver": {"peg": "3,6", "r": 3, "dir": 1}, "fixed": [], "tray": {"1": 1, "2": 2, "3": 1}, "goals": [{"peg": "15,8", "speed": 3, "dir": 1}], "carriage": "15,8"}, "gearSolution": {"15,8": 1, "12,8": 2, "12,3": 3, "7,3": 2}, "solutions": ["x3(Pb x3(d) f n)", "E(Pb x3(d) f n)"], "idea": "The gears can do what a question would do.", "over": [{"p": "E(?k=D(Pb x3(d) f|) n)", "step": 1}]}
]
}
```

## 5. What she builds, how it is kept, how it is visited

### 5.1 The sleigh

A large lacquered sleigh (black body, red runners with gold scrolls, a tall carved dragon-prow that is a horse head) that grows with her work.
- **Parcels.** One parcel per solved puzzle (19 in all), brown paper with a folk-print wrapper and a ribbon in the colour she chose; the first toys of the puzzle's row peek out of the top (gear puzzles use their `parcel` row). Parcels are stacked in six groups, one per night, front to back, so the sleigh visibly fills night by night. A solved puzzle that she opens again (Another crate, Stay and look) never adds a second parcel.
- **The front seat.** Empty until the night-6 choice; then it holds the toy she gave, in a small carved seat with a lantern.
- **Extras.** Four hooks on the back rail. From the Sleigh visit she may hang any toy from her shelf on a hook (tap a shelf toy, tap a hook); these are gifts beyond the story, saved in `sleigh.extras`.
- **The spare horse** (if given) stands at the front corner with a gold ribbon; **the chipped horse** (if sent) shows its chip until puzzle 17 mends it.
- **Visiting.** Tap a parcel: a card opens (a framed paper, 560 px) showing the whole row of toys large, the child's name, and a small strip of the pattern that made them with **Watch** (replays it on the belt) and a close tablet. Tap the seat or a hook: the toy is shown large with its name-less description. There is no scoring anywhere on the sleigh.

### 5.2 The Pattern Wall

A carved wall in the workshop (black lacquer panels with a red bead border) on which every program she has written is hung as a **pattern strip**: a painted textile band, 150 x 90 px, showing her final rail as small tiles (frames drawn open with their contents; counts as beads) on a cream ribbon with a gold edge; a small tag shows the puzzle's title in Andika. Gear nights hang a small picture of the finished plate with its gears. Tapping a strip opens the puzzle's row on a mini belt and replays her rail (the same code as Play; Close or Watch again). At the top runs a ribbon with her **word seals**. A second row, "mine", holds up to 6 free patterns from the Free Line (5.4). Strips are drawn from `done[id].rail` or `.gears` and are re-validated on load (section 8).

### 5.3 The shelf

Her own toys (`free.shelf`, up to 12), made at the Toy Bench or given by the old save. They stand on a carved shelf in the workshop hub and the Bench; any shelf toy may sit in the sleigh's front seat or on a back hook. Tap a toy: it is shown large; **Remove** is a tablet with a picture of a hand and a small box (undo for 10 seconds; the toy is only gone after she leaves the scene).

### 5.4 Free play

Open from the title (**Free play**) and from every rest scene; the **workshop hub** is a picture of the workshop with five carved objects (each at least 84 px, each a button with its own label): the Toy Bench, the Free Line, the Gear Garden (appears only after night 2 is done; nothing is greyed out or teased before), the Sleigh, the Wall.

**Toy Bench.** A lathe-stand with the toy turning slowly (swinging, not spinning, 12 degrees each way). Controls: kind (horse, rooster, doll), colour (bare, red, blue, black), dots (a bead rod of 0 to 8), flower (a toggle), a **motif** for the saddle or apron (rose, tulip or leaf; cosmetic only, 3 choices), and **Put on my shelf** (84 px). Saved fields `{ k, c, d, f, m }`. Undo steps back through changes to the toy on the bench; the toy on the bench is saved as she goes (`free.bench`), so a reload keeps it. When the shelf has 12 toys the tablet says **Shelf is full** and a trash-free fix is offered: tap a shelf toy to remove it. The Bench works from the first minute; it needs no tiles.

**Free Line.** The Line scene with no Order and no budget (24 tiles). Her row: 6 toys by default, each toy cell tappable to cycle through kind and colour (or **Shuffle**, **From my shelf** to use six of her shelf toys). The chest holds every tile she has met so far (night 1's tiles at the start; frames appear after the night that teaches them). **Play**, **Step**, **Undo**, **Clear** as usual. **Hang on the wall** (84 px) saves the rail with its row to the Wall's "mine" row (6 at most; the oldest can be replaced). No goals; Tott says `freeline.say` once.

**Gear Garden** (after night 2). The Gearbox scene with all pegs of a 5 x 4 grid at 4 units plus eight off-grid pegs, unlimited gears of 8, 16 and 24 teeth and a chain tool (tap two pegs to join them). No goals. The crank can be flipped (tap its handle). Each gear shows its direction arrow and speed badge. Jams shudder, bumps hop. Nothing is saved except `free.garden` (gear placements, so the Garden is as she left it).

### 5.5 Visiting rules

Every place she has built (Sleigh, Wall, Shelf) can be visited at any time through Free play or the rest scene's Stay and look. Home always returns through `onHome`. The game never says that something is "locked"; a place that does not exist yet is not drawn.

## 6. Art specification

The reference implementation of the look is `docs/proto/look.html` / `look.js` (render: `docs/proto/look.png`, four look-and-improve rounds already done). Open it in Chrome; every generator named below (`toySvg`, `gearSvg`, `tileSvg`, `repeatSvg`, `frameSvg`, `buttonSvg`, `tottSvg`, `audreySvg`, `ylvaSvg`, `paintSky`, `brushPath`, `cScroll`, `rosette`) is a working starting point for `src/games/toy-factory/art/`.

### 6.1 Palette (CSS custom properties on `:root`, and a frozen `PAL` object in `art/palette.js`)

| Role | Name | Hex | Use |
|---|---|---|---|
| Lacquer black | `--ink` | `#0E0B0F` | keylines, outlines, deepest shadows |
| | `--lacq` | `#1A141C` | tablet and frame faces, interior walls |
| | `--lacq-hi` | `#2C2230` | top of a lacquer gradient, raised edges |
| Deep red | `--red` | `#8E1B1F` | primary tablets, rails, painted red toys |
| | `--red-hi` | `#C23A34` | highlights, flowers' hearts, hats |
| | `--red-lo` | `#5C0F14` | shadow side, bead grooves |
| Cream white | `--cream` | `#F4EBD9` | text on dark, dots, aprons, beards |
| Sky blue | `--sky` | `#7FB4D6` | rosemaling rims, blue toys (light), gear 16 |
| | `--sky-lo` | `#4C86B3` | blue shadow, aprons |
| | `--sky-hi` | `#BFE0F0` | sparkle, ice |
| Gold | `--gold` | `#E2B04A` | keylines, strokes, gear 8, seals |
| | `--gold-hi` | `#F6D77A` | highlights, lamp glow, rings under matched toys |
| | `--gold-lo` | `#9A6A1E` | gold shadow, emboss |
| Night | `--night` | `#0A1428` | sky top |
| | `--night-hi` | `#16305A` | sky middle, far pines |
| Pine | `--pine` | `#0F2A2A` | near pines |
| | `--pine-hi` | `#1F4A48` | pine rim light |
| Snow | `--snow` | `#DDE8F2` | snow ground (flat, blue-white, never cream) |
| Aurora | `--aur-g` / `--aur-v` / `--aur-r` | `#5CE6B0` / `#9B7BE8` / `#E86BA8` | ribbons only (bands use darker deeps `#0E7A6A`, `#4A2F9A`, `#9A2F6E`) |
| Skin | `SKIN` from `cast.js` | `#F2D0B1` | every person |
| Toy fills | bare | `#E2C28F` / `#C9A36B` / `#9A7440` | top / mid / shade |
| | red | `#C23A34` / `#8E1B1F` / `#5C0F14` | |
| | blue | `#78B4DE` / `#3F7FB3` / `#245482` | |
| | black | `#5A4A66` / `#24192A` / `#0A070C` | |

Contrast: cream on lacquer (`#F4EBD9` on `#1A141C`) is 14:1; gold-hi on red (`#F6D77A` on `#8E1B1F`) is 7:1; text on a toy is never used. The test `art.test.js` computes these and fails below 4.5:1 for any text pair listed in `palette.js`. Forbidden: beige paper tones, cream-coloured scenery, pastel gradients, white backgrounds; `#F4EBD9` is for text, dots and aprons only.

### 6.2 Type

- **Display: Berkshire Swash** (`@fontsource/berkshire-swash@5.3.1`, file `files/berkshire-swash-latin-400-normal.woff2`, 17 kB, weight 400 only, Latin subset). Used for the title sign, the night banner, tablet labels on red, bead numbers and the tooth numbers. Always `font-weight: 400` (never synthesized bold); outline with `paint-order: stroke` in `--ink` 3 px on gold text.
- **Text: Andika** (`@fontsource/andika@5.3.1`, files `andika-latin-400-normal.woff2` 19 kB and `andika-latin-700-normal.woff2` 19.5 kB). Used for all spoken lines, labels and the grown-ups' note.
- Licences: copy the packages' `LICENSE` (SIL OFL 1.1) to `public/fonts/OFL-berkshire-swash.txt` and `public/fonts/OFL-andika.txt`; delete `public/fonts/fredoka-700.woff2` and `public/fonts/OFL.txt`; update `public/sw.js` REQUIRED to the three new paths (every REQUIRED path must exist in `dist`); remove the `Fredoka` family from `src/style.css`.
- `@font-face` with `font-display: block` and `<link rel="preload" as="font" type="font/woff2" crossorigin>` for all three in `index.html`; the title scene awaits `document.fonts.load('64px "Berkshire Swash"')` (with a 900 ms cap) before it paints the sign, so the title screenshot at 1.2 s is lettered.
- Sizes (px, at 1024x768; scale with the stage but never below these): title sign 64 (portrait 56), night banner 28, tablet label 22 Berkshire or 18 Andika 700, speech plaque 28 Andika 700 in landscape and 26 in portrait, one-line strip 22, speaker name tab 20 Berkshire, small captions 15.

### 6.3 Rendering technique: concrete recipes

**Architecture.** Each scene is a stack of layers inside one `.stage` box: (1) **baked canvases** for static background layers, (2) **SVG symbols** for everything she touches (toys, gears, tiles, people), (3) one **live canvas** at quarter resolution for aurora and snow, (4) DOM tablets for controls. `art/bake.js` exports `bake(name, w, h, dpr)` which draws a scene's layers into offscreen canvases once per size and caches them; resize re-bakes (debounced 150 ms). `dpr = min(devicePixelRatio, 2)`. Budget: a bake under 120 ms on an iPad (measure with `performance.now()` and log in dev); if over, bake at dpr 1 and upscale. At most six baked canvases per scene (about 12 MB each at 1024x768 at dpr 2: far layers bake at dpr 1.25 to keep total memory under 60 MB). No SVG filter runs per frame; the grain filter in `look.js` is used only for baking.

**R1. Lacquer (the signature).** A lacquered shape has: (a) a black keyline (`--ink`, 2 to 3 px, round joins) drawn first as an under-stroke so the union of parts has one clean outline (`out(parts)` then `paint(parts)` in `look.js`); (b) a three-stop vertical gradient in the colour's `hi / mid / lo` (top to bottom); (c) a **specular band**: a copy of the top third of the silhouette filled with a white gradient from 24 to 42 percent alpha down to 0 (`#sheen`, `#sheen-d`); (d) one small hard glint (ellipse, white, 50 to 70 percent alpha) near the upper-left; (e) a thin rim light on the left or top edge (1.2 px, white 18 percent). No blur, no soft shadow inside the object. Under it: a flat contact shadow ellipse, black 35 percent.

**R2. Brush strokes (rosemaling).** `brushPath(points, w0, w1)` fills a tapered polygon along a sampled curve: width follows `w0 .. w1` times a taper `min(1, 6t + .35) * min(1, 5(1-t) + .1)`, so the stroke starts with a drop and ends in a point. `cScroll` is an arc of 4 radians that curls into a half-size arc (a C-scroll). A rosette (`rosette`, `goldFlower`) is five petals, each an ellipse with an ink 7 percent outline and a smaller rim-colour ellipse inside, around a heart circle with a white glint. Hand wobble: every path point gets a seeded low-frequency offset of at most 0.6 px (sine sum of two frequencies), so no two flowers are identical. Gold strokes: `#gold` gradient, plus a 1 px `--gold-lo` underline offset (0.8, 0.8).

**R3. Carved frame.** `frameSvg(w, h)`: black lacquer rounded rectangle (radius 22) with, inward: a 1.8 px gold keyline at 5 px, a 6 px red bead at 11 px (with a 1.6 px lighter highlight line above it), a 1.2 px gold keyline at 18 px; a gold diamond notch top-centre (44 px wide); mirrored C-scroll pairs in all four corners (cream and sky) with a gold boss. Exactly symmetrical left and right. Frames are generated once per size and used as `background-image` data URLs.

**R4. Door-plate tablets and tiles.** `plate(w, h, body, { fill, edge })`: a rectangle with 12 px chamfered top corners and a small trapezoid notch at the top centre (16 px wide, 6.4 px deep), 6 px bottom radius, drop shadow 4 px (black 55 percent, flat), gold inner keyline at 4 px inset, a sheen band over the top 38 percent. Fill `g-lacq` for normal, `g-redl` for primary and for frames of loops.

**R5. Sky and aurora.** `paintSky`: vertical gradient `#060D1E` to `--night-hi` to `#2A4F86` at the horizon; 150 stars (1.2 px, some 2.2 px, alpha .25 to .85, seeded); aurora as **three flat ribbons**: each a closed shape between a sine-sum lower edge and an upper edge 26 to 50 px higher, filled with a gradient from a deep tone to the bright edge colour, ink outline 1.6 px, and a white 2 px line 3 px under the bright edge; opacities .92, .8, .7; colours green `#0E7A6A`/`#6BF0BE`, violet `#4A2F9A`/`#B7A0FF`, rose `#9A2F6E`/`#FF9CC8`. No haze, no glow. Live version: the ribbons' lower-edge phase moves slowly (one full drift in 60 s), 20 fps at quarter resolution, CSS-scaled up (the soft upscaling is the only blur); reduced motion: one static frame.

**R6. Moon.** Cream disc r = 40 with three crater ellipses (`rgba(160,150,130,.35)`), a gold ring at r+7, an ink ring at r+0.5, two faint cream rings at r+20 and r+34 (alpha .22). It is a protected focal point: nothing is ever drawn over it.

**R7. Pines and snow.** Three depth layers (far `#16305A` with `#2A4F86` rim; fog gradient `rgba(42,79,134,0 to .55)`; near `--pine` with `--pine-hi` rim). A pine is five tiers of alternate zigzag edges with jitter, plus one rim-light stroke down its left side. Ground: `--snow` with a sine edge, a faint blue shade band under it (`rgba(76,134,179,.35)`), and footprint ovals in the foreground. Snow is flat; sparkles are 1.5 px `--sky-hi` points.

**R8. Light.** Lamp and window light is additive: a radial gold gradient (`rgba(246,215,122,.8)` to 0) painted as a circle, never a rectangle; window light on snow is a flat trapezoid of `rgba(246,215,122,.18)`. Lamp flicker: alpha plus or minus 0.04 at 0.3 Hz, sine plus a slow noise. Characters get a warm rim light: a copy of their silhouette offset 2 px toward the lamp, filled `rgba(246,215,122,.35)`, clipped to the figure.

**R9. The belt.** A black lacquer band 36 px tall with a tread of repeating cream rosettes (8 px, every 28 px) as an SVG pattern whose `x` offset animates while the belt moves; a gold edge line top and bottom; the toys' reflection under the band: a flipped `<use>` of each toy at 18 percent alpha, masked by a gradient to 0 over 28 px.

**R10. Ghosts and rings.** A ghost (the Order) is the toy drawn at 42 percent alpha with a **chalk** treatment: a dashed 1.4 px cream outline and its attribute marks in chalk; a mismatch ghost (on the toy itself) is only the missing parts as dotted circles and a flower outline, 70 percent alpha. A match ring is a 4 px `g-gold` ellipse under the toy that scales in from 0.6 to 1 (180 ms).

**R11. Texture without a blur.** `art/grain.js` bakes one 256 x 256 grain tile once (seeded, 3 percent black and white specks, 1 px) and applies it as `background-image` at 14 percent opacity on lacquer plates and walls (`.lacq::after`); it never uses `mix-blend-mode`. Wall panels get a fine wood-grain streak from three long low-contrast sine strokes.

**R12. Brush edges and "wet" paint on toys.** A paint run animates a mask: the new colour wipes across the toy in a 300 ms brush-shaped sweep (a rounded polygon moving along the toy's long axis, `clip-path`), with a trailing 2 px darker wet line that fades in 500 ms.

### 6.4 The places (one look per night)

| Place | Light | Colour emphasis | Moving things |
|---|---|---|---|
| Title (night exterior) | Full moon top right, aurora ribbons across the upper left, gold lit windows | night blue, aurora, gold windows, red roof ridge, white snow | smoke from the chimney (6 cream puffs, slow), snow (40 flakes), window flicker, moon ring shimmer 0.05 Hz |
| Night 1, workshop bench (interior, evening) | One lamp left, warm; a window with soft snow behind | black lacquer panels with red beads, gold lamp pool, cream toys | lamp flicker, slow snow in the window |
| Night 2, gear cellar (interior under the roof) | Blue moon from a round skylight, gold lamps on the gear boards | brass, deep red gears, black beams | dust motes in the skylight beam (8), windmill shadow sweeping across the wall every 6 s |
| Night 3, painting loft | One hanging lamp, snow tapping a round window | cream drying toys on strings, blue pots, red doors | snow, hanging toys swaying 1 degree |
| Night 4, sorting hall | Row of paper-and-brass lanterns (gold), tall windows with aurora | red, blue and black toy lines on shelves, aurora in the glass | lanterns swaying, aurora live |
| Night 5, crank tower | Pale dawn, a cold sky-blue light from a high window, a lamp | steel-blue and cream with gold gears, red crank | wind-streaks in the window (thin cream lines, 6 s), gears turning |
| Night 6, workshop eve | Every lamp lit, a garland of gold stars, aurora in the windows | gold, red, black, a full glow | garland twinkle, snow |
| Yard (loading and rest) | Per night: evening, night, deep night, midnight aurora, dawn, midwinter noon | the sleigh black and red with gold, parcels in folk wrappers | snow, lantern flicker |
| Ending (ice and shore) | Blue noon, huge aurora, lanterns on the shore | night blue, aurora, gold lanterns, red sleigh | runners trail (two cream lines), aurora live |

### 6.5 Toys (`toySvg`)

Three silhouettes in a 120 x 120 box facing right, all built from simple parts with the union outline of R1: **horse** (Dala style: sturdy body, arched neck, small head, a cream crest-mane with three scallops, four stubby legs with round hooves, a tail swoosh, a cream saddle blanket with a gold edge and a dashed sky inner edge), **rooster** (egg body, round head, red comb of three circles, gold beak, two tail feathers with cream veins, a cream wing patch with gold edge, two legs and feet), **doll** (nesting doll egg: gold headscarf band with ring of cream dots, skin-tone face with eyes, cheeks and mouth, a cream apron with gold edge, a gold waist line).

Attributes are drawn as follows (coordinates in the 120 box):
- **Colour**: the body fill gradient (`g-.`, `g-r`, `g-b`, `g-k`) plus an emblem in cream at 92 percent: red heart, blue drop, black crescent (horse at 78,66; rooster at 42,70; doll at 60,72; size 5). Bare wood has no emblem.
- **Dots** (8 slots in fill order; cream disc, ink 1 px, white glint): horse `[51,59] [61,59] [51,68] [61,68] [51,77] [61,77] [56,63.5] [56,72.5]` on the blanket; rooster `[58,82] [64,85] [70,85] [76,82] [80,76] [56,74] [60,68] [72,66]` on the wing; doll `[36,98] [42,104] [52,107] [64,107] [74,104] [84,98] [32,88] [88,88]` on the apron hem. Radius 2.5 to 2.8.
- **Flower**: `goldFlower` radius 10 to 12 (horse at 32,70; rooster at 66,75; doll at 60,91).
- **Chipped** (night 4): the flower is drawn with a notch of the toy's body colour cut into it and two gold flakes on the ground.
- Rows of toys sit on the belt with their contact shadow; rows are tappable only in the Free Line.

### 6.6 Gears (`gearSvg`)

A gear of `n` teeth and size r: an ink outline polygon with `n` trapezoid teeth (pitch radius `r` units, tooth height 3.2 u outside and 3.4 u inside the pitch circle), a face in the size's colour (**8 teeth gold, 16 teeth blue, 24 teeth red**, so size is also visible from colour and from the printed number), a gold ring at 82 percent of the radius, six dark spoke windows, six cream studs, a gold hub with the tooth count in Berkshire Swash (font size `max(11, 0.34 r)`) and a sheen. The crank (driver) is black lacquer with a gold crank handle and a windmill-vane emblem; the drum is black with a red hoop and a belt picture; the brush wheel is cream with blue stripes and a brush picture; the carriage pinion is brass with a small carriage picture; a post is an iron pillar with a gold cap. A chain is drawn under the gears between its two pegs: a loop of gold links (6 px) round two hidden equal sprockets, with a small gold boss at each peg. Pegs: brass studs with a ring (64 px hit area, drawn at 20 px).

**Phasing so teeth really mesh** (visual only): when a gear A (angle `thetaA`, teeth `nA`) drives B (teeth `nB`) along the contact direction `phi` (the angle from A's centre to B's): put A so a tooth points at `phi` at start (`thetaA0 = phi`); then `thetaB0 = phi + 180 degrees - 180/nB` and thereafter `thetaB = thetaB0 - (thetaA - thetaA0) * nA / nB`. Propagate from the crank outward along the tree of meshes. Chain partners copy the angle.

### 6.7 Characters, states and designs

All people are flat painted folk figures with a 2.4 to 3 px ink keyline, round cheeks, simple dot eyes with a white glint, visible hands (mittens), boots, and a lacquer gloss streak on hair or hat. Built from SVG groups so states are pose changes of arms, head and mouth. Reference drawings: `tottSvg`, `audreySvg`, `ylvaSvg` in `look.js` (head and shoulders; the full-body versions use the same parts with a body and legs).

| Person | Design | Palette |
|---|---|---|
| **Audrey** | small, golden-blonde ponytail (`CAST.audrey.hair #E2BD5F`), blue wool cap with cream dots and a cream band, black apron with a gold border and cream dots over a sky-blue dress, cream mittens, black boots | blue, black, cream, gold |
| **Tott** (tomte) | knee-high, tall red pointed cap with a cream pom tassel and gold band with cream dots, huge cream beard hiding the mouth, round pink nose, grey-blue smock with gold collar line, red mittens, black boots | red, grey-blue, cream |
| **Ylva** | tall, grey bun with a red scarf, round glasses, black apron with a cream panel and a sky-blue rosemaling flower and scrolls, pale-blue mittens (cold) that turn rose (warm) in the ending | black, cream, sky, red |
| **Mia** | long black hair, red coat with cream dots, gold buttons | red |
| **Luke** | swept dark-brown hair, blue coat with black trim | blue |
| **Olivia** | pale-blonde bun, black coat with red cuffs and a cream scarf | black, red |
| **Hugh** | short auburn hair, red knit hat with a blue band, grey scarf | red |
| **Bella** | long chestnut hair, sky-blue shawl with a cream flower | blue |
| **Tristan** | short sandy hair, black fur-trim hat, red scarf | black |
| **Mommy** | long light-brown hair, black coat with gold trim, holding a lantern | black, gold |
| **Daddy** | short blond hair, red-and-black coat, holding a lantern | red, black |

Hair colours always come from `CAST[id].hair` and style from `CAST[id].style` (ponytail, long, bun, short, swept each a hair-shape function). Figures are at least 160 px tall in the talk, rest and ending scenes; never covered by text.

**States** (all idle loops are 2.4 s breathing: 1.5 percent scale on the torso, plus a blink every 3 to 6 seconds, random):
- **idle**: standing, hands together; Tott's tassel sways 3 degrees.
- **glad** (on a match): both arms up, a 6 px hop (220 ms), mouth open; Audrey claps; Tott's beard puffs and his tassel flicks.
- **thinking** (on a near miss, after a hint request, in the idle wiggle): head tilts 6 degrees, one hand under the chin or scratching under the cap; eyes look at the thing.
- **working** (Tott during a run): the brush arm moves with the tile; the carriage rolls; he nods at each Next.
- **dizzy** (Tott, tired): spiral eyes, head wobble 12 degrees for 1.2 s.
- **cold / warm** (Ylva): mittens pale blue with tiny shiver 0.6 degrees at 8 Hz; warm: rose and still.

### 6.8 Buttons, frames, tiles and type in this world

- **Tablet** (every button): the door plate of R4. Rest: black lacquer face, gold keyline, icon in cream and gold above, label under it (Andika 700 18 px, or Berkshire 22 px on red). **Primary** (Begin, Continue, Play, Next, Teach Tott, Put on my shelf): red lacquer face, gold-hi Berkshire label with an ink outline, 84 px high. **Pressed**: the plate sinks 3 px, its shadow shrinks, the red bead glows gold for 120 ms, a short wood "tock". **Selected** (a tile lifted, a gear held): lifts 6 px, scale 1.08, gold outline 3 px. **Disabled** (a tablet that has nothing to do right now, such as Undo at the start): 45 percent opacity, no pointer events; never used to tease something unavailable. **Focus** (keyboard, switch): dashed gold ring 3 px, 4 px outside the plate.
- **Sizes**: icon tablets 72 x 72 (HUD) or 64 x 64 (secondary), main actions 84 high and as wide as the label needs (at least 120), all with an 8 px clear gap.
- **Frames**: `frameSvg` for the Order card, the speech plaque, the visit cards and the grown-ups' scroll. The plaque is the frame with a cream-on-black text area and a name tab (a small plate with a notch) overlapping its top left edge.
- **Tiles**: `tileSvg`, 76 x 92 (64 x 76 when the rail is tight). The icon sits in the upper 55 percent (paint: brush plus a pot in the paint colour; dab: stick with a dot; flower: gold rosette; next: cog and arrow; cloth: a wavy cloth), the word below. Frames: **Repeat** is a red-lacquer plate with a gold bead rod on top (8 beads, lit ones gold, number in Berkshire in the belly) and a hollow room framed in gold; its header carries a small painted nesting doll on the left; **If** is a black plate with a round lamp socket on the left (a brass ring with a glass eye that shows the chosen look: a colour swatch, a horse, a rooster, a doll or a flower) and two rooms, Yes (lamp lit, gold) and Otherwise (lamp dim); **Until the end** is a red plate with a small flag. Swatches (looks) are round 64 px brass-ringed discs: colours show the paint with its emblem, kinds show the toy silhouette.
- **The chest**: a lacquered tray (black, red inner edge, rosemaling in the lip) with up to two shelves. **The rail**: a carved black lacquer track with a red painted border, a gold inlay line along its foot and a row of cream beads under its lip, with a faint numbered doll in every empty place (one per budget slot). **The belt**: R9.
- **Type in the world**: lines in plaques are Andika 700 cream on lacquer; the title, banner, numbers and tablet labels on red are Berkshire Swash gold with an ink outline. Never any text over art without a plate under it.
- **Speaker icon**: a small brass horn on a 72 px tablet; tapping the plaque text also repeats the line.

### 6.9 Scene compositions

Design sizes: landscape 1024 x 768, portrait 768 x 1024; other sizes scale the picture by `min(W / 1024, H / 768)` (landscape) or `min(W / 768, H / 1024)` (portrait), stretch background layers to the full viewport (sky and ground are drawn extra wide or tall), and keep every control at its pixel size, anchored to the edges (never scaled below 64 px). 1366x1024 and 744x1133 use the same layouts with the extra room going to the picture. Phones (390x844, 844x390) use the portrait or landscape layout with smaller pictures and the wrapping rules in 3.8; they are "usable", not composed. Safe-area insets are added to every fixed position. `layout.js` is a pure function per scene returning rectangles so that the layout test can check overlaps and bounds.

**HUD (every scene).** Home 72 x 72 at (12 + left inset, 12 + top inset). Right cluster, right-aligned at 12 px from the edge, 72 x 72 each, gap 10, from the right: Hint (puzzle scenes), Repeat (talk and puzzle scenes; accessible name Read again), Voice (a speaker with waves; hook `voice`), Sound (a note; hook `sound`). The banner plaque (64 high) sits between Home and the cluster: at most 580 px wide in landscape, about 330 px in portrait, where it drops its seals and uses 24 px type. No scene puts art or text under the HUD except the picture itself.

1. **Title.** Landscape: layers back to front: sky (aurora ribbons across the upper left, y 40 to 260), the **moon** at (780, 170) r 40 with a protected radius of 110 px (nothing over it), far pines (y 380 to 560), the **workshop** (x 250 to 620, y 330 to 600: black timber, red door, two gold lit windows, a steep snowy roof, a chimney with smoke), near pines at both edges, snow ground from y 570, the sleigh with parcels (x 640 to 900, y 520 to 640), a lantern post. The **sign** that carries the name: a black lacquer board with a red bead border and gold diamond notch hung from two carved brackets over the left of the picture, x 150 to 590 by y 100 to 220 (440 x 120), "Toy Factory" in Berkshire Swash 64 px gold with ink outline, a rosette at each end; it never overlaps the moon or the faces. **Audrey and Tott** at the lower left (x 40 to 240, y 500 to 676), facing the house, waving. Buttons in a row at y 690 to 752, centred: **Begin** (280 x 84) with **Free play** (180 x 64); with a save: **New game** (180 x 64), **Continue** (320 x 84, its second line shows "Night 3 . Six dots" in Andika 15), **Free play** (180 x 64). Top right: Sound, Voice and the book icon for the grown-ups' note (72 each). Portrait: moon at (570, 210) r 46; aurora y 80 to 300; the sign 560 x 150 at x 104 to 664, y 330 to 480 between two carved posts; the workshop x 150 to 620, y 500 to 760; sleigh left foreground x 20 to 330, y 760 to 860; Audrey and Tott right foreground x 520 to 740, y 740 to 900; buttons: Continue or Begin (340 x 84) at y 822 to 906, then a row of New game and Free play (each 150 x 64) at y 918 to 982 (bottom inset added).
2. **New-game question.** Over the dimmed title (black at 55 percent), one frame 560 x 360 (landscape) or 640 x 420 (portrait): Tott holding a closed storybook (picture 200 px), the line `confirm.say` in the plaque style, and two equal tablets (each 220 x 64): **Keep my story** and **Begin again**. Hook names `keep-story`, `confirm-new`.
3. **Grown-ups' note.** A cream-on-black scroll frame 640 x 560 (landscape) or 600 x 760 (portrait), headings in Berkshire, body in Andika 20 with its own inner scroll, a close tablet 72 at the top right of the frame, a small row of credits.
4. **Talk (the picture book).** The illustration fills the screen above the plaque. Landscape: picture y 0 to 560 (HUD over it), plaque x 24 to 1000, y 572 to 748 (176 high): name tab on the top left edge, text x 48 to 800 in 28 px Andika 700 (up to three lines), speaker 72 at x 816, **Next** 84 x 84 at x 900 to 984. Portrait: plaque 214 high (two lines of 26 px text, speaker and Next on a row below); under 560 px wide the plaque is 274 high (four lines). Figures stand with feet no lower than the plaque's top minus 24 px; 260 to 350 px tall in landscape; faces never under the plaque or HUD. Pictures (one per beat group): prologue 1 the polar night sky with a blue noon band (no people); 2 Kallby seen from above, lit windows; 3 the frozen fjord with Isby's far lights and a buried road; 4 a lone sleigh in a shed under cloth; 5 six lanterns on a string, the first lit; night 1 the workshop bench with Ylva (cold hands), Tott peeking over the bench; letters: the child's portrait (letter frame in front, child at the left); night 2 the gear cellar and the windmill axle; night 3 the loft with drying toys; night 4 the sorting hall; night 5 the crank tower at dawn; night 6 the workshop with every lamp lit.
5. **Choice** (spare horse, chipped horse, seat). The picture of the moment (a horse on the table with a gold sparkle, the chipped flower, the empty front seat) in the upper 60 percent; two or three equal tablets 300 x 110 each (picture of the thing and the label) centred under it, gap 16; portrait stacks them with 84 px gaps from the picture.
6. **Line** (puzzles 1 to 3, 7 to 13, 17 to 19, the chip). Landscape rectangles at 1024 x 768: window frame (12, 92, 1000, 308) holding: the rack rail at y 100 to 128; Tott's carriage at y 128 to 200 above the brush toy; the **Order row** (ghost toys 56 px, hung from brass hooks) at y 204 to 262; the **toy row** at y 266 to 366 (cells min(104, (1000 - 48) / count) wide); the **belt** at y 366 to 396; the **crate** at the right (x 880 to 996, y 320 to 396); crate tabs (2 round 64 px tablets) at x 24 to 96, y 280 to 352; the high window and lamp behind. **Line strip** (a solid plate with the current line): (12, 404, 1000, 46). **Rail** (12, 456, 1000, 100) with the budget pegs at y 560 to 574. **Chest** (12, 582, 700, 174): shelf A (paints, marks, Next, Cloth) and shelf B (frames, looks, stop peg), tiles 72 x 78. **Controls** (724, 582, 288, 174): row 1 Undo, Clear, Fast, Step (64 each); row 2 Hand (64), Another crate or Teach Tott (84), **Play** 120 x 84. Portrait at 768 x 1024: window (12, 92, 744, 378) with the same layers re-spaced (rack y 100 to 130, carriage 130 to 210, order row 214 to 284, toys 290 to 400, belt 400 to 440, crate at the right); strip (12, 476, 744, 46); rail (12, 530, 744, 120, growing to 176 and pushing the chest down); chest from y 660 with two shelves of 76; control row at y 900 to 984: Undo, Clear, Hand, Fast, Step (64 each) at the left and **Play** 150 x 84 at the right, Another crate or Teach Tott (84) between. The ghost Order row, toy row, rail and carriage share one x grid so each ghost sits above its toy. **Squeeze order** when insets or a short screen take height (iPad with home indicator, 1133x744 with insets): the window gives up its first 24 px, then the strip 4 px, then the rail 8 px; the minimums are window 260, strip 40, rail 96 (one row of tiles), chest 164 (two shelves of 72), HUD 84, and the layout test asserts that the sum with gaps fits every view in `IPAD_VIEWS`.
7. **Gear** (puzzles 4 to 6, 14 to 16, the gearbox of 19). Landscape: plate frame (12, 92, 704, 664); the board is scaled to fit with unit `u = min((704 - 32) / (extentX + 6), (664 - 32) / (extentY + 6))` (about 28 px for an 18 x 12 plate, so a 24-tooth gear is 168 px across), centred; right column (728, 92, 284, 664): **goal card** (frame 284 x 140 with the loads' goals in chalk), **tray** (284 x 390; each gear slot at least 120 x 120 with a count badge), **Undo** and **Clear** 64 px at y 660. Portrait: the plate rotates 90 degrees clockwise so the crank lands at the top left and the plate fills (12, 92, 744, 608); tray row (12, 712, 744, 160); goal card (12, 884, 460, 106); Undo and Clear (64 each) and Next (84) to its right. Numbers and arrows counter-rotate so they stay upright.
8. **Loading.** Strip (the line `load.1`) under the HUD at y 92 to 148; the yard picture; a **table** with the parcels in two rows (each 150 x 120, x 40 to 600, y 400 to 620) and a ribbon spool; the **sleigh** (x 620 to 1000, y 330 to 640); Ylva behind the table (x 60 to 200, y 300 to 560), Tott on the table's edge; **Next** (84) at (900, 664) appears only when all parcels are aboard. Portrait: sleigh y 130 to 470 across the width, table y 520 to 840, Ylva and Tott left of the table, Next at the bottom right.
9. **Rest.** The yard at the night's own light (full-bleed); the sleigh centre-left (x 60 to 620, y 300 to 600); Ylva, Tott and Audrey at the right (x 660 to 980, y 330 to 600), glad poses; the line strip at y 92 to 148; three equal tablets 232 x 84 centred at y 664 to 748, gap 16 (portrait: sleigh y 160 to 520, figures y 560 to 800, tablets one row at y 880 to 964; phones stack them).
10. **Pause** (once per sitting). The rest scene plus a plaque 560 x 150 above the tablets holding `pause.1` and two tablets 200 x 64: **Rest here** and **Keep going**; the three rest tablets stay.
11. **Workshop hub** (Free play). A wide interior of the workshop with five carved objects as buttons with their own tablet label under each (84 px high, label Berkshire 22): Toy Bench at the left (x 30 to 290, y 340 to 620), Free Line (x 300 to 560, y 300 to 600), Gear Garden (a great wheel on the back wall, x 450 to 650, y 120 to 300, drawn only after night 2), the Sleigh door (x 620 to 820, y 300 to 620, the yard and sleigh seen through it), the Wall (x 820 to 1000, y 200 to 600). Tott and Ylva idle at the bottom centre; the strip `hub.say` at the top. Portrait: a 2 x 3 arrangement of the same objects, each about 340 x 280, with the figures at the bottom.
12. **Toy Bench.** Landscape: stage (12, 92, 588, 664) with the lathe and the toy 300 px tall swinging slowly; the shelf strip at the bottom of the stage, 12 slots in two rows of six (64 px each); controls (612, 92, 400, 664): kind (three tablets 120 x 84), colour (four tablets 90 x 72), dots stepper (minus, big number, plus: 64 px each), flower toggle (84 x 64), motif (three tablets 64), **Put on my shelf** (84, primary). Portrait: stage (12, 92, 744, 430); controls in two columns y 530 to 800; shelf rows y 810 to 950; the primary tablet at the bottom right.
13. **Free Line.** The Line scene without an Order row, with the row editor (tap a toy cell to cycle kind and colour; **Shuffle** and **From my shelf** tablets of 64 px at the top right of the window), a rail of up to 24 tiles (two rows when needed), and **Hang on the wall** (84) in place of Another crate.
14. **Gear Garden.** The Gear scene without goals; the right column holds four infinite stacks (8, 16, 24 teeth and a chain tool), a **Flip crank** tablet (84) and Undo and Clear.
15. **Sleigh visit.** The yard with the sleigh large (x 140 to 900, y 250 to 600, parcels in six stacks), the front seat and four back hooks; a shelf toy tray at the bottom when she is placing an extra; **Back** (84, bottom left) and **Wall** (84, bottom right). Portrait: the sleigh y 200 to 520 scaled to the width (x 24 to 744) with the parcels in six stacks, the seat and hooks as a row at y 540 to 620, the shelf tray y 640 to 760 when she is placing an extra, **Back** and **Wall** at y 880 to 964. Parcel card: frame 560 x 420 with the row of toys, the pattern strip, **Watch** (64) and close (64).
16. **Wall.** Frame (12, 92, 1000, 664): the seal ribbon (14 seals, 64 px, y 100 to 164; portrait: two rows of seven); strip grid (landscape 7 columns by 4 rows of 140 x 130 cells at y 180 to 700; portrait 5 by 5 cells of 148 x 112 at y 250 to 810); the "mine" row is the last row; **Back** (84) bottom left, **Sleigh** (84) bottom right. A strip opens a replay card like the parcel card.
17. **Ending.** Talk layout with its own pictures: the sleigh on the ice at blue noon under a huge aurora (end.1, end.2); the shore with lanterns and Mommy and Daddy (end.3, end.4); the children lifting parcels (end.5 to end.8; the shiny horse and the seat toy visible if given); Ylva's warm hands at the bench and the porridge bowl (end.9, end.10); the last picture: a lit window across the ice with a small figure opening a parcel (end.11). After it, the rest scene's three tablets.
18. **Chip mending** (night 4). The line scene reduced to one large toy (200 px, centre), the chest with only Cloth and Flower, no rail, no card; a **Done** tablet (84) appears when the flower is whole.

### 6.10 Motion list

All durations at normal speed; reduced motion in the last column.

| Name | Trigger | Duration, easing | What moves | Reduced motion |
|---|---|---|---|---|
| Breath | always (people) | 2.4 s sine loop | torso scale 1.5 percent | off |
| Blink | random 3 to 6 s | 120 ms | eye ellipses scaleY to 0.1 | stays |
| Tassel sway | always (Tott) | 3 s sine | tassel and hat tip 3 degrees | off |
| Lamp flicker | always | 0.3 Hz plus noise | glow alpha plus or minus 0.04 | off |
| Aurora drift | always (outside views) | 60 s | ribbon phase | one still frame |
| Snow | outside views | 40 flakes, 20 fps | slow fall, 8 to 24 px/s | off |
| Tile lift | press on a tile | 120 ms ease-out | scale 1.08, rotate 3 degrees, shadow | scale only |
| Tile settle | drop | 220 ms spring (overshoot 4 percent) | into the slot; neighbours glide apart 160 ms | 90 ms linear |
| Tile bounce | rail full | 260 ms | hops back with two small bounces | 90 ms |
| Run glow | each tile during Play | 450 ms (160 ms fast) | gold glow sweep across the tile | stays |
| Brush wipe | Paint | 300 ms | colour wipes over the toy (R12) | 90 ms fade |
| Dab pop | Dab | 200 ms | dot scales 0 to 1.15 to 1 | fade |
| Flower draw | Flower | 400 ms | petals appear one by one | fade |
| Cloth swipe | Cloth | 320 ms | cloth crosses the toy; marks fade; three sparkles | fade |
| Carriage step | Next | 350 ms ease-in-out per toy | carriage rolls on its rack, cog turns | 120 ms |
| Bead flick | each lap | 120 ms | one bead on the rod flicks | stays |
| Lamp look | If | 180 ms | the lamp glows bright (yes) or dim (no) | stays |
| Gold rings | match | 180 ms each, 80 ms stagger | scale 0.6 to 1 | fade |
| Glad hop | match | 220 ms | Tott and Audrey hop 6 px | off |
| Belt slide | match, finishing | 900 ms ease-in-out | whole row slides into the crate | 200 ms fade |
| Gear turn | always on the plate | crank 1 turn per 4 s | rotation about hubs | quarter speed |
| Gear drop | place a gear | 200 ms spring | scale 1.1 to 1, teeth settle | 90 ms |
| Gear shudder | jam | 14 Hz, plus or minus 1.5 degrees | all gears of the ring | off, arrows crossed |
| Parcel tie | tap in loading | 700 ms | ribbon winds, bow pops | 200 ms |
| Parcel to sleigh | drag or tap | 420 ms arc | parcel flies with a 40 px arc and settles with a bounce | 120 ms |
| Seal drop | word earned | 500 ms | seal drops onto the ribbon with a small swing | fade |
| Hint pulse | Hint rung 1 | 1.2 s, 3 times | gold ring scales 1 to 1.25 and fades | static ring 2 s |
| Caret glow | during a drag | 600 ms loop | gold carets pulse | steady glow |

### 6.11 Transitions

**The painted doors.** Between scenes (title to talk, talk to puzzle, puzzle to loading, and so on) two black lacquer door leaves, each with a red bead border, a gold boss and a mirrored rosemaling flower, slide in from the left and right edges to meet at the centre (340 ms ease-in), hold 80 ms while the next scene is built behind them, then slide out (340 ms ease-out). The doors are one baked canvas pair per size. Reduced motion: a 180 ms fade through black. Within a scene (parcel to sleigh, Stay and look) the picture does a 240 ms cross-fade. The doors never play twice in a row, never during a puzzle run, and `busy` is true while they move.

### 6.12 Icon

**App icon** (512 x 512, also the source for 192, 512 and the maskable 512 with a 20 percent safe margin, plus the 180 x 180 Apple touch icon): a rounded-square of the night gradient (`#060D1E` to `#16305A`), a green and violet aurora ribbon across the upper third (two flat bands as in R5, ink 4 px outlines), a gold-ringed black lacquer disc (r 150) in the centre holding a red lacquer horse in profile facing right (body, arched neck, head, four legs, cream crest-mane, cream saddle blanket with three dots, gold flower on the haunch; `toySvg({k:'H',c:'r',d:3,f:1})` scaled), three small near-black pines along the bottom with a lit gold window beside them, and a thin gold border. `scripts/make-icons.mjs` keeps its raster helpers and PNG writer and redraws: replace the palette constants with the new palette, replace the old scene with: gradient background, two aurora bands as filled sine polygons (`fillPoly` helper using scanline fill, added to the script), the disc and ring (`fillCircle`), the horse from ellipses and rounded rectangles (body ellipse, neck rotated ellipse, head ellipse, legs as rectangles, crest circles, saddle rectangle, dots, a five-petal flower of five ellipses) with a 3 px ink outline made by drawing each part first at +3 px in ink, then in colour (the union-outline trick of R1), and pines as triangles. Verify by viewing the generated PNGs. `public/favicon.svg` is the same picture as vector (the disc, ring and horse; no pines). **Hub tile** (`meta.js`, 160 x 150): the same picture in an arched black frame with gold keyline; `meta.tone` keeps its existing field name and value (the hub is a different repository). **Manifest**: `name` "Toy Factory", `short_name` "Toy Factory", `theme_color` `#0A1428`, `background_color` `#0A1428`; `index.html`: `theme-color` `#0A1428`, body background `#0A1428`, description "Toy Factory: a lacquer-and-aurora workshop game about careful work, gears and first programming. For one bright child."

## 7. Sound specification

**Character.** A wooden marimba, a kantele (a plucked Nordic zither) and soft cog ticks: warm, dry, quiet. Everything goes through `withMix` / `audio.tone` from `src/sound.js` (the shared mixer; never a second `AudioContext`). Nothing is above gain 0.07; most cues sit at 0.02 to 0.05. A cue of one kind is ignored if the same kind played less than 90 ms ago (gear ticks excepted). With no mixer (`audio` null or a fake) every cue returns false and nothing throws.

| Cue | When | Recipe |
|---|---|---|
| `tock` | any tablet pressed | triangle 220 to 165 Hz, 70 ms, gain .045; plus a 18 ms bandpass noise click (1.2 kHz), gain .02 |
| `lift` | a tile or gear is picked up | sine 880 to 1180 Hz, 30 ms, gain .02 |
| `drop` | a tile or gear is set down | triangle 196 Hz, 90 ms, gain .05; a 10 ms noise click |
| `knock` | rail full, gear bump | triangle 130 to 98 Hz, 110 ms, gain .05 |
| `paint` | Paint tile | a 280 ms bandpass noise swish sweeping 900 to 2200 Hz at gain .025, plus sine 440 Hz, 120 ms, gain .03 |
| `dab` | Dab | marimba C5 (sine 523 Hz, 220 ms, gain .045, with a 4th harmonic 2092 Hz, 50 ms, gain .015) |
| `flower` | Flower | marimba E5 then G5 60 ms later, same envelope |
| `next` | Next | a wood-block clack: triangle 330 Hz 40 ms and 880 Hz 25 ms at gain .04, plus two cog ticks (1800 Hz, 10 ms) |
| `lap` | a repeat starts another lap | sine glide 300 to 450 Hz, 120 ms, gain .02 |
| `ask` | If lamp | two notes G4 (392) then B4 (494) for yes, B4 then G4 for otherwise, 90 ms each, gain .03 |
| `cloth` | Cloth | lowpass noise 500 Hz, 260 ms, gain .025 |
| `match` | a crate matches, or a gear goal is met | kantele arpeggio D4 F4 A4 D5 (293.7, 349.2, 440, 587.3 Hz) at 0, 90, 180, 300 ms; each a triangle plus a sine at twice the frequency (gain .35 of the first), exponential decay over 900 ms, gain .05; a tiny bell shimmer 2349 Hz, 400 ms, gain .01 |
| `ring` | a gold ring appears | sine 1568 Hz (rising a semitone per toy), 60 ms, gain .018 |
| `tie` | ribbon tied | band-passed noise rustle (3 kHz), 500 ms, gain .018 |
| `seal` | word seal | sine 1318 plus 1976 Hz, 600 ms, gain .02 |
| `door` | scene change | triangle 90 Hz, 160 ms, gain .06 as the doors meet; a soft whoosh (existing `audio.whoosh(0.05)`) as they open |
| `hint` | Hint pressed | sine 1046 Hz, 60 ms, gain .02 |
| `jam` | a ring jams | three knocks of triangle 110 Hz, 60 ms apart, gain .04 |
| gear ticks | while gears turn | one tick per tooth passing the contact of the crank's mesh, capped at 12 per second: triangle 1400 Hz (8 teeth), 900 Hz (16), 600 Hz (24), 8 ms, gain .008, pitch plus or minus 3 percent random; plus a 70 Hz sine hum at gain .01 while anything moves |

**Ambient bed** (`sound/ambient.js`), on only when sound is on and never at the title before the first tap: wind (a looped 2 s noise buffer through a 380 Hz lowpass, gain .014 with a 0.07 Hz LFO of depth .006), a low drone (sine D2 73.4 Hz and A2 110 Hz, gain .008 each) and sleigh bells every 8 to 16 seconds (sines 2637, 3136, 3951 Hz, 350 ms each, gain .006, random delays). Fades in over 2 s, out over 0.5 s. While the narrator speaks, the bed is ducked by half over 120 ms. The Sound toggle silences cues and the bed; the Voice toggle only stops speech. Both are saved in `set`.

**Voice.** `speech.js` keeps `createSpeech(audio)` (shared voice, narrator `toy-factory` F3). Line playback: `speak(text, who)` is called in the tap that asked for the line; a newer line cancels the one before; speech never blocks any step. `prepare()` at each scene change queues the next scene's lines at low priority (opening beats, the first puzzle's intro and done lines, at most 24 lines). Children read their letters in their own cast voices; Ylva and Tott use the narrator voice. Respellings as in 2.5. Every spoken line is also shown; **Read again** and the plaque text repeat it. The game plays fully silent.

## 8. Save schema and migration

**Key and storage.** `SAVE_KEY = 'sparkle-toy-factory'` is the only `sparkle-...` string literal in `src/games/toy-factory` (the gate writes broken values into every such literal). One JSON document, written **synchronously after every meaningful change** (a rail or gear change, a hand action, a solved puzzle, a choice, a scene change, a setting). It is under 6 KB. Reads and writes sit in try/catch; on any failure the game keeps its session in memory and plays on.

```
{ "v": 2,
  "story": {
    "started": true,
    "done": { "<puzzleId>": { "rail": "<program text>"|null, "gears": { "x,y": 1|2|3 }|null, "ribbon": "r"|"b"|"g"|null, "shown": false } },
    "at": { "scene": "talk"|"line"|"gear"|"load"|"rest"|"choice"|"hub"|"ending"|"chip", "night": 1..6, "beat": 0.., "puzzle": "<id>"|null },
    "cur": { "id": "<puzzleId>", "rail": "<text, @ marks a stop peg>", "gears": { "x,y": 1|2|3 }, "hint": 0..3, "hand": false, "crate": 0.. }|null,
    "loaded": ["<puzzleId>", ...],
    "choice": { "spare": null|"kept"|"gave", "chip": null|"mended"|"sent", "seat": null|"toy"|"none", "seatToy": { "k":"H","c":"r","d":0,"f":0,"m":0 }|null },
    "words": ["sequence", ...],
    "ended": false },
  "free": { "shelf": [ toy, ... up to 12 ], "bench": toy|null, "patterns": [ { "rail": "<text>", "row": "H.0- ..." }, ... up to 6 ], "garden": { "gears": {...}, "links": [["x,y","x,y"]], "flip": false }|null },
  "sleigh": { "extras": [ { "hook": 0..3, "toy": toy } ] },
  "set": { "voice": true, "sound": true },
  "note": { "oldShelf": false } }
```
A toy is `{ k: "H"|"R"|"D", c: "."|"r"|"b"|"k", d: 0..8, f: 0|1, m: 0..2 }`.

**Sanitising (`parseSave(raw)`, pure, never throws).** Parse the string (a parse error gives a fresh session). Every field is type-checked on its own and the version number is not trusted: anything that is not a plain object, array, string or number of the right kind becomes its default.
- `done`: only puzzle ids in the data; a `rail` is kept only if `parse` accepts it, its size is within the puzzle's budget and it uses only the puzzle's tiles (else `null`; the Wall then draws the stored solution 1); `gears` is kept only if every peg exists on that board, sizes are 1 to 3, the counts fit the tray and `analyse` finds no bump or jam (else `null`).
- `cur`: kept only if its puzzle is known and not done; its `rail` and `gears` are sanitised as above; `hint` clamps to 0..3; `crate` to the puzzle's crates.
- `at`: kept if the scene name is valid and, for a puzzle scene, the puzzle is known; else derived: `cur` present gives its puzzle; started with nothing else gives the current night's opening.
- **Night** is never trusted from the file: it is the night of the first undone puzzle (6 if all are done). A stored `done` of a later puzzle with an earlier one missing is kept (puzzles can be replayed from the Wall in any order, nothing is locked), but the story position follows the first undone one.
- `choice` values must be in their enums, `seatToy` is a clean toy or null; `shelf` and `extras` are cleaned toy by toy and truncated (12 and 4); `patterns` need a parsable rail of at most 24 tiles and a parsable row of 1 to 10 toys; `words` keeps only the 14 known ids; `set` flags default to true.
- Unknown keys are dropped; numbers are floored and clamped; strings are capped at 400 characters.
- The gate's value `{"v":2,"chapter":"zz","done":7,"progress":null}` has no `story`, so it becomes a fresh session. `{"v":99,"x":[1,` is a parse error: fresh.

**Migration from v1** (the shop game). A v1 payload is an object with `progress` (or the flat form with `coins`, `sold`, `helpers` at the top and no `story`). Nothing in it maps to the new story, so the story starts fresh. What carries over is her sold toys, as a shelf: for each old toy she sold at least once (`progress.sold[kind] >= 1`) one shelf toy is made, at most six:

| v1 toy | v2 shelf toy |
|---|---|
| car | blue horse, 2 dots (`Hb2-`) |
| boat | red rooster with a flower (`Rr0f`) |
| duck | bare rooster, 3 dots (`R.3-`) |
| blocks | black doll, 5 dots (`Dk5-`) |
| doll | red doll with a flower (`Dr0f`) |
| top | black horse, 4 dots and a flower (`Hk4f`) |

All other v1 data (coins, price, upgrades, helpers, days, spent, shop, ledger) is dropped. If at least one toy was made, `note.oldShelf = true` and the hub shows Ylva saying `shelf.old` once, then the flag clears. A v1 save with no sales becomes a plain fresh v2. The first write after loading is always v2. The migration is a pure function, covered by tests with a full v1 sample, the flat legacy form and hostile variants.

**Resume.** `Continue` shows "Night N . title" where the title is the open puzzle's, or "Rest" or "The story so far" at a rest scene. It restores `at`: a puzzle scene restores the puzzle with `cur.rail` or `cur.gears` placed exactly (including stop pegs, mode and hint rung); a talk scene returns to its beat; the ending goes to the hub. **New game** confirms once (6.9, with a picture and `confirm.say`), then replaces `story`, `sleigh` and the choices with fresh ones, and keeps `free` (shelf, bench toy, patterns, garden) and `set`: the toys she made at the Bench are free play, not progress, and are not put away. (The BIBLE says New game replaces progress; the shelf is creations.) The confirm picture shows the shelf toys staying on their shelf so the question is honest.

## 9. Module plan and test plan

### 9.1 Files in `src/games/toy-factory/`

```
game.js            mount(root, api): builds the app, installs window.__sparkleTest (always), returns destroy
app.js             router and glue: session, speech, sfx, doors, scene lifecycle (mount/unmount, pause loops when hidden)
story.js           pure: beats, flow, pause-once rule, choices, ending; line ids only
machine.js         the pattern machine (from docs/proto/vm.mjs): parse, unparse, size, run, solves; the parser also accepts the stop-peg mark @ (kept in the rail model, ignored by run)
gears.js           the gearbox (from docs/proto/gears.mjs) plus phase maths for drawing
hints.js           guide choice and the three rungs (line and gear)
rail.js            rail model: tree, carets, insert/move/remove, magnet pick, undo stack, budget
puzzles.js         imports data/puzzles.json; byId, nightOf, chestOf, parcelRow, belt step from gears
data/puzzles.json  the block of section 4.6, byte for byte
data/lines.json    the block of section 2.5, byte for byte
save.js            SAVE_KEY, parseSave, loadSession, saveSession, migrate
speech.js          createSpeech (kept), respell table, prepareFor(scene)
layout.js          pure rectangle functions per scene and orientation; IPAD_VIEWS for the tests
sound/sfx.js       cues of section 7
sound/ambient.js   the bed
ui/                tablet.js, plate.js, plaque.js, hud.js, chest.js, railview.js, rowview.js, boardview.js, trayview.js, doors.js
scenes/            title.js, talk.js, line.js, gear.js, load.js, rest.js, hub.js, bench.js, sleigh.js, wall.js, grownups.js, ending.js
art/               palette.js, paint.js, grain.js, toys.js, gearsvg.js, tiles.js, people.js, frames.js, sky.js, bake.js, scenes/*.js
test-hook.js       window.__sparkleTest (9.4)
meta.js            hub tile icon
game.css           layout and states only; art comes from art/
```

**Delete** (and their tests): `art.js`, `view.js`, `stage.js`, `workshop.js`, `play.js`, `logic.js`, `lines.js`, `sounds.js`, `layout.js` (replaced), the old `game.css`, `src/kit/wood.js`, `src/kit/physics.js`, `test/kit-wood.test.js`, `test/kit-physics.test.js`, `test/toy-factory.test.js`, `matter-js` in `package.json` (and `package-lock.json`). **Keep**: `src/kit/motion.js`, `src/kit/touch.js` (tests stay), `src/press.js`, `src/cast.js`, `src/main.js`, every file on the do-not-touch list. `package.json` gains `"design:verify": "node docs/proto/verify.mjs"`. JS budget: the whole bundle stays well under 900 kB (estimate 300 to 400 kB; the voice engine is its own chunk as today).

### 9.2 Repository chores (once, at the start and the end)

- Fonts: `npm pack @fontsource/berkshire-swash@5.3.1 @fontsource/andika@5.3.1` in a temp folder, copy the three woff2 files (names in 6.2) and the two licence files to `public/fonts`, remove Fredoka files, update `public/sw.js` REQUIRED and `src/style.css`, add preloads to `index.html`.
- `index.html`, `public/manifest.webmanifest`, `public/favicon.svg`, icons (`npm run icons` after rewriting `scripts/make-icons.mjs`, 6.12), `meta.js` tile, `README.md` (what the game is, how to play, `npm run dev|test|build|design:verify`, the gate command, a link to `docs/DESIGN.md`).
- `scripts/play.mjs` (9.5) and the hook (9.4).
- Delete `docs/proto/look.png` only if the repo gets heavy; keep `look.html`, `look.js`, `verify.mjs`, `vm.mjs`, `gears.mjs`, `enumerate.mjs`, `edits.mjs` as long as this document exists.

### 9.3 Test plan (`npm test`, plain `node --test`, no DOM library; DOM-facing code takes its `document` and `audio` as arguments so tests pass fakes)

| File | Asserts |
|---|---|
| `machine.test.js` | each tile's effect (paint covers dots and flower; dots cap 8; flower idempotent; cloth keeps colour; Next by step plus 1, minus 1, 2, 3, 0); If with no toy takes Otherwise; Until the end stops at the last toy and at 24 laps; 600-tile tired guard; parse and unparse round trip; size counts frames and contents; text notation errors throw |
| `gears.test.js` | mesh, bump and non-touch by distance; opposite turning; idler keeps speed; 24 to 8 gives 3; 3-4-5 triangle jams; chain copies speed; post bump; the phase formula keeps a tooth at the contact point |
| `puzzles.test.js` | for all 19 puzzles: stored solutions solve every crate within budget with only chest tiles; `over` solve but exceed the budget; `traps` do not solve; debug `given` fails and the smallest repair is as stated (2 edits for puzzle 9, 1 move for puzzle 18); gear: stored solutions meet goals, essential-solution counts match 4.3; puzzle 19: the stored gears give step 3 and the stored rail solves it; the belt steps reachable on the final board are +1 and +3 and only +3 fits the rail; the second crate checks of puzzles 11, 12, 13, 18 |
| `design-data.test.js` | the two JSON blocks in `docs/DESIGN.md` are byte-identical to `data/puzzles.json` and `data/lines.json` |
| `lines.test.js` | the lint of 4.1: speakers in `SPEAKERS`, at most 12 words, ASCII, banned words, every puzzle has `intro` and `done`, every line id used by `story.js` exists |
| `save.test.js` | fresh; junk strings; the gate's two values; arrays and numbers where objects belong; v99 with extra fields; v1 full and flat samples migrate as in section 8; a rail that is too long or uses a missing tile is dropped; gears with a bump are dropped; storage that throws on get and set; save then load round trip; a puzzle `cur` restores exactly; every one of 200 seeded random mutations of a valid save loads without throwing |
| `story.test.js` | the flow: begin, prologue, night 1 opening, puzzles, loading, rest; Next night never fires by itself; the pause is offered once per sitting after the third night and not again; choices set flags and their lines; the ending needs the seat choice; New game keeps the shelf |
| `rail.test.js` | insert, move, remove with frames; the budget and rail-full result; undo and clear and undo again; nearest caret within the magnet and the fallback to the end; frames carry their contents when moved; stop pegs; text round trip |
| `hints.test.js` | the guide is the stored solution with the fewest edits from the rail (insert, remove, replace, change a count or look, move; up to three edits, else the longest common start); from an empty rail, a half-built rail, and the given rails of puzzles 9 (two edits) and 18 (one move) rung 1 points at the first differing toy and the first edit, rung 2 is exactly the first edit, rung 3 is every edit and applying them solves the puzzle; for gears the same by pegs |
| `layout.test.js` | for each scene and each of the eight views in `IPAD_VIEWS` plus 390x844 and 844x390: every rectangle inside the viewport minus insets, controls at least 64 px (main actions 84), no two controls overlapping, the plaque not under the HUD, the toy row and the Order row aligned |
| `art.test.js` | palette contrast pairs at least 4.5; `toySvg` draws exactly `d` dot circles for each kind; `gearSvg(n)` has n teeth; every generator returns balanced SVG with unique ids; font files and licence files exist in `public/fonts`; `sw.js` REQUIRED paths exist |
| `sfx.test.js` | with a fake mixer every cue plays, no gain above .07, the 90 ms debounce, no mixer returns false |
| kept | `kit-motion`, `kit-touch`, `press`, `audio-session`, all `voice-*` tests |

`npm run design:verify` also runs in CI of this repo if one is added.

### 9.4 `window.__sparkleTest` (read-only; installed in every build)

Defined in `test-hook.js` and installed by `game.js` always, not only in dev. No setters, no click. Positions are the centre of the visible control in client pixels (after layout, scaling and rotation), `null` if not on screen.

```js
window.__sparkleTest = {
  state() {          // plain JSON, safe at any time
    return {
      screen,        // 'title'|'confirm'|'grownups'|'talk'|'choice'|'line'|'gear'|'chip'|'load'|'rest'|'pause'|'hub'|'bench'|'freeline'|'garden'|'sleigh'|'wall'|'ending'
      night, puzzleId, beat,          // beat: { index, total } or null
      line,                           // id of the line on screen, or null
      rail, railCount, budget,        // the rail as program text (stop pegs as @), tiles used, budget
      selected,                       // chest tile or gear size held, or null
      row, want, crate, crates,       // toys now and wanted (text), open crate index, count
      gears, tray, goals, step,       // placed gears {peg: size}, tray counts {1,2,3}, [{peg, met}], belt step
      matched, solved, busy,          // busy: any animation or transition that swallows input
      hint,                           // rung 0..3
      done,                           // solved puzzle ids
      parcels,                        // { total, loaded } in the loading scene
      hasSave, canContinue, started, ended,
      voiceOn, soundOn, reduced,
    };
  },
  solution(i = 0) {},   // the open puzzle's stored solution i: program text, or a gear map
  button(name) {},      // begin continue new confirm-new keep-story freeplay grownups close home sound voice read hint play step fast stop undo clear hand teach next another gearbox back
                        // talk-next choice:<n> parcel:<i> sleigh rest-stay rest-next rest-free pause-rest pause-go hub:bench hub:line hub:garden hub:sleigh hub:wall
                        // story (the hub's way back to the title and its Continue) skip (the prologue's Skip, a night opening's Start work) home (also on the title)
  tilePoint(code) {},   // chest tile centre: Pr Pb Pk d f n c rep if end
  slotPoint(i) {},      // rail caret i (0..railCount) or 'end'
  pegPoint(id) {},      // a gear peg "x,y"
  trayPoint(size) {},   // a gear in the tray (1, 2 or 3)
  toyPoint(i) {},       // toy i in the row
};
```

### 9.5 `scripts/play.mjs` (the gate contract)

`export async function play({ page, shot, reload, assert, tap, drag, viewport, browser })` returns `{ solved, continued, reset }` with `solved >= 2`. It uses real pointer input through `tap` and `drag` and positions from the hook. It never waits on speech; every wait is `waitFor(fn, 8000)` polling `state()` every 100 ms and checks `!busy` before a press. At most 12 screenshots, one cell about 80 seconds (the gate runs four cells in parallel within 6 minutes).

1. Wait for the hook; assert `screen === 'title'` and `hasSave === false`; `shot('title')`.
2. `press('begin')`; while the screen is `talk`, press `talk-next` (the story is fully tappable: the first tap finishes a line, the next advances; both count). The prologue and night 1's opening are 11 beats. Stop when `screen === 'line'` and `puzzleId === 'by-hand'`.
3. **Puzzle 1 by hand**: tap `tilePoint('Pr')`; assert `railCount === 1` and `matched`; `shot('hand')`; press `teach`; wait `solved`.
4. `press('next')`. **Puzzle 2 by drag**: for each tile of `solution()` (`Pb n Pb`), drag from `tilePoint(code)` to `slotPoint('end')`, wait for `railCount` to grow; press `play`; wait `solved` (up to 15 s; three tiles finish in under two seconds); `shot('solved')`.
5. `press('next')`. **Puzzle 3 by tap, tap**: for the first four tiles of `solution()` tap `tilePoint(code)` then `slotPoint('end')`; assert `railCount === 4`; `shot('half')`. Record `rail` and `puzzleId`.
6. `await reload()`; wait for the title; assert `canContinue`; `press('continue')`; wait for the line screen; assert `puzzleId` is the same and `rail` equals the recorded text. `continued = true`.
7. `await reload()`; wait for the title; `press('new')`; assert `screen === 'confirm'`; `press('confirm-new')`; wait for `screen === 'title'`, `started === false` and `done.length === 0`; `shot('end')`. `reset = true`.
8. `return { solved: 2, continued, reset }`. Home is never tapped (it leaves the page).

### 9.6 The gate, and things to know

- Command: `npm run build && node ~/git/sparkle-studio/qa/gate.mjs toy-factory` (add `--quick` for one Chrome cell). It fails on a page that scrolls, any 4xx, any external request, a missing `scripts/play.mjs`, a service worker that does not activate (a missing REQUIRED path), an empty `#app` after broken or throwing storage, a missing COEP header, an empty offline reload. Warnings (targets under 60 px, controls off screen) are read and fixed.
- **Gate review: I read `qa/gate.mjs` and found nothing wrong with it.** Things the engineer should know: it screenshots the title only 1.2 s after load (so fonts are preloaded and the title paints its sign after `document.fonts.load`); it aborts `.onnx` and `.wasm` so the voice falls back to the system voice (no step may depend on speech); it writes broken values into every `'sparkle-...'` literal in the game folder (so one key); its `drag` steps `page.mouse` (mouse pointer events; the game uses pointer events, correct); its layout check looks at the title and the end screenshot only.

## 10. Build order and risks

1. **Prepare.** Fonts, sw, index, manifest, delete old modules and `matter-js`, promote `machine.js` and `gears.js`, copy the two data blocks, make `design-data`, `machine`, `gears`, `puzzles` and `lines` tests pass; the title is a placeholder; `npm run build` passes.
2. **Pure core.** `save.js`, `story.js`, `rail.js`, `hints.js`, `layout.js` with tests; the hook skeleton.
3. **Flat scenes.** Boxes and lines only: the Line and Gear scenes, talk, rest, loading. Tune the magnet (56 px), the gear snap (48 px) and the tap-tap flow on a real iPad before any painting.
4. **`play.mjs` and the gate** on the flat build; keep green from here.
5. **Art**, in this order: palette, `paint.js`, bake, doors; title; Line scene with toys and tiles; Gear scene and gears; people and the talk pictures; loading, rest, sleigh, wall; free play; ending. After each: screenshots at 1024x768 and 768x1024 (and one at 390x844), look hard, fix; at least four rounds overall; compare with `docs/proto/look.png`.
6. **Sound and voice** (cues, bed, prepare lists).
7. **Icons, manifest, README, final gate**, `npm test`, `npm run design:verify`.

**Risks and the choices already made.**
- *Bake cost on an older iPad.* Bake once per size; far layers at lower resolution; if a bake exceeds 120 ms use dpr 1. No per-frame filters.
- *Drag precision.* Generous magnets (56 and 48 px) and tap-tap as an equal path; the hook lets the gate prove both.
- *The enumeration claims.* `verify.mjs` merges programs that behave the same on the crates and ten random probe rows; if the machine rules change, rerun `--deep` and update 4.3.
- *Long rows on phones.* 10-toy rows scale down to 36 px cells; the rail wraps; this is "usable", not composed.
- *WebKit.* `paint-order` and CSS `clip-path` animation are used only where the gate's WebKit cells have been seen to render them; otherwise the brush wipe falls back to an opacity fade.
- *Things not in the design:* scoring or counting hints, a timer, text input, a map, a second currency, multiple helpers, physics. Adding any of them would break the calm rule.

## 11. Build notes: what the build changed in this design

Found while building and playing every night through real pointer input at 1024x768 and 768x1024 (the data blocks in 2.5 and 4.6 are unchanged; `design-data.test.js` keeps them identical to `src/games/toy-factory/data`).

**Rules and data**
- `machine.js` accepts `?_(yes|no)` for an If tile whose lamp has no look yet (it always takes Otherwise) and `@` for a stop peg (free of budget, ignored by `run`). `run` reports laps and stop pegs through `trace`, which the animation uses; `verify.mjs` still reads the untouched reference `vm.mjs`.
- Hint edits come from a list diff (`hints.js`): replace, insert, remove, count and look changes, plus one move tried first; breadth-first search to three edits was too slow on an iPad for the larger chests. The results are the same on all 19 puzzles (puzzle 9: two edits, puzzle 18: one move; `hints.test.js`).
- The chip mending (night 4) uses a bespoke cloth that wipes only the chipped flower, so the horse keeps its two dots; the general Cloth tile still clears dots and flower.

**Interface**
- Frames are CSS (nested flex boxes, inset shadows, clip-path plates) instead of baked SVG, so they scale to any size. A rail that would not fit is scaled down, and the controls keep their pixel size. The floor is 0.5; measured for all 13 later line puzzles with their stored solutions, the smallest tile is 62 px wide at 1024x768 (puzzle 18, the deepest nesting) and 73 px at 768x1024, because the window may shrink to 160 px before the rail has to. The If frame keeps its lamp socket beside its two rooms so that nested questions stay short.
- Looks are chosen only through the lamp socket's popover of swatches (no dragging a swatch from the chest). The Repeat count is set by tapping anywhere on the bead rod.
- Hint rung 3 shows the finished rail as a ghost preview with the new pieces numbered, and **Do it for me** applies the edits one by one; rungs 1 and 2 point at, and ghost, the first edit, which a tap makes real.
- The line scene's controls are two rows (Undo, Clear, Fast, Step / Hand, one slot, Play); once a puzzle matches, Fast, Step and Hand give way so that Next (84 px) fits beside a smaller Play. In portrait they are one row.
- Ribbons are chosen from a small spool (red, blue, gold) before a parcel is tied; tapping a tied parcel again does not change its colour.
- The run scene of nights 2 and 5 always has Next; the night 4 chip choice comes right after puzzle 13 and before the loading table.
- The gear plate is black lacquer with brass studs (it was navy in the first build; see the review notes below), so that gold, blue and red gears and the black crank and drum all read against it. (Round 2 changed this again: the plate is a blue lacquer ground; see the Round 2 notes at the end of this section.)
- Layout is a CSS flex stack rather than fixed rectangles. `layout.js` keeps the squeeze arithmetic for the tests, and a throwaway Playwright check (not in `npm test`) walked every screen at 1024x768, 768x1024, 744x1133, 1133x744, 1366x1024 and 390x844 for scrolling, off-screen and overlapping controls. 844x390 (a phone held sideways) fits every screen except the Line and Gear scenes, whose controls do not fit in 390 px of height: those two scenes are not supported there.
- Watching or replaying a solved puzzle (from the Wall, the sleigh, or Continue after a reload on a solved screen) is read-only: it loads her saved rail and never changes the story position or the puzzle she has open. Free play never moves the story either, so Continue always returns to the story. Every scene that was reached from somewhere carries a `ret` (scene and params) to go Back to.
- The test hook gained `carets()`, `frames()`, `rodPoint()`, `swatchPoint()`, `parcelPoint()` and `point()`, because puzzles 7 to 19 need frames, beads and looks. It remains read-only.

**Rules added to the studio bible after this design was written** (all applied): button labels are 15 px or more (the tablets are 76 px with two-line labels, chest tiles are 76 x 82), story and instruction text is 24 px or more (the line strips went from 22 to 24 px), and Audrey is large: about a third of the title's height, in every talk, in the yard, in the hub and peeking over the belt in the Line scene. She is the same girl everywhere: golden-blonde ponytail, blue dotted cap, black apron.

**Round 1 review: what changed afterwards (two critics, every finding reproduced first)**
- *Word seals* are written down at the instant a puzzle first matches (`app.earn(word, delay)` saves at once and only delays the toast and the sound), so pressing Next quickly never loses one. `parseSave` also gives back the seals of every solved puzzle, so older saves heal. A talk beat earns its word the same way.
- *Choices* are saved before the pause that follows them, and Continue never offers a choice that is already made (`resumeTarget` goes on to the next scene instead), so the spare horse cannot be taken twice.
- *Drop rule (3.3).* A tile set down on a Repeat, Until or If frame goes into the room under her finger, at any distance from the room's first drop place (`rail.pickInRoom`, tested). Only a point outside every room uses the 56 px magnet, and then the end of the rail.
- *Free Line:* Play no longer reads an Order that does not exist. Hanging a pattern that already hangs there says so (`wall.dup`) instead of adding it twice.
- *Teaching:* the chain line now says what the board shows (a chain makes two gears turn together; the stages multiply).
- *Line scene (6.9 item 6):* Audrey has a column of her own at the right (a fifth of the width, 130 to 250 px), outside the row, the Order card and the crate tabs, and stands in front of the bench. The rail is a carved red track with a gold inlay and a faint numbered doll in every empty place (the budget). Order ghosts are pale chalk with big dots and the colour as a solid swatch. A long row (8 or more toys) hurries on from the third toy. By hand, Undo and Clear put the toy back with the rail. A first quiet nudge (six seconds, puzzles 1 and 2) pulses the pot she needs; on the last sleigh the belt hint now also appears, with the Gearbox tablet pulsing, when a run misses and the belt still jumps one toy.
- *Gear plate (6.9 item 7)* is black lacquer, not navy: a red painted border with a gold inlay and cream dots, rosemaling in each corner, a gold mid-line, a dim framed aurora window behind the pegs, brass studs, bigger teeth and tooth counts, brass speed plaques and chain ends. Tott and Audrey stand at the foot of the plate (behind the gears) when no peg crowds them. The plate art is its own layer (`art/gearplate.js`).
- *People:* Audrey is drawn as a girl of five in a folk dress (round eyes with glints, soft brows, a smile, a red bodice and a painted apron, mittens with a thumb, a ribboned golden ponytail).
- *Places (6.4):* each night is a different room (`art/places.js`): the bench shop, the stone cellar of the mill, the loft under its rafters, the sorting hall with its belt, the open tower in a gale, the shelf room with its rug. The wall panels carry brush-stroke rosemaling, painted horses and nesting dolls, in a different mix each night. In the talk scenes the people are 260 to 350 px and stand on the floor. A letter shows the child in a round portrait beside the toy, never behind a figure.
- *Title:* the aurora is drawn as hanging curtains of light rays with a bright hem; the moon sits clear of them; on tall screens the sign moves above the house and the buttons stand on a painted snow band; on a phone Continue is full width.
- *Smaller things:* the Hub line moves under the figures; the Wall has room for its seals and two-line names; the sleigh visit shows wrapped parcels, not numbers; the grown-ups card fades where text follows; Continue says where she will land ("Night 3: loading the sleigh"); Step runs on past the quiet head of a doll; the HUD tablet reads "Repeat" (its accessible name is still "Read again"); "Hang on the wall" is "Wall", "Do it for me" is "Show me" (accessible names unchanged).
- *Left as it was:* Tott stays about 76 px high on his rail, because a taller Tott would hide the Order card under him; the hooks on the sleigh visit stay a column of tablets beside the sleigh.

**Known limits**
- The voice only speaks when the computer voice has loaded or the system voice is allowed; the game never waits for it.
- Gear Garden and Free Line are checked by the layout pass and by hand, not by `play.mjs`.

**Round 2 review: what changed afterwards (two more critics, every finding reproduced first)**

These notes supersede the layout and art lines of 6.9 items 1, 4, 6 to 9, 11, 15 and 17 and the gear plate colour above where they differ.

*Rules, flow and data*
- *Story button.* The hub has a **Story** tablet (`story`) that goes to the title, where Continue says where she will land; before this she could only leave the game from free play. The title has a **Home** tablet at its top left (the BIBLE asks for Home in the same corner everywhere).
- *Skip.* The prologue has **Skip** and a night's opening has **Start work** (`skip`, in the HUD from the first beat). The prologue goes to night one's opening, an opening goes to its first puzzle, and the skipped beats still write down their words (`tomte`). Without it a child waited about eleven taps for her first brush; with it the first puzzle is three taps from Begin (Begin, Skip, Start work). The ending has no skip.
- *Puzzle 1 by hand* paints once: a second colour replaces the first on the rail, so that blue, black and red leave `Pr` and not `Pb Pk Pr` (budget stays 3). Only puzzle 1; every other puzzle keeps every tile she lays.
- *Puzzle 19* is no longer puzzle 8 again. The dolls want a flower as well, the budget is 6 and the solutions are `x3(Pb x3(d) f n)` and `E(Pb x3(d) f n)`; with the belt at one toy at a time the same job needs 7 (`E(?k=D(Pb x3(d) f|) n)`), so the gears are still what makes the loop short, but the line half now needs three ideas said together (loop, dabs, flower). `p19.intro` says so. A rail she saved for it before this change no longer does the job, so Watch shows the stored solution instead (`line.js`, `savedWorks`); the Wall strip still draws what she wrote.
- *Lines:* `end.5` (Mia's thank-you) no longer claims dots and flowers "just like the card", which asked for a plain horse; `sleigh.hang` ("Tap a toy of yours, then a hook.") plays in the Sleigh visit when her shelf has a toy.
- *Hit areas.* The first and last drop place of a Repeat, Until or If room sit 12 px inside it (a finger cannot find a border) and a room's hit area is 10 px wider on each side; the line strip is a 64 px high target (`.stext` fills it); the Gearbox and Line strips that were 44 px are 64.
- *Sound and speech* stop while the page is hidden; the wind bed returns only if it was playing.

*The Line scene (supersedes item 6)*
- On a wide landscape screen (900 px and 1.1 : 1 or more) the spoken line is written in the **banner** (two lines of 24 px) and the strip is gone, so the window gets 70 px more. When a line would need three lines the strip comes back for as long as that line is up (`stripon`), so no line is ever cut. Portrait and phone keep the strip. The Gear scene does the same.
- The window is laid out in units of its own height (`u = height / 308`): Tott 92u, Order card 70u with ghosts up to 66u, toys 116u, belt 30u. At 1024 x 768 the toys are about 125 px, the Order ghosts 70 px and Tott 100 px; in portrait toys reach 135 px. A 150 to 180 px toy is not reachable at 1024 x 768 with a rail, a chest and 64 px controls on the same screen; the rest of the height goes to them.
- The rail is a track of plain **numbered notches** (one per tile of the budget) with no gold bar; the empty doll icons are gone. The chest centres its tiles and, when it has one shelf, carries a painted flower band. The controls are one row of 64 px tablets (Undo, Clear, Hand, and Fast and Step from puzzle 7) and a second row with the slot (Gearbox, Another crate, Teach Tott, Wall) beside Play and Next.
- When Tott paints, a splash of the paint that went on blooms on the toy and his brush dips (`.splash`, `.dab`).
- On a phone the chest tiles are 64 x 66 and flow in one wrap (frames and tiles together), the strip is as high as its text needs (three lines at most), and Play ends inside 844 px for the longest chest (puzzle 18).
- Audrey in the window column is sized by the window (up to 270 px) and in portrait by its width.

*The Gear scene (supersedes item 7)*: the plate is a **blue lacquer** ground (a red border, gold inlay, rosemaling corners and the framed aurora arch stay) so that the black drum, the red painted crank and the gold, blue and red gears all show; pegs have a dotted cream ring; the tray is a framed blue panel with gears half as big again (32, 46 and 62 units). The first Gear Garden has one 16-tooth gear already turning beside the crank.

*Outdoors, the ending and the sleigh*
- Every outdoor ground is **glazed ice** (`snowGround`, `iceFill` in `art/paint.js`): a vertical blue lacquer gradient, a white specular sweep and two glints, scratches, a keyline, and a drift of snow along its edge (the village seen from above stands on snow). Every figure stands on a soft shadow.
- The prologue has the far village across the fjord, a moon with a halo, aurora, the signpost to **Isby** at the buried road, and the six lanterns on a carved red beam; Audrey is in every prologue picture but the village from above.
- The sleigh is the hero. `sleighSvg` lays the parcels in a heap (rows of 7, 6, 4 and 2, first parcel bottom left, the newest on top, 19 distinct places); `tight` crops the empty sky. The **ending** pictures on the ice (`end1`, `end3`) draw the real sleigh with her parcels, the spare horse and her seat toy between Audrey and her friend, who stand at the two edges so that nothing covers its prow. The Sleigh visit centres it, puts the parcels in a grid beside it, and labels the four hooks (**Hook 1** to **Hook 4**, with a hook picture) under a **My toys** heading; they redraw when she hangs a toy. The rest scene keeps the three friends to the right of the sleigh.
- The hub arranges its five objects as furniture (Wall, Gear Garden and Sleigh on the back wall; Toy Bench and Free Line in front) with the friends on the floor between them.
- Word seals drop in the top centre, below the title bar (`top: 164px`, 100 px in a talk), never at the right over a button or a label.

*Toys and people*
- An Order ghost of a black toy is dark with a pale rim (a lavender body read as blue); ghost dots are big ink-ringed circles, the flower is 1.3 times larger, a doll ghost shows its face oval. A bare toy is raw pine with grain strokes and a brown mane (it read as a llama); a bare doll wears a red kerchief.
- Audrey has two more poses: **hold** (she reads Mia's letter) and **point** (a line that is about the sleigh, the belt, the ice, the shore or a gear). Night 5's window is indigo and rose.

*The weakest screen, raised: the Toy Bench.* It was a dark box with a faint circle and an empty red shelf. The toy now stands on a lacquered **turntable** (red disc, gold ring, a ring of painted flowers, a black plinth) under a spot of warm light, with three pots of paint and a jar of brushes at the corner (`turntableSvg`, `benchPropsSvg`); the shelf is twelve arched niches on a red shelf board.

*Looked at and left as it was*
- Figures still stop at the waist behind the plaque and share one face; Ylva's body is still a black apron with mittens. Redrawing every figure with a torso and arms was left for another round; the two new poses are all that changed.
- Pine boughs and a stack of crates in the foreground of the yards were drawn and taken out again: they sat under the buttons of the load and rest scenes and the boughs read as a chain, not as a branch.
- The Wall keeps its dense grid; it shows every pattern without scrolling, which was judged more useful than larger cards.

## 12. Every window shape

Controls and words belong to the window, only the painted picture belongs to the picture. At 1024x768, 768x1024, 1180x820, 1440x900, 1920x1080, 2560x1080, 600x1400, 390x844, 844x390 and 667x375 (with the insets of a notched phone as well) every interactive thing is whole, visible, 60 px or more (56 px on a phone on its side), not covered by another control and clear of the words, on every screen of the game: the title and its two cards, the talks, the Line and Gearbox scenes of all 19 puzzles (new, with a hint, solved, with the look popover, with the finished rail of hint 3), the Free Line and the Gear Garden, the run, the three choices, loading, resting (and its pause card), the sleigh (and a parcel's card), the Wall, mending, the workshop and the Toy Bench.

- `layout.js` holds the geometry as pure functions, tested over all ten shapes in `test/shapes.test.js` and `test/gear-shapes.test.js`: `isCompact` and `minHit` (a window is compact when it is wider than tall and 430 px or less high), `chestGrid` (the chest of a phone on its side stands in as few columns as its height allows), `gearScale`, `gearPlate`, `pegButton` and `minPegDistance` (a peg is a round button of the finger size that never touches the next one: the board's unit grows until it is so, the margins around the pegs give way first, and a board that still does not fit lies in a pan that scrolls).
- The compact layouts are in `src/games/toy-factory/shapes/*.css`, one file per family of scenes, behind `@media (orientation: landscape) and (max-height: 430px)`, which is the same test as `isCompact`. The HUD there is one column at the right edge (Home first), the line (the strip) runs along the top, and nothing of the picture is needed to reach a control.
- A rail never scales its tiles below the finger size: where one scaled line cannot hold it, it wraps, and the box scrolls when a loop makes it tall. The bead rod's hit area is 64 px and stays inside its frame's head.
- Whatever can only be reached by scrolling lives in a marked scroller (`ui/scroll.js`: the edge that has more beyond it fades). Its buttons act on a click, so that a drag scrolls and chooses nothing.
- Hint 3 is a picture of the finished rail over the window only (scaled to fit, inert) with one control, Show me; it never covers a tile, a rod or a tool.
- Not in `npm test`, but part of the check: a throwaway Playwright walk (kept out of the repository) opened every screen above at the ten shapes through its own app instance, listed every element with a pointer listener, and failed on a control that is off the window, under 56/60 px, covered, over another control, under words, or a word that is cut or off the window.
