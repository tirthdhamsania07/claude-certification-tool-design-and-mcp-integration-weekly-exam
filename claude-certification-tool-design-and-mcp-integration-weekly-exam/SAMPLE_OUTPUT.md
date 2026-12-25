# Sample output and test output (C2)

Paste the two blocks below into **C2** of the Week 2 test.

- **Sample run command:** `npm start` (`tsx src/sample.ts`)
- **Test run command:** `npm test` (`tsx tests/cancel-order.test.ts`)
- **Result:** 8 sample calls executed in order; 39/39 tests passed.

## 1. Sample run on the exam orders and calls

```text

> weekly-exam-cancel-order@1.0.0 start
> tsx src/sample.ts

cancel_order - Week 2 practical sample run
Date: 2026-12-25T10:28:54.830Z

Orders before:
{
  "ORD-64388": {
    "customer": "Vyas Books",
    "status": "pending"
  },
  "ORD-95968": {
    "customer": "Patel Traders",
    "status": "cancelled"
  },
  "ORD-55746": {
    "customer": "Mehta Foods",
    "status": "processing"
  },
  "ORD-25553": {
    "customer": "Rana Pharma",
    "status": "shipped"
  },
  "ORD-78541": {
    "customer": "Joshi Textiles",
    "status": "delivered"
  }
}

Calls (in order):

1. cancel_order({"order_id":"ORD-55746","reason":"Price too high"})
   -> {"order_id":"ORD-55746","status":"cancelled"}
   ORD-55746: processing -> cancelled

2. cancel_order({"order_id":"ORD-19643","reason":"Not needed"})
   -> {"isError":true,"code":"NOT_FOUND","message":"No order found with order_id \"ORD-19643\".","next_step":"Do not retry with the same order_id. Ask the user to confirm the order ID from their orders; order IDs look like ORD-64388.","retryable":false}

3. cancel_order({"order_id":"ORD-78541","reason":" "})
   -> {"isError":true,"code":"INVALID_INPUT","message":"Invalid input: reason must not be blank.","next_step":"Call cancel_order again with a non-blank reason explaining why the order is being cancelled.","retryable":false}

4. cancel_order({"order_id":"ORD-95968","reason":"Duplicate request"})
   -> {"isError":true,"code":"ALREADY_CANCELLED","message":"Order ORD-95968 is already cancelled. No change was made.","next_step":"Do not retry this cancellation. Tell the user the order is already cancelled.","retryable":false}

5. cancel_order({"order_id":"ord55746","reason":"Address change"})
   -> {"isError":true,"code":"INVALID_INPUT","message":"Invalid input: order_id \"ord55746\" is not valid: it must match ORD- followed by exactly 5 digits (for example ORD-64388).","next_step":"Call cancel_order again with order_id as a string in the form ORD- followed by exactly 5 digits (for example ORD-64388).","retryable":false}

6. cancel_order({"order_id":"ORD-64388","reason":"Customer ordered twice"})
   -> {"order_id":"ORD-64388","status":"cancelled"}
   ORD-64388: pending -> cancelled

7. cancel_order({"reason":"Wrong item"})
   -> {"isError":true,"code":"INVALID_INPUT","message":"Invalid input: order_id is required and must not be blank.","next_step":"Call cancel_order again with order_id as a string in the form ORD- followed by exactly 5 digits (for example ORD-64388).","retryable":false}

8. cancel_order({"order_id":"ORD-25553","reason":"Late delivery"})
   -> {"isError":true,"code":"NOT_CANCELLABLE","message":"Order ORD-25553 has status \"shipped\" and cannot be cancelled. No change was made.","next_step":"Do not retry this cancellation. Tell the user the order is already shipped; only pending or processing orders can be cancelled.","retryable":false,"status":"shipped"}

Orders after:
{
  "ORD-64388": {
    "customer": "Vyas Books",
    "status": "cancelled"
  },
  "ORD-95968": {
    "customer": "Patel Traders",
    "status": "cancelled"
  },
  "ORD-55746": {
    "customer": "Mehta Foods",
    "status": "cancelled"
  },
  "ORD-25553": {
    "customer": "Rana Pharma",
    "status": "shipped"
  },
  "ORD-78541": {
    "customer": "Joshi Textiles",
    "status": "delivered"
  }
}
```

