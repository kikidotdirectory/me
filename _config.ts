import lume from "lume/mod.ts";

import { buildCss } from "./src/scripts/buildCss.ts";

const site = lume({
	src: "./src",
	dest: "./dist",
});

site.addEventListener("beforeBuild", async () => {
	await buildCss("src/css/global.css", "src/styles.css");
});

site.addEventListener("beforeUpdate", async (event) => {
	if ([...event.files].some((f) => f.startsWith("/css/"))) {
		await buildCss("src/css/global.css", "src/styles.css");
	}
});

site.add("styles.css");

site
	.filter("inlinecss", (css) => {
		return `<style>\n${css}</style>`;
	});

export default site;
