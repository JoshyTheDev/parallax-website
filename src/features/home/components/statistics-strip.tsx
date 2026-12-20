import "./statistics-strip.css";

const statistics = [
  {
    value: "1.36 million",
    description: "asteroids with well-determined orbits are known",
    source: "ESA NEO Coordination Centre",
    href: "https://neo.ssa.esa.int/search-for-asteroids",
    date: "19 Dec 2026",
  },
  {
    value: "~43%",
    description:
      "of near-Earth asteroids larger than 140 m are estimated found",
    source: "NASA CNEOS",
    href: "https://cneos.jpl.nasa.gov/stats/",
    date: "estimate; source checked 20 Dec 2026",
  },
  {
    value: "1.6 PB",
    description: "in the public Pan-STARRS1 DR2 archive",
    source: "STScI / MAST",
    href: "https://archive.stsci.edu/panstarrs/",
    date: "released 28 Jan 2019",
  },
  {
    value: "¾ of the sky",
    description: "repeatedly imaged by Pan-STARRS1’s 3π survey",
    source: "STScI / MAST",
    href: "https://outerspace.stsci.edu/spaces/PANSTARRS/overview",
    date: "survey archive",
  },
];

export function StatisticsStrip() {
  return (
    <section
      className="statistics-strip wrap"
      aria-label="Asteroid research in numbers"
    >
      <dl className="statistics-strip__list">
        {statistics.map((statistic) => (
          <div className="statistics-strip__item" key={statistic.value}>
            <dt className="statistics-strip__value">{statistic.value}</dt>
            <dd className="statistics-strip__description">
              {statistic.description}
            </dd>
            <dd className="statistics-strip__source">
              <a href={statistic.href} target="_blank" rel="noreferrer">
                {statistic.source}
              </a>
              <span> · {statistic.date}</span>
            </dd>
          </div>
        ))}
      </dl>
    </section>
  );
}
