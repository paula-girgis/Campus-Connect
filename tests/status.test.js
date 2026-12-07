import { test } from 'node:test';
import request from 'supertest';
import { createApp } from '../src/app.js';

test('public entry point describes Campus Connect and links to readiness', async () => {
    await request(createApp()).get('/').expect(200, { service: 'Campus Connect API', health: '/health' });
});
