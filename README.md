# PackPool local workspace

PackPool is a local-first marketplace prototype for collective packaging production:

- Java 25, Spring Boot, GraphQL, PostgreSQL and Flyway migrations
- React, TypeScript and Vite frontend
- Email/password sign-up and sign-in with BCrypt password hashing and signed JWTs
- Brand membership, factory capability, immutable production specification and production-pool workflows
- Admin controls for users, factory verification and pool lifecycle
- Selectable Tunisian Arabic (RTL), English, and French interface with a PackPool assistant grounded in the currently implemented features

Order placement and artwork uploads are not included in this MVP.

## Requirements

- JDK 25
- Node.js 20.19+ (or 22.12+)
- PostgreSQL listening on `localhost:5432`
- A PostgreSQL database and login for the app

The app's default connection is `jdbc:postgresql://localhost:5432/packpool`, user `packpool_app`.
Set your local credentials in the environment before launching:

```powershell
$env:DB_URL = "jdbc:postgresql://localhost:5432/packpool"
$env:DB_USERNAME = "packpool_app"
$env:DB_PASSWORD = "<your local database password>"
$env:JWT_SECRET = "<at least 32 random characters>"
```

If the database or role does not exist yet, create them using an administrative PostgreSQL account,
then set a password you control for the role:

```sql
CREATE ROLE packpool_app LOGIN PASSWORD '<choose a local password>';
CREATE DATABASE packpool OWNER packpool_app;
```

Do not use the example development JWT secret in a deployed environment. To enable the admin
workspace, set both bootstrap variables before the first API startup:

```powershell
$env:PACKPOOL_ADMIN_EMAIL = "admin@example.test"
$env:PACKPOOL_ADMIN_PASSWORD = "<at least 10 characters>"
```

The bootstrap creates the administrator only when that email is not already registered. It does not
silently promote an existing non-admin account.

## PackPool assistant

The assistant works with verified local help by default and does not require an external AI account.
To enable an OpenAI-compatible chat-completions provider, configure these variables before starting
the API:

```powershell
$env:PACKPOOL_AI_ENDPOINT = "https://your-provider.example/v1/chat/completions"
$env:PACKPOOL_AI_API_KEY = "<your provider key>"
$env:PACKPOOL_AI_MODEL = "<your provider model>"
```

Only the current question and verified PackPool feature notes are sent to the configured provider;
conversation history and account details are not sent. Email addresses, payment-card-like numbers,
and password/token assignments in the question are redacted before the request. Use a provider you
trust, and do not enter sensitive information into the assistant.

## Run on localhost

Open two PowerShell terminals at the project root.

**Terminal 1 — API** (Flyway creates and validates the app schema on startup):

```powershell
.\scripts\run-api.ps1
```

The API listens on `http://localhost:8080`. GraphQL is at `/graphql`; the interactive GraphiQL
editor is at `http://localhost:8080/graphiql`.

**Terminal 2 — web app**:

```powershell
Set-Location .\frontend
npm install
npm run dev
```

Open `http://127.0.0.1:5173`. Vite proxies `/graphql` to the API on port 8080.

For the first run, the script discovers the installed JDK and `mvnw.cmd` downloads the pinned Maven distribution from Apache. The database must
already be created and reachable; application startup intentionally does not create database roles
or databases.

## GraphQL quick check

```graphql
query {
  health
}
```

Register a business or factory account through the UI, or from GraphiQL:

```graphql
mutation {
  register(input: {
    email: "brand@example.test"
    password: "local-password-123"
    fullName: "Local Brand User"
    accountType: BUSINESS_USER
  }) {
    token
    account { id email platformRole }
  }
}
```

For authenticated operations, send `Authorization: Bearer <token>` in GraphiQL's HTTP headers.

## Verify

```powershell
.\mvnw.cmd clean verify
Set-Location .\frontend
npm run build
```
