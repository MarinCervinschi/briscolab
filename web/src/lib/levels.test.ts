import { describe, expect, it } from "vitest";

import { levelOf, parseBots, parseLevel } from "./levels";

describe("parseLevel", () => {
	it("keeps a known level", () => {
		expect(parseLevel("expert")).toBe("expert");
		expect(parseLevel("champion")).toBe("champion");
	});

	it("falls back to the easy level for anything else", () => {
		expect(parseLevel("impossible")).toBe("easy");
		expect(parseLevel(undefined)).toBe("easy");
	});
});

describe("parseBots", () => {
	it("keeps two bots of the arena, playable or not", () => {
		expect(parseBots("pimc,random")).toEqual(["pimc", "random"]);
		expect(parseBots("ppo,ppo")).toEqual(["ppo", "ppo"]);
	});

	it("falls back to Endgame against ISMCTS for anything else", () => {
		expect(parseBots("ppo")).toEqual(["endgame", "ismcts"]);
		expect(parseBots("ppo,nobody")).toEqual(["endgame", "ismcts"]);
		expect(parseBots(undefined)).toEqual(["endgame", "ismcts"]);
	});
});

describe("levelOf", () => {
	it("gives the level a person plays the bot at", () => {
		expect(levelOf("ppo")?.id).toBe("champion");
		expect(levelOf("greedy")?.id).toBe("easy");
	});

	it("has no level for the bots that are only watched", () => {
		expect(levelOf("pimc")).toBeUndefined();
		expect(levelOf("random")).toBeUndefined();
	});
});
