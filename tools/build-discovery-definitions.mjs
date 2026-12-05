import { createHash } from "node:crypto";
import { existsSync, readFileSync } from "node:fs";
import { basename, join } from "node:path";
import { childrenOf, field, parseSave } from "../helpers/save.mjs";

const directories = process.argv.slice(2);

if (!directories.length)
	throw new Error("Usage: node tools/build-discovery-definitions.mjs EXTRACTED_ARCHIVE_DIR [...] > data/discovery-definitions.json");

const decodeName = (node) =>
	Buffer.from(field(node, "9d8873f8") ?? "", "hex").toString("utf8").replace(/\0$/, "");

const sources = [];
const elements = new Map();
const settings = new Map();
const elementLibrary = "generated/databases/generic/possysdbelement.lib";
const settingsLibrary = "generated/databases/generic/discoverysettingsdb.lib";

for (const directory of directories)
	for (const library of [elementLibrary, settingsLibrary]) {
		const path = join(directory, library);

		if (!existsSync(path))
			continue;

		const nodes = parseSave(path, { expandReferences: true });

		sources.push({ archive: basename(directory), path: library, sha256: createHash("sha256").update(readFileSync(path)).digest("hex") });

		for (const node of nodes.filter((entry) =>
			entry.depth === 1)) {
			const id = field(node, "1fe8d41c");
			const name = decodeName(node);

			if (!id || !name)
				throw new Error(`Missing definition ID or name in ${path}, node ${node.index}`);

			if (library === elementLibrary) {
				const previous = elements.get(id);

				if (previous && previous !== name)
					throw new Error(`Conflicting element names for ${id}: ${previous}, ${name}`);

				elements.set(id, name);
			} else {
				const [configuration] = childrenOf(nodes, node.index);

				if (!configuration)
					throw new Error(`Missing discovery configuration in ${path}, node ${node.index}`);

				const revealed = field(configuration, "86fd6d98");
				const acquired = field(configuration, "b9f06fc5");
				const definition = { id, name, revealedElementId: revealed === "ffffffffffffffff" ? null : revealed, acquiredElementId: acquired === "ffffffffffffffff" ? null : acquired };
				const previous = settings.get(id);

				if (previous && JSON.stringify(previous) !== JSON.stringify(definition))
					throw new Error(`Conflicting discovery settings for ${id}; resolve archive precedence explicitly`);

				settings.set(id, definition);
			}
		}
	}

if (!elements.size || !settings.size)
	throw new Error("Both possysdbelement.lib and discoverysettingsdb.lib are required");

for (const definition of settings.values())
	for (const id of [definition.revealedElementId, definition.acquiredElementId])
		if (id && !elements.has(id))
			throw new Error(`Unknown position-system element ${id} in ${definition.name}`);

console.log(JSON.stringify({ schemaVersion: 1, sources, elements: Object.fromEntries([...elements].sort()), settings: [...settings.values()].sort((a, b) =>
	a.name.localeCompare(b.name)) }, null, 2));
