import { before, after } from 'node:test';
import { MongoMemoryServer } from 'mongodb-memory-server';
import mongoose from 'mongoose';
import supertest from 'supertest';
import jwt from 'jsonwebtoken';
import { randomUUID } from 'node:crypto';
import { User } from '../DB/models/user.model.js';
import { Token } from '../DB/models/token.model.js';

process.env.NODE_ENV = 'test';
process.env.TOKEN_KEY = 'campus-connect-generated-fake-test-key';
process.env.BEARER_KEY = 'Bearer';
process.env.SALT_ROUND = '4';
process.env.CORS_ORIGINS = 'http://localhost:5173';

export function testApi() {
    let mongo;
    let request;
    before(async () => {
        const dbName = `campus_test_${randomUUID().replaceAll('-', '')}`;
        const externalMongo = process.env.CAMPUS_TEST_MONGO_URI;
        if (!externalMongo) mongo = await MongoMemoryServer.create();
        await mongoose.connect(externalMongo || mongo.getUri(), { dbName });
        const { createApp } = await import('../src/app.js');
        request = supertest(createApp());
    });
    after(async () => {
        try {
            if (mongoose.connection.readyState === 1) await mongoose.connection.dropDatabase();
        } finally {
            await mongoose.disconnect();
            await mongo?.stop();
        }
    });
    return () => request;
}

export async function loginFixture(role = 'user') {
    const data = {
        FirstName: 'Fixture',
        LastName: 'Account',
        email: `${randomUUID()}@example.com`,
        role,
        isConfirmed: true,
        tokenVersion: 0
    };
    const { insertedId } = await User.collection.insertOne(data);
    const user = { ...data, _id: insertedId };
    const token = jwt.sign({ id: insertedId.toString(), tokenVersion: 0 }, process.env.TOKEN_KEY);
    await Token.create({ token, user: insertedId, isValid: true });
    return { user, authorization: `Bearer ${token}` };
}
