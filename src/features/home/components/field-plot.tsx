import { useRef } from "react";
import { CANDIDATE } from "@/config/candidate";
import { useInView } from "@/hooks/use-in-view";
import field from "../data/pan-starrs-field.json";
import {
  FIELD_PROJECTION,
  projectFieldPosition,
} from "../utils/project-field-position";

// Detections from the public example, measured in four Pan-STARRS1 images taken
// on 13 September 2010. East is left and north is up.
const detections = field.map(({ ra, dec, status }) => ({
  ...projectFieldPosition(ra, dec),
  status,
}));

const others = detections.filter(({ status }) => !status.startsWith("T"));
// Members are stored in the order the images were taken.
const known = detections.filter(({ status }) => status === "T001");
const candidate = detections.filter(({ status }) => status === "T002");
const [excluded, ...retained] = known;

const SCALE_ARCSECONDS = 20;
const scaleLength = (SCALE_ARCSECONDS / 3600) * FIELD_PROJECTION.scale;

const line = (points: { x: number; y: number }[]) =>
  `M${points.map(({ x, y }) => `${x} ${y}`).join("L")}`;

export function FieldPlot() {
  const plotRef = useRef<HTMLElement>(null);
  const seen = useInView(plotRef, { once: true });

  return (
    <figure className="field-plot" data-seen={seen} ref={plotRef}>
      <svg
        viewBox="86 2 356 374"
        role="img"
        aria-label={`Positions measured in four Pan-STARRS1 images from 13 September 2010. Most points are scattered. Four in a line match ${CANDIDATE.name}, ${CANDIDATE.description}, and the first of these is excluded. A second line of four near the top is unidentified and also unconfirmed.`}
      >
        {others.map(({ x, y }, index) => (
          <circle
            className="field-plot__other"
            cx={x}
            cy={y}
            r={1.5}
            key={index}
          />
        ))}
        <path className="field-plot__candidate-line" d={line(candidate)} />
        {candidate.map(({ x, y }) => (
          <circle
            className="field-plot__candidate"
            cx={x}
            cy={y}
            r={2.2}
            key={x}
          />
        ))}
        <path
          className="field-plot__excluded-line"
          d={line([excluded, retained[0]])}
        />
        <path className="field-plot__known-line" d={line(retained)} />
        <circle
          className="field-plot__excluded"
          cx={excluded.x}
          cy={excluded.y}
          r={3}
        />
        {retained.map(({ x, y }) => (
          <circle className="field-plot__known" cx={x} cy={y} r={3} key={x} />
        ))}
        <text
          className="field-plot__name"
          x={retained[2].x + 9}
          y={retained[2].y + 4}
        >
          Asteroid {CANDIDATE.number}
          <tspan
            className="field-plot__status"
            x={retained[2].x + 9}
            dy="1.35em"
          >
            {CANDIDATE.label}
          </tspan>
        </text>
        <text x={excluded.x - 1} y={excluded.y - 9} textAnchor="middle">
          Excluded
        </text>
        <text x={candidate[1].x} y={16} textAnchor="middle">
          Unidentified track, unconfirmed
        </text>
        <path className="field-plot__scale" d={`M92 362v6h${scaleLength}v-6`} />
        <text x={92 + scaleLength + 8} y={370}>
          {SCALE_ARCSECONDS} arcseconds
        </text>
      </svg>
      <figcaption>
        Every point is a real measurement from one of four Pan-STARRS1 images
        taken on 13 September 2010. North is up and east is left. The upper
        track has not been identified. <a href="data.html">About the data</a>
      </figcaption>
    </figure>
  );
}
