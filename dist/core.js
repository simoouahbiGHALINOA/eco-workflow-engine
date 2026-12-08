export const project = Object.freeze({
  name: 'eco-workflow-engine',
  title: 'ECO-SYS Workflow Engine',
  category: 'local-workflow-orchestration',
  runtime: 'Node.js 22',
});

export const sampleWorkflow = Object.freeze({
  id: 'weekly-capacity-report',
  name: 'Weekly capacity report',
  steps: Object.freeze([
    Object.freeze({ id: 'planned', name: 'Planned work', operation: 'set', value: 12, dependsOn: Object.freeze([]) }),
    Object.freeze({ id: 'available', name: 'Available capacity', operation: 'set', value: 20, dependsOn: Object.freeze([]) }),
    Object.freeze({
      id: 'remaining',
      name: 'Remaining capacity',
      operation: 'sum',
      inputs: Object.freeze([{ step: 'available' }, -12]),
      dependsOn: Object.freeze(['available']),
    }),
    Object.freeze({
      id: 'summary',
      name: 'Report summary',
      operation: 'join',
      inputs: Object.freeze(['Planned: 12', 'Remaining:', { step: 'remaining' }]),
      separator: ' ',
      dependsOn: Object.freeze(['remaining']),
    }),
  ]),
});

const idPattern = /^[a-z0-9][a-z0-9-]{0,63}$/;
const isRecord = (value) => value !== null && typeof value === 'object' && !Array.isArray(value);
const isScalar = (value) => value === null ||
  (typeof value === 'string' && value.length <= 10000) ||
  (typeof value === 'number' && Number.isFinite(value)) ||
  typeof value === 'boolean';

function isStepReference(value) {
  return isRecord(value) && Object.keys(value).length === 1 && typeof value.step === 'string';
}

