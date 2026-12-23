import { PageLayout } from "@/app/components/page-layout";
import { CANDIDATE } from "@/config/candidate";
import { SITE } from "@/config/site";
import "./data.css";

export function DataRoute() {
  return (
    <PageLayout>
      <article className="wrap data-page">
        <h1>Data sources</h1>
        <p>
          Parallax works from public archives of sky-survey images. This page
          lists where each part of the site comes from, so you can check it
          yourself.
        </p>

        <h2>Pan-STARRS1 images</h2>
        <p>
          The main example uses four Pan-STARRS1 DR2 image cutouts and their
          masks, taken from one small region of sky on 13 September 2010. They
          are distributed by the Space Telescope Science Institute (STScI)
          through the{" "}
          <a href="https://archive.stsci.edu/panstarrs/">Pan-STARRS archive</a>.
          The install guide explains how to download them.
        </p>

        <h2>Known-object reference</h2>
        <p>
          The example checks its results against {CANDIDATE.name} (2013 EH178).
          Its predicted positions come from the{" "}
          <a href="https://ssd.jpl.nasa.gov/horizons/">JPL Horizons</a> system,
          calculated for the Pan-STARRS1 observatory (code F51). The reference
          file is included with the example code.
        </p>

        <h2>The homepage chart</h2>
        <p>
          Each point on the homepage chart is a detection from one of the four
          Pan-STARRS1 images. Parallax measures sources in each image
          separately, then uses the stars to line up their positions. In the
          chart, the gold track matches {CANDIDATE.name}, but the{" "}
          {CANDIDATE.matchStatus}. The upper track is unidentified and also
          unconfirmed.
        </p>
        <p>
          The arrangement of points is a measured result from these images.
          Where the homepage shows decorative motion, such as the sky and
          shooting stars, it is an illustration and not survey data. The star
          images you can compare on the homepage, and the search steps below
          them, use synthetic data made for the demonstration.
        </p>

        <h2>What is not included</h2>
        <ul>
          <li>
            The site does not yet use Zwicky Transient Facility (ZTF) images.
            Pan-STARRS1 is the only survey in the current example.
          </li>
          <li>
            The sky images contain no personal data. What this website records
            about visitors is described on the{" "}
            <a href="privacy.html">privacy page</a>.
          </li>
        </ul>

        <h2>Licences and terms</h2>
        <p>
          The image data, reference ephemerides and other datasets remain under
          their own licences and terms of use. Parallax is independent of the
          organisations that run these archives. The example code is licensed
          separately; see the{" "}
          <a href={`${SITE.softwareRepoUrl}/blob/main/LICENSING.md`}>
            licensing notes
          </a>
          .
        </p>

        <h2>Candidates, not discoveries</h2>
        <p>
          Detections are candidates. They are not confirmed discoveries until
          they have been checked independently. Results may be inaccurate.
        </p>
      </article>
    </PageLayout>
  );
}
