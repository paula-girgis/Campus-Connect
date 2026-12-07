import type { Request, RequestHandler, Response } from 'express';
import type { PipelineStage, Types } from 'mongoose';
import { Apartment } from '../../../DB/models/apartment.model.js';

interface ApartmentListing {
    _id: Types.ObjectId;
    address: string;
    city: string;
    country: string;
    price: number;
    images: ReadonlyArray<Record<string, unknown>>;
}

export const apartmentImages: PipelineStage[] = [
    {
        $lookup: {
            from: 'images',
            localField: '_id',
            foreignField: 'apartment_id',
            as: 'images',
        },
    },
    { $unset: ['ownershipVerified', 'deletionPending', 'images.user_id', 'images.cloudinaryPublicId'] },
];

export const getApartments: RequestHandler<never, ApartmentListing[]> = async (_req, res) => {
    const apartments = await Apartment.aggregate<ApartmentListing>(apartmentImages);
    res.status(200).json(apartments);
};

type ValidatedCityRequest = Request & { validated: { city: string } };
type CitySearchResult = { apartments: ApartmentListing[] } | { message: string };

export async function searchApartmentByCity(req: ValidatedCityRequest, res: Response<CitySearchResult>) {
    const city = req.validated.city.replace(/[.*+?^$\{\}()|[\]\\]/g, '\\$&');
    const apartments = await Apartment.aggregate<ApartmentListing>([
        { $match: { city: { $regex: city, $options: 'i' } } },
        ...apartmentImages,
    ]);
    if (!apartments.length) {
        return res.status(404).json({ message: 'No apartments found in the specified city' });
    }
    res.status(200).json({ apartments });
}
