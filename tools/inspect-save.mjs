import { readFileSync } from "node:fs";
import { parseSave, childrenOf, uint } from "../helpers/save.mjs";
import { readProgression } from "../helpers/progression.mjs";

const args = process.argv.slice(2);
const branchIndex = args.indexOf("--branch");
const branchHash = branchIndex < 0 ? null : args[branchIndex + 1];

if (branchIndex >= 0 && !branchHash)
	throw new Error("--branch requires a node name or eight-digit hash");

const save = args.find((arg, index) =>
	!arg.startsWith("--") && (branchIndex < 0 || index !== branchIndex + 1));

if (!save)
	throw new Error("Usage: node tools/inspect-save.mjs SAVE [--branch NAME | --tree]");

const nodes = parseSave(save);
const bytes = readFileSync(save);
const treeOffset = bytes.indexOf(Buffer.from("nbCF"));

const header = {
	launcherLengthField: bytes.readUInt32LE(0),
	treeOffset,
	version: bytes.readUInt32LE(treeOffset + 4),
	headerNodeCount: bytes.readUInt32LE(treeOffset + 8),
	headerValueCount: bytes.readUInt32LE(treeOffset + 12)
};

const { names } = JSON.parse(readFileSync(new URL("../data/save-hash-names.json", import.meta.url), "utf8"));

const decodeCandidates = (value) => {
	const raw = Buffer.from(value.hex, "hex");
	const decoded = {};

	if (raw.length <= 4)
		decoded.unsignedLE = uint(value.hex);

	if (raw.length === 4)
		decoded.floatLE = raw.readFloatLE(0);

	if (raw.length === 12)
		decoded.float3LE = [raw.readFloatLE(0), raw.readFloatLE(4), raw.readFloatLE(8)];

	if (raw.length > 1 && raw.at(-1) === 0 && raw.subarray(0, -1).every((byte) =>
		byte >= 32 && byte <= 126))
		decoded.ascii = raw.toString("ascii", 0, raw.length - 1);

	return decoded;
};

const player = nodes.find((node) =>
	node.hash === "4163991b");

const playerFields = player?.values.map((value) =>
	({ name: names[value.hash] ?? null, hash: value.hash, hex: value.hex, size: value.size, candidateDecodings: decodeCandidates(value) })) ?? [];

const named = (node) =>
	({
		...node,
		name: names[node.hash] ?? null,
		values: node.values.map((value) =>
			({ ...value, name: names[value.hash] ?? null, candidateDecodings: decodeCandidates(value) }))
	});

if (args.includes("--tree") || branchHash) {
	const root = branchHash
		? nodes.find((node) =>
			node.hash === branchHash.toLowerCase() || names[node.hash] === branchHash)
		: null;

	if (branchHash && !root)
		throw new Error(`Node ${branchHash} not found`);

	const selected = root
		? nodes.filter((node) => {
			let current = node;

			while (current?.parent !== null) {
				if (current.index === root.index)
					return true;

				current = nodes[current.parent];
			}

			return current?.index === root.index;
		})
		: nodes;

	console.log(JSON.stringify({ save, header, nodes: selected.map(named) }, null, 2));
} else {
	const roots = childrenOf(nodes, 0).map((node) =>
		({ hash: node.hash, name: names[node.hash] ?? null, children: childrenOf(nodes, node.index).length, index: node.index }));

	console.log(JSON.stringify({ save, header, nodeCount: nodes.length, valueCount: nodes.reduce((total, node) =>
		total + node.values.length, 0), progression: readProgression(nodes), playerFields, rootBranches: roots }, null, 2));
}
