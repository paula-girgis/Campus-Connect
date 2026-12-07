const DEMO_PASSWORD = 'DemoOnly123!';
const MAX_APARTMENTS = 8;
const MAX_MESSAGES = 20;

export const DEMO_API_CATALOG = [
    { id: 'service.root', category: 'Service', method: 'GET', path: '/', access: 'Public', description: 'Identify the API service.', exampleInput: {} },
    { id: 'service.health', category: 'Service', method: 'GET', path: '/health', access: 'Public', description: 'Check API health without touching the production database.', exampleInput: {} },
    { id: 'auth.register', category: 'Accounts', method: 'POST', path: '/auth/register', access: 'Public', description: 'Simulate account registration. No account or email is created.', exampleInput: { FirstName: 'Demo', LastName: 'Student', email: 'new-student@demo.local', password: 'DemoOnly123!', role: 'user' } },
    { id: 'auth.confirm', category: 'Accounts', method: 'GET', path: '/auth/confirmEmail/:activationCode', access: 'Public', description: 'Simulate activating a demo account using the code from registration.', exampleInput: { activationCode: 'demo-activation-code' } },
    { id: 'auth.login', category: 'Accounts', method: 'POST', path: '/auth/login', access: 'Public', description: 'Sign into one of the fictional demo accounts.', exampleInput: { email: 'renter@demo.local', password: DEMO_PASSWORD } },
    { id: 'auth.forgot', category: 'Accounts', method: 'PATCH', path: '/auth/forgetCode', access: 'Public', description: 'Simulate a password reset request. No email is sent.', exampleInput: { email: 'student@demo.local' } },
    { id: 'auth.reset', category: 'Accounts', method: 'PATCH', path: '/auth/resetPassword', access: 'Public', description: 'Simulate resetting the password for a demo account.', exampleInput: { email: 'student@demo.local', forgetCode: '12345', password: 'NewDemo123!', confirmPassword: 'NewDemo123!' } },
    { id: 'apartments.add', category: 'Apartments', method: 'POST', path: '/api/apartments/addApartment', access: 'Renter', description: 'Add a fictional apartment to this browser sandbox. The image is a placeholder.', exampleInput: { address: '24 Demo Street', noOfRooms: 2, area: 80, price: 6500, city: 'Cairo', country: 'Egypt', location: 'Cairo', fileName: 'apartment.jpg' } },
    { id: 'apartments.list', category: 'Apartments', method: 'GET', path: '/api/apartments/getApartments', access: 'Signed-in demo user', description: 'List the seeded and sandbox-created apartments.', exampleInput: {} },
    { id: 'apartments.get', category: 'Apartments', method: 'GET', path: '/api/apartments/getApartmentById/:id', access: 'Signed-in demo user', description: 'Load one fictional apartment by its demo ID.', exampleInput: { id: 'demo-apartment-1' } },
    { id: 'apartments.update', category: 'Apartments', method: 'PUT', path: '/api/apartments/updateApartment/:id', access: 'Listing owner (renter)', description: 'Update a fictional apartment owned by the renter demo account.', exampleInput: { id: 'demo-apartment-1', price: 7000, location: 'Maadi, Cairo' } },
    { id: 'apartments.delete', category: 'Apartments', method: 'DELETE', path: '/api/apartments/deleteApartment/:id', access: 'Listing owner (renter)', description: 'Delete a fictional apartment from this browser sandbox.', exampleInput: { id: 'demo-apartment-1' } },
    { id: 'apartments.search', category: 'Apartments', method: 'GET', path: '/api/apartments/SearchByCity?city=…', access: 'Signed-in demo user', description: 'Search sandbox apartments by city.', exampleInput: { city: 'Maadi' } },
    { id: 'images.upload', category: 'Images', method: 'POST', path: '/image/upload', access: 'Listing owner (renter)', description: 'Simulate an image upload using a placeholder. No file is sent to Cloudinary.', exampleInput: { apartment_id: 'demo-apartment-1', fileName: 'balcony.jpg' } },
    { id: 'images.get', category: 'Images', method: 'GET', path: '/image/:id', access: 'Signed-in demo user', description: 'Load a simulated image record.', exampleInput: { id: 'demo-image-1' } },
    { id: 'images.delete', category: 'Images', method: 'DELETE', path: '/image/:id', access: 'Image owner (renter)', description: 'Delete a simulated image record only.', exampleInput: { id: 'demo-image-1' } },
    { id: 'saved.toggle', category: 'Saved apartments', method: 'POST', path: '/saved/toggle/:apartmentId', access: 'Signed-in demo user', description: 'Save or unsave a fictional apartment.', exampleInput: { apartmentId: 'demo-apartment-1' } },
    { id: 'saved.list', category: 'Saved apartments', method: 'GET', path: '/saved/all', access: 'Signed-in demo user', description: 'List this demo account’s saved apartments.', exampleInput: {} },
    { id: 'saved.search', category: 'Saved apartments', method: 'GET', path: '/saved/SearchSavedApartmentByCity?city=…', access: 'Signed-in demo user', description: 'Search saved sandbox apartments by city.', exampleInput: { city: 'Maadi' } },
    { id: 'messages.send', category: 'Messages', method: 'POST', path: '/message/send', access: 'Signed-in demo user', description: 'Send a fictional message between seeded demo accounts.', exampleInput: { receiverEmail: 'renter@demo.local', content: 'Is the room available?' } },
    { id: 'messages.chat', category: 'Messages', method: 'GET', path: '/message/chat/:user1/:user2', access: 'Chat participant', description: 'Read the conversation between the seeded demo accounts.', exampleInput: { user1: 'demo-student', user2: 'demo-renter' } },
    { id: 'messages.overview', category: 'Messages', method: 'GET', path: '/message/messages/:id', access: 'Current demo user', description: 'Load the current demo account’s chat overview.', exampleInput: { id: 'demo-student' } },
];

