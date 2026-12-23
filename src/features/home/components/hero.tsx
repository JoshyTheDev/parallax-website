import { useEffect, useRef, useState } from "react";
import { Pause, Play } from "lucide-react";
import { SITE } from "@/config/site";
import { createSkyScene, randomSeed, type SkyScene } from "./sky-scene";
import { createLayer, drawSky, type Layer, type Layout } from "./sky-render";
import { HeroFrame } from "./hero-frame";
import { applyScan, scheduleAt } from "./headline-scan";
import "@fontsource/space-grotesk/500.css";
import "./hero.css";

// The night sky is drawn on one canvas that covers the whole hero. Playback runs
// in a requestAnimationFrame loop that writes to the canvas directly, so React
// does not re-render per frame. The loop stops while the hero is off-screen,
// while the tab is hidden, and while playback is paused.
//
// The sky is generated from a seed chosen once per page load. It stays the same
// for the rest of the session, including across remounts.

const FRAME_INTERVAL_MS = 1000 / 30;

const clamp = (value: number) => Math.max(-1, Math.min(1, value));

let sessionSky: SkyScene | null = null;
function getSessionSky() {
  if (!sessionSky) sessionSky = createSkyScene(randomSeed());
  return sessionSky;
}

// The hero follows the page theme: a dark sky in dark mode, a pale one in light.
const readLight = () => document.documentElement.dataset.theme === "light";

const reducedMotionQuery = "(prefers-reduced-motion: reduce)";
const prefersReducedMotion = () =>
  typeof window !== "undefined" &&
  window.matchMedia(reducedMotionQuery).matches;

// Cursor parallax only suits a mouse-like pointer that can hover.
const finePointerQuery = "(hover: hover) and (pointer: fine)";
const prefersFinePointer = () =>
  typeof window !== "undefined" && window.matchMedia(finePointerQuery).matches;

// Angular speed of the cursor spring, in radians per second. Higher is snappier.
const POINTER_SPRING = 7;

// The questions the headline cycles through. Each is held for HOLD_SECONDS
// before a readout scan reveals the next.
const HEADLINE_QUESTIONS = [
  "What have we missed in the night sky?",
  "How far back can we trace an asteroid?",
  "What lies hidden in old telescope images?",
  "Have we seen asteroids before discovering them?",
];

