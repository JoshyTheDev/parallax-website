import { ArrowRight, ChevronDown } from "lucide-react";
import { commands } from "../../content/commands";
import { questions } from "../../content/home";
import { SITE } from "../../content/site";
import { Shell } from "../../components/command-block/Shell";
import { Field } from "./Field";
import "./HomePage.css";

export function HomePage() {
  return (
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
              Install the standalone Python example with pipx and Python 3.12 or
              3.13. The synthetic test uses simulated images and runs offline
              after installation.
            </p>
            <a className="gold" href={SITE.installPage}>
              Installation guide <ArrowRight />
            </a>
          </div>
          <Shell text={commands.quickStart} />
        </section>
      </div>
    </>
  );
}
