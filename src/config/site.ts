import { SOFTWARE_REPOSITORY_URL, WEBSITE_REPOSITORY_URL } from "./repository";

export const SITE = {
  repoUrl: WEBSITE_REPOSITORY_URL,
  softwareRepoUrl: SOFTWARE_REPOSITORY_URL,
  releaseTag: __SITE_RELEASE_TAG__,
  themePreferenceKey: "parallax-home-theme",
  homePage: "index.html",
  installPage: "get-started.html",
  accessibilityPage: "accessibility.html",
} as const;

// On the home page this stays an in-page link, so the page does not reload.
const evidenceHref =
  document.documentElement.dataset.page === "home"
    ? "#evidence"
    : `${SITE.homePage}#evidence`;

export const NAV_LINKS = [
  { id: "home", label: "Home", href: SITE.homePage },
  { id: "evidence", label: "Evidence", href: evidenceHref },
  { id: "install", label: "Install", href: SITE.installPage },
] as const;

export const GITHUB_LINK = { label: "GitHub", href: SITE.repoUrl } as const;
