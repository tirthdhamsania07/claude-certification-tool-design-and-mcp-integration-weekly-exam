# Week 2 Practical — `cancel_order` tool handler

Claude certification track — **Tool Design and MCP Integration** · Week 2 Test (25 Dec 2026) · **Section C: Practical**.

A plain **TypeScript** implementation of an MCP-style tool handler `cancel_order(input, orders)`. No API key and no MCP SDK are needed — only Node.js and TypeScript.

## The handler

```ts
cancel_order(input: { order_id?: unknown; reason?: unknown }, orders: Orders): CancelOrderResult
```

- `orders` is a map `order_id -> { customer, status }`. It is changed **in place** when a cancellation succeeds.
- Success returns `{ "order_id": "...", "status": "cancelled" }`.
- Every failure returns `{ "isError": true, "code": "...", "message": "...", "next_step": "...", "retryable": false }`.

| File | What it does |
|---|---|
| `src/tools/cancel-order.ts` | The handler: validation and the four rules, in order |
| `src/types/order.ts` | Order/status types, `ORDER_ID_PATTERN`, error codes and result shapes |
| `src/data/orders.ts` | The five exam orders and `createOrders()` (fresh copy per run) |
| `src/data/sample-calls.ts` | The eight exam calls, in the given order |
| `src/sample.ts` | Runs the eight calls and prints every input, result and the final orders |
| `tests/cancel-order.test.ts` | 39 tests: exam calls in order, rule precedence, edge cases, result contract |

## Rules (checked strictly in this order)

1. **Input validation** — `order_id` is required and must be a string matching `ORD-` followed by exactly 5 digits; `reason` is required and must be a non-blank string. Otherwise `INVALID_INPUT`.
   - Both fields are validated **before** the orders map or any status is looked at.
   - If both are wrong, one `INVALID_INPUT` error lists both problems and both fixes.
   - IDs are matched exactly: no trimming and no case folding. `ord55746`, `ord-64388`, ` ORD-64388`, `ORD-1234` and `ORD-123456` are all invalid.
2. **Unknown `order_id`** → `NOT_FOUND`.
3. **Status `cancelled`** → `ALREADY_CANCELLED`. **Status `shipped` or `delivered`** → `NOT_CANCELLABLE`, including the current status in `status`, `message` and `next_step`.
4. **Status `pending` or `processing`** → set `status` to `"cancelled"` in place and return `{ "order_id": ..., "status": "cancelled" }`.

Nothing is changed unless rule 4 succeeds. `reason` is validated but not stored, because the success shape only contains `order_id` and `status`. Extra keys in the input are ignored.

## Error contract

```json
{
  "isError": true,
  "code": "NOT_CANCELLABLE",
  "message": "Order ORD-25553 has status \"shipped\" and cannot be cancelled. No change was made.",
  "next_step": "Do not retry this cancellation. Tell the user the order is already shipped; only pending or processing orders can be cancelled.",
  "retryable": false,
  "status": "shipped"
}
```

| Code | When | Extra field |
|---|---|---|
| `INVALID_INPUT` | Missing/blank/non-string `order_id`, `order_id` not matching `ORD-` + 5 digits, missing/blank/non-string `reason` | — |
| `NOT_FOUND` | `order_id` is well-formed but not in `orders` | — |
| `ALREADY_CANCELLED` | The order's status is already `cancelled` | — |
| `NOT_CANCELLABLE` | The order's status is `shipped` or `delivered` | `status` |

`retryable` is always `false`: every failure is a bad input or a business rule, so repeating the same call cannot succeed. `message` says what is wrong; `next_step` says exactly what the model must do next.

## Exam orders

| order_id | customer | status |
|---|---|---|
| `ORD-64388` | Vyas Books | pending |
| `ORD-95968` | Patel Traders | cancelled |
| `ORD-55746` | Mehta Foods | processing |
| `ORD-25553` | Rana Pharma | shipped |
| `ORD-78541` | Joshi Textiles | delivered |

## Sample calls and results (in order)

