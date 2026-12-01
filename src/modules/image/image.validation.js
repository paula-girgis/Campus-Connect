import Joi from "joi";

export const uploadImageSchema = Joi.object({
    apartment_id: Joi.string().hex().length(24).required(),
}).unknown(false).required();

export const imageIdSchema = Joi.object({
    id: Joi.string().hex().length(24).required(),
}).unknown(false);
