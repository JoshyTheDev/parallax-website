// Headline transition between the rotating questions: a readout scan.
//
// Every question stays exactly where the browser lays it out. Nothing moves,
// stretches or scatters. A single edge sweeps across the headline from left to
// right, the way a detector reads out a frame. Text to the left of the edge is
// the incoming question, text to the right is the outgoing one, and a hairline
// rides on the edge. Each question is only ever shown on one side of the edge,
// so letters from the two questions never overlap.

export const HOLD_SECONDS = 8;
export const TRANSITION_SECONDS = 0.9;
export const CYCLE_SECONDS = HOLD_SECONDS + TRANSITION_SECONDS;

export type Schedule = {
  slot: number;
  from: number;
  to: number;
  shown: number;
  // 0 to 1 through a transition, or -1 while a question is held.
  progress: number;
};

// Follows the clock: which question is held, and how far the next transition
// has got. The clock stands still while playback is paused.
export function scheduleAt(time: number, count: number): Schedule {
  const slot = Math.floor(time / CYCLE_SECONDS);
  const local = time - slot * CYCLE_SECONDS;
  const from = slot % count;
  const to = (slot + 1) % count;
  if (local < HOLD_SECONDS) {
    return { slot, from, to, shown: from, progress: -1 };
  }
  const progress = Math.min(1, (local - HOLD_SECONDS) / TRANSITION_SECONDS);
  return { slot, from, to, shown: to, progress };
}

const easeInOutCubic = (t: number) =>
  t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;

// Shows the held question, or, during a transition, the outgoing question to
// the right of the scan edge and the incoming question to its left. The
// questions share the headline's width, so percentages line up across them.
export function applyScan(
  sizers: readonly (HTMLElement | null)[],
  scan: HTMLElement | null,
  schedule: Schedule,
) {
  const active = schedule.progress >= 0 && schedule.progress < 1;
  const edge = active ? easeInOutCubic(schedule.progress) * 100 : 0;
  sizers.forEach((element, index) => {
    if (!element) return;
    let visible = index === schedule.shown;
    let clip = "none";
    if (active && index === schedule.to) {
      visible = true;
      clip = `inset(0 ${100 - edge}% 0 0)`;
    } else if (active && index === schedule.from) {
      visible = true;
      clip = `inset(0 0 0 ${edge}%)`;
    }
    element.style.visibility = visible ? "visible" : "hidden";
    element.style.clipPath = clip;
  });
  if (scan) {
    scan.style.left = `${edge}%`;
    // The hairline is strongest mid-sweep and absent while a question is held.
    scan.style.opacity = active
      ? String(0.5 * Math.sin(Math.PI * schedule.progress))
      : "0";
  }
}
