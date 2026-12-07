import express from 'express';
import mongoose from 'mongoose';
import { connectDB } from './DB/connection.js';
import { User } from './DB/models/user.model.js';
import { createApp } from './src/app.js';

const app = express();
let databaseReady;

app.disable('x-powered-by');
app.use(async (_req, res, next) => {
    try {
        if ((process.env.TOKEN_KEY || '').length < 32) throw new Error('Invalid token configuration');
        if (databaseReady && mongoose.connection.readyState === 0) databaseReady = undefined;
        databaseReady ??= connectDB().then(() => User.init()).catch(error => {
            databaseReady = undefined;
            throw error;
        });
        await databaseReady;
    } catch {
        res.set('Cache-Control', 'no-store').status(503).json({ status: 'unavailable', database: 'disconnected' });
        return;
    }
    next();
});
app.use(createApp());

export default app;
