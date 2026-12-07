# API documentation

Use http://localhost:5000/api/v1 locally. The health check is at /health without the API prefix. Dates in request bodies and filters use `YYYY-MM-DD`. In stored transaction responses they are ISO timestamps representing the start of the Kolkata calendar day. IDs are 24-character hexadecimal MongoDB ObjectIds.

## Headers and status codes

Use `Content-Type: application/json` for JSON bodies. Protected requests require `Authorization: Bearer <accessToken>`. Register, login, refresh and logout require the configured `Origin`, which defaults to `http://localhost:5173`. Postman must send it explicitly. Refresh and logout use the `spendwise_refresh` cookie from the cookie jar. Access-token responses include a new HttpOnly cookie, and API responses use no-store.

| Method | Endpoint                         | Auth                    | Query                       | JSON body       | Success                      | Expected errors    |
| ------ | -------------------------------- | ----------------------- | --------------------------- | --------------- | ---------------------------- | ------------------ |
| GET    | `/health`                        | Public                  | —                           | —               | 200 Readiness                | 503                |
| POST   | `/auth/register`                 | Origin                  | —                           | Registration    | 201 Session grant            | 400, 403, 409, 429 |
| POST   | `/auth/login`                    | Origin                  | —                           | Login           | 200 Session grant            | 400, 401, 403, 429 |
| POST   | `/auth/refresh`                  | Origin + refresh cookie | —                           | —               | 200 Session grant            | 401, 403           |
| GET    | `/auth/me`                       | Bearer JWT              | —                           | —               | 200 User                     | 401                |
| GET    | `/auth/sessions`                 | Bearer JWT              | —                           | —               | 200 Session[]                | 401                |
| DELETE | `/auth/sessions/{sessionId}`     | Bearer JWT              | —                           | —               | 200 null                     | 400, 401, 404, 409 |
| GET    | `/users/profile`                 | Bearer JWT              | —                           | —               | 200 User                     | 401                |
| PUT    | `/users/profile`                 | Bearer JWT              | —                           | Profile update  | 200 User                     | 400, 401           |
| PUT    | `/users/preferences`             | Bearer JWT              | —                           | Preferences     | 200 User                     | 400, 401           |
| GET    | `/categories`                    | Bearer JWT              | `type`                      | —               | 200 Category[]               | 400, 401           |
| POST   | `/categories`                    | Bearer JWT              | —                           | Category        | 201 Category                 | 400, 401, 409      |
| GET    | `/categories/{categoryId}`       | Bearer JWT              | —                           | —               | 200 Category                 | 400, 401, 404      |
| PUT    | `/categories/{categoryId}`       | Bearer JWT              | —                           | Category        | 200 Category                 | 400, 401, 404, 409 |
| POST   | `/transactions`                  | Bearer JWT              | —                           | Transaction     | 201 created, 200 replay      | 400, 401, 409      |
| GET    | `/transactions`                  | Bearer JWT              | Ledger filters + pagination | —               | 200 Paginated Transaction[]  | 400, 401           |
| GET    | `/transactions/{transactionId}`  | Bearer JWT              | —                           | —               | 200 Transaction              | 400, 401, 404      |
| PUT    | `/transactions/{transactionId}`  | Bearer JWT              | —                           | Transaction     | 200 Transaction              | 400, 401, 404      |
| GET    | `/transactions/export`           | Bearer JWT              | Ledger filters              | —               | 200 Transaction CSV          | 400, 401           |
| POST   | `/budgets`                       | Bearer JWT              | —                           | Budget          | 201 Budget                   | 400, 401, 409      |
| GET    | `/budgets`                       | Bearer JWT              | `month`                     | —               | 200 Budget + spending[]      | 400, 401           |
| GET    | `/budgets/{budgetId}`            | Bearer JWT              | —                           | —               | 200 Budget                   | 400, 401, 404      |
| PUT    | `/budgets/{budgetId}`            | Bearer JWT              | —                           | Budget          | 200 Budget                   | 400, 401, 404, 409 |
| GET    | `/dashboard/summary`             | Bearer JWT              | `month`                     | —               | 200 Dashboard summary        | 400, 401           |
| GET    | `/dashboard/trends`              | Bearer JWT              | `month`                     | —               | 200 Daily and monthly totals | 400, 401           |
| GET    | `/dashboard/categories`          | Bearer JWT              | `month`                     | —               | 200 Expense categories       | 400, 401           |
| GET    | `/dashboard/recent-transactions` | Bearer JWT              | `month`                     | —               | 200 Transaction[]            | 400, 401           |
| GET    | `/reports/monthly`               | Bearer JWT              | `from`, `to`                | —               | 200 Report overview          | 400, 401           |
| GET    | `/reports/categories`            | Bearer JWT              | `from`, `to`                | —               | 200 Expense categories       | 400, 401           |
| GET    | `/reports/income-expense`        | Bearer JWT              | `from`, `to`                | —               | 200 Monthly totals           | 400, 401           |
| GET    | `/reports/savings`               | Bearer JWT              | `from`, `to`                | —               | 200 Monthly savings values   | 400, 401           |
| GET    | `/reports/export`                | Bearer JWT              | `from`, `to`                | —               | 200 Report CSV               | 400, 401           |
| DELETE | `/budgets/{budgetId}`            | Bearer JWT              | —                           | —               | 200 null                     | 400, 401, 404      |
| DELETE | `/transactions/{transactionId}`  | Bearer JWT              | —                           | —               | 200 null                     | 400, 401, 404      |
| DELETE | `/categories/{categoryId}`       | Bearer JWT              | —                           | —               | 200 null                     | 400, 401, 404, 409 |
| PUT    | `/auth/change-password`          | Bearer JWT              | —                           | Password change | 200 null                     | 400, 401, 409      |
| POST   | `/auth/logout`                   | Origin + refresh cookie | —                           | —               | 200 null                     | 403                |

