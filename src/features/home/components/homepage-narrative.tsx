import { SITE } from "@/config/site";

type Chapter = {
  title: string;
  paragraphs: string[];
  evidenceLink?: boolean;
  composition: "editorial" | "split";
};

const chapters: Chapter[] = [
  {
    title: "Not every discovery requires a new observation.",
    composition: "editorial",
    paragraphs: [
      "An asteroid discovered today may have been photographed years, or even decades, before anyone knew it existed.",
      "Finding these earlier observations can help us better understand its path through space.",
    ],
  },
  {
    title: "But how do we find something we weren't looking for?",
    composition: "split",
    paragraphs: [
      "Astronomers have collected vast numbers of images of the night sky. Among countless stars, distant galaxies and small flaws in the images, an asteroid may appear as little more than a faint point of light.",
      "Comparing images taken at different times can reveal movement that would otherwise go unnoticed.",
    ],
  },
  {
    title: "That's where Parallax comes in.",
    composition: "editorial",
    paragraphs: [
      "Parallax automatically searches historical telescope images for objects that may be moving.",
      "It compares images taken at different times, measures where potential objects appear and checks whether their movement matches a known asteroid. Linking those positions helps researchers understand an asteroid's path through space.",
    ],
  },
  {
    title: "Two and a half years earlier.",
    composition: "editorial",
    paragraphs: [
      "A public test of Parallax's detection method linked three usable telescope images from September 2010 to an asteroid already known to astronomers. Those images predate the asteroid's earliest publicly recorded observation by about two and a half years.",
      "Comparing where the asteroid appeared in each image with where astronomers predicted it should be showed that the three measurements were consistent with the same object.",
      "If independent review confirms the result, these images could extend the asteroid's recorded history and help astronomers understand its path through space.",
      "The result is still being checked because some Pan-STARRS1 image timestamps needed correction. It remains unconfirmed and has not been submitted to the Minor Planet Center, which gathers observations of asteroids from around the world.",
    ],
    evidenceLink: true,
  },
  {
    title: "The search doesn't have to stop.",
    composition: "split",
    paragraphs: [
      "Parallax is designed to keep searching when nobody is watching, examining stored telescope images and recording possible findings for later review.",
      "The public project includes a standalone example and research notes that anyone can inspect. People can also contribute to its development.",
      "Possible findings still need careful scientific review. Wider tests are needed to show how reliably Parallax works.",
    ],
  },
];

export function HomepageNarrative() {
  return (
    <div className="homepage-narrative">
      <div className="wrap">
        {chapters.map((chapter, index) => (
          <section
            className={`narrative-chapter narrative-chapter--${chapter.composition}${chapter.evidenceLink ? " narrative-chapter--evidence" : ""}`}
            id={index === 0 ? "how" : undefined}
            key={chapter.title}
            aria-labelledby={`narrative-title-${index}`}
          >
            <h2 id={`narrative-title-${index}`}>{chapter.title}</h2>
            <div className="narrative-chapter__copy">
              {chapter.paragraphs.map((paragraph) => (
                <p key={paragraph}>{paragraph}</p>
              ))}
              {chapter.evidenceLink && (
                <p>
                  <a
                    className="narrative-evidence-link"
                    href={`${SITE.softwareRepoUrl}/blob/main/README.md#what-parallax-can-do`}
                  >
                    View research evidence
                  </a>
                </p>
              )}
            </div>
          </section>
        ))}
        <section
          className="narrative-cta"
          aria-labelledby="narrative-cta-title"
        >
          <h2 id="narrative-cta-title">Explore the archives yourself.</h2>
          <p>
            Try the standalone asteroid-detection example on your own computer,
            explore real telescope images or contribute to the project.
          </p>
          <div className="narrative-cta__links">
            <a href={SITE.installPage}>Installation guide</a>
            <a href={SITE.softwareRepoUrl}>
              Explore the public Parallax project
            </a>
          </div>
        </section>
      </div>
    </div>
  );
}
