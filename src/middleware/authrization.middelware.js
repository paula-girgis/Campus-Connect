export const isAuthorized = (roles) => {
    const allowedRoles = Array.isArray(roles) ? roles : [roles];
    return (req, res, next) => {
        if (!req.user) return next(new Error('A valid session is required', { cause: 401 }));
        if (!allowedRoles.includes(req.user.role)) {
            return next(new Error('You are not authorized!', { cause: 403 }));
        }
        return next();
    };
};