const seededUsers = [
    { id: 'demo-student', FirstName: 'Demo Student', LastName: 'Account', email: 'student@demo.local', role: 'user', isConfirmed: true, hasPassword: true },
    { id: 'demo-renter', FirstName: 'Demo Renter', LastName: 'Account', email: 'renter@demo.local', role: 'renter', isConfirmed: true, hasPassword: true },
];

const seededApartments = [
    { _id: 'demo-apartment-1', address: 'Garden studio', noOfRooms: 1, area: 55, price: 6500, city: 'Maadi', country: 'Egypt', location: 'Maadi, Cairo', description: 'Furnished studio with a desk and shared garden.', availability: true, user_id: 'demo-renter' },
    { _id: 'demo-apartment-2', address: 'Room in a shared flat', noOfRooms: 3, area: 90, price: 4200, city: 'Dokki', country: 'Egypt', location: 'Dokki, Giza', description: 'Private room with a shared kitchen and living room.', availability: true, user_id: 'demo-renter' },
];

function clone(value) {
    return JSON.parse(JSON.stringify(value));
}

function cleanText(value, fallback = '', maxLength = 240) {
    return typeof value === 'string' ? value.trim().slice(0, maxLength) : fallback;
}

function cleanId(value) {
    return typeof value === 'string' && /^[a-z0-9_-]{1,48}$/i.test(value) ? value : '';
}

function cleanNumber(value, fallback = 0) {
    const number = Number(value);
    return Number.isFinite(number) && number >= 0 ? number : fallback;
}

function cleanUser(user) {
    if (!user || typeof user !== 'object') return null;
    const id = cleanId(user.id);
    const email = cleanText(user.email, '', 100).toLowerCase();
    if (!id || !email) return null;
    return {
        id,
        FirstName: cleanText(user.FirstName, 'Demo', 60),
        LastName: cleanText(user.LastName, 'Account', 60),
        email,
        role: user.role === 'renter' ? 'renter' : 'user',
        isConfirmed: Boolean(user.isConfirmed),
        hasPassword: Boolean(user.hasPassword),
        activationCode: cleanText(user.activationCode, '', 80),
        forgetCode: cleanText(user.forgetCode, '', 12),
    };
}

function mapsLink(location) {
    return location ? 'https://www.google.com/maps/dir/?api=1&destination=' + encodeURIComponent(location) : null;
}

