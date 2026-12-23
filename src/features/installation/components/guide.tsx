import { useEffect, useState, type ReactNode } from "react";
import { ChevronDown } from "lucide-react";
import { CANDIDATE } from "@/config/candidate";
import { SITE } from "@/config/site";
import { Shell } from "@/components/command-block/shell";
import { commands as c } from "../data/commands";
import { StageDiagram } from "./stage-diagram";
import { TwoImages } from "./two-images";
import "./guide.css";

const GUIDE_SECTIONS = [
  { id: "setup", label: "Install" },
  { id: "synthetic", label: "Check that it works" },
  { id: "real-data", label: "Search real images" },
  { id: "results", label: "Read the results" },
] as const;

// TODO: state the disk space needed, and give Windows PowerShell steps for pip
// and Git. The project documents neither as of v0.1.1, so the guide leaves them
// out rather than guess.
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
    cause: "The folder where pipx puts commands is not on your path.",
    next: (
      <>
        Run <code>pipx ensurepath</code> and reopen your terminal.
      </>
    ),
  },
  uv: {
    cause: "The folder where uv puts commands is not on your path.",
    next: (
      <>
        Run <code>uv tool update-shell</code> and reopen your terminal.
      </>
    ),
  },
  pip: {
    cause: "The virtual environment is not active in this terminal.",
    next: (
      <>
        Run <code>. parallax-env/bin/activate</code> again, or{" "}
        <code>parallax-env\Scripts\activate</code> in Windows Command Prompt.
      </>
    ),
  },
};

