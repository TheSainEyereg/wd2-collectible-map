import { readFile } from "node:fs/promises";
import { parseSave } from "../helpers/save.mjs";

const [, , save, ...sources] = process.argv;

if (!save || !sources.length)
	throw new Error("Usage: node tools/recover-save-hashes.mjs SAVE GAME_BINARY [...GAME_BINARY]");

const nodes = parseSave(save);

const hashes = new Set(nodes.flatMap((node) =>
	[node.hash, ...node.values.map((value) =>
		value.hash)]));

const matches = new Map();

const crc32 = (bytes) => {
	let crc = -1;

	for (const byte of bytes) {
		crc ^= byte;

		for (let bit = 0; bit < 8; bit++)
			crc = (crc >>> 1) ^ (-(crc & 1) & 0xedb88320);
	}

	return ((crc ^ -1) >>> 0).toString(16).padStart(8, "0");
};

for (const path of sources) {
	const data = await readFile(path);
	let start = -1;

	for (let index = 0; index <= data.length; index++) {
		const byte = data[index] ?? 0;

		if (byte >= 32 && byte <= 126) {
			if (start < 0)
				start = index;

			continue;
		}

		if (start < 0)
			continue;

		const length = index - start;

		if (length >= 3 && length <= 120) {
			const candidate = data.subarray(start, index);
			const hash = crc32(candidate);

			if (hashes.has(hash))
				matches.set(hash, candidate.toString("ascii"));
		}

		start = -1;
	}
}

console.log(JSON.stringify({ totalHashes: hashes.size, resolved: matches.size, names: Object.fromEntries([...matches].sort()) }, null, 2));