function cleanApartment(apartment) {
    if (!apartment || typeof apartment !== 'object') return null;
    const id = cleanId(apartment._id);
    const userId = cleanId(apartment.user_id);
    if (!id || !userId) return null;
    const location = cleanText(apartment.location, '', 180);
    return {
        _id: id,
        address: cleanText(apartment.address, 'Demo apartment', 160),
        noOfRooms: cleanNumber(apartment.noOfRooms, 1),
        area: cleanNumber(apartment.area, 40),
        price: cleanNumber(apartment.price, 1000),
        city: cleanText(apartment.city, 'Cairo', 80),
        country: cleanText(apartment.country, 'Egypt', 80),
        location,
        description: cleanText(apartment.description, '', 500),
        availability: apartment.availability !== false,
        user_id: userId,
        mapsLink: mapsLink(location),
    };
}

function cleanImage(image) {
    if (!image || typeof image !== 'object') return null;
    const id = cleanId(image._id);
    const apartmentId = cleanId(image.apartment_id);
    if (!id || !apartmentId) return null;
    return { _id: id, apartment_id: apartmentId, url: '/demo/assets/sample-listing.svg', user_id: cleanId(image.user_id) };
}

function cleanMessage(message) {
    if (!message || typeof message !== 'object') return null;
    const id = cleanId(message._id);
    const sender = cleanId(message.sender);
    const receiver = cleanId(message.receiver);
    if (!id || !sender || !receiver) return null;
    return {
        _id: id,
        sender,
        receiver,
        content: cleanText(message.content, '', 500),
        read: Boolean(message.read),
        timestamp: cleanText(message.timestamp, new Date(0).toISOString(), 40),
    };
}

function seedState() {
    return {
        users: seededUsers.map(clone),
        apartments: seededApartments.map(clone).map(cleanApartment),
        images: [
            { _id: 'demo-image-1', apartment_id: 'demo-apartment-1', url: '/demo/assets/sample-listing.svg', user_id: 'demo-renter' },
            { _id: 'demo-image-2', apartment_id: 'demo-apartment-2', url: '/demo/assets/sample-listing.svg', user_id: 'demo-renter' },
        ],
        savedApartmentIds: ['demo-apartment-1'],
        messages: [
            { _id: 'demo-message-1', sender: 'demo-student', receiver: 'demo-renter', content: 'Is the Garden studio still available?', read: false, timestamp: '2026-01-15T10:00:00.000Z' },
        ],
        currentUserId: 'demo-student',
    };
}

function normalizeUsers(sourceUsers) {
    const byId = new Map(seededUsers.map(user => [user.id, clone(user)]));
    const customUsers = Array.isArray(sourceUsers) ? sourceUsers.slice(0, 8).map(cleanUser).filter(Boolean) : [];
    for (const user of customUsers) {
        if (!seededUsers.some(seeded => seeded.id === user.id)) byId.set(user.id, user);
    }
    return Array.from(byId.values()).slice(0, 8);
}

function normalizeApartments(sourceApartments, userIds, fallback) {
    if (!Array.isArray(sourceApartments)) return fallback;
    return sourceApartments.slice(0, MAX_APARTMENTS)
        .map(cleanApartment)
        .filter(apartment => apartment && userIds.has(apartment.user_id));
}

function normalizeImages(sourceImages, apartmentIds, fallback) {
    if (!Array.isArray(sourceImages)) return fallback;
    return sourceImages.slice(0, 16)
        .map(cleanImage)
        .filter(image => image && apartmentIds.has(image.apartment_id));
}

function normalizeMessages(sourceMessages, userIds, fallback) {
    if (!Array.isArray(sourceMessages)) return fallback;
    return sourceMessages.slice(0, MAX_MESSAGES)
        .map(cleanMessage)
        .filter(message => message && userIds.has(message.sender) && userIds.has(message.receiver));
}

function normalizeSavedApartments(sourceIds, apartmentIds, fallback) {
    if (!Array.isArray(sourceIds)) return fallback;
    return sourceIds.slice(0, MAX_APARTMENTS).map(cleanId).filter(id => apartmentIds.has(id));
}

