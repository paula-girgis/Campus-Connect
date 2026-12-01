import assert from 'node:assert/strict';
import { test } from 'node:test';
import { Apartment } from '../DB/models/apartment.model.js';
import { SavedApartment } from '../DB/models/SavedApartment.model.js';
import { Message } from '../DB/models/message.model.js';
import { loginFixture, testApi } from './support.js';

const api = testApi();

test('health reports a connected MongoDB database', async () => {
    await api().get('/health').expect(200, { status: 'ok', database: 'connected' });
});

test('CORS permits the configured frontend origin and legacy token header', async () => {
    await api().options('/message/send')
        .set('Origin', 'http://localhost:5173')
        .set('Access-Control-Request-Method', 'POST')
        .set('Access-Control-Request-Headers', 'token')
        .expect('Access-Control-Allow-Origin', 'http://localhost:5173')
        .expect('Access-Control-Allow-Headers', /\btoken\b/i)
        .expect(204);
});

test('CORS rejects an unconfigured browser origin', async () => {
    const response = await api().get('/health').set('Origin', 'https://other.example.com').expect(403);
    assert.equal(response.headers['access-control-allow-origin'], undefined);
    assert.equal(response.body.success, false);
});

test('malformed JSON uses the standard error response', async () => {
    await api().post('/message/send').type('json').send('{')
        .expect(400, { success: false, message: 'Invalid JSON format' });
});

test('saved search returns only the owner’s saved listings and matches the city literally', async () => {
    const owner = await loginFixture('renter');
    const other = await loginFixture('renter');
    const fields = { address: 'Demo Street', noOfRooms: 2, area: 80, price: 200, country: 'EG' };
    const [own, another, nearMatch] = await Apartment.create([
        { ...fields, city: 'Cairo.East', user_id: owner.user._id },
        { ...fields, city: 'Cairo.East', user_id: other.user._id },
        { ...fields, city: 'Cairo East', user_id: owner.user._id }
    ]);
    await SavedApartment.create([
        { user: owner.user._id, apartment: own._id },
        { user: other.user._id, apartment: another._id },
        { user: owner.user._id, apartment: nearMatch._id }
    ]);
    const result = await api().get('/saved/SearchSavedApartmentByCity').query({ city: 'cairo.east' })
        .set('Authorization', owner.authorization).expect(200);
    assert.deepEqual(result.body.savedApartments.map(row => row.apartment._id), [own.id]);
});

test('saved toggle validates the listing ID before a database query', async () => {
    const owner = await loginFixture();
    await api().post('/saved/toggle/invalid-id').set('Authorization', owner.authorization).expect(400);
});

test('message sender comes from the token and empty messages are rejected', async () => {
    const sender = await loginFixture();
    const receiver = await loginFixture();
    const supplied = await loginFixture();
    await api().post('/message/send').set('Authorization', sender.authorization)
        .send({ receiverEmail: receiver.user.email, content: '   ' }).expect(400);
    const response = await api().post('/message/send').set('Authorization', sender.authorization)
        .send({ senderEmail: supplied.user.email, receiverEmail: receiver.user.email, content: 'Hello' })
        .expect(201);
    assert.equal(response.body.sender, sender.user._id.toString());
});

test('only chat participants can read and only the receiver marks incoming messages read', async () => {
    const sender = await loginFixture();
    const receiver = await loginFixture();
    const outsider = await loginFixture();
    const message = await Message.create({ sender: sender.user._id, receiver: receiver.user._id, content: 'Hello' });
    const chat = `/message/chat/${sender.user._id}/${receiver.user._id}`;
    await api().get(chat).set('Authorization', outsider.authorization).expect(403);
    await api().get(`/message/messages/${sender.user._id}`).set('Authorization', outsider.authorization).expect(403);
    const sent = await api().get(chat).set('Authorization', sender.authorization).expect(200);
    assert.equal(sent.body[0].status, 'unread');
    const received = await api().get(chat).set('Authorization', receiver.authorization).expect(200);
    assert.equal(received.body[0].status, 'read');
    assert.equal((await Message.findById(message._id)).read, true);
});
