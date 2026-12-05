import { spawn } from "node:child_process";
import { mkdir, readFile, rename, rm, writeFile } from "node:fs/promises";

const width = 4608;
const height = 6016;
const tileSize = 512;
const columns = Math.ceil(width / tileSize);
const rows = Math.ceil(height / tileSize);
const tileDirectory = new URL("../cache/map-tiles/", import.meta.url);
const assetDirectory = new URL("../assets/", import.meta.url);
const output = new URL("../assets/map-clean.jpg", import.meta.url);
const source = "https://guides4gamers.com/sites/3/maps/3-3/slices/1";

const icons = [
	{ file: "source-research-icon.png", source: "icon-6-1.png" },
	{ file: "source-key-data-icon.png", source: "icon-3-1.png" },
	{ file: "source-vehicle-icon.png", source: "icon-8-2.png" },
	{ file: "source-clothing-icon.png", source: "icon-4-2.png" },
	{ file: "source-paint-icon.png", source: "icon-9-1.png" },
	{ file: "source-gnome-icon.png", source: "icon-11-1.png" }
];

const tiles = Array.from({ length: columns * rows }, (_, index) => {
	const x = index % columns;
	const y = Math.floor(index / columns);

	return { x, y, file: new URL(`${x}x${y}.jpg`, tileDirectory) };
});

await mkdir(tileDirectory, { recursive: true });
await mkdir(assetDirectory, { recursive: true });

for (const icon of icons) {
	const response = await fetch(`https://guides4gamers.com/sites/3/icons/${icon.source}`);

	if (!response.ok)
		throw new Error(`${icon.source}: HTTP ${response.status}`);

	await writeFile(new URL(icon.file, assetDirectory), Buffer.from(await response.arrayBuffer()));
}

const mapDataResponse = await fetch("https://guides4gamers.com/json/map.2.0.php?id=3");

if (!mapDataResponse.ok)
	throw new Error(`Map data: HTTP ${mapDataResponse.status}`);

await writeFile(new URL("../data/source-map-data.json", import.meta.url), Buffer.from(await mapDataResponse.arrayBuffer()));

for (let index = 0; index < tiles.length; index += 8)
	await Promise.all(tiles.slice(index, index + 8).map(async (tile) => {
		try {
			const existing = await readFile(tile.file);

			if (existing[0] === 0xff && existing[1] === 0xd8)
				return;
		} catch {
			// A missing tile is downloaded below.
		}

		const response = await fetch(`${source}/${tile.x}x${tile.y}.jpg`);

		if (!response.ok)
			throw new Error(`Tile ${tile.x}x${tile.y}: HTTP ${response.status}`);

		const data = Buffer.from(await response.arrayBuffer());

		if (data[0] !== 0xff || data[1] !== 0xd8)
			throw new Error(`Tile ${tile.x}x${tile.y} is not JPEG`);

		await writeFile(tile.file, data);
	}));

const run = async (command) => {
	const process = spawn("magick", command, { stdio: "inherit" });

	const code = await new Promise((resolve) =>
		process.on("exit", resolve));

	if (code !== 0)
		throw new Error(`ImageMagick exited with code ${code}`);
};

const trimmed = new URL("map-clean-trimmed.jpg", assetDirectory);

await run(["montage", ...tiles.map((tile) =>
	tile.file.pathname), "-tile", `${columns}x${rows}`, "-geometry", `${tileSize}x${tileSize}+0+0`, "-gravity", "northwest", "-quality", "95", output.pathname]);
await run([output.pathname, "-crop", `${width}x${height}+0+0`, "+repage", trimmed.pathname]);
await rename(trimmed, output);
await rm(tileDirectory, { recursive: true });

console.log(`Created ${output.pathname}`);
