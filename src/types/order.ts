/**
 * Domain types and rules for the Week 2 practical: cancel_order(input, orders).
 *
 * No framework code lives here. This file only answers:
 *   1. What does an order look like?
 *   2. Which statuses exist and which can still be cancelled?
 *   3. What do the success and error results look like?
 */

export const ORDER_STATUSES = [
  "pending",
  "processing",
  "shipped",
  "delivered",
  "cancelled",
] as const;

export type OrderStatus = (typeof ORDER_STATUSES)[number];

export interface Order {
  customer: string;
  status: OrderStatus;
}

/** The orders store: order_id -> order. cancel_order changes it in place. */
export type Orders = Record<string, Order>;

/** Order IDs must be ORD- followed by exactly five digits, for example ORD-64388. */
export const ORDER_ID_PATTERN = /^ORD-\d{5}$/;

/** The only statuses from which cancel_order may move an order to "cancelled". */
export const CANCELLABLE_STATUSES = ["pending", "processing"] as const;
export type CancellableStatus = (typeof CANCELLABLE_STATUSES)[number];

/** Statuses refused with NOT_CANCELLABLE (cancelled has its own code). */
export const NON_CANCELLABLE_STATUSES = ["shipped", "delivered"] as const;
export type NonCancellableStatus = (typeof NON_CANCELLABLE_STATUSES)[number];

/**
 * Raw tool input. Both fields are unknown because the model can send anything:
 * missing fields, wrong types, blank strings, extra keys.
 */
export interface CancelOrderInput {
  order_id?: unknown;
  reason?: unknown;
}

/** Machine-readable error codes returned in { isError: true, code, ... }. */
export type ErrorCode =
  | "INVALID_INPUT"
  | "NOT_FOUND"
  | "ALREADY_CANCELLED"
  | "NOT_CANCELLABLE";

/**
 * Every failure uses this one shape:
 *
 *   isError    always true
 *   code       machine-readable identifier
 *   message    what went wrong, safe to show to the user
 *   next_step  what the model must do to fix the call
 *   retryable  always false: every failure is a bad input or a business rule
 *   status     present only on NOT_CANCELLABLE: the order's current status
 */
export interface CancelOrderError {
  isError: true;
  code: ErrorCode;
  message: string;
  next_step: string;
  retryable: false;
  status?: OrderStatus;
}

/** Success: the order is now cancelled. */
export interface CancelOrderSuccess {
  order_id: string;
  status: "cancelled";
}

export type CancelOrderResult = CancelOrderSuccess | CancelOrderError;
