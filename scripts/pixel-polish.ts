export type RGB = [number, number, number];
export interface Raster { size: number; data: Uint8Array }
type Point = [number, number];

export const ink: RGB = [48, 31, 56];
export const white: RGB = [255, 249, 233];
export const iris: RGB = [25, 158, 149];
export const deepBlue: RGB = [44, 100, 177];
export const brightBlue: RGB = [93, 203, 255];

function index(size: number, x: number, y: number) {
  return x < 0 || y < 0 || x >= size || y >= size ? -4 : (y * size + x) * 4;
}
function colorAt(data: Uint8Array, i: number): RGB {
  return [data[i], data[i + 1], data[i + 2]];
}
function key(data: Uint8Array, i: number) {
  return data[i] << 16 | data[i + 1] << 8 | data[i + 2];
}
function isRed([r, g, b]: RGB) {
  return r > 105 && r > g * 1.48 && r > b * 1.55;
}
export function cleanIslands(raster: Raster) {
  const { size, data } = raster;
  const output = data.slice();
  for (let y = 0; y < size; y++) for (let x = 0; x < size; x++) {
    const i = index(size, x, y);
    if (!data[i + 3]) continue;
    const neighbors = [index(size, x - 1, y), index(size, x + 1, y),
      index(size, x, y - 1), index(size, x, y + 1)];
    const opaque = neighbors.filter(j => data[j + 3] === 255);
    if (!opaque.length || opaque.some(j => key(data, i) === key(data, j))) continue;
    const red = isRed(colorAt(data, i));
    const redNeighbors = opaque.filter(j => isRed(colorAt(data, j)));
    if (red && redNeighbors.length) continue;
    // Prefer the locally dominant color. A stray red pixel needs no majority
    // to be replaced, but an ordinary edge pixel needs three opaque neighbors.
    if (!red && opaque.length < 3) continue;
    const votes = (j: number) => opaque.filter(k => key(data, k) === key(data, j)).length;
    const replacement = opaque.reduce((best, j) => votes(j) > votes(best) ? j : best);
    output.set(colorAt(data, replacement), i);
  }
  raster.data = output;
}

function put(raster: Raster, x: number, y: number, color: RGB, clip = false) {
  const i = index(raster.size, x, y);
  if (i >= 0 && (!clip || raster.data[i + 3])) raster.data.set([...color, 255], i);
}

function stamp(raster: Raster, [x, y]: Point, rows: string[], colors: Record<string, RGB>) {
  rows.forEach((row, dy) => [...row].forEach((token, dx) => {
    if (colors[token]) put(raster, x + dx, y + dy, colors[token]);
  }));
}

export function scalePoint(point: Point, size: number): Point {
  return [Math.round(point[0] * size / 1024), Math.round(point[1] * size / 1024)];
}
export interface Face { farEye: Point; nose: Point; cheek: Point }
export function paintFace(layer: Raster, other: Raster, head: Raster, pivot: Point, face: Face, cream: RGB, red: RGB) {
  // Paint over the sampled eye patches before stamping both expressions.
  for (let i = 0; i < layer.data.length; i += 4) {
    if (layer.data[i + 3] || other.data[i + 3]) {
      layer.data.set([...cream, 255], i);
      other.data.set([...cream, 255], i);
    }
  }
  const size = layer.size;
  const eye = scalePoint(pivot, size);
  const farEye = scalePoint(face.farEye, size);
  const nose = scalePoint(face.nose, size);
  const colors = { '#': ink, t: iris, w: white };
  const compact = size <= 32;
  const open = compact ? ['###', '#wt'] : ['..####.', '.#ttt##', '#.twtt.', '.#####.'];
  const closed = compact ? ['##.','..#'] : ['#......', '.##...#', '...###.'];
  stamp(layer, eye, open, colors);
  stamp(other, eye, closed, colors);
  stamp(layer, farEye, compact ? ['#', 't'] : ['.##', '#wt', '.#t'], colors);
  stamp(other, farEye, compact ? ['#'] : ['#..', '.##'], colors);
  const mouth = compact ? ['#...', '.##.'] : ['##......', '.#......', '..##...#', '....###.'];
  stamp(layer, nose, mouth, colors);
  stamp(other, nose, mouth, colors);

  if (compact) return;
  const [cx, cy] = scalePoint(face.cheek, size);
  // Replace the downsampled cheek markings with two deliberate tapered strokes.
  for (let y = cy - 3; y <= cy + 9; y++) for (let x = cx - 2; x <= cx + 13; x++) {
    const i = index(size, x, y);
    if (head.data[i + 3] && isRed(colorAt(head.data, i))) put(head, x, y, cream, true);
  }
  const strokes = ['........#####', '.....#######.', '..########...', '#####........',
    '..........##.', '.......#####.', '....######...', '..#####......', '.###.........'];
  strokes.forEach((row, y) => [...row].forEach((pixel, x) => {
    if (pixel === '#') put(head, cx + x, cy + y, red, true);
  }));
}

export function fireStamp(size: number, pivot: Point): Raster {
  const raster = { size, data: new Uint8Array(size * size * 4) };
  const [x, y] = scalePoint(pivot, size);
  stamp(raster, [Math.max(0, x - 1), y - 2], ['.b.', '..b', '.bl', 'bwl', '.b.'],
    { b: deepBlue, l: brightBlue, w: white });
  return raster;
}

// Keep the eye and lid on the moving head or face part. RGB stays in the atlas palette.
export function paintCreatureEye(layer: Raster, point: Point, colors: RGB[]): Raster {
  const [x,y] = scalePoint(point,layer.size);
  const closed = {size:layer.size,data:layer.data.slice()};
  const local = colorAt(layer.data,index(layer.size,x,y));
  const lid = colors.reduce((best, color) => {
    const distance = (rgb: RGB) => rgb.reduce((sum,value,i) => sum+(value-local[i])**2,0);
    return distance(color)<distance(best)?color:best;
  });
  const small = layer.size < 64;
  for (let dy=-1;dy<=1;dy++) for(let dx=-1;dx<=(small?1:2);dx++) {
    put(layer,x+dx,y+dy,lid,true);
    put(closed,x+dx,y+dy,lid,true);
  }
  stamp(layer,[x-1,y-1],small?['##','tw']:['###.','#tw#','.##.'],{'#':ink,t:iris,w:white});
  stamp(closed,[x-1,y],small?['##']:['###.','...#'],{'#':ink});
  return closed;
}
