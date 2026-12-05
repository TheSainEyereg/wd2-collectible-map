import { field, parseSave } from "./save.mjs";

const decodeName = (hex) =>
	Buffer.from(hex ?? "", "hex").toString("utf8").replace(/\0$/, "");

export const linkEventMissions = (events, missionListPath) => {
	const nodes = parseSave(missionListPath);

	const missions = nodes.filter((node) =>
		node.depth === 1 && field(node, "b9295cc7") && field(node, "9d8873f8")).map((node) =>
		({ index: node.index, id: field(node, "b9295cc7"), name: decodeName(field(node, "9d8873f8")) }));

	const rootsByAnchor = new Map();
	const activationsByRoot = new Map();

	for (const node of nodes) {
		if (node.depth < 2)
			continue;

		let root = node;

		while (root.depth > 1)
			root = nodes[root.parent];

		const activation = field(node, "11804ad3");

		if (activation) {
			const names = activationsByRoot.get(root.index) ?? new Set();

			names.add(decodeName(activation).toLowerCase());
			activationsByRoot.set(root.index, names);
		}

		for (const value of node.values)
			if (value.hex.length === 16) {
				const roots = rootsByAnchor.get(value.hex) ?? new Set();

				roots.add(root.index);
				rootsByAnchor.set(value.hex, roots);
			}
	}

	return events.map((event) => {
		const code = event.eventCode.match(/IOP\d+[A-Z]?/i)?.[0]
			?? event.eventCode.match(/L\d{2}M\d{3}/i)?.[0];

		if (!code)
			throw new Error(`Cannot identify event code for ${event.id}`);

		const candidates = missions.filter((mission) =>
			mission.name.toUpperCase().match(new RegExp(`\\.${code.toUpperCase()}(?:_|$)`)));

		const anchorRoots = rootsByAnchor.get(event.id) ?? new Set();

		const direct = candidates.filter((mission) =>
			anchorRoots.has(mission.index));

		const activationName = event.source.file.replace(/^wlu_data_|\.wlu$/g, "").toLowerCase();

		const activationMatches = candidates.filter((mission) =>
			activationsByRoot.get(mission.index)?.has(activationName));

		const resolved = direct.length === 1 ? direct[0] : activationMatches.length === 1 ? activationMatches[0] : null;

		if (!resolved)
			throw new Error(`Expected one mission for ${event.id} (${code}); found ${candidates.length}`);

		return { ...event, missionId: resolved.id, missionName: resolved.name, missionLink: direct.length === 1 ? "anchorId" : "activationName" };
	});
};

export const selectEvents = (events, finishedMissionIds, show, collected) =>
	events.map((event) =>
		({ ...event, status: finishedMissionIds === null || !event.missionId ? "unassessed" : finishedMissionIds.has(event.missionId) ? "collected" : "unresolved" }))
		.filter((event) =>
			show === "all" || (show === "collected" ? event.status === "collected" : collected === "faded" || event.status !== "collected"));