## 2. Test output

```text

> weekly-exam-cancel-order@1.0.0 test
> tsx tests/cancel-order.test.ts

cancel_order - test log
Date:    2026-12-25T10:28:46.409Z
Command: npm test   (tsx tests/cancel-order.test.ts)
Handler: cancel_order(input, orders) from src/tools/cancel-order.ts

== 1. Exam sample calls (in order) ==
PASS  T01 call 1: ORD-55746 (processing) with a valid reason is cancelled
PASS  T02 call 2: ORD-19643 is unknown -> NOT_FOUND
PASS  T03 call 3: ORD-78541 with a blank reason -> INVALID_INPUT, not NOT_CANCELLABLE
PASS  T04 call 4: ORD-95968 is already cancelled -> ALREADY_CANCELLED
PASS  T05 call 5: ord55746 is malformed -> INVALID_INPUT and ORD-55746 is untouched
PASS  T06 call 6: ORD-64388 (pending) with a valid reason is cancelled
PASS  T07 call 7: missing order_id -> INVALID_INPUT
PASS  T08 call 8: ORD-25553 (shipped) -> NOT_CANCELLABLE with status shipped
PASS  T09 final orders after the eight calls match the expected state
PASS  T10 the eight results are OK, NOT_FOUND, INVALID_INPUT, ALREADY_CANCELLED, INVALID_INPUT, OK, INVALID_INPUT, NOT_CANCELLABLE
== 2. Rule 1 - input validation ==
PASS  T11 missing reason -> INVALID_INPUT, order unchanged
PASS  T12 blank reason variants -> INVALID_INPUT, order unchanged
PASS  T13 non-string reason -> INVALID_INPUT, order unchanged
PASS  T14 missing or blank order_id -> INVALID_INPUT, order unchanged
PASS  T15 non-string order_id -> INVALID_INPUT, order unchanged
PASS  T16 malformed order_id formats -> INVALID_INPUT, order unchanged
PASS  T17 both fields invalid -> one INVALID_INPUT naming both fields
PASS  T18 non-object input (null, undefined, string, number, array) -> INVALID_INPUT
PASS  T19 oversized order_id -> INVALID_INPUT with a shortened echo
PASS  T20 a long non-blank reason is accepted (no length limit in the rules)
PASS  T21 rule 1 runs before rule 2: unknown ID with a blank reason -> INVALID_INPUT
PASS  T22 rule 1 runs before rule 3: shipped/delivered with a missing reason -> INVALID_INPUT
== 3. Rules 2-4 - lookup, statuses and mutation ==
PASS  T23 unknown well-formed ID with a valid reason -> NOT_FOUND, orders unchanged
PASS  T24 delivered order with a valid reason -> NOT_CANCELLABLE, status delivered
PASS  T25 shipped order with a valid reason -> NOT_CANCELLABLE, status shipped
PASS  T26 already cancelled order with a valid reason -> ALREADY_CANCELLED
PASS  T27 pending order with a valid reason -> cancelled
PASS  T28 processing order with a valid reason -> cancelled
PASS  T29 cancelling the same order twice: success then ALREADY_CANCELLED
PASS  T30 refused calls never change any order
PASS  T31 works with any plain orders map, not just the exam data
PASS  T32 only the target order changes; customers and other statuses are untouched
PASS  T33 createOrders returns fresh copies: initialOrders is never mutated
PASS  T34 success mutates the passed orders object in place and returns only order_id and status
== 4. Result contract ==
PASS  T35 success result has exactly { order_id, status: 'cancelled' } and no isError
PASS  T36 error envelopes have the exact keys; only NOT_CANCELLABLE adds status
PASS  T37 every error code has retryable: false
PASS  T38 next_step tells the model exactly what to fix for each error
PASS  T39 messages name the offending value or order

RESULT 39/39 checks passed, 0 failed
```
