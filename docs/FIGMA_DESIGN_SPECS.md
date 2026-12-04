# Figma design specifications

Open the [editable SpendWise Figma file](https://www.figma.com/design/1F4dY7L3hOkgjGDmwYYQlC). Frames use editable text, local components and color variables. Charts and example amounts illustrate the designs. The running app supplies actual analytics, charts, semantics and interactions. Use Inter and the tokens in [DESIGN_SYSTEM.md](DESIGN_SYSTEM.md).

Use a 1440 px desktop canvas with a 240 px rail, 70 px header and 32 px content gutter. Use a 375 px mobile canvas, 62 px header and 16 px gutters. Mobile navigation opens a left drawer. Group tabs/filters, tables and forms into auto-layout components. Use 44 px controls, visible focus states and text for progress thresholds.

| Screen or state     | Desktop                                                                                               | Mobile                                                      |
| ------------------- | ----------------------------------------------------------------------------------------------------- | ----------------------------------------------------------- |
| Login               | Split layout, blue finance illustration on the left, centered 400 px form                             | Compact brand and full-width inputs                         |
| Register            | Same split with name, password meter and confirm field                                                | Single form column with vertically stacked hints            |
| Dashboard           | Month and add controls, blue balance banner, four metrics, two chart rows, budget progress and ledger | Two-column metrics, single-column charts, transaction cards |
| Transactions        | Export and add controls, search plus filters, table and pagination                                    | Wrapping controls, two-column filters, tappable cards       |
| Add transaction     | Type control, paired amount/category and payment/date, details and actions                            | One-column fields at 375 px                                 |
| Edit transaction    | Same editor with populated values                                                                     | Same editor with one-column layout                          |
| Transaction details | Name and amount, definition list, delete/edit actions                                                 | Wrapped content and stacked scrolling                       |
| Delete confirmation | Centered dialog with dim backdrop and explicit cancel/delete                                          | Fluid dialog with 16 px outer margins                       |
| Categories          | Income/expense filter, category cards, custom edit/delete                                             | Two-column cards with wrapping actions                      |
| Add category        | Name, type, color and icon choices                                                                    | Wrap icon controls and maintain large targets               |
| Edit category       | Populated input and read-only type                                                                    | Same controls stacked                                       |
| Budgets             | Month and add controls, two-column budget cards with warning badge                                    | One-column cards and full-width progress                    |
| Add budget          | Month, overall or category scope, paise-backed amount input                                           | Single-column editor                                        |
| Edit budget         | Prepopulated month/scope/amount                                                                       | Same editor with stacked inputs                             |
| Reports             | Date range and export, four summary cards, comparison/trends, monthly table                           | 2×2 metrics and stacked charts; contain table scroll        |
| Profile             | Form with name, read-only email and password link                                                     | Full-width form with wrapping header actions                |
| Change password     | Current, new and confirm fields with visibility controls                                              | One-column fields                                           |
| Settings            | Separate appearance, regional display and active sessions cards                                       | Wrap theme controls and session controls                    |
| Empty               | Centered meaningful message and primary next action in a card                                         | Same card uses fluid width                                  |
| Loading             | Neutral skeleton tiles while data resolves                                                            | Use compact rows without shifting navigation                |
| API error           | Inline alert and retry button                                                                         | Same action in a full-width card                            |
| Session expired     | Alert above login, then retained deep link on sign-in                                                 | Compact auth form and wrapped alert                         |
| Not found           | Centered card with one return action                                                                  | Fluid card with large return target                         |
| Dark mode           | Apply dark surfaces, borders, text and chart tokens across the shell                                  | Equivalent tokens with drawer/card layouts                  |

Rendered app screenshots are listed in the [completion report](COMPLETION_REPORT.md).
