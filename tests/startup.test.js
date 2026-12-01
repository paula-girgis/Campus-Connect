import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { test } from 'node:test';
import supertest from 'supertest';
import { createApp } from '../src/app.js';

test('health reports 503 while MongoDB is disconnected', async () => {
    await supertest(createApp()).get('/health').expect(503, {
        status: 'unavailable',
        database: 'disconnected'
    });
});

test('startup exits with code 1 when MongoDB is unavailable', () => {
    const result = spawnSync(process.execPath, ['index.js'], {
        env: {
            ...process.env,
            CONNECTION_URL: 'mongodb://127.0.0.1:1/campus_startup_test',
            TOKEN_KEY: 'campus-connect-generated-fake-startup-key',
            PORT: '3000'
        },
        encoding: 'utf8',
        timeout: 20_000
    });
    assert.ifError(result.error);
    assert.equal(result.status, 1);
    assert.match(result.stderr, /"event":"startup_failed"/);
    assert.doesNotMatch(result.stderr, /mongodb:\/\//);
});
