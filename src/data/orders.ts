import type { Orders } from "../types/order.js";

/**
 * The five orders from the Week 2 practical.
 *
 * cancel_order changes an order's status in place, so every run (sample or
 * test) starts from a fresh copy made by createOrders().
 */
export const initialOrders: Readonly<Orders> = {
  "ORD-64388": { customer: "Vyas Books", status: "pending" },
  "ORD-95968": { customer: "Patel Traders", status: "cancelled" },
  "ORD-55746": { customer: "Mehta Foods", status: "processing" },
  "ORD-25553": { customer: "Rana Pharma", status: "shipped" },
  "ORD-78541": { customer: "Joshi Textiles", status: "delivered" },
};

/** Fresh, mutable copy of the exam orders (each order object is copied too). */
export function createOrders(): Orders {
  const orders: Orders = {};
  for (const [orderId, order] of Object.entries(initialOrders)) {
    orders[orderId] = { ...order };
  }
  return orders;
}
