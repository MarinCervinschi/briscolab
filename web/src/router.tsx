import { createRouter as createTanStackRouter } from "@tanstack/react-router";

import { NotFoundPage } from "@/components/not-found";
import { deLocalizeUrl, localizeUrl } from "@/paraglide/runtime";

import { routeTree } from "./routeTree.gen";

export function getRouter() {
	return createTanStackRouter({
		routeTree,
		scrollRestoration: true,
		defaultPreload: "intent",
		// Pages cross-fade into each other where the browser can. A page's first render, and a page in a tab that is
		// not on screen, have nothing to fade from: they are drawn at once, without waiting for a frame.
		defaultViewTransition: {
			types: ({ fromLocation }) =>
				fromLocation && document.visibilityState === "visible" ? [] : false,
		},
		defaultNotFoundComponent: NotFoundPage,
		// Routes are written once; the locale lives only in the URL.
		rewrite: {
			input: ({ url }) => deLocalizeUrl(url),
			output: ({ url }) => localizeUrl(url),
		},
	});
}

declare module "@tanstack/react-router" {
	interface Register {
		router: ReturnType<typeof getRouter>;
	}
}
