import { SavedApartment } from '../../../DB/models/SavedApartment.model.js';
import { Apartment } from '../../../DB/models/apartment.model.js';
import { createHash } from 'node:crypto';
import { Types } from 'mongoose';

export async function toggleSaveApartment(req, res) {
    const user = req.user._id;
    const { apartmentId } = req.validated;
    const apartment = new Types.ObjectId(apartmentId);
    if (!await Apartment.exists({ _id: apartment })) throw new Error('Apartment not found', { cause: 404 });

    const filter = { user, apartment };
    const unsaved = () => res.status(200).json({ message: 'Apartment unsaved successfully' });
    if (await SavedApartment.findOneAndDelete(filter)) return unsaved();
    const _id = new Types.ObjectId(createHash('sha256').update(user.toString() + apartment.toString()).digest('hex').slice(0, 24));
    try {
        const saved = await SavedApartment.create({ _id, ...filter });
        return res.status(201).json({ message: 'Apartment saved successfully', saved });
    } catch (error) {
        if (error.code === 11000 && await SavedApartment.findOneAndDelete({ _id, ...filter })) return unsaved();
        throw error;
    }
}

const savedListings = user => [
    { $match: { user } },
    { $lookup: { from: 'apartments', localField: 'apartment', foreignField: '_id', as: 'apartment' } },
    { $unwind: '$apartment' },
    { $unset: ['apartment.ownershipVerified', 'apartment.deletionPending'] }
];
const imageLookup = as => ({
    $lookup: {
        from: 'images', localField: 'apartment._id', foreignField: 'apartment_id', as,
        pipeline: [{ $unset: ['user_id', 'cloudinaryPublicId', 'deletionPending'] }]
    }
});

export async function getAllSavedApartments(req, res) {
    const savedApartments = await SavedApartment.aggregate([
        ...savedListings(req.user._id),
        imageLookup('apartment.images'),
        { $project: { _id: 0, apartment: 1 } }
    ]);
    res.json({ message: 'Saved apartments with images fetched successfully', count: savedApartments.length, savedApartments });
}

export async function searchSavedApartmentByCity(req, res) {
    const city = req.validated.city.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    const savedApartments = await SavedApartment.aggregate([
        ...savedListings(req.user._id),
        { $match: { 'apartment.city': { $regex: city, $options: 'i' } } },
        imageLookup('images')
    ]);
    if (!savedApartments.length) throw new Error('No saved apartments found in the specified city', { cause: 404 });
    res.json({ savedApartments });
}
