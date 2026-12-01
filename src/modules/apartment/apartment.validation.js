import Joi from "joi";

const apartmentFields = {
    address: Joi.string().trim().max(500),
    description: Joi.string().max(4000).allow(""),
    noOfRooms: Joi.number().integer().positive(),
    area: Joi.number().positive(),
    price: Joi.number().min(0),
    availability: Joi.boolean(),
    city: Joi.string().trim().max(120),
    country: Joi.string().trim().max(120),
    location: Joi.string().trim().max(500).allow("", null),
};

export const apartmentValidation = Joi.object({
    ...apartmentFields,
    address: apartmentFields.address.required(),
    noOfRooms: apartmentFields.noOfRooms.required(),
    area: apartmentFields.area.required(),
    price: apartmentFields.price.required(),
    city: apartmentFields.city.required(),
    country: apartmentFields.country.required(),
    user_id: Joi.any().strip(),
}).unknown(false).required();

export const updateApartmentValidation = Joi.object(apartmentFields).min(1).unknown(false).required();

export const apartmentIdValidation = Joi.object({
    id: Joi.string().hex().length(24).required(),
}).unknown(false);

export const apartmentCityValidation = Joi.object({
    city: apartmentFields.city.required(),
}).unknown(false);