export function createDemoSandboxState(source) {
    const seed = seedState();
    if (!source || typeof source !== 'object' || Array.isArray(source)) return seed;
    const users = normalizeUsers(source.users);
    const userIds = new Set(users.map(user => user.id));
    const apartments = normalizeApartments(source.apartments, userIds, seed.apartments);
    const apartmentIds = new Set(apartments.map(apartment => apartment._id));
    const images = normalizeImages(source.images, apartmentIds, seed.images);
    const messages = normalizeMessages(source.messages, userIds, seed.messages);
    const savedApartmentIds = normalizeSavedApartments(source.savedApartmentIds, apartmentIds, seed.savedApartmentIds);
    const currentUserId = cleanId(source.currentUserId);
    return {
        users,
        apartments,
        images,
        savedApartmentIds,
        messages,
        currentUserId: userIds.has(currentUserId) ? currentUserId : null,
    };
}

function userView(user) {
    if (!user) return null;
    return { id: user.id, FirstName: user.FirstName, LastName: user.LastName, email: user.email, role: user.role, isConfirmed: user.isConfirmed };
}

function currentUser(state) {
    return state.users.find(user => user.id === state.currentUserId && user.isConfirmed) || null;
}

function nextId(prefix, items, key) {
    let index = items.length + 1;
    let id = prefix + '-' + index;
    while (items.some(item => item[key] === id)) id = prefix + '-' + (++index);
    return id;
}

function apartmentView(state, apartment) {
    const images = state.images.filter(image => image.apartment_id === apartment._id)
        .map(({ user_id: _userId, ...image }) => image);
    return { ...apartment, images };
}

function requestPath(operation, input) {
    const dynamicPaths = {
        'auth.confirm': '/auth/confirmEmail/' + encodeURIComponent(cleanText(input.activationCode, ':activationCode', 80)),
        'apartments.get': '/api/apartments/getApartmentById/' + encodeURIComponent(cleanText(input.id, ':id', 48)),
        'apartments.update': '/api/apartments/updateApartment/' + encodeURIComponent(cleanText(input.id, ':id', 48)),
        'apartments.delete': '/api/apartments/deleteApartment/' + encodeURIComponent(cleanText(input.id, ':id', 48)),
        'images.get': '/image/' + encodeURIComponent(cleanText(input.id, ':id', 48)),
        'images.delete': '/image/' + encodeURIComponent(cleanText(input.id, ':id', 48)),
        'saved.toggle': '/saved/toggle/' + encodeURIComponent(cleanText(input.apartmentId, ':apartmentId', 48)),
        'messages.chat': '/message/chat/' + encodeURIComponent(cleanText(input.user1, ':user1', 48)) + '/' + encodeURIComponent(cleanText(input.user2, ':user2', 48)),
        'messages.overview': '/message/messages/' + encodeURIComponent(cleanText(input.id, ':id', 48)),
    };
    if (dynamicPaths[operation.id]) return dynamicPaths[operation.id];
    if (operation.id === 'apartments.search' || operation.id === 'saved.search') {
        return operation.path.split('?')[0] + '?city=' + encodeURIComponent(cleanText(input.city, '', 80));
    }
    return operation.path;
}

function response(operation, input, state, status, body) {
    return { request: { method: operation.method, path: requestPath(operation, input) }, status, body, state };
}

function error(operation, input, state, status, message) {
    return response(operation, input, state, status, { success: false, message });
}

function requireUser(operation, input, state) {
    const user = currentUser(state);
    return user ? { user } : { outcome: error(operation, input, state, 401, 'Sign into a demo account first.') };
}

function requireRenter(operation, input, state) {
    const auth = requireUser(operation, input, state);
    if (auth.outcome) return auth;
    return auth.user.role === 'renter'
        ? auth
        : { outcome: error(operation, input, state, 403, 'This simulated action requires the renter demo account.') };
}

function ownedApartment(state, id, userId) {
    return state.apartments.find(apartment => apartment._id === id && apartment.user_id === userId);
}

function serviceRoot(operation, input, state) {
    return response(operation, input, state, 200, { service: 'Campus Connect API', health: '/health', simulated: true });
}

function serviceHealth(operation, input, state) {
    return response(operation, input, state, 200, { status: 'ok', database: 'not-used-by-demo', simulated: true });
}

