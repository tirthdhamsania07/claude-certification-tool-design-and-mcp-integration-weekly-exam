/**
 * Tests for the Week 2 practical handler cancel_order(input, orders).
 *
 * Covers the eight exam calls in order, every rule and its precedence,
 * mutation behaviour and the exact result envelopes.
 *
 * Run:  npm test   (tsx tests/cancel-order.test.ts)
 */
import assert from "node:assert/strict";
import { createOrders, initialOrders } from "../src/data/orders.js";
import { SAMPLE_CALLS } from "../src/data/sample-calls.js";
import { cancel_order } from "../src/tools/cancel-order.js";
import type {
  CancelOrderError,
  CancelOrderInput,
  CancelOrderResult,
  ErrorCode,
  Orders,
} from "../src/types/order.js";

/* -------------------------------------------------------------------------- */
/* Test harness                                                               */
/* -------------------------------------------------------------------------- */

interface TestCase {
  name: string;
  section: string;
  run: () => void;
}

const tests: TestCase[] = [];
let currentSection = "";

function section(title: string): void {
  currentSection = title;
}

function test(name: string, run: TestCase["run"]): void {
  tests.push({ name, section: currentSection, run });
}

/* -------------------------------------------------------------------------- */
/* Helpers                                                                    */
/* -------------------------------------------------------------------------- */

const ERROR_KEYS = ["code", "isError", "message", "next_step", "retryable"];

function freshOrders(): Orders {
  return createOrders();
}

function statusOf(orders: Orders, orderId: string): string | undefined {
  return orders[orderId]?.status;
}

function snapshot(orders: Orders): string {
  return JSON.stringify(orders);
}

function sampleCall(index: number): CancelOrderInput {
  const call = SAMPLE_CALLS[index];
  assert.ok(call !== undefined, `missing sample call #${index + 1}`);
  return call;
}

/** Assert the result is an error with the expected code and a complete envelope. */
function expectError(result: CancelOrderResult, code: ErrorCode): CancelOrderError {
  assert.ok("isError" in result, `expected an error result, got ${JSON.stringify(result)}`);
  assert.equal(result.isError, true);
  assert.equal(result.code, code, `expected ${code}, got ${result.code}: ${result.message}`);
  assert.equal(result.retryable, false);
  assert.equal(typeof result.message, "string");
  assert.ok(result.message.trim().length > 0, "message must not be empty");
  assert.equal(typeof result.next_step, "string");
  assert.ok(result.next_step.trim().length > 0, "next_step must not be empty");
  return result;
}

/** Assert the result is the exact success shape { order_id, status: "cancelled" }. */
function expectSuccess(result: CancelOrderResult, orderId: string): void {
  assert.ok(!("isError" in result), `expected success, got ${JSON.stringify(result)}`);
  assert.deepEqual(result, { order_id: orderId, status: "cancelled" });
}

function expectKeys(error: CancelOrderError, extra: string[] = []): void {
  assert.deepEqual(Object.keys(error).sort(), [...ERROR_KEYS, ...extra].sort());
}

/* -------------------------------------------------------------------------- */
/* 1. Exam sample calls (in order)                                            */
/* -------------------------------------------------------------------------- */

section("1. Exam sample calls (in order)");

const examOrders = freshOrders();
const examResults: CancelOrderResult[] = [];

test("T01 call 1: ORD-55746 (processing) with a valid reason is cancelled", () => {
  const result = cancel_order(sampleCall(0), examOrders);
  examResults.push(result);
  expectSuccess(result, "ORD-55746");
  assert.equal(statusOf(examOrders, "ORD-55746"), "cancelled");
});

test("T02 call 2: ORD-19643 is unknown -> NOT_FOUND", () => {
  const before = snapshot(examOrders);
  const result = cancel_order(sampleCall(1), examOrders);
  examResults.push(result);
  const error = expectError(result, "NOT_FOUND");
  assert.match(error.message, /ORD-19643/);
  assert.match(error.next_step, /confirm the order ID/i);
  assert.equal(snapshot(examOrders), before);
});

