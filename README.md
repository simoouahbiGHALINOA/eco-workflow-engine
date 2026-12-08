# ECO-SYS Workflow Engine

> A local starter for Workflow Engine in infrastructure and service architecture.

## What this repository is for

This repository is the ECO-SYS starting point for **Workflow Engine**. Its focus is modeling service boundaries and validating a local dependency graph. Use it to explore the problem area, add domain rules, and validate changes locally.

## What it can do today

The demo checks a sample graph for duplicate service names and missing dependencies. It does not deploy services or call cloud providers.

## What you will find

- `src/core.js` — tested domain helpers for the service architecture demo.
- `server.mjs` — a small Node.js HTTP server with a browser UI and JSON endpoints.
- `public/` — the local interface and its styles.
- `test/core.test.js` — unit and HTTP tests.
- `docs/` — architecture and development notes.
- `.github/workflows/ci.yml` — install, lint, build, and test checks.

## What solution you get

A small, deterministic architecture check that catches incomplete service references before integration.

The local app exposes `GET /api/health` for readiness and `GET /api/demo` for the deterministic example. The browser button runs that same example.

## Run it

Requirements: Node.js 22+ and npm 10+.

```sh
npm ci
npm run dev
```

Open [http://127.0.0.1:4173](http://127.0.0.1:4173).

Run the checks before changing or sharing the starter:

```sh
npm run lint
npm run build
npm test
```

## Next steps

Document service contracts and add graph fixtures for cycles, optional dependencies, and version compatibility.

## Scope

This is a functional starter, not a production-ready platform. It uses no external services, credentials, database, or hardware. Add integrations only with explicit configuration, tests, and operational documentation.
