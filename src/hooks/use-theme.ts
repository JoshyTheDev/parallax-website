import { useEffect, useState } from "react";
import { SITE } from "@/config/site";

export function useTheme() {
  // Dark is the default. The system setting is not followed, only a saved choice.
  const [night, setNight] = useState(
    document.documentElement.dataset.theme !== "light",
  );

  useEffect(() => {
    document.documentElement.dataset.theme = night ? "dark" : "light";
  }, [night]);

  function toggleTheme() {
    const next = !night;
    try {
      localStorage.setItem(SITE.themePreferenceKey, next ? "dark" : "light");
    } catch {}

    setNight(next);
  }

  return { night, toggleTheme };
}
