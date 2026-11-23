import { useRef } from "react";

import { ArrowRightIcon } from "@/components/icons";
import { TrainingCurve } from "@/components/lab/training-curve";
import { training } from "@/lib/lab/training";
import { usePlayOnce } from "@/lib/motion";
import { m } from "@/paraglide/messages";
import { getLocale, localizeHref } from "@/paraglide/runtime";

/** "It learned by playing against itself": the claim on one side, the champion's real training curve on the other. */
export function Training() {
	const chart = useRef<HTMLDivElement>(null);
	const reveal = usePlayOnce(chart, 3.5);
	const last = training.evals.at(-1)!;
	return (
		<section
			data-reveal
			aria-labelledby="training-title"
			className="grid gap-x-10 gap-y-10 px-4 py-24 sm:px-8 lg:grid-cols-2 lg:items-center lg:py-40"
		>
			<div className="flex flex-col gap-5">
				<h2
					id="training-title"
					data-rise
					className="text-[clamp(1.75rem,3.6vw,3.75rem)] leading-[1.05] font-bold tracking-[-0.035em]"
				>
					{m.landing_training_title()}
				</h2>
				<p data-rise className="max-w-md text-lg leading-relaxed">
					{m.landing_training_body({
						minutes: last.minutes,
						games: (last.games / 1e6).toLocaleString(getLocale(), {
							maximumFractionDigits: 1,
						}),
					})}
				</p>
				<a
					data-rise
					href={localizeHref("/lab/ppo")}
					className="group flex min-h-11 items-center gap-2 self-start text-lg font-medium underline underline-offset-4"
				>
					{m.landing_training_link()}
					<ArrowRightIcon
						size={18}
						className="transition-transform group-hover:translate-x-1"
					/>
				</a>
			</div>
			<div
				ref={chart}
				data-ui
				data-rise
				data-spot=""
				className="panel rounded-[28px] p-5 sm:p-7"
			>
				<TrainingCurve reveal={reveal} />
			</div>
		</section>
	);
}
