import type {
  CancelOrderError,
  CancelOrderInput,
  CancelOrderResult,
  ErrorCode,
  OrderStatus,
  Orders,
} from "../types/order.js";
import { ORDER_ID_PATTERN } from "../types/order.js";

/**
 * MCP-style tool handler for the Week 2 practical.
 *
 *   cancel_order(input, orders)
 *
 * Rules, checked strictly in this order:
 *   1. order_id is required and must match ORD- followed by exactly 5 digits;
 *      reason is required and must not be blank. Otherwise INVALID_INPUT.
 *   2. Unknown order_id -> NOT_FOUND.
 *   3. status "cancelled" -> ALREADY_CANCELLED.
 *      status "shipped" or "delivered" -> NOT_CANCELLABLE (includes status).
 *   4. status "pending" or "processing" -> set status to "cancelled" in place
 *      and return { order_id, status: "cancelled" }.
 *
 * Every error is { isError: true, code, message, next_step, retryable: false }.
 * Nothing is changed unless rule 4 succeeds.
 */

/** Shorten values echoed in messages so an oversized input cannot flood the response. */
function preview(value: string, max = 40): string {
  return value.length <= max ? value : `${value.slice(0, max)}... (${value.length} chars)`;
}

function fail(
  code: ErrorCode,
  message: string,
  next_step: string,
  status?: OrderStatus,
): CancelOrderError {
  const error: CancelOrderError = {
    isError: true,
    code,
    message,
    next_step,
    retryable: false,
  };
  if (status !== undefined) {
    error.status = status;
  }
  return error;
}

/** One thing that is wrong with the input, plus how the model should fix it. */
interface ValidationIssue {
  problem: string;
  fix: string;
}

const ORDER_ID_FIX =
  "order_id as a string in the form ORD- followed by exactly 5 digits (for example ORD-64388)";
const REASON_FIX = "a non-blank reason explaining why the order is being cancelled";

/** Rule 1a: order_id is required and must match ORD- followed by exactly 5 digits. */
function validateOrderId(raw: unknown): ValidationIssue | null {
  if (raw === undefined || raw === null || (typeof raw === "string" && raw.trim() === "")) {
    return { problem: "order_id is required and must not be blank", fix: ORDER_ID_FIX };
  }
  if (typeof raw !== "string") {
    return {
      problem: `order_id must be a string in the form ORD- followed by exactly 5 digits (received ${typeof raw})`,
      fix: ORDER_ID_FIX,
    };
  }
  if (!ORDER_ID_PATTERN.test(raw)) {
    return {
      problem: `order_id ${JSON.stringify(preview(raw))} is not valid: it must match ORD- followed by exactly 5 digits (for example ORD-64388)`,
      fix: ORDER_ID_FIX,
    };
  }
  return null;
}

/** Rule 1b: reason is required and must not be blank. */
function validateReason(raw: unknown): ValidationIssue | null {
  if (raw === undefined || raw === null) {
    return { problem: "reason is required and must not be blank", fix: REASON_FIX };
  }
  if (typeof raw !== "string") {
    return {
      problem: `reason must be a string and must not be blank (received ${typeof raw})`,
      fix: REASON_FIX,
    };
  }
  if (raw.trim() === "") {
    return { problem: "reason must not be blank", fix: REASON_FIX };
  }
  return null;
}

export function cancel_order(input: CancelOrderInput, orders: Orders): CancelOrderResult {
  // Defensive: a non-object input (null, undefined, array, primitive) has no fields.
  const raw: CancelOrderInput =
    input !== null && typeof input === "object" && !Array.isArray(input) ? input : {};

  // Rule 1: validate BOTH fields before looking at the orders map or any status.
  const issues: ValidationIssue[] = [];
  const orderIdIssue = validateOrderId(raw.order_id);
  if (orderIdIssue !== null) issues.push(orderIdIssue);
  const reasonIssue = validateReason(raw.reason);
  if (reasonIssue !== null) issues.push(reasonIssue);

  if (issues.length > 0) {
    return fail(
      "INVALID_INPUT",
      `Invalid input: ${issues.map((issue) => issue.problem).join("; ")}.`,
      `Call cancel_order again with ${issues.map((issue) => issue.fix).join(" and ")}.`,
    );
  }

  // Rule 1 passed, so order_id is a string matching ORD- + 5 digits.
  const orderId = raw.order_id as string;

  // Rule 2: unknown order_id.
  const order = Object.hasOwn(orders, orderId) ? orders[orderId] : undefined;
  if (order === undefined) {
    return fail(
      "NOT_FOUND",
      `No order found with order_id ${JSON.stringify(orderId)}.`,
      "Do not retry with the same order_id. Ask the user to confirm the order ID from their orders; order IDs look like ORD-64388.",
    );
  }

  // Rule 3: statuses that cannot be cancelled.
  if (order.status === "cancelled") {
    return fail(
      "ALREADY_CANCELLED",
      `Order ${orderId} is already cancelled. No change was made.`,
      "Do not retry this cancellation. Tell the user the order is already cancelled.",
    );
  }

  if (order.status === "shipped" || order.status === "delivered") {
    return fail(
      "NOT_CANCELLABLE",
      `Order ${orderId} has status "${order.status}" and cannot be cancelled. No change was made.`,
      `Do not retry this cancellation. Tell the user the order is already ${order.status}; only pending or processing orders can be cancelled.`,
      order.status,
    );
  }

  // Rule 4: pending or processing -> cancelled (in place, so the caller sees it).
  order.status = "cancelled";
  return { order_id: orderId, status: "cancelled" };
}
