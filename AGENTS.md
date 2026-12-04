# SpendWise workspace

- Use JavaScript ES modules and npm workspaces. Run project commands from the root.
- Keep the React UI under frontend/src and the Express API under backend/src. Update the API docs and collection with route changes.
- Keep money as integer paise. Validate dates as YYYY-MM-DD and interpret them in the Asia/Kolkata calendar.
- Scope queries to the authenticated user. Keep category reference counts and dependent records in the same database transaction.
- Keep credentials and personal records in ignored local files. Use isolated databases for automated testing.
- Run lint, automated suites and the production build for behavior changes. Keep PROJECT_STATUS.md and COMPLETION_REPORT.md current.
