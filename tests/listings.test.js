import assert from "node:assert/strict";
import { test } from "node:test";
import { Writable } from "node:stream";
import { Apartment } from "../DB/models/apartment.model.js";
import { Image } from "../DB/models/image.model.js";
import cloudinary from "../src/utils/cloudnairy.js";
import { loginFixture, testApi } from "./support.js";

const api = testApi();
const apartments = "/api/apartments";
const validPng = Buffer.from(
    "iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAIAAACQd1PeAAAADElEQVR4nGP4b84AAANvATfJeE0bAAAAAElFTkSuQmCC",
    "base64"
);
const listing = {
    address: "10 Cedar Street",
    noOfRooms: 2,
    area: 85,
    price: 500,
    city: "St. Mary's",
    country: "Egypt",
    location: "10 Cedar Street",
};

function createListing(authorization, fields = listing, file = validPng) {
    const request = api().post(`${apartments}/addApartment`).set("token", authorization);
    for (const [key, value] of Object.entries(fields)) request.field(key, String(value));
    return request.attach("image", file, { filename: "listing.png", contentType: "image/png" });
}

function mockCloudinary(t, destroyImage = async () => ({ result: "ok" })) {
    let uploads = 0;
    const upload = t.mock.method(cloudinary.uploader, "upload_stream", (_options, callback) => {
        const publicId = `apartments/listing-test-${++uploads}`;
        return new Writable({
            write(_chunk, _encoding, complete) { complete(); },
            final(complete) {
                callback(null, {
                    public_id: publicId,
                    secure_url: `https://res.cloudinary.com/testing/image/upload/${publicId}.png`,
                });
                complete();
            },
        });
    });
    const destroy = t.mock.method(cloudinary.uploader, "destroy", destroyImage);
    return { upload, destroy };
}

test("listing owners can edit their own listing and image and authenticated users can read it", async (t) => {
    const { upload, destroy } = mockCloudinary(t);
    const owner = await loginFixture("renter");
    const reader = await loginFixture("renter");
    const created = await createListing(owner.authorization, { ...listing, user_id: reader.user._id.toString() })
        .expect(201);
    const { apartment, image } = created.body;
    assert.equal(apartment.user_id, owner.user._id.toString());
    assert.equal(apartment.ownershipVerified, undefined);
    assert.equal(image.cloudinaryPublicId, undefined);
    assert.equal(upload.mock.callCount(), 1);

    await api().get(`/image/${image._id}`).expect(401);
    await api().delete(`/image/${image._id}`).expect(401);
    await api().get(`/image/${image._id}`).set("token", reader.authorization).expect(200);
    await api().delete(`/image/${image._id}`).set("token", reader.authorization).expect(403);
    assert.equal(destroy.mock.callCount(), 0);

    await api().put(`${apartments}/updateApartment/${apartment._id}`)
        .set("token", reader.authorization).send({ price: 550 }).expect(403);
    await api().delete(`${apartments}/deleteApartment/${apartment._id}`)
        .set("token", reader.authorization).expect(403);
    await api().put(`${apartments}/updateApartment/${apartment._id}`)
        .set("token", owner.authorization).send({ user_id: reader.user._id.toString() }).expect(400);

    const updated = await api().put(`${apartments}/updateApartment/${apartment._id}`)
        .set("token", owner.authorization).send({ price: 550, location: "New home" }).expect(200);
    assert.equal(updated.body.price, 550);
    assert.match(updated.body.mapsLink, /destination=New%20home$/);

    await api().delete(`/image/${image._id}`).set("token", owner.authorization).expect(200);
    assert.equal(destroy.mock.calls[0].arguments[0], "apartments/listing-test-1");
    await api().delete(`${apartments}/deleteApartment/${apartment._id}`)
        .set("token", owner.authorization).expect(200);
});

test("listing search treats a city's punctuation literally", async () => {
    const owner = await loginFixture("renter");
    await Apartment.create([
        { ...listing, user_id: owner.user._id },
        { ...listing, city: "Stx Mary's", user_id: owner.user._id },
    ]);
    const response = await api().get(`${apartments}/SearchByCity`)
        .set("token", owner.authorization).query({ city: "st." }).expect(200);
    assert.deepEqual(response.body.apartments.map(({ city }) => city), [listing.city]);
});

test("upload routes check request data, image bytes, limits, and listing ownership before calling Cloudinary", async (t) => {
    const { upload } = mockCloudinary(t);
    const owner = await loginFixture("renter");
    const otherRenter = await loginFixture("renter");
    const { noOfRooms: _noOfRooms, ...incompleteListing } = listing;
    await createListing(owner.authorization, incompleteListing).expect(400);
    await createListing(owner.authorization, listing, Buffer.from("not an image")).expect(400);
    await createListing(owner.authorization, listing, Buffer.alloc(5 * 1024 * 1024 + 1)).expect(413);
    assert.equal(upload.mock.callCount(), 0);

    const created = await createListing(owner.authorization).expect(201);
    const apartmentId = created.body.apartment._id;
    const uploadToListing = (authorization) => api().post("/image/upload")
        .set("token", authorization)
        .field("apartment_id", apartmentId)
        .attach("image", validPng, { filename: "listing.png", contentType: "image/png" });
    await uploadToListing(otherRenter.authorization).expect(403);
    assert.equal(upload.mock.callCount(), 1);
    const uploaded = await uploadToListing(owner.authorization).expect(201);
    assert.equal(uploaded.body.image.apartment_id, apartmentId);
    assert.equal(upload.mock.callCount(), 2);
});

test("legacy listings and images remain readable and require verified ownership for mutation", async (t) => {
    const { destroy } = mockCloudinary(t);
    const account = await loginFixture("renter");
    const apartment = await Apartment.create({ ...listing, user_id: account.user._id });
    const image = await Image.create({ apartment_id: apartment._id, url: "https://example.com/listing.png" });
    await api().get(`${apartments}/getApartmentById/${apartment.id}`).set("token", account.authorization).expect(200);
    await api().get(`/image/${image.id}`).set("token", account.authorization).expect(200);
    await api().put(`${apartments}/updateApartment/${apartment.id}`)
        .set("token", account.authorization).send({ price: 550 }).expect(403);
    await api().delete(`/image/${image.id}`).set("token", account.authorization).expect(403);
    assert.equal(destroy.mock.callCount(), 0);
});

test("a listing owner can retry deletion after a storage failure", async (t) => {
    let attempts = 0;
    const { destroy } = mockCloudinary(t, async () => {
        if (++attempts === 1) throw new Error("Storage unavailable");
        return { result: "ok" };
    });
    const owner = await loginFixture("renter");
    const { body: { apartment, image } } = await createListing(owner.authorization).expect(201);
    const deleteListing = () => api().delete(`${apartments}/deleteApartment/${apartment._id}`)
        .set("token", owner.authorization);
    await deleteListing().expect(502);
    await api().put(`${apartments}/updateApartment/${apartment._id}`)
        .set("token", owner.authorization).send({ price: 600 }).expect(403);
    await deleteListing().expect(200);
    await api().get(`/image/${image._id}`).set("token", owner.authorization).expect(404);
    assert.equal(destroy.mock.callCount(), 2);
});
