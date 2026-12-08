import { executeWorkflow, sampleWorkflow, validateWorkflow } from './core.js';

const workflowStoreKey = 'eco-workflow-engine:v1:workflows';
const runStoreKey = 'eco-workflow-engine:v1:runs';
const editor = document.querySelector('#definition');
const validationMessage = document.querySelector('#validation');
const result = document.querySelector('#result');
const runStatus = document.querySelector('#run-status');
const savedWorkflows = document.querySelector('#saved-workflows');
const historyList = document.querySelector('#history');

function readStore(key) {
  const raw = localStorage.getItem(key);
  if (raw === null) return [];
  const value = JSON.parse(raw);
  if (!Array.isArray(value)) throw new TypeError('Saved browser data has an unexpected format.');
  return value;
}

function showValidation(text, state = '') {
  validationMessage.textContent = text;
  validationMessage.className = `notice${state ? ` ${state}` : ''}`;
}

function parseEditor() {
  const source = editor.value;
  if (source.length > 50000) throw new RangeError('Workflow JSON cannot exceed 50 KB.');
  try {
    return JSON.parse(source);
  } catch (error) {
    throw new SyntaxError(`Workflow JSON is invalid: ${error.message}`);
  }
}

function renderSavedWorkflows(selectedId = '') {
  const workflows = readStore(workflowStoreKey);
  savedWorkflows.replaceChildren(new Option('Choose workflow', ''));
  for (const workflow of workflows) {
    const option = new Option(workflow.name, workflow.id);
    savedWorkflows.add(option);
  }
  savedWorkflows.value = selectedId;
}

function renderHistory() {
  const runs = readStore(runStoreKey);
  historyList.replaceChildren();
  if (runs.length === 0) {
    const empty = document.createElement('li');
    empty.className = 'empty';
    empty.textContent = 'No runs saved yet.';
    historyList.append(empty);
    return;
  }
  for (const run of runs.slice(0, 10)) {
    const item = document.createElement('li');
    const time = new Date(run.completedAt);
    item.textContent = `${run.workflowName} · ${time.toLocaleString()} · ${run.stepCount} steps`;
    historyList.append(item);
  }
}

function showWorkflowErrors(errors) {
  showValidation(errors.join(' '), 'error');
  runStatus.textContent = 'Not run';
}

document.querySelector('#validate').addEventListener('click', () => {
  try {
    const workflow = parseEditor();
    const validation = validateWorkflow(workflow);
    if (!validation.valid) {
      showWorkflowErrors(validation.errors);
      return;
    }
    showValidation(`Valid workflow · ${validation.order.length} steps · execution order: ${validation.order.join(' → ')}`, 'success');
  } catch (error) {
    showWorkflowErrors([error.message]);
  }
});

document.querySelector('#save').addEventListener('click', () => {
  try {
    const workflow = parseEditor();
    const validation = validateWorkflow(workflow);
    if (!validation.valid) {
      showWorkflowErrors(validation.errors);
      return;
    }
    const workflows = readStore(workflowStoreKey).filter((saved) => saved.id !== workflow.id);
    workflows.unshift(workflow);
    localStorage.setItem(workflowStoreKey, JSON.stringify(workflows.slice(0, 25)));
    renderSavedWorkflows(workflow.id);
    showValidation(`Saved “${workflow.name}” in this browser.`, 'success');
  } catch (error) {
    showWorkflowErrors([`Could not save workflow: ${error.message}`]);
  }
});

document.querySelector('#run').addEventListener('click', () => {
  try {
    const workflow = parseEditor();
    const validation = validateWorkflow(workflow);
    if (!validation.valid) {
      showWorkflowErrors(validation.errors);
      return;
    }
    const execution = executeWorkflow(workflow);
    const runs = readStore(runStoreKey);
    runs.unshift({
      workflowId: workflow.id,
      workflowName: workflow.name,
      completedAt: new Date().toISOString(),
      stepCount: execution.steps.length,
      status: execution.status,
    });
    localStorage.setItem(runStoreKey, JSON.stringify(runs.slice(0, 50)));
    result.textContent = JSON.stringify(execution, null, 2);
    runStatus.textContent = 'Succeeded';
    showValidation(`Workflow completed · ${execution.steps.length} steps succeeded.`, 'success');
    renderHistory();
  } catch (error) {
    runStatus.textContent = 'Failed';
    showValidation(`Workflow did not run: ${error.message}`, 'error');
  }
});

document.querySelector('#example').addEventListener('click', () => {
  editor.value = JSON.stringify(sampleWorkflow, null, 2);
  result.textContent = 'Run the example workflow to inspect its ordered steps and outputs.';
  runStatus.textContent = 'Not run';
  showValidation('Example workflow loaded. Validate or run it to get started.');
});

savedWorkflows.addEventListener('change', () => {
  if (!savedWorkflows.value) return;
  try {
    const workflow = readStore(workflowStoreKey).find((saved) => saved.id === savedWorkflows.value);
    if (!workflow) throw new Error('The selected workflow no longer exists in browser storage.');
    editor.value = JSON.stringify(workflow, null, 2);
    showValidation(`Loaded “${workflow.name}” from this browser.`);
  } catch (error) {
    showWorkflowErrors([`Could not load workflow: ${error.message}`]);
  }
});

editor.value = JSON.stringify(sampleWorkflow, null, 2);
try {
  renderSavedWorkflows();
  renderHistory();
} catch (error) {
  showWorkflowErrors([`Could not read browser storage: ${error.message}`]);
}
