# SpendWise project status

| Phase                        | Status                                                                                                       |
| ---------------------------- | ------------------------------------------------------------------------------------------------------------ |
| Inspect, plan and initialize | Done. Empty workspace initialized as a local Git repository, with an npm workspace lockfile                  |
| API and database             | Done. Five indexed Mongoose collections and 37 API endpoints                                                 |
| React pages and integration  | Done. All features use the live backend API                                                                  |
| Development and seed         | Done. App and readiness check responded, and the demo has 33 transactions and six budgets                    |
| Browser and automated tests  | Done. 9 API, 8 React and 4 browser tests passed, plus the compiled-frontend smoke test                       |
| Release configuration        | Done. Render, Vercel, Atlas instructions and GitHub Actions workflow are ready                               |
| Documentation and designs    | Done. Guides, completion report, Postman collection, screenshots and editable Figma frames                   |
| Hosted deployment            | Blocked pending deployment authorization and infrastructure. Hosted cookie and CI behavior remain unverified |

See the [completion report](COMPLETION_REPORT.md) for the evidence and 98.1% overall acceptance calculation. Local dev uses ports 5173 and 5000. Playwright uses isolated ports 5174 and 5501. Credentials belong in ignored environment files and the local development directory.

The local MongoDB replica set now has a fixed port. This workstation keeps the existing member at 127.0.0.1:49531. DBeaver Lite has a separate workspace and a saved SpendWise profile. The bundled Java driver connected successfully. The desktop connection test is pending Lite license activation.

DBeaver Community Edition connects to SpendWise through the independent UnityJDBC desktop driver. The navigator displayed all five collections after reloading the driver file as UTF-8 without a byte-order mark and setting the profile to share one JDBC session.
