import { PageLayout } from "@/app/components/page-layout";
import "./privacy.css";

export function PrivacyRoute() {
  return (
    <PageLayout>
      <article className="wrap privacy-page">
        <h1>Privacy policy</h1>
        <p>
          Parallax does not directly collect personal information through this
          website.
        </p>
        <h2>Server logs</h2>
        <p>
          The site is hosted on GitHub Pages. GitHub may collect visitors’ IP
          addresses in server logs for security purposes. See GitHub’s{" "}
          <a href="https://docs.github.com/en/site-policy/privacy-policies/github-privacy-statement">
            Privacy Statement
          </a>{" "}
          for details about how it handles this information.
        </p>
        <h2>Theme preference</h2>
        <p>
          If you change the light or dark theme, Parallax saves your choice in
          your browser’s local storage so it can be remembered on future visits.
          You can remove it by clearing this site’s stored data in your browser.
        </p>
      </article>
    </PageLayout>
  );
}