function registerAccount(operation, input, state) {
    const email = cleanText(input.email, '', 100).toLowerCase();
    const role = ['user', 'renter'].includes(input.role) ? input.role : '';
    if (!email.endsWith('@demo.local') || !role || cleanText(input.password).length < 8) {
        return error(operation, input, state, 400, 'Use a fictional @demo.local email, supported role, and password of at least 8 characters.');
    }
    if (state.users.some(user => user.email === email)) return error(operation, input, state, 409, 'That demo account already exists.');
    if (state.users.length >= 8) return error(operation, input, state, 409, 'The demo account limit has been reached. Reset the sandbox.');
    const user = createRegisteredUser(input, email, role, state.users);
    state.users.push(user);
    return response(operation, input, state, 200, {
        success: true,
        message: 'Simulated registration complete. No account or email was created.',
        activationCode: user.activationCode,
        user: userView(user),
    });
}

function createRegisteredUser(input, email, role, users) {
    return {
        id: nextId('demo-user', users, 'id'),
        FirstName: cleanText(input.FirstName, 'Demo', 60),
        LastName: cleanText(input.LastName, 'Account', 60),
        email, role, isConfirmed: false, hasPassword: true,
        activationCode: nextId('demo-activation', users, 'activationCode'),
        forgetCode: '',
    };
}

function confirmAccount(operation, input, state) {
    const code = cleanText(input.activationCode, '', 80);
    const user = state.users.find(item => item.activationCode === code && code && !item.isConfirmed);
    if (!user) return error(operation, input, state, 400, 'The simulated activation code was not found.');
    user.isConfirmed = true;
    user.activationCode = '';
    return response(operation, input, state, 200, { success: true, message: 'Demo account activated.' });
}

function loginAccount(operation, input, state) {
    const email = cleanText(input.email, '', 100).toLowerCase();
    const user = state.users.find(item => item.email === email);
    const seeded = ['demo-student', 'demo-renter'].includes(user?.id);
    if (!user || !cleanText(input.password) || (seeded && input.password !== DEMO_PASSWORD)) {
        return error(operation, input, state, 401, 'Use a demo account email and the demo-only password.');
    }
    if (!user.isConfirmed || !user.hasPassword) return error(operation, input, state, 403, 'Activate the demo account first.');
    state.currentUserId = user.id;
    return response(operation, input, state, 200, {
        success: true,
        token: 'demo-session-' + user.id,
        user: userView(user),
        note: 'This simulated token is not valid for the real API.',
    });
}

function requestPasswordReset(operation, input, state) {
    const email = cleanText(input.email, '', 100).toLowerCase();
    const user = state.users.find(item => item.email === email);
    if (user) user.forgetCode = '12345';
    return response(operation, input, state, 200, {
        success: true,
        message: 'Password reset simulated. No email was sent.',
        demoCode: user?.forgetCode,
    });
}

function resetDemoPassword(operation, input, state) {
    const email = cleanText(input.email, '', 100).toLowerCase();
    const user = state.users.find(item => item.email === email);
    const passwordsMatch = input.password === input.confirmPassword && cleanText(input.password).length >= 8;
    if (!user || user.forgetCode !== cleanText(input.forgetCode, '', 12) || !passwordsMatch) {
        return error(operation, input, state, 400, 'Use the current simulated reset code and matching passwords of at least 8 characters.');
    }
    user.forgetCode = '';
    user.hasPassword = true;
    return response(operation, input, state, 200, { success: true, message: 'Demo password reset. No account credential was stored.' });
}

function addApartment(operation, input, state) {
    const renter = requireRenter(operation, input, state);
    if (renter.outcome) return renter.outcome;
    if (state.apartments.length >= MAX_APARTMENTS) return error(operation, input, state, 409, 'The sandbox listing limit has been reached. Reset the sandbox.');
    const apartment = createApartment(input, renter.user.id, state.apartments);
    if (!apartment) return error(operation, input, state, 400, 'Provide address, city, country, rooms, area, and price.');
    state.apartments.push(apartment);
    const image = createPlaceholderImage(state, apartment._id, renter.user.id);
    return response(operation, input, state, 201, { message: 'Apartment and placeholder image added to the browser sandbox.', apartment: apartmentView(state, apartment), image });
}

