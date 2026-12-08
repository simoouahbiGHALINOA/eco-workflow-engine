# ECO-SYS Workflow Engine

A service-contract and dependency validation starter for modular ecosystem services.

This repository is a runnable Node.js 22 starter with a local browser UI, health endpoint, deterministic demo, tests, and CI. It uses no external services or credentials.

## Requirements

- Node.js 22 or newer
- npm 10 or newer

## Install and run

```sh
npm ci
npm run dev
```

Open [http://127.0.0.1:4173](http://127.0.0.1:4173) and select **Run local demo**.

## Quality checks

```sh
npm run lint
npm run build
npm test
```

The HTTP health check is available at `/api/health`; the deterministic sample is available at `/api/demo`.

## Scope and safety

This is a starter, not a production implementation. The demo is local and deterministic. Security examples inspect sample configuration only. Compute examples simulate scheduling. System and firmware examples validate manifests read-only and do not write to hardware.

See [architecture notes](docs/ARCHITECTURE.md) and [development guide](docs/DEVELOPMENT.md).
