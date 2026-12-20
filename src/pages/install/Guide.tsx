import { useState } from "react";
import "./Guide.css";
import { commands as c } from "../../content/commands";
import { Shell } from "../../components/command-block/Shell";
import { SITE } from "../../content/site";
export function Guide() {
  const [method, set] = useState("pipx");
  const source = method === "Git";
  return (
    <div className="guide">
      <aside>
        <h1>Run Parallax.</h1>
        <p>
          Install the asteroid detection example from{" "}
          <a href={`${SITE.repoUrl}/releases/tag/${SITE.releaseTag}`}>
            release {SITE.releaseTag}
          </a>
          . This guide covers the command line example only.
        </p>
        <a href="#setup">01　 Installation</a>
        <a href="#synthetic">02　 Synthetic test</a>
        <a href="#real-data">03　 Telescope data</a>
        <a href="#results">04　 Reading results</a>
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
            <details>
              <summary>Download without Git</summary>
              <p>
                Replace the clone and change-directory lines with these three
                commands. Continue from the virtual environment step.
              </p>
              <Shell text={c.archive} />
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
            . In <code>tracklets.csv</code>, look for a recovery of asteroid
            764647 and a second, unconfirmed candidate. The individual positions
            are in <code>tracklet_members.csv</code>.
          </p>
          <a
            href={`${SITE.repoUrl}/tree/${SITE.releaseTag}/examples/asteroid-detection`}
          >
            Example source and documentation ↗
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
