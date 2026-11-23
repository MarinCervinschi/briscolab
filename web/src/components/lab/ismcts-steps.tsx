import { type ReactNode, useEffect, useMemo, useState } from "react";

import { SearchTree } from "@/components/exhibits/search-tree";
import {
	CardRowList,
	HypothesisList,
	cardRows,
} from "@/components/game/reasoning-view";
import { type SearchTrace, loadIsmctsTrace } from "@/exhibits";
import { searchReasoningAt, searchTally } from "@/exhibits/replay";
import { cardName } from "@/lib/cards";
import { m } from "@/paraglide/messages";

import { Scrub, Stepper, useScrub } from "./stepper";

// The iteration the first five steps follow: early enough for a small tree, late enough for a path to go down.
const EXAMPLE_FROM = 150;

/**
 * ISMCTS on the site's featured hand: one iteration in five steps, then the whole search to play through. The
 * tree, the imagined hands and the counts are the engine's, recorded by scripts/exhibits.mjs.
 */
export function IsmctsSteps({ children }: { children: ReactNode }) {
	const [trace, setTrace] = useState<SearchTrace | null>(null);
	const [failed, setFailed] = useState(false);
	useEffect(() => {
		loadIsmctsTrace().then(setTrace, () => setFailed(true));
	}, []);
	return (
		<Stepper
			figure={step =>
				trace ? (
					<Figure step={step} trace={trace} />
				) : (
					<p
						role={failed ? "alert" : "status"}
						className="text-text-soft grid min-h-48 place-items-center text-sm"
					>
						{failed ? m.steps_error() : m.steps_loading()}
					</p>
				)
			}
		>
			{children}
		</Stepper>
	);
}

function Figure({ step, trace }: { step: number; trace: SearchTrace }) {
	const total = trace.iterations.length;
	const scrub = useScrub(step === 5 ? total : 0, 10);
	// The example: the first iteration from EXAMPLE_FROM that goes through two nodes and adds a third.
	const example = useMemo(() => {
		const index = trace.iterations.findIndex(
			(iteration, i) => i >= EXAMPLE_FROM && iteration.path.length >= 3
		);
		return index < 0 ? EXAMPLE_FROM : index;
	}, [trace]);
	const iteration = trace.iterations[example];
	const hypothesis = {
		iteration: example + 1,
		hand: iteration.hand.map(card => trace.deck[card]),
		points: iteration.points,
	};
	if (step === 0) return <HypothesisList hypotheses={[hypothesis]} />;
	if (step === 1)
		return (
			<SearchTree
				trace={trace}
				iterations={example}
				path={iteration.path.slice(0, -1)}
				className="h-52 sm:h-80"
			/>
		);
	if (step === 2)
		return (
			<SearchTree
				trace={trace}
				iterations={example + 1}
				path={iteration.path}
				added={iteration.path.at(-1)}
				className="h-52 sm:h-80"
			/>
		);
	if (step === 3)
		return (
			<div className="flex flex-col gap-4">
				<HypothesisList hypotheses={[hypothesis]} />
				<p className="text-lg tabular-nums">
					{m.steps_playout({ points: iteration.points })}
				</p>
			</div>
		);
	if (step === 4) {
		const { rows, pick } = cardRows(searchReasoningAt(trace, example + 1));
		const card = trace.nodes[iteration.path[0]].card!;
		const before = searchTally(trace, example).find(t => t.card.index === card);
		return (
			<div className="flex flex-col gap-4">
				<CardRowList rows={rows} pick={pick} notch />
				<p className="text-text-soft text-sm tabular-nums">
					{m.steps_visits_change({
						card: cardName(trace.deck[card]),
						before: before?.visits ?? 0,
						after: (before?.visits ?? 0) + 1,
					})}
				</p>
			</div>
		);
	}
	const { rows, pick } = cardRows(searchReasoningAt(trace, scrub.value));
	return (
		<div className="flex flex-col gap-4">
			<div className="grid gap-5 md:grid-cols-[minmax(0,1fr)_minmax(0,1fr)] md:items-center">
				<SearchTree trace={trace} iterations={scrub.value} className="h-40 sm:h-72" />
				<CardRowList rows={rows} pick={pick} notch />
			</div>
			<Scrub
				scrub={scrub}
				total={total}
				label={m.steps_scrub_iterations()}
				text={m.steps_iteration({ n: scrub.value, total })}
			/>
		</div>
	);
}
