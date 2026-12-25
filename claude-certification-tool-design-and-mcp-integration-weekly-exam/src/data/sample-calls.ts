import type { CancelOrderInput } from "../types/order.js";

/**
 * The eight calls from the Week 2 practical, in the exact order given.
 * They run against one shared orders map, so each call sees the changes made
 * by the calls before it.
 */
export const SAMPLE_CALLS: readonly CancelOrderInput[] = [
  { order_id: "ORD-55746", reason: "Price too high" },
  { order_id: "ORD-19643", reason: "Not needed" },
  { order_id: "ORD-78541", reason: " " },
  { order_id: "ORD-95968", reason: "Duplicate request" },
  { order_id: "ord55746", reason: "Address change" },
  { order_id: "ORD-64388", reason: "Customer ordered twice" },
  { reason: "Wrong item" },
  { order_id: "ORD-25553", reason: "Late delivery" },
];
