import { useEffect, useRef, useState } from "react";
import {
  drawExposure,
  EXPOSURES,
  type Box,
  type SyntheticField,
} from "./synthetic-sky";

const readLight = () => document.documentElement.dataset.theme === "light";

type ExposureCanvasProps = {
  field: SyntheticField;
  index: number;
  box?: Box;
  className?: string;
};

export function ExposureCanvas({
  field,
  index,
  box = field.box,
  className = "",
}: ExposureCanvasProps) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [light, setLight] = useState(readLight);

  useEffect(() => {
    const observer = new MutationObserver(() => setLight(readLight()));
    observer.observe(document.documentElement, {
      attributes: true,
      attributeFilter: ["data-theme"],
    });
    return () => observer.disconnect();
  }, []);

  useEffect(() => {
    if (canvasRef.current)
      drawExposure(canvasRef.current, field, index, box, light);
  }, [field, index, box, light]);

  return (
    <canvas
      ref={canvasRef}
      className={`exposure ${className}`}
      aria-hidden="true"
    />
  );
}

type ExposureStackProps = {
  field: SyntheticField;
  exposure: number;
  previous: number;
};

// All four images of a field. The current one fades in over the previous one.
export function ExposureStack({
  field,
  exposure,
  previous,
}: ExposureStackProps) {
  return EXPOSURES.map((index) => (
    <ExposureCanvas
      field={field}
      index={index}
      className={
        index === exposure
          ? "exposure--current"
          : index === previous
            ? "exposure--previous"
            : "exposure--hidden"
      }
      key={index}
    />
  ));
}
