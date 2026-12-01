import { isObjectIdOrHexString } from 'mongoose';

export const isValid = (schema, source) => (req, _res, next) => {
    const input = source ? req[source] : { ...req.query, ...req.body, ...req.params };
    const { error, value } = schema.validate(input, {
        abortEarly: false,
        stripUnknown: true
    });
    if (error) {
        return next(new Error(error.details.map(detail => detail.message).join(', '), { cause: 400 }));
    }
    req.validated = { ...req.validated, ...value };
    return next();
};

export const isValidObjId = (value, helper) => (
    isObjectIdOrHexString(value) ? value : helper.message('Invalid ObjectId')
);
