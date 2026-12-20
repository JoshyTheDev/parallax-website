import light from "../../assets/brand/parallax-wordmark-compact-light.svg";
import dark from "../../assets/brand/parallax-wordmark-compact-dark.svg";
import "./Logo.css";

export function Logo() {
  return (
    <a href="index.html" aria-label="Parallax home">
      {/* Keep both variants available; CSS selects one from the active theme. */}
      <img className="day" src={light} alt="Parallax" />
      <img className="night" src={dark} alt="Parallax" />
    </a>
  );
}