function createApartment(input, ownerId, apartments) {
    const price = cleanNumber(input.price, -1);
    const rooms = cleanNumber(input.noOfRooms, -1);
    const area = cleanNumber(input.area, -1);
    const address = cleanText(input.address, '', 160);
    const city = cleanText(input.city, '', 80);
    const country = cleanText(input.country, '', 80);
    if (!address || !city || !country || price < 0 || rooms < 1 || area < 1) return null;
    const location = cleanText(input.location, '', 180);
    return {
        _id: nextId('demo-apartment', apartments, '_id'),
        address, noOfRooms: rooms, area, price, city, country, location,
        description: cleanText(input.description, '', 500),
        availability: true, user_id: ownerId, mapsLink: mapsLink(location),
    };
}

function createPlaceholderImage(state, apartmentId, ownerId) {
    const image = {
        _id: nextId('demo-image', state.images, '_id'),
        apartment_id: apartmentId,
        url: '/demo/assets/sample-listing.svg',
        user_id: ownerId,
    };
    state.images.push(image);
    return image;
}

function listApartments(operation, input, state) {
    const auth = requireUser(operation, input, state);
    if (auth.outcome) return auth.outcome;
    return response(operation, input, state, 200, state.apartments.map(apartment => apartmentView(state, apartment)));
}

function getApartment(operation, input, state) {
    const auth = requireUser(operation, input, state);
    if (auth.outcome) return auth.outcome;
    const apartment = state.apartments.find(item => item._id === cleanId(input.id));
    return apartment
        ? response(operation, input, state, 200, [apartmentView(state, apartment)])
        : error(operation, input, state, 404, 'Demo apartment not found.');
}

function searchApartments(operation, input, state) {
    const auth = requireUser(operation, input, state);
    if (auth.outcome) return auth.outcome;
    const city = cleanText(input.city, '', 80).toLowerCase();
    const apartments = state.apartments.filter(item => item.city.toLowerCase().includes(city));
    return apartments.length
        ? response(operation, input, state, 200, { apartments })
        : error(operation, input, state, 404, 'No demo apartments found in that city.');
}

function updateApartment(operation, input, state) {
    const renter = requireRenter(operation, input, state);
    if (renter.outcome) return renter.outcome;
    const apartment = ownedApartment(state, cleanId(input.id), renter.user.id);
    if (!apartment) return error(operation, input, state, 404, 'Renter-owned demo apartment not found.');
    if (!isAllowedApartmentUpdate(input)) return error(operation, input, state, 400, 'Only apartment fields can be updated.');
    applyApartmentUpdate(apartment, input);
    return response(operation, input, state, 200, apartment);
}

function isAllowedApartmentUpdate(input) {
    const fields = ['address', 'noOfRooms', 'area', 'price', 'city', 'country', 'location', 'description', 'availability'];
    return Object.keys(input).every(key => key === 'id' || fields.includes(key));
}

function applyApartmentUpdate(apartment, input) {
    const fields = ['address', 'noOfRooms', 'area', 'price', 'city', 'country', 'location', 'description', 'availability'];
    for (const key of fields) {
        if (!Object.hasOwn(input, key)) continue;
        apartment[key] = ['noOfRooms', 'area', 'price'].includes(key)
            ? cleanNumber(input[key], apartment[key])
            : key === 'availability'
                ? Boolean(input[key])
                : cleanText(input[key], apartment[key], key === 'description' ? 500 : 180);
    }
    apartment.mapsLink = mapsLink(apartment.location);
}

function deleteApartment(operation, input, state) {
    const renter = requireRenter(operation, input, state);
    if (renter.outcome) return renter.outcome;
    const apartmentId = cleanId(input.id);
    if (!ownedApartment(state, apartmentId, renter.user.id)) return error(operation, input, state, 404, 'Renter-owned demo apartment not found.');
    removeApartmentState(state, apartmentId);
    return response(operation, input, state, 200, { message: 'Demo apartment and its placeholder images deleted.' });
}

