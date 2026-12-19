const originX = 2160.774011962463;
const originY = 3012.4351845857145;
const a = -0.7484970220844744;
const b = 0.00025844336474571954;
const c = -0.000018751425389762488;
const d = 0.7484665344343896;
const determinant = a * d - b * c;

export const gameToMap = ([x, y]) =>
	[originX + a * x + b * y, originY + c * x + d * y];

// Events and some catalog entries only have calibrated raster coordinates.
const mapToGame = ([pixelX, pixelY]) => {
	const x = pixelX - originX;
	const y = pixelY - originY;

	return [(d * x - b * y) / determinant, (a * y - c * x) / determinant];
};

export const svgPosition = (item) => {
	const [x, y] = item.gamePosition ?? mapToGame(item.mapPosition);

	return [-x, y];
};
