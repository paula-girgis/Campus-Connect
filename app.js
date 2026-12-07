import express from 'express';
import mongoose from 'mongoose';
import { connectDB } from './DB/connection.js';
import { User } from './DB/models/user.model.js';
import { createApp } from './src/app.js';
import { startupFailureReason } from './src/startupFailure.js';
import { mountPortfolioDemo } from './src/portfolioDemo.js';

const app = express();
let databaseReady;

app.disable('x-powered-by');
mountPortfolioDemo(app);
app.use(async (_req, res, next) => {
    let stage = 'token_configuration';
    try {
        if ((process.env.TOKEN_KEY || '').length < 32) throw new Error('Invalid token configuration');
        stage = 'database_configuration';
        if (!process.env.CONNECTION_URL?.trim()) throw new Error('Missing database configuration');
        stage = 'database_connection';
        if (databaseReady && mongoose.connection.readyState === 0) databaseReady = undefined;
        databaseReady ??= connectDB().then(() => User.init()).catch(error => {
            databaseReady = undefined;
            throw error;
        });
        await databaseReady;
    } catch (error) {
        console.error(JSON.stringify({ event: 'startup_failed', stage, reason: startupFailureReason(stage, error) }));
        res.set('Cache-Control', 'no-store').status(503).json({ status: 'unavailable', database: 'disconnected' });
        return;
    }
    next();
});
app.use(createApp());

export default app;
