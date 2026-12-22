# Architecture

## Runtime shape

- `src/core.js` is the shared, dependency-free workflow engine.
- `validateWorkflow` checks bounded JSON definitions, step operations, references, dependencies, and cycles before a run.
- A stable Kahn topological sort preserves definition order among steps that are ready at the same time.
- `executeWorkflow` evaluates only the built-in `set`, `sum`, and `join` operations and returns ordered step results.
- `public/` is a static editor which imports the same engine module and persists saved workflows and the most recent 50 runs in browser local storage.
- `server.mjs` serves the built app and provides readiness/demo endpoints. `npm run build` copies the static app and shared engine to `dist/`.
- The Pages workflow deploys `dist/`; because Pages is static, workflow state belongs to each visitor's browser.

## Input limits and trust boundaries

- Definitions must contain 1–50 steps; operation inputs and dependency arrays are bounded.
- Identifiers are constrained to lowercase letters, digits, and hyphens.
- References must point to an existing, explicitly declared dependency.
- Cycles and duplicate IDs are rejected before execution.
- The engine does not evaluate expressions, import workflow-supplied modules, execute shell commands, make network calls, or accept secrets.
- Local storage is device/browser-local, unsynchronized, and not encrypted. Do not put credentials, personal information, or sensitive production data in a workflow.

## Extension policy

New operations should be deterministic, side-effect-limited, validated in `validateWorkflow`, implemented in `executeWorkflow`, and covered with focused tests. External integrations require an explicit threat model, authorization, error handling, and a separately documented deployment architecture.
