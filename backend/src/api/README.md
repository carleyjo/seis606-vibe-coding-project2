# API Layer

The local HTTP server exposes `POST /api/attractions/search`. It accepts the
`TripSearch` shape in `specs/001-travel-attraction-planner/contracts/openapi.yaml`
and returns the backend recommendation result, including pricing, opening,
transportation, and source metadata. Attraction search is public and does not
require an account.

The client uses public Wikivoyage reads over HTTPS with `origin=*`. It does not contain
an API key. Requests retain source URLs, use bounded caching, and apply throttling and
retry behavior. See `../specs/001-travel-attraction-planner/contracts/openapi.yaml`
for the HTTP contract. The local SQL client loads the bundled browser WASM library
for the standalone UI and the `sql.js` package with the repository database file
when handling server-side HTTP searches.

## Local accounts

The local server exposes same-origin register, login, logout, session, and profile
update endpoints under `/api/auth`. Account records are stored outside the repository in a private
`accounts.json` file in the operating system's local application-data directory (or
`TRAVELBUDDY_DATA_DIR` when configured). They are deliberately separate from
`database.sql`, which contains public attraction data and is served to the browser.
Email addresses and profile names are encrypted at rest; email addresses are indexed
with a keyed digest. Passwords use per-account salts and scrypt hashes. Registration
passwords must be at least six characters long. The encryption key is generated in
that local data directory and must be kept with the account data for recovery. The
React app currently keeps trip selections in memory and does not expose a saved-trip
API. The backend-served legacy UI stores named trips in browser local storage.

The server binds to `127.0.0.1` by default. If deployed beyond local development,
configure HTTPS, set `NODE_ENV=production` so session cookies use `Secure`, and protect
the application-data directory and its key with appropriate operating-system access
controls. This local account store is not a substitute for a reviewed production
identity service, account recovery, or abuse monitoring.
