import { v2 as cloudinary } from "cloudinary";

function configureCloudinary() {
    cloudinary.config({
        cloud_name: process.env.CLOUD_NAME,
        api_key: process.env.API_KEY,
        api_secret: process.env.API_SECRET,
    });
}

export async function uploadApartmentImage(buffer) {
    configureCloudinary();
    try {
        const result = await new Promise((resolve, reject) => {
            const stream = cloudinary.uploader.upload_stream(
                { folder: "apartments", resource_type: "image" },
                (error, uploaded) => error ? reject(error) : resolve(uploaded)
            );
            stream.once("error", reject);
            stream.end(buffer);
        });
        if (typeof result?.secure_url !== "string" || typeof result?.public_id !== "string") {
            throw new Error("Incomplete upload response");
        }
        return { url: result.secure_url, cloudinaryPublicId: result.public_id };
    } catch {
        throw new Error("Image storage upload failed", { cause: 502 });
    }
}

export async function destroyApartmentImage(publicId) {
    if (!publicId) return;

    configureCloudinary();
    try {
        const result = await cloudinary.uploader.destroy(publicId, { invalidate: true });
        if (result?.result !== "ok" && result?.result !== "not found") {
            throw new Error("Incomplete deletion response");
        }
    } catch {
        throw new Error("Image storage deletion failed", { cause: 502 });
    }
}

export default cloudinary;
