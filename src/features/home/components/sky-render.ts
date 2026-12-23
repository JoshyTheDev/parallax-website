import { meteorAt, type Meteor, type SkyScene, type Star } from "./sky-scene";
import { smoothstep } from "./sky-random";

// Canvas renderer for the hero sky. The static stars are painted once per layout
// into one canvas per depth layer. Each frame copies that layer, draws the twinkling stars
// and any meteor.

export type Rect = { x: number; y: number; w: number; h: number };

export type Layout = {
  // Size of the hero in CSS pixels.
  width: number;
  height: number;
  // The headline and text block, kept free of bright stars.
  copy: Rect;
  // Light theme: the sky is pale, so the stars and meteors are drawn in dark ink.
  light: boolean;
};

type Twinkling = { star: Star; brightness: number };

// A static star's place and look, kept so the cursor glow can brighten it.
type StaticStar = {
  x: number;
  y: number;
  depth: number;
  brightness: number;
  size: number;
  tint: number;
};

export type Layer = Layout & {
  // Static stars at device resolution, one canvas per depth layer. Drawn scaled
  // to the CSS size.
  canvases: HTMLCanvasElement[];
  // Stars that twinkle, with the text-safety factor already applied.
  twinkling: Twinkling[];
  statics: StaticStar[];
};

// The viewer's perspective on the sky. `x` and `y` run from -1 to 1 across the
// hero; `presence` is how strongly the cursor is over it, from 0 to 1.
export type View = {
  x: number;
  y: number;
  cursorX: number;
  cursorY: number;
  presence: number;
};
const NO_VIEW: View = { x: 0, y: 0, cursorX: 0, cursorY: 0, presence: 0 };

// How far each depth layer moves, in CSS pixels, at the edge of the hero. Near
// layers move most, as with a telescope when the viewing position shifts.
const POINTER_X = [3, 6, 12];
const POINTER_Y = [1.5, 3, 6];
// Stars within this distance of the cursor brighten slightly.
const GLOW_RADIUS = 180;
const GLOW_STRENGTH = 0.45;

type Palette = {
  // Star colours by temperature, from hot blue-white to cool orange. Index
  // matches the star's tint in sky-scene.
  tints: string[];
  // Meteor trail colour as it cools, and the head.
  hot: [number, number, number];
  head: string;
  core: string;
  // Scales a meteor's own colour, so it stays visible on a pale sky.
  meteorScale: number;
  // Soft halo around bright stars: its strength and radius in CSS pixels.
  haloAlpha: number;
  haloRadius: number;
  // Lowest core opacity, so faint stars stay visible against the sky.
  coreFloor: number;
  // Multiplies star radius.
  sizeScale: number;
  // Stars brighter than this also get a halo, not only the ones flagged for it.
  haloBrightness: number;
};

// The night sky: light stars on the dark hero.
const NIGHT: Palette = {
  tints: [
    "200, 218, 255", // blue-white
    "236, 240, 246", // white
    "240, 232, 214", // warm ivory
    "255, 214, 160", // yellow-amber
    "255, 176, 120", // orange
  ],
  hot: [250, 248, 244],
  head: "rgb(255, 252, 246)",
  core: "rgb(255, 255, 255)",
  meteorScale: 1,
  haloAlpha: 0.22,
  haloRadius: 5,
  coreFloor: 0.3,
  sizeScale: 1.35,
  haloBrightness: Infinity,
};

// The light theme: dark ink stars on a pale sky, with the same temperature range.
const DAY: Palette = {
  tints: [
    "36, 52, 88", // blue-white
    "46, 46, 52", // white
    "74, 60, 42", // warm ivory
    "112, 74, 32", // yellow-amber
    "128, 70, 36", // orange
  ],
  hot: [28, 28, 32],
  head: "rgb(20, 20, 24)",
  core: "rgb(0, 0, 0)",
  meteorScale: 0.5,
  // Dark stars need a wider, stronger halo and slightly larger cores to read as
  // points of light rather than specks.
  haloAlpha: 0.4,
  haloRadius: 9,
  coreFloor: 0.4,
  sizeScale: 1.5,
  haloBrightness: 0.22,
};
const TAU = Math.PI * 2;

