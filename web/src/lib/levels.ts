import type { BotName } from "@/engine/types";
import { m } from "@/paraglide/messages";

import { type BotId, isBot } from "./bots";

// The five levels of SPEC.md, each one bot of the arena.
export const LEVELS = [
	{ id: "easy", name: m.level_easy, bot: "Greedy", engine: "greedy" },
	{ id: "medium", name: m.level_medium, bot: "Hard", engine: "hard" },
	{ id: "hard", name: m.level_hard, bot: "Endgame", engine: "endgame" },
	{ id: "expert", name: m.level_expert, bot: "ISMCTS", engine: "ismcts" },
	{ id: "champion", name: m.level_champion, bot: "PPO", engine: "ppo" },
] as const satisfies readonly {
	id: string;
	name: () => string;
	bot: string;
	engine: BotName;
}[];

export type LevelId = (typeof LEVELS)[number]["id"];

export function parseLevel(value: unknown): LevelId {
	return LEVELS.find(level => level.id === value)?.id ?? "easy";
}

/** Two bots from the URL, `first,second`; unknown names fall back to Endgame against ISMCTS. */
export function parseBots(value: unknown): [BotId, BotId] {
	const names = typeof value === "string" ? value.split(",") : [];
	const [first, second] = names;
	return isBot(first) && isBot(second) ? [first, second] : ["endgame", "ismcts"];
}

/** The level a bot plays at, when a person can challenge it. */
export function levelOf(bot: BotId) {
	return LEVELS.find(level => level.engine === bot);
}
