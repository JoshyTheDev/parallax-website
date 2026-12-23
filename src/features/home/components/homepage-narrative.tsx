import { SITE } from "@/config/site";
import { ArchivePath } from "./archive-path";
import { FieldPlot } from "./field-plot";
import { ImageComparison } from "./image-comparison";
import { SearchSteps } from "./search-steps";
import "@fontsource/space-grotesk/400.css";
import "./homepage-narrative.css";

export function HomepageNarrative() {
  return (
    <div className="narrative">
      <section className="opening" id="how" aria-labelledby="opening-title">
        <div className="wrap opening__copy">
          <h2 id="opening-title">
            An asteroid can be photographed years before anyone notices it
          </h2>
          <p>
            Telescopes have been recording the night sky for decades, and many
            of those images are kept in public archives. An asteroid found today
            may already be there, as a faint point of light that nobody picked
            out.
          </p>
          <p>
            Each earlier image extends its known path back in time, which helps
            astronomers work out where it is going.
          </p>
        </div>
        <ArchivePath />
      </section>

      <section
        className="wrap compare"
        id="images"
        aria-labelledby="compare-title"
      >
        <div className="compare__intro">
          <h2 id="compare-title">One of these points is moving</h2>
          <p>
            In a single image, an asteroid looks just like a faint star. Compare
            several images of the same patch of sky and it gives itself away.
          </p>
        </div>
        <ImageComparison />
      </section>

      <section className="wrap method" aria-labelledby="method-title">
        <div className="method__intro">
          <h2 id="method-title">
            Parallax searches telescope archives in the same way
          </h2>
          <p>
            It is research software that works through stored telescope images
            without supervision. Here is how it would handle the images above.
          </p>
        </div>
        <SearchSteps />
      </section>

      <section
        className="wrap result"
        id="evidence"
        aria-labelledby="result-title"
      >
        <FieldPlot />
        <div className="result__copy">
          <h2 id="result-title">A faint track from September 2010</h2>
          <p className="result__status">
            Unconfirmed candidate. Not yet reviewed by the Minor Planet Center.
          </p>
          <p>
            Parallax’s public example found the track marked in gold without
            being told where to look. It matches the predicted position of
            asteroid 764647, whose earliest public observation came about two
            and a half years later.
          </p>
          <p>
            One of the four images is excluded because a flagged area of the
            detector overlaps the asteroid. The other three, with their recorded
            times corrected, may be the earliest known observations of it.
          </p>
          <p>
            The match is unconfirmed. It still needs independent review and has
            not been submitted to the Minor Planet Center, which collects
            asteroid observations from around the world.
          </p>
          <a
            className="text-action"
            href={`${SITE.softwareRepoUrl}/blob/main/README.md#what-parallax-can-do`}
          >
            Read the research evidence
          </a>
        </div>
      </section>

      <section className="wrap next" aria-labelledby="next-title">
        <h2 id="next-title">Look through the images yourself</h2>
        <p className="next__intro">
          A track that matches no known asteroid is kept as an unconfirmed
          candidate for review. It does not count as a discovery.
        </p>
        <ul>
          <li>
            <a href={SITE.installPage}>
              Run the example
              <span className="next__arrow" aria-hidden="true">
                →
              </span>
            </a>
            <p>
              A small Python program that downloads the 2010 images and finds
              the same track on your own computer.
            </p>
          </li>
          <li>
            <a href={`${SITE.softwareRepoUrl}/blob/main/docs/validation.md`}>
              Check the results
              <span className="next__arrow" aria-hidden="true">
                →
              </span>
            </a>
            <p>
              How Parallax has been tested, what was corrected, and what is
              still uncertain.
            </p>
          </li>
          <li>
            <a href={`${SITE.softwareRepoUrl}/discussions`}>
              Join the discussion
              <span className="next__arrow" aria-hidden="true">
                →
              </span>
            </a>
            <p>
              Questions, corrections and results from your own runs are welcome.
            </p>
          </li>
        </ul>
      </section>
    </div>
  );
}
