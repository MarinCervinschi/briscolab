import type { ReactNode } from "react";

import { NetworkView } from "@/components/game/network-view";
import { Figure as Stat } from "@/components/game/reasoning-view";
import { count, pct } from "@/components/lab/charts";
import { answerOf, featured } from "@/exhibits";
import { cn } from "@/lib/cn";
import { fullEvals, training } from "@/lib/lab/training";
import { m } from "@/paraglide/messages";

import { Scrub, Stepper, useScrub } from "./stepper";
import { TrainingCurve } from "./training-curve";

const { config, evals } = training;
// The games of one batch by opponent, as lab/src/briscolab_lab/ppo.py splits them.
const SELF = Math.round(config.games * config.self_share);
const SNAPSHOTS = Math.round(config.games * config.snapshot_share);
const RULES = config.games - SELF - SNAPSHOTS;

/**
 * How the champion network trained, in five steps: the games it plays at once, what one card teaches, the update,
 * the measurement, and the whole run to play through. The numbers are the run's own config and scores.
 */
export function TrainingSteps({ children }: { children: ReactNode }) {
	return <Stepper figure={step => <Figure step={step} />}>{children}</Stepper>;
}

function Figure({ step }: { step: number }) {
	const scrub = useScrub(step === 4 ? evals.length : 0, 9);
	if (step === 0) {
		const groups = [
			{ games: SELF, tone: "bg-data", label: m.steps_pool_self({ count: SELF }) },
			{
				games: SNAPSHOTS,
				tone: "bg-data/60",
				label: m.steps_pool_snapshots({ count: SNAPSHOTS }),
			},
			{
				games: RULES,
				tone: "bg-text-faint",
				label: m.steps_pool_rules({ count: RULES }),
			},
		];
		return (
			// Each opponent's games are a block of dots under its own name: the three are told apart without colour.
			<figure className="flex flex-col gap-4">
				<figcaption className="sr-only">
					{m.steps_pool_label({ games: config.games })}
				</figcaption>
				{groups.map(group => (
					<div key={group.tone} className="flex flex-col gap-2">
						<span className="text-sm">{group.label}</span>
						<div
							aria-hidden="true"
							className="grid grid-cols-[repeat(32,minmax(0,1fr))] gap-[3px]"
						>
							{Array.from({ length: group.games }, (_, i) => (
								<span
									key={i}
									className={cn("aspect-square rounded-full", group.tone)}
								/>
							))}
						</div>
					</div>
				))}
			</figure>
		);
	}
	if (step === 1) {
		const ppo = answerOf(featured, "ppo", "network");
		return (
			<div className="flex flex-col gap-3">
				{ppo && <NetworkView reasoning={ppo.reasoning} />}
				<p className="text-sm tabular-nums">{m.steps_example_reward()}</p>
			</div>
		);
	}
	if (step === 2)
		return (
			<div className="grid grid-cols-2 gap-x-4 gap-y-6">
				<Stat value={config.samples} caption={m.steps_update_samples()} />
				<Stat value={config.epochs} caption={m.steps_update_passes()} />
				<Stat value={config.minibatch} caption={m.steps_update_batch()} />
				<Stat
					value={(config.samples / config.minibatch) * config.epochs}
					caption={m.steps_update_steps()}
					className="text-data"
				/>
			</div>
		);
	if (step === 3) {
		const best = fullEvals.reduce((a, b) => (b.pimc > a.pimc ? b : a));
		const deals = count(config.eval_deals);
		return (
			<ul className="flex flex-col gap-3 text-[15px] leading-relaxed">
				<li>{m.steps_eval_hard({ every: config.eval_every, deals })}</li>
				<li>{m.steps_eval_pimc({ every: config.pimc_every, deals })}</li>
				<li className="text-text font-semibold">
					{m.steps_eval_best({ score: pct(best.pimc), minutes: best.minutes })}
				</li>
			</ul>
		);
	}
	const at = evals[scrub.value - 1] ?? evals.at(-1)!;
	return (
		<div className="flex flex-col gap-4">
			<TrainingCurve reveal={at.update / evals.at(-1)!.update} />
			<Scrub
				scrub={scrub}
				total={evals.length}
				label={m.steps_scrub_training()}
				text={m.steps_updates({ count: count(at.update) })}
			/>
		</div>
	);
}
