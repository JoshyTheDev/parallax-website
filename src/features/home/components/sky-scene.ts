// A simulated night sky for the hero. The stars and meteors come from one
// seed when the page loads, and the result is kept for the whole session.
// Positions are in normalised coordinates, so the renderer can project the same
// scene onto any viewport size. Pure: no DOM and no imports, so the scene can be
// generated and checked in Node.

import { createRandom, fbm, smoothstep } from "./sky-random";

// Brightness variation as two slow, incommensurate sine waves. Mixing two
// periods keeps a star from pulsing with a regular beat, and each star has its
// own periods and phases, so no two twinkle together.
export type Twinkle = {
  amplitude: number;
  periodA: number;
  periodB: number;
  phaseA: number;
  phaseB: number;
};

export type Star = {
  // Position in the hero, as a fraction of its width and height.
  u: number;
  v: number;
  // 0 (faint) to 1 (bright).
  brightness: number;
  // Apparent size, around 1.
  size: number;
  // Temperature: an index into the star palette in sky-render, from hot
  // blue-white (0) to cool orange (4).
  tint: number;
  // Depth layer for parallax: 0 far, 1 middle, 2 near. Brighter stars sit nearer.
  depth: number;
  // Bright sources get a soft halo.
  halo: boolean;
  twinkle: Twinkle | null;
};

export type SkyScene = {
  seed: number;
  // Random order, so any number of the first stars is a fair sample.
  stars: Star[];
};

// A meteor entering the atmosphere. Positions are normalised to the hero, and
// times are in seconds from the start of the scene.
export type Meteor = {
  start: number;
  // Seconds for the head to cross the path.
  duration: number;
  // Seconds from start until the meteor has no visible trail.
  life: number;
  headU: number;
  headV: number;
  // The path from the head's start to its end, in normalised units.
  pathU: number;
  pathV: number;
  // Trail colour as RGB. The head is always near white.
  color: [number, number, number];
  // Peak brightness, 0 to 1.
  intensity: number;
  // A faint trail that lingers after the head has gone.
  persistent: boolean;
  // A brief brightening partway along the path, or null.
  flare: { at: number; amplitude: number } | null;
  // Slight sideways irregularity along the trail, in CSS pixels.
  wobble: { amplitude: number; phase: number; cycles: number };
  flickerPhase: number;
};

const CANDIDATE_STARS = 1500;
// Stars above this brightness can twinkle. Faint stars are too small to show a
// change. Of those, this share twinkles, so a good part of the field does.
const TWINKLE_MIN_BRIGHTNESS = 0.08;
const TWINKLE_ODDS = 0.45;

// Cumulative shares of the star temperatures. Most stars are white or warm;
// blue and orange ones are the minority.
const TINT_SHARES = [0.14, 0.38, 0.68, 0.9, 1];
function pickTint(roll: number) {
  const index = TINT_SHARES.findIndex((share) => roll < share);
  return index < 0 ? TINT_SHARES.length - 1 : index;
}

// Shooting stars are scheduled in slots. Each slot has a chance of one meteor,
// placed at a random moment within it, so they appear now and then rather than
// on a fixed beat.
const METEOR_SLOT_SECONDS = 14;
const METEOR_ODDS = 0.5;
// Trail colours seen in real meteors: blue-green and cyan from metals in the
// upper atmosphere, amber and orange from sodium and other warmer species.
const METEOR_COLORS: [number, number, number][] = [
  [120, 240, 200],
  [130, 215, 255],
  [255, 190, 110],
  [255, 140, 70],
];

// Relative star density over the hero, from about 0.1 to 1. Clumps and gaps
// come from low-frequency noise, so the sky is not an even scatter.
function densityAt(u: number, v: number, seed: number, bias: number) {
  const n = fbm(u * 2.4 + 3.1, v * 2.4 + 7.7, seed + 3, 3);
  return bias * (0.1 + 0.9 * smoothstep(0.3, 0.72, n));
}

