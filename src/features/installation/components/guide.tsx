import { useEffect, useState } from "react";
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

export function Guide() {
  const [method, set] = useState("pipx");
  const [activeSection, setActiveSection] = useState("setup");
  const source = method === "Git";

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
        <nav className="guide-nav" aria-label="Installation sections">
          {GUIDE_SECTIONS.map(({ id, number, label }) => (
            <a
              key={id}
              href={`#${id}`}
              aria-current={activeSection === id ? "location" : undefined}
            >
              <span className="guide-nav-number">{number}</span>
              <span>{label}</span>
            </a>
          ))}
        </nav>
      </aside>
      <div>
        <section id="setup">
          <h2>Installation</h2>
          <p>
            Use Python 3.12 or 3.13 on Linux, macOS or Windows. Choose an
            installation method below. You need internet access for setup. The
            pip and Git commands use a POSIX shell. On Windows, pipx and uv work
            without a separate activation step.
          </p>
          <div className="methods">
            {["pipx", "uv", "pip", "Git"].map((m) => (
              <button
                key={m}
                aria-pressed={method === m}
                onClick={() => set(m)}
              >
                {m}
              </button>
            ))}
          </div>
          <Shell
            text={
              source
                ? c.installGit
                : method === "uv"
                  ? c.installUv
                  : method === "pip"
                    ? c.installPip
                    : c.installPipx
            }
          />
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
              <p>
                {method === "pipx"
                  ? "If the command is missing, run pipx ensurepath and reopen your terminal."
                  : method === "pip"
                    ? "Keep the virtual environment active. In Windows Command Prompt use py -3.12 -m venv parallax-env and activate with parallax-env\\Scripts\\activate."
                    : "Run uv tool update-shell if Parallax is missing from your path."}
              </p>
              <Shell text={c.checkVersion} />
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
