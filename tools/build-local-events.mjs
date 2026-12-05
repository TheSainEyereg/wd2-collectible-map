import { readFile, writeFile } from "node:fs/promises";
import { linkEventMissions } from "../helpers/events.mjs";

const [, , input, missionList, output = "data/local-events.json"] = process.argv;

if (!input || !missionList)
	throw new Error("Usage: node tools/build-local-events.mjs ALL_ENTITIES_JSON MISSION_LIST_LIB [OUTPUT_JSON]");

const entities = JSON.parse(await readFile(input, "utf8"));

const eventNames = {
	IOP01: "Dance Fail",
	IOP05: "Garage Suicide",
	IOP08: "Exercise Fail",
	IOP09A: "ATM Hack A",
	IOP09B: "ATM Hack B",
	IOP09C: "ATM Hack C",
	IOP09D: "ATM Hack D",
	IOP09E: "ATM Hack E",
	IOP09F: "ATM Hack F",
	IOP09G: "ATM Hack G",
	IOP12: "Swat the Swatter",
	IOP20: "Child's Play",
	wlu_data_l04m020_iop_activation: "Whistleblower",
	wlu_data_l13m030_iop_activation: "Zodiac Killer",
	wlu_data_l26m030_iop_activation: "Shadow",
	wlu_data_l36m020_activation_iop: "High Price to Pay"
};

const anchors = entities.filter((entity) =>
	/iop.*activation|activation.*iop/i.test(entity.sourceFile) && /StoryIcon/i.test(entity.name)).map((entity) => {
	const code = entity.sourceFile.match(/iop\d+[a-z]?/i)?.[0].toUpperCase() ?? entity.sourceFile.replace(/\.wlu$/, "");

	return {
		id: entity.id,
		kind: "localEvent",
		status: "unassessed",
		name: eventNames[code] ?? entity.name,
		internalName: entity.name,
		eventCode: code,
		mapPosition: entity.mapPosition,
		source: { type: "gameWorld", file: entity.sourceFile, offset: entity.sourceOffset }
	};
}).sort((a, b) =>
	a.eventCode.localeCompare(b.eventCode) || a.id.localeCompare(b.id));

const events = linkEventMissions(anchors, missionList);

await writeFile(output, `${JSON.stringify({ schemaVersion: 1, items: events }, null, 2)}\n`);
console.log(JSON.stringify({ output, events: events.length }));
