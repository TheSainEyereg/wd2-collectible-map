const find = (selector) =>
	document.querySelector(selector);

const map = find("#map");
const svg = find("#map > svg");
const markers = find("#collectible-markers");
const tip = find("aside");
const source = find("#map img");
const overview = find("#overview");
const detail = find("#detail");
const { x: originX, y: originY, width, height } = svg.viewBox.baseVal;

const fitScale = () =>
	Math.min(innerWidth / width, innerHeight / height);

let scale = fitScale();
let x = (innerWidth - width * scale) / 2;
let y = (innerHeight - height * scale) / 2;
let frame;
let idle;
let snapshot;

// Keep a bounded overview under a sharper viewport-sized patch at high zoom.
const refine = () => {
	if (!overview.width || scale * devicePixelRatio <= overview.width / width) {
		snapshot = null;
		detail.hidden = true;

		return;
	}

	const density = Math.min(2, devicePixelRatio);

	detail.width = innerWidth * density;
	detail.height = innerHeight * density;

	detail.getContext("2d").drawImage(source, x * density, y * density, width * scale * density, height * scale * density);
	snapshot = { x, y, scale, density };
	detail.style.transform = `scale(${1 / density})`;
	detail.hidden = false;
};

source.decode().then(() => {
	overview.height = 4096;
	overview.width = Math.round(overview.height * width / height);
	overview.getContext("2d").drawImage(source, 0, 0, overview.width, overview.height);
	overview.style.width = `${width}px`;
	overview.style.height = `${height}px`;
	refine();
	find("#loading").remove();
}).catch(() => {
	find("#loading").textContent = "Could not load the map background.";
});

const clamp = (value, min, max) =>
	Math.max(min, Math.min(max, value));

const constrain = (offset, extent, viewport) =>
	clamp(offset, Math.min(viewport - extent, (viewport - extent) / 2), Math.max(0, (viewport - extent) / 2));

const draw = () => {
	frame = null;
	// Zoom inside the SVG so Chrome paints markers at screen resolution.
	svg.setAttribute("viewBox", `${originX - x / scale} ${originY - y / scale} ${innerWidth / scale} ${innerHeight / scale}`);
	overview.style.transform = `translate(${x}px, ${y}px) scale(${scale})`;

	if (snapshot) {
		const ratio = scale / snapshot.scale;

		detail.style.transform = `translate(${x - snapshot.x * ratio}px, ${y - snapshot.y * ratio}px) scale(${ratio / snapshot.density})`;
	}

	const size = markers.dataset.size * scale;
	const displaySize = clamp(size, 13, 46);

	markers.style.setProperty("--size", displaySize / size);
	// The bundled PNGs are 28 × 28; only vector symbols can grow further.
	markers.style.setProperty("--icon-scale", Math.min(1, 28 / displaySize));
	find("#minus").disabled = scale <= fitScale();
	find("#plus").disabled = scale >= 6;
};

// Keep the same world point under the cursor or moving pinch midpoint.
const move = (factor, cx = innerWidth / 2, cy = innerHeight / 2, dx = 0, dy = 0) => {
	const next = clamp(scale * factor, fitScale(), 6);

	x = constrain(cx + dx - (cx - x) * next / scale, width * next, innerWidth);
	y = constrain(cy + dy - (cy - y) * next / scale, height * next, innerHeight);
	scale = next;
	tip.hidden = true;
	clearTimeout(idle);
	idle = setTimeout(refine, 250);
	frame ??= requestAnimationFrame(draw);
};

find("#plus").onclick = () =>
	move(2);
find("#minus").onclick = () =>
	move(0.5);
find("#fit").onclick = () =>
	move(0);

const theme = find("#theme");
const systemTheme = matchMedia("(prefers-color-scheme: dark)");

const setTheme = (dark) => {
	document.documentElement.className = dark ? "dark" : "light";
	theme.setAttribute("aria-pressed", String(dark));
};

setTheme(systemTheme.matches);
systemTheme.onchange = () =>
	setTheme(systemTheme.matches);
theme.onclick = () => {
	systemTheme.onchange = null;
	setTheme(!document.documentElement.classList.contains("dark"));
};

const fullscreen = find("#fullscreen");

fullscreen.hidden = !document.fullscreenEnabled;
fullscreen.onclick = () =>
	document.fullscreenElement ? document.exitFullscreen() : document.documentElement.requestFullscreen();

let viewport = [innerWidth, innerHeight];

