import { readFile, readdir, writeFile } from "node:fs/promises";
import { join } from "node:path";
import { childrenOf, field, parseSave, position } from "../helpers/save.mjs";
import { gameToMap } from "../helpers/coordinates.mjs";

const [, , save, worldDirectory, itemsFile, output = "data/catalog-overrides.json"] = process.argv;

if (!save || !worldDirectory || !itemsFile)
	throw new Error("Usage: node tools/build-catalog-overrides.mjs REFERENCE_SAVE WLU_DIRECTORY ITEMS_LIB [OUTPUT_JSON]");

const sourceMap = JSON.parse(await readFile(new URL("../data/source-map-data.json", import.meta.url), "utf8"));
const worldEntities = JSON.parse(await readFile(new URL("../data/world-entities.json", import.meta.url), "utf8"));

const pois = Object.entries(sourceMap.pois).map(([key, poi]) =>
	({ key, ...poi }));

const discoveryRecords = (nodes) => {
	const [branch] = nodes.filter((node) =>
		node.hash === "47236df3").sort((left, right) =>
		childrenOf(nodes, right.index).length - childrenOf(nodes, left.index).length);

	return branch ? childrenOf(nodes, branch.index) : [];
};

const nodes = parseSave(save);

const discoveries = discoveryRecords(nodes).map((node) => {
	const id = field(node, "b78bec5b");
	const group = field(node, "c766e17e");
	const coordinates = field(node, "b894a04c");

	return id && group && coordinates ? { id, group, mapPosition: gameToMap(position(coordinates)) } : null;
}).filter(Boolean);

const researchPois = pois.filter((poi) =>
	[3, 6].includes(poi.icon));

const covered = new Set();

for (const entity of worldEntities.filter((item) =>
	/BlackSuitcase|WiFiSniffer|EncryptedDrive|ctOSSecurityBreach/i.test(item.name))) {
	const [nearest] = researchPois.map((poi) =>
		({ poi, distance: Math.hypot(poi.x - entity.mapPosition[0], poi.y - entity.mapPosition[1]) })).sort((left, right) =>
		left.distance - right.distance);

	if (nearest?.distance < 25)
		covered.add(nearest.poi.key);
}

const missingResearch = researchPois.filter((poi) =>
	!covered.has(poi.key));

const vehiclePois = pois.filter((poi) =>
	poi.icon === 8);

if (missingResearch.length !== 8 || vehiclePois.length !== 7)
	throw new Error(`Unexpected map coverage: ${missingResearch.length} research and ${vehiclePois.length} vehicle points`);

const itemNodes = parseSave(itemsFile);

const vehicleItems = itemNodes.filter((node) =>
	node.depth === 1).map((node) => {
	const rawName = field(node, "9d8873f8");
	const name = rawName ? Buffer.from(rawName, "hex").toString("utf8").replace(/\0.*/, "") : "";

	if (!name.startsWith("Collectibles.Collectibles.UniqueVehicle."))
		return null;

	const tagId = field(childrenOf(itemNodes, node.index)[0], "8b3710c0");

	return { name: name.split(".").at(-1), tagId };
}).filter(Boolean);

// External vehicle categories and internal item names use different vocabularies.
const vehicleTypeByCategory = {
	"Heavy Vehicle": "Ambulance_01",
	"Sports Car": "Agile_04",
	"Standard Vehicle": "Minivan_02",
	"Performance Car": "Speed_08",
	"Motorcycle": "Bike_05",
	"Muscle Car": "Retro_05",
	"Off-road": "Offroad_06"
};

const findDiscovery = (poi, group) => {
	const matches = discoveries.filter((record) =>
		record.group === group).map((record) =>
		({ ...record, distance: Math.hypot(poi.x - record.mapPosition[0], poi.y - record.mapPosition[1]) })).sort((left, right) =>
		left.distance - right.distance);

	if (!matches.length || matches[0].distance > 12 || matches[1]?.distance <= 12)
		throw new Error(`No unique save icon within 12 pixels of map point ${poi.key}`);

	return matches[0];
};

const records = [
	...missingResearch.map((poi) =>
		({ poi, kind: "research", discovery: findDiscovery(poi, "c656177302000080") })),
	...vehiclePois.map((poi) =>
		({ poi, kind: "vehicle", discovery: findDiscovery(poi, "50eaea2803000080") }))
];

if (new Set(records.map((record) =>
	record.discovery.id)).size !== records.length)
	throw new Error("A save icon matched more than one map point");

const files = (await readdir(worldDirectory)).filter((file) =>
	file.endsWith(".wlu"));

const matches = new Map(records.map((record) =>
	[record.discovery.id, []]));

for (const file of files) {
	const bytes = await readFile(join(worldDirectory, file));

	for (const [id, found] of matches)
		if (bytes.indexOf(Buffer.from(id, "hex")) >= 0)
			found.push(file);
}

for (const record of records) {
	const found = matches.get(record.discovery.id);

	if (found.length !== 1)
		throw new Error(`Expected one WLU file for ${record.discovery.id}, found ${found.length}: ${found.join(", ")}`);

	record.worldFile = found[0];
}

const overrides = records.map(({ poi, kind, discovery, worldFile }) => {
	const result = { id: discovery.id, kind, poiKey: poi.key, worldFile };

	if (kind === "vehicle") {
		const category = poi.description.match(/Category:\s*<strong>([^<]+)<\/strong>/)?.[1];
		const type = vehicleTypeByCategory[category];

		const [item] = vehicleItems.filter((candidate) =>
			candidate.name === type);

		if (!item?.tagId)
			throw new Error(`No vehicle progression tag for map point ${poi.key}`);

		result.tagId = item.tagId;
	}

	return result;
});

await writeFile(output, `[\n${overrides.map((override) =>
	`  { ${Object.entries(override).map(([key, value]) =>
		`"${key}": ${JSON.stringify(value)}`).join(", ")} }`).join(",\n")}\n]\n`);
console.log(JSON.stringify({ output, entries: overrides.length }));
