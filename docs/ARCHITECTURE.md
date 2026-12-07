# Architecture

```mermaid
flowchart LR
  Browser["React Router pages"] --> Context["Auth and theme contexts"]
  Browser --> Hooks["Resource and form hooks"]
  Hooks --> Axios["Feature services and Axios"]
  Context --> Axios
  Axios --> API["Express /api/v1 routes"]
  API --> Middleware["Authentication and origin checks"]
  Middleware --> Controllers["Controllers and request validation"]
  Controllers --> Services["Account, session, ledger and analytics services"]
  Services --> Models["Mongoose models and indexes"]
  Models --> Mongo["MongoDB replica set"]
```

React Router selects a page. `useResource` manages request lifetime, and feature services own paths and request payloads. The Axios client keeps the access token in memory and uses one shared configuration for authenticated requests and cookie-based session requests. `api/response.js` handles JSON envelopes, pagination, CSV blobs, and error messages. Locally, Vite forwards `/api` to Express. An absolute `VITE_API_URL` sends requests directly to the configured API.

`app.js` composes HTTP middleware and mounts the API. `routes/index.js` registers route groups and access requirements. Controllers validate input, manage HTTP responses and cookies, and call services. Services own per-user queries, transaction boundaries, session checks, and aggregation. `config/database.js` connects the single Mongoose pool for the API process, initializes indexes, and supplies the readiness check. `server.js` waits for database setup before listening and drains HTTP connections before disconnecting on shutdown.

## Folder structure

```text
SpendWise/
├── frontend/
│   ├── .env.example and vite.config.js
│   └── src/
│       ├── api/          Axios client and response handling
│       ├── services/     Feature API calls
│       ├── pages/        Route screens
│       ├── components/   Shared UI, forms, charts and shell
│       └── context/, hooks/, layouts/, routes/, validation/, styles/, tests/
├── backend/
│   ├── .env.example, scripts/, and tests/
│   └── src/
│       ├── app.js and server.js
│       ├── config/       Environment and Mongoose connection
│       ├── routes/       URL and middleware registration
│       ├── middleware/   Authentication, origins and errors
│       ├── controllers/  Validation and HTTP responses
│       └── services/, models/, validators/, utils/
├── e2e/                  Playwright and isolated test servers
└── scripts/setup.js      Generates missing local environment files
```

## Review findings

| Finding | Resolution |
| --- | --- |
| Route modules mixed HTTP registration, validation, queries, and business logic. | Moved handlers into `controllers/` and database operations into feature services. Route files now declare endpoints and middleware. |
| The API, seed script, and tests each opened Mongoose and initialized models. | They now use the same connection module with their own configured database URI. The API starts listening only when models are ready. |
| Request origin checks were split between CORS and the session service. | One origin allowlist now serves CORS and cookie-auth middleware. Bearer authentication is a separate middleware. |
| Fresh setup expected environment templates that were missing. | Restored both `.env.example` files and verified that setup creates missing files and preserves existing ones. |
| Browser services unpacked responses separately, and Reports requested the same monthly series three times. | Shared response helpers preserve the distinct formats. The Reports page now makes two requests and uses the monthly series for the table and charts. The separate API report routes remain available. |

Packages used by the build, API, local MongoDB, and tests remain in their existing npm workspaces. No package or schema migration was needed. Transaction text search still uses an owner-scoped case-insensitive match. Its cost on a large ledger was outside the local verification run.

```mermaid
sequenceDiagram
  participant P as React page
  participant A as Axios
  participant E as Express
  participant D as MongoDB
  P->>A: Load with abort signal
  A->>E: Request with bearer token
  E->>E: Validate session and inputs
  E->>D: Query records scoped to user
  D-->>E: Documents or aggregates
  E-->>A: HTTP status and response envelope
  A-->>P: Render data or retry state
```

Money is stored in paise. Decimal128 aggregation preserves arithmetic before the API checks JavaScript's safe integer range. Transactional category counts protect references during concurrent edits and deletes.