window.onresize = () => {
	const [w, h] = viewport;
	const fitted = scale === Math.min(w / width, h / height);

	move(fitted ? 0 : 1, w / 2, h / 2, (innerWidth - w) / 2, (innerHeight - h) / 2);
	viewport = [innerWidth, innerHeight];
};
window.onkeydown = (event) => {
	if (event.ctrlKey || event.metaKey || event.altKey)
		return;

	const offsets = { ArrowLeft: [100, 0], ArrowRight: [-100, 0], ArrowUp: [0, 100], ArrowDown: [0, -100] };
	const actions = { "+": "#plus", "=": "#plus", "-": "#minus", "Home": "#fit" };

	if (event.key === "Escape") {
		tip.hidden = true;
		find("details").open = false;
	} else if (Object.hasOwn(actions, event.key))
		find(actions[event.key]).click();
	else if (Object.hasOwn(offsets, event.key))
		move(1, innerWidth / 2, innerHeight / 2, ...offsets[event.key]);
	else
		return;

	event.preventDefault();
};

map.onwheel = (event) => {
	event.preventDefault();
	move(2 ** (-event.deltaY * (event.deltaMode ? 16 : 1) / 300), event.clientX, event.clientY);
};
map.ondblclick = (event) =>
	move(2, event.clientX, event.clientY);

const showTip = (event, marker) => {
	tip.hidden = !marker;

	if (!marker)
		return;

	const { category, name, status, discovered } = marker.dataset;

	find("aside strong").textContent = name;
	find("aside small").textContent = status === "unassessed" ? category : `${category} · ${discovered ? "discovered" : status}`;
	tip.style.left = `${Math.min(innerWidth - tip.offsetWidth - 8, event.clientX + 14)}px`;
	tip.style.top = `${Math.max(8, event.clientY - tip.offsetHeight - 14)}px`;
};

const pointers = new Map();

const gesture = () => {
	const [a, b = a] = pointers.values();

	return {
		cx: (a.clientX + b.clientX) / 2,
		cy: (a.clientY + b.clientY) / 2,
		distance: Math.max(1, Math.hypot(a.clientX - b.clientX, a.clientY - b.clientY))
	};
};

let tap;

map.onpointerdown = (event) => {
	if (event.button !== 0)
		return;

	map.setPointerCapture(event.pointerId);
	pointers.set(event.pointerId, event);
	tap = pointers.size === 1 ? event : null;
	tip.hidden = true;
	find("details").open = false;
};
map.onpointermove = (event) => {
	if (!pointers.has(event.pointerId)) {
		if (!pointers.size && event.pointerType === "mouse")
			showTip(event, event.target.closest("[data-kind]"));

		return;
	}

	const before = gesture();

	pointers.set(event.pointerId, event);

	const after = gesture();

	if (tap && Math.hypot(event.clientX - tap.clientX, event.clientY - tap.clientY) > 5)
		tap = null;

	move(after.distance / before.distance, before.cx, before.cy, after.cx - before.cx, after.cy - before.cy);
};
map.onpointerup = (event) => {
	pointers.delete(event.pointerId);
	showTip(event, tap?.target.closest("[data-kind]"));
	tap = null;
};
map.onlostpointercapture = (event) =>
	pointers.delete(event.pointerId);
map.onpointerleave = (event) => {
	if (event.pointerType === "mouse")
		tip.hidden = true;
};

const checkbox = (label, count) => {
	const row = document.createElement("label");
	const input = document.createElement("input");
	const total = document.createElement("small");

	input.type = "checkbox";
	input.checked = true;
	total.textContent = count;
	row.append(input, label, total);
	find("#layers").append(row);

	return input;
};

const all = checkbox("All categories", markers.childElementCount);

const groups = Map.groupBy(markers.children, (marker) =>
	marker.dataset.category);

const filters = [...groups.keys()].sort().map((category) =>
	({ input: checkbox(category, groups.get(category).length), items: groups.get(category) }));

find("#layers").onchange = (event) => {
	let count = 0;

	for (const { input, items } of filters) {
		if (event.target === all)
			input.checked = all.checked;

		for (const item of items)
			item.style.display = input.checked ? "" : "none";

		if (input.checked)
			count += items.length;
	}

	all.checked = count === markers.childElementCount;
	all.indeterminate = count > 0 && !all.checked;
	find("#count").textContent = count;
	tip.hidden = true;
};
find("#count").textContent = markers.childElementCount;
draw();
