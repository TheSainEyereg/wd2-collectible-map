import { createHash } from "node:crypto";
import { readFileSync } from "node:fs";
import { svgPosition } from "./coordinates.mjs";
import { kindTitle } from "./statistics.mjs";

const rasterNames = {
	clothing: "clothing",
	gnome: "gnome",
	keyData: "key-data",
	paint: "paint",
	research: "research",
	vehicle: "vehicle"
};

const cashMarker = (item, size) => {
	const large = item.kind === "largeMoneyBag";

	const shape = large
		? `<path d="M-12-9v-5c0-5 24-5 24 0v5" fill="none" stroke="#fff" stroke-width="3"/><rect x="-19" y="-9" width="38" height="25" rx="5" fill="#168dc1" stroke="#fff" stroke-width="2"/>`
		: `<path d="M-13-12h26l-2 28h-22z" fill="#24a7d6" stroke="#fff" stroke-width="2"/><path d="M-8-12v-5h16v5" fill="none" stroke="#fff" stroke-width="2"/>`;

	const amount = Number.isFinite(item.cashAmount)
		? `<text x="0" y="${size / 2 + 17}" text-anchor="middle" font-size="${Math.max(14, size / 3)}" font-family="sans-serif" font-weight="bold" fill="#fff" stroke="#164159" stroke-width="3" paint-order="stroke">$${new Intl.NumberFormat("en-US").format(item.cashAmount)}</text>`
		: "";

	return `<g transform="scale(${(size / 44).toFixed(3)})">${shape}<text x="0" y="9" text-anchor="middle" font-size="22" font-family="sans-serif" font-weight="bold" fill="#fff">$</text></g>${amount}`;
};

const unknownMarker = (size) =>
	`<g transform="scale(${(size / 44).toFixed(3)})"><circle r="19" fill="#b36c23" stroke="#fff" stroke-width="3"/><text x="0" y="9" text-anchor="middle" font-size="25" font-family="sans-serif" font-weight="bold" fill="#fff">?</text></g>`;

const eventMarker = (size) =>
	`<g transform="scale(${(size / 44).toFixed(3)})"><circle r="19" fill="#ef7d23" stroke="#fff" stroke-width="3"/><path d="M-12 0Q0-12 12 0Q0 12-12 0Z" fill="none" stroke="#fff" stroke-width="3"/><circle r="4" fill="#fff"/></g>`;

const escapeXml = (value) =>
	String(value).replace(/[&<>"']/g, (character) =>
		({ "&": "&amp;", "<": "&lt;", ">": "&gt;", "\"": "&quot;", "'": "&apos;" })[character]);

const unknownLabel = (item, size, x, y, labelBoxes, name = item.internalName ?? item.source?.worldName ?? item.name ?? item.id) => {
	const fontSize = Math.max(12, Math.min(20, size * 0.3));
	const chunks = String(name).match(/.{1,38}/g) ?? [String(name)];

	const width = Math.max(...chunks.map((chunk) =>
		chunk.length)) * fontSize * 0.68 + 12;

	const height = chunks.length * fontSize * 1.15 + 8;
	let top = y + size / 2 + 2;
	let collision;

	while ((collision = labelBoxes.find((box) =>
		x - width / 2 < box.right && x + width / 2 > box.left && top < box.bottom + 5 && top + height > box.top)))
		top = collision.bottom + 5;

	labelBoxes.push({ left: x - width / 2, right: x + width / 2, top, bottom: top + height });

	const lines = chunks.map((chunk, index) =>
		`<tspan x="0" dy="${index ? (fontSize * 1.15).toFixed(1) : 0}">${escapeXml(chunk)}</tspan>`).join("");

	return `<text y="${(top + fontSize - y).toFixed(1)}" text-anchor="middle" font-size="${fontSize.toFixed(1)}" font-family="sans-serif" font-weight="bold" fill="#fff" stroke="#53320f" stroke-width="3" paint-order="stroke">${lines}</text>`;
};

export const renderMap = (items, mapPath, iconSize, fadeCollected = false, fadeDiscovered = false) => {
	const vector = /\.svg$/i.test(mapPath);
	const background = readFileSync(mapPath, vector ? "utf8" : "base64");

	const icons = Object.fromEntries([...new Set(Object.values(rasterNames))].map((name) =>
		[name, `data:image/png;base64,${readFileSync(new URL(`../assets/source-${name}-icon.png`, import.meta.url)).toString("base64")}`]));

	const labelBoxes = [];

	const markers = items.map((item) => {
		const [x, y] = vector ? svgPosition(item) : item.mapPosition;
		const opacity = (fadeCollected && item.status === "collected") || (fadeDiscovered && item.discovered) ? 0.48 : 1;
		const name = item.kind.startsWith("unknown") ? item.internalName ?? item.source?.worldName ?? item.name : item.name;
		const common = `data-id="${escapeXml(item.id)}" data-kind="${escapeXml(item.kind)}" data-category="${escapeXml(kindTitle(item.kind))}" data-name="${escapeXml(name ?? item.id)}" data-status="${escapeXml(item.status)}"${item.discovered ? " data-discovered=\"true\"" : ""} opacity="${opacity}"`;
		const raster = item.kind === "outfit" ? "clothing" : rasterNames[item.kind];
		let content;

		if (raster)
			content = `<image href="${icons[raster]}" x="${-iconSize / 2}" y="${-iconSize / 2}" width="${iconSize}" height="${iconSize}"/>`;
		else if (item.kind === "localEvent")
			content = eventMarker(iconSize);
		else if (item.kind === "smallMoneyBag" || item.kind === "largeMoneyBag")
			content = cashMarker(item, iconSize);
		else
			content = `${unknownMarker(iconSize)}${unknownLabel(item, iconSize, x, y, labelBoxes)}`;

		if (item.kind === "outfit" || item.kind === "localEvent")
			content += `${unknownLabel(item, iconSize, x, y, labelBoxes, item.name)}<title>${escapeXml(item.name)}</title>`;

		return `<g ${common} transform="translate(${x.toFixed(2)} ${y.toFixed(2)})"><g>${content}</g></g>`;
	}).join("");

	const layer = `<g id="collectible-markers" data-size="${iconSize}">${markers}</g></svg>\n`;

	if (vector) {
		const end = background.lastIndexOf("</svg>");

		if (end === -1)
			throw new Error(`Missing closing SVG tag in ${mapPath}`);

		return background.slice(0, end) + layer;
	}

	const mime = /\.png$/i.test(mapPath) ? "image/png" : "image/jpeg";

	return `<svg xmlns="http://www.w3.org/2000/svg" width="4608" height="6016" viewBox="0 0 4608 6016"><image href="data:${mime};base64,${background}" x="0" y="0" width="4608" height="6016"/>${layer}`;
};

export const renderViewer = (svg) => {
	const script = readFileSync(new URL("./viewer.js", import.meta.url), "utf8").replaceAll("\r\n", "\n");
	const split = svg.lastIndexOf("<g id=\"collectible-markers\"");
	// Native day clouds use full-map blend filters even for a small viewport.
	const background = Buffer.from(`${svg.slice(0, split)}<style>#clouds{display:none}</style></svg>`).toString("base64");
	const [root] = svg.match(/<svg\b[^>]*>/);

	return readFileSync(new URL("./viewer.html", import.meta.url), "utf8")
		.replace("<!-- background -->", background)
		.replace("<!-- hash -->", createHash("sha256").update(script).digest("base64"))
		.replace("<!-- controls -->", () =>
			script)
		.replace("<!-- map -->", () =>
			root + svg.slice(split));
};