Any request can also return 403 for a disallowed browser Origin, 413 for a body over 32 KiB, 500 for a server error or 503 for unavailable database connectivity. Analytics can return 422 if an aggregate exceeds the supported paise range. Missing routes return 404.

`POST /transactions` accepts an optional `Idempotency-Key` header containing a UUID. Generate one key per intended save and reuse it with the same body when retrying. The first save returns `201`. A retry returns `200` and the existing transaction. Reusing the key for a different body or after deleting the transaction returns `409`. Keys are scoped to the authenticated user. Requests without a key continue to create a new transaction on each successful submission.

## Request bodies

| Schema          | Fields                                                                                                                                   |
| --------------- | ---------------------------------------------------------------------------------------------------------------------------------------- |
| Registration    | `name` (2–80 chars), `email`, `password`, `confirmPassword`                                                                              |
| Login           | `email`, `password`                                                                                                                      |
| Password change | `currentPassword`, `password`, `confirmPassword`; the new password must differ                                                           |
| Profile update  | `name` (2–80 chars)                                                                                                                      |
| Preferences     | `theme` (light, dark, system), optional `currency` (INR)                                                                                 |
| Category        | `name` (1–40 chars), `type` (income or expense), `color` (#RRGGBB), `icon`                                                               |
| Transaction     | `title` (1–100 chars), `amountPaise`, `type`, `categoryId`, `transactionDate`, `paymentMethod`, optional `description` (up to 500 chars) |
| Budget          | `limitPaise`, `year` (1900–9998), `month` (1–12), optional expense `categoryId` (null for overall)                                       |

Amounts must be integers from 1 to 100000000000 paise. Payment methods are Cash, UPI, Debit card, Credit card, Bank transfer and Other. Passwords require at least ten characters, uppercase, lowercase, a number and at most 72 UTF-8 bytes. Supported icons are tag, utensils, car, shopping, receipt, home, heart, book, film, plane, wallet, briefcase, chart and gift. Category names are case-insensitively unique by owner and type. Custom categories retain their type after creation.

## Filters and export

- Ledger `search` matches titles and descriptions literally and ignores case. Optional `type`, `categoryId`, `paymentMethod`, and inclusive `from`/`to` constrain results. `sort` accepts date-desc (default), date-asc, amount-desc and amount-asc.
- Pagination defaults to `page=1` and `limit=10` (max 100). Transaction export ignores pagination and includes every matching record. CSV uses quoted fields, UTF-8 BOM and two decimal places for INR.
- Budget and dashboard month queries accept `month=YYYY-MM` and default to the current Kolkata month. Dashboard trends contain daily totals and a trailing six-month monthly series. Recent transactions include up to five within the selected month.
- Report endpoints accept inclusive date bounds up to 3,660 days apart. Omitting both uses 1 January through today. Missing months appear with zero totals. Average daily expense divides by all calendar days in the selected range.

## Response shapes

```json
{
  "success": true,
  "message": "Operation successful",
  "data": {}
}
```

```json
{
  "success": false,
  "message": "Please check the submitted fields.",
  "errors": [{ "field": "amountPaise", "message": "Enter a positive integer." }]
}
```

```json
{
  "success": true,
  "data": [],
  "pagination": { "page": 1, "limit": 10, "total": 0, "totalPages": 0 }
}
```

Session grants return `{ user, accessToken }`. Users include `_id`, name, email, currency, theme, timezone and timestamps. Active sessions expose only `_id`, createdAt, expiresAt and current. You can revoke another session belonging to your account. Sign out to revoke the current one.

Ledger documents expose their ID, owner ID, business fields and timestamps. Transaction list/details populate the category, while writes return its ID. Budget lists populate the category and include `spentPaise`, `remainingPaise`, `progress` and `status`. Budget details return the stored limit.

Dashboard summary returns `month`, `balancePaise` (all time), monthly `incomePaise`, `expensePaise`, `savingsPaise`, count, savingsPercent, budgetPaise, remainingBudgetPaise and budgets. Absence of an overall budget or income produces null for the applicable ratio or budget field. Reports return the requested aggregates, and the monthly overview also includes averageDailyPaise and highestCategory. Trend rows use a month/date `key`, incomePaise, expensePaise, savingsPaise and count. Category aggregates use `_id`, name, color, icon, amountPaise and count.

Each of the 37 listed requests includes a response example and assertions in the [Postman collection](../postman/SpendWise.postman_collection.json). Populate the Production environment with the deployed API URL and exact frontend origin before testing a live deployment.
