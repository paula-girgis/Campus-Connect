import 'dotenv/config';
import bcrypt from 'bcryptjs';
import mongoose from 'mongoose';
import { Apartment } from '../DB/models/apartment.model.js';
import { Message } from '../DB/models/message.model.js';
import { SavedApartment } from '../DB/models/SavedApartment.model.js';
import { User } from '../DB/models/user.model.js';

const { DEMO_DATABASE_URL: uri, DEMO_SEED_PASSWORD: password } = process.env;
const passwordPattern = /^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)(?=.*[@$!%?&]).{8,32}$/;
const demoDatabase = 'campus_connect_demo';

function targetsDemoDatabase(value) {
  return /^mongodb(?:\+srv)?:\/\/[^/]+\/campus_connect_demo(?:\?|$)/.test(value) &&
    !/[?&]dbName=/i.test(value);
}

async function insertOnce(model, id, fields) {
  return model.updateOne(
    { _id: id },
    { $setOnInsert: fields },
    { upsert: true, runValidators: true, timestamps: false },
  );
}

if (!uri || !targetsDemoDatabase(uri) || !password || !passwordPattern.test(password)) {
  console.error(`Set DEMO_DATABASE_URL to the ${demoDatabase} database and DEMO_SEED_PASSWORD to a password that meets the registration rules.`);
  process.exitCode = 2;
} else {
  try {
    await mongoose.connect(uri, { dbName: demoDatabase, serverSelectionTimeoutMS: 5000 });
    await User.init();
    const passwordHash = await bcrypt.hash(password, 12);
    const renterId = new mongoose.Types.ObjectId('ca0000000000000000000001');
    const studentId = new mongoose.Types.ObjectId('ca0000000000000000000002');
    const apartmentId = new mongoose.Types.ObjectId('ca0000000000000000000003');
    const savedId = new mongoose.Types.ObjectId('ca0000000000000000000004');
    const messageId = new mongoose.Types.ObjectId('ca0000000000000000000005');
    const timestamp = new Date();
    const timestamps = { createdAt: timestamp, updatedAt: timestamp };
    const account = { LastName: 'Demo', isConfirmed: true, password: passwordHash, ...timestamps };

    await insertOnce(User, renterId, { ...account, FirstName: 'Renter', email: 'renter@example.com', role: 'renter' });
    await insertOnce(User, studentId, { ...account, FirstName: 'Student', email: 'student@example.com', role: 'user' });
    await insertOnce(Apartment, apartmentId, {
      address: '10 University Walk',
      description: 'Furnished apartment within walking distance of campus.',
      noOfRooms: 2,
      area: 65,
      price: 4500,
      availability: true,
      city: 'Cairo',
      country: 'Egypt',
      user_id: renterId,
      ownershipVerified: true,
      ...timestamps,
    });
    await insertOnce(SavedApartment, savedId, { user: studentId, apartment: apartmentId, ...timestamps });
    await insertOnce(Message, messageId, {
      sender: studentId,
      receiver: renterId,
      content: 'Is this apartment available for the fall term?',
      timestamp,
      ...timestamps,
    });
    console.log('Demo users: renter@example.com and student@example.com');
    console.log(`Demo renter: ${renterId}, student: ${studentId}, apartment: ${apartmentId}`);
  } catch (error) {
    console.error(`Demo seed failed (${error.name}). Check database access and retry.`);
    process.exitCode = 1;
  } finally {
    await mongoose.disconnect();
  }
}
