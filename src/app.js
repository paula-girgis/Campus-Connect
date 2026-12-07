import express from 'express';
import cors from 'cors';
import mongoose from 'mongoose';
import { appRouter } from './app.router.js';

export function createApp() {
    const app = express();
    const origins = new Set((process.env.CORS_ORIGINS || '').split(',').map(origin => origin.trim()).filter(Boolean));
    const proxyHops = Number(process.env.TRUST_PROXY_HOPS || (process.env.RENDER === 'true' ? 1 : 0));
    app.disable('x-powered-by');
    if (Number.isInteger(proxyHops) && proxyHops > 0) {
        app.set('trust proxy', proxyHops);
    }

    app.use(cors({
        origin(origin, callback) {
            if (!origin || origins.has(origin)) return callback(null, true);
            return callback(new Error('Origin not allowed', { cause: 403 }));
        },
        allowedHeaders: ['Content-Type', 'Authorization', 'token']
    }));
    app.get('/', (_req, res) => res.json({ service: 'Campus Connect API', health: '/health' }));
    app.get('/health', (_req, res) => {
        const connected = mongoose.connection.readyState === 1;
        res.set('Cache-Control', 'no-store').status(connected ? 200 : 503).json({
            status: connected ? 'ok' : 'unavailable',
            database: connected ? 'connected' : 'disconnected'
        });
    });
    appRouter(app, express);
    return app;
}
