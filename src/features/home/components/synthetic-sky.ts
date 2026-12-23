// Four synthetic telescope images of one patch of sky, used by the comparison
// demonstration and the search diagram. Nothing here is survey data. The seed is
// fixed, so every visitor sees the same field and the annotations always line up.

import { createRandom, type Random } from "./sky-random";

export type Point = { x: number; y: number };
export type Box = { x: number; y: number; width: number; height: number };
type Source = Point & {
  // Peak brightness before the display stretch.
  peak: number;
  // Width of the source, in image pixels.
  sigma: number;
  // Galaxies are stretched along one axis. Stars have a ratio of 1.
  ratio: number;
  angle: number;
};
type Flaw = Point & { length: number; angle: number };

// The field is measured in CSS-pixel-sized units. Each image pixel covers two.
export const FIELD: Box = { x: 0, y: 0, width: 1344, height: 560 };
const PIXEL = 2;
const COLUMNS = FIELD.width / PIXEL;
const ROWS = FIELD.height / PIXEL;

export const EXPOSURES = [0, 1, 2, 3] as const;

// The moving object advances by the same step between images. The track sits
// near the middle, so it stays in view when narrow screens crop the field.
export const TRACK: Point[] = EXPOSURES.map((index) => ({
  x: 760 + (index - 1.5) * 58,
  y: 346 - (index - 1.5) * 17,
}));

const distance = (a: Point, b: Point) => Math.hypot(a.x - b.x, a.y - b.y);
const clearOfTrack = (point: Point, gap: number) =>
  TRACK.every((position) => distance(position, point) > gap);

function createSources(random: Random): Source[] {
  const sources: Source[] = [];
  for (let attempt = 0; attempt < 900 && sources.length < 175; attempt++) {
    const galaxy = random() < 0.09;
    const source = {
      x: random() * FIELD.width,
      y: random() * FIELD.height,
      // Many faint stars and a few bright ones.
      peak: Math.min(9, 0.2 / (0.02 + random() ** 1.5)),
      sigma: galaxy ? 1.9 + random() : 1.15,
      ratio: galaxy ? 0.4 + 0.3 * random() : 1,
      angle: random() * Math.PI,
    };
    if (galaxy) source.peak = Math.min(source.peak, 0.9);
    const clear =
      clearOfTrack(source, 26 + source.peak * 4) &&
      sources.every((other) => distance(other, source) > 20);
    if (clear) sources.push(source);
  }
  return sources;
}

function createFlaws(random: Random): Flaw[][] {
  return EXPOSURES.map(() => {
    const flaws: Flaw[] = [];
    while (flaws.length < 5) {
      const flaw = {
        x: random() * FIELD.width,
        y: random() * FIELD.height,
        length: 1 + random() * 5,
        angle: random() * Math.PI,
      };
      if (clearOfTrack(flaw, 34)) flaws.push(flaw);
    }
    return flaws;
  });
}

const random = createRandom(20260);
export const SOURCES = createSources(random);
export const FLAWS = createFlaws(random);

function stamp(image: Float32Array, source: Source) {
  const cx = source.x / PIXEL;
  const cy = source.y / PIXEL;
  const reach = Math.ceil(source.sigma * 5);
  const cos = Math.cos(source.angle);
  const sin = Math.sin(source.angle);
  for (let y = Math.floor(cy) - reach; y <= cy + reach; y++) {
    if (y < 0 || y >= ROWS) continue;
    for (let x = Math.floor(cx) - reach; x <= cx + reach; x++) {
      if (x < 0 || x >= COLUMNS) continue;
      const dx = x + 0.5 - cx;
      const dy = y + 0.5 - cy;
      const along = (dx * cos + dy * sin) / source.sigma;
      const across = (dy * cos - dx * sin) / (source.sigma * source.ratio);
      image[y * COLUMNS + x] +=
        source.peak * Math.exp(-(along * along + across * across) / 2);
    }
  }
}

// Brightness of every pixel from 0 to 1, with fresh noise in each image.
function renderExposure(index: number): Float32Array {
  const noise = createRandom(811 + index * 97);
  const image = new Float32Array(COLUMNS * ROWS);
  for (const source of SOURCES) stamp(image, source);
  stamp(image, {
    ...TRACK[index],
    peak: 0.72,
    sigma: 1.15,
    ratio: 1,
    angle: 0,
  });
  for (const flaw of FLAWS[index]) {
    for (let step = 0; step <= flaw.length; step += 0.5) {
      const x = Math.floor(flaw.x / PIXEL + Math.cos(flaw.angle) * step);
      const y = Math.floor(flaw.y / PIXEL + Math.sin(flaw.angle) * step);
      if (x >= 0 && x < COLUMNS && y >= 0 && y < ROWS) {
        image[y * COLUMNS + x] = 0.8;
      }
    }
  }
  for (let i = 0; i < image.length; i++) {
    const grain = (noise() + noise() + noise() - 1.5) * 0.1;
    // A compressive stretch, so faint and bright sources are both visible.
    const value = Math.asinh(Math.max(0, image[i] + 0.05 + grain) * 3) / 2.4;
    image[i] = Math.min(1, value);
  }
  return image;
}

const rendered: (Float32Array | undefined)[] = [];

// Draws one image, or part of it, at one canvas pixel per image pixel.
export function drawExposure(
  canvas: HTMLCanvasElement,
  index: number,
  box: Box,
  light: boolean,
) {
  const context = canvas.getContext("2d");
  if (!context) return;
  const image = (rendered[index] ??= renderExposure(index));
  const width = box.width / PIXEL;
  const height = box.height / PIXEL;
  const left = box.x / PIXEL;
  const top = box.y / PIXEL;
  canvas.width = width;
  canvas.height = height;
  // Light mode uses a negative, the way photographic plates were read.
  const sky = light ? [251, 247, 237] : [11, 11, 10];
  const source = light ? [28, 27, 24] : [240, 232, 214];
  const output = context.createImageData(width, height);
  for (let y = 0; y < height; y++) {
    for (let x = 0; x < width; x++) {
      const value = image[(y + top) * COLUMNS + x + left];
      const offset = (y * width + x) * 4;
      for (let channel = 0; channel < 3; channel++) {
        output.data[offset + channel] =
          sky[channel] + (source[channel] - sky[channel]) * value;
      }
      output.data[offset + 3] = 255;
    }
  }
  context.putImageData(output, 0, 0);
}