export function HomeHero() {
  const sectionRef = useRef<HTMLElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const copyRef = useRef<HTMLDivElement>(null);
  const scanRef = useRef<HTMLSpanElement>(null);
  const questionRefs = useRef<(HTMLSpanElement | null)[]>([]);
  // The clock and the shown question live in refs, so they survive the effect
  // being re-run when the theme or motion settings change.
  const clockRef = useRef(0);
  const shownRef = useRef(0);
  const [headlineIndex, setHeadlineIndex] = useState(0);
  const [sky] = useState(getSessionSky);
  const [reduced, setReduced] = useState(prefersReducedMotion);
  const [light, setLight] = useState(readLight);
  const [fine, setFine] = useState(prefersFinePointer);
  const [paused, setPaused] = useState(false);
  const pausedRef = useRef(false);
  const syncRef = useRef<() => void>(() => {});

  useEffect(() => {
    const media = window.matchMedia(reducedMotionQuery);
    const onChange = () => setReduced(media.matches);
    media.addEventListener("change", onChange);
    return () => media.removeEventListener("change", onChange);
  }, []);

  useEffect(() => {
    const media = window.matchMedia(finePointerQuery);
    const onChange = () => setFine(media.matches);
    media.addEventListener("change", onChange);
    return () => media.removeEventListener("change", onChange);
  }, []);

  // The theme is set as an attribute on <html>, so watch it and redraw the sky.
  useEffect(() => {
    const observer = new MutationObserver(() => setLight(readLight()));
    observer.observe(document.documentElement, {
      attributes: true,
      attributeFilter: ["data-theme"],
    });
    return () => observer.disconnect();
  }, []);

  useEffect(() => {
    const section = sectionRef.current;
    const canvas = canvasRef.current;
    const copy = copyRef.current;
    const ctx = canvas?.getContext("2d");
    if (!section || !canvas || !copy || !ctx) return;

    let layer: Layer | null = null;
    let inView = true;
    let frameId = 0;
    let lastFrame = 0;
    let lastDraw = -Infinity;

    // Cursor parallax. The view follows the pointer's place across the hero
    // through a critically damped spring, so the sky has a little inertia and
    // returns to rest once the pointer leaves. Steps are scaled to the elapsed
    // time, so the motion is the same at any frame rate.
    const pointer = {
      targetX: 0,
      targetY: 0,
      x: 0,
      y: 0,
      vx: 0,
      vy: 0,
      cursorX: 0,
      cursorY: 0,
      presence: 0,
      presenceTarget: 0,
    };
    let lastClient: { x: number; y: number } | null = null;

    // Measure the hero and the text block, which the stars keep clear of.
    const measure = () => {
      const box = section.getBoundingClientRect();
      const text = copy.getBoundingClientRect();
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      const layout: Layout = {
        width: box.width,
        height: box.height,
        copy: {
          x: text.left - box.left,
          y: text.top - box.top,
          w: text.width,
          h: text.height,
        },
        light,
      };
      canvas.width = Math.round(box.width * dpr);
      canvas.height = Math.round(box.height * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      layer = createLayer(sky, layout, dpr);
    };

    // Page scroll drives the parallax, so the sky also moves while playback is
    // paused. Reduced motion keeps the sky still.
    // Points the view at the pointer. The hero's own box gives the reference
    // point, so the view is re-aimed when the page scrolls under the cursor.
    const aimAt = (clientX: number, clientY: number) => {
      const box = section.getBoundingClientRect();
      const width = box.width || 1;
      const height = box.height || 1;
      pointer.cursorX = clientX - box.left;
      pointer.cursorY = clientY - box.top;
      pointer.targetX = clamp((pointer.cursorX - width / 2) / (width / 2));
      pointer.targetY = clamp((pointer.cursorY - height / 2) / (height / 2));
      pointer.presenceTarget = 1;
    };
    const releaseAim = () => {
      lastClient = null;
      pointer.targetX = 0;
      pointer.targetY = 0;
      pointer.presenceTarget = 0;
    };
    const stepPointer = (dt: number) => {
      const steps = Math.max(1, Math.ceil(dt * 120));
      const h = dt / steps;
      const k = POINTER_SPRING * POINTER_SPRING;
      const c = 2 * POINTER_SPRING;
      for (let i = 0; i < steps; i++) {
        pointer.vx += (k * (pointer.targetX - pointer.x) - c * pointer.vx) * h;
        pointer.vy += (k * (pointer.targetY - pointer.y) - c * pointer.vy) * h;
        pointer.x += pointer.vx * h;
        pointer.y += pointer.vy * h;
      }
      pointer.presence +=
        (pointer.presenceTarget - pointer.presence) * (1 - Math.exp(-dt / 0.3));
      if (Math.abs(pointer.presence - pointer.presenceTarget) < 0.001) {
        pointer.presence = pointer.presenceTarget;
      }
    };
    const pointerSettled = () =>
      Math.abs(pointer.x - pointer.targetX) < 1e-4 &&
      Math.abs(pointer.y - pointer.targetY) < 1e-4 &&
      Math.abs(pointer.vx) < 1e-4 &&
      Math.abs(pointer.vy) < 1e-4 &&
      pointer.presence === pointer.presenceTarget;

    // The headline transition. It follows the clock, so a pause also holds the
    // scan in place.
    const updateHeadline = () => {
      const schedule = scheduleAt(clockRef.current, HEADLINE_QUESTIONS.length);
      if (schedule.shown !== shownRef.current) {
        shownRef.current = schedule.shown;
        setHeadlineIndex(schedule.shown);
      }
      applyScan(questionRefs.current, scanRef.current, schedule);
      return schedule.progress >= 0 && schedule.progress < 1;
    };

    let scroll = window.scrollY;
    const paint = () => {
      if (!layer) return;
      drawSky(ctx, layer, sky, clockRef.current, scroll, reduced, {
        x: pointer.x,
        y: pointer.y,
        cursorX: pointer.cursorX,
        cursorY: pointer.cursorY,
        presence: pointer.presence,
      });
    };
    const onScroll = () => {
      scroll = window.scrollY;
      if (lastClient) aimAt(lastClient.x, lastClient.y);
      if (inView) paint();
      sync();
    };
    window.addEventListener("scroll", onScroll, { passive: true });

    // Frames run while the sky is animating, or while the cursor view is still
    // moving. A paused sky still follows the pointer, but its time stands still.
    const shouldRun = () => !reduced && inView && !document.hidden;

    const frame = (now: number) => {
      frameId = 0;
      if (!shouldRun()) return;
      const dt = lastFrame ? Math.min(0.1, (now - lastFrame) / 1000) : 0;
      lastFrame = now;
      const playing = !pausedRef.current;
      if (playing) clockRef.current += dt;
      stepPointer(dt);
      updateHeadline();
      const moving = !pointerSettled();
      // Pointer motion draws every frame so it stays smooth; the playing sky
      // keeps its 30 fps draw rate.
      if (moving || now - lastDraw >= FRAME_INTERVAL_MS - 1) {
        lastDraw = now;
        paint();
      }
      if (playing || moving) frameId = requestAnimationFrame(frame);
    };

    const sync = () => {
      if (shouldRun() && (!pausedRef.current || !pointerSettled())) {
        if (!frameId) {
          lastFrame = 0;
          frameId = requestAnimationFrame(frame);
        }
      } else {
        cancelAnimationFrame(frameId);
        frameId = 0;
      }
    };

    const resize = new ResizeObserver(() => {
      measure();
      paint();
    });
    resize.observe(section);

    const visibility = new IntersectionObserver(
      ([entry]) => {
        inView = entry.isIntersecting;
        sync();
      },
      { threshold: 0 },
    );
    visibility.observe(section);

    const onVisibilityChange = () => sync();
    document.addEventListener("visibilitychange", onVisibilityChange);

    // Only a fine, hover-capable pointer (a mouse or trackpad) moves the view.
    const onPointerMove = (event: PointerEvent) => {
      if (event.pointerType !== "mouse") return;
      lastClient = { x: event.clientX, y: event.clientY };
      aimAt(event.clientX, event.clientY);
      sync();
    };
    const onPointerLeave = () => {
      releaseAim();
      sync();
    };
    if (fine && !reduced) {
      section.addEventListener("pointermove", onPointerMove);
      section.addEventListener("pointerleave", onPointerLeave);
    }

    syncRef.current = sync;
    // Reduced motion never runs a frame, so show the first question here.
    updateHeadline();
    measure();
    paint();
    sync();

    // Web fonts can change the glyph positions after the first measure.
    let fontsReady = true;
    document.fonts?.ready.then(() => {
      if (!fontsReady) return;
      measure();
      paint();
    });

    return () => {
      cancelAnimationFrame(frameId);
      window.removeEventListener("scroll", onScroll);
      section.removeEventListener("pointermove", onPointerMove);
      section.removeEventListener("pointerleave", onPointerLeave);
      resize.disconnect();
      visibility.disconnect();
      document.removeEventListener("visibilitychange", onVisibilityChange);
      fontsReady = false;
      syncRef.current = () => {};
    };
  }, [reduced, sky, light, fine]);

  function togglePlayback() {
    pausedRef.current = !pausedRef.current;
    setPaused(pausedRef.current);
    syncRef.current();
  }

  return (
    <section
      ref={sectionRef}
      className="hero-photo"
      aria-labelledby="hero-title"
    >
      <canvas ref={canvasRef} className="hero-sky" aria-hidden="true" />
      <div className="wrap hero-grid">
        <div className="hero-copy" ref={copyRef}>
          <h1 id="hero-title">
            <span className="hero-headline-sr">
              {HEADLINE_QUESTIONS[headlineIndex]}
            </span>
            {HEADLINE_QUESTIONS.map((question, index) => (
              <span
                key={question}
                className="hero-headline-sizer"
                aria-hidden="true"
                ref={(element) => {
                  questionRefs.current[index] = element;
                }}
              >
                {question}
              </span>
            ))}
            <span className="hero-scan" ref={scanRef} aria-hidden="true" />
          </h1>
          <p>
            Parallax is an astronomical research project that autonomously
            searches archival telescope observations to detect, track and
            recover asteroids.
          </p>
          <div className="hero-actions">
            <a className="hero-btn hero-btn--primary" href="#images">
              Look at the images
            </a>
            <a className="hero-link" href={SITE.installPage}>
              Install
            </a>
          </div>
          <HeroFrame playing={!paused} still={reduced} light={light} />
        </div>
      </div>
      {!reduced && (
        <button
          type="button"
          className="hero-playback"
          onClick={togglePlayback}
          aria-label={paused ? "Play animation" : "Pause animation"}
        >
          {paused ? (
            <Play size={11} strokeWidth={1.75} aria-hidden="true" />
          ) : (
            <Pause size={11} strokeWidth={1.75} aria-hidden="true" />
          )}
        </button>
      )}
    </section>
  );
}
