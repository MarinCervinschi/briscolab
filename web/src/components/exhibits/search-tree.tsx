import { useMemo } from "react";

import { CardFace } from "@/components/game/card";
import type { SearchTrace } from "@/exhibits";
import { type TreeNode, searchTree } from "@/exhibits/replay";
import { cn } from "@/lib/cn";

interface Placed extends TreeNode {
	/** Across the drawing, 0 to 1. */
	x: number;
	/** Down the drawing, 0 to 1. */
	y: number;
}

/** Every node in its place: leaves side by side, a parent above the middle of its children. */
function layout(nodes: TreeNode[]): Map<number, Placed> {
	const children = new Map<number, TreeNode[]>();
	for (const node of nodes)
		children.set(node.parent, [...(children.get(node.parent) ?? []), node]);
	const depth = Math.max(...nodes.map(node => node.depth));
	const placed = new Map<number, Placed>();
	let leaves = 0;
	const place = (node: TreeNode): number => {
		const below = children.get(node.id) ?? [];
		const x = below.length
			? below.map(place).reduce((a, b) => a + b, 0) / below.length
			: leaves++;
		placed.set(node.id, { ...node, x, y: node.depth / depth });
		return x;
	};
	(children.get(0) ?? []).forEach(place);
	const widest = Math.max(1, leaves - 1);
	for (const node of placed.values()) node.x /= widest;
	return placed;
}

/** The line the search keeps: from the bot's most visited card down through the most visited replies. */
function kept(nodes: Placed[]): Placed[] {
	const line: Placed[] = [];
	let parent = 0;
	for (;;) {
		const below = nodes.filter(node => node.parent === parent);
		if (!below.length) return line;
		const best = below.reduce((a, b) => (b.visits > a.visits ? b : a));
		line.push(best);
		parent = best.id;
	}
}

/**
 * ISMCTS's tree after `iterations` iterations of a recorded search: the bot's cards under the root, then the
 * replies it imagined, each line heavier the more often the search went down it. The iteration in progress is
 * the white line; once the search is over the line it keeps turns orange.
 */
export function SearchTree({
	trace,
	iterations,
	path,
	added,
	className,
}: {
	trace: SearchTrace;
	iterations: number;
	/** The nodes to draw in white, in place of the path of the iteration in progress. */
	path?: number[];
	/** A node to mark as just added. */
	added?: number;
	className?: string;
}) {
	const { placed, line } = useMemo(() => {
		const placed = layout(searchTree(trace));
		return { placed, line: kept([...placed.values()]) };
	}, [trace]);
	const root = { x: 0.5, y: 0 };
	const at = (id: number) => placed.get(id) ?? root;
	const segment = (node: { x: number; y: number }, parent: { x: number; y: number }) =>
		`M${(parent.x * 100).toFixed(2)} ${(parent.y * 100).toFixed(2)}L${(node.x * 100).toFixed(2)} ${(node.y * 100).toFixed(2)}`;
	const over = iterations >= trace.iterations.length;
	// Three weights of line, by how often the whole search went through the node.
	const weights = [
		{ least: 0, width: 0.75, opacity: 0.3 },
		{ least: 8, width: 1.25, opacity: 0.6 },
		{ least: 60, width: 2, opacity: 0.95 },
	];
	const paths = weights.map(() => "");
	for (const node of placed.values()) {
		if (node.born > iterations) continue;
		const weight = weights.findLastIndex(w => node.visits >= w.least);
		paths[weight] += segment(node, at(node.parent));
	}
	const current = path ?? (over ? [] : (trace.iterations[iterations - 1]?.path ?? []));
	const marked = added === undefined ? undefined : placed.get(added);
	const cards = [...placed.values()].filter(node => node.depth === 1);
	return (
		<div className={cn("relative", className)}>
			<svg
				viewBox="0 0 100 100"
				preserveAspectRatio="none"
				aria-hidden="true"
				className="absolute inset-x-0 top-[18%] bottom-0 h-[82%] w-full overflow-visible"
			>
				{paths.map((d, i) => (
					<path
						key={i}
						d={d}
						fill="none"
						stroke="var(--color-data)"
						strokeOpacity={weights[i].opacity}
						strokeWidth={weights[i].width}
						strokeLinecap="round"
						vectorEffect="non-scaling-stroke"
					/>
				))}
				<path
					d={current
						.map(id => segment(at(id), at(placed.get(id)?.parent ?? 0)))
						.join("")}
					fill="none"
					stroke="var(--color-text)"
					strokeWidth={1.5}
					strokeLinecap="round"
					vectorEffect="non-scaling-stroke"
				/>
				{over && !path && (
					<path
						d={line.map(node => segment(node, at(node.parent))).join("")}
						fill="none"
						stroke="var(--color-signal)"
						strokeWidth={2.5}
						strokeLinecap="round"
						vectorEffect="non-scaling-stroke"
					/>
				)}
			</svg>
			{marked && (
				<span
					className="bg-text ring-ground pop-in absolute size-2.5 -translate-1/2 rounded-full ring-2"
					style={{ left: `${marked.x * 100}%`, top: `${18 + marked.y * 82}%` }}
				/>
			)}
			{/* The bot's cards, each over the part of the tree that grew from it. */}
			{cards.map(node => (
				<span
					key={node.id}
					className="absolute top-0 block h-[16%] -translate-x-1/2"
					style={{ left: `${node.x * 100}%`, aspectRatio: "61 / 100" }}
				>
					<CardFace
						card={node.card}
						className={cn(
							"h-full w-full rounded-[4px] outline-2 outline-offset-2 [&_span]:hidden",
							over && !path && line[0]?.id === node.id
								? "outline-signal"
								: "outline-transparent"
						)}
					/>
				</span>
			))}
		</div>
	);
}
