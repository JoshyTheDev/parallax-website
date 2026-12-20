import { useEffect, useState } from "react";
import { SITE } from "../content/site";

export function useTheme() {
  const [night, setNight] = useState(
    document.documentElement.dataset.theme === "dark",
  );

  useEffect(() => {
    const media = matchMedia("(prefers-color-scheme: dark)");
    function sync() {
      try {
        if (localStorage.getItem(SITE.themePreferenceKey)) return;
      } catch {}
      setNight(media.matches);
    }
    media.addEventListener("change", sync);
    return () => media.removeEventListener("change", sync);
  }, []);

  useEffect(() => {
    document.documentElement.dataset.theme = night ? "dark" : "light";
  }, [night]);

  function toggleTheme() {
    const next = !night;
    setNight(next);
    try {
      localStorage.setItem(SITE.themePreferenceKey, next ? "dark" : "light");
    } catch {}
  }

  return { night, toggleTheme };
}
