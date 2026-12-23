// The research status of asteroid 764647, the site's worked example. Every page
// that mentions the asteroid reads its name and status from here, so they cannot
// disagree. tests/site/test_candidate_status.py and smoke_site.py both check the
// wording, so a change of status has to be made deliberately in all three.
export const CANDIDATE = {
  number: "764647",
  name: "asteroid 764647",
  // The status line under the Evidence heading.
  status: "Unconfirmed candidate. Not yet reviewed by the Minor Planet Center.",
  // The label beside the track on the plot.
  label: "Unconfirmed",
  // For use after the name in a sentence.
  description: "an unconfirmed candidate",
  // A clause about the match between the track and the asteroid.
  matchStatus: "match is unconfirmed",
} as const;