// How far each depth layer moves per pixel the page scrolls, for far, middle and
// near. Near stars move most, so the sky reads as having depth.
const PARALLAX = [0.12, 0.26, 0.44];
const wrap = (value: number, period: number) =>
  ((value % period) + period) % period;

// Distance around the text block where stars are dimmed, in CSS pixels.
const TEXT_MARGIN = 28;
const TEXT_FALLOFF = 70;

// How bright a star inside the text block is, relative to open sky.
export const TEXT_DIM = 0.45;

// Distance from a point to a rectangle, zero inside it.
function distanceToRect(x: number, y: number, r: Rect) {
  const dx = Math.max(r.x - x, 0, x - (r.x + r.w));
  const dy = Math.max(r.y - y, 0, y - (r.y + r.h));
  return Math.hypot(dx, dy);
}

// TEXT_DIM for stars inside the text block, rising to 1 away from it.
function textSafetyAt(x: number, y: number, copy: Rect) {
  const outside = distanceToRect(x, y, {
    x: copy.x - TEXT_MARGIN,
    y: copy.y - TEXT_MARGIN,
    w: copy.w + 2 * TEXT_MARGIN,
    h: copy.h + 2 * TEXT_MARGIN,
  });
  return TEXT_DIM + (1 - TEXT_DIM) * smoothstep(0, TEXT_FALLOFF, outside);
}

// One star. Radius and brightness rise together, so faint stars stay small and
// soft and the few bright ones read as sources, not blobs.
function drawStar(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  brightness: number,
  size: number,
  palette: Palette,
  tint: number,
  halo: boolean,
  alpha: number,
) {
  if (alpha <= 0.002) return;
  const ink = palette.tints[tint] ?? palette.tints[0];
  if (halo) {
    // A soft falloff, so bright sources do not read as flat discs.
    const radius = palette.haloRadius;
    // The falloff is eased, so the glow fades out instead of ending in a visible edge.
    const glow = ctx.createRadialGradient(x, y, 0, x, y, radius);
    glow.addColorStop(0, `rgba(${ink}, ${palette.haloAlpha * alpha})`);
    glow.addColorStop(0.3, `rgba(${ink}, ${palette.haloAlpha * alpha * 0.45})`);
    glow.addColorStop(
      0.65,
      `rgba(${ink}, ${palette.haloAlpha * alpha * 0.12})`,
    );
    glow.addColorStop(1, `rgba(${ink}, 0)`);
    ctx.globalAlpha = 1;
    ctx.fillStyle = glow;
    ctx.beginPath();
    ctx.arc(x, y, radius, 0, TAU);
    ctx.fill();
  }
  // Canvas ignores an opacity above 1, which a bright star can reach as it twinkles.
  ctx.globalAlpha = Math.min(
    1,
    (palette.coreFloor + 0.62 * brightness) * alpha,
  );
  ctx.fillStyle = `rgb(${ink})`;
  ctx.beginPath();
  ctx.arc(
    x,
    y,
    (0.35 + 1.1 * brightness * brightness) * size * palette.sizeScale,
    0,
    TAU,
  );
  ctx.fill();
}

// The theme's star colour for a temperature, as "r, g, b".
export const starInk = (light: boolean, tint: number) =>
  (light ? DAY : NIGHT).tints[tint];

// One steady star with no halo, drawn the same way as the sky's own stars.
export function drawPoint(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  brightness: number,
  size: number,
  light: boolean,
  tint: number,
) {
  const palette = light ? DAY : NIGHT;
  drawStar(ctx, x, y, brightness, size, palette, tint, false, 1);
  ctx.globalAlpha = 1;
}

