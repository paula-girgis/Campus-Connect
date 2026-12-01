import assert from 'node:assert/strict';
import { test } from 'node:test';
import { uploadApartmentImage } from '../src/utils/cloudnairy.js';

test('uploads a signed multipart image and returns the stored media identifiers', async (t) => {
    process.env.CLOUD_NAME = 'campus-test';
    process.env.API_KEY = 'test-key';
    process.env.API_SECRET = 'fake-local-only-secret';
    const fetchMock = t.mock.method(globalThis, 'fetch', async (_url, { body }) => {
        assert.ok(body instanceof FormData);
        assert.equal(body.get('api_key'), 'test-key');
        assert.equal(body.get('folder'), 'apartments');
        assert.match(body.get('timestamp'), /^\d+$/);
        assert.match(body.get('signature'), /^[a-f0-9]{40,64}$/);
        assert.equal(body.has('api_secret'), false);
        assert.deepEqual(Buffer.from(await body.get('file').arrayBuffer()), Buffer.from([1, 2, 3]));
        return Response.json({
            secure_url: 'https://res.cloudinary.com/campus-test/image/upload/apartments/example',
            public_id: 'apartments/example'
        });
    });
    const image = await uploadApartmentImage(Buffer.from([1, 2, 3]));
    assert.equal(fetchMock.mock.calls[0].arguments[0], 'https://api.cloudinary.com/v1_1/campus-test/image/upload');
    assert.deepEqual(image, {
        url: 'https://res.cloudinary.com/campus-test/image/upload/apartments/example',
        cloudinaryPublicId: 'apartments/example'
    });
});
