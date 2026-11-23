// `pnpm exhibits`: records what the engine answers on a few fixed deals into src/exhibits/ (generated, ignored), so
// the landing page and the Lab can show real hands, searches and exact results before the engine loads. It runs
// after `pnpm wasm` and before every build, test and type check: a new engine or a new champion network rewrites
// the exhibits with it.
import { mkdirSync, readFileSync, writeFileSync } from "node:fs";

import { CONSULTED, answer, endgame, position } from "../src/engine/consult.ts";
import init, { Session } from "../src/engine/pkg/briscolab_wasm.js";
import { EXAMPLE_SEEDS, FEATURED_SEED } from "../src/exhibits/seeds.ts";

await init({
	module_or_path: readFileSync(
		new URL("../src/engine/pkg/briscolab_wasm_bg.wasm", import.meta.url)
	),
});

const consultation = seed => ({
	...position(Session, seed),
	answers: CONSULTED.map(bot => answer(Session, seed, bot)),
});

// The featured hand: every bot's answer, the two searches whole, and the exact end of the game Hard and the
// champion play from it.
const traced = bot => answer(Session, FEATURED_SEED, bot, { trace: true });
const pimc = traced("pimc");
const ismcts = traced("ismcts");
const featured = {
	...position(Session, FEATURED_SEED),
	answers: CONSULTED.map(bot => {
		const { trace: _, ...kept } =
			bot === "pimc"
				? pimc
				: bot === "ismcts"
					? ismcts
					: answer(Session, FEATURED_SEED, bot);
		return kept;
	}),
	endgame: endgame(Session, FEATURED_SEED, "ppo"),
};

const out = new URL("../src/exhibits/data/", import.meta.url);
mkdirSync(out, { recursive: true });
const write = (name, value) => {
	const json = JSON.stringify(value);
	writeFileSync(new URL(name, out), `${json}\n`);
	console.log(`${name}: ${(json.length / 1024).toFixed(1)} KiB`);
};
write("featured.json", featured);
write("examples.json", EXAMPLE_SEEDS.map(consultation));
write("pimc.json", pimc.trace);
write("ismcts.json", ismcts.trace);
