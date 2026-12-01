import { Router } from 'express';
import { rateLimit } from 'express-rate-limit';
import { isValid } from '../../middleware/validation.middleware.js';
import { registerSchema, activateSchema, loginSchema, forgetCodeSchema, resetPassSchema } from './user.validation.js';
import { register, activateAcc, login, forgetCode, resetPassword } from './user.controller.js';

const router = Router();

function limitAttempts(limit) {
    return rateLimit({
        windowMs: 15 * 60 * 1000,
        limit,
        standardHeaders: 'draft-7',
        legacyHeaders: false,
        handler: (req, res, next) => next(new Error('Too many attempts. Try again later.', { cause: 429 }))
    });
}

router.post('/register', limitAttempts(10), isValid(registerSchema, 'body'), register);
router.get('/confirmEmail/:activationCode', limitAttempts(15), isValid(activateSchema, 'params'), activateAcc);
router.post('/login', limitAttempts(10), isValid(loginSchema, 'body'), login);
router.patch('/forgetCode', limitAttempts(5), isValid(forgetCodeSchema, 'body'), forgetCode);
router.patch('/resetPassword', limitAttempts(5), isValid(resetPassSchema, 'body'), resetPassword);

export default router;
