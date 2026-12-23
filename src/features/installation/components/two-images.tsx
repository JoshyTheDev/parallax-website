import { useState } from "react";
import { ExposureCanvas } from "@/features/home/components/exposure-canvas";
import { createField } from "@/features/home/components/synthetic-sky";

const FIELD = createField({
  width: 1040,
  height: 300,
  seed: 5113,
  centre: { x: 520, y: 150 },
  step: { x: 22, y: -8 },
  sourceCount: 70,
  flawCount: 0,
});
const FIRST = 0;
const SECOND = 3;

// Two images of one patch of sky. They swap with no fade, because a clean cut is
// what makes the moving point stand out. Nothing moves unless the reader asks.
export function TwoImages() {
  const [image, setImage] = useState(FIRST);
  const [marked, setMarked] = useState(false);
  const { x, y } = FIELD.track[image];

  return (
    <figure className="two-images">
      <div className="two-images__sky">
        <ExposureCanvas field={FIELD} index={image} />
        <svg
          viewBox={`0 0 ${FIELD.box.width} ${FIELD.box.height}`}
          preserveAspectRatio="xMidYMid slice"
          role="img"
          aria-label={`${image === FIRST ? "First" : "Second"} image of a field of stars.${
            marked
              ? ` The moving point is circled${image === FIRST ? "" : ", up and to the right of where it was"}.`
              : ""
          }`}
        >
          {marked && <circle cx={x} cy={y} r={14} />}
        </svg>
      </div>
      <div className="two-images__controls">
        <fieldset>
          <legend>Show</legend>
          {[FIRST, SECOND].map((index) => (
            <label key={index}>
              <input
                type="radio"
                name="two-images"
                checked={image === index}
                onChange={() => setImage(index)}
              />
              {index === FIRST ? "First image" : "Second image"}
            </label>
          ))}
        </fieldset>
        <label>
          <input
            type="checkbox"
            checked={marked}
            onChange={() => setMarked(!marked)}
          />
          Circle the moving point
        </label>
      </div>
      <figcaption>
        Switch between the two images. The stars stay in place and one point
        moves. These are synthetic images made for this guide. They do not show
        real sky.
      </figcaption>
    </figure>
  );
}
