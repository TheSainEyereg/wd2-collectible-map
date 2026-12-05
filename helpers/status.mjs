import { childrenOf, field, parseSave, position, uint } from "./save.mjs";
import { gameToMap } from "./coordinates.mjs";
import { readProgression } from "./progression.mjs";

const researchGroup = "c656177302000080";
const pendingResearchGroup = "16568e4603000080";
const pickupGroup = "50eaea2803000080";

export const readSaveStatus = (savePath, catalog) => {
	const nodes = parseSave(savePath);

	const [discovery] = nodes.filter((node) =>
		node.hash === "47236df3").sort((a, b) =>
		childrenOf(nodes, b.index).length - childrenOf(nodes, a.index).length);

	const pickups = nodes.find((node) =>
		node.hash === "7f9499bb");

	const discoveryRecords = discovery ? childrenOf(nodes, discovery.index) : [];

	const acquiredResearchIds = new Set(discoveryRecords.filter((node) =>
		field(node, "c766e17e") === researchGroup && field(node, "39770f29") === "04").map((node) =>
		field(node, "b78bec5b")));

	const pickupIds = new Set(pickups
		? childrenOf(nodes, pickups.index).map((node) =>
			field(node, "384f3bf6"))
		: []);

	const progressionTags = new Set(nodes.filter((node) =>
		node.hash === "3fc3d093").map((node) =>
		field(node, "3fc3d093")));

	const items = catalog.items.map((item) => {
		let collected;

		if (item.signal === "discovery")
			collected = acquiredResearchIds.has(item.id);
		else if (item.signal === "pickup")
			collected = pickupIds.has(item.id);
		else if (item.signal === "progressionTag")
			collected = progressionTags.has(item.tagId);
		else
			collected = null;

		const unknown = item.kind === "unknownPickup" || item.kind === "unknownWorldObject" || item.kind === "unresolvedSongSource";

		return {
			...item,
			...(unknown ? { internalName: item.source?.worldName ?? item.name ?? item.id } : {}),
			collected,
			status: collected === null ? "unresolved" : collected ? "collected" : "missing"
		};
	});

	const knownIds = new Set(catalog.items.map((item) =>
		item.id));

	const unknownSaveIcons = discoveryRecords.filter((node) => {
		const id = field(node, "b78bec5b");

		return !knownIds.has(id) && [researchGroup, pendingResearchGroup, pickupGroup].includes(field(node, "c766e17e"));
	}).map((node) => {
		const id = field(node, "b78bec5b");
		const group = field(node, "c766e17e");
		const collected = group === pickupGroup ? pickupIds.has(id) : acquiredResearchIds.has(id);

		return {
			id,
			kind: "unknownSaveIcon",
			name: "Uncataloged save icon",
			internalName: id,
			signal: [researchGroup, pendingResearchGroup].includes(group) ? "discovery" : "pickup",
			mapPosition: gameToMap(position(field(node, "b894a04c"))),
			collected,
			status: collected ? "collected" : "missing",
			source: { type: "targetSave" }
		};
	});

	items.push(...unknownSaveIcons);

	const componentList = nodes.find((node) =>
		node.hash === "0d87887b");

	const components = componentList
		? childrenOf(nodes, componentList.index).map((wrapper) => {
			const [component] = childrenOf(nodes, wrapper.index);

			return { id: field(component, "369703a4"), count: uint(field(component, "010653f2")) };
		})
		: [];

	const researchComponentCount = components.find((component) =>
		component.id === "3c014ead02000080")?.count ?? null;

	const keyDataComponentCount = components.filter((component) =>
		component.id !== "3c014ead02000080" && component.count > 0).length;

	const keyDataIconCount = items.filter((item) =>
		item.kind === "keyData" && item.collected).length;

	const warnings = [];

	const finishedMissions = nodes.find((node) =>
		node.hash === "3890c4a5");

	const finishedMissionIds = finishedMissions
		? new Set(childrenOf(nodes, finishedMissions.index).map((node) =>
			field(node, "5fdacba0")))
		: null;

	if (keyDataComponentCount !== keyDataIconCount)
		warnings.push(`Key Data component count ${keyDataComponentCount} differs from mapped save icon count ${keyDataIconCount}`);

	if (unknownSaveIcons.length)
		warnings.push(`${unknownSaveIcons.length} save icons are absent from the local catalog`);

	return { items, warnings, progression: readProgression(nodes), finishedMissionIds, saveEvidence: { researchComponentCount, keyDataComponentCount, discoveryIcons: discoveryRecords.length, pickupIds: pickupIds.size } };
};
