import { useState } from "react";
import "./Field.css";
import field from "../../content/field.json";
import { workflow } from "../../content/home";
import { projectFieldPosition } from "../../lib/projection";

const positions = field.map((d) => ({
  ...d,
  ...projectFieldPosition(d.ra, d.dec),
}));
export function Field() {
  const [step, choose] = useState(2);
  return (
    <section id="how" className="wrap field">
      <div>
        <h1>Searching a survey archive</h1>
        <p>
          Pan-STARRS1 and ZTF revisit the same regions of sky. Parallax searches
          small patches of those archived images, checks moving sources against
          known objects and saves measurements for review.
        </p>
        <div className="workflow">
          {workflow.map(([title, body], i) => (
            <div key={title}>
              <button
                aria-expanded={step === i}
                aria-controls={"stage" + i}
                onClick={() => choose(i)}
              >
                <span>0{i + 1}</span>
                {title}
              </button>
              <div
                className="explanation"
                id={"stage" + i}
                aria-hidden={step !== i}
              >
                <div>
                  <p>{body}</p>
                </div>
              </div>
            </div>
          ))}
        </div>
      </div>
      <figure>
        <svg viewBox="0 0 520 380" role="img" aria-label={workflow[step][1]}>
          <defs>
            <pattern
              id="grid"
              width="41"
              height="41"
              patternUnits="userSpaceOnUse"
            >
              <path
                d="M0 41V0H41"
                fill="none"
                stroke="currentColor"
                opacity=".15"
              />
            </pattern>
          </defs>
          <rect width="520" height="380" fill="url(#grid)" />
          {positions.map(({ x, y, status }, i) => {
            const linked = status.startsWith("T");
            const screened = status === "static" || status === "bright_halo";
            return (
              <circle
                key={i}
                cx={x}
                cy={y}
                r={step >= 2 && linked ? 4 : 2.4}
                fill={step >= 2 && linked ? "var(--gold)" : "currentColor"}
                opacity={
                  step && screened ? 0.08 : step >= 2 && !linked ? 0.22 : 0.94
                }
              />
            );
          })}
          {["T001", "T002"].map((id, i) => {
            const members = positions
              .filter((p) => p.status === id)
              .sort((a, b) => a.x - b.x);
            const end = members[3];
            return (
              <g key={id} opacity={step >= 2 ? 1 : 0}>
                <polyline
                  pathLength={1}
                  strokeDasharray="1"
                  strokeDashoffset={step >= 2 ? 0 : 1}
                  points={members.map((p) => p.x + "," + p.y).join(" ")}
                  stroke="var(--gold)"
                  fill="none"
                />
                <text
                  x={end.x + 12}
                  y={end.y + 6}
                  fontSize="15"
                  fill="currentColor"
                >
                  {step === 3 ? (i ? "Candidate" : "764647") : id}
                </text>
              </g>
            );
          })}
        </svg>
        <figcaption>
          Pan-STARRS1 DR2 · 13 Sep 2010 <span>North ↑　East ←</span>
        </figcaption>
      </figure>
    </section>
  );
}
