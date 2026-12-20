import { Footer } from "@/components/footer/footer";
import { Logo } from "@/components/logo/logo";
import "./not-found.css";

export function NotFoundRoute() {
  return (
    <div className="not-found-page" id="top">
      <a className="skip" href="#not-found-content">
        Skip to content
      </a>
      <header className="not-found-header wrap">
        <Logo />
      </header>
      <main
        className="not-found-main wrap"
        id="not-found-content"
        tabIndex={-1}
      >
        <p className="not-found-code">404</p>
        <h1>Page not found</h1>
        <p>The address may be out of date, or the page may have moved.</p>
        <a className="not-found-home" href="index.html">
          Return to the Parallax home page
        </a>
      </main>
      <Footer />
    </div>
  );
}
