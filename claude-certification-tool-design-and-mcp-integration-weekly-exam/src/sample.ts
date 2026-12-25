import { createOrders } from "./data/orders.js";
import { SAMPLE_CALLS } from "./data/sample-calls.js";
import { cancel_order } from "./tools/cancel-order.js";

/**
 * Runs the eight Week 2 practical calls, in order, against one fresh copy of
 * the exam orders and prints every input, every result and the final orders.
 *
 * Run:  npm start   (or: npm run sample)
 */

const orders = createOrders();

console.log("cancel_order - Week 2 practical sample run");
console.log(`Date: ${new Date().toISOString()}`);
console.log("");
console.log("Orders before:");
console.log(JSON.stringify(orders, null, 2));
console.log("");
console.log("Calls (in order):");

SAMPLE_CALLS.forEach((call, index) => {
  const orderId = typeof call.order_id === "string" ? call.order_id : undefined;
  const before =
    orderId !== undefined && Object.hasOwn(orders, orderId) ? orders[orderId]?.status : undefined;

  const result = cancel_order(call, orders);

  console.log("");
  console.log(`${index + 1}. cancel_order(${JSON.stringify(call)})`);
  console.log(`   -> ${JSON.stringify(result)}`);
  if (before !== undefined && !("isError" in result)) {
    console.log(`   ${orderId}: ${before} -> ${result.status}`);
  }
});

console.log("");
console.log("Orders after:");
console.log(JSON.stringify(orders, null, 2));
