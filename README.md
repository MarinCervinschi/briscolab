# Briscolab

A lab for Briscola bots, and a site to play against them.

One rules engine in Rust, shared by a Python arena where bots play each other with honest statistics, and by a
web app for phone and desktop where the bots run in your browser: rule bots, search bots (PIMC, ISMCTS, an exact
endgame solver) and a network trained with PPO in self-play.

Status: the rules engine, the arena, the search bots, the site and the network bot are done (milestones 1–5), and
the site has its landing page and its arena. Results are in [lab/results/](lab/results/). See [SPEC.md](SPEC.md)
and [docs/rules.md](docs/rules.md).

It grows out of [Briscola](https://github.com/MarinCervinschi/Briscola), a JavaFX university project, whose Hard
bot becomes one of the baselines here.

## Deploy

The site is served at https://briscolab.cervinschi.site from a container on Coolify. `Dockerfile` builds the engine
to WebAssembly and prerenders every page, then nginx serves the files (`web/nginx.conf`). Coolify rebuilds it on
every push to `main` that touches `web/` or `engine/`. The Coolify app itself is managed in a private repo.

## License

MIT.
