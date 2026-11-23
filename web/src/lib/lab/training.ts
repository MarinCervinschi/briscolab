import data from "../../../../lab/training/ppo.json";

// The champion network's training run (lab/training/ppo.json, written by lab/experiments/training_curve.py): the
// scores it printed while it trained, each over the run's evaluation deals.

export interface TrainingEval {
	update: number;
	/** Games played so far. */
	games: number;
	minutes: number;
	/** The network's score per duplicate deal against Hard, 0 to 1. */
	hard: number;
	/** Against PIMC, on the updates that measured it. */
	pimc: number | null;
}

type Row = [number, number, number, number, number | null];

export const training = {
	run: data.run,
	config: data.config,
	evals: (data.evals as Row[]).map(
		([update, games, minutes, hard, pimc]): TrainingEval => ({
			update,
			games,
			minutes,
			hard,
			pimc,
		})
	),
};

/** The evaluations that measured both opponents, in order. */
export const fullEvals = training.evals.filter(
	(e): e is TrainingEval & { pimc: number } => e.pimc !== null
);
