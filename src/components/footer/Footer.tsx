import { ArrowRight, ArrowUpRight } from "lucide-react";
import "./Footer.css";
import { Logo } from "../logo/Logo";
import { SITE } from "../../content/site";

type FooterProps = {
  install: boolean;
};

export function Footer({ install }: FooterProps) {
  return (
    <footer className="wrap">
      <Logo />
      <span>Open-source asteroid research</span>
      <a href={`${SITE.repoUrl}/releases/tag/${SITE.releaseTag}`}>
        Release {SITE.releaseTag} <ArrowUpRight />
      </a>
      <a
        className="btn"
        href={install ? SITE.homePage : `${SITE.installPage}#real-data`}
      >
        {install ? "Observations" : "Reproduce this result"}
        <ArrowRight />
      </a>
    </footer>
  );
}
