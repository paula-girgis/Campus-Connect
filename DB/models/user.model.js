
import mongoose, { Schema, model } from 'mongoose'

const userSchema = new Schema({
    FirstName: {
        type: String,
        required: true,
        minLength: 3,
        maxLength: 50
    },
    LastName: {
        type: String,
        required: true,
        minLength: 3,
        maxLength: 50
    },
 
    universityName: {
        type: String
    },
    role: {
        type: String,
        enum: ['user', 'renter'],
        required: true
    },
    email: {
        type: String,
        unique: true,
        required: true,
        lowercase: true
    },
    password: {
        type: String,
        required: true,
        select: false
    },
    gender: {
        type: String,
        enum: ['male', 'female'],
        required: false
    },
    isConfirmed: {
        type: Boolean,
        default: false
    },
    forgetCode: {
        type: String,
        select: false
    },
    activationCode: {
        type: String,
        select: false
    },
    tokenVersion: {
        type: Number,
        default: 0,
        select: false
    }
}, { timestamps: true });

export const User = mongoose.models.User || model('User',userSchema);
