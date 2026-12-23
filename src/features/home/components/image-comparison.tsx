import {
  useEffect,
  useRef,
  useState,
  type CSSProperties,
  type MouseEvent,
} from "react";
import { useInView } from "@/hooks/use-in-view";
import { ExposureCanvas } from "./exposure-canvas";
import { EXPOSURES, FIELD, FLAWS, SOURCES, TRACK } from "./synthetic-sky";

const PROMPT = "Select the point that moves.";
const FOUND =
  "This is the one. It moves the same distance each time while the stars stay put.";
const STAR = "That one stays in the same place in all four images.";
const FLAW = "That mark appears in only one image, so it is a flaw.";

const STEP_MS = 850;
const VIEW_BOX = `0 0 ${FIELD.width} ${FIELD.height}`;

const prefersReducedMotion = () =>
  window.matchMedia("(prefers-reduced-motion: reduce)").matches;

// After the point is found, a ring follows it through all four images. When the
// sequence returns to the first image, the line is drawn along the same path.
type Phase = "searching" | "tracking" | "drawing" | "done";

type Sequence = {
  exposure: number;
  // The previous image stays underneath while the current one fades in.
  previous: number;
  phase: Phase;
  // Images in which the ring has marked the point.
  marked: number[];
};

const LAST = EXPOSURES.length - 1;

function moveTo(state: Sequence, exposure: number): Sequence {
  let { phase, marked } = state;
  if (phase === "tracking") {
    if (exposure === 0 && marked.length === EXPOSURES.length) phase = "drawing";
    else if (!marked.includes(exposure)) marked = [...marked, exposure];
  } else if (phase === "drawing" && exposure === LAST) {
    phase = "done";
  }
  return { exposure, previous: state.exposure, phase, marked };
}

export function ImageComparison() {
  const plateRef = useRef<HTMLDivElement>(null);
  const inView = useInView(plateRef);
  const [{ exposure, previous, phase, marked }, setSequence] =
    useState<Sequence>({
      exposure: 0,
      previous: 0,
      phase: "searching",
      marked: [],
    });
  const found = phase !== "searching";
  const [message, setMessage] = useState(PROMPT);
  // The visitor's choice. The images only advance while they are also in view.
  const [playing, setPlaying] = useState(() => !prefersReducedMotion());
  // Set when the images were paused before the answer started them playing.
  const pauseAfterRef = useRef(false);
  const running = playing && inView;

  // Restarting on each phase gives the ring a full step on its first image.
  useEffect(() => {
    if (!running) return;
    const timer = window.setInterval(() => {
      setSequence((state) =>
        moveTo(state, (state.exposure + 1) % EXPOSURES.length),
      );
    }, STEP_MS);
    return () => window.clearInterval(timer);
  }, [running, phase]);

  function restorePause() {
    if (pauseAfterRef.current) setPlaying(false);
    pauseAfterRef.current = false;
  }

  useEffect(() => {
    if (phase === "done") restorePause();
  }, [phase]);

  function choose(index: number) {
    pauseAfterRef.current = false;
    setPlaying(false);
    setSequence((state) => moveTo(state, index));
  }

  function togglePlaying() {
    pauseAfterRef.current = false;
    setPlaying(!playing);
  }

  // Tracking starts from the given image. Reduced motion shows the result.
  function reveal(from: number) {
    setMessage(FOUND);
    if (prefersReducedMotion()) {
      setSequence((state) => ({
        ...state,
        phase: "done",
        marked: [...EXPOSURES],
      }));
      return;
    }
    pauseAfterRef.current = !playing;
    setPlaying(true);
    setSequence((state) => ({
      exposure: from,
      previous: state.exposure === from ? state.previous : state.exposure,
      phase: "tracking",
      marked: [from],
    }));
  }

  function reset() {
    restorePause();
    setMessage(PROMPT);
    setSequence((state) => ({ ...state, phase: "searching", marked: [] }));
  }

  function inspect(event: MouseEvent<SVGSVGElement>) {
    const matrix = event.currentTarget.getScreenCTM();
    if (!matrix || found) return;
    const point = new DOMPoint(event.clientX, event.clientY).matrixTransform(
      matrix.inverse(),
    );
    const near = (target: { x: number; y: number }, reach: number) =>
      Math.hypot(target.x - point.x, target.y - point.y) < reach;
    // While playing, a click can land just after the point has moved on.
    const hit = (running ? [exposure, previous] : [exposure]).find((index) =>
      near(TRACK[index], 22),
    );
    if (hit !== undefined) reveal(hit);
    else if (FLAWS[exposure].some((flaw) => near(flaw, 14))) setMessage(FLAW);
    else if (SOURCES.some((source) => near(source, 16))) setMessage(STAR);
    else setMessage(PROMPT);
  }

  return (
    <div className="comparison">
      <div className="comparison__plate" ref={plateRef}>
        {EXPOSURES.map((index) => (
          <ExposureCanvas
            index={index}
            box={FIELD}
            className={
              index === exposure
                ? "exposure--current"
                : index === previous
                  ? "exposure--previous"
                  : "exposure--hidden"
            }
            key={index}
          />
        ))}
        <svg
          viewBox={VIEW_BOX}
          preserveAspectRatio="xMidYMid slice"
          role="img"
          aria-label={`Synthetic telescope image ${exposure + 1} of 4, showing a field of stars${found ? " with the moving point and its track marked" : ""}.`}
          onClick={inspect}
        >
          {found && (
            <g
              className="tracking"
              data-phase={phase}
              style={{ "--pass": `${LAST * STEP_MS}ms` } as CSSProperties}
            >
              <path
                className="mark-track"
                d={`M${TRACK.map(({ x, y }) => `${x} ${y}`).join("L")}`}
              />
              {TRACK.map(({ x, y }, index) => (
                <circle
                  className="mark-other"
                  cx={x}
                  cy={y}
                  r={5}
                  data-shown={marked.includes(index) && index !== exposure}
                  key={x}
                />
              ))}
              <g
                className={`tracking__ring${exposure === 0 && previous === LAST ? " tracking__ring--return" : ""}`}
                style={{
                  transform: `translate(${TRACK[exposure].x}px, ${TRACK[exposure].y}px)`,
                }}
              >
                <circle className="mark-current" r={13} />
              </g>
            </g>
          )}
        </svg>
      </div>
      <div className="comparison__controls">
        <fieldset
          className="comparison__images"
          style={{ "--current": exposure } as CSSProperties}
        >
          <legend>Image</legend>
          {EXPOSURES.map((index) => (
            <label key={index}>
              <input
                type="radio"
                name="exposure"
                checked={exposure === index}
                onChange={() => choose(index)}
              />
              <span>{index + 1}</span>
            </label>
          ))}
        </fieldset>
        <button type="button" className="text-action" onClick={togglePlaying}>
          {playing ? "Pause" : "Play"}
        </button>
        <p className="comparison__message" role="status">
          <span key={message}>{message}</span>
        </p>
        <button
          type="button"
          className="text-action comparison__answer"
          onClick={found ? reset : () => reveal(0)}
        >
          {found ? "Start again" : "Show me"}
        </button>
      </div>
    </div>
  );
}
