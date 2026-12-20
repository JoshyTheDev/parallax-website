export const FIELD_PROJECTION = {
  centreX: 260,
  centreY: 190,
  referenceRa: 0.5312,
  referenceDec: 0.3956,
  scale: 12800,
} as const;

export function projectFieldPosition(ra: number, dec: number) {
  return {
    x:
      FIELD_PROJECTION.centreX +
      (FIELD_PROJECTION.referenceRa - ra) * FIELD_PROJECTION.scale,
    y:
      FIELD_PROJECTION.centreY +
      (FIELD_PROJECTION.referenceDec - dec) * FIELD_PROJECTION.scale,
  };
}
