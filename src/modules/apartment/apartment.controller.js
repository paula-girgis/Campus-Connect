import mongoose from "mongoose";
import { Apartment } from "../../../DB/models/apartment.model.js";
import { Image } from "../../../DB/models/image.model.js";
import { destroyApartmentImage, uploadApartmentImage } from "../../utils/cloudnairy.js";

const apartmentImages = [
    {
        $lookup: {
            from: "images",
            localField: "_id",
            foreignField: "apartment_id",
            as: "images",
        },
    },
    { $unset: ["ownershipVerified", "deletionPending", "images.user_id", "images.cloudinaryPublicId"] },
];

function mapsLink(location) {
    return location
        ? `https://www.google.com/maps/dir/?api=1&destination=${encodeURIComponent(location)}`
        : null;
}

export function ownedApartmentFilter(id, userId) {
    return { _id: id, user_id: userId, ownershipVerified: true, deletionPending: { $ne: true } };
}

export async function apartmentOwnershipError(id) {
    return await Apartment.exists({ _id: id })
        ? new Error("Apartment ownership is required", { cause: 403 })
        : new Error("Apartment not found", { cause: 404 });
}

export async function addApartment(req, res) {
    const apartment = new Apartment({
        ...req.validated,
        user_id: req.user._id,
        ownershipVerified: true,
        mapsLink: mapsLink(req.validated.location),
    });
    await apartment.validate();

    const photo = await uploadApartmentImage(req.file.buffer);
    let image;
    try {
        image = await Image.create({
            ...photo,
            apartment_id: apartment._id,
            user_id: req.user._id,
        });
        await apartment.save();
    } catch (error) {
        await Promise.all([
            Apartment.deleteOne({ _id: apartment._id }),
            Image.deleteMany({ apartment_id: apartment._id }),
            destroyApartmentImage(photo.cloudinaryPublicId),
        ]);
        throw error;
    }

    res.status(201).json({ message: "Apartment and image added successfully", apartment, image });
}

export async function getApartments(_req, res) {
    const apartments = await Apartment.aggregate(apartmentImages);
    res.status(200).json(apartments);
}

export async function getApartmentById(req, res) {
    const apartment = await Apartment.aggregate([
        { $match: { _id: new mongoose.Types.ObjectId(req.validated.id) } },
        ...apartmentImages,
    ]);
    if (!apartment.length) return res.status(404).json({ error: "Apartment not found" });
    res.status(200).json(apartment);
}

export async function updateApartment(req, res) {
    const { id, ...changes } = req.validated;
    if (Object.hasOwn(changes, "location")) changes.mapsLink = mapsLink(changes.location);

    const apartment = await Apartment.findOneAndUpdate(
        ownedApartmentFilter(id, req.user._id),
        { $set: changes },
        { new: true, runValidators: true },
    );
    if (!apartment) throw await apartmentOwnershipError(id);
    res.status(200).json(apartment);
}

export async function deleteApartment(req, res) {
    const { id } = req.validated;
    const owner = { _id: id, user_id: req.user._id, ownershipVerified: true };
    // Stop new uploads while cleanup is pending and allow the owner to retry a partial failure.
    const apartment = await Apartment.findOneAndUpdate(owner, { $set: { deletionPending: true } });
    if (!apartment) throw await apartmentOwnershipError(id);

    const images = await Image.find({ apartment_id: id }).select("+cloudinaryPublicId").lean();
    await Promise.all(images.map(({ cloudinaryPublicId }) => destroyApartmentImage(cloudinaryPublicId)));
    await Image.deleteMany({ apartment_id: id });
    await Apartment.deleteOne(owner);
    res.status(200).json({ message: "Apartment deleted successfully" });
}

export async function searchApartmentByCity(req, res) {
    const city = req.validated.city.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
    const apartments = await Apartment.aggregate([
        { $match: { city: { $regex: city, $options: "i" } } },
        ...apartmentImages,
    ]);
    if (!apartments.length) {
        return res.status(404).json({ message: "No apartments found in the specified city" });
    }
    res.status(200).json({ apartments });
}
