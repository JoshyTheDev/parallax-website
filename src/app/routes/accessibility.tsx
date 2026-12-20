import { PageLayout } from "@/app/components/page-layout";
import { SITE } from "@/config/site";
import "./accessibility.css";

export function AccessibilityRoute() {
  return (
    <PageLayout>
      <article className="wrap accessibility-page">
        <h1>Accessibility</h1>
        <p>
          Parallax aims to make its public website accessible and usable by
          everyone. The target is WCAG 2.2 Level AA.
        </p>
        <h2>Evaluation</h2>
        <p>
          The site was reviewed on 19 December 2026 using automated axe-core
          checks, keyboard navigation, responsive layout checks and contrast
          measurements in light and dark themes.
        </p>
        <h2>Known limitations</h2>
        <p>
          Automated checks cannot establish full conformance. A complete manual
          screen reader evaluation across browser and assistive technology
          combinations has not been completed. Scientific plots are accompanied
          by text descriptions, but those descriptions may not replace every
          detail available through specialist analysis of the underlying data.
        </p>
        <h2>Feedback</h2>
        <p>
          If you encounter an accessibility barrier, please report it through
          the{" "}
          <a href={`${SITE.repoUrl}/issues`}>Parallax GitHub issue tracker</a>.
          Include the page, browser and assistive technology you were using, if
          you can.
        </p>
      </article>
    </PageLayout>
  );
}
