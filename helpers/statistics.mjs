const title = (kind) =>
	({
		clothing: "Clothing",
		gnome: "Gnomes",
		keyData: "Key Data",
		largeMoneyBag: "Large money bags",
		outfit: "Special outfits",
		paint: "Paint unlocks",
		research: "Research points",
		smallMoneyBag: "Small money bags",
		unknownPickup: "Unknown pickups",
		unknownSaveIcon: "Uncataloged save icons",
		unknownWorldObject: "Unknown world objects",
		unresolvedSongSource: "Unresolved song sources",
		vehicle: "Unique vehicles"
	})[kind] ?? kind;

export const summarize = (items) => {
	const groups = new Map();

	for (const item of items) {
		const counts = groups.get(item.kind) ?? { kind: item.kind, total: 0, collected: 0, discovered: 0, missing: 0, unresolved: 0 };
		const status = item.status === "missing" && item.discovered ? "discovered" : item.status;

		counts.total++;
		counts[status]++;
		groups.set(item.kind, counts);
	}

	return [...groups.values()].sort((a, b) =>
		title(a.kind).localeCompare(title(b.kind)));
};

export const filterItems = (items, show) =>
	show === "all"
		? items
		: items.filter((item) =>
			item.status === show || (show === "missing" && item.status === "unresolved"));

export const eventsTable = (events) => {
	const headers = ["Local event", "Code", "Status"];
	const statusLabels = { collected: "Completed", unresolved: "Unresolved" };

	const rows = events.map((event) =>
		[event.name ?? event.internalName ?? event.id, event.missionName?.split(".").at(-1) ?? event.eventCode ?? event.id, statusLabels[event.status] ?? "Unresolved"]);

	const widths = headers.map((header, index) =>
		Math.max(header.length, ...rows.map((row) =>
			row[index].length)));

	const line = (row) =>
		row.map((cell, index) =>
			cell.padEnd(widths[index])).join("  ").trimEnd();

	const completed = events.filter((event) =>
		event.status === "collected").length;

	const unresolved = events.length - completed;

	return `${line(headers)}\n${widths.map((width) =>
		"-".repeat(width)).join("  ")}\n${rows.map(line).join("\n")}\nTotal: ${events.length}; Completed: ${completed}; Unresolved: ${unresolved}\n`;
};

export const statisticsTable = (summary, items = [], progression = null) => {
	const unknownKinds = new Set(["unknownPickup", "unknownSaveIcon", "unknownWorldObject", "unresolvedSongSource"]);

	const rows = summary.flatMap((group) => {
		const groupRow = [title(group.kind), group.total, group.collected, group.discovered, group.missing, group.unresolved];

		if (!unknownKinds.has(group.kind))
			return [groupRow];

		const details = items.filter((item) =>
			item.kind === group.kind).map((item) =>
			[`  ${item.internalName ?? item.source?.worldName ?? item.name ?? item.id}`, 1, Number(item.status === "collected"), Number(item.status === "missing" && item.discovered), Number(item.status === "missing" && !item.discovered), Number(item.status === "unresolved")]);

		return [groupRow, ...details];
	});

	const total = summary.reduce((result, group) =>
		({ total: result.total + group.total, collected: result.collected + group.collected, discovered: result.discovered + group.discovered, missing: result.missing + group.missing, unresolved: result.unresolved + group.unresolved }), { total: 0, collected: 0, discovered: 0, missing: 0, unresolved: 0 });

	rows.push(["Total", total.total, total.collected, total.discovered, total.missing, total.unresolved]);

	const headers = ["Collectible", "Total", "Collected", "Discovered", "Missing", "Unresolved"];

	const widths = headers.map((header, index) =>
		Math.max(header.length, ...rows.map((row) =>
			String(row[index]).length)));

	const line = (row) =>
		row.map((cell, index) =>
			index === 0 ? String(cell).padEnd(widths[index]) : String(cell).padStart(widths[index])).join("  ");

	const progressRows = progression
		? `${[
			["Money", progression.money],
			["Followers", progression.followers],
			["Base-game level", progression.baseGameLevel],
			["Unspent research points", progression.unspentResearchPoints],
			["Money earned total", progression.moneyEarnedTotal],
			["Followers gained total", progression.followersGainedTotal]
		].map(([label, value]) =>
			`${label}: ${value ?? "unknown"}`).join("\n")}\n\n`
		: "";

	return `${progressRows}${line(headers)}\n${widths.map((width) =>
		"-".repeat(width)).join("  ")}\n${rows.map(line).join("\n")}\n`;
};
