# Backend guide

server.js validates environment settings, connects Mongoose, waits for indexes and starts Express. app.js registers middleware and mounts each router. Routes validate inputs, use req.user.id to restrict queries and send the shared response envelope.

A Mongoose schema defines a stored document. Models expose queries, and indexes enforce uniqueness during concurrent requests. Registration creates the account and default categories in a single transaction. Ledger writes update category references in the same transaction as the records that use them.

Passwords use bcrypt. Refresh secrets use opaque tokens and stored SHA-256 digests. Signed access JWTs are valid for 10 minutes and carry the session ID and password version. Protected endpoints verify tokens alongside the MongoDB state.

Analytics aggregate paise in MongoDB. JavaScript fills missing periods and computes budget ratios. See [API documentation](API_DOCUMENTATION.md) and [database design](DATABASE.md).
