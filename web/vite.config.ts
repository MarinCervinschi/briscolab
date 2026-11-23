import { paraglideVitePlugin } from "@inlang/paraglide-js";
import tailwindcss from "@tailwindcss/vite";
import { tanstackStart } from "@tanstack/react-start/plugin/vite";
import viteReact from "@vitejs/plugin-react";
import { fumadocsMdx } from "fumadocs-mdx/vite";
import { readFileSync } from "node:fs";
import { defineConfig } from "vite";
import { VitePWA } from "vite-plugin-pwa";

// The engine's version, from the workspace that the WebAssembly module is built from.
const engineVersion = /\[workspace\.package\][^[]*?version = "([^"]+)"/.exec(
	readFileSync(new URL("../engine/Cargo.toml", import.meta.url), "utf8")
)![1];

export default defineConfig({
	define: { __ENGINE_VERSION__: JSON.stringify(engineVersion) },
	// The Lab reads the arena's results from lab/results, outside web/.
	server: { fs: { allow: [".."] } },
	resolve: { tsconfigPaths: true },
	// The engine's worker imports the WebAssembly module, so it is built as an ES module.
	worker: { format: "es" },
	plugins: [
		fumadocsMdx(),
		paraglideVitePlugin({
			project: "./project.inlang",
			outdir: "./src/paraglide",
			// Italian at the root, English under /en: every page exists as static HTML in both.
			strategy: ["url", "baseLocale"],
		}),
		tailwindcss(),
		tanstackStart({
			// Query strings name the same page: only paths are prerendered.
			prerender: {
				enabled: true,
				crawlLinks: true,
				filter: ({ path }) => !path.includes("?"),
			},
			pages: [
				{ path: "/" },
				{ path: "/en" },
				{ path: "/arena" },
				{ path: "/en/arena" },
				{ path: "/play" },
				{ path: "/en/play" },
				{ path: "/watch" },
				{ path: "/en/watch" },
				{ path: "/credits" },
				{ path: "/en/credits" },
				{ path: "/rules" },
				{ path: "/en/rules" },
				{ path: "/settings" },
				{ path: "/en/settings" },
				{ path: "/lab" },
				{ path: "/en/lab" },
				{ path: "/api/search" },
			],
		}),
		viteReact(),
		// Only the manifest and registerSW.js: scripts/sw.mjs writes the service worker after the build.
		VitePWA({
			injectRegister: "script-defer",
			registerType: "autoUpdate",
			manifest: {
				name: "Briscolab",
				short_name: "Briscolab",
				description: "Gioca a briscola contro i bot e guarda come ragionano.",
				lang: "it",
				// An installed app opens where a player picks a game.
				start_url: "/arena",
				display: "standalone",
				background_color: "#02070A",
				theme_color: "#02070A",
				icons: [
					{ src: "/icon-192.png", sizes: "192x192", type: "image/png" },
					{ src: "/icon-512.png", sizes: "512x512", type: "image/png" },
					{
						src: "/icon-maskable-512.png",
						sizes: "512x512",
						type: "image/png",
						purpose: "maskable",
					},
				],
			},
		}),
	],
});