test("T03 call 3: ORD-78541 with a blank reason -> INVALID_INPUT, not NOT_CANCELLABLE", () => {
  const before = snapshot(examOrders);
  const result = cancel_order(sampleCall(2), examOrders);
  examResults.push(result);
  const error = expectError(result, "INVALID_INPUT");
  assert.match(error.message, /reason/);
  assert.match(error.message, /blank/);
  assert.equal(statusOf(examOrders, "ORD-78541"), "delivered");
  assert.equal(snapshot(examOrders), before);
});

test("T04 call 4: ORD-95968 is already cancelled -> ALREADY_CANCELLED", () => {
  const before = snapshot(examOrders);
  const result = cancel_order(sampleCall(3), examOrders);
  examResults.push(result);
  const error = expectError(result, "ALREADY_CANCELLED");
  assert.match(error.message, /ORD-95968/);
  assert.equal(statusOf(examOrders, "ORD-95968"), "cancelled");
  assert.equal(snapshot(examOrders), before);
});

test("T05 call 5: ord55746 is malformed -> INVALID_INPUT and ORD-55746 is untouched", () => {
  const before = snapshot(examOrders);
  const result = cancel_order(sampleCall(4), examOrders);
  examResults.push(result);
  const error = expectError(result, "INVALID_INPUT");
  assert.match(error.message, /order_id/);
  assert.match(error.message, /ord55746/);
  assert.equal(statusOf(examOrders, "ORD-55746"), "cancelled");
  assert.equal(snapshot(examOrders), before);
});

test("T06 call 6: ORD-64388 (pending) with a valid reason is cancelled", () => {
  const result = cancel_order(sampleCall(5), examOrders);
  examResults.push(result);
  expectSuccess(result, "ORD-64388");
  assert.equal(statusOf(examOrders, "ORD-64388"), "cancelled");
});

test("T07 call 7: missing order_id -> INVALID_INPUT", () => {
  const before = snapshot(examOrders);
  const result = cancel_order(sampleCall(6), examOrders);
  examResults.push(result);
  const error = expectError(result, "INVALID_INPUT");
  assert.match(error.message, /order_id/);
  assert.equal(snapshot(examOrders), before);
});

test("T08 call 8: ORD-25553 (shipped) -> NOT_CANCELLABLE with status shipped", () => {
  const before = snapshot(examOrders);
  const result = cancel_order(sampleCall(7), examOrders);
  examResults.push(result);
  const error = expectError(result, "NOT_CANCELLABLE");
  assert.equal(error.status, "shipped");
  assert.match(error.message, /ORD-25553/);
  assert.match(error.message, /shipped/);
  assert.equal(statusOf(examOrders, "ORD-25553"), "shipped");
  assert.equal(snapshot(examOrders), before);
});

test("T09 final orders after the eight calls match the expected state", () => {
  assert.deepEqual(examOrders, {
    "ORD-64388": { customer: "Vyas Books", status: "cancelled" },
    "ORD-95968": { customer: "Patel Traders", status: "cancelled" },
    "ORD-55746": { customer: "Mehta Foods", status: "cancelled" },
    "ORD-25553": { customer: "Rana Pharma", status: "shipped" },
    "ORD-78541": { customer: "Joshi Textiles", status: "delivered" },
  });
});

test("T10 the eight results are OK, NOT_FOUND, INVALID_INPUT, ALREADY_CANCELLED, INVALID_INPUT, OK, INVALID_INPUT, NOT_CANCELLABLE", () => {
  assert.deepEqual(
    examResults.map((result) => ("isError" in result ? result.code : "OK")),
    [
      "OK",
      "NOT_FOUND",
      "INVALID_INPUT",
      "ALREADY_CANCELLED",
      "INVALID_INPUT",
      "OK",
      "INVALID_INPUT",
      "NOT_CANCELLABLE",
    ],
  );
});

/* -------------------------------------------------------------------------- */
/* 2. Rule 1 - input validation (before lookup and status)                    */
/* -------------------------------------------------------------------------- */

section("2. Rule 1 - input validation");

test("T11 missing reason -> INVALID_INPUT, order unchanged", () => {
  const orders = freshOrders();
  const before = snapshot(orders);
  const error = expectError(cancel_order({ order_id: "ORD-64388" }, orders), "INVALID_INPUT");
  assert.match(error.message, /reason/);
  assert.match(error.next_step, /reason/);
  assert.equal(snapshot(orders), before);
});

