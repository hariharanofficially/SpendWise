# Architecture

```mermaid
flowchart LR
  Browser["React Router pages"] --> Context["Auth and theme contexts"]
  Browser --> Hooks["Resource and form hooks"]
  Hooks --> Axios["Axios services"]
  Context --> Axios
  Axios --> API["Express /api/v1"]
  API --> Domain["Validation, sessions, ledger and analytics"]
  Domain --> Mongo["Mongoose and MongoDB replica set"]
```

React Router selects a page. useResource manages its request lifetime, and services own paths and request payloads. AuthContext keeps the user profile and the API client keeps the access token in memory. Express validates input and centralizes errors. Mongoose supplies indexes, timestamps, transactional writes and aggregation.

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
