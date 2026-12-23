// Synthetic telescope images: four of each patch of sky, used in the hero, the
// comparison, the search steps and the install guide. Nothing here is survey data. The seeds are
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

export const EXPOSURES = [0, 1, 2, 3] as const;

// Fields are measured in CSS-pixel-sized units. Each image pixel covers two.
const PIXEL = 2;

export type SyntheticField = {
  box: Box;
  // Position of the moving object in each image.
  track: Point[];
  sources: Source[];
  // Marks that appear in a single image, listed per image.
  flaws: Flaw[][];
  noiseSeed: number;
  rendered: (Float32Array | undefined)[];
};

type FieldOptions = {
  width: number;
  height: number;
  seed: number;
  // The middle of the track, and the step between images.
  centre: Point;
  step: Point;
  sourceCount: number;
  flawCount: number;
};

const distance = (a: Point, b: Point) => Math.hypot(a.x - b.x, a.y - b.y);

export function createField(options: FieldOptions): SyntheticField {
  const { width, height, centre, step } = options;
  const random = createRandom(options.seed);
  const track = EXPOSURES.map((index) => ({
    x: centre.x + (index - 1.5) * step.x,
    y: centre.y + (index - 1.5) * step.y,
  }));
  const clearOfTrack = (point: Point, gap: number) =>
    track.every((position) => distance(position, point) > gap);
  return {
    box: { x: 0, y: 0, width, height },
    track,
    sources: createSources(random, options, clearOfTrack),
    flaws: createFlaws(random, options, clearOfTrack),
    noiseSeed: options.seed,
    rendered: [],
  };
}

type Clearance = (point: Point, gap: number) => boolean;

function createSources(
  random: Random,
  { width, height, sourceCount }: FieldOptions,
  clearOfTrack: Clearance,
): Source[] {
  const sources: Source[] = [];
  for (
    let attempt = 0;
    attempt < 900 && sources.length < sourceCount;
    attempt++
  ) {
    const galaxy = random() < 0.09;
    const source = {
      x: random() * width,
      y: random() * height,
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

function createFlaws(
  random: Random,
  { width, height, flawCount }: FieldOptions,
  clearOfTrack: Clearance,
): Flaw[][] {
  return EXPOSURES.map(() => {
    const flaws: Flaw[] = [];
    while (flaws.length < flawCount) {
      const flaw = {
        x: random() * width,
        y: random() * height,
        length: 1 + random() * 5,
        angle: random() * Math.PI,
      };
      if (clearOfTrack(flaw, 34)) flaws.push(flaw);
    }
    return flaws;
  });
}

// The field in the comparison and the search steps. The track sits near the
// middle, so it stays in view when narrow screens crop the field.
export const COMPARISON_FIELD = createField({
  width: 1344,
  height: 560,
  seed: 20260,
  centre: { x: 760, y: 346 },
  step: { x: 58, y: -17 },
  sourceCount: 175,
  flawCount: 5,
});

// A separate field for the hero, so it does not give the comparison away.
export const HERO_FIELD = createField({
  width: 560,
  height: 132,
  seed: 4127,
  centre: { x: 280, y: 66 },
  step: { x: 60, y: 14 },
  sourceCount: 26,
  flawCount: 1,
});

function stamp(
  image: Float32Array,
  columns: number,
  rows: number,
  source: Source,
) {
  const cx = source.x / PIXEL;
  const cy = source.y / PIXEL;
  const reach = Math.ceil(source.sigma * 5);
  const cos = Math.cos(source.angle);
  const sin = Math.sin(source.angle);
  for (let y = Math.floor(cy) - reach; y <= cy + reach; y++) {
    if (y < 0 || y >= rows) continue;
    for (let x = Math.floor(cx) - reach; x <= cx + reach; x++) {
      if (x < 0 || x >= columns) continue;
      const dx = x + 0.5 - cx;
      const dy = y + 0.5 - cy;
      const along = (dx * cos + dy * sin) / source.sigma;
      const across = (dy * cos - dx * sin) / (source.sigma * source.ratio);
      image[y * columns + x] +=
        source.peak * Math.exp(-(along * along + across * across) / 2);
    }
  }
}

// Brightness of every pixel from 0 to 1, with fresh noise in each image.
function renderExposure(field: SyntheticField, index: number): Float32Array {
  const columns = field.box.width / PIXEL;
  const rows = field.box.height / PIXEL;
  const noise = createRandom(field.noiseSeed + 811 + index * 97);
  const image = new Float32Array(columns * rows);
  for (const source of field.sources) stamp(image, columns, rows, source);
  stamp(image, columns, rows, {
    ...field.track[index],
    peak: 0.72,
    sigma: 1.15,
    ratio: 1,
    angle: 0,
  });
  for (const flaw of field.flaws[index]) {
    for (let step = 0; step <= flaw.length; step += 0.5) {
      const x = Math.floor(flaw.x / PIXEL + Math.cos(flaw.angle) * step);
      const y = Math.floor(flaw.y / PIXEL + Math.sin(flaw.angle) * step);
      if (x >= 0 && x < columns && y >= 0 && y < rows) {
        image[y * columns + x] = 0.8;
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

// Draws one image, or part of it, at one canvas pixel per image pixel.
export function drawExposure(
  canvas: HTMLCanvasElement,
  field: SyntheticField,
  index: number,
  box: Box,
  light: boolean,
) {
  const context = canvas.getContext("2d");
  if (!context) return;
  const image = (field.rendered[index] ??= renderExposure(field, index));
  const columns = field.box.width / PIXEL;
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
      const value = image[(y + top) * columns + x + left];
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
