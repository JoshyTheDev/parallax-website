import { useEffect, useState } from "react";

export function useScrollSection(install: boolean) {
  const [active, activate] = useState(install ? 2 : 0);

  useEffect(() => {
    if (install) return;
    const method = document.getElementById("how");
    const quickStart = document.querySelector(".start");
    if (!method || !quickStart) return;

    const landmarks = [method, quickStart];
    let limits: number[] = [];
    function update() {
      const y = scrollY + Math.max(122, innerHeight * 0.31);
      const bottom =
        scrollY + innerHeight >= document.documentElement.scrollHeight - 2;
      activate(bottom || y >= limits[1] ? 2 : y >= limits[0] ? 1 : 0);
    }
    function measure() {
      limits = landmarks.map((el) => el.getBoundingClientRect().top + scrollY);
      update();
    }

    const observer = new ResizeObserver(measure);
    observer.observe(document.body);
    addEventListener("scroll", update, { passive: true });
    measure();
    return () => {
      observer.disconnect();
      removeEventListener("scroll", update);
    };
  }, [install]);

  return active;
}
