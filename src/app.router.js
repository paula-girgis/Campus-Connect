import authRouter from './modules/user/user.router.js';
import imageRouter from './modules/image/image.router.js';
import apartmentRoutes from './modules/apartment/apartment.router.js';
import savedRouter from './modules/SavedApartments/SavedApartments.router.js';
import messageRouter from './modules/message/message.router.js';

export const appRouter = (app, express) => {
    app.use(express.json({ limit: '100kb' }));
    app.use(express.urlencoded({ extended: true, limit: '100kb' }));

    app.use('/auth', authRouter);
    app.use('/image', imageRouter);
    app.use('/api/apartments', apartmentRoutes);
    app.use('/saved', savedRouter);
    app.use('/message', messageRouter);
    app.use((_req, _res, next) => next(new Error('Page not found', { cause: 404 })));
    app.use((error, req, res, next) => {
        if (res.headersSent) return next(error);

        const statusCode = error.status ?? error.statusCode ?? error.cause;
        let status = Number.isInteger(statusCode) && statusCode >= 400 && statusCode <= 599 ? statusCode : 500;
        let message = error.message;
        if (error.type === 'entity.parse.failed') message = 'Invalid JSON format';
        if (error.name === 'MulterError') {
            status = error.code === 'LIMIT_FILE_SIZE' ? 413 : 400;
            message = error.code === 'LIMIT_FILE_SIZE' ? 'Image exceeds the 5 MiB limit' : 'Invalid upload';
        } else if (['CastError', 'ValidationError'].includes(error.name)) {
            status = 400;
            message = 'Invalid request data';
        } else if (error.code === 11000) {
            status = 409;
            message = 'Resource already exists';
        }
        if (status >= 500) {
            if (process.env.NODE_ENV !== 'test') {
                console.error(JSON.stringify({ event: 'request_error', method: req.method, status }));
            }
            message = 'Internal server error';
        }
        return res.status(status).json({ success: false, message: message || 'Request failed' });
    });
};
