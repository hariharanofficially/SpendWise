# User flow

```mermaid
flowchart TD
  Entry["Open SpendWise"] --> Restore{"Active refresh cookie?"}
  Restore -->|No| SignIn["Sign in or register"]
  Restore -->|Yes| Dashboard
  SignIn --> Dashboard
  Dashboard --> Transactions["Transactions"]
  Dashboard --> Categories["Manage categories"]
  Dashboard --> Budgets["Set monthly limits"]
  Dashboard --> Reports["Review dates or export"]
  Dashboard --> Profile["Edit profile or change password"]
  Dashboard --> Settings["Appearance and sessions"]
  Settings -->|Sign out| SignIn
  Profile -->|Password changed| SignIn
  Dashboard -->|Session expired| SignIn
```

```mermaid
flowchart LR
  List["Transaction list"] --> Form["Add or edit form"]
  Form --> Validate{"Valid data?"}
  Validate -->|No| Form
  Validate -->|Yes| Save["Save owner-scoped record"]
  Save --> List
  List --> Details["View details"]
  Details --> Dialog["Confirm deletion"]
  Dialog -->|Cancel| Details
  Dialog -->|Confirm| Delete["Delete owner-scoped record"]
  Delete --> List
  List --> Export["Export the active filters"]
```
