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
    else if (/cloud[_ ]name.*disabled|disabled.*cloud[_ ]name/i.test(message)) reason = "cloud_disabled";
    else if (/ip address|allowlist|whitelist/i.test(message)) reason = "access_restricted";
    else if (error?.nonJson) reason = "non_json_provider_response";
    else if (status === 401 || status === 403 || /invalid signature|unknown api key|invalid api key/i.test(message)) {
        reason = /invalid signature/i.test(message) ? "invalid_signature" : "authorization_failed";
    } else if (status === 400) reason = "upload_rejected";
    else if (status === 420 || status === 429) reason = "provider_rate_limited";
    else if (/ETIMEDOUT|ECONNRESET|ENOTFOUND/.test(error?.code ?? "")) reason = "network_error";
    let providerHint;
    if (operation === "upload" && status === 403 && !error?.nonJson) {
        providerHint = message;
        for (const secret of [process.env.API_KEY, process.env.API_SECRET].filter(Boolean)) {
            providerHint = providerHint.replaceAll(secret, "[redacted]");
        }
        providerHint = providerHint
            .replace(/https?:\/\/\S+|[^\s@]+@[^\s@]+|[a-z0-9_-]{14,}/gi, "[redacted]")
            .replace(/[\r\n\t]/g, " ")
            .slice(0, 160);
    }
    console.error(JSON.stringify({
        event: "image_storage_failed",
        operation,
        reason,
        providerStatus: Number.isInteger(status) && status >= 400 && status <= 599 ? status : undefined,
        providerHint,
    }));
}

export async function uploadApartmentImage(buffer) {
    try {
        const { CLOUD_NAME: cloudName, API_KEY: apiKey, API_SECRET: apiSecret } = process.env;
        if (!cloudName) throw new Error("Must supply cloud_name");
        if (!apiKey) throw new Error("Must supply api_key");
        if (!apiSecret) throw new Error("Must supply api_secret");
        const params = { folder: "apartments", timestamp: Math.floor(Date.now() / 1000).toString() };
        const body = new FormData();
        for (const [name, value] of Object.entries(params)) body.set(name, value);
        body.set("api_key", apiKey);
        body.set("signature", cloudinary.utils.api_sign_request(params, apiSecret));
        const png = buffer[0] === 0x89;
        const format = png ? "png" : "jpeg";
        body.set("file", new Blob([buffer], { type: `image/${format}` }), `apartment.${format}`);

        const response = await fetch(`https://api.cloudinary.com/v1_1/${encodeURIComponent(cloudName)}/image/upload`, {
            method: "POST",
            body,
            redirect: "error",
            signal: AbortSignal.timeout(20_000),
        });
        const result = await response.json().catch(() => null);
        if (!response.ok) {
            throw Object.assign(new Error(result?.error?.message ?? "Unexpected upload response"), {
                http_code: response.status,
                nonJson: result === null,
            });
        }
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
