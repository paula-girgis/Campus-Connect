import mongoose, { Schema, model } from 'mongoose';
import { Types } from 'mongoose';

const apartmentSchema = new Schema({
    address: { 
        type: String, required: true
    },
    description: {
        type: String
    },
    noOfRooms: { 
        type: Number, required: true
    },
    area: {
        type: Number, required: true
    },
    price: {
        type: Number, required: true 
    },
    availability: {
        type: Boolean, default: true
    },
    city: {
        type: String, required: true
    },
    country: {
        type: String, required: true
    },
    user_id: {
        type: Types.ObjectId, ref: 'User', required: true, immutable: true
    },
    ownershipVerified: {
        type: Boolean, select: false
    },
    deletionPending: {
        type: Boolean, select: false
    },
    location: { 
        type: String 
    },
    mapsLink: {
        type: String
    }
}, {
    timestamps: true,
    toJSON: {
        transform(_document, result) {
            delete result.ownershipVerified;
            delete result.deletionPending;
        }
    }
});

export const Apartment = mongoose.models.Apartment || model('Apartment', apartmentSchema);
