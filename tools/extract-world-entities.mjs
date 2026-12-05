import { readdir, readFile, writeFile } from "node:fs/promises";
import { join } from "node:path";
import { gameToMap } from "../helpers/coordinates.mjs";

const [, , directory] = process.argv;
const output = process.argv[3] ?? "data/world-entities.json";
const all = process.argv.includes("--all");

if (!directory)
	throw new Error("Usage: node tools/extract-world-entities.mjs WLU_DIRECTORY [OUTPUT_JSON]");

const relevantName = /Collectibles\.|BrownPaperBag|SportBag|SprayCanSet|ClothesBox|BlackSuitcase|WiFiSniffer|EncryptedDrive|ctOSSecurityBreach|SVSM_|Shazam_Speakers/i;
const records = new Map();
const marker = Buffer.from([0, 1]);

for (const file of await readdir(directory)) {
	if (!file.endsWith(".wlu"))
		continue;

	const data = await readFile(join(directory, file));
	let end = -1;

	// WLU entity records contain an eight-byte ID, a length-prefixed name, 00 01 ?? 0c, and three float coordinates.
	while ((end = data.indexOf(marker, end + 1)) >= 0) {
		if (end + 16 >= data.length || data[end + 3] !== 12)
			continue;

		const gamePosition = [data.readFloatLE(end + 4), data.readFloatLE(end + 8), data.readFloatLE(end + 12)];

		if (!gamePosition.every(Number.isFinite) || Math.abs(gamePosition[2]) > 500)
			continue;

		const mapPosition = gameToMap(gamePosition);

		if (mapPosition[0] < 0 || mapPosition[0] > 4608 || mapPosition[1] < 0 || mapPosition[1] > 6016)
			continue;

		for (let length = 1; length <= 120 && end - length >= 9; length++) {
			const start = end - length;

			if (data[start - 1] !== length + 1 || data[start - 2] !== 0x80)
				continue;

			const name = data.toString("ascii", start, end);

			if (!/^[\x20-\x7e]+$/.test(name) || (!all && !relevantName.test(name)))
				continue;

			const id = data.subarray(start - 9, start - 1).toString("hex");
			const existing = records.get(id);

			if (existing && Math.hypot(existing.mapPosition[0] - mapPosition[0], existing.mapPosition[1] - mapPosition[1]) > 20)
				throw new Error(`Conflicting positions for entity ${id}`);

			records.set(id, { id, name, gamePosition, mapPosition, sourceFile: file, sourceOffset: start - 9 });
			break;
		}
	}
}

const sorted = [...records.values()].sort((a, b) =>
	a.id.localeCompare(b.id));

await writeFile(output, `${JSON.stringify(sorted, null, 2)}\n`);
console.log(JSON.stringify({ output, entities: sorted.length }));