export function validateWorkflow(workflow) {
  const errors = [];
  if (!isRecord(workflow)) return { valid: false, errors: ['Workflow must be a JSON object.'], order: [] };
  if (typeof workflow.id !== 'string' || !idPattern.test(workflow.id)) {
    errors.push('Workflow id must use lowercase letters, numbers, and hyphens (up to 64 characters).');
  }
  if (typeof workflow.name !== 'string' || !workflow.name.trim() || workflow.name.length > 120) {
    errors.push('Workflow name must contain 1 to 120 characters.');
  }
  if (!Array.isArray(workflow.steps) || workflow.steps.length < 1 || workflow.steps.length > 50) {
    errors.push('Workflow must contain between 1 and 50 steps.');
    return { valid: false, errors, order: [] };
  }

  const stepIds = new Set();
  for (const [index, step] of workflow.steps.entries()) {
    const label = `Step ${index + 1}`;
    if (!isRecord(step)) {
      errors.push(`${label} must be an object.`);
      continue;
    }
    if (typeof step.id !== 'string' || !idPattern.test(step.id)) {
      errors.push(`${label} id must use lowercase letters, numbers, and hyphens.`);
    } else if (stepIds.has(step.id)) {
      errors.push(`Duplicate step id: ${step.id}.`);
    } else {
      stepIds.add(step.id);
    }
    if (typeof step.name !== 'string' || !step.name.trim() || step.name.length > 120) {
      errors.push(`${label} name must contain 1 to 120 characters.`);
    }
    if (!['set', 'sum', 'join'].includes(step.operation)) {
      errors.push(`${label} operation must be set, sum, or join.`);
    } else if (step.operation === 'set' && (!Object.hasOwn(step, 'value') || !isScalar(step.value))) {
      errors.push(`${label} set operation requires a string, number, boolean, or null value.`);
    } else if (step.operation === 'sum' || step.operation === 'join') {
      if (!Array.isArray(step.inputs) || step.inputs.length < 1 || step.inputs.length > 20) {
        errors.push(`${label} ${step.operation} operation requires between 1 and 20 inputs.`);
      } else {
        for (const input of step.inputs) {
          if (isStepReference(input)) {
            if (input.step === step.id) errors.push(`${label} cannot reference itself.`);
          } else if (step.operation === 'sum' && (typeof input !== 'number' || !Number.isFinite(input))) {
            errors.push(`${label} sum inputs must be finite numbers or step references.`);
          } else if (step.operation === 'join' && !isScalar(input)) {
            errors.push(`${label} join inputs must be scalar values or step references.`);
          }
        }
      }
      if (step.operation === 'join' && step.separator !== undefined &&
          (typeof step.separator !== 'string' || step.separator.length > 100)) {
        errors.push(`${label} join separator must be a string of at most 100 characters.`);
      }
    }
    if (!Array.isArray(step.dependsOn) || step.dependsOn.length > 50 ||
        step.dependsOn.some((dependency) => typeof dependency !== 'string')) {
      errors.push(`${label} dependsOn must be an array of step ids.`);
    } else if (new Set(step.dependsOn).size !== step.dependsOn.length) {
      errors.push(`${label} has duplicate dependencies.`);
    }
  }

  const stepsById = new Map(workflow.steps.filter(isRecord).map((step) => [step.id, step]));
  for (const step of workflow.steps.filter(isRecord)) {
    if (!Array.isArray(step.dependsOn)) continue;
    for (const dependency of step.dependsOn) {
      if (!stepIds.has(dependency)) errors.push(`Step ${step.id} depends on missing step ${dependency}.`);
      if (dependency === step.id) errors.push(`Step ${step.id} cannot depend on itself.`);
    }
    if (Array.isArray(step.inputs)) {
      for (const input of step.inputs.filter(isStepReference)) {
        if (!stepIds.has(input.step)) errors.push(`Step ${step.id} references missing step ${input.step}.`);
        else if (!step.dependsOn.includes(input.step)) {
          errors.push(`Step ${step.id} must declare ${input.step} in dependsOn before using its output.`);
        }
      }
    }
  }

  const indegrees = new Map([...stepsById.keys()].map((id) => [id, 0]));
  const dependents = new Map([...stepsById.keys()].map((id) => [id, []]));
  for (const step of workflow.steps.filter(isRecord)) {
    if (!Array.isArray(step.dependsOn)) continue;
    for (const dependency of step.dependsOn) {
      if (dependents.has(dependency) && indegrees.has(step.id)) {
        indegrees.set(step.id, indegrees.get(step.id) + 1);
        dependents.get(dependency).push(step.id);
      }
    }
  }
  const ready = workflow.steps.filter((step) => isRecord(step) && indegrees.get(step.id) === 0).map((step) => step.id);
  const order = [];
  while (ready.length) {
    const id = ready.shift();
    order.push(id);
    for (const dependent of dependents.get(id) ?? []) {
      indegrees.set(dependent, indegrees.get(dependent) - 1);
      if (indegrees.get(dependent) === 0) ready.push(dependent);
    }
  }
  if (order.length !== stepsById.size) errors.push('Workflow dependencies contain a cycle or duplicate step ids.');

  return { valid: errors.length === 0, errors, order };
}

export function executeWorkflow(workflow) {
  const validation = validateWorkflow(workflow);
  if (!validation.valid) throw new TypeError(validation.errors.join(' '));
  const stepsById = new Map(workflow.steps.map((step) => [step.id, step]));
  const outputs = {};
  const results = validation.order.map((id) => {
    const step = stepsById.get(id);
    const resolveInput = (input) => isStepReference(input) ? outputs[input.step] : input;
    let output;
    if (step.operation === 'set') output = step.value;
    if (step.operation === 'sum') {
      output = step.inputs.reduce((total, input) => {
        const value = resolveInput(input);
        if (typeof value !== 'number' || !Number.isFinite(value)) {
          throw new TypeError(`Step ${step.id} can only sum finite numeric outputs.`);
        }
        const nextTotal = total + value;
        if (!Number.isFinite(nextTotal)) throw new RangeError(`Step ${step.id} produced a non-finite sum.`);
        return nextTotal;
      }, 0);
    }
    if (step.operation === 'join') {
      output = step.inputs.map((input) => String(resolveInput(input))).join(step.separator ?? '');
    }
    outputs[id] = output;
    return { id, name: step.name, status: 'succeeded', output };
  });
  return { workflowId: workflow.id, workflowName: workflow.name, status: 'succeeded', order: validation.order, steps: results, outputs };
}

export function runDemo() {
  return { mode: 'local deterministic workflow execution', result: executeWorkflow(sampleWorkflow) };
}
