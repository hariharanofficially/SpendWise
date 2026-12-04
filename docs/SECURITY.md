# Security

Passwords use bcrypt with a cost of 12 outside tests. Sign-in and registration share an IP-based rate limiter. Access JWTs expire after 10 minutes, are restricted to one issuer and audience, and are kept in browser memory. Each protected API call checks current session and password version in MongoDB.

```mermaid
sequenceDiagram
  participant U as User
  participant B as Browser
  participant A as Express
  participant D as MongoDB
  U->>B: Enter email and password
  B->>A: POST auth/login with exact Origin
  A->>D: Fetch account and verify bcrypt hash
  A->>D: Store digest of random refresh token
  A-->>B: Access JWT and HttpOnly refresh cookie
  B->>A: Bearer access JWT for ledger requests
  A->>D: Verify active session and password version
```

```mermaid
sequenceDiagram
  participant B as Axios
  participant A as Express
  participant D as MongoDB
  B->>A: Protected request with expired access JWT
  A-->>B: 401
  B->>A: One refresh call with cookie and Origin
  A->>D: Atomically replace valid digest
  D-->>A: Session or no match
  A-->>B: Rotated cookie and JWT, or 401
  B->>A: Retry once with new JWT
```

Refresh secrets expire after 30 days from sign-in. Refresh updates the digest atomically, so a previously used token can no longer renew a session. On browsers supporting Web Locks, cookie updates are serialized across tabs. Sign-out revokes this session. Settings can revoke another session, and changing the password revokes all sessions.

Refresh cookies are host-only, HttpOnly, SameSite=Strict and Secure in production. Auth routes that accept cookies require the configured Origin. CORS allows exact origins, and protected data requests require a bearer token. Helmet, JSON size limits, allowed fields, validated ObjectIds and literal search prevent common unsafe inputs. React renders user-provided strings as text. CSV values that might be interpreted as formulas are escaped.

The current rate limit is process-local, so configure a shared limiter before scaling across backend instances if a global limit is required. A rotated token presented again is rejected. The server does not treat failed refresh by itself as sufficient evidence to revoke the active session. Ledger activity may be visible to database operators. Restrict Atlas access and backups accordingly.

SpendWise has not undergone an independent security audit. The local checks exercise authentication, ownership, input validation, revocation, no secret exposure and CSV handling. Live TLS, proxy interpretation and hosted cookie behavior remain to be verified after deployment.
