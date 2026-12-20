import light from "@/assets/brand/parallax-wordmark-compact-light.svg";
import dark from "@/assets/brand/parallax-wordmark-compact-dark.svg";
import { SITE } from "@/config/site";
import "./logo.css";

export function Logo() {
  return (
    <a className="logo" href={SITE.homePage} aria-label="Parallax home">
      {/* Keep both variants available; CSS selects one from the active theme. */}
      <img className="day" src={light} alt="" aria-hidden="true" />
      <img className="night" src={dark} alt="" aria-hidden="true" />
    </a>
  );
}
