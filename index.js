import 'dotenv/config';
import mongoose from 'mongoose';
import { createApp } from './src/app.js';
import { connectDB } from './DB/connection.js';
import { User } from './DB/models/user.model.js';

const port = Number(process.env.PORT || 3000);
let startupStage = 'port_configuration';

function startupFailureReason(error) {
    if (startupStage === 'port_configuration') return 'invalid_port';
    if (startupStage === 'token_configuration') return 'invalid_token_key';
    if (startupStage === 'database_configuration') return 'missing_connection_string';

    const databaseErrors = [
        error,
        ...Array.from(error?.reason?.servers?.values() ?? [], server => server.error)
    ].filter(Boolean);
    const codes = databaseErrors.flatMap(failure => [failure.code, failure.cause?.code]);
    if (databaseErrors.some(failure => failure.name === 'MongoParseError'
        || (failure.name === 'MongoAPIError' && /^URI must include/i.test(failure.message)))) {
        return 'invalid_connection_string';
    }
    if (codes.includes(18) || databaseErrors.some(failure => /authentication failed|bad auth/i.test(failure.message))) {
        return 'database_authentication_failed';
    }
    if (codes.includes(13)) return 'database_permission_denied';
    if (codes.includes(11000)) return 'duplicate_database_records';
    if (codes.some(code => ['ENOTFOUND', 'ENODATA', 'EAI_AGAIN'].includes(code))) return 'database_dns_failed';
    if (databaseErrors.some(failure => failure.name === 'MongoServerSelectionError')
        || codes.some(code => ['ECONNREFUSED', 'ECONNRESET', 'ETIMEDOUT', 'EHOSTUNREACH'].includes(code))) {
        return 'database_unreachable';
    }
    return 'database_error';
}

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
    console.error(JSON.stringify({ event: 'startup_failed', stage: startupStage, reason: startupFailureReason(error) }));
    process.exitCode = 1;
    void mongoose.disconnect();
});
