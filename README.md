# SpendWise

**Track. Understand. Save.**

A personal INR expense tracker built with React, Express 5 and MongoDB. Record income and expenses, set budgets, review trends and download CSV files.

## Run locally

Use Node 24 LTS and npm. Start your local MongoDB replica set or use a reachable Atlas cluster. From the repository root, run setup once:

```bash
npm run setup
```

Set `MONGODB_URI` in `backend/.env` to the running replica set, then start the app:

```bash
npm run dev
```

Open [SpendWise](http://localhost:5173/). The [API health check](http://127.0.0.1:5000/health) runs on loopback port 5000. Set `HOST` in `backend/.env` to override the API bind address. On Windows use npm.cmd if PowerShell blocks npm.ps1.

Setup copies the workspace templates into any missing `.env` files and generates a local signing secret. The dev command starts Vite and Express. MongoDB runs independently.

| Setting | Local development | Managed replica set or hosted deployment |
| --- | --- | --- |
| `backend/.env` → `MONGODB_URI` | Use the URI of your running local replica set. This workstation uses `mongodb://127.0.0.1:49531/spendwise?replicaSet=spendwise-local`. | Supply the replica set URI or Atlas SRV URL in the backend environment. |
| `backend/.env` → `HOST`, `PORT` | Defaults to `127.0.0.1:5000`. | Production defaults to `0.0.0.0` and uses the platform's `PORT` when provided. |
| `backend/.env` → `CLIENT_ORIGINS`, `JWT_SECRET` | Keep `http://localhost:5173` and the local signing secret. | Set the exact frontend HTTPS origin and a private signing secret. |
| `frontend/.env` → `VITE_API_URL`, `VITE_API_PROXY_TARGET` | Use `/api/v1` and `http://127.0.0.1:5000`. | Set `VITE_API_URL` to the public API URL, including `/api/v1`, for a separate API host. |

Use the two `.env.example` files for settings and placeholders. Keep database credentials and signing secrets in the backend environment.

### Connect DBeaver

Use a MongoDB-capable edition of DBeaver while MongoDB is running. In a MongoDB connection, select **Connect by URL** and use the URI from `backend/.env`. This workstation uses the **SpendWise Local MongoDB** Windows task, the `spendwise-local` replica set, and the **NONE** authentication mechanism on loopback. [DBeaver MongoDB connection settings](https://dbeaver.com/docs/dbeaver/MongoDB/).

Keep the member address from the existing replica-set configuration when reusing a data directory so MongoDB can elect a writable primary.

DBeaver Community Edition can display the same database through its Generic JDBC provider and the separate [free UnityJDBC desktop driver](https://unityjdbc.com/mongojdbc/mongo_jdbc_free.php). This workstation has a verified **SpendWise (MongoDB)** connection in the Community workspace. It exposes collections as SQL tables and keeps the driver's inferred schema in a local file. Use `SELECT COUNT(*) FROM transactions;` to check it. The free driver permits one active connection at a time, so the SpendWise profile shares one connection for metadata and SQL editors.

Register in the app to start with a clean ledger and default categories.

## Commands

| Command                              | Purpose                                                        |
| ------------------------------------ | -------------------------------------------------------------- |
| npm run setup                        | Install locked dependencies and create local environment files |
| npm run dev                          | Start the frontend and backend together                        |
| npm run dev:frontend / dev:backend   | Start one dev server                                           |
| npm run test                         | Run backend and frontend automated tests                       |
| npm run test:backend / test:frontend | Run one Vitest suite                                           |
| npm run test:e2e                     | Run Playwright journeys and layout checks                      |
| npm run lint                         | Check JavaScript and JSX                                       |
| npm run format                       | Apply Prettier                                                 |
| npm run build                        | Build the frontend into frontend/dist                          |

Install Playwright Chromium once with `npx playwright install chromium`.

## Documentation

- [Overview](docs/PROJECT_OVERVIEW.md) and [requirements](docs/REQUIREMENTS.md)
- [Architecture](docs/ARCHITECTURE.md), [database](docs/DATABASE.md), [API](docs/API_DOCUMENTATION.md) and [user flow](docs/USER_FLOW.md)
- [Design system](docs/DESIGN_SYSTEM.md) and [Figma specifications](docs/FIGMA_DESIGN_SPECS.md)
- [Frontend guide](docs/FRONTEND_GUIDE.md), [backend guide](docs/BACKEND_GUIDE.md) and [Flutter-to-React roadmap](docs/LEARNING_ROADMAP.md)
- [Testing](docs/TESTING.md), [security](docs/SECURITY.md), [deployment](docs/DEPLOYMENT.md) and [troubleshooting](docs/TROUBLESHOOTING.md)
- [Project status](docs/PROJECT_STATUS.md), [completion report](docs/COMPLETION_REPORT.md) and [Postman collection](postman/SpendWise.postman_collection.json)
