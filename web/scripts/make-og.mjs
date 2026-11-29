// `pnpm og`: renders the link preview (Open Graph, 1200 × 630) into public/, one per language: the hand of the icons
// on the left, the name and the site's description on the right, in Space Grotesk on the midnight ground.
import { Resvg } from "@resvg/resvg-js";
import { readFileSync, writeFileSync } from "node:fs";
import { createRequire } from "node:module";
import { inflateSync } from "node:zlib";

import { DATA, GROUND, hand } from "./hand.mjs";

const out = new URL("../public", import.meta.url).pathname;
const require = createRequire(import.meta.url);

// resvg reads TTF and OTF only, and fontsource ships WOFF: a WOFF 1 file is the same font with each table
// compressed on its own, so it is rebuilt here table by table.
function woffToSfnt(woff) {
	const flavor = woff.readUInt32BE(4);
	const numTables = woff.readUInt16BE(12);
	const tables = [];
	for (let i = 0; i < numTables; i++) {
		const at = 44 + i * 20;
		const tag = woff.readUInt32BE(at);
		const offset = woff.readUInt32BE(at + 4);
		const compLength = woff.readUInt32BE(at + 8);
		const origLength = woff.readUInt32BE(at + 12);
		const checksum = woff.readUInt32BE(at + 16);
		const raw = woff.subarray(offset, offset + compLength);
		const data = compLength < origLength ? inflateSync(raw) : raw;
		tables.push({ tag, checksum, data });
	}
	let searchRange = 1;
	let entrySelector = 0;
	while (searchRange * 2 <= numTables) {
		searchRange *= 2;
		entrySelector++;
	}
	searchRange *= 16;
	const header = Buffer.alloc(12 + numTables * 16);
	header.writeUInt32BE(flavor, 0);
	header.writeUInt16BE(numTables, 4);
	header.writeUInt16BE(searchRange, 6);
	header.writeUInt16BE(entrySelector, 8);
	header.writeUInt16BE(numTables * 16 - searchRange, 10);
	const chunks = [header];
	let offset = header.length;
	tables.forEach((table, i) => {
		const at = 12 + i * 16;
		header.writeUInt32BE(table.tag, at);
		header.writeUInt32BE(table.checksum, at + 4);
		header.writeUInt32BE(offset, at + 8);
		header.writeUInt32BE(table.data.length, at + 12);
		const padded = Buffer.alloc((table.data.length + 3) & ~3);
		table.data.copy(padded);
		chunks.push(padded);
		offset += padded.length;
	});
	return Buffer.concat(chunks);
}

const font = weight =>
	woffToSfnt(
		readFileSync(
			require.resolve(
				`@fontsource/space-grotesk/files/space-grotesk-latin-${weight}-normal.woff`
			)
		)
	);
const fontBuffers = [font(400), font(700)];

const TEXT = "#F2F6F8";
const TEXT_SOFT = "#B4BEC4";

const escape = text =>
	text.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");

// The description in lines of at most 30 characters, broken between words.
function lines(text) {
	const result = [""];
	for (const word of text.split(" ")) {
		const last = result[result.length - 1];
		if (last && last.length + 1 + word.length > 30) result.push(word);
		else result[result.length - 1] = last ? `${last} ${word}` : word;
	}
	return result;
}

function preview(description) {
	const tagline = lines(description)
		.map(
			(line, i) =>
				`<text x="594" y="${372 + i * 48}" font-family="Space Grotesk" font-weight="400" font-size="36" fill="${TEXT_SOFT}">${escape(line)}</text>`
		)
		.join("");
	return `<svg xmlns="http://www.w3.org/2000/svg" width="1200" height="630" viewBox="0 0 1200 630">
<defs><radialGradient id="glow" cx="0.5" cy="0.5" r="0.5">
<stop offset="0" stop-color="${DATA}" stop-opacity="0.28"/><stop offset="1" stop-color="${DATA}" stop-opacity="0"/>
</radialGradient></defs>
<rect width="1200" height="630" fill="${GROUND}"/>
<circle cx="300" cy="315" r="300" fill="url(#glow)"/>
<g transform="translate(60 75) scale(0.94)">${hand({ stroke: 9, tree: true })}</g>
<text x="590" y="300" font-family="Space Grotesk" font-weight="700" font-size="112" letter-spacing="-4.5" fill="${TEXT}">Briscolab</text>
${tagline}
</svg>`;
}

for (const locale of ["it", "en"]) {
	const messages = JSON.parse(
		readFileSync(new URL(`../messages/${locale}.json`, import.meta.url), "utf8")
	);
	const png = new Resvg(preview(messages.site_description), {
		font: { fontBuffers, loadSystemFonts: false, defaultFontFamily: "Space Grotesk" },
	})
		.render()
		.asPng();
	writeFileSync(`${out}/og-${locale}.png`, png);
}
