import { MarkGithubIcon } from "@primer/octicons-react";
import { ArrowUpRight, Menu, Moon, Sun, X } from "lucide-react";
import { useEffect, useMemo, useRef, useState } from "react";
import { GITHUB_LINK, NAV_LINKS } from "@/config/site";
import { Logo } from "@/components/logo/logo";
import { useTheme } from "@/hooks/use-theme";
import "./header.css";

type HeaderProps = {
  activePage?: "home" | "install";
};

// The rim map for the liquid-glass filter. Displacement is zero across the middle
// of the glass and grows towards its edges, so the backdrop bends only where the
// glass curves over a rim, the way real glass refracts.
function rimShift(position: number, zone: number) {
  const edge = Math.min(position, 1 - position);
  if (edge >= zone) return 0;
  const t = 1 - edge / zone;
  const strength = t * t * (3 - 2 * t);
  return (position < 0.5 ? -1 : 1) * strength;
}

function createRimMap() {
  const width = 256;
  const height = 96;
  const canvas = document.createElement("canvas");
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext("2d");
  if (!ctx) return "";
  const image = ctx.createImageData(width, height);
  for (let y = 0; y < height; y++) {
    for (let x = 0; x < width; x++) {
      const i = (y * width + x) * 4;
      const dx = rimShift((x + 0.5) / width, 0.14);
      const dy = rimShift((y + 0.5) / height, 0.45);
      image.data[i] = 128 + 127 * dx;
      image.data[i + 1] = 128 + 127 * dy;
      image.data[i + 2] = 128;
      image.data[i + 3] = 255;
    }
  }
  ctx.putImageData(image, 0, 0);
  return canvas.toDataURL();
}

// SVG filter that warps the backdrop at the glass edges. Browsers that accept an
// SVG filter in backdrop-filter pick it up from the header styles.
function LiquidGlassFilter() {
  const rimMap = useMemo(() => createRimMap(), []);
  return (
    <svg
      className="liquid-glass-defs"
      aria-hidden="true"
      focusable="false"
      width="0"
      height="0"
    >
      <defs>
        <filter id="liquid-glass" colorInterpolationFilters="sRGB">
          <feImage href={rimMap} preserveAspectRatio="none" result="rim" />
          <feDisplacementMap
            in="SourceGraphic"
            in2="rim"
            scale="46"
            xChannelSelector="R"
            yChannelSelector="G"
          />
        </filter>
      </defs>
    </svg>
  );
}

export function Header({ activePage }: HeaderProps) {
  const { night, toggleTheme } = useTheme();
  const [animateThemeIcon, setAnimateThemeIcon] = useState(false);
  const [scrolled, setScrolled] = useState(() => window.scrollY > 24);
  const [menuOpen, setMenuOpen] = useState(false);
  const menuButtonRef = useRef<HTMLButtonElement>(null);
  const menuRef = useRef<HTMLElement>(null);

  useEffect(() => {
    const syncScroll = () => setScrolled(window.scrollY > 24);
    syncScroll();
    window.addEventListener("scroll", syncScroll, { passive: true });
    return () => window.removeEventListener("scroll", syncScroll);
  }, []);

  useEffect(() => {
    if (!menuOpen) return;
    const firstLink = menuRef.current?.querySelector<HTMLAnchorElement>("a");
    firstLink?.focus();
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        setMenuOpen(false);
        menuButtonRef.current?.focus();
      }
    };
    document.addEventListener("keydown", onKeyDown);
    return () => document.removeEventListener("keydown", onKeyDown);
  }, [menuOpen]);

  const nav = (
    <nav aria-label="Primary">
      {NAV_LINKS.map((link) => (
        <a
          key={link.id}
          aria-current={link.id === activePage ? "page" : undefined}
          href={link.href}
        >
          {link.label}
        </a>
      ))}
    </nav>
  );

  return (
    <>
      <LiquidGlassFilter />
      <header className={scrolled ? "header-scrolled" : undefined}>
        <div className="wrap bar">
          <Logo />
          {nav}
          <div className="tools">
            <a href={GITHUB_LINK.href} aria-label={GITHUB_LINK.label}>
              <MarkGithubIcon aria-hidden="true" />
              <span className="github-label">{GITHUB_LINK.label}</span>
              <ArrowUpRight className="github-external" aria-hidden="true" />
            </a>
            <button
              type="button"
              className="theme-toggle desktop-theme"
              aria-label={`Use ${night ? "light" : "dark"} theme`}
              onClick={() => {
                setAnimateThemeIcon(true);
                toggleTheme();
              }}
            >
              <span
                className={`theme-icon${animateThemeIcon ? " theme-icon-transition" : ""}`}
                key={night ? "sun" : "moon"}
                aria-hidden="true"
              >
                {night ? <Sun /> : <Moon />}
              </span>
            </button>
            <button
              ref={menuButtonRef}
              type="button"
              className="mobile-menu-toggle"
              aria-label={
                menuOpen ? "Close navigation menu" : "Open navigation menu"
              }
              aria-expanded={menuOpen}
              aria-controls="mobile-primary-navigation"
              onClick={() => setMenuOpen((open) => !open)}
            >
              {menuOpen ? (
                <X aria-hidden="true" />
              ) : (
                <Menu aria-hidden="true" />
              )}
            </button>
          </div>
        </div>
        <nav
          ref={menuRef}
          id="mobile-primary-navigation"
          className={`mobile-nav${menuOpen ? " mobile-nav-open" : ""}`}
          aria-label="Primary"
          aria-hidden={!menuOpen}
          inert={!menuOpen}
        >
          {NAV_LINKS.map((link) => (
            <a
              key={link.id}
              aria-current={link.id === activePage ? "page" : undefined}
              href={link.href}
              onClick={() => setMenuOpen(false)}
              tabIndex={menuOpen ? 0 : -1}
            >
              {link.label}
            </a>
          ))}
        </nav>
      </header>
    </>
  );
}