test("T12 blank reason variants -> INVALID_INPUT, order unchanged", () => {
  for (const reason of ["", "   ", "\t\n", " \u00a0 "]) {
    const orders = freshOrders();
    const before = snapshot(orders);
    const error = expectError(
      cancel_order({ order_id: "ORD-64388", reason }, orders),
      "INVALID_INPUT",
    );
    assert.match(error.message, /reason/);
    assert.equal(snapshot(orders), before);
  }
});

test("T13 non-string reason -> INVALID_INPUT, order unchanged", () => {
  for (const reason of [123, null, true, ["x"], { text: "x" }]) {
    const orders = freshOrders();
    const before = snapshot(orders);
    const error = expectError(
      cancel_order({ order_id: "ORD-64388", reason }, orders),
      "INVALID_INPUT",
    );
    assert.match(error.message, /reason/);
    assert.equal(snapshot(orders), before);
  }
});

test("T14 missing or blank order_id -> INVALID_INPUT, order unchanged", () => {
  for (const input of [
    {},
    { order_id: undefined, reason: "Valid" },
    { order_id: null, reason: "Valid" },
    { order_id: "", reason: "Valid" },
    { order_id: "   ", reason: "Valid" },
  ] as CancelOrderInput[]) {
    const orders = freshOrders();
    const before = snapshot(orders);
    const error = expectError(cancel_order(input, orders), "INVALID_INPUT");
    assert.match(error.message, /order_id/);
    assert.match(error.next_step, /order_id/);
    assert.equal(snapshot(orders), before);
  }
});

test("T15 non-string order_id -> INVALID_INPUT, order unchanged", () => {
  for (const orderId of [64388, null, true, ["ORD-64388"], { id: "ORD-64388" }]) {
    const orders = freshOrders();
    const before = snapshot(orders);
    const error = expectError(
      cancel_order({ order_id: orderId, reason: "Valid" }, orders),
      "INVALID_INPUT",
    );
    assert.match(error.message, /order_id/);
    assert.equal(snapshot(orders), before);
  }
});

test("T16 malformed order_id formats -> INVALID_INPUT, order unchanged", () => {
  const malformed = [
    "ORD-1234", // 4 digits
    "ORD-123456", // 6 digits
    "ord-64388", // lowercase prefix
    "ORD64388", // no hyphen
    "ORD-6438A", // letter in digits
    " ORD-64388", // leading space
    "ORD-64388 ", // trailing space
    "ORD-64388\n", // trailing newline
    "ORD-\u0666\u0664\u0663\u0668\u0668", // non-ASCII digits
    "ORD--64388", // double hyphen
    "64388", // digits only
    "ORD_64388", // underscore instead of hyphen
  ];
  for (const orderId of malformed) {
    const orders = freshOrders();
    const before = snapshot(orders);
    const error = expectError(
      cancel_order({ order_id: orderId, reason: "Valid" }, orders),
      "INVALID_INPUT",
    );
    assert.match(error.message, /order_id/);
    assert.match(error.next_step, /ORD-/);
    assert.equal(snapshot(orders), before);
  }
});

test("T17 both fields invalid -> one INVALID_INPUT naming both fields", () => {
  const orders = freshOrders();
  const before = snapshot(orders);
  const error = expectError(cancel_order({ order_id: "bad", reason: " " }, orders), "INVALID_INPUT");
  assert.match(error.message, /order_id/);
  assert.match(error.message, /reason/);
  assert.match(error.next_step, /order_id/);
  assert.match(error.next_step, /reason/);
  assert.equal(snapshot(orders), before);
});

test("T18 non-object input (null, undefined, string, number, array) -> INVALID_INPUT", () => {
  for (const input of [null, undefined, "ORD-64388", 42, [], [1, 2]]) {
    const orders = freshOrders();
    const before = snapshot(orders);
    const error = expectError(
      cancel_order(input as unknown as CancelOrderInput, orders),
      "INVALID_INPUT",
    );
    assert.match(error.message, /order_id/);
    assert.match(error.message, /reason/);
    assert.equal(snapshot(orders), before);
  }
});

