import { cp, mkdir, rm } from 'node:fs/promises';

await rm(new URL('../dist/', import.meta.url), { recursive: true, force: true });
await mkdir(new URL('../dist/', import.meta.url), { recursive: true });
await cp(new URL('../public/', import.meta.url), new URL('../dist/', import.meta.url), { recursive: true });
await cp(new URL('../src/core.js', import.meta.url), new URL('../dist/core.js', import.meta.url));
console.log('Browser assets and the shared workflow engine built into dist/.');
