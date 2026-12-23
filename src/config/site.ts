import { SOFTWARE_REPOSITORY_URL, WEBSITE_REPOSITORY_URL } from "./repository";

// The 404 page appears at whatever address was asked for, such as /old/page, so
// its links have to start from the root of the site.
const root =
  document.documentElement.dataset.page === "not-found"
    ? import.meta.env.BASE_URL
    : "";

export const SITE = {
  repoUrl: WEBSITE_REPOSITORY_URL,
  softwareRepoUrl: SOFTWARE_REPOSITORY_URL,
  releaseTag: __SITE_RELEASE_TAG__,
  themePreferenceKey: "parallax-home-theme",
  homePage: `${root}index.html`,
  installPage: `${root}install.html`,
  dataPage: `${root}data.html`,
  privacyPage: `${root}privacy.html`,
  accessibilityPage: `${root}accessibility.html`,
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
