import { SITE } from "@/config/site";

// Commands shown on the site with a Copy button. Each string is copied exactly as written.
export const commands = {
  quickStart: `pipx install parallax-asteroids
parallax run synthetic
parallax verify synthetic`,

  installPipx: "pipx install parallax-asteroids",
  installUv: "uv tool install parallax-asteroids",
  installPip: `python3 -m venv parallax-env
. parallax-env/bin/activate
python -m pip install parallax-asteroids`,
  checkVersion: `parallax --version
parallax --help`,
  installGit: `git clone --depth 1 --single-branch --branch ${SITE.releaseTag} ${SITE.softwareRepoUrl}.git
cd parallax/examples/asteroid-detection
python3 -m venv .venv
. .venv/bin/activate
python -m pip install -r requirements.txt`,
  archive: `curl -L -O ${SITE.softwareRepoUrl}/archive/refs/tags/${SITE.releaseTag}.tar.gz
tar -xzf ${SITE.releaseTag}.tar.gz
cd parallax-${SITE.releaseTag.slice(1)}/examples/asteroid-detection`,

  runSynthetic: `parallax run synthetic
parallax verify synthetic`,
  runSyntheticGit: `python -m asteroid_detection synth --out outputs/synthetic
python -m asteroid_detection run outputs/synthetic --out outputs/synthetic_run \\
    --known outputs/synthetic/truth_ephemeris.csv --known-name "SYNTHETIC source"
python scripts/check_expected_results.py synthetic outputs/synthetic_run --truth outputs/synthetic/truth.json`,

  download: "parallax download",
  runReal: `parallax run real
parallax verify real`,
  runRealGit: `python scripts/download_ps1_example.py
python -m asteroid_detection run data/ps1_764647 --out outputs/ps1_764647 \\
    --known asteroid_detection/resources/reference/horizons_764647_pan-starrs1_F51.csv --known-name "764647 (2013 EH178)"
python scripts/check_expected_results.py ps1-764647 outputs/ps1_764647`,

  tests: `python -m pip install -r requirements-dev.txt
python -m pyflakes asteroid_detection tests scripts
python -m pytest -rs`,
} as const;
