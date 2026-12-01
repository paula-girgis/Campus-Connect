import { v2 as cloudinary } from "cloudinary";

function configureCloudinary() {
    cloudinary.config({
        cloud_name: process.env.CLOUD_NAME,
        api_key: process.env.API_KEY,
        api_secret: process.env.API_SECRET,
    });
}

function logStorageFailure(operation, error) {
    if (process.env.NODE_ENV === "test") return;
    const status = Number(error?.http_code ?? error?.statusCode);
    const message = String(error?.message ?? "");
    let reason = "provider_error";
    if (/must supply (cloud_name|api_key|api_secret)/i.test(message)) reason = "missing_credentials";
    else if (status === 401 || status === 403 || /invalid signature|unknown api key|invalid api key/i.test(message)) {
        reason = /invalid signature/i.test(message) ? "invalid_signature" : "authorization_failed";
    } else if (status === 400) reason = "upload_rejected";
    else if (status === 420 || status === 429) reason = "provider_rate_limited";
    else if (/ETIMEDOUT|ECONNRESET|ENOTFOUND/.test(error?.code ?? "")) reason = "network_error";
    console.error(JSON.stringify({
        event: "image_storage_failed",
        operation,
        reason,
        providerStatus: Number.isInteger(status) && status >= 400 && status <= 599 ? status : undefined,
    }));
}

export async function uploadApartmentImage(buffer) {
    try {
        configureCloudinary();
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
    } catch (error) {
        logStorageFailure("upload", error);
        throw new Error("Image storage upload failed", { cause: 502 });
    }
}

export async function destroyApartmentImage(publicId) {
    if (!publicId) return;

    try {
        configureCloudinary();
        const result = await cloudinary.uploader.destroy(publicId, { invalidate: true });
        if (result?.result !== "ok" && result?.result !== "not found") {
            throw new Error("Incomplete deletion response");
        }
    } catch (error) {
        logStorageFailure("delete", error);
        throw new Error("Image storage deletion failed", { cause: 502 });
    }
}

export default cloudinary;
