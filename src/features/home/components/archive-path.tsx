import { useRef, type CSSProperties } from "react";
import { useInView } from "@/hooks/use-in-view";

// An asteroid's path, drawn from the foot of the hero down around the opening
// text. Coordinates are percentages of the figure, so the line and its markers
// stay together at any size.

const ELLIPSE = { cx: 6, cy: 10, rx: 72, ry: 80 };

function pointAt(degrees: number) {
  const angle = (degrees * Math.PI) / 180;
  return {
    x: ELLIPSE.cx + ELLIPSE.rx * Math.cos(angle),
    y: ELLIPSE.cy + ELLIPSE.ry * Math.sin(angle),
  };
}

function arc(from: number, to: number) {
  const start = pointAt(from);
  const end = pointAt(to);
  return `M${start.x} ${start.y}A${ELLIPSE.rx} ${ELLIPSE.ry} 0 0 1 ${end.x} ${end.y}`;
}

const START = -8;
const END = 112;
const DISCOVERY = 58;
const markers = [
  { angle: 7, label: "Photographed, but not noticed" },
  { angle: 19 },
  { angle: 36 },
  { angle: DISCOVERY, label: "Discovered", known: true },
];

export function ArchivePath() {
  const figureRef = useRef<HTMLElement>(null);
  const seen = useInView(figureRef, { threshold: 0.25, once: true });

  return (
    <figure className="archive-path" data-seen={seen} ref={figureRef}>
      <svg
        viewBox="0 0 100 100"
        preserveAspectRatio="none"
        role="img"
        aria-label="An asteroid's path over time. Three earlier points mark images in which it was photographed but not noticed. A later point marks its discovery, after which its path is known."
      >
        {/* The mask is drawn along the path, which reveals the dotted line. */}
        <mask
          id="archive-path-reveal"
          maskUnits="userSpaceOnUse"
          x="-10"
          y="-10"
          width="120"
          height="120"
        >
          <path
            className="archive-path__reveal"
            pathLength={1}
            d={arc(START, END)}
          />
        </mask>
        <g mask="url(#archive-path-reveal)">
          <path className="archive-path__before" d={arc(START, DISCOVERY)} />
          <path className="archive-path__after" d={arc(DISCOVERY, END)} />
        </g>
      </svg>
      {markers.map(({ angle, label, known }) => {
        const { x, y } = pointAt(angle);
        return (
          <span
            className={`archive-path__marker${known ? " archive-path__marker--known" : ""}`}
            style={
              {
                left: `${x}%`,
                top: `${y}%`,
                "--at": (angle - START) / (END - START),
              } as CSSProperties
            }
            key={angle}
            aria-hidden="true"
          >
            {label && <span className="archive-path__label">{label}</span>}
          </span>
        );
      })}
    </figure>
  );
}
