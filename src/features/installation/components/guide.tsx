import { useState, type ReactNode } from "react";
import { ChevronDown } from "lucide-react";
import { CANDIDATE } from "@/config/candidate";
import { SITE } from "@/config/site";
import { Shell } from "@/components/command-block/shell";
import { commands as c } from "../data/commands";
import "./guide.css";

// TODO: state the disk space needed, and give Windows PowerShell steps for pip
// and Git. The project documents neither as of v0.1.1, so the guide leaves them
// out rather than guess. scripts/check_guide_claims.py keeps untested systems
// out of the text until then.
const METHODS = [
  {
    id: "pipx",
    use: "Recommended. Installs Parallax as a command in its own environment.",
    install: c.installPipx,
  },
  {
    id: "uv",
    use: "Recommended if you already use uv. Gives the same result as pipx.",
    install: c.installUv,
  },
  {
    id: "pip",
    use: "For managing the virtual environment yourself.",
    install: c.installPip,
  },
  {
    id: "Git",
    use: "For reading, changing or testing the source code.",
    install: c.installGit,
  },
] as const;

type Method = (typeof METHODS)[number]["id"];

// Why the parallax command may not be found after each kind of install. Git runs
// the source scripts, so it has no command to look for.
const TROUBLESHOOTING: Partial<
  Record<Method, { cause: string; next: ReactNode }>
> = {
  pipx: {
    cause: "the folder where pipx puts commands is not on your path.",
    next: (
      <>
        run <code>pipx ensurepath</code> and reopen your terminal.
      </>
    ),
  },
  uv: {
    cause: "the folder where uv puts commands is not on your path.",
    next: (
      <>
        run <code>uv tool update-shell</code> and reopen your terminal.
      </>
    ),
  },
  pip: {
    cause: "the virtual environment is not active in this terminal.",
    next: (
      <>
        run <code>. parallax-env/bin/activate</code> again.
      </>
    ),
  },
};

export function Guide() {
  const [method, setMethod] = useState<Method>("pipx");
  const source = method === "Git";
  const { install, use } = METHODS.find(({ id }) => id === method)!;
  const trouble = TROUBLESHOOTING[method];
  const exampleUrl = `${SITE.softwareRepoUrl}/tree/${SITE.releaseTag}/examples/asteroid-detection`;

  return (
    <div className="guide">
      <div className="guide-opening">
        <h1>Look for an asteroid on your own computer</h1>
        <div>
          <p>
            Public archives of telescope images contain faint, moving objects
            that nobody has looked for yet. Parallax is a program that looks for
            them. This guide installs{" "}
            <a href={exampleUrl}>the example, {SITE.releaseTag}</a>.
          </p>
          <p>
            <strong>At the end you will have</strong> a working install, a
            passing synthetic verification, and real results from the 2010
            example.
          </p>
        </div>
      </div>

      <section id="setup">
        <div>
          <h2>Do I need anything special installed?</h2>
          <p>
            You need Python 3.12 or 3.13. Parallax is verified on Linux. Other
            systems are untested.
          </p>
          <p>
            Choose pipx or uv unless you have a reason to use another method. If
            you have neither, first{" "}
            <a href="https://pipx.pypa.io/">install pipx</a> or{" "}
            <a href="https://docs.astral.sh/uv/getting-started/installation/">
              install uv
            </a>
            .
          </p>
        </div>
        <div>
          <fieldset className="methods">
            <legend>Installation method</legend>
            <div className="methods-options">
              {METHODS.map(({ id }) => (
                <label key={id}>
                  <input
                    type="radio"
                    name="method"
                    checked={method === id}
                    onChange={() => setMethod(id)}
                    aria-describedby={method === id ? "method-use" : undefined}
                  />
                  <span>{id}</span>
                </label>
              ))}
            </div>
          </fieldset>
          <p className="methods-use" id="method-use">
            {use}
          </p>
          <Shell text={source ? install : `${install}\n${c.checkVersion}`} />
          {source && (
            <details>
              <summary>
                Or download without Git
                <ChevronDown aria-hidden="true" />
              </summary>
              <p>
                Replace the clone and change-directory lines with these three
                commands. Continue from the virtual environment step.
              </p>
              <Shell text={c.archive} />
            </details>
          )}
          {(source || method === "pip") && (
            <p>
              These commands use a POSIX shell, the shell used in this guide.{" "}
              {source
                ? "Stay in the example directory with the environment active."
                : "Keep the virtual environment active."}
            </p>
          )}
          {trouble && (
            <div className="guide-note">
              <h3>If the parallax command is not found</h3>
              <p>Likely cause: {trouble.cause}</p>
              <p>Next step: {trouble.next}</p>
            </div>
          )}
        </div>
      </section>

      <section id="synthetic">
        <div>
          <h2>How do I know it works?</h2>
          <p>
            Try it on four simulated images with one moving point. Parallax
            searches them, then compares the track it found with the known path.
            This step works offline.
          </p>
        </div>
        <Shell text={source ? c.runSyntheticGit : c.runSynthetic} />
      </section>

      <section id="real-data">
        <div>
          <h2>Where do the real images come from?</h2>
          <p>
            The Pan-STARRS1 telescope in Hawaii took them on 13 September 2010.
            You download four cutouts (small pieces of much larger images), each
            with a mask (a file that marks unreliable pixels). Parallax searches
            them and compares your results with the documented ones.
          </p>
          <p>
            The download is about 8.5 MB. If the archive times out, retry it
            later.
          </p>
        </div>
        <Shell text={source ? c.runRealGit : `${c.download}\n${c.runReal}`} />
      </section>

      <section id="results">
        <div>
          <h2>What am I looking at?</h2>
          <p>
            An asteroid is the point that changes position from image to image
            while the stars stay still, as{" "}
            <a href={`${SITE.homePage}#evidence`}>
              the figure in the Evidence section
            </a>{" "}
            shows. Parallax joins those positions into a tracklet, a short track
            that may belong to one moving object.
          </p>
        </div>
        <div>
          <p>
            Open <code>tracklets.csv</code> in{" "}
            <code>
              {source ? "outputs/ps1_764647" : "parallax-output/real"}
            </code>
            . It has one row for each tracklet.
          </p>
          <dl className="guide-tracklets">
            <dt>T001</dt>
            <dd>
              This track matches {CANDIDATE.name}, {CANDIDATE.description}. The
              file calls it a known-object recovery, which does not mean that
              the match is confirmed.
            </dd>
            <dt>T002</dt>
            <dd>This track is unidentified and also unconfirmed.</dd>
          </dl>
          <p>
            The position in each image is in <code>tracklet_members.csv</code>.
            The <a href={exampleUrl}>example’s documentation</a> explains every
            column.
          </p>
          {source && (
            <details>
              <summary>
                Developer tests
                <ChevronDown aria-hidden="true" />
              </summary>
              <Shell text={c.tests} />
            </details>
          )}
        </div>
      </section>
    </div>
  );
}
