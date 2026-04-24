import lume from "lume/mod.ts";

const site = lume({
	src: "./src",
	dest: "./dist",
});

site.add([".css"])

site
	.filter("inlinecss", (css) => {
		return `<style>\n${css}</style>`;
	});

export default site;
