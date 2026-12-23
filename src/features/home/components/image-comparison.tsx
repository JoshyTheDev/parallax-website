import {
  useEffect,
  useRef,
  useState,
  type CSSProperties,
  type KeyboardEvent,
  type MouseEvent,
} from "react";
import { useInView } from "@/hooks/use-in-view";
import { ExposureStack } from "./exposure-canvas";
import { COMPARISON_FIELD, EXPOSURES, type Point } from "./synthetic-sky";

const {
  box: FIELD,
  flaws: FLAWS,
  sources: SOURCES,
  track: TRACK,
} = COMPARISON_FIELD;

type Feedback = {
  verdict?: "Correct" | "Not this one" | "Here it is";
  text: string;
  // Where a wrong selection was made.
  mark?: Point;
};

const PROMPT: Feedback = { text: "Select the point that moves." };
const WHY =
  "This point shifts by the same amount from image to image while every star stays in place.";
const STAR = "It stays in the same place in all four images.";
const FLAW = "It appears in only one image, so it is a flaw.";
const EMPTY = "That part of the image is empty.";

// How far the keyboard crosshair moves per key press, in field units.
const NUDGE = 14;
const LARGE_NUDGE = 70;
const DIRECTIONS: Record<string, Point> = {
  ArrowLeft: { x: -1, y: 0 },
  ArrowRight: { x: 1, y: 0 },
  ArrowUp: { x: 0, y: -1 },
  ArrowDown: { x: 0, y: 1 },
};

const clamp = (value: number, low: number, high: number) =>
  Math.min(high, Math.max(low, value));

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
  const [feedback, setFeedback] = useState(PROMPT);
  const [cursor, setCursor] = useState<Point>({
    x: FIELD.width / 2,
    y: FIELD.height / 2,
  });
  const untouched = feedback === PROMPT;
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
  function reveal(from: number, verdict: Feedback["verdict"]) {
    setFeedback({ verdict, text: WHY });
    if (prefersReducedMotion()) {
      setSequence((state) => ({
        ...state,
        phase: "done",
        marked: [...EXPOSURES],
      }));
      return;
    }
    pauseAfterRef.current ||= !playing;
    setPlaying(true);
    setSequence((state) => ({
      exposure: from,
      previous: state.exposure === from ? state.previous : state.exposure,
      phase: "tracking",
      marked: [from],
    }));
  }

  function reset() {
    if (untouched) return;
    restorePause();
    setFeedback(PROMPT);
    setSequence((state) => ({ ...state, phase: "searching", marked: [] }));
  }

  function inspect(point: Point) {
    if (found) return;
    const near = (target: Point, reach: number) =>
      Math.hypot(target.x - point.x, target.y - point.y) < reach;
    // While playing, a click can land just after the point has moved on.
    const hit = (running ? [exposure, previous] : [exposure]).find((index) =>
      near(TRACK[index], 22),
    );
    if (hit !== undefined) {
      reveal(hit, "Correct");
      return;
    }
    const text = FLAWS[exposure].some((flaw) => near(flaw, 14))
      ? FLAW
      : SOURCES.some((source) => near(source, 16))
        ? STAR
        : EMPTY;
    setFeedback({ verdict: "Not this one", text, mark: point });
  }

  function onPlateClick(event: MouseEvent<SVGSVGElement>) {
    const matrix = event.currentTarget.getScreenCTM();
    if (!matrix) return;
    const { x, y } = new DOMPoint(event.clientX, event.clientY).matrixTransform(
      matrix.inverse(),
    );
    inspect({ x, y });
  }

  function onPlateKeyDown(event: KeyboardEvent<HTMLDivElement>) {
    if (event.ctrlKey || event.metaKey || event.altKey) return;
    const direction = DIRECTIONS[event.key];
    const image = Number(event.key) - 1;
    if (direction) {
      const { width, height } = event.currentTarget.getBoundingClientRect();
      // Narrow screens crop the field, so keep the crosshair in the part shown.
      const scale = Math.max(width / FIELD.width, height / FIELD.height);
      const reach = Math.min(FIELD.width, width / scale) / 2;
      const middle = FIELD.width / 2;
      const step = event.shiftKey ? LARGE_NUDGE : NUDGE;
      setCursor(({ x, y }) => ({
        x: clamp(x + direction.x * step, middle - reach, middle + reach),
        y: clamp(y + direction.y * step, 0, FIELD.height),
      }));
    } else if (event.key === "Enter" || event.key === " ") {
      inspect(cursor);
    } else if (image >= 0 && image <= LAST) {
      choose(image);
    } else {
      return;
    }
    event.preventDefault();
  }

  return (
    <div className="comparison">
      <div
        className="comparison__plate"
        ref={plateRef}
        role="application"
        aria-label="Star field: find the moving point"
        aria-describedby="comparison-keys"
        tabIndex={0}
        onKeyDown={onPlateKeyDown}
      >
        <ExposureStack
          field={COMPARISON_FIELD}
          exposure={exposure}
          previous={previous}
        />
        <svg
          viewBox={VIEW_BOX}
          preserveAspectRatio="xMidYMid slice"
          role="img"
          aria-label={`Synthetic telescope image ${exposure + 1} of 4, showing a field of stars${found ? " with the moving point and its track marked" : ""}.`}
          onClick={onPlateClick}
        >
          <path
            className="comparison__cursor"
            d="M-22 0H-8M8 0H22M0 -22V-8M0 8V22"
            transform={`translate(${cursor.x} ${cursor.y})`}
          />
          {feedback.mark && (
            <g
              transform={`translate(${feedback.mark.x} ${feedback.mark.y})`}
              key={`${feedback.mark.x}-${feedback.mark.y}`}
            >
              <path className="mark-wrong" d="M-7 -7L7 7M7 -7L-7 7" />
            </g>
          )}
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
      <div className="comparison__caption">
        <p className="comparison__message" role="status">
          <span
            data-correct={feedback.verdict !== "Not this one"}
            key={`${feedback.verdict}-${feedback.text}`}
          >
            {feedback.verdict && <strong>{feedback.verdict}.</strong>}{" "}
            {feedback.text}
          </span>
        </p>
        <p className="note">
          Synthetic images made for this demonstration. They do not show real
          sky.
        </p>
      </div>
      <p className="comparison__keys" id="comparison-keys">
        Arrow keys move the crosshair, with Shift for larger steps. Enter
        selects. Number keys 1 to 4 change the image.
      </p>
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
        <button
          type="button"
          className="control-button"
          onClick={togglePlaying}
        >
          {playing ? "Pause" : "Play"}
        </button>
        <div className="comparison__answer">
          <button
            type="button"
            className="control-button"
            aria-disabled={untouched}
            onClick={reset}
          >
            Reset
          </button>
          <button
            type="button"
            className="control-button control-button--strong"
            onClick={() => reveal(0, "Here it is")}
          >
            Show me
          </button>
        </div>
      </div>
    </div>
  );
}
