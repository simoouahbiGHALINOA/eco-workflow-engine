# Development

Use Node.js 22 or newer.

```sh
npm ci
npm run dev
```

Open `http://127.0.0.1:4173`. To validate changes:

```sh
npm run lint
npm run build
npm test
```

Keep workflow semantics in `src/core.js`; the browser app imports the built copy from `dist/core.js`. Add tests for invalid references, dependency ordering, cycles, and operation behavior when changing the engine. Avoid adding arbitrary-code or network execution to workflow definitions.

The GitHub Pages workflow deploys `dist/` after a push to `main` once Pages is enabled for this repository. Pages provides static hosting only: every visitor has independent browser-local workflow data.
