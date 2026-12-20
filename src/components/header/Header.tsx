import { ArrowUpRight, Moon, Sun } from "lucide-react";
import "./Header.css";
import { Logo } from "../logo/Logo";
import { useTheme } from "../../hooks/useTheme";
import { useScrollSection } from "../../hooks/useScrollSection";
import { SITE } from "../../content/site";

type HeaderProps = {
  install: boolean;
};
export function Header({ install }: HeaderProps) {
  const { night, toggleTheme } = useTheme();
  const active = useScrollSection(install);
  return (
    <header>
      <div className="wrap bar">
        <Logo />
        <nav data-current={active}>
          {["Observations", "Method", "Install"].map((label, i) => (
            <a
              key={label}
              aria-current={i === active ? "page" : undefined}
              href={
                i === 2
                  ? SITE.installPage
                  : (install ? SITE.homePage : "") + (i ? "#how" : "#content")
              }
            >
              {label}
            </a>
          ))}
        </nav>
        <div className="tools">
          <a href={`${SITE.repoUrl}/tree/main`}>
            GitHub <ArrowUpRight />
          </a>
          <button
            aria-label={"Use " + (night ? "light" : "dark") + " theme"}
            onClick={toggleTheme}
          >
            {night ? <Sun /> : <Moon />}
          </button>
        </div>
      </div>
    </header>
  );
}
