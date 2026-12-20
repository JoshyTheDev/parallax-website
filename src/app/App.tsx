import "./App.css";
import { ArrowRight, ChevronDown } from "lucide-react";
import { commands } from "../content/commands";
import { questions } from "../content/home";
import { SITE } from "../content/site";
import { Guide } from "../pages/install/Guide";
import { Field } from "../pages/home/Field";
import { Footer } from "../components/footer/Footer";
import { Header } from "../components/header/Header";
import { Shell } from "../components/command-block/Shell";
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
          <>
            <div id="mosaic" className="cover field-cover">
              <Field />
            </div>
            <div className="wrap">
              <section className="questions">
                <h2>Interpreting the result</h2>
                <div>
                  {questions.map(([q, a]) => (
                    <details key={q}>
                      <summary>
                        {q}
                        <ChevronDown />
                      </summary>
                      <p>{a}</p>
                    </details>
                  ))}
                </div>
              </section>
              <section className="start">
                <div>
                  <h2>Run the example locally</h2>
                  <p>
                    Install the standalone Python example with pipx and Python
                    3.12 or 3.13. The synthetic test uses simulated images and
                    runs offline after installation.
                  </p>
                  <a className="gold" href={SITE.installPage}>
                    Installation guide <ArrowRight />
                  </a>
                </div>
                <Shell text={commands.quickStart} />
              </section>
            </div>
          </>
        )}
      </main>
      <Footer install={install} />
    </>
  );
}
