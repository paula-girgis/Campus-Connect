import 'dotenv/config';
import mongoose from 'mongoose';
import { createApp } from './src/app.js';
import { startupFailureReason } from './src/startupFailure.js';
import { connectDB } from './DB/connection.js';
import { User } from './DB/models/user.model.js';

const port = Number(process.env.PORT || 3000);
let startupStage = 'port_configuration';

async function startServer() {
    if (!Number.isInteger(port) || port < 1 || port > 65535) {
        throw new Error('Invalid PORT');
    }
    startupStage = 'token_configuration';
    if ((process.env.TOKEN_KEY || '').length < 32) {
        throw new Error('TOKEN_KEY must contain at least 32 characters');
    }
    startupStage = 'database_configuration';
    if (!process.env.CONNECTION_URL?.trim()) throw new Error('CONNECTION_URL is required');
    startupStage = 'database_connection';
    await connectDB();
    startupStage = 'database_indexes';
    await User.init();
    const server = createApp().listen(port, '0.0.0.0', () => {
        console.log(JSON.stringify({ event: 'server_started', port }));
    });
    server.once('error', () => {
        console.error(JSON.stringify({ event: 'listen_failed' }));
        process.exitCode = 1;
        void mongoose.disconnect();
    });
    for (const signal of ['SIGINT', 'SIGTERM']) {
        process.once(signal, () => {
            server.close(() => void mongoose.disconnect());
        });
    }
}

startServer().catch(error => {
    console.error(JSON.stringify({ event: 'startup_failed', stage: startupStage, reason: startupFailureReason(startupStage, error) }));
    process.exitCode = 1;
    void mongoose.disconnect();
});