export function Guide() {
  const [method, setMethod] = useState<Method>("pipx");
  const [activeSection, setActiveSection] = useState("setup");
  // Only matters on small screens, where the index starts collapsed.
  const [indexOpen, setIndexOpen] = useState(false);
  const source = method === "Git";
  const { install } = METHODS.find(({ id }) => id === method)!;
  const trouble = TROUBLESHOOTING[method];

  useEffect(() => {
    const observer = new IntersectionObserver(
      (entries) => {
        const section = entries
          .filter((entry) => entry.isIntersecting)
          .sort(
            (a, b) => a.boundingClientRect.top - b.boundingClientRect.top,
          )[0];
        // The opening has no id. While it is in view, the first section is next.
        if (section)
          setActiveSection(section.target.id || GUIDE_SECTIONS[0].id);
      },
      { rootMargin: "-20% 0px -65% 0px" },
    );
    document
      .querySelectorAll(".guide-opening, .guide section[id]")
      .forEach((section) => observer.observe(section));
    return () => observer.disconnect();
  }, []);

  const exampleUrl = `${SITE.softwareRepoUrl}/tree/${SITE.releaseTag}/examples/asteroid-detection`;

  return (
    <div className="guide" data-source={source}>
      <div className="guide-opening">
        <h1>Look for an asteroid on your own computer</h1>
        <div>
          <p>
            Telescopes have been photographing the sky for decades, and many of
            the images are kept in public archives. Some of them contain faint,
            moving objects that nobody has looked for yet. In a single image, an
            asteroid looks like one more star. In several images of the same
            place, it is the point that changes position.
          </p>
          <p>
            Parallax is a program that looks for those points. In this guide you
            install <a href={exampleUrl}>the example, {SITE.releaseTag}</a>, run
            a check that needs no internet, and then search four real images
            from September 2010.
          </p>
          <p>
            <strong>At the end you will have</strong> a working install, a
            passing synthetic verification, and real results from the 2010
            example.
          </p>
        </div>
      </div>
      <StageDiagram />

      <div className="guide-body">
        <nav className="guide-nav" aria-label="On this page">
          <button
            type="button"
            className="guide-nav-toggle"
            aria-expanded={indexOpen}
            aria-controls="guide-index"
            onClick={() => setIndexOpen((open) => !open)}
          >
            On this page
            <ChevronDown aria-hidden="true" />
          </button>
          <div className="guide-nav-links" id="guide-index">
            {GUIDE_SECTIONS.map(({ id, label }) => (
              <a
                key={id}
                href={`#${id}`}
                onClick={() => setIndexOpen(false)}
                aria-current={activeSection === id ? "location" : undefined}
              >
                {label}
              </a>
            ))}
          </div>
        </nav>

        <div>
          <section id="setup">
            <h2>Do I need anything special installed?</h2>
            <p>
              You need Python 3.12 or 3.13 on Linux, macOS or Windows, and an
              internet connection for setup. You type the commands in a
              terminal, the window where a computer accepts written
              instructions.
            </p>
            <p>
              You also need a tool to install Parallax with. Choose pipx or uv
              unless you have a reason to use another method. Both work on
              Windows without a separate activation step. If you have neither,
              follow the instructions for{" "}
              <a href="https://pipx.pypa.io/">installing pipx</a> or{" "}
              <a href="https://docs.astral.sh/uv/getting-started/installation/">
                installing uv
              </a>
              .
            </p>
            <fieldset className="methods">
              <legend>Installation method</legend>
              {METHODS.map(({ id, use }) => (
                <label key={id}>
                  <input
                    type="radio"
                    name="method"
                    checked={method === id}
                    onChange={() => setMethod(id)}
                    aria-labelledby={`method-${id}`}
                    aria-describedby={`method-${id}-use`}
                  />
                  <span className="methods-name" id={`method-${id}`}>
                    {id}
                  </span>
                  <span className="methods-use" id={`method-${id}-use`}>
                    {use}
                  </span>
                </label>
              ))}
            </fieldset>
            <Shell text={install} />
            {source && (
              <details className="git-download">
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
                These commands use a POSIX shell, the standard terminal on Linux
                and macOS.{" "}
                {source ? (
                  "Stay in the example directory with the environment active. The following steps now use the source scripts."
                ) : (
                  <>
                    Keep the virtual environment active. In Windows Command
                    Prompt use <code>py -3.12 -m venv parallax-env</code> and
                    activate with <code>parallax-env\Scripts\activate</code>.
                  </>
                )}
              </p>
            )}
            {!source && (
              <div className="guide-step">
                <div>
                  <h3>Check the install</h3>
                  <p>
                    The first command prints the version. The second lists what
                    Parallax can do.
                  </p>
                </div>
                <Shell text={c.checkVersion} />
              </div>
            )}
            {trouble && (
              <div className="guide-note">
                <h3>Troubleshooting: the parallax command is not found</h3>
                <dl>
                  <dt>Likely cause</dt>
                  <dd>{trouble.cause}</dd>
                  <dt>Next step</dt>
                  <dd>{trouble.next}</dd>
                </dl>
              </div>
            )}
          </section>

          <section id="synthetic">
            <h2>How do I know it works?</h2>
            <div className="guide-step">
              <div>
                <p>
                  Try it first on four synthetic images, which are simulated by
                  the program. They contain one moving point, and its path is
                  already known.
                </p>
                <p>
                  Parallax searches the images, then compares the track it found
                  with the simulated path. This step works offline.
                </p>
              </div>
              <Shell text={source ? c.runSyntheticGit : c.runSynthetic} />
            </div>
          </section>

          <section id="real-data">
            <h2>Where do the real images come from?</h2>
            <p>
              They were taken by Pan-STARRS1, a survey telescope in Hawaii, on
              13 September 2010. The Space Telescope Science Institute (STScI)
              keeps them in a public archive. You download four cutouts, which
              are small pieces cut from much larger images. Each one comes with
              a mask, a second file that marks unreliable pixels.
            </p>
            {source ? (
              <div className="guide-step" id="detect">
                <div>
                  <h3>Download, detect and verify</h3>
                  <p>
                    The download is about 8.5 MB. If the archive times out,
                    retry it later. The remaining commands search the images and
                    compare your results with the documented ones.
                  </p>
                </div>
                <Shell text={c.runRealGit} />
              </div>
            ) : (
              <>
                <div className="guide-step">
                  <div>
                    <h3>Download</h3>
                    <p>
                      The files are about 8.5 MB. If the archive times out,
                      retry the download later.
                    </p>
                  </div>
                  <Shell text={c.download} />
                </div>
                <div className="guide-step" id="detect">
                  <div>
                    <h3>Detect and verify</h3>
                    <p>
                      Parallax finds the points of light in each image and looks
                      for any that move in a straight line. It then compares
                      your results with the documented ones.
                    </p>
                  </div>
                  <Shell text={c.runReal} />
                </div>
              </>
            )}
          </section>

          <section id="results">
            <h2>What am I looking at?</h2>
            <p>
              Parallax looks for a point that has moved between images while the
              stars have not. You can try the same comparison here.
            </p>
            <TwoImages />
            <p>
              When a point appears in each image along one straight line, at a
              steady speed, Parallax joins the positions into a tracklet. A
              tracklet is a short track that may belong to a single moving
              object.
            </p>
            <p>
              Your results are in{" "}
              <code>
                {source ? "outputs/ps1_764647" : "parallax-output/real"}
              </code>
              . Open <code>tracklets.csv</code> first. It has one row for each
              tracklet, and the 2010 example has two.
            </p>
            <dl className="guide-tracklets">
              <dt>T001</dt>
              <dd>
                This track matches {CANDIDATE.name}, {CANDIDATE.description}.
                The file calls it a known-object recovery, which means that it
                lies close to the asteroid’s predicted position. It does not
                mean that anyone has confirmed the match.
              </dd>
              <dt>T002</dt>
              <dd>This track is unidentified and also unconfirmed.</dd>
            </dl>
            <p>
              The position measured in each image is in{" "}
              <code>tracklet_members.csv</code>. The{" "}
              <a href={exampleUrl}>example’s documentation</a> explains every
              column and the limits of the method.
            </p>
            {source && (
              <div className="guide-step">
                <h3>Developer tests</h3>
                <Shell text={c.tests} />
              </div>
            )}
          </section>
        </div>
      </div>
    </div>
  );
}
