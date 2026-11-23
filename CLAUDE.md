# Briscolab

A lab for two-player Briscola bots, with a site to play against them. Product and decisions: `SPEC.md`; the site's design: `DESIGN.md`.
The rules the engine implements: `docs/rules.md`.

**Status (2026-11-23): milestones 1 to 5 are done, and the landing page and the arena of issue #10 are built.** The engine (`engine/core`), its Python binding (`engine/py`),
the arena (`lab/`, logging to MLflow), the search bots and the network bot exist; `ppo` is the champion (59.7% [59.1, 60.4]
against PIMC over 10 000 duplicate deals, `lab/results/ppo.json`): three layers of 512 trained with annealing for 340
minutes, which beat the previous network, two layers of 256, 51.8% [51.2, 52.5] over 10 000 duplicate deals. `web/` has its
scaffold (static, bilingual, offline): a landing page, the arena with the seven bots, the five levels to play (the fifth is `ppo`)
and the Lab. It is deployed to `briscolab.cervinschi.site`.

## Layout

- `engine/` — Rust Cargo workspace: `core` (rules, bots), `py` (PyO3 binding for the lab), `wasm` (wasm-bindgen
  binding for the site).
- `lab/` — Python with uv: arena, PPO over the vectorised environment in `engine/py`, MLflow logging.
- `web/` — TanStack Start (Vite, React 19, TanStack Router) built as static files, pnpm, PWA; the Lab pages
  (results, bot articles) with Fumadocs under `/lab`. Same house style as TriviaMore and Zuppapp: tabs +
  semicolons (Prettier), `@/` for `src/`.
- `Dockerfile` at the root builds the site and nginx serves it (`web/nginx.conf`); Coolify rebuilds it from `main`.
  It copies `lab/results`, `lab/models` and `lab/training`, which the site reads.
  The deploy itself (the Coolify app, its Terraform) lives in a private infra repo, never here.

## Engine

