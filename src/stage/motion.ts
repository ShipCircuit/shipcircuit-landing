// The followed shipment (Newark, NJ → Detroit border hub → Toronto) against the tracking scene's
// progress. The card in scenes-core.tsx uses the same thresholds: departs at 0.15, reaches the border
// and customs at 0.5, is out for delivery from 0.72 and delivered at 0.92.
import { smoothstep } from "@/runtime/timeline";

export const TRACKING_STEPS = {
  headAt(p: number, stopU: number[]): number {
    const hub = stopU[1];
    if (p < 0.5) return smoothstep(0.15, 0.5, p) * hub;
    if (p < 0.72) return hub;
    return hub + smoothstep(0.72, 0.92, p) * (1 - hub);
  },
  /** Where status checks happen: sparse far from delivery, dense close to it. */
  checks(stopU: number[]): number[] {
    const hub = stopU[1];
    const last = 1 - hub;
    return [
      0.3 * hub,
      0.62 * hub,
      0.86 * hub,
      hub,
      hub + last * 0.4,
      hub + last * 0.72,
      1,
    ];
  },
};
