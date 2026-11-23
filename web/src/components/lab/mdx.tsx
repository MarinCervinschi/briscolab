import defaultMdxComponents from "fumadocs-ui/mdx";

import { PairMatrix, PairTable, Ratings, VersusChampion } from "./charts";
import { IsmctsSteps } from "./ismcts-steps";
import { PimcSteps } from "./pimc-steps";
import { Step } from "./stepper";
import { TrainingSteps } from "./training-steps";

/** What an article can use: Fumadocs' components, the charts, each given a run's name, and the figures in steps,
 * each given its `Step`s. */
export const labComponents = {
	...defaultMdxComponents,
	Ratings,
	VersusChampion,
	PairMatrix,
	PairTable,
	Step,
	PimcSteps,
	IsmctsSteps,
	TrainingSteps,
};
