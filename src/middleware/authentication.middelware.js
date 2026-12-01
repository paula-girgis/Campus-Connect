import jwt from 'jsonwebtoken';
import { isObjectIdOrHexString } from 'mongoose';
import { Token } from '../../DB/models/token.model.js';
import { User } from '../../DB/models/user.model.js';
import { asyncHandler } from '../utils/asynchandler.js';

function getToken(headers) {
    if (typeof headers.authorization === 'string') {
        return headers.authorization.match(/^Bearer\s+(\S+)$/i)?.[1];
    }

    const token = headers.token;
    const prefix = process.env.BEARER_KEY || 'Bearer';
    if (typeof token === 'string' && token.startsWith(prefix)) {
        return token.slice(prefix.length).trim();
    }
}

export const isAuthenticated = asyncHandler(async (req, res, next) => {
    const token = getToken(req.headers);
    const unauthorized = new Error('A valid session is required', { cause: 401 });
    if (!token) return next(unauthorized);

    let decoded;
    try {
        decoded = jwt.verify(token, process.env.TOKEN_KEY, { algorithms: ['HS256'] });
    } catch {
        return next(unauthorized);
    }

    if (!isObjectIdOrHexString(decoded?.id)) return next(unauthorized);
    const tokenExists = await Token.exists({ token, user: decoded.id, isValid: true });
    if (!tokenExists) return next(unauthorized);

    const user = await User.findById(decoded.id).select('+tokenVersion');
    // Sessions and users created before token versioning both start at version zero.
    if (!user?.isConfirmed || (decoded.tokenVersion ?? 0) !== (user.tokenVersion ?? 0)) {
        return next(unauthorized);
    }

    req.user = user;
    return next();
});
