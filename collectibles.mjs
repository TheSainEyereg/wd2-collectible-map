import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { dirname, resolve } from "node:path";
import { loadCatalog } from "./helpers/catalog.mjs";
import { selectEvents } from "./helpers/events.mjs";
import { eventsTable, filterItems, statisticsTable, summarize } from "./helpers/statistics.mjs";
import { renderMap, renderViewer } from "./helpers/render.mjs";
import { readSaveStatus } from "./helpers/status.mjs";

const usage = "Usage: node collectibles.mjs [--mode map|stats] [--save FILE] [--show missing|all|collected] [--collected hide|faded] [--discovered hide|faded] [--events] [--icon-size 8..128] [--catalog JSON] [--map IMAGE] [--out FILE]\n--save FILE is required unless --mode map --show all";

if (process.argv.includes("--help")) {
	console.log(usage);
	process.exit(0);
}

const options = { mode: "map", save: null, show: null, collected: "hide", discovered: null, events: false, iconSize: 44, catalog: "data/collectibles.json", map: "assets/watch-dogs-2-map.svg", out: null };
const flags = { "--mode": "mode", "--save": "save", "--show": "show", "--collected": "collected", "--discovered": "discovered", "--icon-size": "iconSize", "--catalog": "catalog", "--map": "map", "--out": "out" };

for (let index = 2; index < process.argv.length; index++) {
	if (process.argv[index] === "--events") {
		options.events = true;
		continue;
	}

	const key = flags[process.argv[index]];
	const value = process.argv[++index];

	if (!key || !value)
		throw new Error(usage);

	options[key] = key === "iconSize" ? Number(value) : value;
}

if (!["map", "stats"].includes(options.mode))
	throw new Error("Mode must be map or stats");

options.show ??= "missing";

if (!["missing", "all", "collected"].includes(options.show))
	throw new Error("Show must be missing, all, or collected");

if (!["hide", "faded"].includes(options.collected))
	throw new Error("Collected must be hide or faded");

if (options.collected !== "hide" && (options.mode !== "map" || options.show !== "missing"))
	throw new Error("--collected faded applies only to --mode map --show missing");

if (options.discovered !== null && !["hide", "faded"].includes(options.discovered))
	throw new Error("Discovered must be hide or faded");

if (options.discovered !== null && (options.mode !== "map" || options.show !== "missing"))
	throw new Error("--discovered applies only to --mode map --show missing");

if (!Number.isInteger(options.iconSize) || options.iconSize < 8 || options.iconSize > 128)
	throw new Error("Icon size must be an integer from 8 to 128 pixels");

const catalog = loadCatalog(options.catalog);
const catalogOnlyMap = options.mode === "map" && options.show === "all";

if (!catalogOnlyMap && !options.save)
	throw new Error("--save FILE is required unless --mode map --show all");

const analysis = catalogOnlyMap ? null : readSaveStatus(options.save, catalog);

const candidates = catalogOnlyMap
	? catalog.items.map((item) =>
		({ ...item, collected: null, status: "unassessed" }))
	: options.mode === "map" && options.show === "missing" && options.collected === "faded"
		? analysis.items
		: filterItems(analysis.items, options.show);

const selected = options.discovered === "hide"
	? candidates.filter((item) =>
		!item.discovered)
	: candidates;

const writeOutput = (path, content) => {
	mkdirSync(dirname(resolve(path)), { recursive: true });
	writeFileSync(path, content);
};

const events = options.events
	? selectEvents(JSON.parse(readFileSync("data/local-events.json", "utf8")).items, analysis?.finishedMissionIds ?? null, options.mode === "stats" ? "all" : options.show, options.collected)
	: [];

if (options.mode === "stats") {
	const table = `${statisticsTable(summarize(analysis.items), analysis.items, analysis.progression)}${options.events ? `\n${eventsTable(events)}` : ""}`;

	console.log(table.trimEnd());

	if (options.out)
		writeOutput(options.out, table);
} else {
	const defaultOutput = options.events && options.collected === "faded"
		? "output/missing-with-collected-and-events.svg"
		: options.events ? `output/${options.show}-with-events.svg` : options.collected === "faded" ? "output/missing-with-collected.svg" : `output/${options.show}-collectibles.svg`;

	const path = options.out ?? (options.discovered ? defaultOutput.replace(/\.svg$/, `-discovered-${options.discovered}.svg`) : defaultOutput);
	const output = path.replace(/\.html?$/i, ".svg");
	const html = output === path ? `${path.replace(/\.svg$/i, "")}.html` : path;
	const fadeCollected = options.collected === "faded";
	const svg = renderMap([...selected, ...events], options.map, options.iconSize, fadeCollected, options.discovered === "faded");

	writeOutput(output, svg);
	writeOutput(html, renderViewer(svg));
	console.log(JSON.stringify({ output: resolve(output), html: resolve(html), items: selected.length, events: events.length, show: options.show, collected: options.collected, discovered: options.discovered, iconSize: options.iconSize, warnings: analysis?.warnings.length ?? 0 }));
}
