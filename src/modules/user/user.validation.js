import joi from 'joi';

// Register Schema
export const registerSchema = joi.object({
    FirstName: joi.string()
        .alphanum()
        .min(3)
        .max(50)
        .required(),
    LastName: joi.string()
        .alphanum()
        .min(3)
        .max(50)
        .required(),
    email: joi.string()
        .email()
        .lowercase()
        .required(),
    password: joi.string()
        .min(8)
        .max(32)
        .pattern(/^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)(?=.*[@$!%?&]).{8,32}$/)
        .message("Password must contain at least one uppercase letter, one lowercase letter, one number, and one special character (@$!%?&)")
        .required(),
    role: joi.string()
        .valid('user', 'renter')
        .required()
}).required();

// Activate Account Schema
export const activateSchema = joi.object({
    activationCode: joi.string()
        .pattern(/^(?:[a-f0-9]{48}|\d{6})$/)
        .message('Invalid activation token')
        .required()
}).required();

// Login Schema
export const loginSchema = joi.object({
    email: joi.string()
        .email()
        .lowercase()
        .required(),
    password: joi.string()
        .required()
}).required();

// Forget Password Schema
export const forgetCodeSchema = joi.object({
    email: joi.string()
        .email()
        .lowercase()
        .required()
}).required();

// Reset Password Schema
export const resetPassSchema = joi.object({
    email: joi.string()
        .email()
        .lowercase()
        .required(),
    forgetCode: joi.string()
        .length(5)
        .pattern(/^\d+$/)
        .message("Reset code must be a 5-digit number")
        .required(),
        password: joi.string()
        .min(8)
        .max(32)
        .pattern(/^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)(?=.*[@$!%?&]).{8,32}$/)
        .message("Password must contain at least one uppercase letter, one lowercase letter, one number, and one special character (@$!%?&)")
        .required(),
    confirmPassword: joi.string()
        .valid(joi.ref('password'))
        .required()
        .messages({ "any.only": "Passwords must match" })
}).required();
