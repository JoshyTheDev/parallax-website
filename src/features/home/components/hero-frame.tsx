import { useEffect, useRef, useState } from "react";
import { useInView } from "@/hooks/use-in-view";
import { ExposureStack } from "./exposure-canvas";
import { EXPOSURES, HERO_FIELD } from "./synthetic-sky";

const STEP_MS = 1100;
const LAST = EXPOSURES.length - 1;
const { box, track } = HERO_FIELD;

// A small preview of the idea behind the project. It starts on the last image,
// so a still frame already shows the point and where it has been.
export function HeroFrame({ playing }: { playing: boolean }) {
  const frameRef = useRef<HTMLDivElement>(null);
  const inView = useInView(frameRef);
  const running = playing && inView;
  const [{ exposure, previous }, setImages] = useState({
    exposure: LAST,
    previous: LAST,
  });

  useEffect(() => {
    if (!running) return;
    const timer = window.setInterval(() => {
      setImages(({ exposure: current }) => ({
        exposure: (current + 1) % EXPOSURES.length,
        previous: current,
      }));
    }, STEP_MS);
    return () => window.clearInterval(timer);
  }, [running]);

  return (
    <figure className="hero-frame">
      <div className="hero-frame__image" ref={frameRef}>
        <ExposureStack
          field={HERO_FIELD}
          exposure={exposure}
          previous={previous}
        />
        <svg
          viewBox={`0 0 ${box.width} ${box.height}`}
          preserveAspectRatio="xMidYMid slice"
          aria-hidden="true"
        >
          {track.map(({ x, y }, index) => (
            <circle
              className="hero-frame__trail"
              cx={x}
              cy={y}
              r={3.5}
              data-shown={index < exposure}
              key={x}
            />
          ))}
          <g
            className={`tracking__ring${exposure === 0 && previous === LAST ? " tracking__ring--return" : ""}`}
            style={{
              transform: `translate(${track[exposure].x}px, ${track[exposure].y}px)`,
            }}
          >
            <circle className="mark-current" r={12} />
          </g>
        </svg>
      </div>
      <figcaption>
        One patch of sky in four synthetic images. The circled point is moving.
      </figcaption>
    </figure>
  );
}