export function createLayer(sky: SkyScene, layout: Layout, dpr: number): Layer {
  const { width, height, copy } = layout;
  const palette = layout.light ? DAY : NIGHT;
  const twinkling: Twinkling[] = [];
  const statics: StaticStar[] = [];
  const canvases = PARALLAX.map(() => {
    const canvas = document.createElement("canvas");
    canvas.width = Math.max(1, Math.round(width * dpr));
    canvas.height = Math.max(1, Math.round(height * dpr));
    return canvas;
  });
  const contexts = canvases.map((canvas) => canvas.getContext("2d"));
  for (const ctx of contexts) {
    if (!ctx) continue;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.imageSmoothingEnabled = true;
  }
  for (const star of sky.stars) {
    const x = star.u * width;
    const y = star.v * height;
    const safety = textSafetyAt(x, y, copy);
    const brightness = star.brightness * safety;
    if (star.twinkle) {
      twinkling.push({ star, brightness });
      continue;
    }
    const ctx = contexts[star.depth];
    if (!ctx) continue;
    statics.push({
      x,
      y,
      depth: star.depth,
      brightness,
      size: star.size,
      tint: star.tint,
    });
    drawStar(
      ctx,
      x,
      y,
      brightness,
      star.size,
      palette,
      star.tint,
      (star.halo || brightness > palette.haloBrightness) && safety > 0.9,
      1,
    );
  }
  for (const ctx of contexts) {
    if (ctx) ctx.globalAlpha = 1;
  }
  return { ...layout, canvases, twinkling, statics };
}

// A meteor: a small bright head and a tapered trail. The trail is whiter next to
// the head and takes on the meteor's colour behind it, then fades with age, so
// the older parts are the dimmest. Irregularity and a flare vary the trail.
function drawMeteor(
  ctx: CanvasRenderingContext2D,
  m: Meteor,
  width: number,
  height: number,
  copy: Rect,
  time: number,
  palette: Palette,
) {
  const e = time - m.start;
  if (e < 0 || e > m.life) return;
  const hs = Math.min(1, e / m.duration);

  const sx = m.headU * width;
  const sy = m.headV * height;
  const px = m.pathU * width;
  const py = m.pathV * height;
  const length = Math.hypot(px, py);
  if (length < 1) return;
  const nx = -py / length;
  const ny = px / length;

  // Trails of persistent meteors fade over seconds; ordinary ones over a fraction
  // of a second.
  const alphaGain = 1.3;
  const tau = m.persistent ? 0.9 : 0.36;
  const flare = (s: number) =>
    m.flare
      ? 1 + m.flare.amplitude * Math.exp(-(((s - m.flare.at) / 0.06) ** 2))
      : 1;
  const flicker = 0.9 + 0.1 * Math.sin(e * 19 + m.flickerPhase);
  // The head dims over the last half of its path, so it burns out as it travels
  // rather than halting and then vanishing.
  // The trail stays bright for most of the flight and only dims over the final
  // fifth of the path, so it reads as a streak rather than a lone dot.
  const trailFade = 1 - smoothstep(0.8, 1, hs);
  const headFade = 1 - smoothstep(0.45, 1, hs);
  const headLight = Math.min(
    1,
    m.intensity * smoothstep(0, 0.12, e) * flicker * flare(hs) * headFade,
  );

  const wobbleAt = (s: number) =>
    m.wobble.amplitude *
    Math.sin(m.wobble.cycles * TAU * s + m.wobble.phase) *
    Math.sin(Math.PI * s);
  const pointAt = (s: number) => {
    const off = wobbleAt(s);
    return { x: sx + px * s + nx * off, y: sy + py * s + ny * off };
  };

  const safety = textSafetyAt(sx + (px * hs) / 2, sy + (py * hs) / 2, copy);
  const [r, g, b] = m.color.map((c) => c * palette.meteorScale);
  const SEGMENTS = 28;
  ctx.lineCap = "round";
  for (let i = 0; i < SEGMENTS; i++) {
    const s0 = (hs * i) / SEGMENTS;
    const s1 = (hs * (i + 1)) / SEGMENTS;
    const mid = (s0 + s1) / 2;
    // Seconds since the head passed this part of the path.
    const age = e - mid * m.duration;
    if (age < 0) continue;
    const decay = Math.exp(-age / tau);
    const alpha =
      m.intensity *
      alphaGain *
      decay *
      flare(mid) *
      safety *
      trailFade *
      (m.persistent ? 0.5 : 1);
    if (alpha < 0.004) continue;
    // Whiter close to the head, then the meteor's own colour.
    const white = 1 - smoothstep(0, 0.06, age);
    const [hr, hg, hb] = palette.hot;
    const cr = r + (hr - r) * white * 0.7;
    const cg = g + (hg - g) * white * 0.7;
    const cb = b + (hb - b) * white * 0.7;
    const from = pointAt(s0);
    const to = pointAt(s1);
    ctx.strokeStyle = `rgba(${cr}, ${cg}, ${cb}, ${alpha})`;
    ctx.lineWidth = 0.5 + 1.6 * decay;
    ctx.beginPath();
    ctx.moveTo(from.x, from.y);
    ctx.lineTo(to.x, to.y);
    ctx.stroke();
  }

  // The head: a small, bright point with a slightly larger soft edge.
  if (headLight > 0.004) {
    const head = pointAt(hs);
    ctx.globalAlpha = 0.85 * headLight * safety;
    ctx.fillStyle = palette.head;
    ctx.beginPath();
    ctx.arc(head.x, head.y, 1.6, 0, TAU);
    ctx.fill();
    ctx.globalAlpha = headLight * safety;
    ctx.fillStyle = palette.core;
    ctx.beginPath();
    ctx.arc(head.x, head.y, 0.8, 0, TAU);
    ctx.fill();
  }
}

