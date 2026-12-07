import assert from 'node:assert/strict';
import { test } from 'node:test';
import mongoose from 'mongoose';
import { MongoMemoryServer } from 'mongodb-memory-server';
import request from 'supertest';

test('the Vercel entry point connects MongoDB before serving concurrent API requests', async t => {
    const { default: app } = await import('../app.js');
    const mongo = await MongoMemoryServer.create();
    t.after(async () => {
        await mongoose.disconnect();
        await mongo.stop();
    });

    const log = t.mock.method(console, 'error', () => {});
    process.env.TOKEN_KEY = 'fixture-token-key-for-vercel-bootstrap-test';
    delete process.env.CONNECTION_URL;
    const unavailable = await request(app).get('/health').expect(503);
    assert.deepEqual(unavailable.body, { status: 'unavailable', database: 'disconnected' });
    assert.deepEqual(JSON.parse(log.mock.calls[0].arguments[0]), {
        event: 'startup_failed', stage: 'database_configuration', reason: 'missing_connection_string',
    });

    process.env.CONNECTION_URL = mongo.getUri();
    const [health, root] = await Promise.all([
        request(app).get('/health').expect(200),
        request(app).get('/').expect(200),
    ]);
    assert.deepEqual(health.body, { status: 'ok', database: 'connected' });
    assert.equal(root.body.service, 'Campus Connect API');

    await mongoose.disconnect();
    delete process.env.CONNECTION_URL;
    await request(app).post('/demo/api/reset').send({}).expect(200);
    const isolatedDemo = await request(app).post('/demo/api/execute').send({ operationId: 'apartments.list' }).expect(200);
    assert.equal(isolatedDemo.body.status, 200);
    assert.equal(isolatedDemo.body.body.length, 2);
});
