# Architecture

## Project area

service architecture

## Runtime shape

- `src/core.js` contains the domain-oriented deterministic demo and input validation.
- `server.mjs` exposes `GET /api/health` and `GET /api/demo`, and serves the browser assets.
- `public/` contains the accessible browser interface.
- `test/core.test.js` covers domain helpers and HTTP behavior.
- `.github/workflows/ci.yml` runs install, lint, build, and tests on Node.js 22.

## Boundaries

The starter has no database, external API, authentication, or hardware integration. Replace the sample implementation only after documenting its threat model, data contracts, and operational requirements.
