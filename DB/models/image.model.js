// Image Schema
import mongoose, { Schema, model } from 'mongoose'
import { Types } from 'mongoose'
const imageSchema = new Schema({
    url: {
        type: String,
        required: true
    },
    apartment_id: {
        type: Types.ObjectId,
        ref: 'Apartment',
        required: true,
        immutable: true
    },
    user_id: {
        type: Types.ObjectId,
        ref: 'User',
        immutable: true,
        select: false
    },
    cloudinaryPublicId: {
        type: String,
        immutable: true,
        select: false
    }
}, {
    timestamps: true,
    toJSON: {
        transform(_document, result) {
            delete result.user_id;
            delete result.cloudinaryPublicId;
        }
    }
});
export const Image = mongoose.models.Image || model('Image', imageSchema);
