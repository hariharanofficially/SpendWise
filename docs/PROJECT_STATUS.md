# SpendWise project status

| Phase                        | Status                                                                                                       |
| ---------------------------- | ------------------------------------------------------------------------------------------------------------ |
| Inspect, plan and initialize | Done. Empty workspace initialized as a local Git repository, with an npm workspace lockfile                  |
| API and database             | Done. Six indexed Mongoose collections and 37 API endpoints                                                 |
| React pages and integration  | Done. All features use the live backend API                                                                  |
| Development startup          | Done. The app and readiness check responded with independently managed MongoDB.                              |
| Browser and automated tests  | Done. 12 API, 15 frontend, and 6 browser tests passed. The browser suite passed in both development and production preview. Newman passed all 37 requests. |
| Release configuration        | Done. Render, Vercel, Atlas instructions and GitHub Actions workflow are ready                               |
| Documentation and designs    | Done. Guides, completion report, Postman collection and Local environment, screenshots and editable Figma frames |
| Hosted deployment            | Blocked pending deployment authorization and infrastructure. Hosted cookie and CI behavior remain unverified |

See the [completion report](COMPLETION_REPORT.md) for the evidence and 98.1% overall acceptance calculation. Local dev uses ports 5173 and 5000. Playwright uses isolated ports 5174 and 5501. Credentials belong in ignored environment files and the local development directory.

The maintenance fixes bind the development API to loopback, invalidate outdated account sessions across browser tabs, keep ledger creation safe to retry with a save key, and validate CSV filters and errors. Registration commits the account, default categories, and initial session together. Password changes clear the browser cookie after the revocation transaction commits.

The architecture refactor separates routes, middleware, controllers, and services, and uses a shared Mongoose connection module across API startup and API tests. Both environment templates are available for fresh setup. All 37 existing route methods and paths are preserved. See [architecture and review findings](ARCHITECTURE.md).

The local MongoDB replica set now has a fixed port. This workstation keeps the existing member at 127.0.0.1:49531. DBeaver Lite has a separate workspace and a saved SpendWise profile. The bundled Java driver connected successfully. The desktop connection test is pending Lite license activation.

On this workstation, the `SpendWise Local MongoDB` Windows task runs the existing replica set independently and starts it at user sign-in. The API reads its explicit URI from `backend/.env`. Fresh checkouts supply the URI of their own replica set. The bundled database launcher and optional demo command were removed.

DBeaver Community Edition connects to SpendWise through the independent UnityJDBC desktop driver. The navigator displayed all five collections after reloading the driver file as UTF-8 without a byte-order mark and setting the profile to share one JDBC session.
