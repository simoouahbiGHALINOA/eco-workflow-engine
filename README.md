# ECO-SYS Workflow Engine

A local-first workflow authoring and execution tool. Define a directed acyclic graph (DAG), validate its dependencies, run its steps in deterministic order, and inspect outputs and recent runs.

## What it does

- Validates workflow and step identifiers, operation inputs, dependencies, and cycles before execution.
- Orders independent steps deterministically and runs dependent steps only after their inputs are ready.
- Provides three built-in operations: `set`, `sum`, and `join`.
- Saves workflow definitions and a bounded run history in the current browser's local storage.
- Serves a browser UI and health/demo endpoints with the Node.js server.
- Builds the same browser app for static hosting with GitHub Pages.

No user-provided JavaScript, shell commands, network calls, database, or credentials are executed. This is a single-user local tool; browser storage is not synchronized or encrypted and is not a substitute for a shared production orchestration service.

## Requirements and run

Requires Node.js 22 or newer and npm.

```sh
npm ci
npm run dev
```

Open [http://127.0.0.1:4173](http://127.0.0.1:4173). The app runs workflows in the browser; saved definitions and run history remain in that browser's local storage.

## Define a workflow

Edit the JSON in the workflow editor, then validate or run it:

```json
{
  "id": "weekly-report",
  "name": "Weekly report",
  "steps": [
    { "id": "planned", "name": "Planned work", "operation": "set", "value": 12, "dependsOn": [] },
    { "id": "available", "name": "Available capacity", "operation": "set", "value": 20, "dependsOn": [] },
    {
      "id": "remaining",
      "name": "Remaining capacity",
      "operation": "sum",
      "inputs": [{ "step": "available" }, -12],
      "dependsOn": ["available"]
    }
  ]
}
```

Workflow IDs and step IDs use lowercase letters, numbers, and hyphens. A step output reference (`{"step":"available"}`) must be declared in that step's `dependsOn`. Workflows are limited to 50 steps and 20 inputs per operation. `sum` accepts finite numbers; `join` accepts scalar values and an optional string separator.

## Verify

```sh
npm run lint
npm run build
npm test
```

The HTTP endpoints are `GET /api/health` and `GET /api/demo`. The static application is written to `dist/`; the Pages workflow publishes this directory after GitHub Pages is enabled for the repository. A Pages-hosted copy uses browser storage just like the local app.

## Project structure

- `src/core.js` — workflow validation, stable topological ordering, and built-in operations.
- `public/` — accessible workflow editor and browser-local persistence.
- `server.mjs` — local static server, response security headers, readiness, and demo routes.
- `test/core.test.js` — workflow edge cases and HTTP integration tests.
- `docs/ARCHITECTURE.md` — execution model, limits, and trust boundaries.
- `.github/workflows/` — CI and Pages deployment definitions.
