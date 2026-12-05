import { readFileSync } from "node:fs";

export const loadCatalog = (path = "data/collectibles.json") => {
	const catalog = JSON.parse(readFileSync(path, "utf8"));

	if (catalog.schemaVersion !== 1 || !Array.isArray(catalog.items))
		throw new Error("Unsupported collectible catalog");

	const ids = new Set();

	for (const item of catalog.items) {
		if (ids.has(item.id))
			throw new Error(`Duplicate collectible ID ${item.id}`);

		ids.add(item.id);

		if (!Array.isArray(item.mapPosition) || item.mapPosition.length !== 2 || !item.mapPosition.every(Number.isFinite))
			throw new Error(`Invalid map position for ${item.id}`);

		if (item.signal === "progressionTag" && !item.tagId)
			throw new Error(`Vehicle ${item.id} lacks a progression tag`);
	}

	return catalog;
};
