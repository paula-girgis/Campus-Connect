import assert from 'node:assert/strict';
import { test } from 'node:test';
import request from 'supertest';
import { createApp } from '../src/app.js';
import { createDemoSandboxState, DEMO_API_CATALOG, executeDemoApi } from '../src/demoApiSandbox.js';

const api = request(createApp());

test('the public sandbox lists all 22 project API operations and serves the playground client', async () => {
    const page = await api.get('/demo/api').expect(200);
    assert.match(page.text, /Explore all 22 Campus Connect API operations/);
    assert.match(page.text, /Try an example flow/);
    assert.match(page.text, /data-select-operation="auth\.login"/);
    assert.match(page.text, /Register, activate, or reset a demo account/);
    assert.match(page.text, /to save demo-apartment-2/);

    const catalog = await api.get('/demo/api/catalog').expect(200);
    assert.equal(catalog.body.operations.length, 22);
    assert.equal(new Set(catalog.body.operations.map(operation => operation.id)).size, 22);
    assert.equal(catalog.body.operations.find(operation => operation.id === 'saved.toggle').exampleInput.apartmentId, 'demo-apartment-2');

    const client = await api.get('/demo/api/playground.js').expect(200);
    assert.match(client.text, /demo\/api\/execute/);

    const reset = await api.post('/demo/api/reset').send({}).expect(200);
    assert.equal(reset.body.state.currentUserId, 'demo-student');
    assert.deepEqual(reset.body.state.users.map(user => user.role), ['user', 'renter']);
});

test('every catalog operation has an HTTP simulator response and never falls through to the real API', async () => {
    const seed = createDemoSandboxState();
    for (const operation of DEMO_API_CATALOG) {
        const outcome = executeDemoApi(operation.id, operation.exampleInput, seed);
        assert.equal(outcome.request.method, operation.method, operation.id);
        assert.ok(outcome.request.path.startsWith('/'), operation.id);
        assert.notEqual(outcome.status, 501, operation.id);
        assert.ok(outcome.state && Array.isArray(outcome.state.apartments), operation.id);

        const httpOutcome = await api.post('/demo/api/execute').send({
            operationId: operation.id,
            input: operation.exampleInput,
            state: seed,
        }).expect(200);
        assert.equal(httpOutcome.body.status, outcome.status, operation.id);
        assert.equal(httpOutcome.body.request.method, operation.method, operation.id);
    }
});

test('seeded demo accounts cannot gain admin access or edit listings as a student', () => {
    const forgedState = createDemoSandboxState({
        users: [{ id: 'demo-student', email: 'student@demo.local', role: 'admin', isConfirmed: true }],
        currentUserId: 'demo-student',
    });
    assert.equal(forgedState.users.find(user => user.id === 'demo-student').role, 'user');

    const add = executeDemoApi(
        'apartments.add',
        DEMO_API_CATALOG.find(item => item.id === 'apartments.add').exampleInput,
        forgedState,
    );
    assert.equal(add.status, 403);
    assert.equal(add.state.apartments.length, 2);
});

test('renter demo can add, update, upload a placeholder, and delete only sandbox listings', () => {
    let state = createDemoSandboxState();
    const call = (id, input) => {
        const outcome = executeDemoApi(id, input, state);
        state = outcome.state;
        return outcome;
    };

    const login = call('auth.login', { email: 'renter@demo.local', password: 'DemoOnly123!' });
    assert.equal(login.status, 200);
    assert.equal(state.currentUserId, 'demo-renter');

    const added = call('apartments.add', {
        address: '24 Demo Street', noOfRooms: 2, area: 80, price: 6500,
        city: 'Cairo', country: 'Egypt', location: 'Cairo', fileName: 'apartment.jpg',
    });
    assert.equal(added.status, 201);
    const apartmentId = added.body.apartment._id;

    const updated = call('apartments.update', { id: apartmentId, price: 7000 });
    assert.equal(updated.status, 200);
    assert.equal(updated.body.price, 7000);

    const uploaded = call('images.upload', { apartment_id: apartmentId, fileName: 'balcony.jpg' });
    assert.equal(uploaded.status, 201);
    assert.match(uploaded.body.message, /No file was sent to Cloudinary/);
    const imageId = uploaded.body.image._id;

    assert.equal(call('images.get', { id: imageId }).status, 200);
    assert.equal(call('images.delete', { id: imageId }).status, 200);
    assert.equal(call('apartments.delete', { id: apartmentId }).status, 200);
    assert.equal(state.apartments.some(item => item._id === apartmentId), false);

    const freshState = createDemoSandboxState();
    assert.equal(freshState.apartments.length, 2);
    assert.equal(freshState.apartments.some(item => item._id === apartmentId), false);
});

test('registration, activation, login, reset, saved homes, and messages stay in synthetic state', () => {
    let state = createDemoSandboxState();
    const call = (id, input) => {
        const outcome = executeDemoApi(id, input, state);
        state = outcome.state;
        return outcome;
    };

    const registration = call('auth.register', {
        FirstName: 'New', LastName: 'Student', email: 'new-student@demo.local',
        password: 'DemoOnly123!', role: 'user',
    });
    assert.equal(registration.status, 200);
    assert.match(registration.body.message, /No account or email was created/);

    const activationCode = registration.body.activationCode;
    assert.equal(call('auth.confirm', { activationCode }).status, 200);
    assert.equal(call('auth.login', { email: 'new-student@demo.local', password: 'DemoOnly123!' }).status, 200);

    const reset = call('auth.forgot', { email: 'new-student@demo.local' });
    assert.equal(reset.body.demoCode, '12345');
    assert.equal(call('auth.reset', {
        email: 'new-student@demo.local', forgetCode: '12345',
        password: 'UpdatedDemo123!', confirmPassword: 'UpdatedDemo123!',
    }).status, 200);

    const saved = call('saved.toggle', DEMO_API_CATALOG.find(operation => operation.id === 'saved.toggle').exampleInput);
    assert.equal(saved.status, 201);
    assert.equal(saved.body.saved, true);
    assert.equal(call('saved.list', {}).body.count, 2);

    const sent = call('messages.send', { receiverEmail: 'renter@demo.local', content: 'Is the room available?' });
    assert.equal(sent.status, 201);
    const chat = call('messages.chat', { user1: 'demo-user-3', user2: 'demo-renter' });
    assert.equal(chat.status, 200);
    assert.ok(chat.body.some(message => message.content === 'Is the room available?'));
    assert.equal(call('messages.overview', { id: 'demo-user-3' }).status, 200);

    const untouched = createDemoSandboxState();
    assert.equal(untouched.users.length, 2);
    assert.equal(untouched.messages.length, 1);
    assert.deepEqual(untouched.savedApartmentIds, ['demo-apartment-1']);
});
