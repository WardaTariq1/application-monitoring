# Signal Desk
Ingest application logs, inspect errors, group repeated incidents and request triage summaries.

## Run locally
Requires Node.js 22.13+ (24 recommended). The standalone HTTP service uses Node's SQLite and does not require npm dependencies.
1. Copy `.env.example` to `.env`.
2. Run `npm start`, then open http://127.0.0.1:3000.
3. Run `npm test` to exercise the domain and HTTP routes.
4. Optional React interface: run `npm install`, then `npm run ui` in another terminal. Vite proxies API requests to port 3000. `npm run build:ui` generates the separate frontend build.


Set `APP_API_KEY` for bearer authentication before sharing the service. It binds to localhost by default. Configure an OpenAI-compatible provider using the server-side AI variables only where applicable. No provider keys are embedded. Keep the SQLite file on a persistent volume; do not commit it.

## API
- `POST /api/ingest` — Ingest logs. Example: `{"logs": [{"service": "checkout", "level": "error", "message": "Payment timeout request 12345"}, {"service": "checkout", "level": "error", "message": "Payment timeout request 12346"}]}`
- `GET /api/overview` — Service overview. Example: `{}`
- `GET /api/incidents` — Group incidents. Example: `{}`
- `POST /api/triage` — Triage service. Example: `{"service": "checkout"}`

## Architecture
The domain module owns schema setup, input validation and workflows; the HTTP adapter handles JSON transport, authentication and safe errors. SQLite persists application state. The browser console exposes every documented workflow. Tests use isolated in-memory databases. Container configuration is included.

## Scope and deployment notes
Log ingestion and incident grouping run locally. AI triage is optional and heuristic; redact secrets before ingestion. Not a replacement for distributed tracing or monitored production alerting.
The standalone service is intended for local development and demonstration; public deployment requires TLS, individual authentication and authorization, monitoring, backups, rate limiting and environment-specific security review. Optional React/NestJS builds require package installation.

