import test from 'node:test';
import assert from 'node:assert/strict';
import { createAppServer } from '../server.mjs';
import {
  auditSecurityConfig,
  auditSystemManifest,
  buildPlan,
  createBuildMatrix,
  project,
  runDemo,
  scheduleJobs,
  summarizeMetrics,
  validateEcosystemContract,
  validateServiceGraph,
} from '../src/core.js';

test('project metadata and demo are ready', () => {
  assert.equal(project.name, 'eco-workflow-engine');
  assert.equal(project.runtime, 'Node.js 22');
  assert.equal(typeof runDemo().mode, 'string');
  assert.ok(runDemo().mode.length > 0);
});

test('developer plans reject blank and oversized input', () => {
  assert.throws(() => buildPlan('  '), TypeError);
  assert.throws(() => buildPlan('x'.repeat(501)), RangeError);
  assert.equal(buildPlan('Ship a tested feature').steps.length, 4);
});

test('build matrices require unique runtime names', () => {
  assert.throws(() => createBuildMatrix([]), TypeError);
  assert.throws(() => createBuildMatrix(['Node', 'Node']), TypeError);
  assert.equal(createBuildMatrix(['Node']).length, 1);
});

test('service graphs report missing dependencies', () => {
  assert.equal(validateServiceGraph([{ name: 'api', dependencies: ['db'] }]).valid, false);
  assert.equal(validateServiceGraph([{ name: 'api', dependencies: [] }]).valid, true);
});

test('security audit reports unsafe local configuration', () => {
  const result = auditSecurityConfig({ debug: true, publicAdmin: true, encryptionAtRest: false });
  assert.equal(result.passed, false);
  assert.ok(result.findings.includes('debug-mode-enabled'));
});

test('scheduler handles bounded CPU/GPU capacity', () => {
  const result = scheduleJobs([{ id: 'a', resource: 'cpu', cost: 2 }, { id: 'b', resource: 'gpu', cost: 4 }], { cpu: 2, gpu: 1 });
  assert.deepEqual(result.scheduled, ['a']);
  assert.deepEqual(result.queued, ['b']);
});

test('metrics and manifests validate inputs', () => {
  assert.equal(summarizeMetrics([2, 4]).mean, 3);
  assert.equal(auditSystemManifest({ name: 'app', version: '1.0.0', sha256: 'a'.repeat(64) }).valid, true);
  assert.equal(auditSystemManifest({}).valid, false);
});

test('ecosystem contracts reject incomplete services', () => {
  assert.equal(validateEcosystemContract([{ id: 'api', version: '1.0.0', healthPath: '/health' }]).valid, true);
  assert.equal(validateEcosystemContract([{ id: 'api' }]).valid, false);
});

test('HTTP server serves the page and health/demo endpoints', async (t) => {
  const server = createAppServer();
  await new Promise((resolve) => server.listen(0, '127.0.0.1', resolve));
  t.after(() => new Promise((resolve, reject) => server.close((error) => error ? reject(error) : resolve())));
  const address = server.address();
  const baseUrl = `http://127.0.0.1:${address.port}`;
  const page = await fetch(baseUrl);
  assert.equal(page.status, 200);
  assert.match(await page.text(), /Run local demo/);
  const health = await fetch(`${baseUrl}/api/health`);
  assert.deepEqual(await health.json(), { status: 'ok', project: project.name });
  const demo = await fetch(`${baseUrl}/api/demo`);
  assert.equal(demo.status, 200);
  assert.equal((await demo.json()).project.name, project.name);
});
