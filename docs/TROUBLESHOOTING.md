# Troubleshooting

| Symptom                           | Check                                                                                                                    |
| --------------------------------- | ------------------------------------------------------------------------------------------------------------------------ |
| npm.ps1 cannot run                | Use npm.cmd in Windows PowerShell                                                                                        |
| Signing secret missing            | Run npm run setup or set a unique JWT_SECRET in backend/.env                                                             |
| MongoDB connection fails          | Verify MONGODB_URI, networking, credentials and replica set. If using bundled MongoDB, check the initial download        |
| Ports are occupied                | Free 5173 and 5000 before starting dev                                                                                   |
| Sign-in returns 403               | Use the exact CLIENT_ORIGINS host. Postman requires the Origin header                                                    |
| Hosted refresh fails              | Confirm HTTPS, same-site domains, exact CORS origin and cookie storage                                                   |
| Dashboard is empty                | Check the selected month and transaction dates                                                                           |
| Custom category cannot be deleted | Edit or remove transactions and budgets that refer to the category                                                       |
| Playwright cannot launch          | Run npx playwright install chromium, with --with-deps on supported Linux CI                                              |
| Demo user already exists          | Use the existing account or a new DEMO_EMAIL ending in .test                                                             |
| Database tests time out           | Check binary download and loopback process access. Set MONGOMS_SYSTEM_BINARY to a trusted compatible mongod if necessary |