function generateStars(seed: number, rnd: () => number): Star[] {
  // Per-scene character: a little more or less density and brightness, and
  // slightly different star sizes, so each reload looks different.
  const bias = 0.55 + 0.45 * rnd();
  const sizeScale = 0.88 + 0.26 * rnd();
  const brightScale = 0.85 + 0.25 * rnd();

  const stars: Star[] = [];
  for (let i = 0; i < CANDIDATE_STARS; i++) {
    const u = rnd();
    const v = rnd();
    const keep = rnd();
    if (keep > densityAt(u, v, seed, bias)) continue;

    // Brightness comes in tiers: a few bright stars, a middle group, and many
    // faint ones. Size follows brightness, with spread of its own.
    const tier = rnd();
    const bright = tier < 0.04;
    const base = bright
      ? 0.8 + 0.2 * rnd()
      : tier < 0.2
        ? 0.3 + 0.4 * rnd()
        : 0.03 + 0.35 * rnd() ** 2;
    const brightness = Math.min(1, base * brightScale);
    const tint = pickTint(rnd());
    const depthRoll = brightness * 0.6 + rnd() * 0.4;
    const depth = depthRoll > 0.66 ? 2 : depthRoll > 0.33 ? 1 : 0;
    const size = (0.6 + 0.9 * rnd()) * sizeScale * (0.85 + 0.3 * brightness);
    // Only a small share of stars vary; the rest stay steady.
    const twinkles =
      brightness > TWINKLE_MIN_BRIGHTNESS && rnd() < TWINKLE_ODDS;
    const twinkle: Twinkle = {
      amplitude: 0.28 + 0.12 * rnd(),
      periodA: 2.2 + 3 * rnd(),
      periodB: 3.5 + 4 * rnd(),
      phaseA: rnd() * Math.PI * 2,
      phaseB: rnd() * Math.PI * 2,
    };
    stars.push({
      u,
      v,
      brightness,
      size,
      tint,
      depth,
      halo: bright,
      twinkle: twinkles ? twinkle : null,
    });
  }
  return stars;
}

export function createSkyScene(seed: number): SkyScene {
  const rnd = createRandom(seed);
  const stars = generateStars(seed, rnd);
  return { seed, stars };
}

// The meteor visible at a time, if any. Each slot is decided from the seed alone,
// so the same time always gives the same result. A meteor starts and fades inside
// its own slot, so only the current slot needs checking.
export function meteorAt(seed: number, time: number): Meteor | null {
  if (time < 0) return null;
  const slot = Math.floor(time / METEOR_SLOT_SECONDS);
  const rnd = createRandom((seed ^ Math.imul(slot + 1, 0x85ebca6b)) >>> 0);
  if (rnd() >= METEOR_ODDS) return null;

  const start = slot * METEOR_SLOT_SECONDS + 1 + 7 * rnd();
  const duration = 0.9 + 0.9 * rnd();
  const persistent = rnd() < 0.3;
  const life = duration + (persistent ? 2.4 : 0.9);
  if (time < start || time > start + life) return null;

  // Starts in the upper part of the sky and falls at a shallow angle, to the
  // left or the right.
  const side = rnd() < 0.5 ? 1 : -1;
  const drop = 0.25 + 0.5 * rnd();
  const length = 0.16 + 0.18 * rnd();
  const pathU = side * Math.cos(drop) * length;
  const pathV = Math.sin(drop) * length;
  // Keep the head and the end of its path within a small inset from the hero
  // edges. The trail follows the head's path, so it stays inside too.
  const margin = 0.02;
  const headU =
    pathU > 0
      ? margin + rnd() * (1 - 2 * margin - pathU)
      : margin - pathU + rnd() * (1 - 2 * margin + pathU);
  const headV = margin + rnd() * (1 - 2 * margin - pathV);
  const color = METEOR_COLORS[Math.floor(rnd() * METEOR_COLORS.length)];
  const intensity = 0.55 + 0.45 * rnd();
  const flare =
    rnd() < 0.3
      ? { at: 0.3 + 0.4 * rnd(), amplitude: 0.6 + 0.6 * rnd() }
      : null;
  const irregular = rnd() < 0.5;
  const wobble = {
    amplitude: irregular ? 0.6 + 0.8 * rnd() : 0,
    phase: rnd() * Math.PI * 2,
    cycles: 1.5 + 2 * rnd(),
  };
  return {
    start,
    duration,
    life,
    headU,
    headV,
    pathU,
    pathV,
    color,
    intensity,
    persistent,
    flare,
    wobble,
    flickerPhase: rnd() * Math.PI * 2,
  };
}

// A new seed for each page load. Only called once, when the hero mounts.
export function randomSeed() {
  return Math.floor(Math.random() * 0x100000000) >>> 0;
}
