import 'dotenv/config';
import mongoose from 'mongoose';
import { createApp } from './src/app.js';
import { connectDB } from './DB/connection.js';
import { User } from './DB/models/user.model.js';

const port = Number(process.env.PORT || 3000);

async function startServer() {
    if (!Number.isInteger(port) || port < 1 || port > 65535) {
        throw new Error('Invalid PORT');
    }
    if ((process.env.TOKEN_KEY || '').length < 32) {
        throw new Error('TOKEN_KEY must contain at least 32 characters');
    }
    await connectDB();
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

startServer().catch(() => {
    console.error(JSON.stringify({ event: 'startup_failed', detail: 'Check PORT, TOKEN_KEY, MongoDB connectivity and indexes' }));
    process.exitCode = 1;
    void mongoose.disconnect();
});
