import assert from 'node:assert/strict';
import { test } from 'node:test';
import { sendEmail } from '../src/utils/sendEmails.js';
import { testApi } from './support.js';

const api = testApi();

const variables = {
    EMAIL: 'sender@example.test',
    GMAIL_CLIENT_ID: 'test-client',
    GMAIL_CLIENT_SECRET: 'test-secret',
    GMAIL_REFRESH_TOKEN: 'test-refresh',
    RESEND_API_KEY: 'still-configured',
    EMAIL_FROM: 'sender@example.test',
    CLOUD_NAME: 'campus-fixture',
    API_KEY: 'fixture-upload-key',
    API_SECRET: 'fixture-upload-secret'
};

function configure(t, overrides = {}) {
    const settings = { ...variables, ...overrides };
    const previous = Object.fromEntries(Object.keys(settings).map(key => [key, process.env[key]]));
    for (const [key, value] of Object.entries(settings)) {
        if (value === undefined) delete process.env[key];
        else process.env[key] = value;
    }
    t.after(() => {
        for (const [key, value] of Object.entries(previous)) {
            if (value === undefined) delete process.env[key];
            else process.env[key] = value;
        }
    });
}

test('configured Gmail sends a MIME message over HTTPS before any Resend request', async t => {
    configure(t);
    const fetch = t.mock.method(globalThis, 'fetch', async url => new Response(
        JSON.stringify(url.includes('/token') ? { access_token: 'test-access' } : { id: 'message-id' }),
        { status: 200, headers: { 'content-type': 'application/json' } }
    ));
    await sendEmail({ to: 'reader@example.test', subject: 'Confirm your account', html: '<p>Confirm</p>' });
    assert.equal(fetch.mock.callCount(), 2);
    const [tokenUrl, token] = fetch.mock.calls[0].arguments;
    assert.equal(tokenUrl, 'https://oauth2.googleapis.com/token');
    assert.equal(token.body.get('grant_type'), 'refresh_token');
    assert.equal(token.body.get('refresh_token'), 'test-refresh');
    const [sendUrl, send] = fetch.mock.calls[1].arguments;
    assert.equal(sendUrl, 'https://gmail.googleapis.com/gmail/v1/users/me/messages/send');
    assert.equal(send.headers.Authorization, 'Bearer test-access');
    const mime = Buffer.from(JSON.parse(send.body).raw, 'base64url').toString();
    assert.match(mime, /To: reader@example\.test/);
    assert.match(mime, /Subject: Confirm your account/);
    assert.match(mime, /<p>Confirm<\/p>/);
});

test('Gmail token failures return 503 without invoking the send endpoint or logging provider content', async t => {
    configure(t);
    const warning = t.mock.method(console, 'warn', () => {});
    const fetch = t.mock.method(globalThis, 'fetch', async () =>
        new Response('Sensitive provider details', { status: 400 })
    );
    await assert.rejects(sendEmail({ to: 'reader@example.test', subject: 'test', html: '<p>test</p>' }),
        error => error.cause === 503);
    assert.equal(fetch.mock.callCount(), 1);
    assert.equal(fetch.mock.calls[0].arguments[0], 'https://oauth2.googleapis.com/token');
    assert.ok(!JSON.stringify(warning.mock.calls.map(call => call.arguments)).includes('Sensitive provider details'));
});

test('a new renter activates the account, signs in, and publishes an image-backed listing', async t => {
    configure(t, {
        NODE_ENV: 'production',
        PUBLIC_BASE_URL: undefined,
        RENDER_EXTERNAL_URL: undefined,
        VERCEL_ENV: 'preview',
        VERCEL_PROJECT_PRODUCTION_URL: 'campus-production.example.test',
        VERCEL_URL: 'campus-preview.example.test',
    });
    let activation;
    t.mock.method(globalThis, 'fetch', async (url, options) => {
        if (url === 'https://oauth2.googleapis.com/token') {
            return Response.json({ access_token: 'fixture-access' });
        }
        if (url === 'https://gmail.googleapis.com/gmail/v1/users/me/messages/send') {
            const mime = Buffer.from(JSON.parse(options.body).raw, 'base64url').toString()
                .replace(/=\r?\n/g, '');
            activation = mime.match(/https:\/\/[^/\s]+\/auth\/confirmEmail\/[a-f0-9]{48}/)?.[0];
            return Response.json({ id: 'fixture-message' });
        }
        assert.equal(url, 'https://api.cloudinary.com/v1_1/campus-fixture/image/upload');
        assert.equal(options.body.get('file').type, 'image/png');
        assert.ok(options.body.get('signature'));
        return Response.json({
            public_id: 'apartments/campus-fixture',
            secure_url: 'https://res.cloudinary.com/campus-fixture/image/upload/apartments/campus-fixture.png'
        });
    });

    const credentials = { email: 'campus-renter@example.com', password: 'Example1!' };
    await api().post('/auth/register').send({
        ...credentials, FirstName: 'Demo', LastName: 'Renter', role: 'renter'
    }).expect(200);
    assert.ok(activation);
    const activationUrl = new URL(activation);
    assert.equal(activationUrl.origin, 'https://campus-preview.example.test');
    await api().post('/auth/login').send(credentials).expect(403);
    await api().get(activationUrl.pathname).expect(200);
    const login = await api().post('/auth/login').send(credentials).expect(200);
    const png = Buffer.from(
        'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAIAAACQd1PeAAAADElEQVR4nGP4b84AAANvATfJeE0bAAAAAElFTkSuQmCC', 'base64'
    );
    const listing = await api().post('/api/apartments/addApartment')
        .set('Authorization', 'Bearer ' + login.body.token)
        .field('address', '24 Demo Street').field('city', 'Cairo').field('country', 'Egypt')
        .field('noOfRooms', '2').field('area', '80').field('price', '6500')
        .attach('image', png, { filename: 'listing.png', contentType: 'image/png' })
        .expect(201);
    assert.equal(listing.body.apartment.address, '24 Demo Street');
    assert.match(JSON.stringify(listing.body.image), /res\.cloudinary\.com\/campus-fixture/);
});
