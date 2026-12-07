import mongoose from 'mongoose';
import type { RequestHandler } from 'express';

type Health =
    | { status: 'ok'; database: 'connected' }
    | { status: 'unavailable'; database: 'disconnected' };

export const health: RequestHandler<never, Health> = (_req, res) => {
    const connected = mongoose.connection.readyState === 1;
    res.set('Cache-Control', 'no-store').status(connected ? 200 : 503).json(
        connected
            ? { status: 'ok', database: 'connected' }
            : { status: 'unavailable', database: 'disconnected' }
    );
};
