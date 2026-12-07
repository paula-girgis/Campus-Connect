import { Router } from "express";
import { isAuthenticated } from "../../middleware/authentication.middelware.js";
import { isAuthorized } from "../../middleware/authrization.middelware.js";
import { isValid } from "../../middleware/validation.middleware.js";
import { asyncHandler } from "../../utils/asynchandler.js";
import { parseImageUpload, validateImageUpload } from "../../utils/multer.js";
import {
    addApartment,
    deleteApartment,
    getApartmentById,
    updateApartment,
} from "./apartment.controller.js";
import { getApartments, searchApartmentByCity } from "./apartment.queries.ts";
import {
    apartmentCityValidation,
    apartmentIdValidation,
    apartmentValidation,
    updateApartmentValidation,
} from "./apartment.validation.js";

const router = Router();
const renter = isAuthorized(["renter"]);
const apartmentId = isValid(apartmentIdValidation, "params");

router.post(
    "/addApartment",
    isAuthenticated, renter, parseImageUpload, isValid(apartmentValidation, "body"),
    validateImageUpload, asyncHandler(addApartment),
);
router.get("/getApartments", isAuthenticated, asyncHandler(getApartments));
router.get("/getApartmentById/:id", isAuthenticated, apartmentId, asyncHandler(getApartmentById));
router.put(
    "/updateApartment/:id",
    isAuthenticated, renter, apartmentId, isValid(updateApartmentValidation, "body"), asyncHandler(updateApartment),
);
router.delete("/deleteApartment/:id", isAuthenticated, renter, apartmentId, asyncHandler(deleteApartment));
router.get("/SearchByCity", isAuthenticated, isValid(apartmentCityValidation, "query"), asyncHandler(searchApartmentByCity));

export default router;
