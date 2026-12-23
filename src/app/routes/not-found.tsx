import { PageLayout } from "@/app/components/page-layout";
import { SITE } from "@/config/site";
import "./not-found.css";

export function NotFoundRoute() {
  return (
    <PageLayout>
      <article className="wrap not-found-page">
        <h1>Page not found</h1>
        <p>There is no page at this address.</p>
        <p className="not-found-links">
          <a href={SITE.homePage}>Home</a>
          <a href={SITE.installPage}>Install</a>
        </p>
      </article>
    </PageLayout>
  );
}
