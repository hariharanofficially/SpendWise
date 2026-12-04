# Testing

```bash
npm run lint
npm run test:backend
npm run test:frontend
npx playwright install chromium
npm run test:e2e
npm run build
```

API tests run Vitest and Supertest with an isolated MongoDB replica set. The harness overrides MongoDB settings before importing the app. React Testing Library mocks service functions and tests protected routes, errors, retries, validation, filters and theme.

Playwright starts its own API, frontend and disposable database. Chromium runs the full account and transaction journey at desktop and mobile widths. Responsive checks cover 375, 768, 1024, 1440 and 1920 px. Use the HTML report under playwright-report to inspect failed traces. See [completion evidence](COMPLETION_REPORT.md).

For exploratory requests import the [Postman collection](../postman/SpendWise.postman_collection.json) and the [Local environment](../postman/Local.postman_environment.json).
