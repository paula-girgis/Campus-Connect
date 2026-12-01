import assert from 'node:assert/strict';
import { test } from 'node:test';
import bcryptjs from 'bcryptjs';
import jwt from 'jsonwebtoken';
import nodemailer from 'nodemailer';
import { Token } from '../DB/models/token.model.js';
import { User } from '../DB/models/user.model.js';
import { sendEmail } from '../src/utils/sendEmails.js';
import { testApi } from './support.js';

const api = testApi();
process.env.RESEND_API_KEY = '';
process.env.EMAIL = 'test-mailer@example.com';
process.env.EMAILPASSWORD = 'test-email-password';
const originalPassword = 'Original1!';
const newPassword = 'Updated1!';
const registration = {
    FirstName: 'Test',
    LastName: 'Student',
    email: 'registration@example.com',
    password: originalPassword,
    role: 'user'
};

test('registration accepts supported roles, protects the existing role, and delivers through Gmail', async (t) => {
    const messages = [];
    t.mock.method(nodemailer, 'createTransport', (options) => {
        assert.equal(options.service, 'gmail');
        assert.equal(options.auth.user, process.env.EMAIL);
        assert.equal(options.auth.pass, process.env.EMAILPASSWORD);
        assert.equal(options.host, undefined);
        return {
            async sendMail(message) {
                messages.push(message);
                return { accepted: [message.to] };
            }
        };
    });

    await api().post('/auth/register').send({ ...registration, role: 'staff' }).expect(400);
    await api().post('/auth/register').send(registration).expect(200);
    await api().post('/auth/register')
        .send({ ...registration, email: registration.email.toUpperCase(), role: 'renter' })
        .expect(409);
    await api().post('/auth/register')
        .send({ ...registration, email: 'renter-registration@example.com', role: 'renter' })
        .expect(200);

    assert.equal((await User.findOne({ email: registration.email })).role, 'user');
    assert.equal((await User.findOne({ email: 'renter-registration@example.com' })).role, 'renter');
    assert.equal(messages.length, 2);
    const activationPath = messages[0].html.match(/\/auth\/confirmEmail\/[a-f0-9]{48}(?=")/)?.[0];
    assert.ok(activationPath);
    await api().get(activationPath).expect(200);
    await api().get(activationPath).expect(400);
});

test('after a mail failure, the same email can register again', async (t) => {
    let mailAvailable = false;
    t.mock.method(nodemailer, 'createTransport', () => ({
        async sendMail(message) {
            if (!mailAvailable) throw new Error('Mail temporarily unavailable');
            return { accepted: [message.to] };
        }
    }));
    const applicant = { ...registration, email: 'retry-registration@example.com' };
    await api().post('/auth/register').send(applicant).expect(503);
    assert.equal(await User.countDocuments({ email: applicant.email }), 0);
    mailAvailable = true;
    await api().post('/auth/register').send(applicant).expect(200);
    assert.equal(await User.countDocuments({ email: applicant.email }), 1);
});

test('authentication reports 401 and an authenticated user without the required role receives 403', async () => {
    const email = 'signin@example.com';
    await User.create({
        FirstName: 'Test',
        LastName: 'Student',
        email,
        password: await bcryptjs.hash(originalPassword, 4),
        role: 'user',
        isConfirmed: true
    });

    await api().get('/saved/all').expect(401);
    await api().get('/saved/all').set('Authorization', 'Bearer invalid').expect(401);
    await api().get('/saved/all').set('token', 'invalid').expect(401);
    await api().post('/auth/login').send({ email: 'missing@example.com', password: originalPassword }).expect(401);
    await api().post('/auth/login').send({ email, password: 'Incorrect1!' }).expect(401);
    const login = await api().post('/auth/login').send({ email, password: originalPassword }).expect(200);
    await api().post('/api/apartments/addApartment').set('Authorization', 'Bearer ' + login.body.token).expect(403);
});

test('a legacy session works before reset, and reset revokes all old sessions atomically', async (t) => {
    const email = 'legacy@example.com';
    const { insertedId: userId } = await User.collection.insertOne({
        FirstName: 'Legacy',
        LastName: 'Student',
        email,
        password: await bcryptjs.hash(originalPassword, 4),
        role: 'user',
        isConfirmed: true
    });
    const legacyToken = jwt.sign({ id: userId }, process.env.TOKEN_KEY, { expiresIn: '3d' });
    await Token.create({ token: legacyToken, user: userId });
    await api().get('/saved/all').set('token', 'Bearer' + legacyToken).expect(200);

    const priorLogin = await api().post('/auth/login').send({ email, password: originalPassword }).expect(200);
    const messages = [];
    t.mock.method(nodemailer, 'createTransport', () => ({
        async sendMail(message) {
            messages.push(message);
            return { accepted: [message.to] };
        }
    }));
    await api().patch('/auth/forgetCode').send({ email }).expect(200);
    assert.equal(messages.length, 1);
    const code = messages[0].html.match(/href="(\d{5})"/)?.[1];
    assert.ok(code);
    const resetRequest = { email, forgetCode: code, password: newPassword, confirmPassword: newPassword };
    const resets = await Promise.all([
        api().patch('/auth/resetPassword').send(resetRequest),
        api().patch('/auth/resetPassword').send(resetRequest)
    ]);
    assert.deepEqual(resets.map(({ status }) => status).sort(), [200, 400]);

    await api().get('/saved/all').set('Authorization', 'Bearer ' + legacyToken).expect(401);
    await api().get('/saved/all').set('Authorization', 'Bearer ' + priorLogin.body.token).expect(401);
    await api().post('/auth/login').send({ email, password: originalPassword }).expect(401);
    const nextLogin = await api().post('/auth/login').send({ email, password: newPassword }).expect(200);
    await api().get('/saved/all').set('Authorization', 'Bearer ' + nextLogin.body.token).expect(200);
    const storedUser = await User.findById(userId);
    assert.equal(storedUser.toObject().password, undefined);
    assert.equal(storedUser.toObject().forgetCode, undefined);
    assert.equal(storedUser.toObject().activationCode, undefined);
});

test('repeated login and forgot-password requests are rate limited separately', async () => {
    const credentials = { email: 'missing@example.com', password: 'Incorrect1!' };
    let login = await api().post('/auth/login').send(credentials).expect(401);
    for (let attempt = 0; attempt < 10 && login.status !== 429; attempt += 1) {
        login = await api().post('/auth/login').send(credentials);
    }
    assert.equal(login.status, 429);

    let reset = await api().patch('/auth/forgetCode').send({ email: credentials.email }).expect(200);
    for (let attempt = 0; attempt < 5 && reset.status !== 429; attempt += 1) {
        reset = await api().patch('/auth/forgetCode').send({ email: credentials.email });
    }
    assert.equal(reset.status, 429);
});

test('configured Resend transport uses HTTPS and reports provider errors safely', async (t) => {
    const previousKey = process.env.RESEND_API_KEY;
    const previousFrom = process.env.EMAIL_FROM;
    process.env.RESEND_API_KEY = 'test-resend-key';
    process.env.EMAIL_FROM = 'Campus Connect <campus@example.com>';
    t.after(() => {
        if (previousKey === undefined) delete process.env.RESEND_API_KEY;
        else process.env.RESEND_API_KEY = previousKey;
        if (previousFrom === undefined) delete process.env.EMAIL_FROM;
        else process.env.EMAIL_FROM = previousFrom;
    });

    const message = { to: 'student@example.com', subject: 'Account activation', html: '<p>Activate your account</p>' };
    const send = t.mock.method(globalThis, 'fetch', async () => new Response('{}', { status: 200 }));
    assert.equal(await sendEmail(message), true);
    const [url, options] = send.mock.calls[0].arguments;
    assert.equal(url, 'https://api.resend.com/emails');
    assert.equal(options.method, 'POST');
    assert.equal(options.headers.Authorization, 'Bearer test-resend-key');
    assert.ok(options.signal instanceof AbortSignal);
    assert.deepEqual(JSON.parse(options.body), { from: process.env.EMAIL_FROM, ...message });

    send.mock.mockImplementation(async () => new Response('provider error', { status: 500 }));
    await assert.rejects(() => sendEmail(message), { message: 'Unable to send email', cause: 503 });
    send.mock.mockImplementation(async () => { throw new Error('provider connection error'); });
    await assert.rejects(() => sendEmail(message), { message: 'Unable to send email', cause: 503 });
});
