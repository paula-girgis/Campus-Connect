import bcryptjs from 'bcryptjs';
import { randomBytes, randomInt, randomUUID } from 'node:crypto';
import jwt from 'jsonwebtoken';
import { Token } from '../../../DB/models/token.model.js';
import { User } from '../../../DB/models/user.model.js';
import { asyncHandler } from '../../utils/asynchandler.js';
import { resetPassTemp, signupTemp } from '../../utils/generateHTML.js';
import { sendEmail } from '../../utils/sendEmails.js';

function hashPassword(password) {
    return bcryptjs.hash(password, Number(process.env.SALT_ROUND || 12));
}

function activationLink(activationCode) {
    const vercelHost = process.env.VERCEL_ENV === 'production'
        ? process.env.VERCEL_PROJECT_PRODUCTION_URL || process.env.VERCEL_URL
        : process.env.VERCEL_URL;
    const baseUrl = process.env.PUBLIC_BASE_URL || process.env.RENDER_EXTERNAL_URL
        || (vercelHost ? `https://${vercelHost}` : undefined);
    if (!baseUrl && process.env.NODE_ENV === 'production') {
        throw new Error('A public API URL is required to send account activation links');
    }
    return new URL(
        `/auth/confirmEmail/${activationCode}`,
        baseUrl || `http://localhost:${process.env.PORT || 3000}`
    ).href;
}

export const register = asyncHandler(async (req, res, next) => {
    const { FirstName, LastName, email, password, role } = req.validated;
    const duplicate = new Error('Email already exists!', { cause: 409 });
    if (await User.exists({ email })) return next(duplicate);

    const activationCode = randomBytes(24).toString('hex');
    const link = activationLink(activationCode);
    let account;
    try {
        account = await User.create({
            FirstName,
            LastName,
            email,
            password: await hashPassword(password),
            role,
            activationCode
        });
    } catch (error) {
        if (error.code === 11000) return next(duplicate);
        throw error;
    }

    try {
        await sendEmail({ to: email, subject: 'Activate your account', html: signupTemp(link) });
    } catch (error) {
        await User.deleteOne({ _id: account._id, activationCode, isConfirmed: false });
        throw error;
    }
    return res.json({ success: true, message: 'Activate your account!' });
});

export const activateAcc = asyncHandler(async (req, res, next) => {
    const { activationCode } = req.validated;
    const user = await User.findOneAndUpdate(
        { activationCode, isConfirmed: false },
        { $set: { isConfirmed: true }, $unset: { activationCode: 1 } }
    );
    if (!user) return next(new Error('Wrong activation code!', { cause: 400 }));
    return res.json({ success: true, message: 'Your account is activated!' });
});

export const login = asyncHandler(async (req, res, next) => {
    const { email, password } = req.validated;
    const user = await User.findOne({ email }).select('+password +tokenVersion');
    if (!user || !await bcryptjs.compare(password, user.password)) {
        return next(new Error('Invalid email or password!', { cause: 401 }));
    }
    if (!user.isConfirmed) return next(new Error('Email must be activated!', { cause: 403 }));

    const token = jwt.sign(
        { id: user._id, email: user.email, role: user.role, tokenVersion: user.tokenVersion ?? 0 },
        process.env.TOKEN_KEY,
        { algorithm: 'HS256', expiresIn: '3d', jwtid: randomUUID() }
    );

    await Token.create({ token, user: user._id, agent: req.get('user-agent') });
    return res.json({ success: true, token });
});

export const forgetCode = asyncHandler(async (req, res) => {
    const { email } = req.validated;
    const forgetCode = String(randomInt(0, 100000)).padStart(5, '0');
    const user = await User.findOneAndUpdate({ email }, { $set: { forgetCode } });
    if (user) await sendEmail({ to: email, subject: 'Reset your password', html: resetPassTemp(forgetCode) });
    return res.json({ success: true, message: 'Forget code sent!' });
});

export const resetPassword = asyncHandler(async (req, res, next) => {
    const { forgetCode, password, email } = req.validated;
    const user = await User.findOneAndUpdate(
        { email, forgetCode },
        {
            $set: { password: await hashPassword(password) },
            $unset: { forgetCode: 1 },
            $inc: { tokenVersion: 1 }
        }
    );
    if (!user) return next(new Error('Invalid code!', { cause: 400 }));
    return res.json({ success: true, message: 'Password updated! Try to log in.' });
});