function removeApartmentState(state, apartmentId) {
    state.apartments = state.apartments.filter(item => item._id !== apartmentId);
    state.images = state.images.filter(item => item.apartment_id !== apartmentId);
    state.savedApartmentIds = state.savedApartmentIds.filter(item => item !== apartmentId);
}

function uploadImage(operation, input, state) {
    const renter = requireRenter(operation, input, state);
    if (renter.outcome) return renter.outcome;
    const apartmentId = cleanId(input.apartment_id);
    if (!ownedApartment(state, apartmentId, renter.user.id)) return error(operation, input, state, 404, 'Renter-owned demo apartment not found.');
    const image = createPlaceholderImage(state, apartmentId, renter.user.id);
    return response(operation, input, state, 201, { message: 'Placeholder upload simulated. No file was sent to Cloudinary.', image });
}

function getImage(operation, input, state) {
    const auth = requireUser(operation, input, state);
    if (auth.outcome) return auth.outcome;
    const image = state.images.find(item => item._id === cleanId(input.id));
    if (!image) return error(operation, input, state, 404, 'Demo image not found.');
    const { user_id: _userId, ...publicImage } = image;
    return response(operation, input, state, 200, { success: true, image: publicImage });
}

function deleteImage(operation, input, state) {
    const renter = requireRenter(operation, input, state);
    if (renter.outcome) return renter.outcome;
    const imageId = cleanId(input.id);
    const image = state.images.find(item => item._id === imageId && item.user_id === renter.user.id);
    if (!image) return error(operation, input, state, 404, 'Renter-owned demo image not found.');
    state.images = state.images.filter(item => item._id !== imageId);
    return response(operation, input, state, 200, { message: 'Demo image record deleted.' });
}

function toggleSavedApartment(operation, input, state) {
    const auth = requireUser(operation, input, state);
    if (auth.outcome) return auth.outcome;
    const apartmentId = cleanId(input.apartmentId);
    if (!state.apartments.some(item => item._id === apartmentId)) return error(operation, input, state, 404, 'Demo apartment not found.');
    const existing = state.savedApartmentIds.includes(apartmentId);
    state.savedApartmentIds = existing
        ? state.savedApartmentIds.filter(item => item !== apartmentId)
        : state.savedApartmentIds.concat(apartmentId);
    return response(operation, input, state, existing ? 200 : 201, { message: existing ? 'Demo apartment unsaved.' : 'Demo apartment saved.', saved: !existing });
}

function listSavedApartments(operation, input, state) {
    const auth = requireUser(operation, input, state);
    if (auth.outcome) return auth.outcome;
    const savedApartments = getSavedApartments(state, '');
    const rows = savedApartments.map(apartment => ({ apartment: apartmentView(state, apartment) }));
    return response(operation, input, state, 200, { message: 'Saved demo apartments fetched.', count: rows.length, savedApartments: rows });
}

function searchSavedApartments(operation, input, state) {
    const auth = requireUser(operation, input, state);
    if (auth.outcome) return auth.outcome;
    const city = cleanText(input.city, '', 80).toLowerCase();
    const savedApartments = getSavedApartments(state, city);
    if (!savedApartments.length) return error(operation, input, state, 404, 'No saved demo apartments found in that city.');
    return response(operation, input, state, 200, { savedApartments: savedApartments.map(apartment => ({ apartment: apartmentView(state, apartment) })) });
}

function getSavedApartments(state, city) {
    return state.apartments.filter(apartment =>
        state.savedApartmentIds.includes(apartment._id) && apartment.city.toLowerCase().includes(city)
    );
}

function sendMessage(operation, input, state) {
    const auth = requireUser(operation, input, state);
    if (auth.outcome) return auth.outcome;
    const receiver = state.users.find(user => user.email === cleanText(input.receiverEmail, '', 100).toLowerCase());
    const content = cleanText(input.content, '', 500);
    if (!receiver) return error(operation, input, state, 404, 'Demo recipient not found.');
    if (!content) return error(operation, input, state, 400, 'Message content is required.');
    const message = createDemoMessage(state, auth.user.id, receiver.id, content);
    state.messages.push(message);
    if (state.messages.length > MAX_MESSAGES) state.messages = state.messages.slice(-MAX_MESSAGES);
    return response(operation, input, state, 201, message);
}

