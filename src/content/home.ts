export const questions = [
  [
    "Is this a precovery?",
    "The software recovers a known asteroid. The 2010 images predate its 2013 discovery, so they could extend the time span used to calculate its orbit. The possible precovery still needs independent review.",
  ],
  [
    "What about the second track?",
    "The example also reports an unconfirmed candidate. Its reference file covers only asteroid 764647. A failure to match that single object cannot establish a discovery.",
  ],
  [
    "How can I check the measurements?",
    "Run the real example and open tracklet_members.csv for the individual positions. Compare T001 with the fitted motion and mask flags in tracklets.csv.",
  ],
] as const;

export const workflow = [
  [
    "Find sources",
    "Each point is a detection from one of four Pan-STARRS1 images. Parallax measures sources in each image independently, then uses the stars to line up their positions.",
  ],
  [
    "Remove stationary points",
    "Stars appear in almost the same place each time. Parallax sets those detections aside and screens out points in the glare around bright stars.",
  ],
  [
    "Link the motion",
    "A sequence of points moving at a consistent speed and direction forms a tracklet. Two sequences fit that pattern here. A tracklet alone cannot identify an object.",
  ],
  [
    "Check identities",
    "The lower track matches asteroid 764647. The upper track is an unconfirmed candidate. The example only compares against one reference, so an unmatched track may still belong to a known object.",
  ],
] as const;
