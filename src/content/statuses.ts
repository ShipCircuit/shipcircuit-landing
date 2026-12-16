// The common statuses a parcel passes through, in order, with the tone each is shown in.
export const TIMELINE_STATUSES = [
  "info_received",
  "in_transit",
  "in_customs",
  "out_for_delivery",
  "delivered",
] as const;
export type TimelineStatus = (typeof TIMELINE_STATUSES)[number];

export const STATUS_TONE: Record<
  TimelineStatus,
  "info" | "progress" | "success"
> = {
  info_received: "info",
  in_transit: "progress",
  in_customs: "progress",
  out_for_delivery: "progress",
  delivered: "success",
};