test("T19 oversized order_id -> INVALID_INPUT with a shortened echo", () => {
  const orders = freshOrders();
  const error = expectError(
    cancel_order({ order_id: "X".repeat(10000), reason: "Valid" }, orders),
    "INVALID_INPUT",
  );
  assert.match(error.message, /\(10000 chars\)/);
  assert.ok(error.message.length < 400, `message too long: ${error.message.length}`);
});

test("T20 a long non-blank reason is accepted (no length limit in the rules)", () => {
  const orders = freshOrders();
  expectSuccess(cancel_order({ order_id: "ORD-64388", reason: "r".repeat(10000) }, orders), "ORD-64388");
  assert.equal(statusOf(orders, "ORD-64388"), "cancelled");
});

test("T21 rule 1 runs before rule 2: unknown ID with a blank reason -> INVALID_INPUT", () => {
  const orders = freshOrders();
  const before = snapshot(orders);
  expectError(cancel_order({ order_id: "ORD-99999", reason: " " }, orders), "INVALID_INPUT");
  assert.equal(snapshot(orders), before);
  // With a valid reason the same unknown ID reaches rule 2.
  expectError(cancel_order({ order_id: "ORD-99999", reason: "Valid" }, orders), "NOT_FOUND");
});

test("T22 rule 1 runs before rule 3: shipped/delivered with a missing reason -> INVALID_INPUT", () => {
  const orders = freshOrders();
  const before = snapshot(orders);
  expectError(cancel_order({ order_id: "ORD-25553" }, orders), "INVALID_INPUT");
  expectError(cancel_order({ order_id: "ORD-78541" }, orders), "INVALID_INPUT");
  expectError(cancel_order({ order_id: "ORD-95968" }, orders), "INVALID_INPUT");
  assert.equal(snapshot(orders), before);
});

/* -------------------------------------------------------------------------- */
/* 3. Rules 2-4 - lookup, statuses and mutation                               */
/* -------------------------------------------------------------------------- */

section("3. Rules 2-4 - lookup, statuses and mutation");

test("T23 unknown well-formed ID with a valid reason -> NOT_FOUND, orders unchanged", () => {
  const orders = freshOrders();
  const before = snapshot(orders);
  const error = expectError(
    cancel_order({ order_id: "ORD-00000", reason: "No longer needed" }, orders),
    "NOT_FOUND",
  );
  assert.match(error.message, /ORD-00000/);
  assert.match(error.next_step, /confirm the order ID/i);
  assert.equal(snapshot(orders), before);
});

test("T24 delivered order with a valid reason -> NOT_CANCELLABLE, status delivered", () => {
  const orders = freshOrders();
  const before = snapshot(orders);
  const error = expectError(
    cancel_order({ order_id: "ORD-78541", reason: "Too late" }, orders),
    "NOT_CANCELLABLE",
  );
  assert.equal(error.status, "delivered");
  assert.match(error.message, /delivered/);
  assert.match(error.next_step, /delivered/);
  assert.match(error.next_step, /pending or processing/);
  assert.equal(snapshot(orders), before);
});

test("T25 shipped order with a valid reason -> NOT_CANCELLABLE, status shipped", () => {
  const orders = freshOrders();
  const before = snapshot(orders);
  const error = expectError(
    cancel_order({ order_id: "ORD-25553", reason: "Late delivery" }, orders),
    "NOT_CANCELLABLE",
  );
  assert.equal(error.status, "shipped");
  assert.match(error.message, /shipped/);
  assert.match(error.next_step, /shipped/);
  assert.equal(snapshot(orders), before);
});

test("T26 already cancelled order with a valid reason -> ALREADY_CANCELLED", () => {
  const orders = freshOrders();
  const before = snapshot(orders);
  const error = expectError(
    cancel_order({ order_id: "ORD-95968", reason: "Duplicate request" }, orders),
    "ALREADY_CANCELLED",
  );
  assert.match(error.message, /already cancelled/);
  assert.match(error.next_step, /already cancelled/);
  assert.equal(snapshot(orders), before);
});

test("T27 pending order with a valid reason -> cancelled", () => {
  const orders = freshOrders();
  expectSuccess(cancel_order({ order_id: "ORD-64388", reason: "Wrong item" }, orders), "ORD-64388");
  assert.equal(statusOf(orders, "ORD-64388"), "cancelled");
});

