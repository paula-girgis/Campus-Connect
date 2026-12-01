import { Apartment } from "../../../DB/models/apartment.model.js";
import { Image } from "../../../DB/models/image.model.js";
import { destroyApartmentImage, uploadApartmentImage } from "../../utils/cloudnairy.js";
import { apartmentOwnershipError, ownedApartmentFilter } from "../apartment/apartment.controller.js";

export async function uploadImage(req, res) {
    const { apartment_id } = req.validated;
    const owner = ownedApartmentFilter(apartment_id, req.user._id);
    if (!await Apartment.exists(owner)) throw await apartmentOwnershipError(apartment_id);

    const photo = await uploadApartmentImage(req.file.buffer);
    const image = new Image({ ...photo, apartment_id, user_id: req.user._id });
    try {
        await image.save();
        // A listing can be deleted while the external upload is in progress.
        if (!await Apartment.exists(owner)) {
            throw new Error("Apartment is unavailable", { cause: 409 });
        }
    } catch (error) {
        await Promise.all([
            Image.deleteOne({ _id: image._id }),
            destroyApartmentImage(photo.cloudinaryPublicId),
        ]);
        throw error;
    }

    res.status(201).json({ message: "Image uploaded successfully", image });
}

export async function getImageById(req, res) {
    const image = await Image.findById(req.validated.id);
    if (!image) return res.status(404).json({ message: "Image not found" });
    res.status(200).json({ success: true, image });
}

export async function deleteImage(req, res) {
    const image = await Image.findById(req.validated.id).select("+user_id +cloudinaryPublicId");
    if (!image) return res.status(404).json({ message: "Image not found" });

    const ownsImage = image.user_id
        ? image.user_id.equals(req.user._id)
        : await Apartment.exists(ownedApartmentFilter(image.apartment_id, req.user._id));
    if (!ownsImage) throw new Error("Image ownership is required", { cause: 403 });

    await destroyApartmentImage(image.cloudinaryPublicId);
    await Image.deleteOne({ _id: image._id });
    res.status(200).json({ message: "Image deleted successfully" });
}
