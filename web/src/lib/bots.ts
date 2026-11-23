import { m } from "@/paraglide/messages";

// The seven bots of the arena, weakest first. Each has an article in the Lab at /lab/<id>.
export const BOTS = [
	{ id: "random", name: "Random", summary: m.bot_summary_random },
	{ id: "greedy", name: "Greedy", summary: m.bot_summary_greedy },
	{ id: "hard", name: "Hard", summary: m.bot_summary_hard },
	{ id: "endgame", name: "Endgame", summary: m.bot_summary_endgame },
	{ id: "pimc", name: "PIMC", summary: m.bot_summary_pimc },
	{ id: "ismcts", name: "ISMCTS", summary: m.bot_summary_ismcts },
	{ id: "ppo", name: "PPO", summary: m.bot_summary_ppo },
] as const satisfies readonly { id: string; name: string; summary: () => string }[];

export type BotId = (typeof BOTS)[number]["id"];

export function isBot(value: unknown): value is BotId {
	return BOTS.some(bot => bot.id === value);
}

/** A bot's name as the site writes it; a name the registry does not know is shown as it is. */
export function botName(id: string): string {
	return BOTS.find(bot => bot.id === id)?.name ?? id;
}

/** How the bot chooses its card, in one line. */
export function botSummary(id: BotId): string {
	return BOTS.find(bot => bot.id === id)!.summary();
}
