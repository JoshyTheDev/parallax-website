import { useEffect, useState, type RefObject } from "react";

type Options = {
  // Share of the element that has to be visible.
  threshold?: number;
  // Stay true after the element has been seen for the first time.
  once?: boolean;
};

export function useInView(
  ref: RefObject<Element | null>,
  { threshold = 0.4, once = false }: Options = {},
) {
  const [inView, setInView] = useState(false);

  useEffect(() => {
    if (!ref.current) return;
    const observer = new IntersectionObserver(
      ([entry]) => {
        setInView(entry.isIntersecting);
        if (once && entry.isIntersecting) observer.disconnect();
      },
      { threshold },
    );
    observer.observe(ref.current);
    return () => observer.disconnect();
  }, [ref, threshold, once]);

  return inView;
}
