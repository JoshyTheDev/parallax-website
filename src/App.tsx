import { Guide } from "./pages/install/Guide";
import { HomePage } from "./pages/home/HomePage";
import { Footer } from "./components/footer/Footer";
import { Header } from "./components/header/Header";
// Both HTML entries share this app; their data-page attribute selects the page.
const install = document.documentElement.dataset.page === "install";
export function App() {
  return (
    <>
      <a className="skip" href="#content">
        Skip to content
      </a>
      <Header install={install} />
      <main id="content" tabIndex={-1}>
        {install ? (
          <div className="wrap">
            <Guide />
          </div>
        ) : (
          <HomePage />
        )}
      </main>
      <Footer install={install} />
    </>
  );
}
