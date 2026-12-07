# Backend guide

`config/environment.js` loads and validates backend settings. `server.js` calls `config/database.js` to connect Mongoose and wait for indexes before starting Express. `app.js` mounts middleware and the API router. Route modules associate URLs with middleware and controllers. Controllers validate inputs and serialize responses. Services use the authenticated user ID to restrict every account-owned query.

`GET /health` checks readiness through the same Mongoose connection. It returns `200` when the database answers and `503` when the connection or ping fails. Supply the URI of a running replica set or Atlas in `backend/.env` or the deployment environment. Development starts Express in watch mode and connects directly using that URI.

A Mongoose schema defines a stored document. Models expose queries, and indexes enforce uniqueness during concurrent requests. Registration creates the account and default categories in a single transaction. Ledger writes update category references in the same transaction as the records that use them.

Passwords use bcrypt. Refresh secrets use opaque tokens and stored SHA-256 digests. Signed access JWTs are valid for 10 minutes and carry the session ID and password version. Protected endpoints verify tokens alongside the MongoDB state.

Analytics aggregate paise in MongoDB. JavaScript fills missing periods and computes budget ratios. See [API documentation](API_DOCUMENTATION.md) and [database design](DATABASE.md).
