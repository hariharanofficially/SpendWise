# SpendWise completion report

**51 of 52 criteria passed (98.1%) on 4 December 2026.** The 51 application, UI, security and quality criteria from the brief passed locally. This report adds a hosted deployment and cookie check to the denominator. That check is blocked pending authorization and production infrastructure.

## Application and deliverables

SpendWise runs at [localhost:5173](http://localhost:5173/) with an Express API and a persistent local MongoDB replica set. The API readiness endpoint is [localhost:5000/health](http://localhost:5000/health).

- Authentication covers registration, login, logout, protected routes, transparent refresh and reload, password changes and individual session revocation.
- The INR ledger stores integer paise. It supports transaction details and CRUD, full filters and sorting, server pagination and filtered CSV.
- New users get 16 default categories. Custom categories support names, colors and icons, with a reference guard for deletion.
- Monthly overall and category budgets use actual expenses and show spending, remaining funds, and the 80% and above-100% thresholds.
- The dashboard distinguishes all-time balance from monthly totals. Reports include daily average, transaction count, category spending, monthly trends, savings and CSV.
- Profile and settings persist name and theme. Transaction cards, navigation, charts, forms, dialogs and async states adapt to viewport width.

The screen inventory covers login, registration, dashboard, transaction list/add/edit/details/delete, category list/add/edit, budget list/add/edit, reports, profile, password, settings, empty/loading/API error/expired/404 states and dark theme. The [screen specifications](FIGMA_DESIGN_SPECS.md) describe desktop and mobile adaptations. The editable Figma file has 54 frames across 27 desktop/mobile pairs and 262 linked component instances. It illustrates the design and representative dark states with sample figures. [SpendWise in Figma](https://www.figma.com/design/1F4dY7L3hOkgjGDmwYYQlC?node-id=5-156)

The API implements 37 endpoints across health, auth, user, ledger, categories, budgets, dashboard and reports, including the session endpoints added for Settings. Every path, schema and result is in the [API documentation](API_DOCUMENTATION.md). The six collections are users, transactions, transactioncreations, categories, budgets and refreshtokens. See the [database diagram](DATABASE.md).

## Files created

| Area         | Files                                                                                                                                                                                                                               |
| ------------ | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Root project | npm workspace manifest and lockfile, setup script, Node version file, lint/format configuration, Playwright config, Git exclusions and README/AGENTS                                                                                |
| Backend      | Environment template, Express entry points, environment configuration, health controller, error middleware, route modules, Mongoose models, session/ledger/analytics services, validators and API tests |
| Frontend     | Environment template, Vite and Vercel config, theming and design tokens, routes, layouts, pages, charts, form controls, hooks, Axios services and React tests                                                                       |
| Automation   | Three Playwright specs plus isolated server harness, GitHub Actions workflow and Render Blueprint                                                                                                                                   |
| Handoff      | 17 specification and status documents, eight screenshots, Postman collection and Local environment                                                                                                                                   |

The checkout was initialized as a local Git repository. Use `git ls-files --cached --others --exclude-standard` for the exact source and evidence file inventory. Generated dependencies, Vite output, local secrets, development database files and temporary test diagnostics are ignored.

## Verification results

### Backend tests

`npm run test:backend` passed **12/12** cases with Supertest and an isolated MongoDB replica set. Coverage includes readiness, credentialed CORS, registration rollback, concurrent transaction retries, refresh replay rejection, session revocation, ledger CRUD, budgets, reports, ownership, and CSV.

### Frontend tests

`npm run test:frontend` passed **15/15** cases covering React forms, stable transaction save keys, integer paise conversion, dashboard and filter states, theme persistence, session response validation, and reuse of the monthly report series.

### End-to-end tests

`npm run test:e2e` passed **6/6** Chromium cases. The ledger path ran on desktop and mobile. The browser suite checks account switching across tabs, remote session revocation, password changes, CSV filters and errors, and layout across five viewport widths.

The full browser suite also passed **6/6** against the compiled frontend with `SPENDWISE_E2E_DIST=1`.

### Production build

`npm run build` passed and wrote `frontend/dist`. Vite emitted an initial app chunk of 462.72 kB and a separately loaded 482.18 kB chart chunk. Rollup reported two non-fatal dependency annotations from Zod.

### Lint and dependency audit

`npm run lint` and `npm run format` completed successfully. `npm audit --audit-level=high` reported zero known vulnerabilities at the time of the run. The complete checklist below uses functional verification and source review. It does not claim an independent security audit.

### Postman

Newman executed the importable [collection](../postman/SpendWise.postman_collection.json) against an isolated local API and replica set after the refactor. **37/37 requests and 74/74 assertions passed**, including cookies, access-token capture, CRUD IDs, CSV, and profile requests.

### Setup and connection lifecycle

In a temporary workspace, `scripts/setup.js` created both environment files and preserved them on a second run. An isolated API startup and shutdown check confirmed that HTTP stops and Mongoose disconnects. The running workstation setup also responded at the Vite URL, forwarded an unauthenticated request to the API, and returned database readiness.

### Commands executed

```text
git init
node -v
npm -v
npm install
node scripts/setup.js
npm ci --dry-run --ignore-scripts
npm run dev
npx playwright install chromium
npm run test:backend
npm run test:frontend
npm test
npm run test:e2e
npm run test:e2e -- --project=desktop e2e/account.spec.js  [SPENDWISE_E2E_DIST=1]
npm run format
npm run lint
npm run build
npm audit --audit-level=high
npx newman run postman/SpendWise.postman_collection.json -e postman/Local.postman_environment.json
```

Commands ran with Node 26.7.0 and npm 11.19.0 in the Windows workspace. The production templates select Node 24.

### Bugs found and fixed

The maintenance fixes protect against stale account responses and mismatched refresh grants, make CSV export use the same applied filters as the ledger, validate reversed date ranges in the UI, and show the API's CSV failure message. Transaction creation supports safe retries with an optional idempotency key. Registration and password changes preserve consistent account and session state. The development API binds to `127.0.0.1` by default, with `HOST` available for overrides.

The architecture verification found that a mobile notification could intercept the next Save click. Notifications now pass pointer events through while retaining their appearance and announcements. The browser journey checks this behavior.

- Sign-out now has one redirect owner, so the next login reaches the dashboard. Expired sessions retain the original protected path.
- Tapping the active mobile route now closes its drawer.
- The budget UI no longer rounds a value below 80% up to 80% while displaying the on-track badge.
- Dashboard charts render immediately, which leaves complete marks in screenshots and avoids intermediate animated states.
- The Postman bootstrap uses a date expression supported inside the Newman sandbox.
- Responsive test selectors now distinguish a transaction from its edit action. The final check ran against stable source files.

### Security checks

The run exercised bcrypt storage, access-token expiration, refresh-cookie rotation, Origin checks and revocation. API tests cover owner isolation for transactions, categories, budgets and active sessions. Invalid amounts, dates and foreign categories are rejected. CSV text that could enter a spreadsheet as a formula is escaped. Local credentials and database files are excluded by Git. Production proxy and cookie behavior still require the hosted check. See [security details](SECURITY.md).

### Rendered screenshots

These images use test data created through the API. Desktop and tablet dashboards show the complete page, with a mobile viewport capture and mobile transaction cards.

- [Desktop sign-in](screenshots/login-desktop.png)
- [Desktop dashboard, 1440 px](screenshots/dashboard-1440.png)
- [Tablet dashboard, 768 px](screenshots/dashboard-768.png)
- [Mobile dashboard, 375 px](screenshots/dashboard-375.png)
- [Dark desktop dashboard](screenshots/dashboard-dark-1440.png)
- [Dark mobile dashboard with empty expense states](screenshots/dashboard-dark-375.png)
- [Desktop transactions](screenshots/transactions-1440.png)
- [Mobile transaction cards](screenshots/transactions-375.png)

## Run and deploy

Run `npm run setup` from the repository root to install locked dependencies and create missing environment files. Set `MONGODB_URI` to a running replica set in `backend/.env`, then start Vite and Express with `npm run dev`. Use npm.cmd on Windows if needed. Register through the app to create an account with default categories.

The [deployment guide](DEPLOYMENT.md) covers Atlas database users and network access, the Render Blueprint, Vercel settings, sibling HTTPS hostnames and a hosted cookie smoke test. Render and Vercel provisioning and hosted GitHub Actions require an authorized deployment and account setup. No live URL was produced.

## Local MongoDB and DBeaver setup

The existing development replica set was restarted at its pinned endpoint, `mongodb://127.0.0.1:49531/spendwise?replicaSet=spendwise-local`. The application readiness endpoint responded, and DBeaver's bundled MongoDB Java driver reached the primary and read all five collections. It counted 33 transactions and six budgets after the restart.

The workstation now starts that same replica set through a user-level Windows task. The data directory and port were kept. Counts for users, transactions, budgets, and categories matched immediately before and after the handoff, and a fresh API process reached readiness with the explicit URI from `backend/.env`.

The backend development command runs `node --watch src/server.js` directly. A fresh `npm run dev:backend` reached readiness using the workstation configuration. The optional demo script was removed, and existing MongoDB records were preserved.

The verified DBeaver Lite archive was installed for the current Windows user. The **DBeaver Lite - SpendWise** Start menu shortcut points to a separate workspace with a saved **SpendWise (local)** profile. The Community workspace was left alone. Desktop verification is pending Lite license activation. [DBeaver license types](https://dbeaver.com/license-types/).

The separate **SpendWise (MongoDB)** profile in DBeaver Community Edition was also verified. The original driver registration contained a UTF-8 byte-order mark that DBeaver's XML parser rejected. The corrected file registers UnityJDBC, and the profile shares a single JDBC connection for metadata and SQL editors to stay within the free driver's limit. The DBeaver CE navigator displayed all five collections, and a direct SQL probe through the same driver counted 33 transactions. [Separate connections in DBeaver](https://github.com/dbeaver/dbeaver/wiki/Separate-Connections).

## Acceptance checklist

### Application

| Criterion                   | Status | Evidence                                                                                         |
| --------------------------- | ------ | ------------------------------------------------------------------------------------------------ |
| Frontend application exists | PASS   | React entry point and Vite production build.                                                     |
| Backend application exists  | PASS   | Express API and MongoDB readiness endpoint.                                                      |
| Database models exist       | PASS   | Six indexed Mongoose collections.                                                                |
| Registration works          | PASS   | Supertest, React Testing Library and Playwright.                                                 |
| Login works                 | PASS   | Valid and invalid passwords tested.                                                              |
| Logout works                | PASS   | Current refresh cookie and session are revoked.                                                  |
| Protected routes work       | PASS   | Signed-out browsers redirect to sign-in; unauthenticated API calls return 401.                   |
| Session restoration works   | PASS   | Reloaded protected pages restore via the refresh cookie.                                         |
| Token refresh works         | PASS   | Supertest rotation and browser reload assertions.                                                |
| Transaction CRUD works      | PASS   | Read, add, edit and delete verified via API and browser.                                         |
| Category CRUD works         | PASS   | Create, read, update, and delete an unused category through the API; browser create also tested. |
| Budget CRUD works           | PASS   | Overall and category budgets, duplicate constraint and CRUD validated.                           |
| Dashboard works             | PASS   | API totals and chart-backed UI exercised with real ledger records.                               |
| Reports work                | PASS   | Aggregation, empty months, averages and browser summary verified.                                |
| Search works                | PASS   | Case-insensitive backend search and real browser filter updates.                                 |
| Filters work                | PASS   | Type, category, payment method and inclusive dates exercised across layers.                      |
| Pagination works            | PASS   | Second page and counts exercised with real data.                                                 |
| CSV export works            | PASS   | Filtered download, report CSV and spreadsheet formula escaping.                                  |
| Profile management works    | PASS   | Edit, reload and verify persisted name; manage sessions.                                         |
| Password change works       | PASS   | Global revocation followed by sign-in with the new password.                                     |
| Dark mode works             | PASS   | Theme changes, persists through reload and renders on desktop/mobile.                            |

### UI and UX

| Criterion                                     | Status | Evidence                                                                                                               |
| --------------------------------------------- | ------ | ---------------------------------------------------------------------------------------------------------------------- |
| All required screens exist                    | PASS   | Routes and shared UI states mapped in the design specification.                                                        |
| Buttons perform intended actions              | PASS   | Browser journeys and route/component review cover navigation, actions and feedback.                                    |
| Desktop layout works                          | PASS   | Chromium checks at 1024, 1440 and 1920 px.                                                                             |
| Mobile layout works                           | PASS   | Chromium mobile journey and 375 px layout checks.                                                                      |
| Tablet layout works                           | PASS   | 768 px layout checks and captured dashboard.                                                                           |
| Charts render correctly                       | PASS   | Populated charts verified and visually inspected.                                                                      |
| Forms validate correctly                      | PASS   | Inline, browser form and server validation exercised.                                                                  |
| Loading states exist                          | PASS   | React Testing Library verifies the initial skeleton.                                                                   |
| Empty states exist                            | PASS   | New dashboard and no-match ledger verified.                                                                            |
| Error states exist                            | PASS   | API error/retry and session expiry exercised.                                                                          |
| Confirmation modals work                      | PASS   | Browser delete and remote session confirmation exercised.                                                              |
| No unintended horizontal overflow             | PASS   | Eleven core routes checked at all five required widths.                                                                |
| No unresolved critical browser console errors | PASS   | Browser journeys and layout pass without uncaught runtime errors or unexpected API responses for the populated layout. |

### Security

| Criterion                      | Status | Evidence                                                                             |
| ------------------------------ | ------ | ------------------------------------------------------------------------------------ |
| Passwords are hashed           | PASS   | Bcrypt storage asserted against raw demo credentials in an isolated test.            |
| Secrets are excluded from Git  | PASS   | Git ignore checks cover development secrets and local demo credentials.              |
| Authentication is enforced     | PASS   | JWT and active session required by protected APIs.                                   |
| User ownership is enforced     | PASS   | Owner-scoped resources, category references and session rules checked.               |
| Invalid input is rejected      | PASS   | Invalid IDs, amounts, dates, categories and auth inputs return expected errors.      |
| Refresh rotation works         | PASS   | Only the newest cookie can refresh a session.                                        |
| Cross-user access is prevented | PASS   | Transaction, category, budget and session operations reject foreign access in tests. |

### Quality

| Criterion                             | Status | Evidence                                                                       |
| ------------------------------------- | ------ | ------------------------------------------------------------------------------ |
| Backend tests pass                    | PASS   | 9 Vitest/Supertest cases with isolated MongoDB.                                |
| Frontend tests pass                   | PASS   | 8 React Testing Library cases.                                                 |
| End-to-end tests pass where supported | PASS   | 4 Chromium cases across the desktop/mobile projects.                           |
| Lint passes                           | PASS   | ESLint exited successfully.                                                    |
| Production build succeeds             | PASS   | Vite emitted frontend/dist with lazy analytics and separate React core chunks. |
| Dependencies are compatible           | PASS   | Installed lockfile, local suites and dependency audit completed.               |
| Documentation is complete             | PASS   | README, AGENTS, 17 requested docs, Mermaid diagrams, guides and evidence.      |
| Postman collection is importable      | PASS   | Newman ran all 37 requests and 74 assertions.                                  |
| Environment templates are complete    | PASS   | Backend and frontend templates plus local setup script.                        |
| Deployment configuration exists       | PASS   | Render, Vercel and GitHub Actions configuration parsed locally.                |

### Hosted verification

| Criterion                                          | Status  | Evidence                                                                                                                     |
| -------------------------------------------------- | ------- | ---------------------------------------------------------------------------------------------------------------------------- |
| Live production deployment and cookie verification | BLOCKED | Requires deployment authorization, GitHub repository access, Atlas/Render/Vercel configuration and configured HTTPS domains. |
