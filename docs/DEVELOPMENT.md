# Development

Use Node.js 22 or newer. Run `npm ci` once, then `npm run dev` and open http://127.0.0.1:4173.

Before submitting changes, run `npm run lint`, `npm run build`, and `npm test`. Keep domain logic in `src/core.js`; add a focused test for every new behavior. Keep the browser client accessible and handle failed HTTP responses visibly.
