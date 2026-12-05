import { field, uint } from "./save.mjs";

// Thresholds are decoded from common.fat/generated/databases/generic/playerprogressionsystem_232d1c9e.obj.
const milestones = [0, 2_000, 42_000, 102_000, 182_000, 282_000, 402_000, 542_000, 702_000, 882_000, 1_082_000, 1_302_000, 1_542_000, 1_802_000, 2_082_000, 2_382_000, 2_702_000, 3_042_000, 3_402_000, 3_782_000, 4_182_000, 4_602_000, 5_130_000, 5_774_000];

const readNumber = (node, hash) => {
	const hex = field(node, hash);

	return hex === undefined ? null : uint(hex);
};

export const readProgression = (nodes) => {
	const player = nodes.find((node) =>
		node.hash === "4163991b");

	if (!player)
		return null;

	const followers = readNumber(player, "06f97f04");

	return {
		money: readNumber(player, "761e3ce0"),
		followers,
		baseGameLevel: followers === null
			? null
			: milestones.findLastIndex((threshold) =>
				followers >= threshold),
		unspentResearchPoints: readNumber(player, "235d3359"),
		moneyEarnedTotal: readNumber(player, "1a7edcd6"),
		followersGainedTotal: readNumber(player, "5ba24e0d")
	};
};
