import { readFile, writeFile } from "node:fs/promises";
import { join } from "node:path";

const readJson = async (name) =>
	JSON.parse(await readFile(new URL(name, import.meta.url), "utf8"));

const entities = await readJson("../data/world-entities.json");
const sourceMap = await readJson("../data/source-map-data.json");
const overrides = await readJson("../data/catalog-overrides.json");
const [, , worldDirectory] = process.argv;

const pois = Object.entries(sourceMap.pois).map(([key, poi]) =>
	({ key, ...poi }));

const items = [];
const excludedWorldObjects = [];
const usedIds = new Set();
const usedPoiKeys = new Set();

const nearestPoi = (point, icons, maximum = 25) => {
	const [match] = pois.filter((poi) =>
		icons.includes(poi.icon) && !usedPoiKeys.has(poi.key)).map((poi) =>
		({ poi, distance: Math.hypot(poi.x - point[0], poi.y - point[1]) })).sort((a, b) =>
		a.distance - b.distance);

	if (!match || match.distance > maximum)
		throw new Error(`No map point matches ${point.join(", ")} (${icons.join(", ")})`);

	return match.poi;
};

const addItem = (item) => {
	if (usedIds.has(item.id))
		throw new Error(`Duplicate collectible ID ${item.id}`);

	usedIds.add(item.id);

	if (item.poiKey) {
		if (usedPoiKeys.has(item.poiKey))
			throw new Error(`Duplicate map point ${item.poiKey}`);

		usedPoiKeys.add(item.poiKey);
	}

	items.push(item);
};

for (const entity of entities) {
	const { id, name, gamePosition, mapPosition, sourceFile, sourceOffset } = entity;
	let kind;
	let signal = "pickup";
	let poi;

	if (/Shazam_Speakers/i.test(name) || name === "Collectibles.PlaceHolderY_75") {
		excludedWorldObjects.push({
			id,
			name,
			mapPosition,
			reason: /Shazam_Speakers/i.test(name) ? "song source" : "co-located placeholder",
			source: { type: "gameWorld", file: sourceFile, offset: sourceOffset }
		});
		continue;
	}

	if (/BrownPaperBag/i.test(name))
		kind = "smallMoneyBag";
	else if (/SportBag/i.test(name))
		kind = "largeMoneyBag";
	else if (/SprayCanSet/i.test(name)) {
		kind = "paint";
		poi = nearestPoi(mapPosition, [9]);
	} else if (/ClothesBox\.E_Egg/i.test(name)) {
		kind = "outfit";

		if (sourceFile === "wlu_data_easteregg1_progression.wlu")
			poi = nearestPoi(mapPosition, [11], 15);
	} else if (/ClothesBox/i.test(name)) {
		kind = "clothing";
		poi = nearestPoi(mapPosition, [4]);
	} else if (/garden_gnome/i.test(name)) {
		kind = "gnome";
		poi = nearestPoi(mapPosition, [11], 20);
	} else if (/BlackSuitcase|WiFiSniffer|EncryptedDrive|ctOSSecurityBreach/i.test(name)) {
		poi = nearestPoi(mapPosition, [3, 6]);
		kind = poi.icon === 3 ? "keyData" : "research";
		signal = "discovery";
	} else if (name.startsWith("SVSM_"))
		kind = "unknownPickup";
	else if (name.startsWith("Collectibles.")) {
		kind = "unknownWorldObject";
		signal = "unresolved";
	} else
		throw new Error(`Unclassified world entity ${id}: ${name}`);

	addItem({
		id,
		kind,
		name: kind === "gnome" ? "Gnome" : kind === "outfit" && sourceFile === "wlu_data_shuffler_reward.wlu" ? "Shuffler Outfit" : poi?.name ?? name,
		signal,
		gamePosition,
		mapPosition,
		...(Number.isFinite(entity.cashAmount) ? { cashAmount: entity.cashAmount } : {}),
		...(poi ? { poiKey: poi.key } : {}),
		source: { type: "gameWorld", file: sourceFile, offset: sourceOffset, worldName: name }
	});
}

for (const override of overrides) {
	if (worldDirectory) {
		const worldFile = await readFile(join(worldDirectory, override.worldFile));

		if (worldFile.indexOf(Buffer.from(override.id, "hex")) < 0)
			throw new Error(`Entity ${override.id} is absent from ${override.worldFile}`);
	}

	const poi = sourceMap.pois[override.poiKey];

	if (!poi)
		throw new Error(`Unknown map point ${override.poiKey}`);

	if ((override.kind === "research" && poi.icon !== 6) || (override.kind === "vehicle" && poi.icon !== 8))
		throw new Error(`Wrong map category for override ${override.id}`);

	addItem({
		id: override.id,
		kind: override.kind,
		name: poi.name,
		signal: override.kind === "vehicle" ? "progressionTag" : "discovery",
		mapPosition: [poi.x, poi.y],
		poiKey: override.poiKey,
		...(override.tagId ? { tagId: override.tagId } : {}),
		source: { type: "gameWorldIdAndMapPoint", file: override.worldFile, mapPoint: override.poiKey }
	});
}

for (const poi of pois.filter((item) =>
	[3, 4, 6, 8, 9].includes(item.icon)))
	if (!usedPoiKeys.has(poi.key))
		throw new Error(`Uncataloged map point ${poi.key}: ${poi.name}`);

items.sort((a, b) =>
	a.kind.localeCompare(b.kind) || a.id.localeCompare(b.id));

const catalog = {
	schemaVersion: 1,
	sources: {
		world: "Watch Dogs 2 san_francisco.fat WLU files",
		map: "Guides4Gamers Watch Dogs 2 San Francisco Bay map",
		vehicles: "Watch Dogs 2 items.lib progression tags"
	},
	items,
	excludedWorldObjects
};

await writeFile(new URL("../data/collectibles.json", import.meta.url), `${JSON.stringify(catalog, null, 2)}\n`);

const counts = items.reduce((result, item) =>
	({ ...result, [item.kind]: (result[item.kind] ?? 0) + 1 }), {});

console.log(JSON.stringify({ items: items.length, counts, excluded: excludedWorldObjects.length }));
