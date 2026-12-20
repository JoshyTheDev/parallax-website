import { HomeHero } from "./hero";
import { HomepageNarrative } from "./homepage-narrative";
import { StatisticsStrip } from "./statistics-strip";
import "./home-page.css";

export function HomePage() {
  return (
    <div className="home-page">
      <HomeHero />
      <StatisticsStrip />
      <HomepageNarrative />
    </div>
  );
}
