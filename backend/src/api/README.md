# API Layer

The client uses public Wikivoyage reads over HTTPS with `origin=*`. It does not contain
an API key. Requests retain source URLs, use bounded caching, and apply throttling and
retry behavior. See `contracts/openapi.yaml` for the logical interface.

The local server exposes `GET /api/health` for the browser to detect server
availability while the app is open.

## Local accounts

The local server exposes same-origin register, login, logout, and session endpoints
under `/api/auth`. Account records are stored outside the repository in a private
`accounts.json` file in the operating system's local application-data directory (or
`TRAVELBUDDY_DATA_DIR` when configured). They are deliberately separate from
`database.sql`, which contains public attraction data and is served to the browser.
Email addresses are encrypted at rest and indexed with a keyed digest; passwords use
per-account salts and scrypt hashes. Registration passwords must be at least six
characters long. The encryption key is generated in that local data directory and
must be kept with the account data for recovery. Saved trip data remains in the current
browser's local storage under the opaque account ID.

The server binds to `127.0.0.1` by default. If deployed beyond local development,
configure HTTPS, set `NODE_ENV=production` so session cookies use `Secure`, and protect
the application-data directory and its key with appropriate operating-system access
controls. This local account store is not a substitute for a reviewed production
identity service, account recovery, or abuse monitoring.
