export const project = Object.freeze({
  name: 'eco-workflow-engine',
  title: 'ECO-SYS Workflow Engine',
  category: 'service-architecture',
  runtime: 'Node.js 22',
});

export function buildPlan(prompt) {
  const normalized = String(prompt ?? '').trim();
  if (!normalized) throw new TypeError('A prompt is required.');
  if (normalized.length > 500) throw new RangeError('Prompts must be 500 characters or fewer.');
  return {
    prompt: normalized,
    provider: 'local-template',
    steps: ['Clarify the goal', 'Choose a small implementation slice', 'Add tests', 'Review the result'],
  };
}

export function createBuildMatrix(runtimes) {
  if (!Array.isArray(runtimes) || runtimes.length === 0) throw new TypeError('At least one runtime is required.');
  const normalized = runtimes.map((runtime) => String(runtime).trim());
  if (normalized.some((runtime) => !runtime)) throw new TypeError('Runtime names cannot be empty.');
  if (new Set(normalized).size !== normalized.length) throw new TypeError('Runtime names must be unique.');
  return normalized.map((runtime) => ({ runtime, checks: ['lint', 'build', 'test'] }));
}

export function validateServiceGraph(services) {
  if (!Array.isArray(services)) throw new TypeError('Services must be an array.');
  const names = services.map((service) => service.name);
  const uniqueNames = new Set(names);
  const findings = [];
  if (uniqueNames.size !== names.length) findings.push('duplicate-service-name');
  for (const service of services) {
    for (const dependency of service.dependencies ?? []) {
      if (!uniqueNames.has(dependency)) findings.push(`missing-dependency:${service.name}:${dependency}`);
    }
  }
  return { valid: findings.length === 0, findings, serviceCount: services.length };
}

export function auditSecurityConfig(config) {
  if (!config || typeof config !== 'object' || Array.isArray(config)) throw new TypeError('A configuration object is required.');
  const findings = [];
  if (config.debug === true) findings.push('debug-mode-enabled');
  if (config.publicAdmin === true) findings.push('admin-interface-is-public');
  if (config.encryptionAtRest !== true) findings.push('encryption-at-rest-not-confirmed');
  if (config.defaultCredentials === true) findings.push('default-credentials-enabled');
  return { passed: findings.length === 0, findings };
}

export function scheduleJobs(jobs, capacity) {
  if (!Array.isArray(jobs) || !capacity || typeof capacity !== 'object') throw new TypeError('Jobs and capacity are required.');
  const remaining = { cpu: Number(capacity.cpu), gpu: Number(capacity.gpu) };
  if (!Number.isFinite(remaining.cpu) || !Number.isFinite(remaining.gpu) || remaining.cpu < 0 || remaining.gpu < 0) {
    throw new RangeError('CPU and GPU capacity must be non-negative numbers.');
  }
  const scheduled = [];
  const queued = [];
  for (const job of jobs) {
    const resource = job.resource;
    const cost = Number(job.cost);
    if (!['cpu', 'gpu'].includes(resource) || !Number.isFinite(cost) || cost <= 0) {
      throw new TypeError('Each job needs a cpu/gpu resource and a positive cost.');
    }
    if (remaining[resource] >= cost) {
      remaining[resource] -= cost;
      scheduled.push(job.id);
    } else {
      queued.push(job.id);
    }
  }
  return { scheduled, queued, remaining };
}

export function summarizeMetrics(values) {
  if (!Array.isArray(values) || values.length === 0 || values.some((value) => !Number.isFinite(value))) {
    throw new TypeError('Metrics must be a non-empty array of finite numbers.');
  }
  const total = values.reduce((sum, value) => sum + value, 0);
  return { count: values.length, min: Math.min(...values), max: Math.max(...values), mean: total / values.length };
}

export function auditSystemManifest(manifest) {
  if (!manifest || typeof manifest !== 'object') throw new TypeError('A manifest is required.');
  const findings = [];
  if (typeof manifest.name !== 'string' || !manifest.name.trim()) findings.push('missing-name');
  if (typeof manifest.version !== 'string' || !/^\d+\.\d+\.\d+$/.test(manifest.version)) findings.push('invalid-version');
  if (typeof manifest.sha256 !== 'string' || !/^[a-f0-9]{64}$/i.test(manifest.sha256)) findings.push('invalid-sha256');
  return { valid: findings.length === 0, findings };
}

export function validateEcosystemContract(services) {
  if (!Array.isArray(services)) throw new TypeError('Services must be an array.');
  const findings = [];
  for (const service of services) {
    if (!service.id || !service.version || !service.healthPath) findings.push('incomplete-service-contract');
  }
  return { valid: findings.length === 0, findings, serviceCount: services.length };
}

export function runDemo() {
  switch (project.category) {
    case 'developer-workflow':
      return { result: buildPlan('Create a testable ECO-SYS feature'), mode: 'local deterministic template' };
    case 'defensive-security':
      return { result: auditSecurityConfig({ debug: false, publicAdmin: false, encryptionAtRest: true, defaultCredentials: false }), mode: 'offline sample audit' };
    case 'compute-simulation':
      return { result: scheduleJobs([{ id: 'cpu-demo', resource: 'cpu', cost: 2 }, { id: 'gpu-demo', resource: 'gpu', cost: 1 }], { cpu: 4, gpu: 2 }), mode: 'simulated scheduling' };
    case 'analytics':
      return { result: summarizeMetrics([12, 14, 11, 18]), mode: 'sample metrics' };
    case 'system-validation':
      return { result: auditSystemManifest({ name: project.name, version: '1.0.0', sha256: 'a'.repeat(64) }), mode: 'read-only manifest check' };
    case 'service-architecture':
      return { result: validateServiceGraph([{ name: 'gateway', dependencies: ['catalog'] }, { name: 'catalog', dependencies: [] }]), mode: 'local dependency graph' };
    case 'language-tooling':
      return { result: createBuildMatrix(['Node.js 22']), mode: 'local build matrix' };
    default:
      return { result: validateEcosystemContract([{ id: project.name, version: '1.0.0', healthPath: '/api/health' }]), mode: 'local contract check' };
  }
}
