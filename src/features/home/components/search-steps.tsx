import { useRef, type ReactNode } from "react";
import { useInView } from "@/hooks/use-in-view";
import { ExposureCanvas } from "./exposure-canvas";
import { COMPARISON_FIELD, type Box, type Point } from "./synthetic-sky";

const { flaws: FLAWS, sources: SOURCES, track: TRACK } = COMPARISON_FIELD;

// Every strip shows the same part of the synthetic field used in the comparison
// above, so positions line up from one step to the next.
const STRIP: Box = { x: 300, y: 244, width: 920, height: 204 };
const VIEW_BOX = `${STRIP.x} ${STRIP.y} ${STRIP.width} ${STRIP.height}`;

// Keeps rings from being cut off at the edge of a strip.
const EDGE = 10;

const inStrip = ({ x, y }: Point) =>
  x > STRIP.x + EDGE &&
  x < STRIP.x + STRIP.width - EDGE &&
  y > STRIP.y + EDGE &&
  y < STRIP.y + STRIP.height - EDGE;

const stationary = SOURCES.filter(inStrip);
const flaws = FLAWS.flat().filter(inStrip);

const first = TRACK[0];
const last = TRACK[TRACK.length - 1];
const slope = (last.y - first.y) / (last.x - first.x);
const pathY = (x: number) => first.y + (x - first.x) * slope;
const stripEnd = STRIP.x + STRIP.width;

const track = (
  <>
    <path
      className="mark-track"
      d={`M${first.x} ${first.y}L${last.x} ${last.y}`}
    />
    {TRACK.map(({ x, y }) => (
      <circle className="mark-point" cx={x} cy={y} r={5.5} key={x} />
    ))}
  </>
);

const rings = (points: Point[], className: string) =>
  points.map(({ x, y }) => (
    <circle className={className} cx={x} cy={y} r={9.5} key={`${x}-${y}`} />
  ));

type Step = {
  title: string;
  body: string;
  label: string;
  image?: boolean;
  drawing: ReactNode;
};

const steps: Step[] = [
  {
    title: "Measure every point of light",
    body: "Each image is measured separately. Stars, galaxies and flaws are all recorded.",
    label: "A strip of sky with every point of light circled.",
    image: true,
    drawing: (
      <>
        {rings(stationary, "mark-ring")}
        {rings(FLAWS[0].filter(inStrip), "mark-ring")}
        {rings([first], "mark-ring")}
      </>
    ),
  },
  {
    title: "Set aside whatever stays still",
    body: "Anything that appears at the same position in another image is treated as a star or galaxy.",
    label:
      "The same strip with the stars faded, leaving a few flaws and four positions of the moving object.",
    drawing: (
      <>
        {stationary.map(({ x, y }) => (
          <circle
            className="mark-faded"
            cx={x}
            cy={y}
            r={2.75}
            key={`${x}-${y}`}
          />
        ))}
        {rings(stationary, "mark-leaving")}
        {rings(flaws, "mark-ring")}
        {rings(TRACK, "mark-ring")}
      </>
    ),
  },
  {
    title: "Join the points that move together",
    body: "Over a short time an asteroid moves in a nearly straight line at a steady speed. Stray flaws rarely fit that pattern.",
    label: "Four evenly spaced points joined by a straight line.",
    drawing: (
      <>
        {flaws.map(({ x, y }) => (
          <circle
            className="mark-faded"
            cx={x}
            cy={y}
            r={2.75}
            key={`${x}-${y}`}
          />
        ))}
        {track}
      </>
    ),
  },
  {
    title: "Compare the track with known asteroids",
    body: "A match may add an earlier observation to that asteroid’s record. A track with no match is kept as an unconfirmed candidate.",
    label:
      "The joined points lying along the predicted path of a known asteroid.",
    drawing: (
      <>
        <path
          className="mark-predicted"
          d={`M${STRIP.x} ${pathY(STRIP.x)}L${stripEnd} ${pathY(stripEnd)}`}
        />
        {track}
        <text x={846} y={pathY(846) + 52} textAnchor="middle">
          Predicted path
        </text>
      </>
    ),
  },
];

// Each strip plays its step once, when it is first scrolled into view.
function SearchStep({ step }: { step: Step }) {
  const stripRef = useRef<HTMLDivElement>(null);
  const seen = useInView(stripRef, { threshold: 0.7, once: true });

  return (
    <li>
      <div className="search-steps__copy">
        <h3>{step.title}</h3>
        <p>{step.body}</p>
      </div>
      <div className="search-steps__strip" data-seen={seen} ref={stripRef}>
        {step.image && (
          <ExposureCanvas field={COMPARISON_FIELD} index={0} box={STRIP} />
        )}
        <svg
          viewBox={VIEW_BOX}
          preserveAspectRatio="xMidYMid slice"
          role="img"
          aria-label={step.label}
        >
          {step.drawing}
        </svg>
      </div>
    </li>
  );
}

export function SearchSteps() {
  return (
    <ol className="search-steps">
      {steps.map((step) => (
        <SearchStep step={step} key={step.title} />
      ))}
    </ol>
  );
}