test("T28 processing order with a valid reason -> cancelled", () => {
  const orders = freshOrders();
  expectSuccess(cancel_order({ order_id: "ORD-55746", reason: "Price too high" }, orders), "ORD-55746");
  assert.equal(statusOf(orders, "ORD-55746"), "cancelled");
});

test("T29 cancelling the same order twice: success then ALREADY_CANCELLED", () => {
  const orders = freshOrders();
  const first = cancel_order({ order_id: "ORD-64388", reason: "Wrong item" }, orders);
  expectSuccess(first, "ORD-64388");
  const second = cancel_order({ order_id: "ORD-64388", reason: "Wrong item" }, orders);
  expectError(second, "ALREADY_CANCELLED");
  assert.equal(statusOf(orders, "ORD-64388"), "cancelled");
});

test("T30 refused calls never change any order", () => {
  const orders = freshOrders();
  const before = snapshot(orders);
  cancel_order({ order_id: "ORD-99999", reason: "Valid" }, orders); // NOT_FOUND
  cancel_order({ order_id: "ORD-95968", reason: "Valid" }, orders); // ALREADY_CANCELLED
  cancel_order({ order_id: "ORD-25553", reason: "Valid" }, orders); // NOT_CANCELLABLE
  cancel_order({ order_id: "ORD-78541", reason: "Valid" }, orders); // NOT_CANCELLABLE
  cancel_order({ order_id: "ORD-64388", reason: " " }, orders); // INVALID_INPUT
  cancel_order({ order_id: "bad", reason: "Valid" }, orders); // INVALID_INPUT
  assert.equal(snapshot(orders), before);
});

test("T31 works with any plain orders map, not just the exam data", () => {
  const orders: Orders = { "ORD-00001": { customer: "Test Co", status: "pending" } };
  expectSuccess(cancel_order({ order_id: "ORD-00001", reason: "Test" }, orders), "ORD-00001");
  assert.deepEqual(orders, { "ORD-00001": { customer: "Test Co", status: "cancelled" } });
});

test("T32 only the target order changes; customers and other statuses are untouched", () => {
  const orders = freshOrders();
  cancel_order({ order_id: "ORD-64388", reason: "Wrong item" }, orders);
  assert.deepEqual(Object.keys(orders).sort(), Object.keys(initialOrders).sort());
  assert.deepEqual(orders["ORD-64388"], { customer: "Vyas Books", status: "cancelled" });
  for (const orderId of ["ORD-95968", "ORD-55746", "ORD-25553", "ORD-78541"]) {
    assert.deepEqual(orders[orderId], initialOrders[orderId]);
  }
});

test("T33 createOrders returns fresh copies: initialOrders is never mutated", () => {
  const first = freshOrders();
  cancel_order({ order_id: "ORD-64388", reason: "Wrong item" }, first);
  assert.equal(statusOf(first, "ORD-64388"), "cancelled");
  assert.equal(statusOf(initialOrders, "ORD-64388"), "pending");
  assert.equal(statusOf(freshOrders(), "ORD-64388"), "pending");
});

test("T34 success mutates the passed orders object in place and returns only order_id and status", () => {
  const orders = freshOrders();
  const result = cancel_order({ order_id: "ORD-55746", reason: "Price too high" }, orders);
  assert.ok(!("isError" in result));
  assert.deepEqual(Object.keys(result).sort(), ["order_id", "status"]);
  assert.equal(orders["ORD-55746"]?.status, "cancelled");
});

/* -------------------------------------------------------------------------- */
/* 4. Result contract                                                         */
/* -------------------------------------------------------------------------- */

section("4. Result contract");

test("T35 success result has exactly { order_id, status: 'cancelled' } and no isError", () => {
  const orders = freshOrders();
  const result = cancel_order({ order_id: "ORD-64388", reason: "Wrong item" }, orders);
  assert.deepEqual(result, { order_id: "ORD-64388", status: "cancelled" });
  assert.equal("isError" in result, false);
});

test("T36 error envelopes have the exact keys; only NOT_CANCELLABLE adds status", () => {
  const orders = freshOrders();
  expectKeys(expectError(cancel_order({}, orders), "INVALID_INPUT"));
  expectKeys(expectError(cancel_order({ order_id: "ORD-99999", reason: "Valid" }, orders), "NOT_FOUND"));
  expectKeys(expectError(cancel_order({ order_id: "ORD-95968", reason: "Valid" }, orders), "ALREADY_CANCELLED"));
  expectKeys(expectError(cancel_order({ order_id: "ORD-25553", reason: "Valid" }, orders), "NOT_CANCELLABLE"), ["status"]);
});

