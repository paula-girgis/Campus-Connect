import multer, { memoryStorage, MulterError } from "multer";

const maxImageBytes = 5 * 1024 * 1024;
const allowedImageTypes = ["image/png", "image/jpeg", "image/jpg"];
const pngSignature = Buffer.from("89504e470d0a1a0a", "hex");
const pngHeader = Buffer.from("IHDR");
const pngEnd = Buffer.from("0000000049454e44ae426082", "hex");

const parseImage = multer({
    storage: memoryStorage(),
    limits: {
        // Busboy marks a file truncated when it reaches this threshold.
        fileSize: maxImageBytes + 1,
        files: 1,
        fields: 12,
        fieldSize: 8192,
    },
    fileFilter(_req, file, callback) {
        if (!allowedImageTypes.includes(file.mimetype)) {
            return callback(new Error("Only JPEG and PNG images are supported", { cause: 400 }));
        }
        callback(null, true);
    },
}).single("image");

export function parseImageUpload(req, res, next) {
    parseImage(req, res, (error) => {
        if (error instanceof MulterError) {
            if (error.code === "LIMIT_FILE_SIZE") {
                return next(new Error("Image must be 5 MiB or smaller", { cause: 413 }));
            }
            return next(new Error("Invalid image upload", { cause: 400 }));
        }
        if (error && !error.cause) {
            return next(new Error("Invalid image upload", { cause: 400 }));
        }
        next(error);
    });
}

export function validateImageUpload(req, _res, next) {
    if (!req.file) return next(new Error("Image is required", { cause: 400 }));

    const { buffer, mimetype } = req.file;
    if (buffer.length > maxImageBytes) {
        return next(new Error("Image must be 5 MiB or smaller", { cause: 413 }));
    }

    const isPng = mimetype === "image/png";
    const validPng = buffer.length >= 45
        && buffer.subarray(0, 8).equals(pngSignature)
        && buffer.readUInt32BE(8) === 13
        && buffer.subarray(12, 16).equals(pngHeader)
        && buffer.readUInt32BE(16) > 0
        && buffer.readUInt32BE(20) > 0
        && buffer.subarray(-pngEnd.length).equals(pngEnd);
    const validJpeg = buffer.length >= 12
        && buffer[0] === 0xff && buffer[1] === 0xd8 && buffer[2] === 0xff
        && buffer.at(-2) === 0xff && buffer.at(-1) === 0xd9;
    if (isPng ? !validPng : !validJpeg) {
        return next(new Error("The uploaded file does not match its image type", { cause: 400 }));
    }
    next();
}