function createDemoMessage(state, senderId, receiverId, content) {
    return {
        _id: nextId('demo-message', state.messages, '_id'),
        sender: senderId,
        receiver: receiverId,
        content,
        read: false,
        timestamp: new Date().toISOString(),
    };
}

function getDemoChat(operation, input, state) {
    const auth = requireUser(operation, input, state);
    if (auth.outcome) return auth.outcome;
    const user1 = cleanId(input.user1);
    const user2 = cleanId(input.user2);
    if (auth.user.id !== user1 && auth.user.id !== user2) return error(operation, input, state, 403, 'Only a demo conversation participant can read it.');
    const messages = state.messages.filter(message => isBetweenUsers(message, user1, user2))
        .sort((left, right) => left.timestamp.localeCompare(right.timestamp));
    return response(operation, input, state, 200, messages.map(message => chatMessageView(state, message, auth.user.id)));
}

function isBetweenUsers(message, user1, user2) {
    return (message.sender === user1 && message.receiver === user2) || (message.sender === user2 && message.receiver === user1);
}

function chatMessageView(state, message, viewerId) {
    if (message.receiver === viewerId) message.read = true;
    const sender = state.users.find(user => user.id === message.sender);
    const receiver = state.users.find(user => user.id === message.receiver);
    return {
        senderName: sender ? sender.FirstName : null,
        receiverName: receiver ? receiver.FirstName : null,
        content: message.content,
        timestamp: message.timestamp,
        status: message.read ? 'read' : 'unread',
    };
}

function getMessageOverview(operation, input, state) {
    const auth = requireUser(operation, input, state);
    if (auth.outcome) return auth.outcome;
    if (cleanId(input.id) !== auth.user.id) return error(operation, input, state, 403, 'Use the current demo account ID.');
    const overview = Array.from(latestMessages(state, auth.user.id), ([otherId, message]) => overviewMessage(state, otherId, message))
        .sort((left, right) => right.timestamp.localeCompare(left.timestamp));
    return response(operation, input, state, 200, overview);
}

function latestMessages(state, userId) {
    const latest = new Map();
    for (const message of state.messages) {
        if (message.sender !== userId && message.receiver !== userId) continue;
        const otherId = message.sender === userId ? message.receiver : message.sender;
        const current = latest.get(otherId);
        if (!current || current.timestamp < message.timestamp) latest.set(otherId, message);
    }
    return latest;
}

function overviewMessage(state, otherId, message) {
    const other = state.users.find(user => user.id === otherId);
    return {
        userId: otherId,
        name: other ? other.FirstName : null,
        lastMessage: message.content,
        timestamp: message.timestamp,
        status: message.read ? 'read' : 'unread',
    };
}

const handlers = {
    'service.root': serviceRoot,
    'service.health': serviceHealth,
    'auth.register': registerAccount,
    'auth.confirm': confirmAccount,
    'auth.login': loginAccount,
    'auth.forgot': requestPasswordReset,
    'auth.reset': resetDemoPassword,
    'apartments.add': addApartment,
    'apartments.list': listApartments,
    'apartments.get': getApartment,
    'apartments.update': updateApartment,
    'apartments.delete': deleteApartment,
    'apartments.search': searchApartments,
    'images.upload': uploadImage,
    'images.get': getImage,
    'images.delete': deleteImage,
    'saved.toggle': toggleSavedApartment,
    'saved.list': listSavedApartments,
    'saved.search': searchSavedApartments,
    'messages.send': sendMessage,
    'messages.chat': getDemoChat,
    'messages.overview': getMessageOverview,
};

export function executeDemoApi(operationId, inputValue = {}, stateValue) {
    const operation = DEMO_API_CATALOG.find(item => item.id === operationId);
    const state = createDemoSandboxState(stateValue);
    const input = inputValue && typeof inputValue === 'object' && !Array.isArray(inputValue) ? inputValue : {};
    if (!operation) return error({ method: 'POST', path: '/demo/api/execute' }, input, state, 404, 'Demo operation not found.');
    return handlers[operationId](operation, input, state);
}
