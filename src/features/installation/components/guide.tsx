import { useEffect, useState, type ReactNode } from "react";
import { MarkGithubIcon } from "@primer/octicons-react";
import { ChevronDown } from "lucide-react";
import { CANDIDATE } from "@/config/candidate";
import { SITE } from "@/config/site";
import { Shell } from "@/components/command-block/shell";
import { commands as c } from "../data/commands";
import "./guide.css";

const GUIDE_SECTIONS = [
  { id: "setup", number: "01", label: "Installation" },
  { id: "synthetic", number: "02", label: "Synthetic test" },
  { id: "real-data", number: "03", label: "Telescope data" },
  { id: "results", number: "04", label: "Reading results" },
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
        if (section) setActiveSection(section.target.id);
      },
      { rootMargin: "-20% 0px -65% 0px" },
    );
    document.querySelectorAll(".guide section[id]").forEach((section) => {
      observer.observe(section);
    });
    return () => observer.disconnect();
  }, []);

  return (
    <div className="guide">
      <aside>
        <h1>Run It Yourself.</h1>
        <p>
          Guide to install{" "}
          <a
            className="guide-release-link"
            href={`${SITE.softwareRepoUrl}/tree/${SITE.releaseTag}/examples/asteroid-detection`}
          >
            <MarkGithubIcon aria-hidden="true" />
            <span>Parallax {SITE.releaseTag}</span>
          </a>{" "}
          and run the basic detection example.
        </p>
        <p>
          <strong>At the end you will have</strong> a working install, a passing
          synthetic verification, and real results from the 2010 example.
        </p>
        <nav className="guide-nav" aria-label="Installation sections">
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
            {GUIDE_SECTIONS.map(({ id, number, label }) => (
              <a
                key={id}
                href={`#${id}`}
                onClick={() => setIndexOpen(false)}
                aria-current={activeSection === id ? "location" : undefined}
              >
                <span className="guide-nav-number">{number}</span>
                <span>{label}</span>
              </a>
            ))}
          </div>
        </nav>
      </aside>
      <div>
        <section id="setup">
          <h2>Installation</h2>
          <p>
            Use Python 3.12 or 3.13 on Linux, macOS or Windows. Choose pipx or
            uv unless you have a reason to use another method. You need internet
            access for setup. The pip and Git commands use a POSIX shell. On
            Windows, pipx and uv work without a separate activation step.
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
                <span className="git-download-title">
                  <span>Or download without Git</span>
                </span>
                <ChevronDown aria-hidden="true" />
              </summary>
              <div className="git-download-content">
                <p>
                  Replace the clone and change-directory lines with these three
                  commands. Continue from the virtual environment step.
                </p>
                <Shell text={c.archive} />
              </div>
            </details>
          )}
          {source ? (
            <p>
              Stay in the example directory with the environment active. The
              following steps now use the source scripts.
            </p>
          ) : (
            <>
              {method === "pip" && (
                <p>
                  Keep the virtual environment active. In Windows Command Prompt
                  use <code>py -3.12 -m venv parallax-env</code> and activate
                  with <code>parallax-env\Scripts\activate</code>.
                </p>
              )}
              <p>Check that the command works.</p>
              <Shell text={c.checkVersion} />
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
            </>
          )}
        </section>
        <section id="synthetic">
          <h2>Synthetic test</h2>
          <p>
            Generate four simulated exposures locally. Verification checks the
            recovered track against the simulated path. This step works offline.
          </p>
          <Shell text={source ? c.runSyntheticGit : c.runSynthetic} />
        </section>
        <section id="real-data">
          <h2>Telescope data</h2>
          <p>
            Download four Pan-STARRS1 DR2 cutouts and their masks from STScI
            (about 8.5 MB). If the archive times out, retry the download later.
          </p>
          <Shell
            text={
              source
                ? c.runRealGit
                : "# Download images and masks\n" +
                  c.download +
                  "\n\n# Detect moving objects and check the result\n" +
                  c.runReal
            }
          />
        </section>
        <section id="results">
          <h2>Reading results</h2>
          <p>
            Open{" "}
            <code>
              {source ? "outputs/ps1_764647" : "parallax-output/real"}
            </code>
            . In <code>tracklets.csv</code>, look for {CANDIDATE.name},{" "}
            {CANDIDATE.description}, and a second track that is unidentified and
            also unconfirmed. The individual positions are in{" "}
            <code>tracklet_members.csv</code>.
          </p>
          <a
            className="guide-source-link"
            href={`${SITE.softwareRepoUrl}/tree/${SITE.releaseTag}/examples/asteroid-detection`}
          >
            <MarkGithubIcon aria-hidden="true" />
            <span>Example source and documentation ↗</span>
          </a>
          {source && (
            <>
              <h3>Developer tests</h3>
              <Shell text={c.tests} />
            </>
          )}
        </section>
      </div>
    </div>
  );
}
