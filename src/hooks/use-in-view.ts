import { useEffect, useState, type RefObject } from "react";

type Options = {
  // Share of the element that has to be visible.
  threshold?: number;
  // Stay true after the element has been seen for the first time. This is for
  // entrance drawings, so with reduced motion it is true from the start.
  once?: boolean;
};

export function useInView(
  ref: RefObject<Element | null>,
  { threshold = 0.4, once = false }: Options = {},
) {
  const [inView, setInView] = useState(
    () => once && window.matchMedia("(prefers-reduced-motion: reduce)").matches,
  );

  // Settled by reduced motion or by an earlier sighting.
  const settled = once && inView;

  useEffect(() => {
    if (!ref.current || settled) return;
    const observer = new IntersectionObserver(
      ([entry]) => {
        setInView(entry.isIntersecting);
      },
      { threshold },
    );
    observer.observe(ref.current);
    return () => observer.disconnect();
  }, [ref, threshold, settled]);

  return inView;
}
