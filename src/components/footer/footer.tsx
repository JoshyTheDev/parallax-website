import { MarkGithubIcon } from "@primer/octicons-react";
import { GITHUB_LINK, NAV_LINKS, SITE } from "@/config/site";
import { Logo } from "@/components/logo/logo";
import "./footer.css";

export function Footer() {
  return (
    <footer className="site-footer">
      <div className="wrap">
        <div className="footer-main">
          <div className="footer-brand">
            <Logo />
            <p>An asteroid research project.</p>
          </div>
          <nav className="footer-nav" aria-label="Footer navigation">
            <div className="footer-nav-column">
              {NAV_LINKS.map((link) => (
                <a key={link.id} href={link.href}>
                  {link.label}
                </a>
              ))}
              <a href={SITE.dataPage}>Data sources</a>
            </div>
            <div className="footer-nav-column">
              <a href={SITE.privacyPage}>Privacy</a>
              <a href={SITE.accessibilityPage}>Accessibility</a>
              <a
                className="footer-social"
                href={GITHUB_LINK.href}
                target="_blank"
                rel="noopener noreferrer"
                aria-label={GITHUB_LINK.label}
                title={GITHUB_LINK.label}
              >
                <MarkGithubIcon aria-hidden="true" />
                {GITHUB_LINK.label}
              </a>
            </div>
          </nav>
        </div>
        <div className="footer-bottom">
          <p>
            <a
              href={`${SITE.softwareRepoUrl}/blob/main/examples/asteroid-detection/LICENSE`}
              target="_blank"
              rel="noopener noreferrer"
            >
              MIT licence
            </a>
            {" · "}
            <a
              href={`${SITE.softwareRepoUrl}/blob/main/LICENSING.md`}
              target="_blank"
              rel="noopener noreferrer"
            >
              Third-party licences
            </a>
            {" · "}
            <a href={`${import.meta.env.BASE_URL}THIRD-PARTY-NOTICES.md`}>
              Website dependency licences
            </a>
          </p>
          <a className="back-to-top" href="#top">
            Back to top <span aria-hidden="true">↑</span>
          </a>
        </div>
      </div>
    </footer>
  );
}
