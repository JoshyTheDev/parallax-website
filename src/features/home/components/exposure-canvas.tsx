import { useEffect, useRef, useState } from "react";
import { drawExposure, type Box } from "./synthetic-sky";

const readLight = () => document.documentElement.dataset.theme === "light";

type ExposureCanvasProps = { index: number; box: Box; className?: string };

export function ExposureCanvas({
  index,
  box,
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
    if (canvasRef.current) drawExposure(canvasRef.current, index, box, light);
  }, [index, box, light]);

  return (
    <canvas
      ref={canvasRef}
      className={`exposure ${className}`}
      aria-hidden="true"
    />
  );
}
