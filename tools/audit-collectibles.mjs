import { readdir, readFile } from "node:fs/promises";
import { join } from "node:path";
import { gameToMap } from "../helpers/coordinates.mjs";

const [, , directory, catalogPath = "data/collectibles.json"] = process.argv;

if (!directory)
	throw new Error("Usage: node tools/audit-collectibles.mjs WLU_DIRECTORY [CATALOG_JSON]");

const catalog = JSON.parse(await readFile(catalogPath, "utf8"));
const knownWorldPositions = [...catalog.items, ...(catalog.excludedWorldObjects ?? [])];
const needle = Buffer.from("Collectibles.");
const unmatched = [];
let occurrences = 0;
let matched = 0;
let maxError = 0;

for (const file of await readdir(directory)) {
	if (!file.endsWith(".wlu"))
		continue;

	const data = await readFile(join(directory, file));
	let start = -1;

	while ((start = data.indexOf(needle, start + 1)) >= 0) {
		const end = data.indexOf(0, start);

		if (end < 0 || end - start > 120 || data[end + 1] !== 1 || data[end + 3] !== 12 || end + 16 > data.length)
			continue;

		const gamePosition = [data.readFloatLE(end + 4), data.readFloatLE(end + 8), data.readFloatLE(end + 12)];

		if (!gamePosition.every(Number.isFinite))
			continue;

		const mapPosition = gameToMap(gamePosition);

		const [nearest] = knownWorldPositions.map((item) =>
			({ item, error: Math.hypot(item.mapPosition[0] - mapPosition[0], item.mapPosition[1] - mapPosition[1]) })).sort((a, b) =>
			a.error - b.error);

		occurrences++;

		if (nearest?.error <= 5) {
			matched++;
			maxError = Math.max(maxError, nearest.error);
		} else
			unmatched.push({ file, name: data.toString("ascii", start, end), mapPosition, nearestId: nearest?.item.id, error: nearest?.error });
	}
}

console.log(JSON.stringify({ occurrences, matched, maxError, unmatched }, null, 2));

if (unmatched.length)
	process.exitCode = 1;
