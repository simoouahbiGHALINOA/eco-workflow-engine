const button = document.querySelector('#run-demo');
const result = document.querySelector('#result');
const health = document.querySelector('#health');

async function loadHealth() {
  try {
    const response = await fetch('/api/health');
    if (!response.ok) throw new Error(`Health request failed (${response.status}).`);
    const payload = await response.json();
    health.textContent = payload.status === 'ok' ? 'Service ready' : 'Service unavailable';
  } catch (error) {
    health.textContent = error.message;
  }
}

button.addEventListener('click', async () => {
  button.disabled = true;
  result.textContent = 'Running local demo...';
  try {
    const response = await fetch('/api/demo');
    if (!response.ok) throw new Error(`Demo request failed (${response.status}).`);
    result.textContent = JSON.stringify(await response.json(), null, 2);
  } catch (error) {
    result.textContent = error.message;
  } finally {
    button.disabled = false;
  }
});

void loadHealth();