| # | Call | Result |
|---|---|---|
| 1 | `{"order_id":"ORD-55746","reason":"Price too high"}` | success — `ORD-55746` processing → cancelled |
| 2 | `{"order_id":"ORD-19643","reason":"Not needed"}` | `NOT_FOUND` |
| 3 | `{"order_id":"ORD-78541","reason":" "}` | `INVALID_INPUT` — blank reason (checked before the delivered status) |
| 4 | `{"order_id":"ORD-95968","reason":"Duplicate request"}` | `ALREADY_CANCELLED` |
| 5 | `{"order_id":"ord55746","reason":"Address change"}` | `INVALID_INPUT` — malformed ID (lowercase, no hyphen) |
| 6 | `{"order_id":"ORD-64388","reason":"Customer ordered twice"}` | success — `ORD-64388` pending → cancelled |
| 7 | `{"reason":"Wrong item"}` | `INVALID_INPUT` — `order_id` missing |
| 8 | `{"order_id":"ORD-25553","reason":"Late delivery"}` | `NOT_CANCELLABLE` with `status: "shipped"` |

Final orders: `ORD-64388`, `ORD-95968` and `ORD-55746` are `cancelled`; `ORD-25553` is `shipped`; `ORD-78541` is `delivered`.

> Note: call 5 is read from the screenshot as `ord55746` (lowercase, no hyphen), so it is treated as malformed. If the form actually says `ORD-55746`, change it in `src/data/sample-calls.ts` and update test T05 — it would then return `ALREADY_CANCELLED` because call 1 already cancelled that order.

The full raw output is in [`SAMPLE_OUTPUT.md`](./SAMPLE_OUTPUT.md).

## Run it

Needs Node.js 20 or newer. From this folder:

```bash
npm install
npm start          # runs the 8 exam calls in order and prints inputs, results and final orders
npm test           # 39 tests; output is also saved in tests.log
npm run typecheck  # optional TypeScript check
```

## Tests

`tests/cancel-order.test.ts` covers:

| Section | Tests | What is checked |
|---|---|---|
| 1. Exam sample calls (in order) | T01–T10 | The 8 calls run sequentially on one orders map; each result, the state changes and the final orders |
| 2. Rule 1 — input validation | T11–T22 | Missing/blank/non-string `reason`, missing/blank/non-string `order_id`, malformed ID formats, both fields wrong, non-object input, oversized ID, rule 1 before rules 2 and 3 |
| 3. Rules 2–4 — lookup, statuses, mutation | T23–T34 | `NOT_FOUND`, delivered/shipped `NOT_CANCELLABLE`, `ALREADY_CANCELLED`, pending/processing success, double cancel, no mutation on refusal, custom orders map, fresh copies |
| 4. Result contract | T35–T39 | Exact success shape, exact error keys, `retryable: false`, actionable `next_step`, messages naming the offending value |

## Submission notes (C1–C4)

- **C1 — code link:** push this folder to a GitHub repo/gist or upload it to Google Drive and paste the link.
- **C2 — output:** paste the terminal output from [`SAMPLE_OUTPUT.md`](./SAMPLE_OUTPUT.md) (`npm start` sample run + `npm test` output).
- **C3 — recording (3–5 min):** show `src/tools/cancel-order.ts` and walk through the rule order; run `npm start` to show the 8 calls; run `npm test`; explain why call 3 is `INVALID_INPUT` (blank reason checked first), why call 5 is `INVALID_INPUT` (no trimming/case folding), and why refused calls leave orders unchanged.
- **C4 — bug / wrong assumption (use your own words):** the traps worth mentioning are the validation-order precedence (rule 1 before lookup and status, so a delivered order with a blank reason is `INVALID_INPUT`, not `NOT_CANCELLABLE`), and malformed IDs such as `ord55746` being rejected rather than normalised into `ORD-55746`. Pick the one that matches what actually tripped you up while writing or recording.

## More details

- [`SAMPLE_OUTPUT.md`](./SAMPLE_OUTPUT.md) — sample run and test output for C2
- [`tests.log`](./tests.log) — raw test run output
