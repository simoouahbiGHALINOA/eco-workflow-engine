import test from 'node:test';
import assert from 'node:assert/strict';
import { createAppServer } from '../server.mjs';
import {
  executeWorkflow,
  project,
  runDemo,
  sampleWorkflow,
  validateWorkflow,
} from '../src/core.js';

test('project metadata describes the workflow engine', () => {
  assert.equal(project.name, 'eco-workflow-engine');
  assert.equal(project.runtime, 'Node.js 22');
  assert.equal(runDemo().result.status, 'succeeded');
});

test('sample workflow validates and executes dependencies before consumers', () => {
  const validation = validateWorkflow(sampleWorkflow);
  assert.equal(validation.valid, true);
  assert.deepEqual(validation.order, ['planned', 'available', 'remaining', 'summary']);

  const result = executeWorkflow(sampleWorkflow);
  assert.equal(result.status, 'succeeded');
  assert.equal(result.outputs.remaining, 8);
  assert.equal(result.outputs.summary, 'Planned: 12 Remaining: 8');
});

test('validator rejects missing dependencies, undeclared output references, and cycles', () => {
  const missingDependency = {
    id: 'release',
    name: 'Release',
    steps: [{ id: 'publish', name: 'Publish', operation: 'set', value: true, dependsOn: ['build'] }],
  };
  assert.match(validateWorkflow(missingDependency).errors.join(' '), /depends on missing step build/);

  const undeclaredReference = {
    id: 'release',
    name: 'Release',
    steps: [
      { id: 'build', name: 'Build', operation: 'set', value: 1, dependsOn: [] },
      { id: 'publish', name: 'Publish', operation: 'sum', inputs: [{ step: 'build' }], dependsOn: [] },
    ],
  };
  assert.match(validateWorkflow(undeclaredReference).errors.join(' '), /must declare build in dependsOn/);

  const cyclic = {
    id: 'release',
    name: 'Release',
    steps: [
      { id: 'build', name: 'Build', operation: 'set', value: 1, dependsOn: ['publish'] },
      { id: 'publish', name: 'Publish', operation: 'set', value: 1, dependsOn: ['build'] },
    ],
  };
  assert.match(validateWorkflow(cyclic).errors.join(' '), /contain a cycle/);
});

test('validator enforces bounded workflow and step inputs', () => {
  assert.equal(validateWorkflow({ id: 'empty', name: 'Empty', steps: [] }).valid, false);
  assert.equal(validateWorkflow({
    id: 'invalid-operation',
    name: 'Invalid operation',
    steps: [{ id: 'step', name: 'Step', operation: 'shell', dependsOn: [] }],
  }).valid, false);
  assert.throws(() => executeWorkflow({
    id: 'wrong-type',
    name: 'Wrong type',
    steps: [
      { id: 'text', name: 'Text', operation: 'set', value: 'not a number', dependsOn: [] },
      { id: 'sum', name: 'Sum', operation: 'sum', inputs: [{ step: 'text' }], dependsOn: ['text'] },
    ],
  }), /only sum finite numeric outputs/);
});

test('engine rejects non-finite arithmetic and oversized string values', () => {
  const overflow = {
    id: 'overflow',
    name: 'Overflow',
    steps: [{ id: 'sum', name: 'Sum', operation: 'sum', inputs: [Number.MAX_VALUE, Number.MAX_VALUE], dependsOn: [] }],
  };
  assert.throws(() => executeWorkflow(overflow), /non-finite sum/);
  assert.equal(validateWorkflow({
    id: 'large-value',
    name: 'Large value',
    steps: [{ id: 'value', name: 'Value', operation: 'set', value: 'x'.repeat(10001), dependsOn: [] }],
  }).valid, false);
});

test('HTTP server serves the application, shared engine, readiness, and executable demo', async (t) => {
  const server = createAppServer();
  await new Promise((resolve) => server.listen(0, '127.0.0.1', resolve));
  t.after(() => new Promise((resolve, reject) => server.close((error) => error ? reject(error) : resolve())));
  const address = server.address();
  const baseUrl = `http://127.0.0.1:${address.port}`;

  const page = await fetch(baseUrl);
  assert.equal(page.status, 200);
  assert.match(await page.text(), /Run workflow/);
  assert.equal(page.headers.get('content-security-policy')?.includes("default-src 'self'"), true);

  const browserCore = await fetch(`${baseUrl}/core.js`);
  assert.equal(browserCore.status, 200);
  assert.match(await browserCore.text(), /export function executeWorkflow/);

  const health = await fetch(`${baseUrl}/api/health`);
  assert.deepEqual(await health.json(), { status: 'ok', project: project.name });

  const demo = await fetch(`${baseUrl}/api/demo`);
  const payload = await demo.json();
  assert.equal(demo.status, 200);
  assert.equal(payload.demo.result.outputs.remaining, 8);

  const unknown = await fetch(`${baseUrl}/missing`);
  assert.equal(unknown.status, 404);
});
