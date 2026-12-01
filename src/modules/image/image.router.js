import { Router } from "express";
import { isAuthenticated } from "../../middleware/authentication.middelware.js";
import { isAuthorized } from "../../middleware/authrization.middelware.js";
import { isValid } from "../../middleware/validation.middleware.js";
import { asyncHandler } from "../../utils/asynchandler.js";
import { parseImageUpload, validateImageUpload } from "../../utils/multer.js";
import { deleteImage, getImageById, uploadImage } from "./image.controller.js";
import { imageIdSchema, uploadImageSchema } from "./image.validation.js";

const router = Router();
const imageId = isValid(imageIdSchema, "params");

router.post(
    "/upload",
    isAuthenticated, isAuthorized(["renter"]), parseImageUpload, isValid(uploadImageSchema, "body"),
    validateImageUpload, asyncHandler(uploadImage),
);
router.get("/:id", isAuthenticated, imageId, asyncHandler(getImageById));
router.delete("/:id", isAuthenticated, imageId, asyncHandler(deleteImage));

export default router;
