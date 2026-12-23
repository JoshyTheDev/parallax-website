type Stage = { href: string; label: string; detail: string };

const STAGES: Stage[] = [
  { href: "#setup", label: "Install", detail: "Needs internet" },
  {
    href: "#synthetic",
    label: "Verify on synthetic images",
    detail: "Works offline",
  },
  {
    href: "#real-data",
    label: "Download real images",
    detail: "Needs internet",
  },
  { href: "#detect", label: "Detect and verify", detail: "Writes the results" },
];

// The four stages of the guide, joined by a line. Each one links to the part of
// the page that explains it. The labels are HTML, so they stay readable at any
// width, and the line runs across on wide screens and down on narrow ones.
export function StageDiagram() {
  return (
    <nav className="stages" aria-label="Stages of the guide">
      <ol>
        {STAGES.map(({ href, label, detail }, index) => {
          const last = index === STAGES.length - 1;
          return (
            <li key={href}>
              <svg className="stages__across" aria-hidden="true">
                {!last && <line x1="18" y1="8" x2="100%" y2="8" />}
                <circle cx="8" cy="8" r="5" />
                {!last && (
                  <svg x="100%" overflow="visible">
                    <path d="M-14 3l6 5l-6 5" />
                  </svg>
                )}
              </svg>
              <svg className="stages__down" aria-hidden="true">
                {!last && <line x1="8" y1="24" x2="8" y2="100%" />}
                <circle cx="8" cy="14" r="5" />
              </svg>
              <a href={href}>{label}</a>
              <span>{detail}</span>
            </li>
          );
        })}
      </ol>
    </nav>
  );
}
