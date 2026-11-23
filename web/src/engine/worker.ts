/// <reference lib="webworker" />
import { CONSULTED, answer, position } from "./consult";
import init, { Session } from "./pkg/briscolab_wasm";
import wasmUrl from "./pkg/briscolab_wasm_bg.wasm?url";
import { type Request, type Response, THINK_CAP_MS } from "./protocol";
import type { Reasoning, View } from "./types";

// Iterations between two looks at the clock; small enough that the cap is overshot by a few milliseconds.
const STEP = 25;
// How often the page gets the reasoning so far while ISMCTS searches.
const PROGRESS_MS = 100;

const ready = init({ module_or_path: wasmUrl });
let session: Session | undefined;

const send = (message: Response) => self.postMessage(message);
const views = () =>
	[0, 1].map(seat => JSON.parse(session!.view(seat)) as View) as [View, View];
const reasoning = () => JSON.parse(session!.reasoning()) as Reasoning;

function think() {
	const start = performance.now();
	let lastProgress = start;
	session!.think();
	while (!session!.done() && performance.now() - start < THINK_CAP_MS) {
		session!.step(STEP);
		const now = performance.now();
		if (now - lastProgress >= PROGRESS_MS) {
			lastProgress = now;
			send({ type: "thinking", reasoning: reasoning(), elapsedMs: now - start });
		}
	}
	const stoppedEarly = !session!.done();
	const seat = views()[0].toPlay!;
	const final = reasoning();
	const card = session!.playThought();
	send({
		type: "move",
		seat,
		card,
		reasoning: final,
		elapsedMs: performance.now() - start,
		stoppedEarly,
		views: views(),
	});
}

self.onmessage = async (event: MessageEvent<Request>) => {
	const request = event.data;
	try {
		// Inside the try: an engine that fails to load answers with an error too.
		await ready;
		switch (request.type) {
			case "new":
				session?.free();
				session = new Session(request.seed);
				request.bots.forEach((bot, seat) => {
					if (bot) session!.seatBot(seat, bot, request.botSeeds[seat]);
				});
				send({ type: "view", views: views() });
				break;
			case "play":
				session!.play(request.card);
				send({ type: "view", views: views() });
				break;
			case "think":
				think();
				break;
			case "consult":
				send({ type: "position", position: position(Session, request.seed) });
				for (const bot of CONSULTED)
					send({
						type: "answer",
						seed: request.seed,
						answer: answer(Session, request.seed, bot, { capMs: THINK_CAP_MS }),
					});
				send({ type: "consulted", seed: request.seed });
				break;
		}
	} catch (error) {
		send({
			type: "error",
			message: error instanceof Error ? error.message : String(error),
		});
	}
};
