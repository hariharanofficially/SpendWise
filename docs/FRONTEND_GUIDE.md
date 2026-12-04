# Frontend guide

Start at frontend/src/main.jsx, where React mounts the app and imports the design tokens. App.jsx defines public and protected routes. Shell renders the sidebar, header and outlet. Auth and theme contexts expose shared state.

Transactions stores filters in useState. A stable useCallback is passed to useResource, which creates an AbortController, cancels on navigation, and exposes data, loading, error and retry. Axios supplies credentials and retries once after a shared refresh.

React Hook Form tracks field values while Zod checks the submitted shape. The form converts a string such as 150.07 into 15007 paise before sending it. Server validation runs independently.

VITE_API_URL is read at build time. Local development defaults to /api/v1 with Vite forwarding API traffic. VITE_* settings are public frontend configuration.