// Draws the sky at a time in seconds and a page scroll offset in pixels. When
// `still` is set (reduced motion), the frame is fixed: the stars stay at their
// resting brightness and positions, and no meteor is shown.
export function drawSky(
  ctx: CanvasRenderingContext2D,
  layer: Layer,
  sky: SkyScene,
  time: number,
  scroll: number,
  still: boolean,
  view: View = NO_VIEW,
) {
  const { width, height, copy } = layer;
  const palette = layer.light ? DAY : NIGHT;
  ctx.clearRect(0, 0, width, height);
  ctx.globalAlpha = 1;

  // Each depth layer slides by its own amount and wraps around the hero. The
  // cursor shifts the layers too, so the nearer ones move further.
  const shiftX = PARALLAX.map((_, depth) =>
    still ? 0 : view.x * POINTER_X[depth],
  );
  const offsets = PARALLAX.map((rate, depth) =>
    still ? 0 : wrap(scroll * rate + view.y * POINTER_Y[depth], height),
  );
  layer.canvases.forEach((canvas, depth) => {
    const x = shiftX[depth];
    const y = offsets[depth];
    // Where the shift leaves a gap at one side, a second copy fills it.
    const starts = x > 0 ? [x, x - width] : x < 0 ? [x, x + width] : [x];
    for (const sx of starts) {
      ctx.drawImage(canvas, sx, y, width, height);
      ctx.drawImage(canvas, sx, y - height, width, height);
    }
  });

  const t = still ? 0 : time;
  for (const { star, brightness } of layer.twinkling) {
    const twinkle = star.twinkle;
    if (!twinkle) continue;
    // Only the opacity changes. Position, size and colour stay fixed, and the
    // twinkling stars get no halo, so the effect stays small.
    const wave =
      0.6 * Math.sin((TAU * t) / twinkle.periodA + twinkle.phaseA) +
      0.4 * Math.sin((TAU * t) / twinkle.periodB + twinkle.phaseB);
    const x = star.u * width + shiftX[star.depth];
    const baseY = star.v * height + offsets[star.depth];
    for (const y of [baseY - height, baseY, baseY + height]) {
      drawStar(
        ctx,
        x,
        y,
        brightness,
        star.size,
        palette,
        star.tint,
        false,
        1 + twinkle.amplitude * wave,
      );
    }
  }

  // Stars near the cursor brighten a little. Each one is drawn again over its
  // resting dot, so no circular light is painted and the static canvases are
  // not redrawn.
  if (!still && view.presence > 0.001) {
    for (const star of layer.statics) {
      const x = star.x + shiftX[star.depth];
      if (Math.abs(x - view.cursorX) > GLOW_RADIUS) continue;
      const baseY = star.y + offsets[star.depth];
      for (const y of [baseY, baseY - height]) {
        if (y < 0 || y > height) continue;
        const distance = Math.hypot(x - view.cursorX, y - view.cursorY);
        if (distance >= GLOW_RADIUS) continue;
        const falloff = 1 - smoothstep(0, GLOW_RADIUS, distance);
        drawStar(
          ctx,
          x,
          y,
          star.brightness,
          star.size,
          palette,
          star.tint,
          false,
          GLOW_STRENGTH * view.presence * falloff,
        );
      }
    }
  }

  if (!still) {
    const meteor = meteorAt(sky.seed, t);
    if (meteor) drawMeteor(ctx, meteor, width, height, copy, t, palette);
  }
}
