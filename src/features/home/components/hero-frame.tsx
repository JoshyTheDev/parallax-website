import { useEffect, useRef, useState } from "react";
import { useInView } from "@/hooks/use-in-view";
import { createRandom } from "./sky-random";
import { drawPoint, starInk, TEXT_DIM } from "./sky-render";
import { EXPOSURES, HERO_FIELD } from "./synthetic-sky";

const STEP_MS = 1100;
const LAST = EXPOSURES.length - 1;
const { box, track, sources, noiseSeed } = HERO_FIELD;
const WHITE = 1;

// The field's stars, on the same brightness scale as the hero sky. They sit
// under the text block, so they are dimmed like the sky's stars there.
const random = createRandom(noiseSeed);
const STARS = sources.map(({ x, y, peak }) => ({
  x,
  y,
  brightness: Math.min(0.7, 0.05 + 0.17 * Math.log(peak / 0.19)) * TEXT_DIM,
  size: 0.8 + 0.6 * random(),
  tint: Math.floor(random() * 5),
}));

function drawField(
  canvas: HTMLCanvasElement,
  exposure: number,
  marked: boolean,
  light: boolean,
) {
  const ctx = canvas.getContext("2d");
  if (!ctx) return;
  const { width, height } = canvas.getBoundingClientRect();
  const dpr = Math.min(window.devicePixelRatio || 1, 2);
  canvas.width = Math.round(width * dpr);
  canvas.height = Math.round(height * dpr);
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  // The field keeps its scale and is centred, so narrow screens crop its sides.
  ctx.translate((width - box.width) / 2, (height - box.height) / 2);
  for (const { x, y, brightness, size, tint } of STARS) {
    drawPoint(ctx, x, y, brightness, size, light, tint);
  }
  const { x, y } = track[exposure];
  // The moving point is a little brighter than any star around it.
  drawPoint(ctx, x, y, 1, light ? 1 : 1.4, light, WHITE);
  if (marked) {
    ctx.strokeStyle = `rgba(${starInk(light, WHITE)}, 0.5)`;
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(x, y - 7);
    ctx.lineTo(x, y - 14);
    ctx.stroke();
  }
}

type Props = {
  playing: boolean;
  // Reduced motion: one still frame, with the point marked.
  still: boolean;
  light: boolean;
};

// A small preview of the idea behind the project: a few stars in the hero sky,
// and one point that changes place from image to image. A tick marks the point
// until it has crossed once.
export function HeroFrame({ playing, still, light }: Props) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const inView = useInView(canvasRef);
  const running = playing && !still && inView;
  // Images shown since the start. The first is the last of the four, so the
  // next one begins a full crossing.
  const [step, setStep] = useState(0);
  const exposure = still ? LAST : (step + LAST) % EXPOSURES.length;
  const marked = still || step <= EXPOSURES.length;

  useEffect(() => {
    if (!running) return;
    const timer = window.setInterval(
      () => setStep((current) => current + 1),
      STEP_MS,
    );
    return () => window.clearInterval(timer);
  }, [running]);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const draw = () => drawField(canvas, exposure, marked, light);
    const resize = new ResizeObserver(draw);
    resize.observe(canvas);
    draw();
    return () => resize.disconnect();
  }, [exposure, marked, light]);

  return (
    <figure className="hero-frame">
      <div className="hero-frame__image">
        <canvas ref={canvasRef} data-marked={marked} aria-hidden="true" />
      </div>
      <figcaption>
        One sky patch, four synthetic images. One point moves.
      </figcaption>
    </figure>
  );
}
