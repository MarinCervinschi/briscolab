// `pnpm icons`: renders Briscolab's icons into public/. A hand of three cards fanned out: two backs in the blue of
// the "Tavola tecnica" back, and the card being played in cantaloupe, with the line the bot keeps drawn on it.
import { Resvg } from "@resvg/resvg-js";
import { mkdirSync, writeFileSync } from "node:fs";

import { GROUND, hand } from "./hand.mjs";

const out = new URL("../public", import.meta.url).pathname;
mkdirSync(out, { recursive: true });

// `scale` shrinks the drawing around the centre; `radius` rounds the ground, for the favicon only (the systems round
// the app icons themselves).
function icon({ scale, radius, small = false }) {
	const offset = 256 - 256 * scale;
	const drawing = hand(small ? { stroke: 20, tree: false } : { stroke: 9, tree: true });
	return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 512 512"><rect width="512" height="512" rx="${radius}" fill="${GROUND}"/><g transform="translate(${offset} ${offset + 4}) scale(${scale})">${drawing}</g></svg>`;
}

const png = (svg, size) =>
	new Resvg(svg, { fitTo: { mode: "width", value: size } }).render().asPng();

// The favicon is seen at 16 to 32 px: two cards, no tree, thicker outlines.
writeFileSync(
	`${out}/favicon.svg`,
	`${icon({ scale: 1.08, radius: 112, small: true })}\n`
);
writeFileSync(
	`${out}/apple-touch-icon.png`,
	png(icon({ scale: 0.96, radius: 0 }), 180)
);
writeFileSync(`${out}/icon-192.png`, png(icon({ scale: 0.96, radius: 0 }), 192));
writeFileSync(`${out}/icon-512.png`, png(icon({ scale: 0.96, radius: 0 }), 512));
// Android crops a maskable icon to a circle of 80% of its width: the drawing stays inside it.
writeFileSync(
	`${out}/icon-maskable-512.png`,
	png(icon({ scale: 0.76, radius: 0 }), 512)
);
