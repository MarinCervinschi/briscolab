# Briscolab design

The design direction for the site. Decided on 2026-10-30 in an interview, with drafts on a design canvas. The
product decisions behind it are in `SPEC.md` (11 to 17 and "Screens (site v1)").

## The idea

The page is a lab bench at night, and the instruments on it are lit. The cards are the brightest objects. The
bot's reasoning is drawn in electric blue, and cantaloupe orange marks the few things that decide a game: the
briscola, the card the bot picks and the 61 points that win. The bot thinks in view, and the 120-point bar beside
the table is the site's signature. Since 2026-11-23 the bench has light of its own: it pools behind what matters,
runs along the edges of the panels and follows the pointer ("Light and depth").

The pages around the game put the bench's instruments to work: the landing page and the Lab show pieces of the
game's own interface replaying hands the engine really played, never a drawing of what a bot might do.

## Colour

Dark is the default theme; a light theme exists for whoever wants it, and for reading the Lab pages by day. The
theme follows the system unless the player picks one in the settings.

| Token        | Dark      | Role                                                                          |
| ------------ | --------- | ----------------------------------------------------------------------------- |
| `ground`     | `#02070A` | Midnight black: the page                                                      |
| `surface`    | `#0C1418` | One step up: the reasoning panel, the bot's half of a split                   |
| `raised`     | `#17222A` | Two steps up: secondary buttons, the current row, empty bar track             |
| `text`       | `#F2F6F8` | Everything read, and the primary button's fill                                |
| `text-soft`  | `#B4BEC4` | Captions, counts, meta                                                        |
| `text-faint` | `#949EA4` | Axis labels on `raised` only                                                  |
| `data`       | `#0297DE` | Electric blue: what the bot computes (bars, forecasts, the bot's card backs)  |
| `signal`     | `#FC734D` | Cantaloupe orange: the briscola, the bot's pick, the 61-point line            |
| `paper`      | `#FBF8F1` | Card faces and the labels on card backs                                       |
| `ink-card`   | `#2E241A` | The index on a card face                                                      |

The light theme keeps the roles and darkens the two accents so they hold as text: `ground` `#F5F8FA`, `surface`
`#E3EBF0`, `text` `#02070A`, `text-faint` `#4A565E`, `data` `#0277B0`, `signal` `#C24A26`. Every surface reads its
colours from the tokens, the table included, so no page keeps a dark value in the light theme.

Orange as text is its own token, `signal-ink` (`text-signal-ink`): the same orange on the dark theme, `#96341A` on
the light one, where `signal` on a panel falls to about 3.5:1. Fills, rims and glows keep `signal`.

Proportions matter as much as the hues. Midnight and its two steps cover most of the screen; blue and orange come
as light, not as fills: glows, rims, the bars of a chart, one phrase per page. Blue never fills a button, a tab or
a menu; orange never colours running text. Orange still means what decides: the briscola, a pick, the champion.

Contrast on the dark theme (WCAG 2):

| Pair                                    | Ratio       |
| --------------------------------------- | ----------- |
| `text` on `ground` / `surface`          | 18.6 / 17.1 |
| `text-soft` on `ground` / `raised`      | 10.7 / 8.5  |
| `text-faint` on `raised`                | 5.9         |
| `data` on `ground` / `surface`          | 6.3 / 5.7   |
| `signal` on `ground` / `surface`        | 7.4 / 6.8   |
| `ground` on `text` (the primary button) | 18.6        |
| `ink-card` on `paper`                   | 14.3        |

## Type

- **Space Grotesk** (OFL) for everything: headings, interface, running text. Weights 400, 500, 600, 700.
- **JetBrains Mono** (OFL) for figures only: points, iterations, visits, seeds, the card index.
- Headings are sentence case, tracking −0.02 to −0.045 em; the large figures in JetBrains Mono go to −0.06 em.
  No uppercase tracked labels.
- A sentence is set in Space Grotesk even when it carries a number (`tabular-nums` keeps it steady); JetBrains
  Mono has one weight, 500, so it is never asked for bold.
- A whole number is written one way in both languages (`count` in `src/lib/numbers.ts`, and the same in the
  articles): digits in threes from 10 000 up, with a space; four digits as they are (4850).

## Surfaces and shape

- **Panels.** What groups content on a site page is a panel (the `panel` utility): a surface a little lighter at
  the top, a 1 px rim of light that starts pale at the top left and ends in blue, and a soft shadow under it.
  `panel-hot` is the panel of what decides, such as the champion: its rim starts in orange and it glows faintly.
  A panel marked `data-spot` gets a pool of blue light under the pointer.
- **The table** (the `felt` utility): a plate lit from its middle, with the panel's rim and shadow, a faint drawing
  grid and an inner line. The reasoning beside it, the result and the question before leaving are panels; the
  result's rim turns orange when the person wins.
- **Glass for what floats over the content**: the top bar on desktop, the round back button and the "Ragionamento"
  pill on a phone, the reasoning sheet, the cursor on the 120-point bar, the arena's dock, the labels inside the
  landing's scene, the status label on the table and the controls of a game between two bots. It is Zuppapp's `.glass` in its dark form: a `raised` tint at 62%,
  `backdrop-filter: blur(20px) saturate(180%)`, a light rim along the top edge and a faint sheen in the upper left.
  Without `backdrop-filter`, or with `prefers-reduced-transparency`, it becomes solid `raised`. Glass never sits on
  glass.
- The primary action is the inverted pill (`action`): `text` fill, `ground` label, a blue light under it and a
  sheen that crosses it under the pointer. Secondary actions are `raised` pills.
- Radius: 24–40 px for panels, 12–14 px for cards, full pills for buttons and controls.
- Touch targets are at least 44 px.

## Light and depth

Added on 2026-11-23, when the first landing page read as flat. Light is built from the colour tokens in
`globals.css`, so the light theme has its own.

- **Atmosphere** (`components/atmosphere.tsx`): behind every page, a dot grid that fades towards the edges and
  two pools of light that drift over half a minute. Both pools are blue on the pages that explain (rules, settings,
  credits, the Lab); one is orange on the pages that show a game (the landing, the arena, the table).
- **The sweep** (`--sweep`, `text-sweep`): blue through pale to orange. It fills one phrase or the wordmark per
  page, and it is the light that runs along a `beam`, the hairline between two parts of a page.
- **Glows** (`--glow-data`, `--glow-signal`): a coloured light under a thing that is chosen or that wins. Real cards
  off the table carry `card-lit`: a deep shadow and a rim of light on the top edge.
- Gradients are light, never decoration: a bar of a chart brightens towards its value, a panel towards its top. No
  gradient carries meaning by itself.

## Icons

`components/icons.tsx`: drawn on a 24 px grid with a 1.75 px round line, in the colour of the text beside them.
They stand next to a label, on actions (swords for "Sfida", an eye for "Guarda", an arrow on what goes to another
page) and on the four ways of the landing. An icon never stands in a tinted square. An icon stands alone, with an
accessible name, only on the round glass buttons: pause and play, the menu, the settings, and in a game the way
back, the sound and the reasoning.

## Cards

### Faces

- The Neapolitan deck on Wikimedia Commons, [Category:Naples deck](https://commons.wikimedia.org/wiki/Category:Naples_deck),
  by Trocche100 at Italian Wikipedia, public domain: 40 cards and the original back, 1324×2188. Every file and its
  source page go in the credits.
- The face is `paper` with a 12–14 px radius. The artwork sits inside with a margin and `mix-blend-mode: multiply`,
  so its white ground becomes the paper colour.
- The index (1–7, F, C, R) sits in two opposite corners in JetBrains Mono, the bottom one turned 180°.
- The scans carry the printer's marks: "T. DAL NEGRO TREVISO", "MADE IN ITALY" and "531" on the ace of denari, the
  crowned "DAL NEGRO TREVISO" in the middle of the four of coppe and the four of denari. `web/scripts/clean-cards.mjs`
  paints them out (the ring of the ace in plain yellow, the rest in white) before the cards go into `public/cards`.
- The briscola under the deck lies sideways and carries a 2 px `signal` outline.

### Backs

A back is a drawing from the lab on a card style. The player picks both in the settings; the default is the tree
on the technical plate.

| Drawing     | What it shows                                                                 | Label        |
| ----------- | ----------------------------------------------------------------------------- | ------------ |
| Albero      | A search tree in blue, with the line the bot keeps in orange                  | ISMCTS · 1000 |
| Monte Carlo | About 300 random points, orange inside a quarter circle, blue outside        | PIMC · 100   |
| Rete        | A four-layer network in blue, with the strongest path to the output in orange | PPO · v1.1   |

| Style          | What it looks like                                                                                    |
| -------------- | ----------------------------------------------------------------------------------------------------- |
| Tavola tecnica | `#04121C` ground, a thin blue frame with corner marks, the B at top left and the label at bottom right |
| Quaderno       | The dot grid of a lab notebook inside a midnight frame, with an orange tab on top                     |
| Vetrino        | A microscope slide: the drawing under blue glass, a diagonal reflection, a paper label with an orange stripe |

Every drawing comes from a fixed seed, so a back looks the same on every render. All backs share the outer card:
14 px radius and a light rim on the top edge.

## Icon

Our own drawing, "Mano": a hand of three cards fanned out on midnight. Two backs in the "Tavola tecnica" plate with
blue outlines, and the card being played in cantaloupe, with the branch the bot keeps drawn on it in midnight. The
favicon, seen at 16 to 32 px, keeps two cards with thicker outlines and no branch. `pnpm icons` draws them all.

## The table

### Phone (portrait)

1. A top row: the round glass back button, the level and the trick ("Esperto", "Presa 9 di 20"), the round glass
   sound switch, and the glass "Ragionamento" pill that opens the reasoning sheet. Watching two bots, the sound
   switch gives way to a settings button: its sheet holds sound, the speed and "Mostra le carte", and the controls
   row keeps only "Pausa" and "Una carta".
2. The table, from the top: the bot's three backs with the scoreboard in the corner, the status on a glass label
   ("Il bot pensa: 640 smazzate su 1000", with the bot's robot; an orange dot when it is the player's turn), the deck
   with the briscola and the cards left, the cards on the table.
3. The player's hand at the bottom, at the thumb, over the table's lower edge.

### Desktop

1. A glass top bar across the window: the wordmark on the left; the level, the trick, the sound switch and
   "Abbandona" on the right.
2. The table in a 1280 px column: the bar on the left, the bot's backs on top, then the deck and briscola, the
   card in play and both players' taken tricks in three columns, the hand at the bottom with keys 1–3 under it.
3. The reasoning on the right, in a panel.

## The 120-point bar (filo)

- A 4 px track from the bot (top) to the player (bottom). Blue fills it from the top with the points the bot has
  taken; white fills it from the bottom with the player's. The rest is the points still in play.
- The 61-point line is a 2 px `signal` notch that sticks out of the track, with "61" beside it.
- The bot's points sit in a glass cursor at the end of the blue fill ("15").
- When the bot has a forecast (Esperto, and Difficile with the deck empty), a blue ring marks on the track the points
  it expects to end with, labelled "≈74". It slides while the bot thinks.
- "Bot" labels the top end; "Tu" and the player's points label the bottom end.
- When the forecast comes within a few points above 61, the "61" moves below its notch.
- On a phone there is no bar: it took the table's room. A small glass scoreboard sits in the table's top corner,
  beside the bot's backs: "Bot" with its points in blue and the forecast ("≈75"), "Tu" with the player's points,
  each figure in orange once it reaches 61.
- It reads as an image for a screen reader: "Il bot ha preso 15 punti, tu 46; si vince da 61. Il bot prevede di
  chiudere con 74."

## The bot's reasoning

Shown on the desktop panel and in the phone sheet, in this order:

1. The forecast in large figures ("66 punti previsti su 120") and the deals imagined so far ("640 smazzate
   immaginate su 1000"). An imagined deal has one name on the whole site, "smazzata"; "iterazione" is the Lab's
   word for one turn of ISMCTS.
2. "Come immagina le tue carte": the latest imagined deals for the player's hand, each with the points its playout
   gave. The current one sits on `raised`.
3. "Le carte che valuta": one row per card the bot holds, with a small card, the expected points, the visits and a
   bar that the 61-point notch crosses. The bot's pick is in `signal`.

Section 3 shows the bot's hand, so it is blurred until the player presses "Mostra le sue carte". The other two
sections stay visible.

## Landing (`/`)

Decided on 2026-11-23 (issue #10) and rebuilt the same day after the first version read as flat. Its composition
started from a direction dealt by the taste skill, "The product performs": every picture is a piece of the game's
own interface replaying engine output recorded by `web/scripts/exhibits.mjs`. The page's one action is "Entra
nell'arena".

1. **Hero.** The title on the left, its second line in the sweep: "La briscola, vista dai bot." On the right one
   living scene on a lit bench with a floor of lines: the card Hard led, the three cards of ISMCTS under the count
   of the deals that went through each, and at the top right the hands it imagines for the opponent, one at a time,
   each staying over a second. When the search ends the card it settles on turns orange and travels to the table.
   The scene's layers shift a little with the pointer, and a pause button stops it. Under the scene, four figures of
   the lab counted up once.
2. **Smazzata.** The heading is a number to type, at the page's largest size, in JetBrains Mono because it is a
   seed. Hard leads that deal and five bots answer the same card, each with its reason and a link to watch that
   game. The featured deal and three more answer at once; any other number starts the engine. The line over the
   answers names a card only when most of the five play it ("3 su 5 giocano…"); otherwise it counts the cards they
   split on. On a phone the number goes under the word, at the full width.
3. **Four ways to choose a card.** Four panels that pile up while the page scrolls: a rule, a search tree that
   grows once each time it comes on screen, a network, and the exact end of the game, whose panel is the hot one.
   Each has its icon, one clause, two sentences, the robots that play that way and a link to the Lab. With the
   keyboard's focus inside them the panels lie flat, so the one in use is never under the next.
4. **The arena.** The champion's score against PIMC in large figures, and the seven ratings as bars standing on
   the section's bottom edge in their own light, the champion's in flat orange so its name holds on it. On a phone
   the bars lie sideways, each a share of the same track.
5. **Training.** A statement beside the champion's real training curve, which draws itself once.
6. **The close.** "L'arena è aperta." on a panel lit from two corners, the seven robots passing by with their Elo
   and a button that stops them, what the site is made with, and the wordmark at the full width of the page in
   the sweep.

Headlines stay within two lines at every width. Nothing on the page is drawn to look like data: every card, count
and curve comes from the engine or from a published run.

## Arena (`/arena`)

The page a player works in: the bots as a leaderboard, from the published round robin (`LEADERBOARD_RUN`).

- Beside the title, the champion on a hot panel: its robot, its Elo, its score against the second, and "Sfida il
  campione", which takes the card's whole width on a phone.
- One row per bot on a panel, the champion's hot: rank, robot, name (the champion's with a crown), its level as a
  small `raised` tag, one line on how it chooses, a bar from the weakest bot's rating to the strongest's and the
  rating with its sign in JetBrains Mono. The six columns need a laptop's width (1024 px); under it a row is
  stacked, with the bar and the two actions at its full width.
- Two actions per row. "Sfida", the primary pill with the swords, starts a game against the bot at its level; the
  two bots with no level say "Solo da guardare". "Guarda" picks the bot for a game between two.
- The chevron opens the row: its score against every other bot on the Lab's track, and a link to its article. On
  a phone each pair takes two lines, the track under the name and the score.
- The picked pair lives in a glass dock at the bottom: the two robots, what the arena measured between them, and
  "Guarda la partita" ("Guarda" under 360 px). It opens on the two strongest bots; a third pick replaces the
  older one. The page keeps what takes the focus clear of the dock.

## Lab figures in steps

A bot's article can explain its method on the featured hand with a figure in steps: the drawing on `ground` with
"Indietro" and "Avanti" at its top, where they do not move as the drawing changes, and every step as a numbered
list, the current one on `raised`. From a tablet up the drawing stays in view over the list. On a phone it stands
inside the list, right under the step being read, and a new step is brought to the top of the screen: nothing is
stuck there, so nothing hides under the Lab's bars. Every step's text is on the page, so the article reads whole
without the script. A step that replays
many deals has a play button and a slider, whose value a screen reader hears with the figures it changes. PIMC,
ISMCTS and the network's training each have one. Two series are never told apart by colour alone: the training
curve dashes one line, and the groups of games stand in blocks under their names.

## Motion

- Sober and precise: cards slide and turn on short springs, the bars and the cursor grow smoothly. Nothing moves
  for decoration.
- On the pages around the game, anime.js drives what the script moves: parts that rise once as they scroll into
  view and the clocks that replay a recorded search. Entrances on the first screen are CSS only, so a prerendered
  page never flashes, and nothing is hidden before the script runs.
- Every site page moves a little: the atmosphere drifts, panels answer the pointer with a pool of light, the primary
  action with a sheen, and pages cross-fade into each other where the browser has view transitions.
- Nothing flashes. Whatever changes on its own stays long enough to be read: an imagined hand over a second.
- What moves without end can be stopped: the hero's scene and the robots' row each have a pause. Everything else
  plays once and rests (the tree grows for five seconds, the champion's robot rises twice, the caret blinks four
  times). The atmosphere and the beam are light, and stop only under reduced motion.
- The game opens with the bot shuffling and dealing; played cards travel from the hand to the table, a won trick
  goes to the winner's pile, and drawn cards come off the deck turning over. They run on phones too, always.
- The bot thinks for at least about 1.2 s; a tap or a key skips it (decision 12 in `SPEC.md`).
- Under `prefers-reduced-motion` only fades remain: a rule in `globals.css` keeps every transition to opacity,
  colour and shadow.

## Sound

- Kenney's Casino Audio (CC0), converted to mono WAV at 22 kHz so every browser plays it: the shuffle at the
  opening, a slide for each card dealt or drawn, a card laid for each card played, a shove when a trick goes to its
  pile, a fan of cards at the end. Each has a few variants, picked at random.
- On by default, with a switch in the settings and a speaker button during a game; the browser lets it start only after the first tap on the page.
- No haptics: the web gives them on Android only.

## Screens

As in `SPEC.md`, plus a settings screen:

- **The site pages** (the landing, the arena, the rules): the desktop top bar ("Arena / Regole / Lab", the settings,
  the language); the wordmark goes to the landing. On a phone it folds into a glass menu button whose panel lists
  Arena, Regole, Lab, Impostazioni, Crediti and the language. A game goes back to the arena.
- **Regole** (`/rules`): how to play, for someone who has never played. The real cards for the deck and the points,
  the deck with the briscola under it, four tricks on the table whose winner shows on a tap, the drawing in steps,
  120, 61 and 60–60, three tips, and links to a game at Easy and to two bots playing.
- **Lab**: Fumadocs' own frame; its title carries a back arrow to the landing, and the sidebar opens with "Arena"
  and "Regole".
- **Crediti** (`/credits`): the licences and nothing else. Three short panels (the robots, the sounds, the code)
  and the cards, every file with its source page.

- **Impostazioni** (`/settings`): on one side the chosen back on three cards held like a hand, on the other the
  panels of the choices: the card back (drawing and style), the theme (system, light, dark, each with its icon) and
  sound, which answers with a card's sound when switched on. Kept in the browser. Dropped on 2026-11-01: fast thinking (the bots never felt slow) and the animations switch (always on,
  except under `prefers-reduced-motion`).

## Access

- Every page has its own title, the page first ("Arena · Briscolab").
- On a site page the header and the footer stand beside `<main>`, and the first stop of the Tab key is "Vai al
  contenuto".
- The focus is always in sight: nothing fixed or sticky may cover the control that has it, and a control that goes
  away hands its focus to what took its place.
- A set of choices (the theme, the card back, the speed) is one stop of the Tab key, and the arrows move the choice.
- A name is never cut with an ellipsis where it could wrap: on a narrow phone the theme's icons stand over their
  names.
- Meaning never rests on colour alone, and what moves without end has a pause ("Motion").

## Checks

The taste skill's inspector measures the frame of the two pages it was dealt for, the landing and the arena: one
`h1` on the first screen, headlines within two lines, equal margins, no blank stretch, no overflow. On the built
site (`pnpm build`, then `pnpm preview`):

```bash
node <taste-skill>/scripts/inspect.mjs http://localhost:4173/ \
  --allow glass,gradient,mono,shadow,button-fx,gradient-text,hairline,covered-text,eyebrow
node <taste-skill>/scripts/inspect.mjs http://localhost:4173/arena/ --app --allow glass,gradient,button-fx,heavy-shadow
```

Both end with 0 FAIL. Each allowance is a choice of this design:

- `glass`, `gradient`, `gradient-text`, `shadow`, `heavy-shadow`, `button-fx`, `mono`: light and depth are the
  design ("Light and depth"), and JetBrains Mono carries the figures.
- `hairline`: the beam is the line between two parts of a page.
- `covered-text`: the four ways pile up over each other while the page scrolls.
- `eyebrow`: the link to the code stands over the wordmark; it is an action, not a label.

The warnings that stay: the landing has more type sizes than five (the wordmark and the seed are display sizes of
their own) and no video (every picture is the engine's output, replayed); the arena's title has the size of the
other pages' titles, a figure beside a name is in the figures' face, and its round glass buttons hold one icon.

The rules, the settings, the credits and the Lab are not put to the inspector: it asks a page for pictures, footage
and motion, which a page of licences should not have. They are checked by eye and by measure: no overflow at 320
and 375 px (the page and every panel), both themes, and every state of a figure in steps.

## References

- Apple's desktop pages, for the true-black stage, the centred segmented control in glass with the current tab
  inverted, and large figures with a caption under them: [macOS](https://www.apple.com/it/os/macos/),
  [MacBook Pro](https://www.apple.com/it/macbook-pro/), [Apple Arcade](https://www.apple.com/it/apple-arcade/).
- Liquid Glass in the Human Interface Guidelines, for glass on controls only:
  [WWDC25 "Meet Liquid Glass"](https://developer.apple.com/videos/play/wwdc2025/219/).
- For the landing page: [morphin.dev](https://morphin.dev/), for a stage that stays while the scroll changes it and
  for tiles that run a real component; [transitions.dev](https://transitions.dev/library.html), for small moves on
  controls and figures; [animejs.com](https://animejs.com/), for a technical drawing that the scroll takes apart,
  and for its library.
- The evaluation bar of chess sites, for the 120-point bar: [chess.com game analysis](https://support.chess.com/en/articles/10473022-how-do-i-use-game-analysis-on-the-app).
- Zuppapp's `DESIGN.md` and `.glass` in `src/styles/globals.css`.
- The drafts: the design canvas "Briscolab design drafts" (private).
