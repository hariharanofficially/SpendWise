# Deployment

Use sibling HTTPS hostnames on one domain, for example app.example.com and api.example.com. This keeps the API cookie host-only while allowing SameSite=Strict authentication in the frontend.

```mermaid
flowchart LR
  Browser -->|"HTTPS app.example.com"| Vercel["Vercel · React"]
  Browser -->|"HTTPS api.example.com · credentialed CORS"| Render["Render · Express"]
  Render -->|"SRV and TLS"| Atlas["MongoDB Atlas replica set"]
```

1. Push the repository to your own GitHub account with the root lockfile and workflow.
2. Sign in to Atlas. Create a project and cluster, add a database user with readWrite on spendwise and allow Render's outbound addresses in Network Access. Copy the Node driver SRV URI. URL-encode the database password and set the database portion to /spendwise. [Atlas connection guide](https://www.mongodb.com/docs/atlas/connect-to-database-deployment/).
3. In Render create a Blueprint from render.yaml. Enter MONGODB_URI and set CLIENT_ORIGINS to https://app.example.com. Render generates JWT_SECRET and supplies PORT. Assign api.example.com and use the specified DNS records. Confirm the configured trust proxy hop count matches your ingress. [Render Blueprint reference](https://render.com/docs/blueprint-spec).
4. Import the repository into Vercel. Choose frontend as Root Directory and allow files outside it so npm can resolve the workspace lock. Select Node 24, set VITE_API_URL to https://api.example.com/api/v1 and connect app.example.com. vercel.json handles SPA fallback and Vite output. [Vercel monorepos](https://vercel.com/docs/monorepos) and [environment variables](https://vercel.com/docs/environment-variables).
5. After DNS and TLS are ready, verify /health, registration, login, reload, nested SPA routes and logout. In DevTools confirm Secure, HttpOnly, SameSite=Strict and the exact allowed frontend origin.

If using a same-origin Vercel proxy, place the API rewrite above the SPA fallback, set VITE_API_URL to /api/v1 and verify Origin and Set-Cookie forwarding live. Independent vercel.app and onrender.com domains are cross-site and cannot use the Strict cookie flow as configured. [Vercel external rewrites](https://vercel.com/docs/routing/rewrites).

These are prepared templates. Cloud provisioning, DNS and deployed verification require credentials and deployment authorization.
