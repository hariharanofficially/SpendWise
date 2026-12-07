# SpendWise

**Track. Understand. Save.**

A personal INR expense tracker built with React, Express 5 and MongoDB. Record income and expenses, set budgets, review trends and download CSV files.

## Run locally

Use Node 24 LTS and npm. From the repository root:

```bash
npm run setup
npm run dev
```

Open [SpendWise](http://localhost:5173/). The [API health check](http://127.0.0.1:5000/health) runs on loopback port 5000. Set `HOST` in `backend/.env` to override the API bind address. On Windows use npm.cmd if PowerShell blocks npm.ps1.

The first run downloads a MongoDB binary and starts a local replica set. Data persists under .local/mongo. Setup creates any missing .env files and generates a local signing secret. To use another replica set, set MONGODB_URI in backend/.env.

### Connect DBeaver

Use a MongoDB-capable edition of DBeaver and keep `npm run dev` running. In a MongoDB connection, select **Connect by URL** and paste the URI from `.local/mongo-uri`. The bundled database is local to this machine and uses the `spendwise-local` replica set. Use the **NONE** authentication mechanism for this local dev instance. [DBeaver MongoDB connection settings](https://dbeaver.com/docs/dbeaver/MongoDB/).

The bundled replica set defaults to port 27017. Set `LOCAL_MONGODB_PORT` in `backend/.env` before the first startup to select a different port. For existing database files, keep the port recorded in the replica-set configuration so the member can elect itself primary.

DBeaver Community Edition can display the same database through its Generic JDBC provider and the separate [free UnityJDBC desktop driver](https://unityjdbc.com/mongojdbc/mongo_jdbc_free.php). This workstation has a verified **SpendWise (MongoDB)** connection in the Community workspace. It exposes collections as SQL tables and keeps the driver's inferred schema in a local file. Use `SELECT COUNT(*) FROM transactions;` to check it. The free driver permits one active connection at a time, so the SpendWise profile shares one connection for metadata and SQL editors.

Register to start with a clean ledger, or run `npm run seed` while the dev app is up. The seed commits the account and three months of demo records together. Set `DEMO_EMAIL` and `DEMO_PASSWORD` in `backend/.env`, or use the generated credentials in `.local/demo-login.json`. A custom demo email uses a separate `.local/demo-login-*.json` file, and the seed prints its path. Running the seed again with the same account and password preserves the existing demo data.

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
| npm run seed                         | Create a local development demo account                        |

Install Playwright Chromium once with `npx playwright install chromium`.

## Documentation

- [Overview](docs/PROJECT_OVERVIEW.md) and [requirements](docs/REQUIREMENTS.md)
- [Architecture](docs/ARCHITECTURE.md), [database](docs/DATABASE.md), [API](docs/API_DOCUMENTATION.md) and [user flow](docs/USER_FLOW.md)
- [Design system](docs/DESIGN_SYSTEM.md) and [Figma specifications](docs/FIGMA_DESIGN_SPECS.md)
- [Frontend guide](docs/FRONTEND_GUIDE.md), [backend guide](docs/BACKEND_GUIDE.md) and [Flutter-to-React roadmap](docs/LEARNING_ROADMAP.md)
- [Testing](docs/TESTING.md), [security](docs/SECURITY.md), [deployment](docs/DEPLOYMENT.md) and [troubleshooting](docs/TROUBLESHOOTING.md)
- [Project status](docs/PROJECT_STATUS.md), [completion report](docs/COMPLETION_REPORT.md) and [Postman collection](postman/SpendWise.postman_collection.json)
