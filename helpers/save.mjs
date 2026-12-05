import { readFileSync } from "node:fs";

export const parseSave = (path, { expandReferences = false } = {}) => {
	const data = readFileSync(path);
	const start = data.indexOf(Buffer.from("nbCF"));

	if (start < 0 || start >= 0x300)
		throw new Error("nbCF tree not found");

	let position = start + 16;
	const nodes = [];
	const payloads = new Map();
	const originals = [];

	const readU32 = () => {
		const value = data.readUInt32LE(position);

		position += 4;

		return value;
	};

	const readCount = () => {
		const prefix = data[position++];

		if (prefix < 0xfe)
			return { value: prefix, reference: false };

		return { value: readU32(), reference: prefix === 0xfe };
	};

	const cloneNode = (source, parent, depth) => {
		if (depth > 64)
			throw new Error("Tree depth exceeded");

		const children = nodes.filter((node) =>
			node.parent === source.index);

		const copy = { ...source, index: nodes.length, parent, depth };

		nodes.push(copy);

		for (const child of children)
			cloneNode(child, copy.index, depth + 1);
	};

	const readNode = (parent = null, depth = 0) => {
		if (depth > 64)
			throw new Error("Tree depth exceeded");

		const children = readCount();

		if (children.reference) {
			if (expandReferences) {
				const source = originals[children.value];

				if (!source)
					throw new Error(`Unresolved node reference ${children.value}`);

				cloneNode(source, parent, depth);
			}

			return;
		}

		const hash = readU32().toString(16).padStart(8, "0");
		const valueCount = readCount().value;
		const node = { index: nodes.length, parent, depth, hash, values: [] };

		nodes.push(node);
		originals.push(node);

		for (let index = 0; index < valueCount; index++) {
			const key = readU32().toString(16).padStart(8, "0");
			const countPosition = position;
			const count = readCount();
			let raw;

			if (count.reference) {
				raw = payloads.get(countPosition - count.value);

				if (!raw)
					throw new Error(`Unresolved value reference at ${countPosition}`);
			} else {
				raw = data.subarray(position, position + count.value);
				payloads.set(countPosition, raw);
				position += count.value;
			}

			node.values.push({ hash: key, hex: raw.toString("hex"), size: raw.length });
		}

		for (let index = 0; index < children.value; index++)
			readNode(node.index, depth + 1);
	};

	readNode();

	if (position !== data.length)
		throw new Error(`Tree ended at ${position}, file ends at ${data.length}`);

	return nodes;
};

export const childrenOf = (nodes, index) =>
	nodes.filter((node) =>
		node.parent === index);
export const field = (node, hash) =>
	node.values.find((value) =>
		value.hash === hash)?.hex;
export const uint = (hex) =>
	hex ? Number.parseInt(Buffer.from(hex, "hex").reverse().toString("hex"), 16) : 0;
export const position = (hex) => {
	const raw = Buffer.from(hex, "hex");

	return [raw.readFloatLE(0), raw.readFloatLE(4), raw.readFloatLE(8)];
};
