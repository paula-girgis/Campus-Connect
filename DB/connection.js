import mongoose from 'mongoose';

export function connectDB(uri = process.env.CONNECTION_URL) {
    if (!uri) throw new Error('CONNECTION_URL is required');
    return mongoose.connect(uri, { serverSelectionTimeoutMS: 5000 });
}