test("T37 every error code has retryable: false", () => {
  const orders = freshOrders();
  const errors = [
    expectError(cancel_order({}, orders), "INVALID_INPUT"),
    expectError(cancel_order({ order_id: "ORD-99999", reason: "Valid" }, orders), "NOT_FOUND"),
    expectError(cancel_order({ order_id: "ORD-95968", reason: "Valid" }, orders), "ALREADY_CANCELLED"),
    expectError(cancel_order({ order_id: "ORD-25553", reason: "Valid" }, orders), "NOT_CANCELLABLE"),
  ];
  for (const error of errors) {
    assert.equal(error.retryable, false);
    assert.equal(error.isError, true);
  }
});

test("T38 next_step tells the model exactly what to fix for each error", () => {
  const orders = freshOrders();
  const missingId = expectError(cancel_order({ reason: "Wrong item" }, orders), "INVALID_INPUT");
  assert.match(missingId.next_step, /order_id/);
  assert.match(missingId.next_step, /ORD-/);

  const blankReason = expectError(cancel_order({ order_id: "ORD-64388", reason: " " }, orders), "INVALID_INPUT");
  assert.match(blankReason.next_step, /reason/);

  const notFound = expectError(cancel_order({ order_id: "ORD-99999", reason: "Valid" }, orders), "NOT_FOUND");
  assert.match(notFound.next_step, /confirm the order ID/i);

  const already = expectError(cancel_order({ order_id: "ORD-95968", reason: "Valid" }, orders), "ALREADY_CANCELLED");
  assert.match(already.next_step, /already cancelled/);

  const notCancellable = expectError(cancel_order({ order_id: "ORD-25553", reason: "Valid" }, orders), "NOT_CANCELLABLE");
  assert.match(notCancellable.next_step, /shipped/);
  assert.match(notCancellable.next_step, /pending or processing/);
});

test("T39 messages name the offending value or order", () => {
  const orders = freshOrders();
  const malformed = expectError(cancel_order({ order_id: "ord55746", reason: "Valid" }, orders), "INVALID_INPUT");
  assert.match(malformed.message, /ord55746/);

  const notFound = expectError(cancel_order({ order_id: "ORD-19643", reason: "Valid" }, orders), "NOT_FOUND");
  assert.match(notFound.message, /ORD-19643/);

  const already = expectError(cancel_order({ order_id: "ORD-95968", reason: "Valid" }, orders), "ALREADY_CANCELLED");
  assert.match(already.message, /ORD-95968/);

  const notCancellable = expectError(cancel_order({ order_id: "ORD-25553", reason: "Valid" }, orders), "NOT_CANCELLABLE");
  assert.match(notCancellable.message, /ORD-25553/);
  assert.match(notCancellable.message, /shipped/);
});

/* -------------------------------------------------------------------------- */
/* Run                                                                        */
/* -------------------------------------------------------------------------- */

console.log("cancel_order - test log");
console.log(`Date:    ${new Date().toISOString()}`);
console.log("Command: npm test   (tsx tests/cancel-order.test.ts)");
console.log("Handler: cancel_order(input, orders) from src/tools/cancel-order.ts");
console.log("");

let passed = 0;
const failures: string[] = [];
let lastSection = "";

for (const [index, entry] of tests.entries()) {
  if (entry.section !== lastSection) {
    lastSection = entry.section;
    console.log(`== ${entry.section} ==`);
  }
  const label = `${entry.name.split(" ")[0]} ${entry.name.split(" ").slice(1).join(" ")}`;
  try {
    entry.run();
    passed++;
    console.log(`PASS  ${label}`);
  } catch (error) {
    failures.push(entry.name);
    console.log(`FAIL  ${label}`);
    const message = error instanceof Error ? error.message : String(error);
    console.log(`      ${message.split("\n").join("\n      ")}`);
  }
}

console.log("");
console.log(`RESULT ${passed}/${tests.length} checks passed, ${failures.length} failed`);
if (failures.length > 0) {
  process.exitCode = 1;
}
