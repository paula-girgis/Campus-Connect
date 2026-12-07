/* global document, sessionStorage, fetch */
const operations = JSON.parse(document.getElementById('demo-api-catalog').textContent);
const operationList = document.getElementById('endpoint-list');
const search = document.getElementById('endpoint-search');
const title = document.getElementById('operation-title');
const description = document.getElementById('operation-description');
const method = document.getElementById('operation-method');
const path = document.getElementById('operation-path');
const access = document.getElementById('operation-access');
const input = document.getElementById('request-input');
const output = document.getElementById('result-output');
const status = document.getElementById('result-status');
const sessionLabel = document.getElementById('session-label');
const storageKey = 'campus-connect-demo-sandbox-v1';
let selectedId = 'apartments.list';

function escapeHtml(value) {
    return String(value).replace(/[&<>"']/g, character => ({
        '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;',
    })[character]);
}

function currentState() {
    try {
        const value = JSON.parse(sessionStorage.getItem(storageKey));
        return value && typeof value === 'object' ? value : null;
    } catch {
        return null;
    }
}

function updateSessionLabel(state) {
    const user = state && Array.isArray(state.users)
        ? state.users.find(item => item.id === state.currentUserId)
        : null;
    sessionLabel.textContent = user
        ? 'Active sandbox account: ' + user.FirstName + ' · ' + user.role + ' (fictional)'
        : 'No demo account is signed in. Use the login operation to switch accounts.';
}

async function initializeSandbox() {
    const state = currentState();
    if (state) {
        updateSessionLabel(state);
        return;
    }
    try {
        const response = await fetch('/demo/api/reset', { method: 'POST' });
        if (!response.ok) throw new Error('Sandbox initialization failed.');
        const result = await response.json();
        if (!result.state) throw new Error('Sandbox state was not returned.');
        sessionStorage.setItem(storageKey, JSON.stringify(result.state));
        updateSessionLabel(result.state);
        status.textContent = 'Sandbox ready with fictional seed data.';
    } catch {
        sessionLabel.textContent = 'Sandbox could not load. Use Reset sandbox to retry.';
        status.textContent = 'Sandbox initialization failed.';
    }
}

function selectOperation(operationId) {
    const operation = operations.find(item => item.id === operationId);
    if (!operation) return;
    selectedId = operation.id;
    title.textContent = operation.category + ' · ' + operation.method;
    description.textContent = operation.description;
    method.textContent = operation.method;
    path.textContent = operation.path;
    access.textContent = operation.access;
    input.value = JSON.stringify(operation.exampleInput || {}, null, 2);
    for (const button of operationList.querySelectorAll('[data-operation]')) {
        button.setAttribute('aria-pressed', String(button.dataset.operation === selectedId));
    }
}

function renderOperations() {
    const query = search.value.trim().toLowerCase();
    const filtered = operations.filter(item => {
        const haystack = [item.category, item.method, item.path, item.description].join(' ').toLowerCase();
        return haystack.includes(query);
    });
    const categories = Array.from(new Set(filtered.map(item => item.category)));
    operationList.innerHTML = categories.map(category => {
        const items = filtered.filter(item => item.category === category);
        return '<section class="endpoint-group"><h3>' + escapeHtml(category) + '</h3>' +
            items.map(item => '<button type="button" class="endpoint" data-operation="' + escapeHtml(item.id) +
                '" aria-pressed="' + String(item.id === selectedId) + '">' +
                '<span class="method">' + escapeHtml(item.method) + '</span><span class="path">' +
                escapeHtml(item.path) + '</span></button>').join('') + '</section>';
    }).join('');
}

operationList.addEventListener('click', event => {
    const button = event.target.closest('[data-operation]');
    if (!button) return;
    selectOperation(button.dataset.operation);
    renderOperations();
    status.textContent = 'Ready';
});
search.addEventListener('input', renderOperations);

for (const button of document.querySelectorAll('[data-select-operation]')) {
    button.addEventListener('click', () => {
        selectOperation(button.dataset.selectOperation);
        renderOperations();
        status.textContent = 'Example loaded. Review the JSON, then run the simulation.';
        document.getElementById('request-playground').scrollIntoView({ behavior: 'smooth', block: 'start' });
        input.focus({ preventScroll: true });
    });
}

document.getElementById('run-operation').addEventListener('click', async event => {
    let requestInput;
    try {
        requestInput = JSON.parse(input.value || '{}');
        if (!requestInput || Array.isArray(requestInput) || typeof requestInput !== 'object') {
            throw new Error('Request data must be a JSON object.');
        }
    } catch (error) {
        status.textContent = error.message || 'Enter valid JSON.';
        return;
    }

    const button = event.currentTarget;
    button.disabled = true;
    status.textContent = 'Running isolated simulation…';
    try {
        const response = await fetch('/demo/api/execute', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
                operationId: selectedId,
                input: requestInput,
                state: currentState(),
            }),
        });
        const result = await response.json();
        if (result.state) {
            sessionStorage.setItem(storageKey, JSON.stringify(result.state));
            updateSessionLabel(result.state);
        }
        status.textContent = 'Simulated HTTP ' + result.status + ' · no production write';
        output.textContent = JSON.stringify({
            request: result.request,
            simulatedStatus: result.status,
            response: result.body,
        }, null, 2);
    } catch {
        status.textContent = 'Could not reach the demo simulator. Try again.';
    } finally {
        button.disabled = false;
    }
});

document.getElementById('reset-sandbox').addEventListener('click', async event => {
    const button = event.currentTarget;
    button.disabled = true;
    status.textContent = 'Resetting this browser sandbox…';
    try {
        const response = await fetch('/demo/api/reset', { method: 'POST' });
        const result = await response.json();
        sessionStorage.setItem(storageKey, JSON.stringify(result.state));
        updateSessionLabel(result.state);
        status.textContent = 'Sandbox reset to fictional seed data.';
        output.textContent = 'The demo accounts, listings, saved apartments, images, and messages are restored.';
    } catch {
        status.textContent = 'Could not reset the sandbox. Try again.';
    } finally {
        button.disabled = false;
    }
});

renderOperations();
selectOperation(selectedId);
updateSessionLabel(currentState());
initializeSandbox();
