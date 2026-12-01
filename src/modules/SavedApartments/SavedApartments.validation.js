import Joi from 'joi';

export const saveApartmentSchema = Joi.object({ apartmentId: Joi.string().hex().length(24).required() });
export const searchSavedApartmentSchema = Joi.object({ city: Joi.string().trim().max(100).required() });
