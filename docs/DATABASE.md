# Database

```mermaid
erDiagram
  USERS ||--o{ TRANSACTIONS : owns
  USERS ||--o{ CATEGORIES : owns
  USERS ||--o{ BUDGETS : owns
  USERS ||--o{ REFRESH_TOKENS : has
  USERS ||--o{ TRANSACTION_CREATIONS : owns
  CATEGORIES ||--o{ TRANSACTIONS : labels
  CATEGORIES o|--o{ BUDGETS : scopes
  USERS {
    ObjectId _id PK
    string name
    string email UK
    string passwordHash
    number passwordVersion
    string currency
    string theme
    string timezone
    date createdAt
    date updatedAt
  }
  TRANSACTIONS {
    ObjectId _id PK
    ObjectId userId FK
    ObjectId categoryId FK
    string title
    number amountPaise
    string type
    string paymentMethod
    date transactionDate
    string description
    date createdAt
    date updatedAt
  }
  TRANSACTION_CREATIONS {
    ObjectId _id PK
    ObjectId userId FK
    string idempotencyKey
    string requestHash
    ObjectId transactionId
  }
  CATEGORIES {
    ObjectId _id PK
    ObjectId userId FK
    string name
    string nameKey
    string type
    string color
    string icon
    boolean isDefault
    number referenceCount
    date createdAt
    date updatedAt
  }
  BUDGETS {
    ObjectId _id PK
    ObjectId userId FK
    ObjectId categoryId FK "nullable"
    number month
    number year
    number limitPaise
    date createdAt
    date updatedAt
  }
  REFRESH_TOKENS {
    ObjectId _id PK
    ObjectId userId FK
    string tokenHash UK
    number passwordVersion
    date expiresAt
    date revokedAt
    date createdAt
  }
```

`transactioncreations` has a unique index on `(userId, idempotencyKey)`. A keyed transaction, its category reference increment, and its creation record commit together. The creation record is retained after deletion so a late retry cannot recreate a deleted transaction.

| Collection    | Important constraints                                                                    |
| ------------- | ---------------------------------------------------------------------------------------- |
| users         | Unique normalized email. Password fields are internal                                    |
| transactions  | User/date/ID, user/amount/ID and user/category/date indexes                              |
| categories    | Unique user/type/normalized name. Reference count covers transactions and scoped budgets |
| budgets       | Unique user/year/month/category. A null category represents the overall budget           |
| refreshtokens | Unique token digest, expiration TTL and a user/revocation index                          |

A replica set enables atomic registration and reference accounting. The API checks expiry independently of TTL cleanup.