- `engine/core` (crate `briscolab-core`, no dependencies), one concept per module: `card.rs` (`Card`, `Suit`,
  `Rank`), `card_set.rs` (`CardSet`, a bitset over a `u64`), `player.rs`, `trick.rs` (`Trick`, `trick_winner`),
  `game.rs` (`Game`: deal, drawing, scoring, end), `observation.rs` (what one player knows, and `encode`, the
  numbers a network reads: `Encoding::Pooled`, 204, or `BySeat`, 244, with the played cards split by who played them; a network's
  input size names its encoding), `network.rs` (`Network`: an MLP's forward pass and its weights file, read from bytes), `rng.rs`
  (xoshiro256** seeded by SplitMix64, same numbers on every platform), `bot/` (`Bot::act` and `play_out` in
  `mod.rs`, one file per bot: `random.rs`, `greedy.rs`, `hard.rs`, `endgame.rs`, `pimc.rs`, `ismcts.rs`, `ppo.rs`, the network while the deck lasts and then the solver; `playout`
  in `mod.rs` is the search bots' rollout: Hard while the deck lasts, then the solver), `duplicate.rs`
  (`play_duplicate`: one shuffle, seats swapped), `solver.rs` (`solve`: exact play once every card is known), `training.rs` (`TrainingGame`: seats without a bot
  wait for a card from outside while the deck lasts, then the solver plays for them).
- `Game::determinise(obs, rng)` builds a full game consistent with an observation, dealing the cards the player
  cannot place at random; with the deck empty it is the real game. Search bots work on these, never on the real
  `Game`.
- `engine/py` (crate `briscolab-py`, Python module `briscolab_engine`, built by maturin): translation only.
  `parse_bot` reads a bot's name once per batch (`pimc:<n>` sets PIMC's determinisations and `ismcts:<n>`
  ISMCTS's iterations, alone 100 and 1000; `ppo` is the champion network, `lab/models/ppo.brnn`, built into the binding, and `ppo:<file>` reads any
  network's weights) and `make_bot` builds it per
  deal; a new bot goes there and in `BOT_NAMES`. `play_duplicates` plays a
  batch of deals on every core with rayon, the only threads in the engine: `core` stays single-threaded. `VecEnv`
  steps many `TrainingGame`s in one call for training and returns raw little-endian bytes, in the encoding it is given; one slot per opponent,
  `self` for self-play. It also returns, for training only, what the seat to play cannot see (`Game::encode_hidden`: the opponent's hand and the stock's order) and each seat's points at the end of a game.
- The bots explain their card next to `act`: `GreedyBot::choose` and `HardBot::choose` return the rule that fired,
  `EndgameBot::choose` that rule or every card's exact result (`solve_each`), and `IsmctsSearch` is ISMCTS in
  steps (`run`, `stats`, `hypotheses`, `best`), which `IsmctsBot::act` runs in one go with the same random numbers.
  `PimcSearch` is PIMC in steps the same way (`run`, `stats`, `deals`, `best`). A search built with
  `IsmctsSearch::traced` also keeps every iteration (`trace`: the hand imagined, the path, the points) and gives its
  tree (`nodes`), for the site to replay; tracing changes neither the card nor the generator.
- `engine/wasm` (crate `briscolab-wasm`, deps `wasm-bindgen` and `serde_json`): translation only. A `Session` holds
  the game and a bot per seat for the whole game, as the arena does; the worker reads what a seat sees and the
  bot's reasoning as JSON. Bots by name in its `make_bot`, all seven of the arena. `thinkTraced` is `think` with an
  ISMCTS search that keeps its trace, and `trace` gives a whole search as JSON (PIMC's deals, or ISMCTS's tree and
  iterations). `wasm-bindgen-cli` must match the crate's version
  (0.2.129): `cargo install wasm-bindgen-cli --version 0.2.129 --locked`.
- Seats are `Player::P0` and `P1`; `Game::new(seed)` has `P1` deal, so `P0` leads. `Game::from_deck` deals a
  given order, for hand-built tests.
- `core` stays free of threads, clocks and OS randomness, so it builds for wasm32 and PyO3 unchanged.
- Tests: `tests/rules.rs` (hand-checked positions and a hand-traced full game), `tests/properties.rs` (invariants
  over thousands of seeded games, plus a recorded game that pins the generator), `tests/bots.rs` (the contract
  every bot honours, legal moves and reproducibility, plus each deterministic bot's choices; a new bot goes into
  the list in `bots()` there), `tests/network.rs` (the encoding, the weights file, the forward pass and the network bot), `tests/training.rs` (when a waiting seat is asked), `tests/search.rs` (determinisation shows the player exactly their observation; the
  solver on a hand-traced endgame and its guarantee against any opponent; PIMC and ISMCTS play exactly once the
  deck is empty; both in steps, and ISMCTS traced; a recorded PIMC game and a recorded ISMCTS game, which
  `web/src/engine/engine.test.ts` replays in WebAssembly). `engine/wasm/tests/session.rs` checks that a `Session`
  plays the cards of the bots in `core`.
- Tests build with `opt-level = 2` (`[profile.test]` in `engine/Cargo.toml`) because the search bots are slow
  unoptimised; overflow checks stay on.
- Rust comes from Homebrew's keg-only `rustup`: put `/opt/homebrew/opt/rustup/bin` on `PATH`.

```bash
cd engine
cargo test
cargo clippy --all-targets -- -D warnings
cargo fmt
cargo build -p briscolab-core --target wasm32-unknown-unknown
```

## Lab

- `lab/` is a uv project on Python 3.13 that depends on `engine/py` by path; `uv sync` rebuilds the binding when
  the Rust sources change. Dev tools: pytest, ruff (lint and format, 100 columns), pyright in strict mode.
- `env.py` (`TrainingEnv`: `VecEnv` as numpy arrays). `experiments/env_speed.py` measures it: about 900 000
  choices a second on one core of the M4, so the network, not the environment, bounds training.
- `ppo.py` (the `briscolab-ppo` command): PPO in self-play, CleanRL-style in one file. It trains on whole games
  against the pool of `Config` (self-play, the last snapshots as `ppo:<file>`, Greedy and Hard), scores the network
  against Hard and, less often, PIMC on deals from seed 1 000 000, and writes `config.json`, `current.brnn`,
  `best.brnn` and the last snapshots under `runs/<name>` (ignored). A network that becomes champion through the arena
  is copied to `models/ppo.brnn`, which git keeps. `--mlflow` logs to experiment `briscolab-ppo`. Every field of
  `Config` is a flag (`--hidden 512`, `--anneal`, `--rule-bots ppo hard`, `--encoding by-seat`, `--informed-critic` for a value network that also reads what the seat cannot see, `--points-weight 0.5` to mix the point difference into the reward); `experiments/night.sh <night>` runs a
  night's variants, 170 minutes each, one after the other.
- `stats.py` (score per duplicate deal, 95% intervals, Bradley-Terry ratings), `arena.py` (`Config`, `run`, the
  report and the JSON results), `tracking.py` (one MLflow run per round robin, experiment `briscolab-arena`),
  `__main__.py` (the `briscolab-arena` command).
- MLflow runs on the maintainer's server, on the tailnet only; its address is in the maintainer's private notes.
  The client (`mlflow-skinny`) stays on the server's minor version, 3.17. Artifacts go through the
  server, so the lab needs only `MLFLOW_TRACKING_URI`, no keys. Logging is opt-in with `--mlflow`.
- The unit of the arena is the duplicate deal: a bot's score is the mean of its two games (a draw counts half),
  and a pair is decisive when the score's interval excludes 50%. Every pair plays the same seeds.
- Published results go to `lab/results/` as JSON, written from a clean tree so `git_commit` has no `-dirty`.
- `lab/training/ppo.json` is the champion's training curve, for the site: the scores the run printed while it
  trained, with its config. `experiments/training_curve.py` writes it from a run's folder and log.

```bash
cd lab
uv sync
uv run pytest
uv run ruff check . && uv run ruff format --check .
uv run pyright
uv run briscolab-arena --deals 10000 --out results/<name>.json
caffeinate -i uv run briscolab-ppo --run-name <name> --minutes 480 --mlflow
MLFLOW_TRACKING_URI=<tracking uri> experiments/night.sh <night>
MLFLOW_TRACKING_URI=<tracking uri> uv run briscolab-arena --deals 10000 --mlflow --run-name <name>
```

## Web

- `web/` is a TanStack Start app prerendered to static files in `dist/client`: every route exists as HTML, the game
  routes (`/play`, `/watch`) render on the client only (`ssr: false`). Its design is `DESIGN.md`; the tokens are in
  `src/styles/globals.css`.
- `/` is the landing page (`src/components/landing/`) and `/arena` the page a player works in: the seven bots
  (`src/lib/bots.ts`) ranked by the published round robin named in `LEADERBOARD_RUN` (`src/lib/lab/results.ts`),
  with "Sfida" for the five levels and a pair to watch. A game goes back to `/arena`.
- The pages show real hands before the engine loads: `pnpm exhibits` (`scripts/exhibits.mjs`) records what the
  engine answers on the deals of `src/exhibits/seeds.ts` into `src/exhibits/data/` (generated, ignored), and
  `dev`, `build`, `test` and `typecheck` run it after `pnpm wasm`. `src/engine/consult.ts` is the one place that
  puts a hand to several bots: the script runs it for the recorded deals and the worker for a seed the visitor
  types (the `consult` request). `src/exhibits/replay.ts` plays a recorded search back to any moment; it only
  counts.
- Motion outside the game is anime.js through `src/lib/motion.ts` (parts that rise as they scroll into view, the
  clocks that replay a recording, the pool of light under the pointer); entrances on a first screen are the CSS
  utilities `rise-in`, `grow-x` and `pop-in`, so a prerendered page does not flash. Pages cross-fade with view
  transitions (`defaultViewTransition` in `src/router.tsx`), never on a page's first render or in a tab that is not
  on screen: a transition waits for a frame, and a client-only page would stay blank until one comes. `cn` only joins class names: two utilities for the
  same property do not override each other.
- The look is shared by every page, the table included: `Atmosphere` behind the page, the utilities `panel`,
  `panel-hot`, `felt`, `glass`, `action` and `card-lit` in `globals.css`, `Chip` for a label on glass, the icons of
  `src/components/icons.tsx`. Orange as text is `text-signal-ink`, never `text-signal`. Whole numbers go through
  `count` (`src/lib/numbers.ts`), a radiogroup of buttons takes its arrow keys from `src/lib/radio.ts`, and every
  route sets its title in `head` with `pageTitle` (`src/lib/title.ts`). On a site page the header and the footer
  stand beside `<main id="main">`, which the header's skip link targets.
- Strings come from Paraglide: `messages/it.json` and `messages/en.json`, compiled to `src/paraglide/` (generated,
  ignored). Italian is at the root, English under `/en`; the locale lives only in the URL. A new string goes into
  both files with the same key. `pnpm i18n` and the Vite plugin compile them with the same strategy (`url`,
  `baseLocale`): with any other, a running dev server sends `/en` pages to the Italian ones.
- PWA: vite-plugin-pwa writes the manifest and `registerSW.js`; it cannot write the service worker inside a Start
  build, so `scripts/sw.mjs` runs Workbox after `vite build` and precaches every prerendered page. `pnpm icons`
  redraws the icons in `public/`.
- The cards in `public/cards/` are the Naples deck from Wikimedia Commons at 480 px, with `credits.json`;
  `scripts/clean-cards.mjs` takes the 960 px thumbnails and paints out the printer's marks first.
- The built-in browser of the desktop app does not register service workers: check offline play in Chrome.
- The engine runs in `src/engine/worker.ts`; `pnpm wasm` builds `engine/wasm` into `src/engine/pkg/` (generated,
  ignored) and `build`, `test` and `typecheck` run it first. The page talks to the worker only through
  `src/engine/client.ts` and the message union in `protocol.ts`; `types.ts` mirrors the engine's JSON. A bot thinks
  for at most `THINK_CAP_MS` (1 s) and then plays its best card so far.
- A game on the page is a `GameRunner` (`src/lib/game/runner.ts`): it drives the worker turn by turn, holds the bot
  for at least 1.2 s of visible thinking (skippable) and a won trick for 1.2 s (with the cards drawn after it still on the deck, `beforeDrawing`), and records the bot's reasoning per
  card for the replay. Components read it through `useGame`; `/play?level=…&seed=…` names a game, and a game
  without a seed gets one in the URL.
- `/watch?bots=<a>,<b>&seed=…` is two bots playing each other (`src/lib/game/watch.ts`, `WatchRunner`): the
  worker seats a bot in each seat and sends both seats' views, and the runner plays card after card with pause, one
  card at a time and speed 1×, 2×, 4×. Any two of the seven bots can be watched (`parseBots` in
  `src/lib/levels.ts`); a person plays only the five levels.
- Settings (`src/lib/settings.ts`, the `/settings` page): the card back, the theme and sound, in `localStorage` behind
  try/catch, so blocked storage only loses the choice. A script in the head sets `data-theme` before the first
  paint. `CardBack` draws the chosen back. Sounds (`src/lib/sound.ts`, files in `public/sounds`) play through the
  Web Audio API; a card's sound is the `sound` prop of `MovingCard`. `SiteHeader` is the top bar of the site pages
  (a menu on phones); during a game `SoundToggle` switches sound, and on `/watch` on a phone a settings sheet holds
  sound, speed and the shown hands.
- `/rules` explains the game to people, from `docs/rules.md`, with the real cards. Its examples are written by
  hand, each with its answer, so no rule runs outside the engine.
- Umami (`src/lib/analytics.ts`) counts page views and sends one `game_end` event per finished game. Its script's
  address and site id are build arguments (`VITE_UMAMI_SCRIPT_URL`, `VITE_UMAMI_WEBSITE_ID`) set by the deploy; without
  them nothing is sent. `/credits` holds the licences only: the cards, the robots, the sounds and the code.
- The Lab is Fumadocs UI under `/lab` and `/en/lab`, themed with the site's tokens in `globals.css`. Articles are
  `content/lab/<name>.mdx` (Italian) and `<name>.en.mdx` (English), ordered by `meta.json`. Every file in
  `lab/results` gets a page at `/lab/runs/<name>` with no code change. The charts (`src/components/lab/charts.tsx`)
  are HTML and CSS rendered at build, and an article uses them as `<Ratings run="ismcts" />`. An article explains
  a method in steps with `<PimcSteps>`, `<IsmctsSteps>` or `<TrainingSteps>` around its `<Step title="…">`s
  (`src/components/lab/stepper.tsx`): the figures replay the featured deal's exhibits, and the training curve reads
  `lab/training/ppo.json`. On a static site the loaders are server functions with `staticFunctionMiddleware`, and
  search is the index prerendered at `/api/search`.

```bash
cd web
pnpm install
pnpm dev
pnpm test && pnpm typecheck && pnpm format:check
pnpm build
```

## Rules that hold everywhere

- The engine is the only place that knows the rules. The lab and the site call it; they never reimplement it.
- Bots see `observation(player)`, never the full state.
- Every game is reproducible from a seed.
- A bot becomes the champion only through the arena (duplicate deals, 95% intervals), never by eye.
- Repo, docs and code in English; the site's strings in Italian and English message files.
- Every push runs `scripts/check-public.sh` from `.githooks/pre-push` (enable it once per clone:
  `git config core.hooksPath .githooks`). It blocks secrets, addresses and private names in every file the push
  carries, and stops with exit code 2 unless `CLAUDE_KIT_DENYLIST` points at the private deny list. Its settings are
  in `.check-public`; the script is a copy of the one in `claude-kit`, and changes go there first.

## How code is written

Stack: rust-py-lab 0.1 (the `stack-rust-py-lab` plugin, a base stack). The general rules come from the `method`
plugin; the lines below are what Briscolab adds to them.

- Structure: `method:design-principles`. YAGNI first: build what the current milestone needs, nothing for cases
  that do not exist yet. New bots, experiments and screens are new code, never a branch in the engine; a trait or
  Protocol needs two implementations or a language boundary; tests go where they pay off.
- The layers: `core` owns the rules, the observation and the bots; `py` and `wasm` translate only; `lab/` calls
  `py` and `web/` calls `wasm`. A `match` on game state, a legality check or a point count anywhere but `core` is
  a bug: move it into `core` and call it. `core` also stays free of the filesystem and of global state.
- The bot contract: on its turn, given the observation, a bot returns a card from `legal_moves()`, the same card
  for the same seed. A bot that needs more than the observation (the real deal, a clock) breaks it. Bots on the
  Python side satisfy a `Protocol` that mirrors `Bot.act`.
- A field joins `Observation` only if a player at the table knows it (`docs/rules.md`, "What a player knows").
  Derived knowledge is a method (`unknown()`), not a field.
- A bot is chosen by name in one registry per edge (`make_bot` in `engine/py`, later the wasm adapter), never in
  a `match` spread across the code. `PLAYERS` stays a constant so four players stays possible; nothing more
  general than two-player Briscola gets built.
- Search and other hot paths do not allocate per move: bitsets and fixed arrays over `Vec` and `HashMap`. Measure
  before optimising anything else.
- Randomness comes in as a seed or an `Rng`. Iteration that feeds an `Rng` follows bitset order, never `HashMap`
  order. A run records its seeds, the engine version and its config.
- In `web/`, the bot runs in a Web Worker and the worker messages are a discriminated union typed on both sides.
  Game state comes from the engine through one hook or store, never recomputed in a component.
- Notebooks and `lab/experiments/` are scratch. Anything the arena, the environment or training imports lives in
  the package.
- Tests: a bot's strength is measured in the arena, never in a unit test. Test names state the behaviour
  (`the_winner_draws_first_and_leads`). A test that uses only the public API goes in `tests/`, one that needs
  private items in a `#[cfg(test)]` module.
- Comments: `method:code-comments`. Few, and only for what the signature cannot say; the why goes next to the
  line, never in a doc comment. Always worth a line: whether a value is hidden from a player. A rule of the game
  lives in `docs/rules.md`; the code may quote it, never extend it. Italian appears only in names from the game
  (`briscola`, `Asso`, `coppe`) and in the site's message files.
- Prose (docs, commits, reports, site strings): `method:plain-writing`. A bot "beats" another only with a 95%
  interval over duplicate deals (`54.1% ± 1.2 against Greedy over 20 000 duplicate deals`). On the site each
  object has one name per language (`briscola`, never alternated with "trump"), and a confirmation button carries
  the verb (`Abbandona`, `Abandon`).

## Skill routing

Skills come from plugins and are called as `plugin:skill`.

- Adding a module, crate, package, trait, bot, or asking "where does this go?" / "is this over-engineered?" →
  `method:design-principles`, with the rules above
- Writing or changing any comment or doc comment → `method:code-comments`
- Writing text someone else reads (docs, commit messages, reports, UI strings) → `method:plain-writing`
- Deciding a milestone or a large feature before building it → `method:spec-interview`
- How the engine, the binding, the lab and the site fit together → `stack-rust-py-lab:overview`
- A change that is finished and about to be committed → `method:pre-pr-checklist`
