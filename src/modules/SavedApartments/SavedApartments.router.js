import { Router } from 'express';
import { getAllSavedApartments, searchSavedApartmentByCity, toggleSaveApartment } from './SavedApartments.controller.js';
import { isAuthenticated } from '../../middleware/authentication.middelware.js';
import { isValid } from '../../middleware/validation.middleware.js';
import { saveApartmentSchema, searchSavedApartmentSchema } from './SavedApartments.validation.js';
import { asyncHandler } from '../../utils/asynchandler.js';

const router = Router();
router.post('/toggle/:apartmentId', isAuthenticated, isValid(saveApartmentSchema, 'params'), asyncHandler(toggleSaveApartment));
router.get('/all', isAuthenticated, asyncHandler(getAllSavedApartments));
router.get('/SearchSavedApartmentByCity', isAuthenticated, isValid(searchSavedApartmentSchema, 'query'), asyncHandler(searchSavedApartmentByCity));

export default router;
